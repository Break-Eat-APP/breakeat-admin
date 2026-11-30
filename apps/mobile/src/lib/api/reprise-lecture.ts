/**
 * REPRENDRE UNE LECTURE PERDUE (audit Codex du 29/11/2026).
 *
 * La 4G d'un stade à la mi-temps perd des requêtes. Le client `fetch` de
 * l'app n'en reprenait aucune : une coupure d'une demi-seconde devenait un
 * écran d'erreur. Les reprises réglées dans `query-client.ts` ne servaient à
 * rien — aucun écran n'utilise `useQuery`.
 *
 * ── CE QUI EST REPRIS ──────────────────────────────────────────
 *
 *  - Les LECTURES (GET) seulement. Une écriture — une commande, un paiement —
 *    que le serveur a peut-être enregistrée ne se rejoue JAMAIS : le client
 *    paierait deux fois.
 *  - Une erreur RÉSEAU — et seulement elle : `fetch` la rend en `TypeError`
 *    (« Network request failed »). Toute autre erreur est un défaut, pas une
 *    coupure : la rejouer le cacherait (audit de suivi du 29/11).
 *  - Les réponses 502, 503, 504 d'un relais momentanément sans serveur
 *    derrière (redéploiement, redémarrage). Leur corps est libéré avant de
 *    réessayer, pour ne pas garder une connexion occupée.
 *
 * ── CE QUI NE L'EST PAS ────────────────────────────────────────
 *
 *  - Le délai dépassé (`DelaiDepasse`, 15 s) : le serveur est SATURÉ. Le
 *    relancer ajouterait de la charge au pire moment, et ferait attendre le
 *    client 45 secondes au lieu de 15.
 *  - 429 (trop de requêtes) et toute autre réponse : le serveur a répondu.
 *  - Une requête annulée par l'écran qui l'a lancée — y compris PENDANT la
 *    pause entre deux essais : la pause s'interrompt et rien ne repart.
 *
 * ── COMBIEN, ET QUAND ──────────────────────────────────────────
 *
 * Deux reprises, après une pause qui grandit et varie au hasard (environ
 * 0,5 s puis 1,5 s). Le hasard évite que dix mille téléphones coupés au même
 * instant reviennent tous au même instant.
 */
import { fetchAvecDelai } from './delai-lecture';

export const PAUSES_REPRISE_MS = [500, 1500] as const;

const STATUTS_PASSAGERS = new Set([502, 503, 504]);

export interface OptionsReprise {
  pauses?: readonly number[];
  fetchFn?: typeof fetch;
  attendre?: (ms: number, signal?: AbortSignal | null) => Promise<void>;
  /** Entre 0 et 1 ; `Math.random` par défaut. */
  hasard?: () => number;
}

/** L'erreur rendue quand l'écran annule pendant la pause. */
function annulee(): Error {
  return Object.assign(new Error('Requête annulée'), { name: 'AbortError' });
}

/** Une pause qui s'arrête net si le signal annule. */
export function pause(ms: number, signal?: AbortSignal | null): Promise<void> {
  return new Promise<void>((resoudre, rejeter) => {
    if (signal?.aborted) return rejeter(annulee());
    const fin = () => {
      clearTimeout(minuterie);
      rejeter(annulee());
    };
    const minuterie = setTimeout(() => {
      signal?.removeEventListener('abort', fin);
      resoudre();
    }, ms);
    signal?.addEventListener('abort', fin, { once: true });
  });
}

/** Libère une réponse qu'on abandonne. Sans corps lisible, rien à faire. */
function liberer(res: Response): void {
  try {
    // Le type de React Native ne déclare pas `body` : le flux n'existe que
    // sur certains moteurs (web, fetch natif récent).
    const corps = (res as { body?: { cancel?: () => Promise<void> } | null }).body;
    void corps?.cancel?.()?.catch(() => undefined);
  } catch {
    // Un moteur sans flux : la réponse sera ramassée avec le reste.
  }
}

export async function fetchAvecReprises(
  url: string,
  init: RequestInit,
  options: OptionsReprise = {},
): Promise<Response> {
  const { pauses = PAUSES_REPRISE_MS, fetchFn = fetch, attendre = pause, hasard = Math.random } = options;
  const methode = (init.method ?? 'GET').toUpperCase();
  const lecture = methode === 'GET';

  for (let essai = 0; ; essai++) {
    const reste = lecture && essai < pauses.length && !init.signal?.aborted;
    try {
      const res = await fetchAvecDelai(url, init, undefined, fetchFn);
      if (!reste || !STATUTS_PASSAGERS.has(res.status)) return res;
      liberer(res);
    } catch (e) {
      if (!reste || !(e instanceof TypeError)) throw e;
    }
    // Entre 75 % et 125 % de la pause prévue ; interrompue si l'écran annule.
    await attendre(Math.round(pauses[essai] * (0.75 + hasard() / 2)), init.signal);
  }
}
