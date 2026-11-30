import { completerLesBlasons } from './bibliotheque';

/** Un match à venir sans blason, et une bibliothèque où son adversaire figure. */
function prisma(lignesEcrites: number) {
  return {
    blasonClub: {
      findMany: jest.fn().mockResolvedValue([{ nom: 'Dragons de Rouen', alias: ['Rouen'], logoUrl: 'https://x/rouen.png', ligue: 'Ligue Magnus' }]),
    },
    event: {
      findMany: jest.fn().mockResolvedValue([
        { id: 'm1', name: 'Gap vs Rouen', opponentName: null, venue: { name: 'Gap' }, organization: { name: 'Rapaces de Gap', sport: null, ligue: null } },
      ]),
      updateMany: jest.fn().mockResolvedValue({ count: lignesEcrites }),
      update: jest.fn(),
    },
  };
}

describe('compléter les blasons (audit Codex du 01/12/2026)', () => {
  it('écrit seulement si le match n’a TOUJOURS pas de blason', async () => {
    const p = prisma(1);
    await expect(completerLesBlasons(p as never)).resolves.toBe(1);
    expect(p.event.updateMany).toHaveBeenCalledWith({
      where: { id: 'm1', opponentLogoUrl: null },
      data: { opponentLogoUrl: 'https://x/rouen.png', opponentName: 'Rouen' },
    });
    expect(p.event.update).not.toHaveBeenCalled();
  });

  it('un blason posé à la main entre la lecture et l’écriture n’est pas remplacé, ni compté', async () => {
    const p = prisma(0);
    await expect(completerLesBlasons(p as never)).resolves.toBe(0);
  });
});
