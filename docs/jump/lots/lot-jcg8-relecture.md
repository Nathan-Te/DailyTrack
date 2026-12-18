# Lot JCG8 (Jump) — relire la campagne, ajouter le Désert, avant de la figer

Branche `claude/lucid-lamport-5yvsbi`, PR brouillon. **Pour les joueurs : rien.** Règles : `docs/jump/campagne-lot-jcg6.md` (« La relecture… »). Planches : [`docs/jump/relecture-campagne/`](../relecture-campagne/README.md) (48 planches : vignette, profil, seuils, notes).

## Ce qui est fait
- **Relecture mesurée** des 40 niveaux (`npm run campagne:relire`) : preuve de l'auteur rejouée avec la caméra du jeu (téléphone 16:9) pour les sauts à l'aveugle et les dangers surgis hors de l'écran, joueur fictif (morts, point chaud), points de reprise suivis d'un piège, ressemblance entre niveaux, fantômes des médailles.
- **16 niveaux remplacés sur 40** (le plafond), **8 niveaux neufs** (le Désert) : 6 mondes, 48 niveaux. `campagne:choisir -- --places …` tire les canons, patrouilleurs et morceaux du Désert selon un programme par place (`tools/campagne-programme.ts`), le solveur prouve chaque niveau, les **fantômes sont de vraies parties** recalculés, vignettes refaites. Registre à 48 niveaux ; déblocage et panneau du menu à 6 mondes (« 0 / 48 »).
- **Test « prêt à figer »** (`campagnePretAFiger.test.ts`) : courbe de difficulté, écarts des médailles de chaque niveau, nouveautés à leur place ; critères dans `tools/relecture-notes.ts`.
- **Contour du Désert** : cerne sombre fin aux corps non jaunes, sur le Désert seulement ; les couleurs de corps sont revenues dans le test de contraste (`desert-lot-jc2.md`).

## Synthèse des 48 niveaux
Cellule : difficulté composite (`*` remplacé, `+` neuf) puis les notes **courbe · lisibilité · intérêt · médailles** (✔ bon, ⚠ à surveiller, ✘ refusé).

| monde | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|
| 1 | 21* ✔✔✔✔ | 24 ✔⚠✔✔ | 27* ✔✔✔✔ | 27 ✔✘✔✔ | 29* ✔✔✔✔ | 30* ✔✔✔✔ | 33* ✔⚠✔✔ | 37 ✔⚠✔✔ |
| 2 | 26 ✔✔✔✔ | 28* ✔✔✔✔ | 30 ✔⚠✔✔ | 34 ✔⚠✔✔ | 33* ⚠✔✔✔ | 36 ✔✔✔✔ | 37 ✔✔✔✔ | 40 ✔⚠✔✔ |
| 3 | 34 ✔✔✔✔ | 36* ✔✔✔✔ | 37 ✔✔✔✔ | 36* ⚠✔✔✔ | 39 ✔✔✔✔ | 43 ✔⚠✔✔ | 42 ⚠⚠✔✔ | 49 ⚠✔✔✔ |
| 4 | 38 ✔✔✔✔ | 41 ✔✔✔✔ | 41* ✔✔✔✔ | 42 ✔⚠✔✔ | 43* ✔✔✔✔ | 47 ✔⚠✔✔ | 47* ✔⚠✔✔ | 51* ✔⚠✔✔ |
| 5 | 42 ✔⚠✔✔ | 46 ✔✔✔✔ | 45* ⚠⚠✔✔ | 48 ✔⚠✔✔ | 50 ✔⚠✔✔ | 49* ⚠⚠✔✔ | 50* ✔⚠✔✔ | 53 ✔⚠✔✔ |
| 6 | 44+ ✔⚠✔✔ | 49+ ✔⚠✔✔ | 48+ ⚠✔⚠✔ | 50+ ✔⚠✔✔ | 51+ ✔✔⚠✔ | 56+ ✔⚠✔✔ | 61+ ✔⚠⚠✔ | 62+ ✔⚠✔✔ |

Moyennes par monde : 28,5 · 33,0 · 39,5 · 43,8 · 47,9 · **52,6** (le Désert). **Un seul ✘ : 1-4** (5 sauts à l'aveugle, niveau gardé : en remplacer un 17ᵉ dépasse le plafond, voir les décisions).

## Les 16 remplacements et leur raison
- **1-1** : meilleur premier contact : court (15,6 s), morceaux communs seulement (ni vent, ni mur, ni champignon), 0 saut à l'aveugle, un seul morceau à scies ; l'ancien reposait sur un point chaud (68 % des morts dans un morceau de vent). Le joueur fictif y meurt plus (0,70 contre 0,49) mais partout.
- **1-3, 1-5** : on découvre le patrouilleur puis le canon dans un niveau doux (variante d'exigence ≤ 1 pour la nouveauté). **1-7** : première combinaison canon + patrouilleur (l'ancien : morceaux repris, 2 reprises tendues).
- **1-6** : 8 sauts à l'aveugle, 2 dangers surgis, trop facile (0,24 mort). **2-2** : Or-Argent à 0,4 s ; premier canon sur la glace. **2-5** : 2 familles de dangers seulement.
- **3-2** : point chaud (53 %) et reprise tendue ; patrouilleur sur le tapis. **3-4** : 7 sauts à l'aveugle, 10 morceaux revus ; canon avec les presses.
- **4-3** : 4 sauts à l'aveugle ; canon dans le noir. **4-5** : Bronze à 132 % du Diamant (médailles trop serrées). **4-7** : surgi, reprise tendue, morceau d'exigence 5 ; canons croisés. **4-8** : 10 morceaux revus, 5 sauts à l'aveugle.
- **5-3** : Bronze à 191 %, trop facile (0,17) ; patrouilleur sous les lasers. **5-6** : morceaux repris, 2 surgis, point chaud ; canons sous les lasers. **5-7** : 12 morceaux revus ; canon et patrouilleur enchaînés.
- **Temps de la recette effacés** (`jump_campaign_runs`, README du lot PJ1) pour ces 16 places et les 8 du Désert ; **5-5** (niveau gardé) a eu ses fantômes recalculés (écart Or-Argent trop étroit : Or 122 %), donc ses seuils aussi.

## Le Désert, proposition de noms (FR / EN)
Monde 6 **Mer de Sable / Sand Sea** : 6-1 Gué des Sables / Sand Ford (sables mouvants) · 6-2 Allée des Idoles / Idol Avenue (dards) · 6-3 Nid du Scorpion / Scorpion Nest · 6-4 Tourbillon de Poussière / Dust Devil · 6-5 Garde du Temple / Temple Guard (un canon sur le sable) · 6-6 Sanctuaire Perdu / Lost Sanctuary · 6-7 Vent de Sable / Sandstorm · 6-8 Tombeau du Pharaon / Pharaoh's Tomb. Chaque danger se découvre dans un niveau à variante douce avant d'être combiné.

## Écarts des médailles (48 niveaux, min / médiane / max)
Or 108 / 115 / 122 % du Diamant · Argent 119 / 137 / 143 % · Bronze 136 / 169 / 176 %. Écarts Diamant-Or 2,1 / 3,5 / 7,0 s, Or-Argent 2,9 / 5,5 / 10,0 s, Argent-Bronze 4,6 / 7,5 / 16,6 s. Règle (test) : chaque écart ≥ 1,5 s et jamais sous 45 % du précédent, Bronze à 135-185 %. Le plus serré : 1-1 (2,1 s). Copie des fantômes : `measure:copie-fantomes-jump` refait, seuil 0,9 inchangé.

## Décisions et réserves pour Nathan
1. **Budget `jump.campagne` : 95 → 121 Ko** (mesure 109 229 o ; un joueur ne charge qu'un monde, ≤ 18 Ko) : zone partagée, **relèvement proposé, à confirmer** ; `jump.jsCss` 411 542 o, sous 414 Ko.
2. **1-4** reste ✘ (5 sauts à l'aveugle, 1 danger surgi) : 16 remplacements déjà faits ; le 17ᵉ demande ton accord (le plafond est le tien).
3. Les fantômes sont des parties du joueur fictif : sur les niveaux faciles (1-1) ses parties ressemblent à la preuve ; limite déjà dite au lot PJ1.
4. **Pas de look « monde 6 »** : `MONDES_LOOK` passe à 6 mais aucun objet de look ne récompense le Désert (à décider avec JCG9/étoiles).
5. **Le cerne** n'est pas sur les fantômes, la traînée, l'effet de mort ; non vérifié sur téléphone en mouvement.
6. Désert : ⚠ de lisibilité (2 à 4 sauts à l'aveugle) sur 6-1 à 6-8 sauf 6-5 ; 5-3 et 5-6 portent un point chaud.

## Scénario de test (2 clics)
Lire la synthèse ci-dessus, puis sur l'aperçu de la PR : `/jump/?menu&debug&ouverte` → Campagne. Jouer **1-1** ; deux niveaux remplacés (**1-5** : le canon, **3-2** : le patrouilleur sur le tapis) ; deux niveaux du Désert (**6-1** : les sables, **6-3** : le scorpion). Changer la couleur du corps (Look) pour voir le cerne sur le Désert.

## Vérifié
`npx vitest run --project sqlite packages/jump-sim apps/jump` (111 fichiers, 2 345 tests), tests API de la campagne, `npm run typecheck`, `npm run traductions`. Jours figés, golden et rediffusions inchangés (aucun fichier de `public/levels/`, golden ni `replay-golden*` modifié). CI de la PR : voir la PR.
