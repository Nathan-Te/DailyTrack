// Lot DA3 — l'outil de `?debug` du style « jouets » : « Avant / Après », les images par seconde et « Copier ». À part (lot DA7) : un joueur ne le télécharge pas.
export function barreDebug(hote: HTMLElement, theme: string, basculer: () => boolean): { image(): void; retirer(): void } {
  const barre = document.createElement("div");
  barre.className = "blocks-debug-barre";
  const bouton = (id: string, texte: string): HTMLButtonElement => {
    const b = document.createElement("button");
    b.type = "button";
    b.id = id;
    b.textContent = texte;
    b.className = "blocks-debug";
    barre.append(b);
    return b;
  };
  const avant = bouton("avant-apres", "Avant / Après : après (jouets)");
  const copier = bouton("copier-debug", "Copier");
  const ligne = document.createElement("span");
  ligne.className = "blocks-debug";
  barre.append(ligne);
  avant.addEventListener("click", () => (avant.textContent = basculer() ? "Avant / Après : après (jouets)" : "Avant / Après : avant"));
  copier.addEventListener("click", () => void navigator.clipboard?.writeText(`${ligne.textContent} · ${theme} · ${innerWidth}×${innerHeight} @${devicePixelRatio} · ${navigator.userAgent}`));
  hote.append(barre);
  let n = 0;
  let depuis = performance.now();
  return {
    image() {
      n++;
      const t = performance.now();
      if (t - depuis < 1000) return;
      ligne.textContent = `${Math.round((n * 1000) / (t - depuis))} images/s`; // i18n-ok: outil de ?debug
      n = 0;
      depuis = t;
    },
    retirer: () => barre.remove(),
  };
}
