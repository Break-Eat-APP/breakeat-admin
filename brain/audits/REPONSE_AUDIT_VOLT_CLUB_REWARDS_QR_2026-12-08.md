# Réponse à l'audit « VOLT CLUB, Éclairs, défis et QR » (08/12/2026)

- **Audit :** [`AUDIT_VOLT_CLUB_REWARDS_QR_2026-12-08.md`](AUDIT_VOLT_CLUB_REWARDS_QR_2026-12-08.md) (Codex, 08/12/2026), mené sur l'étape 3 de VOLT CLUB encore en cours d'écriture (non commitée).
- **Réponse :** Claude, 08/12/2026, livrée avec la 1.7.161.

## Les deux points P2 : corrigés dans la 1.7.161

| Point | Fondé ? | Ce qui change |
|---|---|---|
| L'état d'erreur de l'écran VOLT CLUB disait « Tire vers le bas pour réessayer », hors de toute liste qui défile : le geste ne faisait rien | Oui | Un bouton **« Réessayer »** remplace la consigne (`apps/mobile/src/screens/volt-club.screen.tsx`). |
| Les cartes à révéler n'étaient gardées qu'en mémoire : une app fermée entre le gain et l'écran VOLT CLUB perdait la révélation | Oui | Elles sont aussi gardées **sur le téléphone**, par lieu (`volt_club_a_reveler:<lieu>`, `restaurerNouvelles` dans `apps/mobile/src/lib/volt-club.ts`), relues par l'écran du lieu et par l'écran VOLT CLUB, effacées une fois montrées. Test : `lib/__tests__/volt-club.test.ts` (« retrouve les cartes à révéler après une fermeture de l'app »). Gardées par lieu, pas par compte : l'écran ne révèle que les cartes que le serveur dit gagnées par le compte connecté. |

## « À garder à l'esprit » : l'attribution se fait à la lecture

C'est voulu (ADR-0027, calcul à la lecture comme les blasons). Le client voit
ses nouvelles cartes en ouvrant « Mon VOLT » du lieu ou VOLT CLUB ; l'entrée
VOLT CLUB annonce alors « N nouvelles cartes ». Pousser une notification au
moment de la remise demanderait un calcul dans le balayage des crédits :
non demandé, à décider par Rémi si l'usage le réclame.

## « À confirmer côté exploitation »

Exact, et déjà écrit dans le cahier (`brain/rewards/VOLT_CLUB.md`, « Points
ouverts ») : sans suivi Flaix remis et crédité, ni programme ouvert, pas de
carte ; les commandes d'essai comptent comme les autres. La recette proposée
(un achat de test Flaix dans un lieu de test, la remise, puis le solde et
l'album du même compte) reste à faire sur l'app en ligne.

## Le reste

Les constats sur l'identité du compte (cumuls par `userId`, un compte Apple
« relais » distinct d'un compte Gmail) et sur les deux QR (carte membre
`/c` qui ne dépense rien, QR de remise `/r`) confirment le fonctionnement
voulu : rien à changer.
