# Lot PCG4 (plateforme) — Les seuils des médailles sur les jours passés

*14 décembre 2026. Branche `claude/plateforme-medal-thresholds-past-spdwpn` (PR de plateforme, brouillon). Tourne en parallèle de TCG7c (qui ne touche pas au serveur).*

## Pour les joueurs
- [Du Jour] Les médailles s'affichent aussi sur les classements des jours passés. // Medals now show on past days' leaderboards too.

## Ce qui change
- **Serveur** : la réponse d'une **vue de jeu** de `GET /api/portail/classement` (Tous, Amis, Mon groupe) porte `seuils` (`author`, `gold`, `silver`, `bronze`), **aujourd'hui comme un jour passé**. Source : `portail.jour(day)`, celle de l'accueil (fichier du jour figé et ses seuils, sinon le calcul du jeu) : rien n'est inventé. Pas de champ pour le cumul ni pour un jeu sans médailles (Pile poil : `seuils: null`, Party) ; un jour futur reste `404 unknown_day`.
- **Turso sobre** : les seuils sont gardés avec le classement du jour (`Gardee.seuils`, `portail.ts`) : une lecture par jeu et par fenêtre, **zéro instruction à la deuxième lecture** (test). Un niveau pas prêt n'est pas gardé (cache public de 5 s). La route est toujours cachée comme avant (`public, max-age`).
- **Page `/classement/`** : lit les seuils du classement rendu (`seuilsBrutsDeLaVue`) ; la copie de l'accueil n'est plus qu'un secours du même jour. « Ta course » ne dit « il te manque … pour l'or » que le jour ouvert.
- Consignes : `apps/api/CLAUDE.md` (une phrase, rubrique « Portail ») et `docs/regles/api/portail-lot-i2.md` (la règle entière).

## Tests (SQLite **et** libSQL)
`apps/api/test/classementSeuils.test.ts` : aujourd'hui (les 10 jeux des fiches : mêmes seuils que l'accueil ; cumul sans champ), jour passé (mêmes seuils que l'accueil de ce jour-là ; Blocks et Gravity égaux à leur fichier figé), jour futur refusé, jeu sans médailles (Pile poil, Party) sans champ, filtre Amis, zéro instruction de plus à chaud. `apps/portail/test/classementSeuilsVue.test.ts` : serveur d'abord, copie du même jour seulement.
**Bancs** : `banc-track|jump|tower.json` régénérés (`UPDATE_BANC=1`, voulu par ce lot) : **4 entrées de plus par banc portent `seuils`, aucune autre différence** (vérifié entrée par entrée).
`npm run verifier -- --sans-e2e` vert (typecheck, portail, SQLite 137 fichiers, libSQL 87, build, budgets). **Les e2e n'ont pas tourné en local** : la CI de la PR les lance.

## À savoir / décisions de Nathan
- **« Le classement dans les jeux »** : les classements de Track, Jump et Tower (`/api/<jeu>/day/<date>/board`) n'affichent aucun seuil aujourd'hui et je n'ai pas changé leurs réponses ; seule la page `/classement/` en a un usage. Si tu veux les seuils dans le classement d'un jeu, c'est un lot de jeu + banc.
- **Tower** recalcule ses seuils avec la version courante des règles, il ne lit pas ceux de son fichier de jour (52 800 contre 46 997 pour le 10/11). L'accueil le disait déjà ; le classement le répète. À trancher si Tower doit figer ses seuils comme Blocks.
- Mesure de `routesChaudes` : elle ne mesure que le cumul, pas la vue d'un jeu ; le zéro instruction à chaud est donc prouvé par le test du lot, non par ce garde-fou.
- **CI, premier run** (49231436605) : tout vert sauf `e2e-pr (1/4)` : `e2e/profil.spec.ts:144` (Track, « un record fait sur un appareil apparaît sur l'autre »), `#finish .online .rank` introuvable après 30 s. Hors de la zone du lot (le classement du jeu, pas celui du portail). En local : le fichier entier passe (7 sur 7) ; ce test seul (`-g`) échoue **aussi avec les sources de `main`** (dépendance d'ordre dans le fichier). Relancé une fois par ce commit ; s'il est encore rouge, Nathan tranche (règle d'arrêt).
