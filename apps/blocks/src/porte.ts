import { grilleEnTexte, POSES_SANS_EFFACEMENT_MAX, type Special } from "@cdj/blocks-sim";
import { etatAnnonce, etatGain } from "./effets";
import type { Rect } from "./miseEnPage";
import type { AccesScene, PorteBlocks } from "./scene";

/** Les symboles à l'écran (`window.__symboles` ; absent un jour qui n'en a pas). */
export interface PorteSymboles {
  /** `police` : la taille du texte de la bande à la dernière image (0 : il ne tient pas). */
  etat(): { portes: (Special | null)[]; symboles: number; annonce: { special: Special; dans: number } | null; bande: string; police: number; meilleure: number; prevision: string[]; reste: number };
}

/** La porte des tests de navigateur (`window.__blocks`, `?debug`, jamais en production) : de quoi viser la grille et la zone de saisie en coordonnées de la page, et lire ce que le joueur voit. Rend de quoi la fermer. */
export function ouvrirPorte(a: AccesScene): () => void {
  const page = (r: Rect): Rect => {
    const c = a.canvas.getBoundingClientRect();
    return { x: c.left + a.lire().decalageBord.x + r.x, y: c.top + a.lire().decalageBord.y + r.y, w: r.w, h: r.h };
  };
  const pt = (x: number, y: number): { x: number; y: number } => {
    const c = a.canvas.getBoundingClientRect();
    return { x: c.left + a.lire().decalageBord.x + x, y: c.top + a.lire().decalageBord.y + y };
  };
  const porte: PorteBlocks = {
    disposition() {
      return { portrait: a.lire().mep.portrait, cote: a.lire().mep.cote, grille: page(a.lire().mep.grille), plateau: page(a.lire().mep.plateau), emplacements: a.lire().mep.emplacements.map(page), score: page(a.lire().mep.score), combo: page(a.lire().mep.combo), boutons: page(a.lire().mep.boutons), coteMain: a.lire().mep.coteMain, centresMain: a.lire().mep.centresMain.map((c) => pt(c.x, c.y)) };
    },
    pieces: () => a.partie.dernieresPieces.map((p) => p?.nom ?? null),
    grisees: () => [0, 1, 2].map((e) => a.partie.grisee(e)),
    serie: () => a.partie.serie,
    selection: () => a.lire().selection,
    ombre: () => a.ombreCourante(),
    surlignage: () => {
      const ombre = a.ombreCourante();
      return ombre?.legale ? a.partie.apercu(ombre.emplacement, ombre.col, ombre.ligne) : null;
    },
    repos(emplacement) {
      const p = a.partie.piece(emplacement);
      if (!p) return null;
      const r = a.reposDe(emplacement, p);
      return { rect: page({ x: r.x, y: r.y, w: p.largeur * r.cote, h: p.hauteur * r.cote }), cote: r.cote };
    },
    saisie() {
      const { saisie } = a.lire();
      if (!saisie) return null;
      const p = a.partie.piece(saisie.emplacement);
      if (!p) return null;
      const cotePiece = a.coteSaisie();
      const coin = a.coinSaisi(cotePiece)!;
      return { dessinee: a.lire().tenueDessinee, emplacement: saisie.emplacement, doigt: pt(saisie.x, saisie.y), piece: page({ x: coin.x, y: coin.y, w: p.largeur * cotePiece, h: p.hauteur * cotePiece }), cote: cotePiece, u: saisie.u, v: saisie.v };
    },
    grille: () => grilleEnTexte(a.partie.grille),
    etat: () => ({ score: a.partie.score, combo: a.partie.combo, comboMax: a.partie.comboMax, poses: a.partie.poses, serie: a.partie.serie, sansEffacement: a.partie.sansEffacement, fin: a.partie.fin }),
    hud: () => ({ score: a.ecrireNombre(a.partie.score), combo: a.partie.combo > 0 ? `×${a.partie.combo}` : null, carres: a.partie.combo > 0 ? POSES_SANS_EFFACEMENT_MAX - 1 - Math.min(a.partie.sansEffacement, POSES_SANS_EFFACEMENT_MAX - 1) : 0, moutarde: a.partie.combo >= 2 }),
    polices: () => ({ ...a.lire().policesVues }),
    decor: () => a.lire().decor,
    effets: () => ({
      effacees: a.lire().effacees.length,
      fermees: a.lire().effacees.filter((c) => c.yeux).length,
      particules: a.lire().particules.length,
      annonces: a.annonces.filter((x) => etatAnnonce(x, a.lire().maintenant) !== null).map((x) => x.texte),
      gains: a.gains.filter((x) => etatGain(x, a.lire().maintenant) !== null).map((x) => x.texte),
    }),
    yeux: () => ({ paires: a.lire().nbPaires, regard: a.lire().dernierRegard }),
    sons: () => [...a.sons.joues],
    couche: () => a.lire().couche,
    arrivee: () => a.lire().arrivee,
  };
  (window as unknown as { __blocks?: PorteBlocks }).__blocks = porte;
  const { partie, symboles } = a;
  if (symboles)
    (window as unknown as { __symboles?: PorteSymboles }).__symboles = {
      etat() {
        const v = symboles.vue();
        const enChute = v.chute?.blocs.filter((b) => b.special).length ?? 0;
        return { portes: partie.portes.map((x) => x?.special ?? null), symboles: v.symboles.filter(Boolean).length + enChute, annonce: partie.annonce(), bande: v.bande, police: v.police, meilleure: partie.meilleureChaine, prevision: v.prevision?.map((e) => e.genre) ?? [], reste: v.reste };
      },
    };
  return () => {
    delete (window as unknown as { __blocks?: PorteBlocks }).__blocks;
    delete (window as unknown as { __symboles?: PorteSymboles }).__symboles;
  };
}
