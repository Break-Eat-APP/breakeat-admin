-- « NOTE TA COMMANDE » : DES ESSAIS BORNÉS (audit Codex du 30/11/2026).
--
-- Le rappel était marqué « envoyé » avant l'envoi : une panne passagère
-- d'Expo, ou aucun appareil inscrit, le perdait pour toujours. On compte
-- désormais les essais ratés (3 au plus) et l'heure du prochain essai.
--
-- Deux colonnes ajoutées, sans clé étrangère. La valeur par défaut d'un
-- entier est constante : PostgreSQL ne réécrit pas la table.
ALTER TABLE "suivis_commandes_flaix" ADD COLUMN "essais_relance_note" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "suivis_commandes_flaix" ADD COLUMN "relance_note_apres" TIMESTAMP(3);
