# Lot CG2 — Les vidéos d'aperçu de Daily Jump (CrazyGames)

Règles : `docs/regles/racine/crazygames.md`, « Les vidéos d'aperçu (lot CG2) ». Outil hors CI : `npm run crazygames:video -- jump` ; workflow manuel **« Vidéos CrazyGames »** → artefact `daily-jump-videos`.

## Ce qui est fait
- **Deux vidéos** : `daily-jump-paysage.mp4` (1920 × 1080, **18,00 s, 4,9 Mo**) et `daily-jump-portrait.mp4` (1080 × 1620, **18,00 s, 3,7 Mo**) ; H.264 `yuv420p`, 60 images/s, sans piste son. Plus une planche par vidéo (une image par seconde) et `rapport.json`.
- **Rendu image par image** : une construction vidéo à part (`apps/jump/vite.video.config.ts`, hors production, refusée avec `VITE_PRODUCTION=1`) charge le paramètre `?capture` (horloge virtuelle, surimpressions cachées). Chaque image = 2 pas exactement ; l'outil vérifie le pas au début et à la fin de chaque passage. Le portrait est un vrai rendu, sans recadrage.
- **Montage** `crazygames/jump/video/montage.json` (jour, pas de début, durée) : le choix automatique y est écrit (rediffusion de l'auteur, jours passés et figés, la fenêtre la plus dense en sauts, mécaniques du thème et dangers frôlés).

| thème | jour | début (pas) | durée | ce qu'on voit |
|---|---|---|---|---|
| forêt | 2026-10-16 | 300 | 3,5 s | 4 sauts, 2 muraux, 1,6 s près d'un danger |
| usine | 2026-10-21 | 2910 | 3,5 s | tapis, scies, 7 sauts |
| glace | 2026-10-19 | 1200 | 3,5 s | glace, pics |
| nuit | 2026-10-25 | 990 | 3,4 s | blocs clignotants, pics |
| néon | 2026-11-30 | 1380 | 3,4 s | bascules, 9 sauts muraux |

![forêt](lot-CG2-images/1.jpg) ![usine](lot-CG2-images/2.jpg) ![glace](lot-CG2-images/3.jpg) ![nuit](lot-CG2-images/4.jpg) ![néon](lot-CG2-images/5.jpg)

## Vérifié / non vérifié
- Vérifié : rendu complet en local (images regardées sur les deux planches : ni chrono, ni bouton, ni texte, ni curseur) ; `apps/jump/test/crazygamesVideo.test.ts` (un passage par thème, jours passés seulement, pas de mort, 18 s, refus du jour même et d'un jour à venir, montage du dépôt valable, capture absente des constructions publiées) ; `securite-workflows` ; `npm run consignes`.
- **Non vérifié** : le workflow (il n'est lançable qu'une fois sur `main`) ; **les couvertures ne m'ont pas été transmises** : `crazygames/jump/couvertures/` est vide, la vidéo commence donc sur une couverture provisoire (première image) et l'outil le signale.
- Le jeu publié ne change pas : aucun fichier de son graphe de construction n'est modifié (`vite.config.ts`, `index.html`, `src/` intacts) ; le job « Budgets » le confirme.
- Durée du nouveau test déclarée dans `scripts/unit-durees.json` (1 s) : sans elle il comptait 5 s et une PR Jump dépassait la minute de `ciZones.test.ts` (63 s pour 60) ; elle est maintenant à 59 s.
- `?capture` n'est pas dans `urlOptions.ts` ni dans `/jump/admin/` : il n'est pas un paramètre du jeu, seulement de la construction vidéo.

## Pour les joueurs
rien

## Scénario pour Nathan (2 clics)
1. Verser les couvertures : `crazygames/jump/couvertures/paysage.png` et `portrait.png` (la carrée n'est pas utilisée).
2. Actions → « Vidéos CrazyGames » → Run workflow, puis l'artefact `daily-jump-videos` : regarder, téléverser. Changer un passage : `montage.json`, relancer.
