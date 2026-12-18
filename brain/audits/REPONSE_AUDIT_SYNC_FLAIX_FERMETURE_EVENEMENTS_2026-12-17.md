# Réponse à l'audit de la synchronisation Flaix du 17/12/2026 (Codex)

- **Audit :** [`AUDIT_SYNC_FLAIX_FERMETURE_EVENEMENTS_2026-12-17.md`](AUDIT_SYNC_FLAIX_FERMETURE_EVENEMENTS_2026-12-17.md), commits audités `317ed81` (1.7.173) et `42c41c2`
- **Réponse :** Claude Code, 18/12/2026, à la demande de Rémi
- **Livré en :** 1.7.174 (18/12) — aucun bug ; les deux améliorations acceptées par Rémi (« Les deux ») : le rouge, la fraîcheur de la synchronisation

## Verdict de l'audit

Codex juge la synchronisation « bien construite pour son périmètre » :
identifiant Flaix stable, aucun doublon (contrainte unique), commande fermée
et rouverte suivies, et le clic sur « Commander » relit la base au serveur,
donc refuse une commande fermée même si l'écran du client est ancien. Ses
tests ciblés : 142 réussis.

## Constat par constat

| # | Constat | Vérifié | Réponse |
|---|---|---|---|
| 1 | Seule la commande de l'ÉVÉNEMENT est suivie, pas les créneaux de retrait ni leur capacité | Confirmé | **Voulu** (`CLAUDE.md` § 4, ADR-0028) : Flaix tient les créneaux ; BreakEat n'en invente ni n'en affiche aucun. Fermer « la buvette Nord de 19 h à 19 h 30 » reste dans Flaix, qui refuse lui-même la commande |
| 2 | « Fermé dans Flaix » est gris dans la console, « Commande fermée » orange dans l'app ; le rouge est réservé à « annulé », « suspendu », « lien manquant » | Confirmé (`apps/admin/src/lib/statut-evenement.ts`, ton `ferme` ; `saison.screen.tsx`) | **Choix produit, question posée à Rémi** : le gris dit « fermé, normal » (comme « Terminé »), le rouge « arrêté, anormal ». Passer au rouge est un changement visible : captures et accord avant |
| 3 | Une minute est une cible : + durée des appels (séquentiels, 10 s de délai max chacun) + cache public de 15 s → environ 1 min 15 s le jour du match | Confirmé (`DELAI_REPONSE_MS`, `CacheCourt` 15 s) | Accepté. Cinq lieux Flaix aujourd'hui, réponses mesurées sous une seconde : un tour tient largement dans la minute. Le backend tourne sur **une seule instance Railway** (`railway.json`, pas de réplicas) ; pendant un redéploiement, deux peuvent se chevaucher quelques secondes — la contrainte unique empêche tout doublon. À revoir si les lieux se comptent par dizaines |
| 4 | Flaix en panne : le dernier état connu reste servi ; la console ne montre ni la dernière lecture réussie ni l'erreur | Confirmé | **Voulu pour la panne** (ADR-0018 : une panne de Flaix n'arrête rien, et Flaix refuse lui-même une commande fermée). **Manque réel pour le club** : « dernière synchronisation réussie » et la dernière erreur dans « Événements & configuration ». Proposé à Rémi |
| 5 | Un événement retiré du flux AVANT son début n'est pas annulé | Confirmé | Connu (règle du 06/12, piège noté dans `REPRISE.md` en 1.7.173) : à demander à Flaix — `statut: annule` plutôt que de retirer l'événement |

## Recommandations de l'audit

1. Vocabulaire et cible : c'est la commande de l'événement entier (point 1).
2. Le rouge : en attente de la décision de Rémi.
3. Fraîcheur dans la console : proposée.
4. Mesures et verrou distribué : pas nécessaire avec une instance ; à revoir si l'on passe à plusieurs.
5. Test en préproduction : il n'y en a pas (BUG-2026-014) ; le scénario a été joué minute par minute contre un faux Flaix et contre le vrai flux en lecture (CHANGELOG 1.7.173). Reste l'essai sur un vrai match.

## Tests

Aucun code changé : rien relancé pour cette réponse. À la livraison de la
1.7.173 : serveur 1492 / 118, intégration 286 / 37, typage et lint.
