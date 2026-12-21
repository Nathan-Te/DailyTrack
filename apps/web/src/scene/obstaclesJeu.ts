// Lot TM2 — **le rendu des obstacles animés**, chargé à la demande (`import()` de `main.ts`, seulement pour un circuit qui en porte : le premier chargement ne le contient jamais, budget
// `track.jsCss`). Un groupe d'objets de la scène par obstacle, animé sur l'horloge du circuit (`CarState.tick`, jamais un temps d'affichage : ce que l'on voit est ce que la collision lit).
// Présentation seule : rien ici n'écrit la simulation.
//
// La lisibilité (règle du lot) : **le rythme se lit avant d'y arriver** — un portique au-dessus de la route porte des feux (rouge : dangereux ; orange : ça va se refermer ; vert : on passe),
// un panneau jaune, 48 m avant, dit de quel obstacle il s'agit et son rythme (un à trois points : vif, moyen, lent) ; **les pièces se dessinent à la hauteur où elles blessent** (`niveauVisible` :
// la barre est à 1,8 m du sol au seuil de danger, le piston dépasse de 0,5 m, le tablier est à 40° — la voiture n'est jamais touchée par un objet qui paraît loin d'elle). **Un obstacle ne barre
// qu'une part de la route** (`partBarree`) : le passage libre est vide, sans rien dessiné dessus. Aucun texte à l'écran : les feux, le son et le panneau suffisent.
import { BoxGeometry, CanvasTexture, Group, Mesh, MeshBasicMaterial, PlaneGeometry, RepeatWrapping, SRGBColorSpace, type BufferGeometry } from "three";
import { CELL, canonP, obstacleLevel, obstacleSignal, obstaclesOf, partBarree, voieDePiston, type Obstacle, type Signal, type Track } from "@cdj/sim";
import { repereBloc } from "./outils";

/** Couleurs : jaune de chantier et noir (la voiture est orange, les plaques d'effet violette, cyan, bleue, rose, verte : jamais ces teintes), acier, feux. */
export const COULEURS_OBSTACLE = { jaune: 0xf5c400, noir: 0x1b1d21, acier: 0x8996a6, acierSombre: 0x4b5563, fosse: 0x090a0d } as const;
const LAMPES = [
  { allume: 0xff3b2d, eteint: 0x3a0f0b },
  { allume: 0xffb020, eteint: 0x3a2a0a },
  { allume: 0x39e06a, eteint: 0x0c3016 },
] as const;

/** Hauteur de la barre au sol (m, son centre) : 1,8 m au seuil de danger (le toit de la voiture est à 1,4 m), 6 m ouverte, 0,9 m fermée. */
export function niveauVisible(niveau: number, seuil: number, ouvert: number, auSeuil: number, ferme: number): number {
  const s = Math.max(0.01, Math.min(0.99, seuil / 100));
  return niveau <= s ? ouvert + (auSeuil - ouvert) * (niveau / s) : auSeuil + (ferme - auSeuil) * ((niveau - s) / (1 - s));
}

const boite = new BoxGeometry(1, 1, 1);
const plan = new PlaneGeometry(1, 1);

function materiau(couleur: number): MeshBasicMaterial {
  return new MeshBasicMaterial({ color: couleur });
}

/** La texture à bandes jaunes et noires (une pour tous les obstacles). */
function textureBandes(): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 16;
  const g = c.getContext("2d")!;
  g.fillStyle = "#f5c400";
  g.fillRect(0, 0, 64, 16);
  g.fillStyle = "#1b1d21";
  for (let i = -1; i < 5; i++) {
    g.beginPath();
    g.moveTo(i * 16, 16);
    g.lineTo(i * 16 + 8, 16);
    g.lineTo(i * 16 + 24, 0);
    g.lineTo(i * 16 + 16, 0);
    g.fill();
  }
  const t = new CanvasTexture(c);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.colorSpace = SRGBColorSpace;
  return t;
}

/** Le panneau : un carré jaune bordé de noir, le pictogramme de l'obstacle et le rythme en points (un vif, deux moyen, trois lent). */
function textureSigne(o: Obstacle): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = "#1b1d21";
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = "#f5c400";
  g.fillRect(6, 6, 116, 116);
  g.strokeStyle = g.fillStyle = "#1b1d21";
  g.lineWidth = 7;
  g.lineCap = "round";
  g.beginPath();
  switch (o.kind) {
    case "barriere": // une barre entre deux poteaux, qui ne ferme pas toute la route
      g.moveTo(26, 94);
      g.lineTo(26, 36);
      g.moveTo(80, 94);
      g.lineTo(80, 36);
      g.moveTo(26, 52);
      g.lineTo(80, 52);
      break;
    case "pistons": // deux colonnes de hauteurs différentes, et le passage libre à côté
      for (const [x, h] of [[34, 30], [64, 52]] as const) {
        g.moveTo(x, 94);
        g.lineTo(x, 94 - h);
      }
      break;
    case "portes": // un vantail qui coulisse, le passage libre à côté
      g.moveTo(22, 90);
      g.lineTo(22, 34);
      g.lineTo(70, 34);
      g.lineTo(70, 90);
      break;
    case "levis": // un tablier levé
      g.moveTo(24, 92);
      g.lineTo(100, 40);
      g.moveTo(24, 92);
      g.lineTo(104, 92);
      break;
  }
  g.stroke();
  for (let i = 0; i < 4 - o.rythme; i++) {
    g.beginPath();
    g.arc(64 + (i - (3 - o.rythme) / 2) * 18, 110, 5, 0, Math.PI * 2);
    g.fill();
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

interface Pieces {
  o: Obstacle;
  groupe: Group;
  /** Chaque panneau de feux : ses trois lampes (matériau rouge, orange, vert) ; une pour tous (une par voie de pistons). */
  feux: MeshBasicMaterial[][];
  signal: Signal[];
  anime: (tick: number) => void;
}

function pose(groupe: Group, g: BufferGeometry, m: MeshBasicMaterial, x: number, y: number, z: number, sx: number, sy: number, sz: number): Mesh {
  const mesh = new Mesh(g, m);
  mesh.position.set(x, y, z);
  mesh.scale.set(sx, sy, sz);
  groupe.add(mesh);
  return mesh;
}

export interface ObstaclesVue {
  groupe: Group;
  /** Place chaque obstacle à l'horloge `tick` (fractionnaire : l'interpolation de l'affichage) ; renvoie le signal du plus proche obstacle devant la voiture. */
  animer(tick: number): void;
  /** Les obstacles et, pour chacun, le signal affiché au dernier `animer` (lecture seule : le son et les annonces). */
  readonly obstacles: readonly { o: Obstacle; signal: Signal; x: number; z: number }[];
  liberer(): void;
}

/** La vue des obstacles d'un circuit ; `null` s'il n'en porte pas. */
export function creerObstacles(track: Track): ObstaclesVue | null {
  const liste = obstaclesOf(track);
  if (liste.length === 0) return null;
  const racine = new Group();
  racine.name = "obstacles";
  const bandes = textureBandes();
  bandes.repeat.set(6, 1);
  const matBandes = new MeshBasicMaterial({ map: bandes });
  const mAcier = materiau(COULEURS_OBSTACLE.acier);
  const mSombre = materiau(COULEURS_OBSTACLE.acierSombre);
  const mJaune = materiau(COULEURS_OBSTACLE.jaune);
  const mFosse = materiau(COULEURS_OBSTACLE.fosse);
  const jetables: { dispose(): void }[] = [bandes, matBandes, mAcier, mSombre, mJaune, mFosse];
  const pieces: Pieces[] = [];
  const infos: { o: Obstacle; signal: Signal; x: number; z: number }[] = [];

  for (const o of liste) {
    const b = o.b;
    const r = repereBloc(b, 0);
    const groupe = new Group();
    groupe.position.set(r.o[0], r.o[1], r.o[2]);
    groupe.rotation.y = Math.atan2(r.f[0], r.f[2]);
    racine.add(groupe);
    const w = o.largeur;
    const feux: MeshBasicMaterial[][] = [];
    const rond = (): MeshBasicMaterial[] => {
      const lot = LAMPES.map((l) => materiau(l.eteint));
      jetables.push(...lot);
      return lot;
    };

    // --- Le portique et ses feux (devant l'obstacle ; le pont-levis : au bord de sa cellule) ---
    const zp = o.kind === "levis" ? -1.2 : o.q0 - 2.2;
    pose(groupe, boite, mSombre, -(w / 2 + 0.7), 3.1, zp, 0.5, 6.2, 0.5);
    pose(groupe, boite, mSombre, w / 2 + 0.7, 3.1, zp, 0.5, 6.2, 0.5);
    pose(groupe, boite, matBandes, 0, 6.2, zp, w + 2.2, 0.55, 0.6);
    const barre = partBarree(o);
    const milieu = (barre.de + barre.a) / 2;
    const longueurBarre = barre.a - barre.de;
    const centres = o.kind === "pistons" ? [0, 1].map((v) => (voieDePiston(o, v).de + voieDePiston(o, v).a) / 2) : [milieu];
    for (const cx of centres) {
      const lot = rond();
      feux.push(lot);
      pose(groupe, boite, mFosse, cx, 4.5, zp - 0.1, 1.5, 3.2, 0.3);
      lot.forEach((m, i) => pose(groupe, boite, m, cx, 5.4 - i * 0.95, zp - 0.3, 0.8, 0.8, 0.1));
    }

    // --- Le panneau de rythme, 48 m avant (à droite : le côté où l'on lit) ---
    const signe = textureSigne(o);
    const mSigne = new MeshBasicMaterial({ map: signe });
    jetables.push(signe, mSigne);
    pose(groupe, boite, mSombre, -(w / 2 + 2.2), 1.4, -1.5 * CELL, 0.2, 2.8, 0.2);
    const carre = pose(groupe, plan, mSigne, -(w / 2 + 2.2), 3.6, -1.5 * CELL - 0.15, 3, 3, 1);
    carre.rotation.y = Math.PI;
    mSigne.side = 2; // double face

    // --- La pièce qui bouge ---
    let anime: (tick: number) => void;
    if (o.kind === "barriere") {
      pose(groupe, boite, mAcier, barre.de - 0.1, 1.6, (o.q0 + o.q1) / 2, 0.5, 3.2, 0.7);
      pose(groupe, boite, mAcier, barre.a + 0.1, 1.6, (o.q0 + o.q1) / 2, 0.5, 3.2, 0.7);
      const barreMobile = pose(groupe, boite, matBandes, milieu, 3, (o.q0 + o.q1) / 2, longueurBarre + 0.4, 0.55, o.q1 - o.q0);
      anime = (tick) => {
        barreMobile.position.y = niveauVisible(obstacleLevel(o, tick), o.seuil, 6, 1.8, 0.9);
      };
    } else if (o.kind === "pistons") {
      const colonnes = [0, 1].map((v) => {
        const { de, a } = voieDePiston(o, v);
        const l = a - de - 0.4;
        pose(groupe, boite, mFosse, (de + a) / 2, 0.03, (o.q0 + o.q1) / 2, l + 0.3, 0.06, o.q1 - o.q0);
        const colonne = pose(groupe, boite, mAcier, (de + a) / 2, 0, (o.q0 + o.q1) / 2, l, 1, o.q1 - o.q0 - 0.6);
        const tete = pose(groupe, boite, matBandes, (de + a) / 2, 0, (o.q0 + o.q1) / 2, l, 0.18, o.q1 - o.q0 - 0.6);
        return { v, colonne, tete };
      });
      anime = (tick) => {
        for (const { v, colonne, tete } of colonnes) {
          const h = Math.max(0.02, niveauVisible(obstacleLevel(o, tick, v), o.seuil, 0, 0.5, 2.2));
          colonne.scale.y = h;
          colonne.position.y = h / 2;
          tete.position.y = h + 0.09;
        }
      };
    } else if (o.kind === "portes") {
      const z = (o.q0 + o.q1) / 2;
      const vantail = pose(groupe, boite, matBandes, 0, 1.4, z, 1, 2.8, o.q1 - o.q0);
      // Le bord d'où le vantail coulisse : du côté barré (à droite si le passage libre est à gauche).
      const bord = o.libre === 0 ? barre.de : barre.a;
      const sens = o.libre === 0 ? 1 : -1;
      pose(groupe, boite, mSombre, bord - sens * 0.6, 1.5, z, 1.2, 3, o.q1 - o.q0 + 0.6);
      anime = (tick) => {
        // Le vantail avance du bord barré de `niveau × la part barrée` : sa pointe est là où la collision la lit (`seuilDe`) ; le reste de la route est libre.
        const n = Math.max(0.02, obstacleLevel(o, tick)) * longueurBarre;
        vantail.scale.x = n;
        vantail.position.x = bord + (sens * n) / 2;
      };
    } else {
      // Pont-levis : le tablier est charnière au bord d'entrée de sa cellule (q = 0) ; il se lève devant la voiture. Dessous, un fossé noir que le tablier cache quand il est baissé.
      pose(groupe, boite, mFosse, milieu, 0.04, CELL / 2, longueurBarre - 0.3, 0.08, CELL - 0.4);
      // Le reste du tablier est fixe : c'est le passage libre.
      const libreLong = w - longueurBarre;
      const libreMilieu = o.libre === 0 ? barre.a + libreLong / 2 : barre.de - libreLong / 2;
      pose(groupe, boite, mAcier, libreMilieu, 0.1, CELL / 2, libreLong - 0.1, 0.2, CELL - 0.3);
      const charniere = new Group();
      charniere.position.set(0, 0.16, 0);
      groupe.add(charniere);
      const tablier = pose(charniere, boite, matBandes, milieu, 0.18, CELL / 2, longueurBarre - 0.2, 0.36, CELL - 0.3);
      jetables.push(matBandes);
      anime = (tick) => {
        charniere.rotation.x = -niveauVisible(obstacleLevel(o, tick), o.seuil, 0, 0.7, 1.35);
      };
      void tablier;
    }
    pieces.push({ o, groupe, feux, signal: feux.map(() => 0 as Signal), anime });
    infos.push({ o, signal: 0, x: r.o[0], z: r.o[2] });
  }

  const vue: ObstaclesVue = {
    groupe: racine,
    obstacles: infos,
    animer(tick) {
      pieces.forEach((p, i) => {
        p.anime(tick);
        const entier = Math.floor(tick);
        p.feux.forEach((lot, voie) => {
          const s = obstacleSignal(p.o, entier, p.o.kind === "pistons" ? voie : 0);
          p.signal[voie] = s;
          lot[0]!.color.setHex(s === 2 ? LAMPES[0].allume : LAMPES[0].eteint);
          lot[1]!.color.setHex(s === 1 ? LAMPES[1].allume : LAMPES[1].eteint);
          lot[2]!.color.setHex(s === 0 ? LAMPES[2].allume : LAMPES[2].eteint);
        });
        infos[i]!.signal = p.signal[Math.min(1, p.signal.length - 1)]!;
      });
    },
    liberer() {
      racine.removeFromParent();
      racine.traverse((m) => {
        const mesh = m as Mesh;
        if (mesh.isMesh && mesh.geometry !== boite && mesh.geometry !== plan) mesh.geometry.dispose();
      });
      for (const j of jetables) j.dispose();
    },
  };
  return vue;
}

/** Le décalage latéral de la voiture dans le repère d'un obstacle (m, positif à gauche) : le son et l'avertissement suivent la voie où l'on est. */
export function decalage(o: Obstacle, x: number, z: number): number {
  const b = o.b;
  return canonP(b.dir, x - b.cx * CELL, z - b.cz * CELL) - CELL / 2;
}
