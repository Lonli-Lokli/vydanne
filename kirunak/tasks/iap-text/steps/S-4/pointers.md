Locating only. Nothing exists for the Play writer yet, so the pointers below are the code it will sit beside and the answers it must match.

src/play/client.mjs:12-35 — `PlayClient.create` with `dryRun`, and `req()`, which has no dry-run guard. The writer must add its own.
```
  async req(method, subpath, { body, base = BASE } = {}) {
    const res = await fetch(`${base}/applications/${this.pkg}${subpath}`, {
```

src/play/client.mjs:41-52 — edit-transaction methods (`validate`, `commit`, `deleteEdit`, `putListing`, `patchDetails`). One-time products are outside edits, so none of these is used by the writer.

src/iap/asc.mjs:130-145 — `runAscIap(config, client, opts)`, the App Store writer to mirror. It reads `checkIapText(config, {stores:["asc"]})`, calls `readAscIap`, plans, then uses `const apply = !client.dryRun;`.
```
  const apply = !client.dryRun;
  const written = [];
```

src/iap/asc.mjs:116 — `function withhold(client, method, path, body)`, the dry-run helper that records a write without sending it. The Play writer needs an equivalent.

src/iap/asc.mjs:15 — the comment on the dry-run guard, to copy in spirit.

src/iap/asc.mjs:23 — re-exports from `./ascRead.mjs` (`readAscIap`, `liveAscIapText`). There is no Play reader yet; S-3 writes it.

src/iap/asc.mjs:28, 37 — `IapStoreRefusal` and `IapWriteError`, the error classes the Play writer should reuse for AC-5 refusals and E-2 partial writes.

src/iap/local.mjs:45 — `readIapText(config, {root, dir, stores})` reads the local files per store.

src/iap/local.mjs:166 — `checkIapText(config, opts)`, which the writer calls with `stores: ["google"]`.

src/iap/codes.mjs:21 — `PLAY_CODES`, the Play language codes for E-4.

src/iap/codes.mjs:34 — `FOLDER_TO_PLAY`, the folder-to-Play-code map.

src/iap/codes.mjs:16 — `ANDROID_ALIASES` (`iw`→`he`, `in`→`id`, `nb`→`no`, `ji`→`yi`).

src/commands/iap.mjs:9-20 — `run(config)`, the current `iap` command. It has no `--store google` path yet; the Play writer is wired in here (S-5).

scripts/fake-asc.mjs:86 — `client(dryRun)` and :128 `iapStore({setup, fail})`, the App Store fake. There is no fake Play client yet. The Play tests need one, built on the recorded answers.

scripts/iap-asc.test.mjs:11-13 — the imports the Play test file should mirror.

scripts/iap-local.test.mjs:9 — the `local.mjs` imports.

kirunak/tasks/iap-text/research/recorded/play-onetimeproduct.json:7-16 — the product's `packageName`, `productId`, `listings` (one `en-GB`).
```
    "packageName": "app.kupalinka.katyafm",
    "productId": "app.kupalinka.katyafm.full",
    "listings": [
```

kirunak/tasks/iap-text/research/recorded/play-onetimeproduct.json:16 — `purchaseOptions` (the `buy` option, 174 regional prices). The "no price in the request body" test checks against this.

kirunak/tasks/iap-text/research/recorded/play-onetimeproduct.json:1574 — `"regionsVersion": {`, value `2026/01`. The PATCH must send this version.

kirunak/tasks/iap-text/research/recorded/play-onetimeproduct-missing.json:4 — the 404 `NOT_FOUND` answer, for the AC-5 refusal test.

kirunak/tasks/iap-text/research/recorded/play-inappproduct-legacy.json — the 403 answer for the legacy API. The writer must not use this path.

kirunak/tasks/iap-text/research/recorded/README.md:11-27 — which fixture is which, and the note that no PATCH response is recorded. The tests for the 201/PATCH answers are hand-built.

kirunak/tasks/iap-text/research/stores.md:117-130 — get and patch calls. The patch path is lowercase `onetimeproducts`, where get uses `oneTimeProducts`.
```
  `updateMask` (required): "The list of fields to be updated". **Rule**: `listings` and nothing else.
```

kirunak/tasks/iap-text/research/stores.md:137-152 — the read-merge-write rule for AC-4 and E-7, and the "body carries no price" rule.

kirunak/tasks/iap-text/research/stores.md:154-159 — the live-at-once rule (D-6) for the dry-run and write messages.

kirunak/tasks/iap-text/research/stores.md:211-225 — the Play writer's call order, including E-2.

kirunak/tasks/iap-text/plan.md:56 — the S-4 step text.

kirunak/tasks/iap-text/research/stores.md:242-246 — U-6, U-7 and U-9, the unknowns the tests must stay agnostic to.

Not found: any Play writer or Play dry-run guard (`onetimeproducts`, `updateMask`, `regionsVersion` in src/, bin/, scripts/ — only the recorded fixtures and docs mention them); a fake Play client in scripts/ (only `fake-asc.mjs`); a Play live-text reader (`liveAscIapText` covers App Store only); a `google` branch in src/commands/iap.mjs; `allowMissing` or `latencyTolerance` in src/. I searched with `rg` over src, scripts, bin and kirunak/tasks/iap-text. For whether U-6 (does a patch replace or append `listings`) is settled, and for the choice of merge rule, that is for the caller.
