// Lot TT2b — **la mer du Lagon** (chargée à la demande avec le décor du thème). Le sol lointain d'un circuit est un grand plan, sous la route : ici c'est de l'eau. Trois choses
// la rendent belle sans que la simulation en sache rien (rendu seul) :
//   - **la profondeur** : une carte de la distance au rivage (une petite texture d'un octet, calculée une fois d'après le sol relevé du décor : la terre est là où il dépasse le
//     plan de l'eau) ; turquoise clair sur les hauts-fonds près du sable, bleu profond au large ;
//   - **l'écume** : une ligne blanche au rivage et des franges qui montent vers lui, au rythme du temps ;
//   - aux niveaux de qualité 1 et 2 seulement : **les houles** (des pentes d'onde, qui font briller le soleil bas en traînée de scintillements, et un reflet du ciel sous l'angle rasant),
//     le glissement de la texture des vagues. **Au niveau 0, le dégradé de profondeur et l'écume restent** (un échantillon de texture, deux lissages, un sinus par point) : la mer reste belle.
import { Color, DataTexture, LinearFilter, RedFormat, UnsignedByteType, Vector3, Vector4, type MeshStandardMaterial } from "three";
import { CELL, type Track } from "@cdj/sim";
import { THEMES_C } from "../lumiere";
import type { EauAnimee } from "../types";
import { PORTEE_TERRAIN, type Terrain } from "./commun";

/** Distance (m) au rivage à partir de laquelle la mer est « du large » (la carte la plafonne). */
const LARGE = 96;

/** La carte du rivage : la distance de chaque point de l'eau à la terre la plus proche (0 sur la terre, 255 = `LARGE` m et plus), et son cadre (x0, z0, 1/largeur, 1/hauteur). */
export function carteDuRivage(terrain: Terrain, track: Track): { donnees: Uint8Array; n: [number, number]; cadre: [number, number, number, number]; texel: number } {
  let [c0x, c1x, c0z, c1z] = [Infinity, -Infinity, Infinity, -Infinity];
  for (const key of track.cells.keys()) {
    const cx = Math.floor(key / 4096) - 1024;
    const cz = (key % 4096) - 1024;
    [c0x, c1x, c0z, c1z] = [Math.min(c0x, cx), Math.max(c1x, cx), Math.min(c0z, cz), Math.max(c1z, cz)];
  }
  const [x0, z0] = [(c0x - PORTEE_TERRAIN) * CELL, (c0z - PORTEE_TERRAIN) * CELL];
  const [largeur, hauteur] = [(c1x - c0x + 1 + 2 * PORTEE_TERRAIN) * CELL, (c1z - c0z + 1 + 2 * PORTEE_TERRAIN) * CELL];
  const texel = Math.max(3, Math.max(largeur, hauteur) / 288);
  const [nx, nz] = [Math.ceil(largeur / texel), Math.ceil(hauteur / texel)];
  // Distance chanfrein 3-4 (deux passes), en dixièmes de texel ; la terre vaut 0.
  const BIG = 1 << 20;
  const d = new Int32Array(nx * nz);
  for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) d[k * nx + i] = terrain.hauteur(x0 + (i + 0.5) * texel, z0 + (k + 0.5) * texel) > terrain.sol + 0.02 ? 0 : BIG;
  const v = (i: number, k: number) => (i < 0 || k < 0 || i >= nx || k >= nz ? BIG : d[k * nx + i]!);
  for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) d[k * nx + i] = Math.min(d[k * nx + i]!, v(i - 1, k) + 3, v(i, k - 1) + 3, v(i - 1, k - 1) + 4, v(i + 1, k - 1) + 4);
  for (let k = nz - 1; k >= 0; k--) for (let i = nx - 1; i >= 0; i--) d[k * nx + i] = Math.min(d[k * nx + i]!, v(i + 1, k) + 3, v(i, k + 1) + 3, v(i + 1, k + 1) + 4, v(i - 1, k + 1) + 4);
  const donnees = new Uint8Array(nx * nz);
  for (let j = 0; j < d.length; j++) {
    const metres = Math.max(0, (d[j]! / 3) * texel - texel * 0.5); // le centre d'un texel de terre est à un demi-texel du rivage
    donnees[j] = Math.min(255, Math.round((metres / LARGE) * 255));
  }
  return { donnees, n: [nx, nz], cadre: [x0, z0, 1 / (nx * texel), 1 / (nz * texel)], texel };
}

/** Le nuanceur : profondeur, écume, houles et scintillements (voir l'en-tête). */
export function eauDuLagon(m: MeshStandardMaterial, terrain: Terrain, track: Track, soleil: Vector3): EauAnimee {
  // Outil de mesure seulement (`e2e/mesure-lot-tt2b.mjs`, jamais défini dans le jeu) : la même scène avec le sol d'avant, sans l'eau, pour chiffrer son coût.
  if ((globalThis as { __sansEau?: boolean }).__sansEau) return { animer() {}, qualite() {}, dispose() {} };
  const { donnees, n, cadre } = carteDuRivage(terrain, track);
  const carte = new DataTexture(donnees, n[0], n[1], RedFormat, UnsignedByteType);
  carte.minFilter = carte.magFilter = LinearFilter;
  carte.generateMipmaps = false;
  carte.unpackAlignment = 1;
  carte.needsUpdate = true;
  const u = {
    uT: { value: 0 },
    uQ: { value: 2 },
    uCadre: { value: new Vector4(...cadre) },
    uCarte: { value: carte },
    uSoleil: { value: soleil.clone().normalize() },
    // Hauts-fonds et large : les deux couleurs du sol du thème (lot TR4 : le rendu doux donne les siennes).
    uPeu: { value: new Color(THEMES_C.lagon.sol[0]) },
    uProf: { value: new Color(THEMES_C.lagon.sol[1]) },
    uCiel: { value: new Color(THEMES_C.lagon.brume[0]) },
  };
  const avant = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    avant.call(m, s, r);
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vEau;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvEau = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        /* glsl */ `#include <common>
varying vec3 vEau;
uniform float uT; uniform float uQ; uniform vec4 uCadre; uniform sampler2D uCarte; uniform vec3 uSoleil; uniform vec3 uPeu; uniform vec3 uProf; uniform vec3 uCiel;
float gEauScint = 0.0;
// La pente d'une houle : direction, nombre d'onde, pente maximale, vitesse.
vec2 houle(vec2 p, vec2 dir, float k, float pente, float vit) { return dir * pente * cos(dot(p, dir) * k + uT * vit); }`,
      )
      .replace(
        "#include <color_fragment>",
        /* glsl */ `#include <color_fragment>
      {
        vec2 uvC = (vEau.xz - uCadre.xy) * uCadre.zw;
        float dedans = step(0.0, uvC.x) * step(uvC.x, 1.0) * step(0.0, uvC.y) * step(uvC.y, 1.0);
        float dd = mix(1.0, texture2D(uCarte, uvC).r, dedans) * ${LARGE.toFixed(1)};
        float tl = clamp((diffuseColor.g - 0.216) * 5.0, -1.0, 1.0);
        float p = 1.0 - exp(-dd / 26.0);
        vec3 eau = mix(uPeu, uProf, p) * (1.0 + tl * 0.07 * (0.4 + p));
        // L'écume : une ligne au rivage (déchirée par la texture), des franges qui montent vers lui.
        float ligne = 1.0 - smoothstep(0.0, 1.2, dd - 0.7 - tl * 0.8);
        float onde = sin(dd * 0.5 - uT * 1.1 + tl * 1.6);
        float frange = smoothstep(0.6, 1.0, onde) * (1.0 - smoothstep(2.0, 12.0, dd)) * step(1.8, dd) * 0.65;
        float ecume = clamp(ligne + frange, 0.0, 1.0);
        if (uQ > 0.5) {
          vec3 V = normalize(cameraPosition - vEau);
          vec2 g = houle(vEau.xz, vec2(0.8, 0.6), 0.31, 0.07, 0.8) + houle(vEau.xz, vec2(-0.5, 0.87), 0.67, 0.1, 1.3);
          if (uQ > 1.5) g += houle(vEau.xz, vec2(0.2, -0.98), 1.9, 0.16, 2.1) + houle(vEau.xz, vec2(-0.9, -0.4), 3.1, 0.14, 2.9);
          vec3 N = normalize(vec3(-g.x, 1.0, -g.y));
          float fr = pow(1.0 - clamp(V.y, 0.0, 1.0), 3.0);
          eau = mix(eau, uCiel, fr * 0.2 * p);
          gEauScint = pow(max(dot(reflect(-V, N), uSoleil), 0.0), 140.0) * 2.6 * (1.0 - ecume);
        }
        diffuseColor.rgb = mix(eau, vec3(0.93, 0.98, 1.0), ecume);
      }`,
      )
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.0, 0.94, 0.8) * gEauScint;");
  };
  const cle = m.customProgramCacheKey.bind(m);
  m.customProgramCacheKey = () => `${cle()}|eauLagon`;
  m.needsUpdate = true;
  return {
    animer(t) {
      u.uT.value = t;
      if (u.uQ.value >= 1 && m.map) m.map.offset.set(t * 0.025, t * 0.015); // les vagues de la texture glissent (jamais au niveau 0)
    },
    qualite(niveau) {
      u.uQ.value = niveau;
      if (niveau === 0 && m.map) m.map.offset.set(0, 0);
    },
    dispose() {
      carte.dispose();
    },
  };
}
