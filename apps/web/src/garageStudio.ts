// Lot 40c — la lumière de présentation du Garage, **au Garage seulement** : une lumière principale (chaude, de trois quarts avant), une lumière de contour (froide, de
// derrière) qui dessine l'arête du toit et des ailes : on voit les volumes de la tôle. Montée à l'ouverture du Garage (et du menu de CrazyGames), retirée à sa fermeture :
// en course, la lumière reste celle du thème. Chargée à la demande. Rendu seul.
// **Lot TCG5 (décision de Nathan) : plus de plateau** — le sol miroir (`Reflector`) redessinait la scène et faisait ramer les téléphones (la qualité automatique
// tombait au plus bas) ; la voiture est posée sur la route, à sa place de départ.
import { DirectionalLight, Group, type Scene } from "three";

export interface Studio {
  /** Ajoute les lumières à la scène courante. */
  monter(): void;
  /** Place le tout autour de la voiture (`x, y, z` : sa position) ; si la scène a changé depuis le montage, le studio y passe. */
  placer(x: number, y: number, z: number): void;
  /** Retire tout de la scène. */
  demonter(): void;
  readonly monte: boolean;
}

/**
 * `scene` : la scène **courante** du jeu (une fonction : la qualité automatique reconstruit la scène après le lancement ; le studio se remonte dans la nouvelle au
 * `placer` suivant, au lieu de rester dans l'ancienne, libérée).
 */
export function creerStudio(scene: () => Scene): Studio {
  let groupe: Group | null = null;
  let sceneMontee: Scene | null = null;
  const cible = new Group();
  return {
    get monte() {
      return !!groupe;
    },
    monter() {
      if (groupe) return;
      const g = new Group();
      // La lumière principale : chaude, haute, de trois quarts avant ; elle sculpte le capot, les ailes et le flanc.
      const principale = new DirectionalLight(0xfff0dc, 2.6);
      principale.position.set(-4.5, 6.5, 5.5);
      principale.target = cible;
      // Le contour : froid, bas, de derrière (de l'autre côté) ; il fait lire le haut du toit, les épaules et le becquet.
      const contour = new DirectionalLight(0xa9c8ff, 2.2);
      contour.position.set(5, 3.2, -6.5);
      contour.target = cible;
      g.add(principale, contour, cible);
      groupe = g;
      sceneMontee = scene();
      sceneMontee.add(g);
    },
    placer(x, y, z) {
      if (!groupe) return;
      if (sceneMontee !== scene()) {
        this.demonter();
        this.monter();
      }
      groupe!.position.set(x, y, z);
      cible.position.set(0, 0.6, 0); // relatif au groupe : la voiture
    },
    demonter() {
      if (!groupe) return;
      sceneMontee?.remove(groupe);
      sceneMontee = null;
      groupe = null;
    },
  };
}
