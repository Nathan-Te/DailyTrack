# Daily Track (CrazyGames) — effets et sons, écran par écran (lot TCG0)

Relevé fait dans le code de Track le 07/12/2026 (chemins sous `apps/web/src/`). **Existe** : déjà dans le jeu, à reprendre tel quel ou à régler. **Manque** : à faire. Coût : **S** ≈ une demi-journée d'agent, **M** ≈ un lot court, **L** ≈ un lot entier. Les sons sont procéduraux (Web Audio, `audio.ts`, `son/extension.ts`) : un son neuf est une recette de plus, pas un fichier.

## 1. Tutoriel d'arrivée
| | Effet ou son | État | Coût |
|---|---|---|---|
| Existe | « Comment jouer » au premier lancement, schéma des commandes tactiles et clavier (`howtoUi.ts`, `howto.ts`) ; aide « le chrono tourne » après 2,5 s à l'arrêt (`main.ts`) | à transformer en consignes en jeu | — |
| Manque | Consigne qui apparaît au bon endroit du circuit (position de la voiture), validée par le geste | | M |
| Manque | Bouton à toucher qui pulse (commande tactile allumée) ; touche clavier dessinée | | S |
| Manque | « Ding » de consigne réussie (le tic d'interface existe : variante plus brillante) | | S |
| Manque | Circuit tutoriel fixe (graine figée, court, épingle, 3 points de passage) | | S |

## 2. Menu principal
| | Effet ou son | État | Coût |
|---|---|---|---|
| Existe | Caméra qui survole la scène autour de la voiture (`main.ts`), coupée par « mouvement réduit » ; orbite au doigt (Garage, `garage.ts`) ; musique « menu » commune | à réutiliser | — |
| Existe | Tic d'interface sur les boutons (`son/extension.ts`, sauf version légère) | | — |
| Manque | Tuiles qui s'enfoncent au toucher, entrée des tuiles en cascade, survol à la souris | | S |
| Manque | Moteur de la GT qui « rugit » au toucher de la voiture (le moteur à échantillons existe) | | S |

## 3. Campagne
| | Effet ou son | État | Coût |
|---|---|---|---|
| Manque | Coupe qui se déverrouille (cadenas qui saute, éclat), circuit suivant qui s'ouvre | | S |
| Manque | Barre de progression de la prochaine voiture qui se remplit après une course | | S |

## 4. Course
| | Effet ou son | État | Coût |
|---|---|---|---|
| Existe | Écart à chaque point de passage, plaque « PC n/total » (`main.ts`, `hud.css` : diamant devant, orange derrière) | **à passer en vert / rouge** | S |
| Existe | Flash du point de passage, gerbe bleue, cloche, vibration 25 ms (`fx.ts`, `main.ts`, `son/extension.ts`) | | — |
| Existe | Traits de vitesse `#lines`, champ de vision +10° au-delà de la pointe, coup de +4° / +7° au turbo, caméra plus basse et plus loin (`speedFeel.ts`, `main.ts`) | **à rendre plus visible** (CrazyGames : « dopamine ») | S |
| Existe | Fumée, poussière, éclats, étincelles, flammes du turbo, réception, traces de pneus, compteur en couleurs, secousses, vibrations (`fx.ts`, `speedFeel.ts`) | | — |
| Existe | Feux du portique, 3-2-1-« GO », bips du décompte (`feux.ts`, `main.ts`) | | — |
| Existe | Étiquettes 3D au-dessus des fantômes (Salon, « Ma sélection » : `salonGhosts.ts`) | à réutiliser pour les médailles | — |
| Manque | **Fantômes des médailles** (bronze, argent, or, auteur) qui roulent avec toi, nommés ; liste des cibles barrée au fil des dépassements | | L |
| Manque | « Overtake! » au dépassement d'un fantôme, son de dépassement (souffle + note montante) | | M |
| Manque | Son « nouveau meilleur secteur » (écart vert) distinct de la cloche | | S |

## 5. Arrivée
| | Effet ou son | État | Coût |
|---|---|---|---|
| Existe | Confettis (et confettis 3D du Stade), son d'arrivée, son de médaille (plus de notes à chaque palier, le diamant scintille), badge « Nouveau record » avec l'écart, « 14e sur 212 » et « +N places », ligne « Nouvelle voiture » (`fx.ts`, `arriveeUi.ts`, `main.ts`) | | — |
| Manque | Médaille qui tombe, rebondit et brille (aujourd'hui un autocollant fixe : aucune animation dans `arrivee.css`) ; apparition en cascade | | S |
| Manque | Son « nouveau record » (aujourd'hui : arrivée + médaille seulement) ; « happytime » de CrazyGames sur un record (règle CG1, déjà écrite pour Jump) | | S |
| Manque | Bouton « Next » (circuit suivant de la coupe) | avec la campagne | — |

## 6. Daily Challenge
| | Effet ou son | État | Coût |
|---|---|---|---|
| Existe | Classement du jour, fantômes, médailles, jours passés | | — |
| Manque | Compte à rebours vivant, rang qui « monte » à l'arrivée (compteur qui défile) | | S |

## 7. Live Lobby
| | Effet ou son | État | Coût |
|---|---|---|---|
| Existe | Fantômes des autres nommés, « X t'a dépassé », finale « Dernière chance », podium, décompte du suivant (`salonGhosts.ts`, `salonMode.ts`, `salonUi.ts`) | | — |
| Manque | Podium animé (marches qui montent), son de podium, toast « tu passes X » côté joueur | | S |

## 8. Garage
| | Effet ou son | État | Coût |
|---|---|---|---|
| Existe | Studio (lumière de présentation, plateau à reflet), rotation lente, orbite, silhouette d'une voiture verrouillée (`garageStudio.ts`, `garage.ts`) ; moteur propre à chaque voiture (8 boucles) | | — |
| Manque | Déblocage mis en scène (la silhouette se colore, éclat, son), coup de gaz à la sélection | | S |

**Total des manques** : 1 L (fantômes des médailles), 2 M (consignes du tutoriel, « Overtake! »), une douzaine de S. Tout effet neuf suit la règle du lot 9 : il tient dans ses pools, se coupe avec `?fx=off`, ne touche jamais la simulation ; un son neuf passe par `Compteur.bref` et reste muet pour les fantômes.
