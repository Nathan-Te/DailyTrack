import type { Block, Track } from "@cdj/sim";

/**
 * Lot TM4 — **ce que la scène voit d'un circuit à murs** : les blocs de mur y sont des vides (`gap`) — ni route, ni rebords, ni piliers, ni décor, ni marquage : la route couchée est
 * dessinée à part, d'après le ruban (`murs/rendu.ts`, chargé à la demande), et le sol lointain passe sous elle (un vide de saut garde le sol au sol lointain : `decor/commun.ts`). Un circuit
 * sans mur est rendu tel quel (même objet : aucun circuit d'avant ne change). La simulation, elle, ne voit jamais cette copie.
 */
export function vueSansMurs(track: Track): Track {
  if (!track.murs) return track;
  const blocks: Block[] = track.blocks.map((b) => (b.mur ? { ...b, kind: "gap" as const } : b));
  const cells = new Map<number, Block>();
  for (const [cle, b] of track.cells) cells.set(cle, blocks[b.index]!);
  return { ...track, blocks, cells };
}
