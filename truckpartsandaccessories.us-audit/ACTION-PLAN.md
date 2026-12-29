# Action plan — truckpartsandaccessories.us

Ordered by dependency, not just severity. Each item: why it matters, what unblocks it, how you'd know it failed,
and what to watch.

## Status 2026-12-29
- Phase 0: PR #5 merged and live.
- Phase 1 item 1 (prerender) and Phase 2 item 5 (title/description templates): done in PR #7, verified on its
  Vercel preview. Also fixed there: `/shop/?make=…` canonical pointed at a non-existent category.
- Still open on the owner: placeholder reviews, Google Business Profile, returns/shipping pages, phone number.

## Phase 0 — Ship what's done (today)
- [x] **Deploy the working-copy changes** (canonical/soft-404/cart/schema/headers/og image/search/theme).
  *Fails if:* raw HTML of `/cart/` still 404s, or Search Console's URL Inspection shows "Duplicate, Google chose
  different canonical" for product URLs after re-crawl. *Watch:* Search Console → Pages → "Indexed" count.

## Phase 1 — Critical (week 1)
1. **Prerender product + category pages** (build step writes `product/<slug>/index.html` and
   `product-category/<slug>/index.html` with real head, H1, price, Product JSON-LD). Unblocks: Merchant Center
   feed crawl, AI-crawler visibility, LCP improvement. *Fails if:* `curl` of a product URL still shows
   "Product | Texas Truck Parts". *Watch:* indexed product pages climbing toward 540.
2. **Remove the placeholder "Verified buyer" reviews** or replace with real ones. *Fails if:* any review on the
   site can't be traced to a real customer. *Watch:* nothing to measure — this is risk removal.
3. **Create/verify Google Business Profile**; add its URL to `sameAs`. Unblocks: map-pack visibility, real
   reviews, verified geo pin. *Watch:* GBP Insights → searches/calls.
4. **Publish a Returns & Warranty page** at `/return-warranty-claims-policy/` (30 days, who pays freight,
   refund type) and a Shipping page; link from footer; make JSON-LD match. Unblocks: Merchant Center approval.

## Phase 2 — High impact (weeks 2–3)
5. Product title + meta description templates (ecommerce.md #4–5). *Watch:* Search Console CTR on product queries.
6. Shipping markup matches policy (lower-48 / residential freight).
7. Local: Houston-area phone as primary, service-area line + real map embed, reconcile hours, rename the
   Facebook page to the brand, link the eBay store.
8. Category intros 150–250 words + all-category link block; make-hub intros.
9. Build the hub page from `CONTENT-BRIEF.md`; then the comparison pages in `COMPETITOR-PAGES.md`.

## Phase 3 — Content & authority (month 2)
10. Citations with identical NAP: Bing Places, Apple Business Connect, Yelp, BBB, chambers.
11. Earned links: Ranch Hand and Tough Country dealer locators (you sell both lines), truck-forum vendor sections.
12. Google Merchant Center feed from `build/generate_products.py` (`identifier_exists=no` for take-offs).
13. Unique opening sentences for the 279 thin product descriptions, highest-price items first.
14. Re-export main photos at 1200 px where originals exist; add WebP in the image pipeline (~16% smaller).

## Phase 4 — Monitor (ongoing)
- Search Console weekly: Pages (indexed vs. not), Sitemaps, Core Web Vitals (field data appears with traffic),
  Merchant listings / Product snippets enhancement reports, Links report (first real backlink data).
- Re-run `/seo audit` after Phase 1 ships. Run `/seo setup` first so the bundled renderer and scripts work,
  and add free Moz/Bing keys (`/seo backlinks setup`) for a scoreable backlink profile.
