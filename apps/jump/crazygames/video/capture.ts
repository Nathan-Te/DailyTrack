// Lot CG2 (plateforme) — le paramètre de capture des vidéos d'aperçu (`?capture`), **dans la construction vidéo seulement** (`apps/jump/vite.video.config.ts`, hors production :
// ni le jeu publié sur Du Jour, ni la recette, ni les aperçus, ni le build CrazyGames ne contiennent ce module ; aucun fichier du jeu n'est modifié pour lui).
// Chargé avant le jeu (`<script type="module">` placé avant `boot.ts`). Avec `?capture` :
//   - **une horloge virtuelle** : `performance.now`, `Date.now` et `requestAnimationFrame` sont tenus par l'outil (`scripts/crazygames-video.mjs`). Tant qu'il n'a pas « figé » la page, les images
//     passent au rythme de l'écran **sans que le temps avance** (le jeu dessine, la simulation ne bouge pas : la boucle à pas fixe reçoit dt = 0). Ensuite, chaque `images(n, ms)` avance le temps
//     de `ms` et joue une image : à 1000/60 ms, la boucle (`FixedStepper`, 120 pas/s) joue exactement 2 pas par image, quelle que soit la vitesse de la machine ;
//   - **une image propre** : toute surimpression cachée, aucun pointeur (`capture.css`).
// Règles : docs/regles/racine/crazygames.md, « Les vidéos d'aperçu (lot CG2) ».
import "./capture.css";

interface Capture {
  /** Arrête les images « au rythme de l'écran » : seules les images demandées par `images` passent. */
  figer(): void;
  /** Joue `n` images, chacune `ms` millisecondes plus tard que la précédente ; rend le temps virtuel. */
  images(n: number, ms: number): number;
  /** Nombre de rappels d'image en attente (le jeu en demande un à chaque image). */
  readonly enAttente: number;
}

declare global {
  interface Window {
    __capture?: Capture;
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
  };
}

export {};
