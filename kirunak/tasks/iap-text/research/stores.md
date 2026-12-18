# vydanne/iap-text S-1: the two stores' purchase APIs

I read every source on 2026-12-18 unless a line gives another date. Findings cite the source list at the end in
brackets, `[R]` being this step's own recording (`recorded/`, its README). A line marked **rule** is what S-3 or S-4
builds. A line marked **unknown** is listed again at the end, with what settles it.

## App Store Connect

### The calls

Apple's spec 4.6.1 lists every call below, and none carries a `deprecated` flag in it [A1]. Apple's guides do mark
the pre-4.4.1 calls deprecated, as noted beside them [A2, A4].

- **Find the purchase**: `GET /v1/apps/{appId}/inAppPurchasesV2?filter[productId]=<id>&include=versions&limit[versions]=50`
  [A1, A2]. It returns `data[]` of `inAppPurchases`, with attributes `name` (the reference name, not the
  customer's), `productId`, `inAppPurchaseType`, `state`, `reviewNote`, `familySharable` and `contentHosting`. The
  versions come in `included[]` as `inAppPurchaseVersions` with `version` (an integer) and `state` [A1, R:
  asc-iaps-by-product]. An unknown productId gives **200 with `data: []`**, not a 404 [R: asc-iaps-missing-product].
  **Rule**: an empty `data` refuses the run before any write, naming the product (AC-5).
- **The versions**: `GET /v2/inAppPurchases/{id}/versions`. Apple says this answer lets a caller "find the current
  draft, the most recently approved version, and any versions currently in review" [A3; R: asc-iap-versions].
- **The live text**: `GET /v1/inAppPurchaseVersions/{versionId}/localizations?limit=200`. It returns
  `inAppPurchaseLocalizations`, each with `id` and attributes `name`, `locale` and `description` [A1, R]. This read
  has no `state` attribute. The deprecated `GET /v2/inAppPurchases/{id}/inAppPurchaseLocalizations` [A4] returns
  the same ids, with a `state` added (`PREPARE_FOR_SUBMISSION`, `WAITING_FOR_REVIEW`, `APPROVED` or `REJECTED`)
  [A1, A7; R: both files carry `LOC-1`]. **Rule**: read through the version, as Apple's migration guide says [A4].
- **Make a version**: `POST /v1/inAppPurchaseVersions`, with body
  `{"data":{"type":"inAppPurchaseVersions","relationships":{"inAppPurchase":{"data":{"type":"inAppPurchases","id":"<iapId>"}}}}}`.
  It returns 201 with `version` and `state: PREPARE_FOR_SUBMISSION`. Its other answers are 400, 401, 403, 409, 422
  and 429 [A1, A3]. Apple describes it as "Create a draft version of an In-App Purchase, capturing its current
  localized metadata and review images" [A5].
- **Add a language**: `POST /v2/inAppPurchaseLocalizations`, with body
  `{"data":{"type":"inAppPurchaseLocalizations","attributes":{"locale","name","description"},"relationships":{"version":{"data":{"type":"inAppPurchaseVersions","id":"<versionId>"}}}}}`.
  `name` and `locale` are required, and `description` may be null. It returns 201, or 400, 401, 403, 409, 422 or 429
  [A1, A3]. The relationship is `version`, not `inAppPurchaseV2`, and that is the whole difference from the
  deprecated `POST /v1/inAppPurchaseLocalizations` [A4].
- **Change a language**: `PATCH /v2/inAppPurchaseLocalizations/{id}`, with body
  `{"data":{"type":"inAppPurchaseLocalizations","id":"<locId>","attributes":{"name"?,"description"?}}}`. The locale
  cannot be changed. It returns 200, or 400, 401, 403, 404, 409, 422 or 429 [A1].
- **Remove a language**: `DELETE /v2/inAppPurchaseLocalizations/{id}` exists [A1]. **Rule**: never call it (E-7).
- **Limits**: a name of 2 to 30 characters and a description of up to 45 [notes.md, Apple help read 2026-12-16; D-3].

### States (E-1, AC-3)

The purchase's `state` [A1, A6] is one of `MISSING_METADATA`, `WAITING_FOR_UPLOAD`, `PROCESSING_CONTENT`,
`READY_TO_SUBMIT`, `WAITING_FOR_REVIEW`, `IN_REVIEW`, `DEVELOPER_ACTION_NEEDED`, `PENDING_BINARY_APPROVAL`,
`APPROVED`, `DEVELOPER_REMOVED_FROM_SALE`, `REMOVED_FROM_SALE` or `REJECTED`. Apple's help says that in Ready for
Review, Waiting for Review and In Review "you can edit only the reference name, pricing, and availability" [A6].

The version's `state` [A1, A3] is one of `PREPARE_FOR_SUBMISSION`, `READY_FOR_REVIEW`, `WAITING_FOR_REVIEW`,
`IN_REVIEW`, `ACCEPTED`, `APPROVED`, `REPLACED_WITH_NEW_VERSION`, `REJECTED` or `DEVELOPER_REJECTED`. Apple's guide
says: "PREPARE_FOR_SUBMISSION: The version is open for editing. You can add, change, or remove localizations", and
"Versions are read-only after creation. To change a version's contents, create a new version" [A3]. Its migration
guide adds: "When you need to change any localization or image, you create a new version rather than editing the
live product" [A4].

**Rule, the version the writer acts on**: the newest version, the one with the highest `version` that is not
`REPLACED_WITH_NEW_VERSION`.

| Newest version's state | Writer |
|---|---|
| `PREPARE_FOR_SUBMISSION` | fills that draft |
| `APPROVED` | makes a new version (POST) and fills it, then prints that the old text stays on sale until a person submits the new version (AC-3) |
| `READY_FOR_REVIEW`, `WAITING_FOR_REVIEW`, `IN_REVIEW`, `ACCEPTED` | **refuses before any write in the whole run**, naming the product and the state (E-1). Accepted means it waits for other items in its submission [A6] |
| `REJECTED`, `DEVELOPER_REJECTED` | makes a new version (POST); a 409 refuses, naming the state (**unknown** U-2) |
| no version at all | makes one (POST) |

The parent purchase's `WAITING_FOR_REVIEW` or `IN_REVIEW` also refuses (E-1). Every product is checked before the
first write, so one product in review stops the run before anything is written.

KatyaFM at recording: the purchase is `APPROVED` with one version, version 1 `APPROVED`, so it takes the AC-3 path.
Its purchase was made before 4.4.1, and Apple gave it a version 1 anyway [R: asc-iap-versions].

### Errors (refused writes)

An answer outside the 200s carries `{ "errors": [{ id, status, code, title, detail, source?, meta? }] }`. `status`
is a string. `code` is hierarchical (`ENTITY_ERROR.ATTRIBUTE.INVALID`), and Apple asks callers to match it by
prefix [A1, A9]. 409 means "the JSON data you have provided conflicts with rules enforced by the API" [A9b]. 403
`FORBIDDEN_ERROR` is a role or a business rule [A9]. vydanne already meets `ENTITY_ERROR.ATTRIBUTE.INVALID.INVALID_STATE`
on app-info PATCHes in a dead state (`src/client.mjs:9-12`). Apple does not list the exact codes for a localization
write on a locked version (**unknown** U-3). **Rule**: a write that is not 2xx stops the run and prints
`status code: detail` from `errors[0]`, with what was written before it (E-2).

### Languages (E-6)

Apple has 50 App Store languages. Their names [A8] match one to one the 50 codes in `src/locales.mjs` `VALID`.
Belarusian is not among them, and Belarus's own entry is English (U.K.) [A8]. An in-app purchase localization's
`locale` is a plain string in the spec [A1], and the recorded `en-GB` [R] is in `VALID`. **Rule**: an in-app
purchase takes the same 50 codes as `VALID`, mapped through `UI_TO_ASC` and the app's `localeMap` as for the listing.
`be` is skipped with a line (E-6). That in-app purchases take exactly this list is **unknown** (U-4).

### The App Store writer's call order

1. `findApp` (existing), then for each product: GET inAppPurchasesV2 filtered by productId with `include=versions`.
   An empty answer refuses (AC-5).
2. For each product, find the newest version and act by the table. Every refusal (E-1) is collected, and the run
   stops before any write if there is one.
3. Read the live text: GET the version's localizations. For a version made in this run, read again after the POST
   instead of assuming the copy Apple describes [A5] (**unknown** U-1).
4. For each store locale of the local text: the same name and description, skip; a different one, PATCH only the
   fields that differ; a locale missing from the version, POST it with the version relationship. A store locale with
   no local text is never touched (E-7). A run with nothing to change sends nothing and makes no version (AC-2). The
   version POST happens only when at least one field differs.
5. **Dry run**: `Client`'s dry run returns `dry-run-<n>` as the id of a planned POST (`src/client.mjs:58`). The writer
   must not GET a planned id. In a dry run, the planned new version counts as holding the approved version's text, so
   the plan shows only the locales whose text changes.
6. **Failure halfway (E-2)**: Apple has no transaction, and every request takes effect alone. The writer stops at the
   first refused write and prints the locales written and those left. A second run finds the draft version from the
   first (`PREPARE_FOR_SUBMISSION`), skips what is equal, and writes only the rest. It makes no second version.

## Google Play

### The calls

Every call here is from the discovery document, revision 20261216 [G1], which is the reference page's text [G2].

- **get**: `GET /androidpublisher/v3/applications/{packageName}/oneTimeProducts/{productId}`. It returns
  `OneTimeProduct` [G1, R]. An unknown product gives **404** `NOT_FOUND`, with "One-time product not found for
  package name … and product ID …" [R: play-onetimeproduct-missing]. **Rule**: a 404 refuses before any write (AC-5).
- **patch**: `PATCH /androidpublisher/v3/applications/{packageName}/onetimeproducts/{productId}`. The path is
  **lowercase** here, where get, list and the batch calls use `oneTimeProducts` [G1]. One tool got Google's HTML 404
  from the wrong case [G5]. Its body is a `OneTimeProduct`, and so is its answer. The query parameters [G1]:
  - `updateMask` (required): "The list of fields to be updated". **Rule**: `listings` and nothing else.
  - `regionsVersion.version` (required). Using a version older than the latest still succeeds [G1]. **Rule**: send
    the `regionsVersion.version` the GET returned. KatyaFM's is `2026/01` [R].
  - `allowMissing` (optional): when it is true and the product does not exist, the product is created and the mask is
    ignored [G1]. **Rule**: never send it, since products are not created (O-1).
  - `latencyTolerance` (optional), `LATENCY_SENSITIVE` when unset: "propagate to clients within several minutes on
    average and up to a few hours in rare cases", limited to 7,200 updates per app per hour. `LATENCY_TOLERANT`
    propagates "within 24 hours" [G1]. **Rule**: leave it unset.
- **OneTimeProduct** [G1]: `packageName` and `productId` (both required and immutable), `listings[]` (required, "Must
  not have duplicate entries with the same language_code"), `purchaseOptions[]` (required, where the prices live),
  `regionsVersion` (output only), `offerTags`, `taxAndComplianceSettings` and `restrictedPaymentCountries`.
- **OneTimeProductListing** [G1]: `languageCode` (BCP-47), `title` of 55 characters at most, and `description` of
  200 at most. These are D-3's limits.

### Does a patch of `listings` replace the list? (AC-4, E-7)

The reference does not say [G1, G2]. AIP-134 does not say [G4]. Protobuf's FieldMask says: "If a repeated field is
specified for an update operation, new values will be appended to the existing repeated field in the target
resource" [G3, field_mask.proto:88-90]. Google's own resource forbids duplicate language codes [G1]. No sample or
open issue answered it (search 2026-12-18; Google's issue tracker needs a sign-in). **Unknown** U-6.

**Rule, which holds either way: read, merge, write, read back.** GET the product. Take its `listings`, replace the
entry of each language that has local text, and keep every other entry as it came, in the order it came. Add the
local languages it lacks at the end. If the merged list equals the live one, send nothing (AC-4's second run).
Otherwise PATCH with `updateMask=listings`, and a body of `packageName`, `productId` and the merged `listings`, and
no `purchaseOptions`. The test S-4 plans, that the body carries no price, holds by this. If the store replaces, the
merged list is the result. If it appends, the duplicate codes are refused with an error, and nothing is lost. Then
GET again and compare: a live language that is missing, or text that differs, is an error naming it. Whether Google
accepts a body without `purchaseOptions` under that mask is **unknown** (U-7). The fields outside a mask are ignored
by protobuf's rule [G3], but the schema calls `purchaseOptions` required.

### Is a change live at once? (D-6)

Yes, with no review. `monetization.onetimeproducts` has no submit or commit call, only get, list, patch, delete
and the batch calls [G1]. One-time products also sit outside edits (`src/play/client.mjs` gates only an edit's
commit). The default latency spreads a change to buyers in minutes, and in rare cases a few hours [G1]. **Rule**: the
dry run and the write both print that the change is live on Google Play at once, and reaches buyers within minutes.

### inappproducts (the older API)

`inappproducts.*` carries no deprecation flag in the discovery document [G1]. Google's July 2025 post says
`inappproducts` is "not supported with the new model" but keeps working "as long as PBL 7 is supported". A product,
once converted, "can only be managed through the new Play Developer API or Play Developer Console" [G6, read through
a search summary]. KatyaFM's product answers `GET …/inappproducts/{sku}` with **403 "Please migrate to the new
publishing API."** [R: play-inappproduct-legacy]. **Rule**: the writer uses `onetimeproducts` only, and has no
inappproducts path. A product it cannot read refuses, naming it. Whether `onetimeproducts` reads an unmigrated product
of another app is **unknown** (U-9). Google says existing products got a backwards compatible purchase option at
launch [G6], and KatyaFM's `buy` option is `legacyCompatible: true` [R].

### Languages (E-4)

Play's store-listing languages and codes [G7] include `ar`, `be`, `bn-BD`, `de-DE`, `en-GB`, `en-US`, `es-419`,
`es-ES`, `es-US`, `fr-FR`, `hi-IN`, `id`, `it-IT`, `iw-IL` (Hebrew), `ja-JP`, `ko-KR`, `no-NO` (Norwegian),
`pl-PL`, `pt-BR`, `ru-RU`, `tr-TR`, `uk`, `ur` and `zh-CN`, among others. **This corrects the plan's examples**:
Play's Indonesian is `id`, not `in-ID`, and its Norwegian is `no-NO`, not `nb-NO`. Hebrew is `iw-IL`. KatyaFM's own
Play listing folders, which `fill --store google` pushes today, use `id`, `iw-IL`, `ar`, `be`, `uk` and `ur` as
written (`~/sources/katyafm/fastlane/metadata/android`).

**Rule, the Play table**:

| Folders | Play code |
|---|---|
| `he`, `iw` | `iw-IL` |
| `id`, `in` | `id` |
| `no`, `nb` | `no-NO` |
| `ar` | `ar` |
| `be` | `be` |
| `bn` | `bn-BD` |
| `de` | `de-DE` |
| `es` | `es-ES` |
| `fr` | `fr-FR` |
| `hi` | `hi-IN` |
| `it` | `it-IT` |
| `ja` | `ja-JP` |
| `ko` | `ko-KR` |
| `pl` | `pl-PL` |
| `pt` | `pt-BR` |
| `ru` | `ru-RU` |
| `tr` | `tr-TR` |
| `uk` | `uk` |
| `ur` | `ur` |
| `zh` | `zh-CN` |
| `en` | `en-US` |

The app's config fills several codes from one folder (D-5: KatyaFM's `en` fills `en-GB` and `en-US`, and its Play
listing also has `es-419`). Belarusian goes to Play (E-6). Whether a one-time product takes exactly the
store-listing list is **unknown** (U-8). The schema says only "BCP-47" [G1].

### The Play writer's call order

1. For each product: GET `oneTimeProducts/{id}`. A 404 refuses before any write (AC-5).
2. Merge as above. Equal lists send nothing.
3. **Own dry-run guard**: `PlayClient.req` has none, so the writer itself refuses to send a PATCH in a dry run, and
   prints per language and field the live text beside the new. A language with no local text is not printed as a
   change (E-7).
4. `--apply`: PATCH each product in turn (lowercase path, `updateMask=listings`, `regionsVersion.version` from the
   GET), then GET to read it back.
5. **Failure halfway (E-2)**: each product's PATCH is whole, with all its languages in one request, so a failure
   falls between products. The writer stops, prints the products and languages written and the rest. A second run
   finds the written ones equal and patches only the rest. A 5xx counts as a failure: issue 552666768 reports this
   patch giving HTTP 500 to every request since 2026-08-25. Only its title can be read without signing in, and its
   status is unknown [G8].

## What stays unknown

Each is settled by S-12's first real write (D-10), reading the store back after it, unless a line says otherwise.

- **U-1** Does a new App Store version copy the approved localizations, as "capturing its current localized
  metadata" says [A5]? The writer re-reads after the POST, so it is right either way. Only the dry run's plan
  assumes the copy.
- **U-2** Can a version be made while the newest is `REJECTED`, `DEVELOPER_REJECTED` or `ACCEPTED`, or while a
  draft already exists (409)? The writer reuses a draft and refuses on 409, naming the state.
- **U-3** The exact Apple error codes for a refused localization write. The writer prints whatever `errors[0]` says.
- **U-4** Whether App Store in-app purchases take exactly the 50 App Store listing languages.
- **U-5** Whether `filter[productId]` takes a comma list. The writer makes one GET per product.
- **U-6** Whether a Play patch of `listings` replaces the list or appends to it. Read, merge, write and read back
  holds either way.
- **U-7** Whether Play accepts a patch body without `purchaseOptions` under `updateMask=listings`. If not, the
  fallback is the whole product as read, with only `listings` changed, and S-4's no-price test changes to "prices
  equal to the read".
- **U-8** Which language codes a one-time product listing accepts, against the store-listing list.
- **U-9** Whether `onetimeproducts` reads a product never migrated (Niva, Uharu, Asilak and Vinto). A GET-only dry run
  on each app settles it before their first write.
- **U-10** Whether issue 552666768 (patch 500s) is fixed.

## Sources (all read 2026-12-18)

- [A1] App Store Connect API OpenAPI specification 4.6.1 (file dated 2026-11-19),
  https://developer.apple.com/sample-code/app-store-connect/app-store-connect-openapi-specification.zip
- [A2] Managing In-App Purchases, https://developer.apple.com/documentation/appstoreconnectapi/managing-in-app-purchases
- [A3] Working with In-App Purchase versions, https://developer.apple.com/documentation/appstoreconnectapi/working-with-in-app-purchase-versions
- [A4] Migrating In-App Purchase metadata to v2, https://developer.apple.com/documentation/appstoreconnectapi/migrating-in-app-purchase-metadata-to-v2
- [A5] Create an In-App Purchase version, https://developer.apple.com/documentation/appstoreconnectapi/post-v1-inapppurchaseversions
- [A6] In-App Purchase statuses, https://developer.apple.com/help/app-store-connect/reference/in-app-purchases-and-subscriptions/in-app-purchase-statuses
- [A7] In-App Purchase localization statuses, https://developer.apple.com/help/app-store-connect/reference/in-app-purchases-and-subscriptions/in-app-purchase-localization-statuses
- [A8] App Store localizations, https://developer.apple.com/help/app-store-connect/reference/app-information/app-store-localizations
- [A9] Parsing the error response code, https://developer.apple.com/documentation/appstoreconnectapi/parsing-the-error-response-code ;
  [A9b] About the HTTP status code, https://developer.apple.com/documentation/appstoreconnectapi/about-the-http-status-code
- [G1] Google Play Developer API discovery document v3, revision 20261216, https://androidpublisher.googleapis.com/$discovery/rest?version=v3
- [G2] monetization.onetimeproducts reference, https://developers.google.com/android-publisher/api-ref/rest/v3/monetization.onetimeproducts
- [G3] field_mask.proto, lines 79-94, https://github.com/protocolbuffers/protobuf/blob/main/src/google/protobuf/field_mask.proto
- [G4] AIP-134 Standard methods: Update, https://google.aip.dev/134
- [G5] gpc issue 107, the one-time product write path's casing, https://github.com/yasserstudio/gpc/issues/107
- [G6] Android Developers Blog, July 2025, "New tools to help drive success for one-time products", https://android-developers.googleblog.com/2025/07/new-tools-to-help-drive-success-for-one-time-products.html (through a search summary; the page was not opened)
- [G7] Play Console Help, languages for store listings, https://support.google.com/googleplay/android-developer/answer/9844778
- [G8] Google Issue Tracker 552666768, https://issuetracker.google.com/issues/552666768 (title only; the page needs a sign-in)
- [R] This step's recording, `recorded/` (README there), made 2026-12-18 with GET calls only.
