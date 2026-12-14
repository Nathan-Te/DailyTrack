# Lot MQ1 — Maquettes : la campagne de Track dans le menu, le menu et la campagne de Jump

**Aucun fichier de code ne change** (ni `apps/`, ni `packages/`, ni `config/`). Livré : deux maquettes autonomes (un seul fichier HTML chacune : images, polices et script embarqués, anglais avec bascule FR, ordinateur 1440 × 900 et téléphone 844 × 390, animées), sur des **captures du vrai jeu** d'aujourd'hui :
- **A** [`docs/track/maquettes/campagne-dans-le-menu.html`](../../track/maquettes/campagne-dans-le-menu.html) — 5 écrans : la transition, trois variantes, les quatre états ;
- **B** [`docs/jump/maquettes/menu-et-campagne.html`](../../jump/maquettes/menu-et-campagne.html) — 5 écrans : le menu, la transition, la campagne, les fantômes en course, la fin du tutoriel.

Outils (hors CI, même forme que le lot TCG0) dans `outil/` de chaque dossier : `captures.mjs` (le jeu construit et servi par `vite preview` ; seuls des paramètres d'adresse existants, interface cachée par une feuille injectée), `assembler.mjs` (source `*.src.html` → la maquette ; A prend les vrais noms des coupes et des circuits dans les catalogues et les temps des fantômes dans `docs/track/campagne-fantomes-rapport.md`), `captures-maquette.mjs` (les images ci-dessous ; `--toutes` : chaque écran, appareil et langue). Jump : `mesure-morceaux.ts` (ce que le catalogue permet).

**Scénario de test** : depuis la PR, télécharger les deux fichiers HTML, les ouvrir sur ordinateur puis sur téléphone ; onglets 1 à 5 ou flèches, « Les deux / Ordinateur / Téléphone », EN / FR, « Rejouer les animations ». Sous chaque écran, une note dit ce qui existe et ce qui est neuf. Puis les envoyer à la conversation de la plateforme pour la relecture.

| A · Variante A, la grille | A · Variante B, les cartes (téléphone) | A · Variante C, le panneau (FR) |
|---|---|---|
| ![](../../track/maquettes/images/a-grille-ordinateur.jpg) | ![](../../track/maquettes/images/b-cartes-telephone.jpg) | ![](../../track/maquettes/images/c-panneau-ordinateur-fr.jpg) |
| **B · Le menu de Jump** | **B · La campagne (téléphone, FR)** | **B · Les fantômes en course** |
| ![](../../jump/maquettes/images/1-menu-ordinateur.jpg) | ![](../../jump/maquettes/images/3-campagne-telephone-fr.jpg) | ![](../../jump/maquettes/images/4-fantomes-ordinateur.jpg) |

## A — La campagne de Track dans le menu
- **Sans chargement** : la campagne devient un panneau du menu (comme le Garage). Un toucher : les tuiles sortent par les côtés, **la caméra glisse vers la GT** (0,6 s, même scène), le panneau entre, **posé sur le prochain circuit** (« Play » sous le doigt). **Retour d'un geste** : ‹, glisser depuis le bord, B, Retour arrière — jamais Échap. Pour le lot : précharger le module, les textes et les fantômes de la coupe en cours quand le menu est au repos ; préparer le circuit derrière le panneau.
- Tout ce que le prompt demandait est sur chaque variante : 8 coupes (nom, thème), 5 circuits et leur meilleure médaille, la prochaine voiture (règle TCG5), la progression totale, les quatre temps des fantômes (réels), ta place au classement (fictive), « Play » en un toucher. États : verrouillé, en cours, coupe finie (bannière, « L'essayer »), campagne finie (cap sur les Diamants).
- Pour faire le fond glissant, le décor du menu est capturé deux fois plus large que l'écran (`menu-large-*`).

## B — Le menu et la campagne de Daily Jump
- **Le menu** : même grammaire que Track (titre, grande tuile Campaign, tuiles à gauche et à droite, Settings en bas à droite, le héros au centre — le personnage sur un bloc néon, **qu'un toucher fait sauter**). Lilita One, le jaune et l'encre, éclats cyan et mauve.
- **Tuiles choisies** : Campaign, Daily Challenge (avec la série ; les fantômes — le tien, le n° 1 — y restent des choix de partie : pas de tuile), **Carnage** (la vitrine de Jump, ouverte après ton arrivée du jour pour ne rien gâcher), **Look** (accessoires gagnés dans la campagne ; le jaune du corps et le rouge restent réservés, lot 9), Settings. **Pas de tuile Thèmes** : les thèmes deviennent les mondes.
- **La campagne** : 5 mondes (un par thème, l'image du vrai thème) × 8 niveaux sur un chemin de blocs, le personnage sur le niveau en cours ; le niveau choisi, ses quatre fantômes, ton record, tes morts, la prochaine récompense, « Play ».
- **Mesure du catalogue** (`mesure-morceaux.ts`) : 126 morceaux, 688 variantes jouables ; communes 278, et par thème 69 (Glace) à 95 (Forêt), dont 10 à 18 notées 4–5 ; ≈ 3 s par variante. Un niveau de 4 morceaux (≈ 15 s) au début d'un monde à 10 (≈ 35 s) à la fin : ≈ 28 variantes du thème par monde et ≈ 140 communes en tout, **aucune variante deux fois**.
- **Fantômes des médailles = de vraies parties** : Diamant = la preuve de l'auteur (solveur) ; Or, Argent, Bronze = parties du bot de la démonstration les plus proches de × 1,10 / 1,30 / 1,60 ; leurs temps sont les seuils, figés avec le niveau. Temps de la maquette illustratifs.

## Décisions laissées à Nathan
1. **Track : la variante** — A la grille (recommandée : les 40 circuits d'un regard, la GT reste en vue), B les cartes (le décor de la coupe derrière : un thème à charger), C le panneau (le plus simple).
2. **Track** : le menu précharge-t-il la campagne au repos (quelques dizaines de Ko à la demande, à mesurer au budget `track.menu`) ?
3. **Jump : les tuiles** — Carnage en tuile (ouverte après l'arrivée du jour) ? Look : des accessoires à gagner, dans ce lot ou plus tard ?
4. **Jump : le format** — 5 × 8 (proposé) ou 5 × 10 ; ordre Forêt → Glace → Usine → Nuit → Néon ; noms des mondes et des niveaux (provisoires).
5. **Jump : les fantômes** — le bot de la démonstration pour Or / Argent / Bronze, ou le solveur ralenti par sa gigue ?

## Découpage proposé en lots (après accord)
1. **TCG10 — La campagne de Track dans le menu** (Track, M) : le panneau dans le menu (variante choisie), la caméra qui glisse, le retour d'un geste, le préchargement ; `modeCampagne.ts` garde la course et l'arrivée ; e2e « menu → campagne sans écran de chargement ».
2. **JCG5 — Le menu de Jump** (Jump, M) : `menuPrincipal` comme Track (`?menu`), tuiles, personnage qui saute, tutoriel → menu, Carnage, Settings.
3. **JCG6 — La campagne de Jump : niveaux et fantômes** (Jump, L) : registre figé de 40 niveaux tirés des morceaux et mesurés, fantômes des médailles (preuve + bot), progression sur l'appareil.
4. **PJCG — Classement des niveaux de la campagne de Jump** (plateforme, M) : comme PCG2 (rejeu, anti-copie des fantômes).
5. **JCG7 — Look** (Jump, S) si Nathan le garde.

## Vérifié / non vérifié
- Vérifié : les écrans des deux maquettes aux deux tailles et dans les deux langues (captures `--toutes` regardées en planches) ; aucun fichier sous `apps/`, `packages/` ou `config/` modifié.
- Non vérifié : l'ouverture sur un vrai téléphone ; les temps du panneau sans chargement (à mesurer par TCG10).

Pour les joueurs : rien.
