import { writeFileSync } from "node:fs";
import { TICK_RATE } from "../src";
import { NIVEAUX_PAR_MONDE, ouvrirNiveauCampagne, placeDeIndice, placeId, chargerRegistre } from "../src/campagne";
import { exigenceMoyenne, famillesDe, mortsDuBot, parcourir, reprises, ressemblance, sautsAveugles, surgissements } from "./relecture-mesures";

// Lot JCG8 — `npm run campagne:relire -w @cdj/jump` (**hors CI**) : la relecture mesurée de chaque niveau de la campagne (registre figé, preuve de l'auteur, joueur fictif, fantômes des médailles).
// Écrit un fichier JSON de mesures (`--sortie=<fichier>`) ; les planches (`docs/jump/relecture-campagne/`) en sont tirées par `campagne-planches.ts`. `--seulement=1-1,2-4` : quelques places.

const arg = (nom: string, defaut = ""): string => process.argv.find((a) => a.startsWith(`--${nom}=`))?.split("=")[1] ?? defaut;
const seulement = arg("seulement").split(",").filter(Boolean);
const sortie = arg("sortie", "relecture.json");
const essais = Number(arg("essais", "60"));

export interface MesureNiveauRelu {
  place: string;
  theme: string;
  auteur: number;
  exigence: number;
  exigenceMax: number;
  difficulte: number;
  morts: number;
  concentration: number;
  apresReprise: number;
  morceaux: { id: string; variant: number; exigence: number; debut: number; fin: number; tags: string[]; morts: number }[];
  familles: string[];
  aveugles: { pas: number; col: number; ou: string; atterrit: { col: number; row: number } }[];
  surgis: { pas: number; type: string; col: number }[];
  reprises: { col: number; piege: string | null; distance: number }[];
  medailles: { author: number; gold: number; silver: number; bronze: number };
  hauteur: number;
  largeur: number;
}

const registre = await chargerRegistre();
const sorties: MesureNiveauRelu[] = [];
const total = registre.mondes.length * NIVEAUX_PAR_MONDE;
for (let i = 0; i < total; i++) {
  const place = placeDeIndice(i);
  const id = placeId(place);
  if (seulement.length && !seulement.includes(id)) continue;
  const t0 = Date.now();
  const ouvert = await ouvrirNiveauCampagne(place);
  if (typeof ouvert === "string") throw new Error(`${id} : ${ouvert}`);
  const { niveau } = ouvert;
  const entree = registre.mondes[place.monde]!.niveaux[place.niveau]!;
  const course = parcourir(niveau.level, niveau.replay);
  const bot = mortsDuBot(niveau, essais);
  const exMoy = exigenceMoyenne(niveau);
  sorties.push({
    place: id,
    theme: niveau.theme,
    auteur: niveau.authorTicks,
    exigence: Math.round(exMoy * 100) / 100,
    exigenceMax: Math.max(...niveau.pieces.map((p) => p.exigence)),
    difficulte: entree.mesure.difficulte,
    morts: entree.mesure.morts,
    concentration: Math.round(bot.concentration * 100) / 100,
    apresReprise: bot.morts === 0 ? 0 : Math.round((bot.apresReprise / bot.morts) * 100) / 100,
    morceaux: niveau.pieces.map((p, k) => ({ id: p.id, variant: p.variant, exigence: p.exigence, debut: p.start, fin: p.end, tags: [...p.tags], morts: bot.parMorceau[k]! })),
    familles: [...famillesDe(niveau)].sort(),
    aveugles: sautsAveugles(niveau.level, course),
    surgis: surgissements(niveau.level, course),
    reprises: reprises(niveau.level, course),
    medailles: { ...entree.medailles },
    hauteur: niveau.level.height,
    largeur: niveau.level.width,
  });
  const m = sorties[sorties.length - 1]!;
  console.log(`${id} ${(m.auteur / TICK_RATE).toFixed(1)}s ex ${m.exigence} (max ${m.exigenceMax}) morts ${m.morts} conc ${m.concentration} apRepr ${m.apresReprise} aveugles ${m.aveugles.length} surgis ${m.surgis.length} reprises tendues ${m.reprises.filter((r) => r.piege !== null).length}/${m.reprises.length} (${m.reprises.filter((r) => r.piege !== null).map((r) => `${r.col}:${r.piege}@${r.distance}`).join(" ")}) (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
}
// La ressemblance du niveau le plus proche (identifiants de morceaux).
for (const a of sorties) {
  let meilleur = { place: "", r: 0 };
  for (const b of sorties) {
    if (a === b) continue;
    const r = ressemblance(a.morceaux.map((p) => p.id), b.morceaux.map((p) => p.id));
    if (r > meilleur.r) meilleur = { place: b.place, r };
  }
  (a as MesureNiveauRelu & { proche?: { place: string; r: number } }).proche = { place: meilleur.place, r: Math.round(meilleur.r * 100) / 100 };
}
writeFileSync(sortie, `${JSON.stringify(sorties)}\n`);
console.log(`écrit : ${sortie}`);
