// Lot VP1 : un calendrier des bascules FIGÉ, une entrée par génération (g26 à g32), pour les tests qui vérifient le passage d'une version à la suivante. Le calendrier réel (`src/bascules.json`)
// est regroupé par `npm run regrouper-bascules` avant une mise en production tardive : ces tests ne doivent pas en dépendre.
export const CALENDRIER_ECHELONNE = [
  { depuis: "2026-10-16", generateur: 26 },
  { depuis: "2026-12-18", generateur: 27 },
  { depuis: "2026-12-21", generateur: 28 },
  { depuis: "2026-12-23", generateur: 29 },
  { depuis: "2026-12-25", generateur: 30 },
  { depuis: "2026-12-27", generateur: 31 },
  { depuis: "2026-12-29", generateur: 32 },
];
