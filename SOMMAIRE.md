# Sommaire — tous les documents de BreakEat, classés

> **Mis à jour le 04/12/2026** (version 1.7.126 : compte rendu du 04/12, `apps/mobile/PREVIEW.md`, audits Codex du jour ; PROJECT.md et PROGRESS.md créés le 04/12). Ce fichier se met à jour avec
> les autres documents, à chaque livraison notable (CLAUDE.md § 3).
>
> Aucun document n'a été déplacé pour ce classement : les liens entre eux
> restent valables. Un document dépassé est signalé ici, avec ce qui le
> remplace.

---

## Par où commencer — selon qui tu es

**Un développeur qui reprend le projet**
1. [`README.md`](README.md), puis [`GUIDE_DEVELOPPEMENT/README.md`](GUIDE_DEVELOPPEMENT/README.md) — la vue d'ensemble, comment lancer.
2. [`REPRISE.md`](REPRISE.md) — l'état réel : ce qui tourne, ce qui reste, les pièges du moment.
3. [`GUIDE_DEVELOPPEMENT/CARTE_DU_CODE.md`](GUIDE_DEVELOPPEMENT/CARTE_DU_CODE.md) — où se trouve quoi.
4. [`brain/ARCHITECTURE.md`](brain/ARCHITECTURE.md) et [`brain/DOMAIN_MODEL.md`](brain/DOMAIN_MODEL.md).
5. [`brain/DEPLOIEMENT.md`](brain/DEPLOIEMENT.md) avant de pousser quoi que ce soit.

**Un agent IA (Claude Code, Codex, Cursor…)**
1. [`CLAUDE.md`](CLAUDE.md) — les règles absolues et les pièges déjà payés. **Obligatoire.**
2. [`REPRISE.md`](REPRISE.md), section « ÉTAT AU … — LIRE D'ABORD ».
3. Puis le parcours du développeur ci-dessus.

**Un acheteur, un investisseur, un auditeur**
1. [`brain/PRODUCT_VISION.md`](brain/PRODUCT_VISION.md) — ce que fait le produit, pour qui.
2. [`GUIDE_DEVELOPPEMENT/PHASES_DE_DEVELOPPEMENT.docx`](GUIDE_DEVELOPPEMENT/PHASES_DE_DEVELOPPEMENT.docx) — l'historique complet des phases et des versions, en un document Word (régénéré à chaque mise à jour).
3. [`brain/ARCHITECTURE.md`](brain/ARCHITECTURE.md) et [`brain/SECURITE.md`](brain/SECURITE.md) — comment c'est construit, ce qui protège.
4. [`brain/audits/`](brain/audits/) — les audits externes (Codex) et nos réponses.
5. [`brain/DECISIONS/`](brain/DECISIONS/README.md) — pourquoi les grands choix ont été faits.

---

## 1. Démarrer et suivre le projet

| Document | Rôle |
|---|---|
| [`README.md`](README.md) | Présentation du dépôt, les deux orthographes (BreakEat / Break Eat) |
| [`CLAUDE.md`](CLAUDE.md) | Règles permanentes pour les agents IA ; liste des documents à tenir |
| [`PROJECT.md`](PROJECT.md) | **Le projet en une page** (04/12) : ce que c'est, les morceaux, comment on travaille — point d'entrée d'une reprise |
| [`PROGRESS.md`](PROGRESS.md) | **L'avancement en une page** (04/12) : la priorité du moment, ce qui est fait, ce qui attend Rémi |
| [`REPRISE.md`](REPRISE.md) | **L'état courant**, les sujets ouverts, les pièges — lu en premier à chaque session |
| [`CHANGELOG.md`](CHANGELOG.md) | Chaque livraison, avec son *pourquoi* et ses tests |
| [`brain/ROADMAP.md`](brain/ROADMAP.md) | Les phases et la ligne de chaque version |
| [`GUIDE_DEVELOPPEMENT/README.md`](GUIDE_DEVELOPPEMENT/README.md) | Le guide de reprise : monorepo, technos, lancement |
| [`GUIDE_DEVELOPPEMENT/PHASES_DE_DEVELOPPEMENT.docx`](GUIDE_DEVELOPPEMENT/PHASES_DE_DEVELOPPEMENT.docx) | Tout l'historique en Word ; généré par `generer-phases-docx.js` |

## 2. Produit

| Document | Rôle |
|---|---|
| [`brain/PRODUCT_VISION.md`](brain/PRODUCT_VISION.md) | La vision, les utilisateurs, la promesse |
| [`brain/PRODUCT_VALIDATION.md`](brain/PRODUCT_VALIDATION.md) | Le contrat de validation produit (mai 2026) |
| [`brain/DESIGN_SYSTEM.md`](brain/DESIGN_SYSTEM.md) | Principes d'interface ; **le ticket « Mes commandes »** et les blasons (30/11) |
| [`brain/CALENDRIER_SAISON.md`](brain/CALENDRIER_SAISON.md) | Spécification d'origine du calendrier de la saison (26/10) — développé depuis ; section « Évolutions du 01/12/2026 » (rangées, fiche seule source, préparation au toucher) ; l'état réel est aussi dans la carte du code et le manuel |

## 3. Architecture et code

| Document | Rôle |
|---|---|
| [`brain/ARCHITECTURE.md`](brain/ARCHITECTURE.md) | Comment c'est construit : apps, serveur, Flaix, temps réel, notifications, tâches planifiées |
| [`GUIDE_DEVELOPPEMENT/CARTE_DU_CODE.md`](GUIDE_DEVELOPPEMENT/CARTE_DU_CODE.md) | Où se trouve quoi, fichier par fichier |
| [`brain/ENGINEERING_MANUAL.md`](brain/ENGINEERING_MANUAL.md) | La notice technique, bloc par bloc, avec les leçons de chaque période |
| [`brain/AGENTS.md`](brain/AGENTS.md) | Qui fait quoi (Rémi, Claude Code, Codex), comptes rendus, audits croisés |

## 4. Données et commandes

| Document | Rôle |
|---|---|
| [`brain/DOMAIN_MODEL.md`](brain/DOMAIN_MODEL.md) | Le modèle métier : clubs, lieux, événements, commandes, blasons, compétition, Rewards, cartes VOLT CLUB… |
| [`brain/ORDER_STATE_MACHINE.md`](brain/ORDER_STATE_MACHINE.md) | Les états d'une commande et leurs transitions |
| [`brain/REALTIME_CONTRACTS.md`](brain/REALTIME_CONTRACTS.md) | Les messages temps réel (Socket.IO) |
| `backend/prisma/schema.prisma` et `backend/prisma/migrations/` | Le schéma de la base, migration par migration |

## 5. Flaix (le partenaire qui encaisse)

| Document | Rôle |
|---|---|
| [`brain/FLAIX_CONTRACT.md`](brain/FLAIX_CONTRACT.md) | Le contrat d'API avec Flaix |
| [`brain/FLAIX_FLUX_EVENEMENTS_CAHIER_DES_CHARGES.md`](brain/FLAIX_FLUX_EVENEMENTS_CAHIER_DES_CHARGES.md) | Le flux des matchs, la remontée des commandes, les états rencontrés |
| [`brain/FRONTIERE_FLAIX_OPS.md`](brain/FRONTIERE_FLAIX_OPS.md) | Ce que décide Flaix, ce que décide BreakEat |
| [`brain/livrables/`](brain/livrables/) | Le dossier remis au développeur Flaix (HTML, PDF) et les éléments des stores |

## 6. Déploiement et exploitation

| Document | Rôle |
|---|---|
| [`brain/DEPLOIEMENT.md`](brain/DEPLOIEMENT.md) | Qui déploie quoi, builds, mises à jour à distance (trois publications), sauvegardes, retour arrière |
| [`apps/mobile/PREVIEW.md`](apps/mobile/PREVIEW.md) | L'aperçu web de l'app en local : le vrai point d'entrée (`index.expo.js` → `App.expo.tsx`), et pourquoi il ne joint pas la production (CORS) — corrigé le 04/12 |
| [`GUIDE_DEVELOPPEMENT/ENVIRONNEMENT_BETA.md`](GUIDE_DEVELOPPEMENT/ENVIRONNEMENT_BETA.md) | Mise en place de l'environnement bêta (08/2026) |
| [`backend/scripts/banc-de-charge/LISEZ-MOI.md`](backend/scripts/banc-de-charge/LISEZ-MOI.md) | Le banc de charge, ses mesures (30/10, 29/11) |
| `.env.example`, `backend/.env.example`, `apps/mobile/.env.example` | Les variables d'environnement, sans valeur |
| [`outils/blasons/`](outils/blasons/) | La liste Ligue 1 / Ligue Magnus à coller dans le back-office |

## 7. Sécurité

| Document | Rôle |
|---|---|
| [`brain/SECURITE.md`](brain/SECURITE.md) | Ce qui est en place, ce qui reste à faire, ce qui se vérifie hors du dépôt |
| `pnpm-workspace.yaml` | Versions corrigées forcées et failles ignorées, avec leurs raisons |

## 8. Tests et qualité

| Document | Rôle |
|---|---|
| [`brain/TESTING_STRATEGY.md`](brain/TESTING_STRATEGY.md) | Comment on teste, les règles apprises, l'inventaire des tests récents |
| [`brain/BUGS_ET_INCIDENTS.md`](brain/BUGS_ET_INCIDENTS.md) | Chaque bug et incident : cause, correction, leçon |

## 9. Décisions

| Document | Rôle |
|---|---|
| [`brain/DECISIONS/`](brain/DECISIONS/README.md) | Les fiches de décision ADR-0001 → ADR-0033 (lieux d'essai : un réglage avec une date de passage en réel, 22/12 ; envoyer le bon à un proche : lien public sans donnée personnelle, 22/12 ; pas de commande Flaix sans compte, 18/12 ; téléphone du comptoir : la carte scannée décompte, 16/12 ; Rewards : images du club, blasons sur la frise, 15/12 ; « prête en avance », 15/12 ; VOLT CLUB, cartes et défis des clubs, 08/12 ; ventes Flaix dans le CA, 08/12 ; version minimale de l'app, 07/12 ; fête des Éclairs, 07/12 ; VOLT : carte et blasons, 06/12 ; avatars par exploits, 06/12 ; … dépôt d'images, 30/11 ; grâce du jeton de renouvellement, 04/12 ; Rewards V1 : total TTC Flaix, plan par lieu, 05/12) (Flaix encaisse, l'opérateur dit « prête », version d'app = runtime, publication manuelle des stores…) |

## 9 bis. Projets à l'étude

| Document | Rôle |
|---|---|
| [`brain/rewards/`](brain/rewards/) | Programme de fidélité « Éclairs » (05/12/2026) ; [VOLT CLUB](brain/rewards/VOLT_CLUB.md), cartes et défis des clubs (08/12/2026, ADR-0027) ; le [cahier des charges de Rémi](brain/rewards/CAHIER_DES_CHARGES_REWARDS_v2.md) (v2), [l'audit de phase 0](brain/rewards/AUDIT_PHASE_0.md) (ce qui existe, la V1 : Éclairs sur le total TTC remonté par Flaix, un chemin d'étapes par lieu, remise au scan ; l'économie, le découpage) et [les demandes à Flaix pour la V2](brain/rewards/MESSAGE_FLAIX.md) (à ne pas envoyer pour l'instant). **Étape 1 construite le 05/12 (1.7.143)** : [compte rendu](brain/taches/2026-12-05-rewards-etape-1-eclairs.md). [Étude économique](brain/rewards/ETUDE_ECONOMIQUE_KINGDOM.md) (06/12) : ce que rend le programme Kingdom de Burger King (≈ 10–12 % au prix public), notre chemin à la même aune (6 %) ; décision du 06/12 : les Éclairs se dépensent (paliers, frise). **Depuis le 06/12, le programme s'appelle VOLT** (carte membre, blasons, ADR-0023 ; fête des Éclairs, ADR-0024) : [compte rendu](brain/taches/2026-12-07-volt-carte-blasons-fete.md) |

## 10. Audits

| Document | Rôle |
|---|---|
| [`brain/audits/`](brain/audits/) | 98 documents : audits Codex (`AUDIT_…`), nos réponses (`REPONSE_…`), vérifications, et nos auto-audits (`AUTO_AUDIT_…`) |
| [`brain/audits/REPONSE_AUDIT_CA_ET_AVIS_BACKOFFICE_2026-12-22.md`](brain/audits/REPONSE_AUDIT_CA_ET_AVIS_BACKOFFICE_2026-12-22.md) | Notre réponse à l'audit Codex du CA et des avis (22/12) — ré-audit favorable à côté (`REAUDIT_CA_AVIS_1_7_182_…`), limites des listes corrigées (100 / 500) : avis rangés par la règle des ventes, moyenne complète, Comptabilité qui dit ce qu'elle compte (1.7.182) ; l'audit est à côté |
| [`brain/audits/REPONSE_AUDIT_VERSION_APP_POPUP_2026-12-22.md`](brain/audits/REPONSE_AUDIT_VERSION_APP_POPUP_2026-12-22.md) | Notre réponse à l'audit Codex de la fenêtre « Mets à jour BreakEat » (22/12) : aucun défaut, personne n'est bloqué (huit cas vérifiés en production) ; l'audit est à côté |
| [`brain/audits/REPONSE_AUDIT_BON_PARTAGE_2026-12-22.md`](brain/audits/REPONSE_AUDIT_BON_PARTAGE_2026-12-22.md) | Notre réponse à l'audit du bon partagé (22/12, Claude) : « réessaie » quand Flaix est muet, page jamais en cache, codes masqués dans le journal (1.7.181) ; l'audit est à côté |
| [`brain/audits/REPONSE_AUDIT_PRODUCTION_CHARGE_FONCTIONNELLE_2026-12-21.md`](brain/audits/REPONSE_AUDIT_PRODUCTION_CHARGE_FONCTIONNELLE_2026-12-21.md) | Notre réponse au dernier audit Codex (21/12 : sécurité et charge ; Socket.IO corrigé en 1.7.176). L'audit lui-même reste hors de Git : il détaille des points non corrigés du code de Flaix |
| [`brain/audits/AUDIT_CHIRURGICAL_DERNIERS_DEVELOPPEMENTS_VOLT_REWARDS_2026-12-16.md`](brain/audits/AUDIT_CHIRURGICAL_DERNIERS_DEVELOPPEMENTS_VOLT_REWARDS_2026-12-16.md) | L'audit Codex du 16/12 (Éclairs, VOLT CLUB, QR, ventes Flaix ; la dette après une remise défaite), et [sa réponse](brain/audits/REPONSE_AUDIT_CHIRURGICAL_VOLT_REWARDS_2026-12-16.md) (1.7.172, BUG-2026-093) |
| [`brain/audits/AUDIT_CLIENT_REWARDS_QR_ACHAT_ECLAIRS_2026-12-17.md`](brain/audits/AUDIT_CLIENT_REWARDS_QR_ACHAT_ECLAIRS_2026-12-17.md) | L'audit Codex du 17/12 au matin (le parcours client rejoué — gagner, scanner, dépenser ; aucun bug), et [sa réponse](brain/audits/REPONSE_AUDIT_CLIENT_REWARDS_QR_ACHAT_ECLAIRS_2026-12-17.md) |
| [`brain/audits/AUDIT_SYNC_FLAIX_FERMETURE_EVENEMENTS_2026-12-17.md`](brain/audits/AUDIT_SYNC_FLAIX_FERMETURE_EVENEMENTS_2026-12-17.md) | Le dernier audit Codex (17/12 au soir : la synchronisation des événements Flaix et leur fermeture, 1.7.173 ; aucun bug), et [sa réponse](brain/audits/REPONSE_AUDIT_SYNC_FLAIX_FERMETURE_EVENEMENTS_2026-12-17.md) |
| [`brain/audits/AUDIT_VOLT_CLUB_REWARDS_QR_2026-12-08.md`](brain/audits/AUDIT_VOLT_CLUB_REWARDS_QR_2026-12-08.md) | Le dernier audit Codex (VOLT CLUB, Éclairs, défis, QR — 08/12, étape 3 de l'app), et [sa réponse](brain/audits/REPONSE_AUDIT_VOLT_CLUB_REWARDS_QR_2026-12-08.md) (les deux P2 corrigés en 1.7.161) |
| [`brain/audits/AUTO_AUDIT_CLAUDE_DEVELOPPEMENTS_2026-11-29_30.md`](brain/audits/AUTO_AUDIT_CLAUDE_DEVELOPPEMENTS_2026-11-29_30.md) | Le dernier auto-audit (29-30/11) : livraisons, tests, limites, points pour Codex |
| [`brain/audits/TEST_RESEAU_STADE_COMMANDE_FLAIX_1_7_126_2026-12-04.md`](brain/audits/TEST_RESEAU_STADE_COMMANDE_FLAIX_1_7_126_2026-12-04.md) | Le dernier test Codex (réseau de stade, 1.7.126 : aucun défaut, commande récupérable après reconnexion), et [sa réponse](brain/audits/REPONSE_TEST_RESEAU_STADE_COMMANDE_FLAIX_1_7_126_2026-12-04.md) |
| [`brain/audits/AUDIT_SESSION_COMMANDE_FLAIX_10_15_20_MIN_1_7_125_2026-12-04.md`](brain/audits/AUDIT_SESSION_COMMANDE_FLAIX_10_15_20_MIN_1_7_125_2026-12-04.md) | Le dernier audit Codex (commande après 10, 15, 20 min ; réseau de stade), et [sa réponse](brain/audits/REPONSE_AUDIT_SESSION_COMMANDE_FLAIX_10_15_20_MIN_1_7_125_2026-12-04.md) (1.7.126, ADR-0020) |
| [`brain/audits/REAUDIT_NOTIFICATIONS_REMONTEE_FLAIX_1_7_123_2026-12-04.md`](brain/audits/REAUDIT_NOTIFICATIONS_REMONTEE_FLAIX_1_7_123_2026-12-04.md) | Le dernier réaudit Codex (notifications 1.7.122-1.7.123, remontée Flaix), et [sa réponse](brain/audits/REPONSE_REAUDIT_NOTIFICATIONS_REMONTEE_FLAIX_1_7_123_2026-12-04.md) (1.7.125 : effet sur le compte, PREVIEW.md) |
| [`brain/audits/AUDIT_COMMANDES_FLAIX_CONNEXION_GOOGLE_2026-12-04.md`](brain/audits/AUDIT_COMMANDES_FLAIX_CONNEXION_GOOGLE_2026-12-04.md) | Le dernier audit Codex (incident du Dôme, commandes Flaix non retrouvées), et [sa réponse](brain/audits/REPONSE_AUDIT_COMMANDES_FLAIX_CONNEXION_GOOGLE_2026-12-04.md) (1.7.121 : jeton expiré, `mail` fixe) |
| [`brain/audits/AUDIT_RELECTURE_1_7_118_CLOISONNEMENT_COMPTES_2026-12-01.md`](brain/audits/AUDIT_RELECTURE_1_7_118_CLOISONNEMENT_COMPTES_2026-12-01.md) | La dernière relecture Codex (1.7.118 : frontière de compte à l'écran), et [sa réponse](brain/audits/REPONSE_AUDIT_RELECTURE_1_7_118_CLOISONNEMENT_COMPTES_2026-12-01.md) (1.7.119) |
| [`brain/audits/AUDIT_CACHE_CALENDRIER_PRECHARGEMENT_1_7_117_2026-12-01.md`](brain/audits/AUDIT_CACHE_CALENDRIER_PRECHARGEMENT_1_7_117_2026-12-01.md) | Le dernier audit Codex (1.7.117 : copies du téléphone par compte), et [sa réponse](brain/audits/REPONSE_AUDIT_CACHE_CALENDRIER_PRECHARGEMENT_1_7_117_2026-12-01.md) (1.7.118) |
| [`brain/audits/AUDIT_PERFORMANCE_OUVERTURE_RESEAU_2026-12-01.md`](brain/audits/AUDIT_PERFORMANCE_OUVERTURE_RESEAU_2026-12-01.md) | Le dernier audit Codex (1.7.114 : ouverture, découverte, réseau), et [sa réponse](brain/audits/REPONSE_AUDIT_PERFORMANCE_OUVERTURE_RESEAU_2026-12-01.md) (1.7.116) |
| [`brain/audits/AUDIT_CHARGE_STADE_2000_OUVERTURES_RESEAU_2026-12-01.md`](brain/audits/AUDIT_CHARGE_STADE_2000_OUVERTURES_RESEAU_2026-12-01.md) et [`AUDIT_R2_IMAGES_REEL_1_7_108_2026-12-01.md`](brain/audits/AUDIT_R2_IMAGES_REEL_1_7_108_2026-12-01.md) | Les deux derniers rapports Codex (charge à 2 000 ouvertures ; R2 en réel), et [leur réponse](brain/audits/REPONSE_AUDITS_R2_ET_CHARGE_STADE_2026-12-01.md) (1.7.110 → 1.7.113) |
| [`brain/audits/AUDIT_CHIRURGICAL_IMAGES_CLUB_PERFORMANCE_1_7_106_2026-12-01.md`](brain/audits/AUDIT_CHIRURGICAL_IMAGES_CLUB_PERFORMANCE_1_7_106_2026-12-01.md) | Le dernier audit Codex (1.7.106 : images, clubs, performances), et [sa réponse](brain/audits/REPONSE_AUDIT_CHIRURGICAL_IMAGES_CLUB_PERFORMANCE_1_7_106_2026-12-01.md) (1.7.108) |
| [`brain/audits/AUDIT_CHIRURGICAL_CLAUDE_1_7_99_A_1_7_105_2026-12-01.md`](brain/audits/AUDIT_CHIRURGICAL_CLAUDE_1_7_99_A_1_7_105_2026-12-01.md) | Le dernier audit Codex (1.7.99 → 1.7.105 : dépôt d'images, sport/ligue, blasons), et [sa réponse](brain/audits/REPONSE_AUDIT_CHIRURGICAL_CLAUDE_1_7_99_A_1_7_105_2026-12-01.md) (1.7.106) |
| [`brain/audits/REVUE_CODEX_CLAUDE_1_7_99_FLAIX_2026-11-30.md`](brain/audits/REVUE_CODEX_CLAUDE_1_7_99_FLAIX_2026-11-30.md) | La dernière revue Codex (1.7.99 : file d'appels, retard, Live Activities), et [sa réponse](brain/audits/REPONSE_REVUE_CODEX_CLAUDE_1_7_99_FLAIX_2026-11-30.md) (1.7.102) |
| [`brain/audits/AUDIT_FLAIX_CORRECTIONS_CAPACITE_POLLING_2026-11-30.md`](brain/audits/AUDIT_FLAIX_CORRECTIONS_CAPACITE_POLLING_2026-11-30.md) | Le dernier audit Codex : capacité du suivi Flaix (1 000-5 000 commandes), et [sa réponse](brain/audits/REPONSE_AUDIT_FLAIX_CORRECTIONS_CAPACITE_POLLING_2026-11-30.md) (1.7.99) |
| [`brain/audits/AUDIT_CHIRURGICAL_DEVELOPPEMENTS_2026-11-30.md`](brain/audits/AUDIT_CHIRURGICAL_DEVELOPPEMENTS_2026-11-30.md) | L'audit chirurgical (1.7.90 → 1.7.96), et [sa réponse](brain/audits/REPONSE_AUDIT_CHIRURGICAL_DEVELOPPEMENTS_2026-11-30.md) (corrigée en 1.7.97) |
| [`brain/CODEX_AUDIT_PROMPT.md`](brain/CODEX_AUDIT_PROMPT.md) | Le texte à envoyer à Codex pour un audit |

## 11. Comptes rendus de tâches

| Document | Rôle |
|---|---|
| [`brain/taches/`](brain/taches/) | 32 comptes rendus datés (dernier : [`2026-12-16-telephone-du-comptoir.md`](brain/taches/2026-12-16-telephone-du-comptoir.md)) des tâches importantes (migrations, Flaix, sécurité, incidents), au modèle `MODELE.md` |

## 12. Légal

| Document | Rôle |
|---|---|
| [`GUIDE_DEVELOPPEMENT/documents-legaux/`](GUIDE_DEVELOPPEMENT/documents-legaux/) | CGU, CGV, mentions légales, politique de confidentialité (Markdown et Word) |
| [`GUIDE_DEVELOPPEMENT/MENTIONS_LEGALES_SITE.md`](GUIDE_DEVELOPPEMENT/MENTIONS_LEGALES_SITE.md) | Les mentions légales du site vitrine |

## 13. Historique et documents dépassés

| Document | État |
|---|---|
| [`brain/archives/`](brain/archives/README.md) | Anciens guides et dossiers (juin 2026), gardés pour l'histoire |
| [`brain/TASK_SUMMARY.md`](brain/TASK_SUMMARY.md) | ⚠️ **Plus tenu depuis le 11/11/2026** → remplacé par `CHANGELOG.md` et `brain/taches/` |
| [`brain/REMINDERS.md`](brain/REMINDERS.md) | Notes internes de juin 2026, plus **un rappel vivant** : les empreintes de mots de passe de l'ancienne plateforme (01/12) → l'état vivant est dans `REPRISE.md` |
