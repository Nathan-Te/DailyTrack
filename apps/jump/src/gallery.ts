import type { ModuleEntry } from "@cdj/jump-sim";
import { MODULE_TAGS, type ModuleTag } from "@cdj/jump-sim";
import { TAG_LABELS, THEME_FILTERS, galleryFamilies, galleryOrder, matchesFilter, type GalleryFilter, type ModuleInfo, type ThemeFilter } from "./modulesInfo";
import { THEMES, themeByName } from "./themes";
import { formatTicks } from "./session";
import { moduleHref, type UrlChoices } from "./urlOptions";

// La galerie des morceaux (lot 4, `?modules`) : une page HTML simple, utilisable au téléphone (elle défile, cibles d'au moins 44 px).
// Pour chaque morceau : intention, étiquettes, famille (lot 7) ; pour chaque variante : paramètres, mutateurs (lot 7), exigence, durées des
// solutions, « Jouer » et « Regarder ». Le choix de l'entrée (à l'arrêt ou en élan) change les liens ; deux listes (lot 7) filtrent par
// étiquette et par famille ; lot 11 : un troisième filtre par **thème** (forêt, usine, glace, nuit, néon, ou « sans mécanique »), et **chaque morceau
// d'une mécanique (chaque variante à mutateur `surface`) s'ouvre dans son thème** : ses liens portent `&theme=<nom>` (décor, palette, tapis et
// glace comme dans le niveau du jour).

const ENTRY_LABELS: Record<ModuleEntry, string> = { arret: "À l'arrêt", elan: "En élan" };

function dots(n: number): string {
  return n <= 0 ? "—" : "●".repeat(n) + "○".repeat(5 - n);
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

export interface GalleryView {
  /** Lot 20 : les intentions (une phrase par morceau) sont lues à la demande dans `outils/intentions.json` (elles ne sont plus dans le catalogue embarqué : poids du jeu) ; vrai une fois posées. */
  intentionsLoaded: boolean;
  modules: number;
  variants: number;
  entry: ModuleEntry;
  setEntry(entry: ModuleEntry): void;
  /** Lot 7 : le filtre en vigueur, et le nombre de morceaux affichés. */
  filter: GalleryFilter;
  shown: number;
  setFilter(filter: Partial<GalleryFilter>): void;
}

export function mountGallery(options: UrlChoices): GalleryView {
  document.body.classList.add("gallery");
  document.title = "DailyJump · morceaux";
  const order = galleryOrder();
  const root = el("div", "");
  root.id = "gallery";
  const head = el("header", "");
  head.append(el("h1", "", "Les morceaux"));
  head.append(el("p", "lead", `${order.length} morceaux, chacun avec sa solution. Exigence de 1 (facile) à 5 (exigeant) ; durées de la solution, au départ arrêté et lancé.`));
  const toggle = el("div", "entry");
  toggle.setAttribute("role", "group");
  toggle.setAttribute("aria-label", "Entrée");
  toggle.append(el("span", "label", "Entrée :"));
  const buttons = new Map<ModuleEntry, HTMLButtonElement>();
  for (const entry of ["arret", "elan"] as const) {
    const b = el("button", "", ENTRY_LABELS[entry]);
    b.type = "button";
    b.addEventListener("click", () => view.setEntry(entry));
    buttons.set(entry, b);
    toggle.append(b);
  }
  head.append(toggle);
  // Lot 7 : filtres par étiquette et par famille.
  const filters = el("div", "filters");
  const select = (label: string, name: string, options: [string, string][]) => {
    const wrap = el("label", "filter");
    wrap.append(el("span", "label", label));
    const s = el("select", "");
    s.name = name;
    for (const [value, text] of options) {
      const o = el("option", "", text);
      o.value = value;
      s.append(o);
    }
    wrap.append(s);
    filters.append(wrap);
    return s;
  };
  const tagSelect = select("Étiquette :", "etiquette", [["", "toutes"], ...MODULE_TAGS.map((t) => [t, TAG_LABELS[t]] as [string, string])]);
  const familySelect = select("Famille :", "famille", [["", "toutes"], ...galleryFamilies(order).map((f) => [f.family, `${f.family} (${f.count})`] as [string, string])]);
  const themeLabel = (t: ThemeFilter) => (t === "sans" ? "sans mécanique" : t === "usine" ? "usine (tapis roulants)" : t === "glace" ? "glace (patinoire)" : t === "nuit" ? "nuit (blocs clignotants)" : t === "neon" ? "néon (blocs alternés)" : t === "foret" ? "forêt (courants d'air)" : t === "desert" ? "désert (sables mouvants)" : (themeByName(t)?.label ?? t));
  const themeSelect = select("Thème :", "theme", [["", "tous"], ...THEME_FILTERS.map((t) => [t, themeLabel(t)] as [string, string])]);
  const count = el("p", "count");
  themeSelect.addEventListener("change", () => view.setFilter({ theme: (themeSelect.value || null) as ThemeFilter | null }));
  tagSelect.addEventListener("change", () => view.setFilter({ tag: (tagSelect.value || null) as ModuleTag | null }));
  familySelect.addEventListener("change", () => view.setFilter({ family: familySelect.value || null }));
  head.append(filters, count);
  root.append(head);

  const links: { play: HTMLAnchorElement; watch: HTMLAnchorElement; id: string; variant: number; theme: ThemeFilter | null }[] = [];
  const cards: { li: HTMLLIElement; m: ModuleInfo }[] = [];
  const intents = new Map<string, HTMLElement>();
  const list = el("ul", "cards");
  let variants = 0;
  for (const m of order) list.append(card(m));
  root.append(list);
  document.body.append(root);

  function card(m: ModuleInfo): HTMLLIElement {
    const li = el("li", "card");
    li.dataset.id = m.id;
    li.dataset.family = m.family;
    cards.push({ li, m });
    const title = el("h2", "", m.id);
    const intent = el("p", "intent", m.intention);
    intents.set(m.id, intent);
    li.append(title, intent);
    const tags = el("p", "tags");
    tags.append(el("span", "tag family", `famille ${m.family}`));
    if (m.long) tags.append(el("span", "tag long", "enchaînement long"));
    for (const t of m.tags) tags.append(el("span", "tag", TAG_LABELS[t]));
    li.append(tags);
    for (const v of m.variants) {
      variants++;
      const row = el("div", "variant");
      row.dataset.variant = String(v.index);
      const info = el("div", "info");
      info.append(el("span", "vname", `Variante ${v.index}${v.label ? ` · ${v.label}` : ""}`));
      if (v.theme) {
        const th = el("span", "tag theme", `thème ${THEMES[v.theme].label}`);
        th.dataset.theme = v.theme;
        info.append(th);
      }
      info.append(el("span", "mut", v.mutations ? `mutateurs ${v.mutations.replace(/\+/g, "").split(" ").join(" · ")}` : "sans mutateur"));
      const ex = el("span", "ex", `${dots(v.exigence)} ${v.exigence > 0 ? `${v.exigence}/5` : "sans solution"}`);
      ex.title = "Exigence (1 facile, 5 exigeant)";
      info.append(ex);
      const fmt = (t: number | null) => (t === null ? "—" : formatTicks(t));
      info.append(el("span", "dur", `arrêt ${fmt(v.ticks.arret)} · élan ${fmt(v.ticks.elan)}`));
      const play = el("a", "btn play", "Jouer");
      const watch = el("a", "btn watch", "Regarder");
      links.push({ play, watch, id: m.id, variant: v.index, theme: v.theme });
      const actions = el("div", "actions");
      actions.append(play, watch);
      row.append(info, actions);
      li.append(row);
    }
    return li;
  }

  const view: GalleryView = {
    intentionsLoaded: false,
    modules: order.length,
    variants,
    entry: "arret",
    filter: { tag: null, family: null, theme: null },
    shown: order.length,
    setFilter(f) {
      view.filter = { ...view.filter, ...f };
      tagSelect.value = view.filter.tag ?? "";
      familySelect.value = view.filter.family ?? "";
      themeSelect.value = view.filter.theme ?? "";
      let shown = 0;
      for (const c of cards) {
        const ok = matchesFilter(c.m, view.filter);
        c.li.hidden = !ok;
        if (ok) shown++;
      }
      view.shown = shown;
      count.textContent = shown === order.length ? `${shown} morceaux` : `${shown} morceau${shown > 1 ? "x" : ""} sur ${order.length}`;
    },
    setEntry(entry) {
      view.entry = entry;
      for (const [e, b] of buttons) b.setAttribute("aria-pressed", e === entry ? "true" : "false");
      for (const l of links) {
        const theme = l.theme === null || l.theme === "sans" ? undefined : l.theme;
        l.play.href = moduleHref({ id: l.id, variant: l.variant, entry, theme }, options);
        l.watch.href = moduleHref({ id: l.id, variant: l.variant, entry, solution: true, theme }, options);
      }
    },
  };
  view.setEntry("arret");
  view.setFilter({});
  // Lot 20 : les intentions, lues à la demande (un fichier de données, pas du code : le jeu ne les embarque plus).
  void fetch("outils/intentions.json")
    .then((r) => (r.ok ? (r.json() as Promise<Record<string, string>>) : Promise.reject(new Error(String(r.status)))))
    .then((map) => {
      for (const [id, p] of intents) p.textContent = map[id] ?? "";
      view.intentionsLoaded = true;
    })
    .catch(() => {});
  if (options.debug) {
    window.__jump = { phase: "gallery", gallery: view } as unknown as Window["__jump"];
  }
  return view;
}
