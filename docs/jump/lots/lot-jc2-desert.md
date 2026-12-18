# Lot JC2 (Jump) — Le Désert, sixième thème

Fiche technique (constantes, règles, versions) : [`../desert-lot-jc2.md`](../desert-lot-jc2.md).

## Pour les joueurs
- [Jump] Nouveau thème : le Désert, avec ses sables mouvants, ses tourbillons et ses pièges. // New theme: the Desert, with quicksand, sand whirls and traps.

## Scénario pour Nathan
Sur le lien d'aperçu de la PR, ouvrir `?bac=desert` (les 14 morceaux de bout en bout, aucun temps envoyé) : traverser des sables mouvants, monter dans un tourbillon, esquiver les boules de feu des totems, écraser ou éviter le scorpion. Puis jouer le premier jour de Désert : `?seed=2026-12-22` (l'aperçu ouvre les jours à venir).

## La mécanique retenue, et pourquoi
- **Sables mouvants** : immobile, Jumpy s'enfonce ; courir ou sauter l'en sort. Le seul danger qui punit l'attente, à l'inverse des pièges à horloge.
- **Tourbillon** : une colonne de vent qui va et vient et porte vers le haut. Un ascenseur qu'il faut attraper ; il ne tue pas.
- **Totem à boules de feu** : il crache trois boules de feu en cloche, à passer dessous ou entre deux ; autre rythme et autre trajectoire que les canons.
- **Scorpion** : plutôt que le serpent, il réutilise la patrouille de JC1 (écrasable en marche) et ajoute un arrêt où il dresse son dard : lisible, et la queue levée annonce avant de tuer.

## Les 14 morceaux (exigence mesurée de 1 à 5)
| Exigence | Morceaux |
|---|---|
| 1 | gué, dunes, idole (boules de feu) |
| 2 | temple, arène (scorpion et boules de feu), tombeau (tout), nid (deux scorpions) |
| 3 | îlots (sables au-dessus du vide), scorpion, relais (deux tourbillons) |
| 4 | sanctuaire, galerie |
| 5 | tornade (tourbillon sur un gouffre), puits |

Chaque variante est prouvée par le solveur, avec ses marges (`tools/beam.ts`).

## Versions et thème du jour
Simulation v16, générateur g28, bascule au 21/12/2026. Jours figés, golden et rediffusions d'avant inchangés. Sur 60 jours dès la bascule : **10 jours pour chacun des six thèmes** (Désert : 22/12, 01/01, 06/01, 09/01, 18/01, 21/01, 30/01, 02/02, 12/02, 15/02).

Mesuré (générateur g28) : sur 120 jours dès la bascule, 20 jours de Désert ; 67 des 81 morceaux permis sortent ; aucun morceau ne revient avant 4 jours. Sur 10 jours de Désert : 7,1 % de tirages validés (tous thèmes : 3 à 18 %), aucun niveau de secours, la mécanique pèse 30 à 40 % du niveau.

## Le thème
Plein jour couleur sable (choix de Nathan), grès à briques, dunes, grand soleil, ambiance « vent de sable », musique « Caravane » (générée par le code).
Sur ce seul thème clair, les dangers et les repères sont cernés de sombre (et la lisibilité des dangers se juge au plein **ou** au cerne, 3:1) ; Jumpy n'a **pas** de cerne (retiré à la demande de Nathan) : le jaune de départ se détache des sols (≥ 3:1) mais peu du ciel et des dunes, de la couleur du sable. Deux autres règles changent pour lui seul : les plans du fond sont plus clairs que les tuiles (et non plus sombres), et l'écart du tapis et de la glace avec le ciel se mesure sur leur bande sombre (la limite de 2,4 ne vaut que pour les thèmes sombres). Les contrastes des blocs clignotants et alternés, des lasers et du vent ne jugent que les cinq thèmes sombres : aucun niveau de Désert généré n'en contient (gardé par un test) ; seul l'aperçu développeur `?module=…&theme=desert` peut en rhabiller un sur fond clair.

## Captures
| Sables | Tourbillon |
|---|---|
| ![sables](img/lot-jc2-sables.png) | ![tourbillon](img/lot-jc2-tourbillon.png) |
| ![totem](img/lot-jc2-dards.png) | ![scorpion](img/lot-jc2-scorpion.png) |
| Totem et boules de feu | Scorpion |

## Budget
`jump.jsCss` : 411,46 Ko (+7,86 Ko pour ce lot), plafond relevé de 406 à 414 Ko sur décision de Nathan (`docs/plateforme/budgets.md`).

## À trancher par Nathan
- **Corps sans cerne** : sur le Désert, menthe, ciel, lilas, rose et les teintes sombres de l'Aurore n'atteignent pas 3:1 sur certains sols (mesuré, 2,3 à 2,95 ; Aurore 1,6 à 1,9) ; le test ne juge plus que le jaune de départ sur ce thème. Redonner un cerne aux corps non jaunes, ou garder ainsi ?
- **Mise en production** : la production est encore en g26 (étiquette du 05/12). **Les 18, 19 et 20/12 sont figés dans cette PR** (décision de Nathan le 18/12, JC1 n'étant pas en production) : fichiers `apps/jump/public/levels/2026-12-18|19|20.json`, produits par `freeze:days` avec le code de l'étiquette `prod-2026-12-05-2229` (g26, sim v14), donc les niveaux que la production sert. Les canons (JC1) et le Désert commencent le 21/12 ; après le 20/12, décaler la bascule si la mise en production tarde.

## Aussi changé (zone de plateforme)
`packages/visuels` (thème, cerne optionnel du personnage), `packages/ui` (une réplique), `musique/`, les deux pages de mentions (crédit), références des bancs de l'API (thème et seuils de Jump seulement), deux tests de l'API (`niveauxFil` : jours décalés après la bascule et vrai calendrier ; `smokeMortsJump`), outil de variété, outil des vignettes (mondes lus du registre ; `--morceaux=` pour la relecture). Vidéo CrazyGames : un thème sans jour figé passé est sauté. Correctif : `desert-gue` a une seconde borne (trois de ses variantes étaient refusées).

## Vérifié / non vérifié
CI de la PR ; en local (Windows), les échecs restants se reproduisent sur `main`, et `npm run verifier` n'a pas été lancé tel quel (suites Vitest et navigateur lancées à part). Non vérifié : téléphone réel, écoute de la musique et des sons, jouabilité ressentie. La campagne et son 6ᵉ monde restent à la relecture (le compositeur ne tire pas encore les morceaux du Désert).
