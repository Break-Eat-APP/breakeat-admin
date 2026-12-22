import { GlobalRole } from '@prisma/client';
import { MISE_EN_LIGNE_STORES, perimetreClientsReels } from './clients-reels';

describe('perimetreClientsReels', () => {
  it('ne garde que les clients actifs, hors personnel et comptes archivés', () => {
    const w = perimetreClientsReels();
    expect(w.globalRole).toBe(GlobalRole.CUSTOMER);
    expect(w.isActive).toBe(true);
    expect(w.archivedEmail).toBeNull();
    expect(w.memberships).toEqual({ none: {} });
  });

  it('compte un client inscrit OU ayant commandé (BreakEat ou Flaix) depuis la sortie sur les stores', () => {
    const w = perimetreClientsReels();
    expect(w.OR).toEqual([
      { createdAt: { gte: MISE_EN_LIGNE_STORES } },
      { orders: { some: { createdAt: { gte: MISE_EN_LIGNE_STORES } } } },
      { suivisFlaix: { some: { passeeLe: { gte: MISE_EN_LIGNE_STORES } } } },
    ]);
  });

  it('la sortie sur les stores est le 21/11/2026 (Google Play), heure de Paris', () => {
    expect(MISE_EN_LIGNE_STORES.toISOString()).toBe('2026-11-20T23:00:00.000Z');
  });
});
