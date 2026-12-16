# Lot TCG0 — Daily Track pour CrazyGames : les maquettes du parcours

**Aucun fichier du jeu ne change.** Livré : la maquette autonome [`daily-track-parcours.html`](daily-track-parcours.html) (8 écrans, ordinateur 1440 × 900 et téléphone 844 × 390, anglais avec bascule FR, animations ; images, police et script embarqués), les captures du vrai jeu qui lui servent de fond (`captures/`, la GT Moray en livrée orange et crème), la liste des effets et des sons [`effets-et-sons.md`](effets-et-sons.md). Outils (hors CI) : `outil/captures.mjs` (captures du jeu), `outil/assembler.mjs` (source `outil/parcours.src.html` → la maquette), `outil/captures-maquette.mjs` (images ci-dessous).

**Scénario de test** : télécharger `daily-track-parcours.html` depuis la PR, l'ouvrir (ordinateur, puis téléphone) ; onglets 1 à 8 ou flèches du clavier, « Les deux / Ordinateur / Téléphone », EN / FR, « Rejouer les animations ». Sous chaque écran, une note dit ce qui existe déjà dans Track et ce qui est neuf.

| Tutoriel (téléphone) | Menu principal | Course : « Overtake! » |
|---|---|---|
| ![](images/1-tutoriel-telephone.jpg) | ![](images/2-menu-ordinateur.jpg) | ![](images/4-course-depassement-ordinateur.jpg) |
| **Arrivée (téléphone)** | **Garage (FR)** | |
| ![](images/5-arrivee-telephone.jpg) | ![](images/8-garage-ordinateur-fr.jpg) | |

## Captures du jeu : ce qu'il a fallu
- Aucun paramètre ne cache l'interface : l'outil injecte une feuille dans la page (seule la toile reste). **Un `?capture` pour Track** (comme celui de Jump, CG2) serait utile au lot des vidéos.
- La GT par `?voiture=gt` en course ; le Garage s'ouvre sans serveur sur le choix gardé dans le navigateur (`?api=demo` impose le joueur fictif, sans la GT) ; l'arrivée vient de la démo `?demo` (en vue capot : l'outil repasse en vue proche) ; la GT du menu et les dix vignettes sont des rendus de la vitrine (même plan, palier 2). Les fantômes des médailles sont dessinés en silhouettes : ils n'existent pas encore.

## Décisions qui restent à Nathan
1. **Déblocage des voitures sur CrazyGames** : la GT offerte au départ ? Règles par la campagne et le Daily Challenge (proposées dans le Garage) au lieu des jours joués.
2. **Campagne** : 8 coupes × 5 circuits (un thème par coupe, rangés par difficulté) ? Le bronze ouvre le circuit suivant, finir une coupe ouvre la suivante ? Noms des circuits (provisoires).
3. **Fantômes des médailles** : rediffusion de l'auteur ralentie au facteur de chaque médaille, ou vraie course d'un bot ? Le Diamant (facteur 0,92 de la fiche) en plus ?
4. **Écart au point de passage en vert / rouge** : sur CrazyGames seulement, ou aussi dans Track de Du Jour (aujourd'hui diamant / orange) ?
5. **Live Lobby** : quels fantômes de remplissage (meilleures parties des sessions passées ? l'auteur ?), et comment les signaler (« Ghost · pseudo » en pointillé, proposé).
6. **Tutoriel** : une seule fois, puis rejouable depuis Settings ? Compte-t-il pour une médaille ?

## Découpage proposé en lots (après accord)
1. **TCG1 Tutoriel** : circuit fixe, consignes au bon endroit, commandes qui pulsent, « Skip tutorial ». M.
2. **TCG2 Campagne et fantômes des médailles** : 40 circuits figés et mesurés, progression (compte CrazyGames ; invité : l'appareil), classement par circuit (serveur), fantômes nommés, liste des cibles, « Next ». L (deux lots si besoin : campagne / fantômes).
3. **TCG3 Effets et sons** : « Overtake! », médaille qui tombe, sons de record et de dépassement, vert / rouge, boost plus visible (`effets-et-sons.md`). M.
4. **TCG4 Menu et Garage** : menu à grandes tuiles, Daily Challenge en écran, Garage à cartes, nouvelles règles de déblocage. M.
5. **TCG5 Salon unique** : un salon public servi par le service CrazyGames, remplissage par fantômes, compte de joueurs. M.
6. **TCG6 Build CrazyGames** : `vite.crazygames.config.ts` de Track, « aucune trace », « Daily Track » partout, `?capture`, couvertures et vidéos (règles CG0 à CG2). M.

## Vérifié / non vérifié
- Vérifié : les 8 écrans en EN et FR, aux deux tailles (captures de la maquette regardées) ; aucun fichier sous `apps/`, `packages/` ou `config/` modifié ; aucune trace de Du Jour dans la maquette (recherche des mots de `TRACES`).
- **Zones** : le nom de branche imposé contient `track`, donc la CI garde la PR dans les zones de Track ; or le prompt place la maquette sous `docs/crazygames/` et le renvoi dans `docs/regles/racine/crazygames.md` (zones partagées). Si le job `zones` échoue, c'est pour cela (voir la PR).

Pour les joueurs : rien.
