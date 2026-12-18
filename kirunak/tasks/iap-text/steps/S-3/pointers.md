- `src/commands/iap.mjs:9-12` `run(config)`: validation only, no store calls, no `--apply`. The writer will need a new module, since nothing here holds the App Store write path.
  ```
  export async function run(config) {
    if (process.env.VYDANNE_FLATTEN) return flatten(process.env.VYDANNE_FLATTEN);
    const iaps = config.iaps || [];
  ```
- `src/iap/local.mjs:45` `readIapText(config, {root, dir, stores})`: S-2's per-store, per-product text, read as input. Returns `out[store]` with `problems`.
- `src/iap/local.mjs:166` `checkIapText(config, opts)`: throws `IapTextError` with every cause named (AC-5 refusal for local problems).
- `src/iap/local.mjs:157-163` `IapTextError`: the refusal shape the writer's errors should follow.
- `src/iap/codes.mjs:10` `IAP_LIMITS` (name and description max lengths, read by the writer for limits).
- `src/iap/codes.mjs:56` `folderTargets(folder, store, config)`: maps a local folder to store codes (E-7 "no local file" is decided against this output).
- `src/locales.mjs:4` `VALID` (50 codes), `:15` `UI_TO_ASC`, `:31` `toAscAll`: the App Store locale mapping. `be` must be skipped with a line (E-6, stores.md:86-90).
- `src/client.mjs:33` dry-run gate, `:58-61` `#plan`: `if (this.dryRun && MUTATING.has(method)) return this.#plan(...)`. The planned POST returns a synthetic `dry-run-<n>` id, and the writer must not GET that id (stores.md:104-106).
- `src/client.mjs:76-82` `findApp`: the app lookup the writer reuses, setting `this.appId`.
- `src/client.mjs:130-140` `versionLocalizations(versionId)` and `localization(id, kind)`: existing reads. The `kind` default is `appStoreVersionLocalizations`. The IAP calls (`/v1/inAppPurchaseVersions/...`, `/v2/inAppPurchaseLocalizations/...`) are not here; the per-field read for S-5's `diff` is new.
- `src/client.mjs:100-106` `editVersion` and `:122-128` `appInfo`: app-store-version helpers. They are not IAP helpers, so the writer should not reuse them.
- `scripts/fake-asc.mjs:24` `store({version, placements, library, refData})`: the fake's state. It has no IAP routes.
- `scripts/fake-asc.mjs:34-35` the GET route table starts here, and `:55` returns 404 for an unknown route. `:64` is the write fallback:
  ```
  return json(400, { errors: [{ detail: `unexpected ${method} ${p}` }] });
  ```
- `scripts/fake-asc.mjs:70-83` `withStore(s, fn, env)` and `:85` `client(dryRun)`: the harness the tests call through. The tests need an IAP store built from `recorded/` fixtures.
- `scripts/creative.test.mjs:16` and `:158`: the existing import and usage pattern (`withStore(s, () => quietly(() => creative(config, c)))`).
- `scripts/iap-local.test.mjs:4-9`: the `node:test` pattern for the local tests, which the new tests should match.
- `package.json:55` `verify` chain, and `:72` `"check:iap-local": "node --test scripts/iap-local.test.mjs"`. The new IAP-writer test needs its own `check:` script added to this chain.
- `kirunak/tasks/iap-text/research/stores.md:57-66`: the version table (`PREPARE_FOR_SUBMISSION` fills, `APPROVED` makes a POST, `READY_FOR_REVIEW`/`WAITING_FOR_REVIEW`/`IN_REVIEW`/`ACCEPTED` refuse for E-1).
- `kirunak/tasks/iap-text/research/stores.md:94-109`: the call order (find, plan, read the live text, PATCH or POST per field and locale, dry run, failure halfway for E-2).
- `kirunak/tasks/iap-text/research/recorded/asc-iaps-by-product.json:4` path, `:15` `"state": "APPROVED"`, `:104-105` version `1`, `"state": "APPROVED"`: the recorded answer for the AC-3 path.
- `kirunak/tasks/iap-text/research/recorded/asc-iaps-missing-product.json`: `data: []` for AC-5.
- `kirunak/tasks/iap-text/research/recorded/asc-version-VER-1-localizations.json` and `asc-localization-LOC-1.json`: the live text, one locale (`en-GB`).
- `kirunak/tasks/iap-text/research/recorded/README.md:31-33`: the recorded set has no write answers (201, 409, 422) and no draft version. The tests must build those fixtures by hand from `stores.md`.
- `src/commands/push.mjs:90` `client.editVersion(platform)`: a listing helper, not the IAP writer. S-5 wires `push`, so it is out of this step's reading.

Not found:
- Any `inAppPurchasesV2`, `inAppPurchaseVersions`, or `inAppPurchaseLocalizations` call in `src/`, `bin/` or `scripts/` (searched `rg` for those names).
- Any `--apply` path for `iap` (`bin/vydanne.mjs:170` lists only the validation).
- A per-field live-text export for `diff` (searched `src/` for `diff` readers; `push.mjs` and `client.mjs` read listing fields only).
- An E-1 "in review" check or a plan printer for IAP.
- Any IAP route in `scripts/fake-asc.mjs` (only the listing and asset routes at `:36-54`).
- `kirunak/tasks/iap-text/steps/S-2/report.md`, the S-2 output the writer names as input. I did not open it. Its file/function names may differ from those above.
