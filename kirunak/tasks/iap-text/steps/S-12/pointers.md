Step: KatyaFM purchase text write, then diff. Pointers only. Note that `npx vydanne` in `~/sources/katyafm` runs the installed `node_modules/vydanne` 1.7.0, not the source in `~/sources/vydanne/src`. The line numbers below are from the vydanne source; check them against the installed copy if they differ.

**KatyaFM side (what the step reads)**

- `katyafm/package.json:21` — `"store:iap": "vydanne iap",` (the script; the step uses `npx vydanne` directly).
- `katyafm/package.json:67` — `"vydanne": "^1.7.0",` (installed 1.7.0 per `node_modules/vydanne/package.json`).
- `katyafm/vydanne.config.mjs:151-164` — `iaps` block, product `app.kupalinka.katyafm.full`, the English fields it reads:
  ```
    iaps: [
      {
        productId: 'app.kupalinka.katyafm.full',
  ```
- `katyafm/vydanne.config.mjs:182-183` — Play `localeMap: { en: ["en-GB", "en-US"] }`, so `en` fills both English Play locales.
- `katyafm/fastlane/iap/app.kupalinka.katyafm.full/<lang>/display_name.txt` and `description.txt` — 20 language folders (ar be bn de en es fr he hi id it ja ko pl pt ru tr uk ur zh). Read by `iap` and `diff`; not edited by this step.

**vydanne source (what runs, and what the output will say)**

- `src/commands/iap.mjs:14-15` — `run()`; `VYDANNE_FLATTEN` set takes the flatten branch instead of the writer. The step must not set it.
- `src/commands/iap.mjs:20-21` — `iapStep` → `iapCommand(runAscIap, …)`.
- `src/iap/command.mjs:13` — `export async function iapCommand(writer, config, client, opts = {}, { note } = {})`; the dry-run/apply entry point.
- `src/iap/asc.mjs:131` — `runAscIap`; `src/iap/asc.mjs:142` — `const apply = !client.dryRun;`.
- `src/iap/asc.mjs:116-119` — `withhold()`, the writer's own dry-run guard; `src/iap/asc.mjs:171` — `if (!apply) { withhold(client, method, path, body); continue; }`.
- `src/iap/asc.mjs:70-90` — `planAscIap`: refusals. Excerpt:
  ```
    if (ASC_IAP_LOCKED.has(p.state)) {
      problems.push(`${pid}: the purchase is ${p.state}, and its text cannot change until review ends`);
  ```
  Also `src/iap/asc.mjs:83` (version in review or unknown state) and `src/iap/asc.mjs:77` (purchase locked).
- `src/iap/asc.mjs:179` — the AC-3 line the saved output must contain:
  ```
  console.log(yellow(`  ${plan.productId}: the text on sale stays version ${plan.version.version}'s until a person submits the new version in App Store Connect${apply ? "" : " (once --apply makes it)"}`));
  ```
- `src/play/commands/iap.mjs:6` — Play writer: dry run sends only GETs until `--apply`; a change is live at once.
- `src/iap/play.mjs:138` — `runPlayIap`; `src/iap/play.mjs:162` — the "live at once" line printed in dry run and write (`PLAY_IAP_LIVE`, `src/iap/play.mjs:37`).
- `src/iap/play.mjs:150-152` — a missing one-time product or unreadable product refuses before any write (the `problems` list).
- `src/commands/diff.mjs:90` — `actionable += await iapDiff("asc", config, client);`; `src/commands/diff.mjs:93` — the final "in sync" / "actionable difference(s)" line.
- `src/iap/diff.mjs:38` — `iapDiff(store, config, client, opts)`, which prints per product, language and field.

**Gate evidence**

- `kirunak/tasks/iap-text/evidence/S-11-write-yes.md` — the owner's dated yes, per store (exists). Confirm it names both stores before running `--store google --apply`.
- `kirunak/tasks/iap-text/plan.md:118` — the S-12 "what" line this step follows.
- Output of the S-10 dry runs for comparison: `kirunak/tasks/iap-text/evidence/S-10/iap-asc.txt`, `iap-google.txt`, `diff-asc.txt`.

Not found: an `S-11` step folder under `kirunak/tasks/iap-text/steps/` (only S-1 to S-10 and S-12 exist; the S-11 record is `evidence/S-11-write-yes.md`). No `diff --store google` path in `src/commands/diff.mjs` beyond `src/commands/diff.mjs:90` (Play diff is called from `src/play/commands/diff.mjs`, not checked further). Searched: `src/iap/`, `src/commands/iap.mjs`, `src/commands/diff.mjs`, `src/play/commands/`, `katyafm/package.json`, `katyafm/vydanne.config.mjs`, `katyafm/fastlane/iap/`, `kirunak/tasks/iap-text/`.
