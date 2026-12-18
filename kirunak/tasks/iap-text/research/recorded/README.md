# Recorded store answers: KatyaFM's `app.kupalinka.katyafm.full`, 2026-12-18

Recorded by `evidence/S-1/record.mjs`, run from `~/sources/katyafm` through vydanne's `Client` and `PlayClient`, both
with `dryRun: true`. The script makes GET calls only, refuses anything else, and stops if the App Store client
planned a write. Each file is `{ name, method, path, status, body, recorded }`, where `body` is the store's JSON
exactly as it came back. Every store id is replaced by a stable placeholder (`APP-1` is the app, `IAP-1` the
purchase, `VER-1` the version, `LOC-1` the localization), the same in every file and in each path. No key, token,
key id, issuer id or service-account field is in any file (scanned 2026-12-18).

State at recording: on the App Store the purchase is `APPROVED` and has one version (version 1, `APPROVED`) with
one localization (`en-GB`). On Play it is migrated to `monetization.onetimeproducts`, with one listing (`en-GB`),
one purchase option `buy` (legacyCompatible, 174 regional prices) and `regionsVersion.version` `2026/01`.

| File | Call | Status | Use |
|---|---|---|---|
| asc-app.json | GET /v1/apps?filter[bundleId] | 200 | find the app (primaryLocale en-GB) |
| asc-iaps-by-product.json | GET /v1/apps/{id}/inAppPurchasesV2?filter[productId]&include=versions | 200 | find the purchase and its versions in one call |
| asc-iaps-all.json | GET /v1/apps/{id}/inAppPurchasesV2 | 200 | every purchase of the app |
| asc-iaps-missing-product.json | same, unknown productId | 200 | `data: []`, which is what "not in the store" looks like (AC-5) |
| asc-iap.json | GET /v2/inAppPurchases/{id} | 200 | the purchase alone |
| asc-iap-versions.json | GET /v2/inAppPurchases/{id}/versions | 200 | versions and their states (AC-3, E-1) |
| asc-version-VER-1-localizations.json | GET /v1/inAppPurchaseVersions/{id}/localizations | 200 | the live text per locale |
| asc-version-VER-1.json | GET /v1/inAppPurchaseVersions/{id}?include=localizations | 200 | one version with its localizations included |
| asc-localization-LOC-1.json | GET /v2/inAppPurchaseLocalizations/{id} | 200 | one localization read alone |
| asc-iap-localizations-deprecated.json | GET /v2/inAppPurchases/{id}/inAppPurchaseLocalizations | 200 | the deprecated read. It returns the same id `LOC-1` and adds `state` |
| play-onetimeproduct.json | GET /applications/{pkg}/oneTimeProducts/{productId} | 200 | the whole product, so a test can check that prices survive (AC-4) |
| play-onetimeproducts-list.json | GET /applications/{pkg}/oneTimeProducts | 200 | the list |
| play-onetimeproduct-missing.json | GET of an unknown productId | 404 | `NOT_FOUND`, which is what "not in the store" looks like (AC-5) |
| play-inappproduct-legacy.json | GET /applications/{pkg}/inappproducts/{sku} | 403 | "Please migrate to the new publishing API.": the legacy API refuses a migrated product |

These files do not cover any write answer (201, 409, 422, a Play PATCH response), a draft version, or a
purchase in review. S-3 and S-4 build those fixtures by hand from the schemas in `../stores.md`, and say so in their
tests.
