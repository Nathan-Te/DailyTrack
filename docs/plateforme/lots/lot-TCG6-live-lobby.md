# Lot TCG6 (plateforme et Track) — Le Live Lobby de Daily Track

Le Salon de Track est servi par le service CrazyGames, et il a son habillage et ses robots : **le Live Lobby**. Le Salon de Du Jour ne change pas (les robots sont derrière l'option `salonRobots`, que le build CrazyGames allumera).

## Essayer
Sur l'aperçu de la PR : **`/track/?menu&salonMinutes=2&robots`** › tuile « Live Lobby » : les robots roulent, ton temps entre au classement parmi eux, le podium tombe à la fin des 2 minutes. Adresse directe : `?mode=salon&robots`.

![Le menu, tuile Live Lobby active](lot-TCG6-live-lobby/1-menu.png)
![Le Live Lobby : un robot devant, la plaque LIVE](lot-TCG6-live-lobby/2-lobby.png)
![Le podium de fin de session](lot-TCG6-live-lobby/3-podium.png)

## Ce qui a changé
- **Le service CrazyGames sert le Salon** : `GET /api/salon/now`, `…/<session>/board`, `…/ghosts` et `POST …/submit` rejoignent `ROUTES_CRAZYGAMES.track` ; la tâche périodique (circuits du Salon) tourne dès que `track` est listé (`tacheServie`). Règles de PCG1 : joueur = empreinte du `userId`, pseudo du compte, un invité regarde mais ne court pas au classement. Garage et planning restent en 404.
- **Les robots** (`salonRobots.ts`, `salonJobs.ts`) : cinq courses du pilote automatique sur le circuit de la session (niveaux 0,88 · 0,62 · 0,97 · 0,45 · 0,76), rejouées par la simulation, **calculées par le fil de travail du Salon** : identiques pour tous, aucun calcul serveur. Ils complètent la piste jusqu'à 5 voitures, portent un nom (« Robot Apex ») et une icône, entrent au classement montré et **ne sont jamais envoyés ni demandés au serveur**.
- **L'écran** (`lobby.ts`, `lobby.css`, à la demande) : plaque LIVE (chrono de la session, pilotes), classement en livrée, fantômes nommés, podium en marches. La tuile du menu est active (état : pilotes en ligne ; grisée sans serveur) et s'appelle « Live Lobby » en français aussi.
- Textes fr + en (`catalogue.salon.lobby.*`, `menu.salon.*`) ; option `?robots` dans la page d'outils (et une prédéfinition de 2 minutes).
- Consignes : `docs/regles/web/salon-lots-26-et-27.md` (« Live Lobby et robots (TCG6) »), `docs/regles/racine/crazygames.md`, une ligne dans `apps/web/CLAUDE.md` et `apps/api/CLAUDE.md`.

## Vérifié
- `test/salonRobots.test.ts` : robots identiques sur deux instances du module, aux temps tous différents ; le contrôleur ne demande ni n'envoie aucun robot ; cinq voitures au plus ; fusion du classement.
- `apps/api/test/crazygamesTrack.test.ts` (SQLite) : le Salon répond, le Garage et le planning restent en 404, invité / jeton d'un autre jeu / pseudo du corps. **La passe libSQL n'a pas été lancée ici** (elle demande `sqld`) : c'est la CI.
- e2e en local : `lobby.spec.ts` (Régression, 17 s), `menu.spec.ts` (tuile active) et `salon.spec.ts` (Du Jour inchangé) verts. Typecheck, build, budgets, `npm run consignes`, `fiches`, `traductions` verts.
- Budget : premier chargement de Track **+25 o** hors three.js (158 912 o, plafond 159 000 : marge de 88 o) ; `main.ts` n'a pas bougé (l'option est lue dans `bootSalon`, le module de l'habillage est à la demande). Fil du Salon : 38 821 o (plafond 39 Ko).

## Décisions prises (à confirmer)
- **Ordre et niveaux des robots**, et nombre = 5 − fantômes de joueurs : avec des joueurs, moins de robots.
- **Essai court sur un aperçu** : `?robots&salonMinutes=N` sans `?api=` tourne sur la démonstration, sans joueurs fictifs (le serveur d'un aperçu fixe 10 minutes). Avec un serveur réel, la durée vient de lui.
- **Pas de ligne à partager** au Live Lobby (CrazyGames : aucun lien sortant) ; ta place à l'arrivée compte les robots, le « dépassé par » non.
- **Limite connue** : pour le serveur, la voiture annoncée n'est « débloquée » que selon le Garage de Du Jour : un fantôme de joueur CrazyGames sur une GT apparaît aux autres en Sparrow orange (la voiture est une donnée à part, le temps et la rediffusion ne changent pas). À reprendre avec le build CrazyGames.
- La barre « ‹ DU JOUR » reste sur le podium (build CrazyGames : hors lot) ; `lobby.spec.ts` en **Régression** (budget de 900 s de la CI de PR plein, comme PCG2).

PR : « Pour les joueurs : rien ».
