import { fetchAvecReprises } from '../api/reprise-lecture';
import { DelaiDepasse } from '../api/delai-lecture';

/** Un `fetch` factice qui rejoue une suite de réponses ou d'erreurs. */
const fetchSuite = (suite: Array<number | Error>, appels: string[] = []) =>
  (async (url: string) => {
    appels.push(url);
    const r = suite.shift();
    if (r instanceof Error) throw r;
    return { status: r, ok: r !== undefined && r < 400 } as Response;
  }) as unknown as typeof fetch;

const reseau = () => new TypeError('Network request failed');
const sansAttente = { attendre: async () => undefined, hasard: () => 0.5 };

describe('fetchAvecReprises — une lecture perdue est reprise (29/11/2026)', () => {
  it('une coupure réseau sur une LECTURE : reprise, et la réponse passe', async () => {
    const appels: string[] = [];
    const res = await fetchAvecReprises('/venues', { method: 'GET' }, { ...sansAttente, fetchFn: fetchSuite([reseau(), 200], appels) });
    expect(res.status).toBe(200);
    expect(appels).toHaveLength(2);
  });

  it('deux reprises au plus : la troisième erreur remonte', async () => {
    const appels: string[] = [];
    await expect(
      fetchAvecReprises('/venues', {}, { ...sansAttente, fetchFn: fetchSuite([reseau(), reseau(), reseau(), 200], appels) }),
    ).rejects.toThrow('Network request failed');
    expect(appels).toHaveLength(3);
  });

  it('un relais sans serveur (502, 503, 504) est repris ; sa dernière réponse est rendue', async () => {
    const res = await fetchAvecReprises('/venues', {}, { ...sansAttente, fetchFn: fetchSuite([503, 502, 504]) });
    expect(res.status).toBe(504);
    const ok = await fetchAvecReprises('/venues', {}, { ...sansAttente, fetchFn: fetchSuite([503, 200]) });
    expect(ok.status).toBe(200);
  });

  it('une ÉCRITURE n’est JAMAIS rejouée : le serveur l’a peut-être enregistrée', async () => {
    const appels: string[] = [];
    await expect(
      fetchAvecReprises('/orders', { method: 'POST' }, { ...sansAttente, fetchFn: fetchSuite([reseau(), 200], appels) }),
    ).rejects.toThrow();
    expect(appels).toHaveLength(1);
    const res = await fetchAvecReprises('/orders', { method: 'POST' }, { ...sansAttente, fetchFn: fetchSuite([503, 200]) });
    expect(res.status).toBe(503);
  });

  it('un serveur saturé (délai dépassé) ou un 429 n’est pas relancé', async () => {
    const appels: string[] = [];
    await expect(
      fetchAvecReprises('/venues', {}, { ...sansAttente, fetchFn: fetchSuite([new DelaiDepasse(), 200], appels) }),
    ).rejects.toBeInstanceOf(DelaiDepasse);
    expect(appels).toHaveLength(1);
    const res = await fetchAvecReprises('/venues', {}, { ...sansAttente, fetchFn: fetchSuite([429, 200]) });
    expect(res.status).toBe(429);
  });

  it('une requête annulée par son écran n’est pas reprise', async () => {
    const controle = new AbortController();
    controle.abort();
    const appels: string[] = [];
    const annulee = Object.assign(new Error('Aborted'), { name: 'AbortError' });
    await expect(
      fetchAvecReprises('/venues', { signal: controle.signal }, { ...sansAttente, fetchFn: fetchSuite([annulee, 200], appels) }),
    ).rejects.toThrow('Aborted');
    expect(appels).toHaveLength(1);
  });

  it('les pauses grandissent et varient : entre 75 % et 125 % de 0,5 s puis 1,5 s', async () => {
    const pauses: number[] = [];
    let n = 0;
    const hasards = [0, 1];
    await fetchAvecReprises('/venues', {}, {
      fetchFn: fetchSuite([reseau(), reseau(), 200]),
      attendre: async (ms) => {
        pauses.push(ms);
      },
      hasard: () => hasards[n++],
    });
    expect(pauses).toEqual([375, 1875]);
  });
});
