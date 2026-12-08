import { centimesHtDepuisLignes, ETATS_FLAIX_SANS_VENTE, tauxEnPourcentage } from './montants-commande-flaix';

describe('montants d’une commande Flaix (CA du back-office, ADR-0026)', () => {
  it('lit le taux comme Flaix l’écrit (10 = 10 %), et une fraction aussi', () => {
    expect(tauxEnPourcentage(10)).toBe(10);
    expect(tauxEnPourcentage(5.5)).toBe(5.5);
    expect(tauxEnPourcentage(0.2)).toBeCloseTo(20);
    expect(tauxEnPourcentage(0)).toBe(0);
    expect(tauxEnPourcentage(null)).toBeNull();
    expect(tauxEnPourcentage(-1)).toBeNull();
    expect(tauxEnPourcentage(120)).toBeNull();
    expect(tauxEnPourcentage('10')).toBeNull();
  });

  it('déduit le HT ligne par ligne, taux par taux', () => {
    // Deux frites à 10 % (10 €) et une bière à 20 % (6 €).
    const ht = centimesHtDepuisLignes([
      { totalTtc: 10, tauxTva: 10 },
      { totalTtc: 6, tauxTva: 20 },
    ]);
    expect(ht).toBe(909 + 500);
    // Un taux unique à 10 % aurait dit 14,55 € : la bière porte plus de TVA.
    expect(ht).toBeLessThan(1455);
  });

  it('ne devine jamais : une ligne sans taux, ou aucune ligne → null', () => {
    expect(centimesHtDepuisLignes([{ totalTtc: 10, tauxTva: 10 }, { totalTtc: 4, tauxTva: null }])).toBeNull();
    expect(centimesHtDepuisLignes([])).toBeNull();
    expect(centimesHtDepuisLignes(undefined)).toBeNull();
    expect(centimesHtDepuisLignes([{ totalTtc: Number.NaN, tauxTva: 10 }])).toBeNull();
  });

  it('une commande annulée ou remboursée n’est pas une vente', () => {
    expect(ETATS_FLAIX_SANS_VENTE).toEqual(expect.arrayContaining(['cancelled', 'refunded']));
    expect(ETATS_FLAIX_SANS_VENTE).not.toContain('delivered');
    expect(ETATS_FLAIX_SANS_VENTE).not.toContain('queued');
  });
});
