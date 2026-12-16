// Lot TCG11c — **les reflets de la voiture au Garage et à l'arrivée** quand la scène n'en donne pas (niveau de qualité le plus bas) : la carte d'environnement du thème, comme au palier 2, posée sur
// la voiture seulement (jamais sur `scene.environment`) ; le sol reflété est la piste, sur laquelle elle est posée. La voiture n'y roule pas : la peinture à deux couches et ses reflets n'y coûtent rien à la conduite. Chargé à la demande. Rendu seul.
import type { PaletteName } from "@cdj/sim";
import type { Object3D, WebGLRenderer } from "three";
import { directionSoleil, refleter } from "../scene/composerP1";
import { THEMES_C } from "../scene/lumiere";
import { paletteP1 } from "../scene/palier1";
import { carteEnvironnement } from "../scene/reflets";
import { PALETTE_DEFS } from "../trackMesh";

let carte: { palette: PaletteName; env: ReturnType<typeof carteEnvironnement> } | null = null;

/** Pose la carte du thème sur la voiture (rien à refaire si elle l'a déjà : appelé à chaque image). Une carte par thème, la précédente est libérée. */
export function refletsSurVoiture(renderer: WebGLRenderer, voiture: Object3D, palette: PaletteName): void {
  if (carte?.palette !== palette) {
    carte?.env.dispose();
    const tc = THEMES_C[palette];
    const base = PALETTE_DEFS[palette];
    const pal = paletteP1(palette, base);
    carte = { palette, env: carteEnvironnement(renderer, { ciel: tc.ciel, sol: pal.road[0]!, soleil: { direction: directionSoleil(pal.sunHeight).normalize(), couleur: tc.soleil[0], force: Math.min(1.5, tc.soleil[1] / 2) }, horizon: tc.brume[0] }) };
  }
  refleter(voiture, carte.env.texture, palette === "nuit" || palette === "neon" ? 0.4 : 0.5);
}
