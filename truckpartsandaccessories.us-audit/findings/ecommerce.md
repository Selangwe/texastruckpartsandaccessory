# E-commerce SEO — truckpartsandaccessories.us

Checked 2026-12-28. Scores reflect the **local working copy** (fixes made this session, not yet deployed).
The live site still serves the older template: raw `<title>Product | Texas Truck Parts</title>` and
`canonical="__SITE__/shop/"` on every product URL (verified with curl).

## Overall product-page score: 60 / 100

| Category | Weight | Score | Notes |
|---|---|---|---|
| Schema completeness | 25% | 80 | name, image, Offer (price, currency, availability, condition), sku, brand, shippingDetails, MerchantReturnPolicy. No reviews (correctly — none are real). Injected by JS only. |
| Title & meta | 15% | 40 | 534 of 540 product titles are over 60 chars (avg 96); meta description is the first 155 chars of the feed description, which for 210 products starts with a bare year range. |
| Image optimisation | 20% | 70 | Alt, srcset, lazy, dimensions all good; 872 main photos < 800 px; JPEG only. See `images.md`. |
| Content quality | 20% | 40 | 279 of 540 descriptions under 300 chars; closing boilerplate repeated across up to 26 products; no reviews on page. |
| Internal linking | 10% | 70 | Breadcrumb JSON-LD Home > Shop > Category > Product; related products by make/year; no cross-category "goes with" links. |
| Technical | 10% | 45 | Client-rendered: crawlers that don't run JS see one generic shell for all 540 products. |

## Fixed this session (in the working copy)
- Removed the wrong static canonical (`__SITE__/shop/`) from the product and category templates; JS now writes the per-URL canonical and og:url.
- Unknown product slugs no longer render product #1 with a 200 — they get `noindex` and redirect to a search for the slug's words.
- Product JSON-LD: no `offers` for unpriced items (an Offer without a price is invalid); `DamagedCondition` for scratch-and-dent;
  `brand` = real manufacturer or, for OEM take-offs, the truck maker (no invented "Ford OEM"); removed the fake `mpn`;
  inline `seller` (cross-page `@id` does not resolve); one `Vehicle` per make × model, no malformed `vehicleModelDate`; image fallback.
- `og-default.jpg` created — it was referenced site-wide and missing.

## Open findings

1. **Critical — prerender product and category pages.** Generate `product/<slug>/index.html` and
   `product-category/<slug>/index.html` at build time with real title, meta description, canonical, H1,
   price summary and Product JSON-LD in the raw HTML; keep the JS for interactivity. Merchant Center's
   crawler, Bing and most AI crawlers read raw HTML only.
2. **High — no returns/shipping policy page.** Product markup and copy reference
   `/return-warranty-claims-policy/`, which does not exist. Merchant Center requires a reachable returns page
   that matches `hasMerchantReturnPolicy` (30 days, who pays return freight, refund type).
3. **High — shipping claim vs feed.** *(AK/HI exclusion added to markup 2026-12-29; residential freight still open.)* Markup says free shipping to all of the US; the feed text says
   "free commercial shipping … residential extra on large items" and the site says "lower 48".
   Make the markup match the policy (lower-48 `addressRegion` list, or a non-zero residential rate for freight items).
4. **High — product title template.** `[Years] [Make] [Model] [Part] – [Colour] | Texas Truck Parts`, ≤ 60 chars where
   possible; drop the brand suffix when it would truncate.
5. **High — meta description template.** e.g. `OEM take-off 2019–2025 Ram 2500/3500 front bumper, Granite Crystal. In stock at $949, free shipping lower 48, 30-day fitment guarantee.`
6. **Medium — Google Merchant Center feed.** Export a feed from `build/generate_products.py` (TSV/XML) using the
   `/product/<slug>/` URLs; set `identifier_exists=no` for take-offs without GTIN/MPN; brand as above.
7. **Medium — duplicate-looking variants.** 129 slugs carry `-2`/`-3` suffixes with identical titles. Append a
   distinguishing token (colour, SKU) to the title/H1; keep URLs (they are indexed).
8. **Medium — description boilerplate.** Lead each description with 2–3 unique sentences (exact condition, what's
   included, photo notes) and move shared shipping/"why take-offs" copy into one collapsible block.
9. **Low — UCP profile.** `/.well-known/ucp` returns 404. Agentic checkout via the Universal Commerce Protocol
   requires a Merchant Center account and a real checkout; this store hands orders to a human, so it is not
   applicable yet — revisit after a Merchant Center feed exists.

## Not run
Google Shopping / Amazon pricing intelligence and keyword-gap analysis need DataForSEO credentials, which are
not configured. The bundled page renderer needs the claude-seo runtime (`/seo setup`).
