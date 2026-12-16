# Lot TCG7 (plateforme et Track) — Le build CrazyGames de Daily Track

`npm run crazygames -- track` construit **`crazygames/daily-track.zip`** (**7,99 Mo**, limite 20 ; 227 fichiers, chemins relatifs, noms en minuscules) et son dossier `crazygames/daily-track/`. **Du Jour ne change pas d'un octet** : aucun fichier de `apps/web/src` n'est modifié, le build est une configuration à part (`apps/web/vite.crazygames.config.ts`, `apps/web/crazygames/`).

## Essayer (2 clics)
Sur la PR, télécharger l'artefact **`daily-track-zip`**, puis `npm run crazygames:essayer -- track` et ouvrir http://127.0.0.1:4178/ (ou téléverser les fichiers de **`daily-track-fichiers`** dans le QA Tool de CrazyGames). Jouer le tutoriel jusqu'au menu, faire le 1-1, appuyer sur **Échap** : le plein écran se ferme, le jeu ne se met pas en pause (la pause est `P` et le bouton ⏸).

![Le menu, 1920 × 1080](lot-TCG7-build-crazygames-track/1-menu.png)
![Le menu, 844 × 390](lot-TCG7-build-crazygames-track/2-paysage.png)
![Le menu, 390 × 844, en français](lot-TCG7-build-crazygames-track/3-portrait.png)
![La confidentialité, dans le jeu](lot-TCG7-build-crazygames-track/4-privacy.png)

## Ce qui a changé
- **Le build** : le tutoriel au premier lancement, le menu, la campagne, le Live Lobby, la GT de départ et `DEBLOCAGES_CRAZYGAMES` sont allumés (options de compilation) ; profil, amis, groupes, retours, mentions, version, message en direct, « jeu suivant » et Garage du serveur sont remplacés par des modules neutres ; le plein écran du jeu et les liens vers le site sont cachés. Le tutoriel remplace l'écran « Comment jouer » au premier lancement.
- **Le SDK** (`@cdj/kit/crazygames`, tel quel) : jeton et `fetch` (un invité n'écrit pas), langue (anglais, français si le SDK dit `fr`), `muteAudio`, `loadingStart/Stop`, **`gameplayStart/Stop` seulement en course**, `happytime()` pour un premier Diamant ou une coupe finie.
- **La sauvegarde du compte** (nouveau, `packages/kit/src/crazygames/sauvegarde.ts`, **règle pour tout jeu suivant**) : pour un joueur connecté, campagne, médailles, voitures, voiture et couleur, réglages passent par le module `data` du SDK (un objet, 900 000 o au plus, rediffusions retirées d'abord) ; un autre compte vide l'appareil ; une connexion en cours de session recharge la page hors course.
- **Les leçons de Daily Jump** : Échap filtré partout et retiré des aides ; AZERTY et QWERTY sans réglage (le jeu lit la touche physique) ; classements vides remplacés par une invite ; « Sign in to join the leaderboard » pour l'invité.
- **Le nom** « Daily Track » (deux langues, titre sur deux lignes, musique de Track seule créditée « Daily Track ») ; l'écran Privacy dit ce qui est gardé et envoyé, sans lien.
- **CI** : le job « CrazyGames » construit les deux zips (artefacts `daily-track-fichiers`, `daily-track-zip`) et lance le test « aucune trace » et l'e2e de chacun ; le workflow « Zip CrazyGames » propose `track`. Consignes : `docs/regles/racine/crazygames.md`, une ligne dans `apps/web/CLAUDE.md`, passations.

## Vérifié
- `apps/web/test/crazygamesAucuneTrace.test.ts` (lit le zip) : taille, chemins, noms en minuscules, aucune trace de Du Jour, musique de Track seule, seuls hôtes le serveur et le SDK, « Track » jamais seul sauf pour un circuit. Il a trouvé et fait corriger : des noms de fichiers à majuscules (fils de travail).
- `packages/kit/test/crazygamesSauvegarde.test.ts` : fusion, autre compte, regroupement des écritures, plafond, module désactivé.
- e2e du zip (`apps/web/crazygames/e2e/build.spec.ts`, 17 tests, SDK et serveur factices ; **tous verts en local**, en plusieurs passes) : tutoriel puis menu, menu « DAILY TRACK » en 1920 × 1080, 844 × 390 et 390 × 844 en anglais et en français (aucune mention d'Échap), `gameplayStart/Stop` en course seulement, Échap sans effet, `P`, claviers AZERTY et QWERTY, invité (rien envoyé), connecté (jeton, `data`, autre appareil, autre compte), module `data` absent, connexion en cours de session, son, musique, confidentialité, rien du site de Du Jour. Il a trouvé : le bandeau de connexion caché par le menu du jeu (`visibility`) et « Comment jouer » ouvert sur le tutoriel (corrigés).
- `crazygamesFete.test.ts` : `happytime` seulement pour un premier Diamant ou une coupe finie (l'e2e n'en fait pas arriver : l'autopilote de l'auteur finit en Or).
- **Non vérifié** : le zip sur le vrai portail CrazyGames (QA Tool), la sauvegarde `data` avec un vrai compte, le français annoncé par un vrai SDK.

## À faire par Nathan
1. **Créer le jeu sur le portail CrazyGames** : Add a game → « Daily Track » ; noter son `gameId` (dans l'adresse du jeu) ; **cocher « Progress Save »** à la soumission (sans cela le module `data` est refusé : le jeu marche, mais rien ne suit le compte).
2. **Variables du dépôt** (Settings → Variables) : `CG_JEUX` = `jump=197978,track=<gameId>` ; `CG_RECETTE_JEUX` seulement si la recette essaie d'autres jeux (sinon elle prend `CG_JEUX`). Puis relancer le déploiement du service (workflow du service CrazyGames).
3. **Lancer « Zip CrazyGames »** (Actions, sur `main`) : jeu **`track`**, cible `recette` pour essayer, `production` pour publier ; téléverser **les fichiers** de l'artefact `daily-track-fichiers`.

## Décisions laissées à Nathan
- Le premier lancement n'ouvre plus « Comment jouer » sur le tutoriel (il reste dans la pause et le menu).
- Pas de publicité, de couvertures ni de vidéos dans ce lot (le lot suivant).
- Plafond d'une PR de Jump relevé de 60 à 65 s (`apps/web/test/ciZones.test.ts`) : le test du zip de Track (2,8 s mesurées) cite `apps/jump` par `scripts/crazygames.mjs`, donc toute PR de Jump le lance (61 s au barème). À confirmer.
- Cette PR (#399) remplace la #398, à fermer : la branche imposée à la session n'avait pas le mot `plateforme`, la garde de zones la prenait pour une PR de Track.
- Mis à jour avec main (PCG3, TCG8) : conflits résolus dans `ciZones.test.ts` (65 s, déjà relevé par PCG3 aussi), `apps/web/tsconfig.json`, la passation, le tableau et les dates ; aucune fonction nouvelle.
