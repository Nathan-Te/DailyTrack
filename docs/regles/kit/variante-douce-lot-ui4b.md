# La variante douce des écrans du kit (lot UI4-B)

Blocks l'active ; Cibles, Rush, Gravity, Vertige, Pinball et Pile poil ne changent pas (leurs feuilles construites sont identiques à l'octet près à celles d'avant le lot).

## Activer un jeu du kit
Voir [variante-douce.md](../../plateforme/variante-douce.md), « Un jeu du kit ».

## Ce que le kit fournit
| fichier | chargement | contenu |
|---|---|---|
| `src/jeu/jeu-doux.css` (`@cdj/kit/jeu-doux.css`) | premier chargement, **à la place de** `jeu.css` | accueil, boutons, tuiles, zoom des grands écrans |
| `src/jeu/doux-ecrans.css` | à la demande | « Comment jouer », Réglages, classement, pause, arrivée, pause à deux barres |
| `src/jeu/doux.ts` (`@cdj/kit/jeu/doux`) | à la demande, par l'option `doux` de `brancherJeu` | `corpsDeFin` (médaille et score d'abord, étiquettes, « Rejouer », échelle des quatre seuils), `passerAuToucher` |

## Règles
- `jeu-doux.css` n'importe pas les jetons : le `main.ts` du jeu importe les siens avant elle (`@cdj/ui/src/douxJetons.<id>.css`, produit par `cssDesJetonsDoux("<id>")` ; à ajouter à `doux.test.ts` de `@cdj/ui` et à l'exception de `jetons.test.ts`).
- En variante douce, le nom lu d'un retour de barre contient le texte vu (`BLOCKS : C'est parti`) : `doux.ts` le pose ; les écrans du kit ne changent pas.
- **Tout ajout au code commun du kit pèse sur sept jeux** : `rush.jsCss` est à moins de 20 o de son plafond ; pas de module partagé de plus (un morceau à part compte dans le premier chargement).
- **Toute règle des deux feuilles demande `[data-dj-doux]`**, aucune couleur en dur (`packages/kit/test/doux.test.ts`).
- **Le kit n'importe jamais la variante lui-même** : elle vient du jeu (`doux: () => doux`, le module demandé par le `main.ts` du jeu), sinon les autres jeux la paieraient.
- `partie.ts` construit les éléments de l'arrivée une seule fois ; seule leur disposition dépend de la variante : mêmes identifiants dans les deux.
- Le catalogue du jeu donne la phrase « il manque » par métal : `fin.encore.bronze` / `argent` / `or` / `diamant` (paramètre `reste`), fr et en.
- L'arrivée laisse la scène en vue : à droite en paysage, en bas en portrait (la page réserve la place : le jeu recentre sa scène).
