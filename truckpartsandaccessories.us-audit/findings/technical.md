# Technical SEO — truckpartsandaccessories.us

Live checks with curl on 2026-12-28/29; code review of the local working copy.

## Score: 60 / 100 (working copy) — live site lower until deployed

## What works (live)
- http→https and apex→www: one 308 hop each. Unslashed URLs 308 to the slashed form. No redirect chains.
- `robots.txt` allows all and declares the absolute www sitemap. `sitemap.xml` returns 200, 557 slashed www URLs.
- Sitemap submitted to Google Search Console on 2026-12-28 (domain property): read successfully, 557 URLs discovered.
- HSTS on. Homepage, privacy and terms have static canonicals, titles, H1s and viewport meta.

## Fixed this session (working copy)
| Issue | Fix |
|---|---|
| Product/category raw HTML: canonical `__SITE__/shop/` on every URL (unresolved token, pointing all products at /shop/) | Static canonical/og:url removed; created per URL by script |
| Unknown product slugs answered 200 with product #1 (soft 404s) | `noindex` + redirect to `/shop/?q=<slug words>` |
| `/cart/` returned 404; canonical pointed at it | Rewrites for `/cart` and `/cart/`; links updated; canonical absolute |
| `/index.html` duplicate of `/` | 301 to `/` |
| Only HSTS set | Added `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options: SAMEORIGIN`, `Permissions-Policy`; HSTS `includeSubDomains` |
| `og-default.jpg` missing site-wide | Created (1200×630) |

## Verified on Vercel preview (2026-12-29)
Routes, redirects and security headers above all confirmed on the PR #5 preview. `interest-cohort`
removed from Permissions-Policy afterwards (retired feature; Chrome logged an error for it).

## Open
1. **Critical — client-side rendering of 553 of 557 sitemap URLs.** Prerender product and category pages
   at build time (see ACTION-PLAN Phase 1). Until then Google relies on its render queue for every title,
   description, H1, canonical and schema on those pages.
2. **High — `products.js` is 1.02 MB and render-blocking** on every page. It is now also used by the header
   search on every page, so it can't simply be dropped; add `defer` to the three tail scripts (they're already
   at the end of `<body>`, so the gain is parse priority) and, with prerendering, ship per-page data instead.
3. **Medium — sitemap has no `<lastmod>`.** Add it in `build/generate_products.py` from each product's
   updated date — only meaningful if it reflects real changes, not the build date.
4. **Medium — `.html` duplicates** (`/cart.html`, `/privacy.html`, `/terms.html`) still return 200. They carry
   canonicals, so low risk; `cleanUrls: true` would 308 them but should be tested on a preview deployment first.
5. **Medium — AdSense on cart/checkout.** Third-party script cost on the conversion pages; reserve ad slot
   heights wherever ads render to avoid CLS.
6. **Low — fonts from Google Fonts.** Self-hosting removes two cross-origin connections.

## Core Web Vitals
No field data available (no CrUX/PageSpeed key configured). Lab risks: LCP on product/category pages waits
for the 1 MB catalogue script; INP risk on filter clicks (mitigated by batched rendering); CLS risk from
injected content and ad slots. Field data will appear in Search Console → Core Web Vitals once traffic builds.
