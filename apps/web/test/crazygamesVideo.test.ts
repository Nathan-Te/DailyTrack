import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { REGISTRE_CAMPAGNE, campagneCircuit, decodeReplay } from "@cdj/sim";
import { fantomesDuCircuit } from "@cdj/sim/src/campagneFantomes";
import {
  MARGE_DEBUT,
  MARGE_FIN,
  PAS_PAR_IMAGE,
  choisirLesPassages,
  diamantValide,
  dureeTotale,
  images,
  meilleureFenetre,
  verifierMontage,
  type Candidat,
  type CircuitConnu,
  type Montage,
  type PasNote,
} from "../crazygames/video/choisir";

// Lot TCG8 (plateforme et Track) — les vidéos d'aperçu de CrazyGames : le choix des passages et la vérification du fichier de montage (`crazygames/track/video/montage.json`).
// Le rendu lui-même (Chromium, ffmpeg) est un outil hors CI : `npm run crazygames:video -- track`, workflow « Vidéos CrazyGames ».
const racine = join(import.meta.dirname, "../../..");

const memoire = new Map<string, Promise<Candidat & { connu: CircuitConnu }>>();
/** Le circuit, son Diamant et ce que la simulation en dit (refait une fois par fichier : le générateur coûte ≈ 1 s par circuit). */
const charger = (circuit: string): Promise<Candidat & { connu: CircuitConnu }> => memoire.get(circuit) ?? memoire.set(circuit, refaire(circuit)).get(circuit)!;
async function refaire(circuit: string): Promise<Candidat & { connu: CircuitConnu }> {
  const [c, n] = circuit.split("-").map(Number) as [number, number];
  const place = { coupe: c - 1, circuit: n - 1 };
  const circ = campagneCircuit(place)!;
  const f = (await fantomesDuCircuit(place))!;
  const replay = decodeReplay(f.replays.author);
  const { valide, pas } = diamantValide(circ.track, replay, circ.entree.medailles.author);
  return { circuit, theme: circ.theme, track: circ.track, replay, connu: { theme: circ.theme, pas, valide } };
}

describe("vidéos CrazyGames : le montage de Track (lot TCG8)", () => {
  const montage = JSON.parse(readFileSync(join(racine, "crazygames/track/video/montage.json"), "utf8")) as Montage;

  it("le montage du dépôt est valable : circuits de la campagne, un thème chacun, Diamant refait par la simulation, passages dans la course, 15 à 20 s", async () => {
    const connus = new Map<string, CircuitConnu>();
    for (const p of montage.passages) connus.set(p.circuit, (await charger(p.circuit)).connu);
    expect(verifierMontage(montage, connus)).toEqual([]);
    expect(dureeTotale(montage)).toBeGreaterThanOrEqual(15);
    expect(dureeTotale(montage)).toBeLessThanOrEqual(20);
    // Chaque passage montre le thème de sa coupe, et les cinq sont différents.
    for (const p of montage.passages) expect(REGISTRE_CAMPAGNE.coupes[Number.parseInt(p.circuit, 10) - 1]!.theme).toBe(p.theme);
    expect(new Set(montage.passages.map((p) => p.theme)).size).toBe(montage.passages.length);
  });

  it("refuse un circuit inconnu, un mauvais thème, un thème montré deux fois, un début impair, un passage hors de la course, un Diamant invalide et une durée hors des 15 à 20 s", () => {
    const connus = new Map<string, CircuitConnu>(montage.passages.map((p) => [p.circuit, { theme: p.theme, pas: 9000, valide: true }]));
    const avec = (i: number, p: Partial<Montage["passages"][number]>, m: Partial<Montage> = {}): Montage => ({
      ...montage,
      ...m,
      passages: montage.passages.map((x, j) => (j === i ? { ...x, ...p } : x)),
    });
    expect(verifierMontage(montage, connus)).toEqual([]);
    expect(verifierMontage(avec(0, { circuit: "9-9" }), connus).join()).toMatch(/pas un circuit de la campagne/);
    expect(verifierMontage(avec(0, { theme: "col" }), connus).join()).toMatch(/est du thème/);
    expect(verifierMontage(avec(1, { theme: montage.passages[0]!.theme, circuit: montage.passages[0]!.circuit }), connus).join()).toMatch(/déjà montré/);
    expect(verifierMontage(avec(0, { camera: "drone" }), connus).join()).toMatch(/caméra inconnue/);
    expect(verifierMontage(avec(0, { debut: 301 }), connus).join()).toMatch(/entier, pair/);
    expect(verifierMontage(avec(0, { debut: 8900 }), connus).join()).toMatch(/dépasse la fin/);
    expect(verifierMontage(montage, new Map([...connus].map(([k, v]) => [k, { ...v, valide: false }]))).join()).toMatch(/n'est pas une course valide/);
    expect(verifierMontage(avec(0, { duree: 6 }), connus).join()).toMatch(/durée totale/);
    expect(verifierMontage({ ...montage, passages: montage.passages.slice(0, 3) }, connus).join()).toMatch(/durée totale/);
  });

  it("18 s en tout pour le choix par défaut (couverture 0,7 s), et la meilleure fenêtre est celle qui note le plus, hors du départ et de l'arrivée", () => {
    expect(dureeTotale({ couverture: { fixe: 0.7, fondu: 0.3 }, transition: 0, passages: [3.5, 3.5, 3.5, 3.4, 3.4].map((duree, i) => ({ theme: String(i), circuit: "1-1", debut: 0, duree, camera: "arriere" })) })).toBe(18);
    const note = (n: number): PasNote => ({ note: n, saut: false, turbo: false, portique: false, derapage: false, vitesse: 0 });
    const longueur = images(3.5) * PAS_PAR_IMAGE;
    // Une bosse de notes au milieu, une plus forte dans le départ (jamais choisie) et une plus forte dans l'arrivée (jamais choisie non plus).
    const notes = Array.from({ length: MARGE_DEBUT + 4 * longueur + MARGE_FIN }, (_, i) => (i < MARGE_DEBUT || i >= MARGE_DEBUT + 4 * longueur ? 9 : i >= MARGE_DEBUT + longueur && i < MARGE_DEBUT + 2 * longueur ? 2 : 1)).map(note);
    expect(meilleureFenetre(notes, longueur)).toEqual({ debut: MARGE_DEBUT + longueur, note: 2 * longueur });
    expect(meilleureFenetre(notes.slice(0, MARGE_DEBUT + longueur), longueur)).toBeNull();
  });

  it("le choix automatique est déterministe, un passage par thème, d'une rediffusion de Diamant qui finit au seuil, sans départ ni arrivée", async () => {
    // Les cinq premiers thèmes de la campagne, un circuit chacun : assez pour le montage, sans refaire les 40 circuits (le choix complet est un outil : `--choisir`, ≈ 15 s).
    const candidats = await Promise.all(["1-5", "2-1", "4-2", "7-4", "8-2"].map(charger));
    for (const c of candidats) expect(c.connu.valide).toBe(true);
    const ordre = REGISTRE_CAMPAGNE.coupes.map((c) => c.theme as string);
    const choix = choisirLesPassages(candidats, ordre);
    expect(choisirLesPassages(candidats, ordre)).toEqual(choix);
    expect(choix.passages.map((p) => p.theme)).toEqual(candidats.map((c) => c.theme));
    for (const p of choix.passages) {
      const c = candidats.find((x) => x.circuit === p.circuit)!;
      expect(p.debut % 2).toBe(0);
      expect(p.debut).toBeGreaterThanOrEqual(MARGE_DEBUT);
      expect(p.debut + images(p.duree) * PAS_PAR_IMAGE).toBeLessThanOrEqual(c.connu.pas - MARGE_FIN);
    }
    expect(verifierMontage(choix, new Map(candidats.map((c) => [c.circuit, c.connu])))).toEqual([]);
    expect(dureeTotale(choix)).toBe(18);
  });

  it("le module de capture n'entre dans aucune construction publiée (Du Jour, recette, aperçus, zip CrazyGames) et la construction vidéo refuse la production", () => {
    for (const f of ["apps/web/vite.config.ts", "apps/web/vite.crazygames.config.ts", "apps/web/index.html"].filter((f) => existsSync(join(racine, f)))) {
      expect(readFileSync(join(racine, f), "utf8")).not.toMatch(/video\/capture|vite\.video/);
    }
    const src = join(racine, "apps/web/src");
    for (const f of readdirSync(src, { recursive: true, encoding: "utf8" }).filter((f) => /\.(ts|css|html)$/.test(f))) {
      expect(readFileSync(join(src, f), "utf8"), f).not.toMatch(/crazygames\/video|__capture/);
    }
    expect(readFileSync(join(racine, "apps/web/vite.video.config.ts"), "utf8")).toMatch(/VITE_PRODUCTION === "1"\) throw/);
  });
});
