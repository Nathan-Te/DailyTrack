// Lot MQ3 — les écrans de Daily Jump : « Aujourd'hui » (captures du jeu) et « Proposé » (composants du socle, sur le décor capturé). Assemblé par `docs/plateforme/maquettes/outil-interface/assembler.mjs`.
document.head.insertAdjacentHTML("beforeend", `<style>
.scene { --police: "Lilita One"; --italique: normal; --graisse: 400; --action-jeu: #ffd23f; --action-jeu-texte: #2a1e16; --action-jeu-bas: #c2401f; }
.scene[data-amb="claire"] { --carte: #fffaf0; --creux: #f3e7d0; --texte: #2a1e16; --doux: #6b5847; --bord: #e4d5b9; --accent: #a5381a; --choix: #2a1e16; --choix-texte: #ffd23f; --action: #ffd23f; --action-texte: #2a1e16; --action-bas: #c2401f; --voile: rgba(16, 14, 34, .42); }
.scene[data-amb="nuit"] { --carte: #221c3b; --creux: #312a52; --texte: #fff4e0; --doux: #c8c1e0; --bord: #453d6e; --accent: #ffd23f; --choix: #ffd23f; --choix-texte: #2a1e16; --action: #ffd23f; --action-texte: #2a1e16; --action-bas: #c2401f; --voile: rgba(8, 6, 20, .6); }
.marque { color: #fff; text-shadow: 0 3px 0 rgba(0, 0, 0, .55); }
.marque b { display: block; font: 400 96px/.9 "Lilita One"; color: #ffd23f; }
.marque span { font: 400 30px "Lilita One"; }
.tel .marque b { font-size: 48px; } .tel .marque span { font-size: 17px; }
.tuile { border-radius: 16px; background: var(--carte); color: var(--texte); box-shadow: 0 8px 22px rgba(0, 0, 0, .35); display: flex; align-items: center; gap: 14px; padding: 14px 18px; }
.tel .tuile { padding: 8px 12px; gap: 10px; border-radius: 14px; }
.tuile.action { background: var(--action); color: var(--action-texte); box-shadow: 0 6px 0 var(--action-bas), 0 10px 24px rgba(0, 0, 0, .35); }
.tuile strong { display: block; font: 400 28px "Lilita One"; line-height: 1.05; }
.tel .tuile strong { font-size: 19px; }
.tuile.action strong { font-size: 40px; } .tel .tuile.action strong { font-size: 26px; }
.tuile small { font: 600 13px "Archivo"; } .tel .tuile small { font-size: 11px; }
.dock { position: absolute; display: flex; gap: 2px; padding: 4px; border-radius: 16px; background: var(--carte); color: var(--texte); box-shadow: 0 8px 22px rgba(0, 0, 0, .35); }
.dock span { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; min-width: 92px; min-height: 52px; font: 700 12px "Archivo"; white-space: nowrap; padding: 0 6px; }
.tel .dock span { min-width: 56px; min-height: 46px; font-size: 10px; padding: 0 4px; }
.coin { position: absolute; display: flex; gap: 8px; }
.coin .btn { background: var(--carte); box-shadow: 0 4px 12px rgba(0, 0, 0, .3); }
.heros { position: absolute; left: 50%; transform: translateX(-50%); text-align: center; color: #fff; text-shadow: 0 2px 6px #000; }
.heros i { display: block; position: relative; width: 108px; height: 108px; margin: 0 auto 6px; background: #ffd23f; box-shadow: 0 16px 0 -6px #6d4bd0; }
.heros i::before, .heros i::after { content: ""; position: absolute; top: 28px; width: 24px; height: 36px; left: 24px; background: linear-gradient(#15131f, #15131f) right center / 12px 20px no-repeat, #fff; }
.heros i::after { left: 66px; }
.tel .heros i { width: 58px; height: 58px; } .tel .heros i::before, .tel .heros i::after { top: 15px; left: 13px; width: 13px; height: 19px; background-size: 7px 11px, auto; } .tel .heros i::after { left: 35px; }
.monde { min-width: 0; border-radius: 12px; background: var(--creux); padding: 6px 10px; min-height: 52px; display: flex; flex-direction: column; justify-content: center; }
.monde.choisi { background: var(--choix); color: var(--choix-texte); }
.monde small { font: 700 10px "Archivo"; white-space: nowrap; overflow: hidden; }
.monde span { font: 400 17px "Lilita One"; white-space: nowrap; overflow: hidden; }
.tel .monde span { font-size: 13px; }
.noeud { position: absolute; transform: translate(-50%, -50%); text-align: center; color: #fff; }
.noeud i { display: flex; align-items: center; justify-content: center; width: 76px; height: 64px; margin: 0 auto 4px; border-radius: 16px; background: var(--carte); color: var(--texte); font: 400 28px "Lilita One"; font-style: normal; box-shadow: 0 6px 0 rgba(0, 0, 0, .45); }
.noeud.choisi i { background: #ffd23f; color: #2a1e16; }
.noeud.ferme i { opacity: .92; }
.noeud span { display: table; margin: 0 auto; padding: 1px 6px; border-radius: 7px; background: #171327; font: 700 12px "Archivo"; max-width: 130px; }
.tel .noeud i { width: 48px; height: 44px; font-size: 19px; border-radius: 12px; } .tel .noeud span { font-size: 10px; max-width: 76px; }
.etoiles { letter-spacing: 6px; font-size: 30px; line-height: 1; } .tel .etoiles { font-size: 22px; }
.objet { min-height: 92px; border-radius: 14px; background: var(--creux); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; text-align: center; font: 700 12px "Archivo"; padding: 6px 2px; }
.tel .objet { min-height: 66px; font-size: 11px; }
.objet.choisi { outline: 3px solid var(--accent); }
.objet i { width: 30px; height: 30px; border-radius: 6px; }
</style>`);

const MONDES = [["Forest", "Forêt", "Green Wood", "Bois Vert"], ["Ice", "Glace", "Frost Line", "Ligne de Givre"], ["Factory", "Usine", "The Forges", "Les Forges"], ["Night", "Nuit", "Dark Hours", "Heures Noires"], ["Neon", "Néon", "Neon City", "Ville Néon"], ["Desert", "Désert", "Sea of Sand", "Mer de Sable"]];
const NIVEAUX = [["Mossy Steps", "Marches de Mousse", 9, 82], ["Fern Hole", "Trou des Fougères", 18, 44], ["Stump Round", "Ronde des Souches", 27, 80], ["Mushroom Jump", "Saut-Champignon", 37, 52], ["Lookout Path", "Sentier du Guet", 48, 74], ["Root Way", "Voie des Racines", 58, 36], ["Gusty Ridge", "Crête des Rafales", 69, 58], ["Old Oak", "Vieux Chêne", 84, 20]];
const PILOTES = [["Nitro", "30,083", "d", 0], ["Mulot", "30,092", "o", 0], ["Pirate", "30,092", "o", 0], ["Aurore", "30,117", "o", 0], ["Tonnerre", "32,083", "o", 1], ["Turbine", "32,083", "o", 1], ["Pétale", "32,083", "o", 1], ["Fusée", "32,083", "o", 1], ["Zéphyr", "32,083", "o", 1], ["Sirocco", "32,092", "o", 1]];
const t = (c, s) => (c.l === "fr" ? s : s.replace(",", ".")) + " s";
const nomMed = (c, m) => ({ d: c.L("Diamond", "Diamant"), o: c.L("Gold", "Or"), a: c.L("Silver", "Argent"), b: "Bronze" })[m];
const morts = (c, n) => `${n} ${c.L(n > 1 ? "deaths" : "death", n > 1 ? "morts" : "mort")}`;
const barreJeu = (c, retour, droite) => `<div class="abs lig" style="left:${c.tel ? 8 : 20}px;top:${c.tel ? 8 : 20}px;right:${c.tel ? 8 : 20}px;justify-content:space-between"><div class="hud" style="position:static;height:44px;padding:0 14px 0 8px;gap:6px">${icone("retour")}<span style="font:400 14px 'Archivo Black'">${retour}</span></div>${droite ? `<div class="hud" style="position:static;height:44px;padding:0 14px"><span class="num" style="font-size:13px">${droite}</span></div>` : ""}</div>`;
const liste = (l) => `<ul>${l.map((x) => `<li>${x}</li>`).join("")}</ul>`;
const notes = (change, bouge, cg, avant = "") => `${avant}<h3>Ce qui change</h3>${liste(change)}<h3>Ce qui disparaît ou change de place</h3>${liste(bouge.length ? bouge : ["Rien."])}<h3>Version CrazyGames</h3>${liste(cg)}`;

// ——— 1. Menu principal ———
function menu(c) {
  const T = c.tel;
  const tuile = (cls, ic, titre, sous) => `<div class="tuile ${cls}">${icone(ic)}<div class="plein-l"><strong>${titre}</strong><small>${sous}</small></div></div>`;
  const jour = tuile("action", "calendrier", c.L("Daily challenge", "Défi du jour"), c.L("Level #15 · Neon · Not played yet · next in 13:10", "Niveau n° 15 · Néon · Pas encore joué · suivant dans 13:10"));
  const camp = tuile("", "drapeau", c.L("Campaign", "Campagne"), c.L("6 worlds · 48 levels", "6 mondes · 48 niveaux"));
  const carnage = tuile("", "crane", "Carnage", c.L("After your daily finish", "Après ton arrivée du jour"));
  const look = tuile("", "chapeau", "Look", c.L("0 / 44 items", "0 / 44 objets"));
  const util = [["engrenage", "Settings", "Réglages"], ["coupe", "Leaderboard", "Classement"], ["archives", "Archives", "Archives"], ["aide", "How to play", "Comment jouer"], ["profil", "Du Jour profile", "Profil Du Jour"]];
  const communaute = `<div class="coin" style="left:${T ? 8 : 20}px;bottom:${T ? 8 : 24}px"><span class="btn rond">D</span><span class="btn rond">K</span></div>`;
  const haut = `<div class="abs hud" style="left:${T ? 8 : 20}px;top:${T ? 8 : 20}px;height:44px;padding:0 14px 0 8px;gap:6px">${icone("retour")}<span style="font:400 13px 'Archivo Black'">DU JOUR</span></div><div class="coin" style="right:${T ? 8 : 20}px;top:${T ? 8 : 20}px"><span class="btn rond">${icone("plein")}</span></div>`;
  const heros = () => `<div class="heros" style="left:50%;top:${T ? "66%" : "66%"}"><div style="font:400 ${T ? 15 : 24}px 'Lilita One'">Jumpy</div><div style="font-size:${T ? 10 : 12}px">${c.L("Tap me to jump", "Touche-moi pour sauter")}</div></div>`;
  if (c.opt.v === "b") {
    const l = T ? 320 : 430;
    return `${c.fond("menu")}${haut}
      <div class="panneau" style="left:0;top:0;bottom:0;width:${l}px;border-radius:0 22px 22px 0;padding:${T ? "58px 12px 8px" : "90px 24px 20px"};gap:${T ? 7 : 14}px">
        ${T ? "" : `<div style="font:400 54px/.9 'Lilita One'">Du Jour <span style="color:var(--accent)">Jump</span></div>`}
        <div style="margin-bottom:6px">${jour}</div>
        ${[["drapeau", "Campaign", "Campagne", "0/48"], ["crane", "Carnage", "Carnage", icone("cadenas")], ["chapeau", "Look", "Look", "0/44"]].map(([i, en, fr, v]) => `<div class="bloc lig" style="min-height:${T ? 44 : 58}px">${icone(i)}<strong class="voix plein-l" style="font-size:${T ? 18 : 24}px">${c.L(en, fr)}</strong><span class="num">${v}</span></div>`).join("")}
        <div style="margin-top:auto;display:grid;grid-template-columns:repeat(5,1fr)">${util.map(([i, , fr]) => `<span class="btn plat rond" title="${fr}" style="width:auto">${icone(i)}</span>`).join("")}</div>
      </div>${heros()}<div class="coin" style="right:${T ? 8 : 20}px;bottom:${T ? 8 : 24}px"><span class="btn rond">D</span><span class="btn rond">K</span></div>`;
  }
  return `${c.fond("menu")}${haut}
    <div class="abs marque" style="left:${T ? 14 : 36}px;top:${T ? 56 : 90}px"><span>Du Jour</span><b>Jump</b></div>
    <div class="abs col" style="left:${T ? 10 : 32}px;bottom:${T ? 68 : 112}px;width:${T ? 306 : 460}px;gap:${T ? 10 : 18}px">${jour}${camp}</div>
    <div class="abs col" style="right:${T ? 10 : 32}px;bottom:${T ? 68 : 112}px;width:${T ? 206 : 340}px;gap:${T ? 10 : 18}px">${carnage}${look}</div>
    ${heros()}
    <div class="dock" style="left:50%;transform:translateX(-50%);bottom:${T ? 8 : 24}px">${util.map(([i, en, fr]) => `<span>${icone(i)}${c.L(en, fr)}</span>`).join("")}</div>${communaute}`;
}

// ——— 2. Campagne ———
function campagne(c) {
  const T = c.tel, m = T ? 8 : 24;
  const mondes = MONDES.map(([th, fr, en2, fr2], i) => `<div class="monde${i === 0 ? " choisi" : ""}"><small>${i ? "🔒︎ " : ""}${i + 1} · ${c.L(th, fr)} · ★ 0/24</small><span>${c.L(en2, fr2)}</span></div>`).join("");
  const zone = T ? { x: 0, w: 520, y: 126, h: 254 } : { x: 0, w: 960, y: 220, h: 650 };
  const noeuds = NIVEAUX.map(([en, fr, x, y], i) => `<div class="noeud ${i === 0 ? "choisi" : "ferme"}" style="left:${zone.x + (zone.w * (x + 3)) / 100}px;top:${zone.y + (zone.h * y) / 100}px"><i>${i === 0 ? "1" : icone("cadenas")}</i><span>${i + 1} · ${c.L(en, fr)}</span></div>`).join("");
  const temps = [["d", "15,575", "Author's proof", "preuve de l'auteur"], ["o", "17,650", "Bot run", "partie du bot"], ["a", "20,700", "Bot run", "partie du bot"], ["b", "25,267", "Bot run", "partie du bot"]].map(([k, v, en, fr]) => `<div class="lig" style="min-height:${T ? 24 : 42}px">${med(k)}<span class="plein-l petit"><b>${nomMed(c, k)}</b>${T ? "" : ` · ${c.L(en, fr)}`}</span><span class="num petit">${t(c, v)}</span></div>`).join("");
  return `${c.fond("menu")}<div class="voile"></div>
    <div class="panneau" style="left:${m}px;right:${m}px;top:${m}px;padding:${T ? "6px 8px" : "14px 18px"};gap:${T ? 5 : 10}px">
      <div class="lig"><span class="btn rond">${icone("retour")}</span><span class="titre" style="font-size:${T ? 24 : 38}px">${c.L("Campaign", "Campagne")}</span><span class="plein-l"></span>
        <span class="num petit">0 / 48 ${c.L("levels", "niveaux")} · ★ 0 / 144</span>${["d", "o", "a", "b"].map((k) => `<span class="lig petit" style="gap:4px">${med(k)}0</span>`).join("")}</div>
      <div style="display:grid;grid-template-columns:repeat(6,1fr);gap:${T ? 4 : 10}px">${mondes}</div></div>
    ${noeuds}
    <div class="panneau" style="right:${m}px;top:${T ? 118 : 172}px;bottom:${m}px;width:${T ? 280 : 420}px;overflow:hidden;gap:${T ? 4 : 12}px">
      <div class="leg">${c.L("World 1 · Green Wood · Forest", "Monde 1 · Bois Vert · Forêt")}</div>
      <div class="lig"><span class="puce forte" style="font:400 18px 'Lilita One'">1-1</span><span class="voix" style="font-size:${T ? 17 : 26}px">${c.L("Mossy Steps", "Marches de Mousse")}</span></div>
      <div class="lig"><span class="etoiles">☆☆☆</span><span class="num petit">0 / 3</span></div>
      ${T ? "" : `<div class="petit doux">${c.L("Every star is visible in the level, but off the fastest path. A star once taken stays yours.", "Chaque étoile est visible dans le niveau, mais hors du chemin le plus rapide. Une étoile prise reste à toi.")}</div>`}
      <div class="sep">${temps}</div>
      ${T ? "" : `<div class="lig petit entre doux"><span>${c.L("Best time", "Meilleur temps")} <b class="num">—</b></span><span>${c.L("Deaths", "Morts")} <b class="num">—</b></span></div><div class="petit doux">${c.L("Medal ghosts run with you: real runs.", "Les fantômes des médailles courent avec toi : de vraies parties.")}</div>`}
      <span class="btn action" style="margin-top:auto">${c.L("Play", "Jouer")} <span class="num" style="font-size:14px">1-1</span></span></div>`;
}

// ——— 3. En course ———
function course(c) {
  const T = c.tel, m = T ? 8 : 16;
  const fond = { foret: "course", desert: "course-desert", glace: "course-glace", nuit: "course-nuit" }[c.opt.ciel];
  const gauche = ["pause", "drapeau", "boucle", "plein", "fantome"].filter((x) => T || !["drapeau", "boucle"].includes(x));
  return `${c.fond(fond)}
    <div class="hud" style="left:${m}px;top:${m}px;height:44px">${gauche.map((i) => `<span class="btn">${icone(i)}</span>`).join("")}</div>
    <div class="hud" style="left:50%;transform:translateX(-50%);top:${m}px;height:${T ? 34 : 40}px"><span class="seg num" style="font-size:${T ? 20 : 26}px">${t(c, "7,008").replace(" s", "")}</span><span class="seg num">${icone("drapeau")}2/5</span><span class="seg" style="letter-spacing:3px">☆☆☆</span></div>
    <div class="abs lig" style="right:${m}px;top:${m}px">
      <div class="hud" style="position:static;height:${T ? 34 : 40}px"><span class="seg">${med("a")}<span class="num" style="font-size:${T ? 15 : 17}px">${t(c, "20,700")}</span></span></div>
      <div class="hud" style="position:static;height:${T ? 34 : 40}px"><span class="seg">${icone("crane")}<span class="num">0</span></span></div>
    </div>
    <div class="hud arrive" style="left:50%;transform:translateX(-50%);top:${m + (T ? 40 : 48)}px;height:28px;font:700 12px 'Archivo'"><span class="seg">${c.L("World 1 · Green Wood — 1-1 · Mossy Steps", "Monde 1 · Bois Vert — 1-1 · Marches de Mousse")}</span></div>
    ${T ? `<div class="doigt" style="left:14px;bottom:14px;width:76px;height:76px">‹</div><div class="doigt" style="left:116px;bottom:14px;width:76px;height:76px">›</div><div class="doigt action" style="right:12px;bottom:12px;width:108px;height:92px">${c.L("JUMP", "SAUT")}</div>`
    : `<div class="hud" style="left:${m}px;bottom:${m}px;height:30px;font:600 12px 'Archivo'"><span class="seg">${c.L("R: checkpoint · Enter: restart · G: ghost · P: pause", "R : point de passage · Entrée : recommencer · G : fantôme · P : pause")}</span></div>`}`;
}

// ——— 4. Arrivée ———
function arrivee(c) {
  const T = c.tel, jour = c.opt.quoi === "jour", centre = c.opt.v === "b";
  const temps = jour ? "28,183" : "15,575";
  const titre = jour ? c.L("Daily challenge · Level #15 · Neon", "Défi du jour · Niveau n° 15 · Néon") : c.L("World 1 · 1-1 · Mossy Steps", "Monde 1 · 1-1 · Marches de Mousse");
  const grand = `<div class="lig" style="gap:${T ? 12 : 22}px;justify-content:${centre ? "center" : "flex-start"}">${med("d", true)}<div><div class="num" style="font-size:${T ? 40 : 66}px;line-height:1">${t(c, temps)}</div>
    <div class="voix" style="font-size:${T ? 17 : 26}px">${jour ? c.L("You beat the author!", "Temps de l'auteur battu !") : c.L("Level done!", "Niveau fini !")}</div></div></div>`;
  const badges = `<div class="lig" style="flex-wrap:wrap;gap:6px;justify-content:${centre ? "center" : "flex-start"}"><span class="puce forte">${jour ? c.L("New daily record!", "Nouveau record du jour !") : c.L("New record!", "Nouveau record !")}</span>
    <span class="puce">${jour ? morts(c, 0) : c.L("New medal: Diamond", "Nouvelle médaille : Diamant")}</span><span class="puce">${jour ? c.L("3rd of 128", "3e sur 128") : c.L("Flawless", "Sans faute")}</span>${jour ? "" : `<span class="puce">${c.L("12th of 87", "12e sur 87")}</span>`}</div>`;
  const echelle = `<div class="lig" style="gap:6px">${(jour ? [["b", "48,025"], ["a", "39,000"], ["o", "33,000"], ["d", "28,900"]] : [["b", "25,267"], ["a", "20,700"], ["o", "17,650"], ["d", "15,575"]]).map(([k, v]) => `<div class="cible-ligne eue">${med(k)}<span class="num petit">${t(c, v)}</span></div>`).join("")}</div>`;
  const milieu = jour
    ? `<div class="bloc petit"><i>${c.L("“Zero deaths. We'll check you didn't cheat.”", "« Zéro mort. On va vérifier que tu n'as pas triché. »")}</i></div>`
    : `<div class="bloc lig" style="justify-content:${centre ? "center" : "space-between"}"><span class="etoiles">☆☆☆</span><span class="petit"><b class="num">0 / 3</b> ${c.L("stars", "étoiles")}</span></div>`;
  const boutons = jour
    ? `<span class="btn action">${c.L("Play again", "Rejouer")}</span><div class="lig" style="gap:8px"><span class="btn plein-l">${icone("partage")}${c.L("Share", "Partager")}</span><span class="btn plein-l">${icone("crane")}${c.L("Carnage", "Voir le carnage")}</span><span class="btn plat">${c.L("Jump home", "Accueil")}</span></div>`
    : `<div class="lig" style="gap:8px"><span class="btn action plein-l">${c.L("Next", "Suivant")} <span class="num" style="font-size:13px">1-2</span></span><span class="btn plein-l" style="min-height:${T ? 48 : 60}px;font-size:${T ? 15 : 18}px">${icone("boucle")}${c.L("Retry", "Recommencer")}</span><span class="btn plat">Menu</span></div>`;
  const pied = jour ? `<div class="petit doux" style="text-align:${centre ? "center" : "left"}">${c.L("0 deaths today · 1 run · next level in 13:08", "0 mort aujourd'hui · 1 essai · prochain niveau dans 13:08")}</div>` : "";
  const fond = c.fond(jour ? "arrivee-jour" : "arrivee") + `<div class="voile"></div>`;
  const barre = barreJeu(c, "DU JOUR", c.L("Fri, Oct 30", "Ven. 30 oct."));
  if (centre)
    return `${fond}${barre}<div class="panneau arrive" style="left:50%;margin-left:-${T ? 300 : 390}px;width:${T ? 600 : 780}px;top:${T ? 56 : 120}px;text-align:center;gap:${T ? 7 : 16}px;padding:${T ? "8px 14px" : "28px 32px"}">
      <div class="leg">${titre}</div>${grand}${badges}${T ? "" : echelle}${milieu}${boutons}${T ? "" : pied}</div>`;
  return `${fond}${barre}<div class="panneau arrive" style="right:${T ? 8 : 24}px;top:${T ? 60 : 96}px;bottom:${T ? 8 : 24}px;width:${T ? 460 : 540}px;justify-content:center;gap:${T ? 7 : 18}px;padding:${T ? "8px 12px" : "32px"}">
    <div class="leg">${titre}</div>${grand}${badges}${T && jour ? "" : echelle}${milieu}<div class="col" style="margin-top:${T ? 0 : "auto"}">${boutons}</div>${T ? "" : pied}</div>`;
}

// ——— 5. Jour, classement, pause, réglages ———
function rangs(c, n) {
  return `<div class="sep">${PILOTES.slice(0, n).map(([nom, v, m, d], i) => `<div class="rang">${i < 3 ? `<span class="place p${i + 1}">${i + 1}</span>` : `<span class="num" style="width:28px;text-align:center">${i + 1}</span>`}<span class="plein-l">Démo ${nom} <span class="doux petit">${morts(c, d)}</span></span><span class="lig petit" style="gap:5px">${med(m)}${c.tel ? "" : nomMed(c, m)}</span><span class="num">${t(c, v)}</span></div>`).join("")}</div>`;
}
function cinq(c) {
  const T = c.tel, q = c.opt.quoi, voile = `<div class="voile"></div>`;
  const barre = barreJeu(c, q === "jour" ? "DU JOUR" : "JUMP", c.L("Fri, Oct 30 · #15", "Ven. 30 oct. · n° 15"));
  if (q === "classement")
    return `${c.fond("menu")}${voile}${barre}<div class="panneau" style="left:50%;margin-left:-${T ? 300 : 340}px;width:${T ? 600 : 680}px;top:${T ? 58 : 96}px;bottom:${T ? 8 : 24}px;overflow:hidden">
      <div><div class="titre">${c.L("Leaderboard", "Classement")}</div><div class="leg">${c.L("Neon · 21 ranked", "Néon · 21 classés")}</div></div>${rangs(c, T ? 4 : 10)}<span class="btn" style="margin-top:auto">${c.L("Watch #1's run", "Voir la course du n° 1")}</span></div>`;
  if (q === "pause") {
    const b = [["From checkpoint", "Depuis le point de passage"], ["Start over", "Recommencer à zéro"], ["Ghost: medals", "Fantôme : médailles"], ["Sound: on", "Son : oui"], ["Settings", "Réglages"], ["How to play", "Comment jouer"], ["Full screen", "Plein écran"], ["Menu", "Menu"], ["‹ DU JOUR", "‹ DU JOUR"]];
    return `${c.fond("pause")}${voile}<div class="panneau arrive" style="left:50%;margin-left:-${T ? 290 : 310}px;width:${T ? 580 : 620}px;top:${T ? 12 : 190}px">
      <div class="lig entre"><span class="titre">Pause</span><span class="num petit">${c.L("0 deaths · point 1/5", "0 mort · point 1/5")}</span></div><span class="btn action">${c.L("Resume", "Reprendre")}</span>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">${b.map(([en, fr]) => `<span class="btn" style="white-space:normal;line-height:1.15">${c.L(en, fr)}</span>`).join("")}</div>
      <div class="lig entre petit doux"><span style="text-decoration:underline;min-height:44px;display:flex;align-items:center">${c.L("Legal notice", "Mentions légales")}</span><span style="text-decoration:underline;min-height:44px;display:flex;align-items:center">${c.L("A bug? An idea?", "Un bug ? Une idée ?")}</span><span class="num">sim v21 · 2026-10-30</span></div></div>`;
  }
  if (q === "reglages") {
    const rail = (l, i) => `<div class="rail">${l.map((x, k) => `<span class="${k === i ? "choisi" : ""}">${x}</span>`).join("")}</div>`;
    const oui = [c.L("Yes", "Oui"), c.L("No", "Non")];
    const glissiere = (en, fr, v) => `<div class="lig" style="min-height:44px"><span style="width:${T ? 180 : 210}px">${c.L(en, fr)}</span><span class="plein-l" style="height:8px;border-radius:4px;background:var(--creux);position:relative"><i style="position:absolute;left:0;top:0;bottom:0;width:${v}%;background:var(--accent);border-radius:4px"></i><i style="position:absolute;left:${v}%;top:-7px;width:22px;height:22px;margin-left:-11px;border-radius:50%;background:var(--texte)"></i></span><span class="num petit">${v} %</span></div>`;
    return `${c.fond("menu")}${voile}${barre}<div class="panneau" style="left:50%;margin-left:-${T ? 310 : 340}px;width:${T ? 620 : 680}px;top:${T ? 58 : 96}px;bottom:${T ? 8 : 24}px;overflow:hidden">
      <div class="titre">${c.L("Settings", "Réglages")}</div><div class="leg">${c.L("Sound", "Son")}</div>${glissiere("Master volume", "Volume général", 80)}${glissiere("Sound effects", "Effets sonores", 100)}${glissiere("Ambience", "Ambiance", 70)}
      <div class="leg">${c.L("Music", "Musique")}</div>${glissiere("Music volume", "Volume de la musique", 80)}<div class="lig"><span class="btn">${c.L("Mute music", "Couper la musique")}</span><span class="btn">${c.L("Next track", "Morceau suivant")}</span></div>
      <div class="leg">${c.L("Feel", "Sensations")}</div>${[["Vibrations", "Vibrations", oui, 0], ["Screen shake", "Secousses de l'écran", [c.L("Normal", "Normales"), c.L("Reduced", "Réduites"), c.L("None", "Aucune")], 0], ["Reduced motion", "Mouvement réduit", oui, 1]].map(([en, fr, l, i]) => `<div class="lig" style="min-height:52px"><span class="plein-l">${c.L(en, fr)}</span><div style="width:${T ? 300 : 340}px">${rail(l, i)}</div></div>`).join("")}</div>`;
  }
  return `${c.fond("menu")}${voile}${barre}<div class="panneau" style="left:${T ? 30 : 240}px;right:${T ? 30 : 240}px;top:${T ? 58 : 170}px;bottom:${T ? 8 : 140}px;display:grid;grid-template-columns:1fr 1fr;gap:${T ? 12 : 28}px">
    <div class="col" style="gap:${T ? 6 : 12}px"><div class="titre" style="font-size:${T ? 36 : 72}px">Jump</div><div class="leg">${c.L("Level #15 · Neon", "Niveau n° 15 · Néon")}</div>${T ? "" : `<div class="petit"><i>${c.L("“One platform in two. Guess which.”", "« Une plateforme sur deux. Devine laquelle. »")}</i></div>`}
      <div class="lig"><div class="bloc plein-l"><div class="leg">${c.L("Your best", "Ton record")}</div><div class="voix" style="font-size:${T ? 16 : 22}px">${c.L("Not yet", "Pas encore")}</div><div class="petit doux">${c.L("Bronze at 48.025 s", "Bronze à 48,025 s")}</div></div><div class="bloc plein-l"><div class="leg">${c.L("Jump streak", "Série Jump")}</div><div class="voix" style="font-size:${T ? 16 : 22}px">${c.L("0 days", "0 jour")}</div><div class="petit doux">${c.L("0 medals", "0 médaille")}</div></div></div>
      <span class="btn action" style="margin-top:auto">${c.L("Play", "Jouer")}</span><div class="lig" style="gap:6px"><span class="btn plat plein-l">Archives</span><span class="btn plat plein-l">${c.L("How to play", "Comment jouer")}</span><span class="btn plat plein-l">${c.L("Settings", "Réglages")}</span></div></div>
    <div class="col" style="overflow:hidden"><div class="lig"><span class="btn plein-l">${icone("fantome")}${c.L("Ghost: yours", "Fantôme : le tien")}</span></div>${T ? "" : `<div class="bloc lig">${icone("crane")}<b class="num">91</b><span class="petit">${c.L("deaths today, all players", "morts aujourd'hui, tous joueurs")}</span></div>`}
      <div class="leg">${c.L("Today's leaderboard · 21 ranked", "Classement du jour · 21 classés")}</div>${rangs(c, T ? 3 : 5)}<div class="lig entre petit" style="color:var(--accent)"><span style="text-decoration:underline;min-height:44px;display:flex;align-items:center">${c.L("Full leaderboard ›", "Tout le classement ›")}</span><span style="text-decoration:underline;min-height:44px;display:flex;align-items:center">${c.L("My Du Jour profile ›", "Mon profil Du Jour ›")}</span></div></div></div>`;
}

// ——— 6. Look ———
function look(c) {
  const T = c.tel, m = T ? 8 : 24;
  const cats = [["Colour", "Couleur", "1/8"], ["Eyes", "Yeux", "1/7"], ["Hat", "Chapeau", "1/13"], ["Trail", "Traînée", "1/9"], ["Death", "Mort", "1/7"], ["Finish", "Arrivée", "1/7"]];
  const objets = [["#ffd23f", "Yellow", "Jaune", "✓ Equipped", "✓ Équipé"], ["#8ee0c0", "Mint", "Menthe", "5 levels", "5 niveaux"], ["#9fd3f5", "Sky", "Ciel", "13 levels", "13 niveaux"], ["#c8b2ee", "Lilac", "Lilas", "30 levels", "30 niveaux"], ["#f5a9c8", "Pink", "Rose", "15 Gold", "15 Or"], ["#8fb0ff", "Dawn", "Aurore", "25 Diamonds", "25 Diamants"], ["#ece6d6", "Bone", "Os", "7-day streak", "Série 7 j"], ["#c6e24a", "Lime", "Citron vert", "10 challenges", "10 défis"]];
  return `${c.fond("menu")}
    <div class="panneau" style="left:${m}px;right:${m}px;top:${m}px;flex-direction:row;align-items:center;padding:${T ? "6px 10px" : "12px 18px"}"><span class="btn rond">${icone("retour")}</span><span class="titre" style="font-size:${T ? 24 : 38}px">Look</span><span class="plein-l"></span><span class="num">0 / 44 ${c.L("items", "objets")}</span></div>
    <div class="heros" style="left:${T ? "19%" : "17%"};top:${T ? 130 : 330}px"><i></i><div class="voix" style="font-size:${T ? 16 : 26}px">${c.L("Yellow", "Jaune")}</div><div style="font-size:12px">${c.L("Colour", "Couleur")}</div></div>
    <div class="abs lig" style="left:${m}px;bottom:${T ? 16 : 60}px;width:${T ? 300 : 450}px;justify-content:center">${[["Jump", "Saut"], ["Death", "Mort"], ["Finish", "Arrivée"]].map(([en, fr]) => `<span class="btn" style="background:var(--carte)">${c.L(en, fr)}</span>`).join("")}</div>
    <div class="panneau" style="right:${m}px;top:${T ? 70 : 120}px;bottom:${m}px;width:${T ? 520 : 940}px;overflow:hidden">
      <div style="display:grid;grid-template-columns:repeat(6,1fr);gap:${T ? 4 : 8}px">${cats.map(([en, fr, n], i) => `<span class="btn" style="flex-direction:column;gap:0;padding:0;font-size:13px;${i === 0 ? "background:var(--choix);color:var(--choix-texte)" : ""}">${c.L(en, fr)}<small class="num" style="font-size:10px">${n}</small></span>`).join("")}</div>
      <div style="display:grid;grid-template-columns:repeat(${T ? 4 : 5},1fr);gap:8px">${objets.slice(0, 8).map(([k, en, fr, se, sf], i) => `<div class="objet${i === 0 ? " choisi" : ""}"><i style="background:${k}"></i>${c.L(en, fr)}<span class="doux" style="font-size:11px">${c.L(se, sf)}</span></div>`).join("")}</div>
      <div class="bloc lig entre" style="margin-top:auto"><span><b>${c.L("Yellow", "Jaune")}</b> <span class="doux petit">· ${c.L("Starting look", "Look de départ")}</span></span><span class="puce" style="min-height:44px">✓ ${c.L("EQUIPPED", "ÉQUIPÉ")}</span></div></div>`;
}

const CG_COMMUN = "Pas de « ‹ DU JOUR », de plein écran du jeu, de mentions, de retours ni de liens Discord / Ko-fi ; le nom est « DAILY / JUMP » ; Échap n'est jamais une touche.";
maquette({
  id: "jump",
  titre: "Daily Jump — l'interface dans le nouveau style (MQ3)",
  onglets: [
    {
      nom: ["Menu", "Menu"], aujourdhui: () => "menu", propose: menu,
      options: [{ cle: "v", nom: "Variante", valeurs: [["a", "A · scène ouverte (recommandée)"], ["b", "B · colonne"]] }],
      notes: () => notes(
        ["Une seule action forte : « Défi du jour » (aplat jaune). Aujourd'hui la Campagne est jaune et le Défi cerclé de blanc : deux appels à la fois.", "Variante A : Jumpy reste au centre (il saute toujours au toucher) ; les cinq entrées secondaires sont une barre avec icône et mot.", "Variante B : une colonne à gauche, comme le portail ; les entrées secondaires perdent leur mot.", "Aucun voile sur le menu."],
        ["<b>La mise en avant passe de Campagne à Défi du jour</b> (à décider) ; les deux tuiles gardent leur place à gauche, dans l'ordre inverse.", "« Réglages » rejoint la barre."],
        [CG_COMMUN, "La Campagne reste la tuile principale sur CrazyGames (un joueur de passage commence par elle) ; pas de Profil, d'Archives ni de Du Jour. « Daily Jump » s'écrit sur deux lignes."],
        `<div class="reco"><b>Recommandation : A.</b> Même place pour chaque entrée, le héros au centre, un seul jaune à l'écran. Les lettres D et K tiennent lieu des icônes Discord et Ko-fi (inchangées). « Aujourd'hui » montre le menu de la recette ; en production l'accueil est encore l'étiquette jaune (onglet 5, « Défi du jour »).</div>`),
    },
    {
      nom: ["Campaign", "Campagne"], aujourdhui: () => "campagne", propose: campagne,
      notes: () => notes(
        ["Mêmes zones : mondes en haut, chemin de niveaux à gauche, fiche et « Jouer » à droite.", "Les niveaux sont des blocs pleins numérotés (le niveau choisi en jaune, les fermés avec un cadenas), les quatre temps une liste à traits fins.", "Un aplat uni assombrit le décor derrière la carte pour que les blocs ressortent."],
        ["<b>Les vignettes des niveaux</b> (dessin du parcours) sont remplacées par le numéro : à décider (les garder dans le bloc reste possible).", "Sur téléphone, « preuve de l'auteur / partie du bot », la phrase des étoiles et les lignes « Meilleur temps / Morts » demandent de faire défiler la fiche (comme aujourd'hui, où la liste défile déjà)."],
        [CG_COMMUN, "Mêmes écrans ; pas de classement de niveau pour un invité."]),
    },
    {
      nom: ["Racing", "En course"], aujourdhui: () => "course", propose: course,
      options: [{ cle: "ciel", nom: "Thème", valeurs: [["foret", "Forêt"], ["desert", "Désert"], ["glace", "Glace"], ["nuit", "Nuit"]] }],
      notes: () => notes(
        ["Plaques foncées opaques, dans les deux ambiances.", "Les boutons sont une seule barre ; chrono, point de passage et étoiles tiennent dans la même plaque, qui ne pose plus une rangée d'étoiles sous les boutons.", "<b>Une seule médaille</b> : la prochaine à battre.", "Commandes tactiles aux mêmes places ; flèches sombres à liseré clair, « SAUT » jaune."],
        ["La liste des quatre médailles ne se voit plus en course (elle reste sur la fiche et à l'arrivée).", "Les étoiles passent du coin haut gauche à la plaque du chrono."],
        ["Pas de bouton plein écran dans la barre."]),
    },
    {
      nom: ["Finish", "Arrivée"], aujourdhui: (c) => (c.opt.quoi === "jour" ? "arrivee-jour" : "arrivee"), propose: arrivee,
      options: [
        { cle: "v", nom: "Variante", valeurs: [["a", "A · panneau de côté (recommandée)"], ["b", "B · au centre"]] },
        { cle: "quoi", nom: "Arrivée", valeurs: [["campagne", "Campagne"], ["jour", "Défi du jour"]] },
      ],
      notes: () => notes(
        ["Médaille et temps d'abord, en grand ; l'échelle des quatre médailles montre ce qui est acquis.", "Record, médaille, morts et place en pastilles ; la réplique ou les étoiles dans un bloc.", "Une action jaune (« Suivant » ou « Rejouer ») et, en campagne, « Recommencer » de la même taille.", "Variante B : la carte centrée d'aujourd'hui, modernisée ; elle cache le niveau et Jumpy."],
        ["Défi du jour sur téléphone : l'échelle des médailles et la ligne « morts aujourd'hui · prochain niveau » ne sont pas affichées (la ligne reste sur l'accueil du jeu) — à confirmer.", "La ligne « Entrée : rejouer » passe en infobulle.", "Les seuils du défi du jour montrés ici sont illustratifs."],
        [CG_COMMUN, "Pas de « Partager » ni de « Jeu suivant » ; « Accueil » devient « Menu » ; un invité voit « Sign in to join the leaderboard »."],
        `<div class="reco"><b>Recommandation : A.</b> Le niveau et le personnage restent visibles, les boutons sont sous le pouce droit.<br><b>Ambiance :</b> choisir « Les deux ». Recommandé : les panneaux suivent le réglage lune / soleil du portail ; le décor et les plaques de course ne changent jamais.</div>`),
    },
    {
      nom: ["Day · pause · settings", "Jour · pause · réglages"], aujourdhui: (c) => c.opt.quoi, propose: cinq,
      options: [{ cle: "quoi", nom: "Écran", valeurs: [["classement", "Classement du jour"], ["pause", "Pause"], ["reglages", "Réglages"], ["jour", "Défi du jour (accueil)"]] }],
      notes: () => notes(
        ["Le grand aplat jaune bordé disparaît : une surface douce, le jaune réservé à l'action.", "Classement : des lignes à trait fin, pastilles 1, 2, 3 à chiffre foncé.", "<b>Le voile à rayures disparaît</b> : un aplat uni (42 % en clair, 60 % de nuit)."],
        ["La coque moutarde à stries de l'étiquette de Jump disparaît (charte § 9 : à changer).", "Sur téléphone, la réplique et le total des morts de l'accueil du jour ne tiennent pas : défilement, comme aujourd'hui."],
        [CG_COMMUN, "Pas de « Mon profil », « Archives », « Mentions légales » ni « Un bug ? »."]),
    },
    {
      nom: ["Look", "Look"], aujourdhui: () => "look", propose: look,
      notes: () => notes(
        ["Même disposition : Jumpy à gauche avec ses trois essais, les catégories et les objets à droite.", "Cartes sans contour, objet choisi cerclé."],
        ["Les icônes des catégories (petit dessin au-dessus du nom) ne sont pas redessinées ici ; elles restent."],
        [CG_COMMUN, "Le look est sauvegardé avec la progression (module data du SDK)."]),
    },
  ],
});
