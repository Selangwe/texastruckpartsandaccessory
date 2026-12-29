/* ==========================================================================
   PRODUCT PAGE (product.html, and every prerendered /product/<slug>/index.html)
   Moved out of product.html so the 540 prerendered pages share one cached file
   instead of each carrying 17 KB of identical inline script.

   Runs in two places:
     - the browser, on every product page, as before;
     - build/prerender.js, under a stub DOM, to write the same head, content and
       JSON-LD into static HTML for crawlers that do not run JavaScript.
   So every head write here must be an upsert and every JSON-LD block keyed: on a
   prerendered page the elements are already in the HTML, and appending would
   duplicate the canonical and the structured data.
   ========================================================================== */
(function(){
  /* Resolved from the permalink /product/<slug>/ first — that is the canonical
     form and what the site links to. ?id= is kept as a fallback so older links,
     bookmarks and local file:// opens still resolve. */
  var slug = TTP.pathSlug('product');
  var p = null;
  if (slug) {
    p = TTP.products.filter(function(x){ return x.slug === slug; })[0] || null;
  }
  if (!p && !slug) {
    var id = +(new URLSearchParams(location.search).get('id') || 1);
    p = TTP.products.filter(function(x){ return x.id === id; })[0] || null;
  }
  /* Unknown slug (sold and removed, mistyped, or a stale link). This used to fall
     back to product 0, so every junk URL answered 200 with a real product on it —
     a soft 404 for each. Keep it out of the index and send the visitor to a search
     for the words in the slug, which usually finds the part or its replacement. */
  if (!p) {
    var rb = document.querySelector('meta[name=robots]');
    if (rb) rb.setAttribute('content', 'noindex,follow');
    location.replace(TTP.categoryPath() + (slug ? '?q=' + encodeURIComponent(slug.replace(/-\d+$/, '').split('-').slice(0, 6).join(' ')) : ''));
    return;
  }
  TTP.currentProduct = p;
  var cat = TTP.categories.filter(function(c){return c.slug===p.cat;})[0] || {name:p.catName,slug:p.cat};
  var money = TTP.money;

  var SITE = TTP.origin();
  var abs  = TTP.abs;
  /* Our own permalink, built from the slug. p.url is the scraped third-party
     permalink carried in data/store-products.json and must never be emitted as a
     canonical, an offer URL or a link. See assets/config.js. */
  var pageUrl = TTP.productUrl(p);

  /* ≤60 / ≤155 characters, built in site.js (TTP.productTitle / productDesc). The
     old title was the full catalogue name plus the brand, cut off in results on
     534 of 540 products; the old description was the first 155 characters of the
     feed text, which for 210 products opened on a bare year range. */
  var title = TTP.productTitle(p);
  var desc  = TTP.productDesc(p);
  var hero  = p.images.length ? abs(p.images[0].main || p.images[0].thumb)
                              : SITE + '/assets/img/og-default.jpg';

  function meta(sel, attr, val) {
    var el = document.querySelector(sel);
    if (el) el.setAttribute(attr, val);
  }
  /* canonical and og:url are absent from product.html but present in a
     prerendered page, so find before creating — never a second canonical. */
  function upsertHead(sel, tag, attrs) {
    var el = document.querySelector(sel);
    if (!el) { el = document.createElement(tag); document.head.appendChild(el); }
    for (var k in attrs) el.setAttribute(k, attrs[k]);
  }

  document.title = title;
  meta('meta[name=description]', 'content', desc);
  upsertHead('link[rel=canonical]', 'link', {rel: 'canonical', href: pageUrl});
  upsertHead('meta[property="og:url"]', 'meta', {property: 'og:url', content: pageUrl});
  meta('meta[property="og:title"]', 'content', title);
  meta('meta[property="og:description"]', 'content', desc);
  meta('meta[property="og:image"]', 'content', hero);

  /* ---------- breadcrumb ---------- */
  document.getElementById('crumb').innerHTML =
    '<a href="/">Home</a><span>/</span>' +
    '<a href="/shop/">Shop</a><span>/</span>' +
    '<a href="'+TTP.categoryPath(cat.slug)+'">'+cat.name+'</a><span>/</span>' +
    '<em style="font-style:normal;color:var(--chalk)">'+p.name.slice(0,42)+'…</em>';

  /* ---------- fitment verdict against saved vehicle ---------- */
  var v = TTP.getVehicle(), fitHTML = '';
  if (v && v.year) {
    var ok = TTP.fits(p, v);
    var veh = v.year+' '+v.make+(v.model && v.model!=='All models' ? ' '+v.model : '');
    fitHTML = '<div class="fitcheck '+(ok?'yes':'no')+'">'+
      '<div class="hd">'+(ok
        ? '<svg viewBox="0 0 24 24"><path d="M20 6L9 17l-5-5"/></svg>Fits your '+veh
        : '<svg viewBox="0 0 24 24"><path d="M12 8v5M12 17h.01"/><circle cx="12" cy="12" r="9"/></svg>Does not fit your '+veh)+'</div>'+
      '<p>'+(ok
        ? 'Verified against the listed fitment range. Send your VIN before checkout and we\'ll confirm trim, cab and sensor package too.'
        : 'This part is listed for '+TTP.fitLine(p)+'. <a href="/shop/?fit=1">See parts that fit your truck</a> instead.')+'</p></div>';
  }

  /* Facebook listings sell on "message for pricing", so a product can legitimately
     carry no price. Everything money-shaped below branches on this rather than
     printing "$0". */
  var priced = TTP.hasPrice(p);
  /* Same shape as `priced`: one flag read once, so every control that could take
     money branches on the same answer instead of each deciding for itself. */
  var stocked = TTP.inStock(p);

  /* ---------- badges ---------- */
  var badges = [];
  if (p.condition === 'OEM Take-Off') badges.push('<span class="badge oem">Genuine OEM Take-Off</span>');
  else if (p.condition === 'New — Scratch & Dent') badges.push('<span class="badge dent">New · Scratch &amp; Dent</span>');
  else badges.push('<span class="badge new">New Aftermarket</span>');
  if (p.brand) badges.push('<span class="badge">'+p.brand+'</span>');
  if (p.side)  badges.push('<span class="badge">'+p.side+'</span>');
  if (p.savePct >= 5) badges.push('<span class="badge save">Save '+money(p.save)+' vs. list</span>');

  /* ---------- fitment / spec table ---------- */
  var spec = [
    ['Fits years',   p.yearFrom ? p.yearFrom+' – '+p.yearTo : 'See description'],
    ['Make',         p.makes.join(' / ') || '—'],
    ['Models',       p.models.length ? p.models.join(', ') : 'All listed models'],
    ['Colour / finish', p.color || 'As pictured'],
    ['Condition',    p.condition],
    ['Side',         p.side || 'N/A — single unit'],
    ['Part features', p.features.length ? p.features.map(function(f){return f.label;}).join(' · ') : '—'],
    ['Brand',        p.brand || 'OEM factory'],
    ['SKU',          TTP.sku(p)],
    ['Stock',        stocked ? 'In stock · ships from Sugar Land, TX'
                             : 'Out of stock · call ' + TTP.CONTACT.phoneDisplay + ' to check for another']
  ].map(function(r){ return '<tr><th>'+r[0]+'</th><td>'+r[1]+'</td></tr>'; }).join('');

  /* ---------- structured description (plan §07 V2 standard) ---------- */
  var big = p.price >= 1500;
  var faqs = [
    ['Will this fit my truck?',
     'This unit is listed for '+TTP.fitLine(p)+'. Fitment on '+(p.catName||'this part')+' also depends on trim, cab configuration and sensor package, so send your VIN to '+TTP.CONTACT.phoneDisplay+' before you order and we will confirm it against the factory build sheet. Every order is covered by our 30-day fitment guarantee.'],
    ['What condition is it in?',
     p.condition === 'OEM Take-Off'
       ? 'This is a genuine OEM take-off — removed from a low-mileage truck, not remanufactured and not aftermarket. It is inspected on our floor and photographed as-is, with any blemish called out in the listing and the photos.'
       : (p.condition === 'New — Scratch & Dent'
          ? 'Brand new with cosmetic imperfections from shipping or handling — the discount reflects the finish, not the structure. Fully functional and covered by the manufacturer warranty.'
          : 'Brand new, unused, in the manufacturer\'s original finish and covered by the manufacturer warranty.')],
    ['How does shipping work?',
     big
       ? 'Large items like this ship by freight — blanket-wrapped, banded to a pallet and delivered curbside. Freight is free to commercial addresses in the lower 48; residential delivery may need a liftgate, which we arrange at cost. Typically leaves our dock in 1–2 business days.'
       : 'Ships free to the lower 48 via ground carrier, usually leaving our dock within 1–2 business days. You get a tracking number by email the moment it moves.'],
    ['Can I finance it?',
     'Yes. Snap, Acima and Progressive all offer lease-to-own with no credit needed and approval in minutes'+
     (priced ? ' — roughly '+money(p.mo)+'/month on this part over 12 payments.'
             : '. Call '+TTP.pricingTelDisplay()+' for pricing on this part and we will quote the monthly alongside it.')+
     ' There is a 90-day early buyout, and you can also finance in person at the Sugar Land counter.'],
    ['Can I pick it up instead?',
     'Absolutely. We are at 13618 Florence Rd, Ste D1, Sugar Land, TX 77498 — Monday to Friday 8–6 and Saturday 9–3. Call ahead and we will have it pulled and waiting at the counter. Local pickup saves the freight entirely.'],
    ['What if it does not fit?',
     'Contact us within 30 days and we will make it right — exchange for the correct part or a refund on return. Parts must come back in the condition they shipped. We would much rather verify your VIN up front than process a return.']
  ];

  var install = big ? '2–4 hours with common hand tools and a second set of hands'
                    : '30–90 minutes with common hand tools';

  document.getElementById('pdp').innerHTML =
  '<div class="pdp">' +
    /* ---- gallery ---- */
    '<div class="gallery">' +
      '<div class="gal-main" id="galMain">' +
        (p.images.length ? '' : '<div class="photo-note">Schematic placeholder — no photo on file</div>') +
        /* PDP hero is the LCP element — eager + high priority so it is not
           queued behind the thumbnail strip. */
        (p.images.length
          ? TTP.shot(p,'main',0,{loading:'eager',fetchpriority:'high'})
          : TTP.art(p.cat)) +
        '<span class="shotlabel" id="shotLabel">Shot 01 / ' +
          String(Math.max(1,p.images.length)).padStart(2,'0') + ' · ' + TTP.sku(p) + '</span>' +
      '</div>' +
      '<div class="thumbs" role="tablist">' +
        (p.images.length
          ? p.images.map(function(im,i){
              return '<button role="tab" aria-selected="'+(i===0)+'" data-shot="'+i+'" '+
                'title="Shot '+(i+1)+'">'+TTP.shot(p,'thumb',i)+'</button>';
            }).join('')
          : ['Front','Rear','Side','Detail','Mounting','Installed'].map(function(t,i){
              return '<button role="tab" aria-selected="'+(i===0)+'" title="'+t+'">'+TTP.art(p.cat)+'</button>';
            }).join('')) +
      '</div>' +
    '</div>' +

    /* ---- info ---- */
    '<div class="pdp-info">' +
      '<div class="pdp-badges">'+badges.join('')+'</div>' +
      '<h1>'+p.name+'</h1>' +
      '<div class="mono" style="color:var(--zinc)">'+TTP.sku(p)+' · '+cat.name+'</div>' +

      fitHTML +

      '<div class="pricebox" id="buy">' +
        '<div class="pricerow">' +
          '<span class="now'+(priced?'':' ask')+'">'+money(p.price)+'</span>' +
          (p.save > 0 ? '<span class="was">'+money(p.regPrice)+'</span>'+
                        '<span class="savetag">Save '+money(p.save)+' · '+p.savePct+'%</span>' : '') +
        '</div>' +
        (priced
          ? '<div class="finline">As low as <b>'+money(p.mo)+'/mo</b> with Snap · Acima · Progressive</div>'
          : '<div class="finline">Financing available through Snap · Acima · Progressive — '+
            '<a href="tel:'+TTP.pricingTel()+'">call for a quote</a></div>') +
        (stocked
          ? '<div class="stockline"><span class="dot"></span>In stock · Ships in 1–2 business days</div>'
          : '<div class="stockline out"><span class="dot"></span>Out of stock · we often have another</div>') +
        /* Nothing that adds to an order survives on a sold-out part — not the stepper,
           not the button. The page keeps its job of describing the part and pointing
           at a human: these are one-of-one take-offs, so the yard genuinely may have
           the same panel off another truck, and that conversation is the conversion
           here. A disabled "Add to Order" would only invite the click twice. */
        (stocked
          ? '<div class="buyrow">' +
              '<div class="qty"><button type="button" data-q="-1" aria-label="Decrease">−</button>'+
                '<span id="qv">1</span><button type="button" data-q="1" aria-label="Increase">+</button></div>' +
              '<button class="btn" type="button" data-add="'+p.id+'" data-qty="1" id="addBtn"><span>Add to Order</span></button>' +
              '<a class="btn ghost" href="/#request"><span>Check My VIN</span></a>' +
            '</div>'
          : '<div class="buyrow">' +
              '<a class="btn" href="tel:'+TTP.pricingTel()+'"><span>Call About This Part</span></a>' +
              '<a class="btn ghost" href="/#request"><span>Request One</span></a>' +
            '</div>') +
        '<div class="shipbox">' +
          '<div><span class="mono">Shipping</span><b>Free · lower 48</b>'+
            '<small>'+(big?'Freight, crated on a pallet':'Ground, 3–6 business days')+'</small></div>' +
          '<div><span class="mono">Local pickup</span><b>Sugar Land, TX</b>'+
            '<small>Ready same day at the counter</small></div>' +
        '</div>' +
        '<div class="trustrow">' +
          '<div><svg viewBox="0 0 24 24"><path d="M20 6L9 17l-5-5"/></svg>30-day fitment guarantee</div>' +
          '<div><svg viewBox="0 0 24 24"><path d="M20 6L9 17l-5-5"/></svg>Inspected before it ships</div>' +
          '<div><svg viewBox="0 0 24 24"><path d="M20 6L9 17l-5-5"/></svg>Secure checkout</div>' +
        '</div>' +
      '</div>' +

      '<div class="block"><h2>Fitment &amp; Specs</h2>' +
        '<div class="tablewrap"><table class="spec">'+spec+'</table></div></div>' +
    '</div>' +
  '</div>' +

  /* ---- long-form content ---- */
  '<div class="block"><h2>About this part</h2>' +
    '<div class="prose"><p>'+p.desc+'</p>' +
    '<p><b style="color:var(--chalk)">Install:</b> Direct-fit, bolt-on using the factory mounting points — figure '+install+'. No cutting, drilling or modification required when the fitment matches your build sheet.</p>' +
    '<p><b style="color:var(--chalk)">Why take-offs:</b> These come off new and near-new trucks headed for upfits, lift kits and bumper swaps. The part never wore out — it was simply replaced before it saw a road. You get the factory part number, factory paint and factory tolerances for 40–60% less than the dealer counter.</p></div></div>' +

  '<div class="block"><h2>Questions about this part</h2><div id="faqs">' +
    faqs.map(function(f,i){
      return '<details class="faq"'+(i===0?' open':'')+'><summary>'+f[0]+'</summary><div class="a">'+f[1]+'</div></details>';
    }).join('') +
  '</div></div>' +

  '<div class="block related"><h2>Also fits your truck</h2><div class="grid g3" id="rel"></div></div>';

  /* ---------- related: same category or overlapping fitment ---------- */
  var rel = TTP.products.filter(function(x){
    if (x.id === p.id) return false;
    var sameMake = x.makes.some(function(m){return p.makes.indexOf(m)>-1;});
    var overlap  = x.yearFrom && p.yearFrom && x.yearFrom <= p.yearTo && x.yearTo >= p.yearFrom;
    return sameMake && overlap;
  });
  if (rel.length < 3) rel = TTP.products.filter(function(x){return x.id!==p.id && x.cat===p.cat;});
  document.getElementById('rel').innerHTML = rel.slice(0,6).map(TTP.card).join('');

  /* ---------- gallery switching ---------- */
  if (p.images.length) {
    var main = document.querySelector('#galMain img.shot');
    document.querySelectorAll('.thumbs button[data-shot]').forEach(function(b){
      b.addEventListener('click', function(){
        var i = +b.dataset.shot;
        var im = p.images[i];
        /* srcset wins over src — swapping only src leaves the old photo on screen. */
        main.srcset = [im.thumb ? TTP.asset(im.thumb)+' 300w' : '', im.main ? TTP.asset(im.main)+' 768w' : '']
          .filter(Boolean).join(', ');
        main.src = TTP.asset(im.main || im.thumb);
        main.alt = i === 0 ? p.name : p.name + ' — view ' + (i+1) + ' of ' + p.images.length;
        document.querySelectorAll('.thumbs button[data-shot]').forEach(function(x){
          x.setAttribute('aria-selected', x === b);
        });
        document.getElementById('shotLabel').textContent =
          'Shot ' + String(i+1).padStart(2,'0') + ' / ' +
          String(p.images.length).padStart(2,'0') + ' · ' + TTP.sku(p);
      });
    });
  }

  /* ---------- qty + sticky bar ---------- */
  /* The stepper and both Add buttons only exist while the part is buyable, so every
     lookup here is guarded rather than assumed. */
  var q = 1;
  document.querySelectorAll('[data-q]').forEach(function(b){
    b.addEventListener('click', function(){
      q = Math.min(TTP.MAX_QTY, Math.max(1, q + (+b.dataset.q)));
      document.getElementById('qv').textContent = q;
      var ab = document.getElementById('addBtn'); if (ab) ab.dataset.qty = q;
      var sbb = document.getElementById('sbBtn'); if (sbb) sbb.dataset.qty = q;
    });
  });

  var sb = document.getElementById('stickybuy');
  document.getElementById('sbPrice').textContent = money(p.price);
  document.getElementById('sbFin').textContent = !stocked ? 'out of stock'
                                               : priced ? money(p.mo) + '/mo financed'
                                                        : 'call for a quote';
  /* The sticky bar follows the price box, so it has to make the same offer. On a
     sold-out part that is a phone call, not an add. */
  var sbBtn = document.getElementById('sbBtn');
  if (stocked) {
    sbBtn.dataset.add = p.id;
  } else {
    var call = document.createElement('a');
    call.className = 'btn';
    call.href = 'tel:' + TTP.pricingTel();
    call.innerHTML = '<span>Call About This Part</span>';
    sbBtn.replaceWith(call);
  }
  var buy = document.getElementById('buy');
  new IntersectionObserver(function(es){
    sb.classList.toggle('on', !es[0].isIntersecting && es[0].boundingClientRect.top < 0);
  }, {threshold:0}).observe(buy);

  /* ---------- schema: Product + FAQPage + BreadcrumbList ---------- */
  /* Keyed by @type and replaced, not appended: a prerendered page already carries
     these blocks, and two Product nodes for one URL is an error in Search Console. */
  function ld(obj){
    var key = obj['@type'];
    var old = document.querySelector('script[type="application/ld+json"][data-ld="' + key + '"]');
    var s = document.createElement('script');
    s.type = 'application/ld+json';
    s.setAttribute('data-ld', key);
    s.textContent = JSON.stringify(obj);
    if (old) old.replaceWith(s); else document.head.appendChild(s);
  }
  /* Take-offs are used; scratch-and-dent stock is new but damaged, and saying
     NewCondition for it would be a misrepresentation to Merchant Center. */
  var condition = p.condition === 'OEM Take-Off' ? "https://schema.org/UsedCondition"
    : /scratch|dent/i.test(p.condition || '') ? "https://schema.org/DamagedCondition"
    : "https://schema.org/NewCondition";

  /* Prices change; an offer with no priceValidUntil can be treated as stale.
     One year out matches how often this catalogue reprices. */
  var validUntil = new Date(Date.now() + 365*864e5).toISOString().slice(0,10);

  ld({
    "@context":"https://schema.org","@type":"Product",
    /* No mpn: TTP.sku is the store's own code (or a derived TTP-xx-id), not a
       manufacturer part number, and a fake MPN poisons product matching. Brand is
       the real manufacturer when the feed has one; for an OEM take-off that IS the
       truck maker ("Ford", not the invented brand "Ford OEM"); otherwise omitted. */
    "name":p.name,"sku":TTP.sku(p),"description":p.desc,
    "image":p.images.length ? p.images.map(function(im){ return abs(im.main || im.thumb); })
                            : [SITE + '/assets/img/og-default.jpg'],
    "brand":p.brand ? {"@type":"Brand","name":p.brand}
           : (p.condition === 'OEM Take-Off' && p.makes[0] ? {"@type":"Brand","name":p.makes[0]} : undefined),
    "category":cat.name,
    /* Fitment as machine-readable properties — this is what an AI answer engine
       needs to say "yes, that fits a 2021 F-250" without parsing the title. */
    /* One Vehicle per make × model. vehicleModelDate takes a single year, so the
       range lives in additionalProperty below rather than as a malformed "2019-2026". */
    "isAccessoryOrSparePartFor":[].concat.apply([], p.makes.map(function(m){
      return (p.models.length ? p.models : [null]).map(function(md){
        return {"@type":"Vehicle","manufacturer":{"@type":"Organization","name":m},
                "model":md || undefined};
      });
    })),
    "additionalProperty":[
      p.yearFrom && {"@type":"PropertyValue","name":"Fits years","value":p.yearFrom+'–'+p.yearTo},
      p.makes.length && {"@type":"PropertyValue","name":"Make","value":p.makes.join(' / ')},
      p.models.length && {"@type":"PropertyValue","name":"Models","value":p.models.join(', ')},
      p.color && {"@type":"PropertyValue","name":"Colour / finish","value":p.color},
      p.side && {"@type":"PropertyValue","name":"Side","value":p.side},
      {"@type":"PropertyValue","name":"Condition","value":p.condition}
    ].filter(Boolean),
    /* An Offer with no price is invalid to Google (Search Console flags it), and
       inventing one would be worse. Products sold on "message for pricing" emit no
       offers node at all — a valid, price-less Product — until a real number exists. */
    "offers": !priced ? undefined : {
      "@type":"Offer","url":pageUrl,"priceCurrency":"USD",
      "price":p.price,
      "priceValidUntil":validUntil,
      "availability": stocked ? "https://schema.org/InStock"
                              : "https://schema.org/OutOfStock",
      "itemCondition":condition,
      /* Inline, not {"@id":"/#store"}: Google does not resolve an @id defined on
         a different page, so the reference resolved to nothing here. */
      "seller":{"@type":"Organization","name":"Texas Truck Parts","url":SITE+"/"},
      /* Free shipping is "lower 48" everywhere on the site, so the markup has to
         say Alaska and Hawaii are not covered. A bare addressCountry "US" claimed
         free delivery to both, which Merchant Center checks against the policy. */
      "shippingDetails":[{"@type":"OfferShippingDetails",
        "shippingRate":{"@type":"MonetaryAmount","value":0,"currency":"USD"},
        "shippingDestination":{"@type":"DefinedRegion","addressCountry":"US"},
        "deliveryTime":{"@type":"ShippingDeliveryTime",
          "handlingTime":{"@type":"QuantitativeValue","minValue":1,"maxValue":2,"unitCode":"DAY"},
          "transitTime":{"@type":"QuantitativeValue","minValue":3,"maxValue":6,"unitCode":"DAY"}}},
        {"@type":"OfferShippingDetails","doesNotShip":true,
        "shippingDestination":{"@type":"DefinedRegion","addressCountry":"US","addressRegion":["AK","HI"]}}],
      /* Mirrors the 30-day fitment guarantee stated in the FAQ block below and on
         /return-warranty-claims-policy/. Keep the three in sync. */
      "hasMerchantReturnPolicy":{"@type":"MerchantReturnPolicy",
        "applicableCountry":"US",
        "returnPolicyCategory":"https://schema.org/MerchantReturnFiniteReturnWindow",
        "merchantReturnDays":30,
        "returnMethod":"https://schema.org/ReturnByMail",
        "returnFees":"https://schema.org/ReturnShippingFees"}
    }
  });
  /* FAQPage: Google retired FAQ rich results for all sites on 7 May 2026, so this
     buys no SERP feature. Left in place — it costs nothing, the on-page FAQ content
     is genuinely useful, and removal would be churn. Do not add new FAQPage markup
     expecting rich results. */
  ld({
    "@context":"https://schema.org","@type":"FAQPage",
    "mainEntity":faqs.map(function(f){
      return {"@type":"Question","name":f[0],
        "acceptedAnswer":{"@type":"Answer","text":f[1].replace(/<[^>]+>/g,'')}};
    })
  });
  ld({
    "@context":"https://schema.org","@type":"BreadcrumbList",
    "itemListElement":[
      {"@type":"ListItem","position":1,"name":"Home","item":SITE+"/"},
      {"@type":"ListItem","position":2,"name":"Shop","item":SITE+"/shop/"},
      {"@type":"ListItem","position":3,"name":cat.name,"item":SITE+"/product-category/"+cat.slug+"/"},
      {"@type":"ListItem","position":4,"name":p.name,"item":pageUrl}
    ]
  });

  document.getElementById('fcats').innerHTML = TTP.categories.slice(0,6).map(function(c){
    return '<li><a href="'+TTP.categoryPath(c.slug)+'">'+c.name+'</a></li>';
  }).join('');
})();
