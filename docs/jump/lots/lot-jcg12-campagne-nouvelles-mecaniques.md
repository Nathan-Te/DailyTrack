# Lot JCG12 (Jump) — la campagne avec les nouvelles mécaniques

47 niveaux tirés à nouveau en simulation v21 (le **1-1 ne change pas**). Règles : `docs/jump/campagne-lot-jcg6.md`. **Tableau de synthèse complet : [`docs/jump/relecture-campagne/README.md`](../relecture-campagne/README.md)**, une planche par niveau. Le générateur du jour, la physique, les jours figés et leurs golden ne sont pas touchés.

## La mécanique de chaque monde
| monde | découvertes (seules, niveau doux) puis formes |
|---|---|
| 1 Forêt | mobiles (1-3), patrouilleur (1-5) · montée 1-6, choix 1-7 |
| 2 Glace | saut mural (2-2), mur accrocheur (2-4) · montée 2-6, choix 2-7 |
| 3 Usine | canon (3-2), effondrement (3-4), boulet (3-6) · montée 3-5, choix 3-7 |
| 4 Nuit | volant (4-2), sauteur (4-4), épineux (4-6) · montée 4-5, choix 4-7 |
| 5 Néon | gravité inversée (5-2) · montée 5-6, choix 5-7 |
| 6 Désert | sables (6-1), dards (6-2), scorpion (6-3), tourbillon (6-4) · montée 6-6, choix 6-7 |

Écarts avec la proposition, justifiés dans la fiche : les canons passent de la Forêt à l'Usine (la Forêt garde le patrouilleur) ; l'Usine reçoit le boulet, la Nuit l'épineux ; au Désert, scorpion et tourbillon se découvrent avec des mécaniques déjà connues (aucun morceau ne les porte seuls).

## Les 48 niveaux (difficulté composite, temps de l'auteur)
**1 Forêt** — 1 Marches de Mousse (21, 15.6 s) · 2 Trou des Fougères (24, 17.8 s) · 3 Ronde des Souches (27, 22.0 s) · 4 Saut-Champignon (27, 23.5 s) · 5 Sentier du Guet (28, 24.7 s) · 6 Voie des Racines (31, 26.5 s) · 7 Crête des Rafales (36, 30.1 s) · 8 Vieux Chêne (38, 34.1 s)

**2 Glace** — 1 Premier Givre (24, 17.4 s) · 2 Murs de Givre (27, 19.1 s) · 3 Salle des Stalactites (28, 21.9 s) · 4 Ruban de Glace (32, 23.7 s) · 5 Glissade (35, 28.8 s) · 6 Bonnet de Neige (36, 28.7 s) · 7 Grotte de Cristal (38, 32.5 s) · 8 Pic Polaire (39, 34.8 s)

**3 Usine** — 1 Tapis Un (33, 17.7 s) · 2 Salle des Canons (37, 20.6 s) · 3 Rangée des Presses (36, 23.3 s) · 4 Plancher Fragile (34, 29.3 s) · 5 Ruée des Tapis (39, 25.3 s) · 6 Bille en Tête (39, 34.8 s) · 7 Chaîne de Montage (42, 29.5 s) · 8 Fonderie (44, 38.7 s)

**4 Nuit** — 1 Crépuscule (39, 18.4 s) · 2 Ailes de Nuit (39, 21.5 s) · 3 Allée des Lanternes (43, 26.0 s) · 4 Pont Bondissant (41, 28.0 s) · 5 Pas de Lune (43, 29.3 s) · 6 Dos Piquants (46, 37.1 s) · 7 Tour du Hibou (49, 34.4 s) · 8 Minuit (50, 39.9 s)

**5 Néon** — 1 Départ Lumineux (41, 20.4 s) · 2 Tête en Bas (39, 24.2 s) · 3 Salle des Lasers (44, 26.3 s) · 4 Bascule (47, 26.9 s) · 5 Pulsation (46, 32.0 s) · 6 Coureur de Grille (48, 37.8 s) · 7 Synthwave (50, 38.1 s) · 8 Couronne Néon (52, 35.5 s)

**6 Désert** — 1 Gué des Sables (47, 25.2 s) · 2 Allée des Idoles (45, 26.9 s) · 3 Nid du Scorpion (47, 27.9 s) · 4 Tourbillon de Poussière (49, 34.5 s) · 5 Garde du Temple (51, 43.1 s) · 6 Sanctuaire Perdu (49, 41.2 s) · 7 Vent de Sable (50, 42.4 s) · 8 Tombeau du Pharaon (58, 47.5 s)

Noms changés (FR ; EN dans le catalogue) : 1-3, 1-5, 2-2, 2-4, 3-2, 3-4, 3-6, 4-2, 4-4, 4-6, 5-2. Les autres sont gardés.

## Relecture mesurée
- Zéro saut à l'aveugle sur les 48 niveaux (test). Courbe et médailles sans problème, aucun ✘.
- Restent des ⚠ : courbe 3-3, 3-4, 4-4, 5-2, 5-5, 6-2, 6-6, 6-8 ; lisibilité 2-2, 6-1, 6-7 (une reprise tendue).
- Anti-copie des fantômes remesurée : le seuil reste 0,9.
- Budgets : `jump.campagne` 117 014 o (plafond 121 Ko), `jump.jsCss` 428 341 o (plafond 438 Ko).

## La preuve des étoiles
144 étoiles, 3 par niveau (les paliers du look restent justes). Pour chaque niveau, `packages/jump-sim/test/fixtures/campagne-etoiles-preuves.json` contient une partie qui prend les trois sans mourir et une partie finie par étoile ; `campagnePretAFiger.test.ts` les rejoue toutes. Trois étoiles seulement n'ont pas de partie « seule » (1-8 n°1, 5-4 n°1 et n°2 ; liste fermée du test ; sept avant).

## Test « prêt à figer »
Courbe, médailles, étoiles prouvées, zéro saut à l'aveugle, chaque mécanique présentée avant d'être combinée, une montée et un choix par monde. L'ancien test « canons et patrouilleurs dès la Forêt » est **remplacé** : la décision de Nathan place les canons à l'Usine ; la partie sur le Désert est gardée.

## Outils modifiés
Programme avec `interdits` et `forme` ; `campagne:choisir` écrit après chaque niveau ; `campagne:etoiles` garde la version du niveau et écarte une étoile qui fait échouer trois combinaisons. Les données d'avant JCG8 et JCG9 (`avant.json`, `avant-jcg9.json`) sont remplacées par `avant-jcg12.json`.

## Captures
![Panneau, monde 6](lot-jcg12-captures/panneau-desert.jpg)
![2-2, saut mural](lot-jcg12-captures/2-2-saut-mural.jpg)
![3-2, canons](lot-jcg12-captures/3-2-canons.jpg)
![5-2, gravité](lot-jcg12-captures/5-2-gravite.jpg)

## Non fait, à décider par Nathan
- **Temps et étoiles de la recette non effacés** (`jump_campaign_runs`, niveaux autres que 1-1) : l'agent n'a pas accès à la base et aucun outil ne le fait ; une suppression au démarrage du serveur toucherait aussi la production. À faire à la main ou par un lot de la plateforme.
- La progression gardée sur un appareil d'essai (`jump:campagne`) garde les anciens temps des niveaux changés : « Nouveau départ » l'efface.
- Non vérifié : jeu sur téléphone, difficulté ressentie, lisibilité des formes montée et choix.

## Scénario de test (aperçu de la PR)
`/jump/?menu&debug&ouverte` puis Campagne : 1-1, 2-2 (saut mural), 5-2 (gravité), 3-7 (choix de chemin), 6-8.

## Pour les joueurs
rien
