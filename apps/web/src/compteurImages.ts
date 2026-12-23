// Lot 43 — le compteur d'images par seconde de `?debug` (outil interne de Nathan, pour lire sur son téléphone l'ancienne et la nouvelle scène) : la
// moyenne et la pire image de la dernière seconde, dans un coin. Chargé à la demande (`import()` sous `?debug`), jamais dans le premier chargement
// d'un joueur ; `?debug&fps=0` le coupe. Exempté du test des chaînes en dur : des nombres et leurs unités, pas du texte d'interface.
// Lot TR2 : le relevé de la course (moyenne, pire seconde, niveau de qualité) et son bouton « Copier », pour un essai sur un vrai téléphone. Il repart à zéro
// à chaque décompte ; la pause, le décompte et un retour d'arrière-plan n'y comptent pas.

export class CompteurImages {
  private readonly el: HTMLElement;
  private debut = -1;
  private dernier = -1;
  private images = 0;
  private pire = 0;
  /** Dernière mesure : images par seconde (moyenne sur une seconde) et pire intervalle (ms). */
  mesure = { ips: 0, pireMs: 0 };
  /** Lot 45 : le palier de la scène et le réglage « Qualité graphique » (« P2+vie+ciel · auto »), écrits par le jeu. */
  etiquette = "";
  /** Lot TR2 : la course en cours ou la dernière — images, durée (ms), et la seconde la moins fluide (images par seconde ; 0 : pas encore une seconde entière). */
  releve = { images: 0, ms: 0, pireSeconde: 0 };
  private seconde = { images: 0, ms: 0 };
  private enCourse = false;
  private readonly texte: HTMLSpanElement;

  constructor(parent: HTMLElement) {
    this.el = document.createElement("div");
    this.el.id = "compteur-images";
    this.el.setAttribute("aria-hidden", "true");
    Object.assign(this.el.style, {
      position: "fixed",
      // Lot TR2 : en haut au centre, sous le chrono — en bas, « Copier » recouvrait la flèche « gauche » au toucher.
      left: "50%",
      top: "calc(56px + env(safe-area-inset-top))",
      transform: "translateX(-50%)",
      width: "max-content",
      maxWidth: "90vw",
      zIndex: "50",
      padding: "2px 6px",
      font: "600 12px/1.3 'JetBrains Mono', monospace",
      color: "#fff6e0",
      background: "rgba(42, 30, 22, 0.72)",
      borderRadius: "4px",
      pointerEvents: "none",
    });
    this.texte = document.createElement("span");
    const copier = document.createElement("button");
    copier.id = "copier-releve";
    copier.type = "button";
    copier.textContent = "Copier";
    Object.assign(copier.style, { marginLeft: "8px", minHeight: "32px", padding: "0 10px", font: "inherit", color: "inherit", background: "#2a1e16", border: "1px solid #fff6e0", borderRadius: "4px", pointerEvents: "auto", cursor: "pointer" });
    copier.addEventListener("click", () => {
      void navigator.clipboard.writeText(this.rapport()).then(
        () => (copier.textContent = "Copié"),
        () => window.prompt("Relevé", this.rapport()),
      );
      copier.blur(); // Entrée et Espace restent au jeu
    });
    this.el.removeAttribute("aria-hidden");
    this.el.append(this.texte, copier);
    parent.append(this.el);
  }

  /** La moyenne de la course, en images par seconde. */
  private moyenne() {
    return this.releve.ms > 0 ? Math.round((this.releve.images * 1000) / this.releve.ms) : 0;
  }

  /** Ce que « Copier » met dans le presse-papiers. */
  rapport(): string {
    return [
      `Fluidité Track : moyenne ${this.moyenne()} i/s, pire seconde ${this.releve.pireSeconde || "—"} i/s, sur ${Math.round(this.releve.ms / 1000)} s de course`,
      `Qualité : ${this.etiquette || "—"} · écran ${window.innerWidth} × ${window.innerHeight} @${window.devicePixelRatio}`,
      navigator.userAgent,
    ].join("\n");
  }

  private compter(intervalle: number, phase: string) {
    if (phase === "countdown") {
      this.releve = { images: 0, ms: 0, pireSeconde: 0 };
      this.seconde = { images: 0, ms: 0 };
    }
    const avant = this.enCourse;
    this.enCourse = phase === "racing";
    if (!avant || !this.enCourse || intervalle > 5000) return;
    this.releve.images++;
    this.releve.ms += intervalle;
    this.seconde.images++;
    this.seconde.ms += intervalle;
    if (this.seconde.ms < 1000) return;
    const ips = Math.max(1, Math.round((this.seconde.images * 1000) / this.seconde.ms));
    this.releve.pireSeconde = this.releve.pireSeconde ? Math.min(this.releve.pireSeconde, ips) : ips;
    this.seconde = { images: 0, ms: 0 };
  }

  /** À chaque image (`requestAnimationFrame`) : `now` en ms, `phase` de la course (`pause` quand elle est figée). */
  image(now: number, phase = "") {
    if (this.dernier >= 0) this.compter(now - this.dernier, phase);
    if (this.dernier >= 0) this.pire = Math.max(this.pire, now - this.dernier);
    this.dernier = now;
    if (this.debut < 0) this.debut = now;
    this.images++;
    const duree = now - this.debut;
    if (duree < 1000) return;
    this.mesure = { ips: Math.round(((this.images - 1) * 1000) / duree), pireMs: Math.round(this.pire) };
    this.texte.textContent = `${this.mesure.ips} i/s · pire ${this.mesure.pireMs} ms · course : moy ${this.moyenne()}, pire s ${this.releve.pireSeconde || "—"}${this.etiquette && ` · ${this.etiquette}`}`;
    this.debut = now;
    this.images = 1;
    this.pire = 0;
  }
}
