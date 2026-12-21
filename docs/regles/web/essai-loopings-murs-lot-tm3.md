# Essai des loopings et des murs (lot TM3) — constats et verdict

Fiche d'essai : **aucune règle nouvelle tant que Nathan n'a pas tranché.** Le prototype n'est lu par aucun circuit du jour (`packages/sim/src/ruban.ts`, `rubanCourse.ts`, non exportés par `index.ts` ; page `apps/web/src/looping/`, `?scenario=looping`, fermée en production par `isRestricted`). Le retirer = supprimer ces fichiers, le bloc `scenario === "looping"` de `main.ts`, l'entrée de `packages/ui/test/applications.ts` et les trois fichiers de test (`ruban.test.ts`, `cameraRuban.test.ts`) ; rien d'autre ne le référence. (Le correctif de l'annonce, `mecaniqueAnnoncee`, est indépendant : il reste.)

## Ce que la simulation sait déjà faire
- **Le monde est un champ de hauteurs** (`world.sample(x, z)` : une hauteur par point) : aucune surface au-dessus d'une autre, donc ni looping, ni tunnel, ni mur au plafond. La voiture est 2,5 D : un cap, un tangage et un roulis lus sur quatre ressorts posés sur ce champ.
- Les surfaces courbes existantes sont des **hauteurs** : dévers, route bombée, relevé à 45°, cuves (`substepShell` : la seule exception, une normale dans l'état et une paroi verticale, tenue au-dessus de 24–34 m/s), mur roulable (la route reste horizontale, c'est le mur qui est latéral). Aucune ne retourne la voiture.
- Une boucle a déjà été prototypée au lot 58b (ruban piloté, table de 193 points) et mise de côté par Nathan (commit `a8e6799`). Ce lot reprend l'idée avec un modèle complet (courbure, vrille, décrochage), mesuré.

## Le prototype (le « ruban »)
Une route = une **table de repères** (avance / gauche / haut tous les 0,5 m) construite par des pièces (droite, plaque, looping de rayon R avec décalage latéral, mur à 90°) ; la voiture au sol est **(s, w, psi, v) sur le ruban** ; en l'air, balistique 3D puis retrouvaille du ruban. Force normale `N = v²·cosψ(κn·cosψ − τ·sinψ) + appui·v²·colle + g·N.y` : **N < 0 = décrochage** (trop lent en haut), bord franchi ou bout du ruban. Un **appui aérodynamique** (0,025 m⁻¹, seulement sur les pièces « collantes ») est ce qui fixe la vitesse minimale sur un mur. Gravité le long du cap = `slopeGravity` (40, comme les cuves). Aucun `Math.sin/cos/atan2` (`math.ts`, `atan2` maison).

## Mesures
| | looping R = 18 m | mur 90° (40 / 70 / 40 m) |
|---|---|---|
| vitesse minimale | **46,0 m/s plein gaz** (formule 45,6) ; **61,9 m/s en roue libre** | **22 m/s** (formule 24,8) |
| trop lent | décroche dans la moitié haute (44 m/s pied levé) ; à 30 m/s cale et redescend | tombe du mur |
- Pointe du plat 48 m/s, plaque 65–66 m/s : **un looping demande une plaque ou une longue ligne droite d'élan** (en roue libre, 62 m/s est au-delà de la pointe du plat).
- **Déterminisme** : course du pilote identique sous Node et dans Chromium (18 117 ms, 0 reprise, 2 174 pas) ; rediffusion de 778 caractères base64url, rejeu identique (empreinte 68375), rediffusion truquée refusée.
- **Coût du rejeu** : 0,32 µs par pas (ruban) contre 2,50 µs (course du jour) : le modèle est plus simple, ce n'est pas un coût à fidélité égale ; table de 1 859 points (≈ 174 Ko en mémoire), construite en 6 ms.
- **Pilote** : le pilote du jeu (planificateur 2D sur `Centerline`) **ne sait ni lire un ruban ni tenir une vitesse minimale** (contrainte inversée : aller assez vite, pas assez lentement). Un pilote de ruban (≈ 20 lignes : volant `kg`, anticipation de 0,12 s) passe looping et mur ; il ne finit pas à 30 m/s de consigne, finit à 40, 45 et 50.
- **Joueur imparfait** (60 essais, départ à 60 m/s) : looping sans bruit 60/60, bruit ± 10 → 59/60, ± 20 → 38/60 ; mur 60/60, 60/60, 32/60. Sans braquer, la voiture sort par le bord du looping (décalage de 22 m : « il faut conduire »). Limite : ce « joueur » suit la consigne du pilote, ce n'est pas un humain.

## La caméra (mesurée sur la course du pilote, `apps/web/test/cameraRuban.test.ts`)
| mode | roulis de l'image au mur | le haut de l'image tourne à |
|---|---|---|
| **mixte (défaut)** | 50° | 233°/s |
| lié (suit la normale) | 90° | 195°/s |
| horizon fixe | 0° | **837°/s** (bascule d'un coup au sommet du looping) |
- Choix : **mixte**. Elle suit le looping comme la liée (aucun à-coup) et ne couche l'image que de moitié au mur. Le premier jet (mélange de vecteurs « haut ») passait par zéro au sommet du looping et tournait à 691°/s : corrigé en ne suivant que le roulis latéral, replié dans [−90°, 90°].
- **Non mesuré : le mal de mer réel.** Les chiffres disent qu'aucun mode ne bascule, pas qu'aucun ne gêne ; c'est ce que Nathan juge sur `?scenario=looping` (touche C : change de mode).

## Verdict
Voir le README du lot (`docs/lots/lot-TM3-loopings-et-murs.md`) : faisable avec **un second modèle de voiture** (jamais une extension de `stepCar`), coût estimé, recommandation.
