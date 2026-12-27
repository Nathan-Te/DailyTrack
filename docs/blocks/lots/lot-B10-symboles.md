# Lot B10 — Les symboles, version finale

**À jouer, Nathan** (aperçu de la PR) :
1. <https://playdujour-recette--pr-466-4azoltqs.web.app/blocks/> — **une vraie partie du jour**, au téléphone
2. <https://playdujour-recette--pr-466-4azoltqs.web.app/blocks/?scenario=chaine> — pose le domino dans le trou du bas : sept étapes
3. <https://playdujour-recette--pr-466-4azoltqs.web.app/blocks/?scenario=fusion> — même geste : les symboles collés et la grande chaîne

**Visible par les joueurs à la prochaine mise en production** (bouton, par Nathan). Les jours déjà joués ne changent pas.

![Une pièce tenue, la chaîne, la fête, l'écran de fin](captures-b10/b10-chaine.jpg)
![Les six thèmes](captures-b10/b10-themes.jpg)

## Ce qui est livré
- **Les cinq symboles dans le vrai jeu**, tels que tu les as validés : même rythme (9 pièces, puis 6), mêmes points, symboles collés, grande chaîne, meilleure chaîne à l'écran de fin. Le panneau d'essai et les pouvoirs sont supprimés.
- **Nouvelles médailles**, et l'aide du jeu explique les symboles, en français et en anglais.
- **Les jours d'avant gardent tout** : leurs règles, leurs médailles, leurs scores.

## Médailles
| | bronze | argent | or | Diamant |
|---|---|---|---|---|
| avant | 850 | 1 900 | 4 600 | 11 000 |
| **maintenant** | **1 100** | **2 700** | **6 500** | **16 000** |

Même méthode qu'avant : le score d'un bot arrêté après un nombre fixe de pièces, en médiane sur 1 000 jours. Le bot fort, sans arrêt, passe le Diamant 90 % des jours (91 % avant).

## Mesures (300 jours, médianes)
| | score avant → maintenant | pièces avant → maintenant | plus longue chaîne |
|---|---|---|---|
| bot faible | 672 → **1 407** | 41 → 50 | 1 |
| bot moyen | 4 972 → **8 919** | 113 → 119 | 2 |
| bot fort | 29 764 → **57 209** | 329 → 320 | 2 |

Les scores doublent à peu près, la durée ne bouge presque pas. Les bots ne cherchent pas à coller deux symboles (0,1 à 0,4 fois par partie).

## Poids
Premier chargement : 45 363 o, contre 45 626 sur `main`. À la demande : 58 926 o pour un plafond de 59 000, **il reste 74 o**. Pour tenir, les outils d'essai sont sortis de ce que charge un joueur.

## Décisions prises
- **Un jour figé reste sans symbole.** Le serveur demande à chaque jour sa version ; une partie de l'autre version est refusée.
- **La meilleure chaîne n'est pas gardée** d'une visite à l'autre. La garder demande une donnée de plus dans le navigateur, donc les mentions légales.
- **Essai de bout en bout** : corrigé pour le jour de la bascule, encore joué sans symbole.

## Zone partagée
`apps/api/test/classementSeuils.test.ts` reçoit maintenant les fichiers des jours figés, comme le vrai serveur : il ne passait que parce que les médailles de Blocks n'avaient pas changé. Contrôle plus strict, code du serveur inchangé.

## Proposé à la plateforme
Les essais de bout en bout prennent la version en cours du jeu, et non celle du jour servi. Je l'ai corrigé pour Blocks ; les autres jeux ont le même risque à leur prochain changement de règles.

## Vérifié / non vérifié
- Vérifié : tests unitaires de Blocks, du serveur et des textes, 98 tests de navigateur ; anciens jours rejoués à l'identique ; la vraie construction de production ne garde ni panneau ni pouvoir ; bande lisible de 320 × 568 à 844 × 390.
- Non vérifié : un vrai téléphone, Firefox, WebKit, le plaisir de jeu, l'aperçu ouvert en vrai (hors de portée de la session).

## Questions pour Nathan
1. Les médailles : justes, trop faciles, trop dures ? Une ligne à changer dans la fiche, à voir après quelques jours de vrais scores.
2. Le plafond « à la demande » de Blocks est presque atteint : le relever (65 Ko ?) avant le prochain lot visuel ?
3. Garder le record de la meilleure chaîne d'une visite à l'autre ?

## Pour les joueurs
- [Blocks] Des cases spéciales arrivent : bombe, éclair, étoile, peinture et aimant. Efface-les pour déclencher leur effet, et enchaîne-les pour marquer gros. // Special cells are here: bomb, lightning, star, paint and magnet. Clear them to set off their effect, and chain them for big scores.
- [Blocks] Quand tu tiens une pièce, la grille montre ce qui va partir et les points gagnés. // While you hold a piece, the grid shows what will go and the points you will earn.
- [Blocks] Les médailles sont recalculées pour ces nouveaux scores ; les jours passés ne changent pas. // Medals are updated for the new scores; past days stay the same.
