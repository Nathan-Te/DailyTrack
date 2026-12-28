# Passation — Tower (`tower`)

> À coller dans une nouvelle conversation d'orchestration de Tower, avec `docs/tower/seed.md`, `docs/tower/cadrage.md` et l'index `docs/tower/consignes.md`. Règles : `CLAUDE.md`, `apps/tower/CLAUDE.md`, `packages/tower-sim/CLAUDE.md`. Trois sections finales aux titres fixes, lues par `npm run tableau` (`docs/tableau.md`) : **tout lot de la zone les met à jour, puis lance `npm run tableau`**.

## Où on en est
- 28/12 : lot UI4-T (plateforme), **la nouvelle interface de Tower sur tous les écrans** (`docs/tower/lots/lot-UI4-T.md`) ; simulation, golden et jours figés inchangés.
- 28/12 : lot DA7 (plateforme), **les six décors en style jouet** (`docs/plateforme/lots/lot-DA7-decors-jouets.md`) : ciel qui change avec l'altitude ; sur la recette et les aperçus seulement.
- 27/12 : lot DA3 (plateforme), **blocs jouets** (`docs/plateforme/lots/lot-DA3-blocs-jouets.md`) : pièces, plateforme, effets et décors Port et Nuit, sur la recette et les aperçus seulement ; non vérifié : 60 images par seconde sur un téléphone.
- Tower (arcade, **`on`**, en ligne) ; dernier README de lot : T10 (26/12), les rafales : simulation 6, générateur 4, médailles version 3 (`docs/tower/lots/lot-T10-rafales.md`) ; avant : TW-S (14/12), les seuils d'un jour figé.
- Les jours du générateur 3 déjà servis restent en simulation 5 ; la bascule se fait au prochain « Mettre en production », le lendemain.

## Prochain lot
À choisir par Nathan après avoir joué : un réglage des rafales d'après son ressenti (`?debug&tune`, puis `npm run rafales:tower`), ou les retouches de la nouvelle interface.

## Décisions en attente
- Nathan (UI4-T) : essayer la nouvelle interface sur son téléphone, dans les deux ambiances (scénario du README).
- Nathan (DA7) : juger les six décors et leur fluidité sur un téléphone (liens du README), puis décider de l'allumer en production.
- Nathan (DA3) : essayer le nouveau style (« Avant / Après ») et sa fluidité sur un téléphone — README du lot.
- Nathan (T10) : la force des rafales après essai, et « une vie au plus par rafale » (`viesMax`, mesuré, éteint).
- Nathan (T9) : les textes anglais des tampons (IVY!, BOLTED!, MINI!, GIANT…, MAGNET…, GUST!, SLIPPERY…).
- Nathan (T9) : les fissures de la géante restent-elles sur la pièce écrasée, ou 3 s suffisent ?
- Nathan (T9) : des habits plus gros que la pièce (décors à 20 px par mètre plus calmes que la planche) ?
- Nathan (T9) : valider les nouveaux ciels du canyon et de la jungle (contraste).
