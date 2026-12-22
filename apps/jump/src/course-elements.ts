// Lot JM4 : le dessin des éléments de niveau (vent, plateformes mobiles, presses, champignons, stalactites, lasers, ponts) **à la demande**,
// comme `course-canons` et `course-gravite` : `main.ts` ne charge ce morceau (`course-` : hors de la mesure du premier chargement) que pour un
// niveau qui en porte. Chaque fabrique rend `null` pour un niveau sans son élément (`besoinElements` : les mêmes conditions).
export { createBridgeArt } from "./bridgeArt";
export { createLaserArt } from "./laserArt";
export { createMushroomArt } from "./mushroomArt";
export { createPlatformArt } from "./platformArt";
export { createPressArt } from "./pressArt";
export { createStalactiteArt } from "./stalactiteArt";
export { createWindArt } from "./windArt";
