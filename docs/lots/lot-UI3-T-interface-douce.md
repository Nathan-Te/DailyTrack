# Lot UI3-T (Track) — la nouvelle interface : tous les autres écrans

Suite de [UI2-T](lot-UI2-T-interface-douce.md). Maquette : `docs/track/maquettes/interface-moderne.html`, variante A. Règle : [interface-douce](../regles/web/interface-douce-lot-ui2-t.md). Présentation seule : `packages/sim`, golden, rediffusions et jours figés inchangés ; rien dans `packages/ui/src` ni dans `voiture/`.

## Fait
1. **Menu** : scène ouverte, tuiles en bas, barre du bas, une seule tuile d'action.
2. **Campagne** : dix coupes avec leur avancement, cinq circuits, quatre temps, « Jouer », sans chargement.
3. **Jour, archives, classement** : podium en pastilles, ta ligne reste à l'écran.
4. **Pause, réglages, aide, commandes, tutoriel** : panneaux doux.
5. **Garage** : onglets en grille, rangées claires, aucun aplat.
6. **Salon, podium, rediffusion, spectateur, fantômes** : même habillage.
7. **Arrivée** : puce « Encore … » à l'encre ; la vue se décale pour garder la voiture entière ; échelle au-dessus des actions sur téléphone couché.
8. **Ménage** : ancien habillage retiré ; `test/interface.test.ts` l'empêche de revenir.

## Captures
| écran | capture |
|---|---|
| Menu | ![](lot-UI3-T/menu-ordinateur-claire.jpg) |
| Campagne | ![](lot-UI3-T/campagne-telephone-nuit.jpg) |
| Jour | ![](lot-UI3-T/jour-ordinateur-nuit.jpg) |
| Archives | ![](lot-UI3-T/archives-telephone-claire.jpg) |
| Classement | ![](lot-UI3-T/classement-ordinateur-claire.jpg) |
| Pause | ![](lot-UI3-T/pause-telephone-nuit.jpg) |
| Réglages et commandes | ![](lot-UI3-T/reglages-ordinateur-nuit.jpg) |
| Comment jouer | ![](lot-UI3-T/aide-telephone-claire.jpg) |
| Tutoriel | ![](lot-UI3-T/tutoriel-ordinateur-claire.jpg) |
| Garage | ![](lot-UI3-T/garage-telephone-nuit.jpg) |
| Salon | ![](lot-UI3-T/salon-ordinateur-nuit.jpg) |
| Live Lobby | ![](lot-UI3-T/lobby-telephone-claire.jpg) |
| Podium | ![](lot-UI3-T/podium-ordinateur-claire.jpg) |
| Arrivée du Salon | ![](lot-UI3-T/finSalon-telephone-nuit.jpg) |
| Rediffusion | ![](lot-UI3-T/rediffusion-ordinateur-nuit.jpg) |
| Fin de rediffusion | ![](lot-UI3-T/finRediffusion-telephone-claire.jpg) |
| Arrivée retouchée | ![](lot-UI3-T/campagne-ordinateur-claire-arrivee.jpg) |

Outil : `CAPTURES=1 npx playwright test captures-lot-ui3` (les vignettes du Garage, chargées à la demande, peuvent être vides à la capture).

## Éléments déplacés (aucune fonction retirée)
- Accueil du jour : le bouton **Garage** passe de l'en-tête à la rangée de liens.
- Menu : **Réglages**, profil, aide et éditeur (grisé sur CrazyGames) sont dans la barre du bas.
- Campagne : les images des coupes sont remplacées par leur numéro, leur nom et cinq pastilles.

## Écarts avec la maquette et limites
- Il n'y a **pas de mode photo** dans Track : rien à habiller.
- La galerie des circuits, la page d'administration et l'outil de réglage (`?debug`) sont internes et gardent leur ancien style.
- En **portrait**, au premier passage du jour, le panneau d'arrivée couvre presque tout l'écran : la voiture reste cachée.
- Sur ordinateur, en rediffusion, le compteur de vitesse recouvre l'aide clavier (déjà le cas avant).
- Non essayé sur un vrai téléphone ni à la manette physique.

## Poids (gzip, octets)
| ligne | avant | après | plafond |
|---|---|---|---|
| `track.jsCss` | 322 128 | 321 305 | 323 000 |
| `track.js` | 307 871 | 307 949 | 308 000 |
| `track.css` | 14 257 | 13 356 | — |
| `track.horsThree` | 172 903 | 172 981 | 174 000 |

Le premier chargement perd 823 o au total. `track.js` seul prend 78 o (cadrage de l'arrivée, classes des panneaux) : **il ne reste que 51 o**. Mesures après fusion de UI3-J, dont les médailles dessinées (socle commun) s'affichent aussi à l'arrivée de Track. Aucun relèvement. Les lignes à la demande tiennent toutes (`budgets-controle` vert). Pour regagner de la marge sur `track.js`, un lot devra sortir un écran de plus du premier chargement.

## Accessibilité
`e2e/accessibilite.spec.ts` passe axe sur chaque écran, en clair et de nuit. Il a trouvé, et le lot corrige : des noms lus sans le texte visible (retour de 5 s, coupes et circuits, Turbo et Drift) et des miniatures d'archives sans nom pendant l'attente.

## Tests modifiés
| test | raison |
|---|---|
| `e2e/accueil.spec.ts` (clavier) | le contour « ambre sur asphalte » n'existe plus : contraste ≥ 3:1 sur le panneau, dans les deux ambiances |
| `e2e/garage-pieces.spec.ts` | le total des pièces (77) était périmé (101) : lu dans la simulation |
| `e2e/accessibilite.spec.ts` | trois parcours ajoutés |
| `test/interface.test.ts` | garde-fou contre l'ancien habillage |
| `e2e/captures-lot-ui2.spec.ts` (outil) | la boucle repart avant la capture de l'arrivée |

## Déjà en échec sur `main` (famille Régression, non corrigés)
`salon.spec.ts:387` (clic sur `#home-salon`), `watch.spec.ts:16` (dépend de la date) et `watch.spec.ts:52` (`#watch-back` invisible). `watch.spec.ts:239` est instable (2 passages sur 3 ici) : il compare deux lectures d'un classement fictif.

## Pour les joueurs
- [Track] Menu, campagne, Garage et classements prennent le nouveau style. // Menu, campaign, Garage and leaderboards get the new look.
