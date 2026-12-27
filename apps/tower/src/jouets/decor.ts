import type { ThemeTower } from "@cdj/tower-sim";
import { colline, degrade, nuage, phare } from "@cdj/visuels/jouets/decor";
import { CanvasTexture, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from "three";
import { NIVEAU_MER, Z } from "../profondeurs";

// Lot DA3 — les décors « jouets » du PORT et de la NUIT : un ciel en dégradé, des collines rondes, des nuages, un phare et la mer. Peu d'éléments, en plans, toujours en retrait des blocs. Chaque plan est peint UNE
// fois dans un canevas puis posé sur un rectangle. Les autres thèmes gardent leur décor (`decors.ts`). Affichage seulement.

// La parallaxe de `decorLogique.ts`, recopiée : l'importer mettrait ce morceau des anciens décors dans le jeu (`tower.jeu`, `poids.spec.ts`).
const decalageParallaxe = (k: number, yBas: number, yRef: number): number => (1 - k) * (yBas - yRef);

export const AMBIANCES = {
  port: {
    ciel: ["#46ABF7", "#C4EBFA"], haut: "#1E5FB8", horizon: "#5FA9CC", mer: ["#4C93B8", "#2F6F96"], loin: ["#A6DCD2", "#9AD6CF"], milieu: ["#93DDB6", "#78BF9C"], pres: ["#A2EC90", "#86CE86"], nuage: ["#FFFFFF", "#CFE3F5"], nuit: false,
  },
  nuit: {
    ciel: ["#131F45", "#3A4F86"], haut: "#05081C", horizon: "#22386A", mer: ["#1B2F5C", "#0D1834"], loin: ["#34508A", "#2C4579"], milieu: ["#2A4274", "#223763"], pres: ["#24395F", "#1B2C4C"], nuage: ["#5A6FA8", "#384A7A"], nuit: true,
  },
} as const;

/** Les plans : 80 m de large, 24 px par mètre ; `bas` : l'ordonnée (monde) du bas du canevas. */
const LARGE = 80;
const PX = 24;

function plan(haut: number, bas: number, z: number, peindre: (g: CanvasRenderingContext2D, X: (m: number) => number, Y: (m: number) => number) => void): Mesh {
  const c = document.createElement("canvas");
  c.width = LARGE * PX;
  c.height = Math.ceil((haut - bas) * PX);
  peindre(c.getContext("2d")!, (m) => (m + LARGE / 2) * PX, (m) => (haut - m) * PX);
  return image(c, LARGE, haut - bas, (haut + bas) / 2, z);
}
function image(c: HTMLCanvasElement, l: number, h: number, y: number, z: number): Mesh {
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  const m = new Mesh(new PlaneGeometry(l, h), new MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
  m.position.set(0, y, z);
  return m;
}
const petite = (l: number, h: number, peindre: (g: CanvasRenderingContext2D) => void): HTMLCanvasElement => {
  const c = document.createElement("canvas");
  c.width = l;
  c.height = h;
  peindre(c.getContext("2d")!);
  return c;
};

export function chargerDecorJouet(theme: ThemeTower) {
  if (theme !== "port" && theme !== "nuit") return null;
  const a = AMBIANCES[theme];
  const racine = new Group();
  // Le ciel suit l'écran ; au-dessus, un voile qui l'assombrit avec l'altitude.
  const ciel = image(petite(4, 512, (g) => degrade(g, 0, 0, 4, 512, a.ciel[0], a.ciel[1])), 1, 1, 0, -9.9);
  const voile = image(petite(4, 4, (g) => ((g.fillStyle = a.haut), g.fillRect(0, 0, 4, 4))), 1, 1, 0, -9.85);
  // Le lointain : l'horizon de mer et les grandes collines ; son bas descend loin sous l'écran.
  const loin = plan(6, -16, -9.4, (g, X, Y) => {
    for (const [x, rx, ry] of [[-30, 11, 6.5], [1, 14, 7], [30, 12, 5.5]] as const) colline(g, X(x), Y(-0.6), rx * PX, ry * PX, a.loin[0], a.loin[1]);
    for (const [x, rx, ry] of [[-13, 10, 4.2], [20, 9, 3.6]] as const) colline(g, X(x), Y(-0.9), rx * PX, ry * PX, a.milieu[0], a.milieu[1]);
    degrade(g, 0, Y(-0.7), LARGE * PX, Y(-16) - Y(-0.7), a.horizon, a.mer[1]);
  });
  // Le moyen : l'îlot du phare et une colline proche.
  const milieu = plan(8, -3, -8.9, (g, X, Y) => {
    phare(g, X(-8.4), Y(-0.7), 6.4 * PX);
    if (a.nuit) {
      const lueur = g.createRadialGradient(X(-8.4), Y(4.6), 2, X(-8.4), Y(4.6), 2.2 * PX);
      lueur.addColorStop(0, "rgba(255,226,122,0.55)");
      lueur.addColorStop(1, "rgba(255,226,122,0)");
      g.fillStyle = lueur;
      g.fillRect(X(-10.9), Y(7), 5 * PX, 5 * PX);
    }
    colline(g, X(-8.4), Y(-0.7), 4 * PX, 1.4 * PX, a.pres[0], a.pres[1]);
    colline(g, X(14.5), Y(-0.9), 6.5 * PX, 3.4 * PX, a.pres[0], a.pres[1]);
  });
  // La mer au premier plan : une copie derrière les pièces qui tombent, une devant (elles y disparaissent).
  const eau = (z: number): Mesh => plan(NIVEAU_MER, NIVEAU_MER - 30, z, (g, X, Y) => {
    degrade(g, 0, Y(NIVEAU_MER), LARGE * PX, 4 * PX, a.mer[0], a.mer[1]);
    g.fillStyle = a.mer[1];
    g.fillRect(0, Y(NIVEAU_MER - 4) - 1, LARGE * PX, Y(NIVEAU_MER - 30));
    g.strokeStyle = "rgba(255,255,255,0.28)";
    g.lineWidth = 0.09 * PX;
    g.lineCap = "round";
    for (const [x, y, l] of [[-9, -2.3, 1.4], [-5, -2.9, 2], [4, -2.4, 1.2], [9, -3, 1.7], [-15, -3.3, 1.5], [15, -2.5, 1.3]] as const) {
      g.beginPath();
      g.moveTo(X(x), Y(y));
      g.lineTo(X(x + l), Y(y));
      g.stroke();
    }
  });
  const fondEau = eau(Z.mer);
  const devantEau = eau(Z.merAvant);
  // Les nuages (le même dessin, posé à plusieurs hauteurs) ; la nuit, les étoiles et la lune.
  const unNuage = petite(300, 180, (g) => nuage(g, 138, 100, 62, a.nuage[0], a.nuage[1]));
  const nuages = [[-9, 9, 1.2], [11, 6, 1.4], [14, 17, 1], [-13, 24, 1.3], [6, 34, 0.9], [-5, 47, 1.2], [12, 61, 1], [-11, 78, 1.3], [4, 96, 1]].map(([x, y, s]) => {
    const m = image(unNuage, 6.2 * s!, 3.7 * s!, 0, -9.2);
    m.position.x = x!;
    m.userData.h = y;
    return m;
  });
  const astres: Mesh[] = [];
  if (a.nuit) {
    const etoiles = petite(1024, 1024, (g) => {
      g.fillStyle = "#FFF6E0";
      for (let i = 0; i < 90; i++) {
        g.globalAlpha = 0.35 + ((i * 7) % 10) / 15;
        g.beginPath();
        g.arc((i * 397) % 1021, (i * 631) % 1013, 1.2 + (i % 3) * 0.8, 0, 2 * Math.PI);
        g.fill();
      }
    });
    astres.push(image(etoiles, 46, 46, 0, -9.8));
    const lune = image(petite(128, 128, (g) => {
      g.fillStyle = "#F7EDC8";
      g.beginPath();
      g.arc(64, 64, 60, 0, 2 * Math.PI);
      g.fill();
      g.fillStyle = "#E4D7A8";
      for (const [x, y, r] of [[44, 50, 11], [76, 78, 8], [70, 38, 5]] as const) {
        g.beginPath();
        g.arc(x, y, r, 0, 2 * Math.PI);
        g.fill();
      }
    }), 2.6, 2.6, 0, -9.75);
    lune.userData.lune = true;
    astres.push(lune);
  }
  racine.add(ciel, voile, loin, milieu, fondEau, devantEau, ...nuages, ...astres);
  const base = { loin: loin.position.y, milieu: milieu.position.y };
  return {
    /** La mer et le ciel d'avant sont cachés : ce décor les remplace. */
    remplaceLeFond: true,
    racine,
    poserPlateforme(): void {},
    maj(yBas: number, depart: number, t: number, reduit: boolean, W = 40, H = 20): void {
      for (const m of [ciel, voile]) {
        m.position.y = yBas + H / 2;
        m.scale.set(W + 4, H + 2, 1);
      }
      (voile.material as MeshBasicMaterial).opacity = Math.max(0, Math.min(0.85, (yBas - depart - 12) / 90));
      loin.position.y = base.loin + decalageParallaxe(0.2, yBas, depart);
      milieu.position.y = base.milieu + decalageParallaxe(0.5, yBas, depart);
      nuages.forEach((m, i) => {
        m.position.y = (m.userData.h as number) + decalageParallaxe(0.5, yBas, depart);
        if (!reduit) m.position.x = ((((i * 9.7 + t * (0.12 + (i % 3) * 0.05)) % 44) + 44) % 44) - 22;
      });
      for (const m of astres) m.position.set(m.userData.lune ? Math.min(9, W / 2 - 3) : 0, yBas + (m.userData.lune ? H - 6 : H / 2), m.position.z);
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
