// Lot DA4 — **ce que le jeu prête au volume** (types seuls). Le morceau à la demande n'importe **aucun module de valeur du jeu** : sinon l'outil de
// construction découpe le morceau principal et le premier chargement grossit (`jump.jsCss`). Il n'importe que `three`, des types et ses fichiers.
export interface Outils {
  STEP: typeof import("@cdj/visuels/plateformes").STEP;
  squashScale: typeof import("@cdj/visuels/plateformes").squashScale;
  BELT_BAND: number;
  PIQUE_CERNE: number;
  trianglesDePiques: typeof import("@cdj/visuels/plateformes").trianglesDePiques;
  sensDuPic: typeof import("../tileArt").sensDuPic;
  depthMap: typeof import("../autotile").depthMap;
  isMatterTile: typeof import("../autotile").isMatterTile;
  neighbourMask: typeof import("../autotile").neighbourMask;
  tileShape: typeof import("../autotile").tileShape;
  keepouts: typeof import("../decor").keepouts;
  nearestKeepout: typeof import("../decor").nearestKeepout;
  beltDirection: typeof import("../surfaceArt").beltDirection;
  layerOffset: typeof import("../parallax").layerOffset;
}
