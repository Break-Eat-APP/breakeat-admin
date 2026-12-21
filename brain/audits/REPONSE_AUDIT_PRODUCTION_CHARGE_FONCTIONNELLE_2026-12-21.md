# Réponse à l'audit fonctionnel, sécurité et charge du 21/12/2026 (Codex)

- **Audit :** `AUDIT_PRODUCTION_CHARGE_FONCTIONNELLE_2026-12-21.md`, code audité `d8744ab` (1.7.175). **Gardé sur le poste de Rémi, pas dans Git** : le dépôt est public et l'audit détaille des points non corrigés du code de Flaix
- **Réponse :** Claude Code, 21/12/2026, à la demande de Rémi (« Oui, corrige », pour la faille Socket.IO)
- **Livré en :** 1.7.176 — `engine.io` 6.6.13 et `ws` 8.23.4 ; aucun code applicatif changé

## Verdict

Audit sérieux, et honnête sur ce qu'il n'a pas testé. Un constat se corrige
chez nous tout de suite (Socket.IO). Les autres sont dans le code de Flaix, ou
demandent un banc d'essai. Les constats Flaix ont été relus dans la **copie de
leur code reçue le 14/12**, en lecture seule : leur production peut différer.

## Constat par constat

| # | Constat | Vérifié | Réponse |
|---|---|---|---|
| P1 | L'e-mail reste modifiable chez Flaix jusqu'au paiement | **Confirmé** | **À demander à Flaix** (déjà ouvert depuis l'ADR-0031). Chez nous, le lien n'est plus rendu sans session ni sans e-mail depuis la 1.7.175. Un e-mail changé ou effacé à la main dans leur page reste hors de notre portée |
| P1 | Identité du client transmise dans l'adresse Flaix | **Confirmé** | **À demander à Flaix** : un jeton court, demandé de serveur à serveur, que leur documentation envisage déjà. Il réglerait aussi le P1 précédent. Rien à retirer du lien avant : sans e-mail, la commande ne remonte plus |
| P1 | Déni de service `engine.io` 6.6.11 | **Confirmé** (`pnpm audit`) : deux avis élevés, corrigés en 6.6.12 et 6.6.13 ; `ws` < 8.23.0, sous le même serveur, en portait un troisième | **Corrigé en 1.7.176** (BUG-2026-096) par les `overrides` bornées de `pnpm-workspace.yaml` |
| P2 | Durcissement de l'API de Flaix (trois points) | Relus dans leur code, confirmés à la lecture | Côté Flaix : à transmettre par Rémi à leur développeur, hors du dépôt. Celui sur les commandes de partenaire est **sans effet pour nous aujourd'hui** : BreakEat ne crée pas de commande par leur API |
| P2 | Webhooks : doublons, désordre, fiabilité de l'envoi | Confirmé à la lecture | **Peu concernés** : l'état des commandes Flaix se LIT chez eux toutes les 15 s (décision du 24/11), donc toujours l'état courant ; voir la précision plus bas |
| P2 | Portée de la clé partenaire si elle fuit | Risque conditionné à la fuite de la clé | Chez nous : clé dans Railway seulement, et la procédure de `brain/SECURITE.md` si elle fuit |
| — | Capacité « grands groupes » non démontrée | **D'accord** : aucun chiffre à donner | Voir « Charge » |

### Précision sur l'ordre des états

- **Par la lecture (toutes les 15 s)** : un retour de « prête » à « en
  préparation » est **accepté, volontairement** (l'opérateur s'est trompé) :
  l'annonce est rouverte et le client est prévenu au vrai passage. Il n'y a pas
  de vieux message à rejouer, puisqu'on lit l'état du moment.
- **Par le webhook entrant** (`flaix-webhook.service.ts`, commandes BreakEat
  seulement) : les doublons sont écartés par `eventId` unique et un échec se
  reprend, mais **aucun contrôle d'ordre** n'existe. Un vieil événement rejoué
  après un plus récent s'afficherait. À traiter AVANT de s'appuyer sur ce canal
  (horodatage ou numéro de version croissant, à convenir avec Flaix).

## Alertes de dépendances restantes

> **Traité le jour même en 1.7.178** (« Oui, répare », Rémi) : les trois paquets
> sont montés et l'alerte sonne de nouveau. Ce qui suit est l'état avant.

Après la correction, `pnpm audit --prod` signale encore `cross-spawn` (une
critique, deux élevées, Windows seulement), `minimatch` 11 et `ws` 7.5.11.
**Aucune ne passe par le serveur** : les chemins listés partent tous de
`apps/mobile`, par l'outillage Expo (`@expo/cli`, Metro), qui tourne sur le
poste de développement et pendant les builds. Elles ne sont pas traitées ici :
toucher à la chaîne de build de l'app est une tâche à part.

**Trouvé en vérifiant (BUG-2026-097)** : le workflow « Audit des
dependances » est resté VERT malgré ces alertes. Son étape bloquante passe
`--ignore <avis>` à `pnpm audit` ; avec pnpm 11, cette option enregistre les
exceptions et rend toujours 0, sans rien contrôler. Même commande sans
`--ignore` : code 1. Les exceptions vivent déjà dans `pnpm-workspace.yaml`
(`auditConfig.ignoreGhsas`) : il suffit de retirer ces options.

## Charge

Aucun tir de charge n'a été fait, et la production n'en recevra jamais. Limite
connue (1.7.99, 30/11) : une instance suit sans retard environ **300 commandes
Flaix en préparation à la fois** ; au-delà rien ne se perd, mais « prête »
arrive en retard. Pour mesurer plus : une recette isolée (base jetable, faux
Flaix, paliers 200 → 2 000), comme l'audit le décrit. Il n'y a pas de
préproduction aujourd'hui (BUG-2026-014).

## À transmettre au développeur Flaix, dans l'ordre

1. Verrouiller l'e-mail reçu par le lien, et le rendre obligatoire.
2. Ouvrir le jeton « client sans ressaisie », pour sortir l'identité de
   l'adresse.
3. Les points de durcissement de leur API, dont les limites d'appels (détail
   transmis hors du dépôt).

## Tests

Réellement lancés le 21/12, après la montée de version : serveur **1496 / 119**, typage, lint, build ; intégration **287 / 37** sur une base neuve, dont le temps réel entre deux instances sur un vrai Redis (`temps-reel-multi-instances.int-spec.ts`) ; app **380 / 49** ; opérateur **36 / 3** ; `pnpm install --frozen-lockfile`.
Aucune attaque rejouée, aucun test de charge.
