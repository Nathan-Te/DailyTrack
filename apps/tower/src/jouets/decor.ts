import type { ThemeTower } from "@cdj/tower-sim";
import { CanvasTexture, Group, Mesh, MeshBasicMaterial, PlaneGeometry, RepeatWrapping, SRGBColorSpace } from "three";
import { NIVEAU_MER, Z } from "../profondeurs";
import { AMBIANCES, VOILE_MAX } from "./ambiances";
import type { ThemeJouet, Toile, Vie } from "./toile";

// Lots DA3 et DA7 — l'assembleur des six décors « jouets » : ciel, astre, nuages, deux plans en parallaxe, le sol ou l'eau derrière et devant les pièces qui tombent, et un signe de vie. Chaque thème est un module à
// la demande (`jouet<Thème>.ts`) : seul celui du jour est chargé. Chaque image est peinte UNE fois. Affichage seulement.

const MODULES: Record<ThemeTower, () => Promise<{ THEME: ThemeJouet }>> = {
  port: () => import("./jouetPort"),
  chantier: () => import("./jouetChantier"),
  canyon: () => import("./jouetCanyon"),
  banquise: () => import("./jouetBanquise"),
  jungle: () => import("./jouetJungle"),
  nuit: () => import("./jouetNuit"),
};

// La parallaxe de `decorLogique.ts`, recopiée : l'importer mettrait ce morceau des anciens décors dans le jeu (`tower.jeu`, `poids.spec.ts`).
const decalageParallaxe = (k: number, yBas: number, yRef: number): number => (1 - k) * (yBas - yRef);
/** La taille de référence des formes, en mètres. */
const U = 2;

function toile(l: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(l));
  c.height = Math.max(1, Math.round(h));
  return [c, c.getContext("2d")!];
}
function image(c: HTMLCanvasElement, l: number, h: number, z: number): Mesh {
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  const m = new Mesh(new PlaneGeometry(l, h), new MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
  m.position.z = z;
  return m;
}
/** Le premier rang de pixels qui porte quelque chose : le vide au-dessus d'un plan coûterait à chaque image. */
function premierRang(c: HTMLCanvasElement, g: CanvasRenderingContext2D): number {
  const d = g.getImageData(0, 0, c.width, c.height).data;
  for (let i = 3; i < d.length; i += 4) if (d[i]) return Math.floor(i / 4 / c.width);
  return 0;
}
/** Un plan du monde de `large` m, de `bas` à `haut`, `px` pixels par mètre ; le vide du haut est rogné. */
function plan(large: number, haut: number, bas: number, px: number, z: number, peindre: (t: Toile) => void): Mesh {
  const [c, g] = toile(large * px, (haut - bas) * px);
  const Y = (m: number): number => (haut - m) * px;
  peindre({ g, X: (m) => (m + large / 2) * px, Y, s: Y(NIVEAU_MER), u: U * px, l: c.width, h: c.height });
  const vide = premierRang(c, g);
  const [utile, gu] = toile(c.width, c.height - vide);
  gu.drawImage(c, 0, -vide);
  const sommet = haut - vide / px;
  const m = image(utile, large, sommet - bas, z);
  m.position.y = (sommet + bas) / 2;
  return m;
}
/** Un aplat ou un dégradé vertical, étiré sur tout l'écran. Opaque : ce qu'il cache n'est pas dessiné. `dessus` : ce qui y est peint en plus, une fois. */
function aplat(couleurs: readonly string[], z: number, dessus?: (g: CanvasRenderingContext2D, l: number, h: number) => void): Mesh {
  const [c, g] = dessus ? toile(960, 480) : toile(4, 256);
  const d = g.createLinearGradient(0, 0, 0, c.height);
  couleurs.forEach((q, i) => d.addColorStop(couleurs.length === 1 ? 0 : i / (couleurs.length - 1), q));
  g.fillStyle = d;
  g.fillRect(0, 0, c.width, c.height);
  dessus?.(g, c.width, c.height);
  const m = image(c, 1, 1, z);
  const mat = m.material as MeshBasicMaterial;
  mat.transparent = false;
  mat.depthWrite = true;
  return m;
}

export async function chargerDecorJouet(theme: ThemeTower) {
  const [{ THEME }, formes] = await Promise.all([MODULES[theme](), import("@cdj/visuels/jouets/decor")]);
  return monter(theme, THEME, formes);
}

function monter(theme: ThemeTower, d: ThemeJouet, formes: typeof import("@cdj/visuels/jouets/decor")) {
  const a = AMBIANCES[theme];
  const matiere = (m: Mesh): MeshBasicMaterial => m.material as MeshBasicMaterial;
  const racine = new Group();
  // Le ciel suit l'écran ; au-dessus, un voile qui le fait tourner avec l'altitude, et des étoiles tout en haut des grandes tours.
  const ciel = aplat(a.ciel, -9.9, d.ecran && ((g, l, h) => d.ecran!(g, l, h, U * 20)));
  const voile = aplat([a.haut], -9.85);
  matiere(voile).transparent = true;
  matiere(voile).depthWrite = false;
  const loin = plan(80, 9, -16, 24, -9.4, d.loin);
  const milieu = plan(64, 12, -8, 30, -8.9, d.milieu);
  // Le sol : la même image derrière les pièces qui tombent et devant elles (elles y disparaissent) ; dessous, un aplat.
  const fondSol = plan(64, NIVEAU_MER + 4, NIVEAU_MER - 5, 32, Z.mer, d.sol);
  const devantSol = new Mesh(fondSol.geometry, fondSol.material);
  devantSol.position.set(0, fondSol.position.y, Z.merAvant);
  const dessous = [Z.mer, Z.merAvant].map((z) => {
    const m = aplat([a.fond], z);
    m.scale.set(80, 25, 1);
    m.position.y = NIVEAU_MER - 5 - 12.5;
    return m;
  });
  const [boules, pinceau] = toile(300, 180);
  formes.nuage(pinceau, 138, 100, 62, a.nuage[0], a.nuage[1]);
  const nuages = [[-9, 9, 1.2], [11, 6, 1.4], [14, 17, 1], [-13, 24, 1.3], [6, 34, 0.9], [-5, 47, 1.2], [12, 61, 1], [-11, 78, 1.3], [4, 96, 1]].map(([x, y, k]) => {
    const m = image(boules, 6.2 * k!, 3.7 * k!, -9.2);
    m.position.x = x!;
    m.userData.h = y;
    return m;
  });
  const [semis, ge] = toile(1024, 1024);
  ge.fillStyle = "#FFF6E0";
  for (let i = 0; i < 90; i++) {
    ge.globalAlpha = 0.35 + ((i * 7) % 10) / 15;
    ge.beginPath();
    ge.arc((i * 397) % 1021, (i * 631) % 1013, 1.2 + (i % 3) * 0.8, 0, 2 * Math.PI);
    ge.fill();
  }
  const etoiles = image(semis, 46, 46, -9.8);
  let astre: Mesh | null = null;
  if (d.astre) {
    const [c, g] = toile(256, 256);
    formes.soleil(g, 128, 128, 72, d.astre.couleur);
    astre = image(c, (d.astre.r * 256) / 72, (d.astre.r * 256) / 72, -9.75);
  }
  const vivants = d.vie.map((v: Vie) => {
    const px = Math.min(64, 512 / Math.max(v.l, v.h));
    const [c, g] = toile(v.l * px, v.h * px);
    v.peindre(g, U * px, c.width, c.height);
    const m = image(c, v.l, v.h, v.plan === "sol" ? Z.merAvant + 0.05 : v.plan === "milieu" ? -8.85 : -5.7);
    if (v.bouger?.(0).defile !== undefined) (m.material as MeshBasicMaterial).map!.wrapT = RepeatWrapping;
    return { v, m };
  });
  racine.add(ciel, voile, etoiles, loin, milieu, fondSol, devantSol, ...dessous, ...nuages, ...vivants.map((x) => x.m));
  if (astre) racine.add(astre);
  const base = { loin: loin.position.y, milieu: milieu.position.y };
  return {
    /** La mer et le ciel d'avant sont cachés : ce décor les remplace. */
    remplaceLeFond: true,
    racine,
    poserPlateforme(): void {},
    maj(yBas: number, depart: number, t: number, reduit: boolean, W = 40, H = 20, leger = false): void {
      for (const m of [ciel, voile]) {
        m.position.y = yBas + H / 2;
        m.scale.set(W + 4, H + 2, 1);
      }
      matiere(voile).opacity = Math.max(0, Math.min(VOILE_MAX, (yBas - depart - 12) / 90));
      voile.visible = matiere(voile).opacity > 0;
      // L'image du ciel est deux fois plus large que haute : un écran plus étroit en montre le milieu, sans l'écraser.
      const large = Math.min(1, (W + 4) / (H + 2) / 2);
      matiere(ciel).map!.repeat.x = large;
      matiere(ciel).map!.offset.x = (1 - large) / 2;
      // Les étoiles : toujours la nuit ; ailleurs elles sortent au-dessus de 30 m.
      etoiles.position.y = yBas + H / 2;
      matiere(etoiles).opacity = theme === "nuit" ? 1 : Math.max(0, Math.min(1, (yBas - depart - 30) / 25));
      etoiles.visible = matiere(etoiles).opacity > 0;
      const dLoin = decalageParallaxe(0.2, yBas, depart);
      const dMilieu = decalageParallaxe(0.5, yBas, depart);
      loin.position.y = base.loin + dLoin;
      milieu.position.y = base.milieu + dMilieu;
      nuages.forEach((m, i) => {
        m.visible = !leger;
        m.position.y = (m.userData.h as number) + dMilieu;
        if (!reduit) m.position.x = ((((i * 9.7 + t * (0.12 + (i % 3) * 0.05)) % 44) + 44) % 44) - 22;
      });
      if (astre) astre.position.set((d.astre!.x * W) / 2, yBas + Math.min(H - 3, d.astre!.y), astre.position.z);
      for (const { v, m } of vivants) {
        const b = reduit ? undefined : v.bouger?.(t);
        const x = v.plan === "ecran" ? v.x * (W / 2 - v.l / 2) : v.x;
        const y = v.plan === "ecran" ? yBas + H - v.y : NIVEAU_MER + v.y + (v.plan === "milieu" ? dMilieu : 0);
        m.position.set(x + (b?.dx ?? 0), y + (b?.dy ?? 0), m.position.z);
        m.rotation.z = b?.angle ?? 0;
        if (b?.defile !== undefined) matiere(m).map!.offset.y = b.defile % 1;
      }
    },
    dispose(): void {
      racine.traverse((o) => {
        const m = o as Mesh;
        m.geometry?.dispose();
        const mat = m.material as MeshBasicMaterial | undefined;
        mat?.map?.dispose();
        mat?.dispose();
      });
      racine.removeFromParent();
    },
  };
}
export type DecorJouet = ReturnType<typeof monter>;
