# Réponse à l'audit Rewards — Éclairs, paliers et QR codes (Codex, 06/12/2026)

- **Audit :** `AUDIT_REWARDS_ECLAIRS_PALIERS_QR_2026-12-06.md`
- **Réponse :** Claude Code, 06/12/2026, version 1.7.151 (accord de Rémi : « oui, corrige »)

| Point | Suite donnée |
|---|---|
| **P1 — Total TTC absent : perte définitive** | **Corrigé (1.7.151, BUG-2026-089).** `TOTAL_INCONNU` est désormais la seule raison provisoire : le balayage (chaque minute) réexamine les lignes « total inconnu » dont le suivi a reçu son total depuis, dans la fenêtre de 14 jours, et crédite une seule fois (prise conditionnelle de la ligne dans la transaction du crédit). Un total connu mais inférieur à un Éclair a sa propre raison, `MONTANT_TROP_FAIBLE`, définitive. Tests : `regles-rewards.spec.ts`, `rewards-eclairs.int-spec.ts` (« rattrape une commande remise avant que Flaix ne donne son total, une seule fois »). |
| **P1 — Portefeuille par lieu, pas par club** | **Maintenu, décision de Rémi** (ADR-0021, point 2 : « un plan par lieu »). Le cahier v2 décrivait un portefeuille de club ; la V1 a tranché pour le lieu, l'unité que le client voit dans l'app. À rouvrir si un club ouvre plusieurs buvettes BreakEat distinctes (aujourd'hui : 1 club = 1 lieu). |
| **P1 — Flaix, point de dépendance** | Constat partagé, rien à corriger chez nous : sans commande remontée par Flaix, aucun Éclair (Dôme, BUG-2026-085, en attente de Flaix). |
| P2 — Points saisonniers | Voulu (ADR-0021). L'échéance du 30 juin sera montrée dans l'écran Rewards avec le design en cours. |
| P2 — Fenêtre de 14 jours | Gardée. Une réconciliation manuelle (console super admin) reste à faire si un incident Flaix dépasse 14 jours. Noté dans REPRISE. |
| **P2 — Relecture du QR après l'état final** | **Corrigé (1.7.151)** : l'écran « Ta récompense » cesse de relire dès que la récompense est remise, refusée, annulée ou expirée. |
| P2 — Scan réel non validé | Juste. Essai à faire au comptoir sur le lieu de test (session expirée, réseau faible, QR proche de sa limite). Noté dans REPRISE. |
| P2 — Remboursements | Règle V1 assumée (ADR-0021) : pas de remboursement suivi après remise. |

**Tests lancés pour cette réponse :** serveur 1 419/1 419, intégration 265/265 (PostgreSQL 18), typage et lint ; app 349/349, tsc, lint.
