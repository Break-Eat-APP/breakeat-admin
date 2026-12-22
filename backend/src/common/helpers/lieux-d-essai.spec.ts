import { essaisDesLieux, estUnEssai, lireLieuxDEssai } from './lieux-d-essai';

describe('les lieux d’essai, réglés au back-office (Rémi, 22/12/2026)', () => {
  it('lit les lieux marqués « essai », avec leur date', async () => {
    const reel = new Date('2026-12-23T00:00:00+01:00');
    const findMany = jest.fn().mockResolvedValue([
      { id: 'v1', flaixVenueId: 'F1', essaiJusquAu: null },
      { id: 'v3', flaixVenueId: null, essaiJusquAu: reel },
    ]);
    const prisma = { venue: { findMany } } as never;
    expect(await lireLieuxDEssai(prisma)).toEqual([
      { venueId: 'v1', flaixVenueId: 'F1', jusquAu: null },
      { venueId: 'v3', flaixVenueId: null, jusquAu: reel },
    ]);
    expect(await essaisDesLieux(prisma)).toEqual([
      { venueId: 'v1', jusquAu: null },
      { venueId: 'v3', jusquAu: reel },
    ]);
    // Plus aucun nom écrit dans le code : le réglage seul décide.
    expect(findMany.mock.calls[0][0].where).toEqual({ lieuDEssai: true });
  });

  it('sans date, tout est essai ; avec une date, seulement ce qui la précède', () => {
    const reel = new Date('2026-12-23T00:00:00+01:00');
    expect(estUnEssai({ jusquAu: null }, new Date('2030-01-01'))).toBe(true);
    expect(estUnEssai({ jusquAu: reel }, new Date('2026-12-22T23:59:00+01:00'))).toBe(true);
    expect(estUnEssai({ jusquAu: reel }, reel)).toBe(false);
    expect(estUnEssai({ jusquAu: reel }, new Date('2026-12-24'))).toBe(false);
  });
});
