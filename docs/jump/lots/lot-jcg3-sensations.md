# Lot JCG3 (Jump) — Daily Jump plus punchy, et les leçons de Daily Track

Fiche de règles : [`docs/jump/sensations-lot-jcg3.md`](../sensations-lot-jcg3.md). Présentation seule : `jump-sim`, golden, rediffusions et jours figés **inchangés** (aucun fichier de `packages/jump-sim` touché). Le tutoriel d'arrivée est le lot suivant.

## 1. Inventaire : ce que Jump avait, ce qui manquait (face à la liste de Daily Track)
| | avant ce lot | ajouté |
|---|---|---|
| Départ | décompte « 3, 2, 1, Partez ! » du HUD (lot 27), muet | chiffre qui claque, un bip par chiffre, éclat + coup de zoom + son au « Partez ! » |
| Saut, réception | poussière et sons (lots 8, 8b) | poussière ×1,8 (secousse : jamais, lot 14) |
| Seconde voie | repère dessiné (lot 16) | éclat, onde et son à l'entrée |
| Morceau suivant | rien | trait de lumière + tic |
| Point de passage | fanion, écart dans la bande du HUD | flash bleu/terre, écart en grand, série, carillon qui monte |
| Record / arrivée | bandeau, gerbe de confettis du personnage (lot 8) | grand mot, fanfare, foule, confettis des coins, ralenti 1,3 s, zoom |
| Mort | éclats, tache, secousse, retour immédiat (lots 2, 8, 14) | image figée 60 ms, court ralenti, flash rouge, anneau + cause, coup sonore ; retour toujours immédiat |
| Dosage | `?fx=off`, « Effets visuels » (lot 8) | panneau `?debug&fx`, « Réduire les effets » |
| Carnage (lot 17), `fx.ts`, `audio.ts` | inchangés dans leur principe | réutilisés (`Particles`, `Shake`, `SoundSpec`) |

Build CrazyGames : Échap n'est plus une touche (pause : **P** et ⏸), « Comment jouer » ne s'ouvre plus au lancement (un seul toucher pour jouer), classement vide remplacé par une invitation à faire le premier temps, invité : « Sign in to join the leaderboard » (déjà là, vérifié), AZERTY/QWERTY : tout est lu par `KeyboardEvent.code` (aucun `e.key` dans `apps/jump/src`).

## 2. Captures (avant = `?fx=off`, le jeu sans effets ; après = par défaut)
- Départ : ![départ](img/jcg3-depart.png)
- Mort (avant : la mort est déjà passée au moment de la capture, le retour est instantané) : ![mort](img/jcg3-mort.png)
- Arrivée avec record : ![arrivée](img/jcg3-arrivee.png)
- Le panneau `?debug&fx` (27 curseurs) : ![panneau](img/jcg3-panneau.png)

## 3. Sons (tous procéduraux, Web Audio : aucun fichier, aucune licence à déclarer)
`bip` (×3 notes), `go`, `voieLente`, `morceau`, `record` (fanfare), `foule` (18 claquements, suite fixe), `mortPlus`, `carillon` (monte d'un cran par point en avance), `retard`. Source : `apps/jump/src/sensationsSons.ts`, mêmes `SoundSpec` que `audio.ts` ; session audio `ambient` (lot S2).

## 4. Scénario de test pour Nathan (2 clics)
Sur le lien d'aperçu de la PR : ouvrir **`/jump/?debug&fx`** (ou `/jump/admin/` › « Panneau des sensations ») et jouer le niveau du jour : départ, saut, mort, arrivée. Bouger les curseurs, **« Copier les réglages »**, envoyer le JSON à la conversation de la plateforme (retouche « b »). Joueur : Réglages › « Réduire les effets ». CrazyGames : `npm run crazygames -- jump` puis `npm run crazygames:essayer`.

## 5. Vérifié
- `npm run typecheck`, tests Vitest de Jump (dont le bloc « lot JCG3 » de `sensations.test.ts`, `crazygamesAucuneTrace`), e2e `sensations`, `horloge`, `arrivee`, `smoke` et e2e du build CrazyGames (13 verts, dont Échap, P, ⏸, AZERTY, classement vide, un seul toucher).
- Un défaut trouvé et corrigé à la capture : un calque d'effet restait visible au chargement (bande crème) ; un e2e le garde (« aucun calque ne couvre l'écran »).
- **Non vérifié** : le son à l'oreille (recettes bornées par test seulement) ; la fluidité sur un téléphone d'entrée de gamme ; `arrivee.spec.ts` « au doigt (paysage) » (`@regression`) a échoué une fois sous charge (844 × 390, `#home-archives`) et passe seul : accueil non touché par ce lot.

## 6. Budgets
`jump.jsCss` mesuré **396 151 o** (plafond 402 000, marge 5 849 ; avant : 382 856). Premier chargement réel ≈ +5,2 Ko gzip ; **les morceaux à la demande `sensations-*` (8 119 o gzip) comptent encore dans `mesureJump`**. Proposition (hors zone, à faire par la plateforme) : exclure les préfixes `sensations-`, `sensationsLogique-`, `sensationsPanneau-` de `mesureJump` (`scripts/budgets.mjs`, `poids.spec.ts`) et ajouter une ligne `jump.sensations` ≈ 8 Ko à la demande → marge ≈ 14 Ko. Sinon, relèvement chiffré : 402 → 416 Ko. `jump.anglais` : 6 632 o (plafond 8 Ko). `budgets.md` non modifié (la règle « mesure + marge » exige une décision de Nathan).

## 7. Décisions pour Nathan
- Valeurs par défaut (ralenti d'arrivée 1,3 s à 0,3 ×, gel de la mort 60 ms, secousse ×2,5, poussière ×1,8) : à ajuster avec le panneau puis une retouche « b ».
- Exclusion ou relèvement du budget (§ 6).
- `docs/regles/racine/crazygames.md` (hors zone) : ajouter que Jump suit aussi la règle « Échap n'est jamais une touche du jeu ».

## Pour les joueurs
- [Jump] Départ, saut, passage de morceau, record, arrivée et mort ont leurs effets et leurs sons ; l'arrivée passe au ralenti avec des confettis. // Start, jump, section change, record, finish and death now have their own effects and sounds; the finish plays in slow motion with confetti.
- [Jump] Nouveau réglage « Réduire les effets » : moins d'éclats de lumière, de zoom et d'image figée. // New "Reduce effects" setting: fewer light flashes, less zoom and freeze-frames.
