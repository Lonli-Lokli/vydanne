---
task: vydanne/iap-text
reviewed: 2026-12-18
head: 7b7833e
base: b2ba580
session: 3fda0254-c068-4e2b-a58f-5ca0aea5702f
---

| id | verdict | evidence |
| --- | --- | --- |
| AC-1 | met | test AC-1: a dry run lists each product, language and field, live text beside new, and sends only reads (scripts/iap-asc.test.mjs:44); on Google Play the same in scripts/iap-play.test.mjs:54, inside push in scripts/iap-wiring.test.mjs:106 (no write sent, the would-be writes counted in `client.planned`); bin makes `iap` a dry run until --apply through `writes: true` on both stores (src/registry.mjs, asserted at scripts/iap-wiring.test.mjs:23) |
| AC-2 | met | test AC-2: --apply writes every language, and a second run writes nothing (scripts/iap-asc.test.mjs:63): the draft holds en-GB, de-DE and fr-FR, and the second run sends no non-GET call |
| AC-3 | met | test AC-3: an approved purchase gets its text in a new draft version, and the run says the old text stays on sale (scripts/iap-asc.test.mjs:91): POST of a new version, the approved VER-1 untouched, and the line "the text on sale stays version 1's until a person submits the new version" asserted |
| AC-4 | met | test AC-4: --apply writes the names and descriptions, prices stay as they were, and a second run writes nothing (scripts/iap-play.test.mjs:72): purchaseOptions and regionsVersion equal the recording after the write; the PATCH body is only packageName, productId and listings with updateMask=listings (scripts/iap-play.test.mjs:93); other languages kept in place (scripts/iap-play.test.mjs:108) |
| AC-5 | met | file scripts/iap-local.test.mjs:162: checkIapText throws IapTextError naming every cause at once; each cause has its own test: limits (scripts/iap-local.test.mjs:104), missing file (scripts/iap-local.test.mjs:96), product not in the store on each store (scripts/iap-asc.test.mjs:113, scripts/iap-play.test.mjs:133), config and file that differ (scripts/iap-local.test.mjs:127), unknown folder (scripts/iap-local.test.mjs:135); every one asserts no write was sent |
| AC-6 | met | file scripts/iap-wiring.test.mjs:96: push over the real sequencer with an app that has no purchases runs every step, iap included, prints "no in-app purchase text for the App Store", sends no inAppPurchase call and ends "push done"; iap is the third step of STEPS (src/commands/push.mjs, asserted at scripts/iap-wiring.test.mjs:83) |
| AC-7 | met | file scripts/iap-diff.test.mjs:16: `diff` on the App Store prints each differing product, language and field, live beside local, and counts 3; the same on Google Play at scripts/iap-diff.test.mjs:29; both send only GETs |
| AC-8 | met | file scripts/iap-wiring.test.mjs:134 (README.md, SKILL.md, --help in bin/vydanne.mjs and types/index.d.ts name the purchase files and push's iap step) and scripts/iap-wiring.test.mjs:147 (verify runs check:iap-local, -asc, -play, -wiring, -diff and they hold a test for each of AC-1 to AC-7); I ran `npm run verify` at 7b7833e myself: exit 0, 0 failures |
| AC-9 | met | test ${name} over purchase text with a voice error is refused (~/sources/gulnya/tools/voice/gate.test.mjs:34): `iap --apply` and `iap --apply --store google` over a description with an em dash exit 1 naming fastlane/iap/remove_ads/en-US/description.txt; gate.mjs maps `iap` to the listing gate; I ran the file at 1f8cd45d8: 6 of 6 pass. KatyaFM's vydanne.config.mjs calls the gate's guardRelease on every command |
| AC-10 | needs owner | KatyaFM's text exists in its 20 folders (~/sources/katyafm/fastlane/iap/app.kupalinka.katyafm.full/), but nothing has been written to either store yet: evidence/S-5/katyafm-dry.txt is a dry run with 38 App Store differences, and evidence/S-5/katyafm-play-diff.txt lists every Play language as local-only. Check: in ~/sources/katyafm, run `npx vydanne iap --apply` and `npx vydanne iap --store google --apply` (live store writes, the owner's call; Play's change is live at once), then `npx vydanne diff` and `npx vydanne diff --store google` show no purchase text that differs (src/iap/diff.mjs) |
| E-1 | met | test E-1: a purchase in review refuses the whole run, naming it, before any write (scripts/iap-asc.test.mjs:129): a purchase WAITING_FOR_REVIEW and a version IN_REVIEW are both named, and the other product's change is not written either |
| E-2 | met | test E-2: a write that fails halfway names the languages written, and a second run writes only the rest (scripts/iap-asc.test.mjs:147): written de-DE, left fr-FR, and the second run POSTs only fr-FR into the same draft; on Google Play the same per product at scripts/iap-play.test.mjs:160 |
| E-3 | met | file scripts/iap-local.test.mjs:96: a whitespace-only display_name.txt and an absent description.txt are both "missing or empty" |
| E-4 | met | file scripts/iap-local.test.mjs:78: on the App Store they fill he, id and no; on Play iw-IL, id and no-NO |
| E-5 | met | file scripts/iap-local.test.mjs:67: on both stores en-GB comes from the en-GB folder and en-US from en, with no refusal |
| E-6 | met | file scripts/iap-local.test.mjs:37: over KatyaFM's 20 folders, be is in Play's products and in no App Store product, with the line "be (Belarusian): the App Store has no such language ... goes to Google Play"; the run prints it (scripts/iap-asc.test.mjs:167) |
| E-7 | met | test E-7: a language in the store with no local file is left alone, never deleted (scripts/iap-asc.test.mjs:175): en-AU is never sent and no DELETE is made; on Play es-419 is sent back exactly as read, in its place (scripts/iap-play.test.mjs:108) |
| E-8 | met | file scripts/iap-local.test.mjs:143: with no files, en-GB on the App Store and en-US (google.defaultLocale) on Play come from the config, checked against the limits like a file |

## Findings
- AC-10: the only row still open. It waits on the live writes for KatyaFM, which only the owner should authorize. The dry runs in evidence/S-5 sent only GETs (51 and 1 requests).
- AC-4: the tests prove the request carries no price, but they run against a fake built from the research. Whether Google accepts a listings-only PATCH without purchaseOptions (U-7 in src/iap/play.mjs) is open until the first real `iap --store google --apply`. The writer reads the product back after each PATCH, so a dropped language or changed text would show up as an error naming it.
- AC-3: Apple's new version is read again after the POST (U-1), so whether or not Apple copies the old text, only the fields that differ get written. The real behaviour shows only on the first live App Store write.
- E-1: a product in review refuses the whole run even when its own text already matches the files. That is stricter than the line requires, and the refusal names the product.
- O-1 to O-5 are kept: no product is created (Play's PATCH has no allowMissing, and Apple's missing products are refused), nothing is submitted, and images stay out of `iap` (src/commands/iap.mjs names them as not written).

verdict: needs owner (AC-10)
