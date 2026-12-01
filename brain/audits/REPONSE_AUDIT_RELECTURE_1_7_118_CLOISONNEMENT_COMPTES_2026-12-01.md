# Réponse à la relecture Codex de 1.7.118 — cloisonnement des comptes à l'écran

- **Rapport :** [`AUDIT_RELECTURE_1_7_118_CLOISONNEMENT_COMPTES_2026-12-01.md`](AUDIT_RELECTURE_1_7_118_CLOISONNEMENT_COMPTES_2026-12-01.md).
- **Réponse :** Claude Code, le 01/12/2026. Livraison : **1.7.119**.

## P2 — état d'écran et réponses réseau : confirmé, corrigé

**Exact.** 1.7.118 rangeait les copies par compte, mais les écrans restés
montés gardaient ce qu'ils montraient, et une réponse partie sous le compte A
pouvait arriver après la connexion de B, s'afficher et s'écrire dans la copie
de B. BUG-2026-078 restait donc ouvert ; il est fermé par 1.7.119 (sous
réserve du test sur téléphone).

**La correction suit la recommandation de Codex** — le changement de compte
est une nouvelle session pour l'écran :

- **`lib/garde-compte.ts` (`useGardeCompte`)** : à tout changement de compte,
  l'écran est vidé dans un effet de mise en page (AVANT l'affichage) ; le
  compte courant est mis à jour pendant le rendu ; `estToujours(compteDeDépart)`
  dit si une réponse appartient encore au compte courant.
- **Accueil** : le compte de départ est capturé au lancement de chaque
  lecture ; une réponse (ou une erreur) d'un autre compte est ignorée, et la
  copie est écrite sous le compte de DÉPART, jamais sous `compteRef` au moment
  de la réponse. Au changement : lieux, « À ne pas manquer » et indicateurs
  (`serveurAReponduRef`, `prepareRef`) remis à zéro, lecture relancée pour le
  nouveau compte ; « À ne pas manquer » se relit aussi au changement de
  compte.
- **Calendrier** : au changement, la fiche affichée, le match choisi, le
  profil et la demande de coordonnées sont vidés ; l'écran montre un
  chargement, puis la fiche du nouveau compte. **En cas d'échec, un état
  neutre (« Impossible de charger ce lieu »)**, jamais l'ancienne fiche.
  `chargerFiche` rend toujours la fiche à qui l'attend, mais l'écran ne la
  pose que si le compte n'a pas changé.

## Effacement non atomique — confirmé, corrigé

Une écriture de copie commencée avant la déconnexion pouvait finir après
`multiRemove` et recréer `…:A`. **Corrigé** : `fiches-sur-telephone.ts` et
`lieux-recents.ts` tiennent une génération, incrémentée à chaque effacement ;
une écriture renonce si un effacement est passé pendant sa lecture, et
s'efface elle-même s'il est passé pendant son écriture.

## Tests ajoutés

- **`garde-compte.test.tsx`** — rendu React réel (`react-test-renderer`) :
  A affiche un match privé ; A relance une lecture qui reste en attente ; B se
  connecte → écran vidé avant toute réponse ; B répond, PUIS la réponse de A
  arrive → l'écran montre B, et rien de A n'est écrit sous B. Aussi : A →
  déconnexion avec lecture B en panne → rien de A à l'écran ; même compte →
  rien n'est vidé. **Vérifié qu'il échoue sans la garde.**
- **Écriture retardée** : `lieux-recents.test.ts` (écriture encore en cours
  pendant la déconnexion, posée 20 ms après) et `fiches-sur-telephone.test.ts`
  (écriture commencée avant la déconnexion) → aucune copie recréée. **Vérifié
  que le premier échoue sans la génération.**
- App : **270/270**, `tsc`, lint.

**Vu dans l'aperçu web** : même compte, calendrier affiché 0,8 s après le
toucher (serveur ralenti à 5 s) ; « Se déconnecter » depuis le profil → jeton
ET copies (`…:u1`) effacés, retour à la connexion.

**Pas couvert** : les écrans complets ne sont pas rendus dans Jest (ils
dépendent de la navigation, de la position, etc.) — c'est le mécanisme
commun aux deux écrans qui l'est. Le changement de compte SANS déconnexion
n'a pas pu être joué dans l'aperçu (il impose son compte à chaque
chargement). **Test sur téléphone** (changement de compte, hors ligne) : à
faire.

## Processus

Exact : pas d'auto-audit Claude pour 1.7.118. Pour 1.7.119, l'auto-audit est
cette réponse même (ce qui est testé, ce qui ne l'est pas, où regarder) ;
la règle de `brain/AGENTS.md` est rappelée pour les prochaines livraisons de
sécurité.

## Hors périmètre, à noter

Les **favoris** du téléphone (`break_eat_favoris`) ne sont pas rangés par
compte : ce sont des lieux publics choisis par la personne, pas des données
privées de groupe — mais un autre compte voit les favoris du précédent sur
le même téléphone. À décider avec Rémi (ils sont aussi gardés côté serveur
depuis 1.7.42).
