import { lireHistoriqueVentes, lireHistoriqueFlaix } from './historique-ventes';

describe('les ventes de l’ancienne plateforme', () => {
  it('lit les trois totaux en centimes', () => {
    expect(
      lireHistoriqueVentes({
        HISTORIQUE_CA_TTC_CENTIMES: '123456',
        HISTORIQUE_CA_HT_CENTIMES: ' 100000 ',
        HISTORIQUE_COMMANDES: '42',
      }),
    ).toEqual({ caTtcCents: 123456, caHtCents: 100000, commandes: 42 });
  });

  it('absent, négatif, décimal ou illisible : zéro', () => {
    expect(
      lireHistoriqueVentes({
        HISTORIQUE_CA_TTC_CENTIMES: '-5',
        HISTORIQUE_CA_HT_CENTIMES: '12,50',
        HISTORIQUE_COMMANDES: '99999999999999999999',
      }),
    ).toEqual({ caTtcCents: 0, caHtCents: 0, commandes: 0 });
    expect(lireHistoriqueVentes({})).toEqual({ caTtcCents: 0, caHtCents: 0, commandes: 0 });
  });
});

describe('ventes Flaix officielles (ADR-0026, Rémi 08/12)', () => {
  // La date de début du comptage vit dans `flaix/ventes-flaix.ts` (14/12/2026).
  it('lit le chiffre officiel', () => {
    expect(
      lireHistoriqueFlaix({
        HISTORIQUE_FLAIX_CA_TTC_CENTIMES: '100000',
        HISTORIQUE_FLAIX_CA_HT_CENTIMES: '88000',
        HISTORIQUE_FLAIX_COMMANDES: 'x',
      }),
    ).toEqual({ caTtcCents: 100000, caHtCents: 88000, commandes: 0 });
  });
});
