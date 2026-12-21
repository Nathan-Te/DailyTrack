import { BufferAttribute, BufferGeometry, Color, DoubleSide, Mesh, MeshLambertMaterial, type Scene } from "three";
import { AXLE_FRONT, AXLE_REAR, HALF_TRACK, type CarState, type Track } from "@cdj/sim";
import type { Telemetry } from "../telemetry";
import { DEMO_BASE, apiBase } from "../api";
import { ajouterTextes, fTemps, t } from "../i18n";
import { installerMurs, rubansDuCircuit } from "@cdj/sim/src/murs";
import type { Ruban, VoitureRuban } from "@cdj/sim/src/ruban";
import { call } from "@cdj/profile";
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
function dessinerRuban(r: Ruban, pal: Palette, s: Soupe): void {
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
    const sol = route[Math.floor(m / 4) % 2]!;
    const bande = (de: number, a: number, levee: number, c: Color) => s.quad(point(r, i0, de, levee), point(r, i0, a, levee), point(r, i1, a, levee), point(r, i1, de, levee), c);
    // dessus : vibreurs alternés sur les bords, route, pointillés d'axe (au-dessus de la route d'un centimètre et demi : jamais au même endroit)
    bande(-demi, -demi + VIBREUR, 0.01, v);
    bande(demi - VIBREUR, demi, 0.01, v);
    bande(-demi + VIBREUR, demi - VIBREUR, 0, sol);
    if (Math.floor(m / 3) % 2 === 0) bande(-0.15, 0.15, 0.02, trait);
    // parapets : face intérieure, chapeau et face extérieure de chaque bord, le long de la normale
    for (const cote of [-1, 1] as const) {
      const bord = cote * demi;
      const dehors = cote * (demi + 0.35);
      s.quad(point(r, i0, bord, 0), point(r, i0, bord, PARAPET), point(r, i1, bord, PARAPET), point(r, i1, bord, 0), v); // face intérieure
      s.quad(point(r, i0, bord, PARAPET), point(r, i0, dehors, PARAPET), point(r, i1, dehors, PARAPET), point(r, i1, bord, PARAPET), jupeClaire); // chapeau
      s.quad(point(r, i0, dehors, PARAPET), point(r, i0, dehors, -DALLE), point(r, i1, dehors, -DALLE), point(r, i1, dehors, PARAPET), jupe); // face extérieure
    }
    // dalle : le dessous
    s.quad(point(r, i0, -demi - 0.35, -DALLE), point(r, i0, demi + 0.35, -DALLE), point(r, i1, demi + 0.35, -DALLE), point(r, i1, -demi - 0.35, -DALLE), jupe);
  }
}

/** Pose la route couchée de chaque section de mur du circuit dans la scène (un seul maillage, couleurs par sommet, aucune texture) ; la scène le libère avec elle (`dispose`). */
export function poserMurs(scene: Scene, track: Track, pal: Palette): Mesh | null {
  if (!track.murs) return null;
  const soupe = new Soupe();
  for (const r of rubansDuCircuit(track)) dessinerRuban(r, pal, soupe);
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(soupe.pos), 3));
  g.setAttribute("color", new BufferAttribute(new Float32Array(soupe.col), 3));
  g.computeVertexNormals();
  const maillage = new Mesh(g, new MeshLambertMaterial({ vertexColors: true, side: DoubleSide }));
  maillage.name = "murs";
  maillage.frustumCulled = false;
  scene.add(maillage);
  return maillage;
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
