/* ORL-HNS Library: shared layer loaded by each book (sb/, na/, atlas/, utd/, nac/, img/, op/, qa/).
   It also carries the Visual recall engine (end of file), started for the book that defines RECALL_ADAPTER.
   Adds the Library button and book switcher, remembers where you are in each book,
   links each NA Synopsis chapter to the same Visual Atlas topic (and back),
   and receives a search handed over from the Library page. */
(() => {
  "use strict";
  const me = document.currentScript;
  const BOOK = me && me.dataset.book;
  if (!BOOK) return;

  const KEY = "orllib.";
  const get = (k, d) => { try { const v = localStorage.getItem(KEY + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const set = (k, v) => { try { v === null ? localStorage.removeItem(KEY + k) : localStorage.setItem(KEY + k, JSON.stringify(v)); } catch (e) {} };
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const tidy = s => String(s || "").replace(/\s+/g, " ").trim();
  const $ = s => document.querySelector(s);

  const BOOKS = {
    sb:    { name: "SB Notebook",  sub: "Scott-Brown 9th edition · clinic and theatre", c: "#1f3e6e" },
    na:    { name: "NA Synopsis",  sub: "North America Synopsis · six volumes",          c: "#7a1f2b" },
    atlas: { name: "Visual Atlas", sub: "401 topics · algorithms · operations",          c: "#155f5b" },
    utd:   { name: "Clinical Notebook", sub: "From UpToDate · six volumes, 73 chapters",  c: "#55306b" },
    nac:   { name: "NA Comprehensive", sub: "Six clinical notebooks · 571 chapters", c: "#8a4b14" },
    img:   { name: "Imaging Tips & Tricks", sub: "Eleven sections · 147 illustrated sheets", c: "#47505c" },
    op:    { name: "Operative Notebooks", sub: "Thirteen notebooks · 209 chapters", c: "#4a5d23" },
    qa:    { name: "Exam Q&A Notebook", sub: "Nine volumes · 442 items · 1,200 rapid pairs", c: "#3d3f8f" }
  };
  const ORDER = ["sb", "na", "atlas", "utd", "nac", "img", "op", "qa"];
  const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4.5h3.5v15H4zM9.5 3h3.5v16.5H9.5zM15 5.2l3.3-.9 3.3 14.4-3.3.8z"/><path d="M2.5 20.5h19"/></svg>';

  /* ---------- Library button in the book's top bar ---------- */
  const bar = BOOK === "sb" ? $("header.bar") : $("#top");
  const btn = document.createElement("button");
  btn.type = "button"; btn.className = "libbtn";
  btn.setAttribute("aria-label", "Library and books"); btn.setAttribute("aria-haspopup", "dialog");
  btn.innerHTML = ICON;
  if (bar) bar.insertBefore(btn, bar.firstChild);

  /* ---------- where am I: remembered per book ---------- */
  function label() {
    if (BOOK === "sb") return tidy(($("#barTitle") || {}).textContent);
    if (BOOK === "na") {
      const h2 = $("#app h2.ct");
      if (h2) { const c = h2.cloneNode(true); const n = c.querySelector(".cn"); if (n) n.remove(); return tidy(c.textContent); }
    }
    if (BOOK === "utd" || BOOK === "nac" || BOOK === "img" || BOOK === "op" || BOOK === "qa") { const h2 = $("#view .shh h2"); if (h2 && h2.dataset.label) return tidy(h2.dataset.label); }
    return tidy(($("#ttl") || {}).textContent);
  }
  let recT = 0;
  function record() {
    clearTimeout(recT);
    recT = setTimeout(() => {
      const last = get("last", {});
      last[BOOK] = { h: location.hash || "#home", t: label(), at: Date.now() };
      set("last", last); set("cur", BOOK);
    }, 250);
  }
  addEventListener("hashchange", record);
  const main = $("#view") || $("#app");
  if (main) new MutationObserver(record).observe(main, { childList: true });
  record();

  /* ---------- book switcher ---------- */
  let sheet = null;
  function rows() {
    const last = get("last", {});
    const lib = `<a href="../index.html"><span class="libsheet-ic">${ICON}</span><span class="libsheet-tx"><b>Library</b><small>All eight books · search everything</small></span><span class="libsheet-go" aria-hidden="true">›</span></a>`;
    return lib + ORDER.map(k => {
      const b = BOOKS[k], here = k === BOOK, l = last[k];
      const href = here ? "#home" : `../${k}/index.html${l && l.h ? l.h : ""}`;
      const sub = here ? "You are here · go to its title page" : l && l.t ? "Continue: " + l.t : b.sub;
      return `<a href="${esc(href)}" class="${here ? "here" : ""}" style="--bc:${b.c}"${here ? ' aria-current="page"' : ""}><span class="libsheet-sp" aria-hidden="true"></span><span class="libsheet-tx"><b>${esc(b.name)}</b><small>${esc(sub)}</small></span><span class="libsheet-go" aria-hidden="true">›</span></a>`;
    }).join("");
  }
  function open() {
    if (!sheet) {
      sheet = document.createElement("div");
      sheet.className = "libsheet"; sheet.hidden = true;
      sheet.setAttribute("role", "dialog"); sheet.setAttribute("aria-modal", "true"); sheet.setAttribute("aria-label", "Library");
      sheet.innerHTML = `<div class="libsheet-scrim"></div><div class="libsheet-card"><div class="libsheet-hd"><b>ORL-HNS Library</b><button type="button" class="libsheet-x" aria-label="Close">×</button></div><nav class="libsheet-list"></nav></div>`;
      document.body.appendChild(sheet);
      sheet.querySelector(".libsheet-scrim").onclick = close;
      sheet.querySelector(".libsheet-x").onclick = close;
      sheet.addEventListener("click", e => { if (e.target.closest("a")) close(); });
    }
    sheet.querySelector(".libsheet-list").innerHTML = rows();
    sheet.hidden = false; btn.setAttribute("aria-expanded", "true");
    const first = sheet.querySelector("a"); if (first) first.focus({ preventScroll: true });
  }
  function close() { if (sheet) sheet.hidden = true; btn.setAttribute("aria-expanded", "false"); }
  btn.addEventListener("click", open);
  addEventListener("keydown", e => { if (e.key === "Escape" && sheet && !sheet.hidden) { close(); btn.focus(); } });
  addEventListener("hashchange", close);

  /* ---------- NA Synopsis <-> Visual Atlas: same 401 topic keys ---------- */
  if ((BOOK === "na" || BOOK === "atlas") && main) {
    const link = (href, k, name, sub) => `<a class="libx" href="${href}" style="--bc:${BOOKS[k].c}"><span class="libsheet-sp" aria-hidden="true"></span><span class="t"><b>${name}</b><small>${sub}</small></span><span class="libsheet-go" aria-hidden="true">›</span></a>`;
    const add = () => {
      const h = (location.hash || "").slice(1);
      if (main.querySelector(".libx")) return;
      if (BOOK === "na" && h.startsWith("c-")) {
        const at = main.querySelector(".cmeta");
        if (at) at.insertAdjacentHTML("afterend", link("../atlas/index.html#t-" + h.slice(2), "atlas", "Open this topic in the Visual Atlas", "Diagram, algorithm, management and viva questions"));
      } else if (BOOK === "atlas" && h.startsWith("t-")) {
        const at = main.querySelector(".meta");
        if (at) at.insertAdjacentHTML("afterend", link("../na/index.html#c-" + h.slice(2), "na", "Read the full chapter in the NA Synopsis", "Chapter text, recall points and references"));
      }
    };
    new MutationObserver(add).observe(main, { childList: true });
    add();
  }

  /* ---------- search handed over from the Library page ---------- */
  const ho = get("handoff", null);
  if (ho && ho.b === BOOK && Date.now() - ho.at < 20000 && ho.q) {
    set("handoff", null);
    const id = BOOK === "na" ? "sq" : "q";
    let n = 0;
    const fill = () => {
      const el = document.getElementById(id);
      if (el) { el.value = ho.q; el.dispatchEvent(new Event("input", { bubbles: true })); }
      else if (n++ < 50) setTimeout(fill, 100);
    };
    setTimeout(fill, 60);
  }

  /* ---------- one offline cache for the whole Library (only where the host allows it) ---------- */
  try {
    if ("serviceWorker" in navigator && location.protocol === "https:" && !/claude\.ai|claudeusercontent|anthropic/.test(location.hostname))
      navigator.serviceWorker.register("../sw.js", { scope: "../" }).catch(() => {});
  } catch (e) {}
})();

/* Visual recall: a revision layer drawn from each book's own chapter, exactly as the reader shows it.
   For one topic it draws a topic map, pictures with their labels hidden, the must-know boxes, the numbers,
   and flash cards from the tables and term lists. Nothing in the book is rewritten or removed:
   every item is the book's own text, and tapping it opens the place it came from. */
(function () {
  "use strict";
  if (window.Recall) return;

  /* ---------- small helpers ---------- */
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const sp = s => String(s || "").replace(/\s+/g, " ").trim();
  const clean = s => sp(s).replace(/^[\s✚⚠#?•·:;,.\-–—=→>»*]+/, "").replace(/[\s:;,·\-–—=→(*]+$/, "").trim();
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
  const plural = (n, w, ws) => `${n} ${n === 1 ? w : (ws || w + "s")}`;
  const ago = t => {
    if (!t) return "";
    const d = Math.floor((Date.now() - t) / 864e5);
    return d <= 0 ? "today" : d === 1 ? "yesterday" : d < 7 ? `${d} days ago` : d < 14 ? "a week ago" : d < 60 ? `${Math.round(d / 7)} weeks ago` : `${Math.round(d / 30)} months ago`;
  };

  const I = p => `<svg class="rq-i" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
  const IC = {
    map: I('<circle cx="12" cy="5" r="2.2"/><circle cx="5" cy="18.5" r="2.2"/><circle cx="12" cy="18.5" r="2.2"/><circle cx="19" cy="18.5" r="2.2"/><path d="M12 7.2v9.1M12 11.5H6.5A1.5 1.5 0 0 0 5 13v3.3M12 11.5h5.5A1.5 1.5 0 0 1 19 13v3.3"/>'),
    pic: I('<rect x="3.5" y="5" width="17" height="14" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="m4 17 5-5 4 4 2.5-2.5L20 18"/>'),
    star: I('<path d="M12 3.8l2.5 5.2 5.6.7-4.1 3.9 1 5.6L12 16.5l-5 2.7 1-5.6-4.1-3.9 5.6-.7z"/>'),
    warn: I('<path d="M12 4 21.2 19.8H2.8z"/><path d="M12 10v4.6M12 17.3v.2"/>'),
    bulb: I('<path d="M9.2 17.6h5.6M10.2 20.6h3.6"/><path d="M12 3.4a6 6 0 0 0-3.6 10.8c.7.6 1 1.4 1 2.3h5.2c0-.9.3-1.7 1-2.3A6 6 0 0 0 12 3.4z"/>'),
    mark: I('<path d="m14.5 4.2 5.3 5.3-8.6 8.6H5.9v-5.3z"/><path d="M3.5 21h17"/>'),
    hash: I('<path d="M9.5 4 7.5 20M16.5 4l-2 16M4.5 9h15.5M3.8 15h15.5"/>'),
    tag: I('<path d="M3.5 12.6V4.5h8.1l9 9-8.1 8.1z"/><circle cx="8" cy="9" r="1.5"/>'),
    pill: I('<path d="M10.4 4.6a4.7 4.7 0 0 1 6.6 6.6l-6.2 6.2a4.7 4.7 0 0 1-6.6-6.6z"/><path d="m7.3 7.7 6.6 6.6"/>'),
    flow: I('<rect x="8.5" y="3" width="7" height="5" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/><rect x="14" y="16" width="7" height="5" rx="1"/><path d="M12 8v4M6.5 16v-2.5A1.5 1.5 0 0 1 8 12h8a1.5 1.5 0 0 1 1.5 1.5V16"/>'),
    quest: I('<circle cx="12" cy="12" r="8.6"/><path d="M9.6 9.6a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1.1.9-1.1 1.6v.6M12 16.9v.2"/>'),
    cards: I('<rect x="3.5" y="6.5" width="12.5" height="13.5" rx="1.6"/><path d="M7.5 3.5h10.8A2.2 2.2 0 0 1 20.5 5.7v11"/>'),
    check: I('<path d="m5 12.6 4.4 4.4L19.2 7.4"/>'),
    list: I('<path d="M8.8 6.5h11M8.8 12h11M8.8 17.5h11"/><circle cx="4.6" cy="6.5" r="1.1"/><circle cx="4.6" cy="12" r="1.1"/><circle cx="4.6" cy="17.5" r="1.1"/>'),
    x: I('<path d="M6.2 6.2l11.6 11.6M17.8 6.2 6.2 17.8"/>'),
    eye: I('<path d="M2.6 12s3.5-6.4 9.4-6.4 9.4 6.4 9.4 6.4-3.5 6.4-9.4 6.4S2.6 12 2.6 12z"/><circle cx="12" cy="12" r="2.8"/>'),
    book: I('<path d="M3.8 5.6c3-1.4 5.6-1 8.2.8 2.6-1.8 5.2-2.2 8.2-.8v13.6c-3-1.4-5.6-1-8.2.8-2.6-1.8-5.2-2.2-8.2-.8z"/><path d="M12 6.4v13.6"/>'),
    prev: I('<path d="m14.5 5.5-6.5 6.5 6.5 6.5"/>'),
    next: I('<path d="m9.5 5.5 6.5 6.5-6.5 6.5"/>'),
    bars: I('<path d="M5 20v-8M10 20V6M15 20v-9.5M20 20V9"/>'),
    bolt: I('<path d="M13.2 3 5.4 13.6h5.8L10.4 21l8.2-10.6h-5.9z"/>'),
    micro: I('<path d="m9.4 4.2 3.4 2-3.6 6.2-3.4-2z"/><path d="m11.3 5.3.9-1.6M7.6 11.6l-1.3 2.2"/><path d="M14.3 9.6a5 5 0 0 1-.9 8.4"/><path d="M5 20.6h14M9.4 18h5"/>'),
    layers: I('<path d="m12 3.6 9 4.7-9 4.7-9-4.7z"/><path d="m3 12.3 9 4.7 9-4.7M3 16.3 12 21l9-4.7"/>'),
    steth: I('<path d="M6 3.6v5.2a4.4 4.4 0 0 0 8.8 0V3.6"/><path d="M10.4 13.2v1.9a4.6 4.6 0 0 0 9.2 0v-1.5"/><circle cx="19.6" cy="11.3" r="2"/>'),
    lens: I('<circle cx="10.4" cy="10.4" r="6.4"/><path d="m15.2 15.2 5.4 5.4"/>'),
    scalpel: I('<path d="M20.6 3.4 9.4 14.6l-2.6-.4L17.9 3z"/><path d="M9.4 14.6c-1.5 2.5-3.6 4.6-6.2 5.8 1-2.6 2.5-4.8 3.6-6.2"/>'),
    trend: I('<path d="M3.5 17.6 9 12l4 4 7.4-7.9"/><path d="M15.1 8.1h5.3v5.3"/>'),
    kid: I('<circle cx="12" cy="5.6" r="2.4"/><path d="M12 8.6v6.2M7.6 11.4l4.4-1.6 4.4 1.6M9.4 21l2.6-6.2 2.6 6.2"/>'),
    dot: I('<circle cx="12" cy="12" r="3.4"/>'),
    shuffle: I('<path d="M3.5 7h3.6c4.4 0 5.4 10 9.8 10h3.6M3.5 17h3.6c1.8 0 3-1.6 4-3.6M20.5 7h-3.6c-1.8 0-3 1.6-4 3.6"/><path d="m18 4.5 2.5 2.5L18 9.5M18 14.5l2.5 2.5-2.5 2.5"/>')
  };
  const BR_ICON = [
    [/after surgery|aftercare|post-?op|prognos|outcome|result|follow|natural history|surviv|recurr|course of disease/i, "trend"],
    [/defin|classif|terminolog|\btypes?\b|grading|grades|staging|^terms?$|nomencl|criteria/i, "tag"],
    [/epidemiol|incidence|prevalence|how common|statistic|demograph/i, "bars"],
    [/caus|aetiol|etiol|risk factor|genetic|trigger|origin/i, "bolt"],
    [/patholog|pathogen|histol|mechanis|physiol|microbio|cytolog|biolog|molecular|macroscop|microscop/i, "micro"],
    [/child|paediat|pediat|infant|neonat|congenital/i, "kid"],
    [/surg|operat|technique|approach|procedur|excision|resection|flap|dissection|incision|repair|implant|reconstruct|theatre/i, "scalpel"],
    [/complicat|pitfall|red flag|danger|error|avoid|don.?t|warning|never/i, "warn"],
    [/investig|diagnos|imaging|\btests?\b|work-?up|\bct\b|\bmri\b|scan|audiol|audiom|biops|laborat|endoscop|differential|ddx|vestibular test|calori|vemp|marker|stain|immuno/i, "lens"],
    [/examin|assess|bedside|inspect/i, "eye"],
    [/clinical|present|symptom|sign|history|feature|picture|consult/i, "steth"],
    [/treat|manag|therap|medical|drug|\brx\b|dose|prescri|antibiot|steroid|prevent|counsel/i, "pill"],
    [/anatom|embryo|relation|boundar|course|supply|nerve|arter|vein|vessel|wall|layer|surface|bone|muscle|fascia|space|triangle|lymph|landmark|structure|develop|foram|arch|pouch|cleft/i, "layers"],
    [/number|figures|values|thickness/i, "hash"]
  ];
  const brIcon = t => { if (/^overview$/i.test(t)) return "book"; for (const [re, k] of BR_ICON) if (re.test(t)) return k; return "dot"; };

  /* must-know categories, in the order they are shown */
  const CATS = {
    flag:   { t: "Red flags and pitfalls", i: "warn",  c: "red" },
    pearl:  { t: "Pearls and clinic tips", i: "star",  c: "amber" },
    memory: { t: "Memory hooks",           i: "bulb",  c: "violet" },
    hl:     { t: "Highlighted in the notes", i: "mark", c: "yellow" },
    def:    { t: "Definitions",            i: "tag",   c: "slate" },
    nums:   { t: "Number boxes",           i: "hash",  c: "blue" },
    rx:     { t: "Treatment and prescribing", i: "pill", c: "green" },
    flow:   { t: "Algorithms and pathways", i: "flow", c: "teal" },
    exam:   { t: "Exam and viva",          i: "quest", c: "pink" }
  };
  const CAT_ORDER = Object.keys(CATS);
  const LABEL_CAT = [
    [/source|errat|\bslips?\b|sources differ|what fed|came from|chips|conflict|claim|where this comes|reading the colours|standing note|about the egyptian|horizon/i, null],
    [/⚠|pitfall|red flag|don.?t miss|\bnever\b|common error|\berrors?\b|danger|caution|warning|\bavoid|mistake/i, "flag"],
    [/memory|mnemonic|\bhint\b|remember/i, "memory"],
    [/viva|\bexam\b|exam tip|question|^\s*\?/i, "exam"],
    [/defin|^\s*terms?\s*$|^\s*words?\s*$|etymolog/i, "def"],
    [/^\s*#|number|epidemiol|how common|reference value|statistic|incidence|prevalence/i, "nums"],
    [/\brx\b|egypt|trade name|treat|\bdrugs?\b|\bdose|prescri|medical/i, "rx"],
    [/algorithm|flow ?chart|pathway|ladder|work-?up|step by step/i, "flow"],
    [/pearl|\btips?\b|clinic|clinical|golden|must know|key point|✚|surgical|landmark|ent link|\bnote\b|\blink\b|new in|update|new 20/i, "pearl"]
  ];
  const labelCat = t => { for (const [re, c] of LABEL_CAT) if (re.test(t)) return c; return undefined; };
  /* box labels that only name a kind of box, never a topic: they do not become branches of the map */
  const GENERIC = /^(?:pearls?|pitfalls?|viva(?: favourite| questions?)?|numbers?(?: \(.*\))?|rx(?: · egypt)?|eg rx|notes?|tips?|definitions?|must know|red flags?|don'?t miss|update|new(?: in .*| 20\d\d)?|evidence|exam tips?|exam pearl|clinical pearl|surgical pearl|common pitfall|memory hints?|common errors?|clinic tips?|clinic notes?|clinical tip|source checks?|exam\s*[∕/]\s*viva|\?\s*viva|guideline update|reference values|terms|words?|# numbers|golden facts|horizon|exam and viva|clinic note)(?:\s*[—–-].*)?$/i;

  /* numbers worth remembering: a figure with a unit, a range, a ratio or a percentage */
  const UNIT = "%|‰|×|-?fold|mm(?:Hg)?|cm|µm|μm|nm|km|kHz|Hz|dB(?:\\s?(?:HL|SPL|nHL))?|mg(?:\\/kg|\\/m2|\\/day)?|µg|mcg|g\\/dL|g\\/L|kg|mL|ml|mmol(?:\\/L)?|IU|units?|days?|weeks?|wks?|months?|years?|yrs?|hours?|hrs?|min(?:utes?)?|sec(?:onds?)?|°C|°|degrees?|Gy|cGy|Fr|cases|patients|children|adults|people|per\\s*(?:cent|100\\s?000|10\\s?000|1000|million)|of\\s+(?:cases|patients)";
  const NUM_RE = new RegExp(`(?:[<>≤≥~≈±]\\s*)?\\d+(?:[.,·]\\d+)?(?:\\s*(?:–|-|to)\\s*\\d+(?:[.,·]\\d+)?)?(?:\\s*(?:${UNIT})|\\s+(?:s|h|y|d|m))(?![a-zA-Z])|\\b\\d+\\s*:\\s*\\d+\\b|\\b1\\s+in\\s+\\d[\\d,]*\\d`, "gi");
  const STOP = new Set(("a an the and or not no nor yes only all always never both either neither more less most least must should may can will is are be was were with without before after vs versus note see plus also but any none first second third then if when normal abnormal high low left right up down in on at of to for from by as it its this that these those there here what why how which who rarely often usually " +
    "lateral medial anterior posterior superior inferior superficial deep front back behind above below upper lower roof floor check uptodate duration clinically months years weeks days children adults extension treatment symptoms similar worldwide recommended suggested severity grade overall rare common").split(" "));
  const JUNK = /^(?:[ivx]{1,5}|kas\s*\d+|grade\s*\d?[a-d]?|(?:ox|jf|kn|sb|cummings)\s*[\d§.]+.*|pp?\.\s*\d+|cm|mm|ml|mg)$/i;

  /* ---------- state ---------- */
  let A = null, KEY = "", ST = { rev: {}, known: {} };
  const loadST = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || "null"); if (v && typeof v === "object") ST = { rev: v.rev || {}, known: v.known || {} }; } catch (e) {} };
  const saveST = () => { try { localStorage.setItem(KEY, JSON.stringify(ST)); } catch (e) {} };

  /* ---------- reading a chapter ---------- */
  function extract(parts, ttl) {
    const C = A.cfg || {};
    const R = { br: [], figs: [], must: [], nums: [], cards: [], nTerms: 0 };
    const seenT = new Set(), seenN = new Set(), seenC = new Set(), seenF = new Set();
    let br = null, pi = 0;
    const mustEls = [];
    const inMust = el => mustEls.some(m => m !== el && m.contains(el));
    const addBranch = (t, el) => { br = { t, el, pi, terms: [] }; R.br.push(br); return br; };
    const ensure = () => br || addBranch(parts.length > 1 && parts[pi].title ? "Overview" : "Overview", null);
    const isHead = el => C.head && el.matches(C.head);
    const generic = t => labelCat(t) === null || GENERIC.test(t);

    const addCard = (kind, ctx, qHTML, aHTML, qText, aText) => {
      const id = hash(A.book + "|" + qText + "|" + aText.slice(0, 80));
      if (seenC.has(id) || !qText || !aText) return;
      seenC.add(id); R.cards.push({ id, kind, ctx, q: qHTML, a: aHTML });
    };
    const strip = n => { n.removeAttribute && n.removeAttribute("id"); n.querySelectorAll && n.querySelectorAll("[id]").forEach(x => { if (!x.closest("svg")) x.removeAttribute("id"); }); n.querySelectorAll && n.querySelectorAll(".rq-btn,.rq-end").forEach(x => x.remove()); return n; };
    const cloneHTML = el => { const c = strip(el.cloneNode(true)); return c.innerHTML; };
    const textOf = el => { if (!C.skip || !el.querySelector(C.skip)) return el.textContent; const c = el.cloneNode(true); c.querySelectorAll(C.skip).forEach(x => x.remove()); return c.textContent; };

    function term(el) {
      const t = clean(el.textContent);
      if (t.length < 2 || t.length > 48) return;
      if (!/[A-Za-zÀ-ÿͰ-Ͽ]{2}/.test(t)) return;
      const lt = t.toLowerCase();
      if (STOP.has(lt) || JUNK.test(t) || seenT.has(lt)) return;
      /* a bold word that only introduces the list or block after it is a sub-heading, not a key term */
      let nx = el.nextSibling; while (nx && nx.nodeType === 3 && !nx.nodeValue.trim()) nx = nx.nextSibling;
      if (nx && nx.nodeType === 1 && /^(UL|OL|DIV|TABLE)$/.test(nx.tagName) && t.length <= 32) return;
      if (br && br.t && br.t.toLowerCase() === lt) return;
      seenT.add(lt); ensure().terms.push({ t, el }); R.nTerms++;
    }
    function tableCards(tb) {
      const rows = [...tb.rows]; if (rows.length < 2) return;
      let head = null;
      if (tb.tHead && tb.tHead.rows.length) head = tb.tHead.rows[tb.tHead.rows.length - 1];
      else if ([...rows[0].cells].every(c => c.tagName === "TH")) head = rows[0];
      const H = head ? [...head.cells].map(c => clean(c.textContent)) : [];
      const ctx = [br && br.t, H[0]].filter(Boolean).join(" · ");
      for (const r of rows) {
        if (r === head || r.parentNode === tb.tHead || r.classList.contains("grp")) continue;
        const cells = [...r.cells]; if (cells.length < 2 || cells.some(c => c.colSpan > 1)) continue;
        const q = clean(textOf(cells[0])); if (!q || q.length > 90 || JUNK.test(q)) continue;
        const back = cells.slice(1).map((c, i) => ({ h: H[i + 1] || "", html: cloneHTML(c), t: sp(c.textContent) })).filter(x => x.t);
        if (!back.length) continue;
        const aHTML = back.map(x => `<div class="rq-ar">${x.h ? `<b class="rq-ah">${esc(x.h)}</b>` : ""}<div>${x.html}</div></div>`).join("");
        addCard("Table", ctx, esc(q), aHTML, q, back.map(x => x.t).join(" "));
      }
    }
    function leadCard(el) {
      let n = el.firstChild;
      while (n && n.nodeType === 3 && !n.nodeValue.trim()) n = n.nextSibling;
      if (!n || n.nodeType !== 1 || !n.matches("b,strong")) return;
      const raw = sp(n.textContent), q = clean(raw);
      if (q.length < 2 || q.length > 70 || !/[A-Za-z]{2}/.test(q)) return;
      let after = n.nextSibling; while (after && after.nodeType === 3 && !after.nodeValue.trim()) after = after.nextSibling;
      const at = after ? (after.nodeType === 3 ? after.nodeValue : after.textContent) : "";
      if (!/[:=]$/.test(raw) && !/^\s*[:=—–→(-]/.test(at)) return;
      const c = strip(el.cloneNode(true));
      let f = c.firstChild; while (f && f.nodeType === 3 && !f.nodeValue.trim()) { const nx = f.nextSibling; f.remove(); f = nx; }
      if (f) f.remove();
      f = c.firstChild; while (f && f.nodeType === 3) { f.nodeValue = f.nodeValue.replace(/^\s*[:=—–→-]+\s*/, ""); if (f.nodeValue.trim()) break; const nx = f.nextSibling; f.remove(); f = nx; }
      const aT = sp(c.textContent); if (aT.length < 10 || aT.length > 520) return;
      addCard("Term", br && br.t || ttl, esc(q), c.innerHTML, q, aT);
    }
    function numFact(el) {
      if (el.querySelector("ul,ol,table,div,aside,section,p,li,svg,figure")) return;
      if (el.closest("table,figure,.rq-skipnum") || (C.noNums && el.closest(C.noNums))) return;
      const m = mustEls.find(x => x.contains(el)); if (m && m.__cat === "nums") return;
      const t = sp(el.textContent); if (t.length < 14 || t.length > 320) return;
      NUM_RE.lastIndex = 0; const mm = t.match(NUM_RE); if (!mm) return;
      const k = t.toLowerCase(); if (seenN.has(k)) return; seenN.add(k);
      R.nums.push({ el, badge: sp(mm[0]), br: br && br.t });
    }
    function fig(el) {
      const box = el.closest(C.figBox || "figure,.fig,.skc,.skw,.plate") || null;
      const key = box || el; if (seenF.has(key)) return;
      if (el.tagName.toLowerCase() === "svg") {
        const vb = el.viewBox && el.viewBox.baseVal;
        const w = (vb && vb.width) || parseFloat(el.getAttribute("width")) || 0;
        if (w && w < 110) return;
        const nT = el.querySelectorAll("text").length, nS = el.querySelectorAll("path,rect,circle,ellipse,line,polygon,polyline").length;
        if (nT < 1 && nS < 5) return;
      } else {
        if (!box) return;
      }
      seenF.add(key);
      let cap = "";
      const holder = box && (box.closest(C.figHolder || "section.card") || box);
      const capEl = (box && box.querySelector("figcaption,.cap,.figcap")) || (holder && holder !== box && holder.querySelector(".figcap,.cap,figcaption"));
      if (capEl) cap = cloneHTML(capEl);
      else if (el.getAttribute("aria-label")) cap = esc(el.getAttribute("aria-label"));
      else if (el.getAttribute("alt")) cap = esc(el.getAttribute("alt"));
      const leg = (box && box.querySelector("ol.legend")) || (holder && holder.querySelector("ol.legend"));
      R.figs.push({ el, cap, leg, br: br && br.t });
    }
    function visit(el) {
      if (el.nodeType !== 1) return;
      if (C.skip && el.matches(C.skip)) return;
      const tag = el.tagName.toLowerCase();
      if (tag === "svg") { fig(el); return; }
      if (tag === "img") { fig(el); return; }
      if (tag === "script" || tag === "style" || tag === "button" || tag === "th" || tag === "figcaption") return;
      if (C.nowalk && el.matches(C.nowalk)) return;
      if (el.matches(".figcap,.cap,ol.legend")) return;
      if (isHead(el)) {
        const t = clean(el.textContent);
        if (t && t.length <= 110 && !generic(t)) addBranch(t, el);
        return;
      }
      if (C.key && el.matches(C.key)) { term(el); return; }
      if (tag === "table") tableCards(el);
      if (tag === "li" || tag === "p") { leadCard(el); numFact(el); }
      for (const c of el.children) visit(c);
    }

    parts.forEach((p, i) => {
      pi = i; br = null;
      if (parts.length > 1) R.br.push({ part: true, t: p.title || `Part ${i + 1}`, pi: i, el: p.anchor || null });
      for (const root of p.els) {
        if (!root) continue;
        /* must-know boxes first, so the walk knows which text sits inside them */
        if (C.must) for (const el of root.querySelectorAll(C.must.map(r => r[0]).join(","))) {
          if (C.skip && el.closest(C.skip)) continue;
          if (mustEls.some(m => m.contains(el))) continue;
          let cat;
          for (const [sel, c] of C.must) if (el.matches(sel)) { cat = c; break; }
          let lab = "";
          const lEl = C.label && [...el.querySelectorAll(C.label)].find(x => x.closest(C.must.map(r => r[0]).join(",")) === el);
          if (lEl) lab = clean(lEl.textContent);
          if (cat === "label") cat = labelCat(lab || "");
          if (cat === undefined) cat = null;
          if (!cat) continue;
          el.__cat = cat; mustEls.push(el);
          R.must.push({ el, cat, lab, pi: i });
        }
        if (C.hl) for (const m of root.querySelectorAll(C.hl)) {
          if (C.skip && m.closest(C.skip)) continue;
          const blk = m.closest("li,p"); if (!blk || !root.contains(blk) || blk.closest("table")) continue;
          if (mustEls.some(x => x.contains(blk))) continue;
          if (R.must.some(x => x.el === blk)) continue;
          R.must.push({ el: blk, cat: "hl", lab: "", pi: i });
        }
        if (C.cards) for (const rule of C.cards) for (const el of root.querySelectorAll(rule.sel)) {
          const q0 = rule.q ? el.querySelector(rule.q) : null; if (!q0) continue;
          const qEl = strip(q0.cloneNode(true)); if (rule.qdrop) qEl.querySelectorAll(rule.qdrop).forEach(x => x.remove());
          const q = sp(qEl.textContent); if (!q) continue;
          let aEl;
          if (rule.a) aEl = el.querySelector(rule.a) && strip(el.querySelector(rule.a).cloneNode(true));
          else { aEl = strip(el.cloneNode(true)); const qq = aEl.querySelector(rule.q); if (qq) qq.remove(); }
          if (rule.drop) aEl.querySelectorAll(rule.drop).forEach(x => x.remove());
          if (!aEl) continue;
          const aT = sp(aEl.textContent); if (!aT) continue;
          addCard(rule.kind || "Recall", rule.ctx || ttl, qEl.innerHTML, aEl.innerHTML, q, aT);
        }
        visit(root);
      }
    });
    if (A.extraCards) for (const c of A.extraCards() || []) addCard(c.kind || "Recall", c.ctx || ttl, c.q, c.a, sp(c.q.replace(/<[^>]+>/g, " ")), sp(c.a.replace(/<[^>]+>/g, " ")));
    /* an "Overview" branch only stays if it gathered key terms */
    R.br = R.br.filter(b => b.part || b.terms.length || !/^overview$/i.test(b.t));
    R.must.sort((a, b) => (CAT_ORDER.indexOf(a.cat) - CAT_ORDER.indexOf(b.cat)) || (a.el.compareDocumentPosition(b.el) & 4 ? -1 : 1));
    return R;
  }

  /* ---------- drawing ---------- */
  const HUES = ["blue", "teal", "amber", "violet", "green", "red", "pink", "slate"];
  let OV = null, CUR = null, PEND = null, NAVI = false, TEST = false;

  function css() {
    if (document.getElementById("rq-css")) return;
    const st = document.createElement("style"); st.id = "rq-css";
    st.textContent = CSS; document.head.appendChild(st);
  }
  function darkNow() {
    const c = getComputedStyle(document.body).backgroundColor.match(/\d+(\.\d+)?/g);
    if (!c) return matchMedia("(prefers-color-scheme: dark)").matches;
    const [r, g, b, a] = c.map(Number);
    if (a === 0) { const h = getComputedStyle(document.documentElement).backgroundColor.match(/\d+/g); if (h) { const [r2, g2, b2] = h.map(Number); return (r2 * .299 + g2 * .587 + b2 * .114) < 110; } return matchMedia("(prefers-color-scheme: dark)").matches; }
    return (r * .299 + g * .587 + b * .114) < 110;
  }
  function shell() {
    css();
    if (OV) return OV;
    OV = document.createElement("div");
    OV.className = "rq"; OV.hidden = true;
    OV.setAttribute("role", "dialog"); OV.setAttribute("aria-modal", "true"); OV.setAttribute("aria-label", "Visual recall");
    OV.innerHTML = `<div class="rq-bar"><button type="button" class="rq-x" aria-label="Close visual recall">${IC.x}</button><b class="rq-bt">Visual recall</b><button type="button" class="rq-tl" aria-label="All topics">${IC.list}<span>Topics</span></button></div><div class="rq-sc"><div class="rq-in"></div></div>`;
    document.body.appendChild(OV);
    OV.querySelector(".rq-x").onclick = close;
    OV.querySelector(".rq-tl").onclick = () => index();
    OV.addEventListener("click", onClick);
    OV.addEventListener("keydown", e => {
      if (e.key === "Escape") { e.stopPropagation(); close(); }
      if ((e.key === "Enter" || e.key === " ") && e.target.matches(".rq-k,.rq-chip,.rq-card .rq-face")) { e.preventDefault(); e.target.click(); }
    });
    return OV;
  }
  function showOV() {
    shell();
    OV.style.setProperty("--rq-a", A.accent || "#1f3e6e");
    if (A.display) OV.style.setProperty("--rq-disp", A.display);
    OV.classList.toggle("rq-dark", darkNow());
    if (OV.hidden) { OV.hidden = false; document.documentElement.classList.add("rq-open"); setTimeout(() => { const x = OV.querySelector(".rq-x"); x && x.focus({ preventScroll: true }); }, 30); }
  }
  function close() {
    if (!OV || OV.hidden) return;
    OV.hidden = true; PEND = null; CUR = null;
    document.documentElement.classList.remove("rq-open");
    const b = document.querySelector(".rq-btn"); if (b) b.focus({ preventScroll: true });
  }
  const inner = () => OV.querySelector(".rq-in");
  const scrollTop = () => { const s = OV.querySelector(".rq-sc"); if (s) s.scrollTop = 0; };

  function waiting(t) {
    showOV();
    inner().innerHTML = `<div class="rq-wait"><span class="rq-spin"></span><p>Opening ${esc(t || "the topic")}…</p></div>`;
  }

  /* open the recall page for topic id: navigate the reader there if needed, wait until it has drawn the chapter */
  function open(id) {
    const T = topic(id);
    waiting(T && T.t);
    PEND = { id, t0: Date.now() };
    if (A.current() !== id) { NAVI = true; location.hash = A.nav(id); }
    poll();
  }
  function poll() {
    if (!PEND) return;
    const id = PEND.id;
    if (!NAVI && A.current() === id && A.ready(id)) { PEND = null; build(id); return; }
    if (Date.now() - PEND.t0 > 15000) { PEND = null; inner().innerHTML = `<div class="rq-wait"><p>This topic could not be opened. Close this panel and try again.</p></div>`; return; }
    setTimeout(poll, 90);
  }

  async function build(id) {
    let parts;
    try { parts = await A.parts(); } catch (e) { parts = null; }
    if (!parts || !parts.length) { inner().innerHTML = `<div class="rq-wait"><p>This topic has no text to draw a recall page from.</p></div>`; return; }
    const info = A.info ? A.info() : {};
    const T = topic(id) || { t: info.title || "", id };
    const title = info.title || T.t;
    let R;
    try { R = extract(parts, title); } catch (e) { inner().innerHTML = `<div class="rq-wait"><p>Something went wrong while drawing this topic (${esc(e.message)}).</p></div>`; return; }
    CUR = { id, R };
    render(id, T, info, R);
  }

  function render(id, T, info, R) {
    const L = list(), i = L.findIndex(x => x.id === id), pv = L[i - 1], nx = L[i + 1];
    const brs = R.br.filter(b => !b.part);
    const nMust = R.must.length;
    const rev = ST.rev[id];
    const known = R.cards.filter(c => ST.known[c.id]).length;
    const box = (n, w, ws) => n ? `<span>${plural(n, w, ws)}</span>` : "";
    const jump = [["map", "Map", brs.length], ["pics", "Pictures", R.figs.length], ["must", "Must-know", nMust], ["nums", "Numbers", R.nums.length], ["cards", "Cards", R.cards.length]]
      .filter(x => x[2]).map(([k, t, n]) => `<a href="#" data-go="rq-s-${k}">${t}<small>${n}</small></a>`).join("");

    let h = `<header class="rq-hd">
      <p class="rq-eb">${esc(info.eyebrow || T.secT || "")}</p>
      <h2>${T.n ? `<span class="rq-no">${esc(T.n)}</span>` : ""}${esc(info.title || T.t)}</h2>
      <p class="rq-stat">${box(brs.length, "branch", "branches")}${box(R.nTerms, "key term")}${box(R.figs.length, "picture")}${box(nMust, "must-know box", "must-know boxes")}${box(R.nums.length, "number")}${box(R.cards.length, "card")}</p>
      ${rev ? `<p class="rq-revd">${IC.check}Revised ${esc(ago(rev))}</p>` : ""}
    </header>
    <div class="rq-mode" role="group" aria-label="Mode">
      <button type="button" data-mode="study" aria-pressed="${!TEST}">${IC.eye}Study</button>
      <button type="button" data-mode="test" aria-pressed="${TEST}">${IC.quest}Test me</button>
      <button type="button" class="rq-all" data-reveal="1">Reveal all</button>
    </div>
    <p class="rq-how">${TEST ? "Key words, numbers and labels are covered. Say them, then tap a blank to check." : "Everything is shown. Switch to <b>Test me</b> to cover the key words, numbers and picture labels."}</p>
    ${jump ? `<nav class="rq-jump" aria-label="On this page">${jump}</nav>` : ""}`;

    /* 1 topic map */
    if (brs.length) {
      let hue = 0, m = "";
      for (const b of R.br) {
        if (b.part) { m += `<div class="rq-pt"${b.el ? ` data-src="${R.br.indexOf(b)}"` : ""}><i></i><span>${esc(b.t)}</span></div>`; continue; }
        const H = HUES[hue++ % HUES.length], k = R.br.indexOf(b);
        const terms = b.terms.slice(0, 9), more = b.terms.length - terms.length;
        m += `<div class="rq-br rq-h-${H}"><button type="button" class="rq-bh" data-src="${k}"><span class="rq-bi">${IC[brIcon(b.t)]}</span><span class="rq-btx">${esc(b.t)}</span></button>
          ${terms.length ? `<div class="rq-terms">${terms.map((t, j) => `<span class="rq-chip rq-k" role="button" tabindex="0" data-term="${k}:${j}">${esc(t.t)}</span>`).join("")}${more > 0 ? `<button type="button" class="rq-more" data-more="${k}">+${more}</button>` : ""}</div>` : ""}</div>`;
      }
      h += sec("map", "map", "Topic map", `${plural(brs.length, "branch", "branches")}, ${plural(R.nTerms, "key term")}`,
        `<div class="rq-map"><div class="rq-root">${esc(info.title || T.t)}</div><div class="rq-trunk">${m}</div></div><p class="rq-note">${R.br.some(b => b.el && b.el.isConnected) ? "Tap a branch or a key word to open that part of the chapter. " : ""}In Test me, recall each branch's key words before you tap them.</p>`);
    }
    /* 2 pictures */
    if (R.figs.length) h += sec("pics", "pic", "Pictures to recall", plural(R.figs.length, "picture"), `<div class="rq-figs">${R.figs.map((f, j) => `<figure class="rq-fig" data-fig="${j}"><div class="rq-plate"></div>${f.cap ? `<figcaption><span class="rq-k rq-cap" role="button" tabindex="0">${f.cap}</span></figcaption>` : ""}<div class="rq-leg"></div>${f.br ? `<p class="rq-from">${esc(f.br)}</p>` : ""}</figure>`).join("")}</div><p class="rq-note">In Test me, the labels on each drawing are covered: name each one, then tap it.</p>`);
    /* 3 must-know */
    if (nMust) {
      let g = "";
      for (const c of CAT_ORDER) {
        const items = R.must.filter(x => x.cat === c); if (!items.length) continue;
        const C = CATS[c];
        g += `<div class="rq-cat rq-c-${C.c}"><h4>${IC[C.i]}${esc(C.t)}<small>${items.length}</small></h4>${items.map((x, j) => `<div class="rq-mi${j >= 4 ? " rq-hide" : ""}" data-must="${R.must.indexOf(x)}"><div class="rq-mb ${esc(A.wrap || "")}"></div>${x.el.isConnected ? `<button type="button" class="rq-src" data-msrc="${R.must.indexOf(x)}">${IC.book}Open in chapter</button>` : ""}</div>`).join("")}${items.length > 4 ? `<button type="button" class="rq-showall">Show all ${items.length}</button>` : ""}</div>`;
      }
      h += sec("must", "star", "Must-know", plural(nMust, "box", "boxes"), g);
    }
    /* 4 numbers */
    if (R.nums.length) {
      h += sec("nums", "hash", "Numbers to remember", plural(R.nums.length, "number"), `<ol class="rq-nums">${R.nums.map((n, j) => `<li class="${j >= 12 ? "rq-hide" : ""}" data-num="${j}"><span class="rq-badge rq-k" role="button" tabindex="0">${esc(n.badge)}</span><div class="rq-nt ${esc(A.wrap || "")}"></div></li>`).join("")}</ol>${R.nums.length > 12 ? `<button type="button" class="rq-showall rq-shownums">Show all ${R.nums.length}</button>` : ""}`);
    }
    /* 5 cards */
    if (R.cards.length) h += sec("cards", "cards", "Flash cards", `${plural(R.cards.length, "card")} · <span class="rq-kn">${known}</span> known`, `<div class="rq-deck"></div>`);
    if (!brs.length && !R.figs.length && !nMust && !R.nums.length && !R.cards.length) h += `<p class="rq-empty">This page has little structure to draw from. Read it in the chapter, then mark it revised.</p>`;

    /* footer: mark revised, neighbours */
    h += `<div class="rq-ft">
      <button type="button" class="rq-done${rev ? " on" : ""}" data-rev="1">${IC.check}<span>${rev ? `Revised ${esc(ago(rev))} · tap to mark again` : "Mark this topic as revised"}</span></button>
      <button type="button" class="rq-read" data-read="1">${IC.book}<span>Read the full chapter</span></button>
      <nav class="rq-pn">${pv ? `<button type="button" data-open="${esc(pv.id)}"><small>${IC.prev}Previous topic</small><b>${esc(pv.t)}</b></button>` : "<span></span>"}${nx ? `<button type="button" class="nx" data-open="${esc(nx.id)}"><small>Next topic${IC.next}</small><b>${esc(nx.t)}</b></button>` : "<span></span>"}</nav>
    </div>`;

    showOV();
    const box0 = inner();
    box0.innerHTML = h;
    OV.classList.toggle("test", TEST);
    /* fill the live clones */
    box0.querySelectorAll("[data-must]").forEach(d => {
      const x = R.must[+d.dataset.must], c = x.el.cloneNode(true);
      prep(c); d.querySelector(".rq-mb").appendChild(c);
    });
    box0.querySelectorAll("[data-num]").forEach(d => {
      const n = R.nums[+d.dataset.num], c = document.createElement("div");
      c.innerHTML = n.el.innerHTML; prep(c, true);
      d.querySelector(".rq-nt").appendChild(c);
    });
    box0.querySelectorAll("[data-fig]").forEach(d => {
      const f = R.figs[+d.dataset.fig], c = f.el.cloneNode(true);
      c.removeAttribute("id"); c.removeAttribute("width"); c.removeAttribute("height"); c.style.removeProperty("width");
      d.querySelector(".rq-plate").appendChild(c);
      if (f.leg) { const l = f.leg.cloneNode(true); l.removeAttribute("id"); l.querySelectorAll("li").forEach(li => { const s = li.querySelector("span") || li; s.classList.add("rq-k"); s.setAttribute("role", "button"); s.tabIndex = 0; }); d.querySelector(".rq-leg").appendChild(l); }
      if (c.tagName.toLowerCase() === "svg") maskSVG(c);
    });
    if (R.cards.length) deck(R);
    scrollTop();
  }
  const sec = (k, ic, t, sub, body) => `<section class="rq-s" id="rq-s-${k}"><h3><span class="rq-si">${IC[ic]}</span><span class="rq-st"><b>${t}</b><small>${sub}</small></span></h3>${body}</section>`;

  /* a clone made ready for the recall page: no ids, key words turned into blanks for Test me */
  function prep(c, nums) {
    const C = A.cfg || {};
    if (c.removeAttribute) c.removeAttribute("id");
    c.querySelectorAll("[id]").forEach(x => { if (!x.closest("svg")) x.removeAttribute("id"); });
    c.querySelectorAll(".rq-btn,.rq-end,button").forEach(x => x.remove());
    if (C.key) c.querySelectorAll(C.key).forEach(k => { if (!k.closest(".rq-k")) { k.classList.add("rq-k"); k.setAttribute("role", "button"); k.tabIndex = 0; } });
    c.querySelectorAll("svg").forEach(s => { s.style.maxWidth = "100%"; s.style.height = "auto"; });
    if (nums) clozeNums(c);
  }
  function clozeNums(root) {
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = []; let n; while ((n = tw.nextNode())) if (!n.parentNode.closest(".rq-k")) nodes.push(n);
    for (const t of nodes) {
      const s = t.nodeValue; NUM_RE.lastIndex = 0;
      if (!NUM_RE.test(s)) continue; NUM_RE.lastIndex = 0;
      const f = document.createDocumentFragment(); let last = 0, m;
      while ((m = NUM_RE.exec(s))) { f.append(s.slice(last, m.index)); const k = document.createElement("span"); k.className = "rq-k rq-kn2"; k.setAttribute("role", "button"); k.tabIndex = 0; k.textContent = m[0]; f.append(k); last = m.index + m[0].length; }
      f.append(s.slice(last)); t.parentNode.replaceChild(f, t);
    }
  }
  function maskSVG(svg) {
    const ns = "http://www.w3.org/2000/svg";
    requestAnimationFrame(() => {
      svg.querySelectorAll("text").forEach(t => {
        if (!sp(t.textContent)) return;
        let b; try { b = t.getBBox(); } catch (e) { return; }
        if (!b || !b.width) return;
        const r = document.createElementNS(ns, "rect");
        r.setAttribute("x", b.x - 1.5); r.setAttribute("y", b.y - 1); r.setAttribute("width", b.width + 3); r.setAttribute("height", b.height + 2);
        r.setAttribute("rx", Math.min(4, (b.height + 2) / 2)); r.setAttribute("class", "rq-mask");
        const tr = t.getAttribute("transform"); if (tr) r.setAttribute("transform", tr);
        t.after(r);
      });
    });
  }

  /* flash cards */
  function deck(R) {
    const D = OV.querySelector(".rq-deck"); if (!D) return;
    let q = R.cards.filter(c => !ST.known[c.id]), shown = false;
    const draw = () => {
      const known = R.cards.filter(c => ST.known[c.id]).length;
      const kn = OV.querySelector("#rq-s-cards .rq-kn"); if (kn) kn.textContent = known;
      const pct = Math.round(100 * known / R.cards.length);
      if (!q.length) {
        D.innerHTML = `<div class="rq-cdone">${IC.check}<b>All ${R.cards.length} cards known</b><p>${known === R.cards.length ? "Come back to this topic in a few days and run them again." : ""}</p><div class="rq-cbtns"><button type="button" data-cards="again">${IC.shuffle}Run all cards again</button></div></div>${listHTML()}`;
        return;
      }
      const c = q[0];
      D.innerHTML = `<div class="rq-prog"><i style="width:${pct}%"></i></div><p class="rq-cn">${q.length} to go · ${known} of ${R.cards.length} known</p>
        <div class="rq-card${shown ? " flip" : ""}"><div class="rq-face" role="button" tabindex="0" aria-label="${shown ? "Answer" : "Show the answer"}">
          <p class="rq-kind"><span>${esc(c.kind)}</span>${c.ctx ? esc(c.ctx) : ""}</p>
          <div class="rq-q">${c.q}</div>
          ${shown ? `<div class="rq-a ${esc(A.wrap || "")}">${c.a}</div>` : `<p class="rq-tap">Say the answer, then tap the card</p>`}
        </div></div>
        <div class="rq-cbtns">${shown ? `<button type="button" data-cards="miss">Again</button><button type="button" class="ok" data-cards="ok">${IC.check}Knew it</button>` : `<button type="button" data-cards="flip">Show the answer</button>`}<button type="button" class="sk" data-cards="skip">Skip</button></div>${listHTML()}`;
      D.querySelectorAll(".rq-a [id]").forEach(x => x.removeAttribute("id"));
    };
    const listHTML = () => `<details class="rq-clist"><summary>All ${R.cards.length} cards as a list</summary><ol>${R.cards.map(c => `<li class="${ST.known[c.id] ? "kn" : ""}"><div class="rq-lq"><span class="rq-kind"><span>${esc(c.kind)}</span></span>${c.q}</div><div class="rq-la rq-k ${esc(A.wrap || "")}" role="button" tabindex="0">${c.a}</div></li>`).join("")}</ol></details>`;
    D.onclick = e => {
      const b = e.target.closest("[data-cards]"), face = e.target.closest(".rq-face");
      if (face && !shown) { shown = true; draw(); return; }
      if (!b) return;
      const c = q[0], k = b.dataset.cards;
      if (k === "flip") { shown = true; draw(); return; }
      if (k === "ok") { ST.known[c.id] = 1; saveST(); q.shift(); }
      else if (k === "miss") { q.push(q.shift()); }
      else if (k === "skip") { q.push(q.shift()); }
      else if (k === "again") { R.cards.forEach(x => delete ST.known[x.id]); saveST(); q = R.cards.slice(); }
      shown = false; draw();
    };
    draw();
  }

  /* clicks inside the panel */
  function onClick(e) {
    const t = e.target;
    const k = t.closest(".rq-k");
    if (k && OV.classList.contains("test") && !t.closest("a")) { k.classList.toggle("on"); e.preventDefault(); return; }
    const mask = t.closest(".rq-mask");
    if (mask) { mask.classList.toggle("on"); return; }
    const svgText = t.closest("svg text");
    if (svgText && OV.classList.contains("test")) { const r = svgText.nextElementSibling; if (r && r.classList.contains("rq-mask")) r.classList.toggle("on"); return; }
    const md = t.closest("[data-mode]");
    if (md) { TEST = md.dataset.mode === "test"; OV.classList.toggle("test", TEST); OV.querySelectorAll("[data-mode]").forEach(b => b.setAttribute("aria-pressed", b.dataset.mode === (TEST ? "test" : "study"))); OV.querySelectorAll(".rq-k.on,.rq-mask.on").forEach(x => x.classList.remove("on")); const ra = OV.querySelector("[data-reveal]"); if (ra) ra.textContent = "Reveal all"; const how = OV.querySelector(".rq-how"); if (how) how.innerHTML = TEST ? "Key words, numbers and labels are covered. Say them, then tap a blank to check." : "Everything is shown. Switch to <b>Test me</b> to cover the key words, numbers and picture labels."; return; }
    if (t.closest("[data-reveal]")) { const all = OV.querySelectorAll(".rq-k,.rq-mask"), any = [...all].some(x => !x.classList.contains("on")); all.forEach(x => x.classList.toggle("on", any)); t.closest("[data-reveal]").textContent = any ? "Cover all" : "Reveal all"; return; }
    const go = t.closest("[data-go]");
    if (go) { e.preventDefault(); const s = OV.querySelector("#" + go.dataset.go); if (s) s.scrollIntoView({ block: "start", behavior: "smooth" }); return; }
    const more = t.closest("[data-more]");
    if (more && CUR) { const b = CUR.R.br[+more.dataset.more], wrap = more.parentNode; more.remove(); b.terms.slice(9).forEach((x, j) => wrap.insertAdjacentHTML("beforeend", `<span class="rq-chip rq-k" role="button" tabindex="0" data-term="${more.dataset.more}:${j + 9}">${esc(x.t)}</span>`)); return; }
    const sa = t.closest(".rq-showall");
    if (sa) { sa.parentNode.querySelectorAll(".rq-hide").forEach(x => x.classList.remove("rq-hide")); sa.remove(); return; }
    const chip = t.closest("[data-term]");
    if (chip && CUR) { const [b, j] = chip.dataset.term.split(":").map(Number); const x = CUR.R.br[b] && CUR.R.br[b].terms[j]; if (x) toSource(x.el); return; }
    const src = t.closest("[data-src]");
    if (src && CUR) { const b = CUR.R.br[+src.dataset.src]; if (b) toSource(b.el || (b.terms[0] && b.terms[0].el)); return; }
    const ms = t.closest("[data-msrc]");
    if (ms && CUR) { const x = CUR.R.must[+ms.dataset.msrc]; if (x) toSource(x.el); return; }
    if (t.closest("[data-read]")) { close(); scrollTo({ top: 0 }); return; }
    if (t.closest("[data-rev]") && CUR) { ST.rev[CUR.id] = Date.now(); saveST(); const b = t.closest("[data-rev]"); b.classList.add("on"); b.querySelector("span").textContent = "Revised today"; markRows(); const L = list(), i = L.findIndex(x => x.id === CUR.id); if (L[i + 1]) { const nb = OV.querySelector(".rq-pn .nx"); if (nb) nb.classList.add("pulse"); } return; }
    const op = t.closest("[data-open]");
    if (op) { open(op.dataset.open); return; }
    const ix = t.closest("[data-ix]");
    if (ix) { open(ix.dataset.ix); return; }
  }
  function toSource(el) {
    if (!el || !el.isConnected) return;
    close();
    if (A.reveal) A.reveal(el);
    requestAnimationFrame(() => {
      el.scrollIntoView({ block: "center" });
      el.classList.add("rq-flash"); setTimeout(() => el.classList.remove("rq-flash"), 1800);
    });
  }

  /* ---------- the topics index: every topic, grouped, with what has been revised ---------- */
  let LIST = null;
  const list = () => { if (!LIST || !LIST.length) { try { LIST = A.list() || []; } catch (e) { LIST = []; } } return LIST; };
  const topic = id => list().find(x => x.id === id);
  function index() {
    const L = list();
    const groups = []; const by = {};
    for (const x of L) { if (!by[x.sec]) { by[x.sec] = { k: x.sec, t: x.secT, items: [] }; groups.push(by[x.sec]); } by[x.sec].items.push(x); }
    const cur = A.current && A.current();
    const nRev = L.filter(x => ST.rev[x.id]).length;
    let last = -1, lt = 0; L.forEach((x, i) => { if ((ST.rev[x.id] || 0) > lt) { lt = ST.rev[x.id]; last = i; } });
    let nxt = null; for (let j = 1; j <= L.length; j++) { const x = L[(last + j) % L.length]; if (!ST.rev[x.id]) { nxt = x; break; } }
    showOV();
    inner().innerHTML = `<header class="rq-hd"><p class="rq-eb">${esc(A.name || "")}</p><h2>Visual recall</h2>
      <p class="rq-lede">Revise topic by topic: a map of each chapter, its pictures with the labels covered, the must-know boxes, the numbers and flash cards, all drawn from the chapter itself.</p>
      <div class="rq-tot"><div class="rq-prog"><i style="width:${L.length ? Math.round(100 * nRev / L.length) : 0}%"></i></div><p><b>${nRev}</b> of ${L.length} topics revised</p></div>
      ${nxt ? `<button type="button" class="rq-cont" data-ix="${esc(nxt.id)}"><span class="rq-ei">${IC.next}</span><span><small>${nRev ? "Continue with the next topic" : "Start with the first topic"}</small><b>${nxt.n ? esc(nxt.n) + " · " : ""}${esc(nxt.t)}</b></span></button>` : ""}</header>
      ${groups.map(g => { const n = g.items.filter(x => ST.rev[x.id]).length, here = g.items.some(x => x.id === cur);
        return `<details class="rq-grp"${here || groups.length === 1 ? " open" : ""}><summary><span class="rq-gt">${esc(g.t)}</span><span class="rq-gn">${n}/${g.items.length}</span><span class="rq-gbar"><i style="width:${Math.round(100 * n / g.items.length)}%"></i></span></summary>
        <ul>${g.items.map(x => `<li><button type="button" data-ix="${esc(x.id)}" class="${ST.rev[x.id] ? "rv" : ""}${x.id === cur ? " cur" : ""}"><span class="rq-tick">${IC.check}</span><span class="rq-tt">${x.n ? `<i>${esc(x.n)}</i>` : ""}${esc(x.t)}</span><small>${ST.rev[x.id] ? esc(ago(ST.rev[x.id])) : ""}</small></button></li>`).join("")}</ul></details>`; }).join("")}
      <p class="rq-note">Revision marks are kept in this browser on this device.</p>`;
    CUR = null; scrollTop();
    const c = OV.querySelector("button.cur"); if (c) setTimeout(() => c.scrollIntoView({ block: "center" }), 60);
  }
  function markRows() {
    document.querySelectorAll(".rq-home b.rq-hn").forEach(b => { const L = list(); b.textContent = L.length ? `${L.filter(x => ST.rev[x.id]).length} of ${L.length} topics revised` : ""; });
  }

  /* ---------- buttons inside the reader ---------- */
  function mount() {
    if (!A) return;
    const id = A.current();
    if (id && list().length && !topic(id)) return;
    if (id) {
      const m = A.mount && A.mount();
      if (m && m.top && !document.querySelector(".rq-btn")) {
        const r = ST.rev[id];
        m.top.insertAdjacentHTML(m.where || "afterend", `<button type="button" class="rq-btn" style="--rq-a:${esc(A.accent)}">${IC.map}<span>Visual recall</span>${r ? `<small>${IC.check}${esc(ago(r))}</small>` : ""}</button>`);
        document.querySelector(".rq-btn").onclick = () => open(id);
      }
      if (m && m.bottom && !document.querySelector(".rq-end")) {
        m.bottom.insertAdjacentHTML("beforebegin", `<button type="button" class="rq-end" style="--rq-a:${esc(A.accent)}"><span class="rq-ei">${IC.map}</span><span><b>Revise this topic</b><small>Visual recall: map, pictures, must-know, numbers and cards</small></span></button>`);
        document.querySelector(".rq-end").onclick = () => open(id);
      }
    } else if (A.home) {
      const at = A.home();
      if (at && !document.querySelector(".rq-home")) {
        const L = list();
        at.insertAdjacentHTML(A.homeWhere || "afterend", `<button type="button" class="rq-home" style="--rq-a:${esc(A.accent)}"><span class="rq-ei">${IC.map}</span><span><b>Visual recall</b><small>Revise each topic: map, pictures, must-know, numbers and cards</small><b class="rq-hn">${L.length ? `${L.filter(x => ST.rev[x.id]).length} of ${L.length} topics revised` : ""}</b></span><span class="rq-go">›</span></button>`);
        document.querySelector(".rq-home").onclick = () => index();
        if (!L.length) { let n = 0; const t = setInterval(() => { LIST = null; if (list().length || ++n > 30) { clearInterval(t); markRows(); } }, 500); }
      }
    }
  }
  let mt = 0;
  const later = () => { clearTimeout(mt); mt = setTimeout(mount, 40); };

  function init(adapter) {
    if (!adapter || A) return;
    A = adapter; KEY = "recall." + (A.book || "book"); loadST();
    css();
    const main = A.main && A.main();
    if (main) new MutationObserver(later).observe(main, { childList: true, subtree: true });
    addEventListener("hashchange", () => { later(); if (NAVI) { NAVI = false; return; } if (OV && !OV.hidden && !PEND) close(); });
    later();
  }
  window.Recall = { init, open, index, _cur: () => CUR };

  /* ---------- styles ---------- */
  const CSS = `
.rq-open,.rq-open body{overflow:hidden}
.rq{position:fixed;inset:0;z-index:2147483000;display:flex;flex-direction:column;
  --rq-bg:#f5f3ee;--rq-card:#ffffff;--rq-ink:#1c2333;--rq-mut:#5d6677;--rq-line:#dfe2e8;--rq-blank:#d9dde5;--rq-blank2:#c7ccd6;
  --rq-a2:color-mix(in srgb,var(--rq-a) 10%,var(--rq-card));--rq-disp:Georgia,"Iowan Old Style","Times New Roman",serif;
  --h-blue:#2f6db5;--h-teal:#0f8276;--h-amber:#a96600;--h-violet:#7549ad;--h-green:#3b8533;--h-red:#bf3b2f;--h-pink:#ad3b75;--h-slate:#4b5d73;--h-yellow:#a98400;
  background:var(--rq-bg);color:var(--rq-ink);font-size:16px;line-height:1.5;-webkit-text-size-adjust:100%}
.rq[hidden]{display:none}
.rq.rq-dark{--rq-bg:#0f141d;--rq-card:#171e2b;--rq-ink:#e7eaf1;--rq-mut:#a2aabb;--rq-line:#2a3345;--rq-blank:#2f3a4f;--rq-blank2:#3b4760;
  --h-blue:#86b4f0;--h-teal:#63cfc1;--h-amber:#f0b45c;--h-violet:#c3a5f2;--h-green:#8fd283;--h-red:#f28c82;--h-pink:#f193c3;--h-slate:#a9b9cd;--h-yellow:#e9cb5a}
.rq .rq-i,.rq-btn .rq-i,.rq-end .rq-i,.rq-home .rq-i{width:1em;height:1em;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;flex:none}
.rq button{font:inherit;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}
.rq-bar{flex:none;display:flex;align-items:center;gap:8px;padding:calc(env(safe-area-inset-top) + 8px) max(12px,env(safe-area-inset-right)) 8px max(12px,env(safe-area-inset-left));background:var(--rq-a);color:#fff;box-shadow:0 1px 0 rgba(0,0,0,.15)}
.rq-bar .rq-bt{flex:1;font:600 17px/1.2 var(--rq-disp);letter-spacing:.02em}
.rq-bar button{display:inline-flex;align-items:center;gap:6px;border:0;background:rgba(255,255,255,.14);color:#fff;border-radius:999px;height:36px;padding:0 12px;font-size:14px}
.rq-bar .rq-x{width:36px;padding:0;justify-content:center}
.rq-bar button svg{font-size:20px}
.rq-sc{flex:1;overflow:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}
.rq-in{max-width:760px;margin:0 auto;padding:16px max(16px,env(safe-area-inset-right)) calc(40px + env(safe-area-inset-bottom)) max(16px,env(safe-area-inset-left))}
.rq-wait{padding:60px 10px;text-align:center;color:var(--rq-mut)}
.rq-spin{display:inline-block;width:28px;height:28px;border-radius:50%;border:3px solid var(--rq-line);border-top-color:var(--rq-a);animation:rqspin .8s linear infinite}
@keyframes rqspin{to{transform:rotate(360deg)}}
.rq-hd{padding:4px 2px 12px;border-bottom:1px solid var(--rq-line);margin-bottom:12px}
.rq-eb{margin:0 0 4px;font-size:12.5px;letter-spacing:.08em;text-transform:uppercase;color:var(--rq-mut)}
.rq-hd h2{margin:0;font:600 25px/1.18 var(--rq-disp);color:var(--rq-ink)}
.rq-no{display:inline-block;margin-right:8px;color:var(--rq-a);font-weight:700}
.rq.rq-dark .rq-no{color:color-mix(in srgb,var(--rq-a) 45%,#fff)}
.rq-stat{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 0;padding:0}
.rq-stat span{font-size:12.5px;color:var(--rq-mut);background:var(--rq-card);border:1px solid var(--rq-line);border-radius:999px;padding:2px 9px}
.rq-revd{display:flex;align-items:center;gap:6px;margin:10px 0 0;color:var(--h-green);font-size:14px;font-weight:600}
.rq-lede{margin:8px 0 0;color:var(--rq-mut)}
.rq-mode{position:sticky;top:0;z-index:3;display:flex;gap:6px;align-items:center;margin:0 -4px;padding:10px 4px 8px;background:var(--rq-bg)}
.rq-mode button{display:inline-flex;align-items:center;gap:6px;height:38px;border-radius:999px;border:1px solid var(--rq-line);background:var(--rq-card);padding:0 14px;font-size:14.5px;font-weight:600;color:var(--rq-mut)}
.rq-mode button svg{font-size:18px}
.rq-mode button[aria-pressed="true"]{background:var(--rq-a);border-color:var(--rq-a);color:#fff}
.rq-mode .rq-all{margin-left:auto;display:none;font-weight:500}
.rq.test .rq-mode .rq-all{display:inline-flex}
.rq-how{margin:2px 2px 10px;font-size:13.5px;color:var(--rq-mut)}
.rq-jump{display:flex;gap:6px;overflow-x:auto;padding:2px 2px 10px;margin:0 -2px;scrollbar-width:none}
.rq-jump::-webkit-scrollbar{display:none}
.rq-jump a{flex:none;display:inline-flex;align-items:center;gap:6px;text-decoration:none;color:var(--rq-ink);font-size:14px;border:1px solid var(--rq-line);background:var(--rq-card);border-radius:10px;padding:6px 10px}
.rq-jump small{font-size:12px;color:var(--rq-mut)}
.rq-s{margin:18px 0 8px;scroll-margin-top:52px}
.rq-s>h3{display:flex;align-items:center;gap:10px;margin:0 0 10px;font-size:inherit;font-weight:400}
.rq-st b{display:block;font:600 19px/1.2 var(--rq-disp)}
.rq-st small{display:block;font-size:13px;line-height:1.3;color:var(--rq-mut);margin-top:2px}
.rq-si{display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:10px;background:var(--rq-a2);color:var(--rq-a);font-size:20px}
.rq.rq-dark .rq-si{color:color-mix(in srgb,var(--rq-a) 40%,#fff);background:color-mix(in srgb,var(--rq-a) 30%,var(--rq-card))}
.rq-note{font-size:13px;color:var(--rq-mut);margin:8px 2px 0}
.rq-empty{color:var(--rq-mut);padding:20px 4px}
/* topic map */
.rq-map{background:var(--rq-card);border:1px solid var(--rq-line);border-radius:16px;padding:14px 12px 10px}
.rq-root{display:inline-block;max-width:100%;background:var(--rq-a);color:#fff;border-radius:14px;padding:8px 14px;font:600 16px/1.25 var(--rq-disp);box-shadow:0 2px 0 color-mix(in srgb,var(--rq-a) 60%,#000)}
.rq-trunk{margin:0 0 0 14px;padding:4px 0 4px 18px;border-left:3px solid color-mix(in srgb,var(--rq-a) 35%,transparent)}
.rq-pt{position:relative;display:flex;align-items:center;gap:8px;margin:14px 0 6px -18px;padding-left:0;font-size:12.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--rq-a)}
.rq.rq-dark .rq-pt{color:color-mix(in srgb,var(--rq-a) 40%,#fff)}
.rq-pt i{flex:none;width:13px;height:13px;margin-left:-8px;transform:rotate(45deg);background:var(--rq-a);border:2px solid var(--rq-card)}
.rq-br{--h:var(--h-blue);position:relative;margin:10px 0 12px}
.rq-br::before{content:"";position:absolute;left:-18px;top:17px;width:14px;border-top:3px solid color-mix(in srgb,var(--h) 70%,transparent)}
.rq-h-blue{--h:var(--h-blue)}.rq-h-teal{--h:var(--h-teal)}.rq-h-amber{--h:var(--h-amber)}.rq-h-violet{--h:var(--h-violet)}.rq-h-green{--h:var(--h-green)}.rq-h-red{--h:var(--h-red)}.rq-h-pink{--h:var(--h-pink)}.rq-h-slate{--h:var(--h-slate)}
.rq-bh{display:flex;align-items:center;gap:9px;border:0;background:none;padding:0;text-align:left;width:100%}
.rq-bi{flex:none;display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:50%;background:var(--h);color:#fff;font-size:19px;box-shadow:0 0 0 3px color-mix(in srgb,var(--h) 18%,transparent)}
.rq.rq-dark .rq-bi{color:#10151f}
.rq-btx{font-weight:700;font-size:15.5px;line-height:1.25;color:var(--rq-ink)}
.rq-terms{display:flex;flex-wrap:wrap;gap:6px;margin:7px 0 0 43px}
.rq-chip{display:inline-block;font-size:14px;line-height:1.3;padding:4px 10px;border-radius:999px;background:color-mix(in srgb,var(--h) 11%,var(--rq-card));border:1px solid color-mix(in srgb,var(--h) 34%,transparent);color:var(--rq-ink);cursor:pointer}
.rq-more{border:1px dashed color-mix(in srgb,var(--h) 45%,transparent);background:none;border-radius:999px;font-size:13px;padding:3px 10px;color:var(--rq-mut)}
/* blanks for Test me */
.rq.test .rq-k:not(.on){color:transparent!important;background:var(--rq-blank)!important;border-color:var(--rq-blank2)!important;border-radius:6px;text-shadow:none!important;box-shadow:none!important;cursor:pointer;-webkit-text-fill-color:transparent}
.rq.test .rq-k:not(.on) *{color:transparent!important;background:transparent!important;border-color:transparent!important;-webkit-text-fill-color:transparent;text-shadow:none!important}
.rq.test .rq-k:not(.on) img{opacity:0}
.rq.test .rq-chip.rq-k:not(.on){border-radius:999px}
.rq .rq-k.on{outline:2px solid color-mix(in srgb,var(--h-green) 55%,transparent);outline-offset:1px;border-radius:4px}
.rq-mask{fill:var(--rq-blank2);stroke:#fff;stroke-width:.8;display:none;cursor:pointer}
.rq.test .rq-mask{display:inline}
.rq.test .rq-mask.on{display:none}
/* pictures */
.rq-figs{display:grid;gap:12px}
.rq-fig{margin:0;background:var(--rq-card);border:1px solid var(--rq-line);border-radius:14px;padding:10px;overflow:hidden}
.rq-plate{background:#fff;border-radius:8px;padding:6px;display:flex;justify-content:center;color:#1c2333}
.rq-plate>svg,.rq-plate>img{display:block;width:100%;max-width:520px;height:auto}
.rq-plate>svg{overflow:visible}
.rq-fig figcaption{margin:8px 2px 0;font-size:14px;line-height:1.4;color:var(--rq-mut)}
.rq-leg ol{margin:8px 0 0;padding:0 0 0 2px;list-style:none;display:grid;gap:5px;font-size:14px}
.rq-leg li{display:flex;gap:8px;align-items:flex-start}
.rq-leg li b{flex:none;display:inline-flex;align-items:center;justify-content:center;min-width:22px;height:22px;border-radius:50%;background:var(--rq-a);color:#fff;font-size:12px}
.rq-from{margin:6px 2px 0;font-size:12px;color:var(--rq-mut);text-transform:uppercase;letter-spacing:.06em}
/* must-know */
.rq-cat{--c:var(--h-slate);margin:0 0 14px}
.rq-c-red{--c:var(--h-red)}.rq-c-amber{--c:var(--h-amber)}.rq-c-violet{--c:var(--h-violet)}.rq-c-yellow{--c:var(--h-yellow)}.rq-c-slate{--c:var(--h-slate)}.rq-c-blue{--c:var(--h-blue)}.rq-c-green{--c:var(--h-green)}.rq-c-teal{--c:var(--h-teal)}.rq-c-pink{--c:var(--h-pink)}
.rq-cat>h4{display:flex;align-items:center;gap:8px;margin:0 0 8px;font-size:13px;letter-spacing:.07em;text-transform:uppercase;color:var(--c)}
.rq-cat>h4 svg{font-size:18px}
.rq-cat>h4 small{margin-left:auto;font-size:12px;letter-spacing:0;color:var(--rq-mut);background:var(--rq-card);border:1px solid var(--rq-line);border-radius:999px;padding:0 8px}
.rq-mi{position:relative;background:var(--rq-card);border:1px solid var(--rq-line);border-left:5px solid var(--c);border-radius:12px;padding:8px 10px 6px;margin:0 0 8px;overflow:hidden}
.rq-mb{font-size:15px;overflow-x:auto}
.rq-mb>*{margin:0!important;max-width:100%;border:0!important;background:none!important;padding:0!important;box-shadow:none!important;border-radius:0!important}
.rq-mb>li{list-style:none;padding:0}
.rq-src{display:inline-flex;align-items:center;gap:5px;margin:6px 0 0;border:0;background:none;padding:2px 0;font-size:12.5px;color:var(--rq-mut)}
.rq-hide{display:none!important}
.rq-showall{display:block;width:100%;border:1px dashed var(--rq-line);background:none;border-radius:10px;padding:8px;font-size:14px;color:var(--rq-mut)}
/* numbers */
.rq-nums{list-style:none;margin:0;padding:0;display:grid;gap:8px}
.rq-nums li{display:grid;grid-template-columns:minmax(74px,max-content) 1fr;gap:10px;align-items:start;background:var(--rq-card);border:1px solid var(--rq-line);border-radius:12px;padding:9px 10px}
.rq-badge{display:inline-block;max-width:150px;font:700 16px/1.2 var(--rq-disp);color:#fff;background:var(--h-blue);border-radius:10px;padding:6px 9px;text-align:center;word-break:break-word}
.rq.rq-dark .rq-badge{color:#0f141d}
.rq-nt{font-size:14.5px;line-height:1.45}
.rq-nt .rq-kn2{font-weight:700;color:var(--h-blue)}
/* cards */
.rq-deck{background:var(--rq-card);border:1px solid var(--rq-line);border-radius:16px;padding:12px}
.rq-prog{height:6px;border-radius:9px;background:var(--rq-line);overflow:hidden}
.rq-prog i{display:block;height:100%;background:var(--h-green);border-radius:9px;transition:width .3s}
.rq-cn{margin:6px 0 10px;font-size:13px;color:var(--rq-mut)}
.rq-face{min-height:150px;border-radius:14px;border:1px solid color-mix(in srgb,var(--rq-a) 30%,var(--rq-line));background:linear-gradient(180deg,var(--rq-a2),var(--rq-card));padding:14px;cursor:pointer}
.rq-kind{margin:0 0 8px;font-size:12.5px;color:var(--rq-mut);display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.rq-kind>span{font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#fff;background:var(--rq-a);border-radius:6px;padding:2px 7px}
.rq-q{font:600 19px/1.3 var(--rq-disp)}
.rq-tap{margin:18px 0 0;font-size:13px;color:var(--rq-mut)}
.rq-a{margin-top:12px;padding-top:12px;border-top:1px dashed var(--rq-line);font-size:15px}
.rq-a>*:first-child,.rq-la>*:first-child{margin-top:0}
.rq-ar{margin:0 0 6px}
.rq-ah{display:block;font-size:12px;letter-spacing:.05em;text-transform:uppercase;color:var(--rq-mut)}
.rq-cbtns{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}
.rq-cbtns button{flex:1;min-width:96px;display:inline-flex;align-items:center;justify-content:center;gap:6px;height:44px;border-radius:12px;border:1px solid var(--rq-line);background:var(--rq-bg);font-weight:600;font-size:15px}
.rq-cbtns button.ok{background:var(--h-green);border-color:var(--h-green);color:#fff}
.rq.rq-dark .rq-cbtns button.ok{color:#0f141d}
.rq-cbtns button.sk{flex:0 0 auto;min-width:0;padding:0 14px;color:var(--rq-mut);font-weight:500}
.rq-cdone{text-align:center;padding:14px 6px}
.rq-cdone>svg{font-size:34px;color:var(--h-green)}
.rq-cdone b{display:block;font:600 18px/1.3 var(--rq-disp)}
.rq-cdone p{color:var(--rq-mut);margin:6px 0 0;font-size:14px}
.rq-clist{margin-top:12px;border-top:1px solid var(--rq-line);padding-top:8px}
.rq-clist summary{cursor:pointer;font-size:14px;color:var(--rq-mut);padding:4px 0}
.rq-clist ol{margin:8px 0 0;padding-left:22px;display:grid;gap:10px}
.rq-clist li.kn::marker{color:var(--h-green)}
.rq-lq{font-weight:600}
.rq-lq .rq-kind{display:inline-flex;margin:0 6px 0 0;vertical-align:1px}
.rq-la{font-size:14.5px;margin-top:3px}
/* footer */
.rq-ft{margin:24px 0 0;display:grid;gap:10px}
.rq-done,.rq-read{display:flex;align-items:center;justify-content:center;gap:8px;min-height:48px;border-radius:14px;border:1px solid var(--rq-line);background:var(--rq-card);font-size:15.5px;font-weight:600;padding:8px 12px}
.rq-done{background:var(--h-green);border-color:var(--h-green);color:#fff}
.rq.rq-dark .rq-done{color:#0f141d}
.rq-done.on{background:var(--rq-card);color:var(--h-green);border-color:color-mix(in srgb,var(--h-green) 50%,transparent)}
.rq-done svg,.rq-read svg{font-size:20px}
.rq-pn{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.rq-pn button{display:block;text-align:left;border:1px solid var(--rq-line);background:var(--rq-card);border-radius:14px;padding:9px 12px;min-height:64px}
.rq-pn .nx{text-align:right}
.rq-pn small{display:flex;align-items:center;gap:3px;font-size:12px;color:var(--rq-mut);letter-spacing:.04em;text-transform:uppercase}
.rq-pn .nx small{justify-content:flex-end}
.rq-pn b{display:block;font-size:14.5px;line-height:1.3;margin-top:3px;font-weight:600}
.rq-pn .pulse{border-color:var(--rq-a);box-shadow:0 0 0 3px color-mix(in srgb,var(--rq-a) 22%,transparent)}
/* topics index */
.rq-tot{margin-top:12px}
.rq-tot p{margin:6px 0 0;font-size:14px;color:var(--rq-mut)}
.rq-cont{display:flex;align-items:center;gap:12px;width:100%;margin:14px 0 0;padding:10px 12px;border-radius:14px;border:1px solid color-mix(in srgb,var(--rq-a) 40%,var(--rq-line));background:var(--rq-a2);text-align:left}
.rq-cont small{display:block;font-size:12.5px;color:var(--rq-mut)}
.rq-cont b{display:block;font-size:15.5px;line-height:1.3}
.rq-cont .rq-ei{width:36px;height:36px;border-radius:10px;font-size:20px}
.rq-grp{background:var(--rq-card);border:1px solid var(--rq-line);border-radius:14px;margin:0 0 10px;overflow:hidden}
.rq-grp summary{display:grid;grid-template-columns:1fr auto;gap:4px 10px;align-items:center;padding:11px 12px;cursor:pointer;list-style:none}
.rq-grp summary::-webkit-details-marker{display:none}
.rq-gt{font-weight:700;font-size:15px}
.rq-gn{font-size:13px;color:var(--rq-mut)}
.rq-gbar{grid-column:1/-1;height:4px;border-radius:4px;background:var(--rq-line);overflow:hidden}
.rq-gbar i{display:block;height:100%;background:var(--h-green)}
.rq-grp ul{list-style:none;margin:0;padding:0 0 6px;border-top:1px solid var(--rq-line)}
.rq-grp li button{display:flex;align-items:center;gap:10px;width:100%;text-align:left;border:0;background:none;padding:9px 12px;font-size:15px;line-height:1.3}
.rq-grp li+li button{border-top:1px solid color-mix(in srgb,var(--rq-line) 60%,transparent)}
.rq-grp li button.cur{background:var(--rq-a2)}
.rq-tick{flex:none;display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:50%;border:1.5px solid var(--rq-line);color:transparent;font-size:14px}
.rq-grp button.rv .rq-tick{background:var(--h-green);border-color:var(--h-green);color:#fff}
.rq-tt{flex:1}
.rq-tt i{font-style:normal;color:var(--rq-mut);margin-right:6px;font-size:13px}
.rq-grp li small{font-size:12px;color:var(--rq-mut);white-space:nowrap}
/* inside the books */
.rq-btn{display:inline-flex;align-items:center;gap:7px;margin:10px 0 2px;height:38px;padding:0 14px 0 11px;border-radius:999px;border:1px solid color-mix(in srgb,var(--rq-a) 55%,transparent);background:color-mix(in srgb,var(--rq-a) 9%,transparent);color:inherit;font:600 14.5px/1 inherit;font-family:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}
.rq-btn .rq-i,.rq-end .rq-i,.rq-home .rq-i{width:19px;height:19px}
.rq-btn small{display:inline-flex;align-items:center;gap:3px;font-weight:500;font-size:12px;opacity:.75}
.rq-btn small .rq-i{width:13px;height:13px}
.rq-end,.rq-home{display:flex;align-items:center;gap:12px;width:100%;box-sizing:border-box;margin:18px 0;padding:12px 14px;border-radius:14px;border:1px solid color-mix(in srgb,var(--rq-a) 45%,transparent);background:color-mix(in srgb,var(--rq-a) 8%,transparent);color:inherit;text-align:left;font-family:inherit;font-size:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}
.rq-ei{flex:none;display:inline-flex;align-items:center;justify-content:center;width:40px;height:40px;border-radius:12px;background:var(--rq-a);color:#fff}
.rq-ei .rq-i{width:22px;height:22px}
.rq-end b,.rq-home b{display:block;font-size:16px}
.rq-end small,.rq-home small{display:block;font-size:13px;opacity:.75;margin-top:2px;line-height:1.35}
.rq-home .rq-hn{font-size:12.5px;font-weight:600;margin-top:4px;opacity:.85}
.rq-home .rq-go{margin-left:auto;font-size:22px;opacity:.6}
.rq-flash{animation:rqflash 1.8s ease-out}
@keyframes rqflash{0%,30%{background:rgba(255,214,64,.55);box-shadow:0 0 0 4px rgba(255,214,64,.55)}100%{background:transparent;box-shadow:0 0 0 0 transparent}}
@media (prefers-reduced-motion:reduce){.rq-flash{animation:none;outline:3px solid rgba(255,190,0,.8)}.rq-prog i{transition:none}}
`;
})();

(function () { try { if (window.RECALL_ADAPTER && window.Recall) window.Recall.init(window.RECALL_ADAPTER); } catch (e) {} })();
