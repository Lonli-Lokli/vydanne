# S-1 report: the two stores' purchase APIs read

## What I did

- I read Apple's App Store Connect OpenAPI spec 4.6.1 (downloaded 2026-12-18), Apple's guides to in-app purchase
  versions and the v2 migration, the status help pages, the error guide and the App Store language list. For Google I
  read the androidpublisher discovery document (revision 20261216), protobuf's FieldMask, AIP-134, Play's listing
  languages, and two outside reports (a casing bug and a patch-500 issue).
- I recorded KatyaFM's `app.kupalinka.katyafm.full` from both stores: 14 GET answers through vydanne's `Client` and
  `PlayClient` in dry run. The script refuses every method except GET, and none was sent. Ids are placeholders, and no
  key, token or account id is in the files (scanned).
- I wrote the call order each writer follows, a failure halfway included, and the rules S-2, S-3 and S-4 build.

## Findings S-2 to S-4 need first

- **AC-3**: Apple keeps an in-app purchase's text on a version. KatyaFM's purchase is `APPROVED` with one version,
  version 1 `APPROVED`. A change takes `POST /v1/inAppPurchaseVersions`, then a PATCH or POST of each localization
  on that draft. The old text stays on sale.
- **E-1**: `READY_FOR_REVIEW`, `WAITING_FOR_REVIEW`, `IN_REVIEW` and `ACCEPTED` versions, and a purchase that is
  `WAITING_FOR_REVIEW` or `IN_REVIEW`, refuse the run before any write. The full table is in stores.md.
- **AC-5**: Apple answers an unknown product with 200 and an empty `data`. Play answers 404.
- **Play paths**: the patch path is lowercase `onetimeproducts`, while get uses `oneTimeProducts`.
  `regionsVersion.version` is taken from the GET (KatyaFM's is `2026/01`), `allowMissing` is never sent, and the
  latency is left at its default. A change is live within minutes, with no review (D-6).
- **The listings patch**: whether it replaces the list or appends to it is undocumented. The rule is read, merge,
  write, then read back, with a body of `listings` only. It holds either way.
- **The plan's Play codes**: Play's codes are `id` and `no-NO`, not the plan's `in-ID` and `nb-NO`. Hebrew is
  `iw-IL`. The full table is in stores.md.
- **inappproducts**: KatyaFM's product answers the legacy API with 403 "Please migrate to the new publishing API".
  The writer uses `onetimeproducts` only.

## Files

- `research/stores.md`: the research, each finding with its source and date, the call order per store, and what
  stays unknown (U-1 to U-10).
- `research/recorded/`: 14 recorded answers and a README that indexes them.
- `evidence/S-1/record.mjs`: the GET-only recorder. Run it from an app's folder:
  `node <vydanne>/kirunak/tasks/iap-text/evidence/S-1/record.mjs <outDir> [productId]`.

## What is left

- Nothing in this step. S-3 and S-4 build their write answers (201, 409, a draft version, a purchase in review) by
  hand from stores.md's schemas, since a recording may not write.
- U-1, U-2, U-6 and U-7 are settled only by S-12's first real write (D-10), read back after it. U-9 (other apps'
  unmigrated products) is settled by a GET-only dry run per app.

## Attempt 2 (2026-12-18)

failure-1 named `steps/S-1/record.mjs`. It now lives in `evidence/S-1/record.mjs`, and its imports
(`../../../../../src/…`) resolve from there at the same depth. I re-checked the outputs: the 14 recorded JSON files
parse, a scan for tokens, key and issuer ids, emails and long numeric ids finds none, and the step folder holds only
kirunak's files and this step's records. No store was called in this attempt.
