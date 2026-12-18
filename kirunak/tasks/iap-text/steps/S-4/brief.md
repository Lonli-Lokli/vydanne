# vydanne/iap-text S-4: The Google Play writer

You run one step of a task whose file the owner approved and froze. Do this step only, then stop.

## What this step does, quoted from the plan

the Play side of `iap --store google`, on monetization.onetimeproducts as S-1 found it: read each product (one not in the store refuses before any write, AC-5), merge the new names and descriptions into its listings, and patch with an `updateMask` that names only the listings, so prices, purchase options and the languages with no local file stay as they were (AC-4, E-7). Its own dry-run guard; the dry run and the write both print that a change is live at once (D-6). A run with nothing to change writes nothing (AC-4); a failure halfway names what was written (E-2). Export the same per-field read of the live text as S-3. Tests on S-1's recorded answers, among them one that a language the files lack survives the patch, and one that the request body carries no price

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
- AC-4 `iap --store google --apply` changes only names and descriptions; prices, purchase options and other languages stay as they were. A second run writes nothing. [owner 2026-12-16 Q-9]
- AC-5 `iap` refuses before any write, naming the cause: text outside a store's limit, a missing name or description file, a product not in the store, a config text and a file that differ, a folder that is no known language. [owner 2026-12-16 Q-9]
- E-2 A write that fails halfway says which languages were written; running it again writes only the rest. [owner 2026-12-16 Q-10]
- E-7 A language in the store with no local files is left alone, never deleted. [owner 2026-12-16 Q-2]

## Inputs

- task: kirunak/tasks/iap-text/task.md
- kirunak/tasks/iap-text/research/stores.md
- kirunak/tasks/iap-text/research/recorded
- kirunak/tasks/iap-text/steps/S-2/report.md
- kirunak/tasks/iap-text/steps/S-3/report.md
- src/play/client.mjs

## Pointers

From the scout, before this step started: read these ranges first; they may be incomplete.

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

## Outputs: write every one

- kirunak/tasks/iap-text/steps/S-4/report.md

## Rules

- One bounded job: about 90 calls at most. If the step needs more, write `kirunak/tasks/iap-text/steps/S-4/needs.json` as
  `{ "unfinished": "<what is left>" }`, write the report, and end your turn: this conversation resumes once with half
  more budget. A step that ends with no needs.json is done, so never end one with work left or with its last heavy
  job failing.
- Read with ranges: find the place with `grep -n` first, then read only the lines you need.
- No heavy job here (a build, a test run, an emulator or a simulator). When the step needs one, write
  `kirunak/tasks/iap-text/steps/S-4/needs.json` as
  `{ "heavy": { "what": "<what it is>", "command": ["<program>", "<argument>"], "maxMinutes": <minutes> }, "then": "resume" }`
  and end your turn. The job runs outside this conversation, which then resumes with its result. When you have a
  measured length of the same job (a past run's minutes), add `"expectMinutes": <minutes>`, no more than
  `maxMinutes`; without one, leave it out.
- When you write or change a plan's steps: put each `[heavy]` step after every step that does not take its output
  (`needs:` them), split one stated over the workspace's short line or mark it `resumable: yes` or `long: <why>`, and
  leave store sets to a release's `final: yes` steps, each saying in its title what it makes (`sooner: <why>` only
  when the owner needs one before). `k plan check` names what breaks these.
- A question only the owner can answer: write `kirunak/tasks/iap-text/steps/S-4/needs.json` as `{ "owner": "<the question>" }` and end
  your turn.
- No agents.
- Every result is a file under `kirunak/tasks/iap-text/steps/S-4/`, or under `kirunak/tasks/iap-text/evidence/` named `S-4-<name>` or inside `kirunak/tasks/iap-text/evidence/S-4/`: the evidence commit takes only those. The task file is frozen: never edit it.
- Last, write `kirunak/tasks/iap-text/steps/S-4/report.md`, at most a page: what you did, the files, what is left.
