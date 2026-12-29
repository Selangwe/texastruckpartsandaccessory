/* ==========================================================================
   TEXAS TRUCK PARTS — V2 shared behaviour
   Depends on assets/products.js (window.TTP)
   ========================================================================== */
(function () {
  "use strict";

  /* Facebook listings mostly sell on "message for pricing", so price can legitimately
     be null. That is not a zero — showing "$0" on a $1,200 bumper would be worse than
     showing no number at all. */
  var money = function (n) {
    if (n === null || n === undefined || n === "") return "Call for price";
    return "$" + Number(n).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 });
  };
  TTP.money = money;
  TTP.hasPrice = function (p) { return p.price !== null && p.price !== undefined && p.price !== 0; };

  /* Availability is a published field again. It reads as in stock unless the catalogue
     says otherwise, so a record from an older build that predates the flag still shows
     as buyable rather than silently going dark across the whole grid. */
  TTP.inStock = function (p) { return p.inStock !== false; };

  /* ---------- blueprint part schematics, one per category ----------
     Stand-ins until the photo shoot (plan §10: photo library is a launch risk).
     Swapping these for <img> is a one-line change in card()/gallery. */
  var ART = {
    "front-bumper": '<path d="M6 50h188M14 50c0-14 7-21 20-21h132c13 0 20 7 20 21"/><path d="M6 50v18h188V50"/><rect x="44" y="36" width="26" height="11"/><rect x="130" y="36" width="26" height="11"/><circle cx="100" cy="42" r="5"/><path d="M28 68v8M172 68v8" stroke-dasharray="4 4"/>',
    "rear-bumper": '<path d="M8 46h184"/><path d="M16 46c0-12 6-18 18-18h132c12 0 18 6 18 18v22H16z"/><rect x="52" y="54" width="24" height="9"/><rect x="124" y="54" width="24" height="9"/><path d="M86 28v18M114 28v18" stroke-dasharray="4 4"/>',
    "truck-bed": '<path d="M12 22h176v50H12z"/><path d="M12 38h176" stroke-dasharray="6 5"/><path d="M46 22v50M100 22v50M154 22v50"/><path d="M28 72v8M172 72v8"/>',
    tailgate: '<path d="M18 28h164v42H18z"/><path d="M18 44h164" stroke-dasharray="6 5"/><rect x="84" y="50" width="32" height="10"/><path d="M34 70v8M166 70v8"/><circle cx="150" cy="37" r="4"/>',
    "tail-lights": '<path d="M54 16h84l16 30-16 30H54L38 46z"/><path d="M68 30h58M68 46h58M68 62h58"/>',
    "accessories-hardware": '<circle cx="58" cy="46" r="15"/><path d="M58 31v-8M58 61v8M43 46h-8M73 46h8"/><path d="M108 32h58v28h-58z" stroke-dasharray="5 4"/><path d="M118 60v10M156 60v10"/>',
    "front-replacement-bumpers": '<path d="M10 54h180"/><path d="M22 54V26a8 8 0 0 1 8-8h140a8 8 0 0 1 8 8v28"/><path d="M62 18v36M100 18v36M138 18v36"/><path d="M10 54v16h180V54"/>',
    "rear-replacement-bumpers": '<path d="M12 40h176v30H12z"/><rect x="86" y="52" width="28" height="12"/><path d="M40 70v8M160 70v8"/><path d="M12 40l14-14h148l14 14"/>',
    "grill-guards": '<path d="M40 72V26a10 10 0 0 1 10-10h100a10 10 0 0 1 10 10v46"/><path d="M70 16v56M100 16v56M130 16v56M40 44h120"/>',
    "wheels-tires": '<circle cx="100" cy="44" r="34"/><circle cx="100" cy="44" r="22" stroke-dasharray="5 5"/><circle cx="100" cy="44" r="7"/><path d="M100 22v8M100 58v8M78 44h8M114 44h8M86 30l6 6M108 52l6 6M114 30l-6 6M92 52l-6 6"/>',
    /* Facebook-only aisles */
    "tool-boxes": '<path d="M22 34h156v40H22z"/><path d="M22 46h156" stroke-dasharray="6 5"/><path d="M72 34V22h56v12"/><rect x="88" y="52" width="24" height="10"/><circle cx="100" cy="57" r="2.5"/><path d="M40 74v6M160 74v6"/>',
    "running-boards": '<path d="M14 46h172v16H14z"/><path d="M30 46V34M78 46V34M126 46V34M170 46V34"/><path d="M34 62v10M166 62v10"/><path d="M14 54h172" stroke-dasharray="5 4"/>',
    "truck-racks": '<path d="M28 74V24h144v50"/><path d="M28 34h144M28 48h144"/><path d="M76 24v50M124 24v50"/><path d="M18 74h164"/>'
  };
  TTP.art = function (cat) {
    return '<svg class="part" viewBox="0 0 200 84" aria-hidden="true">' + (ART[cat] || ART["accessories-hardware"]) + "</svg>";
  };

  var esc = function (s) {
    return String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;")
      .replace(/</g, "&lt;").replace(/>/g, "&gt;");
  };
  TTP.esc = esc;

  /* Real photo when we have one, blueprint schematic when we don't.

     Only the WIDTH of each derivative is fixed by the resize pipeline (thumb 300w,
     main 768w); heights vary because the source photos are a mix of 4:3, square and
     portrait. So width is declared and height is not — the box is reserved by the
     container's `aspect-ratio` in site.css, and declaring a made-up height here
     would just be a wrong number the CSS overrides anyway.

     Both derivatives are offered via srcset so a card on a retina phone can pull the
     768w file without every card paying for it. */
  var WIDTHS = { thumb: 300, main: 768 };

  /* opts: {loading, fetchpriority, sizes, alt} */
  TTP.shot = function (p, kind, index, opts) {
    var i = index || 0;
    var img = p.images && p.images[i];
    if (!img) return TTP.art(p.cat);

    opts = typeof opts === "string" ? { loading: opts } : (opts || {});
    kind = kind || "thumb";

    var src = TTP.asset(img[kind] || img.main || img.thumb);
    /* Facebook photos are one file at an assorted size, and the generator measures
       and records w/h for them. Store photos come from a fixed resize pipeline, so
       only their width is known. Prefer measured values when we have them. */
    var w = img.w || WIDTHS[kind] || WIDTHS.thumb;
    var h = img.h || null;

    /* Every shot of the same part otherwise repeats one identical alt string N
       times. Numbering them describes what each image actually shows. */
    var alt = opts.alt || (i === 0 ? p.name : p.name + " — view " + (i + 1) + " of " + p.images.length);

    /* Only offer a srcset when the two derivatives are genuinely different files —
       a Facebook product has one photo stored as both main and thumb, and listing
       the same URL at two widths would tell the browser a lie. */
    var srcset = [];
    if (img.thumb && img.main && img.thumb !== img.main) {
      srcset.push(esc(TTP.asset(img.thumb)) + " 300w", esc(TTP.asset(img.main)) + " 768w");
    }

    return '<img class="shot" src="' + esc(src) + '"' +
      (srcset.length > 1 ? ' srcset="' + srcset.join(", ") + '"' +
        ' sizes="' + esc(opts.sizes || (kind === "main" ? "(max-width:900px) 100vw, 620px" : "(max-width:640px) 50vw, 300px")) + '"' : "") +
      ' alt="' + esc(alt) + '"' +
      ' loading="' + (opts.loading || "lazy") + '" decoding="async"' +
      (opts.fetchpriority ? ' fetchpriority="' + opts.fetchpriority + '"' : "") +
      ' width="' + w + '"' + (h ? ' height="' + h + '"' : "") + ">";
  };

  /* ---------- fitment helpers ---------- */
  TTP.fitLine = function (p) {
    var yr = p.yearFrom ? p.yearFrom + "–" + p.yearTo : "";
    var mk = p.makes.join(" / ");
    var md = p.models.length ? p.models.join(", ") : "";
    return [yr, mk, md].filter(Boolean).join(" · ");
  };
  /* The store's own SKU when it has one; a derived code only as a fallback. */
  TTP.sku = function (p) {
    if (p.sku) return p.sku;
    var pre = (p.cat || "xx").split("-").map(function (s) { return s[0]; }).join("").toUpperCase();
    return "TTP-" + pre + "-" + p.id;
  };
  TTP.fits = function (p, v) {
    if (!v || !v.year) return true;
    var y = +v.year;
    if (p.yearFrom && (y < p.yearFrom || y > p.yearTo)) return false;
    /* No make recorded means universal fit, not wrong fit. Tool boxes, racks and
       steps are sold by bed width and cab configuration rather than by make (see
       WOO-MAPPING §12), so testing them against a make would have the cart telling
       a customer their tool box does not fit — the one answer that is never true. */
    if (v.make && p.makes.length && p.makes.indexOf(v.make) === -1) return false;
    if (v.model && v.model !== "All models" && p.models.length && p.models.indexOf(v.model) === -1) return false;
    return true;
  };

  /* ---------- search titles & descriptions ----------
     Catalogue names run 55–100 characters ("2019-2025 Ram 2500 3500 Factory Front
     Bumper OEM Granite Crystal w/ Sensor Holes") and were used as the <title> with
     the brand bolted on, so 534 of 540 were cut off mid-word in results. These build
     a title of at most 60 characters and a description of at most 155 from the same
     name, keeping what a buyer types (years, make, model, part, finish, part number)
     and dropping what they don't ("Factory", "Genuine", a second "OEM").

     Used by product.html at runtime and by build/prerender.js, so the raw HTML and
     the rendered page always carry the same title. The H1 keeps the full name. */
  var TITLE_MAX = 60, DESC_MAX = 155, BRAND = " | Texas Truck Parts";

  /* A manufacturer part number (FSC19HBL1, TFR3415C, RUPU) is a high-intent search
     term for branded steel. Store codes (TTP-FB-0029) and eBay item numbers
     (287372444000) are not, so they never go in a title. */
  function partNumber(p) {
    if (!p.brand || !p.sku || /^TTP-/i.test(p.sku)) return "";
    return /^[A-Z][A-Z0-9]{3,14}$/.test(p.sku) && /[A-Z]{2}/.test(p.sku) ? p.sku : "";
  }

  function squash(s) {
    s = " " + s + " ";
    s = s.replace(/\b(\d{4})\s*-\s*\d{2}(\d{2})\b/g, "$1–$2");          /* 2019-2025 → 2019–25 */
    s = s.replace(/,?\s*Fits Select\s+/i, " for ");
    s = s.replace(/\bChevrolet\b/g, "Chevy").replace(/\bDodge,\s*(?=Ram)/g, "");
    s = s.replace(/\bwith\b/gi, "w/").replace(/\bW\/\s*/g, "w/ ");
    s = s.replace(/\b(Factory|Genuine|Take[\s-]?Offs?|Takeoff)\b/gi, " ");
    s = s.replace(/\s[—–]\s/g, " ");
    /* "2500 HD, 3500 HD" → "2500/3500 HD" */
    s = s.replace(/\b(\d{4}) ?HD((?:,?\s*\d{4} ?HD)+)/g, function (m, a, rest) {
      return a + "/" + rest.match(/\d{4}/g).join("/") + " HD";
    });
    /* "F250 F350 F450", "F-250, F-350" → "F250/350/450"; "2500 3500" → "2500/3500" */
    s = s.replace(/\b(F-?)?(\d{3,4})((?:,?\s+(?:F-?)?\d{3,4}\b)+)/g, function (m, f, first, rest) {
      return (f || "") + first + "/" + rest.match(/\d{3,4}/g).join("/");
    });
    var seen = false;
    s = s.replace(/\bOEM\b/g, function () { if (seen) return " "; seen = true; return "OEM"; });
    return s.replace(/\s+,/g, ",").replace(/\s{2,}/g, " ").replace(/^[\s,]+|[\s,]+$/g, "");
  }

  /* Shorten to max: drop low-value words first, then cut at a word boundary. A cut
     inside a noun phrase ("Front Bumper Fog") reads as broken, so a dangling
     modifier left at the end goes too. */
  var OPTIONAL = [/\bSuper Duty\b/, /\bSeries\b/, /\bReplacement\b/, /\bOEM\b/];
  var DANGLE = /\s+(for|w\/|and|&|Fog|Tail|Head|Front|Rear|Driver|Passenger|Short|Long|Running|Grille|Step|Camera|Sensor|Dually|LH|RH)$/i;
  function fitTo(s, max) {
    for (var i = 0; i < OPTIONAL.length && s.length > max; i++) {
      s = s.replace(OPTIONAL[i], " ").replace(/\s{2,}/g, " ").trim();
    }
    if (s.length <= max) return s;
    s = s.slice(0, max + 1).replace(/\s+\S*$/, "");
    for (var k = 0; k < 3 && DANGLE.test(s); k++) s = s.replace(DANGLE, "");
    return s.replace(/[\s,–\-\/(&]+$/, "");
  }

  /* The name, cleaned: part number and "— Scratch/Dent" tails removed, a trailing
     "(2019-2024)" moved to the front where the OEM listings already keep years. */
  TTP.seoName = function (p) {
    var n = String(p.name || "").replace(/#\s*[A-Z0-9-]+/g, " ")
      .replace(/\s*[—–-]+\s*Scratch\s*(\/|&|and)\s*Dent\s*$/i, "");
    var yr = /\(\s*(\d{4}\s*-\s*\d{4})\s*\)/.exec(n);
    if (yr) n = yr[1] + " " + n.replace(yr[0], " ");
    n = squash(n);
    if (p.brand && n.toLowerCase().indexOf(p.brand.toLowerCase()) > 0) {
      /* "2010-2018 Ram 2500 3500 Ranch Hand Midnight…" — lead with the brand
         unless the name leads with years, which is how buyers scan OEM listings. */
      if (!/^\d{4}/.test(n)) n = p.brand + " " + n.replace(new RegExp("\\s*" + p.brand + "\\s*", "i"), " ").trim();
    }
    return n.replace(/\s{2,}/g, " ").trim();
  };

  TTP.productTitle = function (p) {
    var n = TTP.seoName(p), pn = partNumber(p), tail = pn ? " " + pn : "";
    if ((n + tail + BRAND).length <= TITLE_MAX) return n + tail + BRAND;
    return fitTo(n, TITLE_MAX - tail.length) + tail;
  };

  /* "Genuine OEM take-off 2019–25 Ram 2500/3500 Front Bumper Granite Crystal w/ Sensor
     Holes. In stock at $949. Free shipping to the lower 48 or pickup in Sugar Land,
     TX." — condition, the part, the price, the offer. Clauses drop from the end, and
     the name shortens last, until it fits. */
  TTP.productDesc = function (p) {
    var lead = p.condition === "OEM Take-Off" ? "Genuine OEM take-off "
      : (/scratch|dent/i.test(p.condition || "") ? "New scratch-and-dent " : "New ");
    var n = TTP.seoName(p), pn = partNumber(p);
    /* the lead already says OEM; once is enough */
    if (/OEM/.test(lead)) n = n.replace(/\s*\bOEM\b/g, "").trim();
    if (pn) n += " (" + pn + ")";
    var price = !TTP.hasPrice(p) ? "Call for price."
      : (TTP.inStock(p) ? "In stock at " + money(p.price) + "."
                        : money(p.price) + ", sold out. Call for another.");
    var tails = [" Free shipping to the lower 48 or pickup in Sugar Land, TX.",
                 " Free shipping to the lower 48.", ""];
    for (var i = 0; i < tails.length; i++) {
      var d = lead + n + ". " + price + tails[i];
      if (d.length <= DESC_MAX) return d;
    }
    return lead + fitTo(n, DESC_MAX - lead.length - price.length - 2) + ". " + price;
  };

  /* Category <title>: name the makes actually in the category, not a fixed
     "Ford, Chevy, GMC & Ram" that tool boxes and racks don't carry. */
  var MAKE_SHORT = { Chevrolet: "Chevy" };
  TTP.categoryTitle = function (cat) {
    var counts = {};
    TTP.products.forEach(function (p) {
      if (p.cat === cat.slug) p.makes.forEach(function (m) { counts[m] = (counts[m] || 0) + 1; });
    });
    var makes = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; })
      .map(function (m) { return MAKE_SHORT[m] || m; });
    var list = function (ms) {
      return ms.length < 2 ? ms.join("") : ms.slice(0, -1).join(", ") + " & " + ms[ms.length - 1];
    };
    /* Every make, or the top ones "& More" — never a partial list that reads as
       complete ("for Ford" on a category that also carries Chevy and Ram). */
    var tries = [list(makes)];
    for (var k = Math.min(makes.length - 1, 3); k >= 1; k--) tries.push(makes.slice(0, k).join(", ") + " & More");
    for (var i = 0; i < tries.length; i++) {
      if (!makes.length) break;
      var t = cat.name + " for " + tries[i] + BRAND;
      if (t.length <= TITLE_MAX) return t;
    }
    return fitTo(cat.name, TITLE_MAX - BRAND.length) + BRAND;
  };

  /* ---------- product card ---------- */
  TTP.card = function (p) {
    var b = [];
    if (p.condition === "OEM Take-Off") b.push('<span class="badge oem">OEM Take-Off</span>');
    else if (p.condition === "New — Scratch & Dent") b.push('<span class="badge dent">Scratch &amp; Dent</span>');
    else b.push('<span class="badge new">New</span>');
    if (p.savePct >= 5) b.push('<span class="badge save">Save ' + money(p.save) + "</span>");
    if (p.side) b.push('<span class="badge">' + p.side + "</span>");

    return '<article class="card' + (TTP.inStock(p) ? "" : " sold") + '">' +
      '<div class="thumb">' +
        '<div class="badges">' + b.join("") + "</div>" +
        /* No unit count either way — the yard confirms the exact figure on the order,
           and a number on the card reads as scarcity pressure and goes stale the
           moment a part sells. Whether there is one at all is a different question,
           and that one the shopper has to be able to see before they click. */
        (TTP.inStock(p)
          ? '<div class="stock-pill"><span class="dot"></span>In stock</div>'
          : '<div class="stock-pill out"><span class="dot"></span>Out of stock</div>') +
        '<a class="thumblink" href="' + TTP.productPath(p) + '" tabindex="-1" aria-hidden="true">' +
          TTP.shot(p, "thumb", 0) + "</a>" +
        /* The quick-add corner button disappears on a sold-out card rather than
           sitting there disabled. There is nothing to add, and a dead control the
           thumb keeps finding is worse than no control. */
        (TTP.inStock(p)
          ? '<button class="cardadd" type="button" data-add="' + p.id + '" aria-label="Add ' + esc(p.name) + ' to order">' +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M12 5v14M5 12h14"/></svg>' +
            '</button>'
          : "") +
      "</div>" +
      '<div class="meta">' +
        '<div class="sku">' + TTP.sku(p) + "</div>" +
        '<h3><a href="' + TTP.productPath(p) + '">' + esc(p.name) + "</a></h3>" +
        '<p class="fit">' + TTP.fitLine(p) + (p.color ? " · " + p.color : "") + "</p>" +
        '<div class="price"><b' + (TTP.hasPrice(p) ? "" : ' class="ask"') + ">" + money(p.price) +
          (p.save > 0 ? "<s>" + money(p.regPrice) + "</s>" : "") + "</b>" +
          (TTP.hasPrice(p)
            ? '<span class="fin">' + money(p.mo) + "/mo<br>financed</span>"
            : '<span class="fin">message us<br>for pricing</span>') +
        "</div>" +
      "</div></article>";
  };

  /* ---------- saved vehicle (persistent fitment bar, plan §03) ---------- */
  var KEY = "ttp_vehicle";
  TTP.getVehicle = function () {
    try { return JSON.parse(sessionStorage.getItem(KEY) || "null"); } catch (e) { return null; }
  };
  TTP.setVehicle = function (v) {
    try { v ? sessionStorage.setItem(KEY, JSON.stringify(v)) : sessionStorage.removeItem(KEY); } catch (e) {}
    TTP.paintFitBar();
  };
  TTP.paintFitBar = function () {
    var bar = document.getElementById("fitbar");
    if (!bar) return;
    var v = TTP.getVehicle();
    if (!v || !v.year) { bar.classList.remove("on"); return; }
    bar.classList.add("on");
    bar.querySelector("[data-veh]").textContent =
      v.year + " " + v.make + (v.model && v.model !== "All models" ? " " + v.model : "");
    var n = TTP.products.filter(function (p) { return TTP.fits(p, v); }).length;
    bar.querySelector("[data-n]").textContent = n + " parts fit";
  };

  /* ---------- YMM finder wiring ---------- */
  /* onApply is optional. Pass it from a page that is already rendering a grid and the
     submit filters in place instead of navigating; leave it off and the finder keeps
     its original behaviour of sending the visitor to the shop. */
  TTP.initFinder = function (root, onApply) {
    var yr = root.querySelector("[data-yr]"), mk = root.querySelector("[data-mk]"),
        md = root.querySelector("[data-md]"), out = root.querySelector("[data-out]"),
        step = root.querySelector("[data-step]");
    if (!yr) return;

    var opt = function (el, txt) {
      var o = document.createElement("option"); o.textContent = txt; o.value = txt; el.appendChild(o);
    };
    // placeholder always carries an empty value so it never reads as a real choice
    var reset = function (el, ph) {
      el.innerHTML = ""; el.appendChild(new Option(ph, "")); el.value = ""; el.disabled = true;
    };

    reset(yr, "Select year"); yr.disabled = false;
    // JS reorders integer-like object keys ascending, so sort newest-first here
    Object.keys(TTP.ymm).sort(function (a, b) { return b - a; })
      .forEach(function (y) { opt(yr, y); });

    yr.addEventListener("change", function () {
      reset(mk, "Select make"); reset(md, "Select model");
      if (!yr.value) { out.textContent = "Awaiting vehicle input…"; return; }
      Object.keys(TTP.ymm[yr.value] || {}).sort().forEach(function (m) { opt(mk, m); });
      mk.disabled = false;
      if (step) step.textContent = "Step 02 / 03";
      out.innerHTML = "Year locked · <b>" + yr.value + "</b> — select a make";
    });

    mk.addEventListener("change", function () {
      reset(md, "Select model");
      if (!mk.value) return;
      ((TTP.ymm[yr.value] || {})[mk.value] || []).forEach(function (m) { opt(md, m); });
      md.disabled = false;
      if (step) step.textContent = "Step 03 / 03";
      var n = TTP.products.filter(function (p) {
        return TTP.fits(p, { year: yr.value, make: mk.value });
      }).length;
      out.innerHTML = "Make locked · <b>" + mk.value + "</b> — " + n + " parts fit so far";
    });

    md.addEventListener("change", function () {
      if (!md.value) return;
      var n = TTP.products.filter(function (p) {
        return TTP.fits(p, { year: yr.value, make: mk.value, model: md.value });
      }).length;
      out.innerHTML = "<b>" + n + " parts</b> fit your " + yr.value + " " + mk.value +
        (md.value !== "All models" ? " " + md.value : "");
    });

    root.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!yr.value || !mk.value) {
        out.innerHTML = "<b>Incomplete —</b> pick at least a year and make.";
        return;
      }
      var v = { year: yr.value, make: mk.value, model: md.value || "" };
      TTP.setVehicle(v);
      /* Where a grid is already on screen, re-render it rather than reloading. The
         round trip used to drop every other active filter on the floor — category,
         make, condition, colour and price live only in the page's `state` and never
         reach the URL, so they could not survive it. */
      if (typeof onApply === "function") { onApply(v); return; }
      location.href = TTP.categoryPath() + "?fit=1";
    });

    /* Replay the stored vehicle back into the controls. Without this the picker reads
       "Select year" the moment a fitment is active: the header bar and the result pill
       both name a truck while the control that chose it looks untouched, which reads
       as though the choice was lost. Dispatching change rather than assigning the
       dependent values directly means the make and model lists populate by the same
       path a human takes, and the verdict line lands on the same sentence. */
    var saved = TTP.getVehicle();
    if (saved && saved.year) {
      yr.value = saved.year;
      if (yr.value) {
        yr.dispatchEvent(new Event("change"));
        if (saved.make) {
          mk.value = saved.make;
          if (mk.value) {
            mk.dispatchEvent(new Event("change"));
            if (saved.model) {
              md.value = saved.model;
              if (md.value) md.dispatchEvent(new Event("change"));
            }
          }
        }
      }
    }
  };

  /* ---------- ticker pacing ----------
     The strip is one fixed-width nowrap copy duplicated once, so a fixed CSS
     duration means a fixed px/sec — and a fixed px/sec crosses a 390px phone
     screen in a third of the time it takes to cross a 1170px desktop one, which
     is why it read as far too fast on mobile. Derive the duration from the
     measured copy width instead, holding the time for one screen-width of text
     to pass constant at every viewport. */
  var SECONDS_PER_SCREEN = 26;

  function paceTicker() {
    var track = document.querySelector(".ticker-track");
    if (!track) return;
    var copy = track.querySelector("p");
    if (!copy) return;
    var copyW = copy.getBoundingClientRect().width;
    var view = window.innerWidth || document.documentElement.clientWidth;
    if (!copyW || !view) return;

    /* copyW / (view / SECONDS_PER_SCREEN) — seconds for one full copy to pass. */
    var secs = (copyW * SECONDS_PER_SCREEN) / view;
    secs = Math.max(30, Math.min(180, secs));   /* never frantic, never stalled */
    track.style.animationDuration = secs.toFixed(1) + "s";
  }
  TTP.paceTicker = paceTicker;

  /* ---------- hero background reel ----------
     The reel is atmosphere, not content, so it is never allowed to cost anyone a page
     they were going to read anyway. The <source> stays detached until the visit clears
     every gate below; failing any one of them leaves the graded poster plate, which is
     a finished hero on its own — it is what the type was contrast-checked against. */
  function heroReel() {
    var bed = document.querySelector("[data-reel]");
    if (!bed) return;
    var vid = bed.querySelector("video"), src = bed.querySelector("source[data-src]");
    if (!vid || !src) return;

    /* Phones get the reel too, and so does anyone whose connection merely LOOKS slow.
       Two gates used to lead this list and both were wrong. The viewport gate bailed
       before the source was ever attached, so on a phone the mp4 was never requested.
       Its replacement, /2g|3g/ on effectiveType, was wrong in a subtler and more
       damaging way: effectiveType is derived from round-trip time, not from the radio,
       so desktop Chrome on merely mediocre wifi reports "3g" and phones on real LTE
       report "3g" routinely. It was rejecting most of the audience, silently, on both
       form factors — which is exactly the "never plays anywhere" this fixes.

       What is left are the two signals that mean what they say: saveData, which is the
       visitor explicitly asking for less, and prefers-reduced-motion, which CSS cannot
       enforce on playback. Fail either and the graded poster plate stays, which is a
       finished hero on its own rather than a hole. */
    var conn = navigator.connection || {};
    var afford =
      !matchMedia("(prefers-reduced-motion:reduce)").matches && /* CSS cannot stop playback */
      conn.saveData !== true;
    if (!afford) return;

    /* A viewport gate is back, and this time it is the layout's decision rather than
       a guess about the connection. Below 900px the hero does not contain a reel at
       all: the bed is display:none and a still carries the frame instead. Fetching
       and decoding a video inside a hidden element would be pure cost. This is not
       the old /2g|3g/ gate it replaced — nothing here is inferred about the network. */
    if (matchMedia("(max-width:900px)").matches) return;

    /* Every failure below used to be silent by construction: no error listener, and an
       empty catch on the play() rejection. A 404, a decode failure and a blocked
       autoplay all looked identical to success — and identical to each other — which is
       why this went unfound for so long. The .plate fallback is a graded still of THIS
       reel sharing the video's exact opacity and filter rule, so a dead reel and a
       working one look nearly the same on screen. The timecode strip is the only
       ground truth, and it only appears on `playing`. */
    function warn(what) { if (window.console && console.warn) console.warn("[hero reel] " + what); }
    vid.addEventListener("error", function () {
      var e = vid.error;
      warn("video error" + (e ? " code " + e.code + (e.message ? ": " + e.message : "") : "") +
           " — falling back to the poster plate.");
    });
    src.addEventListener("error", function () {
      warn("could not load " + src.src + " — check the path and the MIME type.");
    });

    /* The homepage starts the reel from an inline script beside the markup, so that
       the fetch is not queued behind the catalogue parse. By the time this runs the
       source is normally already attached and playing; re-assigning src here would
       tear a running video down and start it again. So attach only if nobody has.
       Any page that ships the markup without that starter still works. */
    if (!src.src) {
      /* There is no longer a second, smaller encode to choose between: the only
         viewport that wanted one is the one that no longer plays a reel at all. */
      src.src = src.dataset.src;
      vid.load();
    } else if (vid.error) {
      /* An error that fired before the listeners above existed leaves no event to
         catch, only state — so ask. Without this the one case the early start can
         lose is the one worth knowing about. */
      warn("video failed before site.js loaded, code " + vid.error.code + ".");
    }

    /* A blocked autoplay is a normal outcome and not an error, but it is not a dead end
       either: a user gesture satisfies every browser's autoplay policy, so the first
       tap or click anywhere on the document retries. One-shot, and removed the moment
       the reel is running, so the handler never outlives its reason to exist. */
    var gesture = false;
    function armGesture() {
      if (gesture) return;
      gesture = true;
      document.addEventListener("pointerdown", onGesture, { once: true });
      document.addEventListener("touchstart", onGesture, { once: true, passive: true });
    }
    function onGesture() { gesture = false; play(); }
    function play() {
      var r = vid.play();
      if (r && r.catch) r.catch(function (err) {
        warn("autoplay refused (" + ((err && err.name) || "unknown") + ") — retrying on first interaction.");
        armGesture();
      });
    }
    vid.addEventListener("playing", function () {
      bed.classList.add("ready");
      document.removeEventListener("pointerdown", onGesture);
      document.removeEventListener("touchstart", onGesture);
    }, { once: true });
    /* preload="none" means load() has nothing buffered yet when the immediate play()
       lands, so play() runs again once there is a frame to show. Calling it twice is
       harmless — the second call on an already-playing element resolves straight away. */
    vid.addEventListener("canplay", play);
    play();

    /* Decoding frames nobody is looking at is the whole battery cost of a hero reel. */
    new IntersectionObserver(function (es) {
      es.forEach(function (en) { en.isIntersecting ? play() : vid.pause(); });
    }, { threshold: 0 }).observe(bed);
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) vid.pause(); else if (bed.isConnected) play();
    });

    var tc = document.querySelector("[data-tc]");
    if (tc) vid.addEventListener("timeupdate", function () {
      var sec = Math.floor(vid.currentTime);
      tc.textContent = "00:" + (sec < 10 ? "0" : "") + sec;
    });
  }

  /* ---------- header search ----------
     The parts search used to be the fitment form in the homepage hero. It now lives
     behind a search icon in the header of every page, so it is one tap away wherever
     the visitor is, and the hero is left to say one thing.

     The panel is built here rather than written into six HTML files: the header
     markup is duplicated per page, and the form it holds depends on TTP.ymm and
     TTP.products anyway, so there is nothing useful a no-JS visitor would get from
     static markup. Each page only carries the [data-searchbtn] trigger.

     Two ways in, in one panel: free text ("f250 tailgate"), with live matches, and
     the Year / Make / Model finder, which is wired by the same TTP.initFinder the
     category page uses. Text search submits to /shop/?q=, which category.html reads. */
  TTP.searchProducts = function (q, limit) {
    var terms = String(q || "").toLowerCase().replace(/[^a-z0-9.\s-]/g, " ")
      .split(/\s+/).filter(Boolean);
    if (!terms.length) return [];
    /* Hyphens and spaces vary across listings ("F-250", "F250"), so match against a
       squashed copy too. Every term has to hit: more words narrow, they never widen. */
    var out = TTP.products.filter(function (p) {
      var hay = (p.name + " " + (p.catName || "") + " " + (p.color || "") + " " +
                 (p.sku || "") + " " + TTP.fitLine(p)).toLowerCase();
      var flat = hay.replace(/[\s-]/g, "");
      return terms.every(function (t) {
        return hay.indexOf(t) > -1 || flat.indexOf(t.replace(/-/g, "")) > -1;
      });
    });
    out.sort(function (a, b) { return (TTP.inStock(b) - TTP.inStock(a)) || (b.id - a.id); });
    return limit ? out.slice(0, limit) : out;
  };

  function headerSearch() {
    var btn = document.querySelector("[data-searchbtn]"), header = document.querySelector("header");
    if (!btn || !header || !TTP.products) return;

    var panel = document.createElement("div");
    panel.className = "hsearch";
    panel.id = "hsearch";
    panel.hidden = true;
    panel.setAttribute("role", "search");
    panel.innerHTML =
      '<div class="wrap hsearch-in">' +
        '<form class="hs-q" action="' + TTP.categoryPath() + '" method="get" autocomplete="off">' +
          '<label class="mono" for="hsq">Search parts</label>' +
          '<div class="hs-row">' +
            '<input id="hsq" name="q" type="search" placeholder="Try “F-250 tailgate” or “Silverado bumper”" enterkeyhint="search">' +
            '<button class="btn" type="submit"><span>Search</span></button>' +
          '</div>' +
          '<ul class="hs-res" data-res></ul>' +
        '</form>' +
        '<form class="finder hs-fit" autocomplete="off">' +
          '<div class="finder-head"><h3>Or shop by truck</h3><span class="mono" data-step>Step 01 / 03</span></div>' +
          '<div class="finder-body">' +
            '<div class="field"><label for="hyr">Year</label><select id="hyr" data-yr><option value="">Select year</option></select></div>' +
            '<div class="field"><label for="hmk">Make</label><select id="hmk" data-mk disabled><option value="">Select make</option></select></div>' +
            '<div class="field"><label for="hmd">Model</label><select id="hmd" data-md disabled><option value="">Select model</option></select></div>' +
            '<button class="btn" type="submit"><span>Show Parts That Fit</span></button>' +
            '<div class="finder-out mono" data-out>Awaiting vehicle input…</div>' +
          '</div>' +
        '</form>' +
        '<button class="hs-close" type="button" aria-label="Close search">×</button>' +
      '</div>';
    header.appendChild(panel);
    TTP.initFinder(panel.querySelector(".hs-fit"));

    var input = panel.querySelector("#hsq"), res = panel.querySelector("[data-res]");
    var paint = function () {
      var hits = TTP.searchProducts(input.value, 6);
      if (!input.value.trim()) { res.innerHTML = ""; return; }
      if (!hits.length) { res.innerHTML = '<li class="hs-none">No parts match — try fewer words, or call the parts desk.</li>'; return; }
      var total = TTP.searchProducts(input.value).length;
      res.innerHTML = hits.map(function (p) {
        return '<li><a href="' + TTP.productPath(p.slug) + '">' +
          '<span class="hs-name">' + esc(p.name) + '</span>' +
          '<span class="hs-price">' + (TTP.hasPrice(p) ? money(p.price) : "Call") + '</span></a></li>';
      }).join("") + (total > hits.length
        ? '<li class="hs-all"><a href="' + TTP.categoryPath() + '?q=' + encodeURIComponent(input.value.trim()) +
          '">See all ' + total + ' matches →</a></li>' : "");
    };
    input.addEventListener("input", paint);
    panel.querySelector(".hs-q").addEventListener("submit", function (e) {
      if (!input.value.trim()) { e.preventDefault(); input.focus(); }
    });

    var open = function (on) {
      panel.hidden = !on;
      btn.setAttribute("aria-expanded", on ? "true" : "false");
      btn.classList.toggle("on", on);
      if (on) { input.focus(); var m = document.getElementById("menu"); if (m) m.classList.remove("open"); }
      else btn.focus();
    };
    btn.setAttribute("aria-controls", "hsearch");
    btn.setAttribute("aria-expanded", "false");
    btn.addEventListener("click", function () { open(panel.hidden); });
    panel.querySelector(".hs-close").addEventListener("click", function () { open(false); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !panel.hidden) open(false);
    });
    /* Old "#finder" links (bookmarks, other pages' CTAs) open the panel instead of
       pointing at a form that is no longer in the hero. */
    document.querySelectorAll('a[href="#finder"],a[href="/#finder"]').forEach(function (a) {
      a.addEventListener("click", function (e) { e.preventDefault(); open(true); });
    });
    if (location.hash === "#search") open(true);
  }

  /* ---------- chrome: menu, reveals, counters ---------- */
  function chrome() {
    paceTicker();
    heroReel();
    headerSearch();
    /* Fonts land after first paint and change the strip's width, so re-measure. */
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(paceTicker);
    var rt;
    window.addEventListener("resize", function () {
      clearTimeout(rt);
      rt = setTimeout(paceTicker, 200);
    });

    var burger = document.getElementById("burger"), menu = document.getElementById("menu");
    if (burger && menu) {
      burger.addEventListener("click", function () { menu.classList.toggle("open"); });
      menu.querySelectorAll("a").forEach(function (a) {
        a.addEventListener("click", function () { menu.classList.remove("open"); });
      });
    }

    var clear = document.querySelector("[data-clearveh]");
    if (clear) clear.addEventListener("click", function () { TTP.setVehicle(null); location.reload(); });
    TTP.paintFitBar();

    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { threshold: .1 });
    document.querySelectorAll(".rv").forEach(function (el, i) {
      el.style.transitionDelay = (i % 3) * 70 + "ms"; io.observe(el);
    });

    var cio = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target, target = +el.dataset.count, t0 = performance.now();
        (function tick(t) {
          var p = Math.min(1, (t - t0) / 1000), e = 1 - Math.pow(1 - p, 3);
          el.textContent = Math.round(target * e).toLocaleString("en-US");
          if (p < 1) requestAnimationFrame(tick);
        })(t0);
        cio.unobserve(el);
      });
    }, { threshold: .5 });
    document.querySelectorAll("[data-count]").forEach(function (el) { cio.observe(el); });

    /* The only form on the site used the demo handler this replaced (index.html's
       part-request form — see its inline script, data-partreq). Nothing else to
       wire here; re-add a form[data-demo] handler if a future page needs one. */
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", chrome);
  else chrome();
})();
