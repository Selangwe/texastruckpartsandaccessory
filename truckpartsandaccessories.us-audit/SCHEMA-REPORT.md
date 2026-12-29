# Schema report — www.truckpartsandaccessories.us

Checked 2026-12-29. I parsed the rendered JSON-LD in Chrome on the local build and checked the raw HTML on
the Vercel preview for PR #5. Every block is JSON-LD; the site uses no Microdata or RDFa.

## Score: 75 / 100 (was 70)

## Validation

| Page | Type | Status | Notes |
|---|---|---|---|
| Home | AutoPartsStore (LocalBusiness) | ✅ | Address, geo, hours (Sunday closed), areaServed, sameAs, logo, image, catalogue |
| Home | WebSite | ✅ | `@id` `/#website`, publisher `/#store` |
| Product | Product + Offer | ✅ | name, 6 images, brand, sku, Offer with price, USD, availability, condition, priceValidUntil, seller |
| Product | OfferShippingDetails | ✅ fixed | Free US shipping **plus** `doesNotShip` for AK/HI, matching "lower 48" |
| Product | MerchantReturnPolicy | ⚠️ | 30 days, by mail, buyer pays return freight. The policy page it mirrors does not exist yet. `returnShippingFeesAmount` is not given. |
| Product | BreadcrumbList | ✅ | Home > Shop > Category > Product |
| Product | FAQPage | ℹ️ | No rich result since 7 May 2026. Harmless, so kept; add no more. |
| Category | CollectionPage + ItemList | ✅ fixed | Order is now `ItemListUnordered` (was a "Descending" claim with no ranking). `isPartOf` now points at the `/#website` node. |
| Category | BreadcrumbList | ✅ | |
| All | Deprecated types | ✅ | No HowTo, SpecialAnnouncement, VehicleListing or ClaimReview |

Checked against the validation rules:
- `price` is a number with no currency symbol.
- `availability` and `itemCondition` use full schema.org URLs.
- `priceCurrency` is ISO 4217.
- `brand.name` is never empty, and is omitted when unknown.
- `priceValidUntil` is an ISO 8601 date.
- There is no `aggregateRating` or `review`, which is correct: there are no real reviews to mark up.

## Still open
1. **High — Product and Category JSON-LD is added by JavaScript only.** Raw HTML on the preview has none,
   and Google processes injected structured data later. Prerendering fixes this.
2. **High — publish `/return-warranty-claims-policy/`.** The markup and FAQ both describe it, and the URL is a 404.
3. **Medium — residential freight.** The page copy says "freight quoted on large items", but the markup
   says $0 everywhere in the lower 48. Either mark freight-class items with a non-zero or unpriced rate, or
   confirm shipping really is free. This is the owner's decision.
4. **Medium — geo pin.** The coordinates are the centre of the ZIP code. Replace them with the Google
   Business Profile pin once verified.
5. **Low — strikethrough "regular" price.** Leave `priceSpecification` / `ListPrice` out until the "regular"
   prices can be backed up. The competitor research could not support "40–60% below dealer".

## Generated
`generated-schema.json` has ready-to-paste snippets, with placeholders marked `[FILL: …]` for:
- the Google Business Profile link in the store `sameAs`
- a `MerchantReturnPolicy` with a fee amount
- a `ContactPage` / `AboutPage` for the trust pages
