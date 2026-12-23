import { BufferAttribute, BufferGeometry, Color, DoubleSide, Mesh, MeshBasicMaterial, MeshLambertMaterial, type Scene } from "three";
export { boucleEn, cameraBoucle, orienterDansLaBoucle } from "./boucle";
import { AXLE_FRONT, AXLE_REAR, CELL, HALF_TRACK, type CarState, type Track } from "@cdj/sim";
import type { Telemetry } from "../telemetry";
import { DEMO_BASE, apiBase } from "../api";
import { ajouterTextes, fTemps, t } from "../i18n";
import { installerMurs, rubansDuCircuit } from "@cdj/sim/src/murs";
import type { Ruban, VoitureRuban } from "@cdj/sim/src/ruban";
import { call } from "@cdj/profile";
import { solLointain } from "../scene/sol";
import type { Palette } from "../trackMesh";

// Lot TM4 — **le rendu des murs** : tout ce qui est propre au ruban est ici, chargé à la demande (`import("./murs/rendu")`) par un circuit qui a des murs (`track.murs`) ; un circuit sans mur
// ne le télécharge jamais (budget `track.jsCss`). Il fait trois choses : brancher le moteur du ruban sur la course (`installer`), dessiner la route couchée (`poserMurs`) et vérifier la course auprès
// du serveur (`verifier`, scénario `?scenario=murs`). Règle : `docs/regles/web/murs-lot-tm4.md`.

/** Branche le moteur des murs sur la course : à appeler avant `createRace` d'un circuit à murs. */
export function installer(): void {
  installerMurs();
}

/** Hauteur du parapet (m) et épaisseur de la dalle (m). */
const PARAPET = 1.2;
const DALLE = 0.5;
/** Largeur du vibreur (m) de chaque bord. */
const VIBREUR = 0.9;
/** Un point de la table sur deux : un mètre de route par tranche. */
const SAUT = 2;

/** Les sommets du maillage d'une route : position et couleur, jamais deux quads au même endroit (la scène est à deux faces). */
class Soupe {
  readonly pos: number[] = [];
  readonly col: number[] = [];

  /** Un quad (a, b, c, d dans l'ordre du pourtour) d'une seule couleur. */
  quad(a: readonly number[], b: readonly number[], c: readonly number[], d: readonly number[], couleur: Color): void {
    for (const p of [a, b, c, a, c, d] as const) {
      this.pos.push(p[0]!, p[1]!, p[2]!);
      this.col.push(couleur.r, couleur.g, couleur.b);
    }
  }
}

/** Le point (m) du ruban à la table `i`, à `w` de l'axe (vers la gauche) et `h` au-dessus de la route (le long de la normale). */
function point(r: Ruban, i: number, w: number, h: number): [number, number, number] {
  const o = i * 12;
  const d = r.d;
  return [d[o]! + w * d[o + 6]! + h * d[o + 9]!, d[o + 1]! + w * d[o + 7]! + h * d[o + 10]!, d[o + 2]! + w * d[o + 8]! + h * d[o + 11]!];
}

/** La route couchée d'une section : le dessus (vibreurs, route, pointillés), les parapets, la dalle dessous. */
function dessinerRuban(r: Ruban, pal: Palette, s: Soupe, miniature: boolean, lueur: Soupe = s): void {
  const bleu = new Color(0x1257c4);
  const bleuClair = new Color(0x3f86e8);
  const demi = r.largeur / 2;
  const mur = [new Color(pal.wallA), new Color(pal.wallB)] as const;
  const route = [new Color(pal.road[0]), new Color(pal.road[1])] as const;
  const trait = new Color(pal.dash);
  const jupe = new Color(pal.skirt);
  const jupeClaire = new Color(pal.skirt).multiplyScalar(1.25);
  const n = Math.floor(r.n / SAUT);
  for (let k = 0; k < n; k++) {
    const i0 = k * SAUT;
    const i1 = i0 + SAUT;
    const m = k; // un mètre par tranche
    const v = mur[Math.floor(m / 2) % 2]!;
    // Dans une miniature, vue de dessus, la partie couchée se verrait par la tranche : route et dos de la dalle y sont bleus (comme au tracé 2D).
    const couche = miniature && r.d[i0 * 12 + 10]! < 0.75;
    const sol = couche ? bleu : route[Math.floor(m / 4) % 2]!;
    const dos = couche ? bleu : jupe;
    const chapeau = couche ? bleuClair : jupeClaire;
    const bande = (de: number, a: number, levee: number, c: Color, dans: Soupe = s) => dans.quad(point(r, i0, de, levee), point(r, i0, a, levee), point(r, i1, a, levee), point(r, i1, de, levee), c);
    // dessus : vibreurs alternés sur les bords, route, pointillés d'axe (au-dessus de la route d'un centimètre et demi : jamais au même endroit)
    bande(-demi, -demi + VIBREUR, 0.01, v, lueur);
    bande(demi - VIBREUR, demi, 0.01, v, lueur);
    bande(-demi + VIBREUR, demi - VIBREUR, 0, sol);
    if (Math.floor(m / 3) % 2 === 0) bande(-0.15, 0.15, 0.02, trait, lueur);
    // parapets : face intérieure, chapeau et face extérieure de chaque bord, le long de la normale
    for (const cote of [-1, 1] as const) {
      const bord = cote * demi;
      const dehors = cote * (demi + 0.35);
      s.quad(point(r, i0, bord, 0), point(r, i0, bord, PARAPET), point(r, i1, bord, PARAPET), point(r, i1, bord, 0), v); // face intérieure
      lueur.quad(point(r, i0, bord, PARAPET), point(r, i0, dehors, PARAPET), point(r, i1, dehors, PARAPET), point(r, i1, bord, PARAPET), chapeau); // chapeau
      s.quad(point(r, i0, dehors, PARAPET), point(r, i0, dehors, -DALLE), point(r, i1, dehors, -DALLE), point(r, i1, dehors, PARAPET), dos); // face extérieure
    }
    // dalle : le dessous
    s.quad(point(r, i0, -demi - 0.35, -DALLE), point(r, i0, demi + 0.35, -DALLE), point(r, i1, demi + 0.35, -DALLE), point(r, i1, -demi - 0.35, -DALLE), dos);
  }
}

/** La vitesse annoncée par le panneau d'un mur : 80 km/h, 50 en mph (le mur tient vers 21 à 23 m/s, soit 76 à 83 km/h). */
export const VITESSE_PANNEAU: Readonly<Record<"kmh" | "mph", number>> = { kmh: 80, mph: 50 };
/** Lot TCG11 : le panneau d'un looping (mesuré : 169 km/h plein gaz à l'entrée de la section, une plaque donne 238 km/h). */
export const VITESSE_LOOPING: Readonly<Record<"kmh" | "mph", number>> = { kmh: 180, mph: 115 };

/** Écart (m) entre deux piliers sous la route couchée. */
const PAS_PILIER = 16;

/** Un pilier carré de `bas` à `haut`, centré sur (x, z). */
function pilier(s: Soupe, x: number, z: number, bas: number, haut: number, demi: number, c: Color): void {
  const coins: [number, number][] = [[x - demi, z - demi], [x + demi, z - demi], [x + demi, z + demi], [x - demi, z + demi]];
  for (let i = 0; i < 4; i++) {
    const [ax, az] = coins[i]!;
    const [bx, bz] = coins[(i + 1) % 4]!;
    s.quad([ax, bas, az], [bx, bas, bz], [bx, haut, bz], [ax, haut, az], c);
  }
}

/** Les piliers d'une section : sous le bord le plus bas de la route, jusqu'au sol lointain (rien ne flotte). */
function dessinerPiliers(r: Ruban, sol: number, c: Color, s: Soupe, plafond?: number): void {
  const demi = r.largeur / 2;
  const n = Math.floor(r.n / SAUT);
  for (let k = PAS_PILIER / 2; k < n; k += PAS_PILIER) {
    const bords = [point(r, k * SAUT, -demi, -DALLE), point(r, k * SAUT, demi, -DALLE)];
    const bas = bords[0]![1] <= bords[1]![1] ? bords[0]! : bords[1]!;
    // Lot TCG11 : sous un looping, des piliers seulement sous la route à plat (ceux de la boucle traverseraient la route d'en bas).
    if (plafond !== undefined && (bas[1] > plafond || r.d[k * SAUT * 12 + 10]! < 0.9)) continue;
    pilier(s, bas[0], bas[2], sol, bas[1], 0.6, c);
  }
}

/** Les sept segments d'un chiffre (haut, haut droit, bas droit, bas, bas gauche, haut gauche, milieu) : [x0, y0, x1, y1] dans une case de 1 × 2. */
const SEGMENTS: readonly (readonly [number, number, number, number])[] = [[0, 1.75, 1, 2], [0.75, 1, 1, 2], [0.75, 0, 1, 1], [0, 0, 1, 0.25], [0, 0, 0.25, 1], [0, 1, 0.25, 2], [0, 0.875, 1, 1.125]];
const CHIFFRES: Readonly<Record<string, string>> = { "0": "1111110", "1": "0110000", "5": "1011011", "8": "1111111" };

/**
 * Le panneau d'un mur, un peu avant son entrée, du côté du mur : un disque bleu de **vitesse minimale** (le code de la route), sous un chevron qui monte. Son poteau part du sol lointain.
 * Tout est en géométrie (ni texture ni texte) et non éclairé : il se lit la nuit.
 */
function dessinerPanneau(r: Ruban, cote: number, vitesse: number, sol: number, s: Soupe, boucle = false): void {
  const d = r.d;
  const [fx, fz, lx, lz] = [d[3]!, d[5]!, d[6]!, d[8]!];
  const ecart = cote * (r.largeur / 2 + 1.8);
  const x = d[0]! - 1.5 * CELL * fx + ecart * lx;
  const z = d[2]! - 1.5 * CELL * fz + ecart * lz;
  const y = d[1]! + 3.6;
  // Repère du panneau vu par le conducteur : u vers sa droite, v vers le haut, w vers lui.
  const pt = (u: number, v: number, w: number): [number, number, number] => [x - u * lx - w * fx, y + v, z - u * lz - w * fz];
  const disque = (rayon: number, w: number, c: Color) => {
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI) / 12;
      const b = ((i + 1) * Math.PI) / 12;
      s.quad(pt(0, 0, w), pt(rayon * Math.cos(a), rayon * Math.sin(a), w), pt(rayon * Math.cos(b), rayon * Math.sin(b), w), pt(0, 0, w), c);
    }
  };
  const blanc = new Color(0xffffff);
  pilier(s, x + 0.2 * fx, z + 0.2 * fz, sol, y - 1.2, 0.09, new Color(0x4a4f5c));
  disque(1.45, 0, blanc);
  disque(1.28, 0.02, new Color(0x1257c4));
  const texte = String(vitesse);
  const lettre = 0.62;
  const large = texte.length * lettre + (texte.length - 1) * 0.16;
  [...texte].forEach((ch, i) => {
    const u0 = -large / 2 + i * (lettre + 0.16);
    SEGMENTS.forEach(([a, b, c, e], j) => {
      if (CHIFFRES[ch]?.[j] !== "1") return;
      s.quad(pt(u0 + a * lettre, (b - 1) * lettre, 0.04), pt(u0 + c * lettre, (b - 1) * lettre, 0.04), pt(u0 + c * lettre, (e - 1) * lettre, 0.04), pt(u0 + a * lettre, (e - 1) * lettre, 0.04), blanc);
    });
  });
  // La plaque du mur, au-dessus : une route qui se relève.
  const jaune = new Color(0xffc21f);
  const encre = new Color(0x161a22);
  s.quad(pt(-1.45, 1.6, 0), pt(1.45, 1.6, 0), pt(1.45, 3.2, 0), pt(-1.45, 3.2, 0), jaune);
  // Un mur : la route qui se relève ; un looping : la route qui fait la boucle.
  const rondeur = (i: number): [number, number] => [0.62 * Math.sin((i * Math.PI) / 6), 2.48 - 0.55 * Math.cos((i * Math.PI) / 6)];
  const trace: readonly (readonly [number, number])[] = boucle
    ? [[-1.2, 1.93], ...Array.from({ length: 13 }, (_, i) => rondeur(i)), [1.2, 1.93]]
    : [[-1.1, 1.95], [-0.2, 1.95], [0.35, 2.15], [0.7, 2.55], [0.8, 3]];
  for (let i = 0; i + 1 < trace.length; i++) {
    const [a, b] = [trace[i]!, trace[i + 1]!];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [nu, nv] = [(-(b[1] - a[1]) / long) * 0.14, ((b[0] - a[0]) / long) * 0.14];
    const vers = cote > 0 ? -1 : 1; // le mur à gauche : la route monte vers la gauche du conducteur
    s.quad(pt(vers * (a[0] - nu), a[1] - nv, 0.02), pt(vers * (b[0] - nu), b[1] - nv, 0.02), pt(vers * (b[0] + nu), b[1] + nv, 0.02), pt(vers * (a[0] + nu), a[1] + nv, 0.02), encre);
  }
}

function maillage(scene: Scene, nom: string, s: Soupe, materiau: MeshLambertMaterial | MeshBasicMaterial): Mesh {
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(s.pos), 3));
  g.setAttribute("color", new BufferAttribute(new Float32Array(s.col), 3));
  g.computeVertexNormals();
  const m = new Mesh(g, materiau);
  m.name = nom;
  m.frustumCulled = false;
  scene.add(m);
  return m;
}

/**
 * Pose la route couchée de chaque section de mur du circuit dans la scène, avec ses piliers et, si `unite` est donnée, son panneau (un seul maillage de chaque sorte, couleurs par sommet, aucune
 * texture) ; la scène les libère avec elle (`dispose`). `miniature` : la partie couchée en bleu. Rend la route.
 */
export function poserMurs(scene: Scene, track: Track, pal: Palette, unite?: "kmh" | "mph", miniature = false): Mesh | null {
  if (!track.murs) return null;
  const route = new Soupe();
  const panneaux = new Soupe();
  const piliers = new Soupe();
  // Lot TCG11 : les bordures et les pointillés d'un looping ne sont pas éclairés (au haut de la boucle, la route regarde vers le bas : à la Nuit, on ne la voyait pas).
  const lueur = new Soupe();
  const sol = solLointain(track);
  const jupe = new Color(pal.skirt);
  rubansDuCircuit(track).forEach((r, i) => {
    const m = track.murs![i]!;
    dessinerRuban(r, pal, route, miniature, m.boucle !== undefined ? lueur : route);
    dessinerPiliers(r, sol, jupe, piliers, m.boucle !== undefined ? m.y + 1 : undefined);
    // Un virage-mur : le panneau du côté intérieur du virage (le panneau du virage est à l'extérieur) ; un mur droit : du côté du mur.
    const cote = m.virage !== 0 ? Math.sign(m.virage) : (track.blocks[m.de]!.mur?.cote ?? 1);
    if (unite) dessinerPanneau(r, cote, (m.boucle !== undefined ? VITESSE_LOOPING : VITESSE_PANNEAU)[unite], sol, panneaux, m.boucle !== undefined);
  });
  maillage(scene, "piliers-murs", piliers, new MeshLambertMaterial({ vertexColors: true, side: DoubleSide }));
  if (unite) maillage(scene, "panneaux-murs", panneaux, new MeshBasicMaterial({ vertexColors: true, side: DoubleSide }));
  if (lueur.pos.length) maillage(scene, "lueur-boucles", lueur, new MeshBasicMaterial({ vertexColors: true, side: DoubleSide }));
  return maillage(scene, "murs", route, new MeshLambertMaterial({ vertexColors: true, side: DoubleSide }));
}

/** La réponse du serveur à l'essai des murs (`POST /api/essai-murs`). */
export interface VerificationMurs {
  accepted: true;
  ms: number;
  splits: number[];
  respawns: number;
}

const TEXTES_FR = {
  "course.murs.verification": "Vérification par le serveur…",
  "course.murs.acceptee": "Temps accepté par le serveur : {temps} (rejoué sur le circuit des murs, non classé).",
  "course.murs.refusee": "Temps refusé par le serveur ({code}).",
  "course.murs.horsLigne": "Pas de serveur : le temps n'a pas pu être vérifié (circuit d'essai, non classé).",
};
const TEXTES_EN: Record<keyof typeof TEXTES_FR, string> = {
  "course.murs.verification": "Checking with the server…",
  "course.murs.acceptee": "Time accepted by the server: {temps} (replayed on the walls track, not ranked).",
  "course.murs.refusee": "Time refused by the server ({code}).",
  "course.murs.horsLigne": "No server: the time could not be checked (test track, not ranked).",
};

/**
 * Envoie la course au serveur, qui la rejoue sur le circuit d'essai des murs et rend le temps recalculé ; rien n'est enregistré ni classé. Le résultat se pose en `textContent` dans `boite`.
 * Ne lève jamais.
 */
export function verifierArrivee(boite: HTMLElement, replay: string | null): void {
  ajouterTextes({ fr: TEXTES_FR, en: TEXTES_EN }); // les textes de l'essai : avec lui, jamais au premier écran
  const ligne = Object.assign(document.createElement("div"), { className: "status" });
  boite.append(ligne);
  const base = apiBase();
  if (replay === null || base === null || base === DEMO_BASE) {
    ligne.textContent = t("course.murs.horsLigne");
    return;
  }
  ligne.textContent = t("course.murs.verification");
  void call<VerificationMurs>(base, "POST", "/api/essai-murs", { replay }, 20_000).then((r) => {
    ligne.textContent = r.ok ? t("course.murs.acceptee", { temps: fTemps(r.data.ms) }) : t("course.murs.refusee", { code: r.code });
  });
}

/**
 * La télémétrie d'une voiture sur un mur : le champ de hauteurs ne voit pas le mur (un vide), donc `readTelemetry` n'y trouve ni sol ni normale. Les roues sont posées dans le plan
 * de la voiture couchée (sa normale, son cap projeté dans ce plan) : traces, fumée et néons suivent le mur. Lecture seule, rendu seul.
 */
export function telemetrie(car: CarState, tel: Telemetry, v: VoitureRuban): void {
  const { nx, ny, nz } = car;
  // L'avance réelle de la voiture (dans le plan du ruban) : `car.yaw` est le cap d'avant l'inclinaison, pas la direction du nez dans le monde.
  const n = Math.sqrt(v.fx * v.fx + v.fy * v.fy + v.fz * v.fz) || 1;
  const ax = v.fx / n;
  const ay = v.fy / n;
  const az = v.fz / n;
  const bx = ny * az - nz * ay;
  const by = nz * ax - nx * az;
  const bz = nx * ay - ny * ax;
  for (let i = 0; i < 4; i++) {
    const w = tel.wheels[i]!;
    const f = i < 2 ? AXLE_FRONT : -AXLE_REAR;
    const l = i % 2 === 0 ? HALF_TRACK : -HALF_TRACK;
    w.x = car.x + f * ax + l * bx;
    w.z = car.z + f * az + l * bz;
    w.ground = car.y + f * ay + l * by;
    w.surface = "road";
  }
  tel.surface = "road";
  tel.normal.x = nx;
  tel.normal.y = ny;
  tel.normal.z = nz;
  tel.tilt = Math.sqrt(Math.max(0, 1 - ny * ny));
  tel.onWall = tel.grounded && tel.tilt >= 0.5;
}
