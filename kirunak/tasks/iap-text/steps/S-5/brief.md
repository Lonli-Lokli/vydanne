# vydanne/iap-text S-5: iap, push and diff wired, with docs and types

You run one step of a task whose file the owner approved and froze. Do this step only, then stop.

## What this step does, quoted from the plan

the existing `iap` command learns to write (D-2): a dry run until `--apply` on both stores, `--store google` for Play, the validation and `VYDANNE_FLATTEN` it does today kept. `push` runs it on the App Store as one of its steps, dry or applied with the rest, and an app with no purchases passes through it (AC-6). `diff` shows the purchase text that differs, per product, language and field, on both stores (AC-7). README and the skill's docs, `bin/` help and `types/index.d.ts` describe the command, and `npm run verify` passes with a test for each of AC-1 to AC-7 (AC-8): the report lists each AC with its test's file and name

## The plan's rules for every step, quoted from the plan

Base: vydanne master b2ba580 (2026-12-18). Work in `~/sources/vydanne` on master; npm has 1.6.0 (tag v1.6.0) while
package.json says 1.5.0, because publish.yml takes the version from the release's tag, so this task's release is
**v1.7.0** (D-9, notes.md). The gulnya change (D-7) is its own commit in `~/sources/gulnya` on master, and KatyaFM's in
`~/sources/katyafm` on master, each naming `(vydanne/iap-text S-n)` and holding only that step's files: both repos are
shared with other sessions, so a step commits its own paths and never stages anything else.

**Build rules for every step**: plain Node ESM like the rest of `src/`, no new dependency. Every store call goes
through vydanne's clients (`src/client.mjs` for App Store Connect, `src/play/client.mjs` for Play), and each writer
has its own dry-run guard, since Play's one-time products sit outside edits and PlayClient's guard covers only an
edit's commit (notes.md). Tests are `node --test` files in `scripts/`, run on recorded store answers and never on a
live store (D-8), each added to `npm run verify` as its own `check:` script, and `npm run check:docs` and
`check:types` keep the docs and `types/index.d.ts` in step with the code. A fix and every new rule see their test red
first (owner 2026-11-08). The store limits are D-3's and the codes D-4's: one table per store in code, never
scattered. No step writes to a live store, publishes to npm or pushes, except S-9 and S-12, each after the owner's
dated yes in the session (D-9, D-10). Read-only store calls (GET) are allowed for research and dry runs. No new
kirunak draft or bug: work this task needs is an amendment (owner 2026-12-05). Nothing here needs the heavy queue:
`npm run verify` is a light Node check.

## The task's goal, quoted from the frozen file

One command, `npx vydanne iap --apply`, writes every in-app purchase's name and description, in every language the app has files for, to App Store Connect and Google Play. `vydanne diff` shows where the stores differ from the files. It works for every app, and nobody types these texts into a console by hand. [owner 2026-12-16 Q-1]

## The lines this step covers, quoted from the frozen file

- AC-1 Like every other vydanne command, `iap` is a dry run until `--apply`, on both stores and inside `push`: it lists each product, language and field it would write, live text beside new, and writes nothing. [owner 2026-12-16 Q-9]
- AC-6 `push` runs `iap` on the App Store, and an app with no purchases passes through it. [owner 2026-12-16 Q-9]
- AC-7 `diff` shows purchase text that differs, per field, on both stores. [owner 2026-12-16 Q-9]
- AC-8 The docs and types describe the command, and `npm run verify` passes with a test for each of AC-1 to AC-7. [owner 2026-12-16 Q-9]

## Inputs

- task: kirunak/tasks/iap-text/task.md
- kirunak/tasks/iap-text/steps/S-3/report.md
- kirunak/tasks/iap-text/steps/S-4/report.md
- src/commands/iap.mjs
- src/commands/push.mjs
- src/commands/diff.mjs
- bin/vydanne.mjs

## Pointers

From the scout, before this step started: read these ranges first; they may be incomplete.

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

## Outputs: write every one

- kirunak/tasks/iap-text/steps/S-5/report.md

## Rules

- One bounded job: about 90 calls at most. If the step needs more, write `kirunak/tasks/iap-text/steps/S-5/needs.json` as
  `{ "unfinished": "<what is left>" }`, write the report, and end your turn: this conversation resumes once with half
  more budget. A step that ends with no needs.json is done, so never end one with work left or with its last heavy
  job failing.
- Read with ranges: find the place with `grep -n` first, then read only the lines you need.
- No heavy job here (a build, a test run, an emulator or a simulator). When the step needs one, write
  `kirunak/tasks/iap-text/steps/S-5/needs.json` as
  `{ "heavy": { "what": "<what it is>", "command": ["<program>", "<argument>"], "maxMinutes": <minutes> }, "then": "resume" }`
  and end your turn. The job runs outside this conversation, which then resumes with its result. When you have a
  measured length of the same job (a past run's minutes), add `"expectMinutes": <minutes>`, no more than
  `maxMinutes`; without one, leave it out.
- When you write or change a plan's steps: put each `[heavy]` step after every step that does not take its output
  (`needs:` them), split one stated over the workspace's short line or mark it `resumable: yes` or `long: <why>`, and
  leave store sets to a release's `final: yes` steps, each saying in its title what it makes (`sooner: <why>` only
  when the owner needs one before). `k plan check` names what breaks these.
- A question only the owner can answer: write `kirunak/tasks/iap-text/steps/S-5/needs.json` as `{ "owner": "<the question>" }` and end
  your turn.
- No agents.
- Every result is a file under `kirunak/tasks/iap-text/steps/S-5/`, or under `kirunak/tasks/iap-text/evidence/` named `S-5-<name>` or inside `kirunak/tasks/iap-text/evidence/S-5/`: the evidence commit takes only those. The task file is frozen: never edit it.
- Last, write `kirunak/tasks/iap-text/steps/S-5/report.md`, at most a page: what you did, the files, what is left.
