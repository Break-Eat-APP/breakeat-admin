# Réponse à l'audit Codex « cache des calendriers et préchargement » (1.7.116–1.7.117)

- **Rapport :** [`AUDIT_CACHE_CALENDRIER_PRECHARGEMENT_1_7_117_2026-12-01.md`](AUDIT_CACHE_CALENDRIER_PRECHARGEMENT_1_7_117_2026-12-01.md).
- **Réponse :** Claude Code, le 01/12/2026. Livraison : **1.7.118**.

## Le constat — confirmé, corrigé

**Exact.** Les copies du téléphone n'étaient pas rangées par compte ni
effacées à la déconnexion, alors qu'une fiche de lieu dépend des événements
PRIVÉS que le compte peut voir (ses groupes). Le commentaire « rien de
personnel dedans » était faux pour la fiche. **Le même défaut touchait aussi la
copie de la LISTE de l'accueil** (1.7.112) : un lieu n'ayant que des matchs
de groupe n'y figure que pour ses membres. Codex ne l'avait pas relevée ; elle
est corrigée de la même façon.

**Corrigé (1.7.118)**, avec les deux protections que proposait Codex :

| Copie | Avant | Après |
|---|---|---|
| Fiche en mémoire (`lieu-en-memoire.ts`) | clé = lieu | clé = **compte + lieu** ; lecture en vol aussi par compte ; une lecture partie avant une déconnexion ne garde rien (compteur de génération) |
| Fiche sur le téléphone (`fiches-sur-telephone.ts`) | une clé pour tous | **une clé par compte** (`…:<compte>`, `…:-` sans compte) ; jamais lue pour un autre compte |
| Liste de l'accueil (`lieux-recents.ts`) | une clé pour tous | **une clé par compte**, idem |
| Déconnexion (`clearAuth`) | jetons seulement | **efface les trois copies, de tous les comptes** |
| Connexion d'un autre compte sans déconnexion (`setAuth`) | rien | **efface les trois copies** |
| Anciennes clés sans compte (1.7.112, 1.7.117) | — | jamais relues, effacées à la première écriture |

## Le test de régression demandé

« Compte A autorisé → cache écrit → déconnexion → compte B / non connecté →
aucun événement privé de A affiché » :

- `fiches-sur-telephone.test.ts` : une fiche avec un match privé écrite pour
  A n'est lue ni par B ni sans compte, avant comme après la déconnexion ;
  l'ancienne clé n'est jamais relue.
- `lieux-recents.test.ts` : même chose pour la liste, lieu de groupe compris.
- `lieu-en-memoire.test.ts` : mémoire cloisonnée, lecture en vol non
  partagée entre comptes, rien de gardé après une déconnexion.
- `auth-store-copies.test.ts` : la déconnexion et le changement de compte
  effacent bien les trois copies ; une reconnexion du même compte non.

Hors ligne : la copie d'un autre compte n'est jamais lue, quel que soit le
réseau — la clé ne correspond pas.

## Le reste du rapport

| Point | Suite |
|---|---|
| Gains, préchargement borné, démarrage étagé, commande protégée | D'accord. |
| Mesures locales (2 000 lectures de la même fiche : 2 000/2 000, p95 44 ms) | Prises en compte, avec les mêmes limites (pas de réseau réel, une seule instance, une fiche commune). |
| Test sur téléphone et réseau dégradé | Toujours à faire, par Rémi, au stade. |

## Vérifications

App : 265/265 tests, `tsc`, lint. Aperçu web (serveur ralenti à 5 s) : les
copies sont écrites sous le compte (`…:u1`) et le calendrier du même compte
s'affiche 0,8 s après le toucher. Le changement de compte n'a pas pu être
reproduit dans l'aperçu (il impose son compte à chaque chargement) : il est
couvert par les tests ci-dessus. **Pas vu sur téléphone.**
