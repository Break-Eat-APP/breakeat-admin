import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Interval } from '@nestjs/schedule';
import { EventStatus, VenueStatus } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { rattacherLesPointsDeRetrait } from '../../common/helpers/rattachement-buvettes';
import { requireOrgAccess, MANAGE_ROLES } from '../../common/helpers/require-org-access';
import {
  actionApercu,
  deciderDisparus,
  deciderImport,
  lireFluxMatchs,
  type EvenementMalRempli,
  nomCourtDuLieu,
  NOM_COURT_LIEU,
  type ActionApercu,
  type Decision,
  type OptionsBlasons,
} from './flux-matchs-flaix';
import { lireBibliotheque } from '../blasons/bibliotheque';
import { trouverBlason } from '../events/blasons';

/**
 * LE CALENDRIER FLAIX D'UN LIEU, IMPORTÉ TOUTES LES 10 MINUTES (24-25/11/2026).
 *
 * Avant : chaque match était saisi deux fois, dans Flaix puis dans BreakEat.
 * Le club colle le lien de son calendrier Flaix dans « Événements &
 * configuration », voit l'APERÇU (ce qui serait créé, relié, mis à jour), puis
 * ACTIVE la synchronisation de ce lieu (`Venue.flaixFluxActif`). Ensuite, toutes
 * les 5 minutes (chaque minute le jour du match depuis le 17/12/2026), les événements se créent, se mettent à jour et s'annulent
 * seuls. Les règles vivent dans `flux-matchs-flaix.ts` ; ici, on lit et on écrit.
 *
 * `FLAIX_FLUX_IMPORT` reste un interrupteur GÉNÉRAL de secours : `arret` coupe
 * tout, `journal` lit sans écrire ; vide ou `actif`, chaque lieu suit son
 * propre réglage.
 *
 * Une panne de Flaix n'arrête rien : un lieu qui ne répond pas garde ses
 * événements, et sera relu au passage suivant. ADR-0018.
 */

// TOUTES LES 5 MINUTES (28/11/2026, Rémi) : une commande fermée dans Flaix doit
// se voir vite dans l'app. Le cahier des charges prévoyait 5 à 10 min ; l'ETag
// évite de relire un flux qui n'a pas changé.
//
// CHAQUE MINUTE LE JOUR DU MATCH (17/12/2026, Rémi) : une heure de fin avancée
// dans Flaix (22 h 30 → 22 h) doit fermer la commande à l'heure, pas jusqu'à
// cinq minutes plus tard. Un lieu qui a un événement dans la journée (de
// `AVANT_DEBUT_MS` avant son début à `APRES_FIN_MS` après sa fin) est relu à
// chaque minute ; les autres, toutes les 5 minutes. Flaix sert ce flux avec
// `Cache-Control: max-age=60` et un ETag : une lecture par minute est prévue.
const INTERVALLE_MS = 60_000;
const INTERVALLE_CALME_MS = 5 * 60_000;
/** La commande ouvre le matin du match (08:00) : un match à 22 h est suivi dès 06 h. */
const AVANT_DEBUT_MS = 16 * 3600_000;
/** Après la fin : une fin repoussée dans Flaix rouvre la commande à temps. */
const APRES_FIN_MS = 60 * 60_000;
const DELAI_REPONSE_MS = 10_000;

export type ModeImport = 'actif' | 'journal' | 'arret';

export interface BilanLieu {
  venueId: string;
  lieu: string;
  crees: number;
  modifies: number;
  erreur?: string;
}

/** Un événement du flux, tel que l'écran d'aperçu le montre. */
export interface LigneApercu {
  cle: string;
  nom: string;
  debut: string;
  fin: string;
  ouvreLe: string | null;
  affiche: string | null;
  annule: boolean;
  action: ActionApercu;
  /** L'événement BreakEat concerné (adopté, mis à jour), s'il existe. */
  eventId: string | null;
  raison: string | null;
}

export interface ReglageFluxLieu {
  lieu: string | null;
  actif: boolean;
  /** La dernière lecture réussie du flux (18/12/2026). */
  luLe?: string | null;
  /** La dernière erreur de lecture, et quand. */
  erreur?: string | null;
  erreurLe?: string | null;
}

/**
 * L'ERREUR DE LECTURE, DITE AU CLUB (18/12/2026). Elle est gardée en base et
 * montrée dans la console : en français, sans détail technique. Rien de
 * secret là-dedans (le flux est public, sans clé).
 */
export function messageErreurFlux(e: unknown): string {
  const nom = e instanceof Error ? e.name : '';
  const texte = e instanceof Error ? e.message : String(e);
  if (nom === 'TimeoutError' || nom === 'AbortError') return 'Flaix n’a pas répondu à temps (10 s).';
  // Une panne de NOTRE base : le texte de Prisma est technique, il reste au journal.
  if (nom.startsWith('PrismaClient')) return 'BreakEat n’a pas pu enregistrer le calendrier.';
  if (/fetch failed|ECONNREFUSED|ENOTFOUND|EAI_AGAIN|ECONNRESET/i.test(texte)) return 'Flaix est injoignable.';
  return texte.slice(0, 300);
}

/**
 * Des événements que Flaix cite sans nom ou sans heure de début (21/12/2026) :
 * le club les complète dans Flaix. Nommés quand on connaît leur nom.
 */
export function messageEvenementsMalRemplis(malRemplis: EvenementMalRempli[]): string {
  const noms = malRemplis.flatMap((m) => (m.nom ? [`« ${m.nom} »`] : []));
  const lesquels = noms.length > 0 ? ` (${noms.slice(0, 3).join(', ')})` : '';
  return malRemplis.length === 1
    ? `1 événement est mal rempli dans Flaix${lesquels}. Vérifie son nom et son heure de début.`
    : `${malRemplis.length} événements sont mal remplis dans Flaix${lesquels}. Vérifie leur nom et leur heure de début.`;
}

/** Des événements lus chez Flaix mais non écrits chez nous (21/12/2026). */
export function messageEvenementsNonEcrits(n: number): string {
  return n === 1
    ? '1 événement n’a pas pu être enregistré.'
    : `${n} événements n’ont pas pu être enregistrés.`;
}

@Injectable()
export class ImportMatchsFlaixService {
  private readonly logger = new Logger(ImportMatchsFlaixService.name);
  private enCours = false;
  /** L'ETag de la dernière réponse lue, par lieu : rien à refaire si rien n'a changé. */
  private readonly etags = new Map<string, string>();
  /**
   * Les identifiants Flaix du dernier flux lu, par lieu (06/12/2026) : quand
   * Flaix répond « inchangé » (304), un événement sorti du flux AVANT son début
   * peut avoir commencé depuis — `deciderDisparus` le repasse avec cette liste.
   */
  private readonly clesLues = new Map<string, string[]>();
  /** Quand chaque lieu a été lu pour la dernière fois (17/12/2026). */
  private readonly dernierPassage = new Map<string, number>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  get mode(): ModeImport {
    const m = (this.config.get<string>('app.flaix.fluxImport') || 'actif').toLowerCase();
    return m === 'journal' || m === 'arret' ? m : 'actif';
  }

  private get base(): string {
    return (this.config.get<string>('app.flaix.fluxUrl') || 'https://flaix.bo.synertic.net/api/public/lieux').replace(
      /\/+$/,
      '',
    );
  }

  @Interval(INTERVALLE_MS)
  async tourner(): Promise<void> {
    if (this.mode === 'arret' || this.enCours) return;
    this.enCours = true;
    try {
      const maintenant = new Date();
      await this.importerTout(maintenant, await this.lieuxALire(maintenant));
    } catch (e: unknown) {
      this.logger.error(`Import du flux Flaix : ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      this.enCours = false;
    }
  }

  /**
   * Les lieux à relire à ce passage (17/12/2026) : chaque minute un lieu qui a
   * un événement dans la journée, toutes les 5 minutes les autres.
   */
  async lieuxALire(maintenant: Date): Promise<(venueId: string) => boolean> {
    const t = maintenant.getTime();
    const duJour = await this.prisma.event.findMany({
      where: {
        isPermanentContainer: false,
        status: { notIn: [EventStatus.ENDED, EventStatus.CANCELLED] },
        startAt: { lte: new Date(t + AVANT_DEBUT_MS) },
        endAt: { gte: new Date(t - APRES_FIN_MS) },
        venue: { flaixFluxActif: true },
      },
      select: { venueId: true },
      distinct: ['venueId'],
    });
    const serres = new Set(duJour.map((e) => e.venueId));
    return (venueId) => serres.has(venueId) || t - (this.dernierPassage.get(venueId) ?? 0) >= INTERVALLE_CALME_MS;
  }

  /**
   * Les lieux dont la synchronisation est active, l'un après l'autre — tous,
   * ou ceux que `aLire` retient.
   */
  async importerTout(maintenant: Date, aLire: (venueId: string) => boolean = () => true): Promise<BilanLieu[]> {
    const lieux = await this.prisma.venue.findMany({
      where: {
        flaixEnabled: true,
        flaixFluxActif: true,
        flaixVenueId: { not: null },
        status: VenueStatus.ACTIVE,
      },
      select: { id: true, organizationId: true, flaixVenueId: true },
    });
    const bilans: BilanLieu[] = [];
    for (const v of lieux) {
      if (!aLire(v.id)) continue;
      this.dernierPassage.set(v.id, maintenant.getTime());
      const lieu = (v.flaixVenueId ?? '').trim();
      if (!NOM_COURT_LIEU.test(lieu)) {
        bilans.push({ venueId: v.id, lieu, crees: 0, modifies: 0, erreur: 'identifiant Flaix invalide' });
        await this.noterLecture(v.id, maintenant, 'identifiant Flaix invalide');
        continue;
      }
      bilans.push(await this.synchroniserLieu(v.id, v.organizationId, lieu, maintenant));
    }
    return bilans;
  }

  /**
   * Lit le flux d'un lieu, l'écrit chez nous, PUIS note la fraîcheur. Notée
   * avant l'écriture (jusqu'au 21/12/2026), elle disait « Flaix lu » alors
   * qu'un événement n'avait pas été enregistré. Ne lève jamais : l'erreur est
   * dans le bilan.
   */
  private async synchroniserLieu(
    venueId: string,
    organizationId: string,
    lieu: string,
    maintenant: Date,
  ): Promise<BilanLieu> {
    let bilan: BilanLieu;
    try {
      const json = await this.lire(lieu, true);
      bilan =
        json === null
          ? await this.terminerLesDisparus(venueId, organizationId, lieu, maintenant)
          : await this.importerLieu(venueId, organizationId, lieu, json, maintenant);
    } catch (e: unknown) {
      // Sans oublier l'ETag, Flaix répondrait « inchangé » au passage suivant :
      // une réponse lue mais jamais importée passerait pour à jour.
      this.etags.delete(lieu);
      this.logger.warn(`Flux Flaix « ${lieu} » : ${e instanceof Error ? e.message : String(e)}`);
      bilan = { venueId, lieu, crees: 0, modifies: 0, erreur: messageErreurFlux(e) };
    }
    await this.noterLecture(venueId, maintenant, bilan.erreur ?? null);
    return bilan;
  }

  /**
   * LA FRAÎCHEUR, NOTÉE À CHAQUE PASSAGE (18/12/2026) : tout lu et enregistré
   * (200 ou 304), ou l'erreur. Un échec d'écriture ici n'arrête pas la
   * synchronisation.
   */
  private async noterLecture(venueId: string, maintenant: Date, erreur: string | null): Promise<void> {
    try {
      await this.prisma.venue.update({
        where: { id: venueId },
        data: erreur
          ? { flaixFluxErreur: erreur, flaixFluxErreurLe: maintenant }
          : { flaixFluxLuLe: maintenant },
      });
    } catch (e: unknown) {
      this.logger.warn(`Fraîcheur du flux Flaix non notée (${venueId}) : ${e instanceof Error ? e.message : String(e)}`);
    }
  }

  /**
   * Lit le flux d'un lieu. `null` = inchangé depuis la dernière lecture
   * (seulement avec `avecEtag` : l'aperçu relit toujours tout).
   */
  private async lire(lieu: string, avecEtag: boolean): Promise<unknown> {
    // La synchronisation lit AUSSI les terminés (17/12/2026) : sans eux, un
    // événement dont l'heure de fin est avancée à une heure passée sort du flux
    // avant que BreakEat ait vu la nouvelle heure. L'aperçu, lui, n'en a que
    // faire : il ne montre que ce qui viendra.
    const adresse = `${this.base}/${encodeURIComponent(lieu)}/evenements${avecEtag ? '?inclureTermines=1' : ''}`;
    const etag = avecEtag ? this.etags.get(lieu) : undefined;
    const res = await fetch(adresse, {
      headers: { Accept: 'application/json', ...(etag ? { 'If-None-Match': etag } : {}) },
      signal: AbortSignal.timeout(DELAI_REPONSE_MS),
      redirect: 'error',
    });
    if (res.status === 304) return null;
    if (res.status === 404) throw new Error('lieu inconnu chez Flaix (404)');
    if (!res.ok) throw new Error(`réponse ${res.status}`);
    const json: unknown = await res.json();
    const nouveau = res.headers.get('etag');
    // L'ETag n'est retenu que si l'on écrit : en mode journal, rien n'a été
    // écrit, et le retour en actif doit relire tout le flux.
    if (avecEtag && nouveau && this.mode === 'actif') this.etags.set(lieu, nouveau);
    return json;
  }

  /**
   * LES BLASONS AUTOMATIQUES (29/11/2026) : les noms de l'hôte (lieu, club),
   * pour reconnaître l'adversaire dans « Gap vs Rouen », et la bibliothèque.
   */
  private async optionsBlasons(venueId: string): Promise<OptionsBlasons> {
    const [lieu, bibliotheque] = await Promise.all([
      this.prisma.venue.findUnique({
        where: { id: venueId },
        select: { name: true, organization: { select: { name: true, sport: true, ligue: true } } },
      }),
      lireBibliotheque(this.prisma),
    ]);
    return {
      domicile: [lieu?.name, lieu?.organization?.name],
      blasonDe: (adversaire, hote) =>
        trouverBlason(adversaire, bibliotheque, hote, {
          sport: lieu?.organization?.sport,
          ligue: lieu?.organization?.ligue,
        }),
    };
  }

  private evenementsDuLieu(venueId: string) {
    return this.prisma.event.findMany({
      where: { venueId },
      select: {
        id: true,
        flaixEventId: true,
        name: true,
        startAt: true,
        endAt: true,
        status: true,
        isPermanentContainer: true,
        flaixOrderUrl: true,
        opponentName: true,
        opponentLogoUrl: true,
        competition: true,
        posterUrl: true,
        ordersOpenAt: true,
        flaixCommandeFermeeLe: true,
      },
    });
  }

  /** Applique (ou journalise) les décisions pour un lieu. */
  async importerLieu(
    venueId: string,
    organizationId: string,
    lieu: string,
    json: unknown,
    maintenant: Date,
  ): Promise<BilanLieu> {
    const flux = lireFluxMatchs(json);
    if (!flux) throw new Error('réponse illisible (pas de liste « evenements »)');
    for (const raison of flux.ecartes) this.logger.warn(`Flux Flaix « ${lieu} », écarté — ${raison}`);

    const existants = await this.evenementsDuLieu(venueId);
    // Un événement mal rempli est toujours CITÉ par Flaix : écarté de l'import,
    // il ne doit pas passer pour terminé, sinon la commande se ferme en plein
    // match (21/12/2026). Déjà fini, il n'intéresse plus personne.
    const malRemplis = flux.malRemplis.filter((m) => !m.fin || m.fin > maintenant);
    const cles = [...flux.evenements.map((f) => f.cle), ...flux.malRemplis.flatMap((m) => m.cles)];
    // Sans aucun identifiant, il peut être n'importe lequel : on ne ferme rien
    // à ce passage. L'heure de fin prévue, elle, ferme toujours.
    const tousReconnus = malRemplis.every((m) => m.cles.length > 0);
    if (tousReconnus) this.clesLues.set(lieu, cles);
    else this.clesLues.delete(lieu);
    const decisions = [
      ...deciderImport(flux.evenements, existants, maintenant, await this.optionsBlasons(venueId)),
      // Ceux que Flaix a terminés : sortis du flux après leur début (06/12/2026).
      ...(tousReconnus ? deciderDisparus(cles, existants, maintenant) : []),
    ];
    const bilan = await this.appliquer(venueId, organizationId, lieu, decisions);
    if (malRemplis.length > 0) {
      // Tant que ce n'est pas complété, relire en entier : sur un « inchangé »
      // (304), la console dirait à tort que c'est rattrapé.
      this.etags.delete(lieu);
      bilan.erreur = [bilan.erreur, messageEvenementsMalRemplis(malRemplis)].filter(Boolean).join(' ');
    }
    return bilan;
  }

  /**
   * Flaix répond « inchangé » (304) : seuls les événements déjà sortis du flux
   * peuvent avoir commencé depuis le dernier passage. Sans liste connue (le
   * serveur vient de démarrer), rien : il n'y a pas d'ETag non plus.
   */
  private async terminerLesDisparus(
    venueId: string,
    organizationId: string,
    lieu: string,
    maintenant: Date,
  ): Promise<BilanLieu> {
    const cles = this.clesLues.get(lieu);
    if (!cles) return { venueId, lieu, crees: 0, modifies: 0 };
    const decisions = deciderDisparus(cles, await this.evenementsDuLieu(venueId), maintenant);
    return this.appliquer(venueId, organizationId, lieu, decisions);
  }

  /** Écrit (ou journalise) les décisions d'un lieu, une par une. */
  private async appliquer(
    venueId: string,
    organizationId: string,
    lieu: string,
    decisions: Decision[],
  ): Promise<BilanLieu> {
    const ecrire = this.mode === 'actif';
    const bilan: BilanLieu = { venueId, lieu, crees: 0, modifies: 0 };
    let rates = 0;

    for (const d of decisions) {
      if (d.type === 'ignorer') continue;
      this.journaliser(lieu, d, ecrire);
      if (!ecrire) continue;
      try {
        if (d.type === 'creer') {
          await this.prisma.$transaction(async (tx) => {
            const ev = await tx.event.create({ data: { organizationId, venueId, ...d.data } });
            // Comme une création à la main : les points de retrait du club,
            // d'office (ADR-0009).
            await rattacherLesPointsDeRetrait(tx, ev.id, organizationId);
          });
          bilan.crees += 1;
        } else {
          await this.prisma.event.update({ where: { id: d.eventId }, data: d.data });
          bilan.modifies += 1;
        }
      } catch (e: unknown) {
        // Un événement raté n'arrête pas les autres ; il sera repris au passage
        // suivant — à condition d'oublier l'ETag, sinon Flaix répondrait
        // « inchangé » (304) et l'écriture ne serait jamais retentée (17/12/2026).
        rates += 1;
        this.logger.error(
          `Flux Flaix « ${lieu} », événement ${d.cle} non écrit : ${e instanceof Error ? e.message : String(e)}`,
        );
      }
    }
    if (rates > 0) {
      this.etags.delete(lieu);
      bilan.erreur = messageEvenementsNonEcrits(rates);
    }
    return bilan;
  }

  // ─── Le réglage du club, depuis « Événements & configuration » ──────────

  private async lieuDuClub(userId: string, orgId: string, venueId: string) {
    await requireOrgAccess(this.prisma, userId, orgId, MANAGE_ROLES);
    const venue = await this.prisma.venue.findFirst({
      where: { id: venueId, organizationId: orgId },
      select: {
        id: true,
        organizationId: true,
        flaixEnabled: true,
        flaixVenueId: true,
        flaixFluxActif: true,
        flaixFluxLuLe: true,
        flaixFluxErreur: true,
        flaixFluxErreurLe: true,
      },
    });
    // Un lieu d'un autre club est traité comme inexistant.
    if (!venue) throw new NotFoundException('Lieu introuvable.');
    return venue;
  }

  async reglage(userId: string, orgId: string, venueId: string): Promise<ReglageFluxLieu> {
    const v = await this.lieuDuClub(userId, orgId, venueId);
    return {
      lieu: v.flaixVenueId,
      actif: v.flaixFluxActif,
      luLe: v.flaixFluxLuLe?.toISOString() ?? null,
      erreur: v.flaixFluxErreur,
      erreurLe: v.flaixFluxErreurLe?.toISOString() ?? null,
    };
  }

  private nomCourtOuErreur(lien: string): string {
    const nom = nomCourtDuLieu(lien);
    if (!nom) {
      throw new BadRequestException(
        'Lien Flaix non reconnu. Colle le lien de ta page événements Flaix (…/l/ton-lieu) ou le nom court du lieu.',
      );
    }
    return nom;
  }

  /** Ce que la synchronisation ferait, SANS rien écrire. */
  async apercu(
    userId: string,
    orgId: string,
    venueId: string,
    lien: string,
    maintenant: Date = new Date(),
  ): Promise<{ lieu: string; evenements: LigneApercu[] }> {
    await this.lieuDuClub(userId, orgId, venueId);
    const lieu = this.nomCourtOuErreur(lien);
    let json: unknown;
    try {
      json = await this.lire(lieu, false);
    } catch (e: unknown) {
      throw new BadRequestException(
        `Le calendrier Flaix de « ${lieu} » n’a pas pu être lu (${e instanceof Error ? e.message : String(e)}).`,
      );
    }
    const flux = lireFluxMatchs(json);
    if (!flux) throw new BadRequestException('La réponse de Flaix est illisible.');
    const decisions = deciderImport(
      flux.evenements,
      await this.evenementsDuLieu(venueId),
      maintenant,
      await this.optionsBlasons(venueId),
    );
    return {
      lieu,
      evenements: flux.evenements.map((f, i) => {
        const d = decisions[i];
        return {
          cle: f.cle,
          nom: f.nom,
          debut: f.debut.toISOString(),
          fin: f.fin.toISOString(),
          ouvreLe: f.ouvreLe ? f.ouvreLe.toISOString() : null,
          affiche: f.affiche,
          annule: f.annule,
          action: actionApercu(d),
          eventId: d.type === 'modifier' ? d.eventId : null,
          raison: d.type === 'ignorer' ? d.raison : null,
        };
      }),
    };
  }

  /**
   * Enregistre le lien et active (ou coupe) la synchronisation du lieu. À
   * l'activation, une première synchronisation part tout de suite : le club
   * voit ses événements sans attendre dix minutes.
   */
  async regler(
    userId: string,
    orgId: string,
    venueId: string,
    params: { lien?: string | null; actif: boolean },
    maintenant: Date = new Date(),
  ): Promise<ReglageFluxLieu & { bilan?: BilanLieu }> {
    const v = await this.lieuDuClub(userId, orgId, venueId);
    const saisi = params.lien?.trim();
    const lieu = saisi ? this.nomCourtOuErreur(saisi) : v.flaixVenueId;
    if (params.actif && !v.flaixEnabled) {
      throw new BadRequestException(
        'Ce lieu ne passe pas par Flaix : il faut d’abord activer « Passer la commande à Flaix ».',
      );
    }
    if (params.actif && !lieu) throw new BadRequestException('Colle d’abord le lien de ton calendrier Flaix.');

    await this.prisma.venue.update({
      where: { id: venueId },
      data: { flaixVenueId: lieu, flaixFluxActif: params.actif },
    });
    this.logger.log(
      `Calendrier Flaix « ${lieu ?? '—'} » ${params.actif ? 'activé' : 'coupé'} pour le lieu ${venueId} par ${userId}`,
    );

    if (!params.actif || !lieu) return { lieu, actif: params.actif };
    this.etags.delete(lieu);
    // En cas d'échec, le réglage reste enregistré et la synchronisation
    // reprendra au passage suivant.
    return { lieu, actif: true, bilan: await this.synchroniserLieu(venueId, v.organizationId, lieu, maintenant) };
  }

  private journaliser(lieu: string, d: Exclude<Decision, { type: 'ignorer' }>, ecrit: boolean): void {
    const prefixe = ecrit ? 'Flux Flaix' : 'Flux Flaix (journal, rien écrit)';
    if (d.type === 'creer') {
      this.logger.log(
        `${prefixe} « ${lieu} » : création de « ${d.data.name} » (${d.cle}) le ${d.data.startAt.toISOString()}`,
      );
    } else {
      this.logger.log(
        `${prefixe} « ${lieu} » : ${d.adopte ? 'adoption' : 'mise à jour'} de ${d.eventId} (${d.cle}) — ${Object.keys(d.data).join(', ')}`,
      );
    }
  }
}
