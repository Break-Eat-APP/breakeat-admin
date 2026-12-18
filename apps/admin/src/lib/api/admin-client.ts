/**
 * admin-client.ts — centralised API client for the BREAK EAT admin panel.
 *
 * All requests are authenticated via Bearer token stored in localStorage.
 * A 401 response auto-redirects to /login and clears stored credentials.
 *
 * localStorage keys:
 *   admin_token   — JWT access token
 *   admin_user    — JSON-serialised AdminUser (id, email, displayName, globalRole)
 *   admin_org_id  — UUID of the current working organisation
 *   admin_org_name — Display name of the current working organisation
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
  return localStorage.getItem('admin_token') ?? '';
}

export function getOrgId(): string {
  if (typeof window === 'undefined') return '';
  return localStorage.getItem('admin_org_id') ?? '';
}

/** Un lieu de la plateforme, tel que le sélecteur du super admin le liste. */
export interface LieuPlateforme {
  id: string;
  name: string;
  status: string;
}

/**
 * TOUS LES LIEUX — réservé au super admin (le serveur refuse les autres).
 *
 * Décision de Rémi (10/11/2026) : avec son adresse super admin, il entre dans
 * le tableau de bord de N'IMPORTE QUEL lieu, sans le compte d'un membre.
 */
export async function apiTousLesLieux(): Promise<LieuPlateforme[]> {
  return req<LieuPlateforme[]>('GET', '/backoffice/organizations');
}

/** Change le lieu de travail ; la page est rechargée par l'appelant. */
export function choisirLieu(lieu: { id: string; name: string }): void {
  localStorage.setItem('admin_org_id', lieu.id);
  localStorage.setItem('admin_org_name', lieu.name);
}

export function getOrgName(): string {
  if (typeof window === 'undefined') return '';
  return localStorage.getItem('admin_org_name') ?? '';
}

export function getStoredUser(): AdminUser | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem('admin_user');
    return raw ? (JSON.parse(raw) as AdminUser) : null;
  } catch {
    return null;
  }
}

/** Jeton de renouvellement (7 jours) — sert a prolonger la session sans ressaisie. */
export function getRefreshToken(): string {
  if (typeof window === 'undefined') return '';
  return localStorage.getItem('admin_refresh') ?? '';
}

export function setSessionTokens(accessToken: string, refreshToken?: string): void {
  localStorage.setItem('admin_token', accessToken);
  if (refreshToken) localStorage.setItem('admin_refresh', refreshToken);
}

export function clearSession(): void {
  localStorage.removeItem('admin_token');
  localStorage.removeItem('admin_refresh');
  localStorage.removeItem('admin_user');
  localStorage.removeItem('admin_org_id');
  localStorage.removeItem('admin_org_name');
}

// ─── Base fetch ────────────────────────────────────────────────────────────────

/**
 * Échange le jeton de renouvellement contre un nouveau jeton d'accès.
 *
 * Renvoie faux si le renouvellement est impossible (pas de jeton, ou expiré) :
 * l'appelant déconnecte alors pour de bon.
 */
/**
 * Le renouvellement en cours, PARTAGE par toutes les requetes.
 *
 * Le serveur fait tourner le jeton de renouvellement : le premier usage le
 * consomme, un second usage du meme jeton est refuse. Or la page Campagnes lance deux requetes a la fois.
 * Jeton d'acces expire, chaque requete recevait son 401 et lancait SON
 * renouvellement avec le meme jeton : le premier reussissait, le second
 * etait refuse, et ce refus etait pris pour une session morte. Tout etait
 * efface -- organisation choisie comprise, et le dashboard
 * "sautait" au clic alors que la session etait valide.
 *
 * Desormais un seul renouvellement part ; les requetes qui arrivent pendant
 * ce temps en attendent le resultat.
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
      // serveur refuse le notre, mais la session vit encore si le jeton stocke
      // a change. L'effacer deconnecterait les deux onglets.
      return getRefreshToken() !== refresh && Boolean(getToken());
    }
    const data = (await res.json()) as { accessToken?: string; refreshToken?: string };
    if (!data.accessToken) return false;
    setSessionTokens(data.accessToken, data.refreshToken);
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
   * Vrai quand la session a DEJA ete renouvelee pour cette requete.
   *
   * Sans ce drapeau, un 401 qui persiste apres renouvellement relançait la
   * reprise indefiniment : chaque tentative reussissait a renouveler, echouait
   * de nouveau, et repartait. L'API recevait des dizaines d'appels par clic.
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
  // Le jeton d'accès ne vit que 15 minutes ; le jeton de renouvellement, 7
  // jours. Sans cette reprise, un manager qui passe un quart d'heure sur une
  // page — le temps d'aller chercher une information ailleurs, par exemple sur
  // Stripe — était éjecté au clic suivant, sans comprendre pourquoi. Le geste
  // avait l'air de « faire sauter le dashboard ».
  //
  // Une seule tentative, et jamais sur la route de renouvellement elle-même :
  // un jeton mort relancerait sinon la reprise à l'infini.
  if (res.status === 401 && !noAuth && !dejaRenouvele && !path.startsWith('/auth/refresh')) {
    // Le jeton a change pendant que cette requete voyageait : une voisine l'a
    // deja renouvele. On rejoue avec le neuf, sans en consommer un de plus.
    const courant = getToken();
    if (courant && courant !== jetonEnvoye) return req<T>(method, path, body, noAuth, true);

    const renouvele = await renouvelerSession();
    if (renouvele) return req<T>(method, path, body, noAuth, true);
  }

  // 401 APRES un renouvellement reussi : le jeton est bon, c'est l'ACTION qui
  // est refusee. Deconnecter serait trompeur — on le dit tel quel.
  if (res.status === 401 && dejaRenouvele) {
    throw new Error(
      "Ton compte n'a pas le droit d'effectuer cette action. " +
        'Vérifie ton rôle dans l’organisation.',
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

  const data = await res.json().catch(() => ({})) as Record<string, unknown>;
  if (!res.ok) {
    const brut = (data['message'] as string | undefined) ?? `HTTP ${res.status}`;
    // Le seul refus encore rédigé en anglais par le serveur.
    const msg = brut === 'Invalid credentials' ? 'E-mail ou mot de passe incorrect.' : brut;
    throw new Error(msg);
  }
  return data as T;
}

// ─── Types ─────────────────────────────────────────────────────────────────────

export interface AdminUser {
  id: string;
  email: string;
  displayName: string;
  globalRole: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Membership {
  id: string;
  organizationId: string;
  orgRole: string;
  organization: { id: string; name: string; slug: string; status: string };
}

/**
 * Une invitation qu'un club m'a envoyée et que je n'ai pas encore acceptée
 * (16/11/2026). Tant qu'elle n'est pas acceptée, elle ne donne aucun droit.
 */
export interface InvitationRecue {
  id: string;
  orgRole: string;
  expiresAt: string;
  organization: { id: string; name: string; logoUrl: string | null };
  supplier: { id: string; name: string } | null;
}

export interface MeWithMemberships extends AdminUser {
  memberships: Membership[];
  /** Absent d'un serveur antérieur au 16/11 : toujours lire `?? []`. */
  invitations?: InvitationRecue[];
}

export interface AuthResponse {
  user: AdminUser;
  accessToken: string;
  refreshToken: string;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  status: string;
  /** Compte Stripe DU CLUB : toutes ses buvettes encaissent dessus. */
  stripeAccountId?: string | null;
  stripeAccountStatus?: 'NOT_ONBOARDED' | 'PENDING' | 'ACTIVE' | 'RESTRICTED' | 'REJECTED';
  stripeChargesEnabled?: boolean;
  logoUrl?: string | null;
  primaryColor?: string | null;
  description?: string | null;
  /** Le sport et la ligue du club (30/11/2026) : ils choisissent les bons blasons. */
  sport?: string | null;
  ligue?: string | null;
  createdAt: string;
  updatedAt: string;
  members?: OrgMember[];
}

export interface OrgMember {
  id: string;
  userId: string;
  organizationId: string;
  orgRole: string;
  supplierId: string | null;
  createdAt: string;
}

/** Member row enriched with user + supplier details (from GET /members or POST /invite) */
export interface OrgMemberWithUser extends OrgMember {
  user: {
    id: string;
    email: string;
    displayName: string;
    globalRole: string;
  };
  supplier: {
    id: string;
    name: string;
    status: string;
  } | null;
}

/**
 * Réponse d'une invitation. `accountCreated` vaut true quand le compte vient
 * d'être créé : le mot de passe provisoire envoyé est alors actif et doit être
 * transmis. Sinon le compte existait déjà et ce mot de passe a été ignoré.
 */
/**
 * Ce que rend une invitation. Un compte NOUVEAU (créé par le club) est membre
 * tout de suite ; un compte QUI EXISTAIT reçoit une invitation à accepter
 * (`enAttente`), et n'est pas encore membre.
 */
export type InviteResult =
  | (OrgMemberWithUser & { accountCreated: boolean; enAttente?: false })
  | {
      enAttente: true;
      accountCreated: false;
      invitationId: string;
      orgRole: string;
      expiresAt: string;
      user: { id: string; email: string; displayName: string };
    };

/** Une invitation envoyée par le club, en attente d'acceptation. */
export interface InvitationDuClub {
  id: string;
  orgRole: string;
  expiresAt: string;
  createdAt: string;
  user: { email: string; displayName: string };
  supplier: { id: string; name: string } | null;
}

export type EventVisibility = 'PUBLIC' | 'PRIVATE';

export interface AdminEvent {
  id: string;
  name: string;
  slug?: string;
  startAt: string;
  endAt: string;
  status: string;
  organizationId: string;
  venueId: string;
  description?: string | null;
  logoUrl?: string | null;
  primaryColor?: string | null;
  // Phase 14.7 — access & visibility
  visibility?: EventVisibility;
  /** Present on single-event reads (GET /events/:id): groups granted access. */
  groups?: { groupId: string }[];
  /** Lien du rapport Flaix de ce match — posé à la main après l'événement. */
  flaixReportUrl?: string | null;
  /**
   * Lien de COMMANDE Flaix de ce match — la page que le CLIENT ouvre.
   *
   * À ne pas confondre avec le rapport, qui s'adresse au directeur après coup.
   * Celui-ci s'adresse au client pendant le match, et c'est la date de
   * l'événement qui décide lequel s'ouvre.
   */
  flaixOrderUrl?: string | null;
  /** Importé du calendrier Flaix (25/11/2026) : nom, horaires et lien se modifient dans Flaix. */
  flaixEventId?: string | null;
  /** L'heure d'ouverture de la commande donnée par Flaix, ou null. */
  ordersOpenAt?: string | null;
  /** « Click & Collect indisponible » coché par le club (28/11/2026). */
  clickCollectIndisponible?: boolean;
  /** Flaix a fermé la commande dans ses réglages (28/11/2026) ; null sinon. */
  flaixCommandeFermeeLe?: string | null;
  /**
   * L'ADVERSAIRE DU MATCH — son nom et son blason.
   *
   * Ce que le CALENDRIER de l'app montre a la place du numero du jour.
   * Saisis au meme endroit que le lien : une rencontre se renseigne d'un
   * geste.
   *
   * A ne pas confondre avec `logoUrl` juste au-dessus, qui est le branding
   * de l'evenement et retombe sur le logo du CLUB quand il est vide.
   */
  opponentName?: string | null;
  opponentLogoUrl?: string | null;
  /** « Coupe de France », « Ligue Europa »… sous l'adversaire dans l'app (30/11/2026). */
  competition?: string | null;
  /**
   * L'AFFICHE DE L'EVENEMENT — le flyer d'un concert, en PORTRAIT.
   *
   * Un blason est rond ; une affiche est un portrait 2:3 dont le titre,
   * l'artiste et la date vivent dans la hauteur. Remplie, elle remplace le
   * blason dans le calendrier de l'app, et la case change de forme.
   *
   * Un troisieme champ plutot qu'un reemploi de `opponentLogoUrl` : les deux
   * ne se DESSINENT pas pareil, et un seul champ pour les deux obligerait le
   * code a deviner lequel il tient.
   */
  posterUrl?: string | null;
  /**
   * Vrai pour le contenant unique d'un lieu OUVERT EN CONTINU (restaurant).
   * Il n'a ni date ni fin : son lien Flaix vaut tous les jours.
   */
  isPermanentContainer?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Supplier {
  id: string;
  name: string;
  slug?: string;
  status: string;
  preparationZone?: string | null;
  /** Plan d'accès propre à cette buvette (null ⇒ plan général du lieu). */
  planUrl?: string | null;
  /** Enseigne de la buvette, montrée au client au moment de choisir son stand. */
  imageUrl?: string | null;
  /** Compte Stripe Connect de la buvette — c'est là que l'argent arrive. */
  stripeAccountId?: string | null;
  stripeAccountStatus?: 'NOT_ONBOARDED' | 'PENDING' | 'ACTIVE' | 'RESTRICTED' | 'REJECTED';
  stripeChargesEnabled?: boolean;
  stripePayoutsEnabled?: boolean;
  isExternal?: boolean;
  referralCode?: string | null;
  organizationId: string;
  createdAt: string;
}

export interface FeatureFlag {
  id: string;
  key: string;
  enabled: boolean;
  scope: 'GLOBAL' | 'ORGANIZATION' | 'EVENT';
  scopeId: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
}

export interface AppSetting {
  id: string;
  key: string;
  value: unknown;
  scope: 'GLOBAL' | 'ORGANIZATION' | 'EVENT';
  scopeId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SimulatorStats {
  eventId: string;
  stats: Record<string, number>;
  total: number;
}

// ─── Auth ──────────────────────────────────────────────────────────────────────

export async function apiLogin(email: string, password: string): Promise<AuthResponse> {
  return req<AuthResponse>('POST', '/auth/login', { email, password }, true);
}

// « Mot de passe oublié » (29/11/2026) : le parcours de l'app, déjà en place
// côté serveur (`password-reset.service.ts`) — un code à six chiffres par
// courriel, valable 15 minutes. Mêmes comptes que l'app et le back-office.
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

export async function apiMeWithMemberships(): Promise<MeWithMemberships> {
  return req<MeWithMemberships>('GET', '/auth/me/memberships');
}

// ─── Organizations ─────────────────────────────────────────────────────────────

export async function apiGetOrganization(id: string): Promise<Organization> {
  return req<Organization>('GET', `/organizations/${id}`);
}

export async function apiCreateOrganization(data: {
  name: string;
  slug: string;
}): Promise<Organization> {
  return req<Organization>('POST', '/organizations', data);
}

export async function apiAddMember(
  orgId: string,
  data: { userId: string; role: string },
): Promise<OrgMember> {
  return req<OrgMember>('POST', `/organizations/${orgId}/members`, data);
}

/** PATCH /organizations/:id/branding — update logo, color, description */
export async function apiUpdateOrgBranding(
  orgId: string,
  /** `null` RETIRE la valeur ; omettre le champ la laisse telle quelle. */
  data: {
    logoUrl?: string | null;
    primaryColor?: string | null;
    description?: string;
    /** Le sport et la ligue du club (30/11/2026) ; `null` les retire. */
    sport?: string | null;
    ligue?: string | null;
  },
): Promise<Organization> {
  return req<Organization>('PATCH', `/organizations/${orgId}/branding`, data);
}

/** PATCH /organizations/:orgId/events/:id — update event fields (name, dates, branding, access) */
export async function apiUpdateEvent(
  orgId: string,
  eventId: string,
  data: {
    name?: string;
    startAt?: string;
    endAt?: string;
    description?: string;
    logoUrl?: string;
    primaryColor?: string;
    // Phase 14.7 — access & visibility. groupIds REPLACES the event's group
    // set when provided (send [] to clear); omit to leave links unchanged.
    visibility?: EventVisibility;
    groupIds?: string[];
    /** « Click & Collect indisponible » pour cet événement (28/11/2026). */
    clickCollectIndisponible?: boolean;
  },
): Promise<AdminEvent> {
  return req<AdminEvent>('PATCH', `/organizations/${orgId}/events/${eventId}`, data);
}

/**
 * Pose (ou retire, avec `null`) le lien du rapport Flaix d'un événement.
 *
 * Route à part de `apiUpdateEvent` : elle accepte un événement TERMINÉ, le
 * rapport arrivant après le match. Le serveur n'accepte que des liens
 * https vers flaixlabs.com, et dit pourquoi il refuse.
 */
export async function apiDefinirRapportFlaix(
  orgId: string,
  eventId: string,
  url: string | null,
): Promise<{ id: string; flaixReportUrl: string | null }> {
  return req('PATCH', `/organizations/${orgId}/events/${eventId}/rapport-flaix`, { url });
}

/**
 * Pose (ou retire) les liens de COMMANDE Flaix de PLUSIEURS événements d'un coup.
 *
 * C'est tout l'intérêt : Flaix crée une adresse par événement, des mois à
 * l'avance. Le club colle sa saison en une fois et n'y revient plus — au lieu
 * de remplacer un lien unique avant chaque match.
 *
 * Tout ou rien : un seul lien refusé, et rien n'est enregistré. Le message du
 * serveur nomme l'événement fautif.
 */
/** Ce qu'un enregistrement de ligne de match rend : seuls les champs ecrits. */
export interface LigneMatchFlaix {
  id: string;
  flaixOrderUrl?: string | null;
  opponentName?: string | null;
  competition?: string | null;
  opponentLogoUrl?: string | null;
  posterUrl?: string | null;
}

/**
 * LE LIEN ET L'ADVERSAIRE D'UN MATCH, enregistres ensemble.
 *
 * Un champ ABSENT n'est pas touche ; `null` ou vide l'efface. C'est ce qui
 * permet de corriger un blason sans reenvoyer le lien — et la reponse ne
 * rend QUE les champs ecrits, pour que l'ecran n'efface pas localement ce
 * qui est toujours en base.
 */
// ─── Le calendrier Flaix d'un lieu (25/11/2026) ───────────────────────────

export interface LigneApercuFlaix {
  cle: string;
  nom: string;
  debut: string;
  fin: string;
  ouvreLe: string | null;
  affiche: string | null;
  annule: boolean;
  /** creer · adopter (match saisi à la main, relié) · modifier · a_jour · ignorer */
  action: 'creer' | 'adopter' | 'modifier' | 'a_jour' | 'ignorer';
  eventId: string | null;
  raison: string | null;
}

export interface ReglageFluxFlaix {
  lieu: string | null;
  actif: boolean;
  /** La dernière lecture réussie de Flaix, la dernière erreur et sa date (18/12/2026). */
  luLe?: string | null;
  erreur?: string | null;
  erreurLe?: string | null;
  bilan?: { crees: number; modifies: number; erreur?: string };
}

export async function apiReglageFluxFlaix(orgId: string, venueId: string): Promise<ReglageFluxFlaix> {
  return req('GET', `/organizations/${orgId}/venues/${venueId}/flux-flaix`);
}

export async function apiApercuFluxFlaix(
  orgId: string,
  venueId: string,
  lien: string,
): Promise<{ lieu: string; evenements: LigneApercuFlaix[] }> {
  return req('POST', `/organizations/${orgId}/venues/${venueId}/flux-flaix/apercu`, { lien });
}

export async function apiReglerFluxFlaix(
  orgId: string,
  venueId: string,
  params: { lien?: string | null; actif: boolean },
): Promise<ReglageFluxFlaix> {
  return req('PUT', `/organizations/${orgId}/venues/${venueId}/flux-flaix`, params);
}

export async function apiDefinirLiensCommandeFlaix(
  orgId: string,
  liens: {
    eventId: string;
    url?: string | null;
    opponentName?: string | null;
    competition?: string | null;
    opponentLogoUrl?: string | null;
    posterUrl?: string | null;
  }[],
): Promise<LigneMatchFlaix[]> {
  return req('PATCH', `/organizations/${orgId}/events/flaix/liens-commande`, { liens });
}

/** GET /organizations/:id/members — enriched with user + supplier info */
export async function apiGetOrgMembers(orgId: string): Promise<OrgMemberWithUser[]> {
  return req<OrgMemberWithUser[]>('GET', `/organizations/${orgId}/members`);
}

/**
 * POST /organizations/:id/invite — invite par e-mail, sans connaître d'UUID.
 *
 * `temporaryPassword` permet d'intégrer quelqu'un qui n'a pas encore de compte :
 * il est alors créé à la volée. Sans lui, le backend répond 404 si l'e-mail est
 * inconnu.
 */
export async function apiInviteMember(
  orgId: string,
  data: { email: string; role: string; supplierId?: string; temporaryPassword?: string },
): Promise<InviteResult> {
  return req<InviteResult>('POST', `/organizations/${orgId}/invite`, data);
}

/**
 * POST /organizations/:id/members/:memberId/reset-password
 *
 * Redefinit le mot de passe d'un membre. Le mot de passe est genere par le
 * NAVIGATEUR et envoye, exactement comme a l'invitation : c'est ce qui permet
 * de l'afficher une fois a l'ecran. Le serveur ne renvoie que l'e-mail.
 *
 * Comble un trou du modele : l'invitation ne pose un mot de passe qu'a la
 * creation du compte, et reinviter un membre existant echoue sur « deja
 * membre ». Un mot de passe perdu rendait donc le compte inaccessible pour
 * toujours.
 */
export async function apiResetMemberPassword(
  orgId: string,
  memberId: string,
  newPassword: string,
): Promise<{ email: string }> {
  return req<{ email: string }>(
    'POST',
    `/organizations/${orgId}/members/${memberId}/reset-password`,
    { newPassword },
  );
}
/** POST /organizations/invitations/:id/accepter — j'accepte l'invitation d'un club. */
export async function apiAccepterInvitation(invitationId: string): Promise<void> {
  await req<unknown>('POST', `/organizations/invitations/${invitationId}/accepter`);
}

/** POST /organizations/invitations/:id/refuser — je refuse l'invitation d'un club. */
export async function apiRefuserInvitation(invitationId: string): Promise<void> {
  await req<unknown>('POST', `/organizations/invitations/${invitationId}/refuser`);
}

/** GET /organizations/:id/invitations — les invitations en attente du club. */
export async function apiInvitationsDuClub(orgId: string): Promise<InvitationDuClub[]> {
  return req<InvitationDuClub[]>('GET', `/organizations/${orgId}/invitations`);
}

/** DELETE /organizations/:id/invitations/:invitationId — le club retire son invitation. */
export async function apiAnnulerInvitation(orgId: string, invitationId: string): Promise<void> {
  return req<void>('DELETE', `/organizations/${orgId}/invitations/${invitationId}`);
}

/** DELETE /organizations/:id/members/:memberId */
export async function apiRemoveMember(orgId: string, memberId: string): Promise<void> {
  return req<void>('DELETE', `/organizations/${orgId}/members/${memberId}`);
}

// ─── Events ───────────────────────────────────────────────────────────────────

/**
 * Les événements d'un club.
 *
 * `avecContenantPermanent` : un lieu OUVERT EN CONTINU (restaurant) porte un
 * contenant unique et invisible, masqué par défaut — il n'a aucun sens dans
 * une liste d'événements. Mais c'est LUI qui porte le lien Flaix d'un tel
 * lieu : sans ce drapeau, un restaurant basculé en Flaix n'aurait nulle part
 * où coller son adresse, et resterait « Bientôt » pour toujours.
 */
export async function apiGetEvents(
  orgId: string,
  avecContenantPermanent = false,
): Promise<AdminEvent[]> {
  const suffixe = avecContenantPermanent ? '?includePermanent=true' : '';
  return req<AdminEvent[]>('GET', `/organizations/${orgId}/events${suffixe}`);
}

export async function apiGetEvent(orgId: string, id: string): Promise<AdminEvent> {
  return req<AdminEvent>('GET', `/organizations/${orgId}/events/${id}`);
}

export async function apiCreateEvent(
  orgId: string,
  data: {
    venueId: string;
    name: string;
    startAt: string;
    endAt: string;
    /** Facultatifs, dès la création (28/11/2026) : mêmes contrôles que la fiche. */
    flaixOrderUrl?: string;
    opponentName?: string;
    competition?: string;
    opponentLogoUrl?: string;
    posterUrl?: string;
    clickCollectIndisponible?: boolean;
  },
): Promise<AdminEvent> {
  return req<AdminEvent>('POST', `/organizations/${orgId}/events`, data);
}

/**
 * DELETE /organizations/:orgId/events/:id
 *
 * Le serveur refuse dès qu'une commande y est rattachée : archiver (statut
 * ENDED) est le geste qui sort l'événement de la circulation en conservant
 * tout. Supprimer ne vaut que pour un événement créé par erreur.
 */
export async function apiDeleteEvent(orgId: string, eventId: string): Promise<void> {
  return req<void>('DELETE', `/organizations/${orgId}/events/${eventId}`);
}

export async function apiUpdateEventStatus(
  orgId: string,
  id: string,
  status: string,
): Promise<AdminEvent> {
  return req<AdminEvent>('PATCH', `/organizations/${orgId}/events/${id}/status`, { status });
}

export async function apiAttachSupplier(
  orgId: string,
  eventId: string,
  supplierId: string,
): Promise<void> {
  return req<void>('POST', `/organizations/${orgId}/events/${eventId}/suppliers`, { supplierId });
}

export async function apiDetachSupplier(
  orgId: string,
  eventId: string,
  supplierId: string,
): Promise<void> {
  return req<void>('DELETE', `/organizations/${orgId}/events/${eventId}/suppliers/${supplierId}`);
}

// ─── Suppliers ────────────────────────────────────────────────────────────────

export async function apiGetSuppliers(orgId: string): Promise<Supplier[]> {
  return req<Supplier[]>('GET', `/organizations/${orgId}/suppliers`);
}

/**
 * DELETE /organizations/:orgId/suppliers/:id
 *
 * Le serveur refuse dès qu'une commande y est rattachée : supprimer un point
 * de vente qui a vendu effacerait son chiffre d'affaires. Il se ferme alors
 * plutôt qu'il ne se supprime.
 */
/**
 * Duplique un point de retrait AVEC sa carte, sous un nouveau nom.
 *
 * Quatre points de retrait qui vendent la même chose ne doivent pas demander
 * quatre saisies — ni quatre occasions de se tromper sur un prix ou une TVA.
 * La copie est indépendante : mettre un produit en rupture chez l'une ne touche
 * pas l'autre.
 */
export async function apiDupliquerSupplier(
  orgId: string,
  supplierId: string,
  name: string,
): Promise<Supplier> {
  return req<Supplier>('POST', `/organizations/${orgId}/suppliers/${supplierId}/dupliquer`, {
    name,
  });
}

export async function apiDeleteSupplier(orgId: string, supplierId: string): Promise<void> {
  return req<void>('DELETE', `/organizations/${orgId}/suppliers/${supplierId}`);
}

export async function apiCreateSupplier(
  orgId: string,
  data: { name: string; preparationZone?: string; isExternal?: boolean },
): Promise<Supplier> {
  return req<Supplier>('POST', `/organizations/${orgId}/suppliers`, data);
}

/** (Re)génère le code de parrainage d'un exploitant externe. */
export async function apiRegenerateReferral(
  orgId: string,
  supplierId: string,
): Promise<Supplier> {
  return req<Supplier>('POST', `/organizations/${orgId}/suppliers/${supplierId}/referral`, {});
}

// ─── Push programmés & campagnes (C2/C3) ────────────────────────────────────────

export interface ScheduledPush {
  id: string;
  organizationId: string;
  eventId: string | null;
  kind: 'PUSH' | 'DISCOUNT_CAMPAIGN';
  title: string;
  body: string;
  discountPercent: number | null;
  scheduledAt: string;
  status: 'PENDING' | 'PROCESSING' | 'SENT' | 'CANCELLED' | 'FAILED';
  sentAt: string | null;
  sentCount: number;
  createdAt: string;
}

export async function apiGetScheduledPushes(orgId: string): Promise<ScheduledPush[]> {
  return req<ScheduledPush[]>('GET', `/organizations/${orgId}/scheduled-pushes`);
}

export async function apiCreateScheduledPush(
  orgId: string,
  data: {
    eventId?: string;
    /** Cible un LIEU du club. Absent = tous ses clients. */
    venueId?: string;
    kind?: 'PUSH' | 'DISCOUNT_CAMPAIGN';
    title: string;
    body?: string;
    discountPercent?: number;
    scheduledAt: string;
  },
): Promise<ScheduledPush> {
  return req<ScheduledPush>('POST', `/organizations/${orgId}/scheduled-pushes`, data);
}

export async function apiCancelScheduledPush(orgId: string, id: string): Promise<ScheduledPush> {
  return req<ScheduledPush>('DELETE', `/organizations/${orgId}/scheduled-pushes/${id}`);
}

export async function apiUpdateSupplier(
  orgId: string,
  supplierId: string,
  data: {
    name?: string;
    preparationZone?: string;
    planUrl?: string | null;
    imageUrl?: string | null;
  },
): Promise<Supplier> {
  return req<Supplier>('PATCH', `/organizations/${orgId}/suppliers/${supplierId}`, data);
}

/**
 * Ouvre (ou reprend) l'inscription Stripe d'une buvette.
 *
 * Le compte Connect est créé au premier appel, puis l'adresse renvoyée mène au
 * formulaire de Stripe. Cette adresse est à USAGE UNIQUE et expire vite : on la
 * redemande à chaque clic plutôt que de la conserver.
 */
/**
 * Ouvre l'inscription Stripe DU CLUB — une seule pour toutes ses buvettes.
 * L'adresse renvoyée est à usage unique : on en redemande une à chaque clic.
 */
export async function apiOrgStripeOnboardingLink(
  orgId: string,
): Promise<{ accountId: string; url: string; expiresAt: number }> {
  return req('POST', `/organizations/${orgId}/stripe/onboarding-link`, {});
}

/** Relit l'état du compte du club chez Stripe. */
export async function apiOrgStripeStatus(orgId: string): Promise<Organization> {
  return req('GET', `/organizations/${orgId}/stripe/status`);
}

/** Les deux comptes en présence : celui qui appelle Stripe, celui qui encaisse. */
export interface DiagnosticStripe {
  plateforme: { accountId: string | null; nom: string | null; mode: 'test' | 'reel' | 'inconnu' };
  club: { nom: string; accountId: string | null; etat: string };
  memeCompte: boolean;
  verdict: 'OK' | 'MEME_COMPTE' | 'CLUB_NON_RELIE' | 'CLE_INVALIDE';
}

/** Ce que le serveur a RECU de Stripe — pas ce que Stripe dit avoir envoyé. */
export interface JournalWebhooks {
  evenements: Array<{ id: string; type: string; recuLe: string; traite: boolean }>;
  paiementsAvecCommande: number;
  paiementsSansCommande: number;
}

export async function apiOrgStripeEvenements(orgId: string): Promise<JournalWebhooks> {
  return req('GET', `/organizations/${orgId}/stripe/evenements`);
}

export async function apiOrgStripeDiagnostic(orgId: string): Promise<DiagnosticStripe> {
  return req('GET', `/organizations/${orgId}/stripe/diagnostic`);
}

/**
 * Oublie le compte Stripe du club — de NOTRE côté seulement.
 *
 * Le compte connecté continue d'exister chez Stripe, avec son historique. On
 * efface le lien pour pouvoir en relier un autre : « Reprendre l'inscription »
 * réutilise l'identifiant déjà enregistré et ne permet donc jamais d'en changer.
 */
export async function apiOrgStripeDelier(orgId: string): Promise<Organization> {
  return req('DELETE', `/organizations/${orgId}/stripe`);
}

export async function apiUpdateSupplierStatus(
  orgId: string,
  supplierId: string,
  status: string,
): Promise<Supplier> {
  return req<Supplier>('PATCH', `/organizations/${orgId}/suppliers/${supplierId}/status`, { status });
}

// ─── Groups (Phase 14.7) ────────────────────────────────────────────────────────

export type GroupMemberSource = 'MANUAL' | 'DOMAIN';

export interface Group {
  id: string;
  organizationId: string;
  name: string;
  description?: string | null;
  /** Lowercased domain (no leading @) that auto-joins matching users, or null. */
  emailDomain?: string | null;
  createdAt: string;
  updatedAt: string;
  _count?: { members: number; events: number };
}

export interface GroupMember {
  groupId: string;
  userId: string;
  source: GroupMemberSource;
  createdAt: string;
  user: { id: string; email: string; displayName: string };
}

export async function apiGetGroups(orgId: string): Promise<Group[]> {
  return req<Group[]>('GET', `/organizations/${orgId}/groups`);
}

export async function apiGetGroup(orgId: string, groupId: string): Promise<Group> {
  return req<Group>('GET', `/organizations/${orgId}/groups/${groupId}`);
}

export async function apiCreateGroup(
  orgId: string,
  data: { name: string; description?: string; emailDomain?: string },
): Promise<Group> {
  return req<Group>('POST', `/organizations/${orgId}/groups`, data);
}

export async function apiUpdateGroup(
  orgId: string,
  groupId: string,
  data: { name?: string; description?: string; emailDomain?: string },
): Promise<Group> {
  return req<Group>('PATCH', `/organizations/${orgId}/groups/${groupId}`, data);
}

export async function apiDeleteGroup(orgId: string, groupId: string): Promise<void> {
  return req<void>('DELETE', `/organizations/${orgId}/groups/${groupId}`);
}

export async function apiGetGroupMembers(
  orgId: string,
  groupId: string,
): Promise<GroupMember[]> {
  return req<GroupMember[]>('GET', `/organizations/${orgId}/groups/${groupId}/members`);
}

export async function apiAddGroupMember(
  orgId: string,
  groupId: string,
  email: string,
): Promise<GroupMember> {
  return req<GroupMember>('POST', `/organizations/${orgId}/groups/${groupId}/members`, {
    email,
  });
}

export async function apiRemoveGroupMember(
  orgId: string,
  groupId: string,
  userId: string,
): Promise<void> {
  return req<void>(
    'DELETE',
    `/organizations/${orgId}/groups/${groupId}/members/${userId}`,
  );
}

// ─── Operator Screens (Phase 11) ──────────────────────────────────────────────

export type OperatorScreenKind = 'ORDERS_QUEUE' | 'READY' | 'RECOVERED' | 'GENERAL';
export type SlotKind = 'IMMEDIATE' | 'PAUSE_1' | 'PAUSE_2' | 'GENERAL' | 'CUSTOM';
export type OperatorOrderStatus =
  | 'PAID'
  | 'ACCEPTED'
  | 'PREPARING'
  | 'READY'
  | 'PICKED_UP'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'RECOVERED';

/** Fine-grained display filters persisted on a screen template (server-sanitised). */
export interface ScreenFilters {
  categoryIds?: string[];
  excludeCategoryIds?: string[];
  productIds?: string[];
  excludeProductIds?: string[];
  showRecap?: boolean;
}

/** Org-level, reusable operator-dashboard screen definition. */
export interface OperatorScreenTemplate {
  id: string;
  organizationId: string;
  name: string;
  kind: OperatorScreenKind;
  icon?: string | null;
  sortOrder: number;
  enabled: boolean;
  slotKinds: SlotKind[];
  statuses: OperatorOrderStatus[];
  supplierIds: string[];
  filters: ScreenFilters;
  createdAt: string;
  updatedAt: string;
  /** Present on list responses: number of events this template is applied to. */
  _count?: { eventScreens: number };
}

/** A template applied to one event (per-event order + enable override). */
export interface EventOperatorScreen {
  id: string;
  eventId: string;
  templateId: string;
  /** Per-event order override; null ⇒ falls back to template.sortOrder. */
  sortOrder: number | null;
  enabled: boolean;
  createdAt: string;
  /** Included on apply/list/update responses. */
  template?: OperatorScreenTemplate;
}

export interface CreateOperatorScreenInput {
  name: string;
  kind?: OperatorScreenKind;
  icon?: string;
  sortOrder?: number;
  enabled?: boolean;
  slotKinds?: SlotKind[];
  statuses?: OperatorOrderStatus[];
  supplierIds?: string[];
  filters?: ScreenFilters;
}

export type UpdateOperatorScreenInput = Partial<CreateOperatorScreenInput>;

// Templates (org-scoped) --------------------------------------------------------

export async function apiGetOperatorScreens(orgId: string): Promise<OperatorScreenTemplate[]> {
  return req<OperatorScreenTemplate[]>('GET', `/organizations/${orgId}/operator-screens`);
}

export async function apiGetOperatorScreen(
  orgId: string,
  screenId: string,
): Promise<OperatorScreenTemplate> {
  return req<OperatorScreenTemplate>('GET', `/organizations/${orgId}/operator-screens/${screenId}`);
}

export async function apiCreateOperatorScreen(
  orgId: string,
  data: CreateOperatorScreenInput,
): Promise<OperatorScreenTemplate> {
  return req<OperatorScreenTemplate>('POST', `/organizations/${orgId}/operator-screens`, data);
}

export async function apiUpdateOperatorScreen(
  orgId: string,
  screenId: string,
  data: UpdateOperatorScreenInput,
): Promise<OperatorScreenTemplate> {
  return req<OperatorScreenTemplate>(
    'PATCH',
    `/organizations/${orgId}/operator-screens/${screenId}`,
    data,
  );
}

export async function apiDeleteOperatorScreen(orgId: string, screenId: string): Promise<void> {
  return req<void>('DELETE', `/organizations/${orgId}/operator-screens/${screenId}`);
}

// Per-event application ---------------------------------------------------------

export async function apiGetEventScreens(eventId: string): Promise<EventOperatorScreen[]> {
  return req<EventOperatorScreen[]>('GET', `/events/${eventId}/operator-screens`);
}

export async function apiApplyEventScreen(
  eventId: string,
  data: { templateId: string; sortOrder?: number; enabled?: boolean },
): Promise<EventOperatorScreen> {
  return req<EventOperatorScreen>('POST', `/events/${eventId}/operator-screens`, data);
}

export async function apiUpdateEventScreen(
  eventId: string,
  linkId: string,
  data: { sortOrder?: number; enabled?: boolean },
): Promise<EventOperatorScreen> {
  return req<EventOperatorScreen>('PATCH', `/events/${eventId}/operator-screens/${linkId}`, data);
}

export async function apiRemoveEventScreen(eventId: string, linkId: string): Promise<void> {
  return req<void>('DELETE', `/events/${eventId}/operator-screens/${linkId}`);
}

// ─── Feature Flags ────────────────────────────────────────────────────────────

export interface FlagListResponse {
  flags: FeatureFlag[];
}

export async function apiGetFeatureFlags(params?: {
  scope?: string;
  scopeId?: string;
}): Promise<FeatureFlag[]> {
  const qs = new URLSearchParams();
  if (params?.scope) qs.set('scope', params.scope);
  if (params?.scopeId) qs.set('scopeId', params.scopeId);
  const query = qs.toString() ? `?${qs.toString()}` : '';
  const data = await req<FeatureFlag[] | FlagListResponse>('GET', `/feature-flags${query}`);
  // Backend may return array directly or wrapped in { flags }
  return Array.isArray(data) ? data : (data as FlagListResponse).flags ?? [];
}

export async function apiSetFeatureFlag(data: {
  key: string;
  scope: string;
  scopeId?: string;
  enabled: boolean;
  metadata?: Record<string, unknown>;
}): Promise<FeatureFlag> {
  return req<FeatureFlag>('POST', '/feature-flags', data);
}

export async function apiDeleteFeatureFlag(id: string): Promise<void> {
  return req<void>('DELETE', `/feature-flags/${id}`);
}

/**
 * CE QUE L'APPLICATION VOIT, demandé à la même adresse qu'elle.
 *
 * Volontairement SANS JETON : cette route est publique, et c'est exactement
 * la question que pose un téléphone. Y envoyer la session d'un manager
 * reviendrait à mesurer autre chose que ce qu'on veut savoir.
 *
 * ── POURQUOI PAS `/feature-flags/resolve` ──────────────────────
 *
 * Parce qu'il rend `false` quand AUCUNE ligne n'existe, et que sans ligne
 * c'est la variable d'environnement qui décide. L'écran afficherait donc
 * « inactif » pour une fonction qui marche. Le service le dit lui-même :
 * « un flag existe et il est à faux » et « aucun flag n'existe » ne doivent
 * jamais être confondus.
 */
export async function apiSonderInterrupteur(chemin: string): Promise<boolean> {
  const r = await req<{ enabled: boolean }>('GET', chemin, undefined, true);
  return r.enabled;
}

// ─── App Settings ─────────────────────────────────────────────────────────────

export interface SettingListResponse {
  settings: AppSetting[];
}

export async function apiGetAppSettings(params?: {
  scope?: string;
  scopeId?: string;
}): Promise<AppSetting[]> {
  const qs = new URLSearchParams();
  if (params?.scope) qs.set('scope', params.scope);
  if (params?.scopeId) qs.set('scopeId', params.scopeId);
  const query = qs.toString() ? `?${qs.toString()}` : '';
  const data = await req<AppSetting[] | SettingListResponse>('GET', `/app-settings${query}`);
  return Array.isArray(data) ? data : (data as SettingListResponse).settings ?? [];
}

export async function apiSetAppSetting(data: {
  key: string;
  scope: string;
  scopeId?: string;
  value: unknown;
}): Promise<AppSetting> {
  return req<AppSetting>('POST', '/app-settings', data);
}

export async function apiDeleteAppSetting(id: string): Promise<void> {
  return req<void>('DELETE', `/app-settings/${id}`);
}

// ─── Venues ───────────────────────────────────────────────────────────────────

export interface Venue {
  id: string;
  name: string;
  address: string;
  latitude?: number | null;
  longitude?: number | null;
  searchTerms?: string | null;
  /** La PHOTO du lieu, affichée en grand sur sa carte dans l'app mobile. */
  photoUrl?: string | null;
  /** Heure d'accès au lien de commande, le jour de l'événement (« HH:MM »). */
  ordersOpenAt?: string;
  /** URL de l'image du plan des buvettes (affichée dans l'app mobile). */
  buvettePlanUrl?: string | null;
  /**
   * Intégration Flaix : quand true, l'app passe la main à Flaix au lieu du
   * parcours de commande Break Eat.
   */
  flaixEnabled?: boolean;
  flaixVenueId?: string | null;
  /** Phase 20 — programme de fidélité activé par le club sur ce lieu. */
  loyaltyEnabled?: boolean;
  /** Points gagnés par euro dépensé. */
  loyaltyPointsPerEuro?: number;
  /** Valeur d'un point en centimes à l'utilisation. */
  loyaltyPointValueCents?: number;
  /** Phase 22 — voir {@link VenueOperatingMode}. */
  operatingMode?: VenueOperatingMode;
  timezone?: string | null;
  status: string;
  organizationId: string;
  createdAt: string;
  updatedAt: string;
}

export interface VenueInput {
  name?: string;
  address?: string;
  latitude?: number | null;
  longitude?: number | null;
  searchTerms?: string | null;
  photoUrl?: string | null;
  ordersOpenAt?: string;
  buvettePlanUrl?: string | null;
  flaixEnabled?: boolean;
  flaixVenueId?: string | null;
  loyaltyEnabled?: boolean;
  loyaltyPointsPerEuro?: number;
  loyaltyPointValueCents?: number;
  operatingMode?: VenueOperatingMode;
  timezone?: string;
  /**
   * ACTIVE : le lieu apparaît dans l'app. INACTIVE : il en disparaît.
   *
   * Ce n'est PAS une suppression — un lieu porte des commandes, donc de la
   * comptabilité. Masquer est le seul geste réversible, et c'est le bon.
   */
  status?: 'ACTIVE' | 'INACTIVE';
}

/**
 * Rythme d'exploitation d'un lieu.
 *
 * EVENT_BASED — stade, arena, concert : on vend par match, chacun avec sa
 * programmation. PERMANENT — restaurant, cantine d'entreprise, aéroport :
 * ouvert tous les jours, aucun événement à créer ni à dater.
 */
export type VenueOperatingMode = 'EVENT_BASED' | 'PERMANENT';

/**
 * Adresse du poste opérateur.
 *
 * Codée en dur sur localhost, elle ne menait nulle part depuis un dashboard
 * déployé : le club cliquait sur « ouvrir le dashboard opérateur » et
 * atterrissait sur une page morte. `NEXT_PUBLIC_OPERATOR_URL` permet de la
 * pointer ailleurs (préproduction, développement local).
 */
export const OPERATOR_URL =
  process.env.NEXT_PUBLIC_OPERATOR_URL ?? 'https://breakeat-operator.vercel.app';

/** Lien vers le tableau de commandes d'un événement donné. */
export function operatorDashboardUrl(eventId: string): string {
  return `${OPERATOR_URL}/dashboard/${eventId}`;
}

/**
 * Contenant d'un lieu ouvert en continu.
 *
 * Absent de la liste des événements par conception — mais les outils de
 * configuration ont besoin de son identifiant pour y rattacher buvettes et
 * points de retrait. 404 sur un lieu événementiel.
 */
export async function apiGetPermanentContainer(
  orgId: string,
  venueId: string,
): Promise<{ id: string; name: string }> {
  return req<{ id: string; name: string }>(
    'GET',
    `/organizations/${orgId}/venues/${venueId}/container`,
  );
}

export async function apiGetVenues(orgId: string): Promise<Venue[]> {
  return req<Venue[]>('GET', `/organizations/${orgId}/venues`);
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

// ─── Rewards (05/12/2026, ADR-0021) ───────────────────────────────────────────

/** Le plan Rewards d'un lieu, tel que la console le règle. */
export interface ProgrammeRewards {
  existe: boolean;
  nom: string;
  eclairsParEuro: number;
  ouvert: boolean;
  ouvertLe: string | null;
  saison: string;
  /** Clients qui ont des Éclairs cette saison, et le total distribué. */
  clients: number;
  eclairsDistribues: number;
}

export async function apiGetProgrammeRewards(orgId: string, venueId: string): Promise<ProgrammeRewards> {
  return req<ProgrammeRewards>('GET', `/organizations/${orgId}/venues/${venueId}/rewards`);
}

export async function apiReglerProgrammeRewards(
  orgId: string,
  venueId: string,
  data: { nom?: string; eclairsParEuro?: number; ouvert?: boolean },
): Promise<ProgrammeRewards> {
  return req<ProgrammeRewards>('PUT', `/organizations/${orgId}/venues/${venueId}/rewards`, data);
}

// ── Les téléphones du comptoir (16/12/2026, ADR-0030) ───────────────────

/** Les téléphones des buvettes autorisés à valider les Éclairs, sans compte. */
export interface ComptoirsRewards {
  comptoirs: { id: string; nom: string; autoriseLe: string; dernierUsageLe: string | null }[];
  /** Le QR « comptoir » vaut jusqu'à cette heure ; null : aucun n'est affiché. */
  appairageExpireLe: string | null;
}

const comptoirs = (orgId: string, venueId: string) => `/organizations/${orgId}/venues/${venueId}/rewards/comptoirs`;

export async function apiComptoirs(orgId: string, venueId: string): Promise<ComptoirsRewards> {
  return req<ComptoirsRewards>('GET', comptoirs(orgId, venueId));
}

/** Un QR « comptoir » neuf, valable 30 minutes ; l'ancien ne vaut plus rien. Son adresse n'est rendue qu'ici. */
export async function apiOuvrirAppairage(orgId: string, venueId: string): Promise<{ url: string; expireLe: string }> {
  return req<{ url: string; expireLe: string }>('POST', `${comptoirs(orgId, venueId)}/appairage`, {});
}

export async function apiFermerAppairage(orgId: string, venueId: string): Promise<ComptoirsRewards> {
  return req<ComptoirsRewards>('DELETE', `${comptoirs(orgId, venueId)}/appairage`);
}

export async function apiRetirerComptoir(orgId: string, venueId: string, comptoirId: string): Promise<ComptoirsRewards> {
  return req<ComptoirsRewards>('DELETE', `${comptoirs(orgId, venueId)}/${comptoirId}`);
}

/** Un palier Rewards (06/12/2026, ADR-0021 point 4 bis) : le client y dépense ses Éclairs. */
export interface PalierRewards {
  id?: string;
  eclairs: number;
  nom: string;
  couleur?: string | null;
  /** Le blason du palier, que le client gagne en l'atteignant (06/12/2026). */
  blasonUrl?: string | null;
  produits: { id?: string; nom: string; imageUrl?: string | null }[];
}

export async function apiGetPaliersRewards(
  orgId: string,
  venueId: string,
): Promise<{ paliers: PalierRewards[]; proposes: PalierRewards[] }> {
  return req('GET', `/organizations/${orgId}/venues/${venueId}/rewards/paliers`);
}

/** Tous les paliers d'un coup : ceux d'avant sont remplacés. */
export async function apiReglerPaliersRewards(
  orgId: string,
  venueId: string,
  paliers: PalierRewards[],
): Promise<{ paliers: PalierRewards[]; proposes: PalierRewards[] }> {
  return req('PUT', `/organizations/${orgId}/venues/${venueId}/rewards/paliers`, corpsPaliers(paliers));
}

/**
 * Le corps envoyé pour les paliers. BUG-2026-091 (08/12/2026) : le blason
 * n'était pas envoyé, et le serveur, qui remplace tout, l'effaçait à chaque
 * enregistrement des paliers.
 */
export function corpsPaliers(paliers: PalierRewards[]) {
  return {
    paliers: paliers.map((p) => ({
      eclairs: p.eclairs,
      nom: p.nom,
      ...(p.couleur ? { couleur: p.couleur } : {}),
      ...(p.blasonUrl ? { blasonUrl: p.blasonUrl } : {}),
      produits: p.produits.map((pr) => ({ nom: pr.nom, ...(pr.imageUrl ? { imageUrl: pr.imageUrl } : {}) })),
    })),
  };
}

// ─── VOLT CLUB (08/12/2026, ADR-0027) ─────────────────────────────────────────

export type RareteVolt = 'COMMUNE' | 'RARE' | 'LEGENDAIRE';

/** Une carte de joueur de la collection, telle que la console la règle. */
export interface CarteVolt {
  id: string;
  nom: string;
  numero: number | null;
  poste: string | null;
  imageUrl: string | null;
  rarete: RareteVolt;
  ordre: number;
  /** Gagnée par quelqu'un puis retirée : elle reste chez ceux qui l'ont. */
  archivee: boolean;
  /** Nombre de clients qui l'ont gagnée cette saison. */
  gagnees: number;
}

/** Une mission d'un défi (« niveau » côté serveur) : une brique, un objectif, ses cartes. */
export interface MissionVolt {
  rang?: number;
  brique: string;
  /** En centimes pour une brique en euros. */
  seuil: number;
  libelle?: string;
  carteIds: string[];
}

export interface DefiVolt {
  id?: string;
  nom: string;
  /** L'image du bloc du défi dans l'app (15/12/2026) ; null : un dégradé orange. */
  imageUrl?: string | null;
  niveaux: MissionVolt[];
}

export interface BriqueVolt {
  brique: string;
  unite: 'commandes' | 'matchs' | 'euros';
  exemple: string;
}

export interface ReventeVolt {
  commune: number;
  rare: number;
  legendaire: number;
}

export interface VoltClubAdmin {
  saison: string;
  programmeOuvert: boolean;
  /** Le fond de la collection dans l'app (15/12/2026) ; null : fond noir. */
  fondUrl: string | null;
  revente: ReventeVolt;
  briques: BriqueVolt[];
  cartes: CarteVolt[];
  defis: DefiVolt[];
}

export interface CarteVoltSaisie {
  nom: string;
  numero?: number | null;
  poste?: string | null;
  imageUrl?: string | null;
  rarete: RareteVolt;
  ordre?: number;
}

const voltClub = (orgId: string, venueId: string) => `/organizations/${orgId}/venues/${venueId}/rewards/volt-club`;

export async function apiGetVoltClub(orgId: string, venueId: string): Promise<VoltClubAdmin> {
  return req<VoltClubAdmin>('GET', voltClub(orgId, venueId));
}

export async function apiCreerCarteVolt(orgId: string, venueId: string, carte: CarteVoltSaisie): Promise<{ id: string }> {
  return req('POST', `${voltClub(orgId, venueId)}/cartes`, carte);
}

export async function apiModifierCarteVolt(
  orgId: string,
  venueId: string,
  carteId: string,
  carte: CarteVoltSaisie,
): Promise<{ id: string }> {
  return req('PUT', `${voltClub(orgId, venueId)}/cartes/${carteId}`, carte);
}

/** Supprimée si personne ne l'a gagnée ; sinon archivée. */
export async function apiRetirerCarteVolt(orgId: string, venueId: string, carteId: string): Promise<{ archivee: boolean }> {
  return req('DELETE', `${voltClub(orgId, venueId)}/cartes/${carteId}`);
}

/** Tous les défis de la saison d'un coup : ceux d'avant sont remplacés. */
export async function apiReglerDefisVolt(orgId: string, venueId: string, defis: DefiVolt[]): Promise<VoltClubAdmin> {
  return req('PUT', `${voltClub(orgId, venueId)}/defis`, {
    defis: defis.map((d) => ({
      nom: d.nom.trim(),
      imageUrl: d.imageUrl?.trim() || null,
      niveaux: d.niveaux.map((n) => ({ brique: n.brique, seuil: n.seuil, carteIds: n.carteIds })),
    })),
  });
}

/** Le fond de la collection VOLT CLUB (15/12/2026) ; null le retire. */
export async function apiReglerFondVolt(orgId: string, venueId: string, url: string | null): Promise<{ fondUrl: string | null }> {
  return req('PUT', `${voltClub(orgId, venueId)}/fond`, { url });
}

export async function apiReglerReventeVolt(orgId: string, venueId: string, revente: ReventeVolt): Promise<ReventeVolt> {
  return req('PUT', `${voltClub(orgId, venueId)}/revente`, revente);
}

// ─── Categories ───────────────────────────────────────────────────────────────

export interface Category {
  id: string;
  name: string;
  sortOrder: number;
  status: string;
  organizationId: string;
  createdAt: string;
}

/**
 * Une catégorie appartient à une BUVETTE, pas à l'organisation : deux buvettes
 * peuvent nommer « Boissons » des cartes différentes, et chacune range la
 * sienne. Le `supplierId` est donc obligatoire — sans lui la route n'existe pas.
 */
export async function apiGetCategories(orgId: string, supplierId: string): Promise<Category[]> {
  return req<Category[]>('GET', `/organizations/${orgId}/suppliers/${supplierId}/categories`);
}

export async function apiCreateCategory(
  orgId: string,
  supplierId: string,
  data: { name: string; sortOrder?: number },
): Promise<Category> {
  return req<Category>(
    'POST',
    `/organizations/${orgId}/suppliers/${supplierId}/categories`,
    data,
  );
}

/**
 * Toutes les catégories de l'organisation, buvette par buvette.
 *
 * Il n'existe pas de route « catégories de l'org » côté serveur, parce qu'une
 * catégorie n'appartient pas à l'org : chaque buvette a sa carte. Les écrans
 * qui raisonnent à l'échelle du club (les écrans opérateur configurables)
 * doivent donc agréger eux-mêmes.
 *
 * `label` préfixe le nom de la buvette : sans lui, deux « Boissons » venant de
 * buvettes différentes seraient impossibles à distinguer dans une liste de
 * cases à cocher, alors qu'elles filtrent des produits distincts.
 */
export async function apiGetAllCategories(
  orgId: string,
): Promise<(Category & { supplierName: string; label: string })[]> {
  const suppliers = await apiGetSuppliers(orgId);
  const lists = await Promise.all(
    (Array.isArray(suppliers) ? suppliers : []).map(async (s) => {
      // Une buvette sans catégorie — ou momentanément illisible — ne doit pas
      // vider toute la liste : on l'ignore et on garde les autres.
      const cats = await apiGetCategories(orgId, s.id).catch(() => [] as Category[]);
      return cats.map((c) => ({
        ...c,
        supplierName: s.name,
        label: `${c.name} — ${s.name}`,
      }));
    }),
  );
  return lists.flat();
}

// ─── Products ─────────────────────────────────────────────────────────────────

export interface Product {
  id: string;
  name: string;
  description?: string | null;
  price: number; // cents
  /**
   * Taux de TVA en points de base : 550 (5,5 %), 1000 (10 %), 2000 (20 %).
   * En restauration le taux suit le PRODUIT : une bière est à 20 %, un
   * sandwich servi sur place à 10 %, le même sandwich emballé à emporter
   * à 5,5 %. C'est ce taux qui alimente la ventilation en comptabilité.
   */
  vatRateBps: number;
  imageUrl?: string | null;
  status: string;
  categoryId: string;
  supplierId: string;
  organizationId: string;
  createdAt: string;
}

export async function apiGetProducts(orgId: string, supplierId: string): Promise<Product[]> {
  return req<Product[]>('GET', `/organizations/${orgId}/suppliers/${supplierId}/products`);
}

export async function apiCreateProduct(
  orgId: string,
  supplierId: string,
  data: {
    name: string;
    price: number;
    categoryId: string;
    description?: string;
    imageUrl?: string;
    vatRateBps?: number;
  },
): Promise<Product> {
  return req<Product>('POST', `/organizations/${orgId}/suppliers/${supplierId}/products`, data);
}

/** Modifie un produit — sert aujourd'hui à corriger son taux de TVA. */
export async function apiUpdateProduct(
  orgId: string,
  supplierId: string,
  productId: string,
  data: Partial<{
    name: string;
    price: number;
    description: string;
    vatRateBps: number;
    /** ACTIVE = en vente ; OUT_OF_STOCK = HS, retiré de la carte sans être masqué. */
    status: string;
  }>,
): Promise<Product> {
  return req<Product>(
    'PATCH',
    `/organizations/${orgId}/suppliers/${supplierId}/products/${productId}`,
    data,
  );
}

export async function apiDeleteProduct(
  orgId: string,
  supplierId: string,
  productId: string,
): Promise<void> {
  return req<void>('DELETE', `/organizations/${orgId}/suppliers/${supplierId}/products/${productId}`);
}

// ─── Pickup Points ────────────────────────────────────────────────────────────

export interface PickupPoint {
  id: string;
  name: string;
  venueId: string;
  eventId?: string | null;
  supplierId?: string | null;
  status: string;
  organizationId: string;
  createdAt: string;
}

export async function apiGetPickupPoints(
  orgId: string,
  filters?: { eventId?: string; venueId?: string },
): Promise<PickupPoint[]> {
  const qs = new URLSearchParams();
  if (filters?.eventId) qs.set('eventId', filters.eventId);
  if (filters?.venueId) qs.set('venueId', filters.venueId);
  const query = qs.toString() ? `?${qs.toString()}` : '';
  return req<PickupPoint[]>('GET', `/organizations/${orgId}/pickup-points${query}`);
}

export async function apiCreatePickupPoint(
  orgId: string,
  data: { name: string; venueId: string; eventId?: string; supplierId?: string },
): Promise<PickupPoint> {
  return req<PickupPoint>('POST', `/organizations/${orgId}/pickup-points`, data);
}

export async function apiDeletePickupPoint(
  orgId: string,
  pickupPointId: string,
): Promise<{ deleted: string }> {
  return req<{ deleted: string }>('DELETE', `/organizations/${orgId}/pickup-points/${pickupPointId}`);
}

// ─── Slots ────────────────────────────────────────────────────────────────────

export interface Slot {
  id: string;
  eventId: string;
  supplierId?: string | null;
  pickupPointId?: string | null;
  startAt: string;
  endAt: string;
  capacity: number;
  label?: string | null;
  status: string;
  /** Phase 11 — pickup-moment kind (portable across events for screen templates). */
  kind?: SlotKind;
  createdAt: string;
}

export async function apiGetSlots(eventId: string): Promise<Slot[]> {
  return req<Slot[]>('GET', `/events/${eventId}/slots`);
}

export async function apiCreateSlot(
  eventId: string,
  data: { startAt: string; endAt: string; capacity: number; label?: string },
): Promise<Slot> {
  return req<Slot>('POST', `/events/${eventId}/slots`, data);
}

export async function apiDeleteSlot(eventId: string, slotId: string): Promise<void> {
  return req<void>('DELETE', `/events/${eventId}/slots/${slotId}`);
}

// ─── Simulator ────────────────────────────────────────────────────────────────

export async function apiSimulatorSeed(
  eventId: string,
  count = 20,
): Promise<{ created: number; eventId: string }> {
  return req('POST', `/internal/simulator/events/${eventId}/seed?count=${count}`);
}

export async function apiSimulatorRush(
  eventId: string,
  count = 10,
): Promise<{ created: number; eventId: string }> {
  return req('POST', `/internal/simulator/events/${eventId}/rush?count=${count}`);
}

export async function apiSimulatorProgress(
  eventId: string,
): Promise<{ progressed: number; eventId: string }> {
  return req('POST', `/internal/simulator/events/${eventId}/progress`);
}

export async function apiSimulatorRandomFailures(
  eventId: string,
  failRate = 0.2,
): Promise<{ cancelled: number; recovered: number; eventId: string }> {
  return req('POST', `/internal/simulator/events/${eventId}/random-failures?failRate=${failRate}`);
}

export async function apiSimulatorClear(
  eventId: string,
): Promise<{ deleted: number; eventId: string }> {
  return req('DELETE', `/internal/simulator/events/${eventId}`);
}

export async function apiSimulatorStats(eventId: string): Promise<SimulatorStats> {
  return req<SimulatorStats>('GET', `/internal/simulator/events/${eventId}/stats`);
}

// ─── Stats (Phase 15 — Manager dashboard) ───────────────────────────────────────
// Read-only analytics, gated server-side to MANAGE_ROLES (ORG_ADMIN, MANAGER);
// SUPER_ADMIN bypasses. All money is integer cents; TTC is tax-inclusive and
// le HT se déduit du taux de TVA figé sur CHAQUE LIGNE de commande (5,5 / 10 /
// 20 % selon le produit), pas d'un taux unique — mêmes chiffres qu'au back-office.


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

/** Revenue rollup for a scope (org or event). */
export interface RevenueBlock {
  caTtcCents: number;
  caHtCents: number;
  /**
   * Taux MOYEN collecté (0.13 = 13 %), pour une étiquette quand la place
   * manque. Ce n'est PAS une base de déclaration : c'est `vatBreakdown` qui
   * fait foi, taux par taux.
   */
  vatRate: number;
  /** Le détail par taux, du plus bas au plus élevé. Vide si aucune vente. */
  vatBreakdown: TrancheTva[];
}

export interface BasketBlock {
  htCents: number;
  ttcCents: number;
}

/** One event row inside an org overview, with its own revenue rollup. */
export interface OrgEventStat {
  id: string;
  name: string;
  status: string;
  startAt: string;
  endAt: string;
  caTtcCents: number;
  caHtCents: number;
  ordersCount: number;
  /** Les commandes Flaix remises de ce match (14/12/2026), à part. Absent d'un serveur plus ancien. */
  flaix?: { commandes: number; caTtcCents: number; caHtCents: number };
}

/**
 * Les ventes Flaix d'un club ou d'un match (14/12/2026) : remises, depuis le
 * 01/12/2026. À part des chiffres BreakEat, que la comptabilité lit seuls.
 */
export interface BilanVentesFlaix {
  depuis: string;
  commandes: number;
  caTtcCents: number;
  caHtCents: number;
  commandesSansTotal: number;
  commandesSansHt: number;
}

export interface OrgStatsOverview {
  organizationId: string;
  revenue: RevenueBlock;
  ordersCount: number;
  averageBasket: BasketBlock;
  eventsCount: number;
  /** Events currently in progress (startAt <= now <= endAt). */
  activeEventsCount: number;
  events: OrgEventStat[];
  /** Absent d'un serveur plus ancien. */
  flaix?: BilanVentesFlaix;
}

export interface TopProduct {
  productId: string;
  name: string;
  quantity: number;
  revenueCents: number;
}

export interface EventStats {
  event: {
    id: string;
    name: string;
    status: string;
    startAt: string;
    endAt: string;
    organizationId: string;
  };
  revenue: RevenueBlock;
  ordersCount: number;
  averageBasket: BasketBlock;
  /** Revenue-qualifying orders per lifecycle status (every status seeded to 0). */
  ordersByStatus: Record<OperatorOrderStatus, number>;
  /** Best sellers by quantity (max 10). */
  topProducts: TopProduct[];
  /** Absent d'un serveur plus ancien. */
  flaix?: BilanVentesFlaix;
}

/** GET /organizations/:orgId/stats — org KPIs + per-event revenue rollup. */
export async function apiGetOrgStats(orgId: string): Promise<OrgStatsOverview> {
  return req<OrgStatsOverview>('GET', `/organizations/${orgId}/stats`);
}

/** Une note laissée par un client sur une commande récupérée. */
export interface AvisClient {
  id: string;
  /** 1 à 5. Borné en base. */
  stars: number;
  /** Facultatif : la plupart des clients notent sans écrire. */
  comment: string | null;
  createdAt: string;
  /** Le LIEU (« Le Dôme de Marseille »), en plus de la buvette (04/12/2026). Null si inconnu. */
  lieu?: string | null;
  /** La buvette notée. Null si elle a été supprimée depuis. */
  buvette: string | null;
  /** Le numéro du jour, ou la référence longue à défaut. */
  commande: number | string | null;
}

export interface AvisOrganisation {
  total: number;
  /** Sur 5, une décimale. `null` tant qu'aucune note n'existe — un « 0,0 »
   *  se lirait comme une très mauvaise note. */
  moyenne: number | null;
  /** Toujours les cinq lignes, même à zéro : une barre absente ne se
   *  distingue pas d'une barre vide. */
  repartition: { stars: number; nombre: number }[];
  notes: AvisClient[];
}

export async function apiGetOrgAvis(orgId: string): Promise<AvisOrganisation> {
  return req<AvisOrganisation>('GET', `/organizations/${orgId}/avis`);
}

export type PeriodGranularity = 'day' | 'week' | 'month';

export interface PeriodBucket {
  /** Début de la tranche, en ISO. Le libellé se compose ici, côté interface. */
  startAt: string;
  caTtcCents: number;
  caHtCents: number;
  ordersCount: number;
}

export interface PeriodStats {
  organizationId: string;
  granularity: PeriodGranularity;
  from: string;
  to: string;
  revenue: RevenueBlock;
  ordersCount: number;
  averageBasket: BasketBlock;
  /** Tranches triées, y compris les vides — un jour sans vente reste visible. */
  buckets: PeriodBucket[];
  topProducts: TopProduct[];
}

/**
 * GET /organizations/:orgId/stats/periods — chiffre d'affaires dans le temps.
 *
 * La lecture des lieux ouverts en continu, où « par événement » n'a pas de
 * sens. L'agrégation porte sur la date de commande, donc elle vaut aussi pour
 * un stade qui voudrait voir ses ventes jour par jour.
 */
export async function apiGetPeriodStats(
  orgId: string,
  params: { granularity?: PeriodGranularity; from?: string; to?: string } = {},
): Promise<PeriodStats> {
  const q = new URLSearchParams();
  if (params.granularity) q.set('granularity', params.granularity);
  if (params.from) q.set('from', params.from);
  if (params.to) q.set('to', params.to);
  const suffix = q.toString() ? `?${q}` : '';
  return req<PeriodStats>('GET', `/organizations/${orgId}/stats/periods${suffix}`);
}

/** GET /events/:eventId/stats — single-event analytics (status breakdown + top products). */
export async function apiGetEventStats(eventId: string): Promise<EventStats> {
  return req<EventStats>('GET', `/events/${eventId}/stats`);
}

// ─── Créneaux récurrents (phase 23) ──────────────────────────────────────────

export type SlotKindValue = 'IMMEDIATE' | 'PAUSE_1' | 'PAUSE_2' | 'GENERAL' | 'CUSTOM';

export interface SlotTemplate {
  id: string;
  venueId: string;
  supplierId: string;
  kind: SlotKindValue;
  label: string;
  /** Minutes depuis minuit. 1065 = 17h45. */
  startMinutes: number;
  endMinutes: number;
  capacity: number;
  isActive: boolean;
  sortOrder: number;
  supplier?: { id: string; name: string };
}

/**
 * Créneaux de récupération RÉCURRENTS d'un lieu.
 *
 * Décrits une fois, rejoués chaque jour : le serveur matérialise le créneau du
 * jour à la première visite d'un client. Rattachés à une BUVETTE — deux
 * comptoirs d'un même lieu peuvent servir à des heures différentes.
 */
export async function apiGetSlotTemplates(venueId: string): Promise<SlotTemplate[]> {
  return req<SlotTemplate[]>('GET', `/venues/${venueId}/slot-templates`);
}

export async function apiCreateSlotTemplate(
  venueId: string,
  data: {
    supplierId: string;
    label: string;
    kind: SlotKindValue;
    startMinutes: number;
    endMinutes: number;
    capacity?: number;
  },
): Promise<SlotTemplate> {
  return req<SlotTemplate>('POST', `/venues/${venueId}/slot-templates`, data);
}

export async function apiUpdateSlotTemplate(
  venueId: string,
  id: string,
  data: Partial<{
    label: string;
    kind: SlotKindValue;
    startMinutes: number;
    endMinutes: number;
    capacity: number;
    isActive: boolean;
  }>,
): Promise<SlotTemplate> {
  return req<SlotTemplate>('PATCH', `/venues/${venueId}/slot-templates/${id}`, data);
}

/**
 * Supprime le motif. Les créneaux DÉJÀ engendrés survivent — ils portent
 * peut-être des commandes. Pour cesser d'en produire sans rien perdre,
 * préférer `isActive: false`.
 */
export async function apiDeleteSlotTemplate(venueId: string, id: string): Promise<void> {
  return req<void>('DELETE', `/venues/${venueId}/slot-templates/${id}`);
}

/** « 17:45 » ⇄ 1065 — les deux sens, pour les champs horaires du formulaire. */
export function minutesVersHeure(m: number): string {
  const h = Math.floor(m / 60);
  return `${String(h).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

export function heureVersMinutes(v: string): number | null {
  const m = /^(\d{1,2})[:h.](\d{2})$/.exec(v.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 24 || min > 59) return null;
  return h * 60 + min;
}

// ─── Clients et fréquentation ──────────────────────────────────────────────────

/** Une ligne du fichier client, telle que le serveur la calcule. */
export interface FicheClient {
  userId: string;
  nom: string;
  email: string;
  telephone: string | null;
  commandes: number;
  totalCents: number;
  panierMoyenCents: number;
  premiereCommande: string;
  derniereCommande: string;
  lieux: string[];
  produitPrefere: string | null;
}

export interface AudienceLieu {
  visiteursAnonymes: number;
  visiteursConnectes: number;
  venueId: string;
  nom: string;
  visiteursUniques: number;
  visites: number;
  /** Appareils dont la toute PREMIÈRE ouverture de l'app a eu lieu ici. */
  nouveauxVisiteurs: number;
}

export interface AudienceClub {
  /** Tous les téléphones venus : anonymes + ceux d'un client identifié. */
  visiteursUniques: number;
  /** Téléphones venus SANS qu'aucun compte ne s'y connecte. */
  visiteursAnonymes: number;
  visites: number;
  visiteursConnectes: number;
  clientsAyantCommande: number;
  /** Parmi eux, ceux dont c'est la première commande chez ce club. */
  clientsNouveaux: number;
  /** Appareils qui ont découvert Break Eat pendant la période, tous lieux confondus. */
  nouveauxVisiteurs: number;
  /** Visiteurs identifiés qui ont AUSSI commandé — le numérateur du taux. */
  connectesAyantCommande: number;
  /** Part des visiteurs IDENTIFIÉS qui ont commandé. `null` s'il n'y en a eu aucun. */
  tauxConversion: number | null;
  parJour: TrancheAudience[];
  /** Le jour qui a vu le plus de visiteurs (`AAAA-MM-JJ`), `null` si personne. */
  meilleurJour: string | null;
  parLieu: AudienceLieu[];
}

/** Une journée de la période : le jour de SERVICE du lieu (bascule à 4h). */
export interface TrancheAudience {
  jour: string;
  visiteursUniques: number;
  visiteursAnonymes: number;
  visites: number;
  nouveauxVisiteurs: number;
  visiteursConnectes: number;
  /** Clients DIFFÉRENTS qui ont commandé ce jour-là. */
  clientsAyantCommande: number;
  /** Parmi eux, ceux dont c'était la première commande chez ce club. */
  clientsNouveaux: number;
  /** Parmi les visiteurs connectés du jour, la part qui a commandé ; `null` sans visiteur connecté. */
  tauxConversion: number | null;
  commandes: number;
  caTtcCents: number;
  /** Les matchs de ce jour-là. */
  evenements: string[];
  /** Faux avant la mise en service de la mesure (18/09/2026). */
  mesure: boolean;
}

/** Ce qui restreint la lecture : un lieu, une période, ou rien. */
export interface FiltreDonnees {
  venueId?: string;
  du?: string;
  au?: string;
}

function parametres(filtre: FiltreDonnees): string {
  const p = new URLSearchParams();
  if (filtre.venueId) p.set('venueId', filtre.venueId);
  if (filtre.du) p.set('du', filtre.du);
  if (filtre.au) p.set('au', filtre.au);
  const texte = p.toString();
  return texte ? `?${texte}` : '';
}

export async function apiGetClients(orgId: string, filtre: FiltreDonnees = {}): Promise<FicheClient[]> {
  return req<FicheClient[]>('GET', `/organizations/${orgId}/clients${parametres(filtre)}`);
}

export async function apiGetFrequentation(
  orgId: string,
  filtre: FiltreDonnees = {},
): Promise<AudienceClub> {
  return req<AudienceClub>('GET', `/organizations/${orgId}/frequentation${parametres(filtre)}`);
}

/**
 * Télécharge le fichier client, sans passer par `req`.
 *
 * Deux raisons : la réponse est un CSV, pas du JSON — `req` tenterait de le
 * lire comme un objet ; et surtout le jeton voyage dans un EN-TÊTE, ce qu'un
 * simple lien ne sait pas faire. On récupère donc le contenu, puis on le remet
 * au navigateur comme un fichier. Le jeton ne se retrouve jamais dans une
 * adresse, donc jamais dans l'historique.
 */
export async function apiTelechargerClients(orgId: string, filtre: FiltreDonnees = {}): Promise<void> {
  const res = await fetch(`${API_URL}/organizations/${orgId}/clients/export${parametres(filtre)}`, {
    headers: { Authorization: `Bearer ${getToken()}` },
  });
  if (!res.ok) throw new Error(`Téléchargement impossible (${res.status})`);

  const contenu = await res.blob();
  const adresse = URL.createObjectURL(contenu);
  const lien = document.createElement('a');
  lien.href = adresse;
  lien.download = `clients-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(lien);
  lien.click();
  lien.remove();
  // Libéré tout de suite après : un objet non révoqué garde le fichier en
  // mémoire tant que l'onglet est ouvert.
  URL.revokeObjectURL(adresse);
}

// ─── Documents du club ────────────────────────────────────────────────────────

/** Un document déposé. Le contenu n'est JAMAIS dans cette liste. */
export interface DocumentClub {
  id: string;
  name: string;
  sizeBytes: number;
  createdAt: string;
  /** `null` si le compte qui l'a déposé n'existe plus. */
  deposePar: string | null;
}

export async function apiGetDocuments(orgId: string): Promise<DocumentClub[]> {
  return req<DocumentClub[]>('GET', `/organizations/${orgId}/documents`);
}

/**
 * Dépose un PDF.
 *
 * `fetch` nu, et non `req` : le corps est un `FormData`. Poser soi-même un
 * `Content-Type` sur du multipart CASSE l'envoi — la frontière est générée par
 * le navigateur, et elle doit figurer dans l'en-tête. On le laisse faire.
 */
export async function apiDeposerDocument(orgId: string, fichier: File): Promise<DocumentClub> {
  const corps = new FormData();
  corps.append('fichier', fichier);

  const res = await fetch(`${API_URL}/organizations/${orgId}/documents`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${getToken()}` },
    body: corps,
  });

  if (!res.ok) {
    // Le serveur explique POURQUOI il refuse (pas un PDF, trop lourd) : ce
    // message vaut mieux qu'un code d'erreur affiché tel quel.
    const detail = await res.json().catch(() => null);
    throw new Error(detail?.message ?? `Dépôt impossible (${res.status})`);
  }
  return res.json() as Promise<DocumentClub>;
}

/**
 * Récupère le PDF et rend une adresse locale, à donner à un `<iframe>`.
 *
 * Un `<iframe src="…/fichier">` ne marcherait pas : le jeton voyage dans un
 * en-tête, et un iframe ne sait pas en poser. On lit donc le fichier nous-mêmes,
 * puis on le remet au navigateur comme un objet local. Le jeton ne se retrouve
 * jamais dans une adresse — donc jamais dans l'historique.
 *
 * L'APPELANT doit révoquer l'adresse quand il a fini : sinon le PDF reste en
 * mémoire tant que l'onglet est ouvert.
 */
export async function apiOuvrirDocument(orgId: string, documentId: string): Promise<string> {
  const res = await fetch(`${API_URL}/organizations/${orgId}/documents/${documentId}/fichier`, {
    headers: { Authorization: `Bearer ${getToken()}` },
  });
  if (!res.ok) throw new Error(`Lecture impossible (${res.status})`);
  return URL.createObjectURL(await res.blob());
}

export async function apiSupprimerDocument(orgId: string, documentId: string): Promise<void> {
  await req<{ supprime: true }>('DELETE', `/organizations/${orgId}/documents/${documentId}`);
}

// ─── Dépôt d'images (30/11/2026) ──────────────────────────────────────────────

export type UsageImage = 'photo-lieu' | 'logo-club' | 'produit-rewards' | 'joueur-volt';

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
