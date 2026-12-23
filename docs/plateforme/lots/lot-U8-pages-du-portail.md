# Lot U8 (plateforme) — les autres pages du portail dans le nouveau style, finitions de l'accueil

## Ce qui change
- **Classements** : une seule surface, lignes séparées d'un trait fin, ta ligne en jaune moutarde (gardée à l'écran dès 1100 px ; dessous, la barre « Ta course »), podium sans contours, chiffres des médailles en texte foncé, onglets en pastilles qui défilent sur téléphone.
- **Amis, groupe, profil, messages, nouveautés, 404** : mêmes règles. **Mentions légales** : aucun texte ni HTML changé.
- **Composants** : variante du portail dans `apps/portail/src/composantsDoux.css` ; les jeux ne la chargent pas.
- **Accueil** : barre et pied alignés sur 1208 px ; plus de voile ni de « Pas encore joué » sur les petites cartes ; l'arcade remplit la largeur ; « Ta journée » sans boîtes ; pied adouci.
- **Vitrine** : le test « Plateformes » lit les thèmes dans `config/jeux/jump.json`.
- Jeton `dj-clair-voile` retiré ; anciennes règles mortes de `portail.css` retirées.

## « Journée terminée » pendant que Jump est en cours
Ce n'est pas une donnée fausse : le joueur de démonstration n'a épinglé que Track, et depuis F1 la journée d'un joueur est faite de ses jeux épinglés (« 1 fini sur 1 »). Un vrai joueur dans ce cas voyait la même phrase. **Corrigé** : la phrase attend tous les jeux du jour. Le compteur, les lampes et la journée parfaite suivent toujours les jeux épinglés — **à toi de dire s'ils doivent changer aussi**.

## Poids par page (gzip, HTML + CSS + JS chargés d'emblée, octets ; sans la vitrine)
| page | avant | après |
|---|---|---|
| accueil | 48 598 | 48 827 |
| classement | 58 391 | 58 837 |
| amis | 58 413 | 58 890 |
| profil | 65 821 | 66 300 |
| messages | 52 085 | 52 577 |
| nouveautés | 50 590 | 51 064 |
| groupe | 58 011 | 58 491 |
| 404 | 7 790 | 7 739 |
| mentions / legal | 19 000 / 18 506 | 18 947 / 18 454 |

Les pages de la salle prennent environ 0,5 Ko (la variante des composants), plus que ce que le ménage retire. `portail.premier` reste sous 51 Ko (accepté par Nathan), `portail.classement` sous 60 Ko (marge ≈ 2,6 Ko).

## Vérifié
- `npm run relecture -- --seulement portail`, fr et en, claire et nuit : aucun débordement, aucune cible trop petite, aucun contraste en défaut, sur le portail. Les constats de `/admin/` (hors périmètre) restent.
- `npm run verifier -- --sans-e2e` vert ; specs e2e du portail, des amis, des groupes, du profil et de la diffusion verts.

## Rouge déjà présent sur `main`
« Kit de bout en bout » : `track.horsThree` à 171,03 Ko pour 171 (30 o de trop, dans la copie à deux jeux générés), même message sur le run CI de `main` 51281557064. Le lot ne touche pas Track : non corrigé, à trancher.

## Non vérifié
- Un vrai iPhone ; la manette ; les e2e des jeux (laissés à la CI).
- Les fenêtres (feuille d'un joueur, « Un bug ? Une idée ? ») et le bandeau ne sont pas photographiés par la relecture : à regarder sur l'aperçu.
- Aucune illustration jointe : les provisoires restent.

## Scénario de test
1. Ouvrir l'aperçu de la PR, aller dans « Classements », puis « Amis et groupes », puis « Profil ».
2. Toucher la lune en haut et refaire le tour ; refaire « Classements » sur téléphone.

## Pour les joueurs
- [Du Jour] Classements, amis et profil prennent le nouveau style du site. // Leaderboards, friends and profile get the site's new look.

## Captures
| | claire | nuit |
|---|---|---|
| accueil | ![](img/u8-accueil-claire-telephone.jpg) | ![](img/u8-accueil-nuit.jpg) |
| classements | ![](img/u8-classements-claire.jpg) | ![](img/u8-classements-nuit-telephone.jpg) |
| amis | ![](img/u8-amis-claire.jpg) | ![](img/u8-amis-nuit.jpg) |
| profil | ![](img/u8-profil-claire.jpg) | ![](img/u8-profil-nuit.jpg) |
