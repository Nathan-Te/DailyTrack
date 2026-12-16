// Lot TCG11c — **l'extension du nuanceur de la livrée** : finitions (mat, métallisé, nacré, satiné chromé), deux tons, douze grandes livrées qui couvrent la caisse, grands numéros (trois
// polices, trois tailles, quatre emplacements) et grands autocollants, liseré de lisibilité. Tout est calculé par pixel en coordonnées de la voiture, comme la livrée (`nuanceurLivree.ts`) :
// bords nets à toute distance. Le texte est branché dans le nuanceur de la caisse par `greffer`, à des points pris sur le code (`GREFFES`) ; **sans extension, le nuanceur est celui d'avant**.
// Chargé à la demande (avec les pièces). Rendu seul : rien ici ne touche à la simulation.
import { CanvasTexture, Color, DataTexture, LinearFilter, LinearMipmapLinearFilter, RedFormat, SRGBColorSpace, UnsignedByteType, Vector2, Vector3, Vector4, type Texture } from "three";
import { atlasChiffres, champDeDistance, ECART } from "./nuanceurLivree";

/** Ce que la livrée reçoit en plus (`LivreeNuanceur.extension`) ; `finiParSommet` le branche. */
export interface ExtensionLivree {
  /** La part propre du programme (la clé du cache de three). */
  cle: string;
  defines: Record<string, string>;
  uniforms: Record<string, { value: unknown }>;
  /** Greffe le texte de la personnalisation dans le nuanceur de fragment déjà composé (rien de ce texte dans le premier chargement). */
  greffer(fragment: string): string;
  /** Libère ce que l'extension a créé (la bande des grands autocollants). */
  liberer(): void;
}

/** Une zone (capot, toit, aileron) : centre en z, hauteur minimale, demi-longueur, demi-largeur ; `null` : absente (rien n'est dessiné). */
export type Zone = readonly [number, number, number, number] | null;

export interface ReglagesNuanceur {
  finition: number;
  /** Finition : rugosité, métal, facteur du vernis (au palier de la voiture). */
  fini: readonly [number, number, number];
  nacre: number;
  deuxTons: 0 | 1 | 2 | 3;
  /** Hauteur (toit, bas de caisse) ou abscisse z (capot) de la séparation. */
  separation: number;
  seconde: number;
  livree: number;
  teintes: readonly [number, number];
  /** Zone du grand numéro : 0 aucune (les plaques seules), 1 portières, 2 capot, 3 toit, 4 aileron. */
  zoneNumero: number;
  hauteurNumero: number;
  police: 0 | 1 | 2;
  numero: readonly [number, number];
  /** Les autocollants dessinés ici : par emplacement (portière, malle, capot, toit, aileron) le rang dans la bande et la taille (m) ; `null` : la livrée d'avant s'en charge. */
  autocollants: { rangs: readonly number[]; tailles: readonly number[]; bande: Texture } | null;
  /** Hauteur du centre du numéro et des autocollants de portière. */
  porte: number;
  zones: { capot: Zone; toit: Zone; aileron: Zone };
  longueur: readonly [number, number];
  lisere: number | null;
  ceinture: number;
}

// --- Les polices de numéro dessinées (aucun fichier : des barres) --------------------------------------------------------------------------------------

const CASE_L = 80;
const CASE_H = 128;
let polices: DataTexture | null = null;

/** Les segments (a, b, c, d, e, f, g) allumés par chiffre. */
const SEGMENTS = ["abcdef", "bc", "abdeg", "abcdg", "bcfg", "acdfg", "acdefg", "abc", "abcdefg", "abcdfg"];

function dessinerChiffre(x: CanvasRenderingContext2D, chiffre: number, pochoir: boolean) {
  const e = pochoir ? 13 : 17; // l'épaisseur des barres
  const l = 26; // demi-largeur
  const h = 46; // demi-hauteur
  const jeu = pochoir ? 5 : 0; // le pochoir laisse un jour entre les barres
  const rects: Record<string, [number, number, number, number]> = {
    a: [-l, -h, 2 * l, e],
    g: [-l, -e / 2, 2 * l, e],
    d: [-l, h - e, 2 * l, e],
    f: [-l, -h, e, h + e / 2],
    b: [l - e, -h, e, h + e / 2],
    e: [-l, -e / 2, e, h + e / 2],
    c: [l - e, -e / 2, e, h + e / 2],
  };
  x.save();
  if (pochoir) x.transform(1, 0, -0.18, 1, 0, 0);
  for (const s of SEGMENTS[chiffre]!) {
    const [rx, ry, rw, rh] = rects[s]!;
    const debout = rh > rw;
    x.fillRect(rx + (debout ? 0 : jeu), ry + (debout ? jeu : 0), rw - (debout ? 0 : 2 * jeu), rh - (debout ? 2 * jeu : 0));
  }
  x.restore();
}

/** Les deux polices dessinées (carrée : rangée du bas ; pochoir : rangée du haut), en champ de distance comme l'atlas des chiffres. */
export function atlasPolices(): Texture {
  if (polices) return polices;
  const W = CASE_L * 10;
  const H = CASE_H * 2;
  polices = new DataTexture(new Uint8Array(W * H), W, H, RedFormat, UnsignedByteType);
  polices.minFilter = LinearFilter;
  polices.magFilter = LinearFilter;
  polices.unpackAlignment = 1;
  polices.needsUpdate = true;
  if (typeof document === "undefined") return polices;
  const toile = document.createElement("canvas");
  toile.width = W;
  toile.height = H;
  const x = toile.getContext("2d", { willReadFrequently: true });
  if (!x) return polices;
  x.fillStyle = "#000";
  x.fillRect(0, 0, W, H);
  x.fillStyle = "#fff";
  for (let rangee = 0; rangee < 2; rangee++)
    for (let i = 0; i < 10; i++) {
      x.save();
      x.translate(CASE_L * i + CASE_L / 2, CASE_H * rangee + CASE_H / 2);
      dessinerChiffre(x, i, rangee === 0);
      x.restore();
    }
  const px = x.getImageData(0, 0, W, H).data;
  const dedans = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) dedans[i] = px[i * 4]! > 127 ? 1 : 0;
  const champ = champDeDistance(dedans, W, H);
  const out = polices.image.data as Uint8Array;
  for (let y = 0; y < H; y++) for (let k = 0; k < W; k++) out[(H - 1 - y) * W + k] = Math.max(0, Math.min(255, Math.round(128 + (champ[y * W + k]! / ECART) * 127)));
  return polices;
}

// --- La bande des grands autocollants (cinq cases de 256 px, seulement ceux qu'on porte) ------------------------------------------------------------

/** Une bande de cinq cases de 256 px (une par emplacement), dessinée avec `dessiner` (les formes de `piecesAspect.ts`, en case de 64 agrandie quatre fois) ; `null` sans DOM. */
export function bandeGrande(ids: readonly string[], dessiner: (x: CanvasRenderingContext2D, id: string) => void): Texture | null {
  if (typeof document === "undefined") return null;
  const toile = document.createElement("canvas");
  toile.width = 256 * 5;
  toile.height = 256;
  const x = toile.getContext("2d");
  if (!x) return null;
  ids.forEach((id, i) => {
    x.save();
    x.translate(256 * i, 0);
    x.scale(4, 4);
    dessiner(x, id);
    x.restore();
  });
  const t = new CanvasTexture(toile);
  t.colorSpace = SRGBColorSpace;
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  return t;
}

// --- Le texte du nuanceur -----------------------------------------------------------------------------------------------------------------------------

const PARS = /* glsl */ `
uniform vec3 uPC2; uniform vec3 uPT1; uniform vec3 uPT2; uniform vec3 uPNumF; uniform vec3 uPNumB; uniform vec3 uPLis; uniform vec3 uPNacre;
uniform vec3 uPFin; uniform float uPSep; uniform float uPPorte; uniform float uPNumH; uniform float uPCeint; uniform vec2 uPZ;
uniform vec4 uPCap; uniform vec4 uPToit; uniform vec4 uPAil; uniform sampler2D uPAtlas;
uniform vec4 uPSt; uniform float uPStA; uniform vec4 uPStS; uniform float uPStSA; uniform sampler2D uPStk;
float gPLiv = 0.0;
float gPEmi = 0.0;
float pH(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float pN(vec3 p) {
  vec3 i = floor(p); vec3 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(pH(i), pH(i + vec3(1.0, 0.0, 0.0)), f.x), mix(pH(i + vec3(0.0, 1.0, 0.0)), pH(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
             mix(mix(pH(i + vec3(0.0, 0.0, 1.0)), pH(i + vec3(1.0, 0.0, 1.0)), f.x), mix(pH(i + vec3(0.0, 1.0, 1.0)), pH(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z);
}
float pT(float x) { return abs(fract(x) - 0.5) * 2.0; }
bool pZone(vec3 P, vec4 z) { return P.y > z.y && abs(P.z - z.x) < z.z && abs(P.x) < z.w; }
// Le grand numéro : x la couverture du chiffre, y celle de son contour.
vec2 chiffresP(vec2 p, float h) {
  float n = uNum.w;
  vec2 cov = vec2(0.0);
  if (n < 0.5) return cov;
  float dw = h * 0.58;
  float tot = n * dw;
  for (int i = 0; i < 3; i++) {
    if (float(i) >= n) break;
    float u = (p.x + tot * 0.5 - float(i) * dw) / dw;
    float v = p.y / h + 0.5;
    if (u < 0.0 || u > 1.0 || v < 0.0 || v > 1.0) continue;
    vec2 uv = vec2((uNum[i] + (u * 0.96 + 0.02)) / 10.0, v * 0.84 + 0.08);
#if P_NF == 0
    float s = texture2D(uAtlas, uv).r;
#else
    float s = texture2D(uPAtlas, vec2(uv.x, (uv.y + float(P_NF - 1)) * 0.5)).r;
#endif
    float fw = max(gPx * 3.8 / h, 0.004);
    cov.x = max(cov.x, clamp((s - 0.5) / fw + 0.5, 0.0, 1.0));
    cov.y = max(cov.y, clamp((s - 0.27) / fw + 0.5, 0.0, 1.0));
  }
  return cov;
}
// Un grand autocollant : la case i de la bande, centrée, de côté s ; p en mètres.
vec4 autoP(float i, vec2 p, float s) {
  vec2 q = p / s + 0.5;
  if (i < -0.5 || q.x <= 0.0 || q.x >= 1.0 || q.y <= 0.0 || q.y >= 1.0) return vec4(0.0);
  return textureLod(uPStk, vec2((i + q.x) / 5.0, q.y), max(0.0, log2(gPx * 256.0 / s)));
}
`;

const COULEUR = /* glsl */ `
{
#if P_DEUX == 1
  col = mix(col, uPC2, aaL(uPSep - y));
#elif P_DEUX == 2
  if (dessus || avant) col = mix(col, uPC2, aaL(uPSep - z));
#elif P_DEUX == 3
  col = mix(col, uPC2, aaL(y - uPSep));
#endif
#if P_LIV > 0
  float l1 = 0.0;
  float l2 = 0.0;
  vec2 q = cote ? vec2(z, y) : (dessus ? vec2(z, P.x) : vec2(P.x, y));
#if P_LIV == 1
  {
    float a = uPZ.y - z;
    float t = (cote ? y * 3.0 : P.x * 3.2) + 0.14 * sin(a * 4.5);
    float r = pH(vec3(floor(t), 3.0, 7.0));
    float dent = pow(max(0.0, 1.0 - abs(fract(t) - 0.5) * 2.0), 1.6);
    float d = a - (0.85 + (0.6 + 1.3 * r) * dent);
    float d2 = a - (0.5 + (0.35 + 0.7 * r) * dent);
    l1 = aaL(d / 2.5);
    l2 = aaL(d2 / 2.0);
  }
#elif P_LIV == 2
  {
    float lim = z + 0.55 * y - 0.35;
    l1 = aaL(lim) * damierL(q, 0.19);
    l2 = aaL(abs(lim - 0.11) - 0.055);
  }
#elif P_LIV == 3
  {
    float g = z + 0.3 * y;
    l1 = 1.0 - smoothstep(-0.9, 1.3, g);
    l2 = 1.0 - smoothstep(-1.9, -0.3, g);
  }
#elif P_LIV == 4
  {
    if (!cote) {
      l1 = aaL(abs(ax - 0.25) - 0.16);
      l2 = aaL(abs(ax - 0.49) - 0.035);
    } else {
      float s = z + (y - 0.55) * 1.1;
      l1 = aaL(abs(s + 0.55) - 0.2);
      l2 = max(aaL(abs(s + 0.2) - 0.065), aaL(abs(s + 0.88) - 0.04));
    }
  }
#elif P_LIV == 5
  {
    float n = pN(P * 3.1) * 0.65 + pN(P * 7.3) * 0.35;
    float m = pN(P * 3.7 + 19.0) * 0.65 + pN(P * 8.1 + 5.0) * 0.35;
    float w = gPx * 6.0 + 0.004;
    l1 = clamp((n - 0.54) / w, 0.0, 1.0);
    l2 = clamp((m - 0.6) / w, 0.0, 1.0);
  }
#elif P_LIV == 6
  {
    vec3 g = P / 0.42;
    vec3 i0 = floor(g - 0.5);
    float bruit = (pN(P * 17.0) - 0.5) * 0.11;
    for (int i = 0; i < 8; i++) {
      vec3 c = i0 + vec3(float(i - (i / 2) * 2), float((i / 2) - (i / 4) * 2), float(i / 4));
      vec3 o = c + vec3(pH(c), pH(c + 11.0), pH(c + 23.0));
      float d = (length(g - o) - (0.1 + 0.3 * pH(c + 37.0))) * 0.42 + bruit;
      if (pH(c + 51.0) > 0.5) l1 = max(l1, aaL(d));
      else l2 = max(l2, aaL(d));
    }
  }
#elif P_LIV == 7
  {
    float s = z * 3.4 + (pN(P * vec3(2.2, 5.0, 2.2)) - 0.5) * 1.4 + sin(y * 9.0) * 0.14;
    float ep = cote ? mix(0.03, 0.27, smoothstep(0.3, 0.95, y)) : mix(0.24, 0.06, smoothstep(0.15, 0.8, ax));
    float d = (abs(fract(s) - 0.5) - ep) / 3.4;
    l1 = aaL(d);
    l2 = aaL(abs(d - 0.016) - 0.009);
  }
#elif P_LIV == 8
  {
    vec2 g = q / 0.16;
    vec2 id = floor(g);
    vec2 f = fract(g) - 0.5;
    float r = pH(vec3(id, 1.0));
    float d = r < 0.35 ? abs(f.y) : (r < 0.7 ? abs(f.x) : min(max(abs(f.y), -f.x), max(abs(f.x), -f.y)));
    if (pH(vec3(id, 5.0)) > 0.6) d = min(d, abs(length(f) - 0.2));
    l1 = aaL(d * 0.16 - 0.009) * step(0.12, pH(vec3(id, 9.0)));
    gPEmi = l1;
  }
#elif P_LIV == 9
  {
    vec2 g = q / 0.095;
    vec2 id = floor(g);
    vec2 f = abs(fract(g) - 0.5);
    float dens = 1.0 - smoothstep(-1.9, 1.3, z);
    float fondu = clamp((gPx - 0.02) / 0.04, 0.0, 1.0);
    float bord = aaL((max(f.x, f.y) - 0.46) * 0.095);
    l1 = mix(step(pH(vec3(id, 2.0)), dens * 0.75) * bord, dens * 0.65, fondu);
    l2 = mix(step(pH(vec3(id, 8.0)), dens * 0.35) * bord, dens * 0.3, fondu);
  }
#elif P_LIV == 10
  {
    float w = sin(z * 4.4) * 0.08;
    if (cote) {
      l1 = aaL(y + w - 0.5);
      l2 = aaL(abs(y + w - 0.64) - 0.045);
    } else {
      l1 = aaL(abs(ax + w - 0.22) - 0.11);
      l2 = aaL(abs(ax + w - 0.47) - 0.04);
    }
  }
#elif P_LIV == 11
  {
    float t = cote ? y : ax + 0.28;
    float axe = 0.45 + 0.19 * pT(z * 1.35) + 0.07 * pT(z * 4.1 + 0.3);
    float d = abs(t - axe) - (0.018 + 0.07 * smoothstep(-2.1, 1.7, z));
    l1 = aaL(d);
    l2 = aaL(abs(d - 0.028) - 0.01);
  }
#elif P_LIV == 12
  {
    float t = cote ? y : P.x;
    float rang = floor(t / 0.08);
    float r = pH(vec3(rang, cote ? 1.0 : 2.0, 4.0));
    float debut = mix(2.0, -0.2, r);
    float fuite = clamp((debut - z) / (1.1 + 2.4 * pH(vec3(rang, 9.0, 4.0))), 0.0, 1.0);
    float d = max(abs((fract(t / 0.08) - 0.5) * 0.08) - 0.031 * (1.0 - fuite), z - debut);
    if (pH(vec3(rang, 17.0, 4.0)) > 0.45) l1 = aaL(d);
    else l2 = aaL(d);
  }
#endif
  col = mix(col, uPT1, l1);
  col = mix(col, uPT2, l2);
  m1 = 0.0;
  m2 = 0.0;
  gPLiv = max(l1, l2);
#endif
#if P_NZ == 1
  if (cote) { mp = 0.0; mo = 0.0; md = 0.0; }
#endif
#ifdef P_STK
  stk = vec4(0.0);
#endif
}
`;

const DECOR = /* glsl */ `
{
#ifdef P_LIS
  if (cote) col = mix(col, uPLis, aaL(abs(y - uPCeint) - 0.013));
#endif
  float hc = P.x > 0.0 ? uPortiere.x - z : z - uPortiere.x;
  vec2 pPorte = vec2(hc, y - uPPorte);
#ifdef P_STK
  {
    float nl = uNum.w * uPNumH * 0.58;
    vec4 s = vec4(0.0);
    float s0 = uPStS.x;
    if (cote) {
      float ecart = max(lp, P_NZ == 1 ? nl : 0.0) * 0.5 + s0 * 0.55;
      s = autoP(uPSt.x, pPorte - vec2(-ecart, 0.0), s0);
    }
    if (arriere) {
      float ha = uArriere.y;
      float la = max(ha * 0.9, ha * (0.35 + 0.42 * uNum.w));
      s = autoP(uPSt.y, vec2(-P.x - (la * 0.5 + uPStS.y * 0.55), y - uArriere.x), uPStS.y);
    }
    if (dessus && pZone(P, uPCap)) s = autoP(uPSt.z, vec2(-P.x, z - uPCap.x - (P_NZ == 2 ? uPNumH * 0.5 + uPStS.z * 0.55 : 0.0)), uPStS.z);
    if (dessus && pZone(P, uPToit)) s = autoP(uPSt.w, vec2(-P.x, z - uPToit.x - (P_NZ == 3 ? uPNumH * 0.5 + uPStS.w * 0.55 : 0.0)), uPStS.w);
    if (dessus && pZone(P, uPAil)) s = autoP(uPStA, vec2(-P.x - (P_NZ == 4 ? nl * 0.5 + uPStSA * 0.55 : 0.0), z - uPAil.x), uPStSA);
    col = mix(col, s.rgb, s.a);
    gPLiv = max(gPLiv, s.a);
  }
#endif
#if P_NZ > 0
  {
    vec2 c = vec2(0.0);
#if P_NZ == 1
    if (cote) c = chiffresP(pPorte, uPNumH);
#elif P_NZ == 2
    if (dessus && pZone(P, uPCap)) c = chiffresP(vec2(-P.x, z - uPCap.x), uPNumH);
#elif P_NZ == 3
    if (dessus && pZone(P, uPToit)) c = chiffresP(vec2(-P.x, z - uPToit.x), uPNumH);
#else
    if (dessus && pZone(P, uPAil)) c = chiffresP(vec2(-P.x, z - uPAil.x), uPNumH);
#endif
    col = mix(col, uPNumB, c.y);
    col = mix(col, uPNumF, c.x);
    gPLiv = max(gPLiv, c.x);
  }
#endif
}
`;

const MATIERE = /* glsl */ `
#if defined(USE_LIVREE) && P_FIN > 0
if (vLivree > 0.5 && vLivree < 1.5) { roughnessFactor = uPFin.x; metalnessFactor = uPFin.y; }
#endif
`;

const VERNIS = /* glsl */ `
#if defined(USE_LIVREE) && defined(USE_CLEARCOAT) && P_FIN > 0
if (vLivree > 0.5 && vLivree < 1.5) material.clearcoat *= uPFin.z;
#endif
`;

const EMISSION = /* glsl */ `
#ifdef USE_LIVREE
if (vLivree > 0.5 && vLivree < 1.5) {
  float fv = 1.0 - abs(dot(normal, normalize(vViewPosition)));
#if P_FIN == 2
  float grain = pH(floor(vOP * 170.0));
  diffuseColor.rgb *= 1.0 + (grain - 0.5) * 0.7 * clamp(1.0 - gPx * 170.0, 0.0, 1.0);
#elif P_FIN == 3
  diffuseColor.rgb = mix(diffuseColor.rgb, uPNacre, clamp(fv * fv * 1.1, 0.0, 0.6));
#elif P_FIN == 4
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.9), fv * 0.3);
#endif
  totalEmissiveRadiance += diffuseColor.rgb * gPLiv * uNuit * 0.35 + uPT1 * gPEmi * 0.6;
#ifdef P_LIS
  totalEmissiveRadiance += uPLis * pow(fv, 6.0) * (0.25 + 0.55 * uNuit); // les bords seulement : un toit vu de biais garde sa couleur
#endif
}
#endif
`;

const zone = (z: Zone) => new Vector4(...(z ?? [0, 99, 0, 0]));

/** L'extension pour ces réglages (uniformes neufs à chaque voiture). */
/**
 * Les points de greffe, **tous sur du code** : un commentaire repère disparaît à la construction (`outils/glsl.ts`). `[ancre, texte ajouté, avant l'ancre]` ; les deux derniers ne
 * comptent que pour les matériaux PBR. `test/persoGreffe.test.ts` vérifie que chaque ancre est présente, une seule fois, dans le nuanceur composé puis resserré.
 */
export const GREFFES: readonly (readonly [string, string, boolean?])[] = [
  ["void main() {", `#ifdef USE_LIVREE\n${PARS}\n#endif\n`, true],
  ["vec3 col = uCaisse;", COULEUR],
  ["col = mix(col, stk.rgb, stk.a);", DECOR],
  ["#include <emissivemap_fragment>", EMISSION],
  ["metalnessFactor = vPbr.y;", MATIERE],
  ["material.clearcoat *= vPbr.z;\n#endif", VERNIS],
];

const greffer = (f: string): string => GREFFES.reduce((t, [ancre, ajout, avant]) => t.replace(ancre, () => (avant ? `${ajout}${ancre}` : `${ancre}\n${ajout}`)), f);

export function extensionLivree(r: ReglagesNuanceur): ExtensionLivree {
  const a = r.autocollants;
  const defines: Record<string, string> = {
    P_FIN: String(r.finition),
    P_DEUX: String(r.deuxTons),
    P_LIV: String(r.livree),
    P_NZ: String(r.zoneNumero),
    P_NF: String(r.police),
    ...(a ? { P_STK: "" } : {}),
    ...(r.lisere === null ? {} : { P_LIS: "" }),
  };
  const nacre = new Color(r.nacre);
  const hsl = nacre.getHSL({ h: 0, s: 0, l: 0 });
  nacre.setHSL((hsl.h + 0.13) % 1, Math.max(0.55, hsl.s), Math.min(0.72, hsl.l + 0.3)); // une teinte voisine et plus claire : la peinture reste la sienne
  const c = (hex: number) => new Color(hex);
  return {
    cle: `p${r.finition}${r.deuxTons}-${r.livree}-${r.zoneNumero}${r.police}${a ? "s" : ""}${r.lisere === null ? "" : "l"}`,
    defines,
    uniforms: {
      uPC2: { value: c(r.seconde) },
      uPT1: { value: c(r.teintes[0]) },
      uPT2: { value: c(r.teintes[1]) },
      uPNumF: { value: c(r.numero[0]) },
      uPNumB: { value: c(r.numero[1]) },
      uPLis: { value: c(r.lisere ?? 0) },
      uPNacre: { value: nacre },
      uPFin: { value: new Vector3(...r.fini) },
      uPSep: { value: r.separation },
      uPPorte: { value: r.porte },
      uPNumH: { value: r.hauteurNumero },
      uPCeint: { value: r.ceinture },
      uPZ: { value: new Vector2(...r.longueur) },
      uPCap: { value: zone(r.zones.capot) },
      uPToit: { value: zone(r.zones.toit) },
      uPAil: { value: zone(r.zones.aileron) },
      uPAtlas: { value: r.police ? atlasPolices() : atlasChiffres() },
      uPSt: { value: new Vector4(a?.rangs[0] ?? -1, a?.rangs[1] ?? -1, a?.rangs[2] ?? -1, a?.rangs[3] ?? -1) },
      uPStA: { value: a?.rangs[4] ?? -1 },
      uPStS: { value: new Vector4(a?.tailles[0] ?? 1, a?.tailles[1] ?? 1, a?.tailles[2] ?? 1, a?.tailles[3] ?? 1) },
      uPStSA: { value: a?.tailles[4] ?? 1 },
      uPStk: { value: a?.bande ?? null },
    },
    greffer,
    liberer: () => r.autocollants?.bande.dispose(),
  };
}
