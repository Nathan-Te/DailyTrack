import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { TICK_RATE } from "../src/constants";
import { NIVEAUX_PAR_MONDE, placeDeIndice } from "../src/campagne";
import type { MesureNiveauRelu } from "./campagne-relire";
import { PROGRAMMES } from "./campagne-programme";
import { SYMBOLE, bilanMedailles, noteCourbe, noteInteret, noteLisibilite, type Note } from "./relecture-notes";

// Lot JCG8 — `npm run campagne:planches -w @cdj/jump-sim -- --mesures=<fichier>` (**hors CI**) : écrit **une planche par niveau** dans `docs/jump/relecture-campagne/` (`<place>.md` et son profil `<place>.svg`) et
// l'index `README.md` du dossier, d'après les mesures de `campagne:relire` (le registre figé, la preuve de l'auteur, le joueur fictif). Les notes (✔ ⚠ ✘) sont celles de `relecture-notes.ts`.
// Les niveaux remplacés portent leur « avant » (`avant.json` : les mesures de l'ancien niveau) et la raison du remplacement.

const arg = (nom: string, defaut = ""): string => process.argv.find((a) => a.startsWith(`--${nom}=`))?.slice(nom.length + 3) ?? defaut;
const DOSSIER = fileURLToPath(new URL("../../../docs/jump/relecture-campagne/", import.meta.url));
const VIGNETTES = "../../../apps/jump/src/campagne/vignettes";
const CATALOGUE = (l: string) => fileURLToPath(new URL(`../../../apps/jump/src/catalogue.campagne.${l}.ts`, import.meta.url));

const mesures = JSON.parse(readFileSync(arg("mesures", "relecture.json"), "utf8")) as (MesureNiveauRelu & { proche: { place: string; r: number } })[];
const avant = JSON.parse(readFileSync(`${DOSSIER}avant.json`, "utf8")) as Record<string, { auteur: number; exigence: number; difficulte: number; morts: number; concentration: number; aveugles: number; surgis: number; tendues: number; familles: number; bronzePct: number; ecarts: number[]; morceaux: string[] }>;

/** Lot JCG9 : l'état (mesuré au lot JCG8) des sept niveaux repris au lot JCG9, avant leur reprise. */
type Avant = { auteur: number; exigence: number; difficulte: number; morts: number; concentration: number; aveugles: number; surgis: number; tendues: number; familles: number; bronzePct: number; ecarts: number[]; morceaux: string[] };
const avantJcg9 = JSON.parse(readFileSync(`${DOSSIER}avant-jcg9.json`, "utf8")) as Record<string, Avant>;
/** Pourquoi un niveau a été repris au lot JCG9. */
const RAISONS_JCG9: Record<string, string> = {
  "1-4": "refusé à la relecture : 5 sauts à l'aveugle et un danger qui surgit ; refait dans la forêt (vent et champignons), sans saut à l'aveugle",
  "5-3": "point chaud (60 % des morts dans un morceau) et 2 sauts à l'aveugle ; sans point chaud, sans saut à l'aveugle",
  "5-6": "2 sauts à l'aveugle et une reprise tendue ; sans saut à l'aveugle, sans reprise tendue",
  "6-2": "3 sauts à l'aveugle et un point chaud (49 %) ; sans saut à l'aveugle, sans point chaud",
  "6-3": "2 sauts à l'aveugle ; sans saut à l'aveugle (le scorpion et la tornade se lisent à l'écran)",
  "6-4": "3 sauts à l'aveugle ; sans saut à l'aveugle (deux reprises tendues : voir la planche)",
  "6-5": "2 sauts à l'aveugle ; un seul reste (le dernier saut du niveau reste à reprendre, voir le rapport du lot)",
};

/** Pourquoi une place a été remplacée (la raison mesurée, en une phrase) ; les places absentes d'ici n'ont pas changé (ou sont neuves : le Désert). */
const RAISONS: Record<string, string> = {
  "1-1": "le meilleur premier contact : l'ancien reposait sur un point chaud (68 % des morts du joueur fictif dans un seul morceau de vent) ; le nouveau est court (16 s), tout en morceaux communs (ni vent ni champignon, mur ou sol friable), aucun saut à l'aveugle ni point de reprise tendu, un seul morceau à scies pour découvrir le danger. Le joueur fictif y meurt plus (0,70 contre 0,49) mais partout : plus de point chaud",
  "1-3": "découverte du patrouilleur (JC1) dans un niveau doux, avec la mécanique de la forêt ensuite",
  "1-5": "découverte du canon (JC1) dans un niveau doux : le boulet est annoncé, le niveau n'est pas plus dur que son voisin",
  "1-6": "8 sauts à l'aveugle et 2 dangers surgis hors de l'écran ; le joueur fictif y mourait très peu (0,24) : trop facile pour sa place",
  "1-7": "morceaux trop repris dans la forêt, deux points de reprise juste avant un piège ; remplacé par la première combinaison canon + patrouilleur",
  "2-2": "écart Or-Argent de 0,4 s (médailles confondues) ; premier canon sur la glace",
  "2-5": "seulement deux familles de dangers (le moins varié des niveaux de la glace) ; patrouilleur et canon sur le givre",
  "3-2": "point chaud (53 % des morts dans un morceau) et un point de reprise tendu ; le patrouilleur sur le tapis",
  "3-4": "7 sauts à l'aveugle et 10 morceaux déjà vus ailleurs ; un canon avec les presses",
  "4-3": "4 sauts à l'aveugle ; un canon dans le noir (les clignotants le laissent lire)",
  "4-5": "écarts de médailles : Or à 107 % et Bronze à 132 % du Diamant (le Bronze trop près de l'Argent)",
  "4-7": "danger surgi hors de l'écran, point de reprise tendu, un morceau de difficulté 5 en plein milieu du monde ; des canons croisés",
  "4-8": "10 morceaux déjà vus ailleurs et 5 sauts à l'aveugle pour le dernier niveau de la nuit",
  "5-3": "Bronze à 191 % du Diamant (écarts de médailles trop larges) et joueur fictif trop à l'aise (0,17 mort) ; le patrouilleur sous les lasers",
  "5-6": "morceaux trop repris, 2 dangers surgis, point chaud (49 %) et reprise tendue ; des canons sous les lasers",
  "5-7": "12 morceaux déjà vus ailleurs ; canon et patrouilleur enchaînés avant la couronne",
};

function nomsDe(langue: "fr" | "en"): Record<string, string> {
  const s = readFileSync(CATALOGUE(langue), "utf8");
  return Object.fromEntries([...s.matchAll(/"campagne\.(niveau\.\d-\d|monde\.\d)": "((?:[^"\\]|\\.)*)"/g)].map((m) => [m[1]!, m[2]!.replace(/\\"/g, '"')]));
}
const fr = nomsDe("fr");
const en = nomsDe("en");

const secondes = (t: number) => (t / TICK_RATE).toFixed(1);
const difficultes: number[][] = [];
for (const m of mesures) {
  const [w, n] = m.place.split("-").map(Number) as [number, number];
  (difficultes[w - 1] ??= [])[n - 1] = m.difficulte;
}
/** Le nombre de niveaux de la campagne où chaque morceau paraît. */
const emploi = new Map<string, number>();
for (const m of mesures) for (const id of new Set(m.morceaux.map((p) => p.id))) emploi.set(id, (emploi.get(id) ?? 0) + 1);

/** Le profil : une barre par morceau (hauteur = exigence 1 à 5), les morts du joueur fictif par morceau (disques rouges), les sauts à l'aveugle (triangles) et les dangers surgis (losanges), sur le temps de la preuve. */
function profil(m: MesureNiveauRelu): string {
  const W = 600;
  const H = 130;
  const x = (pas: number) => 8 + (pas / m.auteur) * (W - 16);
  const barres = m.morceaux.map((p, k) => {
    const h = (p.exigence / 5) * 80;
    const x0 = x(p.debut);
    const x1 = Math.max(x0 + 2, x(p.fin));
    const morts = p.morts > 0 ? `<circle cx="${((x0 + x1) / 2).toFixed(1)}" cy="${(H - 24 - h - 8).toFixed(1)}" r="${Math.min(10, 3 + p.morts / 4).toFixed(1)}" fill="#c0392b"><title>${p.morts} mort(s) du joueur fictif</title></circle>` : "";
    return `<rect x="${x0.toFixed(1)}" y="${(H - 24 - h).toFixed(1)}" width="${(x1 - x0 - 1).toFixed(1)}" height="${h.toFixed(1)}" fill="${k % 2 ? "#5b7fa6" : "#7da1c9"}"><title>${p.id} v${p.variant} · exigence ${p.exigence}</title></rect>${morts}`;
  });
  const aveugles = m.aveugles.map((a) => `<path d="M${x(a.pas).toFixed(1)} ${H - 6} l4 -8 l-8 0 z" fill="#e67e22"><title>saut à l'aveugle (${a.ou})</title></path>`);
  const surgis = m.surgis.map((a) => `<path d="M${x(a.pas).toFixed(1)} ${H - 22} l4 -5 l-4 -5 l-4 5 z" fill="#8e44ad"><title>${a.type} surgi hors de l'écran</title></path>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Profil du niveau ${m.place}"><rect width="${W}" height="${H}" fill="#fafafa"/><line x1="8" y1="${H - 24}" x2="${W - 8}" y2="${H - 24}" stroke="#999"/>${barres.join("")}${aveugles.join("")}${surgis.join("")}<text x="8" y="12" font-size="10" font-family="sans-serif" fill="#333">${m.place} · ${secondes(m.auteur)} s · barres : exigence des morceaux · rouge : morts du joueur fictif · orange : saut à l'aveugle · violet : danger surgi</text></svg>\n`;
}

mkdirSync(DOSSIER, { recursive: true });
const lignesIndex: string[] = [];
const grille: Record<string, string> = {};
const bilanNotes: { place: string; notes: Note[] }[] = [];
for (const m of mesures) {
  const [w, n] = m.place.split("-").map(Number) as [number, number];
  const courbe = noteCourbe(difficultes, w - 1, n - 1);
  const lisible = noteLisibilite({ aveugles: m.aveugles.length, surgis: m.surgis.length, tendues: m.reprises.filter((r) => r.piege !== null && r.distance <= 3).length, concentration: m.concentration, apresReprise: m.apresReprise, place: m.place });
  // Le moment fort : le morceau le plus exigeant (à égalité, celui où le joueur fictif meurt le plus).
  const fort = [...m.morceaux].sort((a, b) => b.exigence - a.exigence || b.morts - a.morts)[0]!;
  const repris = new Set(m.morceaux.filter((p) => (emploi.get(p.id) ?? 0) >= 6).map((p) => p.id)).size;
  const interet = noteInteret({ familles: m.familles.length, minFamilles: m.place === "1-1" ? 1 : 3, proche: m.proche, repris, fort: `${fort.id} (exigence ${fort.exigence})` });
  const med = bilanMedailles(m.medailles);
  const notes = [courbe.note, lisible.note, interet.note, med.note];
  bilanNotes.push({ place: m.place, notes });
  const a = avant[m.place];
  const a9 = avantJcg9[m.place];
  const programme = PROGRAMMES[m.place];
  const e = med.ecarts;
  const md = [
    `# ${m.place} · ${fr[`niveau.${m.place}`] ?? ""} / ${en[`niveau.${m.place}`] ?? ""} — ${fr[`monde.${w}`] ?? ""}`,
    "",
    `![vignette](${VIGNETTES}/${m.place}.jpg) ![profil](./${m.place}.svg)`,
    "",
    `**Notes** : courbe ${SYMBOLE[courbe.note]} · lisibilité ${SYMBOLE[lisible.note]} · intérêt ${SYMBOLE[interet.note]} · médailles ${SYMBOLE[med.note]}`,
    "",
    "| mesure | valeur |",
    "|---|---|",
    `| temps de l'auteur | ${secondes(m.auteur)} s |`,
    `| exigence moyenne (max) | ${m.exigence.toFixed(2)} (${m.exigenceMax}) |`,
    `| difficulté composite | ${m.difficulte} |`,
    `| morts du joueur fictif par partie finie | ${m.morts.toFixed(2)} |`,
    `| morceaux (hauteur × largeur) | ${m.morceaux.length} (${m.hauteur} × ${m.largeur} tuiles) |`,
    `| seuils (s) | Diamant ${secondes(m.medailles.author)} · Or ${secondes(m.medailles.gold)} · Argent ${secondes(m.medailles.silver)} · Bronze ${secondes(m.medailles.bronze)} |`,
    `| écarts (s) · Bronze | ${e.map((v) => v.toFixed(1)).join(" · ")} · ${med.bronzePct} % du Diamant |`,
    "",
    `- **Courbe** ${SYMBOLE[courbe.note]} : ${courbe.texte}.`,
    `- **Lisibilité** ${SYMBOLE[lisible.note]} : ${lisible.texte}.`,
    `- **Intérêt** ${SYMBOLE[interet.note]} : ${interet.texte}.`,
    `- **Médailles** ${SYMBOLE[med.note]} : ${med.problemes.length === 0 ? "des écarts sains" : med.problemes.join(" ; ")}.`,
    programme?.nouveaute ? `- **On y découvre** : ${programme.nouveaute}.` : "",
    "",
    `**Morceaux** : ${m.morceaux.map((p) => `${p.id}/${p.variant} (${p.exigence}${p.morts ? `, ${p.morts} mort(s)` : ""})`).join(" · ")}`,
    ...(a && RAISONS[m.place]
      ? ["", `**Remplacé** (lot JCG8) — ${RAISONS[m.place]}.`, "", `Avant : ${a.auteur} s, difficulté ${a.difficulte}, exigence ${a.exigence}, morts ${a.morts} (point chaud ${Math.round(a.concentration * 100)} %), ${a.aveugles} saut(s) à l'aveugle, ${a.surgis} surgi(s), ${a.tendues} reprise(s) tendue(s), ${a.familles} familles, Bronze ${a.bronzePct} %, écarts ${a.ecarts.join(" · ")} s ; morceaux : ${a.morceaux.join(" ")}.`]
      : m.place.startsWith("6-")
        ? ["", "**Neuf** (lot JCG8) — le monde du Désert."]
        : []),
    ...(a9 && RAISONS_JCG9[m.place]
      ? [
          "",
          `**Repris** (lot JCG9) — ${RAISONS_JCG9[m.place]}.`,
          "",
          `Avant : ${a9.auteur} s, difficulté ${a9.difficulte}, exigence ${a9.exigence}, morts ${a9.morts} (point chaud ${Math.round(a9.concentration * 100)} %), ${a9.aveugles} saut(s) à l'aveugle, ${a9.surgis} surgi(s), ${a9.tendues} reprise(s) tendue(s), Bronze à ${a9.bronzePct} % du Diamant, morceaux : ${a9.morceaux.join(", ")}.`,
        ]
      : []),
    "",
  ]
    .filter((l, i, t) => !(l === "" && t[i - 1] === ""))
    .join("\n");
  writeFileSync(`${DOSSIER}${m.place}.md`, md);
  writeFileSync(`${DOSSIER}${m.place}.svg`, profil(m));
  const sy = notes.map((x) => SYMBOLE[x]).join("");
  grille[m.place] = `${m.difficulte}${a || a9 ? "*" : programme ? "+" : ""} ${sy}`;
  lignesIndex.push(`| [${m.place}](${m.place}.md) | ${fr[`niveau.${m.place}`] ?? ""} | ${secondes(m.auteur)} | ${m.exigence.toFixed(1)} | ${m.difficulte} | ${m.morts.toFixed(2)} | ${m.aveugles.length}/${m.surgis.length}/${m.reprises.filter((r) => r.piege !== null && r.distance <= 3).length} | ${[e[0], e[1], e[2]].map((v) => v.toFixed(1)).join("/")} · ${med.bronzePct} % | ${sy}${a ? " · remplacé" : programme ? " · neuf" : ""} |`);
}
const entete = [
  "# Relecture de la campagne de Jump (lot JCG8) — les 48 planches",
  "",
  "Produit par `npm run campagne:relire` puis `npm run campagne:planches` (`-w @cdj/jump-sim`) : **ne pas éditer**. Une planche par niveau (vignette, profil, seuils, note de chaque critère). Notes : ✔ bon · ⚠ à surveiller · ✘ refusé (`tools/relecture-notes.ts`).",
  "Colonnes : durée de l'auteur (s), exigence moyenne, difficulté composite, morts du joueur fictif, **sauts à l'aveugle / dangers surgis / reprises tendues**, écarts des médailles (s) et Bronze en % du Diamant, notes **courbe · lisibilité · intérêt · médailles**.",
  "",
  "| niveau | nom | s | exig. | diff. | morts | A/S/R | médailles | notes |",
  "|---|---|---|---|---|---|---|---|---|",
];
writeFileSync(`${DOSSIER}README.md`, `${[...entete, ...lignesIndex].join("\n")}\n`);
void placeDeIndice;
console.log(`${mesures.length} planches écrites dans ${DOSSIER}`);
const nonOk = bilanNotes.filter((b) => b.notes.some((x) => x !== "ok"));
console.log(`${nonOk.length} niveaux avec au moins une réserve : ${nonOk.map((b) => `${b.place}[${b.notes.map((x) => SYMBOLE[x]).join("")}]`).join(" ")}`);
