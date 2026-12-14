import { avecFlaix, depuisLe } from './ventes-flaix';

const base = { revenue: { caTtcCents: 11_000, caHtCents: 10_000 }, ordersCount: 4 };
const bilan = {
  depuis: '2026-11-30T23:00:00.000Z',
  commandes: 3,
  caTtcCents: 2_100,
  caHtCents: 1_409,
  commandesSansTotal: 1,
  commandesSansHt: 2,
};

describe('avecFlaix', () => {
  it('additionne BreakEat et Flaix', () => {
    expect(avecFlaix(base, bilan)).toMatchObject({ caTtcCents: 13_100, caHtCents: 11_409, commandes: 7, flaix: bilan });
  });

  it('le panier moyen ne compte que les commandes au montant connu', () => {
    const c = avecFlaix(base, bilan);
    expect(c.panierTtcCents).toBe(Math.round(13_100 / 6));
    expect(c.panierHtCents).toBe(Math.round(11_409 / 5));
  });

  it('sans vente Flaix (ou serveur plus ancien), rien ne change', () => {
    for (const f of [undefined, { ...bilan, commandes: 0, caTtcCents: 0, caHtCents: 0, commandesSansTotal: 0, commandesSansHt: 0 }]) {
      expect(avecFlaix(base, f)).toEqual({
        caTtcCents: 11_000,
        caHtCents: 10_000,
        commandes: 4,
        panierTtcCents: 2_750,
        panierHtCents: 2_500,
        flaix: null,
      });
    }
  });

  it('un club vide ne divise pas par zéro', () => {
    expect(avecFlaix({ revenue: { caTtcCents: 0, caHtCents: 0 }, ordersCount: 0 }, undefined)).toMatchObject({
      panierTtcCents: 0,
      panierHtCents: 0,
    });
  });
});

describe('depuisLe', () => {
  it('écrit la date de début à la française, heure de Paris', () => {
    expect(depuisLe('2026-11-30T23:00:00.000Z')).toBe('depuis le 1er décembre 2026');
    expect(depuisLe('2026-12-07T23:00:00.000Z')).toBe('depuis le 8 décembre 2026');
  });
});
