# Le thème Port-Plage (lot TT2)

Dixième thème de Track, **hors de la rotation du jour tant que Nathan ne l'a pas validé** (comme le Volcan : `docs/track/theme-volcan-lot-tt1.md`). Rapport du lot : `docs/lots/lot-TT2-port-plage.md`.

## Hors rotation
- `THEMES_HORS_ROTATION = ["volcan", "port"]` (`packages/sim/src/themes.ts`) ; `THEME_NAMES`, la fiche `config/jeux/track.json`, le sac du jour, le Salon n'ont pas changé : **aucun jour, aucun circuit, aucune session ne change**. `themeByName` connaît le thème (`?theme=port`, l'admin, les scénarios), **`themeDeRotation` le refuse** (planning du jeu et du serveur) ; Salon d'essai : `?mode=salon&salonMinutes=2&theme=port` (démonstration et hors production, `salonCircuit(session, impose)`).
- Nom affiché : clé `theme.port` du catalogue (« Port-Plage » / “Harbor & beach”) ; la fiche n'a pas `nomsThemes` pour lui avant la rotation.
- **Entrer dans la rotation** : même recette que le Volcan (un lot à part, avec lui) ; la campagne ne change pas.

## La mer est un vide
Bas-côtés `void` (35 % des blocs, `openChance` 35) : y tomber est une chute ordinaire (retour au dernier point de passage), le jeu joue **l'éclaboussure** (`OneShot` `"eau"`, `son/extension.ts`). **Aucune physique nouvelle** : `SIM_VERSION` 14, `GENERATOR_VERSION` et les golden inchangés. Le sable est un revêtement existant (`zones: sand`) ; la promenade et les quais sont la route habillée autrement (rendu seul).

## Ambiance (rendu seul)
- **Trois valeurs** : route anthracite (`0x3b3c42`), sable clair (`talus` `0xd9bd80`), mer turquoise `#0ab4a0` sur bleu profond `#0b78b8`. Le turquoise est choisi **à la mesure** : ΔE 2000 > 12 de « Lagon » et « Pétrole » (deux des huit couleurs de la voiture, qu'on ne change pas), `persoLisibilite.test.ts`.
- **Plein soleil** : ciel bleu franc (`CIEL_3.port`, nuages blancs), soleil 3,2, brume longue (200–640 m), pas de halo (`POST_3.port` : le halo est pour ce qui brille), poussière claire.
- **La mer** (`SolC` `"mer"`, `decor/matiereC.ts`) : une tuile périodique (vagues à fréquences entières, crêtes claires, scintillements) qui **glisse** : `ThemeC.eau` anime le décalage de la texture (`composerP1.ts`, `animer`), sans coût de plus.
- **Décor plein** (`scene/decor/port.ts`) : palmiers, cabanes de plage rayées et leurs parasols, piles de conteneurs colorés, grues de quai, phare (rare), promenade en planches, bittes, bateaux amarrés et bouées sur l'eau. **Le portique** : au milieu de chaque série de trois blocs droits étroits (la figure « sous la grue »), une grue enjambe la route ; ses pieds ont un appui au sol, la poutre passe à 10 m et plus (`PASSAGE_HAUT` 4,6 m) et son conteneur pendu à 5,4 m ; règle de pose : rôle `portique`.
- **L'horizon** (`FormeHorizon` `"port"`, `scene/ciel.ts`) : grues à portique, piles de conteneurs, cargos, phares (un tous les dix-sept) et falaises de côte, aux couleurs vives fondues vers la brume.
- **Bord de route vivant** (`bordJeu.ts`, paliers 2 et 3) : des **jets d'eau** (bornes rouge et blanc) à la place des canons, qui jaillissent au décollage ; des **mâts de fanions** au vent à la place des gradins (qui s'agitent quand la voiture approche) ; douze **mouettes** qui tournent au-dessus de la mer. Les bouées sont dans le décor. **Pas de variante de nuit** : le phare ne tourne donc pas (la consigne : seulement si le thème en a une).
- **Lisibilité** : `persoLisibilite.test.ts`, « lisibilité au Port-Plage » : route / sable / mer, liseré, peintures, néons.

## Figures (générateur v24, `since: 24`, `only: ["port"]`, `figuresPort.ts`)
- `saut-de-quai` (la **signature** `quaiJump`) : d'un quai à l'autre au-dessus de l'eau, réception balisée ; `chicane-conteneurs` : des virages serrés entre les piles ; `virages-promenade` : des virages sur la promenade ; `sous-la-grue` : trois blocs étroits droits où passe la grue.
- Validation : le pilote finit chaque figure (deux sens, trois largeurs) et 24 circuits du jour au Port-Plage sans circuit de secours (`packages/sim/test/port.test.ts`) ; pose : `apps/web/test/decorPose.test.ts` et `terrain.test.ts` (le thème est dans leur échantillon).

## Outils
- Planche : `node apps/web/e2e/captures-lot-tt2.mjs` (vite preview sur 4173 ; `SEULE=<vue>`, `PLANCHE=1`, `OUT=<dossier>`).
- Vignettes : `npm run campagne:vignettes -w @cdj/web -- --theme port --jours AAAA-MM-JJ,…`.
