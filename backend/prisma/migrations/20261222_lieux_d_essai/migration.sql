-- LES LIEUX D'ESSAI DEVIENNENT UN RÉGLAGE (22/12/2026, 1.7.184).
--
-- Jusqu'ici, un lieu d'essai était reconnu à son NOM, écrit dans le code
-- (« Marie-Marvingt », « Le Mans FC », « Marcel-Michelin »). Le lieu « Les
-- Tigres de miami », un essai lui aussi, n'y figurait pas : ses commandes
-- comptaient dans le chiffre d'affaires. Et retirer un nom de la liste, le
-- jour où le lieu passe en réel, aurait fait compter d'un coup toutes ses
-- commandes de test.
--
-- Deux colonnes, posées par le super admin dans le back-office :
--  · lieu_d_essai   : ce lieu est (ou a été) un lieu d'essai ;
--  · essai_jusqu_au : s'il est renseigné, seules les commandes passées AVANT
--                     cette date sont écartées ; vide, toutes le sont.
--
-- Ajout de colonnes, avec une valeur par défaut : aucune ligne n'est perdue.
-- Les lieux d'essai connus sont repris tels quels (mêmes noms qu'avant, plus
-- les Tigres), pour que les chiffres ne bougent pas à la mise en ligne — sauf
-- les Tigres, qui en sortent.
ALTER TABLE "venues"
  ADD COLUMN "lieu_d_essai"   BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "essai_jusqu_au" TIMESTAMP(3);

UPDATE "venues"
   SET "lieu_d_essai" = true
 WHERE lower("name") LIKE '%marvingt%'
    OR lower("name") LIKE '%le mans fc%'
    OR lower("name") LIKE '%michelin%'
    OR lower("name") LIKE '%tigres de miami%';
