# Réponse à l'audit Codex « corrections Flaix et capacité de polling » (30/11/2026)

- **Audit :** [`AUDIT_FLAIX_CORRECTIONS_CAPACITE_POLLING_2026-11-30.md`](AUDIT_FLAIX_CORRECTIONS_CAPACITE_POLLING_2026-11-30.md)
  (révision `23c3291`, application 1.7.97).
- **Réponse :** Claude Code, le 30/11/2026, à la demande de Rémi (« analyse et corrige »).
- **Livraison :** 1.7.99.

Codex confirme les corrections de 1.7.97 (faux « prête », rappel retenté,
fenêtre de 24 h, compétition, ticket accessible). Le reste porte sur la
**capacité**. Chaque point a été relu dans le code.

## Le verdict, point par point

| # | Point | Verdict | Ce qui est fait |
|---|---|---|---|
| 1 | **P1 — Live Activities au-delà de 200 actives** : `take: 200` sans ordre ; les activités à jour restent actives jusqu'à une heure après la fin et gardent les premières places | **Confirmé** — un vrai défaut, pas seulement de capacité. | Le rattrapage lit **toutes** les actives, page après page (ordre stable par identifiant) ; une activité à jour ne coûte qu'une lecture. Seuls les **envois** sont bornés (200 par tour), et partent 10 à la fois au lieu d'un par un. Test d'intégration : 250 activités, 5 en retard glissées n'importe où (dont la 202e et la 250e), toutes rattrapées en un tour, rien ne repart ensuite. |
| 2 | **P2 — pic à l'ouverture de « Mes commandes »** : pas de lecture partagée pour un même compte, `clear()` de tout le cache au-delà de 5 000, aucun plafond d'appels simultanés | **Confirmé.** | Une seule lecture en vol par compte (les ouvertures simultanées attendent la même réponse) ; le cache retire ses lectures les plus anciennes au lieu de tout vider ; **un plafond de 50 appels simultanés vers Flaix par instance** (listes et états, suivi compris), au-delà la file attend. 3 tests unitaires. |
| 3 | **P1 — capacité du suivi** : 300 lectures par tour de 15 s = 20/s par instance ; 1 000 à 5 000 commandes en préparation demanderaient 67 à 333 lectures/s | **Confirmé — c'est une limite de conception, pas un bogue.** On ne peut pas la lever seuls : chaque lecture est un appel chez Flaix, et rien n'est convenu avec eux sur le débit. | Ce qui ne dépend que de nous : les paquets de dix attendus l'un après l'autre deviennent une **file** (un appel lent n'immobilise plus les neuf autres) ; le journal Railway dit **« Suivi Flaix EN RETARD »** (combien attendent, depuis quand) dès que le suivi ne suit plus ; les plafonds sont **réglables sans code** (`FLAIX_SUIVI_PAR_TOUR`, `FLAIX_SUIVI_CONCURRENCE`, `FLAIX_APPELS_SIMULTANES`), **valeurs par défaut inchangées**. Les monter attend l'accord de Flaix. |
| 4 | **P2 — dépendance aux quotas de Flaix** (pas de limite convenue, pas de 429 testé) | **Confirmé.** Hors code. | À demander à Flaix (voir plus bas). Le plafond d'appels simultanés empêche déjà d'ajouter des instances sans borne de concurrence par instance. |
| 5 | Rappels de note : 100 par tour (≈ 6,7/s) | **Confirmé, accepté.** Un rappel part 10 min après la remise : quelques tours de retard ne se voient pas. | — |
| 6 | Instrumentation (âge de la plus vieille lecture due, appels/s, latences, 429…) | **Retenu en partie.** | Le retard du suivi est dit dans le journal. Pas d'outil de métriques en place : le reste attend un tableau de bord (Sentry ou équivalent). |

## Ce que ça veut dire en vrai, pour Rémi

- **Aujourd'hui, une instance suit sans retard environ 300 commandes Flaix
  en préparation en même temps** (relues toutes les 15 s), ou environ 1 200
  commandes prêtes (relues toutes les minutes). Au-delà, rien ne casse et
  aucune commande n'est perdue, mais « prête » et les Live Activities
  **arrivent en retard**. Le journal Railway le dit désormais.
- **Pour 1 000 à 5 000 commandes en cours à la fois**, il faut l'une de ces
  trois choses, à voir avec Flaix :
  1. **une lecture groupée des états** (une requête pour 100 commandes au
     lieu de 100 requêtes) : le plus simple pour eux, et il divise la charge
     par cent ;
  2. **un webhook** quand une commande change d'état (écarté le 24/11 ; c'est
     pourtant ce qui supprime le polling) ;
  3. **un débit convenu par écrit** (N appels par seconde), puis monter
     `FLAIX_SUIVI_PAR_TOUR` / ajouter des instances, après un essai de charge
     sur une recette Flaix — **jamais contre la production Flaix**.
- Ne pas annoncer « état vérifié en 15 secondes » pour un très gros match
  avant cela (même règle que la capacité générale, REPRISE).

## Vérifications réellement lancées (30/11)

- Serveur : `pnpm run typecheck`, lint des fichiers touchés, Jest
  **1283/1283** (dont `limiteur.spec.ts` et 3 nouveaux tests de
  `commandes-client-flaix`).
- Intégration (PostgreSQL 18 + Redis 7 dans Docker) : **30 suites, 247/247**
  (nouveau test : 250 Live Activities actives).
- **Pas de test de charge** : ni contre Flaix (interdit sans accord), ni sur
  une recette (il n'y en a pas). Les plafonds sont vérifiés par tests, pas
  mesurés sous charge réelle.
