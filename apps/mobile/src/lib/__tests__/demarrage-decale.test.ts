import { DELAI_MIN_MS, ECART_MAX_MS, apresLeDemarrage, delaiDecale } from '../demarrage-decale';
import { INSTANT_ECART_MS, INSTANT_MIN_MS, delaiInstant } from '../demarrage-decale';

describe('ce qui n’est pas urgent passe après les lieux (01/12/2026)', () => {
  it('entre 3 et 6 secondes, selon le hasard de chaque téléphone', () => {
    expect(delaiDecale(() => 0)).toBe(DELAI_MIN_MS);
    expect(delaiDecale(() => 1)).toBe(DELAI_MIN_MS + ECART_MAX_MS);
    expect(delaiDecale(() => 0.5)).toBe(4_500);
    // Un hasard hors bornes reste dans la fenêtre.
    expect(delaiDecale(() => 7)).toBe(DELAI_MIN_MS + ECART_MAX_MS);
  });

  it('part après le délai, et jamais si on annule avant', () => {
    jest.useFakeTimers();
    const tache = jest.fn();
    apresLeDemarrage(tache, () => 0);
    jest.advanceTimersByTime(DELAI_MIN_MS - 1);
    expect(tache).not.toHaveBeenCalled();
    jest.advanceTimersByTime(1);
    expect(tache).toHaveBeenCalledTimes(1);

    const annulee = jest.fn();
    const annuler = apresLeDemarrage(annulee, () => 0);
    annuler();
    jest.advanceTimersByTime(10_000);
    expect(annulee).not.toHaveBeenCalled();
    jest.useRealTimers();
  });
});

describe('un instant (préparation du lieu proche)', () => {
  it('entre 0,3 et 1,5 s, hasard borné', () => {
    expect(delaiInstant(() => 0)).toBe(INSTANT_MIN_MS);
    expect(delaiInstant(() => 1)).toBe(INSTANT_MIN_MS + INSTANT_ECART_MS);
    expect(delaiInstant(() => 7)).toBe(INSTANT_MIN_MS + INSTANT_ECART_MS);
    expect(delaiInstant(() => -1)).toBe(INSTANT_MIN_MS);
  });
});
