import { centimesDepuisTtc, construireResolveurDeLieu, deciderCredit, eclairsPour, saisonDe } from './regles-rewards';

describe('Rewards — les règles', () => {
  describe('centimesDepuisTtc', () => {
    it('convertit le total Flaix en euros vers des centimes entiers', () => {
      expect(centimesDepuisTtc(14.87)).toBe(1487);
      expect(centimesDepuisTtc(10)).toBe(1000);
      // 0,1 + 0,2 ne fait pas 0,3 en virgule flottante : l'arrondi le rattrape.
      expect(centimesDepuisTtc(0.1 + 0.2)).toBe(30);
    });

    it('refuse ce qui n’est pas un montant positif', () => {
      expect(centimesDepuisTtc(0)).toBeNull();
      expect(centimesDepuisTtc(-3)).toBeNull();
      expect(centimesDepuisTtc(Number.NaN)).toBeNull();
      expect(centimesDepuisTtc('12')).toBeNull();
      expect(centimesDepuisTtc(undefined)).toBeNull();
    });
  });

  describe('eclairsPour', () => {
    it('arrondit à l’Éclair inférieur', () => {
      expect(eclairsPour(1487, 10)).toBe(148);
      expect(eclairsPour(1200, 10)).toBe(120);
      expect(eclairsPour(99, 1)).toBe(0);
    });
  });

  describe('saisonDe', () => {
    it('va du 1er juillet au 30 juin, à l’heure de Paris', () => {
      expect(saisonDe(new Date('2026-12-05T12:00:00Z'))).toBe('2026-2027');
      expect(saisonDe(new Date('2027-03-15T12:00:00Z'))).toBe('2026-2027');
      expect(saisonDe(new Date('2027-07-01T12:00:00Z'))).toBe('2027-2028');
      // 30/06 à 23:30 à Paris = 21:30 UTC : encore l'ancienne saison.
      expect(saisonDe(new Date('2027-06-30T21:30:00Z'))).toBe('2026-2027');
      // 01/07 à 00:30 à Paris = 30/06 22:30 UTC : déjà la nouvelle.
      expect(saisonDe(new Date('2027-06-30T22:30:00Z'))).toBe('2027-2028');
    });
  });

  describe('deciderCredit', () => {
    const ouvert = { venueId: 'v1', eclairsParEuro: 10, ouvertLe: new Date('2026-12-01T00:00:00Z') };
    const remiseLe = new Date('2026-12-05T20:00:00Z');

    it('crédite total × barème, dans la saison de la remise', () => {
      expect(deciderCredit({ venueId: 'v1', programme: ouvert, totalTtcCentimes: 1487, remiseLe })).toEqual({
        action: 'CREDITER',
        venueId: 'v1',
        eclairs: 148,
        saison: '2026-2027',
      });
    });

    it('ne crédite pas sans lieu, sans plan ouvert, avant l’ouverture ni sans total', () => {
      expect(deciderCredit({ venueId: null, programme: ouvert, totalTtcCentimes: 1487, remiseLe })).toEqual({
        action: 'IGNORER',
        raison: 'LIEU_INCONNU',
      });
      expect(deciderCredit({ venueId: 'v1', programme: null, totalTtcCentimes: 1487, remiseLe })).toEqual({
        action: 'IGNORER',
        raison: 'PROGRAMME_FERME',
      });
      expect(
        deciderCredit({ venueId: 'v1', programme: { ...ouvert, ouvertLe: null }, totalTtcCentimes: 1487, remiseLe }),
      ).toEqual({ action: 'IGNORER', raison: 'PROGRAMME_FERME' });
      expect(
        deciderCredit({
          venueId: 'v1',
          programme: { ...ouvert, ouvertLe: new Date('2026-12-06T00:00:00Z') },
          totalTtcCentimes: 1487,
          remiseLe,
        }),
      ).toEqual({ action: 'IGNORER', raison: 'AVANT_OUVERTURE' });
      expect(deciderCredit({ venueId: 'v1', programme: ouvert, totalTtcCentimes: null, remiseLe })).toEqual({
        action: 'IGNORER',
        raison: 'TOTAL_INCONNU',
      });
      // Total connu, moins d'un Éclair : définitif, pas « inconnu » (audit Codex).
      expect(
        deciderCredit({ venueId: 'v1', programme: { ...ouvert, eclairsParEuro: 1 }, totalTtcCentimes: 50, remiseLe }),
      ).toEqual({ action: 'IGNORER', raison: 'MONTANT_TROP_FAIBLE' });
    });
  });

  describe('construireResolveurDeLieu', () => {
    it('préfère le match importé, puis le lieu Flaix', () => {
      const resoudre = construireResolveurDeLieu(
        [{ flaixEventId: '101', venueId: 'dome' }],
        [{ flaixVenueId: 'plk', id: 'dome' }, { flaixVenueId: 'saez', id: 'aix' }],
      );
      expect(resoudre({ evenementFlaix: '101', lieuFlaix: 'saez' })).toBe('dome');
      expect(resoudre({ evenementFlaix: '999', lieuFlaix: 'saez' })).toBe('aix');
      expect(resoudre({ evenementFlaix: null, lieuFlaix: 'inconnu' })).toBeNull();
    });

    it('ne devine pas quand un repère mène à deux de nos lieux', () => {
      const resoudre = construireResolveurDeLieu(
        [
          { flaixEventId: '7', venueId: 'a' },
          { flaixEventId: '7', venueId: 'b' },
        ],
        [
          { flaixVenueId: 'x', id: 'a' },
          { flaixVenueId: 'x', id: 'b' },
        ],
      );
      // Un match connu tranche, même ambigu : on ne retombe pas sur le lieu.
      expect(resoudre({ evenementFlaix: '7', lieuFlaix: null })).toBeNull();
      expect(resoudre({ evenementFlaix: null, lieuFlaix: 'x' })).toBeNull();
    });
  });
});
