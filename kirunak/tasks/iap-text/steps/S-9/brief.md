# vydanne/iap-text S-9: vydanne 1.7.0 published

You run one step of a task whose file the owner approved and froze. Do this step only, then stop.

## What this step does, quoted from the plan

the release as RELEASING.md and publish.yml say: `npm run verify` passes, master pushed, `gh release create v1.7.0 --generate-notes`, the workflow followed to its end (`gh run watch`), then `npm view vydanne version` reads 1.7.0. The evidence holds the release's URL, the run's result and the npm version. A failed workflow stops the step with its log's last lines; nothing is retried by hand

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

- AC-8 The docs and types describe the command, and `npm run verify` passes with a test for each of AC-1 to AC-7. [owner 2026-12-16 Q-9]

## Inputs

- kirunak/tasks/iap-text/evidence/S-8-release-yes.md
- RELEASING.md
- .github/workflows/publish.yml

## Pointers

From the scout, before this step started: read these ranges first; they may be incomplete.

**Findings**

- `RELEASING.md:30-46`: the release procedure. Steps: push to `master`, `gh release create v1.2.3 --generate-notes --target master`, then what the workflow does (checks `master`, takes version from tag, refuses versions already on npm, runs `npm run verify` via `prepublishOnly`, publishes with provenance, writes the version back to `master`).
- `RELEASING.md:48-49`: do not run `npm run release:*` for a normal release.
- `.github/workflows/publish.yml:18-20`: trigger is `release: types: [published]`.
- `.github/workflows/publish.yml:61-65`: version is taken from the tag. The step writes `version` and `dist-tag` outputs.
  ```
        - name: Take the version from the tag
          id: tag
          env:
            TAG: ${{ github.event.release.tag_name }}
          run: node scripts/release-from-tag.mjs "$TAG" >> "$GITHUB_OUTPUT"
  ```
- `.github/workflows/publish.yml:67-75`: refuses a version already on npm (`npm view "$name@$VERSION" version`). npm currently has 1.6.0, so 1.7.0 passes this check.
- `.github/workflows/publish.yml:78-81`: the publish job. Its exact `run` line is `npm publish --provenance --access public --tag "$DIST_TAG"`.
- `.github/workflows/publish.yml:86-112`: the `sync-version` job. It runs after publish when `dist-tag == 'latest'`, is `continue-on-error: true`, and commits `release: v$VERSION [skip ci]` and pushes to `master`. Pull before the next push.
- `package.json:55-56`: `"verify": "npm run check:docs && npm run check:types && npm run check:config && npm run check:middleware && npm run check:release && npm run check:tracks && npm run check:` (the line is cut in the grep; the full chain is on that line). `"prepublishOnly": "npm run verify` (also cut in the grep).
- `package.json:3`: `"version": "1.5.0",`. The local file is still at 1.5.0. The 1.6.0 tag exists (`git tag` lists `v1.6.0`), so the write-back for 1.6.0 did not land on `master`. Expect `sync-version` to move `master` to 1.7.0 after publish.
- `package.json:57-59`: `release:patch|minor|major` scripts (`scripts/release.mjs`). Not to be run for this step.
- `scripts/release-from-tag.mjs`: exists; the workflow calls it. Not read.
- `.node-version`: exists; the workflow's Node version source.
- `kirunak/tasks/iap-text/plan.md:88-95`: the S-9 step text this scout was given.
- `kirunak/tasks/iap-text/evidence/S-8-release-yes.md`: the owner's yes for S-8. The S-9 evidence location is not created yet; the plan says it holds the release URL, run result and npm version.
- `kirunak/tasks/iap-text/steps/S-5/report.md:37`: "package.json still says 1.5.0, and the release is v1.7.0 by tag (D-9). That is not this step's."

No `CHANGELOG` file exists in the repo root, so `--generate-notes` is the only release-notes source.

For the judgement part, the caller decides: whether `npm run verify` is expected to pass on master as-is, and whether the 1.6.0 write-back gap matters before 1.7.0 is tagged. I have not run anything.

Not found: a `CHANGELOG*` file (Glob, repo root). No `NPM_TOKEN` or other secret reference in the workflow (`rg` on `publish.yml`); auth is OIDC. No existing S-9 evidence file under `kirunak/tasks/iap-text/evidence/`.

## Outputs: write every one

- kirunak/tasks/iap-text/evidence/S-9-release.md

## Rules

- One bounded job: about 30 calls at most. If the step needs more, write `kirunak/tasks/iap-text/steps/S-9/needs.json` as
  `{ "unfinished": "<what is left>" }`, write the report, and end your turn: this conversation resumes once with half
  more budget. A step that ends with no needs.json is done, so never end one with work left or with its last heavy
  job failing.
- Read with ranges: find the place with `grep -n` first, then read only the lines you need.
- No heavy job here (a build, a test run, an emulator or a simulator). When the step needs one, write
  `kirunak/tasks/iap-text/steps/S-9/needs.json` as
  `{ "heavy": { "what": "<what it is>", "command": ["<program>", "<argument>"], "maxMinutes": <minutes> }, "then": "resume" }`
  and end your turn. The job runs outside this conversation, which then resumes with its result. When you have a
  measured length of the same job (a past run's minutes), add `"expectMinutes": <minutes>`, no more than
  `maxMinutes`; without one, leave it out.
- When you write or change a plan's steps: put each `[heavy]` step after every step that does not take its output
  (`needs:` them), split one stated over the workspace's short line or mark it `resumable: yes` or `long: <why>`, and
  leave store sets to a release's `final: yes` steps, each saying in its title what it makes (`sooner: <why>` only
  when the owner needs one before). `k plan check` names what breaks these.
- A question only the owner can answer: write `kirunak/tasks/iap-text/steps/S-9/needs.json` as `{ "owner": "<the question>" }` and end
  your turn.
- No agents.
- Every result is a file under `kirunak/tasks/iap-text/steps/S-9/`, or under `kirunak/tasks/iap-text/evidence/` named `S-9-<name>` or inside `kirunak/tasks/iap-text/evidence/S-9/`: the evidence commit takes only those. The task file is frozen: never edit it.
- Last, write `kirunak/tasks/iap-text/steps/S-9/report.md`, at most a page: what you did, the files, what is left.
