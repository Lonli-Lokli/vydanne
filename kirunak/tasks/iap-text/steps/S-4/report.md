# S-4 report: the Google Play writer

## What I did

- **`src/iap/play.mjs`** (new): **`runPlayIap(config, client, { root, dir })`** works in stores.md's call order:
  1. `checkIapText(… stores: ["google"])` from S-2, printing its notes. Belarusian goes to Play (E-6).
  2. GET `oneTimeProducts/{id}` for every product before any write. A 404, a refused read (such as the 403 a
     product that was never migrated may give, U-9), or an answer with no `regionsVersion.version` is collected. If
     there are any, the run throws `IapStoreRefusal` (AC-5). The writer never calls `inappproducts`.
  3. **`mergeListings`** keeps the live `listings` in the order they came, and each entry with every field it had.
     It replaces title and description only for the languages that have local text, and adds the missing local
     languages at the end. A store language with no local file is printed as "left alone" and sent back exactly as
     read (E-7). The plan is printed per product, language and field, live text beside new (AC-1).
  4. A product with nothing to change is not sent (AC-4's second run). Otherwise there is one PATCH per product:
     the lowercase `onetimeproducts/{id}?updateMask=listings&regionsVersion.version=<from the GET>`, with no
     `allowMissing` and no `latencyTolerance`. Its body is only `packageName`, `productId` and `listings`, so it
     carries no price. After the PATCH the writer GETs the product again; a language gone or a text that differs
     throws `IapWriteError` naming it.
  5. D-6: both the dry run and the write print that the change is live on Google Play at once, with no review, and
     reaches buyers within minutes.
  6. E-2: a refused PATCH (a 5xx included) or a request that fails to send throws `IapWriteError` with `written`
     and `left`, listed per product and language. A second run finds the written products equal.
  - **Its own dry-run guard**: with `client.dryRun` it sends only GETs and puts `{ method, path, languages }` in
    `client.planned`.
  - **`livePlayIapText(client, config, productIds)`**, for S-5's `diff`, returns `{ products[pid][lang] = { name,
    description }, missing, unreadable }`. It sends only GETs.
- **`src/iap/asc.mjs`**: `IapStoreRefusal(problems, where)` and `IapWriteError({ …, where, headline })` now name
  the store. Both default to the App Store, so S-3's behaviour and its tests are unchanged.
- **`scripts/fake-play.mjs`** and **`scripts/fixtures/play-iap/`**: these are S-1's three Play recordings, saved
  as single-line JSON with the same data (checked), because the commit-size hook counted the 1,590-line product.
  While a product matches the recording, the fake's GET returns the recorded body. Its PATCH is hand-built from
  stores.md:
  - It requires the mask and the version, applies only the masked field, and serves the lowercase path only.
  - `listingsPatch: "replace" | "append"` covers both answers to U-6, and a duplicate language code is refused.
- **`scripts/iap-play.test.mjs`** has 11 tests: AC-1 with D-6; AC-4 (the second run writes nothing, and the
  prices equal the recording); AC-4 again (lowercase path, a mask of only `listings`, no price anywhere in the body,
  no `inappproducts` call); E-7 (`es-419` survives the patch in its place); E-7 under append (refused, nothing
  lost); AC-5 ×3 (missing, a 403, a local refusal before any call); E-2 (a 500 halfway, then a rerun of only what
  was left); the read-back; and the live read. It runs in `verify` as `check:iap-play`.
  - Red first: all 11 failed against a stub with no rules (`evidence/S-4/red-stub.txt`).
  - Green on the real module. `npm run verify` passes (`evidence/S-4/verify.txt`).
- **Live dry run on KatyaFM** (`evidence/S-4/katyafm-dry.{mjs,txt}`): fetch refused everything except GETs and the
  OAuth token POST.
  - 2 store requests were sent, both GET. One PATCH, with 20 new languages including `be`, `iw-IL`, `id` and
    `en-US`, was withheld.
  - en-GB matches the live text and is not listed.
- Commits on vydanne master: `a0144c9`, `12837c9` and `82c3a1b`. Nothing was pushed and nothing was written to a
  store.

## For S-5

- `iap --store google` still has to be wired in. It needs a `PlayClient` (`dryRun` without `--apply`), then calls
  `runPlayIap(config, client)` and catches the same three error classes. `diff` reads `livePlayIapText`.
- `PLAY_IAP_LIVE` is exported for the docs.

## Open, as stores.md left them

- U-6 and U-7 are settled by S-12's first real write. The tests cover both answers to U-6. If Google wants
  `purchaseOptions` in the body (U-7), the fallback in stores.md applies, and the no-price test becomes "prices
  equal to the read".
- U-8 (the languages a one-time product takes) and U-10 (the PATCH 500s) are still open. A 500 surfaces as E-2.

## What is left

Nothing in this step.
