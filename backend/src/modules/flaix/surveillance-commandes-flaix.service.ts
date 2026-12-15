import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Interval } from '@nestjs/schedule';
import { LiveActivityStatus } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { CANAL_COMMANDES, ExpoPushService } from '../notifications/expo-push.service';

import { PushTokensService } from '../notifications/push-tokens.service';
import { ApnsService } from '../live-activity/apns.service';
import {
  CommandesClientFlaixService,
  estPrete,
  estTerminal,
  rangEtat,
  type CommandeFlaix,
} from './commandes-client-flaix.service';
import {
  avanceEnMinutes,
  heureAfficheeVersDate,
  heureParis,
  lireDateFlaix,
  texteAnnoncePrete,
} from './avance-commande-flaix';
import { entierEnv, traiterEnParallele } from './limiteur';
import { etatLiveActivity, statutWidget, type EtatLiveActivityFlaix } from './etat-widget-flaix';
import { centimesDepuisTtc } from '../rewards/regles-rewards';
import { centimesHtDepuisLignes } from './montants-commande-flaix';
import { nomsDesLieuxFlaix, texteRelanceNote } from './lieu-commande-flaix';
import { diagnosticSuiviRefuse } from './diagnostic-suivi-flaix';

/**
 * LE SUIVI DES COMMANDES FLAIX : « Ta commande est prête » ET LA LIVE ACTIVITY.
 *
 * Flaix ne prévient pas BreakEat quand une commande change d'état (pas de
 * webhook, décision de Rémi du 24/11). Le serveur interroge donc l'adresse de
 * suivi que Flaix prévoit pour cela (`/api/public/orders/<jeton>/status`,
 * contrat § 7) : toutes les 15 s jusqu'à « prête », puis toutes les 60 s
 * jusqu'à la remise.
 *
 * À chaque changement :
 *  · la Live Activity du client avance (même widget qu'une commande BreakEat) ;
 *  · au passage à « prête », la notification part, une fois (3 essais au plus) ;
 *    une « prête » retirée dans Flaix (retour en préparation) rouvre l'annonce ;
 *  · à la remise ou à l'annulation, la Live Activity se ferme et le suivi
 *    s'arrête ; la date de remise est gardée (« Note ta commande », à venir).
 *
 * D'OÙ VIENNENT LES COMMANDES SUIVIES : de « Mes commandes » (la liste lue chez
 * Flaix) et de la page de commande dans l'app, à la fin du paiement
 * (`POST /flaix/commandes/:jeton/suivi`).
 *
 * EN BASE depuis le 24/11/2026 (`SuiviCommandeFlaix`) : la version en mémoire
 * perdait tout au redémarrage du serveur (ADR-0015).
 *
 * Le jeton est un droit d'accès (contrat § 7) : il ne va jamais dans un journal.
 */

const INTERVALLE_MS = 15_000;
/** Rythme jusqu'à « prête » : c'est là que la vitesse compte. */
const RYTHME_AVANT_PRETE_MS = 15_000;
/** Rythme ensuite, jusqu'à la remise : une minute de retard ne gêne personne. */
const RYTHME_APRES_PRETE_MS = 60_000;
/** Au-delà, une commande n'est plus suivie, quel que soit son état. */
const DUREE_MAX_MS = 12 * 60 * 60 * 1000;
/**
 * LA CAPACITÉ DU SUIVI (audit Codex du 30/11/2026). Au plus `PAR_TOUR`
 * commandes relues par tour de 15 s et par instance — 20 lectures/s : de quoi
 * suivre ~300 commandes en préparation à 15 s, ~1 200 prêtes à 60 s. Au-delà,
 * les commandes attendent leur tour (les plus en retard d'abord) et le journal
 * le dit (« Suivi Flaix EN RETARD »).
 *
 * Réglables SANS code (variables Railway), mais **seulement après accord de
 * Flaix sur le débit** : chaque lecture est un appel chez eux.
 * `FLAIX_SUIVI_PAR_TOUR` (300 par défaut, 10 à 5 000) ;
 * `FLAIX_SUIVI_CONCURRENCE` (10 par défaut, 1 à 100).
 */
const PAR_TOUR = entierEnv('FLAIX_SUIVI_PAR_TOUR', 300, 10, 5_000);
/** Appels simultanés vers Flaix, au plus, pour le suivi. */
const CONCURRENCE = entierEnv('FLAIX_SUIVI_CONCURRENCE', 10, 1, 100);
/** Live Activities lues par page, et poussées par tour, au plus. */
const ACTIVITES_PAR_PAGE = 200;
const ENVOIS_APNS_PAR_TOUR = 200;
/** Envois APNs simultanés (HTTP/2 : Apple les accepte sur une connexion). */
const CONCURRENCE_APNS = 10;
/** Pause après un échec APNs : 15 s, doublée à chaque échec, 5 min au plus. */
const PAUSE_APNS_MS = 15_000;
const PAUSE_APNS_MAX_MS = 5 * 60_000;
/** Le retard du suivi n'est dit qu'une fois par minute au plus. */
const JOURNAL_RETARD_MS = 60_000;
/** Essais d'envoi de la notification « prête », au plus (un par tour). */
const MAX_ESSAIS_ENVOI = 3;
/** Une Live Activity terminée reste visible une minute. */
const VISIBLE_APRES_FIN_MS = 60_000;
/** Une commande réservée par une instance n'est pas reprise par une autre avant. */
const RESERVATION_MS = 30_000;
/** Une heure après la fin d'une commande, on cesse de rattraper sa Live Activity. */
const ABANDON_APRES_FIN_MS = 60 * 60_000;
/** « Note ta commande » : 10 min après la remise (Rémi, 22/11/2026). */
const DELAI_RELANCE_NOTE_MS = 10 * 60_000;
/** Au-delà, la relance n'a plus de sens : on ne l'envoie plus. */
const RELANCE_NOTE_MAX_MS = 24 * 60 * 60_000;
/** « Note ta commande » : 3 essais au plus (audit Codex du 30/11/2026)… */
const MAX_ESSAIS_RELANCE_NOTE = 3;
/** …espacés : une panne d'Expo dure rarement 15 s, souvent quelques minutes. */
const PAUSES_RELANCE_NOTE_MS = [2 * 60_000, 10 * 60_000];
/** Une commande « passée » dans le futur : l'horloge de Flaix peut avancer un peu, pas plus. */
const AVANCE_HORLOGE_TOLEREE_MS = 5 * 60_000;
/** Combien de temps une commande récupérée se note encore dans l'app. */
const NOTABLE_PENDANT_MS = 48 * 60 * 60_000;
/** Sans nouvelle, iOS grise l'activité au bout d'une heure. */
const PEREMPTION_MS = 60 * 60 * 1000;

type IssueEnvoi = 'envoyee' | 'personne' | 'echec';

interface Suivi {
  jeton: string;
  userId: string;
  numero: string;
  pointDeRetrait: string | null;
  passeeLe: Date;
  etat: string;
  preteAnnoncee: boolean;
  essaisAnnonce: number;
  lieuFlaix?: string | null;
  /** « Prête en avance » (15/12/2026) : voir `avance-commande-flaix.ts`. */
  retraitPrevu?: Date | null;
  retraitAffiche?: Date | null;
  preteLe?: Date | null;
  avanceMinutes?: number | null;
}

@Injectable()
export class SurveillanceCommandesFlaixService {
  private readonly logger = new Logger(SurveillanceCommandesFlaixService.name);
  private tourEnCours = false;
  private retardDitLe = 0;
  /**
   * Les Live Activities dont l'envoi APNs échoue, et quand les réessayer
   * (revue Codex du 30/11/2026) : sans pause, 200 activités en échec
   * permanent reprenaient toutes les places de chaque tour. Par instance, en
   * mémoire : au pire, un redémarrage les réessaie un peu plus tôt.
   */
  private readonly pausesActivites = new Map<string, { essais: number; apres: number }>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly commandes: CommandesClientFlaixService,
    @Optional() private readonly expoPush?: ExpoPushService,
    @Optional() private readonly pushTokens?: PushTokensService,
    @Optional() private readonly apns?: ApnsService,
  ) {}

  /**
   * Met sous surveillance les commandes EN COURS de ce client. Une commande
   * déjà prête est suivie aussi (pour sa Live Activity et sa remise), mais sa
   * notification n'est pas renvoyée : le client la voit déjà à l'écran.
   */
  async surveiller(
    userId: string,
    commandes: CommandeFlaix[],
    maintenant: Date = new Date(),
  ): Promise<void> {
    await this.reprendreLesRetoursEnArriere(userId, commandes);
    await this.completerLesTotaux(userId, commandes);
    await this.retenirLesRemisesVuesDansLaListe(userId, commandes, maintenant);
    const enCours = commandes.filter((c) => c.enCours && c.id);
    if (enCours.length === 0) return;
    const cree = await this.prisma.suiviCommandeFlaix.createMany({
      data: enCours.map((c) => ({
        jeton: c.id,
        userId,
        numero: c.numero,
        pointDeRetrait: c.pointDeRetrait,
        passeeLe: new Date(c.passeeLe).getTime() ? new Date(c.passeeLe) : new Date(),
        etat: c.etat ?? 'queued',
        preteAnnoncee: c.prete,
        lieuFlaix: c.lieuId ?? null,
        evenementFlaix: c.evenementId ?? null,
        totalTtcCentimes: centimesDepuisTtc(c.totalTtc),
        totalHtCentimes: centimesHtDepuisLignes(c.lignes),
        retraitPrevu: lireDateFlaix(c.retraitPrevu),
      })),
      // Déjà suivie (par ce client) : rien à faire. Un jeton est unique chez Flaix.
      skipDuplicates: true,
    });
    // Le JOURNAL de chaque étape (25/11/2026) : sans lui, une commande bien
    // suivie ne laissait aucune trace, et un essai ne se vérifiait pas.
    // Le numéro seulement — jamais le jeton, qui est un droit d'accès.
    if (cree.count > 0) {
      this.logger.log(
        `Commande Flaix suivie : n° ${enCours.map((c) => c.numero).join(', ')} (${cree.count} nouvelle(s))`,
      );
    }
  }

  /**
   * LE TOTAL TTC, POUR LES ÉCLAIRS (05/12/2026, ADR-0021), ET LE HT, POUR LE
   * CHIFFRE D'AFFAIRES (08/12/2026, ADR-0026). Un suivi créé avant l'une de ces
   * colonnes ne l'a pas : la liste Flaix relue le donne, on le complète. Rien
   * n'est écrasé : un montant déjà gardé reste.
   */
  private async completerLesTotaux(userId: string, commandes: CommandeFlaix[]): Promise<void> {
    const lisibles = commandes.filter((c) => c.id);
    if (lisibles.length === 0) return;
    const incomplets = await this.prisma.suiviCommandeFlaix.findMany({
      where: {
        userId,
        jeton: { in: lisibles.map((c) => c.id) },
        OR: [{ totalTtcCentimes: null }, { totalHtCentimes: null }],
      },
      select: { jeton: true, totalTtcCentimes: true, totalHtCentimes: true },
    });
    for (const s of incomplets) {
      const c = lisibles.find((x) => x.id === s.jeton);
      if (!c) continue;
      const ttc = centimesDepuisTtc(c.totalTtc);
      if (s.totalTtcCentimes === null && ttc !== null) {
        await this.prisma.suiviCommandeFlaix.updateMany({
          where: { jeton: s.jeton, totalTtcCentimes: null },
          data: { totalTtcCentimes: ttc },
        });
      }
      const ht = centimesHtDepuisLignes(c.lignes);
      if (s.totalHtCentimes === null && ht !== null) {
        await this.prisma.suiviCommandeFlaix.updateMany({
          where: { jeton: s.jeton, totalHtCentimes: null },
          data: { totalHtCentimes: ht },
        });
      }
    }
  }

  /**
   * LE RETOUR EN ARRIÈRE DANS FLAIX (Rémi, 30/11/2026) : « je la repasse en
   * préparation, l'app reste en mode récupéré ».
   *
   * Une commande vue « récupérée » (ou annulée) n'était plus jamais relue : son
   * suivi était clos. Si l'opérateur Flaix la remet ensuite en préparation, la
   * liste lue chez Flaix le dit — on reprend alors le suivi, à l'état de la
   * liste, et la remise d'avant est oubliée (elle n'a pas eu lieu). Un suivi
   * clos pour une autre raison (plus de 12 h) n'est pas repris.
   */
  private async reprendreLesRetoursEnArriere(
    userId: string,
    commandes: CommandeFlaix[],
  ): Promise<void> {
    const enCours = commandes.filter((c) => c.enCours && c.id && !estTerminal(c.etat ?? ''));
    if (enCours.length === 0) return;
    const clos = await this.prisma.suiviCommandeFlaix.findMany({
      where: { userId, termine: true, jeton: { in: enCours.map((c) => c.id) } },
      select: { jeton: true, numero: true, etat: true },
    });
    for (const s of clos) {
      const statut = statutWidget(s.etat);
      if (statut !== 'COLLECTED' && statut !== 'CANCELLED') continue;
      const c = enCours.find((x) => x.id === s.jeton);
      if (!c) continue;
      await this.prisma.suiviCommandeFlaix.update({
        where: { jeton: s.jeton },
        data: {
          termine: false,
          etat: c.etat ?? 'queued',
          remiseLe: null,
          relanceNoteLe: null,
          preteAnnoncee: c.prete,
          essaisAnnonce: 0,
          prochaineLecture: new Date(),
        },
      });
      this.logger.log(
        `Commande Flaix n° ${s.numero} : remise en arrière dans Flaix (${s.etat} → ${c.etat}), suivi repris`,
      );
    }
  }

  /**
   * UNE REMISE VUE DANS LA LISTE SEULEMENT (30/11/2026). « Note ta commande »
   * — le lien et le rappel — ne s'ouvraient que si le suivi avait VU la remise.
   * Une commande dont le suivi l'a manquée (jamais suivie, ou lue pour la
   * première fois déjà récupérée) n'était jamais notable. La liste de Flaix
   * fait foi : on la retient maintenant.
   *
   * LA FENÊTRE EST CELLE DE LA COMMANDE, PAS DE LA REMISE (audit Codex du
   * 30/11/2026) : la liste Flaix ne donne pas l'heure de la remise, seulement
   * `passeeLe`. On retient donc une commande PASSÉE il y a moins de 24 h (et
   * pas dans le futur, à 5 min près). Une commande passée la veille et remise
   * le lendemain ne serait pas retenue ici — hors des usages d'un événement,
   * où l'on commande et récupère le même jour ; si le suivi actif voit la
   * remise, elle reste notable de toute façon.
   */
  private async retenirLesRemisesVuesDansLaListe(
    userId: string,
    commandes: CommandeFlaix[],
    maintenant: Date,
  ): Promise<void> {
    const remises = commandes.filter((c) => {
      const age = maintenant.getTime() - new Date(c.passeeLe).getTime();
      return (
        c.id &&
        !c.enCours &&
        statutWidget(c.etat) === 'COLLECTED' &&
        age >= -AVANCE_HORLOGE_TOLEREE_MS &&
        age < RELANCE_NOTE_MAX_MS
      );
    });
    if (remises.length === 0) return;
    const cree = await this.prisma.suiviCommandeFlaix.createMany({
      data: remises.map((c) => ({
        jeton: c.id,
        userId,
        numero: c.numero,
        pointDeRetrait: c.pointDeRetrait,
        passeeLe: new Date(c.passeeLe),
        etat: c.etat ?? 'delivered',
        preteAnnoncee: true,
        termine: true,
        remiseLe: maintenant,
        lieuFlaix: c.lieuId ?? null,
        evenementFlaix: c.evenementId ?? null,
        totalTtcCentimes: centimesDepuisTtc(c.totalTtc),
        totalHtCentimes: centimesHtDepuisLignes(c.lignes),
      })),
      skipDuplicates: true,
    });
    // Suivie mais remise manquée : on la retient aussi — seulement si le suivi
    // est déjà CLOS. Un suivi actif verra la remise lui-même au tour suivant,
    // et fermera la Live Activity avec ; le clore ici la laisserait sur
    // « prête » (relu à l'audit du 30/11/2026).
    const completees = await this.prisma.suiviCommandeFlaix.updateMany({
      where: { userId, remiseLe: null, termine: true, jeton: { in: remises.map((c) => c.id) } },
      data: { remiseLe: maintenant },
    });
    if (cree.count + completees.count > 0) {
      this.logger.log(
        `Remise lue dans la liste Flaix : n° ${remises.map((c) => c.numero).join(', ')} (note possible, rappel dans 10 min)`,
      );
    }
  }

  /**
   * La page de commande de l'app a vu passer ce jeton (fin du paiement) : on le
   * suit, et on rend l'état de départ de la Live Activity. 404 si la commande
   * n'est pas (encore) dans la liste Flaix du client — l'app réessaie.
   */
  async suivreDepuisLApp(
    userId: string,
    jeton: string,
    commandes: CommandeFlaix[],
    /** Pour le journal seulement : l'empreinte de l'adresse lue, et Flaix injoignable. */
    contexte?: { email: string; indisponible: boolean; brutes?: number },
  ): Promise<EtatLiveActivityFlaix> {
    const commande = commandes.find((c) => c.id === jeton);
    if (commande) await this.surveiller(userId, [commande]);
    const suivi = await this.prisma.suiviCommandeFlaix.findFirst({ where: { jeton, userId } });
    // Même réponse qu'on ne la connaisse pas ou qu'elle soit à un autre : un
    // jeton ne doit rien révéler de la commande d'un autre client.
    if (!suivi) {
      this.logger.warn(
        `Suivi demandé par l’app : commande pas (encore) dans la liste Flaix du client (${commandes.length} commande(s) lue(s)${
          contexte
            ? `, e-mail ${contexte.email}${contexte.brutes !== undefined ? `, ${contexte.brutes} rendue(s) par Flaix` : ''}${
                contexte.indisponible ? ', Flaix INJOIGNABLE' : ''
              }`
            : ''
        }) — ${diagnosticSuiviRefuse(jeton, commandes, new Date())}`,
      );
      throw new NotFoundException('Commande introuvable pour le moment.');
    }
    this.logger.log(`Suivi demandé par l’app : commande n° ${suivi.numero}, état ${suivi.etat}`);
    return etatLiveActivity(suivi);
  }

  /**
   * L'ÉTAT EN DIRECT DES COMMANDES FLAIX SUIVIES DE CE CLIENT (25/11/2026).
   *
   * Lu dans NOTRE base, que la surveillance tient à jour toutes les 15 s : la
   * flamme de la barre du bas et « Mes commandes » peuvent le relire toutes les
   * 10 s sans jamais interroger Flaix en boucle (contrat Flaix, § 7). Les
   * commandes en cours, et celles terminées depuis moins d'une heure (la flamme
   * montre « récupérée » une minute).
   *
   * Le statut est rendu dans le vocabulaire d'une commande BreakEat (PAID,
   * PREPARING, READY, PICKED_UP, CANCELLED) : la flamme le lit sans changement.
   */
  async mesSuivis(userId: string, maintenant: Date = new Date()) {
    const suivis = await this.prisma.suiviCommandeFlaix.findMany({
      where: {
        userId,
        // Terminées depuis moins de 48 h : le temps de les noter.
        OR: [
          { termine: false },
          { updatedAt: { gt: new Date(maintenant.getTime() - NOTABLE_PENDANT_MS) } },
        ],
      },
      orderBy: { passeeLe: 'desc' },
      take: 20,
      include: { note: { select: { stars: true } } },
    });
    const VERS_COMMANDE = {
      CREATED: 'PAID',
      PREPARING: 'PREPARING',
      READY: 'READY',
      COLLECTED: 'PICKED_UP',
      CANCELLED: 'CANCELLED',
    } as const;
    return suivis.map((s) => ({
      id: s.jeton,
      numero: s.numero,
      etat: s.etat,
      status: VERS_COMMANDE[statutWidget(s.etat)],
      createdAt: s.passeeLe.toISOString(),
      updatedAt: s.updatedAt.toISOString(),
      // Notable : récupérée, pas encore notée (26/11/2026).
      notable: s.remiseLe !== null && !s.note,
      note: s.note?.stars ?? null,
      // « Prête en avance » (15/12/2026) : le badge du ticket.
      preteLe: s.preteLe?.toISOString() ?? null,
      avanceMinutes: s.avanceMinutes ?? null,
    }));
  }

  /**
   * LA NOTE D'UNE COMMANDE FLAIX (26/11/2026). Seulement SA commande, et
   * seulement une fois récupérée ; une seule note (la base l'impose).
   */
  async noter(
    userId: string,
    jeton: string,
    params: { stars: number; comment?: string | null },
  ): Promise<{ stars: number }> {
    const suivi = await this.prisma.suiviCommandeFlaix.findFirst({ where: { jeton, userId } });
    if (!suivi) throw new NotFoundException('Commande introuvable.');
    if (!suivi.remiseLe) {
      throw new BadRequestException(
        'Tu pourras noter ta commande une fois que tu l’auras récupérée.',
      );
    }
    const commentaire = params.comment?.trim() || null;
    try {
      await this.prisma.noteCommandeFlaix.create({
        data: {
          jeton,
          userId,
          stars: params.stars,
          comment: commentaire,
          numero: suivi.numero,
          pointDeRetrait: suivi.pointDeRetrait,
          lieuFlaix: suivi.lieuFlaix,
          evenementFlaix: suivi.evenementFlaix,
        },
      });
    } catch (e: unknown) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        throw new ConflictException('Tu as déjà noté cette commande. Merci !');
      }
      throw e;
    }
    this.logger.log(`Commande Flaix n° ${suivi.numero} notée ${params.stars}/5`);
    return { stars: params.stars };
  }

  /**
   * « NOTE TA COMMANDE », 10 MIN APRÈS LA REMISE (26/11/2026). Une fois par
   * commande, pas pour une commande déjà notée, et plus au-delà de 24 h.
   */
  async relancerNotes(maintenant: Date): Promise<number> {
    if (!this.expoPush || !this.pushTokens) return 0;
    const dues = await this.prisma.suiviCommandeFlaix.findMany({
      where: {
        relanceNoteLe: null,
        note: null,
        remiseLe: {
          lte: new Date(maintenant.getTime() - DELAI_RELANCE_NOTE_MS),
          gt: new Date(maintenant.getTime() - RELANCE_NOTE_MAX_MS),
        },
        essaisRelanceNote: { lt: MAX_ESSAIS_RELANCE_NOTE },
        OR: [{ relanceNoteApres: null }, { relanceNoteApres: { lte: maintenant } }],
      },
      take: 100,
    });
    if (dues.length === 0) return 0;
    // Les noms de lieu UNE FOIS PAR LOT (audit du 04/12/2026, P2) : deux
    // lectures au plus pour 100 rappels, et non deux par rappel. Une lecture
    // ratée ne coûte pas les rappels : ils partent avec la buvette.
    const nomDuLieu = await nomsDesLieuxFlaix(this.prisma, dues).catch(() => () => null);
    let envoyees = 0;
    for (const s of dues) {
      // RÉSERVÉE avant l'envoi : deux tours (ou deux instances) n'envoient
      // jamais deux fois. Mais un envoi raté RELÂCHE la réservation, pour un
      // nouvel essai plus tard (audit Codex du 30/11/2026) : avant, une panne
      // passagère d'Expo ou un appareil pas encore inscrit perdait le rappel.
      const pris = await this.prisma.suiviCommandeFlaix.updateMany({
        where: { jeton: s.jeton, relanceNoteLe: null },
        data: { relanceNoteLe: maintenant },
      });
      if (pris.count === 0) continue;
      let issue: string;
      try {
        issue = await this.envoyerRelanceNote(s, nomDuLieu(s));
      } catch (e: unknown) {
        issue = `erreur ${String(e)}`;
      }
      if (issue === 'envoyee') {
        envoyees += 1;
        continue;
      }
      const essais = s.essaisRelanceNote + 1;
      if (essais < MAX_ESSAIS_RELANCE_NOTE) {
        await this.prisma.suiviCommandeFlaix.update({
          where: { jeton: s.jeton },
          data: {
            relanceNoteLe: null,
            essaisRelanceNote: essais,
            relanceNoteApres: new Date(maintenant.getTime() + PAUSES_RELANCE_NOTE_MS[essais - 1]),
          },
        });
        this.logger.warn(
          `Commande Flaix n° ${s.numero} : « Note ta commande » non envoyée (${issue}), essai ${essais}/${MAX_ESSAIS_RELANCE_NOTE}, nouvel essai prévu`,
        );
      } else {
        // La réservation reste posée : c'est fini pour ce rappel. Un journal
        // en ERREUR, à chercher sous « Note ta commande » ABANDONNÉE.
        await this.prisma.suiviCommandeFlaix.update({
          where: { jeton: s.jeton },
          data: { essaisRelanceNote: essais },
        });
        this.logger.error(
          `Commande Flaix n° ${s.numero} : « Note ta commande » ABANDONNÉE après ${essais} essais (${issue}) — la commande reste notable dans l’app`,
        );
      }
    }
    return envoyees;
  }

  /** Un envoi de « Note ta commande ». `envoyee` si au moins un appareil l'a reçue. */
  private async envoyerRelanceNote(
    s: {
      jeton: string;
      userId: string;
      numero: string;
      pointDeRetrait: string | null;
      lieuFlaix: string | null;
      evenementFlaix: string | null;
    },
    lieu: string | null,
  ): Promise<string> {
    const pushTokens = this.pushTokens as PushTokensService;
    const expoPush = this.expoPush as ExpoPushService;
    const jetons = await pushTokens.tokensForUsers([s.userId]);
    if (jetons.length === 0) return 'aucun appareil inscrit';
    const canaux = (await pushTokens.canauxCommandes?.(jetons)) ?? new Set<string>();
    // Le LIEU (« Le Dôme de Marseille »), pas la buvette (Rémi, 04/12/2026) :
    // `lieu` vient du lot (`relancerNotes`).
    const r = await expoPush.send(
      jetons.map((to) => ({
        to,
        ...(canaux.has(to) ? { channelId: CANAL_COMMANDES } : {}),
        title: 'Note ta commande',
        body: texteRelanceNote(s.numero, lieu, s.pointDeRetrait),
        sound: 'default' as const,
        data: { type: 'noter_commande', source: 'flaix', jeton: s.jeton },
      })),
    );
    // Le ménage des jetons morts ne doit pas faire croire à un envoi raté :
    // un rappel déjà parti ne repart pas.
    if (r.invalidTokens.length > 0) {
      await pushTokens.purgeInvalid(r.invalidTokens).catch((e: unknown) => {
        this.logger.warn(`Jetons push morts non purgés (${String(e)})`);
      });
    }
    if (r.sent === 0) return 'aucun appareil joint';
    this.logger.log(
      `Commande Flaix n° ${s.numero} : « Note ta commande » envoyée (${r.sent} appareil(s))`,
    );
    return 'envoyee';
  }

  /** L'app a démarré une Live Activity pour une commande Flaix qu'elle suit. */
  async enregistrerActivite(params: {
    userId: string;
    jeton: string;
    activityId: string;
    pushToken: string;
  }): Promise<void> {
    const suivi = await this.prisma.suiviCommandeFlaix.findFirst({
      where: { jeton: params.jeton, userId: params.userId },
      select: { jeton: true, numero: true },
    });
    if (!suivi) throw new NotFoundException('Commande introuvable.');
    await this.prisma.$transaction(async (tx) => {
      // Un même jeton push ne vise qu'une activité : une ancienne ligne qui le
      // porterait encore ferait échouer l'unicité.
      await tx.liveActivityFlaix.deleteMany({
        where: {
          pushToken: params.pushToken,
          NOT: { jeton: params.jeton, activityId: params.activityId },
        },
      });
      await tx.liveActivityFlaix.upsert({
        where: { jeton_activityId: { jeton: params.jeton, activityId: params.activityId } },
        update: { pushToken: params.pushToken, status: LiveActivityStatus.ACTIVE, endedAt: null },
        create: {
          jeton: params.jeton,
          userId: params.userId,
          activityId: params.activityId,
          pushToken: params.pushToken,
        },
      });
    });
    this.logger.log(`Live Activity Flaix enregistrée (commande n° ${suivi.numero})`);
  }

  @Interval(INTERVALLE_MS)
  async tourner(maintenant: Date = new Date()): Promise<void> {
    if (this.tourEnCours) return;
    this.tourEnCours = true;
    try {
      const dus = await this.prisma.suiviCommandeFlaix.findMany({
        where: { termine: false, prochaineLecture: { lte: maintenant } },
        orderBy: { prochaineLecture: 'asc' },
        take: PAR_TOUR,
      });
      if (dus.length === PAR_TOUR) await this.direLeRetard(maintenant, dus[0].prochaineLecture);
      // Une FILE, plus des paquets de dix attendus l'un après l'autre : une
      // lecture lente chez Flaix ne fait plus attendre les neuf autres places.
      await traiterEnParallele(dus, CONCURRENCE, (s) => this.reserverPuisVerifier(s, maintenant));
    } catch (e: unknown) {
      this.logger.error(`Surveillance Flaix : tour interrompu (${String(e)})`);
    }
    // CHAQUE ÉTAPE POUR ELLE-MÊME (30/11/2026) : une erreur dans la lecture ou
    // dans les Live Activities annulait tout le tour — y compris « Note ta
    // commande », qui ne partait alors plus jamais tant que l'erreur durait.
    try {
      await this.rattraperActivites(maintenant);
    } catch (e: unknown) {
      this.logger.error(`Surveillance Flaix : Live Activities non rattrapées (${String(e)})`);
    }
    try {
      await this.relancerNotes(maintenant);
    } catch (e: unknown) {
      this.logger.error(`Surveillance Flaix : « Note ta commande » non relancée (${String(e)})`);
    } finally {
      this.tourEnCours = false;
    }
  }

  /**
   * LE SUIVI EST EN RETARD : plus de commandes dues que de lectures par tour
   * (audit Codex du 30/11/2026). Dit dans le journal Railway, une fois par
   * minute : combien attendent, et depuis quand la plus ancienne.
   */
  private async direLeRetard(maintenant: Date, plusAncienne: Date): Promise<void> {
    if (maintenant.getTime() - this.retardDitLe < JOURNAL_RETARD_MS) return;
    const enAttente = await this.prisma.suiviCommandeFlaix.count({
      where: { termine: false, prochaineLecture: { lte: maintenant } },
    });
    // Un tour PLEIN n'est pas un retard (revue Codex du 30/11/2026) : 300
    // commandes dues pour 300 lectures, c'est juste. Seulement au-delà.
    if (enAttente <= PAR_TOUR) return;
    this.retardDitLe = maintenant.getTime();
    const secondes = Math.round((maintenant.getTime() - plusAncienne.getTime()) / 1000);
    this.logger.warn(
      `Suivi Flaix EN RETARD : ${enAttente} commande(s) dues pour ${PAR_TOUR} lectures par tour ; la plus ancienne attend depuis ${secondes} s`,
    );
  }

  /**
   * RÉSERVER LA COMMANDE AVANT DE LA TRAITER (audit Codex du 26/11/2026).
   * `tourEnCours` ne vaut que pour UNE instance du serveur : à deux, la même
   * commande pouvait être lue deux fois et la notification « prête » partir en
   * double. La mise à jour conditionnelle n'est gagnée que par une instance.
   */
  private async reserverPuisVerifier(
    s: Suivi & { prochaineLecture: Date },
    maintenant: Date,
  ): Promise<void> {
    const pris = await this.prisma.suiviCommandeFlaix.updateMany({
      where: { jeton: s.jeton, prochaineLecture: s.prochaineLecture, termine: false },
      data: { prochaineLecture: new Date(maintenant.getTime() + RESERVATION_MS) },
    });
    if (pris.count === 0) return;
    await this.verifier(s, maintenant);
  }

  private async verifier(s: Suivi, maintenant: Date): Promise<void> {
    try {
      if (maintenant.getTime() - s.passeeLe.getTime() > DUREE_MAX_MS) {
        await this.prisma.suiviCommandeFlaix.update({
          where: { jeton: s.jeton },
          data: { termine: true },
        });
        await this.fermerActivites(s.jeton);
        return;
      }

      const lu = await this.commandes.lireEtat(s.jeton);
      if (!lu) {
        // Flaix muet : on retentera au rythme habituel.
        await this.prisma.suiviCommandeFlaix.update({
          where: { jeton: s.jeton },
          data: { prochaineLecture: new Date(maintenant.getTime() + RYTHME_AVANT_PRETE_MS) },
        });
        return;
      }

      const etat = lu.etat;
      const widget = statutWidget(etat);
      const fini = estTerminal(etat) || widget === 'COLLECTED' || widget === 'CANCELLED';
      const prete = estPrete(etat);

      let preteAnnoncee = s.preteAnnoncee;
      let essaisAnnonce = s.essaisAnnonce;
      // « PRÊTE EN AVANCE » (15/12/2026) : la dernière heure que Flaix
      // affichait AVANT « prête » — à « prête », Flaix pourrait la remplacer
      // par l'heure du moment, et l'avance disparaîtrait.
      const autour = s.retraitPrevu ?? maintenant;
      let retraitAffiche = s.retraitAffiche ?? null;
      if (!prete) retraitAffiche = heureAfficheeVersDate(lu.retraitAffiche, autour) ?? retraitAffiche;
      let preteLe = s.preteLe ?? null;
      let avanceMinutes = s.avanceMinutes ?? null;
      // « PRÊTE » PAR ERREUR, PUIS REMISE EN PRÉPARATION (audit Codex du
      // 30/11/2026) : l'annonce était consommée pour de bon — rythme lent, et
      // aucune notification quand la commande était VRAIMENT prête. Un retour
      // à une étape connue d'avant « prête » rouvre l'annonce : le client sera
      // prévenu au vrai passage. Un mot inconnu ne rouvre rien (pas de double
      // notification sur un état qu'on ne comprend pas).
      if (!prete && !fini && preteAnnoncee && (rangEtat(etat) === 0 || rangEtat(etat) === 1)) {
        preteAnnoncee = false;
        essaisAnnonce = 0;
        // L'avance se recalculera au VRAI passage à « prête ».
        preteLe = null;
        avanceMinutes = null;
        this.logger.log(
          `Commande Flaix n° ${s.numero} : « prête » retirée dans Flaix (${s.etat} → ${etat}), annonce rouverte`,
        );
      }
      if (prete && !preteAnnoncee) {
        // Seulement quand on VOIT le passage à « prête » (une commande déjà
        // prête à son premier suivi n'est pas annoncée) ; une fois : les
        // nouveaux essais d'envoi gardent la même avance.
        if (!preteLe) {
          preteLe = maintenant;
          avanceMinutes = avanceEnMinutes({
            retraitPrevu: s.retraitPrevu ?? null,
            retraitAffiche: retraitAffiche ?? heureAfficheeVersDate(lu.retraitAffiche, autour),
            preteLe,
          });
        }
        const issue = await this.annoncer({ ...s, retraitAffiche, avanceMinutes });
        if (issue === 'echec') {
          essaisAnnonce += 1;
          if (essaisAnnonce >= MAX_ESSAIS_ENVOI) {
            preteAnnoncee = true;
            this.logger.error(
              `Commande Flaix ${s.numero} prête : notification abandonnée après ${essaisAnnonce} essais`,
            );
          }
        } else {
          preteAnnoncee = true;
        }
      }

      // Une annonce « prête » encore à retenter garde le rythme rapide : le
      // client attend sa notification maintenant, pas dans une minute.
      const rythme = preteAnnoncee ? RYTHME_APRES_PRETE_MS : RYTHME_AVANT_PRETE_MS;
      await this.prisma.suiviCommandeFlaix.update({
        where: { jeton: s.jeton },
        data: {
          etat,
          preteAnnoncee,
          essaisAnnonce,
          retraitAffiche,
          preteLe,
          avanceMinutes,
          termine: fini,
          ...(widget === 'COLLECTED' ? { remiseLe: maintenant } : {}),
          prochaineLecture: new Date(maintenant.getTime() + rythme),
        },
      });

      // La Live Activity n'est plus poussée ICI, au seul changement d'état :
      // un envoi raté n'était jamais rattrapé, ni une activité enregistrée
      // après le changement (audit Codex du 26/11/2026). `rattraperActivites`
      // pousse à chaque tour tant qu'une activité n'a pas reçu l'état courant.
      if (etat !== s.etat) this.logger.log(`Commande Flaix n° ${s.numero} : ${s.etat} → ${etat}`);
    } catch (e: unknown) {
      this.logger.error(`Surveillance Flaix : commande ${s.numero} non vérifiée (${String(e)})`);
    }
  }

  /**
   * FAIRE AVANCER LES LIVE ACTIVITIES — UN RATTRAPAGE, À CHAQUE TOUR
   * (audit Codex du 26/11/2026).
   *
   * Chaque activité retient le dernier état réellement reçu par l'iPhone
   * (`etatEnvoye`). Tant qu'il diffère de l'état courant de la commande, on
   * repousse : une erreur APNs passagère est reprise au tour suivant (15 s), et
   * une activité enregistrée APRÈS un changement reçoit l'état courant au tour
   * suivant. Au-delà d'une heure après la fin de la commande, on renonce.
   */
  async rattraperActivites(maintenant: Date): Promise<number> {
    if (!this.apns) return 0;
    // TOUTES LES ACTIVES, PAGE APRÈS PAGE (audit Codex du 30/11/2026). Avant :
    // les 200 premières, sans ordre ; à jour, elles restaient actives jusqu'à
    // une heure après la fin de la commande et occupaient toujours les mêmes
    // places — la 201e n'était jamais examinée. Une activité à jour ne coûte
    // plus qu'une lecture ; seuls les ENVOIS sont bornés par tour.
    const aPousser: {
      a: { id: string; pushToken: string };
      s: Suivi;
      etat: EtatLiveActivityFlaix;
    }[] = [];
    let apres: string | undefined;
    for (;;) {
      const page = await this.prisma.liveActivityFlaix.findMany({
        where: { status: LiveActivityStatus.ACTIVE, ...(apres ? { id: { gt: apres } } : {}) },
        include: { suivi: true },
        orderBy: { id: 'asc' },
        take: ACTIVITES_PAR_PAGE,
      });
      for (const a of page) {
        const s = a.suivi;
        if (s.termine && maintenant.getTime() - s.updatedAt.getTime() > ABANDON_APRES_FIN_MS) {
          await this.prisma.liveActivityFlaix.update({
            where: { id: a.id },
            data: { status: LiveActivityStatus.ENDED, endedAt: maintenant },
          });
          continue;
        }
        const etat = etatLiveActivity(s, maintenant);
        if (a.etatEnvoye === etat.status) continue;
        // En pause après des échecs : elle ne prend pas la place des suivantes.
        if ((this.pausesActivites.get(a.id)?.apres ?? 0) > maintenant.getTime()) continue;
        if (aPousser.length < ENVOIS_APNS_PAR_TOUR) aPousser.push({ a, s, etat });
      }
      if (page.length < ACTIVITES_PAR_PAGE || aPousser.length >= ENVOIS_APNS_PAR_TOUR) break;
      apres = page[page.length - 1].id;
    }
    let poussees = 0;
    await traiterEnParallele(aPousser, CONCURRENCE_APNS, async (x) => {
      if (await this.pousserActivite(x.a, x.s, x.etat, maintenant)) poussees += 1;
    });
    return poussees;
  }

  /** Un envoi APNs à une Live Activity ; `true` s'il est arrivé. */
  private async pousserActivite(
    a: { id: string; pushToken: string },
    s: Suivi,
    etat: EtatLiveActivityFlaix,
    maintenant: Date,
  ): Promise<boolean> {
    const apns = this.apns as ApnsService;
    const finale = etat.status === 'COLLECTED' || etat.status === 'CANCELLED';
    const r = await apns.sendLiveActivityUpdate(
      a.pushToken,
      finale ? 'end' : 'update',
      etat as unknown as Record<string, unknown>,
      finale
        ? { dismissalDate: new Date(maintenant.getTime() + VISIBLE_APRES_FIN_MS) }
        : { staleDate: new Date(maintenant.getTime() + PEREMPTION_MS) },
    );
    if (r.ok) {
      this.pausesActivites.delete(a.id);
      this.logger.log(`Live Activity Flaix n° ${s.numero} → ${etat.status}`);
      await this.prisma.liveActivityFlaix.update({
        where: { id: a.id },
        data: {
          etatEnvoye: etat.status,
          ...(finale ? { status: LiveActivityStatus.ENDED, endedAt: maintenant } : {}),
        },
      });
      return true;
    }
    if (r.tokenInvalid) {
      this.pausesActivites.delete(a.id);
      await this.prisma.liveActivityFlaix.update({
        where: { id: a.id },
        data: { status: LiveActivityStatus.STALE, endedAt: maintenant },
      });
    } else {
      // Passager : repris plus tard, après une pause qui double à chaque
      // échec (15 s, 30 s, 1 min… 5 min au plus).
      const essais = (this.pausesActivites.get(a.id)?.essais ?? 0) + 1;
      const pause = Math.min(PAUSE_APNS_MS * 2 ** (essais - 1), PAUSE_APNS_MAX_MS);
      if (this.pausesActivites.size >= 10_000) this.pausesActivites.clear();
      this.pausesActivites.set(a.id, { essais, apres: maintenant.getTime() + pause });
      this.logger.warn(
        `Live Activity Flaix n° ${s.numero} : APNs ${r.status} ${r.reason ?? ''}, essai ${essais}, nouvel essai dans ${Math.round(pause / 1000)} s`,
      );
    }
    return false;
  }

  /** Plus rien à envoyer à ces activités : on les clôt côté serveur. */
  private async fermerActivites(jeton: string): Promise<void> {
    await this.prisma.liveActivityFlaix.updateMany({
      where: { jeton, status: LiveActivityStatus.ACTIVE },
      data: { status: LiveActivityStatus.ENDED, endedAt: new Date() },
    });
  }

  private async annoncer(s: Suivi): Promise<IssueEnvoi> {
    if (!this.expoPush || !this.pushTokens) return 'personne';
    try {
      const jetons = await this.pushTokens.tokensForUsers([s.userId]);
      if (jetons.length === 0) {
        // Dit, et plus en silence (25/11/2026) : notifications refusées, ou
        // téléphone jamais enregistré — c'est la première chose à vérifier.
        this.logger.warn(
          `Commande Flaix ${s.numero} prête : aucun appareil enregistré pour ce client, notification impossible`,
        );
        return 'personne';
      }
      const { titre, corps } = texteAnnoncePrete({
        numero: s.numero,
        pointDeRetrait: s.pointDeRetrait,
        avanceMinutes: s.avanceMinutes ?? null,
      });
      const canaux = (await this.pushTokens.canauxCommandes?.(jetons)) ?? new Set<string>();
      const resultat = await this.expoPush.send(
        jetons.map((to) => ({
          to,
          ...(canaux.has(to) ? { channelId: CANAL_COMMANDES } : {}),
          title: titre,
          body: corps,
          sound: 'default' as const,
          // Même type qu'une commande BreakEat : l'app ouvre « Mes commandes ».
          data: { type: 'order_ready', source: 'flaix' },
        })),
      );
      if (resultat.invalidTokens.length > 0)
        await this.pushTokens.purgeInvalid(resultat.invalidTokens);
      // CE QUI EST PARTI, LIEU PAR LIEU (15/12/2026, demande de Rémi) : le point
      // de retrait tel que Flaix l'écrit, le lieu, et l'avance avec ses heures.
      this.logger.log(
        `Commande Flaix ${s.numero} prête : ${resultat.sent} appareil(s) prévenu(s) — lieu ${s.lieuFlaix ?? 'inconnu'}, point de retrait « ${s.pointDeRetrait ?? 'non donné'} », ${
          s.avanceMinutes ? `${s.avanceMinutes} min d’avance` : 'sans avance annoncée'
        } (prévu ${heureParis(s.retraitPrevu ?? null)}, affiché ${heureParis(s.retraitAffiche ?? null)})`,
      );
      // `send` ne lève jamais : zéro appareil atteint, c'est un échec à retenter.
      return resultat.sent > 0 ? 'envoyee' : 'echec';
    } catch (e: unknown) {
      this.logger.error(
        `Commande Flaix ${s.numero} prête, notification non envoyée (${String(e)})`,
      );
      return 'echec';
    }
  }
}
