// Lot TM3 — `?scenario=looping` : la page d'essai des loopings et des murs (recette et aperçus seulement : `main.ts` ne la charge jamais en production). Chargée à la demande, elle
// prend la page : le jeu ne démarre pas (aucune course du jour, rien d'enregistré, rien envoyé). Un circuit court sur le **ruban** (`@cdj/sim/src/ruban`, version d'essai de la
// simulation) : un looping, un mur, une sortie franche. Outil interne de Nathan, en français, jamais montré à un joueur.
import { AmbientLight, Color, DirectionalLight, Fog, GridHelper, HemisphereLight, Matrix4, NeutralToneMapping, Object3D, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from "three";
import { parseDay } from "@cdj/core";
import { decodeReplay, encodeReplay, ReplayRecorder } from "@cdj/sim/src/replay";
import { circuitDeGraine, circuitEssaiMesure, creerCourse, pasCourse, piloteRuban, rejouerRuban, repereNomme, RUBAN_ID, type CourseRuban } from "@cdj/sim/src/rubanCourse";
import { poserSur } from "@cdj/sim/src/ruban";
import { CameraRuban, MODES_CAMERA, type ModeCamera } from "./cameraRuban";
import { maillageRuban, panneau, portique } from "./rubanMesh";

export interface OutilsLooping {
  /** La voiture du jeu (la civile, couleur et motif par défaut). */
  voiture(): Object3D;
}

const PAS = 1 / 120;
const FRANCE = (n: number, d = 1) => n.toFixed(d).replace(".", ",");

type Depart = "depart" | "looping-vite" | "looping-lent" | "mur-vite" | "mur-lent";

/** Ce que la page expose aux essais (`window.__looping`) : l'état, et de quoi lancer un départ d'essai. */
export interface EtatLooping {
  course: CourseRuban;
  mode: ModeCamera;
  pilote: boolean;
  /** Rejeu de la dernière course propre : temps recalculé, identique ou non (null : pas encore, ou course d'essai non rejouable). */
  verification: { finishMs: number; identique: boolean; ms: number } | null;
  depart(nom: Depart): void;
  basculerPilote(on?: boolean): void;
}

export async function lancerLooping(racine: HTMLElement, params: URLSearchParams, o: OutilsLooping): Promise<void> {
  for (const el of Array.from(racine.children)) (el as HTMLElement).hidden = true;
  const page = document.createElement("div");
  page.id = "looping";
  Object.assign(page.style, { position: "fixed", inset: "0", background: "#7fb2e5", zIndex: "60", touchAction: "none", userSelect: "none" });
  racine.append(page);

  // `&seed=AAAA-MM-JJ` : un circuit long tiré de la graine (cinq ou six figures) ; sans lui, le court circuit d'essai.
  const jour = params.get("seed") ? parseDay(params.get("seed")!) : null;
  const deGraine = jour !== null ? circuitDeGraine(jour) : null;
  const circuit = deGraine ? deGraine.circuit : circuitEssaiMesure();
  const ruban = circuit.ruban;
  const loop = repereNomme(ruban, "looping");
  const mur = repereNomme(ruban, "mur");

  // --- la scène -----------------------------------------------------------------------------------------------------------------------------------------------------
  const renderer = new WebGLRenderer({ antialias: true });
  renderer.toneMapping = NeutralToneMapping;
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  page.append(renderer.domElement);
  Object.assign(renderer.domElement.style, { position: "absolute", inset: "0", width: "100%", height: "100%" });
  const scene = new Scene();
  scene.background = new Color(0x7fb2e5);
  scene.fog = new Fog(0x7fb2e5, 120, 900);
  scene.add(new HemisphereLight(0xffffff, 0x8899aa, 1.5));
  const soleil = new DirectionalLight(0xffffff, 1.8);
  soleil.position.set(0.4, 1, 0.5);
  scene.add(soleil);
  const dessous = new DirectionalLight(0xbfd4ff, 1.1); // la route à l'envers reste lisible
  dessous.position.set(-0.3, -1, -0.4);
  scene.add(dessous);
  scene.add(new AmbientLight(0xffffff, 0.25));
  const sol = new GridHelper(3000, 150, 0x3d5f8f, 0x5d83b5);
  sol.position.set(0, ruban.videY + 12, 300);
  scene.add(sol);
  scene.add(maillageRuban(ruban));
  for (const r of ruban.reperes) {
    if (r.nom === "looping") scene.add(panneau(ruban, r.s - 60, "LOOPING", `entrée ${r.vmin} m/s mini`, "#c0392b"), portique(ruban, r.s - 60));
    if (r.nom === "mur") scene.add(panneau(ruban, r.s - 60, "MUR", `tenue ${r.vmin} m/s mini`, "#6c3fb5"), portique(ruban, r.s - 60));
  }
  const arrivee = repereNomme(ruban, "arrivee");
  scene.add(panneau(ruban, arrivee.s, "ARRIVÉE", "", "#1e8449"), portique(ruban, arrivee.s));
  const voiture = o.voiture();
  voiture.matrixAutoUpdate = false;
  scene.add(voiture);
  const camera = new PerspectiveCamera(70, 1, 0.3, 2500);
  const cam = new CameraRuban();
  const roulis = new Matrix4();
  const dimensionner = () => {
    renderer.setSize(page.clientWidth, page.clientHeight, false);
    camera.aspect = page.clientWidth / Math.max(1, page.clientHeight);
    camera.updateProjectionMatrix();
  };
  addEventListener("resize", dimensionner);
  dimensionner();

  // --- la course -----------------------------------------------------------------------------------------------------------------------------------------------------
  let course = creerCourse(circuit);
  let enregistreur: ReplayRecorder | null = new ReplayRecorder();
  let pilote = params.get("auto") === "1";
  let pied = 0; // pas restants de « pied levé imposé »
  const etat: EtatLooping = {
    course,
    mode: "mixte",
    pilote,
    verification: null,
    depart: (nom) => lancer(nom),
    basculerPilote: (on) => {
      pilote = on ?? !pilote;
      etat.pilote = pilote;
    },
  };
  (window as unknown as { __looping: EtatLooping }).__looping = etat;

  function lancer(nom: Depart): void {
    course = creerCourse(circuit);
    etat.course = course;
    etat.verification = null;
    pied = 0;
    if (nom === "depart") enregistreur = new ReplayRecorder();
    else {
      // Un départ d'essai : la course n'est plus rejouable depuis le départ, et la reprise revient ici.
      enregistreur = null;
      const [s, v, levee] = nom === "looping-vite" ? [loop.s - 40, 58, 0] : nom === "looping-lent" ? [loop.s - 40, 40, 1] : nom === "mur-vite" ? [mur.s - 40, 45, 0] : [mur.s - 40, 18, 1];
      poserSur(course.car, ruban, s, v);
      course.depart = { ...course.car };
      pied = levee ? 120 * 5 : 0;
    }
    cam.reinit();
  }
  if (params.get("essai")) lancer(params.get("essai") as Depart);

  // --- les commandes -------------------------------------------------------------------------------------------------------------------------------------------------
  const touches = new Set<string>();
  addEventListener("keydown", (e) => {
    if (e.repeat) return;
    touches.add(e.code);
    if (e.code === "KeyC") changerCamera();
    if (e.code === "KeyP") etat.basculerPilote();
    if (e.code === "KeyR") reprise = true;
  });
  addEventListener("keyup", (e) => touches.delete(e.code));
  let reprise = false;
  const tactile = { gauche: false, droite: false, gaz: false, frein: false };
  const commande = () => {
    const g = touches.has("ArrowLeft") || touches.has("KeyA") || touches.has("KeyQ") || tactile.gauche;
    const d = touches.has("ArrowRight") || touches.has("KeyD") || tactile.droite;
    const gaz = touches.has("ArrowUp") || touches.has("KeyW") || touches.has("KeyZ") || tactile.gaz;
    const frein = touches.has("ArrowDown") || touches.has("KeyS") || tactile.frein;
    return { steer: (d ? 64 : 0) - (g ? 64 : 0), throttle: gaz ? 64 : 0, brake: frein ? 64 : 0, respawn: 0 };
  };

  // --- l'affichage ---------------------------------------------------------------------------------------------------------------------------------------------------
  const hud = document.createElement("div");
  Object.assign(hud.style, { position: "absolute", left: "10px", top: "10px", color: "#fff", font: "600 15px/1.35 system-ui, sans-serif", textShadow: "0 1px 3px #000, 0 0 2px #000", pointerEvents: "none", maxWidth: "70vw" });
  page.append(hud);
  const jauge = document.createElement("div");
  Object.assign(jauge.style, { position: "absolute", left: "10px", top: "96px", width: "min(320px, 60vw)", height: "14px", background: "rgba(0,0,0,.45)", borderRadius: "7px", overflow: "hidden", pointerEvents: "none" });
  const remplissage = document.createElement("div");
  Object.assign(remplissage.style, { height: "100%", width: "0%", background: "#4cd964" });
  const repere = document.createElement("div");
  Object.assign(repere.style, { position: "absolute", top: "-2px", width: "3px", height: "18px", background: "#fff", display: "none" });
  jauge.append(remplissage, repere);
  page.append(jauge);
  const etiquetteJauge = document.createElement("div");
  Object.assign(etiquetteJauge.style, { position: "absolute", left: "10px", top: "114px", color: "#fff", font: "600 13px/1.2 system-ui, sans-serif", textShadow: "0 1px 3px #000", pointerEvents: "none" });
  page.append(etiquetteJauge);
  const annonce = document.createElement("div");
  Object.assign(annonce.style, { position: "absolute", left: "0", right: "0", top: "30%", textAlign: "center", color: "#fff", font: "800 34px/1.2 system-ui, sans-serif", textShadow: "0 2px 6px #000", pointerEvents: "none" });
  page.append(annonce);

  const barre = document.createElement("div");
  Object.assign(barre.style, { position: "absolute", right: "8px", top: "8px", display: "flex", flexDirection: "column", gap: "6px", alignItems: "flex-end" });
  page.append(barre);
  const bouton = (texte: string, f: () => void) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = texte;
    Object.assign(b.style, { font: "600 13px/1 system-ui, sans-serif", padding: "8px 10px", color: "#2a1e16", background: "rgba(255,246,224,.92)", border: "0", borderRadius: "6px", cursor: "pointer" });
    b.addEventListener("click", (e) => {
      e.stopPropagation();
      f();
      b.blur();
    });
    barre.append(b);
    return b;
  };
  bouton("Départ", () => lancer("depart")).id = "looping-depart";
  bouton("Looping — vite", () => lancer("looping-vite")).id = "looping-looping-vite";
  bouton("Looping — lent (pied levé)", () => lancer("looping-lent")).id = "looping-looping-lent";
  bouton("Mur — vite", () => lancer("mur-vite")).id = "looping-mur-vite";
  bouton("Mur — lent (pied levé)", () => lancer("mur-lent")).id = "looping-mur-lent";
  const boutonPilote = bouton("Pilote automatique : non", () => etat.basculerPilote());
  const boutonCamera = bouton("Caméra : mixte", () => changerCamera());
  function changerCamera(): void {
    cam.mode = MODES_CAMERA[(MODES_CAMERA.indexOf(cam.mode) + 1) % MODES_CAMERA.length]!;
    etat.mode = cam.mode;
    cam.reinit();
  }

  const aide = document.createElement("div");
  Object.assign(aide.style, { position: "absolute", left: "10px", bottom: "8px", color: "#fff", font: "500 12px/1.3 system-ui, sans-serif", textShadow: "0 1px 3px #000", pointerEvents: "none" });
  aide.textContent = "← → direction · ↑ gaz · ↓ frein · R reprise · C caméra · P pilote automatique";
  page.append(aide);
  if (matchMedia("(pointer: coarse)").matches) {
    aide.hidden = true;
    const zone = (texte: string, style: Partial<CSSStyleDeclaration>, cle: keyof typeof tactile) => {
      const z = document.createElement("div");
      z.textContent = texte;
      Object.assign(z.style, { position: "absolute", bottom: "16px", width: "84px", height: "84px", borderRadius: "42px", background: "rgba(255,255,255,.28)", color: "#fff", font: "700 28px/84px system-ui", textAlign: "center", ...style });
      const on = (v: boolean) => (e: Event) => {
        e.preventDefault();
        tactile[cle] = v;
      };
      z.addEventListener("touchstart", on(true), { passive: false });
      z.addEventListener("touchend", on(false));
      z.addEventListener("touchcancel", on(false));
      page.append(z);
    };
    zone("◀", { left: "12px" }, "gauche");
    zone("▶", { left: "108px" }, "droite");
    zone("GAZ", { right: "12px", bottom: "112px" }, "gaz");
    zone("▮▮", { right: "12px" }, "frein");
  }

  // --- la boucle -----------------------------------------------------------------------------------------------------------------------------------------------------
  const rec = () => {
    const c = course.car;
    return { x: c.x, y: c.y, z: c.z, fx: c.fx, fy: c.fy, fz: c.fz, nx: c.nx, ny: c.ny, nz: c.nz, v: c.v };
  };
  let reste = 0;
  let avant = performance.now();
  let messageJusqua = 0;
  let message = "";
  let verifie = false;
  const base = new Matrix4();
  const L = new Vector3();
  const N = new Vector3();
  const F = new Vector3();
  function boucle(maintenant: number): void {
    const dt = Math.min(0.1, (maintenant - avant) / 1000);
    avant = maintenant;
    reste += dt;
    while (reste >= PAS) {
      reste -= PAS;
      let input = pilote ? piloteRuban(course.car, ruban, course.params) : commande();
      if (pied > 0) {
        pied -= 1;
        input = { ...input, throttle: 0 };
      }
      if (reprise) {
        input = { ...input, respawn: 1 };
        reprise = false;
        enregistreur = null; // une reprise change le sens de la course enregistrée : on ne la rejoue pas comme « propre »
      }
      const avantFini = course.finishMs;
      enregistreur?.record(input);
      pasCourse(course, input);
      const c = course.car;
      if (c.mode === 1 && c.air === 0) {
        message = c.decroche === 1 ? "DÉCROCHÉ — trop lent !" : c.decroche === 2 ? "HORS ROUTE" : "BOUT DU RUBAN";
        messageJusqua = maintenant + 1800;
      }
      if (avantFini < 0 && course.finishMs >= 0 && enregistreur && !verifie) {
        // La rediffusion, passée par le texte comme le serveur la recevrait, rejouée : le temps recalculé doit être le même.
        verifie = true;
        const t0 = performance.now();
        const r = rejouerRuban(circuit, decodeReplay(encodeReplay(enregistreur.toReplay(RUBAN_ID))));
        etat.verification = { finishMs: r.finishMs, identique: r.finishMs === course.finishMs && r.empreinte === course.empreinte, ms: performance.now() - t0 };
      }
      if (avantFini >= 0 && course.finishMs < 0) verifie = false;
    }
    // le rendu
    const c = course.car;
    L.set(c.ny * c.fz - c.nz * c.fy, c.nz * c.fx - c.nx * c.fz, c.nx * c.fy - c.ny * c.fx); // gauche = haut × avance
    N.set(c.nx, c.ny, c.nz);
    F.set(c.fx, c.fy, c.fz);
    base.makeBasis(L, N, F).setPosition(c.x, c.y, c.z);
    voiture.matrix.copy(base);
    voiture.matrixWorldNeedsUpdate = true;
    const v = cam.suivre({ x: c.x, y: c.y, z: c.z, fx: c.fx, fy: c.fy, fz: c.fz, nx: c.nx, ny: c.ny, nz: c.nz, v: c.v }, dt);
    camera.position.set(v.px, v.py, v.pz);
    camera.up.set(v.ux, v.uy, v.uz);
    camera.lookAt(v.cx, v.cy, v.cz);
    camera.updateMatrixWorld();
    void roulis;
    renderer.render(scene, camera);
    afficher(maintenant);
    requestAnimationFrame(boucle);
  }

  function afficher(maintenant: number): void {
    const c = course.car;
    // Le looping se juge à l'entrée (après, la vitesse baisse en montant : c'est normal) ; le mur se juge tant qu'on y roule.
    const suivant = ruban.reperes.find((r) => (r.nom === "looping" ? r.s > c.s : r.nom === "mur" && r.fin > c.s) && r.s - c.s < 260) ?? null;
    const lignes = [
      `${FRANCE(c.v * 3.6, 0)} km/h  (${FRANCE(c.v, 0)} m/s)   appui ${FRANCE(c.appui / 24.6, 1)} g`,
      `${FRANCE(c.tick / 120, 2)} s${course.finishMs >= 0 ? `  ·  ARRIVÉE ${FRANCE(course.finishMs / 1000, 2)} s` : ""}  ·  reprises ${course.respawns}${course.splits.length ? `  ·  point ${FRANCE(course.splits[0]! / 1000, 2)} s` : ""}`,
      etat.verification ? `Rejeu du serveur : ${FRANCE(etat.verification.finishMs / 1000, 2)} s — ${etat.verification.identique ? "IDENTIQUE ✔" : "DIFFÉRENT ✘"} (${FRANCE(etat.verification.ms, 1)} ms)` : enregistreur ? "course propre (rejouable)" : "départ d'essai : pas de rejeu",
    ];
    if (deGraine) lignes.unshift(`graine ${params.get("seed")} : ${deGraine.figures.map((f) => (f === "looping" ? "looping" : f === "mur" ? "mur" : "virage")).join(" · ")}`);
    hud.textContent = lignes.join("\n");
    hud.style.whiteSpace = "pre";
    if (suivant && suivant.vmin > 0) {
      const max = 80;
      jauge.style.display = "block";
      etiquetteJauge.style.display = "block";
      remplissage.style.width = `${Math.max(0, Math.min(100, (c.v / max) * 100))}%`;
      remplissage.style.background = c.v >= suivant.vmin ? "#4cd964" : "#ff453a";
      repere.style.display = "block";
      repere.style.left = `${(suivant.vmin / max) * 100}%`;
      const ou = suivant.s - c.s;
      etiquetteJauge.textContent = suivant.nom === "looping" ? `Looping dans ${FRANCE(ou, 0)} m — à l'entrée, il faut ${suivant.vmin} m/s` : `Mur ${ou > 0 ? `dans ${FRANCE(ou, 0)} m` : "en cours"} — pour y tenir, il faut ${suivant.vmin} m/s`;
    } else {
      jauge.style.display = "none";
      etiquetteJauge.style.display = "none";
    }
    annonce.textContent = maintenant < messageJusqua ? message : pied > 0 ? "pied levé imposé" : "";
    boutonPilote.textContent = `Pilote automatique : ${pilote ? "oui" : "non"}`;
    boutonCamera.textContent = `Caméra : ${cam.mode === "lie" ? "liée à la route" : cam.mode === "horizon" ? "horizon fixe" : "mixte"}`;
  }
  requestAnimationFrame(boucle);
}
