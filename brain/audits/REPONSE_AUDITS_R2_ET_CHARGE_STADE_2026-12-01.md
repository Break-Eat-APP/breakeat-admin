# Réponse aux deux rapports Codex du 01/12/2026 : R2 en réel, charge à 2 000 ouvertures

- **Rapports :** [`AUDIT_R2_IMAGES_REEL_1_7_108_2026-12-01.md`](AUDIT_R2_IMAGES_REEL_1_7_108_2026-12-01.md)
  et [`AUDIT_CHARGE_STADE_2000_OUVERTURES_RESEAU_2026-12-01.md`](AUDIT_CHARGE_STADE_2000_OUVERTURES_RESEAU_2026-12-01.md).
- **Réponse :** Claude Code, le 01/12/2026. Livraisons : 1.7.110 à 1.7.113.

## R2 en réel

| Point | Suite |
|---|---|
| R2 fonctionne en production (écriture + lecture publique) | Confirmé. Puis passage à un domaine à soi, `breakeat-media.com` (acheté chez Cloudflare, `breakeatapp.com` restant chez Wix) : `STORAGE_PUBLIC_URL` d'abord mal posée (`images.…`, inexistant), corrigée par Rémi ; `/ready` vert depuis 17:39. Le contrôle se refait seul après un échec (1.7.110). |
| En-têtes d'une vraie image (type, cache) non vérifiés | Ouvert : à faire au premier dépôt réel de Rémi (deux lectures, `CF-Cache-Status: HIT` à la seconde). |
| Fichiers `diagnostic/` jamais supprimés | **Fait le 01/12** : règle de cycle de vie posée et active par Rémi (préfixe `diagnostic/`, suppression après 7 jours). |

## Charge à 2 000 ouvertures

| Constat | Suite |
|---|---|
| p95 ~11 s pour afficher les lieux | **1.7.111** : la liste ne porte plus le calendrier (75 % du poids). **1.7.112** : la même liste préparée une fois pour tout un stade — banc local de ~520 à ~5 500 req/s, p95 13 ms. |
| La recherche large (50 lieux) s'effondre | 20 lieux au plus, bornés avant la copie ; une lettre seule ne cherche rien (1.7.111). |
| Démarrage : toutes les requêtes en même temps | Visite, jeton push, favoris et cloche décalés de 3 à 6 s, au hasard (1.7.112). |
| Premier affichage | Copie locale des derniers lieux (1.7.112) ; la liste attend la position au lieu de demander une liste vide qui effaçait la copie (1.7.113). |
| Polices attendues avant l'affichage | Écarté pour l'instant : polices intégrées à l'app, gain faible, risque de saut de police. À mesurer sur téléphone. |
| Mesures sur une préproduction | Non fait : pas de préproduction (décision et coût Railway : Rémi). Aucun chiffre de capacité en production. |
