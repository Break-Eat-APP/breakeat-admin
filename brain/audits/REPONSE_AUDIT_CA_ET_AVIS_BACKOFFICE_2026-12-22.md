# Réponse à l'audit du CA et des avis du back-office du 22/12/2026 (Codex)

- **Audit :** `AUDIT_CA_ET_AVIS_BACKOFFICE_2026-12-22.md`. Il porte sur notre code seulement : rangé dans Git avec cette réponse.
- **Réponse :** Claude Code, 22/12/2026, à la demande de Rémi (« corrige le nécessaire »)
- **Livré en :** 1.7.182 (BUG-2026-101) — serveur et console ; rien sur les téléphones

## Verdict

Audit exact sur ses trois constats, vérifiés dans le code. Le troisième est un
peu plus large que décrit.

## Constat par constat

| # | Constat | Vérifié | Réponse |
|---|---|---|---|
| 3 | Rattachement des avis Flaix moins strict que celui des ventes | **Confirmé, et plus large** : la console d'un club gardait un avis dont le MATCH était aussi importé chez un autre club, et un avis rattaché par le seul LIEU sans vérifier qu'un autre club ne portait pas le même lieu Flaix ; le back-office écrasait un doublon dans une `Map` | **Corrigé** : avis et ventes partagent `chargerRattachement` (`flaix/ventes-flaix.ts`) — un repère qui mène à deux de nos lieux ne tranche pas, l'avis n'est rangé chez aucun club (le back-office le montre « sans club »). Test d'intégration de collision (match et lieu), qui échouait sur l'ancien code |
| 2 | Avis plafonnés ; moyenne d'un club sur 5 000 notes Flaix | Confirmé | **Moyenne corrigée** : la répartition compte TOUTES les notes du club, groupées en base (repère × étoiles). **Listes** : toujours les 500 (club) / 1 000 (back-office) plus récents — loin d'être atteints ; la pagination viendra quand le volume l'exigera |
| 1 | La Comptabilité ne compte pas Flaix | Confirmé — **voulu** (ADR-0026 : la comptabilité est ce que BreakEat a encaissé) | **Dit à l'écran** : « Cette page compte ce que BreakEat a encaissé. Les N commandes passées via Flaix (X € TTC) n'y figurent pas… » avec le lien vers le tableau de bord ; affiché seulement quand il y a des ventes Flaix. Capture montrée à Rémi |
| 4 | Comparer un match réel au relevé Flaix | D'accord | À faire avec Rémi, sur un match récent, en lecture seule |

## Tests

Serveur **1516 / 122** ; intégration **298 / 38** sur base jetable (2
nouveaux : collision de repères, moyenne sur toutes les notes — ce dernier
passait déjà sur l'ancien code, l'écart n'apparaissant qu'au-delà de 5 000
avis) ; console **77 / 10**, typage et lint.
