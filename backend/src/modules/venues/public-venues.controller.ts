import {
  Controller,
  Get,
  Header,
  ConflictException,
  Logger,
  NotFoundException,
  Param,
  Query,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { EventStatus, EventVisibility, Prisma, VenueStatus } from '@prisma/client';
import { OptionalJwtAuthGuard } from '../../common/guards/optional-jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/strategies/jwt.strategy';
import { CLUB_EN_SERVICE } from '../../common/helpers/organisation-ouverte';
import {
  estCommandableMaintenant,
  fenetreDeCommande,
  motifIndisponible,
  heureDOuverture,
} from '../../common/helpers/fenetre-commande';
import { saisonDuLieu } from '../../common/helpers/saison-du-lieu';
import { CacheCourt, dureeCacheLieux } from '../../common/helpers/cache-court';
import { modeDeCommande } from '../../common/helpers/mode-de-commande';
import { personnaliserLien, porteDesEtiquettes } from '../../common/helpers/personnaliser-lien';
import { completerLienFlaix } from '../../common/helpers/completer-lien-flaix';
import { champsRemplisDuLien, empreinteEmail, mailDansLeLien } from '../../common/helpers/empreinte-email';

/** Ce que le client lit quand il veut commander sans être connecté (18/12/2026). */
export const MESSAGE_CONNEXION_POUR_COMMANDER =
  'Connecte-toi pour commander : ta commande s’affichera dans l’app et tu la suivras jusqu’au retrait.';

/**
 * CE QU'UN LIEU PUBLIC LAISSE LIRE — une seule fois, pour les deux routes.
 *
 * La liste et la fiche d'un lieu doivent répondre EXACTEMENT la même chose :
 * deux sélections écrites séparément finiraient par diverger, et c'est ici
 * que ça se paierait cher. Il y a dans ce `select` des champs qui décident de
 * la confidentialité (`visibility`) et de l'ouverture de la commande
 * (`startAt`, `endAt`, `flaixOrderUrl`) : en oublier un sur une route, c'est
 * soit révéler un lieu privé, soit annoncer fermé un lieu qui vend.
 */
/**
 * JUSQU'OÙ ON REMONTE DANS LE PASSÉ — cent cinquante jours.
 *
 * Assez pour qu'un calendrier ouvert en mai montre encore le début de la
 * saison, et pour qu'un match d'hier reste lisible. Au-delà, personne ne
 * fait défiler : ce sont des lignes lues à chaque requête, par chaque
 * client, pour rien.
 *
 * Calculée À CHAQUE LECTURE, dans `lire()`. Posée dans la constante de
 * sélection — qui n'est évaluée qu'une fois à l'import — un conteneur qui vit des
 * mois aurait vu sa fenêtre glisser vers le passé, un jour de plus chaque jour.
 */
const JOURS_DE_MEMOIRE = 150;

function borneDeSaison(): Date {
  return new Date(Date.now() - JOURS_DE_MEMOIRE * 86_400_000);
}

const SELECTION_LIEU = {
  id: true,
  name: true,
  address: true,
  latitude: true,
  longitude: true,
  photoUrl: true,
  flaixEnabled: true,
  flaixVenueId: true,
  ordersOpenAt: true,
  timezone: true,
  buvettePlanUrl: true,
  organization: { select: { name: true, logoUrl: true, primaryColor: true } },
  /**
   * LA CONFIDENTIALITÉ SE DÉCIDE SUR L'ENSEMBLE — mais deux colonnes y
   * suffisent.
   *
   * Un lieu n'apparaît que s'il a au moins un événement accessible, TOUTES
   * visibilités et tous statuts confondus. Un lieu privé dont l'événement
   * privé n'est pas encore actif serait sinon révélé en « Bientôt ».
   *
   * Cette règle ne compte que des LIGNES : elle n'a besoin d'aucun contenu.
   * Elle est donc calculée par la base, dans `confidentialite()` — deux
   * agrégats qui rendent cinquante lignes au lieu de deux mille.
   */

  /**
   * LES ÉVÉNEMENTS QU'ON LIT VRAIMENT — bornés dans le temps.
   *
   * Ils ne l'étaient pas, et c'était le mur. Mesuré le 30/10 sur 50 lieux et
   * trois saisons (`scripts/banc-de-charge`) : 24 requêtes par seconde et
   * 7 secondes de latence médiane, contre 191 req/s quand la réponse ne
   * porte qu'un lieu. Chaque appel chargeait tous les matchs jamais joués
   * de chaque lieu rendu — et le coût grandissait d'un tiers à chaque
   * saison, pour des rencontres que personne ne regarde.
   *
   * La fenêtre couvre ce que quelqu'un peut avoir besoin de lire : la
   * saison écoulée (le calendrier garde une mémoire), et celle qui vient.
   *
   * LE CONTENANT D'UN LIEU PERMANENT ÉCHAPPE À LA BORNE, et ce n'est pas un
   * détail : il est créé une fois, sa date ne veut rien dire, et il porte
   * le lien de commande d'un restaurant ouvert tous les jours. Le couper
   * fermerait la vente de ces lieux-là du jour au lendemain.
   */
  // ⚠️ LE `where` DE CETTE RELATION EST POSÉ À CHAQUE LECTURE, dans
  // `lire()`, et surtout PAS ici : cet objet est une constante de module,
  // évaluée une seule fois à l'import. La borne y aurait été figée au
  // démarrage, et un conteneur vivant trois mois aurait lu trois mois de
  // plus que prévu — en s'éloignant un peu plus chaque jour, sans que rien
  // ne le signale. C'est le défaut que cette fenêtre venait corriger.
  events: {
    orderBy: { startAt: 'asc' },
    select: {
      id: true,
      name: true,
      status: true,
      visibility: true,
      // Les dates et le lien : c'est la DATE qui choisit le lien Flaix
      // à ouvrir (`fenetre-commande`), et non un motif d'URL deviné.
      startAt: true,
      endAt: true,
      isPermanentContainer: true,
      flaixOrderUrl: true,
      // L'heure d'ouverture donnée par Flaix pour CET événement (25/11/2026).
      ordersOpenAt: true,
      // Les deux fermetures du 28/11/2026 (`fenetre-commande.ts`, `ouvrable`).
      clickCollectIndisponible: true,
      flaixCommandeFermeeLe: true,
      // L'adversaire : ce que le calendrier de la saison montre à la place
      // d'un numéro de jour (`common/helpers/saison-du-lieu.ts`).
      opponentName: true,
      opponentLogoUrl: true,
      // La compétition, sous l'adversaire (30/11/2026).
      competition: true,
      // L'affiche, quand il y en a une : un concert n'a pas d'adversaire, et
      // son flyer est un PORTRAIT que le rond du blason décapiterait.
      posterUrl: true,
    },
  },
} satisfies Prisma.VenueSelect;

/**
 * PublicVenuesController — découverte des lieux pour l'app mobile (Phase 16).
 *
 * Point d'entrée du parcours « click-and-collect » : l'utilisateur cherche un lieu
 * (par nom/adresse) et/ou laisse l'app le géolocaliser pour trier/filtrer par
 * proximité. Aucune authentification requise (navigation libre).
 *
 * GET /api/v1/public/venues?q=&lat=&lng=&radiusKm=
 *   - q        : nom, adresse ou mots-clés configurés par le club (insensible à
 *                la casse). Une recherche IGNORE le rayon : on cherche un club
 *                précis, pas ce qui est à côté.
 *   - lat,lng  : position de l'utilisateur → distance (Haversine), tri par
 *                proximité, et exclusion de tout ce qui dépasse le rayon. Un
 *                lieu sans coordonnées n'apparaît donc PAS par ce chemin.
 *   - radiusKm : rayon de filtrage (défaut 10 km).
 *
 * Lieux privés (Phase 16.1) : un lieu n'apparaît que s'il a au moins un événement
 * accessible à l'appelant (PUBLIC, ou PRIVATE via appartenance à un groupe), TOUTES
 * visibilités/statuts confondus. Un lieu dont aucun événement n'est accessible est
 * masqué — sans révéler son existence — même si son événement privé n'est pas encore
 * actif (pas de fuite via « Bientôt »). `currentEventId` = premier événement accessible
 * ET actif (cible de navigation), sinon null (générique « Bientôt »). Les lieux sans
 * aucun événement restent listés (génériques, non confidentiels).
 */
@UseGuards(OptionalJwtAuthGuard)
@Controller('public/venues')
export class PublicVenuesController {
  /**
   * LES LECTURES COMMUNES À TOUS, GARDÉES QUELQUES SECONDES (`cache-court.ts`).
   *
   * Mesuré au banc de charge : la découverte plafonnait à ~45 requêtes par
   * seconde et par instance, chacune relisant en base les mêmes lieux et les
   * mêmes matchs. Au coup d'envoi, mille supporters qui ouvrent la même fiche
   * ne déclenchent plus qu'UNE lecture.
   *
   * Seul le BRUT est gardé — lieux et comptages, identiques pour tous. Tout ce
   * qui dépend du client (groupes, identité glissée dans le lien Flaix,
   * distance, ouverture de la commande à la minute près) est recalculé à
   * chaque requête, sur une COPIE de la lecture.
   */
  private readonly cacheLieux = new CacheCourt<
    Awaited<ReturnType<PublicVenuesController['lireEnBase']>>
  >(dureeCacheLieux());
  private readonly cacheComptes = new CacheCourt<
    [{ venueId: string }[], { venueId: string }[]]
  >(dureeCacheLieux());
  /**
   * LA LISTE DE L'ACCUEIL, PRÉPARÉE UNE FOIS POUR TOUS (01/12/2026, banc à
   * 2 000 ouvertures). Dans un stade, tous les supporters reçoivent les mêmes
   * lieux : la projection était refaite pour chacun. Elle est gardée le temps
   * du cache des lieux, par ensemble de lieux et par niveau d'accès (les
   * événements privés d'un groupe — presque personne). Rien de personnel
   * dedans : le lien Flaix de la liste n'est plus personnalisé (la commande
   * passe par `GET :id/evenements/:eventId/commande`, qui, lui, l'est). Seule
   * la DISTANCE est recalculée pour chaque téléphone.
   */
  private readonly cacheListes = new CacheCourt<Awaited<ReturnType<PublicVenuesController['projeter']>>>(
    dureeCacheLieux(),
    2_000,
  );
  /**
   * LA FICHE D'UN LIEU, PRÉPARÉE UNE FOIS POUR TOUS (01/12/2026, audit Codex :
   * 1 000 ouvertures simultanées d'une fiche, instables au banc). Même règle
   * que la liste : par lieu et par niveau d'accès, rien de personnel dedans
   * (lien Flaix nu — la commande passe par la route de commande, qui le
   * personnalise) ; seule la distance est recalculée pour chaque téléphone.
   */
  private readonly cacheFiches = new CacheCourt<Awaited<ReturnType<PublicVenuesController['projeter']>>>(
    dureeCacheLieux(),
    2_000,
  );
  /**
   * Les événements privés accessibles d'un client, relus au plus toutes les
   * 15 s : un retrait de groupe peut donc rester visible jusqu'à 15 s (fenêtre
   * assumée, audit Codex du 01/12/2026 — ces événements ne sont qu'affichés,
   * la commande se vérifie à part).
   */
  private readonly cacheAcces = new CacheCourt<Set<string>>(dureeCacheLieux(), 5_000);

  /** Rayon par défaut au-delà duquel un lieu géolocalisé est écarté. */
  private static readonly DEFAULT_RADIUS_KM = 10;
  /** Une recherche rend au plus 20 lieux (01/12/2026). */
  static readonly MAX_RESULTATS_RECHERCHE = 20;
  /** En dessous de deux lettres, une recherche ramènerait tout le catalogue. */
  static readonly LETTRES_MIN_RECHERCHE = 2;

  private readonly logger = new Logger('LienCommandeFlaix');

  constructor(private readonly prisma: PrismaService) {}

  /**
   * `no-store` : cette réponse peut porter le NOM, l'ADRESSE E-MAIL et le
   * TÉLÉPHONE du client, glissés dans le lien de commande Flaix. Un cache
   * partagé — proxy, CDN — servirait l'identité d'un client à un autre.
   *
   * L'en-tête est posé sur toute la route et non seulement quand le lien est
   * personnalisé : un cache qui garderait la version anonyme la rendrait
   * ensuite à un client connecté, qui perdrait sa personnalisation sans
   * comprendre pourquoi.
   */
  @Header('Cache-Control', 'no-store')
  @Get()
  async search(
    @CurrentUser() user?: JwtPayload,
    @Query('q') q?: string,
    @Query('lat') lat?: string,
    @Query('lng') lng?: string,
    @Query('radiusKm') radiusKm?: string,
  ) {
    const brut = q?.trim();
    // Une seule lettre ne cherche rien : elle ramènerait presque tout le
    // catalogue, à chaque frappe (audit Codex du 01/12/2026).
    if (brut && brut.length < PublicVenuesController.LETTRES_MIN_RECHERCHE) return [];
    const term = brut;
    const where: Prisma.VenueWhereInput = {
      status: VenueStatus.ACTIVE,
      // Un club suspendu n'apparaît plus : ni par la recherche, ni par la
      // proximité. C'est la première chose que « suspendre » doit faire.
      ...CLUB_EN_SERVICE,
      ...(term
        ? {
            OR: [
              { name: { contains: term, mode: 'insensitive' } },
              { address: { contains: term, mode: 'insensitive' } },
              { searchTerms: { contains: term, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const userLat = parseCoord(lat);
    const userLng = parseCoord(lng);
    const hasLocation = userLat !== null && userLng !== null;
    const radius = parsePositiveNumber(radiusKm) ?? PublicVenuesController.DEFAULT_RADIUS_KM;

    // Ni position, ni recherche : rien à montrer (voir plus bas). On le dit
    // AVANT de lire : la projection de tout le catalogue partait sinon à la
    // poubelle, à chaque ouverture de l'app sans localisation.
    if (!hasLocation && !term) return [];

    // LE RAYON S'APPLIQUE AVANT LA PROJECTION (audit Codex du 29/11/2026).
    //
    // La projection — copie profonde, fenêtre de commande, calendrier de la
    // saison — coûte par lieu ET par match. Elle tournait sur TOUS les lieux,
    // et le rayon n'en gardait que quelques-uns ensuite : le chemin par défaut
    // de l'app (10 km, une poignée de lieux) payait le prix des cinquante.
    // La distance se calcule sur la lecture en cache, sans rien y écrire ; le
    // filtre d'après reste, pour l'arrondi et le tri.
    const aPortee =
      hasLocation && !term
        ? (v: { latitude: number | null; longitude: number | null }) =>
            v.latitude !== null &&
            v.longitude !== null &&
            haversineKm(userLat, userLng, v.latitude, v.longitude) <= radius + 0.05
        : undefined;

    const acces = await this.accesPrives(user);
    const choisis = await this.choisir(
      where,
      aPortee,
      // Une marge (le double) : la projection écarte encore les lieux sans
      // événement accessible.
      term
        ? {
            nombre: PublicVenuesController.MAX_RESULTATS_RECHERCHE * 2,
            position: hasLocation ? { lat: userLat, lng: userLng } : null,
          }
        : undefined,
    );
    // LA MÊME LISTE POUR TOUT UN STADE (01/12/2026) : préparée une fois par
    // ensemble de lieux et niveau d'accès ; chaque téléphone ne recalcule que
    // sa distance.
    const cle = [JSON.stringify(where), [...acces].sort().join(','), choisis.map((v) => v.id).join(',')].join('|');
    const partagee = await this.cacheListes.obtenir(cle, () =>
      this.projeter(structuredClone(choisis), undefined, null, { saison: false, personnaliser: false, acces }),
    );
    let result = partagee.map((v) => ({
      ...v,
      distanceKm:
        hasLocation && v.latitude !== null && v.longitude !== null
          ? Math.round(haversineKm(userLat, userLng, v.latitude, v.longitude) * 10) / 10
          : null,
    }));

    // Deux chemins pour trouver un lieu, et deux seulement :
    //
    //  1. LA PROXIMITÉ — sans recherche, on n'affiche que les lieux géolocalisés
    //     dans le rayon. Un lieu sans coordonnées n'y figure pas : il n'a
    //     aucune position à comparer. C'est au club de renseigner son GPS.
    //  2. LA RECHERCHE — taper un nom, une adresse ou un mot-clé configuré par
    //     le club l'emporte sur la distance. Qui cherche « spartiates » veut ce
    //     club, qu'il soit à 2 ou 400 km ; répondre « aucun résultat » sur un
    //     nom exact serait incompréhensible.
    if (hasLocation && !term) {
      result = result.filter((v) => v.distanceKm !== null && v.distanceKm <= radius);
      result.sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));
    }

    // Ni position, ni recherche : aucun des deux chemins n'est emprunté, donc
    // rien à montrer. Lister tout le catalogue serait un troisième chemin non
    // voulu — et trompeur : un client verrait des clubs à 400 km comme s'ils
    // le concernaient. L'app affiche alors son invitation à autoriser la
    // localisation ou à chercher un nom.
    if (!hasLocation && !term) return [];

    // UNE RECHERCHE TROP LARGE EST BORNÉE (audit Codex du 01/12/2026) : à 2 000
    // ouvertures, la recherche qui rendait 50 lieux tombait. Les plus proches
    // d'abord quand on sait où est le client ; l'écran n'en montre de toute
    // façon qu'une rangée.
    if (term) {
      if (hasLocation) result.sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity));
      result = result.slice(0, PublicVenuesController.MAX_RESULTATS_RECHERCHE);
    }

    return result;
  }

  /**
   * LA LECTURE BRUTE, isolée pour que `projeter` en déduise son type.
   *
   * Sans elle, il faudrait écrire à la main le type de ce que Prisma renvoie —
   * une trentaine de champs imbriqués, qu'un jour on oublierait de suivre.
   */
  /**
   * La lecture des lieux, par le cache. Une COPIE profonde à chaque appel : la
   * lecture en cache est partagée par toutes les requêtes, et la projection
   * travaille dessus client par client — une modification, même involontaire,
   * ne doit jamais passer d'un client à l'autre.
   */
  private async lire(
    where: Prisma.VenueWhereInput,
    /** Les lieux à garder, choisis AVANT la copie : on ne copie que ceux-là. */
    garder?: (v: { latitude: number | null; longitude: number | null }) => boolean,
    /**
     * UNE RECHERCHE BORNÉE AVANT LA COPIE (01/12/2026) : les `nombre` premiers,
     * les plus proches d'abord si la position est connue. La copie et la
     * projection ne tournent plus sur 50 lieux pour en garder 20.
     */
    borne?: { nombre: number; position: { lat: number; lng: number } | null },
  ) {
    return structuredClone(await this.choisir(where, garder, borne));
  }

  /** Les lieux lus (en cache), filtrés et bornés — SANS copie : à ne pas modifier. */
  private async choisir(
    where: Prisma.VenueWhereInput,
    garder?: (v: { latitude: number | null; longitude: number | null }) => boolean,
    borne?: { nombre: number; position: { lat: number; lng: number } | null },
  ) {
    const lus = await this.cacheLieux.obtenir(JSON.stringify(where), () => this.lireEnBase(where));
    let choisis = garder ? lus.filter(garder) : lus;
    if (borne && choisis.length > borne.nombre) {
      const ici = borne.position;
      if (ici) {
        const distance = (v: { latitude: number | null; longitude: number | null }) =>
          v.latitude === null || v.longitude === null ? Infinity : haversineKm(ici.lat, ici.lng, v.latitude, v.longitude);
        choisis = [...choisis].sort((a, b) => distance(a) - distance(b));
      }
      choisis = choisis.slice(0, borne.nombre);
    }
    return choisis;
  }

  /** Les événements PRIVÉS accessibles à ce client (via ses groupes) ; vide pour un anonyme. */
  private accesPrives(user: JwtPayload | undefined): Promise<Set<string>> {
    const sub = user?.sub;
    if (!sub) return Promise.resolve(new Set<string>());
    return this.cacheAcces.obtenir(sub, async () => {
      const memberships = await this.prisma.groupMember.findMany({
        where: { userId: sub },
        select: { group: { select: { events: { select: { eventId: true } } } } },
      });
      const ids = new Set<string>();
      for (const m of memberships) for (const ge of m.group.events) ids.add(ge.eventId);
      return ids;
    });
  }

  private lireEnBase(where: Prisma.VenueWhereInput) {
    return this.prisma.venue.findMany({
      where,
      orderBy: { name: 'asc' },
      select: {
        ...SELECTION_LIEU,
        // La fenêtre de saison, calculée MAINTENANT. Posée dans la
        // constante, elle vieillissait avec le processus.
        events: {
          ...SELECTION_LIEU.events,
          where: {
            OR: [{ startAt: { gte: borneDeSaison() } }, { isPermanentContainer: true }],
          },
        },
      },
    });
  }

  /**
   * DES LIGNES DE BASE VERS CE QUE L'APPLICATION A LE DROIT DE VOIR.
   *
   * Masquage des lieux privés, lien Flaix du moment, identité glissée dans ce
   * lien : trois règles délicates, tenues ICI et nulle part ailleurs. La liste
   * et la fiche d'un lieu passent toutes deux par cette méthode — une seconde
   * route qui les réécrirait de son côté finirait par en oublier une, et la
   * première oubliée serait la confidentialité.
   *
   * `position` vaut null quand on ignore où est le client : les distances
   * valent alors null, et aucun lieu n'est écarté pour cette raison.
   */
  private async projeter(
    venues: Awaited<ReturnType<PublicVenuesController['lire']>>,
    user: JwtPayload | undefined,
    position: { lat: number; lng: number } | null,
    /**
     * LE CALENDRIER SEULEMENT QUAND ON OUVRE UN LIEU (audit Codex du
     * 01/12/2026, banc à 2 000 ouvertures) : la liste de l'accueil ne le lit
     * jamais, et il pesait les trois quarts de la réponse — et l'essentiel du
     * calcul, match par match. `false` pour la liste ; la fiche d'un lieu
     * (`GET :id`) le garde.
     */
    options: {
      saison: boolean;
      /** `false` : le lien Flaix n'est pas complété de l'identité du client (la liste). */
      personnaliser?: boolean;
      /** Les accès privés déjà connus — sinon relus pour `user`. */
      acces?: Set<string>;
    } = { saison: true },
  ) {
    // Ensemble des événements PRIVÉS accessibles à l'utilisateur (via ses groupes).
    const accessibleEventIds = options.acces ?? (await this.accesPrives(user));
    const canAccess = (ev: { id: string; visibility: EventVisibility }) =>
      ev.visibility === EventVisibility.PUBLIC || accessibleEventIds.has(ev.id);

    /**
     * QUI A DES ÉVÉNEMENTS, ET QUI EN A D'ACCESSIBLES — compté par la base.
     *
     * La règle n'a pas changé d'un mot : un lieu qui a des événements mais
     * AUCUN d'accessible reste masqué, toutes visibilités et tous statuts
     * confondus. Ce qui change, c'est qu'on ne rapatrie plus deux mille
     * lignes pour les compter en mémoire — la base rend cinquante nombres.
     *
     * Et surtout, la décision porte toujours sur la TOTALITÉ, jamais sur la
     * fenêtre de lecture : un lieu dont le seul événement privé est vieux de
     * six mois doit rester masqué.
     */
    const ids = venues.map((v) => v.id);
    // Sans accès privé (anonyme, ou client sans groupe — presque tout le
    // monde), les deux comptages sont les mêmes pour tous : on les garde.
    const compter = () =>
      Promise.all([
      this.prisma.event.groupBy({
        by: ['venueId'],
        where: { venueId: { in: ids } },
        _count: { _all: true },
      }),
      this.prisma.event.groupBy({
        by: ['venueId'],
        where: {
          venueId: { in: ids },
          OR: [
            { visibility: EventVisibility.PUBLIC },
            ...(accessibleEventIds.size > 0 ? [{ id: { in: [...accessibleEventIds] } }] : []),
          ],
        },
        _count: { _all: true },
      }),
    ]);
    const [aDesEvenements, aDuAccessible] =
      accessibleEventIds.size === 0
        ? await this.cacheComptes.obtenir(ids.join(','), compter)
        : await compter();
    const porteurs = new Set(aDesEvenements.map((g) => g.venueId));
    const ouverts = new Set(aDuAccessible.map((g) => g.venueId));

    // L'instant de référence, lu UNE seule fois pour toute la réponse : deux
    // lieux de la même liste ne doivent pas être jugés à deux secondes
    // d'écart, sinon un événement peut « ouvrir » entre deux lignes.
    const maintenant = new Date();

    const result = venues
      .map((v) => {
        // Lieu privé masqué : a des événements, mais AUCUN accessible (toutes
        // visibilités confondues) — on ne révèle pas son existence, même sans
        // événement actif. La décision porte sur `tousLesEvenements`, jamais
        // sur la fenêtre : un lieu dont le seul événement privé est vieux de
        // six mois doit rester masqué.
        if (porteurs.has(v.id) && !ouverts.has(v.id)) return null;
        const accessible = v.events.filter(canAccess);
        // Cible de navigation : premier événement accessible ET actif, ET PAS
        // TERMINÉ (25/11/2026). Un match ouvert à la main sur un lieu Flaix
        // n'est jamais refermé par la fermeture automatique (elle ignore ces
        // lieux) : il restait « actif » après sa fin, le calendrier le
        // cerclait « commande ouverte », et le bouton répondait « pas ouvert ».
        // Les Spartiates, match du 22/11, constaté par Rémi le 25/11.
        const currentEvent = accessible.find(
          (e) =>
            e.status === EventStatus.ACTIVE &&
            // « Click & Collect indisponible » (28/11/2026) : pas de commande.
            !e.clickCollectIndisponible &&
            (e.isPermanentContainer || e.endAt.getTime() > maintenant.getTime()),
        );

        // LE LIEN FLAIX DU MOMENT.
        //
        // Calculé sur les événements ACCESSIBLES uniquement : un lieu privé ne
        // doit pas livrer l'adresse de commande de son événement réservé.
        //
        // Et seulement si le lieu est en Flaix : UN interrupteur commande tout
        // le relais. Des liens collés d'avance sur un lieu non basculé ne
        // changent rien — c'est ce qui permet de préparer la saison tranquille.
        // Le fuseau du LIEU : « 8 h » n'a de sens que quelque part.
        const reglage = {
          heure: v.ordersOpenAt,
          timezone: v.timezone ?? 'Europe/Paris',
        };
        const fenetre = v.flaixEnabled
          ? fenetreDeCommande(accessible, maintenant, reglage)
          : ({ etat: 'aucun' } as const);

        // Le prochain événement annoncé, qu'il soit en Flaix ou non : c'est ce
        // qui permet à la carte de dire « samedi 20 h » au lieu de « Bientôt ».
        const prochain = accessible.find((e) => e.startAt.getTime() > maintenant.getTime());

        // QUELLE CASE DU CALENDRIER EST OUVERTE — le miroir exact de
        // `cheminDeCommande` (apps/mobile/src/lib/ouverture-lieu.ts).
        //
        // Écrit ici plutôt que déduit dans l'app : c'est la même règle que le
        // bouton, et deux écritures finiraient par se contredire — un
        // calendrier qui cercle un match dont le bouton refuse, c'est la panne
        // du 10/10 à nouveau, en pire.
        //
        //  · 'ouvert'  : Flaix a un lien pour maintenant → cette case ;
        //  · 'bientot' : lieu Flaix dont la commande ouvre plus tard. FERMÉ,
        //                et surtout pas rabattu sur le parcours Break Eat :
        //                c'est Flaix qui vend, le club ne tient plus ni carte
        //                ni prix ;
        //  · 'aucun'   : pas de relais Flaix ici → le parcours Break Eat
        //                reprend la main sur l'événement actif.
        /**
         * QUELS MATCHS SONT COMMANDABLES — au pluriel, désormais.
         *
         * On n'en désignait qu'UN, celui que `fenetreDeCommande` ouvrait.
         * Suffisant tant qu'un lieu n'accueillait qu'une rencontre à la
         * fois ; plus du tout quand deux épreuves se tiennent le même jour
         * dans le même stade. La seconde s'affichait alors au calendrier
         * SANS bouton : visible, et inaccessible.
         *
         * `estCommandableMaintenant` applique exactement les mêmes règles,
         * événement par événement. Pour un lieu qui n'en ouvre qu'un, la
         * réponse est identique à l'ancienne.
         */
        /**
         * QUELS MATCHS SONT COMMANDABLES — et par quel chemin.
         *
         * `modeDeCommande` tranche : c'est la MÊME règle que le panier et
         * que l'application. Elle était écrite trois fois, et les trois ne
         * disaient pas la même chose — un lieu basculé sans lien utilisable
         * n'avait plus aucun bouton, ni Flaix ni Break Eat.
         */
        const mode = modeDeCommande(v, accessible, maintenant, reglage);
        const ouvrable =
          mode === 'flaix'
            ? (ev: { id: string }) =>
                accessible.some(
                  (e) => e.id === ev.id && estCommandableMaintenant(e, maintenant, reglage),
                )
            : mode === 'break-eat'
              ? // Repli : c'est l'événement ACTIF qui prend les commandes, et
                // il n'y en a qu'un.
                (ev: { id: string }) => ev.id === currentEvent?.id
              : // Passé à Flaix, mais la commande ouvre plus tard : rien
                // n'est commandable, et surtout pas par le parcours
                // Break Eat — le club ne tient plus ni carte ni prix.
                () => false;

        const distanceKm =
          position && v.latitude !== null && v.longitude !== null
            ? haversineKm(position.lat, position.lng, v.latitude, v.longitude)
            : null;
        return {
          id: v.id,
          name: v.name,
          address: v.address,
          latitude: v.latitude,
          longitude: v.longitude,
          // La photo du lieu d'abord ; le logo du club ensuite. L'app
          // cadre l'une en plein et centre l'autre : voir `carte-lieu`.
          photoUrl: v.photoUrl ?? null,
          imageUrl: v.organization?.logoUrl ?? null,
          primaryColor: v.organization?.primaryColor ?? null,
          flaixEnabled: v.flaixEnabled,
          flaixVenueId: v.flaixVenueId,
          /** L'adresse à ouvrir MAINTENANT, ou null si la commande est fermée. */
          flaixOrderUrl: fenetre.etat === 'ouvert' ? fenetre.url : null,
          /** Quand elle ouvrira, pour l'annoncer au lieu de dire « fermé ». */
          commandeOuvreA: fenetre.etat === 'bientot' ? fenetre.ouvreA.toISOString() : null,
          prochainEvenement: prochain
            ? { id: prochain.id, name: prochain.name, startAt: prochain.startAt.toISOString() }
            : null,
          /**
           * LA SAISON — les matchs à domicile de ce lieu, bornés à une saison.
           *
           * Sur les événements ACCESSIBLES, comme le lien : un calendrier ne
           * doit pas révéler qu'un événement réservé existe.
           */
          ...(options.saison
            ? {
          saison: saisonDuLieu(accessible, maintenant, ouvrable).map((s) => {
            // L'HEURE D'OUVERTURE DE CHAQUE MATCH (25/11/2026) : Flaix la
            // donne match par match. Sur un lieu en Flaix seulement — ailleurs,
            // c'est le club qui ouvre à la main, et annoncer une heure
            // serait une promesse inventée.
            const source = accessible.find((e) => e.id === s.id);
            // POURQUOI PAS DE COMMANDE (28/11/2026) : « Click & Collect
            // indisponible » coché, ou commande fermée dans Flaix. L'app le dit
            // au lieu d'annoncer une heure d'ouverture qui ne viendra pas.
            const indisponible = source && !s.passe ? motifIndisponible(source) : null;
            const ev = v.flaixEnabled && !s.passe && !indisponible ? source : undefined;
            return {
              ...s,
              commandeOuvreA: ev ? heureDOuverture(ev, reglage).toISOString() : null,
              indisponible,
            };
          }),
              }
            : {}),
          /**
           * L'HEURE à laquelle la commande ouvre, le jour du match (« 08:00 »).
           *
           * Brute, et non une date : c'est un réglage du LIEU, valable pour
           * tous ses matchs. L'app écrit « la commande ouvre à 8 h », ce qui
           * reste vrai pour un match dans trois mois — là où une date calculée
           * pour le prochain match serait fausse dès le suivant.
           *
           * À ne pas confondre avec les CRÉNEAUX DE RETRAIT, qui se règlent
           * dans Flaix. Ce qui ouvre ici, c'est la possibilité de commander —
           * jamais la buvette, que Break Eat ne modélise pas.
           */
          heureOuvertureCommande: v.ordersOpenAt,
          buvettePlanUrl: v.buvettePlanUrl,
          currentEventId: currentEvent?.id ?? null,
          distanceKm: distanceKm === null ? null : Math.round(distanceKm * 10) / 10,
        };
      })
      .filter((v): v is NonNullable<typeof v> => v !== null);

    // ── L'IDENTITÉ DU CLIENT DANS LE LIEN FLAIX ──────────────────────
    //
    // Le club colle un lien qui porte des étiquettes (`[#firstname]`…),
    // héritées de son ancien back-office. Elles doivent être remplacées AVANT
    // que l'app n'ouvre la page : c'est ce qui évite au client de se
    // reconnecter chez Flaix. Voir `common/helpers/personnaliser-lien.ts`.
    //
    // On ne va chercher l'identité QUE si un lien l'attend : la grande
    // majorité des recherches n'en a aucun besoin, et c'est une requête de
    // moins sur chaque frappe au clavier.
    // LE LIEN COMPLÉTÉ (28/11/2026) : topbar=0 et les étiquettes qui manquent,
    // ajoutés ici aussi — les liens enregistrés avant cette date sont ainsi
    // couverts sans migration. Voir `common/helpers/completer-lien-flaix.ts`.
    for (const v of result) {
      if (v.flaixOrderUrl) v.flaixOrderUrl = completerLienFlaix(v.flaixOrderUrl);
    }
    // LA LISTE PARTAGÉE (01/12/2026) : l'adresse NUE, comme pour un visiteur
    // anonyme — rien de personnel dans une réponse servie à tout un stade.
    if (options.personnaliser === false) {
      for (const v of result) {
        if (v.flaixOrderUrl) v.flaixOrderUrl = personnaliserLien(v.flaixOrderUrl, null);
      }
    }
    const aPersonnaliser = options.personnaliser !== false && result.some(
      (v) => v.flaixOrderUrl && porteDesEtiquettes(v.flaixOrderUrl),
    );
    if (aPersonnaliser) {
      const client = user?.sub
        ? await this.prisma.user.findUnique({
            where: { id: user.sub },
            select: {
              firstName: true,
              lastName: true,
              email: true,
              phone: true,
              displayName: true,
            },
          })
        : null;
      for (const v of result) {
        if (v.flaixOrderUrl) v.flaixOrderUrl = personnaliserLien(v.flaixOrderUrl, client);
      }
    }

    return result;
  }

  /**
   * OÙ COMMANDER POUR **CE** MATCH-LÀ.
   *
   * La liste des lieux ne porte aucune adresse de commande, et ce n'est pas
   * un oubli : ces adresses sont PERSONNALISÉES — le nom et le téléphone du
   * client y sont glissés pour qu'il n'ait pas à se reconnecter chez Flaix.
   * En mettre une par match ferait partir autant de copies de son identité
   * qu'il y a de rencontres affichées, à chaque ouverture de l'écran.
   *
   * L'application demande donc la destination AU MOMENT OÙ le supporter
   * appuie, pour le match qu'il a choisi. Une seule adresse, une seule fois.
   *
   * ── ET LA DESTINATION EST VÉRIFIÉE ICI ───────────────────────────────
   *
   * C'est le serveur qui décide, pas l'écran. Il refuse un match d'un autre
   * lieu, un match auquel l'appelant n'a pas accès, et un match dont la
   * commande n'est pas ouverte à cette seconde — même si l'application
   * croyait le contraire parce qu'elle affiche un écran d'il y a dix
   * minutes.
   *
   * 404 et non 403 sur un événement interdit : répondre « interdit »
   * confirmerait son existence à qui essaie des identifiants.
   */
  @Header('Cache-Control', 'no-store')
  @Get(':id/evenements/:eventId/commande')
  async destinationDeCommande(
    @Param('id') venueId: string,
    @Param('eventId') eventId: string,
    @CurrentUser() user?: JwtPayload,
  ): Promise<{ url: string; attendIdentite: boolean }> {
    const lieu = await this.prisma.venue.findFirst({
      where: { id: venueId, status: VenueStatus.ACTIVE, ...CLUB_EN_SERVICE },
      select: { ordersOpenAt: true, timezone: true, flaixEnabled: true },
    });
    if (!lieu) throw new NotFoundException('Lieu introuvable.');

    const evenement = await this.prisma.event.findFirst({
      // `venueId` dans la condition, et pas seulement l'identifiant : sans
      // lui, le match d'un AUTRE lieu passerait, et le supporter partirait
      // commander ailleurs.
      where: { id: eventId, venueId },
      select: {
        id: true,
        name: true,
        startAt: true,
        endAt: true,
        status: true,
        visibility: true,
        isPermanentContainer: true,
        flaixOrderUrl: true,
        // L'heure d'ouverture donnée par Flaix pour CET événement (25/11/2026).
        ordersOpenAt: true,
        clickCollectIndisponible: true,
        flaixCommandeFermeeLe: true,
      },
    });
    if (!evenement) throw new NotFoundException('Événement introuvable.');

    // Un événement RÉSERVÉ ne se laisse pas ouvrir en le nommant.
    if (evenement.visibility !== EventVisibility.PUBLIC) {
      const autorise = user?.sub
        ? await this.prisma.groupMember.count({
            where: { userId: user.sub, group: { events: { some: { eventId } } } },
          })
        : 0;
      if (autorise === 0) throw new NotFoundException('Événement introuvable.');
    }

    if (!lieu.flaixEnabled) {
      throw new NotFoundException('Ce lieu ne passe pas par Flaix.');
    }

    const ouvert = estCommandableMaintenant(evenement, new Date(), {
      heure: lieu.ordersOpenAt,
      timezone: lieu.timezone ?? 'Europe/Paris',
    });
    if (!ouvert || !evenement.flaixOrderUrl) {
      // 409 et non 404 : le match existe, c'est son moment qui ne convient
      // pas. L'app peut le dire au supporter au lieu de le laisser croire
      // que la rencontre a disparu.
      throw new ConflictException('La commande de ce match n’est pas ouverte.');
    }

    /**
     * PAS DE COMMANDE SANS COMPTE (Rémi, 18/12/2026).
     *
     * Le 16/12, une cliente a payé trois fois la même commande chez Flaix :
     * les deux premières sont parties SANS e-mail, l'app ne les a jamais
     * vues, et la cliente, sans confirmation, a recommencé. BreakEat ne
     * retrouve une commande Flaix que par l'e-mail du compte, glissé dans le
     * lien : un visiteur sans session commandait donc à l'aveugle, sans
     * « Mes commandes » ni Live Activity. L'app demande désormais la
     * connexion avant d'ouvrir la page ; le serveur le vérifie aussi.
     */
    if (!user?.sub) {
      throw new UnauthorizedException(MESSAGE_CONNEXION_POUR_COMMANDER);
    }

    /**
     * L'ADRESSE ATTEND-ELLE UNE IDENTITÉ ?
     *
     * Lu sur le lien BRUT, avant toute substitution — après, les étiquettes
     * ont disparu et la question n'a plus de réponse.
     *
     * L'application s'en sert pour demander ses coordonnées au client AVANT
     * de l'envoyer chez Flaix, plutôt que de le laisser les ressaisir
     * là-bas. Elle ne peut plus le deviner elle-même : c'est désormais le
     * serveur qui remplit le lien.
     */
    // Complété d'abord (28/11/2026) : topbar=0 et les étiquettes qui manquent.
    const lienComplet = completerLienFlaix(evenement.flaixOrderUrl);
    const attendIdentite = porteDesEtiquettes(lienComplet);

    /**
     * ON NE REND JAMAIS UNE ADRESSE QUI PORTE ENCORE SES ÉTIQUETTES.
     *
     * La substitution ne se faisait que pour un client CONNECTÉ. Un visiteur
     * sans session recevait donc le lien BRUT — `phone=[#Votre portable]` — et
     * l'application l'ouvrait quand même : Flaix écrivait ce texte dans son
     * formulaire, et le `#` d'une étiquette ouvrant un FRAGMENT d'URL, tout ce
     * qui suivait la première ne lui arrivait même pas. Le bouton est
     * accessible depuis l'écran public : le cas n'était pas théorique.
     *
     * `personnaliserLien` sait déjà quoi faire d'un client absent : il RETIRE
     * les paramètres qu'il ne peut pas remplir, et rend l'adresse nue. Son
     * propre commentaire le dit — « le client non connecté obtient donc
     * l'adresse nue : Flaix lui demandera ses coordonnées, ce qui est le repli
     * correct ». Il suffisait de l'appeler.
     *
     * On l'appelle donc TOUJOURS, avec `null` quand il n'y a pas de session.
     * Cela couvre du même geste le client connecté dont le téléphone n'est pas
     * renseigné : l'étiquette disparaît au lieu de partir en clair.
     */
    let url = lienComplet;
    if (attendIdentite) {
      const client = user.sub
        ? await this.prisma.user.findUnique({
            where: { id: user.sub },
            select: {
              firstName: true,
              lastName: true,
              email: true,
              phone: true,
              displayName: true,
            },
          })
        : null;
      url = personnaliserLien(url, client);
      // « 0 commande lue » chez Flaix (03/12, 04/12) : ce journal dit si
      // l'adresse est bien partie, et laquelle (empreinte, jamais l'adresse) —
      // à comparer avec la ligne « Suivi demandé par l'app ».
      this.logger.log(
        `Lien de commande Flaix (${evenement.name}) : ${user?.sub ? 'client connecté' : 'SANS SESSION'}, e-mail ${
          mailDansLeLien(url) ? `transmis (${empreinteEmail(client?.email)})` : 'ABSENT du lien'
        } ; champs remplis : ${champsRemplisDuLien(url)}`,
      );
    } else {
      this.logger.warn(`Lien de commande Flaix (${evenement.name}) SANS étiquettes d'identité : Flaix demandera l'e-mail au client`);
    }

    // JAMAIS DE LIEN SANS E-MAIL (18/12/2026) : sans lui, la commande payée
    // chez Flaix ne remonterait pas dans l'app. Mieux vaut un refus clair
    // qu'un paiement que personne ne suit.
    if (!mailDansLeLien(url)) {
      this.logger.error(`Lien de commande Flaix (${evenement.name}) REFUSÉ : l'e-mail du compte n'a pas pu y être mis`);
      throw new UnauthorizedException(MESSAGE_CONNEXION_POUR_COMMANDER);
    }

    return { url, attendIdentite };
  }

  /**
   * UN LIEU, PAR SON IDENTIFIANT.
   *
   * Ce que la liste ne peut pas servir : un lieu FAVORI qu'on rouvre alors
   * qu'il est hors du rayon, ou qu'une recherche en cours a fait disparaître
   * de l'écran. Sans cette route, la tuile d'un favori ne menait nulle part —
   * on ne savait pas quoi ouvrir, faute de connaître l'état réel du lieu.
   *
   * Les mêmes règles s'appliquent : club suspendu, lieu privé masqué, lien du
   * moment. Elles ne sont pas réécrites ici, elles sont appelées — un lieu
   * qu'on refuse de lister ne doit pas se laisser lire en le nommant.
   *
   * 404 plutôt que 403 sur un lieu privé : répondre « interdit » confirmerait
   * son existence à qui essaie des identifiants.
   */
  @Header('Cache-Control', 'no-store')
  @Get(':id')
  async parId(
    @Param('id') id: string,
    @CurrentUser() user?: JwtPayload,
    @Query('lat') lat?: string,
    @Query('lng') lng?: string,
  ) {
    const userLat = parseCoord(lat);
    const userLng = parseCoord(lng);
    const acces = await this.accesPrives(user);
    const cle = [id, [...acces].sort().join(',')].join('|');
    const [lieu] = await this.cacheFiches.obtenir(cle, async () =>
      this.projeter(
        structuredClone(await this.lire({ id, status: VenueStatus.ACTIVE, ...CLUB_EN_SERVICE })),
        undefined,
        null,
        { saison: true, personnaliser: false, acces },
      ),
    );
    if (!lieu) throw new NotFoundException('Lieu introuvable.');
    return {
      ...lieu,
      distanceKm:
        userLat !== null && userLng !== null && lieu.latitude !== null && lieu.longitude !== null
          ? Math.round(haversineKm(userLat, userLng, lieu.latitude, lieu.longitude) * 10) / 10
          : null,
    };
  }
}

/** Parse une coordonnée décimale valide, sinon null. */
function parseCoord(raw?: string): number | null {
  if (raw === undefined) return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

function parsePositiveNumber(raw?: string): number | null {
  if (raw === undefined) return null;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : null;
}

/** Distance en kilomètres entre deux points (formule de Haversine). */
function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371; // rayon moyen de la Terre (km)
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
}
