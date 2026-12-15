# Lot MQ2 — Maquettes : la personnalisation (le look de Jumpy, du nouveau pour les voitures de Track)

**Aucun fichier de code ne change** (ni `apps/`, ni `packages/`, ni `config/`). Deux maquettes autonomes (un fichier HTML chacune : images, polices et script embarqués ; EN avec bascule FR ; ordinateur 1440 × 900 et téléphone 844 × 390), même forme que MQ1 :
- **A** [`docs/jump/maquettes/look.html`](../../jump/maquettes/look.html) — 6 écrans : ce qui se personnalise, le menu et l'écran Look (interactif), le déblocage à l'arrivée (« Try it »), le look en course (5 thèmes), la table des 34 objets.
- **B** [`docs/track/maquettes/personnalisation.html`](../../track/maquettes/personnalisation.html) — 5 écrans : les six candidats jugés, le Garage enrichi (interactif, Du Jour / CrazyGames), le déblocage à l'arrivée, la course et le Salon, la table des 34 pièces.

Outils (hors CI) dans `outil/` : `assembler-look.mjs`, `assembler-personnalisation.mjs` (sources `*.src.html`), `captures-personnalisation.mjs` (les 6 images ci-dessous).

**Scénario de test** : depuis la PR, télécharger les deux fichiers HTML, les ouvrir sur ordinateur puis sur téléphone (onglets 1 à n ou flèches ; EN / FR). Dans A écran 3 et B écran 2 : toucher les objets, essayer les verrouillés, jouer l'animation ; dans B, les klaxons se jouent au clic. Puis les envoyer à la conversation de la plateforme.

| A · L'écran Look | A · Le déblocage (téléphone, FR) | A · Le look en course |
|---|---|---|
| ![](../../jump/maquettes/images/mq2-a-look-ordinateur.jpg) | ![](../../jump/maquettes/images/mq2-a-deblocage-telephone-fr.jpg) | ![](../../jump/maquettes/images/mq2-a-en-course-ordinateur.jpg) |
| **B · Le Garage enrichi** | **B · L'arrivée (téléphone, FR)** | **B · En course : flammes, plaque** |
| ![](../../track/maquettes/images/mq2-b-garage-ordinateur.jpg) | ![](../../track/maquettes/images/mq2-b-arrivee-telephone-fr.jpg) | ![](../../track/maquettes/images/mq2-b-course-ordinateur.jpg) |

## A — Le look de Jumpy
- **Six catégories**, choisies pour rester lisibles à la taille de Jumpy en course (≈ 37 px sur ordinateur, ≈ 22 px sur téléphone) : corps (8 couleurs), yeux, chapeaux, traînée de saut, effet de mort, effet d'arrivée. Planche de lisibilité : 8 couleurs × 5 thèmes, contraste ≥ 3:1 mesuré.
- **34 objets à gagner** (+ 6 de départ) : 15 par la campagne (fins de monde, niveaux), 8 par les médailles (Or, Diamants), 10 par le défi du jour (jours joués, série), 1 par les chutes. Avec le profil de la maquette : 12 / 34.
- **Affichage seul** (comme `fx.ts`) : `jump-sim`, rediffusions et jours figés ne changent pas ; le redémarrage reste instantané ; effets coupés par « Effets visuels ». Le look est une donnée à part, validée par le serveur contre les déblocages, jamais dans la rediffusion.
- **Chez les autres** : le fantôme d'un joueur garde sa couleur et son chapeau, jamais d'effets ; les fantômes de médailles restent neutres.

## B — Du nouveau pour les voitures de Track
- **Gardées** (visibles en course, derrière la voiture) : **flammes du turbo** (6 couleurs), **plaque** (3 styles) et **traînée** (4). **Au Garage et à l'arrivée** : **numéro + autocollants** (10, deux emplacements), **jantes** (6, couleur et finition). **En dernier** : **klaxon** (5, ≤ 1,2 s, entendu à l'arrivée).
- **Au Salon** : le fantôme garde couleur, flammes et traînée ; **ni numéro, ni autocollants, ni jantes, ni plaque** (l'étiquette porte déjà le pseudo).
- **Table** : règle Du Jour (jours, ors, auteur, **série**) **ou** règle campagne (circuits, coupes, Diamants) ; sur Du Jour l'une ou l'autre suffit (PDJ1), sur CrazyGames la campagne seule. Voitures, couleurs et motifs inchangés, rien n'est reverrouillé.

## Décisions laissées à Nathan
1. **Jump : la tuile Look** — la garder (12 / 34 au menu) ? **Le jaune** : réservé au joueur au lot 9 ; on le laisse en défaut et on ouvre sept autres couleurs, sans rouge-danger (test de contraste).
2. **Jump : 34 objets ou moins ?** Répartition 15 / 8 / 10 / 1 : un joueur du défi du jour seul en gagne 10.
3. **Jump : chapeaux et effets chez les autres** — couleur + chapeau seulement (proposé) ; l'effet de mort montre-t-il la couleur du corps en Carnage ?
4. **Track : lesquelles des six pièces** — flammes, plaque, traînée d'abord ; klaxon en dernier ou pas du tout ?
5. **Track : la plaque avec le pseudo** — seulement sur sa propre voiture (proposé : l'API n'a pas de filtre de mots) ; sinon un filtre d'abord.
6. **Track : jantes** — couleur seule (proposé) ou formes (un lot de plus) ; le klaxon s'entend-il aussi au Salon ?
7. **Les séries** (7, 14, 21, 30) sont une règle neuve pour le Garage : on les ajoute au compteur de progression ?

## Découpage proposé en lots (après accord)
1. **JCG7 — Le look de Jumpy** (Jump, M) : moteur d'affichage, 34 objets, écran Look, déblocage à l'arrivée, validation serveur.
2. **TCG11b — Le Garage enrichi de Track** (Track, M) : pièces, règles de `garage.ts` / `garageCrazyGames.ts`, `GET /api/garage`, décalques et plaque dans le nuancier de livrée.
3. **PE1 — L'affichage chez les autres** (plateforme + jeux, S) : fantômes de Jump, Salon de Track (couleur, flammes, traînée).
4. **PL1 — Stockage du look et des pièces** (plateforme, S) : nouvelles tables ; `TABLES_VIDEES` et crochet `erase`.

## Vérifié / non vérifié
- Vérifié : les écrans des deux maquettes (ordinateur et téléphone, EN et FR, échantillon regardé en capture) ; aucune erreur de script au chargement ; aucun fichier de code modifié.
- Non vérifié : l'ouverture sur un vrai téléphone ; les klaxons au casque (synthèse Web Audio, jamais écoutés ici) ; le coût en images par seconde des flammes et traînées (à mesurer par TCG11b).

Pour les joueurs : rien.
