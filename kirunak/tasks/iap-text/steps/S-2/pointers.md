Files the step reads or changes, with what is there now. Nothing reads `fastlane/iap` yet, so the new module and its tests are all new.

**Existing code the step builds on**

- `src/locales.mjs:4-9` — `VALID` set of App Store locale codes (`be` is absent, so E-6 falls out of it). Reuse for the App Store side.
- `src/locales.mjs:11-19` — `UI_TO_ASC` table (`nb: "no"`, `iw: "he"`, `in: "id"`, `ar`→`ar-SA`, `en`→`en-US`, …). This is the built-in half of D-4/E-4.
  ```js
  export const UI_TO_ASC = {
    ar: "ar-SA", bn: "bn-BD", de: "de-DE", es: "es-ES", fr: "fr-FR", nl: "nl-NL",
    pt: "pt-BR", ur: "ur-PK", zh: "zh-Hans", en: "en-US",
    nb: "no", iw: "he", in: "id", ji: "he",
  };
  ```
- `src/locales.mjs:31-38` — `toAscAll(code, extra)` / `toAsc`. `extra` is the app's `localeMap`, so D-4's config override and D-5's one-folder-to-many already exist here. Only `VALID` targets are accepted.
- `src/locales.mjs:40-56` — `resolveLocales(uiCodes, extra)` returns `{supported, targets, unsupported, invalid}`. `invalid` is the "config names a code Apple lacks" case.
- `src/config.mjs:58` — `localeMap: raw.localeMap || null`.
- `src/config.mjs:71` — `iaps: raw.iaps || []`.
- `src/config.mjs:32` — `loadConfig(p)`, the entry for the step's config input.
- `src/config.mjs:132` — `google.defaultLocale: raw.google.defaultLocale || raw.primaryLocale`. Google's side has no locale table; it uses folder names directly (`src/play/commands/fill.mjs:33`).
- `src/util.mjs:6` — `LIMITS` with `iap_display_name: 30, iap_description: 45`. D-3's Play limits (55 and 200) are not here.
- `src/commands/iap.mjs:6-24` — the current `iap` command. It only checks config text lengths (`dn > 30`, `de > 45`) and prints. It reads no files and makes no store call, and the step replaces this check:
  ```js
  export async function run(config) {
    if (process.env.VYDANNE_FLATTEN) return flatten(process.env.VYDANNE_FLATTEN);
    const iaps = config.iaps || [];
    if (!iaps.length) { console.log(yellow("no iaps in config")); return true; }
  ```
- `src/commands/iap.mjs:12-15` — the length checks that `iap` will need to share with the file-based check:
  ```js
    const dn = (i.displayName || "").length, de = (i.description || "").length;
    ...
    if (dn > 30) bad.push(`display_name ${dn}>30`);
    if (de > 45) bad.push(`description ${de}>45`);
  ```
- `src/registry.mjs:31` — `iap: { mod: "iap", client: false }`, the registry entry for the command.
- `vydanne.config.example.mjs:38-47` — the `iaps` example (`productId`, `displayName`, `description`, `reviewNote`).
- `vydanne.config.example.mjs:18` — commented `localeMap` example: `{ nb: "no", iw: "he", es: ["es-ES", "es-MX"] }`.

**Test pattern to copy**

- `scripts/play-lang.test.mjs:1-25` — header comment, `node:test` imports, `mkdtempSync(path.join(os.tmpdir(), 'vydanne-lang-'))` fixture, and `TEXT` constant.
- `scripts/play-lang.test.mjs:155` — CLI runs via `spawnSync(process.execPath, [BIN, ...args], { cwd: os.tmpdir() })`, with `BIN` = `bin/vydanne.mjs`.
- `scripts/bridge.test.mjs:206-207` — `localeMap: { es: ['es-ES', 'es-MX'] }` test case; the same shape applies to D-5.
- `package.json:55` — `"verify"` chain. The new test goes in here, and needs its own `check:iap-local` script (package.json around line 71, next to `check:play-lang`).

**Files the step creates**

- `src/iap/local.mjs` (new), the reader and checker described in the step.
- `scripts/iap-local.test.mjs` (new) — or similar name, with a fixture folder built in `os.tmpdir()`.
- `package.json` — new `check:*` script plus its addition to `verify`.

**Not in the repo yet (the step will read these from disk)**

- `fastlane/iap/<productId>/<lang>/display_name.txt` and `description.txt`. KatyaFM's copy lives at `~/sources/katyafm/fastlane/iap/app.kupalinka.katyafm.full/` (per `kirunak/tasks/iap-text/draft.md:22`). Not in this repo.

**Task criteria the module must satisfy (from `kirunak/tasks/iap-text/task.md`)**

- AC-5 line 16, D-1 line 41, D-3 line 43, D-4 line 44, D-5 line 45, E-3 line 26, E-4 line 27, E-5 line 28, E-6 line 29, E-8 line 31.

**Not found:**

- Any code reading `fastlane/iap` or `display_name.txt` in `src/` or `scripts/`. Searched `src`, `scripts`, `README.md`, `SKILL.md`, `GETTING_STARTED.md`.
- Any existing `scripts/iap*.test.mjs`. Searched `scripts/`.
- A Google Play locale table (`localeMap`/`toAsc` not used under `src/play/`). Searched `src/play`.
- A `be` / Belarusian mapping in code. Searched `src` and `scripts`; only `task.md` and `notes.md` mention it.
- The Play limits (55 / 200) in code. Searched `src` and `scripts` for those values.
