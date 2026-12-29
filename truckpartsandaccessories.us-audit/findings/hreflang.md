# Hreflang / international — truckpartsandaccessories.us

Checked 2026-12-29.

## Summary
- Pages scanned: 6 templates (index, category, product, cart, privacy, terms), covering 557 sitemap URLs
- Language versions found: 1 (English, US)
- hreflang tags: none, in the HTML or in the sitemap
- Issues: 0

## Verdict: no hreflang needed
The site is one English-language store that ships within the US (lower 48) and sells in USD. There are
no alternate language or regional versions, so there is nothing to point hreflang at. A lone
self-referencing `en-US` tag adds nothing. Every page already declares its language correctly:
`<html lang="en">` and `og:locale` `en_US`.

The location signals Google uses are already in place:
- a `.us` domain
- a Sugar Land, TX address in the `AutoPartsStore` JSON-LD
- prices in USD with `priceCurrency` `USD`
- a planned Google Business Profile, which is the strongest local signal

## When to revisit
Only if a Spanish-language version is added. Houston is a large Spanish-speaking market, so this is a
plausible future step. Recommended setup then:
- put it at `/es/...` with translated templates, not machine-translated product text
- tag each page with `en-US`, `es-US` and `x-default` (pointing at the English page), with return tags on both versions
- put the tags in the sitemap rather than the HTML, because product and category heads are built by JavaScript today
- the hreflang URLs must match each page's canonical exactly, including the trailing slash
