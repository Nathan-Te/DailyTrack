// Lot DA4 — les outils de `?debug` : le compteur d'images (avec « Copier ») et le bouton « Avant / Après » (l'ancien dessin et le nouveau).

export function monterOutils(href: string, ancien: boolean): void {
  const boite = document.createElement("div");
  boite.id = "volume-outils";
  Object.assign(boite.style, { position: "fixed", left: "50%", transform: "translateX(-50%)", bottom: "8px", whiteSpace: "nowrap", zIndex: "50", display: "flex", gap: "6px", alignItems: "center", font: "12px ui-monospace, monospace", color: "#fff", background: "rgba(0,0,0,.7)", padding: "4px 6px", borderRadius: "6px" });
  const texte = document.createElement("span");
  texte.textContent = "… i/s"; // i18n-ok: compteur d'images de ?debug, en français seulement
  const bouton = (libelle: string, agir: () => void): HTMLButtonElement => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = libelle;
    Object.assign(b.style, { font: "inherit", color: "#fff", background: "#2d333b", border: "1px solid #8b949e", borderRadius: "4px", padding: "3px 8px", cursor: "pointer" });
    b.addEventListener("click", () => {
      b.blur();
      agir();
    });
    return b;
  };
  let releve = "";
  const copier = bouton("Copier", () => void navigator.clipboard?.writeText(releve));
  const bascule = bouton(ancien ? "Avant → Après" : "Après → Avant", () => location.assign(location.pathname + href));
  boite.append(texte, copier, bascule);
  document.body.appendChild(boite);

  // Une mesure par seconde : la moyenne et la pire image de la seconde.
  let debut = performance.now();
  let avant = debut;
  let images = 0;
  let pire = 0;
  const image = (t: number): void => {
    images++;
    pire = Math.max(pire, t - avant);
    avant = t;
    if (t - debut >= 1000) {
      const fps = Math.round((images * 1000) / (t - debut));
      texte.textContent = `${fps} i/s · pire ${Math.round(pire)} ms`; // i18n-ok: compteur d'images de ?debug
      releve = `Jump ${ancien ? "ancien" : "volume"} · ${texte.textContent} · ${window.innerWidth}×${window.innerHeight}@${window.devicePixelRatio} · ${href} · ${navigator.userAgent}`;
      debut = t;
      images = 0;
      pire = 0;
    }
    requestAnimationFrame(image);
  };
  requestAnimationFrame(image);
}
