# Image SEO — truckpartsandaccessories.us

Checked 2026-12-28 against the local repo (`assets/img/`, excluding the orphaned
`_facebook/` scrape folder) and the image markup in `assets/site.js` (`TTP.shot`).

## Summary

| Metric | Status | Count |
|---|---|---|
| Image files served | — | 3,417 (159.7 MB on disk) |
| Product main photos | — | 1,705 (median 83 KB, max 197 KB, 768 px wide) |
| Product thumbnails | ✅ | 1,704 (median 15 KB, max 27 KB, 300 px) |
| Missing alt text | ✅ | 0 — every product shot gets the product name; extra views get "— view N of M" |
| Oversized (>200 KB) | ✅ | 0 |
| Main photos 100–200 KB | ⚠️ | 581 |
| Main photos under 800 px on the long side | ⚠️ | 872 of 1,705 |
| Format | ⚠️ | 3,374 JPEG, 36 WebP, 6 SVG, 1 PNG |
| Dimensions on `<img>` | ✅ | width always; height when measured (CSS aspect-ratio boxes cover the rest) |
| Lazy loading | ✅ | native `loading="lazy"` below the fold; hero/LCP image has `fetchpriority="high"` |
| srcset / sizes | ✅ | 300w + 768w on every product shot |
| Descriptive file names | ❌ | all product files are `<id>/<n>-main.jpg` |

## What works
- Alt text is generated from the product name and is unique per view. Decorative images (logo in the
  lockup, category tile backgrounds) correctly use `alt=""`.
- Responsive `srcset`, native lazy loading, `decoding="async"`, and a viewport-gated LCP preload on the homepage.
- Payment marks are local SVGs with alt text; `/assets/img/` is served `immutable` for a year.
- New `assets/img/og-default.jpg` (1200×630, 60 KB) fixes the social preview image that every page
  referenced but that did not exist.

## Findings

1. **Medium — 872 main photos are below 800 px.** Google Merchant Center accepts them (minimum 100×100) but
   recommends ≥ 800 px, and larger images are favoured in Shopping and image results. The source photos
   are the limit: re-export from the originals at 1200 px when you have them, keep 768w in the srcset.
   Do not upscale existing files — that adds bytes, not detail.
2. **Medium — JPEG only.** A 60-photo sample re-encoded to WebP (q80) saved **16%** (4.9 MB → 4.1 MB). That is
   worth doing in the image pipeline (`build/fetch_images.py`) with a `<picture>` WebP source and JPEG
   fallback, but it is a modest win, not urgent.
3. **Low — non-descriptive file names.** `10071/3-main.jpeg` carries no keyword. File names are a minor
   image-search signal. Renaming 3,400 immutable-cached files would break cached URLs, so only do it for
   new uploads: `<slug>-<n>.jpg`.
4. **Low — alt text could carry condition/finish.** e.g. "2019–2025 Ram 2500/3500 front bumper, Granite
   Crystal, OEM take-off — front view". Needs per-photo view labels the feeds don't provide; keep the current
   scheme until they exist.
5. **Info — IPTC metadata.** Not a ranking factor. Only relevant if any product images are AI-generated
   (Merchant Center requires `DigitalSourceType: trainedAlgorithmicMedia`). The catalogue photos are real
   photographs, so no action.

## Not run
The bundled optimisation scripts (`iptc_ai_label.py`, `render_page.py`) need the claude-seo runtime, which
is not installed on this machine (`/seo setup`). Image SERP analysis needs DataForSEO.
