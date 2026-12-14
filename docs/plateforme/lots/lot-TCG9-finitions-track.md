# Lot TCG9 — Les finitions de Daily Track avant la soumission

Branche `claude/daily-track-crazygames-finish-sq29tj` (zones Track + `crazygames/track/` + `packages/ui` + `e2e/`). Golden, `SIM_VERSION` et physique inchangés ; Du Jour identique hormis les jetons de couleur.

## Ce qui est fait
1. **GT au Salon CrazyGames** : sur le service CrazyGames la voiture annoncée se vérifie selon `DEBLOCAGES_CRAZYGAMES` (`voitureAutoriseeCrazyGames`, `garageCrazyGames.ts` ; progression lue dans `campaign_runs`), GT et civile permises d'office. Test : `apps/api/test/crazygamesTrack.test.ts` (GT conservée, rallye verrouillé puis débloqué après 5 courses). Le Garage de Du Jour ne change pas (banc Track identique).
2. **« ‹ MENU »** : `apps/web/crazygames/barre.ts` rhabille la barre de la campagne et de l'arrivée ; Du Jour inchangé. Vérifié par l'e2e du zip (`build.spec.ts`).
3. **Menu sur décor fixe** : le menu CrazyGames se pose sur le stade en plein jour (aucun phare) ; la scène du circuit revient en course (`sceneDe`, `main.ts`, derrière `menuMod`). e2e `menu.spec.ts` : un jour de nuit, palette « stade », 0 phare ; le Défi du jour reprend « nuit ».
4. **Jetons `track-avance` (#3FD46A) et `track-retard` (#FF5A4F)** dans `@cdj/ui`, quatre paires AA ajoutées à `contraste.ts` ; HUD (écart, flash) et portiques (`sensations.ts`, test d'accord) les utilisent.
5. **Bronze** : `AutopilotOptions.gaz` (« gaz bridé », outil hors ligne seulement) et `npm run campagne:bronzes -w @cdj/sim` : seuls les Bronze de 4 circuits sont recherchés (Diamant, Or, Argent vérifiés identiques par l'outil). Campagne non publiée : changement permis.
6. **Noms** des 8 coupes et 40 circuits (catalogue fr + en, `apps/web/src/catalogue.course.campagne.*.ts`) ; l'identifiant « 1-1 » reste celui des adresses et classements.
7. **Couvertures** refaites (`plan.json` : autres pas de rejeu, mêmes poses) : plus de poutre de portique ni de panneau noir ; portrait du canyon gardé. Le carré garde un petit pylône sombre à l'extrême gauche (accepté).
8. **Vidéo** : le passage de nuit (4-2) est remplacé par le rallye (3-2, 2040, 3,5 s) ; l'outil valide le montage (18 s). Les images de la vidéo rendue n'ont pas été regardées une à une.
9. **`e2e/profil.spec.ts`** : les trois tests dépendants de l'ordre créent eux-mêmes leurs appareils (`appareilsDeNowy`, idempotent), mêmes assertions ; vérifiés seuls (`-g`) et en suite (7/7).

## Nouveaux seuils de Bronze
| circuit | avant | après | × Diamant | Argent (inchangé) |
|---|---|---|---|---|
| 4-2 | 49 108 | **50 792** | 1,129 | 48 054 |
| 4-5 | 51 361 | **53 093** | 1,126 | 50 431 |
| 5-4 | 54 805 | **56 267** | 1,132 | 53 162 |
| 7-3 | 60 858 | **62 972** | 1,131 | 59 603 |

(ms ; rapport complet `docs/track/campagne-fantomes-rapport.md`, fiche `docs/track/campagne-lot-tcg4.md`.)

## Noms proposés (fr / en) — Nathan peut les changer dans un lot « b »
| coupe | nom | circuits 1 · 2 · 3 · 4 · 5 |
|---|---|---|
| 1 | Premiers Sillons / First Furrows | Chemin des Blés / Wheat Lane · Pré Fleuri / Meadow Run · Moulin Vieux / Old Mill · Haie Vive / Hedgerow · Grand Verger / Orchard Loop |
| 2 | Grands Gradins / Big Bleachers | Tribune Sud / South Stand · Pelouse Folle / Turf Rush · Chicane Haute / High Chicane · Tour d'Honneur / Victory Lap · Grande Finale / Grand Final |
| 3 | Poussière Folle / Wild Dust | Gravier Rouge / Red Gravel · Sous-Bois / Forest Cut · Pont de Bois / Timber Bridge · Épingle Sèche / Dry Hairpin · Étape Reine / Queen Stage |
| 4 | Néons Noirs / Black Neon | Phares Allumés / Headlights On · Néon Bleu / Blue Neon · Sillage Lunaire / Moon Trail · Minuit Pile / Midnight Mark · Aube Lointaine / Far Dawn |
| 5 | Rues Vives / Busy Streets | Place Centrale / Central Square · Rue des Toits / Rooftop Row · Grand Boulevard / Grand Avenue · Passerelle / Skybridge · Tour de Verre / Glass Tower |
| 6 | Plein Gel / Deep Freeze | Blanc Total / Whiteout · Lac Gelé / Frozen Lake · Crête de Givre / Frost Ridge · Longue Glissade / Long Slide · Cap Polaire / Polar Cape |
| 7 | Feu des Mesas / Mesa Fire | Piste des Cactus / Cactus Trail · Gorge Étroite / Narrow Gorge · Soleil Couchant / Sundown · Arche de Pierre / Stone Arch · Saut du Faucon / Falcon Leap |
| 8 | Toit du Monde / Roof of the World | Premier Lacet / First Switchback · Neige Haute / High Snow · Mur de Roche / Rock Wall · Ciel Ouvert / Open Sky · Le Sommet / The Summit |

## Captures
`lot-TCG9-finitions-track/` : `1-menu.png` (menu du zip, décor de jour, GT éclairée, pas de cône — le circuit du jour de la prise était la Banquise : la preuve « jour de nuit » est l'e2e), `2-couverture-paysage.png`, `3-couverture-portrait.png`.

## Vérifié
Tests unitaires (sim campagne 49, ui + sensations, web 1322, api `crazygamesTrack`), e2e web (`menu` 6, `campagne`, `profil` 7), e2e du zip 18 + « aucune trace » 7, `tsc -b`. Budgets : `track.horsThree` mesuré 158 994 o (plafond 159 000 ; main : 158 912) — **marge de 6 o**, à relever par Nathan au prochain lot de Track.

## Pour Nathan
- Essayer : artefact `daily-track-zip` → `npm run crazygames:essayer -- track` → http://127.0.0.1:4178/ : menu clair, noms dans la campagne, « ‹ MENU » à l'arrivée du 1-1 ; puis les trois couvertures du dossier `crazygames/track/couvertures/`.
- À ajouter à `docs/plateforme/identite.md` § 3.3 (je n'y touche pas) : les jetons `--track-avance` et `--track-retard`.
- Le texte du menu (`menu.campagne.etat`) montre encore le thème, pas le nom de la coupe.
- Du Jour : le vert et le rouge des écarts de Track changent légèrement (#5DBB63 → #3FD46A, #D7263D → #FF5A4F) : la PR porte une ligne « Pour les joueurs ».
