# Réponse à l'audit du contrôle de version de l'app du 22/12/2026 (Codex)

- **Audit :** `AUDIT_VERSION_APP_POPUP_2026-12-22.md` (fenêtre « Mets à jour BreakEat », ADR-0025). Il porte sur notre code seulement : rangé dans Git avec cette réponse.
- **Réponse :** Claude Code, 22/12/2026
- **Livré :** rien — aucun défaut relevé

## Verdict

Audit exact. Il ne relève aucun défaut : il confirme que le réglage en
production ne bloque personne et rappelle les limites déjà écrites dans
l'ADR-0025.

## Vérifié par nous (22/12, après la 1.7.181)

- `GET /api/v1/app/version` en production, **huit cas** (iOS et Android ×
  1.1.3, 1.1.4, 1.1.5, 1.1.6 — l'audit n'avait pas interrogé la 1.1.4) :
  1.1.6 → `a_jour` ; toutes les autres → `conseillee` ; `versionMinimale`
  vide partout. Personne n'est bloqué.
- Dans l'app (`App.expo.tsx`, `lib/version-app.ts`,
  `components/mise-a-jour-app.tsx`) : serveur muet ou réseau du stade → rien
  ne s'affiche ; « Plus tard » repousse de 3 jours (`RAPPEL_CONSEILLEE_MS`) ;
  la fenêtre ne s'ouvre JAMAIS pendant une commande Flaix, un paiement, une
  connexion ou sur la page d'un bon (`ECRANS_SANS_INTERRUPTION`) — point que
  l'audit ne cite pas.

## Sur les limites

| Limite citée | Réponse |
|---|---|
| Contrôle côté app, pas verrou serveur | Voulu (ADR-0025) : refuser une commande au serveur selon la version pénaliserait un client en plein match pour une raison qu'il ne comprend pas |
| Une build trop ancienne ne voit pas la fenêtre | Connu (ADR-0025) : la garde est arrivée par mise à jour à distance ; elle est publiée sur 1.1.3 à 1.1.6 |
| « Conseillée » ne garantit pas la disponibilité en store | D'accord ; non bloquant. **Ne régler une version MINIMALE qu'une fois la build vérifiée en ligne sur les deux stores** (règle déjà dans CLAUDE.md § 6) |
