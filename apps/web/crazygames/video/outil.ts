// Lot TCG8 (plateforme et Track) — la partie « simulation » de l'outil des vidéos (`scripts/crazygames-video.mjs`, qui la construit par esbuild et la lance avec Node) :
// refait les circuits de la campagne depuis le registre figé, rejoue leur fantôme Diamant (une vraie course de la simulation, publique : `campagne-fantomes/coupe-<n>.json`) et :
//   --choisir : écrit le choix automatique dans le fichier de montage (les 50 circuits sont refaits : ≈ 1 min) ;
//   --circuits 2-1,7-4 : ajoute à la sortie les rediffusions de ces circuits (les couvertures : `scripts/crazygames-couvertures.mjs`) ;
//   sans eux  : vérifie le fichier de montage (circuits de la campagne, thème, rediffusion du Diamant valide, passages dans la course, durée totale).
// Rend sur la sortie standard le montage retenu et le code de chaque rediffusion (JSON) : le rendu les joue dans la page (`__cdj.autoplay`).
// Rien ici ne lit une partie de joueur ni un pseudo : seulement le registre figé du dépôt et les rediffusions des Diamants.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { CIRCUITS_PAR_COUPE, COUPES, REGISTRE_CAMPAGNE, campagneCircuit, decodeReplay, nomCircuitCampagne, type PlaceCampagne } from "@cdj/sim";
import { fantomesDuCircuit } from "@cdj/sim/src/campagneFantomes";
import { CAMERAS_VIDEO, choisirLesPassages, diamantValide, dureeTotale, verifierMontage, type Candidat, type CircuitConnu, type Montage } from "./choisir";

const args = process.argv.slice(2);
const val = (nom: string): string | undefined => {
  const i = args.indexOf(`--${nom}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const fichier = val("montage");
if (!fichier) {
  console.error("usage : outil --montage <montage.json> [--choisir]");
  process.exit(2);
}

const place = (circuit: string): PlaceCampagne | null => {
  const m = /^(10|[1-9])-([1-5])$/.exec(circuit);
  return m ? { coupe: Number(m[1]) - 1, circuit: Number(m[2]) - 1 } : null;
};

/** Le circuit, son Diamant et ce que la simulation en dit. */
async function charger(circuit: string): Promise<(Candidat & { connu: CircuitConnu; code: string }) | null> {
  const p = place(circuit);
  const c = p && campagneCircuit(p);
  const f = p && (await fantomesDuCircuit(p));
  if (!p || !c || !f) return null;
  const code = f.replays.author;
  const replay = decodeReplay(code);
  const { valide, pas } = diamantValide(c.track, replay, c.entree.medailles.author);
  return { circuit, theme: c.theme, track: c.track, replay, code, connu: { theme: c.theme, pas, valide } };
}

const tous = (): string[] => {
  const out: string[] = [];
  for (let coupe = 0; coupe < COUPES; coupe++) for (let n = 0; n < CIRCUITS_PAR_COUPE; n++) out.push(nomCircuitCampagne({ coupe, circuit: n }));
  return out;
};
/** L'ordre de la campagne (les coupes, de la plus facile à la plus dure) : l'ordre des thèmes dans le montage. */
const ordre = REGISTRE_CAMPAGNE.coupes.map((c) => c.theme as string);

let montage: Montage;
const choisir = args.includes("--choisir") || !existsSync(fichier);
const charges = new Map<string, NonNullable<Awaited<ReturnType<typeof charger>>>>();
if (choisir) {
  for (const id of tous()) {
    const c = await charger(id);
    if (c?.connu.valide) charges.set(id, c);
    else console.error(`  ${id} : écarté (rediffusion du Diamant absente ou invalide)`);
  }
  montage = choisirLesPassages([...charges.values()], ordre);
  mkdirSync(dirname(fichier), { recursive: true });
  writeFileSync(fichier, `${JSON.stringify(montage, null, 2)}\n`);
  console.error(`Choix automatique écrit dans ${fichier}.`);
} else {
  montage = JSON.parse(readFileSync(fichier, "utf8")) as Montage;
  for (const p of montage.passages) {
    const c = await charger(p.circuit);
    if (c) charges.set(p.circuit, c);
  }
}
const reproches = verifierMontage(montage, new Map([...charges].map(([id, c]) => [id, c.connu])));
if (reproches.length > 0) {
  console.error(`Le montage (${fichier}) ne convient pas :\n- ${reproches.join("\n- ")}`);
  process.exit(1);
}
const codes: Record<string, string> = {};
for (const p of montage.passages) codes[p.circuit] = charges.get(p.circuit)!.code;
for (const id of (val("circuits") ?? "").split(",").filter(Boolean)) {
  const c = charges.get(id) ?? (await charger(id));
  if (!c?.connu.valide) {
    console.error(`${id} : pas de rediffusion de Diamant valide`);
    process.exit(1);
  }
  codes[id] = c.code;
}
console.log(JSON.stringify({ montage, duree: dureeTotale(montage), codes, cameras: CAMERAS_VIDEO }));
