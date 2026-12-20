// Lot TCG2 — **des décors pleins** (dans le morceau commun du décor, chargé à la demande) : là où les captures de TCG0 montraient de grands pans unis
// (parois du Canyon, façades de la Ville, talus), de la matière, sans un sommet de plus :
//   - `strates` : le matériau du décor dessine, en coordonnées « monde », des strates sur les parois (bandes ondulées et un lisere sombre à chaque couche),
//     un dégradé du pied (plus sombre) vers le haut, des taches de teinte larges (≈ 90 m) et fines (≈ 10 m, sur ce qui est à plat : le talus) — un réglage par thème (`STRATES`) ;
//   - `PETITS` : la couleur des éboulis et des buissons que `construireDecor` pose en plus près de la piste (suite de nombres `…:plein`), puis le remplissage
//     du thème plus loin, jusqu'au bord du sol relevé (suite `…:loin`) — **chacun sa suite** : le décor d'avant ne bouge pas.
// Rendu seul : la simulation ne voit rien de tout cela (règles de pose du lot 37, test `test/decorPose.test.ts`).
import type { Material, MeshBasicMaterial, MeshStandardMaterial, Object3D } from "three";
import type { PaletteName } from "@cdj/sim";

/**
 * Les strates d'un thème : [épaisseur d'une couche (m), contraste des couches, lisere sombre, dégradé du pied au haut, taches, ondulation (m)].
 * Le Canyon d'abord (ses parois étaient les plus nues), la Ville en étages (lisere droit tous les 3,2 m), les autres plus discrets.
 */
export const STRATES: Record<PaletteName, readonly [number, number, number, number, number, number]> = {
  canyon: [1.7, 0.22, 0.4, 0.5, 0.2, 0.9],
  desert: [2.2, 0.16, 0.3, 0.4, 0.18, 0.7],
  ville: [3.2, 0, 0.36, 0.42, 0.1, 0],
  stade: [2.4, 0.08, 0.2, 0.36, 0.14, 0.3],
  campagne: [3, 0.08, 0.14, 0.34, 0.2, 0.5],
  neige: [2.6, 0.1, 0.16, 0.28, 0.14, 0.8],
  alpin: [2.4, 0.14, 0.26, 0.36, 0.18, 0.8],
  nuit: [3, 0.1, 0.26, 0.42, 0.12, 0.4],
  neon: [3, 0.1, 0.26, 0.42, 0.12, 0.4],
  volcan: [1.2, 0.14, 0.34, 0.46, 0.12, 0.2], // lot TT1 : basalte en couches fines et sombres
  lagon: [2.0, 0.12, 0.2, 0.3, 0.14, 0.4], // lots TT2 et TT2b : sable et roche claire des îlots, couches larges et douces
};

/** Les petits éléments posés en plus près de la piste : [couleur des éboulis, couleur des buissons (0 : aucun)]. Jamais l'orange de la voiture. */
export const PETITS: Record<PaletteName, readonly [number, number]> = {
  canyon: [0xa9573a, 0x7d8a4a],
  desert: [0xbf9468, 0x8a8a46],
  ville: [0x8e9196, 0x3f7a3c],
  stade: [0x9a978e, 0x2f7d3a],
  campagne: [0x9a9286, 0x3d7a34],
  neige: [0xdde6f0, 0],
  alpin: [0x8c8a86, 0x2f5f33],
  nuit: [0x3a3850, 0x23402c],
  neon: [0x3a3850, 0x23402c],
  volcan: [0x2b2a2e, 0], // lot TT1 : éboulis de basalte, aucune végétation
  lagon: [0xc9b79c, 0x3f8a4a], // lots TT2 et TT2b : éboulis de roche claire et galets, quelques buissons de plage
};

const f = (n: number) => n.toFixed(3);

/**
 * Lot TT1b — **les fissures du Volcan** : sur les faces à plat du décor (le talus, le dessus des roches), un réseau de fissures (les arêtes d'un pavage de Voronoï, des
 * cellules de 4,5 m, en coordonnées monde) dont la lave est émissive, par plaques (il y en a plus ou moins selon l'endroit) ; l'émission dépasse 1 : le halo l'attrape.
 */
const FISSURES_FONCTION = /* glsl */ `
vec2 hFiss(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }`;
const FISSURES = /* glsl */ `
  {
    vec2 gF = vStr.xz * 0.16;
    vec2 iF = floor(gF);
    vec2 fF = fract(gF);
    float d1 = 8.0;
    float d2 = 8.0;
    for (int j = -1; j <= 1; j++) for (int i = 0; i < 3; i++) {
      vec2 bF = vec2(float(i) - 1.0, float(j));
      vec2 rF = bF + hFiss(iF + bF) - fF;
      float dF = dot(rF, rF);
      if (dF < d1) { d2 = d1; d1 = dF; } else if (dF < d2) d2 = dF;
    }
    float eF = sqrt(d2) - sqrt(d1);
    float fis = 1.0 - smoothstep(0.0, 0.055 + fwidth(eF) * 1.5, eF);
    float zone = smoothstep(0.4, 0.75, sin(vStr.x * 0.021 + sin(vStr.z * 0.017) * 2.0) * sin(vStr.z * 0.019 + 1.0) * 0.5 + 0.5);
    float plat = smoothstep(0.6, 0.9, abs(normalize(cross(dFdx(vStr), dFdy(vStr))).y));
    totalEmissiveRadiance += mix(vec3(1.0, 0.24, 0.03), vec3(1.0, 0.62, 0.12), pow(fis, 4.0)) * fis * zone * plat * 1.7;
  }`;

/**
 * Le matériau du décor prend les strates de son thème (`sol` : la hauteur du sol lointain, d'où part le dégradé) ; les silhouettes de l'horizon (`fond`,
 * des aplats sans lumière, ce que la caméra de poursuite voit le plus au-dessus des rebords) les prennent aussi, cinq fois plus larges et plus douces (pas
 * de moirage à 300 m). Un programme de plus par matériau, aucune texture ; rien de plus au premier chargement (ce code vient avec le décor).
 */
export function strates(m: MeshStandardMaterial, palette: PaletteName, sol: number, fond?: readonly Object3D[]): void {
  strate(m, palette, sol, 1, 1);
  for (const o of fond ?? []) if ("material" in o) strate(o.material as MeshBasicMaterial, palette, -10, 5, 0.6);
}

function strate(m: Material & { color: unknown }, palette: PaletteName, sol: number, echelle: number, force: number): void {
  const [pas, couche, lisere, degrade, tache, onde] = STRATES[palette];
  const fissures = palette === "volcan" && echelle === 1; // lot TT1b : la roche plate du Volcan est lézardée de fissures de lave (le décor seulement, pas l'horizon)
  const k = (v: number) => f(v * force);
  const avant = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    avant.call(m, s, r);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vStr;").replace("#include <begin_vertex>", `#include <begin_vertex>\nvStr = position / ${f(echelle)};`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vStr;${fissures ? FISSURES_FONCTION : ""}`).replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>${fissures ? FISSURES : ""}`).replace(
      "#include <color_fragment>",
      /* glsl */ `#include <color_fragment>
      {
        vec3 nStr = normalize(cross(dFdx(vStr), dFdy(vStr)));
        float paroi = 1.0 - abs(nStr.y);
        float o = (sin(vStr.x * 0.07 + sin(vStr.z * 0.05) * 2.0) * 0.6 + sin(vStr.z * 0.09 + vStr.x * 0.02) * 0.4) * ${f(onde)};
        float c = fract((vStr.y + o) / ${f(pas)});
        float k = floor((vStr.y + o) / ${f(pas)});
        float b = (fract(sin(k * 12.9898) * 43758.5453) - 0.5) * 2.0 * ${k(couche)} - (1.0 - smoothstep(0.0, 0.12, c)) * ${k(lisere)};
        float d = mix(1.0 - ${k(degrade)}, 1.0 + ${k(degrade * 0.35)}, clamp((vStr.y - ${f(sol / echelle)}) / 30.0, 0.0, 1.0));
        float t = sin(vStr.x * 0.071 + sin(vStr.z * 0.033) * 3.0) * sin(vStr.z * 0.063 + 1.3) * ${k(tache)}
          + sin(vStr.x * 0.61 + sin(vStr.z * 0.47) * 2.0) * sin(vStr.z * 0.53 + sin(vStr.x * 0.29) * 2.0) * ${k(tache * 0.6)} * (1.0 - paroi);
        diffuseColor.rgb *= max(0.2, d * (1.0 + b * paroi + t));
      }`,
    );
  };
  const cle = m.customProgramCacheKey.bind(m);
  m.customProgramCacheKey = () => `${cle()}|strates${palette}${echelle}`;
  m.needsUpdate = true;
}
