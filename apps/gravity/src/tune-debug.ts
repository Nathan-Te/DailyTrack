// Lot DA8 — le panneau `?debug` : « Avant / Après », les images par seconde et « Copier ». Outil interne de Nathan, en français (exempté du test des chaînes en dur : packages/ui/test/applications.ts), chargé à la demande.
// « Avant » est le rendu d'avant le lot : les fonds presque noirs de Jump (`buildParallax`), coupés net à la frontière d'un thème, gardés ici et nulle part ailleurs (les tuiles d'avant sont celles de `THEMES`, `monde3d.ts`).
import { DoubleSide, Group, Mesh, MeshBasicMaterial, Plane, Vector3, type BufferGeometry, type WebGLRenderer } from "three";
import { LARGEUR_MORCEAU, LIGNES, type Terrain } from "@cdj/gravity-sim";
import type { Cadence } from "@cdj/visuels/cadence";
import { THEMES } from "@cdj/visuels/plateformes";
import { Art, artGeometry, buildParallax, layerOffset } from "@cdj/visuels/plateformes/three";
import type { Fond, VueDuFond } from "./ciel";
import "./tune-debug.css";

interface Bande {
  groupe: Group;
  plans: Mesh[];
  geometries: BufferGeometry[];
  mat: MeshBasicMaterial;
}
export class AncienFond implements Fond {
  readonly groupe = new Group();
  private readonly bandes = new Map<number, Bande>();
  private readonly parTheme: number;
  constructor(
    private readonly terrain: Terrain,
    private readonly jour: number,
    private readonly reduit: boolean,
  ) {
    this.parTheme = terrain.regles!.morceauxParTheme;
  }
  private construire(b: number): Bande {
    const largeur = this.parTheme * LARGEUR_MORCEAU;
    const [debut, fin] = [b * largeur, (b + 1) * largeur];
    const theme = THEMES[this.terrain.morceau(b * this.parTheme).theme];
    const mat = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide, clippingPlanes: [new Plane(new Vector3(1, 0, 0), -debut), new Plane(new Vector3(-1, 0, 0), fin)] });
    const ciel = new Art();
    ciel.rect(debut - 80, -150, fin + 80, 150, -9, theme.palette.background);
    const geometries = [artGeometry(ciel), ...buildParallax(theme, largeur, `${this.jour}:${b}`).map((c) => artGeometry(c.art))];
    const groupe = new Group();
    const plans = geometries.map((g) => new Mesh(g, mat));
    groupe.add(...plans);
    this.groupe.add(groupe);
    return { groupe, plans: plans.slice(1), geometries, mat };
  }
  maj(v: VueDuFond): void {
    const largeur = this.parTheme * LARGEUR_MORCEAU;
    const [b0, b1] = [Math.max(0, Math.floor(v.cam / largeur)), Math.floor((v.cam + v.largeur) / largeur)];
    for (const [b, bande] of this.bandes)
      if (b < b0 || b > b1) {
        this.liberer(bande);
        this.bandes.delete(b);
      }
    for (let b = b0; b <= b1; b++) {
      if (!this.bandes.has(b)) this.bandes.set(b, this.construire(b));
      const theme = THEMES[this.terrain.morceau(b * this.parTheme).theme];
      this.bandes.get(b)!.plans.forEach((mesh, i) => {
        const o = layerOffset(theme.parallax[i]!, v.cam + v.largeur / 2 - b * largeur, -LIGNES / 2, -LIGNES / 2, this.reduit ? 0 : 1);
        mesh.position.set(b * largeur + o.x, o.y, 0);
      });
    }
  }
  private liberer(b: Bande): void {
    this.groupe.remove(b.groupe);
    for (const g of b.geometries) g.dispose();
    b.mat.dispose();
  }
  detruire(): void {
    for (const b of this.bandes.values()) this.liberer(b);
    this.bandes.clear();
  }
}

/** Les images par seconde des `durees` (ms) : la moyenne, et celle des 5 % les plus lentes. */
export function parSeconde(durees: readonly number[]): { moyenne: number; lentes: number } {
  if (!durees.length) return { moyenne: 0, lentes: 0 };
  const ips = (l: readonly number[]): number => (1000 * l.length) / l.reduce((s, d) => s + d, 0);
  const tri = [...durees].sort((a, b) => b - a);
  return { moyenne: ips(tri), lentes: ips(tri.slice(0, Math.max(1, Math.ceil(tri.length / 20)))) };
}

export interface OutilsDebug {
  cadence: Cadence;
  renderer: WebGLRenderer;
  jour: number;
  etat(): { bandes: number; triangles: number } | null;
  basculer(apres: boolean): void;
}
/** Monte le panneau ; rend de quoi l'ôter. */
export function monterDebug(o: OutilsDebug): () => void {
  const racine = document.createElement("div");
  racine.className = "g-debug";
  racine.id = "gravity-debug";
  const texte = document.createElement("output");
  let apres = true;
  let durees: number[] = [];
  const mesure = (): string => {
    const m = parSeconde(durees);
    return `${apres ? "Après" : "Avant"}${o.cadence.leger ? " (allégé)" : ""} · ${m.moyenne.toFixed(0)} i/s · 5 % lentes ${m.lentes.toFixed(0)}`;
  };
  const bouton = (nom: string, faire: (b: HTMLButtonElement) => void): HTMLButtonElement => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = nom;
    b.addEventListener("pointerdown", (e) => e.stopPropagation());
    b.addEventListener("click", () => {
      b.blur(); // le clavier revient au jeu
      faire(b);
    });
    return b;
  };
  racine.append(
    texte,
    bouton("Avant / Après", () => {
      apres = !apres;
      durees = [];
      o.basculer(apres);
      texte.textContent = mesure();
    }),
    bouton("Copier", (b) => {
      const e = o.etat();
      const rendu = o.renderer.info.render;
      const dire = (t: string): void => {
        b.textContent = t;
        setTimeout(() => (b.textContent = "Copier"), 1600);
      };
      navigator.clipboard.writeText(`Gravity · ${mesure()} · ${innerWidth} × ${innerHeight} @${devicePixelRatio} · ${rendu.calls} appels, ${rendu.triangles} triangles${e ? ` · ${e.bandes} paysage(s)` : ""} · ${location.search}`).then(() => dire("Copié"), () => dire("Copie impossible"));
    }),
  );
  document.body.append(racine);
  let [avant, affiche, id] = [0, 0, 0];
  const image = (t: number): void => {
    if (avant && t - avant < 500) durees.push(t - avant); // une pause de l'onglet n'est pas une image lente
    if (durees.length > 600) durees.shift();
    avant = t;
    if (t - affiche > 500) {
      affiche = t;
      texte.textContent = mesure();
    }
    id = requestAnimationFrame(image);
  };
  id = requestAnimationFrame(image);
  return () => {
    cancelAnimationFrame(id);
    racine.remove();
  };
}
