- `src/client.mjs:4-5` (App Store Connect base URLs, `API`/`IRIS`): the existing ASC client. The IAP v2 paths (`/v1/apps/{id}/inAppPurchasesV2`, `/v2/inAppPurchaseLocalizations`) are not called here yet.
- `src/client.mjs:18` (MUTATING set) and `src/client.mjs:33` (dry-run gate): GET passes through in dry run, while POST, PATCH, PUT and DELETE are only planned.
  ```
  const MUTATING = new Set(["POST", "PATCH", "PUT", "DELETE"]);
  if (this.dryRun && MUTATING.has(method)) return this.#plan(method, urlPath, body);
  ```
- `src/client.mjs:58` (`#plan`): records what a real run would send, for the dry-run report.
- `src/play/client.mjs:11-21` (`PlayClient`, `create`, constructor): Google Play client. The comment says dry run gates the commit, not the requests.
  ```
  // Gates the COMMIT, not the requests: the edit is still built and validated against Google for real,
  this.dryRun = dryRun;
  ```
- `src/play/client.mjs:24` (`req`): no dry-run check, so a GET through it is not blocked. A recording must not call `newEdit`.
- `src/play/client.mjs:36-37` (`newEdit`): `POST /edits`. This is a write, even though nothing goes live until commit, so the recording must skip it.
- `src/index.mjs:57` and `:73`, `:77`: `dryRun = Boolean(spec.writes) && !apply`, then `PlayClient.create(...)` and `new Client(...)` receive it. Recording through these clients in dry run is possible.
- `src/credentials.mjs:165-167` (`keyId`, `issuerId`, `keyPath` from env or config). Recorded output must drop these and tokens.
- `src/jwt.mjs:37`: ASC key path, `~/.appstoreconnect/private_keys/AuthKey_<keyId>.p8`.
- `src/commands/iap.mjs:8-17`: current `iap` command. It only validates the local `config.iaps` fields. It has no store calls and no write path yet.
- `src/util.mjs:6`: `LIMITS` with `iap_display_name: 30, iap_description: 45`.
- `src/config.mjs:71`: `iaps: raw.iaps || []`.
- `src/locales.mjs:15` (`UI_TO_ASC`) and `:31` (`toAscAll`): the existing App Store locale mapping. There is no Play mapping (`iw`, `in`, `nb`) and no Belarusian entry verified here.
- `kirunak/tasks/iap-text/task.md:14` (AC-3), `:15` (AC-4), `:24` (E-1), `:25` (E-2), `:27` (E-4), `:29` (E-6), `:30` (E-7), `:46` (D-6): the criteria the research must answer.
- `kirunak/tasks/iap-text/plan.md:34` (S-2 inputs, including `research/stores.md`), `:47` (App Store writer, per its text), `:56` (Play writer, per its text), `:65` (S-5 wiring of `iap` and `push`).
- `src/commands/push.mjs:90`: calls `client.editVersion(platform)` under dry run. I did not locate its definition.
- `kirunak/tasks/iap-text/steps/S-1/scout-1.json`: an earlier scout output. I did not read it.

Not found: `inAppPurchase`, `inAppPurchasesV2`, `onetimeproducts`, `inappproducts`, `regionsVersion`, `updateMask`, `allowMissing`, `latencyTolerance` in `src/`, `bin/` or `scripts/`; `research/` (no `research/stores.md`, no `research/recorded/`). I searched with `rg` over `src`, `scripts` and `bin`. The research itself (Apple and Google docs, dated URLs, the language-code list) and the dry-run recording are outside this scout role: I have no web access, and a recording needs a GET-only run that a builder or general agent would have to do.

Unknown for the caller: the API answers, the state list, which Play calls are safe to make in dry run, and whether `editVersion` exists in the ASC client.
