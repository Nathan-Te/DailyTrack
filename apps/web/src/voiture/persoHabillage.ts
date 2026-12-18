// Lot TCG11c — **ce que les pièces équipées changent à la construction d'une voiture** : la couleur, le kit, la forme des jantes et l'extension du nuanceur. `construireVoiture` reçoit le
// résultat (`Habillage`, `modele.ts`) ; une voiture aux pièces de départ n'en reçoit aucun et reste exactement celle d'avant. Chargé à la demande (avec les pièces). Rendu seul.
import type { PiecesEquipees } from "@cdj/sim";
import { COULEURS_PIECES, PIECES_PAR_DEFAUT } from "@cdj/sim";
import type { Texture } from "three";
import type { Habillage } from "./modele";
import { COMPATIBILITE, FINITIONS, couleursNumero, hexPeinture, lisereDe, secondeAuto, teintesAuto } from "./persoDonnees";
import { extensionLivree, bandeGrande, type ReglagesNuanceur } from "./persoNuanceur";
import { piedPareBrise, poserKit, sansOrigine, zoneCapot, zoneToit } from "./persoKit";
import { FINIS_JANTES, JANTES_FORMES } from "./persoRoues";

/** Les champs qui changent la construction de la voiture (les flammes, la plaque, la traînée et le klaxon se posent à part). */
const CHAMPS = [
  "peinture", "finition", "deuxTons", "couleur2", "livree", "teinte1", "teinte2", "numeroZone", "numeroTaille", "police", "stickerP", "stickerM", "stickerC", "stickerT", "stickerA",
  "autocollantTaille", "aileron", "lame", "jupes", "capot", "echappement", "roue", "janteFini", "jantes",
] as const satisfies readonly (keyof PiecesEquipees)[];

/** La clé de la voiture : les pièces qui la construisent autrement (vide : celles de départ). */
export function cleHabillage(p: PiecesEquipees | null): string {
  if (!p) return "";
  return CHAMPS.filter((c) => p[c] !== PIECES_PAR_DEFAUT[c])
    .map((c) => `${c}=${p[c]}`)
    .join(";");
}

/** La couleur de la caisse d'après les pièces ; `null` : celle choisie pour la voiture. */
export const peintureDe = (p: PiecesEquipees | null): number | null => (p && p.peinture !== "voiture" && (COULEURS_PIECES as readonly string[]).includes(p.peinture) ? hexPeinture(p.peinture, 0) : null);

const RANG_LIVREE = ["aucune", "flammes", "damier", "degrade", "rallye", "camouflage", "eclaboussures", "tigre", "circuit", "pixels", "vagues", "eclairs", "vitesse"];
const RANG_ZONE = ["plaques", "portieres", "capot", "toit", "aileron"];
const RANG_POLICE = ["classique", "carree", "pochoir"];
const RANG_DEUX = ["aucun", "toit", "capot", "bas"];
/** Hauteur (m) d'un grand numéro, par emplacement et par taille. */
export const HAUTEURS_NUMERO: Readonly<Record<string, Readonly<Record<string, number>>>> = {
  petit: { portieres: 0.28, capot: 0.36, toit: 0.3, aileron: 0.13 },
  moyen: { portieres: 0.38, capot: 0.52, toit: 0.42, aileron: 0.17 },
  grand: { portieres: 0.5, capot: 0.7, toit: 0.58, aileron: 0.23 },
};
/** Côté (m) d'un autocollant, par taille : portière, malle, capot, toit, aileron. */
export const TAILLES_AUTOCOLLANT: Readonly<Record<string, readonly number[]>> = {
  petit: [0.38, 0.28, 0.4, 0.34, 0.18],
  moyen: [0.52, 0.38, 0.6, 0.48, 0.24],
  grand: [0.68, 0.48, 0.82, 0.64, 0.32],
};
const EMPLACEMENTS = ["stickerP", "stickerM", "stickerC", "stickerT", "stickerA"] as const;

export interface OptionsHabillage {
  pieces: PiecesEquipees;
  /** La couleur de la caisse (celle des pièces, sinon celle choisie pour la voiture) et son identifiant de peinture (pour le liseré). */
  couleur: number;
  idCouleur: string;
  /** Dessine un autocollant dans une case de 64 px (`piecesAspect.ts`). */
  dessiner(x: CanvasRenderingContext2D, id: string): void;
}

/** L'habillage d'une voiture d'après les pièces équipées ; `undefined` : rien à changer à sa construction. */
export function habillage(o: OptionsHabillage): Habillage | undefined {
  const p = o.pieces;
  if (!cleHabillage(p)) return undefined;
  const fini = FINITIONS[p.finition] ?? FINITIONS.brillant!;
  const lisere = lisereDe(o.idCouleur, p.finition);
  const deuxTons = Math.max(0, RANG_DEUX.indexOf(p.deuxTons)) as 0 | 1 | 2 | 3;
  const livree = Math.max(0, RANG_LIVREE.indexOf(p.livree));
  const zoneNumero = Math.max(0, RANG_ZONE.indexOf(p.numeroZone));
  const police = Math.max(0, RANG_POLICE.indexOf(p.police)) as 0 | 1 | 2;
  // Les autocollants passent par l'extension dès qu'ils sortent de la livrée d'avant (petits, portière et malle, sans grand numéro sur la portière).
  const portes = EMPLACEMENTS.filter((c) => p[c] !== "aucun");
  const grands = portes.length > 0 && (p.autocollantTaille !== "petit" || zoneNumero === 1 || portes.some((c) => c !== "stickerP" && c !== "stickerM"));
  const forme = JANTES_FORMES[p.roue];
  const finiJante = FINIS_JANTES[p.janteFini];
  const peint = !!(fini.rang || deuxTons || livree || zoneNumero || grands || lisere !== null);
  const compat = (plan: { id: keyof typeof COMPATIBILITE }) => COMPATIBILITE[plan.id];
  let aile: ReturnType<typeof poserKit> = null;
  return {
    sans: (plan) => sansOrigine(p, compat(plan)),
    kit: (pieces, plan, c) => {
      aile = poserKit(pieces, plan, c, p, compat(plan));
    },
    roue: (r) => {
      if (finiJante) r.metal = { ...r.metal, ...finiJante };
      if (forme) Object.assign(r, { branches: forme.branches, dessiner: forme.dessin });
    },
    ...(peint
      ? {
          nuanceur: (plan, pieces, palier) => {
            const { cadre } = plan;
            const [t1, t2] = teintesAuto(o.couleur);
            const autos = grands ? EMPLACEMENTS.map((c, i) => (p[c] === "aucun" ? { rang: -1, id: "" } : { rang: i, id: p[c] })) : null;
            const bande = autos ? bandeGrande(autos.map((a) => a.id), o.dessiner) : null;
            const reglages: ReglagesNuanceur = {
              finition: fini.rang,
              fini: palier === 1 ? [fini.p1[0], fini.p1[1], 1] : fini.p2,
              nacre: o.couleur,
              deuxTons,
              separation: deuxTons === 1 ? (cadre.toit ?? 0.95) - 0.015 : deuxTons === 2 ? piedPareBrise(plan) - 0.02 : cadre.portiere.y - cadre.portiere.h * 0.45,
              seconde: hexPeinture(p.couleur2, secondeAuto(o.couleur)),
              livree,
              teintes: [hexPeinture(p.teinte1, t1), hexPeinture(p.teinte2, t2)],
              zoneNumero,
              hauteurNumero: HAUTEURS_NUMERO[p.numeroTaille]?.[p.numeroZone] ?? 0.38,
              police,
              numero: couleursNumero(o.couleur),
              autocollants: autos && bande ? { rangs: autos.map((a) => a.rang), tailles: TAILLES_AUTOCOLLANT[p.autocollantTaille]!, bande: bande as Texture } : null,
              porte: cadre.portiere.y,
              zones: { capot: zoneCapot(pieces, plan), toit: zoneToit(pieces, plan, compat(plan)), aileron: aile },
              longueur: cadre.z,
              lisere,
              ceinture: cadre.portiere.y + cadre.portiere.h * 0.92,
            };
            return extensionLivree(reglages);
          },
        }
      : {}),
  };
}
