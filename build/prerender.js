#!/usr/bin/env node
/* ==========================================================================
   PRERENDER — writes static HTML for every product and category URL

     node build/prerender.js          (npm run prerender)

   Why: product.html and category.html are single templates that build each
   page in the browser from assets/products.js. A crawler that does not run
   JavaScript (Merchant Center's, Bing's, most AI crawlers, and Google until its
   render queue gets to the page) saw one identical shell — "Product | Texas
   Truck Parts", no H1, no price, no structured data — on all 553 URLs.

   How: it does NOT reimplement the pages. It runs the pages' own scripts
   (assets/product-page.js, category.html's inline script) in a Node sandbox
   against a small stub DOM that records what they write — document.title, head
   meta, canonical, JSON-LD, and the innerHTML/textContent of elements by id —
   and splices that into the template. The browser then runs the same scripts
   over the result, so the two can never drift apart. That is why those scripts
   upsert head elements and key their JSON-LD blocks: here they find nothing and
   create; on a prerendered page they find the static copy and replace it.

   Output (committed, like assets/products.js — build/ is in .vercelignore, so
   Vercel serves these files rather than running this):
     product/<slug>/index.html            one per product
     product-category/<slug>/index.html   one per category
     shop/index.html
   Vercel serves a real file ahead of a rewrite, so these take over from the
   product.html / category.html rewrites. A slug with no file (a product added
   since the last run, or a removed one) still falls through to the rewrite and
   is handled in the browser exactly as before.

   Re-run after every catalogue change (npm run data). It deletes and rewrites
   the three output folders, so a removed product's page goes with it.
   ========================================================================== */
"use strict";

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const OUT_DIRS = ["product", "product-category", "shop"];

/* ---------------- stub DOM ----------------
   Only as much of the DOM as the page scripts touch. Anything they read that
   is not modelled comes back empty, which is the state a first-time visitor
   with no saved truck and an empty cart sees — the right state to prerender. */

const VOID = new Set(["meta", "link"]);
let page;   /* per-page recorder, reset by newPage() */

class El {
  constructor(tag, id) {
    this.tagName = String(tag || "div").toUpperCase();
    this.attrs = {};
    if (id) this.attrs.id = id;
    this._html = null;
    this.dataset = {};
    this.style = {};
    this.classList = { add() {}, remove() {}, toggle() {}, contains() { return false; } };
    this.hidden = false;
    this.value = "";
    this.checked = false;
    this.disabled = false;
  }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  removeAttribute(k) { delete this.attrs[k]; }
  get id() { return this.attrs.id || ""; }
  get type() { return this.attrs.type || ""; }
  set type(v) { this.attrs.type = v; }
  get content() { return this.attrs.content || ""; }
  set innerHTML(v) { this._html = String(v); this._mark(); }
  get innerHTML() { return this._html || ""; }
  set textContent(v) { this._text = String(v); this._html = esc(String(v)); this._mark(); }
  get textContent() { return this._text != null ? this._text : (this._html || "").replace(/<[^>]+>/g, ""); }
  insertAdjacentHTML(pos, html) { this._html = (this._html || "") + html; this._mark(); }
  _mark() { if (this.id && page.order.indexOf(this.id) === -1) page.order.push(this.id); }
  addEventListener() {}
  removeEventListener() {}
  dispatchEvent() { return true; }
  appendChild(c) { return c; }
  replaceWith(n) { page.replace(this, n); }
  querySelector() { return null; }
  querySelectorAll() { return []; }
  closest() { return null; }
  focus() {}
  scrollIntoView() {}
  getBoundingClientRect() { return { top: 0, left: 0, width: 0, height: 0 }; }
}

function esc(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/* Head elements the template already has, keyed the way the scripts look them up. */
function headKey(el) {
  const a = el.attrs;
  if (el.tagName === "LINK" && a.rel === "canonical") return "canonical";
  if (el.tagName === "META" && a.name) return "name=" + a.name;
  if (el.tagName === "META" && a.property) return "property=" + a.property;
  if (el.tagName === "SCRIPT" && a["data-ld"]) return "ld=" + a["data-ld"];
  return null;
}

class HeadList {
  constructor() { this.items = []; }
  add(el) { if (this.items.indexOf(el) === -1) this.items.push(el); }
  swap(a, b) { const i = this.items.indexOf(a); if (i > -1) this.items[i] = b; else this.add(b); }
  get(k) {
    for (let i = this.items.length - 1; i >= 0; i--) if (headKey(this.items[i]) === k) return this.items[i];
    return null;
  }
}

function selectorKey(sel) {
  let m;
  if (/^link\[rel=["']?canonical["']?\]$/.test(sel)) return "canonical";
  if ((m = /^meta\[name=["']?([\w:-]+)["']?\]$/.exec(sel))) return "name=" + m[1];
  if ((m = /^meta\[property=["']?([\w:-]+)["']?\]$/.exec(sel))) return "property=" + m[1];
  if ((m = /data-ld=["']?(\w+)["']?\]$/.exec(sel))) return "ld=" + m[1];
  return null;
}

function newPage(template, pathname, opts) {
  const head = new HeadList();
  /* seed with the template's own head metas so reads (category.html reads the
     default description) and updates both land on the same object */
  const tagRe = /<(meta|link)\b([^>]*)>/gi;
  let m;
  const headEnd = template.indexOf("</head>");
  while ((m = tagRe.exec(template)) && m.index < headEnd) {
    const el = new El(m[1]);
    m[2].replace(/([\w:-]+)="([^"]*)"/g, (x, k, v) => { el.attrs[k] = v; return x; });
    const k = headKey(el);
    if (k) head.add(el);
  }

  const ids = new Map();
  page = {
    order: [],
    ids,
    head,
    title: null,
    replace(oldEl, newEl) { head.swap(oldEl, newEl); },
  };

  const document = {
    readyState: "loading",   /* keeps site.js chrome() and cart.js boot from running */
    head: {
      appendChild(el) { head.add(el); return el; },
    },
    body: new El("body"),
    documentElement: new El("html"),
    set title(v) { page.title = String(v); },
    get title() { return page.title || ""; },
    getElementById(id) {
      if (!ids.has(id)) ids.set(id, new El("div", id));
      return ids.get(id);
    },
    querySelector(sel) {
      const k = selectorKey(sel);
      if (k) return head.get(k) || null;
      if (sel === "#galMain img.shot") return new El("img");
      return null;
    },
    querySelectorAll() { return []; },
    createElement(tag) { return new El(tag); },
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent() { return true; },
  };

  const store = {};
  return {
    document,
    location: {
      pathname, search: "", hash: "", href: SITE + pathname, origin: SITE,
      replace() { page.redirected = true; }, assign() {}, reload() {},
    },
    localStorage: {
      getItem(k) { return k in store ? store[k] : null; },
      setItem(k, v) { store[k] = String(v); },
      removeItem(k) { delete store[k]; },
    },
    /* category.html paints its grid in idle-time batches; run them inline so the
       whole category lands in the HTML (every product link, as in the browser).
       /shop/ stops at the first batch of 48 — 540 cards is ~450 KB of markup,
       and every product is already linked from its category page and the sitemap. */
    requestIdleCallback: opts.allBatches ? (fn) => fn() : () => 0,
  };
}

/* ---------------- sandbox ---------------- */

let SITE = "";
const sandbox = {
  console, URLSearchParams, JSON, Math, Date, Number, String, Array, Object, RegExp, Error,
  encodeURIComponent, decodeURIComponent, parseInt, parseFloat, isNaN,
  setTimeout() { return 0; }, clearTimeout() {}, setInterval() { return 0; }, clearInterval() {},
  requestAnimationFrame() { return 0; },
  IntersectionObserver: class { observe() {} unobserve() {} disconnect() {} },
  MutationObserver: class { observe() {} disconnect() {} },
  CustomEvent: class { constructor(t) { this.type = t; } },
  Event: class { constructor(t) { this.type = t; } },
  matchMedia() { return { matches: false, addEventListener() {}, addListener() {} }; },
  navigator: { userAgent: "prerender", clipboard: null },
  history: { replaceState() {}, pushState() {} },
  scrollTo() {},
  addEventListener() {},
};
sandbox.window = sandbox;
sandbox.self = sandbox;
vm.createContext(sandbox);

function useEnv(env) {
  sandbox.document = env.document;
  sandbox.location = env.location;
  sandbox.localStorage = env.localStorage;
  sandbox.requestIdleCallback = env.requestIdleCallback;
}

/* Libraries load once; their functions read `document`/`location` at call time,
   so swapping those per page is enough. */
useEnv(newPage("<head></head>", "/", {}));
for (const f of ["assets/config.js", "assets/products.js", "assets/site.js", "assets/cart.js"]) {
  vm.runInContext(read(f), sandbox, { filename: f });
}
const TTP = sandbox.TTP;
SITE = TTP.origin();

/* ---------------- splice recorder output into the template ---------------- */

const HEAD_DROP = [
  /\s*<title>[\s\S]*?<\/title>/i,
  /\s*<meta name="description"[^>]*>/i,
  /\s*<meta name="robots"[^>]*>/i,
  /\s*<meta property="og:(title|description|image|url)"[^>]*>/gi,
  /\s*<link rel="canonical"[^>]*>/i,
  /* the templates explain why they have no static canonical — true of the
     template, false of a prerendered page */
  /\s*<!-- No static canonical[\s\S]*?-->/i,
  /\s*<!-- Canonical\/robots\/OG are rewritten[\s\S]*?-->/i,
];

function attrs(el) {
  return Object.keys(el.attrs).map((k) => " " + k + '="' + esc(el.attrs[k]) + '"').join("");
}

function renderHead(rec) {
  const get = (k) => rec.head.get(k);
  const out = ["<title>" + esc(rec.title || "") + "</title>"];
  for (const k of ["name=description", "name=robots", "canonical",
                   "property=og:title", "property=og:description", "property=og:url", "property=og:image"]) {
    const el = get(k);
    if (!el) continue;
    out.push("<" + el.tagName.toLowerCase() + attrs(el) + (VOID.has(el.tagName.toLowerCase()) ? " />" : ">"));
  }
  return out.join("\n");
}

function renderLd(rec) {
  const blocks = [];
  for (const el of rec.head.items) {
    const k = headKey(el);
    if (!k || !k.startsWith("ld=")) continue;
    /* "</script" inside a description would end the block early */
    const json = (el._text != null ? el._text : el.innerHTML).replace(/</g, "\\u003c");
    blocks.push('<script type="application/ld+json" data-ld="' + esc(el.attrs["data-ld"]) + '">' + json + "</script>");
  }
  return blocks.join("\n");
}

/* Fill each recorded element in the order the script wrote it, searching the
   page as it stands — so #rel, which only exists inside the HTML just written
   into #pdp, is found after #pdp is filled. Only empty or text-only elements
   are filled; one whose template content has markup is left for the browser. */
function fillBody(html, rec) {
  let skipped = 0;
  for (const id of rec.order) {
    const el = rec.ids.get(id);
    if (!el) continue;
    const re = new RegExp('(<(\\w+)\\b[^>]*\\bid="' + id + '"[^>]*>)([^<]*)(</\\2>)');
    const m = re.exec(html);
    if (!m) { skipped++; continue; }
    html = html.slice(0, m.index) + m[1] + el.innerHTML + m[4] + html.slice(m.index + m[0].length);
  }
  return { html, skipped };
}

function build(template, rec, sourceName) {
  let html = template;
  const t = html.indexOf("<title>");
  for (const re of HEAD_DROP) html = html.replace(re, "");
  /* generated head goes where <title> was, ahead of the stylesheets */
  const at = html.lastIndexOf("\n", Math.min(t, html.length));
  html = html.slice(0, at) + "\n" + renderHead(rec) + html.slice(at);
  html = html.replace("</head>", renderLd(rec) + "\n</head>");
  html = html.replace(/<!DOCTYPE html>/i,
    "<!DOCTYPE html>\n<!-- GENERATED by build/prerender.js from " + sourceName +
    " — do not edit; re-run npm run prerender -->");
  return fillBody(html, rec);
}

function write(rel, html) {
  const file = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
}

/* ---------------- run ---------------- */

for (const d of OUT_DIRS) fs.rmSync(path.join(ROOT, d), { recursive: true, force: true });

const productTpl = read("product.html").replace(/\r\n/g, "\n");
const productJs = read("assets/product-page.js");
const categoryTpl = read("category.html").replace(/\r\n/g, "\n");
const catScript = (() => {
  const m = /<script>\n?([\s\S]*?)<\/script>\s*<\/body>/.exec(categoryTpl);
  if (!m) throw new Error("category.html: inline page script not found");
  return m[1];
})();

let bytes = 0, skippedTotal = 0;
const problems = [];

function run(tpl, script, scriptName, sourceName, pathname, outRel, opts) {
  useEnv(newPage(tpl, pathname, opts || {}));
  try {
    vm.runInContext(script, sandbox, { filename: scriptName });
  } catch (e) {
    problems.push(pathname + ": " + e.message);
    return;
  }
  if (page.redirected) { problems.push(pathname + ": page redirected (unknown slug?)"); return; }
  if (!page.head.get("canonical")) { problems.push(pathname + ": no canonical written"); return; }
  const { html, skipped } = build(tpl, page, sourceName);
  skippedTotal += skipped;
  write(outRel, html);
  bytes += Buffer.byteLength(html);
}

for (const p of TTP.products) {
  run(productTpl, productJs, "assets/product-page.js", "product.html",
      TTP.productPath(p), path.join("product", p.slug, "index.html"));
}
for (const c of TTP.categories) {
  run(categoryTpl, catScript, "category.html", "category.html",
      TTP.categoryPath(c.slug), path.join("product-category", c.slug, "index.html"), { allBatches: true });
}
run(categoryTpl, catScript, "category.html", "category.html",
    TTP.categoryPath(), path.join("shop", "index.html"), { allBatches: false });

const pages = TTP.products.length + TTP.categories.length + 1;
console.log("prerendered " + (pages - problems.length) + "/" + pages + " pages, " +
            (bytes / 1048576).toFixed(1) + " MB" +
            (skippedTotal ? " (" + skippedTotal + " dynamic elements left to the browser)" : ""));
if (problems.length) {
  console.error(problems.join("\n"));
  process.exitCode = 1;
}
