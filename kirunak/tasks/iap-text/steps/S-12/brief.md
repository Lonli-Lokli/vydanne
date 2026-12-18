# vydanne/iap-text S-12: KatyaFM's purchase text written, and diff clean

You run one step of a task whose file the owner approved and froze. Do this step only, then stop.

## What this step does, quoted from the plan

in `~/sources/katyafm`, only for the stores S-11's yes names: `npx vydanne iap --apply` and `npx vydanne iap --store google --apply`, each run a second time to show it writes nothing (AC-2, AC-4), then `npx vydanne diff` showing no purchase text that differs on either store (AC-10). Each run's output saved whole into the evidence, with the App Store's line that the old text stays on sale until a person submits it (AC-3). Nothing is submitted for review (O-5). A refusal or a failure stops the step and names it; nothing is retried with other flags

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

- AC-2 `iap --apply` writes every language to the App Store; a second run writes nothing. [owner 2026-12-16 Q-9]
- AC-3 On an approved App Store purchase, `iap --apply` fills a new draft version and says the old text stays on sale until a person submits it. [owner 2026-12-16 Q-9]
- AC-4 `iap --store google --apply` changes only names and descriptions; prices, purchase options and other languages stay as they were. A second run writes nothing. [owner 2026-12-16 Q-9]
- AC-10 After KatyaFM's purchase text is written in its 20 languages, `diff` shows no purchase text that differs on either store. [owner 2026-12-16 Q-9]

## Inputs

- kirunak/tasks/iap-text/evidence/S-11-write-yes.md
- kirunak/tasks/iap-text/evidence/S-10-dry-runs.md

## Pointers

From the scout, before this step started: read these ranges first; they may be incomplete.

Step: KatyaFM purchase text write, then diff. Pointers only. Note that `npx vydanne` in `~/sources/katyafm` runs the installed `node_modules/vydanne` 1.7.0, not the source in `~/sources/vydanne/src`. The line numbers below are from the vydanne source; check them against the installed copy if they differ.

**KatyaFM side (what the step reads)**

- `katyafm/package.json:21` — `"store:iap": "vydanne iap",` (the script; the step uses `npx vydanne` directly).
- `katyafm/package.json:67` — `"vydanne": "^1.7.0",` (installed 1.7.0 per `node_modules/vydanne/package.json`).
- `katyafm/vydanne.config.mjs:151-164` — `iaps` block, product `app.kupalinka.katyafm.full`, the English fields it reads:
  ```
    iaps: [
      {
        productId: 'app.kupalinka.katyafm.full',
  ```
- `katyafm/vydanne.config.mjs:182-183` — Play `localeMap: { en: ["en-GB", "en-US"] }`, so `en` fills both English Play locales.
- `katyafm/fastlane/iap/app.kupalinka.katyafm.full/<lang>/display_name.txt` and `description.txt` — 20 language folders (ar be bn de en es fr he hi id it ja ko pl pt ru tr uk ur zh). Read by `iap` and `diff`; not edited by this step.

**vydanne source (what runs, and what the output will say)**

- `src/commands/iap.mjs:14-15` — `run()`; `VYDANNE_FLATTEN` set takes the flatten branch instead of the writer. The step must not set it.
- `src/commands/iap.mjs:20-21` — `iapStep` → `iapCommand(runAscIap, …)`.
- `src/iap/command.mjs:13` — `export async function iapCommand(writer, config, client, opts = {}, { note } = {})`; the dry-run/apply entry point.
- `src/iap/asc.mjs:131` — `runAscIap`; `src/iap/asc.mjs:142` — `const apply = !client.dryRun;`.
- `src/iap/asc.mjs:116-119` — `withhold()`, the writer's own dry-run guard; `src/iap/asc.mjs:171` — `if (!apply) { withhold(client, method, path, body); continue; }`.
- `src/iap/asc.mjs:70-90` — `planAscIap`: refusals. Excerpt:
  ```
    if (ASC_IAP_LOCKED.has(p.state)) {
      problems.push(`${pid}: the purchase is ${p.state}, and its text cannot change until review ends`);
  ```
  Also `src/iap/asc.mjs:83` (version in review or unknown state) and `src/iap/asc.mjs:77` (purchase locked).
- `src/iap/asc.mjs:179` — the AC-3 line the saved output must contain:
  ```
  console.log(yellow(`  ${plan.productId}: the text on sale stays version ${plan.version.version}'s until a person submits the new version in App Store Connect${apply ? "" : " (once --apply makes it)"}`));
  ```
- `src/play/commands/iap.mjs:6` — Play writer: dry run sends only GETs until `--apply`; a change is live at once.
- `src/iap/play.mjs:138` — `runPlayIap`; `src/iap/play.mjs:162` — the "live at once" line printed in dry run and write (`PLAY_IAP_LIVE`, `src/iap/play.mjs:37`).
- `src/iap/play.mjs:150-152` — a missing one-time product or unreadable product refuses before any write (the `problems` list).
- `src/commands/diff.mjs:90` — `actionable += await iapDiff("asc", config, client);`; `src/commands/diff.mjs:93` — the final "in sync" / "actionable difference(s)" line.
- `src/iap/diff.mjs:38` — `iapDiff(store, config, client, opts)`, which prints per product, language and field.

**Gate evidence**

- `kirunak/tasks/iap-text/evidence/S-11-write-yes.md` — the owner's dated yes, per store (exists). Confirm it names both stores before running `--store google --apply`.
- `kirunak/tasks/iap-text/plan.md:118` — the S-12 "what" line this step follows.
- Output of the S-10 dry runs for comparison: `kirunak/tasks/iap-text/evidence/S-10/iap-asc.txt`, `iap-google.txt`, `diff-asc.txt`.

Not found: an `S-11` step folder under `kirunak/tasks/iap-text/steps/` (only S-1 to S-10 and S-12 exist; the S-11 record is `evidence/S-11-write-yes.md`). No `diff --store google` path in `src/commands/diff.mjs` beyond `src/commands/diff.mjs:90` (Play diff is called from `src/play/commands/diff.mjs`, not checked further). Searched: `src/iap/`, `src/commands/iap.mjs`, `src/commands/diff.mjs`, `src/play/commands/`, `katyafm/package.json`, `katyafm/vydanne.config.mjs`, `katyafm/fastlane/iap/`, `kirunak/tasks/iap-text/`.

## Outputs: write every one

- kirunak/tasks/iap-text/evidence/S-12-write.md

## Rules

- One bounded job: about 40 calls at most. If the step needs more, write `kirunak/tasks/iap-text/steps/S-12/needs.json` as
  `{ "unfinished": "<what is left>" }`, write the report, and end your turn: this conversation resumes once with half
  more budget. A step that ends with no needs.json is done, so never end one with work left or with its last heavy
  job failing.
- Read with ranges: find the place with `grep -n` first, then read only the lines you need.
- No heavy job here (a build, a test run, an emulator or a simulator). When the step needs one, write
  `kirunak/tasks/iap-text/steps/S-12/needs.json` as
  `{ "heavy": { "what": "<what it is>", "command": ["<program>", "<argument>"], "maxMinutes": <minutes> }, "then": "resume" }`
  and end your turn. The job runs outside this conversation, which then resumes with its result. When you have a
  measured length of the same job (a past run's minutes), add `"expectMinutes": <minutes>`, no more than
  `maxMinutes`; without one, leave it out.
- When you write or change a plan's steps: put each `[heavy]` step after every step that does not take its output
  (`needs:` them), split one stated over the workspace's short line or mark it `resumable: yes` or `long: <why>`, and
  leave store sets to a release's `final: yes` steps, each saying in its title what it makes (`sooner: <why>` only
  when the owner needs one before). `k plan check` names what breaks these.
- A question only the owner can answer: write `kirunak/tasks/iap-text/steps/S-12/needs.json` as `{ "owner": "<the question>" }` and end
  your turn.
- No agents.
- Every result is a file under `kirunak/tasks/iap-text/steps/S-12/`, or under `kirunak/tasks/iap-text/evidence/` named `S-12-<name>` or inside `kirunak/tasks/iap-text/evidence/S-12/`: the evidence commit takes only those. The task file is frozen: never edit it.
- Last, write `kirunak/tasks/iap-text/steps/S-12/report.md`, at most a page: what you did, the files, what is left.
