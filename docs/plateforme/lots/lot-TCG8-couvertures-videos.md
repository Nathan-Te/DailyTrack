# Lot TCG8 (plateforme et Track) — Les couvertures et les vidéos d'aperçu de Daily Track

Trois couvertures et deux vidéos d'aperçu pour le formulaire CrazyGames de Daily Track, **tirées du vrai jeu avec la GT**. Le jeu publié ne change pas d'un octet. Zone « Pour les joueurs » : `rien`.

## Essayer
1. Ouvrir les trois couvertures (`crazygames/track/couvertures/`) et les deux planches ci-dessous (une image par seconde ; la première case est la couverture).
2. Après la fusion : workflow manuel **« Vidéos CrazyGames »** avec `track` (≈ 35 min), puis regarder les deux MP4 de l'artefact `daily-track-videos`.

![Paysage 1920 × 1080](../../../crazygames/track/couvertures/paysage.png)
![Portrait 800 × 1200](../../../crazygames/track/couvertures/portrait.png)
![Carré 800 × 800](../../../crazygames/track/couvertures/carre.png)
![Planche paysage](lot-TCG8-couvertures-videos/daily-track-paysage-planche.png)
![Planche portrait](lot-TCG8-couvertures-videos/daily-track-portrait-planche.png)

## Ce qui a changé
- **Construction vidéo de Track** (hors production, jamais publiée) : `apps/web/vite.video.config.ts` (refuse `VITE_PRODUCTION=1`, sortie `dist-video/`) et le module `?capture` (`apps/web/crazygames/video/capture.ts` + `capture.css` : horloge virtuelle, image propre sans interface, caméra d'affiche). Le test `apps/web/test/crazygamesVideo.test.ts` vérifie que `src/` n'importe pas la capture ; « Budgets » le confirme.
- **Le choix des passages** (`choisir.ts` pur, `outil.ts`) : les rediffusions des **fantômes Diamant** de la campagne (TCG4b), notées (sauts, turbos, portiques, dérapages) ; chaque Diamant est **rejoué par la simulation** et refusé s'il ne finit pas à son seuil. Résultat : `crazygames/track/video/montage.json`.
- **Les couvertures** : `npm run crazygames:couvertures -- track` (`scripts/crazygames-couvertures.mjs`, `plan.json`) capture la scène à 2×, pose « DAILY TRACK » (Barlow Condensed italique, orange et crème) en bas, coin haut gauche libre, aucun texte promotionnel ni Du Jour.
- **L'outil vidéo** : ligne `track` de `scripts/crazygames-video.mjs` (la logique de Jump est devenue `MOTEURS.jump`, à l'identique) et option `track` de `crazygames-video.yml` (délai 90 min).
- Consignes : `docs/regles/racine/crazygames.md` (ligne « Track a ses couvertures et ses vidéos (TCG8) », dossier `crazygames/` = `jump/` et `track/`), `.gitignore`, passations Track et plateforme.

## Mesures locales (`rapport.json` à côté du README)
| | taille | durée | poids | son | codec |
|---|---|---|---|---|---|
| paysage | 1920 × 1080 | 18,00 s | 11,4 Mo | aucun | H.264 `yuv420p`, 60 i/s |
| portrait | 1080 × 1620 | 18,00 s | 14,3 Mo | aucun | H.264 `yuv420p`, 60 i/s |

Passages (3,5 s chacun, 3,4 s les deux derniers) : stade 2-1, nuit 4-2, banquise 6-1, canyon 7-4, col 8-2. Les MP4 ne sont pas dans la PR.

## Décisions prises (à confirmer par Nathan)
- **Cinq thèmes sur huit** : huit passages de 3,5 s feraient 28 s, la limite est 20 s ; l'outil garde les cinq mieux notés (campagne, rallye et ville sortent).
- **Une caméra d'affiche** au lieu de la caméra de poursuite du jeu, qui laisse la GT minuscule à 300 km/h et la perd dans un saut de 15 m. La scène, la voiture et les effets restent ceux du jeu ; seule la pose de la caméra change (arrière, avant, flanc).
- **Le passage de nuit est sombre** (la GT se lit aux phares) : à changer dans `montage.json` si Nathan préfère un autre thème.
- Le rendu logiciel (swiftshader) ne fait pas tourner la chaîne de post-traitement : un rendu sur GPU serait un peu plus riche.

## Vérifié / non vérifié
- Vérifié : tests `crazygamesVideo` de Track (5) et de Jump (5) verts, `tsc -b apps/web`, `npm run consignes`, `securite-workflows`, vidéos et couvertures aux bonnes tailles, durée, sans son, ≤ 50 Mo.
- Non vérifié : le workflow « Vidéos CrazyGames » (un agent n'en lance aucun) ; un rendu complet de Jump après la refactorisation de l'outil (seul son test unitaire a tourné).
