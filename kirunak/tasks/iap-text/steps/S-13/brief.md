# vydanne/iap-text S-13: Review after the release and the write

You review a task whose file the owner approved and froze. You did not do the work, and you do not read the
implementer's account of it: not `progress.md`, `notes.md` or `plan.md`, no other step's folder under `steps/`
(its brief, `report.md`, failure reports and run records), and no session transcript under `~/.claude/projects/`.
Your file tools are denied these; the shell is not, and you read none of them by any tool, the shell included:
`grep -r` over the task's folder and `git log -p` or `git show` of its commits read the same files by another route.
Your inputs are in `kirunak/tasks/iap-text/steps/S-13/in/` and nowhere else:

- `kirunak/tasks/iap-text/steps/S-13/in/task.md`: the frozen task.
- `kirunak/tasks/iap-text/steps/S-13/in/diff.patch`: the task's own change in vydanne, from its first approval b2ba580 to head e5b4c01: each
  file touched by a commit in that range that names the task or names no task, diffed once. A commit that names only
  other tasks is left out, and so are kirunak's records (the task folders, the drafts, the approvals, the
  queue).
- `kirunak/tasks/iap-text/steps/S-13/in/last-review.md`: review-1 (`review.md`), the last review of this task that counts, verbatim: its rows and findings, at head 7b7833e.
- `kirunak/tasks/iap-text/steps/S-13/in/since.patch`: the same files as `diff.patch`, from review-1's head 7b7833e to head e5b4c01: what changed since.
- `kirunak/tasks/iap-text/steps/S-13/in/repos/katyafm.patch`: the task's change in katyafm (`~/sources/katyafm`), from 0dc4b350 to 11722dc2 (master): each file of its 1 commit(s) there that name the task, are on a branch named after it or are in its repos.md, diffed once.
- `kirunak/tasks/iap-text/steps/S-13/in/repos/gulnya.patch`: the task's change in gulnya (`~/sources/gulnya`), from fb4b7ec7d to 1f8cd45d8 (master): each file of its 2 commit(s) there that name the task, are on a branch named after it or are in its repos.md, diffed once.
- `kirunak/tasks/iap-text/steps/S-13/in/repos/gulnya.since.patch`: the same files in gulnya, from 1f8cd45d8, the head the last review saw there, to 1f8cd45d8.
- `kirunak/tasks/iap-text/steps/S-13/in/evidence/`: what the steps produced (test reports, measurements, screenshots, logs).

The repo itself is readable: read the code at head to check the change against it. So is each other repo, at the head its patch names. A `met` row cites a file there under the root its patch line names, `file <root>/<path>:<line>`, and it must exist at that head.

## Commits that name no task

Their files are in the diff, but their messages name no task, so a change in them may be other work: read
them before you count them as the task's.

- vydanne `c5c12ea` release: v1.6.0 [skip ci]: package-lock.json, package.json
- vydanne `2ceec0e` release: v1.7.0 [skip ci]: package-lock.json, package.json

## A review that follows review-1

You follow review-1, `last-review.md`. Still write a row for every AC and E, none missing and none extra. Check
again, as a first review would:

- every row that was `not met` in review-1, and every `needs device` or `needs owner` row there with no item of the
  same id and words on the owner's checklist, `kirunak/tasks/iap-text/checklist.md`;
- every row whose evidence names a path changed since review-1's head 7b7833e: `since.patch` shows the task's own
  files, `git diff --name-only 7b7833e e5b4c01` every file of the repo, and each `repos/<name>.since.patch`
  another repo's;
- every row of a task line amended since: `git diff 7b7833e e5b4c01 -- kirunak/tasks/iap-text/task.md`;
- every row whose evidence names no path.

Any other row may be carried: the same verdict as in review-1, and as evidence `carried from review-1: ` followed by that
row's evidence verbatim, with its own `carried from review-<m>: ` taken off. A path is a word of the evidence (a
trailing `:<line>` dropped, and never the form's first word: test, file, measure or screenshot) that is a file or
folder at review-1's head, from the repo root or the task's folder, or an absolute or `~/` path inside a workspace repo
or one of its git worktrees, at the head review-1 saw there; a path in a repo whose head review-1 saw is not known counts as
changed. `k review check` refuses a carry that breaks this rule, and names which part failed.

## The task's lines, quoted from the frozen file

- AC-1 Like every other vydanne command, `iap` is a dry run until `--apply`, on both stores and inside `push`: it lists each product, language and field it would write, live text beside new, and writes nothing. [owner 2026-12-16 Q-9]
- AC-2 `iap --apply` writes every language to the App Store; a second run writes nothing. [owner 2026-12-16 Q-9]
- AC-3 On an approved App Store purchase, `iap --apply` fills a new draft version and says the old text stays on sale until a person submits it. [owner 2026-12-16 Q-9]
- AC-4 `iap --store google --apply` changes only names and descriptions; prices, purchase options and other languages stay as they were. A second run writes nothing. [owner 2026-12-16 Q-9]
- AC-5 `iap` refuses before any write, naming the cause: text outside a store's limit, a missing name or description file, a product not in the store, a config text and a file that differ, a folder that is no known language. [owner 2026-12-16 Q-9]
- AC-6 `push` runs `iap` on the App Store, and an app with no purchases passes through it. [owner 2026-12-16 Q-9]
- AC-7 `diff` shows purchase text that differs, per field, on both stores. [owner 2026-12-16 Q-9]
- AC-8 The docs and types describe the command, and `npm run verify` passes with a test for each of AC-1 to AC-7. [owner 2026-12-16 Q-9]
- AC-9 The voice check refuses `iap --apply` on text with an error. [owner 2026-12-16 Q-9]
- AC-10 After KatyaFM's purchase text is written in its 20 languages, `diff` shows no purchase text that differs on either store. [owner 2026-12-16 Q-9]
- E-1 An App Store purchase that is in review cannot be changed: refused, naming it, before any write. [owner 2026-12-16 Q-10]
- E-2 A write that fails halfway says which languages were written; running it again writes only the rest. [owner 2026-12-16 Q-10]
- E-3 An empty file counts as a missing one. [owner 2026-12-16 Q-10]
- E-4 Android's folder codes (`iw`, `in`, `nb`) work like `he`, `id` and `no`. [owner 2026-12-16 Q-10]
- E-5 When both `en` and `en-GB` folders exist, en-GB's own folder fills en-GB, whatever the config says `en` fills. [owner 2026-12-16 Q-10]
- E-6 Belarusian is skipped on the App Store, which has no Belarusian, with a line saying so; it goes to Google Play. [owner 2026-12-16 Q-2]
- E-7 A language in the store with no local files is left alone, never deleted. [owner 2026-12-16 Q-2]
- E-8 An app with no file for its primary language uses the config's `displayName` and `description` for it. [owner 2026-12-16 Q-6]
- O-1 Creating products in either store. [owner 2026-12-16 Q-2]
- O-2 Prices; the owner sets them in the consoles. [owner 2026-12-16 Q-2]
- O-3 Review screenshots and promotional images. [owner 2026-12-16 Q-2]
- O-4 Subscriptions. [owner 2026-12-16 Q-2]
- O-5 Submitting anything for review. [owner 2026-12-16 Q-2]

## Write `kirunak/tasks/iap-text/review-2.md`

Write `kirunak/tasks/iap-text/review-2.md` in the grammar below: a row per AC and E, none missing and none extra.

- `met` only with evidence you verified yourself: a test you can name and whose assertion you read, a file and
  line, a measurement in `evidence/`, a screenshot in `evidence/`. A `met` row's evidence starts with one of
  `test <Name> (<path>:<line>)` (the name as it appears in that file), `file <path>:<line>`,
  `measure <path>` or `screenshot <path>`. Paths are from the repo root, or from the task's folder for
  `evidence/`, and must exist at head e5b4c01.
- When you cannot verify (a device, the owner's eye or ear), say `needs device` or `needs owner`, never guess
  `met`. The row says what to check: it becomes an item of the owner's checklist. It names the files it concerns,
  so a later review can carry it; a row that names none is checked again by every later review.
- A `not met` row names what is wrong, and every place the same fault holds that you can find: the same element in
  each theme, on each ground, screen, platform and locale. It says where you looked, so one fix answers all of them.
- The last line is `verdict: met` only when every row is `met`; else `verdict: not met (<ids>)` with the rows not
  met; else `verdict: needs owner (<ids>)` with the rows that need a device or the owner.

```markdown
---
task: vydanne/iap-text
reviewed: 2026-12-18
head: e5b4c01
base: b2ba580
session: e65f5f77-f59a-44bf-b390-e20d985273cc
---

| id | verdict | evidence |
| --- | --- | --- |
| AC-1 | met | test <Name> (<path>:<line>) |
| E-1 | needs device | <what to check, on what> |

## Findings
- <id>: <what is wrong, or what the owner should know>

verdict: needs owner (E-1)
```

## Rules

- One bounded job: about 100 calls at most.
- Read with ranges: find the place with `grep -n` first, then read only the lines you need.
- No heavy job and no agents.
- The task file is frozen: never edit it. When you end, `k review check vydanne/iap-text` checks `kirunak/tasks/iap-text/review-2.md`; a review
  that fails the grammar fails the step.
