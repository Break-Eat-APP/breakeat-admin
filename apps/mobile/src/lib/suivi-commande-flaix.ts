/**
 * LA LIVE ACTIVITY D'UNE COMMANDE FLAIX (24/11/2026).
 *
 * La commande se paie sur la page Flaix, dans l'app (`relais-flaix.native.tsx`).
 * Après le paiement, Flaix affiche une adresse en `…/orders/<jeton>` : c'est
 * là que l'app apprend quelle commande vient d'être passée (réponse du
 * développeur Flaix, 24/11). Elle demande alors au serveur de la suivre, et
 * démarre la Live Activity avec l'état qu'il rend ; le serveur la fait avancer
 * ensuite par APNs (`flaix/surveillance-commandes-flaix.service.ts`).
 *
 * L'activité porte `flaix-<jeton>` en guise d'identifiant de commande : le
 * widget est celui des commandes BreakEat, sans changement natif. Les liens
 * qu'il ouvre (`breakeat://order/flaix-…`) mènent à « Mes commandes »
 * (`hooks/use-deep-links.ts`).
 */
import { estChezFlaix } from '@lib/navigation-flaix';

/** Le préfixe des Live Activities de commandes Flaix. */
export const PREFIXE_FLAIX = 'flaix-';

const JETON_DANS_ADRESSE = /\/orders\/([A-Za-z0-9_-]{8,128})(?:[/?#]|$)/;

/** Le jeton d'une adresse de suivi Flaix, ou null. Seulement chez Flaix. */
export function jetonDeLAdresse(url: string | null | undefined): string | null {
  if (!url || !estChezFlaix(url)) return null;
  const m = JETON_DANS_ADRESSE.exec(url);
  return m ? m[1] : null;
}

export const idActiviteFlaix = (jeton: string) => `${PREFIXE_FLAIX}${jeton}`;

const FORME_JETON = /^[A-Za-z0-9_-]{8,128}$/;

/**
 * LE MESSAGE DE LA PAGE FLAIX (25/11/2026). Flaix reste sur l'adresse du match
 * après le paiement (constaté par Rémi : `…/o/lemans-fc-vs-lyon`) : l'adresse
 * ne dit pas QUELLE commande vient d'être passée. Le développeur Flaix peut
 * l'envoyer à l'app :
 *   window.ReactNativeWebView?.postMessage(JSON.stringify({ type: 'flaix_commande', jeton }))
 * Rend le jeton, ou null pour tout autre message.
 */
export function jetonDuMessage(data: string | null | undefined): string | null {
  if (!data) return null;
  try {
    const m = JSON.parse(data) as { type?: unknown; jeton?: unknown };
    if (m.type !== 'flaix_commande' || typeof m.jeton !== 'string') return null;
    return FORME_JETON.test(m.jeton) ? m.jeton : null;
  } catch {
    return null;
  }
}

/**
 * « FERMER » DANS LA PAGE FLAIX → « MES COMMANDES » (demande de Rémi, 25/11/2026).
 *
 * Le bouton est dans la page Flaix ; on ne sait pas ce qu'il fait. Deux voies :
 * la page appelle `window.close()`, que l'app remplace (`INTERCEPTION_PAGE_FLAIX`)
 * par ce message ; ou le développeur Flaix l'envoie lui-même.
 */
export function estMessageFermer(data: string | null | undefined): boolean {
  if (!data) return false;
  try {
    return (JSON.parse(data) as { type?: unknown }).type === 'flaix_fermer';
  } catch {
    return false;
  }
}

/**
 * LA COMMANDE PASSÉE, DITE PAR LA PAGE FLAIX (04/12/2026).
 *
 * Constaté en lisant la page Flaix (essai de Rémi : l'app restait sur le reçu,
 * et « Fermer » n'y faisait rien) : au reçu, la page envoie
 * `{ source: 'flaix', type: 'order_created', order }` ; son bouton « Fermer »
 * envoie `{ source: 'flaix', type: 'closed' }` puis remet la page à zéro. Elle
 * les adresse à `window.parent` — prévu pour une page qui l'intègre en
 * `iframe`. Dans l'app, la page est seule : `window.parent` est elle-même, le
 * message lui revient et n'en sort pas. Et `window.close()` n'est jamais
 * appelé : l'interception de 25/11 n'avait rien à intercepter.
 *
 * Le script ci-dessous écoute ces messages DANS la page et les fait suivre à
 * l'app. De la commande, il ne transmet que ses deux liens (suivi, reçu) —
 * d'où l'app tire le jeton. Rien d'autre : la commande porte aussi l'adresse
 * e-mail du reçu.
 */
export function jetonDesLiens(liens: unknown): string | null {
  if (!Array.isArray(liens)) return null;
  for (const lien of liens) {
    if (typeof lien !== 'string') continue;
    const m = JETON_DANS_ADRESSE.exec(lien);
    if (m) return m[1];
  }
  return null;
}

/**
 * Le message « commande passée » relayé de la page Flaix : `{ jeton }` (null
 * si les liens n'en portent pas), ou null pour tout autre message.
 */
export function commandePasseeDuMessage(data: string | null | undefined): { jeton: string | null } | null {
  if (!data) return null;
  try {
    const m = JSON.parse(data) as { type?: unknown; liens?: unknown };
    if (m.type !== 'flaix_commande_passee') return null;
    return { jeton: jetonDesLiens(m.liens) };
  } catch {
    return null;
  }
}

/**
 * Injecté avant la page :
 *  - `window.close()` prévient l'app au lieu de ne rien faire (25/11) ;
 *  - les messages de la page Flaix (`order_created`, `closed`) sont relayés à
 *    l'app (04/12). Seulement ceux que la page s'envoie à ELLE-MÊME
 *    (`e.source === window`) : un cadre glissé dans la page ne parle pas à sa place.
 */
export const INTERCEPTION_PAGE_FLAIX = `(function () {
  var envoyer = function (m) {
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(m));
  };
  try { window.close = function () { envoyer({ type: 'flaix_fermer' }); }; } catch (e) {}
  window.addEventListener('message', function (e) {
    var d = e && e.data;
    if (!d || typeof d !== 'object' || d.source !== 'flaix') return;
    if (e.source && e.source !== window) return;
    if (d.type === 'order_created') {
      var o = d.order || {};
      envoyer({ type: 'flaix_commande_passee', liens: [o.live_url, o.receipt_url] });
    } else if (d.type === 'closed') {
      envoyer({ type: 'flaix_fermer' });
    }
  });
})();
true;`;

/**
 * Le temps laissé au reçu Flaix (référence, heure de retrait) avant « Mes
 * commandes ». « Fermer » n'attend pas.
 */
export const DELAI_AVANT_MES_COMMANDES_MS = 4_000;

/** La marge sur l'heure de commande : Flaix la donne à la minute près. */
export const MARGE_HEURE_MS = 2 * 60_000;

/**
 * LES COMMANDES PASSÉES PENDANT QUE LA PAGE ÉTAIT OUVERTE (25/11/2026).
 *
 * Sans jeton dans l'adresse ni message de Flaix, l'app reconnaît la nouvelle
 * commande en relisant la liste du client : en cours, absente de la liste lue
 * à l'ouverture de la page, et passée depuis (à 2 min près, Flaix arrondit à
 * la minute).
 */
export function nouvellesCommandes(
  commandes: Array<{ id: string; enCours: boolean; passeeLe: string }>,
  connues: ReadonlySet<string>,
  ouverteLe: number,
): string[] {
  return commandes
    .filter((c) => c.enCours && !connues.has(c.id))
    .filter((c) => {
      const t = new Date(c.passeeLe).getTime();
      return !Number.isNaN(t) && t >= ouverteLe - MARGE_HEURE_MS;
    })
    .map((c) => c.id);
}

export function jetonDeLActivite(orderId: string): string | null {
  return orderId.startsWith(PREFIXE_FLAIX) ? orderId.slice(PREFIXE_FLAIX.length) || null : null;
}

export interface DepsSuivi {
  suivre: (jeton: string) => Promise<{
    status: string;
    statusLabel: string;
    orderNumber: string;
    pickupPoint: string | null;
    updatedAt: string;
  }>;
  activitesEnCours: () => Promise<Array<{ orderId: string }>>;
  demarrer: (orderId: string, etat: {
    status: string;
    statusLabel: string;
    orderNumber: string;
    pickupPoint: string | null;
    estimatedReadyAt: null;
    slotStartAt: null;
    slotEndAt: null;
    updatedAt: string;
  }) => Promise<string | null>;
  liveActivityPossible: () => Promise<boolean>;
  attendre?: (ms: number) => Promise<void>;
}

/** Flaix peut mettre quelques secondes à lister la commande après le paiement. */
export const ATTENTES_MS = [0, 2_000, 5_000, 10_000];

/**
 * Suit la commande `jeton` : le serveur la surveille (notification « prête »),
 * et, sur un iPhone qui le permet, la Live Activity démarre. Rend l'identifiant
 * de l'activité, ou null. Ne lève jamais : rien ne doit gêner la commande.
 */
/**
 * L'ISSUE DU SUIVI (audit Codex du 26/11/2026). La page ne retient une commande
 * comme traitée QUE si c'est fini pour de bon ; `a_retenter` la laisse
 * reprendre à la prochaine détection (réseau, commande pas encore listée chez
 * Flaix, démarrage refusé par iOS).
 */
export type IssueSuivi =
  | { issue: 'demarree'; activityId: string }
  | { issue: 'existante' }
  | { issue: 'sans_live_activity' }
  | { issue: 'a_retenter' };

export async function suivreCommandeFlaix(jeton: string, deps: DepsSuivi): Promise<IssueSuivi> {
  const attendre = deps.attendre ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  let etat: Awaited<ReturnType<DepsSuivi['suivre']>> | null = null;
  for (const ms of ATTENTES_MS) {
    if (ms > 0) await attendre(ms);
    try {
      etat = await deps.suivre(jeton);
      break;
    } catch {
      // Pas encore listée chez Flaix, ou réseau : on réessaie.
    }
  }
  if (!etat) return { issue: 'a_retenter' };

  try {
    // Android, ou iPhone sans Live Activity : le serveur suit la commande (la
    // notification « prête » partira), il n'y a rien d'autre à faire.
    if (!(await deps.liveActivityPossible())) return { issue: 'sans_live_activity' };
    const id = idActiviteFlaix(jeton);
    const deja = await deps.activitesEnCours();
    if (deja.some((a) => a.orderId === id)) return { issue: 'existante' };
    const activityId = await deps.demarrer(id, {
      status: etat.status,
      statusLabel: etat.statusLabel,
      orderNumber: etat.orderNumber,
      pickupPoint: etat.pickupPoint,
      estimatedReadyAt: null,
      slotStartAt: null,
      slotEndAt: null,
      updatedAt: etat.updatedAt,
    });
    return activityId ? { issue: 'demarree', activityId } : { issue: 'a_retenter' };
  } catch {
    return { issue: 'a_retenter' };
  }
}
