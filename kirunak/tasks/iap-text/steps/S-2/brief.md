# vydanne/iap-text S-2: The local purchase files read and checked

You run one step of a task whose file the owner approved and froze. Do this step only, then stop.

## What this step does, quoted from the plan

one module (`src/iap/local.mjs` or the like) that reads `fastlane/iap/<productId>/<lang>/display_name.txt` and `description.txt` (D-1) and returns, per store, each product's text per store language: short folder codes mapped by a table per store that the app's config can override (D-4), one folder filling the several languages the config lists (D-5), Android's `iw`, `in`, `nb` read as `he`, `id`, `no` (E-4), en-GB's own folder winning over a config's `en` (E-5), Belarusian dropped for the App Store with the line to print (E-6), an empty file counted missing (E-3), the config's `displayName` and `description` for a primary language with no file (E-8). It refuses with the cause named, before anything else runs: text outside D-3's limits, a missing name or description, a config text and a file that differ, a folder that is no known language (AC-5). Tests for each case on a fixture folder in `scripts/`, added to `verify`. No store call in this step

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

- AC-5 `iap` refuses before any write, naming the cause: text outside a store's limit, a missing name or description file, a product not in the store, a config text and a file that differ, a folder that is no known language. [owner 2026-12-16 Q-9]
- E-3 An empty file counts as a missing one. [owner 2026-12-16 Q-10]
- E-4 Android's folder codes (`iw`, `in`, `nb`) work like `he`, `id` and `no`. [owner 2026-12-16 Q-10]
- E-5 When both `en` and `en-GB` folders exist, en-GB's own folder fills en-GB, whatever the config says `en` fills. [owner 2026-12-16 Q-10]
- E-6 Belarusian is skipped on the App Store, which has no Belarusian, with a line saying so; it goes to Google Play. [owner 2026-12-16 Q-2]
- E-8 An app with no file for its primary language uses the config's `displayName` and `description` for it. [owner 2026-12-16 Q-6]

## Inputs

- task: kirunak/tasks/iap-text/task.md
- kirunak/tasks/iap-text/research/stores.md
- src/locales.mjs
- src/config.mjs
- src/commands/iap.mjs

## Pointers

From the scout, before this step started: read these ranges first; they may be incomplete.

Files the step reads or changes, with what is there now. Nothing reads `fastlane/iap` yet, so the new module and its tests are all new.

**Existing code the step builds on**

- `src/locales.mjs:4-9` — `VALID` set of App Store locale codes (`be` is absent, so E-6 falls out of it). Reuse for the App Store side.
- `src/locales.mjs:11-19` — `UI_TO_ASC` table (`nb: "no"`, `iw: "he"`, `in: "id"`, `ar`→`ar-SA`, `en`→`en-US`, …). This is the built-in half of D-4/E-4.
  ```js
  export const UI_TO_ASC = {
    ar: "ar-SA", bn: "bn-BD", de: "de-DE", es: "es-ES", fr: "fr-FR", nl: "nl-NL",
    pt: "pt-BR", ur: "ur-PK", zh: "zh-Hans", en: "en-US",
    nb: "no", iw: "he", in: "id", ji: "he",
  };
  ```
- `src/locales.mjs:31-38` — `toAscAll(code, extra)` / `toAsc`. `extra` is the app's `localeMap`, so D-4's config override and D-5's one-folder-to-many already exist here. Only `VALID` targets are accepted.
- `src/locales.mjs:40-56` — `resolveLocales(uiCodes, extra)` returns `{supported, targets, unsupported, invalid}`. `invalid` is the "config names a code Apple lacks" case.
- `src/config.mjs:58` — `localeMap: raw.localeMap || null`.
- `src/config.mjs:71` — `iaps: raw.iaps || []`.
- `src/config.mjs:32` — `loadConfig(p)`, the entry for the step's config input.
- `src/config.mjs:132` — `google.defaultLocale: raw.google.defaultLocale || raw.primaryLocale`. Google's side has no locale table; it uses folder names directly (`src/play/commands/fill.mjs:33`).
- `src/util.mjs:6` — `LIMITS` with `iap_display_name: 30, iap_description: 45`. D-3's Play limits (55 and 200) are not here.
- `src/commands/iap.mjs:6-24` — the current `iap` command. It only checks config text lengths (`dn > 30`, `de > 45`) and prints. It reads no files and makes no store call, and the step replaces this check:
  ```js
  export async function run(config) {
    if (process.env.VYDANNE_FLATTEN) return flatten(process.env.VYDANNE_FLATTEN);
    const iaps = config.iaps || [];
    if (!iaps.length) { console.log(yellow("no iaps in config")); return true; }
  ```
- `src/commands/iap.mjs:12-15` — the length checks that `iap` will need to share with the file-based check:
  ```js
    const dn = (i.displayName || "").length, de = (i.description || "").length;
    ...
    if (dn > 30) bad.push(`display_name ${dn}>30`);
    if (de > 45) bad.push(`description ${de}>45`);
  ```
- `src/registry.mjs:31` — `iap: { mod: "iap", client: false }`, the registry entry for the command.
- `vydanne.config.example.mjs:38-47` — the `iaps` example (`productId`, `displayName`, `description`, `reviewNote`).
- `vydanne.config.example.mjs:18` — commented `localeMap` example: `{ nb: "no", iw: "he", es: ["es-ES", "es-MX"] }`.

**Test pattern to copy**

- `scripts/play-lang.test.mjs:1-25` — header comment, `node:test` imports, `mkdtempSync(path.join(os.tmpdir(), 'vydanne-lang-'))` fixture, and `TEXT` constant.
- `scripts/play-lang.test.mjs:155` — CLI runs via `spawnSync(process.execPath, [BIN, ...args], { cwd: os.tmpdir() })`, with `BIN` = `bin/vydanne.mjs`.
- `scripts/bridge.test.mjs:206-207` — `localeMap: { es: ['es-ES', 'es-MX'] }` test case; the same shape applies to D-5.
- `package.json:55` — `"verify"` chain. The new test goes in here, and needs its own `check:iap-local` script (package.json around line 71, next to `check:play-lang`).

**Files the step creates**

- `src/iap/local.mjs` (new), the reader and checker described in the step.
- `scripts/iap-local.test.mjs` (new) — or similar name, with a fixture folder built in `os.tmpdir()`.
- `package.json` — new `check:*` script plus its addition to `verify`.

**Not in the repo yet (the step will read these from disk)**

- `fastlane/iap/<productId>/<lang>/display_name.txt` and `description.txt`. KatyaFM's copy lives at `~/sources/katyafm/fastlane/iap/app.kupalinka.katyafm.full/` (per `kirunak/tasks/iap-text/draft.md:22`). Not in this repo.

**Task criteria the module must satisfy (from `kirunak/tasks/iap-text/task.md`)**

- AC-5 line 16, D-1 line 41, D-3 line 43, D-4 line 44, D-5 line 45, E-3 line 26, E-4 line 27, E-5 line 28, E-6 line 29, E-8 line 31.

**Not found:**

- Any code reading `fastlane/iap` or `display_name.txt` in `src/` or `scripts/`. Searched `src`, `scripts`, `README.md`, `SKILL.md`, `GETTING_STARTED.md`.
- Any existing `scripts/iap*.test.mjs`. Searched `scripts/`.
- A Google Play locale table (`localeMap`/`toAsc` not used under `src/play/`). Searched `src/play`.
- A `be` / Belarusian mapping in code. Searched `src` and `scripts`; only `task.md` and `notes.md` mention it.
- The Play limits (55 / 200) in code. Searched `src` and `scripts` for those values.

## Outputs: write every one

- kirunak/tasks/iap-text/steps/S-2/report.md

## Rules

- One bounded job: about 70 calls at most. If the step needs more, write `kirunak/tasks/iap-text/steps/S-2/needs.json` as
  `{ "unfinished": "<what is left>" }`, write the report, and end your turn: this conversation resumes once with half
  more budget. A step that ends with no needs.json is done, so never end one with work left or with its last heavy
  job failing.
- Read with ranges: find the place with `grep -n` first, then read only the lines you need.
- No heavy job here (a build, a test run, an emulator or a simulator). When the step needs one, write
  `kirunak/tasks/iap-text/steps/S-2/needs.json` as
  `{ "heavy": { "what": "<what it is>", "command": ["<program>", "<argument>"], "maxMinutes": <minutes> }, "then": "resume" }`
  and end your turn. The job runs outside this conversation, which then resumes with its result. When you have a
  measured length of the same job (a past run's minutes), add `"expectMinutes": <minutes>`, no more than
  `maxMinutes`; without one, leave it out.
- When you write or change a plan's steps: put each `[heavy]` step after every step that does not take its output
  (`needs:` them), split one stated over the workspace's short line or mark it `resumable: yes` or `long: <why>`, and
  leave store sets to a release's `final: yes` steps, each saying in its title what it makes (`sooner: <why>` only
  when the owner needs one before). `k plan check` names what breaks these.
- A question only the owner can answer: write `kirunak/tasks/iap-text/steps/S-2/needs.json` as `{ "owner": "<the question>" }` and end
  your turn.
- No agents.
- Every result is a file under `kirunak/tasks/iap-text/steps/S-2/`, or under `kirunak/tasks/iap-text/evidence/` named `S-2-<name>` or inside `kirunak/tasks/iap-text/evidence/S-2/`: the evidence commit takes only those. The task file is frozen: never edit it.
- Last, write `kirunak/tasks/iap-text/steps/S-2/report.md`, at most a page: what you did, the files, what is left.
