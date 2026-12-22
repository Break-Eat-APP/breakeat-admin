/**
 * Mobile API client — Phase 13
 *
 * All calls inject the auth token from the auth store.
 * Uses the base api-client fetch wrapper.
 */

import { ENV } from '@lib/config/env';
import type { DecisionVersion } from '../version-app';
import { useAuthStore } from '@store/auth.store';
import { Platform } from 'react-native';
import { fetchAvecReprises } from './reprise-lecture';
import type { Genre } from '@lib/avatars';

const BASE = ENV.API_URL;

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/**
 * Echange le jeton de renouvellement contre un nouveau jeton d'acces.
 *
 * Le jeton d'acces ne vit que 15 minutes. Payer prend plus longtemps que ca :
 * le client quitte l'app pour la page Stripe, saisit sa carte, revient — et
 * l'app le deconnectait, en effacant au passage le panier qu'il venait de
 * regler. Le renouvellement rend ce trajet invisible.
 */
/**
 * Le renouvellement en cours, PARTAGE par toutes les requetes.
 *
 * Le serveur fait tourner le jeton de renouvellement : le premier usage le
 * consomme, un second usage du meme jeton est refuse. Or l'app lance plusieurs requetes au retour de Stripe.
 * Jeton d'acces expire, chaque requete recevait son 401 et lancait SON
 * renouvellement avec le meme jeton : le premier reussissait, le second
 * etait refuse, et ce refus etait pris pour une session morte. Tout etait
 * efface -- et le client etait deconnecte au retour du
 * paiement.
 *
 * Desormais un seul renouvellement part ; les requetes qui arrivent pendant
 * ce temps en attendent le resultat.
 */
/**
 * CE QUE REND UN RENOUVELLEMENT (audit Codex du 04/12/2026, « réseau de stade ») :
 *  - `ok` : un jeton neuf ;
 *  - `refuse` : le serveur a dit non (400, 401, 403) — la session est morte ;
 *  - `panne` : pas de réponse utile (réseau coupé, délai dépassé, 5xx, 429).
 *    La session est peut-être encore bonne : on ne la jette PAS. Avant, une
 *    panne était prise pour un refus, et un client était déconnecté en plein
 *    match parce que le réseau du stade avait lâché une seconde.
 */
export type Renouvellement = { etat: 'ok'; jeton: string } | { etat: 'refuse' } | { etat: 'panne' };

let renouvellementEnCours: Promise<Renouvellement> | null = null;

function renouvelerSession(): Promise<Renouvellement> {
  if (!renouvellementEnCours) {
    renouvellementEnCours = renouveler().finally(() => {
      renouvellementEnCours = null;
    });
  }
  return renouvellementEnCours;
}

/** L'attente d'un renouvellement, bornée : au-delà, c'est une panne (04/12/2026). */
export const DELAI_RENOUVELLEMENT_MS = 10_000;
/** Deux essais : une coupure d'une seconde ne doit pas coûter la session. */
const ESSAIS_RENOUVELLEMENT = 2;
const PAUSE_ENTRE_ESSAIS_MS = 1_500;

async function renouveler(): Promise<Renouvellement> {
  const refresh = useAuthStore.getState().refreshToken;
  if (!refresh) return { etat: 'refuse' };
  for (let essai = 1; essai <= ESSAIS_RENOUVELLEMENT; essai++) {
    const r = await essaiDeRenouvellement(refresh);
    if (r.etat !== 'panne') return r;
    if (essai < ESSAIS_RENOUVELLEMENT) await new Promise<void>((ok) => setTimeout(() => ok(), PAUSE_ENTRE_ESSAIS_MS));
  }
  return { etat: 'panne' };
}

/**
 * Un essai. Le MÊME jeton de renouvellement peut être renvoyé après une
 * réponse perdue : le serveur le garde valable 60 s après sa rotation
 * (`auth.service.ts`, `GRACE_ROTATION_MS`).
 */
async function essaiDeRenouvellement(refresh: string): Promise<Renouvellement> {
  const arret = new AbortController();
  const minuterie = setTimeout(() => arret.abort(), DELAI_RENOUVELLEMENT_MS);
  try {
    const res = await fetch(`${BASE}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: refresh }),
      signal: arret.signal,
    });
    if (res.status === 400 || res.status === 401 || res.status === 403) return { etat: 'refuse' };
    if (!res.ok) return { etat: 'panne' };
    const data = (await res.json()) as { accessToken?: string; refreshToken?: string };
    if (!data.accessToken) return { etat: 'panne' };
    await useAuthStore.getState().setToken(data.accessToken, data.refreshToken);
    return { etat: 'ok', jeton: data.accessToken };
  } catch {
    // Réseau coupé, délai dépassé, réponse illisible : rien ne dit que la
    // session est morte.
    return { etat: 'panne' };
  } finally {
    clearTimeout(minuterie);
  }
}

async function req<T>(
  path: string,
  options: RequestInit = {},
  /** Vrai quand la session a deja ete renouvelee : on ne reprend qu'UNE fois. */
  dejaRenouvele = false,
): Promise<T> {
  const token = useAuthStore.getState().token;

  // Un délai pour les LECTURES seulement (`delai-lecture.ts`) : au coup
  // d'envoi, un serveur saturé ne laisse plus un écran tourner une minute.
  // Et deux reprises si le réseau perd une LECTURE (`reprise-lecture.ts`,
  // 29/11/2026) ; une écriture n'est jamais rejouée.
  const res = await fetchAvecReprises(`${BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers ?? {}),
    },
  });

  // Jeton refusé : la session est morte, il faut la jeter.
  //
  // Sans ça, l'app restait « connectée » avec un jeton que le serveur ne
  // reconnaît plus : chaque appel authentifié échouait, y compris le paiement,
  // et rien ne ramenait vers l'écran de connexion. Le client voyait un
  // « status 401 » au moment de payer, sans aucun moyen d'en sortir.
  //
  // Arrive typiquement après une rotation de `JWT_SECRET` côté serveur — tous
  // les jetons émis avant deviennent invalides d'un coup — ou simplement à
  // l'expiration (7 jours par défaut).
  //
  // On ne nettoie QUE si un jeton était présent : un 401 sur une route publique
  // ne concerne pas la session.
  // On RENOUVELLE avant de jeter la session — une seule fois, et jamais sur la
  // route de renouvellement elle-meme (un jeton mort relancerait la reprise
  // indefiniment).
  if (res.status === 401 && token && !dejaRenouvele && !path.startsWith('/auth/refresh')) {
    // Deja renouvele par une requete voisine pendant que celle-ci voyageait :
    // on rejoue avec le jeton neuf, sans en consommer un autre.
    const courant = useAuthStore.getState().token;
    if (courant && courant !== token) return req<T>(path, options, true);

    const r = await renouvelerSession();
    if (r.etat === 'ok') return req<T>(path, options, true);
    // Le renouvellement n'a pas pu joindre le serveur : la session est GARDÉE
    // (04/12/2026). Le client réessaie quand le réseau revient ; seul un refus
    // explicite du serveur le déconnecte.
    if (r.etat === 'panne') {
      throw new ApiError(503, 'Connexion instable : réessaie dans un instant.');
    }
  }

  if (res.status === 401 && token) {
    await useAuthStore.getState().clearAuth();
    throw new ApiError(401, 'Session expirée. Reconnecte-toi pour continuer.');
  }

  if (!res.ok) {
    const body = await res.text().catch(() => res.statusText);
    throw new ApiError(res.status, body);
  }

  return res.json() as Promise<T>;
}

// ─── Fréquentation (mesure d'audience) ────────────────────────

/**
 * Signale une visite. Volontairement HORS du chemin `req`.
 *
 * Deux raisons, et la seconde est la vraie : la route répond 204 sans corps, et
 * `req` finit par `res.json()` — il échouerait donc à chaque appel réussi. Mais
 * surtout, une mesure d'audience ne doit JAMAIS déclencher un renouvellement de
 * session : le jeton de renouvellement est à usage unique, et le dépenser pour
 * une statistique risquerait la session d'un client en train de commander.
 *
 * Jeton expiré ⇒ la visite est comptée comme anonyme. C'est le bon compromis.
 */
export async function apiSignalerVisite(visite: {
  visitorKey: string;
  kind: string;
  venueId?: string;
  eventId?: string;
}): Promise<void> {
  const token = useAuthStore.getState().token;
  await fetch(`${BASE}/frequentation`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(visite),
  });
}

// ─── Types ────────────────────────────────────────────────────

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    email: string;
    displayName: string;
  };
}

// ─── Notifications push (fondation Expo — C1/C2/C3) ──────────────────────────────
// Enregistre / désenregistre le jeton de push de l'appareil auprès du backend.
// Le jeton Expo est obtenu via expo-notifications côté natif (voir docs : la mise
// en place native est requise dans cette app bare RN avant que ceci ne soit appelé).

export async function apiRegisterPushToken(
  token: string,
  platform?: string,
  /** Android : la catégorie « Commandes » existe sur l'appareil (26/11/2026). */
  canalCommandes?: boolean,
): Promise<void> {
  await req<{ ok: boolean }>('/push-tokens', {
    method: 'POST',
    body: JSON.stringify({ token, platform, ...(canalCommandes ? { canalCommandes: true } : {}) }),
  });
}

/**
 * Retire un jeton SANS session : le retrait rejoué après une déconnexion faite
 * sans réseau (BUG-2026-045, 22/11/2026).
 */
export async function apiRetirerJetonPush(token: string): Promise<void> {
  await req<{ ok: boolean }>('/push-tokens/retrait', {
    method: 'POST',
    body: JSON.stringify({ token }),
  });
}

export async function apiUnregisterPushToken(token: string): Promise<void> {
  await req<{ ok: boolean }>('/push-tokens', {
    method: 'DELETE',
    body: JSON.stringify({ token }),
  });
}

// ─── Lieux favoris (copie serveur, 21/11/2026) ────────────────────────────────────
// Le téléphone fait foi : il envoie SA liste entière, le serveur s'y aligne. Sert
// au ciblage des campagnes (« a commandé OU suit ce lieu »), voir
// `backend/src/modules/favorites/favorites.service.ts`.

export async function apiRemplacerFavoris(venueIds: readonly string[]): Promise<void> {
  await req<{ venueIds: string[] }>('/favorite-venues', {
    method: 'PUT',
    body: JSON.stringify({ venueIds }),
  });
}

// ─── « Apparence de l'app » (config white-label éditée côté dashboard) ───────────

export interface AppCardAction {
  type: 'none' | 'supplier' | 'orders' | 'scan' | 'url' | 'page';
  supplierId?: string;
  url?: string;
  pageId?: string;
}
export interface AppCard {
  id: string;
  title: string;
  icon: string;
  iconColor?: string;
  imageUrl?: string;
  textColor?: string;
  action?: AppCardAction;
}
export interface AppPage {
  id: string;
  name: string;
  cards: AppCard[];
}
export interface HomeAppearance {
  preset: string;
  /** Lorsque true : l'interface standard est masquée, Flaix prend le dessus (plan du lieu + sélection de place). */
  flaixTakeover?: boolean;
  header: { showLogo: boolean; title: string; subtitle: string; titleColor: string; subtitleColor: string };
  theme: {
    primaryColor: string;
    textColor: string;
    iconColor: string;
    background: string;
    columns: 1 | 2;
    cardSize: 'sm' | 'md' | 'lg';
  };
  cards: AppCard[];
  pages?: AppPage[];
}

export interface PublicEvent {
  id: string;
  name: string;
  status: string;
  /**
   * Contenant technique d’un lieu ouvert en continu (phase 22).
   *
   * Ses dates n’ont aucun sens pour le client : sa fin est fixee en 2099.
   * L’app doit le savoir pour ne pas afficher d’horaires inventes.
   */
  isPermanentContainer?: boolean;
  startAt: string;
  endAt: string;
  venue: { id: string; name: string; address: string; buvettePlanUrl?: string | null } | null;
  branding?: { primaryColor: string | null; logoUrl: string | null } | null;
  appearance?: HomeAppearance | null;
  suppliers: Array<{
    id: string;
    name: string;
    description: string | null; // maps to preparationZone
    status: string;
    /** Plan de CETTE buvette ; le serveur retombe sur celui du lieu si elle n'en a pas. */
    planUrl?: string | null;
    /** Enseigne du comptoir. Vide, l'app dessine l'initiale du nom. */
    imageUrl?: string | null;
  }>;
}

export interface PublicProduct {
  id: string;
  name: string;
  description: string | null;
  price: number; // cents
  imageUrl: string | null;
  status: string;
  category: { id: string; name: string; sortOrder: number } | null;
}

export interface ProductGroup {
  category: { id: string; name: string; sortOrder: number };
  products: PublicProduct[];
}

export interface ProductsResponse {
  supplierId: string;
  eventId: string;
  groups: ProductGroup[];
}

export interface PublicSlot {
  id: string;
  label: string | null;
  startAt: string;
  endAt: string;
  capacity: number;
  currentLoad: number;
  status: string;
  /** Absents d'un serveur antérieur au 16/11. Le moment ne vaut que si `templateId`. */
  kind?: string;
  templateId?: string | null;
}

export interface BackendCart {
  id: string;
  userId: string;
  eventId: string;
  supplierId: string;
  pickupPointId: string | null;
  status: string;
  items: Array<{
    id: string;
    productId: string;
    productName: string;
    unitPriceCents: number;
    quantity: number;
    lineTotalCents: number;
  }>;
  subtotalCents: number;
  totalCents: number;
  currency: string;
  /** Fidélité appliquée à ce panier (phase 20). */
  loyalty?: {
    enabled: boolean;
    balance: number;
    pointsUsed: number;
    discountCents: number;
    pointValueCents: number;
  };
}

export interface CheckoutResponse {
  cartId: string;
  /**
   * `natif` : l'app ouvre SA PROPRE feuille de paiement, sans navigateur.
   * `web` : la page hebergee par Stripe — chemin du navigateur, et repli du
   * telephone quand le serveur n'a pas de cle publiable.
   */
  mode: 'natif' | 'web';
  /** Laissez-passer de l'intention : il n'ouvre QUE ce paiement-la. */
  clientSecret?: string;
  /** Cle publiable (`pk_…`), servie par le serveur pour suivre son mode. */
  publishableKey?: string;
  /** Page de paiement hebergee par Stripe — l'app l'ouvre, c'est tout. */
  checkoutUrl?: string;
  amountCents: number;
  currency: string;
  status: string;
}

/** Créneau de retrait tel qu'exposé au client (peut être réassigné en cours de service). */
export interface OrderSlot {
  id: string;
  startAt: string;
  endAt: string;
  label: string | null;
  status: string;
}

export interface Order {
  id: string;
  publicOrderNumber: string;
  /**
   * Numéro COURT du jour — « 18 ». Reparti à 1 chaque jour de service, unique
   * par LIEU. `null` pour les commandes d'avant le 06/09/2026, et si le
   * compteur n'a pas répondu : l'affichage retombe alors sur la référence
   * longue plutôt que d'afficher un vide.
   */
  dailyNumber?: number | null;
  status: string;
  /**
   * Statut du PAIEMENT — distinct de celui de la commande.
   *
   * `REFUNDED` / `PARTIALLY_REFUNDED` : le client a été remboursé. L'API le
   * renvoyait depuis toujours ; rien ne le lisait, et une commande remboursée
   * s'affichait « Récupérée », comme si de rien n'était.
   */
  paymentStatus?: string | null;
  /**
   * La note déjà donnée (1–5), ou `null` si la commande n'a pas été notée.
   *
   * La VALEUR plutôt qu'un booléen : l'écran peut redonner les étoiles
   * choisies au lieu de faire disparaître le bloc, et le client voit ce
   * qu'il a répondu.
   */
  note?: number | null;
  totalCents: number;
  currency: string;
  createdAt: string;
  /** Dernière transition de statut — sert d'horodatage « mis à jour à ». */
  updatedAt?: string;
  /** Créneau de retrait (null si retrait immédiat / pas de créneau). */
  slot?: OrderSlot | null;
  /** Horodatage du « Je suis arrivé » (null tant que le client n'a rien signalé). */
  customerArrivedAt?: string | null;
  /** Buvette où la commande attend — le client doit savoir laquelle. */
  supplierName?: string | null;
  /** Plan menant à CETTE buvette (à défaut, plan général du lieu). */
  pickupPlanUrl?: string | null;
  /** Le comptoir a signalé un produit manquant (null si rien ne manque). */
  missingReportedAt?: string | null;
  /** Le LIEU de la commande et son image (logo du club, photo à défaut). */
  venueName?: string | null;
  venueLogoUrl?: string | null;
  venuePhotoUrl?: string | null;
  /**
   * La TVA, ventilée par taux — calculée par le SERVEUR, la même que le reçu
   * (remise fidélité répartie au prorata). L'app affiche, ne calcule pas.
   */
  tva?: { tranches: Array<{ label: string; tvaCents: number }>; tvaCents: number } | null;
  items: Array<{
    productId: string;
    productNameSnapshot: string;
    unitPriceCentsSnapshot: number;
    quantity: number;
    lineTotalCents: number;
    /** Unités que le comptoir n'a pas pu servir. */
    missingQuantity?: number;
    /** Le taux de TVA de la ligne, prêt à afficher (« 10 % »). */
    tvaLabel?: string;
  }>;
}

// ─── Auth ─────────────────────────────────────────────────────

export const apiLogin = (email: string, password: string) =>
  req<LoginResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });

/**
 * Inscription par formulaire.
 *
 * Prénom et nom sont envoyés SÉPARÉMENT : c'est ce qu'un club attend dans son
 * fichier client, et découper un champ unique n'est jamais fiable —
 * « Jean-Pierre De La Tour » n'obéit à aucune règle.
 */
export const apiRegister = (identite: {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
  /**
   * La version des CGU affichee a l'ecran. ENVOYEE, desormais : la case
   * cochee ne quittait pas le telephone, et le serveur n'avait aucune trace
   * de ce a quoi la personne avait consenti — alors que les CGU affirment le
   * recueillir a l'inscription.
   *
   * La DATE n'est pas envoyee : le serveur la pose lui-meme. Une horloge de
   * telephone se regle a la main.
   */
  cguVersion?: string;
}) =>
  req<LoginResponse>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(identite),
  });

// ─── « Mot de passe oublié » ────────────────────────────────────────────────

/**
 * LE PARCOURS EST-IL OFFERT ?
 *
 * Il demande un fournisseur de courriel configuré côté serveur. Sans lui, le
 * lien garde son message d'attente : promettre « vérifie tes courriels » sans
 * pouvoir en envoyer est pire que de ne rien promettre — le client attend,
 * recommence, et finit par croire que son adresse est inconnue.
 */
export const apiReinitialisationDisponible = () =>
  req<{ available: boolean }>('/auth/password-reset/available');

/**
 * Demande un code à six chiffres.
 *
 * RÉPOND PAREIL que l'adresse existe ou non — le serveur ne dit jamais si un
 * compte existe, et l'app ne doit donc pas chercher à l'afficher.
 */
export const apiDemanderReinitialisation = (email: string) =>
  req<{ message: string }>('/auth/password-reset/request', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });

/**
 * Le code reçu, et le nouveau mot de passe.
 *
 * L'ADRESSE REPART AVEC : c'est elle qui fait compter la tentative dans la
 * limite serrée par adresse, côté serveur.
 */
export const apiConfirmerReinitialisation = (entree: {
  email: string;
  code: string;
  nouveauMotDePasse: string;
}) =>
  req<{ message: string }>('/auth/password-reset/confirm', {
    method: 'POST',
    body: JSON.stringify(entree),
  });

/** Apple, Google — ceux que le serveur sait réellement vérifier. */
export type FournisseurSocial = 'apple' | 'google';

/**
 * Inscription et connexion en un seul appel.
 *
 * Du point de vue du client, « se connecter avec Apple » et « s'inscrire avec
 * Apple » sont le même geste : c'est au serveur de savoir s'il ouvre un compte
 * ou en retrouve un.
 *
 * `displayName` n'est transmis qu'à la première autorisation — Apple ne donne
 * le nom qu'une fois, jamais aux suivantes. Le serveur ne le croit que pour
 * remplir un compte NEUF ; l'adresse, elle, est lue dans le jeton signé.
 */
/** Le profil complet du client — ce que Break Eat sait de lui. */
export interface MonProfil {
  id: string;
  email: string;
  displayName: string;
  firstName?: string | null;
  lastName?: string | null;
  phone?: string | null;
  /** L'avatar choisi (06/12/2026) ; nul : les initiales. */
  avatarId?: string | null;
  genre?: Genre | null;
  anneeNaissance?: number | null;
  /** Nul : la feuille de bienvenue est à montrer. */
  profilCompleteLe?: string | null;
  /** Avatars à cadenas gagnés par exploits (06/12/2026) : gardés pour toujours. */
  avatarsDebloques?: string[];
  /** Où en est le client, exploit par exploit (ce qu'on lit sous un cadenas). */
  exploits?: AvancementExploit[];
}

export interface AvancementExploit {
  avatarId: string;
  condition: string;
  valeur: number;
  objectif: number;
  debloque: boolean;
}

export const apiMonProfil = () => req<MonProfil>('/auth/me');

/**
 * Le client complète son profil.
 *
 * Ces coordonnées sont celles que la page de commande Flaix demande. Les
 * saisir une fois ici évite de les retaper à chaque match — et un compte
 * ouvert par Apple ou Google n'a jamais de numéro, aucun des deux
 * fournisseurs ne le donnant.
 */
export const apiMettreAJourProfil = (profil: {
  firstName?: string;
  lastName?: string;
  phone?: string;
  /** Le nom affiché en tête de « Mes commandes ». Jamais vidé par le serveur. */
  displayName?: string;
  /** Vide : retour aux initiales. */
  avatarId?: string;
  genre?: Genre | null;
  anneeNaissance?: number | null;
  /** La feuille de bienvenue est remplie ou passée : elle ne revient pas. */
  profilComplete?: boolean;
}) =>
  req<MonProfil>('/auth/me', { method: 'PATCH', body: JSON.stringify(profil) });

/**
 * Le client SUPPRIME son compte. Irréversible.
 *
 * Exigé par Apple (règle 5.1.1(v)). Le serveur anonymise plutôt qu'il
 * n'efface : les commandes restent dans la comptabilité du club, rattachées à
 * une ligne qui ne désigne plus personne. L'adresse, elle, est libérée — se
 * réinscrire crée un compte neuf, sans lien avec l'ancien.
 *
 * Peut être REFUSÉ (400) : dernier administrateur de la plateforme ou d'un
 * club. Le serveur dit alors quoi faire, et c'est sa phrase qu'il faut
 * montrer.
 */
export const apiSupprimerMonCompte = () =>
  req<{ supprime: true }>('/auth/me', { method: 'DELETE' });

export const apiConnexionSociale = (
  provider: FournisseurSocial,
  token: string,
  /**
   * Le nom tel qu'Apple le remet — prénom et nom SÉPARÉS.
   *
   * Apple ne les donne qu'à la PREMIÈRE autorisation, jamais ensuite. Les
   * recoller en une chaîne obligerait à les redécouper côté serveur, et ce
   * découpage se trompe sur « Jean-Pierre De La Tour ». Ils pré-remplissent
   * la commande chez Flaix : sans eux, le client retape son identité à
   * chaque match.
   *
   * Google, lui, les écrit dans son jeton : le serveur les y lit tout seul.
   */
  identite?: { displayName?: string; firstName?: string; lastName?: string },
) =>
  req<LoginResponse>('/auth/social', {
    method: 'POST',
    body: JSON.stringify({ provider, token, ...identite }),
  });

/** Ce que l'application a le droit de proposer : un bouton sans serveur ment. */
export const apiFournisseursSociaux = () =>
  req<{ providers: FournisseurSocial[] }>('/auth/providers');

// ─── Découverte des lieux (public, no auth required) ───────────

/**
 * UN MATCH DU CALENDRIER.
 *
 * `passe` et `ouvert` sont calculés par le SERVEUR, et ce n'est pas une
 * coquetterie : un téléphone à l'heure de Tokyo, ou simplement en retard,
 * estomperait le match du jour ou cerclerait le mauvais.
 */
export interface EvenementDeSaison {
  id: string;
  name: string;
  /** ISO. */
  startAt: string;
  endAt: string;
  /** Le nom de l'adversaire, quand le club l'a saisi. */
  opponentName: string | null;
  /** Son blason. Nul : l'écran rend un disque aux initiales, jamais un trou. */
  opponentLogoUrl: string | null;
  /** « Coupe de France », « Ligue Europa »… sous l'adversaire (30/11/2026). Absente d'un serveur plus ancien. */
  competition?: string | null;
  /**
   * L'AFFICHE de l'événement — le flyer d'un concert, en portrait.
   *
   * Remplie, elle change la FORME de la case : une vignette portrait au lieu
   * du rond. Un flyer 2:3 glissé dans un cercle de 48 pixels n'en garde que
   * le centre — on perd le titre, l'artiste et la date, c'est-à-dire tout.
   *
   * Elle l'emporte sur `opponentLogoUrl` quand les deux sont là : elle a été
   * posée pour CET événement, un blason ne désigne que le camp d'en face.
   */
  posterUrl: string | null;
  /** Le match est joué — il s'estompe dans le ruban. */
  passe: boolean;
  /**
   * La commande de CE match est ouverte : la case cerclée, et la seule dont
   * le bouton mène quelque part. Le lien à ouvrir reste `flaixOrderUrl` du
   * lieu — un seul endroit d'où part la commande.
   */
  ouvert: boolean;
  /**
   * L'heure d'ouverture de la commande de CE match (ISO), donnée par Flaix
   * (25/11/2026). Nulle hors Flaix, ou pour un match passé.
   */
  commandeOuvreA?: string | null;
  /**
   * POURQUOI PAS DE COMMANDE (28/11/2026) : `click-collect` = le club a coché
   * « Click & Collect indisponible » ; `fermee` = la commande a été fermée
   * dans Flaix. Absent ou nul : rien de particulier.
   */
  indisponible?: 'click-collect' | 'fermee' | null;
}

export interface PublicVenue {
  id: string;
  name: string;
  address: string;
  latitude: number | null;
  longitude: number | null;
  /**
   * La PHOTO du lieu — ce que la carte montre en grand.
   *
   * Distincte de `imageUrl`, qui est le LOGO du club : une photo se cadre en
   * plein (`cover`), un logo se centre sans être rogné (`contain`). Les
   * confondre tronque l'écusson ou étire la photo.
   */
  photoUrl: string | null;
  /** Le logo du club — repli quand le lieu n'a pas encore de photo. */
  imageUrl: string | null;
  primaryColor: string | null;
  /** Intégration Flaix : si true, la sélection du lieu passe le relais à Flaix. */
  flaixEnabled: boolean;
  /** Identifiant du lieu côté Flaix (pour les appels API Flaix à venir). */
  flaixVenueId: string | null;
  /**
   * L'adresse de commande Flaix À OUVRIR MAINTENANT.
   *
   * Résolue par le SERVEUR à partir de la date : chaque événement porte son
   * lien, et c'est celui de l'événement en cours qui remonte. L'app ne choisit
   * pas — une horloge de travers ouvrirait le match de la semaine suivante.
   *
   * `null` : la commande est fermée (voir `commandeOuvreA`), ou ce lieu n'est
   * pas en Flaix.
   */
  flaixOrderUrl: string | null;
  /** Quand la commande ouvrira (ISO), pour l'annoncer au lieu de dire « fermé ». */
  commandeOuvreA: string | null;
  /** Le prochain événement annoncé sur ce lieu — Flaix ou non. */
  prochainEvenement: { id: string; name: string; startAt: string } | null;
  /**
   * LA SAISON de ce lieu — ses matchs à domicile, bornés à une saison.
   *
   * Ce que l'écran du lieu affiche en ruban, un blason par match. Vide pour un
   * lieu ouvert en continu (restaurant), qui n'a pas de saison : l'écran rend
   * alors directement le bouton de commande.
   *
   * SEULEMENT DANS LA FICHE DU LIEU (`apiGetPublicVenue`, 01/12/2026) : la
   * liste de l'accueil (`apiSearchVenues`) ne l'apporte plus — elle pesait les
   * trois quarts de la réponse, et l'accueil ne la lit pas.
   */
  saison?: EvenementDeSaison[];
  /**
   * L'heure à laquelle LA COMMANDE ouvre, le jour du match (« 08:00 »).
   *
   * Un réglage du LIEU, valable pour tous ses matchs — d'où l'heure brute et
   * non une date : « la commande ouvre à 8 h » reste vrai pour un match dans
   * trois mois.
   *
   * ⚠️ CE N'EST PAS L'HEURE DES BUVETTES, ni celle des créneaux de retrait —
   * ceux-là se règlent dans Flaix et peuvent y changer sans que Break Eat
   * l'apprenne. Ne jamais les annoncer ici.
   */
  heureOuvertureCommande: string | null;
  /** URL de l'image du plan des buvettes (null si le lieu n'en a pas). */
  buvettePlanUrl: string | null;
  /** Événement actif sur ce lieu → cible de navigation (null si aucun). */
  currentEventId: string | null;
  /** Distance en km depuis l'utilisateur (null si pas de géoloc ou pas de coords). */
  distanceKm: number | null;
}

export const apiSearchVenues = (
  params: {
    q?: string;
    lat?: number;
    lng?: number;
    radiusKm?: number;
  } = {},
  /** Pour annuler la recherche quand une plus récente part (30/11/2026). */
  signal?: AbortSignal,
) => {
  const parts: string[] = [];
  if (params.q) parts.push(`q=${encodeURIComponent(params.q)}`);
  if (params.lat !== undefined) parts.push(`lat=${params.lat}`);
  if (params.lng !== undefined) parts.push(`lng=${params.lng}`);
  if (params.radiusKm !== undefined) parts.push(`radiusKm=${params.radiusKm}`);
  const suffix = parts.length ? `?${parts.join('&')}` : '';
  return req<PublicVenue[]>(`/public/venues${suffix}`, signal ? { signal } : {});
};

/**
 * UN lieu, par son identifiant — et son état du MOMENT.
 *
 * Pourquoi ne pas réutiliser la copie gardée dans les favoris : elle ne
 * contient qu'un nom et une image. Ce qui décide de ce qui s'ouvre — le lien
 * Flaix du jour, l'heure d'ouverture, l'événement en cours — change d'une
 * heure à l'autre et ne peut venir que du serveur.
 *
 * La position reste facultative : elle ne sert qu'à afficher une distance,
 * jamais à écarter le lieu. Un favori s'ouvre où qu'il soit.
 */
export const apiGetPublicVenue = (id: string, pos?: { lat: number; lng: number }) =>
  req<PublicVenue>(
    `/public/venues/${encodeURIComponent(id)}` +
      (pos ? `?lat=${pos.lat}&lng=${pos.lng}` : ''),
  );

/**
 * UN ÉVÉNEMENT DE LA SECTION « À NE PAS MANQUER » DE L'ACCUEIL.
 *
 * Il porte son LIEU, contrairement à ceux du calendrier de saison : sur
 * l'accueil, plusieurs clubs se mélangent dans la même liste, et « samedi
 * 21 h » ne dit rien sans savoir où.
 */
export interface EvenementANePasManquer {
  id: string;
  /** Ce que le club a saisi : « Marseille vs Monaco », « Concert … ». */
  name: string;
  /** ISO. */
  startAt: string;
  opponentName: string | null;
  opponentLogoUrl: string | null;
  competition?: string | null;
  /** L'affiche d'un concert : la vignette passe alors en portrait. */
  posterUrl: string | null;
  venueId: string;
  venueName: string;
}

/**
 * LES PROCHAINS ÉVÉNEMENTS DES LIEUX FAVORIS — en UNE requête.
 *
 * L'app aurait pu interroger `/public/venues/:id` une fois par favori. Trois
 * favoris, trois allers-retours à chaque ouverture de l'accueil, dans un
 * stade où le réseau est déjà saturé — et surtout la règle de répartition
 * aurait vécu ICI, donc impossible à corriger sans publier une version.
 *
 * Le serveur répartit (un favori → trois événements, deux → deux chacun,
 * trois et plus → un chacun), trie par date et plafonne. L'app affiche ce
 * qu'elle reçoit, dans l'ordre reçu.
 *
 * Sans favori, on n'appelle rien : la section a son propre message.
 */
export const apiEvenementsANePasManquer = (venueIds: readonly string[]) =>
  venueIds.length === 0
    ? Promise.resolve([] as EvenementANePasManquer[])
    : req<EvenementANePasManquer[]>(
        `/public/events/a-venir?venueIds=${encodeURIComponent(venueIds.join(','))}`,
      );

/**
 * OÙ COMMANDER POUR **CE** MATCH-LÀ.
 *
 * La liste des lieux ne porte AUCUNE adresse de commande, et ce n'est pas
 * un oubli : ces adresses sont personnalisées — le nom et le téléphone du
 * client y sont glissés pour qu'il n'ait pas à se reconnecter chez Flaix.
 * En recevoir une par match ferait partir autant de copies de son identité
 * qu'il y a de rencontres affichées, à chaque ouverture de l'écran.
 *
 * On demande donc la destination au moment où le supporter appuie, pour le
 * match qu'il a choisi. Une seule adresse, une seule fois.
 *
 * ET C'EST LE SERVEUR QUI TRANCHE. Un écran ouvert depuis dix minutes peut
 * croire une commande ouverte alors qu'elle vient de fermer : il refusera,
 * plutôt que d'envoyer quelqu'un payer pour un match qui ne prend plus de
 * commande.
 */
export const apiDestinationDeCommande = (venueId: string, eventId: string) =>
  req<{
    url: string;
    /**
     * L adresse attend-elle les coordonnees du client ?
     *
     * Lu par le SERVEUR sur le lien brut, avant substitution : apres, les
     * etiquettes ont disparu et la question n a plus de reponse. L app s en
     * sert pour demander ses coordonnees AVANT de l envoyer chez Flaix.
     */
    attendIdentite: boolean;
  }>(
    `/public/venues/${encodeURIComponent(venueId)}` +
      `/evenements/${encodeURIComponent(eventId)}/commande`,
  );

// ─── Public event browsing (no auth required) ─────────────────

export const apiGetPublicEvent = (eventId: string) =>
  req<PublicEvent>(`/public/events/${eventId}`);

export const apiGetPublicProducts = (eventId: string, supplierId: string) =>
  req<ProductsResponse>(`/public/events/${eventId}/suppliers/${supplierId}/products`);

export const apiGetPublicSlots = (eventId: string, supplierId?: string | null) =>
  req<PublicSlot[]>(
    // La buvette est transmise : sans elle, le serveur renvoie les creneaux de
    // TOUS les comptoirs du lieu, et le client pouvait choisir « Mi-temps » au
    // Sud pour une commande passee au Nord.
    `/public/events/${eventId}/slots` + (supplierId ? `?supplierId=${encodeURIComponent(supplierId)}` : ''),
  );

// ─── Cart (authenticated) ──────────────────────────────────────

export const apiCreateCart = (eventId: string, supplierId: string) =>
  req<BackendCart>('/carts', { method: 'POST', body: JSON.stringify({ eventId, supplierId }) });

export const apiAddCartItem = (cartId: string, productId: string, quantity: number) =>
  req<BackendCart>(`/carts/${cartId}/items`, {
    method: 'POST',
    body: JSON.stringify({ productId, quantity }),
  });

/**
 * POSE LE CONTENU VOULU, en une fois et en quantités ABSOLUES.
 *
 * `apiAddCartItem` INCRÉMENTE côté serveur. L'écran de paiement s'en servait
 * pour synchroniser : il créait le panier — qui réutilise celui déjà OUVERT —
 * puis renvoyait chaque ligne. Une tentative qui échouait APRÈS l'ajout
 * (Stripe, points de fidélité, réseau) laissait le panier ouvert, et la
 * suivante additionnait les mêmes quantités. Deux bières devenaient quatre, le
 * client payait quatre, et son écran affichait toujours deux.
 *
 * Renvoyer deux fois la même demande donne ici le même panier. Et c'est UNE
 * requête au lieu d'une par ligne.
 */
export const apiRemplacerArticles = (
  cartId: string,
  items: { productId: string; quantity: number }[],
) =>
  req<BackendCart>(`/carts/${cartId}/items`, {
    method: 'PUT',
    body: JSON.stringify({ items }),
  });

export const apiRemoveCartItem = (cartId: string, itemId: string) =>
  req<BackendCart>(`/carts/${cartId}/items/${itemId}`, { method: 'DELETE' });

/**
 * Ouvre la page de paiement Stripe pour ce panier.
 *
 * La commande n'est PAS creee ici : elle nait du webhook Stripe, une fois le
 * paiement encaisse. C'est la seule facon d'etre sur qu'aucune commande ne part
 * en cuisine sans argent. Elle apparait donc dans « Mes commandes ».
 */
/**
 * Ouvre le paiement et rend l'adresse de la page Stripe.
 *
 * `plateforme` ne change QUE le retour : en natif, Stripe rappelle un pont qui
 * rebondit vers `breakeat://` et ramene le client dans l'app ; sur le web, il
 * renvoie sur le site. Sans cette distinction, un client sur iPhone finissait
 * son paiement dans une page web et devait revenir a la main.
 */
export const apiCheckout = (cartId: string) =>
  req<CheckoutResponse>(
    `/carts/${cartId}/checkout?plateforme=${Platform.OS === 'web' ? 'web' : 'native'}`,
    { method: 'POST' },
  );

/** La commande nee d'un panier, ou `pret: false` tant que Stripe n'a pas repondu. */
export interface CommandeDuPanier {
  pret: boolean;
  order: {
    id: string;
    publicOrderNumber: string;
    dailyNumber?: number | null;
    totalCents: number;
    status: string;
    supplierName: string | null;
    pickupPlanUrl: string | null;
    slotStartAt: string | null;
  } | null;
}

/**
 * Le lien du reçu — signé, valable quinze minutes.
 *
 * Le reçu s'ouvre dans un navigateur, qui ne porte pas notre jeton de session :
 * l'accès voyage donc dans l'adresse. Ce jeton-là n'ouvre QUE ce reçu, à la
 * différence du jeton de session, qui ouvrirait tout le compte et resterait
 * dans l'historique.
 */
/**
 * Le numéro de commande, tel qu'on le montre et le crie.
 *
 * « N° 18 » plutôt que « BE-00000023 » : au comptoir, un numéro se lance à voix
 * haute et se lit de loin. Six chiffres et un préfixe ne servent qu'au support,
 * et la référence longue reste en base pour lui.
 *
 * Le repli n'est pas décoratif : les commandes passées avant l'introduction du
 * compteur n'ont pas de numéro court, et afficher un vide à leur place ferait
 * croire à une commande abîmée.
 */
export function formatOrderNumber(order: {
  dailyNumber?: number | null;
  publicOrderNumber: string;
}): string {
  return order.dailyNumber != null ? `N° ${order.dailyNumber}` : order.publicOrderNumber;
}

/**
 * LE NUMERO SEUL, sans le « N° » devant.
 *
 * Pour les endroits qui portent deja leur propre etiquette — « Numero de
 * commande » au-dessus, le chiffre en grand en dessous. Y mettre
 * `formatOrderNumber` ecrirait « Numero de commande N° 5 », et une etiquette
 * qui se repete dans sa valeur se lit deux fois avant d'etre comprise.
 */
export function numeroDeCommandeNu(order: {
  dailyNumber?: number | null;
  publicOrderNumber: string;
}): string {
  return order.dailyNumber != null ? String(order.dailyNumber) : order.publicOrderNumber;
}

/**
 * Fixe le créneau de retrait du panier.
 *
 * Le choix ne vivait QUE dans l'application : le client choisissait « 17h45 »,
 * l'écran le lui répétait, et la commande naissait sans créneau — le comptoir
 * ignorait l'heure demandée. `null` efface le choix.
 */
export const apiChoisirCreneau = (cartId: string, slotId: string | null) =>
  req(`/carts/${cartId}/creneau`, { method: 'PATCH', body: JSON.stringify({ slotId }) });

/** Une notification reçue, telle que la cloche la montre. */
export interface NotificationCliente {
  id: string;
  title: string;
  body: string;
  lue: boolean;
  createdAt: string;
}

/**
 * Ce qui attend le client, et combien.
 *
 * Le compte vient du SERVEUR : gardé dans l'application, il ne survivrait ni à
 * une réinstallation ni au passage d'un téléphone à l'autre, et ne compterait
 * pas ce qui est arrivé téléphone éteint.
 */
export const apiNotifications = () =>
  req<{ nonLues: number; notifications: NotificationCliente[] }>('/notifications');

/** La cloche revient à zéro. */
export const apiMarquerNotificationsLues = () =>
  req<{ marquees: number }>('/notifications/lues', { method: 'POST' });

/**
 * Le client note SA commande. Une seule fois, après l'avoir récupérée.
 *
 * Le serveur refuse les deux autres cas et dit pourquoi en français : une
 * commande pas encore retirée, ou déjà notée. C'est sa phrase qu'il faut
 * montrer.
 */
export const apiNoterCommande = (
  orderId: string,
  avis: { stars: number; comment?: string },
) =>
  req<{ id: string; stars: number; comment: string | null; createdAt: string }>(
    `/orders/${orderId}/avis`,
    { method: 'POST', body: JSON.stringify(avis) },
  );

export const apiLienRecu = (orderId: string) =>
  req<{ url: string }>(`/orders/${orderId}/recu/lien`, { method: 'POST' });

export const apiCommandeDuPanier = (cartId: string) =>
  req<CommandeDuPanier>(`/carts/${cartId}/commande`);

// ─── Fidélité (points) ─────────────────────────────────────────

/** Programme du lieu + solde du client connecté, en un appel. */
export interface LoyaltyStatus {
  /** Le club a-t-il activé les points sur ce lieu ? */
  enabled: boolean;
  /** Solde du client chez ce club. */
  balance: number;
  /** Points gagnés par euro dépensé. */
  pointsPerEuro: number;
  /** Valeur d'un point en centimes (100 pts × 1 = 1 €). */
  pointValueCents: number;
}

export const apiGetLoyaltyStatus = (venueId: string) =>
  req<LoyaltyStatus>(`/loyalty/venues/${venueId}/me`);

/**
 * Choisit combien de points utiliser sur un panier. Renvoie le panier recalculé
 * (le serveur plafonne au solde réel et au montant du panier).
 */
export const apiSetCartPoints = (cartId: string, points: number) =>
  req<BackendCart>(`/carts/${cartId}/loyalty-points`, {
    method: 'PATCH',
    body: JSON.stringify({ points }),
  });

// ─── Live Activity iOS (phase 21) ──────────────────────────────

/**
 * Déclare une Live Activity au backend et lui confie son token push.
 *
 * C'est le SEUL rôle de l'app dans la chaîne : les mises à jour partent ensuite
 * du serveur via APNs (l'activité continue donc de vivre app fermée). Le même
 * appel sert à la rotation du token.
 */
export const apiRegisterLiveActivity = (params: {
  orderId: string;
  activityId: string;
  pushToken: string;
}) =>
  req<{ id: string; orderId: string; status: string }>('/live-activities', {
    method: 'POST',
    body: JSON.stringify(params),
  });

/** Signale que l'activité est terminée côté iOS : le serveur cesse d'émettre. */
/**
 * COMMANDE FLAIX (24/11/2026) : la page de commande vient d'afficher ce jeton.
 * Le serveur suit la commande et rend l'état de départ de la Live Activity.
 * 404 tant que Flaix ne la liste pas encore : réessayer.
 */
export const apiSuivreCommandeFlaix = (jeton: string) =>
  req<{
    status: string;
    statusLabel: string;
    orderNumber: string;
    pickupPoint: string | null;
    updatedAt: string;
  }>(`/flaix/commandes/${encodeURIComponent(jeton)}/suivi`, { method: 'POST' });

/**
 * L'ÉTAT EN DIRECT DES COMMANDES FLAIX SUIVIES (25/11/2026), lu dans la base
 * BreakEat (aucun appel à Flaix) : pour la flamme et « Mes commandes ».
 * `status` dans le vocabulaire d'une commande BreakEat ; `etat` celui de Flaix.
 */
export interface SuiviFlaix {
  id: string;
  numero: string;
  etat: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  /** Récupérée et pas encore notée : « Noter ma commande » (26/11/2026). */
  notable?: boolean;
  note?: number | null;
  /** « Prête en avance » (15/12/2026). */
  preteLe?: string | null;
  avanceMinutes?: number | null;
}
export const apiGetMesSuivisFlaix = () => req<SuiviFlaix[]>('/flaix/mes-suivis');

/** La note d'une commande Flaix récupérée (26/11/2026). */
export const apiNoterCommandeFlaix = (jeton: string, note: { stars: number; comment?: string }) =>
  req<{ stars: number }>(`/flaix/commandes/${encodeURIComponent(jeton)}/note`, {
    method: 'POST',
    body: JSON.stringify(note),
  });

/** La Live Activity d'une commande Flaix a reçu son jeton push. */
export const apiRegisterLiveActivityFlaix = (params: {
  jeton: string;
  activityId: string;
  pushToken: string;
}) => req<{ ok: boolean }>('/flaix/live-activities', { method: 'POST', body: JSON.stringify(params) });

export const apiUnregisterLiveActivity = (activityId: string) =>
  req<{ id: string; status: string }>(`/live-activities/${activityId}`, {
    method: 'DELETE',
  });

// ─── Orders (authenticated) ────────────────────────────────────

export const apiGetOrder = (orderId: string) =>
  req<Order>(`/orders/${orderId}`);

/** Historique des commandes de l'utilisateur connecté (plus récentes d'abord). */
export const apiGetMyOrders = () =>
  req<Order[]>('/orders');

/**
 * « Je suis arrivé » — signale au stand que le client attend au point de retrait.
 * Ne change pas le statut de la commande ; met la carte en évidence sur le board
 * opérateur. Idempotent côté serveur (un second appel ne réalerte pas la buvette).
 */
export const apiMarkArrived = (orderId: string) =>
  req<Order>(`/orders/${orderId}/arrived`, { method: 'POST' });

/**
 * Les commandes passées dans FLAIX par le client connecté (21/11/2026).
 * Lues par le serveur chez Flaix, à la demande : Flaix reste la source de
 * vérité, et c'est lui qui dit « prête ». `active: false` = la fonction est
 * éteinte côté serveur. Voir `backend/src/modules/flaix/commandes-client-flaix.service.ts`.
 */
export interface CommandeFlaix {
  id: string;
  numero: string;
  passeeLe: string;
  lieu: string | null;
  ville: string | null;
  evenement: string | null;
  pointDeRetrait: string | null;
  retraitPrevu: string | null;
  retraitAffiche: string | null;
  lignes: { produit: string; quantite: number; totalTtc: number; tauxTva: number | null }[];
  totalTtc: number;
  devise: string;
  etat: string | null;
  etatLibelle: string;
  etatDetail: string | null;
  prete: boolean;
  enCours: boolean;
  lienSuivi: string | null;
  lienRecu: string | null;
  /** La photo du lieu BreakEat et le logo du club (26/11/2026), s'ils sont connus. */
  lieuPhotoUrl?: string | null;
  lieuLogoUrl?: string | null;
  /** « Prête en avance » (15/12/2026) : vue prête à cette heure, avec cette avance. */
  preteLe?: string | null;
  avanceMinutes?: number | null;
}

export const apiGetMesCommandesFlaix = () =>
  req<{ active: boolean; commandes: CommandeFlaix[] }>('/flaix/mes-commandes');

// ─── L'ardoise : composer a plusieurs, chacun regle sa part ───

/** Une case a cocher : « une » biere, pas « trois bieres ». */
export interface SplitUnit {
  id: string;
  productName: string;
  unitPriceCents: number;
  status: 'FREE' | 'RESERVED' | 'PAID';
  /** Prenom du convive qui l'a prise, s'il en a donne un. */
  claimantName: string | null;
}

export interface OrderSplit {
  code: string;
  /** Le lien https à envoyer (serveur du 16/11 et suivants). */
  lien?: string;
  /**
   * SENDING : les cartes sont en train d'etre encaissees (quelques secondes).
   * FAILED  : la commande n'a pas pu etre creee, tout le monde a ete rembourse.
   */
  status: 'OPEN' | 'SENDING' | 'SENT' | 'FAILED' | 'CANCELLED';
  supplierName: string | null;
  eventId: string;
  supplierId: string;
  totalCents: number;
  paidCents: number;
  units: SplitUnit[];
}

/**
 * La fonction est-elle ouverte ? On ne montre pas un bouton qui refuserait.
 *
 * `eventId` COMPTE : l'interrupteur se pose par evenement, par club ou pour
 * tout le monde, et sans cet argument la question ne portait que sur le flag
 * global. Un club pour qui l'ardoise venait d'etre activee ne voyait pas le
 * bouton apparaitre.
 */
export const apiSplitEnabled = (eventId?: string) =>
  req<{ enabled: boolean }>(
    `/public/order-splits/enabled${eventId ? `?eventId=${encodeURIComponent(eventId)}` : ''}`,
  );

/** Ouvre l'ardoise a partir de mon panier (hote, connecte). */
export const apiOpenSplit = (cartId: string) =>
  req<OrderSplit>('/order-splits', { method: 'POST', body: JSON.stringify({ cartId }) });

// ─── « Envoyer à un proche » (22/12/2026, 1.7.180) ─────────────────────────

/** Le lien du bon d'une commande BreakEat en cours (client connecté). */
export const apiLienBonCommande = (orderId: string) =>
  req<{ lien: string }>(`/orders/${encodeURIComponent(orderId)}/bon`, { method: 'POST' });

/** Le lien du bon d'une commande Flaix en cours (client connecté). */
export const apiLienBonFlaix = (jeton: string) =>
  req<{ lien: string }>(`/flaix/commandes/${encodeURIComponent(jeton)}/bon`, { method: 'POST' });

/** L'état que montre la page du bon. */
export type EtatBon = 'envoyee' | 'preparation' | 'prete' | 'remise' | 'annulee';

/** La page du bon — lisible sans compte. Ni nom, ni e-mail, ni téléphone, ni prix. */
export interface Bon {
  numero: string;
  etat: EtatBon;
  lieu: string | null;
  pointDeRetrait: string | null;
  articles: { nom: string; quantite: number }[];
  retraitAnnonce: string | null;
  remiseLe: string | null;
  expireLe: string;
}

export const apiLireBon = (code: string) => req<Bon>(`/public/bons/${encodeURIComponent(code)}`);

/** La liste, telle qu'elle est. Lisible sans compte : c'est la page des convives. */
export const apiGetSplit = (code: string) =>
  req<OrderSplit>(`/public/order-splits/${encodeURIComponent(code)}`);

/** Je prends ces articles → renvoie l'adresse de la page de paiement Stripe. */
export const apiClaimSplitUnits = (code: string, unitIds: string[], claimantName?: string) =>
  req<{ shareId: string; checkoutUrl: string; amountCents: number }>(
    `/public/order-splits/${encodeURIComponent(code)}/claim`,
    { method: 'POST', body: JSON.stringify({ unitIds, claimantName }) },
  );

/** L'hote encaisse tout et envoie au comptoir. */
export const apiSendSplit = (code: string) =>
  req<Order>(`/order-splits/${encodeURIComponent(code)}/send`, { method: 'POST' });

/**
 * L'hote renonce : les autorisations sont liberees, et les parts DEJA
 * encaissees (cas d'un envoi interrompu) sont remboursees.
 */
export const apiCancelSplit = (code: string) =>
  req<{ liberees: number; remboursees: number }>(
    `/order-splits/${encodeURIComponent(code)}/cancel`,
    { method: 'POST' },
  );

// ─── Helpers ──────────────────────────────────────────────────

/** Format cents to readable price string (e.g. 250 → "2,50 €") */
export function formatPrice(cents: number): string {
  return (cents / 100).toFixed(2).replace('.', ',') + ' €';
}

/** Format ISO date to short time string (e.g. "20:00") */
export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

// ─── Rewards (05/12/2026, ADR-0021) ──────────────────────────────────────────
// Ses Éclairs se gagnent sur le total TTC de ses commandes Flaix, quand la
// buvette les marque « remises ». Depuis le 06/12 (étape 2, ADR-0021 point
// 4 bis), il les DÉPENSE aux paliers : « Utiliser » les met de côté, seule
// l'opératrice les débite (« Remettre »).

export interface ProgrammeRewardsLieu {
  ouvert: boolean;
  nom: string | null;
  eclairsParEuro: number | null;
}

export interface MouvementRewards {
  id: string;
  /** `REVENTE_CARTE` : une carte VOLT CLUB revendue au club (08/12/2026). */
  type: 'GAIN' | 'ANNULATION' | 'CORRECTION' | 'DEPENSE' | 'REVENTE_CARTE';
  eclairs: number;
  numero: string | null;
  montantTtcCentimes: number | null;
  motif: string | null;
  createdAt: string;
}

/** Un palier du lieu : un total d'Éclairs, des produits au choix. */
export interface PalierRewardsLieu {
  id: string;
  eclairs: number;
  nom: string;
  /** #RRGGBB, ou null : la couleur de l'app. */
  couleur: string | null;
  /** Le blason que le club a déposé pour ce palier (06/12/2026), ou null. */
  blasonUrl?: string | null;
  produits: { id: string; nom: string; imageUrl: string | null }[];
}

/** Un blason VOLT gagné en atteignant un palier (06/12/2026) : gardé pour toujours. */
export interface BlasonVolt {
  eclairs: number;
  nom: string;
  couleur: string | null;
  blasonUrl: string | null;
  gagneLe: string;
  /** Gagné à cette lecture : l'app peut le fêter. */
  nouveau: boolean;
}

/** Une récompense demandée : le QR code n'existe que tant qu'elle est en cours. */
export interface RecompenseClient {
  id: string;
  venueId: string;
  etat: 'ACTIVE' | 'REMISE' | 'REFUSEE' | 'EXPIREE' | 'ANNULEE';
  produitNom: string;
  palierNom: string;
  eclairs: number;
  codeCourt: string | null;
  qr: string | null;
  qrChangeLe: string | null;
  expireLe: string;
  remiseLe: string | null;
}

export interface RewardsDuLieu {
  programme: ProgrammeRewardsLieu;
  /** Null pour un visiteur non connecté. */
  saison: string | null;
  eclairs: number | null;
  /**
   * (16/12/2026) Une commande annulée dans Flaix après une dépense : ses
   * Éclairs sont à rattraper sur les prochains gains. Absent d'un serveur plus ancien.
   */
  aRattraper?: number;
  mouvements: MouvementRewards[];
  /** Étape 2 (06/12) — absents d'un serveur plus ancien : lire avec `?? `. */
  paliers?: PalierRewardsLieu[];
  /** Le solde moins ce qui est mis de côté par une récompense en cours. */
  disponible?: number | null;
  misDeCote?: number;
  enCours?: RecompenseClient | null;
  prochain?: { palierId: string; nom: string; eclairs: number; manque: number } | null;
  /** VOLT (06/12) : les Éclairs GAGNÉS cette saison (ce qui débloque les blasons), et les blasons. */
  gagnesSaison?: number | null;
  blasons?: BlasonVolt[];
}

export interface MesRewards {
  saison: string;
  /** Combien de lieux ont un programme ouvert : zéro, l'app ne montre rien. */
  programmesOuverts: number;
  lieux: {
    venueId: string;
    nom: string;
    logoUrl: string | null;
    photoUrl: string | null;
    programme: string;
    ouvert: boolean;
    eclairs: number;
  }[];
}

/**
 * La carte VOLT du client (06/12/2026) : son code et l'adresse de son QR code.
 * Depuis le 16/12/2026 le QR change toutes les 30 secondes (`qrChangeLe`) : le
 * téléphone du comptoir peut décompter en le scannant, une capture ne sert pas.
 */
export const apiMaCarteVolt = () =>
  req<{ code: string; codeAffiche: string; qr: string; qrChangeLe?: string | null }>('/rewards/ma-carte');

/** La version de la build est-elle encore prise en charge ? Public (07/12/2026, ADR-0025). */
export const apiVersionApp = (plateforme: string, version: string) =>
  req<DecisionVersion>(
    `/app/version?plateforme=${encodeURIComponent(plateforme)}&version=${encodeURIComponent(version)}`,
  );

export const apiRewardsDuLieu = (venueId: string) => req<RewardsDuLieu>(`/rewards/venues/${venueId}`);

export const apiMesRewards = () => req<MesRewards>('/rewards/me');

/** « Utiliser » : met de côté les Éclairs du palier de ce produit (15 minutes). */
export const apiUtiliserRecompense = (venueId: string, produitId: string) =>
  req<RecompenseClient>(`/rewards/venues/${venueId}/utiliser`, {
    method: 'POST',
    body: JSON.stringify({ produitId }),
  });

/** La récompense, avec un QR code frais (il change toutes les 30 secondes). */
export const apiRecompense = (id: string) => req<RecompenseClient>(`/rewards/utilisations/${id}`);

/**
 * VOLT CLUB (08/12/2026, ADR-0027) — les cartes de joueurs d'un lieu et les
 * défis qui les débloquent. Calculé à la lecture : c'est CETTE lecture qui
 * donne les cartes nouvellement gagnées (`nouvelle: true`, une seule fois).
 */
export type RareteVolt = 'COMMUNE' | 'RARE' | 'LEGENDAIRE';

export interface CarteVoltClub {
  id: string;
  nom: string;
  numero: number | null;
  poste: string | null;
  imageUrl: string | null;
  rarete: RareteVolt;
  /** Dans l'album : gagnée et pas revendue. */
  gagnee: boolean;
  gagneeLe: string | null;
  /** Revendue au club : elle a quitté l'album et ne se regagne pas. */
  revendue: boolean;
  /** Gagnée à CETTE lecture : l'app la révèle. */
  nouvelle: boolean;
  /** Ce que le club en donne, en Éclairs (0 : il ne la reprend pas). */
  valeurRevente: number;
}

export interface MissionVoltClub {
  rang: number;
  /** « Commande à 3 matchs d’affilée » — la phrase du serveur. */
  libelle: string;
  unite: 'commandes' | 'matchs' | 'euros';
  /** En centimes pour les euros. */
  seuil: number;
  valeur: number;
  gagne: boolean;
  carteIds: string[];
}

export interface DefiVoltClub {
  id: string;
  nom: string;
  /** L'image du bloc du défi, choisie par le club (15/12/2026) ; absente : un dégradé. */
  imageUrl?: string | null;
  /** Combien de missions réussies, dans l'ordre. */
  gagnes: number;
  niveaux: MissionVoltClub[];
}

export interface VoltClub {
  ouvert: boolean;
  /** Le fond de la collection, choisi par le club (15/12/2026) ; absent : fond noir. */
  fondUrl?: string | null;
  saison: string;
  revente: { commune: number; rare: number; legendaire: number };
  cartes: CarteVoltClub[];
  defis: DefiVoltClub[];
}

export const apiVoltClub = (venueId: string) => req<VoltClub>(`/rewards/venues/${venueId}/volt-club`);

/** Revendre une carte gagnée au club : ses Éclairs vont au solde de la saison. */
export const apiRevendreCarte = (carteId: string) =>
  req<{ eclairs: number; solde: number }>(`/rewards/volt-club/cartes/${carteId}/revendre`, {
    method: 'POST',
    body: '{}',
  });

/** Le client renonce : ses Éclairs reviennent tout de suite. */
export const apiAnnulerRecompense = (id: string) =>
  req<RecompenseClient>(`/rewards/utilisations/${id}/annuler`, { method: 'POST', body: '{}' });
