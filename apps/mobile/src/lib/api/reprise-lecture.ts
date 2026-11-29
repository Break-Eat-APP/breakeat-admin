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
 *  - Une erreur RÉSEAU (la requête n'est pas arrivée, ou la réponse s'est
 *    perdue), et les réponses 502, 503, 504 d'un relais momentanément sans
 *    serveur derrière (redéploiement, redémarrage).
 *
 * ── CE QUI NE L'EST PAS ────────────────────────────────────────
 *
 *  - Le délai dépassé (`DelaiDepasse`, 15 s) : le serveur est SATURÉ. Le
 *    relancer ajouterait de la charge au pire moment, et ferait attendre le
 *    client 45 secondes au lieu de 15.
 *  - 429 (trop de requêtes) et toute autre réponse : le serveur a répondu.
 *  - Une requête annulée par l'écran qui l'a lancée.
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
  attendre?: (ms: number) => Promise<void>;
  /** Entre 0 et 1 ; `Math.random` par défaut. */
  hasard?: () => number;
}

const pause = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Une erreur de `fetch` qui n'est ni une annulation ni un délai dépassé. */
function estErreurReseau(e: unknown): boolean {
  if (!(e instanceof Error)) return false;
  return e.name !== 'AbortError' && e.name !== 'DelaiDepasse';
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
    } catch (e) {
      if (!reste || !estErreurReseau(e)) throw e;
    }
    // Entre 75 % et 125 % de la pause prévue.
    await attendre(Math.round(pauses[essai] * (0.75 + hasard() / 2)));
  }
}
