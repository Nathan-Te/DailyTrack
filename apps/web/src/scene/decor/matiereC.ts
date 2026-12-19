// Lot 44 — **la matière de C** (lot 38), venue avec le décor du palier 1 (chargée à la demande avec `decor/commun.ts`) : le grain de matière, une texture presque
// blanche multipliée par les couleurs des sommets du décor et du sol relevé (coordonnées « monde » : `uvMonde`), et le sol lointain de chaque thème (pelouse
// tondue, sable ridé, neige, champ, alpage, dalles, nuit) qui remplace le damier quand le décor arrive. Dessinées dans un canvas (aucun fichier), une fois.
// La route et les éléments de course gardent leurs aplats (la piste d'abord) : la matière est celle du décor.
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";
import type { PaletteName } from "@cdj/sim";

/** Petit générateur à graine (les textures sont les mêmes pour tout le monde). */
function graine(n: number): () => number {
  let a = n >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function texture(canvas: HTMLCanvasElement, couleur = true): CanvasTexture {
  const t = new CanvasTexture(canvas);
  t.wrapS = t.wrapT = RepeatWrapping;
  if (couleur) t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

let grainMemo: CanvasTexture | null = null;
/**
 * Le grain : une texture presque blanche (215–255) multipliée par les couleurs des sommets. Bruit fin et quelques taches plus larges : le bitume
 * et le béton cessent d'être des aplats parfaits sans changer de couleur.
 */
export function grain(): CanvasTexture {
  if (grainMemo) return grainMemo;
  const n = 128;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = n;
  const ctx = canvas.getContext("2d")!;
  const img = ctx.createImageData(n, n);
  const rnd = graine(38);
  for (let i = 0; i < n * n; i++) {
    const v = 232 + Math.floor(rnd() * 23);
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  ctx.globalAlpha = 0.045;
  for (let k = 0; k < 14; k++) {
    ctx.fillStyle = rnd() < 0.5 ? "#000" : "#fff";
    ctx.beginPath();
    ctx.arc(rnd() * n, rnd() * n, 3 + rnd() * 8, 0, Math.PI * 2);
    ctx.fill();
  }
  grainMemo = texture(canvas, false);
  return grainMemo;
}

export type SolC = "pelouse" | "sable" | "neige" | "nuit" | "champ" | "roche" | "alpage" | "dalles" | "lave" | "mer";

export const SOLS_C: Record<PaletteName, SolC> = { stade: "pelouse", desert: "sable", neige: "neige", nuit: "nuit", campagne: "champ", canyon: "roche", alpin: "alpage", ville: "dalles", neon: "nuit", volcan: "lave", port: "mer" };

/** Le sol lointain d'un thème : une tuile de 256 px (16 m), qui remplace le damier. */
export function texturedSol(sorte: SolC, a: string, b: string): CanvasTexture {
  const n = 256;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = n;
  const ctx = canvas.getContext("2d")!;
  const rnd = graine(sorte.length * 977);
  const points = (couleur: string, nombre: number, taille: number) => {
    ctx.fillStyle = couleur;
    for (let k = 0; k < nombre; k++) ctx.fillRect(rnd() * n, rnd() * n, taille, taille);
  };
  ctx.fillStyle = a;
  ctx.fillRect(0, 0, n, n);
  if (sorte === "pelouse") {
    // Pelouse tondue : deux bandes de tonte, des brins.
    ctx.fillStyle = b;
    ctx.fillRect(0, 0, n, n / 2);
    points("rgba(0,0,0,0.10)", 900, 2);
    points("rgba(255,255,255,0.08)", 600, 2);
  } else if (sorte === "sable" || sorte === "roche") {
    // Sable ridé par le vent (ou dalle de roche fissurée) : des rides claires et sombres.
    ctx.strokeStyle = sorte === "sable" ? "rgba(255,255,255,0.16)" : "rgba(0,0,0,0.18)";
    ctx.lineWidth = sorte === "sable" ? 3 : 2;
    for (let y = 8; y < n; y += 18) {
      ctx.beginPath();
      for (let x = 0; x <= n; x += 8) ctx.lineTo(x, y + Math.sin((x / n) * Math.PI * 4 + y) * 4);
      ctx.stroke();
    }
    points(b, 500, 3);
  } else if (sorte === "neige") {
    points("rgba(120,160,210,0.14)", 1200, 2);
    points("rgba(255,255,255,0.9)", 300, 3);
  } else if (sorte === "nuit") {
    points("rgba(255,255,255,0.03)", 900, 2);
    ctx.strokeStyle = "rgba(120,140,255,0.06)";
    ctx.strokeRect(0.5, 0.5, n - 1, n - 1);
  } else if (sorte === "champ") {
    // Champ labouré : des sillons, des épis.
    for (let x = 0; x < n; x += 16) {
      ctx.fillStyle = b;
      ctx.fillRect(x, 0, 7, n);
    }
    points("rgba(240,200,90,0.25)", 500, 2);
  } else if (sorte === "lave") {
    // Lave (lots TT1 et TT1b) : une croûte de basalte noir en plaques (des cellules de Voronoï, la tuile se raccorde d'un bord à l'autre), des **fissures** lumineuses
    // entre elles (jaune au cœur, orange au bord) et quelques **lacs** (des cellules entières de lave, aux îlots sombres). Le sol du Volcan s'en sert aussi comme carte
    // d'émission (`ThemeC.solLumineux`) : la lave brille, la croûte reste noire.
    const graines = Array.from({ length: 34 }, (_, i) => [rnd() * n, rnd() * n, i % 8 === 0 ? 1 : 0, rnd()] as const);
    const img = ctx.createImageData(n, n);
    const mel = (c1: number, c2: number, t: number) => [(c1 >> 16) * (1 - t) + (c2 >> 16) * t, ((c1 >> 8) & 255) * (1 - t) + ((c2 >> 8) & 255) * t, (c1 & 255) * (1 - t) + (c2 & 255) * t];
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        let [d1, d2, k] = [1e9, 1e9, 0];
        graines.forEach(([sx, sy], i) => {
          const dx = Math.abs(x - sx);
          const dy = Math.abs(y - sy);
          const d = Math.hypot(Math.min(dx, n - dx), Math.min(dy, n - dy));
          if (d < d1) [d2, d1, k] = [d1, d, i];
          else if (d < d2) d2 = d;
        });
        const [, , lac, v] = graines[k]!;
        const e = (d2 - d1) / 16; // 0 sur l'arête, 1 à 16 px de l'arête
        const bruit = Math.sin(x * 0.31 + y * 0.17) * Math.sin(y * 0.23 - x * 0.11);
        let c: number[];
        if (lac) c = e < 0.25 ? mel(0x1a1214, 0xff6a10, e * 4) : mel(0xff6a10, 0xffc040, Math.min(1, 0.45 + 0.35 * bruit + (1 - Math.min(d1 / 60, 1)) * 0.4)); // un lac : lave, claire au centre
        else if (e < 0.18) c = mel(0xffe08a, 0xffa020, e / 0.18); // le cœur de la fissure
        else if (e < 0.5) c = mel(0xff6a10, 0x2a1210, (e - 0.18) / 0.32); // son bord, qui refroidit
        else c = mel(0x2a1210, 0x16131a, Math.min(1, (e - 0.5) * 1.5)).map((u) => u * (0.8 + v * 0.4 + bruit * 0.08)); // la croûte
        img.data.set([c[0]!, c[1]!, c[2]!, 255], (y * n + x) * 4);
      }
    ctx.putImageData(img, 0, 0);
  } else if (sorte === "mer") {
    // Mer (lot TT2) : turquoise (a) sur bleu profond (b), des vagues à fréquences entières (la tuile se raccorde), des crêtes claires et des scintillements.
    // Le sol glisse (`ThemeC.eau`, composerP1) : l'eau bouge sans coûter une image de plus.
    const img = ctx.createImageData(n, n);
    const lire = (h: string) => [Number.parseInt(h.slice(1, 3), 16), Number.parseInt(h.slice(3, 5), 16), Number.parseInt(h.slice(5, 7), 16)];
    const [ca, cb] = [lire(a), lire(b)];
    const t2 = Math.PI * 2 / n;
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const v = Math.sin(t2 * (3 * x + 2 * y)) * 0.5 + Math.sin(t2 * (5 * y - 2 * x) + 1.3) * 0.3 + Math.sin(t2 * (7 * x + 6 * y) + 0.4) * 0.2;
        const m = Math.min(1, Math.max(0, 0.5 + v * 0.55)); // 0 = creux profond, 1 = dos de vague turquoise
        const k = m > 0.92 ? 1 : 0; // la crête
        const c = [0, 1, 2].map((i) => ca[i]! * m + cb[i]! * (1 - m));
        for (let i = 0; i < 3; i++) c[i] = c[i]! + (255 - c[i]!) * (k ? 0.55 : 0);
        img.data.set([c[0]!, c[1]!, c[2]!, 255], (y * n + x) * 4);
      }
    ctx.putImageData(img, 0, 0);
    points("rgba(255,255,255,0.7)", 90, 2); // scintillements du soleil
  } else if (sorte === "alpage") {
    ctx.fillStyle = b;
    for (let k = 0; k < 40; k++) ctx.fillRect(rnd() * n, rnd() * n, 18 + rnd() * 30, 10 + rnd() * 20);
    points("#ffffff", 120, 2);
    points("#f2d34a", 80, 2);
  } else {
    // Dalles de béton : un quadrillage de joints.
    ctx.strokeStyle = "rgba(0,0,0,0.18)";
    ctx.lineWidth = 2;
    for (let k = 0; k <= n; k += 64) {
      ctx.beginPath();
      ctx.moveTo(k, 0);
      ctx.lineTo(k, n);
      ctx.moveTo(0, k);
      ctx.lineTo(n, k);
      ctx.stroke();
    }
    points("rgba(0,0,0,0.06)", 700, 3);
  }
  return texture(canvas);
}

// Lot 45 : `uvMonde` est dans `../uvMonde.ts` (la matière du palier 2 en a besoin pour la route, sans tirer le décor) ; réexportée ici.
export { uvMonde } from "../uvMonde";

