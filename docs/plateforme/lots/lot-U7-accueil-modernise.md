# Lot U7 — l'accueil modernisé, en clair et de nuit (23/12/2026)

Maquette qui fait foi : `../maquettes/accueil-du-jour-modernise.html`. Charte : révision 21 (§ 13).

## Fait
- **Accueil** : deux grandes cartes illustrées (seules à porter le bouton rouge), arcade et Party en petit à bouton neutre, colonne secondaire discrète, navigation en bas sur téléphone. Tout ce qui était sur l'accueil y reste.
- **Deux ambiances** : `packages/ui/src/ambiances.ts` (jetons, contrastes testés), `apps/portail/src/ambiance.js` (script du site dans `<head>`, rien en ligne), bouton lune / soleil sur les pages du portail, les mentions et la 404 ; `/admin/` reste claire. Clé `cdj:ambiance` (`CLES_GARDEES`), dite dans les deux pages de mentions.
- **Illustrations** : WebP à deux largeurs, cartes du jour tout de suite, arcade à l'approche, place réservée ; `<jeu>.<thème>-<largeur>.webp` est prêt pour une image par thème.

## Illustrations : provisoires
**Aucune image définitive n'était jointe** : Track, Jump, Tower, Blocks et Gravity ont celles de la maquette (série 1). Les autres jeux gardent leur dessin (`illustration.svg`) sur la couleur de leur étiquette. Pour les remplacer : mêmes noms dans `apps/portail/illustrations/`.

## Poids
| | avant | après |
|---|---|---|
| `portail.premier` | 44 469 o | 48 442 o — **plafond 47 → 51 Ko proposé** |
| `portail.classement` (60 Ko) | 56 814 o | 58 232 o |
| `portail.polices` | inchangé : aucune police nouvelle | |

Images, à part : cartes du jour 13 Ko (400) ou 26 Ko (784) ; arcade (3) 4,5 ou 8,5 Ko.

## Tests changés, et pourquoi
- `construction.test.ts` : couleur de barre `#FBF3E4` ; les mentions ont désormais **un** script, celui de l'ambiance (nécessaire pour qu'elles suivent le choix).
- `portail.spec.ts` : le bouton d'ambiance entre dans l'ordre de tabulation ; un test nouveau (ambiance gardée).
- `portail-journee.spec.ts` : « Partager ma journée » n'est plus rouge (décision 1) ; la passe axe se fait aussi de nuit, et deux tests axe (clair, nuit) tournent dans la CI de PR.
- `jetons.test.ts` : `ambiances.css` (produit) sort de la recherche de couleurs en dur.

## Non vérifié, à savoir
- Ni vrai téléphone ni Safari : Chromium seulement.
- `vitrine /ui/ › Plateformes` (`portail.spec.ts`, famille Régression, la nuit) attend cinq thèmes de Jump ; il y en a six (`desert`). Hors de ce lot, non corrigé : il rougira au prochain run de nuit.
- La relecture du portail garde des constats de taille de cible sur Amis et Profil et un débordement de 21 px sur « Classements — Groupes » à 390 px : la mise en page de ces pages ne change pas dans ce lot.
- **« Jeux et zips CrazyGames inchangés » : à un détail près.** `cdj:ambiance` entre dans la liste des clés gardées (`CLES_GARDEES`, demandé par la décision 2), que les jeux embarquent : leurs fichiers, et donc le zip de Jump, changent de quelques octets. Ni leur code ni leur apparence ne changent ; le zip n'a pas été reconstruit ni comparé.

## CI
Un échec hors de la zone du lot, une fois (run du 23/12, `e2e-pr (2/4)`) : `tactile.spec.ts` « Android (Pixel 7) › pause, reprise au point de contrôle… » (attendu > 145, reçu 125). Il passe en local (3 répétitions). Non corrigé ; relancé par ce commit.

## Captures
Accueil clair : ![](img/lot-U7-accueil-clair-ordinateur.jpg) ![](img/lot-U7-accueil-clair-telephone.jpg)
Accueil de nuit : ![](img/lot-U7-accueil-nuit-ordinateur.jpg) ![](img/lot-U7-accueil-nuit-telephone.jpg)
Journée terminée : ![](img/lot-U7-journee-terminee.jpg)
Classements de nuit : ![](img/lot-U7-classements-nuit.jpg)

## Essai (Nathan)
Sur le lien d'aperçu : ouvrir l'accueil, toucher la lune, ouvrir Classements puis Profil, recharger : la nuit reste. Refaire sur téléphone.

## Pour les joueurs
- [Du Jour] Un accueil tout neuf, avec une ambiance claire et une ambiance nuit. // A brand-new home page, with light and night modes.
