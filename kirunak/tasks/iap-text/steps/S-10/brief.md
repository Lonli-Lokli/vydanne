# vydanne/iap-text S-10: KatyaFM's purchase text ready, dry runs on both stores

You run one step of a task whose file the owner approved and froze. Do this step only, then stop.

## What this step does, quoted from the plan

in `~/sources/katyafm` on master, after `git status` shows no change of its own in the files touched: its `vydanne` pin moves to `^1.7.0`, and its config names what the folders fill (`en` filling en-GB and en-US, D-5), with `npm run store:iap` (or the script that runs `vydanne iap`) still working. Then the dry runs only, `npx vydanne iap` and `npx vydanne iap --store google`, and `npx vydanne diff`, each saved whole into the evidence: the 20 folders' products, languages and fields, live beside new, Belarusian skipped on the App Store (E-6). A refusal is fixed in KatyaFM's files only if it is plainly KatyaFM's, else the step stops and names it. One commit in katyafm naming `(vydanne/iap-text S-10)`, holding only the files this step changed. No `--apply`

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

- AC-10 After KatyaFM's purchase text is written in its 20 languages, `diff` shows no purchase text that differs on either store. [owner 2026-12-16 Q-9]
- E-5 When both `en` and `en-GB` folders exist, en-GB's own folder fills en-GB, whatever the config says `en` fills. [owner 2026-12-16 Q-10]
- E-6 Belarusian is skipped on the App Store, which has no Belarusian, with a line saying so; it goes to Google Play. [owner 2026-12-16 Q-2]

## Inputs

- task: kirunak/tasks/iap-text/task.md
- kirunak/tasks/iap-text/research/stores.md
- kirunak/tasks/iap-text/steps/S-5/report.md

## Pointers

From the scout, before this step started: read these ranges first; they may be incomplete.

- `package.json:67` — `"vydanne": "^1.3.0"` (devDependencies), the pin to move to `^1.7.0`. Only this line is the pin; `package.json:8-27` lists the `store:*` and `play:*` scripts, none of which the step needs to change.
  ```
      "vydanne": "^1.3.0",
      "zdymak": "^1.7.0"
  ```
- `package.json:21` — `"store:iap": "vydanne iap",` (the script to keep working; `play:*` IAP runs `vydanne iap --store google` directly, no script exists for it).
- `package.json:11` — `"store:diff": "vydanne diff",` and `package.json:25` — `"play:diff": "vydanne diff --store google",`, the diff runs.
- `vydanne.config.mjs:147-162` — the `iaps` block, the product `app.kupalinka.katyafm.full`, read-only for this step.
  ```
    iaps: [
      {
        productId: 'app.kupalinka.katyafm.full',
        type: 'non-consumable',
        price: null, // the owner's, tasks 2.8
  ```
- `vydanne.config.mjs:140-146` — comment: vydanne creates no IAP; `npm run store:iap` only checks the fields.
- `vydanne.config.mjs:89` — `primaryLocale: "en-GB", // fallback for every locale without its own listing`.
- `vydanne.config.mjs:176-177` — `metadataDir: "fastlane/metadata/android"`, `defaultLocale: "en-GB"` (Play side).
- `fastlane/iap/app.kupalinka.katyafm.full/` — the IAP texts: 20 locale folders (`ar be bn de en es fr he hi id it ja ko pl pt ru tr uk ur zh`, 20 counted), each with `display_name.txt` and `description.txt`. `en/` and `be/` both hold those two files. This is the content the dry runs read.
- `composeApp/src/commonMain/kotlin/app/kupalinka/katyafm/FullVersion.kt:22` — comment naming the product "in both stores and in `vydanne.config.mjs` `iaps`" (read-only context).

Repo state (for the commit): `git status` in katyafm shows ` M kirunak/tasks/music-next/progress.md`. That file is not in the step's set, so the commit must stage only the files this step changes and leave it alone. No `node_modules` exists in katyafm, so `npx vydanne` will fetch the package from the registry, as the earlier kit-review uploads did (`kirunak/tasks/kit-review/evidence/S-16-upload.txt:4`).

Not found:
- A `kirunak/tasks/iap-text` folder in katyafm. The `iap-text` task (its `notes.md`, `research/`, `review.md` in the git status you gave) lives in the vydanne repo, not here.
- Any config line that maps the folders to store locales (`en` → en-GB and en-US, the D-5 rule). `vydanne.config.mjs` does not name it; the mapping, if it exists, is in vydanne's code, which I did not search (no `node_modules` here).
- A definition of E-6 (Belarusian skipped on the App Store) in katyafm. The only `E-6` hits are in `kirunak/tasks/move-to-gulnya-master/plan.md:198` and `review-2.md`, about a different task. Searched: `rg` over katyafm for `E-6`, `be-BY`, `Belarus`.
- An evidence folder for `iap-text` (S-10) in katyafm. Searched: `kirunak/tasks/` names and `rg -i iap`.
- A `package-lock.json` in katyafm. Not checked, so it may also change with the pin.

Judgement, not mine to make: whether `be` should be skipped for the App Store, and whether `en` is correctly filling both en-GB and en-US, are for the caller to check against the vydanne source and D-5/E-6.

## Outputs: write every one

- kirunak/tasks/iap-text/evidence/S-10-dry-runs.md

## Rules

- One bounded job: about 60 calls at most. If the step needs more, write `kirunak/tasks/iap-text/steps/S-10/needs.json` as
  `{ "unfinished": "<what is left>" }`, write the report, and end your turn: this conversation resumes once with half
  more budget. A step that ends with no needs.json is done, so never end one with work left or with its last heavy
  job failing.
- Read with ranges: find the place with `grep -n` first, then read only the lines you need.
- No heavy job here (a build, a test run, an emulator or a simulator). When the step needs one, write
  `kirunak/tasks/iap-text/steps/S-10/needs.json` as
  `{ "heavy": { "what": "<what it is>", "command": ["<program>", "<argument>"], "maxMinutes": <minutes> }, "then": "resume" }`
  and end your turn. The job runs outside this conversation, which then resumes with its result. When you have a
  measured length of the same job (a past run's minutes), add `"expectMinutes": <minutes>`, no more than
  `maxMinutes`; without one, leave it out.
- When you write or change a plan's steps: put each `[heavy]` step after every step that does not take its output
  (`needs:` them), split one stated over the workspace's short line or mark it `resumable: yes` or `long: <why>`, and
  leave store sets to a release's `final: yes` steps, each saying in its title what it makes (`sooner: <why>` only
  when the owner needs one before). `k plan check` names what breaks these.
- A question only the owner can answer: write `kirunak/tasks/iap-text/steps/S-10/needs.json` as `{ "owner": "<the question>" }` and end
  your turn.
- No agents.
- Every result is a file under `kirunak/tasks/iap-text/steps/S-10/`, or under `kirunak/tasks/iap-text/evidence/` named `S-10-<name>` or inside `kirunak/tasks/iap-text/evidence/S-10/`: the evidence commit takes only those. The task file is frozen: never edit it.
- Last, write `kirunak/tasks/iap-text/steps/S-10/report.md`, at most a page: what you did, the files, what is left.
