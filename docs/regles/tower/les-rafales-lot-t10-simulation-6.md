# Les rafales (lot T10, simulation 6, générateur 4)

> Renvoi : [`packages/tower-sim/CLAUDE.md`](../../../packages/tower-sim/CLAUDE.md). Rapport et mesures : `docs/tower/lots/lot-T10-rafales.md`.

Relevé de Nathan : « il est actuellement possible de tout poser sur une ligne et d'empiler toutes les pièces jusqu'à +100 mètres ». Une tour posée n'était plus jamais mise à l'épreuve. **Aucune règle de largeur : la physique tranche.**

## La simulation (`packages/tower-sim/src/rafales.ts`, `partie.ts`)
- **Une rafale est une composante horizontale de la gravité du monde** : une accélération, donc une force proportionnelle à la masse. La pièce en main (sans gravité) ne la sent pas ; une pièce figée est un corps fixe. Les pièces libres sont **réveillées** à chaque tick de poussée.
- **Tout est entier** : la force en ‰ de la pesanteur (`forceDeRafale`, des droites entre 0, 20 et 40 m puis `forceMax`), l'enveloppe en ticks (`souffle` : montée, plein, descente, dans un sens puis dans l'autre, somme nulle) ; Rapier reçoit un entier ÷ 1024 (`accelerationDe`).
- **La durée sépare plus que la force** : un mât bascule lentement, comme un pendule renversé ; une poussée courte qui change de sens le rattrape. Ne pas raccourcir `plein` sans refaire la mesure.
- **Comptées en pièces sorties de la main**, jamais au chronomètre. La pièce suivante attend la fin de la rafale. La force est celle de la hauteur **au moment où le vent se lève**.
- **La dernière rafale** (`apres` = 40) souffle dans la phase `stabilisation`, que la partie finisse faute de pièces ou de vies : la hauteur est figée après elle. Le départage `ticks` ne la compte pas.
- **Une pièce figée ne reste pas accrochée dans le ciel** (`Partie.devisser`, `APPUI_FIGEE_M`) : dans le calme qui suit une rafale, s'il n'y a plus rien à moins de 3,5 m sous elle, elle se dévisse et tombe. Sans cela, un mât effondré gardait la hauteur de sa pièce boulonnée (mesuré : 47 m au lieu de 34 au plus). Tant qu'une tour la porte, elle ne bouge pas.
- **Entre deux rafales la composante est exactement nulle** : sans rafale, une partie de la simulation 6 est celle de la 5 au bit près (`partie.test.ts`). La règle du lot T8 tient : aucun bloc ne bouge sans raison visible.
- `Partie.eprouver` (une rafale d'épreuve) ne sert qu'aux COPIES du bot et des mesures. `viesMax` (au plus N vies par rafale, les blocs qui basculent jusqu'à 6 s après compris) existe, **éteint** (0).

## Les versions
- **`TOWER_SIM_VERSION` = 6, `TOWER_GENERATOR_VERSION` = 4** (`contenu.rafales: { apres, sens }[]`, huit par jour, une toutes les cinq pièces à une près, sens et rythme tirés de la graine du jour).
- **`simDuContenu(contenu)` décide de la simulation où l'on JOUE** : générateurs 1 à 3 → 5, générateur 4 et scénarios nommés → 6. Une rediffusion nomme toujours la sienne ; 3, 4 et 5 restent rejouables.
- Le serveur refuse (`version`) une partie sans rafale sur un jour qui en a, et l'inverse (`SIM_RAFALES`).
- **Tout réglage qui change une médaille d'un jour servi dépend de `g`** (`medailles.ts`) : des jours en g3 sans médailles écrites sont lus par l'estimation géométrique ; changer leur coefficient changerait un jour joué (la mise en production s'arrêterait).
- `MAX_TICKS_REJEU` contient la dernière rafale : la fiche (`rejeu.maxTicks`) la suit, puis `npm run fiches`.
- **Coût d'un rejeu** : 1,1 à 1,6 s pour une partie complète (0,3 s sans rafale) : le solveur porte toute la tour éveillée. Les 30 unités du plafond de rejeux datent d'avant.

## Le bot et les mesures
- **`bot/batisseur.ts`** : à chaque pièce, les meilleures poses d'une note géométrique (`surface.ts` : hauteur, trous, relief, débord d'un COULOIR), essayées sur une copie, la prochaine rafale comprise (son sens, sa force plus un quart). `bot.ts` en tire l'auteur : plusieurs couloirs (`VARIANTES_BOT`), la meilleure partie gagne.
- **`npm run rafales:tower -w @cdj/tower-sim -- --jours=60 --sans --rafales='{"force40":80}'`** : les joueurs automatiques (mât, large, mixtes) sur les mêmes jours ; à relancer avant tout changement de `PARAMS_RAFALES`.

## L'affichage (`apps/tower/src/`)
- **La tour penche à l'écran juste ce que dit la physique** : la scène n'ajoute rien à la position d'une pièce.
- `rafalesHud.ts` (chargé à la demande) : la manche à air et le compte à rebours en pièces, sous « Suivante ». Événements `rafaleAnnonce`, `rafaleSouffle`, `rafaleFin { perdues }` : tampon « RAFALE ! », souffle continu dont le volume suit la force, « OUF ! » si rien n'est tombé. `paniqueDeRafale` donne un plancher de peur ; les blocs guettent le côté d'où vient le vent.
- Mouvement réduit : l'annonce, la manche à air et le texte restent ; ni secousse ni traînées.
- **L'ancien « coup de vent » s'appelle l'aimant** (clé `vent` inchangée dans les données) : un fer à cheval tire la pièce en main. Un seul vent dans le jeu.
- Essais : `?scenario=mat`, `?scenario=large` (douze pièces chacune, la même rafale) ; `?debug&tune`, curseurs « Rafales ».
