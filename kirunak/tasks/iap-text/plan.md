---
task: vydanne/iap-text
blocked-by: []
---

Base: vydanne master b2ba580 (2026-12-18). Work in `~/sources/vydanne` on master; npm has 1.6.0 (tag v1.6.0) while
package.json says 1.5.0, because publish.yml takes the version from the release's tag, so this task's release is
**v1.7.0** (D-9, notes.md). The gulnya change (D-7) is its own commit in `~/sources/gulnya` on master, and KatyaFM's in
`~/sources/katyafm` on master, each naming `(vydanne/iap-text S-n)` and holding only that step's files: both repos are
shared with other sessions, so a step commits its own paths and never stages anything else.

**Build rules for every step**: plain Node ESM like the rest of `src/`, no new dependency. Every store call goes
through vydanne's clients (`src/client.mjs` for App Store Connect, `src/play/client.mjs` for Play), and each writer
has its own dry-run guard, since Play's one-time products sit outside edits and PlayClient's guard covers only an
edit's commit (notes.md). Tests are `node --test` files in `scripts/`, run on recorded store answers and never on a
live store (D-8), each added to `npm run verify` as its own `check:` script, and `npm run check:docs` and
`check:types` keep the docs and `types/index.d.ts` in step with the code. A fix and every new rule see their test red
first (owner 2026-11-08). The store limits are D-3's and the codes D-4's: one table per store in code, never
scattered. No step writes to a live store, publishes to npm or pushes, except S-9 and S-12, each after the owner's
dated yes in the session (D-9, D-10). Read-only store calls (GET) are allowed for research and dry runs. No new
kirunak draft or bug: work this task needs is an amendment (owner 2026-12-05). Nothing here needs the heavy queue:
`npm run verify` is a light Node check.

### S-1 The two stores' purchase APIs read [agent, opus, high]
covers: AC-2, AC-3, AC-4, E-1, E-2, E-4, E-6, E-7
tools: all
inputs: task, notes.md, src/client.mjs, src/play/client.mjs, src/locales.mjs
outputs: research/stores.md, research/recorded/
budget: 80 calls, 45 minutes, 10 USD
what: research only, each finding with its source (URL and the date read). App Store Connect: the request and response bodies of GET /v1/apps/{id}/inAppPurchasesV2 (with filter[productId]), the in-app purchase version and its localizations, POST /v2/inAppPurchaseLocalizations and PATCH /v2/inAppPurchaseLocalizations/{id}; how a new version is made for an approved purchase, so its text can change while the old text stays on sale (AC-3); every state a purchase or a version can be in, and which can be edited and which are in review (E-1); the error answers for a refused write. Apple's language codes for in-app purchase localizations, with Belarusian absent (E-6). Google Play: monetization.onetimeproducts get and patch, `updateMask`, `regionsVersion.version`, `allowMissing` and `latencyTolerance`; whether a patch of `listings` replaces the whole list, read from the reference and, where it says nothing, from Google's samples or issue tracker, and the rule the writer follows when it stays unknown (read, merge, write; AC-4, E-7); whether a change is live at once (D-6); whether unmigrated products still need inappproducts. Play's language codes (iw-IL, in-ID, nb-NO and the rest; E-4). Then the call sequence each writer follows, a failure halfway included (E-2). Record read-only answers for KatyaFM's product `app.kupalinka.katyafm.full` from both stores through vydanne's clients in dry-run mode (GET only, never a write), with keys, tokens and account ids removed, into research/recorded/ for S-3 and S-4's fixtures. Ends with a short list of what stays unknown

### S-2 The local purchase files read and checked [agent, opus, high]
covers: AC-5, E-3, E-4, E-5, E-6, E-8
inputs: task, research/stores.md, src/locales.mjs, src/config.mjs, src/commands/iap.mjs
outputs: steps/S-2/report.md
budget: 70 calls, 40 minutes, 8 USD
verify: npm run verify
what: one module (`src/iap/local.mjs` or the like) that reads `fastlane/iap/<productId>/<lang>/display_name.txt` and `description.txt` (D-1) and returns, per store, each product's text per store language: short folder codes mapped by a table per store that the app's config can override (D-4), one folder filling the several languages the config lists (D-5), Android's `iw`, `in`, `nb` read as `he`, `id`, `no` (E-4), en-GB's own folder winning over a config's `en` (E-5), Belarusian dropped for the App Store with the line to print (E-6), an empty file counted missing (E-3), the config's `displayName` and `description` for a primary language with no file (E-8). It refuses with the cause named, before anything else runs: text outside D-3's limits, a missing name or description, a config text and a file that differ, a folder that is no known language (AC-5). Tests for each case on a fixture folder in `scripts/`, added to `verify`. No store call in this step

### S-3 The App Store writer [agent, opus, high]
needs: S-1, S-2
covers: AC-1, AC-2, AC-3, AC-5, E-1, E-2, E-6, E-7
inputs: task, research/stores.md, research/recorded/, steps/S-2/report.md, src/client.mjs, scripts/fake-asc.mjs
outputs: steps/S-3/report.md
budget: 100 calls, 60 minutes, 12 USD
verify: npm run verify
what: from S-2's text, the App Store side of `iap`: find each product (a product not in the store refuses before any write, AC-5), refuse one in review naming it (E-1), plan per product, language and field with the live text beside the new (AC-1), and with `--apply` create or update each localization; an approved purchase gets its text in a new draft version, and the run says the old text stays on sale until a person submits it (AC-3). A language in the store with no local file is left alone (E-7). A write that fails halfway names the languages written, and a second run writes only the rest (E-2); a run with nothing to change writes nothing (AC-2). Export a read of the live text per field for S-5's `diff`. Tests on S-1's recorded answers through the fake-asc pattern, one per AC and E this step covers

### S-4 The Google Play writer [agent, opus, high]
needs: S-3
covers: AC-1, AC-4, AC-5, E-2, E-7
inputs: task, research/stores.md, research/recorded/, steps/S-2/report.md, steps/S-3/report.md, src/play/client.mjs
outputs: steps/S-4/report.md
budget: 90 calls, 60 minutes, 12 USD
verify: npm run verify
what: the Play side of `iap --store google`, on monetization.onetimeproducts as S-1 found it: read each product (one not in the store refuses before any write, AC-5), merge the new names and descriptions into its listings, and patch with an `updateMask` that names only the listings, so prices, purchase options and the languages with no local file stay as they were (AC-4, E-7). Its own dry-run guard; the dry run and the write both print that a change is live at once (D-6). A run with nothing to change writes nothing (AC-4); a failure halfway names what was written (E-2). Export the same per-field read of the live text as S-3. Tests on S-1's recorded answers, among them one that a language the files lack survives the patch, and one that the request body carries no price

### S-5 iap, push and diff wired, with docs and types [agent, opus, high]
needs: S-4
covers: AC-1, AC-6, AC-7, AC-8
inputs: task, steps/S-3/report.md, steps/S-4/report.md, src/commands/iap.mjs, src/commands/push.mjs, src/commands/diff.mjs, bin/vydanne.mjs
outputs: steps/S-5/report.md
budget: 90 calls, 50 minutes, 10 USD
verify: npm run verify
what: the existing `iap` command learns to write (D-2): a dry run until `--apply` on both stores, `--store google` for Play, the validation and `VYDANNE_FLATTEN` it does today kept. `push` runs it on the App Store as one of its steps, dry or applied with the rest, and an app with no purchases passes through it (AC-6). `diff` shows the purchase text that differs, per product, language and field, on both stores (AC-7). README and the skill's docs, `bin/` help and `types/index.d.ts` describe the command, and `npm run verify` passes with a test for each of AC-1 to AC-7 (AC-8): the report lists each AC with its test's file and name

### S-6 The voice gate stops iap --apply [agent, sonnet, high]
covers: AC-9
inputs: task, notes.md
outputs: steps/S-6/report.md
budget: 40 calls, 20 minutes, 3 USD
verify: cd ~/sources/gulnya && node --test tools/voice/gate.test.mjs
what: in `~/sources/gulnya`, `tools/voice/gate.mjs` adds `iap` to the commands it stops (its SHIPS list, line 27), with the text kind its readers already read from `fastlane/iap` (`tools/voice/readers.mjs`:77-80), for the App Store and `--store google` alike (D-7). A new `tools/voice/gate.test.mjs`, seen red first: `iap --apply` over purchase text with a voice error is refused, the same text without `--apply` is not stopped, and clean text passes. One commit in gulnya on master naming `(vydanne/iap-text S-6)`, holding only those two files; nothing in vydanne

### S-7 Review of the code [review]
needs: S-5, S-6
covers: all
inputs: task, diff
outputs: review.md

### S-8 The owner's yes to release vydanne 1.7.0 [owner]
needs: S-7
covers: AC-8
inputs: review.md
outputs: evidence/S-8-release-yes.md
what: the session shows the owner review.md's verdict (a `not met` row is fixed and reviewed again first) and what the release holds, and asks for the yes to push master and publish v1.7.0 (D-9). The owner's dated words go into evidence/S-8-release-yes.md

### S-9 vydanne 1.7.0 published [agent, opus, high]
needs: S-8
covers: AC-8
tools: all
inputs: evidence/S-8-release-yes.md, RELEASING.md, .github/workflows/publish.yml
outputs: evidence/S-9-release.md
budget: 30 calls, 25 minutes, 3 USD
what: the release as RELEASING.md and publish.yml say: `npm run verify` passes, master pushed, `gh release create v1.7.0 --generate-notes`, the workflow followed to its end (`gh run watch`), then `npm view vydanne version` reads 1.7.0. The evidence holds the release's URL, the run's result and the npm version. A failed workflow stops the step with its log's last lines; nothing is retried by hand

### S-10 KatyaFM's purchase text ready, dry runs on both stores [agent, opus, high]
needs: S-9
covers: AC-10, E-5, E-6
inputs: task, research/stores.md, steps/S-5/report.md
outputs: evidence/S-10-dry-runs.md
budget: 60 calls, 40 minutes, 6 USD
what: in `~/sources/katyafm` on master, after `git status` shows no change of its own in the files touched: its `vydanne` pin moves to `^1.7.0`, and its config names what the folders fill (`en` filling en-GB and en-US, D-5), with `npm run store:iap` (or the script that runs `vydanne iap`) still working. Then the dry runs only, `npx vydanne iap` and `npx vydanne iap --store google`, and `npx vydanne diff`, each saved whole into the evidence: the 20 folders' products, languages and fields, live beside new, Belarusian skipped on the App Store (E-6). A refusal is fixed in KatyaFM's files only if it is plainly KatyaFM's, else the step stops and names it. One commit in katyafm naming `(vydanne/iap-text S-10)`, holding only the files this step changed. No `--apply`

### S-11 The owner's yes to write KatyaFM's purchase text [owner]
needs: S-10
covers: AC-10
inputs: evidence/S-10-dry-runs.md
outputs: evidence/S-11-write-yes.md
what: the session publishes the dry runs as a private page the owner can read on the phone and asks for the yes to write KatyaFM's purchase text to the App Store and to Google Play, where it is live at once (D-6, D-10). The owner's dated words, per store, go into evidence/S-11-write-yes.md

### S-12 KatyaFM's purchase text written, and diff clean [agent, opus, high]
needs: S-11
covers: AC-2, AC-3, AC-4, AC-10
inputs: evidence/S-11-write-yes.md, evidence/S-10-dry-runs.md
outputs: evidence/S-12-write.md
budget: 40 calls, 30 minutes, 5 USD
what: in `~/sources/katyafm`, only for the stores S-11's yes names: `npx vydanne iap --apply` and `npx vydanne iap --store google --apply`, each run a second time to show it writes nothing (AC-2, AC-4), then `npx vydanne diff` showing no purchase text that differs on either store (AC-10). Each run's output saved whole into the evidence, with the App Store's line that the old text stays on sale until a person submits it (AC-3). Nothing is submitted for review (O-5). A refusal or a failure stops the step and names it; nothing is retried with other flags

### S-13 Review after the release and the write [review]
needs: S-12
covers: all
inputs: task, diff, evidence/
outputs: review-2.md
