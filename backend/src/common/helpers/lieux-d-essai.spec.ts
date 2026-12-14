import { estLieuDEssai, idsLieuxDEssai, lireLieuxDEssai } from './lieux-d-essai';

describe('les lieux d’essai (Rémi, 14/12/2026)', () => {
  it('les trois lieux, quelle que soit l’écriture', () => {
    for (const nom of ['Stade Marie-Marvingt', 'stade marie marvingt', 'LE MANS FC', 'Stade Marcel‑Michelin']) {
      expect(estLieuDEssai(nom)).toBe(true);
    }
    for (const nom of ['Le Dôme de Marseille', 'Antarès — Le Mans Sarthe Basket', 'Patinoire des Spartiates']) {
      expect(estLieuDEssai(nom)).toBe(false);
    }
  });

  it('cherche large en base, puis ne garde que les vrais lieux d’essai', async () => {
    const findMany = jest.fn().mockResolvedValue([
      { id: 'v1', name: 'Stade Marie-Marvingt', flaixVenueId: 'F1' },
      { id: 'v2', name: 'Le Mans Sarthe Basket', flaixVenueId: null },
      { id: 'v3', name: 'Le Mans FC', flaixVenueId: null },
    ]);
    const prisma = { venue: { findMany } } as never;
    expect(await lireLieuxDEssai(prisma)).toEqual([
      { id: 'v1', flaixVenueId: 'F1' },
      { id: 'v3', flaixVenueId: null },
    ]);
    expect(await idsLieuxDEssai(prisma)).toEqual(['v1', 'v3']);
    expect(findMany.mock.calls[0][0].where.OR).toEqual(
      expect.arrayContaining([{ name: { contains: 'marvingt', mode: 'insensitive' } }]),
    );
  });
});
