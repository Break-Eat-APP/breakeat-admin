/**
 * LES ROUTES QUI RESTENT À LA RACINE, hors du préfixe `/api/v1`.
 *
 * - `/webhooks/stripe` et `/webhooks/flaix` : les adresses déclarées chez
 *   Stripe et chez Flaix. Les déplacer, c'est perdre les paiements confirmés
 *   et les signaux Flaix sans erreur visible de notre côté ;
 * - `/health` : la preuve de vie interrogée par Railway (et le `commit` servi) ;
 * - `/ready` : le conteneur peut-il VRAIMENT prendre une commande.
 *
 * `webhooks/*path` et non plus `webhooks/(.*)` (05/12/2026) : depuis Express 5
 * (`path-to-regexp` 8), un joker doit être NOMMÉ. L'ancienne écriture ne
 * marchait que par la conversion automatique de NestJS, avec un avertissement
 * à chaque démarrage. Vérifié par `routes-hors-prefixe.spec.ts`.
 */
export const ROUTES_HORS_PREFIXE = ['health', 'ready', 'webhooks/*path'];
