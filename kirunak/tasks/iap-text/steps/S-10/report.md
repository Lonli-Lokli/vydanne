# S-10 report: KatyaFM's purchase text ready, dry runs on both stores

## What I did

- **The pin.** In `~/sources/katyafm`, `vydanne` moves from `^1.3.0` to `^1.7.0`. I changed only the lock with `npm install --package-lock-only`: package-lock.json now locks 1.7.0, where it locked 1.4.0. Nothing else in the lock changed.
- **The config (D-5).** `vydanne.config.mjs` now has `localeMap: { en: ["en-GB", "en-US"] }` at the top level and the same under `google`. Before, the built-in tables sent `en` to en-US only, on both stores.
  - The top-level `localeMap` also feeds `bridge` and preflight's locale check. KatyaFM's screenshots have no `en` folder, only `en-GB`, so the listing is not affected.
  - The IAP comment said a person types the text into the consoles. It now says `npm run store:iap` writes it.
- **The commit.** katyafm `11722dc2` on master holds only package.json, package-lock.json and vydanne.config.mjs. Its message names `(vydanne/iap-text S-10)`. `kirunak/tasks/music-next/progress.md` was left unstaged. Nothing was pushed.
- **The dry runs** used `npx vydanne@1.7.0` with S-5's `get-only.mjs` guard preloaded. All exited 0 with no refusal, and only GETs were sent.
  - `iap`: 19 App Store languages to write, 2 fields each. One draft version comes first, because version 1 is APPROVED. 20 writes were withheld.
  - Belarusian is skipped on the App Store with the E-6 line.
  - `iap --store google`: 20 Play languages, `be` included, in one PATCH of `listings`.
  - `diff`: 38 `local-only` purchase-text differences.
- **en-GB.** `readIapText` shows that `en` now fills en-GB and en-US on both stores: 20 App Store targets and 21 on Play. en-GB is the one target neither run lists, so its live text already equals the file. en-US is new on both stores.
- **The script.** After `npm ci --ignore-scripts`, `npm run store:iap` runs the locked 1.7.0. Its output matches the npx run.

## Files

- katyafm: `package.json`, `package-lock.json`, `vydanne.config.mjs` (commit `11722dc2`)
- `kirunak/tasks/iap-text/evidence/S-10-dry-runs.md` has the table, the reasoning and the three outputs in full.
- `kirunak/tasks/iap-text/evidence/S-10/`: `iap-asc.txt`, `iap-google.txt`, `diff-asc.txt` and `store-iap-script.txt` are the raw outputs.

## Notes and what is left

- I did not run `diff --store google`. It opens and deletes a Play edit, which is a POST beyond the GET-only dry runs, and the step names only `diff`. Play's purchase text, live beside new, is in the `iap --store google` run.
- AC-10 cannot be judged until `--apply` runs (S-12, after the owner's yes). Then `diff` on both stores should show no purchase-text difference.
- katyafm now has a `node_modules/`, which is gitignored, from `npm ci`.
- Nothing else is left in this step.
