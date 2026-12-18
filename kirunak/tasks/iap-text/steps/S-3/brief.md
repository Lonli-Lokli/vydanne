# vydanne/iap-text S-3: The App Store writer

You run one step of a task whose file the owner approved and froze. Do this step only, then stop.

## What this step does, quoted from the plan

from S-2's text, the App Store side of `iap`: find each product (a product not in the store refuses before any write, AC-5), refuse one in review naming it (E-1), plan per product, language and field with the live text beside the new (AC-1), and with `--apply` create or update each localization; an approved purchase gets its text in a new draft version, and the run says the old text stays on sale until a person submits it (AC-3). A language in the store with no local file is left alone (E-7). A write that fails halfway names the languages written, and a second run writes only the rest (E-2); a run with nothing to change writes nothing (AC-2). Export a read of the live text per field for S-5's `diff`. Tests on S-1's recorded answers through the fake-asc pattern, one per AC and E this step covers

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
- AC-2 `iap --apply` writes every language to the App Store; a second run writes nothing. [owner 2026-12-16 Q-9]
- AC-3 On an approved App Store purchase, `iap --apply` fills a new draft version and says the old text stays on sale until a person submits it. [owner 2026-12-16 Q-9]
- AC-5 `iap` refuses before any write, naming the cause: text outside a store's limit, a missing name or description file, a product not in the store, a config text and a file that differ, a folder that is no known language. [owner 2026-12-16 Q-9]
- E-1 An App Store purchase that is in review cannot be changed: refused, naming it, before any write. [owner 2026-12-16 Q-10]
- E-2 A write that fails halfway says which languages were written; running it again writes only the rest. [owner 2026-12-16 Q-10]
- E-6 Belarusian is skipped on the App Store, which has no Belarusian, with a line saying so; it goes to Google Play. [owner 2026-12-16 Q-2]
- E-7 A language in the store with no local files is left alone, never deleted. [owner 2026-12-16 Q-2]

## Inputs

- task: kirunak/tasks/iap-text/task.md
- kirunak/tasks/iap-text/research/stores.md
- kirunak/tasks/iap-text/research/recorded
- kirunak/tasks/iap-text/steps/S-2/report.md
- src/client.mjs
- scripts/fake-asc.mjs

## Pointers

From the scout, before this step started: read these ranges first; they may be incomplete.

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

## Outputs: write every one

- kirunak/tasks/iap-text/steps/S-3/report.md

## Rules

- One bounded job: about 100 calls at most. If the step needs more, write `kirunak/tasks/iap-text/steps/S-3/needs.json` as
  `{ "unfinished": "<what is left>" }`, write the report, and end your turn: this conversation resumes once with half
  more budget. A step that ends with no needs.json is done, so never end one with work left or with its last heavy
  job failing.
- Read with ranges: find the place with `grep -n` first, then read only the lines you need.
- No heavy job here (a build, a test run, an emulator or a simulator). When the step needs one, write
  `kirunak/tasks/iap-text/steps/S-3/needs.json` as
  `{ "heavy": { "what": "<what it is>", "command": ["<program>", "<argument>"], "maxMinutes": <minutes> }, "then": "resume" }`
  and end your turn. The job runs outside this conversation, which then resumes with its result. When you have a
  measured length of the same job (a past run's minutes), add `"expectMinutes": <minutes>`, no more than
  `maxMinutes`; without one, leave it out.
- When you write or change a plan's steps: put each `[heavy]` step after every step that does not take its output
  (`needs:` them), split one stated over the workspace's short line or mark it `resumable: yes` or `long: <why>`, and
  leave store sets to a release's `final: yes` steps, each saying in its title what it makes (`sooner: <why>` only
  when the owner needs one before). `k plan check` names what breaks these.
- A question only the owner can answer: write `kirunak/tasks/iap-text/steps/S-3/needs.json` as `{ "owner": "<the question>" }` and end
  your turn.
- No agents.
- Every result is a file under `kirunak/tasks/iap-text/steps/S-3/`, or under `kirunak/tasks/iap-text/evidence/` named `S-3-<name>` or inside `kirunak/tasks/iap-text/evidence/S-3/`: the evidence commit takes only those. The task file is frozen: never edit it.
- Last, write `kirunak/tasks/iap-text/steps/S-3/report.md`, at most a page: what you did, the files, what is left.
