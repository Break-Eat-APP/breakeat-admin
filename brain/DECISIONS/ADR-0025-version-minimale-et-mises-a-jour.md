# ADR-0025 — La version de l'app : une version minimale pilotée par le serveur, et des mises à jour à distance appliquées sans attendre

- **Date :** 07/12/2026
- **Statut :** ACCEPTÉE — serveur, back-office et app 1.7.155 (en ligne et publiée le 07/12)
- **Décidée par :** Rémi (« un système de Force Update / Minimum Supported Version, piloté depuis le backend », 07/12/2026)
- **Liée à :** règle de version de `CLAUDE.md` § 6 (`runtimeVersion` = version de l'app)

## Contexte
Rémi publie des mises à jour à distance et des builds, mais « les clients ont
toujours les anciennes versions ». Deux causes distinctes :
1. **Les mises à jour à distance** (1.7.x) sont téléchargées au lancement mais
   ne s'appliquent qu'au lancement SUIVANT (`expo-updates`). Un client qui
   laisse l'app en arrière-plan garde l'ancienne des jours.
2. **Les builds** (1.1.3 → 1.1.6) : un client qui ne met pas à jour depuis le
   store garde une build ancienne ; quatre runtimes sont servis en parallèle
   (« quatre publications »), et rien ne permettait de les arrêter.

## Décision
1. **Version minimale et version conseillée, par plateforme, réglées dans le
   back-office** (SUPER_ADMIN, « Application » → « Version de l'app »),
   stockées dans `app_settings` (clé `version_app`, portée GLOBALE) — pas de
   table, pas de migration. Il s'agit de la version NATIVE (celle de la build),
   lue par l'app dans `Updates.runtimeVersion`.
2. **`GET /api/v1/app/version?plateforme=&version=` est public** (l'app le lit
   avant la connexion) et rend `a_jour | conseillee | obligatoire`. La règle
   est côté serveur, pure et testée (`version-app/regles-version-app.ts`) ;
   lue au plus toutes les 30 s par instance.
3. **Obligatoire** : écran « Mets à jour BreakEat » sans « Plus tard ». Un
   seul échappement, **« J'ai une commande en cours »** : l'écran se retire
   30 minutes et « Mes commandes » s'ouvre — une commande ne se perd jamais
   derrière une mise à jour (règle absolue n° 1). **Conseillée** : proposée,
   « Plus tard » la repropose dans 3 jours (une version plus récente tout de
   suite).
4. **Rien ne bloque par défaut** : sans réglage, sur le web, sans version
   lisible, sans réseau ou si le serveur ne répond pas, l'app passe.
5. **Jamais pendant une commande, un paiement, une récompense ou une
   connexion** : l'écran attend que le client en sorte.
6. **Mises à jour à distance** : l'app cherche et télécharge à chaque retour
   au premier plan, et **se relance d'elle-même** quand le client revient
   après **10 minutes d'absence**, hors des mêmes écrans — elle repart alors
   sur l'accueil.

## Conséquences
- ⚠️ **Ne régler une version minimale qu'une fois la build EN LIGNE sur le
  store de la plateforme** (pas seulement envoyée à la vérification) : sinon
  le client est bloqué sans rien à installer. Le back-office le rappelle.
- La garde est en JavaScript : elle n'atteint une build que par mise à jour à
  distance. Les builds 1.1.3 à 1.1.6 la reçoivent avec la 1.7.155 ; une build
  plus ancienne (qui ne reçoit plus rien) ne peut pas être bloquée.
- Le client qui revient après 10 minutes peut retrouver l'accueil au lieu de
  l'écran qu'il avait laissé (relance). Accepté : c'est ce que fait déjà un
  lancement complet.
- Une fois les anciennes builds arrêtées par la version minimale, on peut
  cesser de publier pour leurs runtimes (moins que quatre publications).
