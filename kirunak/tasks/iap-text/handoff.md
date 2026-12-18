# Handoff: vydanne/iap-text (accepted 2026-12-18)

## State now
- vydanne 1.7.0 is on npm (latest since 2026-12-18 15:01Z), released by the owner from their own machine. `npx vydanne
  iap [--store google] [--apply]` writes purchase names and descriptions from `fastlane/iap/<productId>/<lang>/`;
  `push` runs it on the App Store; `diff` shows purchase text per field on both stores. `npm run verify`: 165/165.
- gulnya's voice gate stops `iap --apply` on text with a voice error (tools/voice/gate.mjs, gate.test.mjs).
- KatyaFM's purchase text (app.kupalinka.katyafm.full) is written: App Store version 2, PREPARE_FOR_SUBMISSION, 19
  languages (be skipped, en-GB already matched); Google Play live, 20 languages. Both `diff`s say in sync
  (evidence/S-12/).

## Open
- App Store: version 2 of KatyaFM's purchase waits for the owner to submit it in App Store Connect (O-5: never by a
  session). Until then version 1's English (UK) text is the one on sale.
- Not pushed, the owner's call: vydanne's task-record commits (10, on local master), gulnya's S-6 commit on local
  master, KatyaFM's 11722dc2 (vydanne ^1.7.0 and `localeMap: { en: ["en-GB", "en-US"] }`) on local master.
- The App Store review screenshot and promotional image are out of scope (O-3); `iap` prints that it writes neither.

## Next step
None in this task. Another app's purchase text: put its files under `fastlane/iap/`, pin vydanne ^1.7.0, run `npx
vydanne iap` and `iap --store google` as dry runs, then `--apply` with the owner's yes.

## The owner's decisions (2026-12-18)
- S-8: "Yes" to release v1.7.0; S-9: "C", the owner pushes and releases (dia-olka has pull-only access to
  Lonli-Lokli/vydanne), then "I pushed and released myself".
- S-11: "Both", the write to the App Store and to Google Play.

## Where things are
- Task folder: ~/sources/vydanne/kirunak/tasks/iap-text (review.md, review-2.md, evidence/, research/stores.md and
  research/recorded/ for the store answers the tests replay).
- The dry-run page for the owner: https://claude.ai/artifact/5KHYp1rWWjTF2ZpYYuLTdA (private).
