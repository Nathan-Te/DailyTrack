// Lot UI1 : l'ambiance claire ou nuit dans un jeu qui active la variante douce. Script classique, chargé dans <head> AVANT le premier affichage (aucun éclair de l'autre ambiance) : un fichier du site, rien en ligne.
// Il pose `data-ambiance` sur <html> : le choix fait sur le portail (`cdj:ambiance`, lu seulement : un jeu ne l'écrit pas), sinon le réglage de l'appareil. Seuls les panneaux le lisent (douxJetons.css).
(function () {
  var appareil = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  function poser() {
    var choix = null;
    try {
      choix = window.localStorage.getItem("cdj:ambiance");
    } catch (e) {
      /* stockage refusé : le réglage de l'appareil */
    }
    if (choix !== "claire" && choix !== "nuit") choix = appareil && appareil.matches ? "nuit" : "claire";
    document.documentElement.setAttribute("data-ambiance", choix);
  }
  poser();
  if (appareil && appareil.addEventListener) appareil.addEventListener("change", poser);
  // Le portail ouvert dans un autre onglet a changé l'ambiance.
  window.addEventListener("storage", poser);
})();
