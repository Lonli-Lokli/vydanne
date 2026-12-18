- `package.json:67` — `"vydanne": "^1.3.0"` (devDependencies), the pin to move to `^1.7.0`. Only this line is the pin; `package.json:8-27` lists the `store:*` and `play:*` scripts, none of which the step needs to change.
  ```
      "vydanne": "^1.3.0",
      "zdymak": "^1.7.0"
  ```
- `package.json:21` — `"store:iap": "vydanne iap",` (the script to keep working; `play:*` IAP runs `vydanne iap --store google` directly, no script exists for it).
- `package.json:11` — `"store:diff": "vydanne diff",` and `package.json:25` — `"play:diff": "vydanne diff --store google",`, the diff runs.
- `vydanne.config.mjs:147-162` — the `iaps` block, the product `app.kupalinka.katyafm.full`, read-only for this step.
  ```
    iaps: [
      {
        productId: 'app.kupalinka.katyafm.full',
        type: 'non-consumable',
        price: null, // the owner's, tasks 2.8
  ```
- `vydanne.config.mjs:140-146` — comment: vydanne creates no IAP; `npm run store:iap` only checks the fields.
- `vydanne.config.mjs:89` — `primaryLocale: "en-GB", // fallback for every locale without its own listing`.
- `vydanne.config.mjs:176-177` — `metadataDir: "fastlane/metadata/android"`, `defaultLocale: "en-GB"` (Play side).
- `fastlane/iap/app.kupalinka.katyafm.full/` — the IAP texts: 20 locale folders (`ar be bn de en es fr he hi id it ja ko pl pt ru tr uk ur zh`, 20 counted), each with `display_name.txt` and `description.txt`. `en/` and `be/` both hold those two files. This is the content the dry runs read.
- `composeApp/src/commonMain/kotlin/app/kupalinka/katyafm/FullVersion.kt:22` — comment naming the product "in both stores and in `vydanne.config.mjs` `iaps`" (read-only context).

Repo state (for the commit): `git status` in katyafm shows ` M kirunak/tasks/music-next/progress.md`. That file is not in the step's set, so the commit must stage only the files this step changes and leave it alone. No `node_modules` exists in katyafm, so `npx vydanne` will fetch the package from the registry, as the earlier kit-review uploads did (`kirunak/tasks/kit-review/evidence/S-16-upload.txt:4`).

Not found:
- A `kirunak/tasks/iap-text` folder in katyafm. The `iap-text` task (its `notes.md`, `research/`, `review.md` in the git status you gave) lives in the vydanne repo, not here.
- Any config line that maps the folders to store locales (`en` → en-GB and en-US, the D-5 rule). `vydanne.config.mjs` does not name it; the mapping, if it exists, is in vydanne's code, which I did not search (no `node_modules` here).
- A definition of E-6 (Belarusian skipped on the App Store) in katyafm. The only `E-6` hits are in `kirunak/tasks/move-to-gulnya-master/plan.md:198` and `review-2.md`, about a different task. Searched: `rg` over katyafm for `E-6`, `be-BY`, `Belarus`.
- An evidence folder for `iap-text` (S-10) in katyafm. Searched: `kirunak/tasks/` names and `rg -i iap`.
- A `package-lock.json` in katyafm. Not checked, so it may also change with the pin.

Judgement, not mine to make: whether `be` should be skipped for the App Store, and whether `en` is correctly filling both en-GB and en-US, are for the caller to check against the vydanne source and D-5/E-6.
