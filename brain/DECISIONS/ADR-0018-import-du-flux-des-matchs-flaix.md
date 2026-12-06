# ADR-0018 — Les matchs viennent du flux Flaix, importé toutes les 10 minutes

- **Date :** 24/11/2026
- **Statut :** ACCEPTÉE
- **Décidée par :** Rémi (« Oui, construis-le », 24/11), instruite par l'agent
- **Liée à :** cahier des charges B (`brain/FLAIX_FLUX_EVENEMENTS_CAHIER_DES_CHARGES.md`),
  ADR-0003 (un lien de commande par événement), ADR-0009 (points de retrait
  rattachés à la naissance)

## Contexte
Chaque match était saisi deux fois : dans Flaix, puis dans BreakEat (avec son
lien de commande collé à la main). Le 24/11, le développeur Flaix a livré le
flux B : `GET https://flaix.bo.synertic.net/api/public/lieux/<lieu>/evenements`,
public, sans donnée client, avec ETag.

## Décision
1. **Toutes les 10 minutes**, BreakEat lit le flux de chaque lieu passé à Flaix
   dont « l'identifiant du lieu côté Flaix » (`Venue.flaixVenueId`, admin) est
   rempli.
2. **Un événement se reconnaît à son identifiant Flaix** (`idInterne`, stocké
   dans `Event.flaixEventId`, unique par lieu). Un événement saisi à la main
   est **adopté** (même lien de commande, ou même heure à 3 h près, s'il est le
   seul candidat), jamais doublé.
3. **Flaix fait foi** sur le nom, les heures, le lien de commande et l'annulation.
   L'adversaire et l'affiche ne remplacent ce que le club a mis que si Flaix
   en donne. Un événement absent du flux n'est pas touché *(complété le 06/12/2026 : sauf s'il a déjà commencé, voir plus bas)* ; un événement
   terminé ou annulé chez BreakEat n'est plus modifié.
4. **Le lien de commande garde les étiquettes d'identité** (`[#mail]`…) : un
   lien neuf reçoit le modèle `firstname/lastname/mail/phone` ; un lien en
   place qui mène à la même page est conservé.
5. **L'heure d'ouverture de la commande vient de Flaix, match par match**
   (décision de Rémi du 25/11/2026 : « 08:30, on s'adapte à lui, plus
   simple »). `commande.ouvreLe` est importé dans `Event.ordersOpenAt` et
   l'emporte sur l'heure du lieu (`fenetre-commande.ts`, serveur ; l'app
   affiche l'heure de chaque match). Nulle chez Flaix : l'heure du lieu
   reprend. *Texte initial du 24/11 : l'heure restait celle du lieu.*
6. **Réglé par le club, lieu par lieu** (25/11/2026) : dans « Événements &
   configuration », il colle le lien de son calendrier Flaix, voit l'aperçu,
   puis active (`Venue.flaixFluxActif`). Nom, horaires et lien d'un
   événement importé sont verrouillés côté serveur. `FLAIX_FLUX_IMPORT`
   n'est plus qu'un interrupteur général de secours.
7. *(24/11, remplacé par le point 6)* **Mise en service prudente** : `FLAIX_FLUX_IMPORT=journal` par défaut (lit et
   journalise sans écrire) ; `actif` pour écrire, `arret` pour couper.

## Pourquoi
Une seule saisie, chez Flaix ; le calendrier BreakEat (saison, « À ne pas
manquer », rappels) reste juste sans effort. L'adoption évite les doublons
avec les matchs déjà saisis ; le mode journal permet de vérifier sur les vrais
lieux avant d'écrire.

## Ce que ça coûte
Une modification faite à la main dans BreakEat sur un événement importé (nom,
heure, lien) est écrasée au passage suivant. Une colonne de plus (`flaix_event_id`).
Une panne du flux fige le calendrier à son dernier état, sans alerte autre
que les journaux.

## Ce qui la remettrait en cause
- ~~L'ouverture par match~~ : tranché le 25/11, appliqué (point 5).
- Flaix change d'identifiant stable, ou retire les événements annulés du flux
  au lieu de les marquer.
- Le webhook E1 couvre un jour aussi les événements : l'import deviendrait un
  simple rattrapage.

## Où elle vit
`backend/src/modules/flaix/flux-matchs-flaix.ts` (règles, testées sans base),
`import-matchs-flaix.service.ts` (lecture et écriture),
`test/integration/import-matchs-flaix.int-spec.ts`, migration
`20261124_evenement_flaix`.

## Complément du 29/11/2026 — la fermeture suit Flaix, et « Click & Collect indisponible »

Demande de Rémi (28/11) : une fermeture de la commande décidée dans les
réglages de Flaix doit se voir dans l'app.

- L'import lit `commande.ouverte` **toutes les 5 minutes**.
- `false` **après** l'heure d'ouverture ferme la commande chez BreakEat
  (`Event.flaixCommandeFermeeLe`). `true` la rouvre.
- `false` **avant** l'heure d'ouverture est l'attente normale : on ne ferme
  rien.

Le club peut aussi cocher **« Click & Collect indisponible »** sur un événement,
quand l'affluence ne justifie pas le service. C'est un choix du club, pas de
Flaix : la coche reste modifiable sur un match importé.

Dans les deux cas, l'app le dit à la place de l'heure d'ouverture.

## Complément du 06/12/2026 — un événement terminé dans Flaix sort du flux

Constat (Rémi, 06/12) : « PLK » au Dôme, terminé dans Flaix, restait ouvert
dans l'app. Le flux réel ne liste que ce qui n'est pas fini
(`statut: "a_venir"`) : un événement terminé en **sort**, sans statut
« terminé ». La règle « un absent n'est pas touché » le laissait ouvert
jusqu'à sa fin prévue, et sa fiche importée ne se modifie que dans Flaix.

- Un événement **importé**, **déjà commencé**, pas encore fini chez BreakEat,
  ni terminé ni annulé, et **absent du flux** : sa fin est ramenée à
  maintenant (`deciderDisparus`, à chaque passage, y compris sur un 304).
- **Avant son début**, un absent n'est toujours pas touché.
- Le statut ne change pas : remis dans le flux par Flaix, l'événement
  retrouve sa fin et sa commande rouvre.
- **Hypothèse** : Flaix garde un événement en cours dans son flux jusqu'à ce
  qu'on le termine. Si ce n'était pas le cas, la commande se fermerait au
  coup d'envoi : ce complément serait alors à revoir (lire plutôt un statut
  « terminé », si Flaix en ajoute un).
- La fiche d'un événement importé garde ses horaires verrouillés ; pour
  fermer tout de suite, le club choisit le statut « Terminer ».

## Confirmation du 06/12/2026 — Flaix est propriétaire de la date, de l'heure et de l'ouverture

Rémi : « l'heure d'ouverture et la date sont gérées seulement par Flaix. Flaix
est propriétaire de cette configuration ; le super admin et l'application font
remonter les informations qu'ils lisent dans Flaix. » Le point 6 (horaires
verrouillés pour un événement importé) vaut aussi pour le super admin. Une
modification d'horaire dans la console, envisagée le même jour, est écartée.
L'heure d'ouverture du lieu (`Venue.ordersOpenAt`) ne sert que si Flaix n'en
donne pas. Seuls gestes côté BreakEat : suspendre, annuler, terminer.
