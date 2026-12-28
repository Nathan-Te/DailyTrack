import { copyText } from "./clipboard";
import { Mesh, ReplaceStencilOp, type Material } from "three";
import type { Habillage } from "./course-decors";
import type { JumpScene } from "./scene";

// Lot DA5 — le petit panneau des décors (`?debug`) : « Avant / Après » et un compteur d'images par seconde avec « Copier ». Outil interne de Nathan, en français
// (exempté du test des chaînes en dur : packages/ui/test/applications.ts). Chargé à la demande.

/** Les images par seconde des `durees` (ms) : la moyenne, et celle des 5 % les plus lentes. */
export function cadence(durees: readonly number[]): { moyenne: number; lentes: number } {
  if (!durees.length) return { moyenne: 0, lentes: 0 };
  const parSeconde = (l: readonly number[]) => (1000 * l.length) / l.reduce((s, d) => s + d, 0);
  const tri = [...durees].sort((a, b) => b - a);
  return { moyenne: parSeconde(tri), lentes: parSeconde(tri.slice(0, Math.max(1, Math.ceil(tri.length / 20)))) };
}

/**
 * Les pixels **opaques** des pièces du jeu (Jumpy, pics, étoiles, blocs, scies, drapeaux…) sont-ils les mêmes avec et sans les décors ? Un pixel est à une pièce s'il garde sa couleur sur un fond noir et sur
 * un fond blanc, les tuiles ne servant qu'à cacher ce qu'elles cachent ; un pixel translucide laisse voir le fond, il change donc avec lui et ne compte pas.
 */
export function comparerPieces(sc: JumpScene, h: Habillage): { pieces: number; differents: number } {
  h.cadence = null; // le palier ne change pas entre deux images comparées
  const gl = sc.renderer.getContext();
  const lire = () => {
    const px = new Uint8Array(gl.drawingBufferWidth * gl.drawingBufferHeight * 4);
    gl.readPixels(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight, gl.RGBA, gl.UNSIGNED_BYTE, px);
    return new Uint32Array(px.buffer);
  };
  const rendu = (actif: boolean) => {
    h.actif = actif;
    sc.render();
    return lire();
  };
  const [apres, avant] = [rendu(true), rendu(false)];
  const { racine, plans, decor } = sc.base;
  const terrain = sc.world.children.flatMap((o) => (o instanceof Mesh && (o.material as Material).stencilZPass === ReplaceStencilOp ? [o.material as Material] : []));
  const sans = (clair: number) => {
    sc.renderer.setClearColor(clair, 1);
    sc.renderer.render(racine, sc.base.camera);
    return lire();
  };
  sc.habillage = null;
  plans.visible = decor.visible = false;
  for (const m of terrain) m.colorWrite = false;
  const [noir, blanc] = [sans(0x000000), sans(0xffffff)];
  for (const m of terrain) m.colorWrite = true;
  sc.renderer.setClearColor(sc.theme.palette.background, 1);
  sc.habillage = h;
  h.actif = true;
  sc.render();
  let [pieces, differents] = [0, 0];
  for (let i = 0; i < noir.length; i++) {
    if (noir[i] !== blanc[i]) continue;
    pieces++;
    if (avant[i] !== apres[i]) differents++;
  }
  return { pieces, differents };
}

export function monterPanneauDecors(sc: JumpScene, h: Habillage, niveau: string): void {
  h.comparer = () => comparerPieces(sc, h);
  h.mesurer = () => {
    sc.render();
    const gl = sc.renderer.getContext();
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  };
  const racine = document.createElement("div");
  racine.id = "decors-panneau";
  Object.assign(racine.style, { position: "fixed", right: "8px", top: "64px", zIndex: "30", display: "flex", gap: "4px", alignItems: "center", font: "12px monospace", color: "#fff", pointerEvents: "none" });
  const texte = document.createElement("div");
  Object.assign(texte.style, { background: "rgba(0, 0, 0, 0.6)", padding: "2px 6px" });
  const bouton = (nom: string, faire: (b: HTMLButtonElement) => void) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = nom;
    Object.assign(b.style, { minHeight: "44px", font: "inherit", padding: "0 10px", color: "#fff", background: "#1b1626", border: "1px solid #8a80a0", pointerEvents: "auto" });
    b.addEventListener("click", () => {
      b.blur(); // le clavier revient au jeu
      faire(b);
    });
    return b;
  };
  const etat = () => `${h.actif ? "Après" : "Avant"}${h.cadence?.leger ? " (léger)" : ""}`;
  let durees: number[] = [];
  const mesure = () => {
    const c = cadence(durees);
    return `${etat()} : ${c.moyenne.toFixed(0)} i/s, 5 % lentes ${c.lentes.toFixed(0)} i/s`;
  };
  const bascule = bouton("Avant / Après", () => {
    h.actif = !h.actif;
    durees = [];
    texte.textContent = etat();
  });
  const copier = bouton("Copier", async (b) => {
    const ok = await copyText(`${mesure()} · ${window.innerWidth} × ${window.innerHeight} @${window.devicePixelRatio} · ${niveau}`);
    b.textContent = ok ? "Copié" : "Copie impossible";
    setTimeout(() => (b.textContent = "Copier"), 1600);
  });
  racine.append(texte, bascule, copier);
  document.body.append(racine);
  let avant = 0;
  let affiche = 0;
  const image = (t: number) => {
    // Une pause de l'onglet n'est pas une image lente.
    if (avant && t - avant < 500) durees.push(t - avant);
    if (durees.length > 600) durees.shift();
    avant = t;
    if (t - affiche > 500) {
      affiche = t;
      texte.textContent = mesure();
    }
    requestAnimationFrame(image);
  };
  requestAnimationFrame(image);
}
