# S-5 report: iap, push and diff wired, with docs and types

## What I did

- **`iap` writes on both stores (AC-1).** In `src/registry.mjs`, `iap` is now `client: true, writes: true`, so bin makes it a dry run until `--apply`. It also carries `localWith: "VYDANNE_FLATTEN"`: with that variable set, bin builds no client and prints no dry-run banner, so flatten still works without credentials. `PLAY_COMMANDS.iap` has `writes: true, outsideEdit: true`. For an `outsideEdit` command, bin's Google branch says "only reads Play" and prints the withheld count from `client.planned`, because there is no edit to discard.
- **The commands.** `src/commands/iap.mjs` keeps the `VYDANNE_FLATTEN` branch and otherwise runs `iapStep` (`runAscIap`). The new `src/play/commands/iap.mjs` runs `runPlayIap`. Both go through the new `src/iap/command.mjs`, which turns `IapTextError`, `IapStoreRefusal` and `IapWriteError` into a printed reason and a failed command. Any other error is thrown. The old length check now runs as S-2's `checkIapText`, which also checks the config's `iaps`. The note about the two image slots is still printed.
- **`push` (AC-6).** `STEPS` is now prepare → fill → **iap** → previews → … → preflight and is exported. The step can be skipped by name. When an app has no purchase files and no `iaps`, the step prints "no in-app purchase text for the App Store" and makes no store call. `run` takes `{ steps }` only so the tests can run the real sequencer with stand-in steps.
- **`diff` (AC-7).** In the new `src/iap/diff.mjs`, `compareIapText` uses the writer's own `diffLanguages`, so `diff` and `iap` agree. `iapDiff(store, …)` prints each difference per product, language and field as `differs` or `local-only`, with the live text beside the local text. It also prints a missing or unreadable product and any local problems. A store language that has no local file is shown as "left alone" and not counted. Apple's `diff` calls it once per app, and Play's `diff` calls it after the edit is deleted.
- **Docs and types (AC-8).** Updated: the README `iap`, `push` and `diff` rows, the `--store google` and `--apply` lists, the pipeline section ("nine steps") and a new section, "In-app purchase text". Also `SKILL.md` (commands and flow), the `bin` help (`✎ iap`, push order, diff) and `types/index.d.ts` (the doc comment for `'iap'`, the push order, `localWith` and `outsideEdit`).
- **Tests.** `scripts/iap-wiring.test.mjs` (12 tests, `check:iap-wiring`), `scripts/iap-diff.test.mjs` (3 tests, `check:iap-diff`) and the shared helper `scripts/iap-app.mjs`. Both checks are in `verify`. They run on the real clients against S-3/S-4's recorded fakes.
  - Red first: 12 of 15 failed on the unwired code (`evidence/S-5/red-unwired.txt`, old src and bin with only `STEPS` exported). The 3 that passed are flatten, which is kept behaviour, and two that call this step's new, untracked modules directly.
  - `npm run verify` passes, 22 checks, exit 0 (`evidence/S-5/verify.txt`).
- **Live dry run on KatyaFM through the real bin** (`evidence/S-5/katyafm-dry.txt`, `get-only.mjs` preloaded so `fetch` refuses anything but GETs):
  - `iap`: 3 GETs, 20 writes withheld.
  - `iap --store google`: 1 GET, 1 PATCH withheld.
  - `diff`: 51 GETs, 38 purchase-text differences listed.
  - The Play `diff` command opens an edit with a POST, so only its purchase half was run, through `katyafm-play-diff.mjs`: 1 GET and 40 differences, including `be`.
- **Commits on vydanne master:** `135d77e`, `1c81f22`, `16e152a`, `e453c42`, `b9968ed`, `2c18230`. The size hook forced the split. Nothing was pushed, and nothing was written to a store.

## Each AC and its test

| AC | File | Test |
|---|---|---|
| AC-1 | scripts/iap-wiring.test.mjs | `AC-1: \`iap\` is a store write on both stores, so bin makes it a dry run until --apply`; `AC-1: \`vydanne iap\` dry run on the App Store lists …`; `AC-1: \`vydanne iap --store google\` dry run lists …`; `AC-1: a refusal fails the command …`; `AC-1: VYDANNE_FLATTEN still flattens …`; `AC-6, AC-1: push dry run lists the purchase text it would write, and writes nothing` |
| AC-1 | scripts/iap-asc.test.mjs, scripts/iap-play.test.mjs | `AC-1: a dry run lists each product, language and field …`; `AC-1, D-6: a dry run lists …` |
| AC-2 | scripts/iap-asc.test.mjs | `AC-2: --apply writes every language, and a second run writes nothing`; `AC-2: a run whose text matches the store makes no version` |
| AC-3 | scripts/iap-asc.test.mjs | `AC-3: an approved purchase gets its text in a new draft version …`; `AC-3: a draft version is filled, and no second version is made` |
| AC-4 | scripts/iap-play.test.mjs | `AC-4: --apply writes the names and descriptions, prices stay as they were …`; `AC-4: the PATCH names only the listings …` |
| AC-5 | iap-asc, iap-play and iap-local .test.mjs | `AC-5: a product not in the store refuses before any write …` (both stores); `AC-5: text outside the limit refuses …`; `AC-5, U-9: …`; `checkIapText refuses with every cause named … (AC-5)` |
| AC-6 | scripts/iap-wiring.test.mjs | `AC-6: \`push\` runs \`iap\` as a step, after fill …`; `AC-6: an app with no purchases passes through push's iap step with no purchase call`; `AC-6: push --apply writes the purchase text with the rest`; `AC-6: a purchase the store does not have stops push at iap …` |
| AC-7 | scripts/iap-diff.test.mjs | `AC-7: \`diff\` on the App Store shows the purchase text that differs …`; `AC-7: \`diff --store google\` shows …`; `AC-7: purchase text equal to the store is in sync …` |
| AC-8 | scripts/iap-wiring.test.mjs, plus check:docs and check:types | `AC-8: README, SKILL.md, --help and the types describe \`iap\` …`; `AC-8: \`npm run verify\` runs a test file for every iap line, AC-1 to AC-7` |

## Notes

- The Play `diff` command test stands in for the listing half's edit (`newEdit`, `getListings`, `deleteEdit`), because the purchase fake does not serve edits. Its purchase half is real.
- package.json still says 1.5.0, and the release is v1.7.0 by tag (D-9). That is not this step's.

## What is left

Nothing in this step.
