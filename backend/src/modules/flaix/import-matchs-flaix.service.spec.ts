import { messageErreurFlux } from './import-matchs-flaix.service';

describe('l’erreur de lecture du flux Flaix, dite au club (18/12/2026)', () => {
  it('le délai dépassé', () => {
    const e = new Error('The operation was aborted due to timeout');
    e.name = 'TimeoutError';
    expect(messageErreurFlux(e)).toBe('Flaix n’a pas répondu à temps (10 s).');
  });

  it('Flaix injoignable', () => {
    expect(messageErreurFlux(new TypeError('fetch failed'))).toBe('Flaix est injoignable.');
  });

  it('une réponse refusée garde son message, borné', () => {
    expect(messageErreurFlux(new Error('lieu inconnu chez Flaix (404)'))).toBe('lieu inconnu chez Flaix (404)');
    expect(messageErreurFlux(new Error('x'.repeat(500)))).toHaveLength(300);
  });
});
