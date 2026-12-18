# S-2 report: the local purchase files read and checked

## What I did

- **`src/iap/codes.mjs`** (new) holds every table: D-3's limits per store (`IAP_LIMITS`: App Store name 2 to 30 and
  description 45, Play 55 and 200, counted in code points), Play's codes (`PLAY_CODES`), the Play folder table from
  stores.md (`FOLDER_TO_PLAY`, plus Apple's own spellings such as `zh-Hans` and `ar-SA`), Android's aliases
  (`iw`, `in`, `nb` → `he`, `id`, `no`, E-4), and `folderTargets(folder, store, config)`. The App Store side reuses
  `locales.mjs` (`VALID`, `UI_TO_ASC`) and the config's `localeMap`, as stores.md's rule says. The Play side reads a
  new **`google.localeMap`** (D-4, D-5). It is added to the loader, the types and the README.
- **`src/iap/local.mjs`** (new): `readIapText(config, { root, dir, stores })` reads
  `fastlane/iap/<productId>/<lang>/display_name.txt` and `description.txt` and returns
  `{ problems, asc, google }`. Each store gets `{ products[pid][storeCode] = { name, description, from }, notes,
  problems, primary }`. `checkIapText` throws `IapTextError`, which lists every cause. The rules:
  - A store code's own folder beats a folder mapped onto the same code (E-5). Two folders of the same rank on one code
    refuse, naming both (for example `he` and `iw`).
  - A folder that only the other store has is skipped with a line: `be (Belarusian): the App Store has no such
    language, so it is skipped there; it goes to Google Play` (E-6). A folder neither store has refuses (AC-5).
  - An empty or white-space-only file counts as missing, and either refuses, naming the file (E-3).
  - The config's `displayName` and `description` fill the primary language (`primaryLocale` for the App Store,
    `google.defaultLocale` for Play) when no folder fills it (E-8). When a folder does fill it, they must match the
    file, or the run refuses, naming both (AC-5). Half a config text refuses.
  - Limits are checked per store on every text, the config's included. A config code that the store lacks refuses.
- The `iap` command's 30/45 check now reads `IAP_LIMITS.asc`. util's `LIMITS` loses `iap_display_name` and
  `iap_description`, which nothing read, so there is one table.
- **`scripts/iap-local.test.mjs`**: 11 tests on temp fixture folders, added to `verify` as `check:iap-local`. All 11
  were red against a stub module with no rules (`evidence/S-2/red-stub.txt`) and green on the real one.
  `npm run verify` passes (`evidence/S-2/verify.txt`).
- A read-only run on KatyaFM's real files (`evidence/S-2/katyafm-read.{mjs,txt}`) found no problems: 20 App Store
  languages with `be` skipped with its line, and 21 Play languages. As its config stands, `en` fills en-US, and en-GB
  comes from the config's text, which matches the `en` files.
- Commits on vydanne master: `0a2168e` (codes), `bc8b6d8` (reader), `827ce51` (tests). The repo's size hook made
  three commits necessary. Nothing pushed, no store called.

## For S-3, S-4 and S-5

- Call `checkIapText(config, { stores: ["asc"] })` or `["google"]` first, before any store call. Its `notes` are the
  lines to print. `res[store].products` is the text to write, and `from` names the folder or `"config"`.
- KatyaFM needs `localeMap: { en: ["en-GB", "en-US"] }` and `google.localeMap: { en: ["en-GB", "en-US"] }` for D-5's
  "en fills en-GB and en-US" from the file. Without them the config's identical text fills en-GB, so the result is the
  same today. Its Play listing also has `es-419`; `google.localeMap.es: ["es-ES", "es-419"]` would fill it. That is a
  question for S-12's config change, not for this step. Note that `localeMap` also drives the App Store listing.
- `PLAY_CODES` beyond stores.md's rows comes from Play's published store-listing list, the one fastlane supply keeps.
  Whether a one-time product takes exactly that list is still U-8.
- S-5 still has to wire this into the `iap` command and document the module's behaviour beyond the `google.localeMap`
  key.

## What is left

Nothing in this step.
