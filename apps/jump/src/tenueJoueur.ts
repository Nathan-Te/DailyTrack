import { Mesh, MeshBasicMaterial, type Object3D } from "three";
import { PIEDS_ASSOMBRIS } from "@cdj/visuels/plateformes/three";

// Lot JCG7 — **la tenue du personnage** (affichage seul) : la teinte du corps et des pieds, et les yeux de base, d'un personnage de `creerPersonnage` (`@cdj/visuels`, non modifié). Une seule règle pour
// le personnage de la course (`scene.ts`) et celui du menu et de l'écran Look (`apparence/course-lookPortrait.ts`) : ce qu'on voit hors de la course est exactement celui du jeu.

/** La couleur des pieds d'un corps : la formule de `@cdj/visuels` (au bit près). */
export function piedsDe(c: number): number {
  const m = (s: number) => Math.round(((c >> s) & 255) + (0 - ((c >> s) & 255)) * PIEDS_ASSOMBRIS) << s;
  return m(16) | m(8) | m(0);
}

/**
 * Lot JCG8 — **le cerne du corps** : sur le Désert seulement (un personnage créé avec `contour`), un corps qui n'est pas le jaune de départ garde son cerne sombre (celui du thème) ; le jaune de départ
 * (`teinte` nulle ou égale à la couleur de base) n'en a pas (il tient 3:1 sur les sols). Ailleurs le personnage n'a pas de cerne : rien à montrer.
 */
export const cerneVisible = (teinte: number | null, couleurDeBase: number): boolean => teinte !== null && teinte !== couleurDeBase;

export interface TenueJoueur {
  /** Reteinte le corps et les pieds (`null` : la couleur de départ). */
  teinter(couleur: number | null): void;
  /** Montre ou cache les yeux du personnage (des yeux du look les remplacent). */
  yeuxDeBase(visibles: boolean): void;
}

/** Relève une fois les matériaux du corps (la couleur de départ), des yeux (blanc et pupille) et des pieds (le reste) du groupe du personnage. */
export function tenueDuJoueur(groupe: Object3D, couleurDeBase: number): TenueJoueur {
  const corps: MeshBasicMaterial[] = [];
  const pieds: MeshBasicMaterial[] = [];
  const yeux: Mesh[] = [];
  const cernes: Mesh[] = [];
  groupe.traverse((o) => {
    if (o instanceof Mesh && o.userData.cerne) cernes.push(o);
    if (!(o instanceof Mesh) || !(o.material instanceof MeshBasicMaterial) || o.userData.cerne) return;
    const c = o.material.color.getHex();
    if (c === couleurDeBase) corps.push(o.material);
    else if (c === 0xffffff || c === 0x101820) yeux.push(o);
    else pieds.push(o.material);
  });
  for (const c of cernes) c.visible = false; // le jaune de départ n'a pas de cerne
  return {
    teinter(teinte) {
      const couleur = teinte ?? couleurDeBase;
      for (const c of cernes) c.visible = cerneVisible(teinte, couleurDeBase);
      for (const m of corps) m.color.setHex(couleur);
      for (const m of pieds) m.color.setHex(piedsDe(couleur));
    },
    yeuxDeBase(visibles) {
      for (const m of yeux) m.visible = visibles;
    },
  };
}
