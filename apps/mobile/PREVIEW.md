# 👀 Prévisualiser l'app sur iPhone / iPad (sans Mac, sans build natif)

Deux façons de voir le visuel. **Le web est recommandé** (le plus fiable, via un simple lien
dans Safari ; build web déjà validé). Expo Go donne un rendu natif plus fidèle mais demande
d'aligner des versions (verrous Expo Go).

> ⚠️ **`index.expo.js` → `App.expo.tsx` EST L'APP RÉELLE, sur toutes les plateformes**
> (web, iOS, Android, builds EAS et mises à jour à distance) : c'est le `"main"` de
> `package.json`. `index.js` / `App.tsx` / `root-navigator.tsx` ne sont **jamais livrés** :
> y corriger un bug ne change rien (CLAUDE.md § 7). Cette page disait l'inverse jusqu'au
> 04/12/2026 — une relecture Codex s'y est trompée et a cherché les branchements au mauvais
> endroit.
>
> Aperçu web contre la production : le serveur refuse l'origine `localhost` (CORS) ; il
> faut le serveur local (prérequis ci-dessous) pour voir des données.

---

## Prérequis communs
1. **Backend lancé** (Docker Postgres/Redis up) :
   ```
   corepack pnpm --filter @break-eat/backend start:dev
   ```
2. **iPhone/iPad et PC sur le même Wi-Fi.**
3. **Trouver l'IP LAN du PC** : `ipconfig` → ligne « Adresse IPv4 » (ex. `192.168.1.23`).
4. **Pointer l'app vers le backend** : dans `src/lib/config/env.ts`, mettre l'IP du PC :
   ```ts
   API_URL: ... ?? 'http://192.168.1.23:3000/api/v1',
   ```
5. **Autoriser l'origine du preview côté CORS** : dans `backend/.env`, ajouter `:8081` à
   `CORS_ORIGINS` (sinon le navigateur bloque les appels API) :
   ```
   CORS_ORIGINS=...,http://localhost:8081,http://192.168.1.23:8081
   ```
   Puis relancer le backend.

---

## Option A — Web (recommandé, via un lien) ✅
```
corepack pnpm --filter @break-eat/mobile preview -- --web
# ou : cd apps/mobile && npx expo start --web
```
- Ça ouvre l'app dans le navigateur du PC.
- Sur l'**iPhone/iPad** : ouvre Safari → `http://<IP-DU-PC>:8081`.
- (Windows peut demander d'autoriser Node dans le pare-feu → accepter « Réseaux privés ».)

## Option B — Expo Go (rendu natif fidèle)
1. Installer **Expo Go** (App Store) sur iPhone/iPad.
2. ```
   cd apps/mobile && npx expo start
   ```
3. Scanner le QR (appareil photo iOS) ou ouvrir le lien `exp://…`.
- ⚠️ **Expo Go ne peut PAS ouvrir cette app.** `react-native-vision-camera` et le
  module natif Live Activity sont compilés dans le binaire : Expo Go, qui embarque
  un jeu de modules figé, ne les contient pas. Il faut un **client de
  développement** :
  ```
  eas build --profile development --platform ios
  ```
- ⚠️ Le projet est sur **Expo SDK 57 / React Native 0.86.2** depuis le 25/08/2026.
  Toute consigne d'aligner les dépendances « sur le SDK 53 » est **périmée** et
  casserait la build. Pour ajouter un paquet : `npx expo install <paquet>`,
  jamais `pnpm add` — pnpm résout la dernière version publiée, incompatible avec
  le SDK en place.
- L'**option Web** reste le chemin le plus rapide pour un aperçu, sans build native.

---

## Ce qu'on voit / ne voit pas dans le preview
- ✅ Écran **Lieux** (recherche + géoloc*), **Connexion/Inscription**, **Mes commandes**,
  **Profil**, barre d'onglets, thème blanc/orange, cartes ombrées.
- ⛔ Le scan QR, et le **handoff Flaix** (EventHome) = écrans stub (non prévisualisables).
- *Géoloc : sur web, le navigateur demande la position ; en Expo Go, fallback liste/recherche
  tant que le module natif n'est pas installé.
