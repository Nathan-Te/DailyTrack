// Lot MQ3 — les écrans de Daily Track : « Aujourd'hui » (captures du jeu) et « Proposé » (composants du socle, sur le décor capturé). Assemblé par `docs/plateforme/maquettes/outil-interface/assembler.mjs`.
document.head.insertAdjacentHTML("beforeend", `<style>
.scene { --police: "Barlow Condensed"; --italique: italic; --graisse: 800; --action: #e8552d; --action-texte: #1e1b19; --action-bas: #8e2e14; --action-jeu: #e8552d; --action-jeu-texte: #1e1b19; --action-jeu-bas: #8e2e14; }
.scene[data-amb="claire"] { --carte: #fffaf0; --creux: #f3e7d0; --texte: #2a1e16; --doux: #6b5847; --bord: #e4d5b9; --accent: #a5381a; --choix: #2a1e16; --choix-texte: #fff4e0; --voile: rgba(16, 20, 30, .34); }
.scene[data-amb="nuit"] { --carte: #221f1d; --creux: #332e2a; --texte: #f4efe6; --doux: #cfc6ba; --bord: #4a433d; --accent: #ff8a5c; --choix: #f4efe6; --choix-texte: #1e1b19; --voile: rgba(8, 10, 16, .55); }
.marque .voix { background: #1c1a19; border-radius: 14px; padding: 10px 16px; font-size: 66px; line-height: .9; color: #fff; text-shadow: 0 3px 0 rgba(0, 0, 0, .45); text-transform: uppercase; }
.marque .voix b { display: block; color: #ff7a45; font-weight: 800; }
.tel .marque .voix { font-size: 34px; }
.vignette { width: 100%; height: 100%; object-fit: cover; border-radius: 10px; display: block; }
.coupe { position: relative; min-width: 0; border-radius: 12px; background: var(--creux); padding: 6px 8px; min-height: 54px; display: flex; flex-direction: column; justify-content: center; }
.coupe.choisi { background: var(--choix); color: var(--choix-texte); }
.coupe small { font: 700 10px "Archivo"; text-transform: uppercase; opacity: .85; white-space: nowrap; overflow: hidden; }
.coupe span { font: italic 800 17px "Barlow Condensed"; text-transform: uppercase; line-height: 1; }
.tel .coupe span { font-size: 13px; }
.circuit { display: flex; flex-direction: column; gap: 4px; background: var(--carte); color: var(--texte); border-radius: 14px; padding: 6px; box-shadow: 0 6px 16px rgba(0, 0, 0, .28); text-align: center; }
.circuit.choisi { outline: 4px solid var(--action); }
.circuit .image { position: relative; aspect-ratio: 4 / 3; border-radius: 10px; overflow: hidden; background: #333; }
.circuit.ferme img { filter: grayscale(1) brightness(.55); }
.circuit .image svg { position: absolute; left: calc(50% - 14px); top: calc(50% - 14px); width: 28px; height: 28px; color: #fff; }
.circuit span { font: italic 800 17px "Barlow Condensed"; text-transform: uppercase; }
.tel .circuit span { font-size: 13px; }
.tuile { border-radius: 16px; background: var(--carte); color: var(--texte); box-shadow: 0 8px 22px rgba(0, 0, 0, .28); display: flex; align-items: center; gap: 14px; padding: 14px 18px; }
.tel .tuile { padding: 8px 12px; gap: 10px; border-radius: 14px; }
.tuile.action { background: var(--action); color: var(--action-texte); box-shadow: 0 6px 0 var(--action-bas), 0 10px 24px rgba(0, 0, 0, .3); }
.tuile strong { display: block; font: italic 800 28px "Barlow Condensed"; text-transform: uppercase; line-height: 1; }
.tel .tuile strong { font-size: 19px; }
.tuile.action strong { font-size: 40px; }
.tel .tuile.action strong { font-size: 27px; }
.tuile small { font: 600 13px "Archivo"; }
.tel .tuile small { font-size: 11px; }
.dock { position: absolute; display: flex; gap: 2px; padding: 4px; border-radius: 16px; background: var(--carte); color: var(--texte); box-shadow: 0 8px 22px rgba(0, 0, 0, .28); }
.dock span { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; min-width: 92px; min-height: 52px; font: 700 12px "Archivo"; white-space: nowrap; padding: 0 6px; }
.tel .dock span { min-width: 56px; min-height: 46px; font-size: 10px; padding: 0 4px; }
.coin { position: absolute; display: flex; gap: 8px; }
.coin .btn { background: var(--carte); box-shadow: 0 4px 12px rgba(0, 0, 0, .25); }
.cible-ligne { display: flex; flex-direction: column; align-items: center; gap: 4px; flex: 1; border-radius: 12px; padding: 8px 4px; background: var(--creux); }
.cible-ligne.eue { opacity: 1; background: var(--creux); }
.cible-ligne.eue::after { content: "✓"; font: 700 12px "Archivo"; }
.cible-ligne.viser { outline: 3px solid var(--action); }
.cible-ligne.viser::after { content: attr(data-viser); font: 700 10px "Archivo"; text-transform: uppercase; color: var(--accent); }
.tel .cible-ligne { padding: 5px 2px; gap: 2px; }
.pastille { width: 30px; height: 30px; border-radius: 9px; flex: none; }
.tel .pastille { width: 44px; height: 44px; }
.pc .pastille { width: 34px; height: 34px; }
</style>`);

const NOMS_COUPES = [["Stadium", "Stade", "Big Stands", "Grands Gradins"], ["Countryside", "Campagne", "First Furrows", "Premiers Sillons"], ["Rally", "Rallye", "Mad Dust", "Poussière Folle"], ["City", "Ville", "Live Streets", "Rues Vives"], ["Canyon", "Canyon", "Mesa Fire", "Feu des Mesas"], ["Ice Floe", "Banquise", "Deep Freeze", "Plein Gel"], ["Lagoon", "Lagon", "Turquoise Waters", "Eaux Turquoise"], ["Night", "Nuit", "Black Neons", "Néons Noirs"], ["Volcano", "Volcan", "Ember Heart", "Cœur de Braise"], ["Mountain Pass", "Col alpin", "Roof of the World", "Toit du Monde"]];
const CIRCUITS = [["South Stand", "Tribune Sud"], ["Mad Lawn", "Pelouse Folle"], ["High Chicane", "Chicane Haute"], ["Lap of Honour", "Tour d'Honneur"], ["Grand Final", "Grande Finale"]];
const PILOTES = [["Orage", "36,219", "d"], ["Crabe", "37,314", "o"], ["Mulot", "37,872", "o"], ["Marmotte", "38,575", "o"], ["Fusée", "39,552", "o"], ["Galet", "40,005", "a"], ["Comète", "41,299", "a"], ["Pétale", "41,789", "a"], ["Renard", "43,319", "a"], ["Rafale", "44,666", "b"], ["Tonnerre", "45,006", "b"], ["Sirocco", "50,755", "b"]];
const t = (c, s) => (c.l === "fr" ? s : s.replace(",", ".")) + " s";
const nomMed = (c, m) => ({ d: c.L("Diamond", "Diamant"), o: c.L("Gold", "Or"), a: c.L("Silver", "Argent"), b: "Bronze" })[m];
const barreJeu = (c, retour, droite) => `<div class="abs lig" style="left:${c.tel ? 8 : 20}px;top:${c.tel ? 8 : 20}px;right:${c.tel ? 8 : 20}px;justify-content:space-between"><div class="hud" style="position:static;height:44px;padding:0 14px 0 8px;gap:6px">${icone("retour")}<span class="voix" style="font-size:18px">${retour}</span></div>${droite ? `<div class="hud" style="position:static;height:44px;padding:0 14px"><span class="num" style="font-size:13px">${droite}</span></div>` : ""}</div>`;
const liste = (l) => `<ul>${l.map((x) => `<li>${x}</li>`).join("")}</ul>`;
const notes = (change, bouge, cg, avant = "") => `${avant}<h3>Ce qui change</h3>${liste(change)}<h3>Ce qui disparaît ou change de place</h3>${liste(bouge.length ? bouge : ["Rien."])}<h3>Version CrazyGames</h3>${liste(cg)}`;

// ——— 1. Menu principal ———
function menu(c) {
  const T = c.tel;
  const tuile = (cls, ic, titre, sous, style = "") => `<div class="tuile ${cls}" style="${style}">${icone(ic)}<div class="plein-l"><strong>${titre}</strong><small>${sous}</small></div></div>`;
  const jour = tuile("action", "calendrier", c.L("Daily circuit", "Circuit du jour"), c.L("Mountain Pass · #15 · Not raced today", "Col alpin · n° 15 · Pas encore couru aujourd'hui"));
  const camp = tuile("", "coupe", c.L("Campaign", "Campagne"), c.L("Cup 1 · Stadium — circuit 1/5", "Coupe 1 · Stade — circuit 1/5"));
  const salon = tuile("", "salon", c.L("Room", "Salon"), c.L("3 drivers online", "3 pilotes en ligne"));
  const garage = tuile("", "garage", "Garage", c.L("1 / 10 cars", "1 / 10 voiture"));
  const util = [["engrenage", "Settings", "Réglages"], ["coupe", "Leaderboard", "Classement"], ["archives", "Past days", "Jours passés"], ["aide", "How to play", "Comment jouer"], ["profil", "Profile", "Profil"]];
  const marque = `<div class="abs marque" style="left:${T ? 14 : 36}px;top:${T ? 56 : 92}px"><div class="voix">Du Jour<b>Track</b></div></div>`;
  const plein = `<div class="coin" style="right:${T ? 8 : 20}px;top:${T ? 8 : 20}px"><span class="btn rond">${icone("plein")}</span></div>`;
  const voiture = (bas, gauche) => `<div class="abs" style="left:${gauche};bottom:${bas}px;transform:translateX(-50%);text-align:center;color:#fff;background:#1c1a19;border-radius:12px;padding:4px 14px;white-space:nowrap"><div class="voix" style="font-size:${T ? 15 : 24}px">SPARROW</div><div style="font-size:${T ? 10 : 12}px">${c.L("Swipe to spin it", "Glisse pour la faire tourner")}</div></div>`;
  const retour = `<div class="abs hud" style="left:${T ? 8 : 20}px;top:${T ? 8 : 20}px;height:44px;padding:0 14px 0 8px;gap:4px">${icone("retour")}<span style="font:400 13px 'Archivo Black'">DU JOUR</span></div>`;
  const dock = (style) => `<div class="dock" style="${style}">${util.map(([i, en, fr]) => `<span>${icone(i)}${c.L(en, fr)}</span>`).join("")}</div>`;
  if (c.opt.v === "b") {
    const l = T ? 300 : 420;
    return `${c.fond("menu")}${retour}${plein}
    <div class="panneau" style="left:0;top:0;bottom:0;width:${l}px;border-radius:0 22px 22px 0;padding:${T ? "58px 12px 8px" : "88px 24px 20px"};gap:${T ? 7 : 12}px">
      ${T ? "" : `<div class="voix" style="font-size:54px;line-height:.9;text-transform:uppercase">Du Jour <span style="color:var(--accent)">Track</span></div>`}
      ${jour}
      ${[["coupe", "Campaign", "Campagne", "1/5"], ["salon", "Room", "Salon", "3"], ["garage", "Garage", "Garage", "1/10"]].map(([i, en, fr, v]) => `<div class="bloc lig" style="min-height:${T ? 44 : 56}px">${icone(i)}<strong class="voix plein-l" style="font-size:${T ? 18 : 24}px;text-transform:uppercase">${c.L(en, fr)}</strong><span class="num">${v}</span></div>`).join("")}
      <div style="margin-top:auto;display:grid;grid-template-columns:repeat(5,1fr)">${util.map(([i, , fr]) => `<span class="btn plat rond" title="${fr}" style="width:auto">${icone(i)}</span>`).join("")}</div>
    </div>${voiture(T ? 14 : 36, T ? "68%" : "66%")}`;
  }
  return `${c.fond("menu")}${retour}${marque}${plein}
    <div class="abs col" style="left:${T ? 10 : 32}px;bottom:${T ? 66 : 108}px;width:${T ? 300 : 470}px;gap:${T ? 9 : 16}px">${jour}${camp}</div>
    <div class="abs col" style="right:${T ? 10 : 32}px;bottom:${T ? 66 : 108}px;width:${T ? 190 : 300}px;gap:${T ? 9 : 16}px">${salon}${garage}</div>
    ${voiture(T ? 68 : 116, "55%")}
    ${dock(`left:50%;transform:translateX(-50%);bottom:${T ? 8 : 24}px`)}`;
}

// ——— 2. Campagne ———
function campagne(c) {
  const T = c.tel, m = T ? 8 : 24;
  const coupes = NOMS_COUPES.map(([th, fr, en2, fr2], i) => `<div class="coupe${i === 0 ? " choisi" : ""}"><small>${i ? icone("cadenas").replace('class="i"', 'class="i" style="width:11px;height:11px"') : ""} ${i + 1}${T ? "" : ` · ${c.L(th, fr)}`}</small><span>${c.L(en2, fr2)}</span></div>`).join("");
  const circuits = CIRCUITS.map((n, i) => `<div class="circuit${i === 0 ? " choisi" : " ferme"}"><div class="image"><img class="vignette" alt="" src="${c.img(`vignette-circuit-${i + 1}`)}">${i ? icone("cadenas") : ""}</div><span>1-${i + 1} ${c.L(n[0], n[1])}</span></div>`).join("");
  const temps = [["d", "33,041"], ["o", "34,519"], ["a", "35,344"], ["b", "37,387"]].map(([k, v]) => `<div class="cible-ligne${k === "b" ? " viser" : ""}" data-viser="${c.L("aim", "à viser")}">${med(k)}<span class="petit">${nomMed(c, k)}</span><span class="num petit">${t(c, v)}</span></div>`).join("");
  return `${c.fond("campagne")}
    <div class="panneau" style="left:${m}px;right:${m}px;top:${m}px;padding:${T ? "8px 10px" : "14px 18px"};gap:${T ? 6 : 10}px">
      <div class="lig"><span class="btn rond">${icone("retour")}</span><span class="titre" style="font-size:${T ? 24 : 36}px">${c.L("Campaign", "Campagne")}</span>
        <div class="plein-l" style="padding-left:${T ? 6 : 24}px"><div class="leg">${c.L("Next car", "Prochaine voiture")}</div><div class="petit"><b class="voix">BADGER</b> ${c.L("Finish cup 1 · 0/5", "Finis la coupe 1 · 0/5")}</div></div>
        <div style="text-align:right"><div class="voix" style="font-size:${T ? 16 : 22}px">0 / 50 ${c.L("circuits", "circuits")}</div><div class="lig petit" style="gap:8px;justify-content:flex-end">${["b", "a", "o", "d"].map((k) => `<span class="lig" style="gap:3px">${med(k)}0</span>`).join("")}</div></div>
        <span class="btn rond">${icone("plein")}</span></div>
      <div style="display:grid;grid-template-columns:repeat(${T ? 10 : 10},1fr);gap:${T ? 3 : 8}px">${coupes}</div>
    </div>
    <div class="abs" style="left:${m}px;bottom:${m}px;width:${T ? 500 : 900}px;display:grid;grid-template-columns:repeat(5,1fr);gap:${T ? 6 : 12}px">${circuits}</div>
    <div class="panneau" style="right:${m}px;bottom:${m}px;width:${T ? 314 : 468}px">
      <div class="titre" style="font-size:${T ? 20 : 32}px"><span style="color:var(--accent)">1-1</span> ${c.L("South Stand", "Tribune Sud")}</div>
      <div class="lig" style="gap:6px">${temps}</div>
      <div class="lig petit entre"><span class="doux">${c.L("Your best", "Ton record")} <b class="num">—</b></span><span class="doux">${c.L("Rank", "Classement")} <b class="num">—</b></span></div>
      <span class="btn action">${c.L("Play", "Jouer")} <span class="num" style="font-size:14px;font-style:normal">1-1</span></span>
    </div>`;
}

// ——— 3. En course ———
function course(c) {
  const T = c.tel, m = T ? 8 : 16;
  const fond = { stade: "course", canyon: "course-canyon", nuit: "course-nuit" }[c.opt.ciel];
  const gauche = ["pause", "drapeau", "boucle", "camera", "plein"].filter((x) => T || !["drapeau", "boucle"].includes(x));
  return `${c.fond(fond)}
    <div class="hud" style="left:${m}px;top:${m}px;height:44px">${gauche.map((i) => `<span class="btn">${icone(i)}</span>`).join("")}</div>
    <div class="hud" style="left:50%;transform:translateX(-50%);top:${m}px;height:${T ? 34 : 40}px"><span class="seg num" style="font-size:${T ? 20 : 26}px">${t(c, "7,992")}</span></div>
    <div class="abs lig" style="right:${m}px;top:${m}px">
      <div class="hud" style="position:static;height:${T ? 34 : 40}px"><span class="seg">${med("b")}<span class="num" style="font-size:${T ? 15 : 17}px">${t(c, "37,387")}</span></span></div>
      <div class="hud" style="position:static;height:44px"><span class="btn">${icone("fantome")}</span></div>
    </div>
    <div class="hud" style="left:50%;transform:translateX(-50%);bottom:${m}px;height:28px"><span class="seg num" style="font-size:14px">159 km/h</span></div>
    ${T ? `<div class="doigt" style="left:10px;bottom:10px;width:80px;height:80px">‹</div><div class="doigt" style="left:100px;bottom:10px;width:80px;height:80px">›</div>
      <div class="doigt" style="right:108px;bottom:10px;width:80px;height:68px;font-size:18px">${c.L("BRAKE", "FREIN")}</div><div class="doigt action" style="right:10px;bottom:12px;width:90px;height:92px">${c.L("GAS", "GAZ")}</div>`
    : `<div class="hud" style="left:${m}px;bottom:${m}px;height:30px;font:600 12px 'Archivo'"><span class="seg">${c.L("How to play · R: checkpoint · Enter: restart · C: camera · G: ghost · P: pause", "Comment jouer · R : point de contrôle · Entrée : recommencer · C : caméra · G : fantôme · P : pause")}</span></div>`}`;
}

// ——— 4. Arrivée ———
function arrivee(c) {
  const T = c.tel, jour = c.opt.quoi === "jour", centre = c.opt.v === "b";
  const temps = jour ? "36,892" : "34,928";
  const medaille = jour ? "d" : "a";
  const titre = jour ? c.L("Track #15 · Mountain Pass", "Circuit n° 15 · Col alpin") : c.L("Campaign · 1-1 South Stand · Stadium", "Campagne · 1-1 Tribune Sud · Stade");
  const grand = `<div class="lig" style="gap:${T ? 12 : 22}px;justify-content:${centre ? "center" : "flex-start"}">${med(medaille, true)}
    <div><div class="num" style="font-size:${T ? 40 : 66}px;line-height:1">${t(c, temps)}</div>
    <div class="voix" style="font-size:${T ? 16 : 24}px;text-transform:uppercase">${jour ? c.L("Faster than the author!", "Meilleur que l'auteur !") : c.L("Silver medal", "Médaille Argent")}</div></div></div>`;
  const badges = `<div class="lig" style="flex-wrap:wrap;gap:6px;justify-content:${centre ? "center" : "flex-start"}">
    <span class="puce forte">${jour ? c.L("First time", "Premier temps") : c.L("Circuit done!", "Circuit fini !")}</span>
    ${jour ? `<span class="puce">${c.L("No respawn", "Sans reprise")}</span><span class="puce">${c.L("3rd of 128", "3e sur 128")}</span>` : `<span class="puce">${c.L("1-2 is open", "Le 1-2 est ouvert")}</span><span class="puce">${c.L("12th of 87", "12e sur 87")}</span>`}
    ${!jour && c.opt.ecart === "oui" ? `<span class="puce" style="background:var(--action);color:var(--action-texte)">${c.L("0.409 s from Gold", "Encore 0,409 s pour l'Or")}</span>` : ""}</div>`;
  const echelle = jour ? "" : `<div class="lig" style="gap:6px">${[["b", "37,387", "eue"], ["a", "35,344", "eue"], ["o", "34,519", "viser"], ["d", "33,041", ""]].map(([k, v, e]) => `<div class="cible-ligne ${e}" data-viser="${c.L("next", "à viser")}">${med(k)}<span class="num petit">${t(c, v)}</span></div>`).join("")}</div>`;
  const piece = jour ? `<div class="bloc lig"><span class="num petit plein-l">Du Jour · Track #15 — ${t(c, temps)} — 💎</span><span class="btn" style="background:var(--carte)">${c.L("Copy", "Copier")}</span></div>`
    : `<div class="bloc lig"><div class="plein-l"><div class="leg">${c.L("New part", "Nouvelle pièce")}</div><div class="voix" style="font-size:${T ? 15 : 19}px;text-transform:uppercase">${c.L("Rim colour — Black", "Couleur des jantes — Noires")}</div></div><span class="btn" style="background:var(--carte)">${c.L("Try it", "Essayer")}</span><span class="btn plat" style="color:var(--accent);text-decoration:underline">${T ? "Garage ›" : c.L("See in Garage", "Voir au Garage")}</span></div>`;
  const boutons = jour
    ? `<span class="btn action">${c.L("Race again", "Recourir")}</span><div class="lig"><span class="btn plein-l">${c.L("Watch the lap", "Revoir le tour")}</span><span class="btn plein-l">${c.L("Next game ›", "Jeu suivant ›")}</span><span class="btn plat">Menu</span></div>`
    : `<div class="lig" style="gap:8px"><span class="btn action plein-l">${c.L("Next", "Suivant")} <span class="num" style="font-size:13px;font-style:normal">1-2</span></span><span class="btn plein-l" style="min-height:${T ? 48 : 60}px;font-size:${T ? 15 : 18}px">${icone("boucle")}${c.L("Race again", "Rejouer")}</span><span class="btn plat">Menu</span></div>`;
  const fond = c.fond(jour ? "course-canyon" : "arrivee") + `<div class="voile"></div>`;
  const barre = barreJeu(c, "DU JOUR", c.L("Tue, Oct 27", "Mar. 27 oct."));
  if (centre)
    return `${fond}${barre}
      <div class="panneau arrive" style="left:50%;margin-left:-${T ? 300 : 390}px;width:${T ? 600 : 780}px;top:${T ? 56 : 120}px;text-align:center;gap:${T ? 7 : 16}px;padding:${T ? "8px 14px" : "28px 32px"}">
      <div class="leg">${titre}</div>${grand}${badges}${T ? "" : echelle}${piece}${boutons}</div>`;
  return `${fond}${barre}
    <div class="panneau arrive" style="right:${T ? 8 : 24}px;top:${T ? 60 : 96}px;bottom:${T ? 8 : 24}px;width:${T ? 460 : 540}px;justify-content:center;gap:${T ? 7 : 18}px;padding:${T ? "8px 12px" : "32px"}">
    <div class="leg">${titre}</div>${grand}${badges}${echelle}${piece}<div class="col" style="margin-top:${T ? 0 : "auto"}">${boutons}</div></div>`;
}

// ——— 5. Circuit du jour, classement, pause, réglages ———
function rangs(c, n, fantomes) {
  return `<div class="sep" style="overflow:hidden">${PILOTES.slice(0, n).map(([nom, v, m], i) => `<div class="rang">${i < 3 ? `<span class="place p${i + 1}">${i + 1}</span>` : `<span class="num" style="width:28px;text-align:center">${i + 1}</span>`}<span class="plein-l">Démo ${nom}</span><span class="lig petit" style="gap:5px">${med(m)}${c.tel ? "" : nomMed(c, m)}</span><span class="num">${t(c, v)}</span>${fantomes ? `<span class="btn rond" style="${i === 0 ? "background:var(--choix);color:var(--choix-texte)" : ""}">${icone("fantome")}</span>` : ""}</div>`).join("")}</div>`;
}
const fantomesTete = (c) => `<div class="lig entre petit"><span><b class="voix">${c.L("1 ghost of 5", "1 fantôme sur 5")}</b> <span class="puce">${c.L("Suggested", "Proposé")}</span></span><span class="btn plat" style="min-height:44px;color:var(--accent);text-decoration:underline">${c.L("Untick all", "Tout décocher")}</span></div>`;
function cinq(c) {
  const T = c.tel, q = c.opt.quoi, voile = `<div class="voile"></div>`;
  const barre = barreJeu(c, q === "jour" ? "DU JOUR" : "TRACK", c.L("Tue, Oct 27 · #15", "Mar. 27 oct. · n° 15"));
  if (q === "classement")
    return `${c.fond("menu")}${voile}${barre}
      <div class="panneau" style="left:50%;margin-left:-${T ? 340 : 380}px;width:${T ? 680 : 760}px;top:${T ? 58 : 96}px;bottom:${T ? 8 : 24}px">
      <div class="lig entre"><div><div class="titre">${c.L("Leaderboard", "Classement")}</div><div class="leg">${c.L("Final · Mon, Oct 26 · 12 drivers", "Classement figé · lun. 26 oct. · 12 pilotes")}</div></div></div>${fantomesTete(c)}${rangs(c, 12, true)}</div>`;
  if (q === "pause") {
    const b = [["Restart", "Recommencer"], ["Last checkpoint", "Dernier point de contrôle"], ["Ghosts: hidden", "Fantômes : masqués"], ["Sound: on", "Son : activé"], ["Settings", "Réglages"], ["How to play", "Comment jouer"], ["Full screen", "Plein écran"]];
    return `${c.fond("pause")}${voile}<div class="panneau arrive" style="left:50%;margin-left:-${T ? 260 : 290}px;width:${T ? 520 : 580}px;top:${T ? 24 : 190}px">
      <div class="titre">Pause</div><div class="doux petit">${c.L("Campaign · 1-1 · Stadium", "Campagne · 1-1 · Stade")}</div><span class="btn action">${c.L("Resume", "Reprendre")}</span>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">${b.map(([en, fr]) => `<span class="btn">${c.L(en, fr)}</span>`).join("")}</div></div>`;
  }
  if (q === "reglages") {
    const rail = (l, i) => `<div class="rail">${l.map((x, k) => `<span class="${k === i ? "choisi" : ""}">${x}</span>`).join("")}</div>`;
    const oui = [c.L("Yes", "Oui"), c.L("No", "Non")];
    const lignes = [["Graphics quality", "Qualité graphique", rail(["Auto", c.L("Economy", "Économie"), c.L("Balanced", "Équilibrée"), c.L("Maximum", "Maximale")], 0)], ["Particles", "Particules", rail(oui, 0)], ["Tyre marks", "Traces de pneus", rail(oui, 0)], ["Camera shake", "Secousses de caméra", rail(oui, 0)], ["Reduce effects", "Réduire les effets", rail(oui, 1)], ["Sense of speed", "Sensation de vitesse", rail([c.L("None", "Aucune"), c.L("Soft", "Douce"), c.L("Normal", "Normale"), c.L("Strong", "Forte")], 2)], ["Shadows", "Ombres", rail(oui, 0)]];
    return `${c.fond("menu")}${voile}${barre}
      <div class="panneau" style="left:50%;margin-left:-${T ? 340 : 400}px;width:${T ? 680 : 800}px;top:${T ? 58 : 96}px;bottom:${T ? 8 : 24}px;overflow:hidden">
      <div class="titre">${c.L("Settings", "Réglages")}</div>${rail([c.L("Graphics", "Graphismes"), c.L("Sound", "Son"), c.L("Game", "Jeu"), c.L("Controls", "Commandes")], 0)}
      <div class="sep">${lignes.map(([en, fr, r]) => `<div class="lig" style="min-height:${T ? 52 : 58}px"><span class="plein-l">${c.L(en, fr)}</span><div style="width:${T ? 360 : 440}px">${r}</div></div>`).join("")}</div>
      <span class="btn">${c.L("Reset to defaults", "Rétablir les réglages par défaut")}</span></div>`;
  }
  return `${c.fond("course-canyon")}${voile}${barre}
    <div class="panneau" style="left:${T ? 8 : 120}px;right:${T ? 8 : 120}px;top:${T ? 58 : 130}px;bottom:${T ? 8 : 90}px;display:grid;grid-template-columns:1fr 1.25fr 1fr;gap:${T ? 10 : 24}px">
      <div class="col"><div class="titre">Track</div><div class="leg">${c.L("Today's circuit · Mountain Pass", "Circuit du jour · Col alpin")}</div>
        <div class="bloc petit doux">${c.L("You haven't raced yet today.", "Tu n'as pas encore couru aujourd'hui.")}</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">${[["d", "36,892"], ["o", "39,843"], ["a", "44,270"], ["b", "51,649"]].map(([k, v]) => `<div class="bloc lig" style="gap:6px">${med(k)}<span class="num petit">${t(c, v)}</span></div>`).join("")}</div>
        <span class="btn plat">${icone("fantome")}${c.L("Ghost: your best", "Fantôme : ton record")}</span><span class="btn action" style="margin-top:auto">${c.L("Race", "Courir")}</span></div>
      <div class="col" style="overflow:hidden"><div class="leg">${c.L("Final leaderboard · 12 drivers", "Classement figé · 12 pilotes")}</div>${fantomesTete(c)}${rangs(c, T ? 3 : 5, true)}<span class="btn plat" style="color:var(--accent);text-decoration:underline">${c.L("Full leaderboard", "Tout le classement")}</span></div>
      <div class="col"><div class="leg">${c.L("Room", "Salon")}</div><div class="petit">${c.L("Running: Canyon · next circuit in 05:38 · 3 players here", "En cours : Canyon · prochain circuit dans 05:38 · 3 joueurs présents")}</div><span class="btn">${c.L("Join the Room", "Rejoindre le Salon")}</span>
        <div style="margin-top:auto;display:grid;grid-template-columns:1fr 1fr;gap:6px">${[["Garage", "Garage"], ["Archives", "Archives"], ["Settings", "Réglages"], ["How to play", "Comment jouer"]].map(([en, fr]) => `<span class="btn plat" style="white-space:normal">${c.L(en, fr)}</span>`).join("")}</div><span class="btn plat">${c.L("My Du Jour profile", "Mon profil Du Jour")}</span></div>
    </div>`;
}

// ——— 6. Garage ———
function garage(c) {
  const T = c.tel, m = T ? 8 : 24;
  const voitures = [["Sparrow", "✓"], ["Pelican", c.L("New", "Nouveau")], ["Weasel", c.L("New", "Nouveau")], ["Badger", "4/7"], ["Moray", "4/10"], ["Gecko", "4/14"], ["Armadillo", "3/6"], ["Dragonfly", "0/1"], ["Boar", "4/30"], ["Sailfish", "0/3"]];
  const cats = [["Paint 6/13", "Peinture 6/13"], ["Liveries 6/18", "Livrées 6/18"], ["Decals 1/16", "Décor 1/16"], ["Rims 1/13", "Jantes 1/13"], ["Kits", "Kits"], ["Flames", "Flammes"], ["Neons", "Néons"], ["Trails", "Traînées"], ["Smoke", "Fumée"], ["Plate", "Plaque"], ["Horn", "Klaxon"], ["Finish", "Arrivée"]];
  const couleurs = ["#e8552d", "#b3274a", "#c2439a", "#c9a3d9", "#2f8ba0", "#7fd6e0", "#8a8f2a", "#e0a59a", "#f4efe6", "#17151a", "#d42a2a", "#2456c4", "#f2c522", "#1f7a4a", "#b9bec6", "#5a6070"];
  return `${c.fond("garage")}${barreJeu(c, "TRACK", c.L("1 / 10 cars", "3 voitures sur 10"))}
    <div class="panneau" style="left:${m}px;top:${T ? 58 : 96}px;bottom:${m}px;width:${T ? 196 : 300}px;overflow:hidden"><div class="titre" style="font-size:${T ? 20 : 32}px">Garage</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">${voitures.map(([n, e], i) => `<div class="bloc" style="min-height:${T ? 44 : 74}px;padding:6px;${i === 0 ? "outline:3px solid var(--action)" : ""}"><div class="voix" style="font-size:${T ? 13 : 17}px;text-transform:uppercase">${n}</div><span class="petit ${i > 2 ? "doux" : ""}">${i > 2 ? icone("cadenas").replace('class="i"', 'class="i" style="width:11px;height:11px"') : ""} ${e}</span></div>`).join("")}</div>
      ${T ? "" : `<div class="petit doux">${c.L("All cars drive the same: only the style changes.", "Toutes les voitures roulent pareil : seul le style change.")}</div>`}</div>
    <div class="panneau" style="right:${m}px;top:${T ? 58 : 96}px;bottom:${m}px;width:${T ? 316 : 430}px;overflow:hidden">
      <div class="lig entre"><div><div class="voix" style="font-size:${T ? 18 : 24}px;text-transform:uppercase">${c.L("Parts", "Pièces")}</div><div class="leg">${c.L("4 / 101 earned", "4 / 101 gagnées")}</div></div><span class="btn">Turbo</span><span class="btn">Drift</span></div>
      <div class="lig" style="gap:5px;flex-wrap:wrap"><span class="btn">${c.L("Random", "Au hasard")}</span>${[1, 2, 3].map((n) => `<span class="btn" style="gap:4px"><b class="num">${n}</b>${T ? "" : c.L("Keep", "Garder")}</span>`).join("")}</div>
      <div style="display:flex;flex-wrap:wrap;gap:4px">${cats.slice(0, T ? 6 : 12).map(([en, fr], i) => `<span class="btn" style="font-size:13px;${i === 0 ? "background:var(--choix);color:var(--choix-texte)" : ""}">${c.L(en, fr)}</span>`).join("")}${T ? `<span class="btn" style="font-size:13px">+6 ›</span>` : ""}</div>
      <div class="leg">${c.L("Colour", "Couleur")}</div>
      <div style="display:grid;grid-template-columns:repeat(${T ? 6 : 8},1fr);gap:4px">${couleurs.slice(0, T ? 6 : 16).map((k, i) => `<span class="pastille" style="background:${k};${i === 0 ? "outline:3px solid var(--texte);outline-offset:-1px" : ""}"></span>`).join("")}</div>
      ${T ? "" : `<div class="leg">${c.L("Finish", "Finition")}</div><div class="rail">${[c.L("Gloss", "Brillant"), c.L("Matt", "Mat"), c.L("Metallic", "Métallisé"), c.L("Pearl", "Nacré")].map((x, i) => `<span class="${i ? "" : "choisi"}">${x}</span>`).join("")}</div>
      <div class="leg">${c.L("Two-tone", "Deux tons")}</div><div class="rail">${[c.L("One colour", "Une couleur"), c.L("Roof", "Toit"), c.L("Hood", "Capot"), c.L("Sills", "Bas de caisse")].map((x, i) => `<span class="${i ? "" : "choisi"}">${x}</span>`).join("")}</div>`}</div>
    <div class="panneau" style="left:${T ? "43%" : "50%"};transform:translateX(-50%);bottom:${m}px;width:${T ? 230 : 440}px;text-align:center;gap:4px"><div class="leg">✓ ${c.L("Your car", "Ta voiture")}</div><div class="titre" style="font-size:${T ? 20 : 32}px">Sparrow</div>
      ${T ? "" : `<div class="petit">${c.L("A compact five-door hatch. Yours from day one.", "Compacte cinq portes, hayon, petit becquet. À toi dès le premier jour.")}</div>`}<div class="petit doux">${c.L("Swipe to spin it", "Glisse pour tourner autour")}</div></div>`;
}

const CG_COMMUN = "Pas de « ‹ DU JOUR », de plein écran du jeu, de mentions, de retours ni de liens Discord / Ko-fi (CrazyGames a les siens) ; le nom est « DAILY / TRACK ».";
maquette({
  id: "track",
  titre: "Daily Track — l'interface dans le nouveau style (MQ3)",
  onglets: [
    {
      nom: ["Menu", "Menu"], aujourdhui: () => "menu", propose: menu,
      options: [{ cle: "v", nom: "Variante", valeurs: [["a", "A · scène ouverte (recommandée)"], ["b", "B · colonne"]] }],
      notes: () => notes(
        ["Une seule action forte : « Circuit du jour ». Le reste sont des cartes claires, sans contour, à ombre douce.", "Variante A : la voiture reste au centre ; les cinq entrées secondaires (Réglages, Classement, Jours passés, Comment jouer, Profil) sont une seule barre au centre en bas, avec une icône chacune.", "Variante B : tout dans une colonne à gauche, comme la colonne du portail. Plus calme, mais elle couvre près d'un tiers de l'écran et les entrées secondaires n'ont plus de mot visible.", "Aucun voile sur le menu : la scène se voit entière."],
        ["« Réglages » n'est plus un bouton plus gros que ses voisins.", "La barre de progression de la tuile Campagne disparaît (le texte « circuit 1/5 » reste)."],
        [CG_COMMUN, "La tuile « Salon » s'appelle « Live Lobby » ; la tuile principale est le « Daily Challenge » ; pas de « Profil » ni de « Jours passés » (profil et synchronisation sont neutralisés dans ce build)."],
        `<div class="reco"><b>Recommandation : A.</b> Elle garde la place de chaque entrée d'aujourd'hui (rien à réapprendre), laisse la voiture héroïne et n'a qu'un point rouge à l'écran. « Aujourd'hui » montre le menu de la recette ; en production l'accueil est encore l'étiquette (onglet 5, « Circuit du jour »), qui reste derrière la tuile.</div>`),
    },
    {
      nom: ["Campaign", "Campagne"], aujourdhui: () => "campagne", propose: campagne,
      notes: () => notes(
        ["Mêmes trois zones qu'aujourd'hui (coupes en haut, circuits en bas à gauche, fiche et « Jouer » en bas à droite) : on ne réapprend rien.", "Cartes sans contour noir ; le circuit choisi porte un liseré orange ; les circuits fermés sont grisés avec un cadenas.", "Les quatre temps passent en une ligne, la médaille « à viser » entourée."],
        ["Rien ne disparaît. Les quatre temps passent d'une grille 2 × 2 à une ligne."],
        [CG_COMMUN, "La barre dit « ‹ MENU » ; la prochaine voiture suit la table de CrazyGames (départ sur la GT)."]),
    },
    {
      nom: ["Racing", "En course"], aujourdhui: () => "course", propose: course,
      options: [{ cle: "ciel", nom: "Ciel", valeurs: [["stade", "Stade (jour)"], ["canyon", "Canyon"], ["nuit", "Nuit"]] }],
      notes: () => notes(
        ["Des plaques opaques et foncées, dans les deux ambiances : le contraste ne dépend plus du ciel (mesures dans le README).", "Les cinq boutons sont réunis en une seule barre ; le chrono reste au centre ; la vitesse est une petite plaque.", "<b>Une seule médaille</b> : celle qu'on vise, au lieu de la liste des quatre. Elle passe à la suivante quand on la dépasse.", "Commandes tactiles aux mêmes places et à la même taille, coins ronds ; fond assombri à 64 % avec un liseré clair (translucidité déjà présente, à inscrire à la charte)."],
        ["La liste des quatre médailles (campagne) ne se voit plus en course : les quatre temps restent sur la fiche du circuit et à l'arrivée.", "La pause, la caméra, le plein écran et le fantôme restent en vue (demandes de Nathan, charte rév. 7 et 12).", "Le circuit du jour ajoute au chrono le point de contrôle et l'écart, dans la même plaque (inchangé)."],
        ["Pas de bouton plein écran : la barre de gauche en a quatre.", "Pas de « Comment jouer » en bas à gauche avec Échap : la ligne d'aide n'en parle pas."]),
    },
    {
      nom: ["Finish", "Arrivée"], aujourdhui: (c) => (c.opt.quoi === "jour" ? "arrivee-jour" : "arrivee"), propose: arrivee,
      options: [
        { cle: "v", nom: "Variante", valeurs: [["a", "A · panneau de côté (recommandée)"], ["b", "B · au centre"]] },
        { cle: "quoi", nom: "Arrivée", valeurs: [["campagne", "Campagne"], ["jour", "Circuit du jour"]] },
        { cle: "ecart", nom: "Écart à la médaille", valeurs: [["non", "Sans"], ["oui", "Avec (option)"]] },
      ],
      notes: () => notes(
        ["La médaille d'abord, en grand, avec le temps : c'est ce qu'on vient voir. Elle arrive avec un petit rebond (rien si « réduire les animations »).", "L'échelle des quatre médailles montre ce qui est gagné (✓) et la suivante (« à viser ») : c'est ce qui donne envie de repartir.", "La place et le déblocage en pastilles ; la pièce gagnée dans un bloc.", "Deux gros boutons côte à côte : « Suivant » (orange, comme aujourd'hui) et « Rejouer » ; « Menu » discret. Entrée et P inchangés.", "Variante B : plus solennelle, mais elle cache la voiture et, sur téléphone, l'échelle des médailles ne tient pas."],
        ["La ligne d'aide « Entrée : rejouer · P : pause » disparaît sur téléphone et passe en infobulle sur ordinateur.", "Circuit du jour : « Menu » passe en bouton discret ; « Copier » est dans la ligne à partager ; « Jeu suivant du jour » (déjà là après une course classée) prend sa place à côté de « Revoir le tour »."],
        [CG_COMMUN, "Pas de ligne à partager hors du jeu ni de « Jeu suivant du jour ». Un invité voit « Sign in to join the leaderboard » à la place de la place."],
        `<div class="reco"><b>Recommandation : A.</b> La voiture reste visible, tout tient sur téléphone couché, et les boutons sont sous le pouce droit.<br><b>Écart à la médaille</b> (« Encore 0,409 s pour l'Or ») : ce serait le seul élément neuf de ces maquettes (un calcul sur des temps déjà affichés). Il est masqué par défaut.<br><b>Ambiance :</b> choisir « Les deux » dans la barre. Recommandé : les panneaux suivent le réglage lune / soleil du portail ; le décor du jeu et les plaques de course ne changent jamais.</div>`),
    },
    {
      nom: ["Day · pause · settings", "Jour · pause · réglages"], aujourdhui: (c) => c.opt.quoi, propose: cinq,
      options: [{ cle: "quoi", nom: "Écran", valeurs: [["classement", "Classement du jour"], ["pause", "Pause"], ["reglages", "Réglages"], ["jour", "Circuit du jour"]] }],
      notes: () => notes(
        ["Une surface par écran, lignes séparées d'un trait fin, sans cadre ; les segments sont des rails.", "Les pastilles 1, 2, 3 du podium gardent un chiffre foncé sur la couleur de la place, dans les deux ambiances.", "<b>Le voile à rayures disparaît</b> : un aplat uni (34 % en clair, 55 % de nuit), sans flou ni motif, et seulement derrière un panneau qui arrête le jeu.", "Une seule action forte : « Reprendre » (pause), « Courir » (circuit du jour) ; aucune sur le classement et les réglages."],
        ["La coque et les bandes obliques de livrée de l'étiquette disparaissent ; la signature de Track est la police italique et l'orange.", "Circuit du jour : la miniature du circuit reste (non redessinée ici), « Garage » rejoint les boutons de droite."],
        [CG_COMMUN, "Pas de « Mon profil », « Archives » ni mentions ; la pause n'a pas de « Plein écran » ; un classement vide invite à faire le premier temps."]),
    },
    {
      nom: ["Garage", "Garage"], aujourdhui: () => "garage", propose: garage,
      notes: () => notes(
        ["Même disposition (voitures, pièces, fiche de la voiture), sans bandes ni contours ; la voiture choisie porte le liseré orange.", "Toujours sans voile (écart déjà accepté, charte § 9) : on voit la voiture."],
        ["Rien. Sur téléphone, les catégories et les couleurs au-delà de la première rangée défilent, comme aujourd'hui."],
        [CG_COMMUN, "Déblocages calculés sur l'appareil ; la GT est la voiture de départ."]),
    },
  ],
});
