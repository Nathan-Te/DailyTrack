// Lot MQ3 — mesures sur les maquettes assemblées : `node docs/plateforme/maquettes/outil-interface/mesurer.mjs` (après `assembler.mjs`).
// 1. contraste de chaque texte de « Proposé » (couleurs calculées quand le fond est opaque ; pixels du décor sinon) ; 2. taille des cibles au doigt (téléphone) ;
// 3. part de l'écran prise par l'interface en course, aujourd'hui / proposé (pixels différents du même décor sans interface).
import { chromium } from "playwright";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";

const RACINE = resolve(fileURLToPath(import.meta.url), "../../../../..");
const navigateur = await chromium.launch();
const page = await navigateur.newPage({ viewport: { width: 1500, height: 1000 } });
const erreurs = [];
page.on("pageerror", (e) => erreurs.push(e.message));
const ouvrir = async (jeu, q) => {
  await page.goto(`file://${RACINE}/docs/${jeu}/maquettes/interface-moderne.html?capture&mode=propose&${q}`);
  await page.evaluate(async () => { await document.fonts.ready; for (const e of document.querySelectorAll(".arrive,.med.grand")) e.style.animation = "none"; });
  await page.waitForTimeout(250);
};
const ECRANS = {
  track: ["ecran=1&o.v=a", "ecran=1&o.v=b", "ecran=2", "ecran=3&o.ciel=stade", "ecran=3&o.ciel=canyon", "ecran=3&o.ciel=nuit", "ecran=4&o.v=a", "ecran=4&o.v=b&o.quoi=jour", "ecran=5&o.quoi=classement", "ecran=5&o.quoi=pause", "ecran=5&o.quoi=reglages", "ecran=5&o.quoi=jour", "ecran=6"],
  jump: ["ecran=1&o.v=a", "ecran=1&o.v=b", "ecran=2", "ecran=3&o.ciel=foret", "ecran=3&o.ciel=desert", "ecran=3&o.ciel=glace", "ecran=3&o.ciel=nuit", "ecran=4&o.v=a", "ecran=4&o.v=b&o.quoi=jour", "ecran=5&o.quoi=classement", "ecran=5&o.quoi=pause", "ecran=5&o.quoi=reglages", "ecran=5&o.quoi=jour", "ecran=6"],
};

/** Chaque texte visible : couleur, fond opaque le plus proche (ou rien : il est sur le décor), rectangle. */
const textes = () => page.evaluate(() => {
  const scene = document.querySelector(".scene"), o = scene.getBoundingClientRect(), liste = [];
  const lire = (s) => (s.match(/[\d.]+/g) ?? []).map(Number);
  for (const e of scene.querySelectorAll("*")) {
    const t = [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(" ").trim();
    if (!t || !/[\p{L}\p{N}]/u.test(t)) continue;
    // Le rectangle du texte lui-même, pas celui de sa boîte (coins arrondis et liseré compris).
    const plage = document.createRange();
    const noeud = [...e.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim());
    plage.selectNodeContents(noeud);
    const r = plage.getBoundingClientRect();
    if (!r.width || r.bottom > o.bottom || r.right > o.right + 1) continue;
    const st = getComputedStyle(e);
    let fond = null;
    for (let n = e; n && n !== scene; n = n.parentElement) {
      const bg = lire(getComputedStyle(n).backgroundColor);
      if (bg.length === 3 || bg[3] === 1) { fond = bg.slice(0, 3); break; }
    }
    const px = parseFloat(st.fontSize), grand = px >= 24 || (px >= 18.66 && Number(st.fontWeight) >= 700);
    liste.push({ t: t.slice(0, 40), c: lire(st.color).slice(0, 3), fond, grand, r: { x: r.x, y: r.y, width: r.width, height: r.height } });
  }
  return liste;
});
const lum = ([r, v, b]) => { const f = (x) => ((x /= 255) <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4); return 0.2126 * f(r) + 0.7152 * f(v) + 0.0722 * f(b); };
const ratio = (a, b) => { const [h, l] = [lum(a), lum(b)].sort((x, y) => y - x); return (h + 0.05) / (l + 0.05); };
/** Pixels d'une capture (PNG) lus dans un canvas de la page. */
const pixels = (png, png2) => page.evaluate(async ([a, b]) => {
  const lire = async (u) => { const i = new Image(); i.src = `data:image/png;base64,${u}`; await i.decode(); const c = new OffscreenCanvas(i.width, i.height), x = c.getContext("2d"); x.drawImage(i, 0, 0); return x.getImageData(0, 0, i.width, i.height).data; };
  const p = await lire(a);
  if (!b) return Array.from(p);
  const q = await lire(b);
  let n = 0;
  for (let k = 0; k < p.length; k += 4) if (Math.abs(p[k] - q[k]) + Math.abs(p[k + 1] - q[k + 1]) + Math.abs(p[k + 2] - q[k + 2]) > 30) n++;
  return (100 * n) / (p.length / 4);
}, [png.toString("base64"), png2?.toString("base64")]);

let code = 0;
for (const [jeu, ecrans] of Object.entries(ECRANS)) {
  const faibles = new Map(), petites = new Map();
  let nTextes = 0, pire = 99, pireDecor = 99, nDecor = 0;
  for (const amb of ["claire", "nuit"]) for (const vue of ["pc", "tel"]) for (const e of ecrans) {
    await ouvrir(jeu, `${e}&amb=${amb}&vue=${vue}&langue=fr`);
    const liste = await textes();
    const decor = liste.filter((x) => !x.fond);
    let images = [];
    if (decor.length) {
      // Le même écran, le texte rendu transparent : ce qui reste derrière lui, au pixel.
      const style = await page.addStyleTag({ content: ".scene *{color:transparent!important;text-shadow:none!important}" });
      for (const x of decor) images.push(await pixels(await page.screenshot({ clip: x.r })));
      await style.evaluate((s) => s.remove());
    }
    liste.forEach((x) => {
      nTextes++;
      let r;
      if (x.fond) r = ratio(x.c, x.fond);
      else {
        // 10ᵉ centile des pixels sous le texte : le cas défavorable, sans compter un détail isolé.
        const d = images.shift(), rs = [];
        for (let k = 0; k < d.length; k += 4) rs.push(ratio(x.c, [d[k], d[k + 1], d[k + 2]]));
        rs.sort((a, b) => a - b);
        r = rs[Math.floor(rs.length / 10)];
        nDecor++;
        pireDecor = Math.min(pireDecor, r);
      }
      if (x.fond) pire = Math.min(pire, r);
      const seuil = x.grand ? 3 : 4.5;
      if (r < seuil) { const cle = `${amb} ${vue} ${e.replace(/&o\./g, " ")} « ${x.t} »${x.fond ? "" : " (sur le décor)"}`; faibles.set(cle, r.toFixed(2)); }
    });
    if (vue === "tel" && amb === "claire") {
      for (const c of await page.evaluate(() => {
        const s = document.querySelector(".scene"), k = s.getBoundingClientRect().width / s.offsetWidth;
        return [...s.querySelectorAll(".btn,.tuile,.doigt,.coupe,.monde,.rail span,.dock span,.objet,.noeud,.pastille,[data-touche]")]
          .map((e) => { const r = e.getBoundingClientRect(); return { n: `${e.className} « ${(e.textContent || "").trim().slice(0, 24)} »`, w: Math.round(r.width / k), h: Math.round(r.height / k) }; })
          .filter((r) => r.w && (r.w < 44 || r.h < 44));
      })) petites.set(`${e} ${c.n}`, `${c.w}×${c.h}`);
    }
  }
  console.log(`\n## ${jeu} : ${nTextes} textes mesurés ; pire contraste sur surface ${pire.toFixed(2)} ; sur le décor (${nDecor}) ${nDecor ? pireDecor.toFixed(2) : "—"}`);
  console.log(`sous le seuil (4,5 ; 3 en grand) : ${faibles.size}`);
  for (const [k, v] of faibles) console.log(`  ${v}  ${k}`);
  console.log(`cibles de moins de 44 px au téléphone : ${petites.size}`);
  for (const [k, v] of petites) console.log(`  ${v}  ${k}`);
}

// Part de l'écran couverte en course (téléphone 844 × 390 et ordinateur 1440 × 900).
for (const [jeu, ciel] of [["track", "stade"], ["jump", "foret"]]) for (const vue of ["pc", "tel"]) {
  await ouvrir(jeu, `ecran=3&o.ciel=${ciel}&vue=${vue}&langue=fr&mode=aujourdhui`);
  await page.goto(page.url().replace("mode=propose&", ""));
  const scene = page.locator(".scene").first();
  await page.waitForTimeout(300);
  const aujourd = await scene.screenshot();
  await page.evaluate((v) => { const i = document.querySelector(".scene img.plein"); i.src = IMG[`fond-course-${v}`]; return i.decode(); }, vue);
  const sans = await scene.screenshot();
  await ouvrir(jeu, `ecran=3&o.ciel=${ciel}&vue=${vue}&langue=fr&amb=claire`);
  const propose = await scene.screenshot();
  await page.addStyleTag({ content: ".scene > *:not(.fond){visibility:hidden!important}" });
  const nu = await scene.screenshot();
  console.log(`${jeu} ${vue} en course : interface aujourd'hui ${(await pixels(aujourd, sans)).toFixed(1)} % de l'écran, proposée ${(await pixels(propose, nu)).toFixed(1)} %`);
}
if (erreurs.length) { console.error("erreurs de page :", erreurs); code = 1; }
await navigateur.close();
process.exit(code);
