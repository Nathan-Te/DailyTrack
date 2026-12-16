# Lot T-SR (Track) — Les robots du Salon sur Du Jour

Le Salon de Du Jour n'est plus jamais vide : les robots du Live Lobby (lot TCG6) roulent aussi sur Du Jour, marqués comme tels, jamais envoyés au serveur. Les réglages des robots (ordre, niveaux) sont ceux de TCG6, inchangés.

## Essayer (2 clics)
Sur l'aperçu de la PR : **`/track/?mode=salon&salonMinutes=2`** (démonstration, sans joueur fictif). Quatre ou cinq robots roulent avec toi, marqués (icône, nom « Robot … », italique atténué) ; finis un tour : ton temps entre au classement ; le podium tombe au bout de 2 minutes, un robot peut y monter, marqué.

## Ce qui a changé
- **Les robots sont actifs partout** (`robotsActifs`, `salonRobots.ts`) ; l'**habillage** du Live Lobby reste à CrazyGames (`?robots` / `VITE_SALON_ROBOTS=1`). Du Jour garde sa plaque, son classement et son podium en liste.
- **Un seul nom, un seul style** : clé `salon.robot.nom` (« Robot Apex » / “Bot Apex”, `catalogue.salon.robots.*`, à la place de `lobby.robot.nom`) et `salonRobots.css`, chargés avec le Salon : le premier chargement ne grossit pas.
- **Jamais un joueur** : la ligne à partager compte les vrais joueurs (« 2e/2 »), « Revoir le meilleur tour » n'est proposé que si le premier est un vrai joueur (la rediffusion vient du serveur), « X t'a dépassé » et les joueurs présents ne parlent que de vrais joueurs. Ni classement du serveur, ni cumul, ni profil, ni « Pour les joueurs ».
- **Essai court sans serveur configuré** : `?salonMinutes=N` sans `?api=` (hors production) prend la démonstration (`bootSalon` répond « a besoin du serveur » sinon, `main.ts` n'a plus de test à part).
- **Outil d'essai `?sansRobots`** (option d'adresse de l'admin ; ignoré en production) : coupe les robots. Les specs qui comptent les vrais joueurs l'ajoutent (`salon`, `watch`, `salon-serveur`, `watch-serveur`, `adresses-joueur`) ; aucune assertion n'est retirée.
- **Mentions légales : inchangées** (un robot ne garde et n'envoie rien ; le texte sur le Salon ne parle que des courses des joueurs).

## Vérifié / non vérifié
- Vérifié : `tsc`, tests unitaires du Salon (option, nom, ligne à partager, jamais envoyés), `interface` et `catalogues` ; e2e `lobby.spec` (le Live Lobby et le nouveau parcours Du Jour) et `salon.spec` en local, Chromium.
- **`watch.spec.ts:16` et `:52` (archives, `@regression`) échouent aussi sur `main`** (même sortie sur arbre propre) : sans lien avec ce lot, signalés.
- Non vérifié : un serveur de production réel avec peu de joueurs (les robots y complètent, comme à l'essai) ; WebKit et Firefox.

## Décisions pour Nathan
- La ligne à partager ignore les robots (« 2e/2 » même si l'écran dit « 4e sur 6 ») : à garder ?
- Réglages des robots (ordre, niveaux) : toujours ceux de TCG6, non tranchés.

## Pour les joueurs
- [Track] Le Salon n'est plus jamais vide : des robots marqués comme tels roulent avec vous. // The Lobby is never empty anymore: clearly marked bots race with you.

Captures : [robots-en-piste.png](lot-T-SR/robots-en-piste.png) · [podium.png](lot-T-SR/podium.png)
