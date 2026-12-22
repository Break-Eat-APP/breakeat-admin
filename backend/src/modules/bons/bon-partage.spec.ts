import {
  APRES_REMISE_MS,
  FORME_CODE,
  VALIDITE_MAX_MS,
  etatBonDepuisCommande,
  etatBonDepuisFlaix,
  expireLe,
  genererCode,
  lireArticles,
} from './bon-partage';
import { regrouper } from './bons.service';

describe('le bon envoyé à un proche — les règles', () => {
  const commandee = new Date('2026-12-19T19:30:00Z');

  it('le lien vit 12 h après la commande, au plus', () => {
    expect(expireLe(commandee, null).getTime()).toBe(commandee.getTime() + VALIDITE_MAX_MS);
  });

  it('il reste ouvert 2 h après la remise (« Déjà récupérée »), puis se ferme', () => {
    const remise = new Date('2026-12-19T20:47:00Z');
    expect(expireLe(commandee, remise).getTime()).toBe(remise.getTime() + APRES_REMISE_MS);
  });

  it('une remise tardive ne prolonge pas le lien au-delà des 12 h', () => {
    const remise = new Date(commandee.getTime() + 11.5 * 3600_000);
    expect(expireLe(commandee, remise).getTime()).toBe(commandee.getTime() + VALIDITE_MAX_MS);
  });

  it('traduit les états BreakEat', () => {
    expect(['PAID', 'ACCEPTED', 'RECOVERED', 'PREPARING', 'READY', 'PICKED_UP', 'COMPLETED', 'CANCELLED'].map(etatBonDepuisCommande)).toEqual(
      ['envoyee', 'envoyee', 'envoyee', 'preparation', 'prete', 'remise', 'remise', 'annulee'],
    );
  });

  it('traduit les états Flaix, un mot inconnu restant « envoyée »', () => {
    expect(['queued', 'preparing', 'ready', 'delivered', 'cancelled', 'mot_nouveau', null].map(etatBonDepuisFlaix)).toEqual(
      ['envoyee', 'preparation', 'prete', 'remise', 'annulee', 'envoyee', 'envoyee'],
    );
  });

  it('un code a 12 caractères sans ambiguïté, et deux tirages diffèrent', () => {
    const a = genererCode();
    expect(a).toMatch(FORME_CODE);
    expect(a).not.toMatch(/[0O1lI]/);
    expect(genererCode()).not.toBe(a);
    expect(FORME_CODE.test('abc')).toBe(false);
    expect(FORME_CODE.test("abcdefghijk'")).toBe(false);
  });

  it('relit les articles prudemment', () => {
    expect(lireArticles([{ nom: 'Frites', quantite: 2 }, { nom: '', quantite: 1 }, { nom: 'Coca', quantite: 0 }, null, 'x'])).toEqual([
      { nom: 'Frites', quantite: 2 },
    ]);
    expect(lireArticles(null)).toEqual([]);
  });

  it('regroupe les articles du même nom', () => {
    expect(
      regrouper([
        { nom: 'Frites', quantite: 1 },
        { nom: 'Coca', quantite: 1 },
        { nom: 'Frites ', quantite: 1 },
      ]),
    ).toEqual([
      { nom: 'Frites', quantite: 2 },
      { nom: 'Coca', quantite: 1 },
    ]);
  });
});
