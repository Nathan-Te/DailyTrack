# Le thème Volcan (lot TT1)

Neuvième thème de Track, **hors de la rotation du jour tant que Nathan ne l'a pas validé**. Rapport du lot : `docs/lots/lot-TT1-volcan.md`.

## Hors rotation
- `THEMES_HORS_ROTATION = ["volcan"]` (`packages/sim/src/themes.ts`) ; `THEME_NAMES` (le sac du jour, le Salon, la fiche `config/jeux/track.json`) n'a pas changé : **aucun jour, aucun circuit, aucune session du Salon ne change**. `TOUS_LES_THEMES` = la rotation + les thèmes à l'essai ; `ThemeName` les couvre tous, `ThemeDeRotation` la rotation seule.
- `themeByName` connaît le Volcan (`?theme=volcan`, l'admin, les scénarios) ; **`themeDeRotation` le refuse** : le planning du jeu (`planning.ts`) et du serveur (`cdj.ts`, `PUT /api/admin/planning` répond `invalid_theme`) ne peuvent pas l'imposer à un jour.
- **Où l'essayer** : `?theme=volcan` (un jour quelconque, avec `?seed=`), le **Salon d'essai** (`?mode=salon&salonMinutes=2&theme=volcan`, démonstration et hors production seulement : `salonCircuit(session, impose)`, identifiant `salon-<session>-g<G>-volcan`, jamais celui de la session), la page d'admin (« Volcan (hors rotation) »).
- Le nom affiché est la clé `theme.volcan` du catalogue (« Volcan » / “Volcano”), pas la fiche : elle n'entrera dans `nomsThemes` qu'avec la rotation.
- **Entrer dans la rotation** (un petit lot, après la validation) : déplacer `volcan` de `THEMES_HORS_ROTATION` à `THEME_NAMES`, la fiche (`themes`, `nomsThemes`, scène de musique), à partir d'un jour qui suit le dernier jour figé du registre (`jours-track.json`) ; le sac change à partir de ce jour : montée de `GENERATOR_VERSION`.

## La lave est un vide
Bas-côtés `void` (30 % des blocs, `openChance` 40) : la route est bordée de lave ; **y tomber est une chute ordinaire** (retour au dernier point de passage). Aucune physique nouvelle : `SIM_VERSION` 14 et les golden inchangés. Le jeu joue le grésillement de la lave à la chute (`OneShot` `"lave"`, `son/extension.ts`) au lieu du bruit de chute.

## Ambiance (rendu seul)
- **Palette** `volcan` (`PALETTE_DEFS`, `THEMES_C`, `PISTE_A`, `POST_3`, `CIEL_3`) : ciel orange et sombre, brume rouge, soleil bas ; route d'obsidienne gris violacé, rebords de roche noire et jaune « danger ». Le sol lointain est une **lave texturée et lumineuse** (`SolC` `"lave"` : croûte noire, veines claires ; `ThemeC.solLumineux` en fait la carte d'émission) ; le talus est de basalte (`ThemeC.talus`).
- **Lisibilité** : la lave (`#e07010`) s'écarte de l'orange de Track (ΔE 2000 > 12) : les tests de la voiture (`voitureModeles`) et de la personnalisation (`persoLisibilite`) parcourent `TOUS_LES_THEMES`.
- **Décor plein** (`scene/decor/volcan.ts`, à la demande comme les autres) : orgues de basalte, cônes de scories au cratère lumineux, fissures de lave, roches, panneau « danger » ; strates et petits éléments (`plein.ts`). **Horizon** `"volcans"` : cônes tronqués au cratère lumineux et panaches de fumée. **Cendres** et braises dans l'air (`vie.ts`).
- **Bord de route vivant** (`bordJeu.ts`, comme TCG2) : panneaux « danger » clignotants avant les sauts (rôle « signaler »), **geysers de braise** au lieu des canons à étincelles (ils crachent au passage de la voiture), quatre **petites éruptions** au loin (gerbes qui reviennent toutes les 7 s). Présentation seule.
- **Sons** : pas d'ambiance continue (le lot 56 l'interdit, `ambiances.test.ts`) ; la lave à la chute. **Musique** : aucune piste ajoutée (`musique/` n'est pas une zone de Track ; la scène `theme:volcan` viendra avec la rotation).

## Figures (générateur v24, `since: 24`, `only: ["volcan"]`)
- `saut-coulee` (la **signature** `lavaJump`) : un appel au-dessus d'une coulée (le vide), réception balisée ; `epingle-cratere` : une épingle serrée bordée de lave ; `crete-cratere` : une crête puis un virage au bord du cratère (`figuresVolcan.ts`).
- Le thème favorise aussi les sauts de virage, doubles sauts, crêtes et épingles de la grammaire et des séquences techniques (TC1) ; ni glace, ni terre, ni cuve.
- **Validation** : le pilote finit chaque figure (deux sens, trois largeurs) et les circuits du jour au Volcan se valident (120 jours sur 120 mesurés au lot, 207 ms en moyenne ; 24 jours dans `packages/sim/test/volcan.test.ts`) ; règles de pose et bas-côtés : `apps/web/test/decorPose.test.ts` et `terrain.test.ts` ajoutent 8 circuits du Volcan à leur échantillon.

## Outils
- Planche du lot : `node apps/web/e2e/captures-lot-tt1.mjs` (vite preview sur 4173 ; `SEULE=<vue>`, `PLANCHE=1`).
- Vignettes de relecture de la future coupe : `npm run campagne:vignettes -w @cdj/web -- --theme volcan --jours AAAA-MM-JJ,…` (écrites dans `docs/lots/img/vignettes-volcan/`) ; l'outil lit désormais le nombre de coupes du registre de la campagne.
