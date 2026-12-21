import { describe, expect, it } from "vitest";
import { Box3, Scene } from "three";
import { createMursTrack, parseTrack, type PaletteName } from "@cdj/sim";
import { rubansDuCircuit } from "@cdj/sim/src/murs";
import { CAMERA_ROLL_FOLLOW, CAMERA_ROLL_FOLLOW_MUR, CarPose } from "../src/carPose";
import { poserMurs } from "../src/murs/rendu";
import { vueSansMurs } from "../src/scene/vueMurs";
import { PALETTE_DEFS } from "../src/trackMesh";
import { releverP1, verifier } from "./decorChecks";

// Lot TM4 — le rendu des murs : ce que la scène voit (les murs sont des vides), la route couchée dessinée d'après le ruban, la caméra, la pose du décor autour. Règle : docs/regles/web/murs-lot-tm4.md.

const track = createMursTrack();

describe("ce que la scène voit d'un circuit à murs", () => {
  it("les blocs de mur sont des vides, les autres ne changent pas ; la simulation garde les siens", () => {
    const vue = vueSansMurs(track);
    expect(vue).not.toBe(track);
    for (const b of track.blocks) {
      if (b.mur) {
        expect(vue.blocks[b.index]!.kind).toBe("gap");
        expect(track.blocks[b.index]!.kind).not.toBe("gap"); // le circuit de la simulation n'est pas touché
      } else expect(vue.blocks[b.index]).toBe(b);
    }
    for (const [cle, b] of vue.cells) expect(vue.blocks[b.index]).toBe(b);
    expect(vue.cells.size).toBe(track.cells.size);
  });

  it("un circuit sans mur est rendu tel quel (même objet : aucun circuit d'avant ne change)", () => {
    const t = parseTrack("s", "S/n@start S S L2 S S@finish");
    expect(vueSansMurs(t)).toBe(t);
  });
});

describe("la route couchée", () => {
  const rubans = rubansDuCircuit(track);

  it("un maillage par circuit, de sommets finis, qui monte à la hauteur de la route couchée et se libère avec la scène", () => {
    const scene = new Scene();
    const m = poserMurs(scene, track, PALETTE_DEFS.stade)!;
    expect(scene.children).toContain(m);
    const pos = m.geometry.getAttribute("position");
    expect(pos.count).toBeGreaterThan(1000);
    expect(pos.count % 3).toBe(0);
    for (let i = 0; i < pos.array.length; i++) expect(Number.isFinite(pos.array[i])).toBe(true);
    // Le mur droit à gauche : la route se couche jusqu'à 90°, son bord monte d'une demi-largeur au-dessus de l'axe (+ le parapet).
    m.geometry.computeBoundingBox();
    const boite = m.geometry.boundingBox as Box3;
    expect(boite.max.y).toBeGreaterThan(rubans[0]!.largeur / 2);
    // Le dessous de la dalle ne passe pas sous le vide de la simulation (l'écart avec le sol lointain reste).
    expect(boite.min.y).toBeGreaterThan(track.voidY);
    m.geometry.dispose();
  });

  it("un circuit sans mur ne dessine rien", () => {
    expect(poserMurs(new Scene(), parseTrack("s", "S/n@start S S@finish"), PALETTE_DEFS.stade)).toBeNull();
  });
});

describe("la caméra sur un mur", () => {
  it("suit moins le roulis qu'ailleurs : ≈ 51° au lieu de ≈ 56° quand la route est à la verticale", () => {
    const angle = (part?: number) => {
      const pose = new CarPose();
      pose.follow(1, 0, 0, 1, true, part); // la normale d'un mur : horizontale
      return (Math.atan2(pose.cameraUp.x, pose.cameraUp.y) * 180) / Math.PI;
    };
    expect(angle(CAMERA_ROLL_FOLLOW_MUR)).toBeCloseTo(50.7, 0);
    expect(angle()).toBeCloseTo((Math.atan2(CAMERA_ROLL_FOLLOW, 1 - CAMERA_ROLL_FOLLOW) * 180) / Math.PI, 5);
    expect(angle(CAMERA_ROLL_FOLLOW_MUR)).toBeLessThan(angle());
  });
});

describe("le décor autour des murs (règles de pose : rien dans le passage, rien qui flotte)", () => {
  const palettes: PaletteName[] = ["stade", "canyon", "nuit", "neige"];
  it.each(palettes)("%s : aucune faute de pose, et rien dans le volume de la route couchée", (palette) => {
    const vue = vueSansMurs(track);
    const poses = releverP1(vue, palette);
    expect(poses.length).toBeGreaterThan(50);
    const fautes = verifier({ jour: "murs", theme: "stade", palette, track: vue }, poses);
    expect(fautes.map((f) => `${f.regle}:${f.kind}:${f.detail}`)).toEqual([]);
    // Le volume de chaque route couchée (la largeur, le parapet, la dalle) ne contient aucun élément du décor.
    const marge = 0.5;
    for (const r of rubansDuCircuit(track)) {
      for (let i = 0; i <= r.n; i += 4) {
        const o = i * 12;
        for (const w of [-r.largeur / 2, 0, r.largeur / 2]) {
          for (const h of [-0.5, 0, 1.2]) {
            const x = r.d[o]! + w * r.d[o + 6]! + h * r.d[o + 9]!;
            const y = r.d[o + 1]! + w * r.d[o + 7]! + h * r.d[o + 10]!;
            const z = r.d[o + 2]! + w * r.d[o + 8]! + h * r.d[o + 11]!;
            const dedans = poses.filter((p) => p.x0 - marge <= x && x <= p.x1 + marge && p.y0 - marge <= y && y <= p.y1 + marge && p.z0 - marge <= z && z <= p.z1 + marge);
            expect(dedans.map((p) => p.kind)).toEqual([]);
          }
        }
      }
    }
  });
});
