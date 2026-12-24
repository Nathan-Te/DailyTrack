// Socle des maquettes du lot MQ3 : la barre (onglets 1 à 6, Aujourd'hui / Proposé, appareil, langue, options de l'écran), le cadrage à l'échelle et les petits composants communs.
// Le script d'un jeu appelle `maquette({ id, titre, onglets })` ; chaque onglet : { nom, options, aujourdhui(c) -> nom d'image, propose(c) -> HTML, notes(c) -> HTML }.
const TAILLES = { pc: [1440, 900], tel: [844, 390] };
const ICONES = {
  pause: "M8 5v14M16 5v14", retour: "M15 5l-7 7 7 7", drapeau: "M6 21V4h12l-3 4 3 4H6", boucle: "M19 8a8 8 0 1 0 1 6M20 3v6h-6",
  camera: "M4 8h4l2-3h4l2 3h4v11H4zM12 16a3 3 0 1 0 0-6 3 3 0 0 0 0 6", plein: "M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5", fantome: "M6 20V11a6 6 0 0 1 12 0v9l-3-2-3 2-3-2zM10 11h.1M14 11h.1",
  engrenage: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6M12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3", coupe: "M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3M12 14v4M8 20h8",
  calendrier: "M5 6h14v14H5zM5 10h14M9 3v5M15 3v5", aide: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3V14M13 17.5h-.1", profil: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M5 21a7 7 0 0 1 14 0",
  salon: "M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6M3 19a6 6 0 0 1 12 0M16 11a3 3 0 1 0 0-6M17 14a5 5 0 0 1 4 5", garage: "M3 17v-5l2-5h14l2 5v5M3 13h18M6 17v3M18 17v3M7 15h.1M17 15h.1", cadenas: "M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3",
  crane: "M12 3a8 8 0 0 0-5 14v4h10v-4a8 8 0 0 0-5-14M9.5 11h.1M14.5 11h.1", chapeau: "M4 17h16M7 17V9a5 5 0 0 1 10 0v8", coche: "M5 13l4 4L19 7", partage: "M12 15V3M8 7l4-4 4 4M5 12v9h14v-9", archives: "M4 5h16v4H4zM6 9v11h12V9M10 13h4",
};
const icone = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONES[n]}"/></svg>`;
const med = (m, grand) => `<span class="med ${m}${grand ? " grand" : ""}"></span>`;

function maquette(jeu) {
  const q = new URLSearchParams(location.search);
  const etat = { ecran: Number(q.get("ecran") ?? 1), mode: q.get("mode") ?? "cote", vue: q.get("vue") ?? "pc", langue: q.get("langue") ?? "fr", amb: q.get("amb") ?? "claire", opts: {} };
  for (const [k, v] of q) if (k.startsWith("o.")) etat.opts[k.slice(2)] = v;
  const capture = q.has("capture");
  if (capture) document.documentElement.classList.add("capture");
  document.body.innerHTML = `<header class="mq"><h1>${jeu.titre}</h1><div class="barre"></div></header><main class="mq"><div class="cadres"></div><div class="notes"></div></main>`;
  const barre = document.querySelector(".barre"), cadres = document.querySelector(".cadres"), notes = document.querySelector(".notes");

  const contexte = (amb) => {
    const o = jeu.onglets[etat.ecran - 1];
    const opt = Object.fromEntries((o.options ?? []).map((x) => [x.cle, x.valeurs.some((v) => v[0] === etat.opts[x.cle]) ? etat.opts[x.cle] : x.valeurs[0][0]]));
    const [W, H] = TAILLES[etat.vue];
    const c = { tel: etat.vue === "tel", W, H, l: etat.langue, amb, opt, L: (en, fr) => (etat.langue === "fr" ? fr : en), img: (n) => IMG[n] };
    c.fond = (n) => `<div class="fond" style="background-image:url(${IMG[`fond-${n}-${etat.vue}`]})"></div>`;
    c.photo = (n) => IMG[`auj-${n}-${etat.vue}-${etat.langue}`];
    return c;
  };

  function cadre(titre, contenu, c, echelle) {
    return `<figure><figcaption>${titre}</figcaption><div class="boite" style="width:${c.W * echelle}px;height:${c.H * echelle}px"><div class="scene ${c.tel ? "tel" : "pc"}" data-amb="${c.amb}" lang="${c.l}" style="width:${c.W}px;height:${c.H}px;transform:scale(${echelle})">${contenu}</div></div></figure>`;
  }

  function dessiner() {
    const o = jeu.onglets[etat.ecran - 1];
    const c = contexte(etat.amb === "deux" ? "claire" : etat.amb);
    const auj = () => `<img class="plein" alt="" src="${c.photo(o.aujourdhui(c))}">`;
    const liste = [];
    if (etat.mode !== "propose") liste.push([c.L("Today", "Aujourd'hui"), auj(), c]);
    if (etat.mode !== "aujourdhui") {
      const ambs = etat.amb === "deux" ? ["claire", "nuit"] : [etat.amb];
      for (const a of ambs) {
        const k = contexte(a);
        liste.push([`${k.L("Proposed", "Proposé")} · ${a === "nuit" ? k.L("night", "nuit") : k.L("light", "claire")}`, o.propose(k), k]);
      }
    }
    const large = document.querySelector("main.mq").clientWidth || 1200;
    const colonnes = capture ? 1 : Math.min(liste.length, large > 900 ? 2 : 1);
    const echelle = capture ? 1 : Math.min(1, (large - (colonnes - 1) * 18) / colonnes / TAILLES[etat.vue][0]);
    cadres.innerHTML = liste.map(([t, h, k]) => cadre(t, h, k, echelle)).join("");
    notes.innerHTML = o.notes(c);
    const groupe = (nom, cle, valeurs, courant) => `<div class="groupe" role="group" aria-label="${nom}">${valeurs.map(([v, t]) => `<button type="button" data-cle="${cle}" data-v="${v}" aria-pressed="${String(v) === String(courant)}">${t}</button>`).join("")}</div>`;
    barre.innerHTML =
      groupe("Écrans", "ecran", jeu.onglets.map((x, i) => [i + 1, `${i + 1}. ${x.nom[etat.langue === "fr" ? 1 : 0]}`]), etat.ecran) +
      groupe("Comparaison", "mode", [["cote", "Côte à côte"], ["aujourdhui", "Aujourd'hui"], ["propose", "Proposé"]], etat.mode) +
      groupe("Appareil", "vue", [["pc", "Ordinateur"], ["tel", "Téléphone couché"]], etat.vue) +
      groupe("Langue", "langue", [["en", "EN"], ["fr", "FR"]], etat.langue) +
      groupe("Ambiance des panneaux", "amb", [["claire", "Claire"], ["nuit", "Nuit"], ["deux", "Les deux"]], etat.amb) +
      (o.options ?? []).map((x) => groupe(x.nom, `o.${x.cle}`, x.valeurs.map((v) => [v[0], v[1]]), c.opt[x.cle])).join("");
  }

  barre.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const { cle, v } = b.dataset;
    if (cle.startsWith("o.")) etat.opts[cle.slice(2)] = v;
    else etat[cle] = cle === "ecran" ? Number(v) : v;
    dessiner();
  });
  addEventListener("keydown", (e) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    etat.ecran = ((etat.ecran - 1 + d + jeu.onglets.length) % jeu.onglets.length) + 1;
    dessiner();
  });
  addEventListener("resize", dessiner);
  dessiner();
}
