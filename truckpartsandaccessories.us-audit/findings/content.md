# Content & on-page — truckpartsandaccessories.us

## Content quality: 45 / 100 · On-page: 55 / 100 · AI search readiness: 45 / 100

## Content (E-E-A-T)
- **Critical** — placeholder "Verified buyer" reviews on the homepage (see local.md #2).
- **High** — missing trust pages: About (who runs the yard, photos of the floor), Shipping, Returns/Warranty
  (referenced but 404), Contact. These are what a buyer of a $3,000 truck bed checks before paying by Zelle.
- **High** — 279 of 540 product descriptions under 300 characters; shared closing boilerplate across up to
  26 products. Lead with 2–3 unique sentences per product.
- **High** — category intros are 26–65 words. Add 150–250 words each: fitment notes (sensor vs non-sensor,
  SRW vs DRW, bed lengths), what "take-off" means for that part, and links to related categories.
- **Medium** — make-hub views (`/shop/?make=Ford`) have no unique copy; write one intro per make.

## On-page
- Homepage title/meta/H1 are good and static. Hero is now one centred H1; the fitment form moved to the header.
- Product titles average 96 chars (534/540 > 60); meta descriptions are a raw slice of the feed text. See
  ecommerce.md #4–5 for templates.
- Category titles claim "Ford, Chevy, GMC & Ram" even for make-agnostic categories (tool boxes, racks) —
  use the makes actually present in the category.
- Internal links: add an all-13-categories block on category pages and "goes with" cross-links on products
  (bumper → grille guard → tail lights).

## AI search readiness
- Product/category content is JS-rendered; most AI crawlers (GPTBot, ClaudeBot, PerplexityBot) do not run
  JavaScript, so they see an empty shell. Prerendering fixes this too.
- Fitment is machine-readable in Product JSON-LD (`isAccessoryOrSparePartFor`, `additionalProperty`) — good.
- Add short, quotable answer passages on the hub/category pages ("An OEM take-off bumper is …", "Will a
  2017 F-250 bumper fit a 2022?") — see CONTENT-BRIEF.md.
- `llms.txt` is optional and ignored by Google; low priority.
