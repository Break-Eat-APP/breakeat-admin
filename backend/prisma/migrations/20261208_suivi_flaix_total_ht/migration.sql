-- Les ventes Flaix dans le CA du back-office (08/12/2026, Rémi : « ce sont la
-- même société, je veux que mes commandes et le CA augmentent lorsque Flaix
-- fait remonter des commandes »). Le TTC est déjà gardé (05/12) ; le HT, déduit
-- des lignes Flaix taux par taux, l'accompagne.
-- Rien de destructif : une colonne facultative, sans clé étrangère.
ALTER TABLE "suivis_commandes_flaix" ADD COLUMN "total_ht_centimes" INTEGER;
