import { comparerVersions, decisionVersion, lireReglage, lireVersion, REGLAGE_VIDE, validerReglage } from './regles-version-app';

describe('regles-version-app', () => {
  it('lit et compare les versions (« 1.1 » = « 1.1.0 »)', () => {
    expect(lireVersion('1.1.6')).toEqual([1, 1, 6]);
    expect(lireVersion(' 1.1.6 ')).toEqual([1, 1, 6]);
    expect(lireVersion('1.1.6-beta')).toBeNull();
    expect(lireVersion('')).toBeNull();
    expect(lireVersion(116)).toBeNull();
    expect(comparerVersions([1, 1, 5], [1, 1, 6])).toBe(-1);
    expect(comparerVersions([1, 10], [1, 9, 9])).toBe(1);
    expect(comparerVersions([1, 1], [1, 1, 0])).toBe(0);
  });

  const reglage = lireReglage({ ios: { minimale: '1.1.4', conseillee: '1.1.6' }, android: { minimale: '1.1.6', conseillee: null }, message: 'Nouvelle carte VOLT' });

  it('en dessous de la minimale : obligatoire, avec le message', () => {
    expect(decisionVersion(reglage, 'ios', '1.1.3')).toEqual({ statut: 'obligatoire', versionMinimale: '1.1.4', versionConseillee: '1.1.6', message: 'Nouvelle carte VOLT' });
    expect(decisionVersion(reglage, 'android', '1.1.5').statut).toBe('obligatoire');
  });

  it('entre la minimale et la conseillée : conseillée ; au-dessus : à jour, sans message', () => {
    expect(decisionVersion(reglage, 'ios', '1.1.5').statut).toBe('conseillee');
    expect(decisionVersion(reglage, 'ios', '1.1.6')).toEqual({ statut: 'a_jour', versionMinimale: '1.1.4', versionConseillee: '1.1.6', message: null });
    expect(decisionVersion(reglage, 'android', '1.1.6').statut).toBe('a_jour');
  });

  it('ne bloque jamais sans réglage, sur le web, ou avec une version illisible', () => {
    expect(decisionVersion(REGLAGE_VIDE, 'ios', '1.0.0').statut).toBe('a_jour');
    expect(decisionVersion(reglage, 'web', '1.0.0').statut).toBe('a_jour');
    expect(decisionVersion(reglage, 'ios', undefined).statut).toBe('a_jour');
    expect(decisionVersion(reglage, 'ios', 'n/a').statut).toBe('a_jour');
  });

  it('une valeur abîmée en base ne bloque personne', () => {
    expect(lireReglage(null)).toEqual(REGLAGE_VIDE);
    expect(lireReglage({ ios: { minimale: 'abc' } })).toEqual(REGLAGE_VIDE);
    expect(lireReglage('texte')).toEqual(REGLAGE_VIDE);
  });

  it('valide ce que le back-office envoie', () => {
    expect(validerReglage({ ios: { minimale: '1.1.4', conseillee: '' }, android: {}, message: '  ' })).toEqual({
      ok: true,
      reglage: { ios: { minimale: '1.1.4', conseillee: null }, android: { minimale: null, conseillee: null }, message: null },
    });
    expect(validerReglage({ ios: { minimale: '1.1.x' } })).toEqual({ ok: false, erreur: expect.stringContaining('iOS illisible') });
    expect(validerReglage({ android: { minimale: '1.2', conseillee: '1.1.6' } })).toEqual({ ok: false, erreur: expect.stringContaining('dépasse') });
    expect(validerReglage({ message: 'x'.repeat(201) })).toEqual({ ok: false, erreur: expect.stringContaining('200') });
    expect(validerReglage({ message: 3 }).ok).toBe(false);
  });
});
