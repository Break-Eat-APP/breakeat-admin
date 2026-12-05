import { aUneEcarteeRecente, pourquoiEcartee, resumeDesEcartees } from './commandes-client-flaix.service';

/**
 * LES COMMANDES FLAIX ÉCARTÉES (05/12/2026) : essai de Rémi, « 11 sur 78
 * écartée(s) ». Le journal doit dire pourquoi, sans jamais écrire un jeton.
 */
describe('pourquoiEcartee', () => {
  it('une commande lisible passe', () => {
    expect(pourquoiEcartee({ jeton: 'abcDEF12_-', passeeLe: '2026-12-05T01:42:00Z' })).toBeNull();
  });

  it('dit la raison', () => {
    expect(pourquoiEcartee({ passeeLe: '2026-12-05' })).toBe('sans jeton');
    expect(pourquoiEcartee({ jeton: '   ', passeeLe: '2026-12-05' })).toBe('sans jeton');
    expect(pourquoiEcartee({ jeton: 'court', passeeLe: '2026-12-05' })).toBe('jeton hors format');
    expect(pourquoiEcartee({ jeton: 'abc.def.ghi', passeeLe: '2026-12-05' })).toBe('jeton hors format');
    expect(pourquoiEcartee({ jeton: 'abcdefgh12' })).toBe('sans date');
  });
});

describe('resumeDesEcartees', () => {
  it('rien d’écarté → null', () => {
    expect(resumeDesEcartees([{ jeton: 'abcdefgh12', passeeLe: '2026-12-05' }])).toBeNull();
  });

  it('compte par raison, longueur et caractères du jeton hors format, date de la plus récente', () => {
    const r = resumeDesEcartees([
      { jeton: 'abcdefgh12', passeeLe: '2026-12-05T01:00:00Z' },
      { passeeLe: '2026-10-01T10:00:00Z' },
      { passeeLe: '2026-11-20T10:00:00Z' },
      { jeton: 'ab.cd/ef=', passeeLe: '2026-09-01T10:00:00Z' },
      { jeton: 'abcdefgh34' },
    ]);
    expect(r).toBe(
      '4 sur 5 écartée(s) : 2 sans jeton, 1 jeton hors format (longueur 9, caractères « . / = »), 1 sans date, la plus récente passée le 2026-11-20',
    );
  });

  it('n’écrit jamais le jeton', () => {
    const r = resumeDesEcartees([{ jeton: 'secret.jeton.123', passeeLe: '2026-12-01' }]) ?? '';
    expect(r).not.toContain('secret');
    expect(r).toContain('longueur 16');
  });
});

describe('aUneEcarteeRecente', () => {
  const maintenant = new Date('2026-12-05T02:00:00Z');

  it('les vieilles commandes sans jeton (juin) ne comptent pas — le cas du compte de Rémi', () => {
    expect(aUneEcarteeRecente([{ passeeLe: '2026-06-29T10:00:00Z' }, { jeton: 'abcdefgh12', passeeLe: '2026-12-05' }], maintenant)).toBe(false);
  });

  it('une écartée de moins de 7 jours, ou sans date, compte', () => {
    expect(aUneEcarteeRecente([{ passeeLe: '2026-12-04T20:00:00Z' }], maintenant)).toBe(true);
    expect(aUneEcarteeRecente([{ jeton: 'abcdefgh12' }], maintenant)).toBe(true);
  });
});
