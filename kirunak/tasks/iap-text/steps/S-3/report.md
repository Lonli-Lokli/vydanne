# S-3 report: the App Store writer

## What I did

- **`src/iap/ascRead.mjs`** (new, GETs only): `readAscIap(client, config, productIds)` finds each purchase with
  `inAppPurchasesV2?filter[productId]&include=versions`, takes its newest version that is not replaced, and reads that
  version's languages. An empty answer puts the product in `missing`. It also holds the state tables
  `ASC_IAP_VERSION_ACTION` and `ASC_IAP_LOCKED`, from stores.md's "States". **`liveAscIapText`** is the per-field
  read for S-5's `diff`: `{ products[pid][locale] = { name, description }, versions[pid] = { version, state }, missing }`.
- **`src/iap/asc.mjs`** (new): **`runAscIap(config, client, { root, dir })`** works in this order:
  1. `checkIapText(… stores: ["asc"])` from S-2. Its notes are printed, including the `be` line (E-6).
  2. The store is read and every refusal is collected: a product missing (AC-5), a purchase in `READY_FOR_REVIEW`,
     `WAITING_FOR_REVIEW` or `IN_REVIEW`, or a version in review, accepted or in an unknown state (E-1). If there are
     any, it throws `IapStoreRefusal` before any write.
  3. The plan is printed per product, language and field, live text beside new. A language the store has with no
     local file prints "left alone" and is never sent (E-7). The writer sends no DELETE at all.
  4. Writes. A draft is filled. An approved, rejected or missing version gets `POST /v1/inAppPurchaseVersions`, and
     the new version is then read again (U-1), not assumed to be a copy. Each language gets one PATCH carrying only
     the fields that differ, or one POST. An approved version prints "the text on sale stays version N's until a
     person submits the new version" (AC-3). When nothing differs, nothing is sent and no version is made (AC-2).
  5. When a write is refused, it throws `IapWriteError` with `written` and `left`, and `left` includes later
     products. A second run finds the draft and writes only the rest (E-2).

  The writer has its own dry-run guard. With `client.dryRun` it sends no write at all. It puts what it would send in
  `client.planned` for bin's count, so it never reads a `dry-run-<n>` id back.
- **`scripts/fake-asc.mjs`** gains `iapStore({ setup, fail })`, a stateful fake. It starts from S-1's recording,
  copied to `scripts/fixtures/asc-iap/` (4 files) because `research/` is not in git. While a record is unchanged, it
  answers with the recorded body itself. Version POSTs, language POSTs and PATCHes, 409s on a non-draft version, and
  review states are hand-built from stores.md, and the file says so.
- **`scripts/iap-asc.test.mjs`**: 13 tests covering AC-1, AC-2 (×2), AC-3 (×2), AC-5 (×2), E-1, E-2 (×2), E-6, E-7
  and the live read. It is in `verify` as `check:iap-asc`.
  - Red first: all 12 failed against a stub with no rules (`evidence/S-3/red-stub.txt`). The later-products E-2 test
    failed without its fix (`red-left.txt`).
  - Green on the real module. `npm run verify` passes (`evidence/S-3/verify.txt`).
- **Live dry run on KatyaFM** (`evidence/S-3/katyafm-dry.{mjs,txt}`): fetch refused anything but GET, and 5 requests
  were sent, all of them GET. The writer plans a new version over the approved version 1 with 19 new languages.
  en-GB equals the live text and is not listed, `be` is skipped with its line, and 20 writes were withheld.
- Commits on vydanne master: `adfdfca`, `dc41168`, `48546d3`, `5feee7f`, `95ca13f` and `de747df`. The size hook
  forced the split. Nothing was pushed and nothing was written to a store.

## For S-5

- Wiring is still to do: `iap` in `registry.mjs` needs `client` and `writes`, so that bin builds a dry-run client
  without `--apply`. `iap`'s `run` then calls `runAscIap(config, client)` and catches the three error classes
  (`IapTextError`, `IapStoreRefusal`, `IapWriteError`) to print them. The same goes for `push` and the docs and
  types.
- `diff` reads `liveAscIapText(client, config, productIds)`. It reads the draft when there is one.

## Open, as stores.md left them

- U-2: a version POST over a rejected version that gets a 409 surfaces as `IapWriteError` on "(new version)".
- U-3: Apple's exact codes are printed through, not matched.
- U-4: the IAP languages are taken to be `VALID`.

KatyaFM's dry run raised no error on the read side.

## What is left

Nothing in this step.
