/**
 * backoffice-client.ts — centralised API client for the BREAK EAT back office.
 *
 * The back office is SUPER_ADMIN only and cross-tenant: there is NO org context
 * (unlike the admin panel). All requests are authenticated via a Bearer token
 * stored in localStorage. A 401 auto-redirects to /login and clears credentials.
 *
 * localStorage keys (namespaced to avoid clashing with the admin panel):
 *   backoffice_token   — jeton d'accès (15 minutes)
 *   backoffice_refresh — jeton de renouvellement (7 jours)
 *   backoffice_user    — BackofficeUser sérialisé
 */

const LOCAL_PAR_DEFAUT = 'http://localhost:3000/api/v1';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? LOCAL_PAR_DEFAUT;

// Une app SERVIE en ligne qui vise localhost ne joindra jamais rien : elle
// tape sur la machine du visiteur. `NEXT_PUBLIC_API_URL` est inlinee a la
// COMPILATION — absente ce jour-la, le repli local part en production et
// chaque appel echoue. L'echec se deguise alors en « identifiant
// incorrect », et on cherche des heures du cote des comptes.
//
// L'adresse est gravee dans vercel.json ; ce controle est le filet.
if (
  typeof window !== 'undefined' &&
  API_URL === LOCAL_PAR_DEFAUT &&
  !['localhost', '127.0.0.1'].includes(window.location.hostname)
) {
  console.error(
    `[Break Eat] NEXT_PUBLIC_API_URL est absente de cette build : l'app vise ` +
      `${LOCAL_PAR_DEFAUT}, injoignable depuis ${window.location.hostname}. ` +
      `Toute connexion echouera. Definir la variable puis redeployer.`,
  );
}

// ─── Storage helpers ──────────────────────────────────────────────────────────

export function getToken(): string {
  if (typeof window === 'undefined') return '';
  return localStorage.getItem('backoffice_token') ?? '';
}

export function getStoredUser(): BackofficeUser | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem('backoffice_user');
    return raw ? (JSON.parse(raw) as BackofficeUser) : null;
  } catch {
    return null;
  }
}

/** Jeton de renouvellement (7 jours) — prolonge la session sans ressaisie. */
export function getRefreshToken(): string {
  if (typeof window === 'undefined') return '';
  return localStorage.getItem('backoffice_refresh') ?? '';
}

export function setSession(
  token: string,
  user: BackofficeUser,
  refreshToken?: string,
): void {
  localStorage.setItem('backoffice_token', token);
  localStorage.setItem('backoffice_user', JSON.stringify(user));
  // Le serveur en renvoyait un depuis toujours ; personne ne le gardait. Le
  // jeton d'accès vivant quinze minutes, le back-office renvoyait au login dès
  // qu'on quittait l'écran un quart d'heure — pour aller voir Stripe, par
  // exemple — et le geste avait l'air d'un bug.
  if (refreshToken) localStorage.setItem('backoffice_refresh', refreshToken);
}

export function setAccessToken(token: string, refreshToken?: string): void {
  localStorage.setItem('backoffice_token', token);
  if (refreshToken) localStorage.setItem('backoffice_refresh', refreshToken);
}

export function clearSession(): void {
  localStorage.removeItem('backoffice_token');
  localStorage.removeItem('backoffice_refresh');
  localStorage.removeItem('backoffice_user');
}

/** True only for a logged-in SUPER_ADMIN — the sole role allowed in here. */
export function isSuperAdmin(user: BackofficeUser | null): boolean {
  return user?.globalRole === 'SUPER_ADMIN';
}

// ─── Base fetch ────────────────────────────────────────────────────────────────

/**
 * Le renouvellement en cours, PARTAGÉ par toutes les requêtes.
 *
 * Le serveur fait tourner le jeton de renouvellement : le premier usage le
 * consomme, un second usage du même jeton est refusé. Or un écran lance
 * plusieurs requêtes à la fois. Jeton d'accès expiré, chacune recevait son 401
 * et lançait SON renouvellement avec le même jeton : la première réussissait,
 * les autres étaient refusées, et ce refus passait pour une session morte.
 *
 * Un seul renouvellement part donc ; les requêtes qui arrivent pendant ce
 * temps en attendent le résultat. (Même mécanique que le panneau d'admin, où
 * le défaut avait déjà été payé une fois.)
 */
let renouvellementEnCours: Promise<boolean> | null = null;

function renouvelerSession(): Promise<boolean> {
  if (!renouvellementEnCours) {
    renouvellementEnCours = renouveler().finally(() => {
      renouvellementEnCours = null;
    });
  }
  return renouvellementEnCours;
}

async function renouveler(): Promise<boolean> {
  const refresh = getRefreshToken();
  if (!refresh) return false;
  try {
    const res = await fetch(`${API_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: refresh }),
    });
    if (!res.ok) {
      // Un AUTRE onglet a pu consommer ce jeton pendant l'aller-retour : le
      // serveur refuse le nôtre, mais la session vit encore si le jeton stocké
      // a changé. L'effacer déconnecterait les deux onglets.
      return getRefreshToken() !== refresh && Boolean(getToken());
    }
    const data = (await res.json()) as { accessToken?: string; refreshToken?: string };
    if (!data.accessToken) return false;
    setAccessToken(data.accessToken, data.refreshToken);
    return true;
  } catch {
    return false;
  }
}

async function req<T>(
  method: string,
  path: string,
  body?: unknown,
  noAuth = false,
  /**
   * Vrai quand la session a DÉJÀ été renouvelée pour cette requête. Sans ce
   * drapeau, un 401 qui persiste après renouvellement relancerait la reprise
   * indéfiniment — des dizaines d'appels par clic.
   */
  dejaRenouvele = false,
): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const jetonEnvoye = noAuth ? '' : getToken();
  if (jetonEnvoye) headers['Authorization'] = `Bearer ${jetonEnvoye}`;

  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  // 401 : on RENOUVELLE avant de déconnecter.
  //
  // Le jeton d'accès ne vit que 15 minutes, le jeton de renouvellement 7 jours.
  // Sans cette reprise, le back-office renvoyait au login dès qu'on laissait
  // l'écran un quart d'heure, et il fallait tout ressaisir.
  //
  // Une seule tentative, et jamais sur la route de renouvellement elle-même :
  // un jeton mort relancerait sinon la reprise à l'infini.
  if (res.status === 401 && !noAuth && !dejaRenouvele && !path.startsWith('/auth/refresh')) {
    // Le jeton a changé pendant que cette requête voyageait : une voisine l'a
    // déjà renouvelé. On rejoue avec le neuf, sans en consommer un de plus.
    const courant = getToken();
    if (courant && courant !== jetonEnvoye) return req<T>(method, path, body, noAuth, true);

    if (await renouvelerSession()) return req<T>(method, path, body, noAuth, true);
  }

  // 401 APRÈS un renouvellement réussi : le jeton est bon, c'est l'ACTION qui
  // est refusée. Déconnecter serait trompeur — on le dit tel quel.
  if (res.status === 401 && dejaRenouvele) {
    throw new Error(
      "Ton compte n'a pas le droit d'effectuer cette action — le back-office est " +
        'réservé aux super-administrateurs.',
    );
  }

  // Un 401 sur une route SANS session (la connexion elle-même) n'est pas une
  // session expirée : c'est un refus, et le serveur dit lequel. Le traiter
  // comme une expiration affichait « Session expirée » pour un mauvais mot de
  // passe — et cachait à un compte archivé qu'il pouvait se réinscrire.
  if (res.status === 401 && !noAuth) {
    clearSession();
    if (typeof window !== 'undefined') window.location.href = '/login';
    throw new Error('Session expirée — veuillez vous reconnecter');
  }

  if (res.status === 204) return undefined as T;

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const brut = (data['message'] as string | undefined) ?? `HTTP ${res.status}`;
    // Le seul refus encore rédigé en anglais par le serveur.
    const msg = brut === 'Invalid credentials' ? 'E-mail ou mot de passe incorrect.' : brut;
    throw new Error(msg);
  }
  return data as T;
}

// ─── Types ─────────────────────────────────────────────────────────────────────

/** Une tranche de TVA : le chiffre d'affaires d'un taux donné. */
export interface TrancheTva {
  /** Taux en points de base : 550, 1000 ou 2000. */
  vatRateBps: number;
  /** « 5,5 % », « 10 % », « 20 % » — prêt à afficher. */
  label: string;
  ttcCents: number;
  htCents: number;
  tvaCents: number;
}

export interface BackofficeUser {
  id: string;
  email: string;
  displayName: string;
  globalRole: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponse {
  user: BackofficeUser;
  accessToken: string;
  refreshToken: string;
}

/** Platform-wide KPIs (GET /backoffice/kpis). All money values are integer cents. */
export interface GlobalKpis {
  revenue: {
    caTtcCents: number;
    caHtCents: number;
    /** Taux MOYEN collecté (0.13 = 13 %). Le détail fait foi : vatBreakdown. */
    vatRate: number;
    /** Le chiffre d'affaires par taux — 5,5 / 10 / 20 % en restauration. */
    vatBreakdown: TrancheTva[];
  };
  ordersCount: number;
  averageBasket: {
    htCents: number;
    ttcCents: number;
  };
  /** La part Flaix, DÉJÀ comprise dans le CA et les commandes (08/12/2026, ADR-0026). */
  flaix?: {
    commandes: number;
    caTtcCents: number;
    caHtCents: number;
    /** Commandes Flaix sans taux de TVA : leur HT manque au total HT. */
    commandesSansHt: number;
  };
  accountsCount: number;
  /** Les vrais clients actifs, inscrits ou ayant commandé depuis la sortie sur les stores. */
  clientsCount?: number;
  organizationsCount: number;
}

export interface OrgCounts {
  members: number;
  events: number;
  suppliers: number;
  groups: number;
}

/** Row from GET /backoffice/organizations. */
export interface OrgListItem {
  id: string;
  name: string;
  slug: string;
  status: string;
  logoUrl: string | null;
  primaryColor: string | null;
  sport?: string | null;
  ligue?: string | null;
  createdAt: string;
  _count: OrgCounts;
}

export interface OrgMemberWithUser {
  id: string;
  userId: string;
  organizationId: string;
  orgRole: string;
  supplierId: string | null;
  createdAt: string;
  user: { id: string; email: string; displayName: string; globalRole: string };
}

/** Full org from GET /backoffice/organizations/:id. */
export interface OrgDetail {
  id: string;
  name: string;
  slug: string;
  status: string;
  logoUrl: string | null;
  primaryColor: string | null;
  description: string | null;
  createdAt: string;
  updatedAt: string;
  members: OrgMemberWithUser[];
  _count: OrgCounts;
}

/** Row from GET /backoffice/groups (cross-tenant). */
export interface GroupListItem {
  id: string;
  name: string;
  description: string | null;
  emailDomain: string | null;
  createdAt: string;
  organization: { id: string; name: string; slug: string };
  _count: { members: number; events: number };
}

/** Un événement d'un club, tel que la route d'organisation le rend. */
export interface EvenementDuClub {
  id: string;
  name: string;
  startAt: string;
  endAt: string;
  status: string;
  flaixOrderUrl?: string | null;
  /** Contenant unique d'un lieu ouvert en continu : son lien vaut tous les jours. */
  isPermanentContainer?: boolean;
}

// ─── Auth ──────────────────────────────────────────────────────────────────────

export async function apiLogin(email: string, password: string): Promise<AuthResponse> {
  return req<AuthResponse>('POST', '/auth/login', { email, password }, true);
}

// « Mot de passe oublié » (29/11/2026) : le parcours de l'app, déjà en place
// côté serveur (`password-reset.service.ts`) — un code à six chiffres par
// courriel, valable 15 minutes. Mêmes comptes que l'app et le dashboard.
export async function apiReinitialisationDisponible(): Promise<boolean> {
  const r = await req<{ available: boolean }>('GET', '/auth/password-reset/available', undefined, true);
  return r.available;
}

export async function apiDemanderCode(email: string) {
  return req<{ message: string }>('POST', '/auth/password-reset/request', { email }, true);
}

export async function apiChoisirMotDePasse(email: string, code: string, nouveauMotDePasse: string) {
  return req<{ message: string }>('POST', '/auth/password-reset/confirm', { email, code, nouveauMotDePasse }, true);
}

// ─── Liens de commande Flaix (routes d'ORGANISATION) ─────────────────────────
//
// Ce ne sont pas des routes `/backoffice/…` : ce sont celles du dashboard du
// club, appelées ici avec un jeton SUPER_ADMIN — qui franchit la garde d'accès
// de n'importe quelle organisation (`require-org-access.ts`). Même route, même
// validation, mêmes règles : les deux consoles ne peuvent pas diverger.

/**
 * Les événements d'un club, CONTENANT PERMANENT COMPRIS.
 *
 * Un lieu ouvert en continu (restaurant) porte un contenant unique et
 * invisible, masqué des listes d'événements où il n'aurait aucun sens. Mais
 * c'est lui qui porte le lien Flaix d'un tel lieu : l'omettre priverait ces
 * lieux de toute saisie.
 */
export async function apiEvenementsDuClub(orgId: string): Promise<EvenementDuClub[]> {
  return req<EvenementDuClub[]>('GET', `/organizations/${orgId}/events?includePermanent=true`);
}

export async function apiDefinirLiensCommandeFlaix(
  orgId: string,
  liens: { eventId: string; url: string | null }[],
): Promise<{ id: string; flaixOrderUrl: string | null }[]> {
  return req('PATCH', `/organizations/${orgId}/events/flaix/liens-commande`, { liens });
}

// ─── KPIs ────────────────────────────────────────────────────────────────────

export async function apiGetKpis(): Promise<GlobalKpis> {
  return req<GlobalKpis>('GET', '/backoffice/kpis');
}

// ─── Organisations (cross-tenant) ──────────────────────────────────────────────

export async function apiListOrganizations(): Promise<OrgListItem[]> {
  return req<OrgListItem[]>('GET', '/backoffice/organizations');
}

export async function apiGetOrganization(id: string): Promise<OrgDetail> {
  return req<OrgDetail>('GET', `/backoffice/organizations/${id}`);
}

export async function apiCreateOrganization(data: {
  name: string;
  slug: string;
  /** Le logo du club, dès la création (28/11/2026). */
  logoUrl?: string;
  /** Le sport et la ligue du club (30/11/2026). */
  sport?: string;
  ligue?: string;
}): Promise<OrgListItem> {
  return req<OrgListItem>('POST', '/backoffice/organizations', data);
}

export async function apiUpdateOrganization(
  id: string,
  data: {
    name?: string;
    slug?: string;
    logoUrl?: string | null;
    primaryColor?: string | null;
    description?: string | null;
  },
): Promise<OrgDetail> {
  return req<OrgDetail>('PATCH', `/backoffice/organizations/${id}`, data);
}

export async function apiActivateOrganization(id: string): Promise<OrgListItem> {
  return req<OrgListItem>('PATCH', `/backoffice/organizations/${id}/activate`);
}

export async function apiDeactivateOrganization(id: string): Promise<OrgListItem> {
  return req<OrgListItem>('PATCH', `/backoffice/organizations/${id}/deactivate`);
}

// ─── Lieux (config plateforme — un club = un lieu) ──────────────────────────────
// Endpoints org-scopés ; le token back office est SUPER_ADMIN → accès à toute org.

export interface Venue {
  id: string;
  name: string;
  address: string;
  latitude?: number | null;
  longitude?: number | null;
  searchTerms?: string | null;
  /** La PHOTO du lieu, affichée en grand sur sa carte dans l'app mobile. */
  photoUrl?: string | null;
  buvettePlanUrl?: string | null;
  flaixEnabled?: boolean;
  flaixVenueId?: string | null;
  /**
   * Fidélité : réglée sur le LIEU parce que c'est le club qui décide de son
   * programme et de son taux. Le solde des clients, lui, vit au niveau de
   * l'organisation — les points suivent le club, pas le bâtiment.
   */
  loyaltyEnabled?: boolean;
  loyaltyPointsPerEuro?: number;
  loyaltyPointValueCents?: number;
  operatingMode?: VenueOperatingMode;
  timezone?: string | null;
  status: string;
}

/**
 * Rythme d'exploitation d'un lieu.
 *
 * EVENT_BASED — stade, arena, salle de concert : on vend par match ou par
 * concert, chacun avec sa programmation.
 *
 * PERMANENT — restaurant, cantine d'entreprise, aéroport, parc : ouvert tous
 * les jours, la carte bouge peu. Aucun événement à créer ni à dater.
 */
export type VenueOperatingMode = 'EVENT_BASED' | 'PERMANENT';

/** Libellés et explications du mode, partagés par les écrans de configuration. */
export const VENUE_MODE_OPTIONS: {
  value: VenueOperatingMode;
  label: string;
  hint: string;
}[] = [
  {
    value: 'EVENT_BASED',
    label: 'Par événement',
    hint: 'Stade, arena, salle de concert : on vend par match ou par concert, chacun avec ses horaires et sa carte.',
  },
  {
    value: 'PERMANENT',
    label: 'Ouvert en continu',
    hint: 'Restaurant, restauration d’entreprise, aéroport, parc : ouvert tous les jours. Aucun événement à créer ni à dater — la configuration se fait une seule fois.',
  },
];

export interface VenueInput {
  name?: string;
  address?: string;
  latitude?: number | null;
  longitude?: number | null;
  searchTerms?: string | null;
  photoUrl?: string | null;
  buvettePlanUrl?: string | null;
  flaixEnabled?: boolean;
  flaixVenueId?: string | null;
  loyaltyEnabled?: boolean;
  loyaltyPointsPerEuro?: number;
  loyaltyPointValueCents?: number;
  operatingMode?: VenueOperatingMode;
  timezone?: string;
  /** « HH:MM » : l'heure où la commande ouvre le jour d'un match (Flaix l'emporte, match par match). */
  ordersOpenAt?: string;
}

/**
 * Le calendrier Flaix d'un lieu (28/11/2026) : le lien de sa page Flaix et
 * l'activation. Activer importe les matchs tout de suite (`bilan`). Même route
 * que le bloc « Calendrier Flaix » de la console du club.
 */
export async function apiReglerFluxFlaix(
  orgId: string,
  venueId: string,
  params: { lien?: string | null; actif: boolean },
): Promise<{ lieu: string | null; actif: boolean; bilan?: { crees: number; modifies: number; erreur?: string } }> {
  return req('PUT', `/organizations/${orgId}/venues/${venueId}/flux-flaix`, params);
}

export async function apiGetVenues(orgId: string): Promise<Venue[]> {
  return req<Venue[]>('GET', `/organizations/${orgId}/venues`);
}

/**
 * Réponse d'une invitation. `accountCreated` vaut true quand le compte vient
 * d'être créé : le mot de passe provisoire est alors actif et doit être
 * transmis. Sinon la personne conserve le sien.
 */
export interface InviteResult extends OrgMemberWithUser {
  accountCreated: boolean;
}

/**
 * POST /organizations/:id/invite — donne un accès à un club.
 *
 * `temporaryPassword` crée le compte quand l'e-mail est inconnu : c'est le cas
 * courant d'un responsable de club qu'on intègre, qui n'a jamais utilisé l'app.
 */
export async function apiInviteMember(
  orgId: string,
  data: { email: string; role: string; temporaryPassword?: string },
): Promise<InviteResult> {
  return req<InviteResult>('POST', `/organizations/${orgId}/invite`, data);
}

/**
 * DELETE /organizations/:id/members/:memberId — retire l'accès d'une personne
 * à ce club.
 *
 * Le compte Break Eat lui-même n'est pas supprimé : la personne garde son accès
 * client à l'application, elle perd seulement ce club. Supprimer un compte
 * effacerait aussi son historique de commandes.
 */
/**
 * POST /organizations/:id/members/:memberId/reset-password — le mot de passe
 * est généré par le navigateur, pour être affiché une fois. Même route que le
 * tableau de bord.
 */
export async function apiResetMemberPassword(
  orgId: string,
  memberId: string,
  newPassword: string,
): Promise<{ email: string }> {
  return req<{ email: string }>('POST', `/organizations/${orgId}/members/${memberId}/reset-password`, {
    newPassword,
  });
}

export async function apiRemoveMember(orgId: string, memberId: string): Promise<void> {
  return req<void>('DELETE', `/organizations/${orgId}/members/${memberId}`);
}

export async function apiCreateVenue(
  orgId: string,
  data: VenueInput & { name: string; address: string },
): Promise<Venue> {
  return req<Venue>('POST', `/organizations/${orgId}/venues`, data);
}

export async function apiUpdateVenue(
  orgId: string,
  venueId: string,
  data: VenueInput,
): Promise<Venue> {
  return req<Venue>('PATCH', `/organizations/${orgId}/venues/${venueId}`, data);
}

// ─── Utilisateurs (cross-tenant) ──────────────────────────────────────────────

export interface UserMembership {
  orgRole: string;
  organization: { id: string; name: string; slug: string };
}

export interface BackofficeUserListItem {
  id: string;
  email: string;
  /**
   * Compte archivé dont l'adresse a été rendue : la personne s'est réinscrite
   * (ou peut le faire) avec un compte neuf. La même adresse peut donc
   * apparaître deux fois — ici, et sur le compte neuf.
   */
  adresseLiberee?: boolean;
  displayName: string;
  globalRole: string;
  isActive: boolean;
  createdAt: string;
  memberships: UserMembership[];
}

export async function apiListUsers(): Promise<BackofficeUserListItem[]> {
  return req<BackofficeUserListItem[]>('GET', '/backoffice/users');
}

/**
 * Archive ou réactive un compte (`isActive`).
 *
 * Le compte et son historique de commandes sont conservés — c'est un archivage
 * réversible, pas une suppression. L'effet est immédiat : le serveur relit
 * `isActive` à chaque requête, une session ouverte cesse donc de fonctionner.
 */
export async function apiSetUserArchived(
  userId: string,
  archived: boolean,
): Promise<BackofficeUserListItem> {
  return req<BackofficeUserListItem>(
    'PATCH',
    `/backoffice/users/${userId}/${archived ? 'archive' : 'unarchive'}`,
  );
}

/**
 * DELETE /backoffice/users/:id — efface définitivement un compte.
 *
 * Pendant de l'archivage : archiver coupe l'accès en gardant tout, supprimer
 * efface. Le serveur refuse sur soi-même, sur le dernier administrateur
 * plateforme actif, et sur tout compte portant des commandes — l'effacer
 * retirerait ce chiffre d'affaires de la comptabilité.
 */
export async function apiDeleteUser(userId: string): Promise<{ deleted: boolean; email: string }> {
  return req<{ deleted: boolean; email: string }>('DELETE', `/backoffice/users/${userId}`);
}

// ─── Groups (cross-tenant CRUD) ────────────────────────────────────────────────

export interface CreateGroupInput {
  orgId: string;
  name: string;
  description?: string;
  emailDomain?: string;
}

export async function apiListGroups(): Promise<GroupListItem[]> {
  return req<GroupListItem[]>('GET', '/backoffice/groups');
}

export async function apiCreateGroup(data: CreateGroupInput): Promise<GroupListItem> {
  return req<GroupListItem>('POST', '/backoffice/groups', data);
}

export async function apiDeleteGroup(id: string): Promise<{ deleted: boolean }> {
  return req<{ deleted: boolean }>('DELETE', `/backoffice/groups/${id}`);
}

// ─── Notifications push ────────────────────────────────────────────────────────

export interface SendNotificationInput {
  title: string;
  body?: string;
  orgId?: string;
}

export interface SendNotificationResult {
  sent: number;
  failed: number;
  recipients: number;
}

export async function apiSendNotification(
  data: SendNotificationInput,
): Promise<SendNotificationResult> {
  return req<SendNotificationResult>('POST', '/backoffice/notifications/send', data);
}

// ─── Notifications programmées ────────────────────────────────────────────────

export interface ScheduleNotificationInput {
  title: string;
  body?: string;
  scheduledAt: string; // ISO 8601
  orgId?: string;
}

export interface ScheduledPush {
  id: string;
  title: string;
  body: string;
  scheduledAt: string;
  status: string;
  sentCount: number;
  sentAt: string | null;
  organizationId: string | null;
  organization: { id: string; name: string } | null;
  createdAt: string;
}

export async function apiScheduleNotification(data: ScheduleNotificationInput): Promise<ScheduledPush> {
  return req<ScheduledPush>('POST', '/backoffice/notifications/schedule', data);
}

export async function apiListScheduledNotifications(): Promise<ScheduledPush[]> {
  return req<ScheduledPush[]>('GET', '/backoffice/notifications/scheduled');
}

export async function apiCancelScheduledNotification(id: string): Promise<ScheduledPush> {
  return req<ScheduledPush>('DELETE', `/backoffice/notifications/scheduled/${id}`);
}

// ─── Avis clients ─────────────────────────────────────────────────────────────

/** Une note laissée par un client sur une commande récupérée. */
export interface AvisClient {
  id: string;
  stars: number;
  /** Facultatif : la plupart des clients notent sans écrire. */
  comment: string | null;
  createdAt: string;
  /** Le LIEU (« Le Dôme de Marseille »), en plus de la buvette (04/12/2026). Null si inconnu. */
  lieu?: string | null;
  /** La buvette notée. Null si elle a été supprimée depuis. */
  buvette: string | null;
  commande: number | string | null;
}

export interface AvisOrganisation {
  total: number;
  /** Sur 5, une décimale. `null` tant qu'aucune note n'existe. */
  moyenne: number | null;
  repartition: { stars: number; nombre: number }[];
  notes: AvisClient[];
}

/**
 * Les notes d'un club — MÊME endpoint que sa propre console.
 *
 * Un SUPER_ADMIN franchit la garde d'organisation, il n'y a donc qu'une
 * route et une seule façon de calculer. Deux routes donneraient deux
 * moyennes pour la même buvette.
 */
export async function apiGetOrgAvis(orgId: string): Promise<AvisOrganisation> {
  return req<AvisOrganisation>('GET', `/organizations/${orgId}/avis`);
}

/** Un avis de la plateforme, avec son club (27/11/2026). */
export interface AvisPlateforme extends AvisClient {
  /** `breakeat` : une commande BreakEat ; `flaix` : une commande passée chez Flaix. */
  source: 'breakeat' | 'flaix';
  /** Null pour une note Flaix qu'aucun club ne reconnaît (lieu ou match inconnus). */
  club: { id: string; nom: string } | null;
}

/**
 * TOUS les avis de la plateforme, les plus récents d'abord (SUPER_ADMIN).
 * Le filtrage se fait dans la page (`lib/avis.ts`).
 */
export async function apiGetToutesLesNotes(): Promise<{ notes: AvisPlateforme[] }> {
  return req<{ notes: AvisPlateforme[] }>('GET', '/backoffice/avis');
}

// ─── Blasons des clubs (29/11/2026) ───────────────────────────────────────────

/** Un club adverse : son nom, ses variantes, son logo. */
export interface Blason {
  id: string;
  nom: string;
  alias: string[];
  logoUrl: string;
  /** « Ligue 1 », « Ligue Magnus »… départage deux clubs de même nom. */
  ligue?: string | null;
}

/** Toute une ligue d'un coup : créés, mis à jour, refusés, matchs complétés. */
export async function apiImporterBlasons(clubs: { ligue: string; nom: string; alias: string[]; logoUrl: string }[]) {
  return req<{ crees: number; modifies: number; refus: { nom: string; raison: string }[]; appliques: number }>(
    'POST',
    '/backoffice/blasons/import',
    { clubs },
  );
}

export async function apiListerBlasons(): Promise<Blason[]> {
  return req<Blason[]>('GET', '/backoffice/blasons');
}

/** Crée le club ; `appliques` = matchs à venir complétés aussitôt. */
export async function apiCreerBlason(data: { nom: string; alias: string[]; logoUrl: string; ligue?: string }) {
  return req<{ blason: Blason; appliques: number }>('POST', '/backoffice/blasons', data);
}

export async function apiModifierBlason(
  id: string,
  data: { nom?: string; alias?: string[]; logoUrl?: string; ligue?: string },
) {
  return req<{ blason: Blason; appliques: number }>('PATCH', `/backoffice/blasons/${id}`, data);
}

export async function apiSupprimerBlason(id: string) {
  return req<{ ok: true }>('DELETE', `/backoffice/blasons/${id}`);
}

// ─── Suppression organisation ─────────────────────────────────────────────────

/**
 * Supprime un club. `confirmation` doit reproduire son nom à l'identique.
 *
 * Le serveur REFUSE tant que le club porte des commandes : elles ne cascadent
 * pas et survivraient à sa suppression, hors de tout écran mais toujours
 * comptées. Sa phrase dit alors quoi faire — il faut la montrer telle quelle.
 */
export async function apiDeleteOrganization(
  id: string,
  confirmation: string,
): Promise<{ deleted: boolean }> {
  return req<{ deleted: boolean }>('DELETE', `/backoffice/organizations/${id}`, { confirmation });
}

/** Ce que la remise à zéro a effacé, poste par poste. */
export interface ResetOrgDataResult {
  organization: string;
  supprime: {
    commandes: number;
    fidelite: number;
    notifications: number;
    comptoirs: number;
    evenements: number;
    buvettes: number;
  };
}

/**
 * POST /backoffice/organizations/:id/reset-data — vide les données
 * d'exploitation en conservant l'organisation.
 *
 * `confirmation` doit reproduire EXACTEMENT le nom de l'organisation ; le
 * serveur refuse sinon. Le lieu (GPS, mots-clés), les accès et les groupes
 * survivent — sans eux, plus personne ne pourrait se reconnecter ensuite.
 */
/** Le réglage « lieu d'essai » d'un lieu (22/12/2026). */
export interface LieuDEssai {
  venueId: string;
  nom: string;
  lieuDEssai: boolean;
  /** Passé en réel à cette date (ISO) ; null = encore à l'essai (ou réel). */
  essaiJusquAu: string | null;
}

export async function apiLieuxDEssai(orgId: string): Promise<LieuDEssai[]> {
  return req<LieuDEssai[]>('GET', `/backoffice/organizations/${orgId}/lieux-essai`);
}

export async function apiReglerLieuDEssai(
  venueId: string,
  reglage: { lieuDEssai: boolean; essaiJusquAu: string | null },
): Promise<LieuDEssai> {
  return req<LieuDEssai>('PATCH', `/backoffice/venues/${venueId}/essai`, reglage);
}

export async function apiResetOrgData(
  id: string,
  confirmation: string,
): Promise<ResetOrgDataResult> {
  return req<ResetOrgDataResult>('POST', `/backoffice/organizations/${id}/reset-data`, {
    confirmation,
  });
}

// ─── Données de démonstration ──────────────────────────────────────────────────

/** Ce qu'une purge de la démonstration effacerait. */
export interface ApercuDemo {
  commandes: number;
  montantCents: number;
  comptes: number;
  plusAncienne: string | null;
  plusRecente: string | null;
  parOrganisation: Array<{
    organizationId: string;
    nom: string;
    commandes: number;
    montantCents: number;
  }>;
  /** La phrase à recopier pour confirmer. */
  phraseConfirmation: string;
}

export interface BilanPurgeDemo {
  commandes: number;
  paiements: number;
  mouvementsPoints: number;
  soldesCorriges: number;
  creneaux: number;
}

/** GET /backoffice/demo — lecture seule. */
export async function apiApercuDemo(): Promise<ApercuDemo> {
  return req<ApercuDemo>('GET', '/backoffice/demo');
}

/** POST /backoffice/demo/purge — irréversible ; la phrase doit être exacte. */
export async function apiPurgerDemo(confirmation: string): Promise<BilanPurgeDemo> {
  return req<BilanPurgeDemo>('POST', '/backoffice/demo/purge', { confirmation });
}

// ─── Formatting helpers ────────────────────────────────────────────────────────

/** Integer cents → "1 234,56 €" (French formatting). */
export function formatEuros(cents: number): string {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
  }).format(cents / 100);
}

// ─── Dépôt d'images (30/11/2026) ──────────────────────────────────────────────

export type UsageImage = 'photo-lieu' | 'logo-club';

/** Le dépôt est-il branché côté serveur (compartiment configuré) ? */
export async function apiDepotImagesDisponible(orgId?: string): Promise<boolean> {
  try {
    const r = await req<{ disponible: boolean }>('GET', orgId ? `/organizations/${orgId}/images/disponible` : '/images/disponible');
    return !!r?.disponible;
  } catch {
    return false;
  }
}

/**
 * Dépose une image déjà recadrée et compressée (`lib/preparer-image.ts`) et
 * rend son adresse publique, à mettre dans le champ habituel.
 * `fetch` nu : le corps est un `FormData` (voir `apiDeposerDocument`).
 */
export async function apiDeposerImage(
  orgId: string,
  usage: UsageImage,
  image: Blob,
  nom: string,
): Promise<{ url: string; largeur: number; hauteur: number }> {
  const corps = new FormData();
  corps.append('fichier', image, nom);
  const res = await fetch(`${API_URL}/organizations/${orgId}/images?usage=${usage}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${getToken()}` },
    body: corps,
  });
  if (!res.ok) {
    const detail = await res.json().catch(() => null);
    const message = Array.isArray(detail?.message) ? detail.message.join(' ') : detail?.message;
    throw new Error(message ?? `Dépôt impossible (${res.status})`);
  }
  return res.json() as Promise<{ url: string; largeur: number; hauteur: number }>;
}

// ─── Version de l'app (07/12/2026) ─────────────────────────────────────────

/** La version minimale (bloquante) et la version conseillée, par plateforme. */
export interface ReglageVersionsApp {
  ios: { minimale: string | null; conseillee: string | null };
  android: { minimale: string | null; conseillee: string | null };
  message: string | null;
}

export async function apiLireVersionsApp(): Promise<ReglageVersionsApp> {
  return req<ReglageVersionsApp>('GET', '/backoffice/version-app');
}

export async function apiReglerVersionsApp(reglage: ReglageVersionsApp): Promise<ReglageVersionsApp> {
  return req<ReglageVersionsApp>('PUT', '/backoffice/version-app', reglage);
}
