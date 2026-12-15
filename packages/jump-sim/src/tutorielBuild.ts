import { ATTEMPT_DEAD, ATTEMPT_FINISHED, ATTEMPT_RUNNING, initialAttempt, stepAttempt, type AttemptState } from "./attempt";
import { CHECKPOINT_ZONE_VERSION } from "./constants";
import { assemble, phasesFromEntries, respawnProblems, slowShortcutProblems, type Assembled } from "./daily";
import { parseLevel, withSingleClock, type Level } from "./level";
import { RACCORD_TAIL, centerCol, isCleanRun, moduleSolutions } from "./modules";
import { checkpointShortcutProblems } from "./passages";
import { DEFAULT_JUMP_PARAMS, INPUT_RIGHT } from "./player";
import { decodeReplay, encodeReplay, fromRuns, replayAttempt, toRuns, type JumpReplay } from "./replay";
import { slowScript } from "./voies";
import { TUTORIEL_ID, TUTORIEL_PIECES, TUTORIEL_PISTE } from "./tutoriel";
import type { TutorielDonnees } from "./tutorielTypes";

// Lot JCG4 — la construction du niveau du tutoriel d'arrivée (**hors du jeu** : l'outil `npm run tutoriel:jump -w @cdj/jump-sim` l'écrit dans `tutorielDonnees.ts`, le test la rejoue).
// Le niveau est **assemblé à la main à partir des morceaux du catalogue** (`TUTORIEL_PIECES`, la même `assemble` que le générateur du jour, avec la voie lente de la portion dure), précédé d'une
// **piste de départ** (`TUTORIEL_PISTE` colonnes de sol plat devant le premier morceau : le temps de lire « Cours » et « Saute » avant le premier vide), puis passé à la version courante à une seule
// horloge. Sa preuve est la chaîne des solutions enregistrées des morceaux (le solveur : `npm run solve:modules`), rejouée par `replayAttempt` : le niveau se finit, sans une mort. Aucune physique,
// aucun morceau, aucun golden ne change : `JUMP_SIM_VERSION` et `JUMP_GENERATOR_VERSION` restent ce qu'ils sont.

/** Insère `n` colonnes de sol plat après la colonne du départ (`S`) et décale tout ce qui est à sa droite : la grille, les sections et les points des scies. */
function ajouterPiste(asm: Assembled, n: number): { ascii: string; asm: Assembled } {
  const [grille, annexe = ""] = asm.ascii.split("\n\n");
  const rows = grille!.split("\n");
  // Les colonnes 0 (garde) et 1 (le départ, `S`) restent ; la colonne 2 (un sol de palier ordinaire) est répétée `n` fois.
  const lignes = rows.map((r) => r.slice(0, 2) + r[2]!.repeat(n) + r.slice(2));
  const annex: string[] = [];
  for (const brute of annexe.split("\n")) {
    const mots = brute.trim().split(/\s+/);
    if (brute.trim() === "") continue;
    if (mots[0] === "section") {
      const [c0, c1] = mots[2]!.split("-").map((v) => Number(v) + n);
      annex.push(`section ${mots[1]} ${c0}-${c1}`);
    } else if (mots[0] === "scie") {
      annex.push(mots.map((w, i) => (i >= 5 && /^\d+,\d+$/.test(w) ? `${Number(w.split(",")[0]) + n},${w.split(",")[1]}` : w)).join(" "));
    } else if (mots[0] === "maintien") annex.push(brute.trim());
    else throw new Error(`Tutoriel : « ${mots[0]} » n'est pas géré par la piste (ajoutez-le à ajouterPiste)`);
  }
  const ascii = `${lignes.join("\n")}\n\n${annex.join("\n")}\n`;
  const decale = <T extends { col0: number; col1: number }>(p: T): T => ({ ...p, col0: p.col0 + n, col1: p.col1 + n });
  return {
    ascii,
    asm: {
      ...asm,
      ascii,
      level: parseLevel(ascii),
      pieces: asm.pieces.map(decale),
      // Le premier palier s'allonge de la piste (son bord droit avance) ; les suivants glissent.
      paliers: asm.paliers.map((p, k) => (k === 0 ? { ...p, col1: p.col1 + n } : decale(p))),
      slow: asm.slow.map((s) => ({ ...s, zone: s.zone + n, carved: s.carved.map((c) => ({ ...c, col: c.col + n })), walls: s.walls.map((c) => ({ ...c, col: c.col + n })) })),
    },
  };
}

/**
 * La chaîne des solutions (celle de `chainSolutions`), avec une différence : le **premier** morceau n'est pas joué à l'arrêt mais **en élan** — le personnage court d'abord sur la piste, droite
 * tenue, jusqu'à la première colonne du morceau, puis sa solution « élan » est jouée (comme pour les raccords). Rend les commandes et l'état final, ou la raison de l'échec.
 */
function chaine(asm: Assembled): { inputs: number[]; final: AttemptState } | string {
  const level = asm.level;
  const zoned = new Set(asm.slow.map((r) => r.piece));
  const step = (s: AttemptState, bits: number) => stepAttempt(s, bits, level, DEFAULT_JUMP_PARAMS);
  const inputs: number[] = [];
  let s: AttemptState = initialAttempt(level);
  for (let k = 0; k < asm.pieces.length; k++) {
    const piece = asm.pieces[k]!;
    const sol = moduleSolutions(piece.id, piece.variant, level.minHold === 0)?.elan;
    if (!sol) return `${piece.id}:${piece.variant} sans solution « élan »`;
    const commands = fromRuns(decodeReplay(sol.code).runs);
    const last = k === asm.pieces.length - 1;
    // Le premier morceau : la piste ; les autres : la sortie du précédent (déjà jouée en fin de boucle).
    if (k === 0) {
      for (let n = 0; centerCol(s.player) < piece.col0; n++) {
        if (n > 1200) return "la piste n'est pas traversée";
        s = step(s, INPUT_RIGHT);
        inputs.push(INPUT_RIGHT);
        if (s.status !== ATTEMPT_RUNNING) return "course sur la piste interrompue";
      }
      if (!isCleanRun(s.player)) return "le personnage n'a pas atteint sa vitesse de course avant le premier morceau (piste trop courte)";
    }
    if (zoned.has(k)) {
      for (let n = 0; centerCol(s.player) < piece.col0; n++) {
        if (n > 200) return `${piece.id}:${piece.variant} : la zone n'est pas traversée`;
        s = step(s, INPUT_RIGHT);
        inputs.push(INPUT_RIGHT);
        if (s.status !== ATTEMPT_RUNNING || !isCleanRun(s.player)) return `${piece.id}:${piece.variant} : course sous la cage interrompue`;
      }
    }
    const exitCol = last ? -1 : asm.paliers[k + 1]!.col1 + 1;
    let done = false;
    const end = commands.length + RACCORD_TAIL;
    for (let t = sol.entryTick; t < end && !done; t++) {
      const bits = t < commands.length ? commands[t]! : INPUT_RIGHT;
      s = step(s, bits);
      inputs.push(bits);
      if (s.status === ATTEMPT_DEAD) return `${piece.id}:${piece.variant} meurt (morceau ${k + 1})`;
      if (s.status === ATTEMPT_FINISHED) {
        if (!last) return `${piece.id}:${piece.variant} touche l'arrivée (morceau ${k + 1})`;
        done = true;
      } else if (!last && centerCol(s.player) >= exitCol) {
        if (!isCleanRun(s.player)) return `${piece.id}:${piece.variant} sort hors de la course propre (morceau ${k + 1})`;
        done = true;
      }
    }
    if (!done) return `${piece.id}:${piece.variant} n'aboutit pas (morceau ${k + 1})`;
  }
  return { inputs, final: s };
}

export interface TutorielConstruit {
  donnees: TutorielDonnees;
  level: Level;
  /** La preuve (commandes) et la voie lente de la portion dure (commandes complètes, de l'arrivée à la fin). */
  preuve: number[];
  voieLente: number[][];
  /** Les problèmes trouvés (vide : le niveau est bon). */
  problemes: string[];
}

/** Construit le niveau du tutoriel et vérifie tout : géométrie, preuve rejouée (arrivée, aucune mort), reprise sur chaque point de passage, voie lente jouable. */
export function construireTutoriel(): TutorielConstruit | string {
  const brut = assemble(TUTORIEL_PIECES, { slow: true, simVersion: CHECKPOINT_ZONE_VERSION });
  const { ascii: ascii3, asm } = ajouterPiste(brut, TUTORIEL_PISTE);
  const problemes: string[] = [];
  for (const r of asm.slow) if (!r.sealed) problemes.push(`voie lente du morceau ${r.piece + 1} : la descente donne sur un morceau voisin`);
  problemes.push(...slowShortcutProblems(asm, true, false), ...checkpointShortcutProblems(asm));
  const asm3: Assembled = { ...asm, level: { ...asm.level, altKeep: true } };
  const c = chaine(asm3);
  if (typeof c === "string") return c;
  if (c.final.status !== ATTEMPT_FINISHED) return "la chaîne des solutions n'arrive pas";
  const ascii = withSingleClock(ascii3, phasesFromEntries(asm3.level, c.final.sections), CHECKPOINT_ZONE_VERSION);
  const level = parseLevel(ascii);
  const depart = { checkpoint: -1, held: 0, time: 0, sections: [] as number[], elan: 0 };
  const rejeu = (inputs: number[]): JumpReplay => ({ simVersion: level.simVersion, levelId: TUTORIEL_ID, start: depart, runs: toRuns(inputs) });
  const r = replayAttempt(level, rejeu(c.inputs), TUTORIEL_ID);
  if (!r.finished) problemes.push("le rejeu de la preuve n'arrive pas");
  if (r.deaths.length > 0) problemes.push(`le rejeu de la preuve meurt ${r.deaths.length} fois`);
  problemes.push(...respawnProblems(level));
  // La voie lente de la portion dure : jouée depuis l'état de la preuve à l'entrée de son palier, elle doit arriver (sans mort).
  const etats: AttemptState[] = [];
  let s = initialAttempt(level);
  for (const bits of c.inputs) {
    s = stepAttempt(s, bits, level, DEFAULT_JUMP_PARAMS);
    etats.push(s);
  }
  const voieLente: number[][] = [];
  for (const v of asm.slow) {
    const last = v.piece === asm.pieces.length - 1;
    const fork = etats.findIndex((e) => centerCol(e.player) >= asm.paliers[v.piece]!.col0) + 1;
    const sortie = asm.paliers[v.piece + 1]!;
    const descentCol = v.walls.some((w) => w.col === sortie.col0) ? sortie.col1 : sortie.col0;
    const script = slowScript(level, etats[fork - 1]!, { zone: v.zone, entryRow: v.entryRow, galleryRow: v.galleryRow, palierOut: sortie, descentCol }, last);
    if (typeof script === "string") {
      problemes.push(`voie lente du morceau ${v.piece + 1} : ${script}`);
      continue;
    }
    const tout = [...c.inputs.slice(0, fork), ...script];
    voieLente.push(tout);
    // Si la portion dure n'est pas la dernière, la fin du niveau se joue ensuite avec la preuve ; ici elle l'est : la voie lente doit finir le niveau.
    const rl = replayAttempt(level, rejeu(tout), TUTORIEL_ID);
    if (last && !rl.finished) problemes.push(`la voie lente du morceau ${v.piece + 1} n'arrive pas`);
    if (rl.deaths.length > 0) problemes.push(`la voie lente du morceau ${v.piece + 1} meurt ${rl.deaths.length} fois`);
  }
  const cellule = (ch: string) => {
    const rows = ascii.split("\n\n")[0]!.split("\n");
    for (let rr = 0; rr < rows.length; rr++) {
      const cc = rows[rr]!.indexOf(ch);
      if (cc >= 0) return { col: cc, row: rr };
    }
    return { col: -1, row: -1 };
  };
  const donnees: TutorielDonnees = {
    ascii,
    preuve: encodeReplay(rejeu(c.inputs)),
    auteurTicks: r.time,
    depart: cellule("S"),
    arrivee: cellule("F"),
    pieces: asm.pieces.map((p) => ({ id: p.id, variant: p.variant, col0: p.col0, col1: p.col1, entryRow: p.entryRow, exitRow: p.exitRow })),
    paliers: asm.paliers.map((p) => ({ ...p })),
    voiesLentes: asm.slow.map((v) => ({ piece: v.piece, zone: v.zone, entryRow: v.entryRow, galleryRow: v.galleryRow })),
  };
  return { donnees, level, preuve: c.inputs, voieLente, problemes };
}

/** Le texte exact de `tutorielDonnees.ts` pour ces données (l'outil l'écrit, le test le compare au fichier du dépôt). */
export function texteDesDonnees(d: TutorielDonnees): string {
  return `import type { TutorielDonnees } from "./tutorielTypes";

// Fichier PRODUIT par \`npm run tutoriel:jump -w @cdj/jump-sim\` (lot JCG4) : ne pas le modifier à la main. Les morceaux sont ceux de \`TUTORIEL_PIECES\` (\`tutoriel.ts\`), la piste de départ fait ${TUTORIEL_PISTE} colonnes.
// \`test/tutoriel.test.ts\` exige qu'il soit à jour et que la preuve ci-dessous finisse le niveau sans une mort.

export const TUTORIEL_DONNEES: TutorielDonnees = ${JSON.stringify({ ...d, ascii: "@@ASCII@@" }, null, 2).replace('"@@ASCII@@"', `\`\n${d.ascii.trimEnd()}\n\``)};
`;
}
