# Réponse à l'audit chirurgical Codex du 30/11/2026

- **Audit :** [`AUDIT_CHIRURGICAL_DEVELOPPEMENTS_2026-11-30.md`](AUDIT_CHIRURGICAL_DEVELOPPEMENTS_2026-11-30.md)
  (révision `d294906`, application 1.7.96).
- **Réponse :** Claude Code, le 30/11/2026, à la demande de Rémi (« vois ce
  qui va et ce qui ne va pas, et corrige »).
- **Livraison :** 1.7.97.

Chaque point a été relu dans le code avant d'être accepté ou discuté.

## Le verdict, point par point

| # | Point de l'audit | Verdict | Ce qui est fait |
|---|---|---|---|
| 1 | P2 — « prête » par erreur → préparation → prête : l'annonce reste consommée, rythme lent, pas de seconde notification | **Confirmé.** `preteAnnoncee` n'était jamais remis à faux. | Un retour à une étape **connue** d'avant « prête » (file ou préparation) rouvre l'annonce et le rythme de 15 s ; le vrai passage à « prête » notifie de nouveau. Un mot inconnu ne rouvre rien. Test d'intégration READY → PREPARING → READY. **Règle métier nouvelle**, dite à Rémi : un client peut recevoir « prête » deux fois si l'opérateur Flaix s'est trompé. |
| 2 | P2 — « Note ta commande » marqué avant l'envoi, perdu sur un échec | **Confirmé.** | La réservation reste (pas de double envoi entre deux tours ou deux instances), mais un échec (Expo en panne, `sent: 0`, aucun appareil inscrit, exception) la **relâche** : 3 essais au plus, à +2 min puis +10 min, puis abandon journalisé en ERREUR (« Note ta commande » ABANDONNÉE). Migration `20261130b_relance_note_reprises` (deux colonnes). Le ménage des jetons morts ne peut plus faire passer un envoi réussi pour raté. Deux tests d'intégration. |
| 3 | P2 — fenêtre de 24 h sur la date de commande, pas de borne inférieure | **Confirmé en partie.** La liste Flaix ne donne **pas** l'heure de la remise : seule `passeeLe` existe. Utiliser « l'heure de première observation » rendrait notable une commande récupérée la semaine dernière. | Gardée sur la date de commande, **écrite comme telle** dans le code ; borne inférieure ajoutée (une date à plus de 5 min dans le futur est refusée). Test : commande de plus de 24 h, date future, horloge de Flaix en avance de 2 min. Une commande passée la veille et remise le lendemain n'est pas retenue par la liste — hors des usages d'un événement ; si le suivi actif voit la remise, elle reste notable. |
| 4 | P2 — le complément de la compétition avale l'adversaire (« Le Mans FC - Coupe de France - Lens ») | **Confirmé** (reproduit). | Le complément ne franchit plus un séparateur (` - `, ` | `, ` : `…) ni un « vs ». Le cas cité ne donne plus de compétition, le nom reste entier ; « Coupe de France - Le Mans FC - Lens » donne la compétition et le nom « Le Mans FC - Lens ». Corrigé au passage : une virgule juste après la compétition (« (Ligue Magnus, 2e journée) ») n'était pas reconnue. Tests ajoutés. |
| 5 | P2 — liens pressables dans un ticket pressable ; accessibilité | **Confirmé pour l'accessibilité**, à vérifier sur téléphone pour le geste. Sur iOS, un `Pressable` est un élément accessible : VoiceOver lit le ticket comme UN élément, et « Note ta commande » / « Voir le reçu » n'étaient plus atteignables. | Le ticket récupéré offre ces liens comme **actions accessibles** (balayage vertical sur iOS, menu des actions sur Android) ; la note donnée est lue dans l'étiquette. Au doigt, rien ne change : sur iOS et Android, le `Pressable` intérieur prend le geste et celui du ticket ne part pas. **À vérifier sur un vrai téléphone**, avec VoiceOver et TalkBack. |
| 6 | P3 — décorations dans l'arbre d'accessibilité | **Non confirmé, durci quand même.** Des `View` sans texte ne sont pas parcourues par un lecteur d'écran. | Tirets, encoches et dents marqués cachés (`accessibilityElementsHidden`, `importantForAccessibility="no-hide-descendants"`). |
| 7 | P3 — la perte d'un rappel reste silencieuse | **Confirmé en partie.** | Chaque échec est journalisé avec son numéro d'essai ; l'abandon en ERREUR. Pas de compteur séparé (pas d'outil de métriques en place) : la recherche dans le journal Railway en tient lieu. La commande reste notable dans l'app (le lien « Note ta commande » reste sur le ticket 48 h). |
| 8 | P3 — marge de 14 % des blasons | **Non vérifiable ici** | Sur téléphone, avec des logos serrés, horizontaux et déjà entourés de blanc. |

## Ce qui n'est pas fait, et pourquoi

- **Une clé d'idempotence chez Expo** : Expo Push n'en a pas. Si Expo
  accepte l'envoi mais que la réponse se perd, le rappel peut partir deux
  fois au plus. Accepté : mieux vaut un rappel en double qu'un rappel perdu.
- **Le rendu natif** (geste, VoiceOver, TalkBack, marges des blasons) n'a
  pas été vu sur un téléphone.

## Vérifications réellement lancées (30/11)

- Serveur : `pnpm run typecheck`, lint des fichiers touchés, Jest **1274/1274**.
- Intégration (PostgreSQL 18 + Redis 7 dans Docker) : **30 suites, 246/246**
  (4 nouveaux tests).
- Migration : `pnpm db:verifier` — toutes rejouées sur base vierge, dont
  `20261130b_relance_note_reprises`.
- App : `tsc`, lint, Jest **233/233**.
