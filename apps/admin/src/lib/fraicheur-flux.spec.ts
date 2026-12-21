import { etatFraicheur, ilYA } from './fraicheur-flux';

const MAINTENANT = new Date('2026-12-18T21:30:00+01:00');
const avant = (min: number) => new Date(MAINTENANT.getTime() - min * 60_000).toISOString();

describe('fraîcheur de la synchronisation Flaix (18/12/2026)', () => {
  it('rien à dire quand la synchronisation est coupée', () => {
    expect(etatFraicheur({ actif: false, luLe: avant(1) }, MAINTENANT)).toBeNull();
  });

  it('lu il y a 2 min : tout va bien', () => {
    expect(etatFraicheur({ actif: true, luLe: avant(2) }, MAINTENANT)).toMatchObject({
      ton: 'ok',
      texte: expect.stringContaining('Flaix lu il y a 2 min'),
      note: null,
    });
  });

  it('plus de 15 min sans lecture : en retard', () => {
    expect(etatFraicheur({ actif: true, luLe: avant(47) }, MAINTENANT)).toMatchObject({
      ton: 'retard',
      texte: expect.stringContaining('depuis 47 min'),
    });
    expect(etatFraicheur({ actif: true, luLe: null }, MAINTENANT)?.ton).toBe('retard');
  });

  it('une erreur plus récente que la dernière lecture : en erreur, avec le message', () => {
    const e = etatFraicheur(
      { actif: true, luLe: avant(3), erreur: 'Flaix est injoignable.', erreurLe: avant(1) },
      MAINTENANT,
    );
    expect(e).toMatchObject({ ton: 'erreur', texte: expect.stringContaining('Flaix est injoignable.') });
    expect(e?.texte).toContain('Dernière synchronisation complète il y a 3 min');
  });

  it('Flaix lu mais un événement non enregistré : en erreur, sans dire que Flaix n’a pas été lu (21/12/2026)', () => {
    const e = etatFraicheur(
      { actif: true, luLe: avant(3), erreur: '1 événement n’a pas pu être enregistré.', erreurLe: avant(1) },
      MAINTENANT,
    );
    expect(e?.ton).toBe('erreur');
    expect(e?.texte).toContain('1 événement n’a pas pu être enregistré. Dernière synchronisation complète');
    expect(e?.texte).not.toContain('pas pu être lu');
  });

  it('une erreur rattrapée depuis : ok, l’erreur dite en petit pendant un jour', () => {
    const e = etatFraicheur(
      { actif: true, luLe: avant(1), erreur: 'Flaix est injoignable.', erreurLe: avant(30) },
      MAINTENANT,
    );
    expect(e).toMatchObject({ ton: 'ok', note: expect.stringContaining('rattrapée depuis') });
    const vieille = etatFraicheur(
      { actif: true, luLe: avant(1), erreur: 'Flaix est injoignable.', erreurLe: avant(60 * 30) },
      MAINTENANT,
    );
    expect(vieille?.note).toBeNull();
  });

  it('il y a : minutes, heures, jours', () => {
    expect(ilYA(new Date(avant(0)), MAINTENANT)).toBe('à l’instant');
    expect(ilYA(new Date(avant(90)), MAINTENANT)).toBe('il y a 1 h');
    expect(ilYA(new Date(avant(60 * 72)), MAINTENANT)).toBe('il y a 3 jours');
  });
});
