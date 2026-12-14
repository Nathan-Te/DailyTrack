// Lot TCG8 (plateforme et Track) — le paramètre de capture des vidéos et des couvertures de Daily Track (`?capture`), **dans la construction vidéo seulement** (`apps/web/vite.video.config.ts`,
// hors production : ni le jeu publié sur Du Jour, ni la recette, ni les aperçus, ni le zip CrazyGames ne contiennent ce module ; aucun fichier du jeu n'est modifié pour lui).
// Chargé avant le jeu (`<script type="module">` placé avant `main.ts`). Avec `?capture` :
//   - **une horloge virtuelle** : `performance.now`, `Date.now` et `requestAnimationFrame` sont tenus par l'outil (`scripts/crazygames-video.mjs`). Tant qu'il n'a pas « figé » la page, les images
//     passent au rythme de l'écran **sans que le temps avance** (le jeu dessine, la simulation ne bouge pas). Ensuite, chaque `images(n, ms)` avance le temps de `ms` et joue une image ;
//   - **une image propre** : toute surimpression cachée, aucun pointeur (`capture.css`) ;
//   - **une caméra d'affiche** (couvertures seulement) : `__capture.camera({ … })` pose la caméra du jeu autour de la voiture (angle bas, de trois quarts, de face…) à la place de la
//     caméra de poursuite, juste avant chaque dessin. Les vidéos gardent les caméras du jeu (`proche`) : la caméra d'affiche n'y est jamais posée.
// Règles : docs/regles/racine/crazygames.md, « Les vidéos d'aperçu ».
import { PerspectiveCamera } from "three";
import "./capture.css";

/** Une pose de caméra relative à la voiture (repère de la simulation : le cap 0 regarde vers +z, positif vers la gauche). */
export interface PoseAffiche {
  /** Angle autour de la voiture à partir de l'arrière (rad) : 0 derrière, π devant, π/2 du côté droit de la voiture, −π/2 du côté gauche. */
  lacet: number;
  /** Distance horizontale à la voiture (m). */
  distance: number;
  /** Hauteur de l'œil au-dessus du sol sous la voiture (m). */
  haut: number;
  /** Le point visé : à `devant` mètres devant la voiture (le long de son cap), à `vise` mètres de haut. */
  devant: number;
  vise: number;
  /** Décalage latéral du point visé (m, positif : vers la gauche de la voiture) : décentre la voiture dans le cadre. */
  cote?: number;
  /** Champ de vision vertical (degrés). */
  fov: number;
  /** Roulis du cadre (degrés) : l'angle « penché » d'une affiche. */
  roulis?: number;
  /** Rapidité (1/s) avec laquelle le cap suivi rattrape celui de la voiture : absent ou 0, la caméra est rivée au cap (les couvertures) ; ~6 pour les vidéos (une voiture qui tourne en l'air n'emporte pas la caméra). */
  lissage?: number;
}

interface Capture {
  /** Arrête les images « au rythme de l'écran » : seules les images demandées par `images` passent. */
  figer(): void;
  /** Joue `n` images, chacune `ms` millisecondes plus tard que la précédente ; rend le temps virtuel. */
  images(n: number, ms: number): number;
  /** Nombre de rappels d'image en attente (le jeu en demande un à chaque image). */
  readonly enAttente: number;
  /** Pose (ou, avec `null`, retire) la caméra d'affiche. */
  camera(pose: PoseAffiche | null): void;
}

declare global {
  interface Window {
    __capture?: Capture;
    __cdj?: { car: { x: number; y: number; z: number; yaw: number } };
  }
}

if (new URLSearchParams(location.search).has("capture")) {
  document.documentElement.classList.add("capture");
  const vraiRaf = window.requestAnimationFrame.bind(window);
  const debut = Date.now();
  let maintenant = 1000; // temps virtuel (ms)
  let file: [number, FrameRequestCallback][] = [];
  let prochain = 1;
  let pompe = true;
  let affiche: PoseAffiche | null = null;
  // Le cap suivi par la caméra (lissé), mis à jour une fois par image du temps virtuel.
  let capSuivi = 0;
  let capVu = Number.NaN;
  let tempsCap = -1;
  window.requestAnimationFrame = (cb: FrameRequestCallback): number => {
    const id = prochain++;
    file.push([id, cb]);
    return id;
  };
  window.cancelAnimationFrame = (id: number): void => {
    file = file.filter(([i]) => i !== id);
  };
  Object.defineProperty(performance, "now", { configurable: true, value: () => maintenant });
  Object.defineProperty(Date, "now", { configurable: true, value: () => debut + maintenant });
  const tirer = (): void => {
    const f = file;
    file = [];
    for (const [, cb] of f) cb(maintenant);
  };
  const pomper = (): void => {
    if (!pompe) return;
    tirer();
    vraiRaf(pomper);
  };
  vraiRaf(pomper);

  // La caméra d'affiche : au moment où la matrice de la caméra du jeu est calculée (à chaque dessin, `WebGLRenderer.render` l'appelle ; `render` est une méthode de l'instance, pas du
  // prototype : on ne peut pas l'envelopper), elle est reposée autour de la voiture (la caméra de poursuite l'avait posée, `main.ts`).
  const majMatrice = PerspectiveCamera.prototype.updateMatrixWorld;
  let pose = false;
  PerspectiveCamera.prototype.updateMatrixWorld = function (this: PerspectiveCamera, force?: boolean) {
    const voiture = window.__cdj?.car;
    if (affiche && voiture && !pose && this.far >= 600) {
      pose = true;
      const a = affiche;
      if (!(a.lissage && a.lissage > 0) || Number.isNaN(capVu)) {
        capSuivi = voiture.yaw;
      } else if (maintenant !== tempsCap) {
        const ecart = Math.atan2(Math.sin(voiture.yaw - capSuivi), Math.cos(voiture.yaw - capSuivi));
        capSuivi += ecart * (1 - Math.exp((-a.lissage * Math.max(0, maintenant - tempsCap)) / 1000));
      }
      capVu = capSuivi;
      tempsCap = maintenant;
      const cap = capSuivi;
      const lacet = cap + a.lacet;
      this.position.set(voiture.x - Math.sin(lacet) * a.distance, voiture.y + a.haut, voiture.z - Math.cos(lacet) * a.distance);
      // Le point visé : devant la voiture le long de son cap, et décalé sur le côté (la gauche du cap est la direction (cos cap, −sin cap)).
      const cote = a.cote ?? 0;
      this.up.set(0, 1, 0);
      this.lookAt(voiture.x + Math.sin(cap) * a.devant + Math.cos(cap) * cote, voiture.y + a.vise, voiture.z + Math.cos(cap) * a.devant - Math.sin(cap) * cote);
      if (a.roulis) this.rotateZ((a.roulis * Math.PI) / 180);
      if (this.fov !== a.fov) {
        this.fov = a.fov;
        this.updateProjectionMatrix();
      }
      pose = false;
    }
    majMatrice.call(this, force);
  };

  window.__capture = {
    figer() {
      pompe = false;
    },
    images(n: number, ms: number) {
      for (let i = 0; i < n; i++) {
        maintenant += ms;
        tirer();
      }
      return maintenant;
    },
    get enAttente() {
      return file.length;
    },
    camera(pose) {
      affiche = pose;
      if (!pose) capVu = Number.NaN;
    },
  };
}
