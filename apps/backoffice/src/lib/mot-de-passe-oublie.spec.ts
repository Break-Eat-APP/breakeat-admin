import { erreurNouveauMotDePasse } from './mot-de-passe-oublie';

describe('erreurNouveauMotDePasse — « Mot de passe oublié » (29/11/2026)', () => {
  it('accepte un code de six chiffres et deux mots de passe identiques', () => {
    expect(erreurNouveauMotDePasse(' 004217 ', 'unBonMotDePasse', 'unBonMotDePasse')).toBeNull();
  });

  it('refuse un code mal formé avant de consommer un essai', () => {
    expect(erreurNouveauMotDePasse('4217', 'unBonMotDePasse', 'unBonMotDePasse')).toMatch(/six chiffres/);
    expect(erreurNouveauMotDePasse('12a456', 'unBonMotDePasse', 'unBonMotDePasse')).toMatch(/six chiffres/);
  });

  it('refuse un mot de passe trop court, trop long, ou mal recopié', () => {
    expect(erreurNouveauMotDePasse('123456', 'court', 'court')).toMatch(/8 caractères/);
    expect(erreurNouveauMotDePasse('123456', 'x'.repeat(73), 'x'.repeat(73))).toMatch(/72 caractères/);
    expect(erreurNouveauMotDePasse('123456', 'unBonMotDePasse', 'unBonMotDePasze')).toMatch(/identiques/);
  });
});
