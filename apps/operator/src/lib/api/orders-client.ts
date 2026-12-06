/**
 * OrdersApiClient — REST wrapper for the operator dashboard.
 *
 * Reads NEXT_PUBLIC_API_URL from the environment.
 * All calls include Authorization: Bearer <token>.
 */

const LOCAL_PAR_DEFAUT = 'http://localhost:3000/api/v1';

const BASE = process.env.NEXT_PUBLIC_API_URL ?? LOCAL_PAR_DEFAUT;

// Une app SERVIE en ligne qui vise localhost ne joindra jamais rien : elle
// tape sur la machine du visiteur. `NEXT_PUBLIC_API_URL` est inlinee a la
// COMPILATION — absente ce jour-la, le repli local part en production et
// chaque appel echoue. L'echec se deguise alors en « identifiant
// incorrect », et on cherche des heures du cote des comptes.
//
// L'adresse est gravee dans vercel.json ; ce controle est le filet.
if (
  typeof window !== 'undefined' &&
  BASE === LOCAL_PAR_DEFAUT &&
  !['localhost', '127.0.0.1'].includes(window.location.hostname)
) {
  console.error(
    `[Break Eat] NEXT_PUBLIC_API_URL est absente de cette build : l'app vise ` +
      `${LOCAL_PAR_DEFAUT}, injoignable depuis ${window.location.hostname}. ` +
      `Toute connexion echouera. Definir la variable puis redeployer.`,
  );
}

/**
 * Emis quand le serveur refuse le jeton. La page ecoute et revient au
 * formulaire de connexion — une seule fois, sans rechargement.
 */
export const SESSION_EXPIREE = 'breakeat:session-expiree';

/**
 * Echange le jeton de renouvellement (7 jours) contre un nouveau jeton d'acces.
 * Renvoie le nouveau jeton, ou null si le renouvellement est impossible.
 */
/**
 * Le renouvellement en cours, PARTAGE par toutes les requetes.
 *
 * Le serveur fait tourner le jeton de renouvellement : le premier usage le
 * consomme, un second usage du meme jeton est refuse. Or le tableau lance plusieurs requetes au montage.
 * Jeton d'acces expire, chaque requete recevait son 401 et lancait SON
 * renouvellement avec le meme jeton : le premier reussissait, le second
 * etait refuse, et ce refus etait pris pour une session morte. Tout etait
 * efface -- et l'operatrice revenait au formulaire de
 * connexion en plein service.
 *
 * Desormais un seul renouvellement part ; les requetes qui arrivent pendant
 * ce temps en attendent le resultat.
 */
let renouvellementEnCours: Promise<string | null> | null = null;

function renouvelerSession(): Promise<string | null> {
  if (!renouvellementEnCours) {
    renouvellementEnCours = renouveler().finally(() => {
      renouvellementEnCours = null;
    });
  }
  return renouvellementEnCours;
}

async function renouveler(): Promise<string | null> {
  if (typeof window === 'undefined') return null;
  const refresh = localStorage.getItem('operator_refresh');
  if (!refresh) return null;
  try {
    const res = await fetch(`${BASE}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: refresh }),
    });
    if (!res.ok) {
      // Un autre onglet a pu consommer ce jeton entre-temps : la session vit
      // encore si le jeton stocke a change.
      const autre = localStorage.getItem('operator_refresh');
      return autre && autre !== refresh ? localStorage.getItem('operator_token') : null;
    }
    const data = (await res.json()) as { accessToken?: string; refreshToken?: string };
    if (!data.accessToken) return null;
    localStorage.setItem('operator_token', data.accessToken);
    if (data.refreshToken) localStorage.setItem('operator_refresh', data.refreshToken);
    return data.accessToken;
  } catch {
    return null;
  }
}

async function apiFetch<T>(
  path: string,
  token: string,
  init?: RequestInit,
  /** Vrai quand la session a deja ete renouvelee : on ne reprend qu'UNE fois. */
  dejaRenouvele = false,
): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(init?.headers ?? {}),
    },
  });
  // Session expirée ou invalidée : le jeton stocké ne vaut plus rien.
  //
  // Arrive notamment après une rotation de `JWT_SECRET` côté serveur — tous les
  // jetons émis avant deviennent invalides d'un coup.
  //
  // ⚠️ SURTOUT PAS de `window.location.reload()` ici. La version précédente le
  // faisait, et se déconnectait en boucle : le tableau lance plusieurs appels au
  // montage, le premier 401 rechargeait la page, qui relançait les mêmes appels,
  // qui rechargeaient encore. L'écran paraissait « se connecter puis sauter »,
  // sans jamais laisser le temps de rien.
  //
  // On signale par un événement : la page décide, une seule fois, de revenir au
  // formulaire de connexion.
  // On RENOUVELLE avant de renvoyer au formulaire.
  //
  // Le jeton d'acces ne vit que 15 minutes ; un service dure des heures. Sans
  // cette reprise, l'operatrice etait ejectee en plein coup de feu, toutes les
  // quinze minutes, sans autre explication qu'un ecran de connexion.
  //
  // Une seule tentative, jamais sur la route de renouvellement : un jeton mort
  // relancerait sinon la reprise a l'infini.
  if (res.status === 401 && !dejaRenouvele && !path.startsWith('/auth/refresh')) {
    // Le jeton passe par la page peut etre perime alors que le stockage en
    // porte deja un neuf, renouvele par une requete voisine : on le reprend
    // plutot que d'en consommer un autre.
    const courant = typeof window !== 'undefined' ? localStorage.getItem('operator_token') : null;
    const nouveau = courant && courant !== token ? courant : await renouvelerSession();
    if (nouveau) return apiFetch<T>(path, nouveau, init, true);
    if (typeof window !== 'undefined') {
      localStorage.removeItem('operator_token');
      localStorage.removeItem('operator_refresh');
      window.dispatchEvent(new Event(SESSION_EXPIREE));
    }
    throw new Error('Session expirée — reconnectez-vous.');
  }

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`API ${path} → ${res.status}: ${body}`);
  }
  return res.json() as Promise<T>;
}

/** Nature du créneau de retrait, aplatie par le serveur (IMMEDIATE sans créneau). */
export type SlotKind = 'IMMEDIATE' | 'PAUSE_1' | 'PAUSE_2' | 'GENERAL' | 'CUSTOM';

export interface OrderItem {
  id: string;
  productId: string;
  productNameSnapshot: string;
  unitPriceCentsSnapshot: number;
  quantity: number;
  lineTotalCents: number;
  /** Phase 11.4 — resolved server-side so screens can filter by category. */
  categoryId?: string | null;
  /** Phase 11.4 — readable category label for the Récap produits panel. */
  categoryName?: string | null;
  /** Unités de la ligne que le comptoir n'a pas pu servir (0 si complète). */
  missingQuantity?: number;
}

export interface Order {
  id: string;
  publicOrderNumber: string;
  /**
   * Numéro COURT du jour — « 18 ». C'est celui qu'on crie au comptoir. Reparti
   * à 1 chaque jour de service, unique par LIEU. `null` sur les commandes
   * antérieures : on retombe alors sur la référence longue.
   */
  dailyNumber?: number | null;
  status: string;
  supplierId: string;
  pickupPointId: string;
  eventId: string;
  organizationId: string;
  totalCents: number;
  currency: string;
  createdAt: string;
  updatedAt: string;
  slotId?: string | null;
  /** Phase 11.4 — slot kind flattened server-side (IMMEDIATE when no slot). */
  slotKind?: SlotKind;
  /** Phase 11.4 — customer display name (for pickup callouts + name search). */
  customerName?: string | null;
  /**
   * Phase 19 — le client a appuyé sur « Je suis arrivé » dans l'app.
   * Non nul ⇒ il attend au point de retrait, la carte est mise en évidence.
   */
  customerArrivedAt?: string | null;
  /** Dernier signalement de produits manquants ; nul si rien ne manque. */
  missingReportedAt?: string | null;
  items: OrderItem[];
}

/**
 * Le numéro tel qu'on le crie au comptoir.
 *
 * « 18 » plutôt que « BE-00000023 » : un numéro se lance à voix haute par-dessus
 * le bruit d'un stade. La référence longue reste pour le support, et sert de
 * repli pour les commandes qui n'ont pas de numéro court.
 */
export function numeroAffiche(o: { dailyNumber?: number | null; publicOrderNumber: string }): string {
  return o.dailyNumber != null ? String(o.dailyNumber) : o.publicOrderNumber;
}

export interface DashboardData {
  eventId: string;
  counts: Record<string, number>;
  orders: Record<string, Order[]>;
  /**
   * La buvette que le SERVEUR a réellement appliquée — pas celle demandée.
   *
   * Un compte rattaché à un comptoir ne voit que le sien, quelle que soit la
   * demande du poste. Sans cette réponse, l'écran affichait le nom qu'il avait
   * en mémoire tout en recevant les commandes d'un autre comptoir : deux
   * vérités, aucune visible, et un tableau vide sans explication.
   */
  supplier: { id: string; name: string } | null;
}

// ─── Me + memberships ─────────────────────────────────────────────────────────

export interface OperatorMembership {
  id: string;
  organizationId: string;
  orgRole: string;
  supplierId: string | null;
  organization: { id: string; name: string; slug: string; status: string };
  supplier: { id: string; name: string; status: string } | null;
}

/**
 * Une invitation d'un club, pas encore acceptée (16/11/2026). Un club qui
 * invite un compte existant ne le rattache plus d'office : la personne accepte
 * ici, et ce n'est qu'alors qu'elle devient membre.
 */
export interface InvitationRecue {
  id: string;
  orgRole: string;
  expiresAt: string;
  organization: { id: string; name: string; logoUrl: string | null };
  supplier: { id: string; name: string } | null;
}

export interface MeWithMemberships {
  id: string;
  email: string;
  displayName: string;
  globalRole: string;
  memberships: OperatorMembership[];
  /** Absent d'un serveur antérieur au 16/11 : toujours lire `?? []`. */
  invitations?: InvitationRecue[];
}

/** J'accepte (ou je refuse) l'invitation d'un club. */
export async function repondreInvitation(
  token: string,
  invitationId: string,
  reponse: 'accepter' | 'refuser',
): Promise<void> {
  await apiFetch<unknown>(`/organizations/invitations/${invitationId}/${reponse}`, token, {
    method: 'POST',
  });
}

/**
 * Buvettes d'un evenement, via la route PUBLIQUE.
 *
 * Le poste a besoin de savoir laquelle il tient. La liste ne contient rien de
 * sensible — des noms de comptoirs — et cette route existe deja pour l'app
 * cliente : inutile d'en ouvrir une seconde, authentifiee, pour la meme chose.
 */
export async function fetchEventSuppliers(
  eventId: string,
): Promise<Array<{ id: string; name: string; status: string }>> {
  const res = await fetch(`${BASE}/public/events/${eventId}`);
  if (!res.ok) return [];
  const data = (await res.json()) as {
    suppliers?: Array<{ id: string; name: string; status: string }>;
  };
  return data.suppliers ?? [];
}

export async function fetchMeWithMemberships(token: string): Promise<MeWithMemberships> {
  return apiFetch<MeWithMemberships>('/auth/me/memberships', token);
}

// ─── Dashboard ────────────────────────────────────────────────────────────────

/**
 * Fetches the operator dashboard snapshot.
 *
 * `supplier` est la buvette que le SERVEUR a réellement appliquée — pas celle
 * demandée. Un compte rattaché à un comptoir ne peut voir que le sien, quelle
 * que soit la demande : c'est cette valeur-là qui doit s'afficher.
 * Phase 12.9: pass supplierId to filter orders to a specific supplier.
 */
export async function fetchDashboard(
  eventId: string,
  token: string,
  supplierId?: string | null,
): Promise<DashboardData> {
  const qs = supplierId ? `?supplierId=${encodeURIComponent(supplierId)}` : '';
  return apiFetch<DashboardData>(`/orders/event/${eventId}/dashboard${qs}`, token);
}

// ─── Transitions ─────────────────────────────────────────────────────────────

export async function startPreparingOrder(id: string, token: string, reason?: string): Promise<Order> {
  return apiFetch<Order>(`/orders/${id}/start-preparing`, token, {
    method: 'PATCH',
    body: JSON.stringify({ reason }),
  });
}

export async function markOrderReady(id: string, token: string, reason?: string): Promise<Order> {
  return apiFetch<Order>(`/orders/${id}/mark-ready`, token, {
    method: 'PATCH',
    body: JSON.stringify({ reason }),
  });
}

export async function markOrderPickedUp(id: string, token: string, reason?: string): Promise<Order> {
  return apiFetch<Order>(`/orders/${id}/mark-picked-up`, token, {
    method: 'PATCH',
    body: JSON.stringify({ reason }),
  });
}

export async function cancelOrder(id: string, token: string, reason?: string): Promise<Order> {
  return apiFetch<Order>(`/orders/${id}/cancel`, token, {
    method: 'PATCH',
    body: JSON.stringify({ reason }),
  });
}

// ─── Ouverture de la buvette ──────────────────────────────────────────────────

/** Les quatre états d'une buvette. Seuls OPEN et CLOSED se pilotent d'ici. */
export type SupplierStatus = 'OPEN' | 'CLOSED' | 'PAUSED' | 'OFFLINE';

/** Lit l'état courant de la buvette — le tableau de commandes ne le porte pas. */
export async function fetchSupplier(
  organizationId: string,
  supplierId: string,
  token: string,
): Promise<{ id: string; name: string; status: SupplierStatus }> {
  return apiFetch<{ id: string; name: string; status: SupplierStatus }>(
    `/organizations/${organizationId}/suppliers/${supplierId}`,
    token,
  );
}

/**
 * Ouvre ou ferme la buvette.
 *
 * C'est l'ÉQUIPIER qui décide, depuis son poste : lui seul sait s'il a du monde,
 * du stock et de quoi servir. Le backend l'autorise explicitement — `updateStatus`
 * accepte le rôle OPERATOR au même titre que le responsable.
 *
 * Fermer n'efface rien : les commandes déjà passées restent à préparer, seule la
 * prise de nouvelles commandes s'arrête.
 */
export async function setSupplierStatus(
  organizationId: string,
  supplierId: string,
  status: SupplierStatus,
  token: string,
): Promise<{ id: string; status: SupplierStatus }> {
  return apiFetch<{ id: string; status: SupplierStatus }>(
    `/organizations/${organizationId}/suppliers/${supplierId}/status`,
    token,
    { method: 'PATCH', body: JSON.stringify({ status }) },
  );
}

// ─── Créneaux de récupération ─────────────────────────────────────────────────

export type SlotStatusValue = 'OPEN' | 'FULL' | 'CLOSED';

export interface PickupSlot {
  id: string;
  label: string | null;
  startAt: string;
  endAt: string;
  capacity: number;
  currentLoad: number;
  status: SlotStatusValue;
  supplierId: string | null;
}

/** Les créneaux de l'événement. Ceux du jour sont matérialisés côté serveur. */
export async function fetchSlots(eventId: string, token: string): Promise<PickupSlot[]> {
  return apiFetch<PickupSlot[]>(`/events/${eventId}/slots`, token);
}

/**
 * Ouvre ou ferme un créneau.
 *
 * Route distincte de la configuration : horaires et capacités restent décidés
 * par le club, mais l'ouverture se juge devant la file d'attente — c'est
 * l'équipier qui la voit.
 *
 * Fermer n'annule rien : les commandes déjà placées sur ce créneau restent
 * dues, seule la prise de nouvelles s'arrête.
 */
export async function setSlotStatus(
  eventId: string,
  slotId: string,
  status: SlotStatusValue,
  token: string,
): Promise<PickupSlot> {
  return apiFetch<PickupSlot>(`/events/${eventId}/slots/${slotId}/status`, token, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

// ─── Auth ─────────────────────────────────────────────────────────────────────

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
}

/**
 * Connexion opérateur.
 *
 * Chaque échec doit se nommer. « Identifiants incorrects » était renvoyé pour
 * TOUT : mot de passe faux, serveur en panne, et surtout **rejet CORS** — une
 * adresse absente de `CORS_ORIGINS` fait echouer `fetch` avant même d'atteindre
 * l'API. C'est arrivé sur l'app opérateur, et le diagnostic a coûté une
 * journée : on cherchait un mot de passe alors que le navigateur bloquait tout.
 *
 * L'e-mail est normalisé ici (minuscules, sans espaces) : les comptes sont
 * créés ainsi côté serveur, et une majuscule suffisait à faire échouer la
 * comparaison.
 */
export async function login(email: string, password: string): Promise<LoginResponse> {
  let res: Response;
  try {
    res = await fetch(`${BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
    });
  } catch {
    // `fetch` ne lève que pour un problème RÉSEAU — jamais pour un 401. La
    // cause la plus fréquente ici est un rejet CORS, invisible autrement.
    throw new Error(
      `Impossible de joindre le serveur (${BASE}). ` +
        `Cette adresse (${typeof window !== 'undefined' ? window.location.origin : '?'}) ` +
        `est peut-être absente de CORS_ORIGINS, ou l'API est hors ligne.`,
    );
  }

  // Le serveur dit POURQUOI il refuse : un compte archivé n'est pas un
  // mauvais mot de passe, et le message lui dit qu'il peut se réinscrire.
  if (res.status === 401) {
    const corps = (await res.json().catch(() => ({}))) as { message?: string };
    throw new Error(
      !corps.message || corps.message === 'Invalid credentials'
        ? 'E-mail ou mot de passe incorrect.'
        : corps.message,
    );
  }
  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(`Connexion refusée (HTTP ${res.status}). ${detail.slice(0, 200)}`);
  }
  return res.json() as Promise<LoginResponse>;
}

// ─── Produits manquants ──────────────────────────────────────────────────────

/**
 * Signale ce que le comptoir n'a pas pu servir ; le client est prévenu sur sa
 * Live Activity (ou par notification). Une ligne remise à 0 retire le
 * signalement.
 */
export async function signalerProduitsManquants(
  orderId: string,
  token: string,
  lignes: Array<{ orderItemId: string; missingQuantity: number }>,
  retirerDeLaCarte: boolean,
): Promise<{ id: string; produitsRetiresDeLaCarte: number }> {
  return apiFetch(`/orders/${orderId}/produits-manquants`, token, {
    method: 'PATCH',
    body: JSON.stringify({ lignes, retirerDeLaCarte }),
  });
}

export interface ProduitCarte {
  id: string;
  name: string;
  /** ACTIVE = en vente, OUT_OF_STOCK = HS ; INACTIVE/ARCHIVED relèvent du manager. */
  status: string;
}

/** La carte de la buvette, pour lister ses produits HS. */
export async function fetchProduitsBuvette(
  organizationId: string,
  supplierId: string,
  token: string,
): Promise<ProduitCarte[]> {
  return apiFetch<ProduitCarte[]>(
    `/organizations/${organizationId}/suppliers/${supplierId}/products`,
    token,
  );
}

/** HS ⇄ en vente, limité par le serveur à la buvette du poste. */
export async function changerDisponibiliteProduit(
  organizationId: string,
  supplierId: string,
  productId: string,
  enVente: boolean,
  token: string,
): Promise<ProduitCarte> {
  return apiFetch<ProduitCarte>(
    `/organizations/${organizationId}/suppliers/${supplierId}/products/${productId}/disponibilite`,
    token,
    { method: 'PATCH', body: JSON.stringify({ enVente }) },
  );
}

// ─── Rewards : remettre une récompense (06/12/2026, ADR-0021 point 4 bis) ─────

/** Une récompense telle que le comptoir la voit : le prénom seul du client. */
export interface RecompenseComptoir {
  id: string;
  etat: 'ACTIVE' | 'REMISE' | 'REFUSEE' | 'EXPIREE' | 'ANNULEE';
  produitNom: string;
  palierNom: string;
  eclairs: number;
  client: string;
  lieu: string;
  expireLe: string;
  remiseLe: string | null;
  motif: string | null;
}

/** Ce que porte le QR code (u, t, s) ou le code de secours tapé. */
export async function lireRecompense(
  token: string,
  saisie: { u: string; t: number; s: string } | { code: string },
): Promise<RecompenseComptoir> {
  return apiFetch<RecompenseComptoir>('/rewards/operateur/lire', token, {
    method: 'POST',
    body: JSON.stringify(saisie),
  });
}

/** Le produit est donné : les Éclairs sont débités (une seule fois, même appuyé deux fois). */
export async function remettreRecompense(id: string, token: string): Promise<RecompenseComptoir> {
  return apiFetch<RecompenseComptoir>(`/rewards/operateur/${id}/remettre`, token, { method: 'POST', body: '{}' });
}

/** Rien n'est donné : les Éclairs reviennent au client. */
export async function refuserRecompense(id: string, token: string, motif?: string): Promise<RecompenseComptoir> {
  return apiFetch<RecompenseComptoir>(`/rewards/operateur/${id}/refuser`, token, {
    method: 'POST',
    body: JSON.stringify(motif?.trim() ? { motif: motif.trim() } : {}),
  });
}

/**
 * Le message lisible d'une erreur d'API (« API … → 409: {"message":"…"} ») :
 * le serveur écrit ses refus en français pour le comptoir.
 */
export function messageDErreur(e: unknown): string {
  const brut = e instanceof Error ? e.message : String(e);
  const json = brut.indexOf('{');
  if (json >= 0) {
    try {
      const corps = JSON.parse(brut.slice(json)) as { message?: string | string[] };
      const m = Array.isArray(corps.message) ? corps.message[0] : corps.message;
      if (m) return m;
    } catch {
      /* pas du JSON : on rend le texte tel quel */
    }
  }
  return brut;
}

// ── VOLT : la carte membre scannée (06/12/2026) ──────────────────────────

/** Ce que l'opératrice lit sur la carte VOLT d'un client. Lecture seule. */
export interface CarteVolt {
  client: string;
  avatarId: string | null;
  code: string;
  lieux: {
    venueId: string;
    lieu: string;
    eclairs: number;
    disponible: number;
    accessibles: { eclairs: number; nom: string; produits: string[] }[];
    prochain: { nom: string; manque: number } | null;
    enCours: { id: string; produitNom: string } | null;
  }[];
}

/** La carte scannée (`/c?code=…`) ou tapée (9 caractères). */
export async function lireCarteVolt(token: string, code: string): Promise<CarteVolt> {
  return apiFetch<CarteVolt>(`/rewards/operateur/carte/${encodeURIComponent(code.replace(/[\s-]/g, ''))}`, token);
}
