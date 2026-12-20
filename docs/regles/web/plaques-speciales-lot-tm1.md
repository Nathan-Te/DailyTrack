# Plaques spéciales : fin d'effet verte, moteur coupé et direction bloquée en figures (lot TM1, générateur v25)

**Glissante (`Eg`) et rebond (`Eb`) : désactivés** (décision de Nathan, 20/12/2026 : la glace existe déjà ; le rebond n'a rien à franchir avant les obstacles animés). Leur code reste dans la simulation, le pilote, le rendu et les tests, **mais aucune figure du générateur ni aucun scénario ne les pose** : les paragraphes ci-dessous les décrivent pour le jour où un lot les réactive (une figure dans `figuresPlaques.ts`, son tour dans `BLOCS_V25`, une ligne de catalogue `figures.plaque*`, le scénario). Les deux figures restantes sont `plaque-moteur-descente` et `plaque-direction-saut`.

Règle du générateur v25 (`GENERATOR_VERSION` 25, `GENERATOR_PLAQUES` de `rythmes.ts`). Les versions d'avant restent dans le code (jours du registre, golden : `packages/sim/CLAUDE.md`, « Registre des jours »).

## Ce qui existait déjà (le prompt du lot l'ignorait)
Les lots 8 et 58 avaient déjà : turbo et super turbo, moteur coupé (`C`), direction bloquée (`Ed`, 1,5 s), freins coupés (`Ef`), régulateur (`Er`), voiture fragile (`Ex`) et la remise à zéro (`E0`). Le lot TM1 **ajoute** deux plaques, **recolore** la remise à zéro en vert, et pose les anciennes dans des situations neuves (figures).

## Les deux plaques nouvelles (`track.ts`, `car.ts`)
| plaque | notation | code | effet | fin |
|---|---|---|---|---|
| glissante | `Eg` | `FX_SLIPPERY` 7 | adhérence latérale des deux essieux × `fxSlipGrip` 0,35 ; motricité et freinage × `fxSlipTraction` 0,55 ; même sur la route | plaque verte `E0`, point de passage, arrivée, reprise |
| rebond | `Eb` | `FX_BOUNCE` 8 | **un instant, pas un état** : `vy` monte à `fxBounceSpeed` 10 m/s (jamais réduite si elle est plus haute) | immédiate (aucun effet ne reste) |
- Glissante : durée `fxTicks = -1` (`FX_JUSQUAU_POINT`, jamais décrémentée : `fxTicks > 0 &&`), donc **aucune clé de `CarState` de plus** (le golden de l'état ne bouge pas). Mesure : à même braquage, la vitesse latérale monte de 17,9 à 23,3 m/s, le pilote d'auteur est plus lent sous `Eg` que sans.
- Rebond : mesuré 2,09 m de haut, 0,8 s de vol, ≈ 35 m franchis à 20, 30 ou 40 m/s. **Il ne franchit pas un vide** (cellules de 32 m : il faudrait plus de 47 m/s et la fenêtre de `trackJumps`) : les figures n'en font franchir que des marches (`U`) et des descentes (`D`). Il ne remplace pas un effet en cours (la voiture lancée n'est ni fragile ni sans freins) : règle d'équité.
- **La durée** : « jusqu'au prochain point de passage ou jusqu'à la plaque verte » pour la glissante. Pas de durée fixe : la glissante est une **zone** que le joueur voit commencer (plaque) et finir (plaque verte), et que le pilote d'auteur sait prévoir (`zonesGlissantes`, autopilot.ts : il y lève le pied et compte l'adhérence réduite) ; une durée en secondes dépend de la vitesse, donc de l'endroit où la voiture sort de l'effet — non mesuré, parce que choisir la zone suffisait et rend le circuit **lisible** (on sait ce qui est glissant avant d'y entrer). **Les effets d'avant ne changent pas** (la direction bloquée reste à 1,5 s : des circuits publiés l'utilisent) ; le moteur coupé de la figure `plaque-moteur-descente` dure jusqu'à la plaque verte (`E0`), celui d'avant jusqu'au point de passage.

## Les figures (`figuresPlaques.ts`, `bloc: true`, `since: 25`)
- *(désactivée)* `plaque-glissante` (technique, 3 variantes) : `Eg`, un virage large (jamais un serré), `E0`.
- *(désactivée)* `plaque-rebond` : `Eb` puis une marche `U` ou une descente `D`. **Ni `relief` ni catégorie « relief »** : une marche d'un niveau ne fait pas le dénivelé de 12 m que le circuit exige (`MIN_RELIEF`), et le générateur refusait la figure chaque fois qu'elle était la première (mesuré : 0 livré sur 46 tours avant la correction, 13 après).
- `plaque-moteur-descente` (technique, `cut`) : `C`, une descente, `E0` avant le virage large. Le générateur ne pose pas le point de contrôle forcé deux blocs après le `C` (`finCoupe`, `cutAt`) : la plaque verte le remplace.
- `plaque-direction-saut` (saut ; Stade, Rallye, Canyon, Campagne, Nuit) : `Ed` sur la droite qui mène au saut, `E0` après la réception.
- Tout est validé par le pilote : chaque variante, deux sens, trois largeurs, aucune reprise, `fauteEffets` nul (`test/plaques.test.ts`).

## Règles d'équité (`fauteEffets`, generator.ts)
Rebond : jamais sous un effet ; ni virage, ni coup de pied, ni vide, ni saut, ni plaque, ni moteur coupé, ni cuve dans les trois blocs qui suivent. Glissante : aucun virage serré, coup de pied, vide, plaque, super turbo ni cuve avant la plaque verte. Un effet est toujours éteint avant l'arrivée. **Jamais de plaque cachée** : les figures s'ouvrent par deux droites, jamais juste après un point de passage ni après un virage.

## Dans le générateur
- **Par thème** (`BLOCS_V25`, themesVersion.ts) : le tour des familles de blocs du thème (lot 58) reçoit les plaques ; Col et Campagne, qui n'avaient aucune famille, en ont ; la Banquise (le tube de glace) et le Lagon gardent la leur ; le Volcan (hors rotation) reçoit le moteur coupé. Mécanisme du lot 58 inchangé (`TENTATIVES_BLOCS`, `TOUR_BLOCS`, un tour vide `""` = un circuit sans famille).
- **Dosage** : aucun circuit mesuré n'a plus d'une plaque spéciale (le plafond de trois est tenu par construction : une famille par circuit) ; `test/plaques25.test.ts`.

## Mesure (270 jours depuis le 01/03/2027, `apps/api/scripts/measure-generator.ts` pour les durées ; script de présence dans le README)
Voir le README du lot : part des circuits avec une plaque (anciennes et nouvelles), avec une plaque nouvelle, durée d'auteur, temps de génération, avant (v24) et après (v25).

## Rendu (apps/web)
- Couleurs `COULEURS_EFFET` (`scene/palier1.ts`) : glissante bleu glace `0xc6ecff`, rebond jaune `0xffd83a`, **fin d'effet vert `0x2bd94a`** (était crème) ; icône peinte sur la bande (zigzag, deux arches) et nom sur le portique (`course.portique.glissante`, `.rebond`) ; `test/blocsEffet.test.ts` : ΔE 2000 > 12 entre elles et avec l'orange de la voiture.
- HUD : « Glissante jusqu'au point de passage » (`course.effet.glissanteJusque`, effet sans compte à rebours). Sur la voiture : étincelles bleu pâle aux roues arrière (glissante), fumée d'échappement qui tousse (moteur coupé), éclat jaune et secousse au rebond. Sons : `rebond` (ressort) et `glisse` (souffle), deux sons de plus dans `audio.ts`.
- Annonces : « Route glissante : lever le pied ! », « Rebond ! » ; une ligne dans « Comment jouer » (`aide.point.but`).
- Scénario `?scenario=plaques` (`createPlaquesTrack`, circuits.ts) : le moteur coupé avant une descente, puis la direction bloquée avant un saut, ≈ 30 s, validé par le pilote ; liste de l'administration et préréglage `Plaques spéciales`.
