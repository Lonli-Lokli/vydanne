# vydanne/iap-text S-1: The two stores' purchase APIs read

You run one step of a task whose file the owner approved and froze. Do this step only, then stop.

## What this step does, quoted from the plan

research only, each finding with its source (URL and the date read). App Store Connect: the request and response bodies of GET /v1/apps/{id}/inAppPurchasesV2 (with filter[productId]), the in-app purchase version and its localizations, POST /v2/inAppPurchaseLocalizations and PATCH /v2/inAppPurchaseLocalizations/{id}; how a new version is made for an approved purchase, so its text can change while the old text stays on sale (AC-3); every state a purchase or a version can be in, and which can be edited and which are in review (E-1); the error answers for a refused write. Apple's language codes for in-app purchase localizations, with Belarusian absent (E-6). Google Play: monetization.onetimeproducts get and patch, `updateMask`, `regionsVersion.version`, `allowMissing` and `latencyTolerance`; whether a patch of `listings` replaces the whole list, read from the reference and, where it says nothing, from Google's samples or issue tracker, and the rule the writer follows when it stays unknown (read, merge, write; AC-4, E-7); whether a change is live at once (D-6); whether unmigrated products still need inappproducts. Play's language codes (iw-IL, in-ID, nb-NO and the rest; E-4). Then the call sequence each writer follows, a failure halfway included (E-2). Record read-only answers for KatyaFM's product `app.kupalinka.katyafm.full` from both stores through vydanne's clients in dry-run mode (GET only, never a write), with keys, tokens and account ids removed, into research/recorded/ for S-3 and S-4's fixtures. Ends with a short list of what stays unknown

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
- E-1 An App Store purchase that is in review cannot be changed: refused, naming it, before any write. [owner 2026-12-16 Q-10]
- E-2 A write that fails halfway says which languages were written; running it again writes only the rest. [owner 2026-12-16 Q-10]
- E-4 Android's folder codes (`iw`, `in`, `nb`) work like `he`, `id` and `no`. [owner 2026-12-16 Q-10]
- E-6 Belarusian is skipped on the App Store, which has no Belarusian, with a line saying so; it goes to Google Play. [owner 2026-12-16 Q-2]
- E-7 A language in the store with no local files is left alone, never deleted. [owner 2026-12-16 Q-2]

## Inputs

- task: kirunak/tasks/iap-text/task.md
- kirunak/tasks/iap-text/notes.md
- src/client.mjs
- src/play/client.mjs
- src/locales.mjs
- kirunak/tasks/iap-text/steps/S-1/failure-1.md (the last attempt failed: read why first)

## Pointers

From the scout, before this step started: read these ranges first; they may be incomplete.

- `src/client.mjs:4-5` (App Store Connect base URLs, `API`/`IRIS`): the existing ASC client. The IAP v2 paths (`/v1/apps/{id}/inAppPurchasesV2`, `/v2/inAppPurchaseLocalizations`) are not called here yet.
- `src/client.mjs:18` (MUTATING set) and `src/client.mjs:33` (dry-run gate): GET passes through in dry run, while POST, PATCH, PUT and DELETE are only planned.
  ```
  const MUTATING = new Set(["POST", "PATCH", "PUT", "DELETE"]);
  if (this.dryRun && MUTATING.has(method)) return this.#plan(method, urlPath, body);
  ```
- `src/client.mjs:58` (`#plan`): records what a real run would send, for the dry-run report.
- `src/play/client.mjs:11-21` (`PlayClient`, `create`, constructor): Google Play client. The comment says dry run gates the commit, not the requests.
  ```
  // Gates the COMMIT, not the requests: the edit is still built and validated against Google for real,
  this.dryRun = dryRun;
  ```
- `src/play/client.mjs:24` (`req`): no dry-run check, so a GET through it is not blocked. A recording must not call `newEdit`.
- `src/play/client.mjs:36-37` (`newEdit`): `POST /edits`. This is a write, even though nothing goes live until commit, so the recording must skip it.
- `src/index.mjs:57` and `:73`, `:77`: `dryRun = Boolean(spec.writes) && !apply`, then `PlayClient.create(...)` and `new Client(...)` receive it. Recording through these clients in dry run is possible.
- `src/credentials.mjs:165-167` (`keyId`, `issuerId`, `keyPath` from env or config). Recorded output must drop these and tokens.
- `src/jwt.mjs:37`: ASC key path, `~/.appstoreconnect/private_keys/AuthKey_<keyId>.p8`.
- `src/commands/iap.mjs:8-17`: current `iap` command. It only validates the local `config.iaps` fields. It has no store calls and no write path yet.
- `src/util.mjs:6`: `LIMITS` with `iap_display_name: 30, iap_description: 45`.
- `src/config.mjs:71`: `iaps: raw.iaps || []`.
- `src/locales.mjs:15` (`UI_TO_ASC`) and `:31` (`toAscAll`): the existing App Store locale mapping. There is no Play mapping (`iw`, `in`, `nb`) and no Belarusian entry verified here.
- `kirunak/tasks/iap-text/task.md:14` (AC-3), `:15` (AC-4), `:24` (E-1), `:25` (E-2), `:27` (E-4), `:29` (E-6), `:30` (E-7), `:46` (D-6): the criteria the research must answer.
- `kirunak/tasks/iap-text/plan.md:34` (S-2 inputs, including `research/stores.md`), `:47` (App Store writer, per its text), `:56` (Play writer, per its text), `:65` (S-5 wiring of `iap` and `push`).
- `src/commands/push.mjs:90`: calls `client.editVersion(platform)` under dry run. I did not locate its definition.
- `kirunak/tasks/iap-text/steps/S-1/scout-1.json`: an earlier scout output. I did not read it.

Not found: `inAppPurchase`, `inAppPurchasesV2`, `onetimeproducts`, `inappproducts`, `regionsVersion`, `updateMask`, `allowMissing`, `latencyTolerance` in `src/`, `bin/` or `scripts/`; `research/` (no `research/stores.md`, no `research/recorded/`). I searched with `rg` over `src`, `scripts` and `bin`. The research itself (Apple and Google docs, dated URLs, the language-code list) and the dry-run recording are outside this scout role: I have no web access, and a recording needs a GET-only run that a builder or general agent would have to do.

Unknown for the caller: the API answers, the state list, which Play calls are safe to make in dry run, and whether `editVersion` exists in the ASC client.

## Outputs: write every one

- kirunak/tasks/iap-text/research/stores.md
- kirunak/tasks/iap-text/research/recorded/

## Rules

- One bounded job: about 80 calls at most. If the step needs more, write `kirunak/tasks/iap-text/steps/S-1/needs.json` as
  `{ "unfinished": "<what is left>" }`, write the report, and end your turn: this conversation resumes once with half
  more budget. A step that ends with no needs.json is done, so never end one with work left or with its last heavy
  job failing.
- Read with ranges: find the place with `grep -n` first, then read only the lines you need.
- No heavy job here (a build, a test run, an emulator or a simulator). When the step needs one, write
  `kirunak/tasks/iap-text/steps/S-1/needs.json` as
  `{ "heavy": { "what": "<what it is>", "command": ["<program>", "<argument>"], "maxMinutes": <minutes> }, "then": "resume" }`
  and end your turn. The job runs outside this conversation, which then resumes with its result. When you have a
  measured length of the same job (a past run's minutes), add `"expectMinutes": <minutes>`, no more than
  `maxMinutes`; without one, leave it out.
- When you write or change a plan's steps: put each `[heavy]` step after every step that does not take its output
  (`needs:` them), split one stated over the workspace's short line or mark it `resumable: yes` or `long: <why>`, and
  leave store sets to a release's `final: yes` steps, each saying in its title what it makes (`sooner: <why>` only
  when the owner needs one before). `k plan check` names what breaks these.
- A question only the owner can answer: write `kirunak/tasks/iap-text/steps/S-1/needs.json` as `{ "owner": "<the question>" }` and end
  your turn.
- No agents.
- Every result is a file under `kirunak/tasks/iap-text/steps/S-1/`, or under `kirunak/tasks/iap-text/evidence/` named `S-1-<name>` or inside `kirunak/tasks/iap-text/evidence/S-1/`: the evidence commit takes only those. The task file is frozen: never edit it.
- Last, write `kirunak/tasks/iap-text/steps/S-1/report.md`, at most a page: what you did, the files, what is left.
