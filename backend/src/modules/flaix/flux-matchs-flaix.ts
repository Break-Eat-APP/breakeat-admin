import { EventStatus } from '@prisma/client';
import { verifierLienFlaix } from '../events/lien-flaix';
import { completerLienFlaix } from '../../common/helpers/completer-lien-flaix';
import { verifierAffiche } from '../events/image-distante';
import { nettoyerNomAdversaire } from '../events/adversaire';
import { equipesDuNom } from '../events/blasons';
import { extraireCompetition } from '../events/competition';

/**
 * LE FLUX DES MATCHS FLAIX — LECTURE ET DÉCISIONS (24/11/2026).
 *
 * Flaix publie, par lieu, la liste de ses événements en JSON
 * (`GET <FLAIX_FLUX_URL>/<lieu>/evenements`, cahier des charges B,
 * `brain/FLAIX_FLUX_EVENEMENTS_CAHIER_DES_CHARGES.md`). Ce fichier ne parle à
 * personne : il LIT une réponse et DÉCIDE quoi faire de chaque événement. Le
 * service (`import-matchs-flaix.service.ts`) applique ces décisions en base.
 *
 * Séparé pour être testé sans base ni réseau : c'est ici que vivent les règles
 * qui pourraient abîmer un calendrier (doublons, annulations, liens).
 *
 * ── LES RÈGLES ─────────────────────────────────────────────────────────
 *
 *  · Un événement se reconnaît à son identifiant Flaix (`idInterne`, à défaut
 *    `id`). Jamais par son nom : un nom se corrige.
 *  · Un événement SAISI À LA MAIN avant l'import est ADOPTÉ, pas doublé, s'il
 *    est le seul du lieu à avoir le même lien de commande, ou à défaut à
 *    commencer à 3 h près.
 *  · Annulé chez Flaix → annulé chez nous. Un événement qui DISPARAÎT du flux
 *    AVANT son début n'est pas touché : on ne sait pas distinguer « annulé »
 *    d'« oublié ».
 *  · Un événement importé qui disparaît du flux APRÈS son début a été TERMINÉ
 *    dans Flaix (06/12/2026) : sa fin est ramenée à maintenant
 *    (`deciderDisparus`). S'il revient dans le flux, la fin de Flaix reprend.
 *    Un événement que Flaix cite encore, même mal rempli (sans nom ou sans
 *    début), n'a PAS disparu : on ne le ferme pas (21/12/2026).
 *  · L'HEURE DE FIN CHANGÉE DANS FLAIX, même avancée à une heure déjà passée
 *    (17/12/2026) : le flux est lu avec `inclureTermines=1`, sinon Flaix
 *    retire l'événement dès sa fin passée et BreakEat ne voit jamais la
 *    nouvelle heure. Le 13/12, « jukuk » au Dôme, avancé à 13 h–14 h dans
 *    Flaix, est resté ouvert dans l'app jusqu'à 20 h 32.
 *  · Un événement terminé ou annulé chez nous n'est plus modifié.
 *  · Flaix ne donne pas d'adversaire, d'affiche ? On garde ce que le club a mis.
 *  · Le lien de commande garde les ÉTIQUETTES d'identité (`[#mail]`…) : sans
 *    elles, Flaix ne reçoit plus l'e-mail du client, et ses commandes
 *    n'apparaissent plus dans « Mes commandes ». Un lien déjà en place qui mène
 *    à la même page est conservé tel quel ; un lien neuf reçoit le modèle.
 *  · L'heure d'ouverture de la commande (`commande.ouvreLe`) EST reprise
 *    (décision de Rémi du 25/11/2026 : « on s'adapte à lui ») et l'emporte sur
 *    l'heure du lieu (`Event.ordersOpenAt`, `fenetre-commande.ts`). Nulle chez
 *    Flaix : nulle chez nous, et l'heure du lieu reprend.
 */

/** Les étiquettes d'identité ajoutées à un lien de commande neuf. */
export const ETIQUETTES_IDENTITE =
  'firstname=[#firstname]&lastname=[#lastname]&mail=[#mail]&phone=[#Votre portable]';

/** À 3 h près : la tolérance d'adoption d'un événement saisi à la main. */
const ECART_ADOPTION_MS = 3 * 3600_000;
/** Sans heure de fin, un événement dure 3 h. */
const DUREE_PAR_DEFAUT_MS = 3 * 3600_000;

/** Un événement du flux, lu et vérifié. */
export interface EvenementFlux {
  /** L'identifiant Flaix stable. */
  cle: string;
  nom: string;
  debut: Date;
  fin: Date;
  adversaire: string | null;
  affiche: string | null;
  /** Le lien de commande, nu (sans étiquettes), vérifié ; null s'il manque. */
  lien: string | null;
  annule: boolean;
  /** L'heure d'ouverture de la commande donnée par Flaix, ou null. */
  ouvreLe: Date | null;
  /** `commande.ouverte` de Flaix (28/11/2026) ; null si absent. */
  ouverte: boolean | null;
  /** `equipeDomicile` de Flaix (29/11/2026) : sert à reconnaître l'hôte dans le nom. */
  domicile: string | null;
}

/** Un événement que Flaix cite sans nom, sans début ou sans identifiant : pas importé. */
export interface EvenementMalRempli {
  /** Tous ses identifiants connus ; vide si Flaix n'en donne aucun. */
  cles: string[];
  nom: string | null;
  fin: Date | null;
}

export interface FluxLu {
  lieu: string;
  evenements: EvenementFlux[];
  /** Cités par Flaix mais pas importés (21/12/2026) : à ne pas prendre pour des disparus. */
  malRemplis: EvenementMalRempli[];
  /** Les événements écartés, et pourquoi (pour les journaux). */
  ecartes: string[];
}

function texte(v: unknown): string | null {
  return typeof v === 'string' && v.trim() ? v.trim() : null;
}

function date(v: unknown): Date | null {
  const t = texte(v);
  if (!t) return null;
  const d = new Date(t);
  return Number.isNaN(d.getTime()) ? null : d;
}

function estAnnule(statut: unknown): boolean {
  const s = texte(statut)?.toLowerCase() ?? '';
  return s.startsWith('annul') || s.startsWith('cancel');
}

/**
 * Lit une réponse du flux. Rend `null` si elle n'a pas la forme attendue — on
 * n'importe rien plutôt que d'importer de travers. Un événement illisible est
 * écarté seul, avec sa raison.
 */
export function lireFluxMatchs(json: unknown): FluxLu | null {
  if (!json || typeof json !== 'object') return null;
  const racine = json as Record<string, unknown>;
  if (!Array.isArray(racine.evenements)) return null;
  const lieu = racine.lieu as Record<string, unknown> | undefined;
  const lieuId = texte(lieu?.id) ?? '';

  const evenements: EvenementFlux[] = [];
  const malRemplis: EvenementMalRempli[] = [];
  const ecartes: string[] = [];
  for (const brut of racine.evenements as unknown[]) {
    if (!brut || typeof brut !== 'object') {
      malRemplis.push({ cles: [], nom: null, fin: null });
      ecartes.push('? : entrée illisible');
      continue;
    }
    const e = brut as Record<string, unknown>;
    const cle =
      typeof e.idInterne === 'number' && Number.isFinite(e.idInterne)
        ? String(e.idInterne)
        : texte(e.idInterne) ?? texte(e.id) ?? (typeof e.id === 'number' ? String(e.id) : null);
    const nom = texte(e.nom);
    const debut = date(e.debut);
    if (!cle || !nom || !debut) {
      ecartes.push(`${cle ?? '?'} : identifiant, nom ou début manquant`);
      // Les deux identifiants : l'un des deux peut être celui qui manque.
      const cles = [e.idInterne, e.id].flatMap((v) =>
        typeof v === 'number' && Number.isFinite(v) ? [String(v)] : (texte(v) ?? []),
      );
      malRemplis.push({ cles, nom, fin: date(e.fin) });
      continue;
    }
    let fin = date(e.fin);
    if (!fin || fin.getTime() <= debut.getTime()) {
      fin = new Date(debut.getTime() + DUREE_PAR_DEFAUT_MS);
    }

    const commande = e.commande as Record<string, unknown> | undefined;
    const lienBrut = texte(commande?.lien) ?? texte(e.lienCommande);
    let lien: string | null = null;
    if (lienBrut) {
      const v = verifierLienFlaix(lienBrut);
      if (v.valide) lien = v.url;
      else ecartes.push(`${cle} : lien de commande refusé (${v.raison})`);
    }

    const afficheObj = e.affiche as Record<string, unknown> | string | null | undefined;
    const afficheBrute =
      typeof afficheObj === 'string' ? texte(afficheObj) : texte(afficheObj?.png) ?? texte(afficheObj?.url);
    let affiche: string | null = null;
    if (afficheBrute) {
      const v = verifierAffiche(afficheBrute);
      if (v.valide) affiche = v.url;
    }

    evenements.push({
      cle,
      nom: nom.slice(0, 200),
      debut,
      fin,
      adversaire: nettoyerNomAdversaire(texte(e.adversaire)),
      affiche,
      lien,
      annule: estAnnule(e.statut),
      ouvreLe: date(commande?.ouvreLe) ?? date(e.ouvertureCommande),
      // « La commande est-elle ouverte, maintenant ? » selon Flaix (28/11/2026) :
      // c'est ainsi qu'une fermeture décidée dans ses réglages arrive chez nous.
      ouverte: typeof commande?.ouverte === 'boolean' ? commande.ouverte : null,
      domicile: texte(e.equipeDomicile),
    });
  }
  return { lieu: lieuId, evenements, malRemplis, ecartes };
}

/** Le lien nu : origine et chemin, sans requête ni fragment (étiquettes). */
export function cheminDuLien(lien: string | null | undefined): string | null {
  if (!lien) return null;
  const coupe = lien.split(/[?#]/)[0];
  return coupe.replace(/\/+$/, '').toLowerCase() || null;
}

/**
 * Le lien de commande à enregistrer : complété de `topbar=0` et des
 * étiquettes d'identité qui manquent (28/11/2026, `completer-lien-flaix.ts`).
 */
export function lienAvecEtiquettes(lien: string): string {
  return completerLienFlaix(lien);
}

/** Un événement du lieu, tel que l'import a besoin de le connaître. */
export interface EvenementExistant {
  id: string;
  flaixEventId: string | null;
  name: string;
  startAt: Date;
  endAt: Date;
  status: EventStatus;
  isPermanentContainer: boolean;
  flaixOrderUrl: string | null;
  opponentName: string | null;
  opponentLogoUrl: string | null;
  /** La compétition (30/11/2026) : complétée d'après le nom, jamais écrasée. */
  competition?: string | null;
  posterUrl: string | null;
  ordersOpenAt: Date | null;
  flaixCommandeFermeeLe: Date | null;
}

export interface ChampsEvenement {
  name?: string;
  startAt?: Date;
  endAt?: Date;
  status?: EventStatus;
  flaixEventId?: string;
  flaixOrderUrl?: string;
  opponentName?: string;
  opponentLogoUrl?: string;
  competition?: string;
  posterUrl?: string;
  ordersOpenAt?: Date | null;
  flaixCommandeFermeeLe?: Date | null;
}

/**
 * Ce que l'import sait du lieu pour compléter l'adversaire et son blason
 * (29/11/2026) : les noms de l'hôte, et la recherche dans la bibliothèque.
 */
export interface OptionsBlasons {
  /** Les noms de l'équipe qui reçoit (lieu, club) : elle n'est pas l'adversaire. */
  domicile?: (string | null | undefined)[];
  /**
   * Le blason d'un adversaire d'après la bibliothèque, ou null. `hote` : les
   * noms de l'équipe qui reçoit, pour départager deux clubs de même nom.
   */
  blasonDe?: (adversaire: string, hote: (string | null | undefined)[]) => string | null;
}

/**
 * LA COMMANDE FERMÉE PAR FLAIX (28/11/2026).
 *
 * Flaix dit `ouverte: false` AVANT l'ouverture (rien d'anormal) comme APRÈS une
 * fermeture décidée dans ses réglages. Seul le second cas ferme chez nous : la
 * commande est fermée si Flaix dit `false` ET que son heure d'ouverture est
 * passée (ou qu'il n'en donne pas). `true` rouvre ; un champ absent ne change rien.
 *
 * Rend la valeur à écrire : la date de fermeture (gardée si déjà connue), `null`
 * pour rouvrir, `undefined` pour ne rien toucher.
 */
export function fermetureFlaix(
  f: Pick<EvenementFlux, 'ouverte' | 'ouvreLe'>,
  dejaFermeeLe: Date | null,
  maintenant: Date,
): Date | null | undefined {
  if (f.ouverte === true) return null;
  if (f.ouverte !== false) return undefined;
  const ouvertureAtteinte = !f.ouvreLe || f.ouvreLe.getTime() <= maintenant.getTime();
  return ouvertureAtteinte ? (dejaFermeeLe ?? maintenant) : null;
}

export type Decision =
  | { type: 'creer'; cle: string; data: Required<Pick<ChampsEvenement, 'name' | 'startAt' | 'endAt' | 'flaixEventId'>> & ChampsEvenement }
  | { type: 'modifier'; cle: string; eventId: string; data: ChampsEvenement; adopte: boolean }
  | { type: 'ignorer'; cle: string; raison: string };

const FIGES: EventStatus[] = [EventStatus.ENDED, EventStatus.CANCELLED];

/**
 * Ce qu'il faut faire de chaque événement du flux, au vu de ceux du lieu.
 * Ne décide RIEN pour un événement absent du flux.
 */
export function deciderImport(
  flux: EvenementFlux[],
  existants: EvenementExistant[],
  maintenant: Date,
  options: OptionsBlasons = {},
): Decision[] {
  // L'adversaire : celui de Flaix, sinon celui que lit le nom (29/11/2026).
  const equipesDe = (f: EvenementFlux) => equipesDuNom(f.nom, [f.domicile, ...(options.domicile ?? [])]);
  const adversaireDe = (f: EvenementFlux) => f.adversaire ?? equipesDe(f)?.adversaire ?? null;
  const hoteDe = (f: EvenementFlux) => [equipesDe(f)?.hote, f.domicile, ...(options.domicile ?? [])];
  let courant: EvenementFlux | null = null;
  const blasonDe = (adversaire: string | null) =>
    adversaire && options.blasonDe && courant ? options.blasonDe(adversaire, hoteDe(courant)) : null;
  const parCle = new Map<string, EvenementExistant>();
  for (const e of existants) if (e.flaixEventId) parCle.set(e.flaixEventId, e);
  // Un événement saisi à la main ne s'adopte qu'une fois par passage.
  const adoptes = new Set<string>();
  const decisions: Decision[] = [];

  for (const f of flux) {
    courant = f;
    let ev = parCle.get(f.cle);
    let adopte = false;

    // Le flux remonte aussi les événements TERMINÉS (17/12/2026, `inclureTermines`) :
    // un terminé qu'on ne connaît pas ne se crée pas, et n'adopte surtout pas
    // un événement saisi à la main qui tomberait à la même heure.
    if (!ev && f.fin.getTime() <= maintenant.getTime()) {
      decisions.push({ type: 'ignorer', cle: f.cle, raison: 'déjà terminé' });
      continue;
    }

    if (!ev) {
      const libres = existants.filter(
        (e) => !e.flaixEventId && !e.isPermanentContainer && !FIGES.includes(e.status) && !adoptes.has(e.id),
      );
      const chemin = cheminDuLien(f.lien);
      const parLien = chemin ? libres.filter((e) => cheminDuLien(e.flaixOrderUrl) === chemin) : [];
      const parHeure = libres.filter(
        (e) => Math.abs(e.startAt.getTime() - f.debut.getTime()) <= ECART_ADOPTION_MS,
      );
      const candidat = parLien.length === 1 ? parLien[0] : parLien.length === 0 && parHeure.length === 1 ? parHeure[0] : undefined;
      if (candidat) {
        ev = candidat;
        adopte = true;
        adoptes.add(candidat.id);
      }
    }

    if (!ev) {
      if (f.annule) {
        decisions.push({ type: 'ignorer', cle: f.cle, raison: 'annulé, jamais importé' });
        continue;
      }
      if (f.fin.getTime() <= maintenant.getTime()) {
        decisions.push({ type: 'ignorer', cle: f.cle, raison: 'déjà terminé' });
        continue;
      }
      decisions.push({
        type: 'creer',
        cle: f.cle,
        data: {
          name: f.nom,
          startAt: f.debut,
          endAt: f.fin,
          flaixEventId: f.cle,
          ...(f.lien ? { flaixOrderUrl: lienAvecEtiquettes(f.lien) } : {}),
          ...(adversaireDe(f) ? { opponentName: adversaireDe(f) as string } : {}),
          ...(blasonDe(adversaireDe(f)) ? { opponentLogoUrl: blasonDe(adversaireDe(f)) as string } : {}),
          ...(extraireCompetition(f.nom).competition
            ? { competition: extraireCompetition(f.nom).competition as string }
            : {}),
          ...(f.affiche ? { posterUrl: f.affiche } : {}),
          ...(f.ouvreLe ? { ordersOpenAt: f.ouvreLe } : {}),
          ...(fermetureFlaix(f, null, maintenant) ? { flaixCommandeFermeeLe: maintenant } : {}),
        },
      });
      continue;
    }

    if (FIGES.includes(ev.status)) {
      decisions.push({ type: 'ignorer', cle: f.cle, raison: `figé chez BreakEat (${ev.status})` });
      continue;
    }

    const data: ChampsEvenement = {};
    if (adopte) data.flaixEventId = f.cle;
    if (f.annule) {
      data.status = EventStatus.CANCELLED;
    } else {
      if (ev.name !== f.nom) data.name = f.nom;
      if (ev.startAt.getTime() !== f.debut.getTime()) data.startAt = f.debut;
      if (ev.endAt.getTime() !== f.fin.getTime()) data.endAt = f.fin;
      if (f.lien && cheminDuLien(ev.flaixOrderUrl) !== cheminDuLien(f.lien)) {
        data.flaixOrderUrl = lienAvecEtiquettes(f.lien);
      }
      if (f.adversaire && ev.opponentName !== f.adversaire) data.opponentName = f.adversaire;
      // Lu dans le nom : on COMPLÈTE seulement, jamais on ne remplace (29/11/2026).
      const adversaire = data.opponentName ?? ev.opponentName ?? adversaireDe(f);
      if (!ev.opponentName && !data.opponentName && adversaire) data.opponentName = adversaire;
      const blason = ev.opponentLogoUrl ? null : blasonDe(adversaire);
      if (blason) data.opponentLogoUrl = blason;
      // La compétition lue dans le nom : on COMPLÈTE seulement (30/11/2026).
      const competition = extraireCompetition(f.nom).competition;
      if (!ev.competition && competition) data.competition = competition;
      if (f.affiche && ev.posterUrl !== f.affiche) data.posterUrl = f.affiche;
      // L'heure d'ouverture suit Flaix, y compris quand il la retire.
      if ((ev.ordersOpenAt?.getTime() ?? null) !== (f.ouvreLe?.getTime() ?? null)) {
        data.ordersOpenAt = f.ouvreLe;
      }
      // La commande fermée (ou rouverte) dans Flaix (28/11/2026).
      const fermee = fermetureFlaix(f, ev.flaixCommandeFermeeLe, maintenant);
      if (fermee !== undefined && (fermee === null) !== (ev.flaixCommandeFermeeLe === null)) {
        data.flaixCommandeFermeeLe = fermee;
      }
    }

    if (Object.keys(data).length === 0) {
      decisions.push({ type: 'ignorer', cle: f.cle, raison: 'à jour' });
    } else {
      decisions.push({ type: 'modifier', cle: f.cle, eventId: ev.id, data, adopte });
    }
  }
  return decisions;
}

/**
 * LES ÉVÉNEMENTS QUE FLAIX A TERMINÉS (06/12/2026).
 *
 * Le flux réel ne liste que ce qui n'est pas fini (`statut: "a_venir"`) : un
 * événement que l'opérateur termine dans Flaix SORT de la liste, sans statut
 * « terminé ». BreakEat, qui ne touchait jamais un absent, le laissait ouvert
 * jusqu'à sa fin prévue — le 06/12, « PLK » au Dôme restait ouvert dans l'app,
 * et sa fiche, importée, ne se modifiait que « dans Flaix ».
 *
 * Un événement IMPORTÉ (`flaixEventId`), déjà COMMENCÉ, pas encore fini chez
 * nous, ni terminé ni annulé, et ABSENT du flux : sa fin est ramenée à
 * maintenant. L'app le montre alors passé, la commande fermée.
 *
 * Avant son début, un absent n'est toujours pas touché (annulé ou oublié ?).
 * Le statut ne change pas, exprès : si Flaix le remet dans la liste,
 * `deciderImport` remet sa fin, et la commande rouvre.
 *
 * `cles` : TOUS les identifiants Flaix cités par le flux lu, ceux des
 * événements mal remplis compris (21/12/2026). À n'appeler
 * qu'avec un flux LU EN ENTIER : une liste vide dit « tout est terminé ».
 */
export function deciderDisparus(
  cles: Iterable<string>,
  existants: EvenementExistant[],
  maintenant: Date,
): Decision[] {
  const presents = new Set(cles);
  const t = maintenant.getTime();
  return existants
    .filter(
      (e) =>
        e.flaixEventId !== null &&
        !presents.has(e.flaixEventId) &&
        !e.isPermanentContainer &&
        !FIGES.includes(e.status) &&
        e.startAt.getTime() < t &&
        e.endAt.getTime() > t,
    )
    .map((e) => ({
      type: 'modifier' as const,
      cle: e.flaixEventId as string,
      eventId: e.id,
      data: { endAt: maintenant },
      adopte: false,
    }));
}

/** Le nom court d'un lieu dans le flux Flaix : jamais de « / » ni d'espace. */
export const NOM_COURT_LIEU = /^[A-Za-z0-9][A-Za-z0-9_-]{0,99}$/;

/**
 * LE NOM COURT D'UN LIEU, À PARTIR DE CE QUE LE CLUB COLLE (25/11/2026).
 *
 * Le club colle ce qu'il a sous la main : le nom court (`guillaume-stadium`),
 * le lien de sa page événements Flaix (`…/l/guillaume-stadium`) ou l'adresse
 * du flux (`…/api/public/lieux/guillaume-stadium/evenements`). Un lien doit
 * être un lien FLAIX en https (`verifierLienFlaix`) : on ne va pas lire un
 * calendrier n'importe où. `null` si rien de reconnaissable.
 */
export function nomCourtDuLieu(saisie: string | null | undefined): string | null {
  const brut = (saisie ?? '').trim();
  if (!brut) return null;
  if (NOM_COURT_LIEU.test(brut)) return brut;

  const v = verifierLienFlaix(brut);
  if (!v.valide) return null;
  const chemin = new URL(v.url).pathname;
  const m = /\/lieux\/([^/]+)/.exec(chemin) ?? /^\/l\/([^/]+)/.exec(chemin);
  const nom = m ? decodeURIComponent(m[1]) : null;
  return nom && NOM_COURT_LIEU.test(nom) ? nom : null;
}

/** Ce que l'aperçu dit de chaque événement du flux, pour l'écran du club. */
export type ActionApercu = 'creer' | 'adopter' | 'modifier' | 'a_jour' | 'ignorer';

export function actionApercu(d: Decision): ActionApercu {
  if (d.type === 'creer') return 'creer';
  if (d.type === 'modifier') return d.adopte ? 'adopter' : 'modifier';
  return d.raison === 'à jour' ? 'a_jour' : 'ignorer';
}
