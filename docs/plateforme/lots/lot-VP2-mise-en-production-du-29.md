# Lot VP2 (plateforme) — mise en production du 29/12

## Ce que Nathan doit faire, dans l'ordre
1. Sur ton téléphone, ouvrir [Tower](https://playdujour-recette--pr-477-4ws0lwtr.web.app/tower/?debug&scenario=essai&theme=jungle), [Blocks](https://playdujour-recette--pr-477-4ws0lwtr.web.app/blocks/?debug&theme=banquise) et [Jump](https://playdujour-recette--pr-477-4ws0lwtr.web.app/jump/?campagne=1-3&debug) ; « Copier » donne les images par seconde et le palier.
2. **Trancher le budget `track.decor`, qui bloque cette PR et le bouton** (22 086 o pour 22 000, voir « Ce qui bloque ») ; puis, CI verte, fusionner cette PR et attendre la recette.
3. Lancer « Mettre en production » **le 29/12 avant 22 h** : les règles neuves arrivent le **mercredi 30/12**. Après 22 h, le 31/12.
4. Une fois le bouton vert, faire une partie de Tower et une de Blocks sur playdujour.com, puis fusionner la nouvelle PR « Jours figés ».
5. Le 30/12, publier la nouveauté ci-dessous dans `/admin/`.

## Ce qui bloque
`main` est rouge depuis la fusion de la PR n° 465 : `track.decor` dépasse de **86 o** (jobs Budgets, Kit de bout en bout, test). Le décor n'a pas grossi : un petit fichier d'aiguillage du Lagon (175 o), que le navigateur charge vraiment, était compté ou non selon l'ordre alphabétique d'empreintes. Deux issues, au choix de Nathan :
- **A (conseillée)** : renommer `lagon.ts` et `ville.ts` du décor en `…Base.ts` derrière un fichier d'une ligne ; même code, mesuré à **21 938 o** (marge 62 o). Essayé hors du dépôt, non appliqué.
- **B** : relever le plafond à 23 Ko.

## État des lieux
Dernière étiquette : `prod-2026-12-25-2241` ; rien n'est parti le 28. Fusionné depuis :
- **Tower** : #467 (rafales, tour large), #475 (interface). **Blocks** : #466 (cases spéciales), #476 (interface). **Les deux** : #469 et #474 (jouets, six décors).
- **Jump** : #472, #473 (décors et lumière des six thèmes). **Track** : #471 (CrazyGames). **Plateforme** : #468 (zones de Tower).

## Les bascules
Répétition du garde-fou en local (clic simulé le 29/12 à 18 h, production lue seulement) : **vert**. Rafales de Tower et cases spéciales de Blocks le 30/12. Track, Jump, Tower, Blocks, Gravity et Pinball : 74 jours conservés, 0 différence. Jours préparés de Tower jusqu'au 13/01 : prochaine mise en production au plus tard ce jour-là. Le style jouet, lui, se voit dès la bascule du site.

## Avant / après
![Tower, ordinateur](lot-VP2/tower-ordinateur.jpg) ![Tower, téléphone](lot-VP2/tower-telephone.jpg) ![Blocks, ordinateur](lot-VP2/blocks-ordinateur.jpg) ![Blocks, téléphone](lot-VP2/blocks-telephone.jpg)

## Défauts corrigés
- **Tower, palier léger** : jamais déclenché sous 10 images par seconde, et sans effet sur un écran de densité 1. Désormais seul, en 1,8 s : **62 → 37 ms** par image (rendu logiciel, 1280 × 720), pire image autour du passage 97 ms.
- **Jump, décors** : 47 à 54 ms contre 28 à 30 avant DA5, sans aucun allègement automatique. Désormais seul, en 1,9 s environ : **24 à 31 ms**.

## Défauts laissés (aucun ne bloque)
- Jeux du kit (Blocks…) : au téléphone, « Comment jouer » liste les touches du clavier, et le bouton « C'est parti » dépasse du bas de l'écran (il reste touchable). Ancien.
- Blocks : « Classement en cours… » reste affiché pendant que le jeu demande un pseudo.

## Vérifié
Construction de production, vrai serveur, base locale : portail, Jump, Tower, Blocks ; joueur neuf et ancien, ordinateur et téléphone, clair et nuit (Chromium) ; Firefox 162 et WebKitGTK 2.52 sur ordinateur. Six thèmes × deux jeux × deux formats. E2e complets en local : Tower 24, Blocks 101, Jump 176 (2 déjà sautés dans le dépôt).

## Risques et non vérifié
- `tactile.spec.ts:79` (Track, Pixel 7) a échoué deux fois de suite sur `main` à 26a92fa5, puis est passé au commit suivant : instable. S'il retombe pendant le bouton, celui-ci s'arrête.
- **Aucun vrai téléphone** : les temps viennent d'un rendu logiciel, seuls les rapports comptent. Safari d'iPhone non essayé (WebKitGTK n'en est que proche).
- Jump : l'arrivée n'a été vue que par les e2e. Firefox : la partie de Blocks n'est pas allée jusqu'à la fin.
- L'ancien style n'est **pas** atteignable par adresse en production (`?debug` y est fermé) : retour arrière = `JOUETS_EN_PRODUCTION = false` et une mise en production, ou « Retour arrière ».

## Quoi de neuf (à publier ; une seule zone par ligne, le panneau n'en lit qu'une)
- [Tower] Dans Tower et Blocks, les pièces deviennent de vrais jouets brillants, avec six nouveaux décors. // In Tower and Blocks, pieces are now shiny toys, with six new settings.
- [Tower] Le vent se lève : des rafales mettent la tour à l'épreuve. Bâtis large avant de viser haut. // The wind picks up: gusts now test your tower. Build wide before you build high.
- [Blocks] Cases spéciales : bombe, éclair, étoile, peinture et aimant. Efface-les pour déclencher leur effet. // Special cells: bomb, lightning, star, paint and magnet. Clear them to set off their effect.
- [Blocks] Quand tu tiens une pièce, la grille montre ce qui va partir et les points gagnés. // While you hold a piece, the grid shows what will go and the points you will earn.
- [Blocks] Les médailles suivent les nouveaux scores ; les jours passés ne changent pas. // Medals follow the new scores; past days stay the same.
- [Blocks] Blocks et Tower prennent la nouvelle interface ; au téléphone, la grille de Blocks est plus grande. // Blocks and Tower get the new look; on phones, the Blocks grid is bigger.
- [Jump] Des décors plus riches et de la lumière dans les six mondes. // Richer backgrounds and lighting in all six worlds.
- [Du Jour] Nouvelles illustrations de Jump, Tower et Blocks sur l'accueil. // New artwork for Jump, Tower and Blocks on the home page.
