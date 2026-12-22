import {
  bilanVentesFlaix,
  construireRattachement,
  debutVentesFlaix,
  horsEssais,
  perimetreVentesFlaix,
  ventesFlaixDuClub,
  commandeDEssai,
  noterRepere,
  reperesDEssai,
  type VenteFlaix,
} from './ventes-flaix';

describe('les ventes Flaix qui comptent (Rémi, 14/12/2026)', () => {
  it('commencent le 01/12/2026, sauf date posée sur Railway', () => {
    expect(debutVentesFlaix({}).toISOString()).toBe('2026-11-30T23:00:00.000Z');
    expect(debutVentesFlaix({ VENTES_FLAIX_DEPUIS: 'demain' }).toISOString()).toBe('2026-11-30T23:00:00.000Z');
    expect(debutVentesFlaix({ VENTES_FLAIX_DEPUIS: '2026-13-45' }).toISOString()).toBe('2026-11-30T23:00:00.000Z');
    expect(debutVentesFlaix({ VENTES_FLAIX_DEPUIS: '2026-12-08T00:00:00+01:00' }).toISOString()).toBe(
      '2026-12-07T23:00:00.000Z',
    );
  });

  it('remises seulement, ni annulées ni remboursées, depuis le début', () => {
    const debut = new Date('2026-12-01T00:00:00+01:00');
    const w = perimetreVentesFlaix(debut);
    expect(w.remiseLe).toEqual({ not: null });
    expect(w.etat).toEqual({ notIn: expect.arrayContaining(['cancelled', 'refunded']) });
    expect(w.passeeLe).toEqual({ gte: debut });
  });

  it('une période plus ancienne que le début ne rouvre pas les essais', () => {
    const debut = new Date('2026-12-01T00:00:00+01:00');
    const du = new Date('2026-11-01T00:00:00+01:00');
    const au = new Date('2026-12-31T00:00:00+01:00');
    expect(perimetreVentesFlaix(debut, { du, au }).passeeLe).toEqual({ gte: debut, lte: au });
    const plusTard = new Date('2026-12-10T00:00:00+01:00');
    expect(perimetreVentesFlaix(debut, { du: plusTard }).passeeLe).toEqual({ gte: plusTard });
  });
});

describe('le club, le lieu et le match d’une commande Flaix', () => {
  const matchs = [
    { id: 'ev-dome', flaixEventId: 'F-MATCH-1', venueId: 'dome', organizationId: 'marseille' },
    // Un match Flaix importé deux fois dans le même lieu : le lieu est sûr, le match non.
    { id: 'ev-a', flaixEventId: 'F-DOUBLE', venueId: 'arena', organizationId: 'aix' },
    { id: 'ev-b', flaixEventId: 'F-DOUBLE', venueId: 'arena', organizationId: 'aix' },
    // Un match Flaix posé sur deux lieux : on ne tranche pas.
    { id: 'ev-c', flaixEventId: 'F-AMBIGU', venueId: 'dome', organizationId: 'marseille' },
    { id: 'ev-d', flaixEventId: 'F-AMBIGU', venueId: 'arena', organizationId: 'aix' },
  ];
  const lieux = [
    { id: 'dome', flaixVenueId: 'F-LIEU-DOME', organizationId: 'marseille' },
    { id: 'spartiates', flaixVenueId: 'F-LIEU-PARTAGE', organizationId: 'spartiates' },
    { id: 'autre', flaixVenueId: 'F-LIEU-PARTAGE', organizationId: 'autre' },
  ];
  const rattacher = construireRattachement(matchs, lieux);

  it('par le match importé d’abord', () => {
    expect(rattacher({ evenementFlaix: 'F-MATCH-1', lieuFlaix: 'F-LIEU-PARTAGE' })).toEqual({
      organizationId: 'marseille',
      venueId: 'dome',
      eventId: 'ev-dome',
    });
  });

  it('un match importé deux fois au même lieu : le lieu, sans match', () => {
    expect(rattacher({ evenementFlaix: 'F-DOUBLE', lieuFlaix: null })).toEqual({
      organizationId: 'aix',
      venueId: 'arena',
      eventId: null,
    });
  });

  it('un match sur deux lieux ne retombe pas sur le lieu Flaix', () => {
    expect(rattacher({ evenementFlaix: 'F-AMBIGU', lieuFlaix: 'F-LIEU-DOME' })).toBeNull();
  });

  it('à défaut de match, le lieu — s’il n’est qu’à un seul club', () => {
    expect(rattacher({ evenementFlaix: 'F-INCONNU', lieuFlaix: 'F-LIEU-DOME' })).toEqual({
      organizationId: 'marseille',
      venueId: 'dome',
      eventId: null,
    });
    expect(rattacher({ evenementFlaix: null, lieuFlaix: 'F-LIEU-PARTAGE' })).toBeNull();
    expect(rattacher({ evenementFlaix: null, lieuFlaix: null })).toBeNull();
  });
});

describe('ventesFlaixDuClub', () => {
  const debut = new Date('2026-12-01T00:00:00+01:00');
  const suivi = (over: Record<string, unknown>) => ({
    userId: 'u1',
    passeeLe: new Date('2026-12-06T20:00:00+01:00'),
    totalTtcCentimes: 1200,
    totalHtCentimes: 1000,
    numero: '1010',
    pointDeRetrait: 'Buvette J',
    evenementFlaix: 'F-MATCH-1',
    lieuFlaix: 'F-LIEU-DOME',
    ...over,
  });

  function prisma(suivis: ReturnType<typeof suivi>[], essaiJusquAu: Date | null = null) {
    return {
      event: {
        findMany: jest.fn(({ where }: { where: { organizationId?: string; venueId?: unknown } }) =>
          Promise.resolve(
            where.venueId
              ? [{ flaixEventId: 'F-MATCH-MANS', venueId: 'mans' }]
              : where.organizationId
              ? [{ flaixEventId: 'F-MATCH-1' }]
              : [
                  { id: 'ev-dome', flaixEventId: 'F-MATCH-1', venueId: 'dome', organizationId: 'marseille' },
                  { id: 'ev-ailleurs', flaixEventId: 'F-MATCH-AILLEURS', venueId: 'arena', organizationId: 'aix' },
                ],
          ),
        ),
      },
      venue: {
        findMany: jest.fn(({ where }: { where: { organizationId?: string; lieuDEssai?: boolean } }) =>
          Promise.resolve(
            where.lieuDEssai
              ? // Les lieux d'essai, réglés au back-office (22/12).
                [{ id: 'mans', flaixVenueId: 'F-LIEU-MANS', essaiJusquAu }]
              : where.organizationId
                ? [{ flaixVenueId: 'F-LIEU-DOME' }]
                : [{ id: 'dome', flaixVenueId: 'F-LIEU-DOME', organizationId: 'marseille' }],
          ),
        ),
      },
      suiviCommandeFlaix: { findMany: jest.fn().mockResolvedValue(suivis) },
    };
  }

  it('rend les commandes du club, et jamais celles d’un match importé ailleurs', async () => {
    const p = prisma([
      suivi({}),
      suivi({ userId: 'u2', evenementFlaix: null, totalTtcCentimes: null, totalHtCentimes: null }),
      // Notre lieu Flaix, mais un match importé chez un autre club : pas à nous.
      suivi({ userId: 'u3', evenementFlaix: 'F-MATCH-AILLEURS' }),
    ]);
    const ventes = await ventesFlaixDuClub(p as never, 'marseille', {}, debut);
    expect(ventes.map((v) => [v.userId, v.venueId, v.eventId, v.totalCents, v.totalConnu])).toEqual([
      ['u1', 'dome', 'ev-dome', 1200, true],
      ['u2', 'dome', null, 0, false],
    ]);
    const where = p.suiviCommandeFlaix.findMany.mock.calls[0][0].where;
    expect(where.remiseLe).toEqual({ not: null });
    expect(where.passeeLe).toEqual({ gte: debut });
    expect(where.OR).toEqual([{ evenementFlaix: { in: ['F-MATCH-1'] } }, { lieuFlaix: { in: ['F-LIEU-DOME'] } }]);
  });

  it('écarte toute commande d’un lieu d’essai, par son match ou son lieu Flaix (Rémi, 14/12)', async () => {
    const p = prisma([
      suivi({}),
      suivi({ userId: 'essai-1', evenementFlaix: 'F-MATCH-MANS' }),
      suivi({ userId: 'essai-2', evenementFlaix: null, lieuFlaix: 'F-LIEU-MANS' }),
    ]);
    const ventes = await ventesFlaixDuClub(p as never, 'marseille', {}, debut);
    expect(ventes.map((v) => v.userId)).toEqual(['u1']);
  });

  it('un lieu passé en réel : ses tests restent dehors, ses vraies commandes comptent (Rémi, 22/12)', async () => {
    const reel = new Date('2026-12-06T12:00:00+01:00');
    const p = prisma(
      [
        suivi({ userId: 'test', evenementFlaix: 'F-MATCH-MANS', passeeLe: new Date('2026-12-06T11:00:00+01:00') }),
        suivi({ userId: 'vrai', evenementFlaix: 'F-MATCH-MANS', passeeLe: new Date('2026-12-06T20:00:00+01:00') }),
      ],
      reel,
    );
    // Le match du Mans n'est pas importé dans ce banc : les deux commandes se
    // rattachent par le lieu Flaix de Marseille. Celle d'avant la date reste
    // dehors, celle d'après compte.
    const ventes = await ventesFlaixDuClub(p as never, 'marseille', {}, debut);
    expect(ventes.map((v) => v.userId)).toEqual(['vrai']);
    const e = await reperesDEssai(p as never);
    expect(commandeDEssai(e, { evenementFlaix: 'F-MATCH-MANS', lieuFlaix: null, passeeLe: new Date('2026-12-06T11:00:00+01:00') })).toBe(true);
    expect(commandeDEssai(e, { evenementFlaix: 'F-MATCH-MANS', lieuFlaix: null, passeeLe: new Date('2026-12-06T20:00:00+01:00') })).toBe(false);
    expect(commandeDEssai(e, { evenementFlaix: null, lieuFlaix: null, passeeLe: new Date('2026-12-06T11:00:00+01:00') }, 'mans')).toBe(true);
    expect(commandeDEssai(e, { evenementFlaix: null, lieuFlaix: 'F-LIEU-DOME', passeeLe: new Date('2026-12-06T11:00:00+01:00') })).toBe(false);
  });

  it('filtre par match : une commande rattachée au seul lieu n’y entre pas', async () => {
    const p = prisma([suivi({}), suivi({ userId: 'u2', evenementFlaix: null })]);
    const ventes = await ventesFlaixDuClub(p as never, 'marseille', { eventId: 'ev-dome' }, debut);
    expect(ventes.map((v) => v.userId)).toEqual(['u1']);
  });

  it('un club sans repère Flaix ne lit rien', async () => {
    const p = {
      event: { findMany: jest.fn().mockResolvedValue([]) },
      venue: { findMany: jest.fn().mockResolvedValue([]) },
      suiviCommandeFlaix: { findMany: jest.fn() },
    };
    expect(await ventesFlaixDuClub(p as never, 'breakeat-seul', {}, debut)).toEqual([]);
    expect(p.suiviCommandeFlaix.findMany).not.toHaveBeenCalled();
  });
});

describe('les lieux d’essai (Rémi, 14/12 puis 22/12/2026)', () => {
  it('un repère Flaix partagé : la date la plus prudente gagne, dans tous les ordres (audit du 22/12)', () => {
    const t1 = new Date('2026-12-20T00:00:00Z');
    const t2 = new Date('2026-12-23T00:00:00Z');
    const lire = (...dates: (Date | null)[]) => {
      const m = new Map<string, Date | null>();
      for (const d of dates) noterRepere(m, 'F', d);
      return m.get('F');
    };
    expect(lire(t1, t2)).toEqual(t2);
    expect(lire(t2, t1)).toEqual(t2);
    expect(lire(t2, null)).toBeNull();
    expect(lire(null, t2)).toBeNull();
  });

  it('en filtre Prisma, garde les commandes sans repère, et celles d’après la date', () => {
    expect(horsEssais({ venueIds: new Map(), lieuxFlaix: new Map(), evenementsFlaix: new Map() })).toEqual({});
    const reel = new Date('2026-12-23T00:00:00+01:00');
    expect(
      horsEssais({
        venueIds: new Map([['mans', null]]),
        lieuxFlaix: new Map([['L', null]]),
        evenementsFlaix: new Map([['E', reel]]),
      }),
    ).toEqual({
      AND: [
        { OR: [{ evenementFlaix: null }, { evenementFlaix: { not: 'E' } }, { passeeLe: { gte: reel } }] },
        { OR: [{ lieuFlaix: null }, { lieuFlaix: { not: 'L' } }] },
      ],
    });
  });
});

describe('bilanVentesFlaix', () => {
  it('additionne, et compte ce qui manque', () => {
    const v = (totalCents: number, totalHtCents: number | null, totalConnu = true): VenteFlaix => ({
      userId: 'u',
      venueId: 'v',
      eventId: null,
      quand: new Date(),
      totalCents,
      totalConnu,
      totalHtCents,
      numero: '1',
      pointDeRetrait: null,
    });
    const debut = new Date('2026-12-01T00:00:00+01:00');
    expect(bilanVentesFlaix([v(1600, 1409), v(500, null), v(0, null, false)], debut)).toEqual({
      depuis: '2026-11-30T23:00:00.000Z',
      commandes: 3,
      caTtcCents: 2100,
      caHtCents: 1409,
      commandesSansTotal: 1,
      commandesSansHt: 2,
    });
  });
});
