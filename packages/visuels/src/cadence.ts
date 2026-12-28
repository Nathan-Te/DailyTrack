// Lot VP2 — la cadence d'affichage et le passage au palier léger d'une scène (Tower, décors de Jump) : pur, testé. Affichage seulement : rien n'en retourne dans une simulation.
// La moyenne se fait sur le TEMPS (pas sur le nombre d'images) : un appareil très lent bascule aussi vite qu'un autre. Une image de plus de 0,1 s compte pour 0,1 s : un appareil sous 10 images par
// seconde est donc vu, et un retour d'onglet (une seule longue image) ne suffit pas.

/** En dessous de 45 images par seconde… */
const LENTE = 1 / 45;
/** … pendant ce temps de suite (s). */
export const PATIENCE = 2;
/** Le temps sur lequel la durée d'une image est lissée (s). */
const LISSAGE = 0.25;

export class Cadence {
  /** La durée lissée d'une image (s). */
  duree = 1 / 60;
  leger = false;
  private lent = 0;

  /** Une image de `dt` secondes. Rend vrai une seule fois : l'image où il faut passer au palier léger (jusqu'à la fin de la page : jamais d'aller et retour). */
  image(dt: number): boolean {
    if (dt <= 0) return false;
    dt = Math.min(dt, 0.1);
    this.duree += (dt - this.duree) * (1 - Math.exp(-dt / LISSAGE));
    this.lent = this.duree > LENTE ? this.lent + dt : 0;
    if (this.leger || this.lent < PATIENCE) return false;
    return (this.leger = true);
  }
}

/** Les pixels dessinés par pixel CSS. Léger : `fin` sur un écran plus fin que cela ; les trois quarts sur un écran ordinaire, où `fin` n'enlèverait rien. */
export const densite = (ecran: number, leger: boolean, fin = 1.25): number => (leger ? (ecran > fin ? fin : 0.75 * ecran) : Math.min(ecran, 2));
