import type { ThemeTower } from "@cdj/tower-sim";
import type { Box8 } from "@cdj/tower-sim/lab/pieces";
import { centreDesYeux, type Expression, type Genre, type Niveau, type PaletteTheme } from "@cdj/visuels/blocs";
import { boucheDe, disposerYeuxJouet, formeDe, PIECES_JOUETS } from "@cdj/visuels/jouets";
import { DECALAGE_OMBRE, imageCorps, imageOmbre, type Lisere } from "@cdj/visuels/jouets/canvas";
import { maillageImage, matiereImage, VisageJouet } from "@cdj/visuels/jouets/three";
import { Group, Mesh } from "three";
import { chargerDecorJouet } from "./decor";

// Lot DA3 — le style « jouets » de la scène de Tower : les pièces, leur ombre, la plateforme, la visée et les décors du Port et de la Nuit. **Affichage seulement** ; chargé à la demande, jamais sur la production
// (`jeu.ts`). La forme dessinée est celle des boîtes de la physique : bords exacts, seuls les coins sont arrondis.

const boite = (l: number, h: number): Box8[] => [{ cx: 0, cy: 0, hw: l * 4, hh: h * 4 }];

/** Les yeux, la bouche et l'ombre d'une pièce, à poser à chaque image. */
export interface VisagePose {
  appliquer(x: Expression, t: number, genre: Genre, niveau: Niveau, angle: number): void;
}

export interface Demande {
  bs: readonly Box8[];
  couleur: string;
  lisere: Lisere | null;
  echelle: number;
  phase: number;
  id: number;
}

export function creerJouets(theme: ThemeTower, palette: PaletteTheme) {
  const couleurs = PIECES_JOUETS[theme];
  return {
    theme,
    couleurs,
    /** La pièce : son corps (une seule image), son visage et son ombre, dans un groupe dont l'origine est le centre de masse. */
    piece(d: Demande, px: number, ombres: () => boolean): { groupe: Group; yeux: VisagePose } {
      const groupe = new Group();
      const forme = formeDe(d.bs);
      groupe.add(maillageImage(imageCorps(forme, d.couleur, px, d.lisere), 0.01));
      // L'ombre : derrière TOUTES les pièces (le groupe est à z = 1 + id × 0,05), décalée vers le bas et la droite dans le monde même quand la pièce tourne.
      const ombre = new Group();
      ombre.add(maillageImage(imageOmbre(forme, Math.min(px, 40)), 0));
      ombre.position.z = -0.4 - d.id * 0.05;
      groupe.add(ombre);
      const centre = centreDesYeux(d.bs);
      const visage = new VisageJouet(groupe, 0.02);
      return {
        groupe,
        yeux: {
          appliquer(x, t, genre, niveau, angle) {
            visage.appliquer(disposerYeuxJouet(centre.x, centre.y, d.echelle, x, boucheDe(genre, niveau), t, d.phase));
            const c = Math.cos(angle);
            const s = Math.sin(angle);
            ombre.position.x = DECALAGE_OMBRE.x * c + DECALAGE_OMBRE.y * s;
            ombre.position.y = -DECALAGE_OMBRE.x * s + DECALAGE_OMBRE.y * c;
            ombre.visible = ombres();
          },
        },
      };
    },
    /** La plateforme de bois et son pilier : le dessus est exactement à y = 0, comme le collider. */
    plateforme(demi: number, px: number, z: number, zPilier: number): Mesh[] {
      const bois = theme === "port" ? "#BC804A" : palette.plateforme;
      const socle = theme === "port" ? "#8E5E3E" : palette.pilier;
      const poser = (m: Mesh, x: number, y: number, zz: number): Mesh => {
        m.position.set(m.position.x + x, m.position.y + y, zz);
        return m;
      };
      const vis = imageCorps(formeDe(boite(0.26, 0.26)), "#FFD878", px);
      return [
        poser(maillageImage(imageCorps(formeDe(boite(3, 1.5)), socle, px), 0), 0, -1.75, zPilier),
        poser(maillageImage(imageCorps(formeDe(boite(2 * demi, 1.2)), bois, px), 0), 0, -0.6, z),
        ...[-1, 1].map((c) => poser(maillageImage(vis, 0), c * (demi - 0.45), -0.55, z + 0.1)),
      ];
    },
    /** La place d'arrivée de la pièce en main : la même forme, en verre dépoli. */
    arrivee(bs: readonly Box8[], px: number): Mesh {
      const m = maillageImage(imageCorps(formeDe(bs), "#FFFFFF", px), 0);
      const verre = matiereImage(imageCorps(formeDe(bs), "#FFFFFF", px).canvas).clone();
      verre.opacity = 0.42;
      m.material = verre;
      return m;
    },
    /** Une traînée de rafale, une goutte d'eau : un galet blanc étiré. */
    galet(l: number, h: number, opacite: number): Mesh {
      const i = imageCorps(formeDe(boite(l, h)), "#FFFFFF", 48);
      const m = maillageImage(i, 0);
      const mat = matiereImage(i.canvas).clone();
      mat.opacity = opacite;
      m.material = mat;
      m.position.set(0, 0, 0);
      return m;
    },
    /** Le décor du thème (`null` : ce thème garde son ancien décor, refait au lot suivant). */
    decor: () => chargerDecorJouet(theme),
  };
}
export type Jouets = ReturnType<typeof creerJouets>;
