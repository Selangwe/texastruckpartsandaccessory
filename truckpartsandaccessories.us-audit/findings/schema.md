# Structured data — truckpartsandaccessories.us

## Score: 70 / 100 (working copy)

## Present
- Homepage: `AutoPartsStore` (LocalBusiness) with address, geo, hours, areaServed, sameAs, logo, image,
  hasOfferCatalog; **new** `WebSite` node referencing the store by `@id`. Both validated as JSON.
- Product pages (JS): `Product` + `Offer` + `OfferShippingDetails` + `MerchantReturnPolicy`, `BreadcrumbList`,
  `FAQPage` (no SERP feature since 7 May 2026 — left in place, harmless; do not expand).
- Category pages (JS): `CollectionPage` + `ItemList` (30 items) + `BreadcrumbList`.

## Fixed this session
- Sunday `opens/closes 00:00` (read as open 24h) removed — closed days are expressed by omission.
- areaServed: added Missouri City, Richmond, Stafford, Fort Bend County.
- Email → support@truckpartsandaccessories.us.
- Product: no `offers` for unpriced items; `DamagedCondition` for scratch-and-dent; real/OEM-maker brand, no
  invented "X OEM" brand; fake `mpn` removed; inline seller; Vehicle per make × model; image fallback.

## Open
1. **High — emit JSON-LD in raw HTML** for products and categories (comes with prerendering).
2. **High — shipping/returns markup must match a real policy page** (see ecommerce.md #2–3).
3. **Medium — category `ItemList`**: `itemListOrder` "Descending" with no defined order → use `ItemListUnordered`
   or drop; `numberOfItems` is the full count while 30 are listed (fine, but be consistent). Point
   `isPartOf` at `{"@id": ".../#website"}` now that the WebSite node exists.
4. **Medium — geo coordinates are the ZIP centroid** (flagged in `assets/config.js`). Replace with the GBP pin.
5. **Low — strikethrough pricing**: add `priceSpecification` with `priceType: ListPrice` from `regPrice`.
6. **Do not add** `AggregateRating`/`Review` until real reviews exist. Never add HowTo.
