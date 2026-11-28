-- « CLICK & COLLECT INDISPONIBLE » ET LA FERMETURE DÉCIDÉE DANS FLAIX (28/11/2026).
--
-- click_collect_indisponible : coché par le club sur un événement sans assez
--   d'affluence pour monter le service. Faux par défaut : rien ne change pour
--   les événements existants.
-- flaix_commande_fermee_le : posé par l'import quand Flaix dit la commande
--   fermée après son heure d'ouverture ; remis à NULL quand il la rouvre.
ALTER TABLE "events" ADD COLUMN "click_collect_indisponible" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "events" ADD COLUMN "flaix_commande_fermee_le" TIMESTAMP(3);
