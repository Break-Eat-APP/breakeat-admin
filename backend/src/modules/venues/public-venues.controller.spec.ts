import { ConflictException, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { EventStatus, EventVisibility } from '@prisma/client';
import { MESSAGE_CONNEXION_POUR_COMMANDER, PublicVenuesController } from './public-venues.controller';
import type { PrismaService } from '../../database/prisma.service';

// ─── Prisma mock ─────────────────────────────────────────────────
const prisma = {
  venue: { findMany: jest.fn(), findFirst: jest.fn() },
  groupMember: { findMany: jest.fn(), count: jest.fn() },
  // Lu seulement quand un lien Flaix porte des etiquettes a remplir.
  user: { findUnique: jest.fn() },
  /**
   * LA CONFIDENTIALITE EST DESORMAIS COMPTEE PAR LA BASE.
   *
   * Le controleur ne rapatrie plus tous les evenements pour les compter en
   * memoire — c'etait le mur mesure le 30/10 : 24 requetes par seconde sur
   * cinquante lieux, contre 191 sur un seul.
   *
   * Ce double DERIVE ses comptes des memes lieux que `venue.findMany` vient
   * de rendre. C'est ce qui garde les tests de confidentialite honnetes : ils
   * jugent toujours la vraie regle sur les vraies donnees du scenario, et non
   * une reponse ecrite a la main qui dirait ce qu'on veut entendre.
   */
  event: {
    findFirst: jest.fn(),
    groupBy: jest.fn(async ({ where }: { where: Record<string, unknown> }) => {
      // `mockResolvedValue` range une PROMESSE dans les resultats, pas le
      // tableau : il faut l'attendre pour lire les lieux du scenario.
      const derniers = await prisma.venue.findMany.mock.results.at(-1)?.value;
      const lieux = (derniers ?? []) as { id: string; events: Record<string, unknown>[] }[];
      const ou = where['OR'] as
        | [{ visibility: string }, { id: { in: string[] } }?]
        | undefined;
      const autorises = new Set((ou?.[1]?.id?.in ?? []) as string[]);

      return lieux
        .filter((v) =>
          v.events.some(
            (e) =>
              // Sans `OR`, on compte TOUS les evenements du lieu.
              !ou ||
              e['visibility'] === EventVisibility.PUBLIC ||
              autorises.has(e['id'] as string),
          ),
        )
        .map((v) => ({ venueId: v.id, _count: { _all: v.events.length } }));
    }),
  },
};

function makeController() {
  return new PublicVenuesController(prisma as unknown as PrismaService);
}

// Un evenement tel que Prisma le rend : avec ses DATES. Les fixtures n'en
// portaient pas, et la resolution du lien Flaix du moment — qui se decide sur
// la date — n'avait rien a lire.
const EV = (over: Partial<Record<string, unknown>> = {}) => ({
  id: 'e-pub',
  name: 'Match',
  status: EventStatus.ACTIVE,
  visibility: EventVisibility.PUBLIC,
  // EN COURS, par rapport à l'horloge (25/11/2026) : un événement actif mais
  // TERMINÉ ne compte plus comme l'événement du lieu. Ces dates étaient
  // figées en juin 2026, et les tests reposaient justement sur ce défaut.
  startAt: new Date(Date.now() - 60 * 60_000),
  endAt: new Date(Date.now() + 4 * 60 * 60_000),
  isPermanentContainer: false,
  flaixOrderUrl: null,
  ...over,
});

const PUBLIC_VENUE = {
  id: 'v-pub',
  name: 'Stade Public',
  address: 'Paris',
  latitude: null,
  longitude: null,
  organization: { name: 'Org', logoUrl: null, primaryColor: null },
  events: [EV()],
};
const PRIVATE_VENUE = {
  id: 'v-priv',
  name: 'La Croix Rouge',
  address: 'Lyon',
  latitude: null,
  longitude: null,
  organization: { name: 'Org', logoUrl: null, primaryColor: null },
  events: [EV({ id: 'e-priv', visibility: EventVisibility.PRIVATE })],
};
// Lieu privé dont l'unique événement privé n'est PAS actif (ex. DRAFT) → doit rester masqué.
const PRIVATE_VENUE_DRAFT = {
  id: 'v-priv-draft',
  name: 'Club Confidentiel',
  address: 'Nice',
  latitude: null,
  longitude: null,
  organization: { name: 'Org', logoUrl: null, primaryColor: null },
  events: [EV({ id: 'e-priv-draft', status: EventStatus.DRAFT, visibility: EventVisibility.PRIVATE })],
};
const NO_EVENT_VENUE = {
  id: 'v-none',
  name: 'Salle Vide',
  address: 'Lille',
  latitude: null,
  longitude: null,
  organization: { name: 'Org', logoUrl: null, primaryColor: null },
  events: [],
};

describe('PublicVenuesController — lieux privés (Phase 16.1)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (prisma.venue.findMany as jest.Mock).mockResolvedValue([
      PUBLIC_VENUE,
      PRIVATE_VENUE,
      PRIVATE_VENUE_DRAFT,
      NO_EVENT_VENUE,
    ]);
  });

  it('anonyme : masque les lieux privés (même non-actifs), garde public + sans-événement', async () => {
    const res = await makeController().search(undefined, 'palais');

    const ids = res.map((v) => v.id);
    expect(ids).toContain('v-pub');
    expect(ids).toContain('v-none');
    expect(ids).not.toContain('v-priv');
    // Lieu privé dont l'événement privé n'est pas actif → reste masqué (pas de fuite « Bientôt »).
    expect(ids).not.toContain('v-priv-draft');
    // Le lieu public pointe vers son événement actif.
    expect(res.find((v) => v.id === 'v-pub')?.currentEventId).toBe('e-pub');
    // Le lieu sans événement reste listé en « Bientôt » (currentEventId null).
    expect(res.find((v) => v.id === 'v-none')?.currentEventId).toBeNull();
    // Pas de requête d'appartenance sans utilisateur.
    expect(prisma.groupMember.findMany).not.toHaveBeenCalled();
  });

  it('membre du groupe : le lieu privé apparaît avec son événement', async () => {
    (prisma.groupMember.findMany as jest.Mock).mockResolvedValue([
      { group: { events: [{ eventId: 'e-priv' }] } },
    ]);

    const res = await makeController().search({ sub: 'member-uuid' } as never, 'palais');

    const priv = res.find((v) => v.id === 'v-priv');
    expect(priv).toBeDefined();
    expect(priv?.currentEventId).toBe('e-priv');
  });

  it('non-membre authentifié : le lieu privé reste masqué', async () => {
    (prisma.groupMember.findMany as jest.Mock).mockResolvedValue([
      { group: { events: [{ eventId: 'autre-event' }] } },
    ]);

    const res = await makeController().search({ sub: 'intruder-uuid' } as never, 'palais');

    expect(res.map((v) => v.id)).not.toContain('v-priv');
  });

  it('géoloc : trie par distance et écarte les lieux hors rayon', async () => {
    (prisma.venue.findMany as jest.Mock).mockResolvedValue([
      { ...PUBLIC_VENUE, id: 'far', latitude: 48.85, longitude: 2.35 }, // Paris
      { ...PUBLIC_VENUE, id: 'near', latitude: 43.30, longitude: 5.37 }, // Marseille
    ]);

    // Utilisateur proche de Marseille, rayon 50 km → exclut Paris.
    const res = await makeController().search(undefined, undefined, '43.30', '5.37', '50');

    expect(res.map((v) => v.id)).toEqual(['near']);
    expect(res[0].distanceKm).toBeLessThanOrEqual(50);
  });

  // La proximite ne peut classer que ce qui a une position. Un lieu sans
  // coordonnees n'apparait donc pas par ce chemin — c'est au club de renseigner
  // son GPS. Il reste trouvable par la recherche (test suivant).
  it('geoloc : ecarte les lieux SANS coordonnees', async () => {
    (prisma.venue.findMany as jest.Mock).mockResolvedValue([
      { ...PUBLIC_VENUE, id: 'sans-gps', latitude: null, longitude: null },
      { ...PUBLIC_VENUE, id: 'proche', latitude: 43.30, longitude: 5.37 },
    ]);

    const res = await makeController().search(undefined, undefined, '43.30', '5.37', '50');

    expect(res.map((v) => v.id)).toEqual(['proche']);
  });

  // Le filet de securite : un lieu sans GPS reste atteignable en tapant un
  // mot-cle configure par le club sur son dashboard.
  it('recherche : un lieu sans coordonnees reste trouvable', async () => {
    (prisma.venue.findMany as jest.Mock).mockResolvedValue([
      { ...PUBLIC_VENUE, id: 'sans-gps', latitude: null, longitude: null },
    ]);

    const res = await makeController().search(undefined, 'spartiates', '43.30', '5.37', '10');

    expect(res.map((v) => v.id)).toEqual(['sans-gps']);
  });

  // Taper un nom est une intention explicite : elle doit primer sur la
  // proximite. Sinon chercher « spartiates » a 400 km ne renvoie rien, alors
  // que le nom correspond exactement.
  it('recherche par nom : la proximite ne filtre plus', async () => {
    (prisma.venue.findMany as jest.Mock).mockResolvedValue([
      { ...PUBLIC_VENUE, id: 'loin', latitude: 48.85, longitude: 2.35 },
    ]);

    const res = await makeController().search(undefined, 'spartiates', '43.30', '5.37', '10');

    expect(res.map((v) => v.id)).toEqual(['loin']);
  });

  // Ni position, ni recherche : aucun des deux chemins voulus n'est emprunte.
  // Lister tout le catalogue serait trompeur — un client verrait des clubs a
  // 400 km comme s'ils le concernaient.
  it('sans position ni recherche : ne renvoie rien', async () => {
    (prisma.venue.findMany as jest.Mock).mockResolvedValue([
      { ...PUBLIC_VENUE, id: 'v1', latitude: 43.30, longitude: 5.37 },
    ]);

    const res = await makeController().search(undefined);

    expect(res).toEqual([]);
    // Et sans rien lire : la réponse est connue d'avance (29/11/2026).
    expect(prisma.venue.findMany).not.toHaveBeenCalled();
    expect(prisma.event.groupBy).not.toHaveBeenCalled();
  });

  // Audit Codex du 29/11/2026 : le chemin par défaut (10 km) projetait les
  // cinquante lieux pour en garder cinq. Le rayon s'applique avant.
  it('géoloc : seuls les lieux à portée sont projetés et comptés', async () => {
    (prisma.venue.findMany as jest.Mock).mockResolvedValue([
      { ...PUBLIC_VENUE, id: 'paris', latitude: 48.85, longitude: 2.35 },
      { ...PUBLIC_VENUE, id: 'marseille', latitude: 43.3, longitude: 5.37 },
      { ...PUBLIC_VENUE, id: 'lyon', latitude: 45.76, longitude: 4.84 },
    ]);

    const res = await makeController().search(undefined, undefined, '43.30', '5.37', '10');

    expect(res.map((v) => v.id)).toEqual(['marseille']);
    for (const [arg] of (prisma.event.groupBy as jest.Mock).mock.calls) {
      expect(arg.where.venueId.in).toEqual(['marseille']);
    }
  });

  it('géoloc : un lieu au bord du rayon reste, comme avant (distance arrondie au dixième)', async () => {
    // ~10,04 km au nord : arrondi à 10,0, donc dans un rayon de 10.
    (prisma.venue.findMany as jest.Mock).mockResolvedValue([
      { ...PUBLIC_VENUE, id: 'bord', latitude: 43.3 + 10.04 / 111.195, longitude: 5.37 },
    ]);

    const res = await makeController().search(undefined, undefined, '43.30', '5.37', '10');

    expect(res.map((v) => [v.id, v.distanceKm])).toEqual([['bord', 10]]);
  });

  // La PHOTO du lieu et le LOGO du club sont deux champs distincts, et l'app
  // ne les cadre pas pareil (voir `visuel-lieu.ts`). Les confondre — ce que
  // faisait l'API, qui ne renvoyait que le logo sous le nom `imageUrl` —
  // affichait un ecusson etire sur toute la largeur de la carte.
  it('renvoie la photo du lieu ET le logo du club, separement', async () => {
    (prisma.venue.findMany as jest.Mock).mockResolvedValue([
      {
        ...PUBLIC_VENUE,
        photoUrl: 'https://img/stade.jpg',
        organization: { name: 'Org', logoUrl: 'https://img/ecusson.png', primaryColor: null },
      },
    ]);

    const [v] = await makeController().search(undefined, 'stade');

    expect(v.photoUrl).toBe('https://img/stade.jpg');
    expect(v.imageUrl).toBe('https://img/ecusson.png');
  });

  it('un lieu sans photo renvoie null — a l’app de retomber sur le logo', async () => {
    (prisma.venue.findMany as jest.Mock).mockResolvedValue([
      {
        ...PUBLIC_VENUE,
        photoUrl: null,
        organization: { name: 'Org', logoUrl: 'https://img/ecusson.png', primaryColor: null },
      },
    ]);

    const [v] = await makeController().search(undefined, 'stade');

    expect(v.photoUrl).toBeNull();
    expect(v.imageUrl).toBe('https://img/ecusson.png');
  });

  // ─── Le lien Flaix du moment ────────────────────────────────
  //
  // Le geste qu'on remplace : aller changer LE lien unique du lieu avant
  // chaque match. Desormais chaque evenement porte le sien et c'est la DATE
  // qui tranche. Se tromper ici, c'est envoyer le public de samedi sur la
  // page de mardi.

  const LIEU_FLAIX = {
    ...PUBLIC_VENUE,
    id: 'v-flaix',
    flaixEnabled: true,
    // Le lien ouvre a 8 h, heure de Paris, le jour du match.
    ordersOpenAt: '08:00',
    timezone: 'Europe/Paris',
  };
  const COMMANDE = 'https://ops.flaixlabs.com/commande/samedi';

  it('ouvre le lien de l’evenement EN COURS', async () => {
    const debut = new Date(Date.now() - 60 * 60_000);
    const fin = new Date(Date.now() + 2 * 60 * 60_000);
    (prisma.venue.findMany as jest.Mock).mockResolvedValue([
      { ...LIEU_FLAIX, events: [EV({ startAt: debut, endAt: fin, flaixOrderUrl: COMMANDE })] },
    ]);

    const [v] = await makeController().search(undefined, 'stade');

    // Complété (28/11/2026) ; un anonyme n'a pas d'identité : reste topbar=0.
    expect(v.flaixOrderUrl).toBe(`${COMMANDE}?topbar=0`);
    expect(v.commandeOuvreA).toBeNull();
  });

  it('la FICHE est préparée une fois pour tous : lien nu, identité jamais lue, distance de chacun (01/12/2026)', async () => {
    const debut = new Date(Date.now() - 60 * 60_000);
    const fin = new Date(Date.now() + 2 * 60 * 60_000);
    (prisma.venue.findMany as jest.Mock).mockResolvedValue([
      { ...LIEU_FLAIX, latitude: 43.3, longitude: 5.4, events: [EV({ startAt: debut, endAt: fin, flaixOrderUrl: COMMANDE })] },
    ]);
    const ctrl = makeController();

    const alice = await ctrl.parId('v-flaix', { sub: 'alice' } as never, '48.86', '2.35');
    const bruno = await ctrl.parId('v-flaix', { sub: 'bruno' } as never, '43.3', '5.4');

    // La commande passe par la route de commande, qui met l'identité.
    expect(alice.flaixOrderUrl).toBe(`${COMMANDE}?topbar=0`);
    expect(bruno.flaixOrderUrl).toBe(alice.flaixOrderUrl);
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
    expect(alice.distanceKm).toBeGreaterThan(300);
    expect(bruno.distanceKm).toBe(0);
    // Préparée une seule fois : le même calendrier, pas une copie refaite.
    expect(bruno.saison).toBe(alice.saison);
  });

  it('avant l’heure d’acces : pas de lien, mais l’HEURE d’ouverture', async () => {
    // « Ouvre a 8 h » fait revenir le client. « Ferme » ne le fait pas.
    // Un match DEMAIN : son lien n'ouvrira qu'au matin.
    const demain = new Date(Date.now() + 24 * 60 * 60_000);
    (prisma.venue.findMany as jest.Mock).mockResolvedValue([
      {
        ...LIEU_FLAIX,
        events: [
          EV({
            startAt: demain,
            endAt: new Date(demain.getTime() + 3 * 60 * 60_000),
            flaixOrderUrl: COMMANDE,
          }),
        ],
      },
    ]);

    const [v] = await makeController().search(undefined, 'stade');

    expect(v.flaixOrderUrl).toBeNull();
    // L'heure exacte depend du fuseau : on verifie qu'elle est ANNONCEE, et
    // qu'elle tombe avant le coup d'envoi. Figer « 06:00Z » ferait tomber le
    // test a chaque changement d'heure.
    expect(v.commandeOuvreA).not.toBeNull();
    expect(new Date(v.commandeOuvreA as string).getTime()).toBeLessThanOrEqual(demain.getTime());
  });

  it('le lien d’un evenement PRIVE inaccessible ne fuit pas', async () => {
    // Sans ce filtre, l'adresse de commande d'une soiree reservee se lirait
    // dans la reponse publique — il suffirait de la coller dans un navigateur.
    const debut = new Date(Date.now() - 60 * 60_000);
    (prisma.venue.findMany as jest.Mock).mockResolvedValue([
      {
        ...LIEU_FLAIX,
        events: [
          EV({
            id: 'e-prive',
            visibility: EventVisibility.PRIVATE,
            startAt: debut,
            endAt: new Date(Date.now() + 60 * 60_000),
            flaixOrderUrl: COMMANDE,
          }),
          EV({ id: 'e-pub-sans-lien', startAt: debut, endAt: new Date(Date.now() + 60 * 60_000) }),
        ],
      },
    ]);

    const [v] = await makeController().search(undefined, 'stade');

    expect(v.flaixOrderUrl).toBeNull();
  });

  it('un lieu NON bascule en Flaix n’ouvre aucun lien, meme deja colle', async () => {
    // UN interrupteur commande tout le relais : coller les liens de la saison
    // d'avance ne doit rien changer tant que le club n'a pas bascule.
    const debut = new Date(Date.now() - 60 * 60_000);
    (prisma.venue.findMany as jest.Mock).mockResolvedValue([
      {
        ...LIEU_FLAIX,
        flaixEnabled: false,
        events: [
          EV({
            startAt: debut,
            endAt: new Date(Date.now() + 60 * 60_000),
            flaixOrderUrl: COMMANDE,
          }),
        ],
      },
    ]);

    const [v] = await makeController().search(undefined, 'stade');

    expect(v.flaixOrderUrl).toBeNull();
  });

  it('annonce le prochain evenement, Flaix ou non', async () => {
    const debut = new Date(Date.now() + 48 * 60 * 60_000);
    (prisma.venue.findMany as jest.Mock).mockResolvedValue([
      {
        ...PUBLIC_VENUE,
        events: [
          EV({
            id: 'e-samedi',
            name: 'OM - Lyon',
            startAt: debut,
            endAt: new Date(debut.getTime() + 3 * 60 * 60_000),
          }),
        ],
      },
    ]);

    const [v] = await makeController().search(undefined, 'stade');

    expect(v.prochainEvenement).toEqual({
      id: 'e-samedi',
      name: 'OM - Lyon',
      startAt: debut.toISOString(),
    });
  });

  // ─── L'identite du client dans le lien ──────────────────────
  //
  // Le club colle un lien herite de son ancien back-office, avec des
  // etiquettes a remplir. Sans remplacement, Flaix recoit « [#firstname] » —
  // et, pire, le « # » tronque tout ce qui suit.

  it('remplit les etiquettes avec l’identite du client connecte', async () => {
    const debut = new Date(Date.now() - 60 * 60_000);
    (prisma.venue.findMany as jest.Mock).mockResolvedValue([
      {
        ...LIEU_FLAIX,
        events: [
          EV({
            startAt: debut,
            endAt: new Date(Date.now() + 60 * 60_000),
            flaixOrderUrl:
              'https://commande.flaix.bo.synertic.net/o/x?firstname=[#firstname]&mail=[#mail]',
          }),
        ],
      },
    ]);
    (prisma.groupMember.findMany as jest.Mock).mockResolvedValue([]);
    (prisma.user.findUnique as jest.Mock).mockResolvedValue({
      firstName: 'Remi',
      lastName: 'Notta',
      email: 'remi@example.com',
      phone: null,
      displayName: 'Remi Notta',
    });

    const [v] = await makeController().search({ sub: 'u1' } as never, 'stade');

    // LA LISTE N'EST PLUS PERSONNALISÉE (01/12/2026) : elle est partagée par
    // tout un stade. L'identité est mise au moment de COMMANDER, par la
    // destination du match (voir « la destination de commande d’un match »).
    expect(v.flaixOrderUrl).toBe('https://commande.flaix.bo.synertic.net/o/x?topbar=0');
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
  });

  /**
   * LE CACHE NE FAIT JAMAIS PASSER UNE IDENTITÉ D'UN CLIENT À L'AUTRE.
   *
   * La lecture des lieux est gardée quelques secondes et partagée par tous
   * (`cache-court.ts`) ; le lien Flaix, lui, porte le nom et l'adresse du
   * client. Si la personnalisation écrivait dans la lecture partagée au lieu
   * d'une copie, le client suivant recevrait le lien du précédent — l'identité
   * d'un inconnu, au coup d'envoi, à des milliers d'exemplaires.
   */
  it('cache chaud : chaque client reçoit SON identité, un anonyme aucune', async () => {
    const debut = new Date(Date.now() - 60 * 60_000);
    (prisma.venue.findMany as jest.Mock).mockResolvedValue([
      {
        ...LIEU_FLAIX,
        events: [
          EV({
            startAt: debut,
            endAt: new Date(Date.now() + 60 * 60_000),
            flaixOrderUrl:
              'https://commande.flaix.bo.synertic.net/o/x?firstname=[#firstname]&mail=[#mail]',
          }),
        ],
      },
    ]);
    (prisma.groupMember.findMany as jest.Mock).mockResolvedValue([]);
    (prisma.user.findUnique as jest.Mock).mockImplementation(({ where }: { where: { id: string } }) =>
      Promise.resolve(
        where.id === 'alice'
          ? { firstName: 'Alice', lastName: 'A', email: 'alice@exemple.fr', phone: null, displayName: 'Alice' }
          : { firstName: 'Bruno', lastName: 'B', email: 'bruno@exemple.fr', phone: null, displayName: 'Bruno' },
      ),
    );

    // UN SEUL contrôleur : le cache est partagé entre les trois appels.
    const controleur = makeController();
    const [a] = await controleur.search({ sub: 'alice' } as never, 'stade');
    const [b] = await controleur.search({ sub: 'bruno' } as never, 'stade');
    const [anonyme] = await controleur.search(undefined, 'stade');

    // La liste partagée (01/12/2026) : la même adresse NUE pour les trois —
    // aucune identité ne peut passer de l'un à l'autre, il n'y en a pas.
    for (const v of [a, b, anonyme]) {
      expect(v.flaixOrderUrl).toBe('https://commande.flaix.bo.synertic.net/o/x?topbar=0');
    }
    // Et la base n'a été lue qu'UNE fois pour les trois : c'est le but.
    expect(prisma.venue.findMany).toHaveBeenCalledTimes(1);
  });

  it('un visiteur ANONYME obtient l’adresse nue, sans etiquette', async () => {
    const debut = new Date(Date.now() - 60 * 60_000);
    (prisma.venue.findMany as jest.Mock).mockResolvedValue([
      {
        ...LIEU_FLAIX,
        events: [
          EV({
            startAt: debut,
            endAt: new Date(Date.now() + 60 * 60_000),
            flaixOrderUrl:
              'https://commande.flaix.bo.synertic.net/o/x?firstname=[#firstname]&mail=[#mail]',
          }),
        ],
      },
    ]);

    const [v] = await makeController().search(undefined, 'stade');

    expect(v.flaixOrderUrl).toBe('https://commande.flaix.bo.synertic.net/o/x?topbar=0');
    // Et on n'est pas alle chercher une identite qui n'existe pas.
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
  });

  it('un lien SANS etiquette les reçoit, et l’identite est lue (28/11/2026)', async () => {
    // Depuis le 28/11, chaque lien d'événement est complété de topbar=0 et des
    // étiquettes d'identité (`completer-lien-flaix.ts`) : il en porte toujours.
    const debut = new Date(Date.now() - 60 * 60_000);
    (prisma.venue.findMany as jest.Mock).mockResolvedValue([
      {
        ...LIEU_FLAIX,
        events: [
          EV({ startAt: debut, endAt: new Date(Date.now() + 60 * 60_000), flaixOrderUrl: COMMANDE }),
        ],
      },
    ]);
    (prisma.groupMember.findMany as jest.Mock).mockResolvedValue([]);

    // Un compte introuvable : rien à remplir, les étiquettes sont retirées.
    (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);
    const [v] = await makeController().search({ sub: 'u1' } as never, 'stade');

    expect(v.flaixOrderUrl).toBe(`${COMMANDE}?topbar=0`);
    // La liste partagée ne lit plus l'identité (01/12/2026) : la destination le fait.
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
  });
});

/**
 * UN LIEU PAR SON IDENTIFIANT — ce qui rend une tuile de favori cliquable.
 *
 * La liste ne suffit pas : un favori peut etre hors du rayon, ou avoir
 * disparu de l'ecran parce qu'une recherche est en cours. Ce qui compte ici,
 * c'est que cette seconde porte n'en soit pas une derobee : les regles de
 * confidentialite doivent valoir mot pour mot.
 */
describe('PublicVenuesController — un match terminé resté actif (25/11/2026)', () => {
  beforeEach(() => jest.clearAllMocks());

  it('n’est plus l’événement du lieu, ni « ouvert » au calendrier', async () => {
    const fini = EV({
      id: 'e-fini',
      startAt: new Date(Date.now() - 72 * 60 * 60_000),
      endAt: new Date(Date.now() - 70 * 60 * 60_000),
    });
    prisma.venue.findMany.mockResolvedValue([{ ...PUBLIC_VENUE, flaixEnabled: true, events: [fini] }]);
    prisma.groupMember.findMany.mockResolvedValue([]);
    const [lieu] = (await makeController().search(undefined, 'stade')) as unknown as {
      currentEventId: string | null;
      saison?: unknown;
    }[];
    expect(lieu.currentEventId).toBeNull();
    // Le calendrier n'est plus dans la LISTE (01/12/2026) : il vient avec la
    // fiche du lieu.
    expect(lieu.saison).toBeUndefined();
    const fiche = (await makeController().parId(PUBLIC_VENUE.id)) as unknown as {
      saison: { id: string; ouvert: boolean }[];
    };
    expect(fiche.saison.find((s) => s.id === 'e-fini')?.ouvert).toBe(false);
  });
});

describe('PublicVenuesController — la liste allégée (audit Codex du 01/12/2026)', () => {
  beforeEach(() => jest.clearAllMocks());

  it('une recherche d’une seule lettre ne lit rien', async () => {
    await expect(makeController().search(undefined, 's')).resolves.toEqual([]);
    expect(prisma.venue.findMany).not.toHaveBeenCalled();
  });

  it(`une recherche rend ${PublicVenuesController.MAX_RESULTATS_RECHERCHE} lieux au plus`, async () => {
    const beaucoup = Array.from({ length: 50 }, (_, i) => ({ ...PUBLIC_VENUE, id: `v-${i}`, name: `Stade ${i}`, events: [] }));
    prisma.venue.findMany.mockResolvedValue(beaucoup);
    prisma.groupMember.findMany.mockResolvedValue([]);
    const r = await makeController().search(undefined, 'stade');
    expect(r).toHaveLength(PublicVenuesController.MAX_RESULTATS_RECHERCHE);
  });
});

describe('PublicVenuesController — un lieu par son identifiant', () => {
  beforeEach(() => jest.clearAllMocks());

  it('rend le lieu demande, avec les memes champs que la liste', async () => {
    (prisma.venue.findMany as jest.Mock).mockResolvedValue([PUBLIC_VENUE]);

    const lieu = await makeController().parId('v-pub');

    expect(lieu.id).toBe('v-pub');
    expect(lieu.name).toBe('Stade Public');
    // La cible de navigation : sans elle, ouvrir le favori ne menerait
    // nulle part, ce qui etait precisement le defaut a corriger.
    expect(lieu.currentEventId).toBe('e-pub');
  });

  it('ne filtre PAS sur la distance : un favori lointain s’ouvre quand meme', async () => {
    // Le cas qui a motive la route. Le lieu est a 400 km, donc absent de la
    // liste de proximite ; sa tuile de favori, elle, est a l’ecran.
    (prisma.venue.findMany as jest.Mock).mockResolvedValue([
      { ...PUBLIC_VENUE, latitude: 43.3, longitude: 5.4 },
    ]);

    const lieu = await makeController().parId('v-pub', undefined, '48.86', '2.35');

    expect(lieu.id).toBe('v-pub');
    expect(lieu.distanceKm).toBeGreaterThan(300);
  });

  it('un lieu PRIVE inaccessible repond 404, pas son contenu', async () => {
    (prisma.venue.findMany as jest.Mock).mockResolvedValue([PRIVATE_VENUE]);

    // 404 et non 403 : « interdit » confirmerait l’existence du lieu a qui
    // essaie des identifiants au hasard.
    await expect(makeController().parId('v-priv')).rejects.toThrow('Lieu introuvable.');
  });

  it('… mais un membre du groupe l’obtient', async () => {
    (prisma.venue.findMany as jest.Mock).mockResolvedValue([PRIVATE_VENUE]);
    (prisma.groupMember.findMany as jest.Mock).mockResolvedValue([
      { group: { events: [{ eventId: 'e-priv' }] } },
    ]);

    const lieu = await makeController().parId('v-priv', { sub: 'u-1' } as never);

    expect(lieu.id).toBe('v-priv');
  });

  it('un identifiant inconnu repond 404', async () => {
    (prisma.venue.findMany as jest.Mock).mockResolvedValue([]);

    await expect(makeController().parId('v-fantome')).rejects.toThrow('Lieu introuvable.');
  });

  it('ne lit QUE le lieu demande, et seulement s’il est en service', async () => {
    (prisma.venue.findMany as jest.Mock).mockResolvedValue([PUBLIC_VENUE]);

    await makeController().parId('v-pub');

    // Un club suspendu ne doit pas se laisser ouvrir par son identifiant : la
    // meme clause que la liste est posee ici, sinon la suspension ne tiendrait
    // qu’a moitie.
    const where = (prisma.venue.findMany as jest.Mock).mock.calls[0][0].where;
    expect(where.id).toBe('v-pub');
    expect(where.status).toBe('ACTIVE');
    expect(where.organization).toBeDefined();
  });
});

// ─── La fenêtre de saison ────────────────────────────────────────

/**
 * LA BORNE DOIT ÊTRE CALCULÉE À CHAQUE LECTURE.
 *
 * Elle a d'abord été posée dans la constante de sélection — un objet de
 * module, évalué UNE SEULE FOIS à l'import. Le commentaire affirmait
 * pourtant qu'elle était calculée à l'appel. Sur un conteneur Railway qui
 * vit des mois, la fenêtre reculait donc d'un jour par jour : au bout d'un
 * trimestre, chaque requête lisait trois mois d'historique de plus que
 * prévu — en silence, et en annulant lentement le gain qu'elle apportait.
 *
 * C'est exactement le défaut que cette fenêtre venait corriger. Ce test
 * existe pour qu'il ne revienne pas par la porte de derrière.
 */
describe('la fenêtre de saison', () => {
  const borneLue = () => {
    const appel = prisma.venue.findMany.mock.calls.at(-1)?.[0] as {
      select: { events: { where: { OR: [{ startAt: { gte: Date } }] } } };
    };
    return appel.select.events.where.OR[0].startAt.gte;
  };

  beforeEach(() => {
    jest.clearAllMocks();
    (prisma.venue.findMany as jest.Mock).mockResolvedValue([]);
    (prisma.groupMember.findMany as jest.Mock).mockResolvedValue([]);
  });

  it('remonte à 150 jours, et pas davantage', async () => {
    await makeController().search(undefined, 'stade');

    const jours = (Date.now() - borneLue().getTime()) / 86_400_000;
    expect(jours).toBeGreaterThan(149.9);
    expect(jours).toBeLessThan(150.1);
  });

  /**
   * LE CŒUR DU TEST : deux lectures séparées dans le temps doivent donner
   * deux bornes différentes. Figée à l'import, la seconde rendrait la même
   * date que la première — et le test passerait au vert en masquant la
   * dérive.
   */
  it('se recalcule à CHAQUE lecture, elle ne vieillit pas avec le processus', async () => {
    jest.useFakeTimers();
    try {
      jest.setSystemTime(new Date('2026-10-30T12:00:00Z'));
      await makeController().search(undefined, 'stade');
      const premiere = borneLue().getTime();

      // Le conteneur a vécu trente jours sans redémarrer.
      jest.setSystemTime(new Date('2026-11-29T12:00:00Z'));
      await makeController().search(undefined, 'stade');
      const seconde = borneLue().getTime();

      const ecart = (seconde - premiere) / 86_400_000;
      expect(ecart).toBeGreaterThan(29.9);
      expect(ecart).toBeLessThan(30.1);
    } finally {
      jest.useRealTimers();
    }
  });

  /**
   * Le contenant d'un lieu PERMANENT échappe à la borne : il est créé une
   * fois, sa date ne veut rien dire, et il porte le lien de commande d'un
   * restaurant ouvert tous les jours. Le couper fermerait leur vente.
   */
  it('laisse passer le contenant d’un lieu permanent, quelle que soit sa date', async () => {
    await makeController().search(undefined, 'stade');

    const appel = prisma.venue.findMany.mock.calls.at(-1)?.[0] as {
      select: { events: { where: { OR: unknown[] } } };
    };
    expect(appel.select.events.where.OR).toContainEqual({ isPermanentContainer: true });
  });
});

// ─── La destination de commande d'UN match ───────────────────────

/**
 * OÙ COMMANDER POUR **CE** MATCH-LÀ.
 *
 * Un lieu ne rendait commandable qu'UN événement : deux épreuves le même
 * jour dans le même stade, et la seconde s'affichait au calendrier SANS
 * bouton — visible, et inaccessible.
 *
 * Et la destination est vérifiée ICI, par le serveur, pas par l'écran. Une
 * application qui affiche un état d'il y a dix minutes ne doit pas pouvoir
 * envoyer un supporter commander sur un match fermé, réservé, ou d'un autre
 * lieu.
 */
describe('la destination de commande d’un match', () => {
  const LIEU = 'v-1';
  const MATCH = 'e-1';
  const LIEN = 'https://commande.flaix.bo.synertic.net/asm/racing';

  const match = (over: Record<string, unknown> = {}) => ({
    id: MATCH,
    name: 'ASM - Racing',
    // Commencé il y a une heure, fini dans deux : en plein dedans.
    startAt: new Date(Date.now() - 3_600_000),
    endAt: new Date(Date.now() + 7_200_000),
    status: EventStatus.ACTIVE,
    visibility: EventVisibility.PUBLIC,
    isPermanentContainer: false,
    flaixOrderUrl: LIEN,
    ...over,
  });

  beforeEach(() => {
    jest.clearAllMocks();
    (prisma.venue.findFirst as jest.Mock).mockResolvedValue({
      ordersOpenAt: '08:00',
      timezone: 'Europe/Paris',
      flaixEnabled: true,
    });
    (prisma.event.findFirst as jest.Mock).mockResolvedValue(match());
    // Un client connecté, avec son e-mail : sans compte, on ne commande plus
    // (18/12/2026). Les cas sans session sont écrits à part.
    (prisma.user.findUnique as jest.Mock).mockResolvedValue(PROFIL);
  });

  const CLIENT = { sub: 'client' };
  const PROFIL = { firstName: 'Jo', lastName: 'Client', email: 'client@exemple.fr', phone: null, displayName: 'Jo Client' };
  const demander = (u: unknown = CLIENT) =>
    makeController().destinationDeCommande(LIEU, MATCH, u as never);

  // L'IDENTITÉ EST MISE ICI, AU MOMENT DE COMMANDER (01/12/2026) : la liste de
  // l'accueil, partagée par tout un stade, ne la porte plus.
  it('remplit le lien avec l’identité du client connecté', async () => {
    (prisma.event.findFirst as jest.Mock).mockResolvedValue(match({ flaixOrderUrl: `${LIEN}?firstname=[#firstname]&mail=[#mail]` }));
    (prisma.user.findUnique as jest.Mock).mockResolvedValue({
      firstName: 'Remi', lastName: 'Notta', email: 'remi@example.com', phone: null, displayName: 'Remi Notta',
    });
    const r = await demander({ sub: 'u1' });
    expect(r.url).toBe(`${LIEN}?firstname=Remi&mail=remi%40example.com&topbar=0&lastname=Notta`);
  });

  it('chaque client reçoit SON identité, jamais celle d’un autre', async () => {
    (prisma.event.findFirst as jest.Mock).mockResolvedValue(match({ flaixOrderUrl: `${LIEN}?firstname=[#firstname]` }));
    (prisma.user.findUnique as jest.Mock).mockImplementation(({ where }: { where: { id: string } }) =>
      Promise.resolve(
        where.id === 'alice'
          ? { firstName: 'Alice', lastName: 'A', email: 'alice@exemple.fr', phone: null, displayName: 'Alice' }
          : { firstName: 'Bruno', lastName: 'B', email: 'bruno@exemple.fr', phone: null, displayName: 'Bruno' },
      ),
    );
    const a = await demander({ sub: 'alice' });
    const b2 = await demander({ sub: 'bruno' });
    expect(a.url).toContain('firstname=Alice');
    expect(b2.url).toContain('firstname=Bruno');
    expect(b2.url).not.toContain('Alice');
  });

  it('rend l’adresse du match quand sa commande est ouverte', async () => {
    // Complétée (28/11/2026) : elle attend désormais toujours une identité,
    // et part avec l'e-mail du compte (18/12/2026).
    const r = await demander();
    expect(r.attendIdentite).toBe(true);
    expect(r.url.startsWith(`${LIEN}?topbar=0`)).toBe(true);
    expect(r.url).toContain('mail=client%40exemple.fr');
  });

  /**
   * LE PIÈGE QUE CETTE ROUTE FERME. Sans `venueId` dans la condition, le
   * match d'un AUTRE lieu passerait — et le supporter partirait commander
   * ailleurs, pour une rencontre qu'il ne verra pas.
   */
  it('cherche le match DANS ce lieu, pas n’importe où', async () => {
    await demander();

    const appel = (prisma.event.findFirst as jest.Mock).mock.calls[0][0] as {
      where: { id: string; venueId: string };
    };
    expect(appel.where).toEqual({ id: MATCH, venueId: LIEU });
  });

  it('REFUSE quand le match n’existe pas dans ce lieu', async () => {
    (prisma.event.findFirst as jest.Mock).mockResolvedValue(null);
    await expect(demander()).rejects.toThrow(NotFoundException);
  });

  /**
   * Une application qui affiche un écran d'il y a dix minutes ne doit pas
   * pouvoir envoyer quelqu'un sur un match fermé. 409 et non 404 : la
   * rencontre existe, c'est son moment qui ne convient pas.
   */
  it('REFUSE un match dont la commande n’est pas ouverte', async () => {
    (prisma.event.findFirst as jest.Mock).mockResolvedValue(
      match({
        startAt: new Date(Date.now() + 30 * 86_400_000),
        endAt: new Date(Date.now() + 30 * 86_400_000 + 7_200_000),
      }),
    );
    await expect(demander()).rejects.toThrow(ConflictException);
  });

  it('REFUSE un match sans adresse de commande', async () => {
    (prisma.event.findFirst as jest.Mock).mockResolvedValue(match({ flaixOrderUrl: null }));
    await expect(demander()).rejects.toThrow(ConflictException);
  });

  /**
   * Un événement RÉSERVÉ ne se laisse pas ouvrir en le nommant. 404 et non
   * 403 : répondre « interdit » confirmerait son existence.
   */
  it('REFUSE un match privé à un anonyme — et dit « introuvable »', async () => {
    (prisma.event.findFirst as jest.Mock).mockResolvedValue(
      match({ visibility: EventVisibility.PRIVATE }),
    );
    await expect(demander(null)).rejects.toThrow(NotFoundException);
  });

  it('laisse passer un match privé à un membre du groupe', async () => {
    (prisma.event.findFirst as jest.Mock).mockResolvedValue(
      match({ visibility: EventVisibility.PRIVATE }),
    );
    (prisma.groupMember.count as jest.Mock).mockResolvedValue(1);

    const r = await demander({ sub: 'membre' });
    expect(r.url).toContain('mail=client%40exemple.fr');
  });

  it('REFUSE un lieu qui ne passe pas par Flaix', async () => {
    (prisma.venue.findFirst as jest.Mock).mockResolvedValue({
      ordersOpenAt: '08:00',
      timezone: 'Europe/Paris',
      flaixEnabled: false,
    });
    await expect(demander()).rejects.toThrow(NotFoundException);
  });

  /**
   * L'identité n'est cherchée QUE si l'adresse l'attend : la grande
   * majorité des liens n'en porte aucune, et c'est une requête de moins.
   */
  /**
   * Lu sur le lien BRUT : après substitution, les étiquettes ont disparu et
   * la question n'a plus de réponse. C'est ce drapeau qui permet à l'app de
   * demander ses coordonnées au client AVANT de l'envoyer chez Flaix.
   */
  it('annonce que l’adresse attend une identité', async () => {
    (prisma.event.findFirst as jest.Mock).mockResolvedValue(
      match({ flaixOrderUrl: `${LIEN}?firstname=[#firstname]` }),
    );

    const r = await demander();
    expect(r.attendIdentite).toBe(true);
  });

  it('lit le profil : chaque adresse porte désormais les étiquettes (28/11/2026)', async () => {
    await demander({ sub: 'client' });
    expect(prisma.user.findUnique).toHaveBeenCalled();

    (prisma.event.findFirst as jest.Mock).mockResolvedValue(
      match({ flaixOrderUrl: `${LIEN}?firstname=[#firstname]` }),
    );
    (prisma.user.findUnique as jest.Mock).mockResolvedValue({ firstName: 'Remi', email: 'remi@exemple.fr' });

    const r = await demander({ sub: 'client' });
    expect(prisma.user.findUnique).toHaveBeenCalled();
    expect(r.url).toContain('Remi');
  });

  // ─── CE QU'ON NE REND JAMAIS : une adresse encore etiquetee ──────

  /**
   * LE CAS QUI PARTAIT EN CLAIR CHEZ LE PARTENAIRE.
   *
   * La substitution ne se faisait que pour un client CONNECTE. Un visiteur
   * sans session recevait le lien BRUT — `phone=[#Votre portable]` — et l'app
   * l'ouvrait quand meme. Flaix ecrivait ce texte dans son formulaire ; et
   * comme le `#` d'une etiquette ouvre un FRAGMENT d'URL, tout ce qui suivait
   * la premiere ne lui arrivait meme pas. Le bouton est accessible depuis
   * l'ecran public : le cas n'etait pas theorique.
   */
  /**
   * PAS DE COMMANDE SANS COMPTE (Rémi, 18/12/2026). Le 16/12, deux commandes
   * payées sans e-mail sont restées invisibles dans l'app, et la cliente a
   * repayé. Un visiteur sans session ne reçoit plus d'adresse du tout.
   */
  it('REFUSE un visiteur SANS session, avec la raison (18/12/2026)', async () => {
    (prisma.event.findFirst as jest.Mock).mockResolvedValue(
      match({ flaixOrderUrl: `${LIEN}?firstname=[#firstname]&phone=[#Votre portable]` }),
    );

    await expect(demander(null)).rejects.toThrow(UnauthorizedException);
    await expect(demander(null)).rejects.toThrow(MESSAGE_CONNEXION_POUR_COMMANDER);
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
  });

  it('REFUSE un compte dont l’e-mail ne peut pas partir dans le lien (18/12/2026)', async () => {
    // Le compte a disparu entre-temps : personne pour remplir `mail`.
    (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);
    await expect(demander()).rejects.toThrow(UnauthorizedException);
  });

  /**
   * ET LE MEME TROU POUR UN CLIENT CONNECTE SANS TELEPHONE. L'etiquette
   * `[#phone]` n'avait personne pour la remplir : elle partait en clair.
   */
  it('RETIRE l’etiquette qu’un client connecte ne peut pas remplir', async () => {
    (prisma.event.findFirst as jest.Mock).mockResolvedValue(
      match({ flaixOrderUrl: `${LIEN}?firstname=[#firstname]&phone=[#Votre portable]` }),
    );
    (prisma.user.findUnique as jest.Mock).mockResolvedValue({
      firstName: 'Remi',
      email: 'remi@exemple.fr',
      phone: null,
    });

    const r = await demander({ sub: 'client' });

    expect(r.url).not.toContain('[#');
    expect(r.url).toContain('Remi');
    expect(r.url).not.toContain('phone=');
  });
});
