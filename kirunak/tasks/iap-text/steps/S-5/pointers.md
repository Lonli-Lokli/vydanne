Read-only search; nothing changed. The step is about where the wiring still has to go, and the writers already exist but nothing calls them yet.

src/commands/iap.mjs:
- `src/commands/iap.mjs:9-27` — `run(config)` is the old validator: name ≤30, description ≤45, prints the two image slots. It takes no client and never writes.
- `src/commands/iap.mjs:10` — `if (process.env.VYDANNE_FLATTEN) return flatten(...)`. Keep this branch.
- `src/commands/iap.mjs:29-34` — `flatten()`, the sharp RGB conversion, kept as is.

Writers (not yet called from the CLI):
- `src/iap/asc.mjs:131-135` — `export async function runAscIap(config, client, opts = {})`, which runs `checkIapText(...stores:["asc"])` first.
- `src/iap/play.mjs:138-140` — `export async function runPlayIap(config, client, opts = {})`, which runs `checkIapText(...stores:["google"])` first.
- `src/iap/local.mjs:45` — `readIapText(...)`. Its checker is `checkIapText` (about line 159 onward).
- `src/iap/asc.mjs:20` and `src/iap/play.mjs` import `checkIapText` from `./local.mjs`.

Dispatch and registry:
- `src/registry.mjs:31` — `iap: { mod: "iap", client: false },`. The command has no client and no `writes` flag, so the dry-run gate and `--apply` do not apply to it yet.
- `bin/vydanne.mjs:18-19` — `const si = argv.indexOf("--store"); const store = si >= 0 ? argv[si + 1] : "apple";`
- `bin/vydanne.mjs:24` — the store is validated to `apple` or `google`.
- `bin/vydanne.mjs:92-102` — the Google branch loads `../src/play/commands/${spec.mod}.mjs`, and `iap` is not in `PLAY_COMMANDS`, so `--store google` has no route yet.
- `bin/vydanne.mjs:108-123` — the Apple branch loads `src/commands/${spec.mod}.mjs` and handles dry runs through `client.planned`.

Push and diff:
- `src/commands/push.mjs:45-56` — `const STEPS = [ ["prepare", prepare], ["fill", fill], ["previews", previews], ["creative", creative], ["age-rating", ageRating], ["review-contact", reviewContact], ["accessibility", accessibility], ["preflight", preflight], ];` There is no `iap` entry. AC-6 needs one, probably between `fill` and `previews`, with a passthrough when there are no purchases.
- `src/commands/push.mjs:59-68` — `resolveSkips` validates names against `STEPS`, so the new step is skippable automatically.
- `src/commands/diff.mjs:29` — `export async function run(config, client)`. Its Apple read is `diff.mjs:42-45`, `client.editVersion(...)` then `client.versionLocalizations(v.id)`. Purchase text is not compared. AC-7 needs `liveAscIapText` (asc.mjs:23 re-export) and `livePlayIapText` (play.mjs test import).
- `src/iap/play.mjs` and `src/iap/asc.mjs` each export their `live*IapText` read for diff.

Docs and types:
- `bin/vydanne.mjs:170` — `  iap             validate IAP fields; VYDANNE_FLATTEN=<png> flattens a screenshot to RGB`. This is the help line to rewrite.
- `README.md:266` — `| \`iap\` | Checks your in-app purchase text fits, and can strip transparency from an image. |`
- `README.md:252-253` — the `push` and `diff` rows, which need the new step and the purchase-text diff.
- `README.md:271-274` — the `--store google` list and the `--apply` list. `iap` is missing from both.
- `SKILL.md:250` — `… \`iap\` (validate +`, which describes the old behaviour.
- `SKILL.md:478` — `VYDANNE_FLATTEN=<png>` (iap), which stays.
- `types/index.d.ts:39` — `| 'iap'` in the command union. Possibly the `writes` marker at lines 608-611 also applies.
- `types/index.d.ts:71` — `export interface IapConfig`.
- `types/index.d.ts:17-20` — the `push` description and step union.

Verify wiring:
- `package.json` `verify` script already includes `check:iap-local`, `check:iap-asc` and `check:iap-play`. Those run `scripts/iap-local.test.mjs`, `scripts/iap-asc.test.mjs` and `scripts/iap-play.test.mjs`.
- AC-1 to AC-5 have tests in those files, for example `scripts/iap-asc.test.mjs:44` (AC-1) and `scripts/iap-play.test.mjs:54` (AC-1, D-6).
- AC-6 and AC-7 have no tests yet. `diff` does not depend on a purchase-text test, and `push` has no iap step.
- AC-8 needs a new `check:` script that covers AC-1 to AC-7 and an entry in the `verify` chain. Check it against `scripts/check-docs.mjs` and `scripts/check-types.mjs`.

Not found: any caller of `runAscIap` or `runPlayIap` outside the iap modules and their tests (`rg` across src, bin, scripts). Any `iap` entry in `STEPS` in push.mjs. Any `iap` or purchase-text reference in `diff.mjs` beyond the list above. Any AC-6 or AC-7 test. Any `iap` entry in `PLAY_COMMANDS`. A `check:iap-diff` or similar script. (Searched with `rg` over `src/`, `bin/`, `scripts/` and `package.json`.)
