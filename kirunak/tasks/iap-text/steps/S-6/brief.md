# vydanne/iap-text S-6: The voice gate stops iap --apply

You run one step of a task whose file the owner approved and froze. Do this step only, then stop.

## What this step does, quoted from the plan

in `~/sources/gulnya`, `tools/voice/gate.mjs` adds `iap` to the commands it stops (its SHIPS list, line 27), with the text kind its readers already read from `fastlane/iap` (`tools/voice/readers.mjs`:77-80), for the App Store and `--store google` alike (D-7). A new `tools/voice/gate.test.mjs`, seen red first: `iap --apply` over purchase text with a voice error is refused, the same text without `--apply` is not stopped, and clean text passes. One commit in gulnya on master naming `(vydanne/iap-text S-6)`, holding only those two files; nothing in vydanne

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

- AC-9 The voice check refuses `iap --apply` on text with an error. [owner 2026-12-16 Q-9]

## Inputs

- task: kirunak/tasks/iap-text/task.md
- kirunak/tasks/iap-text/notes.md

## Pointers

From the scout, before this step started: read these ranges first; they may be incomplete.

Both files the step touches are in gulnya, and the SHIPS list and the iap reader are where the step says.

- `tools/voice/gate.mjs:27` — `const SHIPS = { prerelease: 'release', fill: 'listing', push: 'listing', prepare: 'listing' };` The `iap` entry goes here. Its text kind is `listing`, the same as `fill`, `push` and `prepare`.
- `tools/voice/gate.mjs:17-22` — `platformOf(command, google)` returns `null` for any command other than `prerelease`, so `iap` gets no `--platform` flag, for App Store and `--store google` alike.
- `tools/voice/gate.mjs:36-41` — `run(scope, cwd, command, google)` spawns `cli.mjs --gate=<scope>`, so an `iap` entry reaches the checker as `--gate=listing`.
- `tools/voice/gate.mjs:44-53` — `guardRelease({ argv, cwd })`: the refusal fires only when `--apply` is in `argv` (or `VYDANNE_COMMIT=1`) and a SHIPS key is in `argv`. It then prints `voice gate: refusing \`vydanne ${command} --apply\``. The `--store google` detection is at line 48.
  ```js
  const apply = argv.includes('--apply') || process.env.VYDANNE_COMMIT === '1';
  const command = Object.keys(SHIPS).find((c) => argv.includes(c));
  if (!apply || !command) return;
  ```
- `tools/voice/gate.mjs:56-65` — `voiceGate()` hook: `commands: Object.keys(SHIPS)` means adding `iap` to SHIPS also registers this hook for `iap`. Its `ctx.apply` check at line 61 is the same `--apply` gate.
- `tools/voice/readers.mjs:77-80` — the iap reader, verbatim:
  ```js
  // An in-app purchase's name and description per language, fastlane/iap/<productId>/<lang>/: vydanne creates no
  // in-app purchase, so a person types them into App Store Connect and the Play Console from these files.
  if ((m = p.match(/(?:^|\/)fastlane\/iap\/[^/]+\/([^/]+)\/(display_name|description)\.txt$/)))
    return { format: 'txt', locale: langOf(m[1]), kind: 'short', field: `iap_${m[2]}`, surface: 'listing' };
  ```
  Its `surface` is `listing`, which matches the `listing` scope SHIPS will map `iap` to.
- `tools/voice/gate.test.mjs` — does not exist yet; it is the new file. The only file in `tools/voice/` that imports `gate.mjs` is `gate.mjs` itself (`rg -ln`), so no existing test has to change.

Not found:
- `iap` as a command string in `tools/voice/cli.mjs`: no match for `'iap'`, `"iap"` or `--apply` there.
- Existing `tools/voice/*.test.mjs` files: none. Where other gulnya tests live (e.g. `tools/legacy-gate-lock.test.mjs`) and which runner they use was not checked.
- Any `iap` dispatch in `vydanne`: not searched, since the step rules out touching it. The `iap` command the gate guards is defined outside gulnya; the vydanne side is for the caller to confirm.

For the caller: the commit is only `tools/voice/gate.mjs` and `tools/voice/gate.test.mjs`. Adding `iap` to SHIPS changes what `voiceGate()` registers as well as `guardRelease`, so both paths are covered by the same one-line edit.

## Outputs: write every one

- kirunak/tasks/iap-text/steps/S-6/report.md

## Rules

- One bounded job: about 40 calls at most. If the step needs more, write `kirunak/tasks/iap-text/steps/S-6/needs.json` as
  `{ "unfinished": "<what is left>" }`, write the report, and end your turn: this conversation resumes once with half
  more budget. A step that ends with no needs.json is done, so never end one with work left or with its last heavy
  job failing.
- Read with ranges: find the place with `grep -n` first, then read only the lines you need.
- No heavy job here (a build, a test run, an emulator or a simulator). When the step needs one, write
  `kirunak/tasks/iap-text/steps/S-6/needs.json` as
  `{ "heavy": { "what": "<what it is>", "command": ["<program>", "<argument>"], "maxMinutes": <minutes> }, "then": "resume" }`
  and end your turn. The job runs outside this conversation, which then resumes with its result. When you have a
  measured length of the same job (a past run's minutes), add `"expectMinutes": <minutes>`, no more than
  `maxMinutes`; without one, leave it out.
- When you write or change a plan's steps: put each `[heavy]` step after every step that does not take its output
  (`needs:` them), split one stated over the workspace's short line or mark it `resumable: yes` or `long: <why>`, and
  leave store sets to a release's `final: yes` steps, each saying in its title what it makes (`sooner: <why>` only
  when the owner needs one before). `k plan check` names what breaks these.
- A question only the owner can answer: write `kirunak/tasks/iap-text/steps/S-6/needs.json` as `{ "owner": "<the question>" }` and end
  your turn.
- No agents.
- Every result is a file under `kirunak/tasks/iap-text/steps/S-6/`, or under `kirunak/tasks/iap-text/evidence/` named `S-6-<name>` or inside `kirunak/tasks/iap-text/evidence/S-6/`: the evidence commit takes only those. The task file is frozen: never edit it.
- Last, write `kirunak/tasks/iap-text/steps/S-6/report.md`, at most a page: what you did, the files, what is left.
