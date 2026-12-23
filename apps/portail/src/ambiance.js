// Lot U7 : l'ambiance claire ou nuit du portail. Script classique, chargé dans <head> AVANT le premier affichage (aucun éclair de la mauvaise ambiance) : un fichier du site, rien en ligne.
// Il pose `data-ambiance` sur <html> (le choix gardé sur l'appareil, sinon le réglage de l'appareil), la couleur de la barre du navigateur, et écoute le bouton lune / soleil de la barre
// (`[data-ambiance-bouton]`, libellés dans `data-label-claire` / `data-label-nuit`). La clé n'est écrite que si le joueur touche le bouton (réglage gardé : `CLES_GARDEES` de @cdj/profile).
(function () {
  var CLE = "cdj:ambiance";
  var racine = document.documentElement;
  var appareil = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  var choix = null;
  try {
    var lu = window.localStorage.getItem(CLE);
    if (lu === "claire" || lu === "nuit") choix = lu;
  } catch (e) {
    /* stockage refusé : le réglage de l'appareil */
  }

  function courante() {
    return choix || (appareil && appareil.matches ? "nuit" : "claire");
  }

  function etiqueter(bouton) {
    var libelle = bouton.getAttribute(courante() === "nuit" ? "data-label-claire" : "data-label-nuit");
    if (libelle) bouton.setAttribute("aria-label", libelle);
  }

  function poser() {
    racine.setAttribute("data-ambiance", courante());
    var meta = document.querySelector('meta[name="theme-color"]');
    var fond = window.getComputedStyle(racine).getPropertyValue("--dj-fond").trim();
    // La feuille n'est pas encore là au tout premier passage (dans <head>) : les deux couleurs de la charte.
    if (meta) meta.setAttribute("content", fond || (courante() === "nuit" ? "#14233B" : "#FBF3E4"));
    var boutons = document.querySelectorAll("[data-ambiance-bouton]");
    for (var i = 0; i < boutons.length; i++) etiqueter(boutons[i]);
  }

  poser();
  document.addEventListener("DOMContentLoaded", poser);
  if (appareil && appareil.addEventListener) appareil.addEventListener("change", poser);
  // Un autre onglet a changé l'ambiance.
  window.addEventListener("storage", function (e) {
    if (e.key !== CLE) return;
    choix = e.newValue === "claire" || e.newValue === "nuit" ? e.newValue : null;
    poser();
  });
  document.addEventListener("click", function (e) {
    var cible = e.target && e.target.closest ? e.target.closest("[data-ambiance-bouton]") : null;
    if (!cible) return;
    choix = courante() === "nuit" ? "claire" : "nuit";
    try {
      window.localStorage.setItem(CLE, choix);
    } catch (err) {
      /* stockage refusé : le choix vaut pour cette page */
    }
    poser();
  });
})();
