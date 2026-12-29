# Full SEO audit — www.truckpartsandaccessories.us

**Date:** 2026-12-28 · **Business type:** E-commerce + local (hybrid: Sugar Land, TX yard with pickup, ships to the lower 48)
**Scope:** live site (curl) and the local working copy. Scores are for the **working copy**, which includes
fixes made this session that are not yet deployed.

## SEO Health Score: 56 / 100 (55.8 → 56.3 after the schema fixes; still rounds to 56)

| Category | Weight | Score |
|---|---|---|
| Technical SEO | 22% | 60 |
| Content quality | 23% | 45 |
| On-page SEO | 20% | 55 |
| Schema / structured data | 10% | 75 |
| Performance (CWV, lab estimate) | 10% | 60 |
| AI search readiness | 10% | 45 |
| Images | 5% | 75 |

Separate scores (not in the weighted total): product-page e-commerce 60/100, local ~35/100,
backlinks **INSUFFICIENT DATA (0/7 factors)**.

## Top 5 critical issues
1. 553 of 557 sitemap URLs are rendered client-side; raw HTML is one generic shell (prerender them).
2. Placeholder "Verified buyer" reviews on the homepage.
3. No Google Business Profile linked.
4. Returns/warranty page referenced in product data and markup does not exist.
5. Live site still serves `canonical="__SITE__/shop/"` on every product URL — fixed in PR #5 and confirmed on its Vercel preview; needs merging.

## Top 5 quick wins
1. Deploy the working copy (fixes canonical, soft 404s, `/cart/` 404, schema errors, missing OG image, security headers).
2. Remove the placeholder reviews.
3. Add a visible service-area line + real Google Maps embed to the yard section.
4. Rename the Facebook page to the brand; link the eBay store; add GBP to `sameAs`.
5. Shorter product title template (534 of 540 truncate today).

## Done this session
- Sitemap submitted in Search Console (557 URLs discovered).
- Canonical/og:url placeholders removed from product & category templates; per-URL values set by script.
- Soft-404 handling for unknown product slugs; `/cart/` route; `/index.html` → `/`; security headers.
- Product JSON-LD corrected (offers, condition, brand, mpn, seller, vehicles, image fallback); LocalBusiness hours
  and areaServed fixed; WebSite node added; email moved to the domain address.
- `og-default.jpg` created. Header search (keyword + fitment) on every page; `/shop/?q=` search results (noindex).

## Verified on the Vercel preview (PR #5, 2026-12-29)
- `/cart/` 200; `/cart` → 308 `/cart/`; `/index.html` → 308 `/`.
- Headers present: `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options: SAMEORIGIN`, `Permissions-Policy`, HSTS `includeSubDomains`.
- Product raw HTML: no static canonical (the `__SITE__/shop/` bug is gone); script writes it.
- `truckpartsandaccessories.us-audit/` is 404 — excluded from the deploy.
- Fixed after the check: `interest-cohort` removed from Permissions-Policy (Chrome logged it as an
  unrecognised feature); category ItemList order + isPartOf; product shipping now excludes AK/HI.
- Still expected: unknown product slugs return HTTP 200 (the page sets noindex and redirects in JS);
  `.html` duplicates return 200 with canonicals.

## Detail
- Schema validation — `SCHEMA-REPORT.md`, snippets in `generated-schema.json`
- Hreflang — `findings/hreflang.md` (none needed: single English/US site)
- Technical — `findings/technical.md`
- Schema — `findings/schema.md`
- Content & on-page & AI readiness — `findings/content.md`
- Local — `findings/local.md`
- E-commerce — `findings/ecommerce.md`
- Images — `findings/images.md`
- Backlinks — `findings/backlinks.md`
- Competitor/comparison pages — `COMPETITOR-PAGES.md`
- Content brief — `CONTENT-BRIEF.md`
- Prioritised plan — `ACTION-PLAN.md`

## Limits of this audit
- The claude-seo runtime is not installed (`/seo setup`), so the bundled renderer, Lighthouse, screenshots and
  PDF report script were not run. Findings come from curl, code review and in-browser checks.
- No Google API, Moz, Bing or DataForSEO credentials: no CrUX field data, no GSC performance data, no
  backlink metrics, no Shopping/Amazon pricing data.
