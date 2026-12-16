---
id: vydanne/iap-text
title: vydanne pushes in-app purchase names and descriptions
created: 2026-12-16
from: kirunak/tasks/iap-text/draft.md
---

## Goal
One command, `npx vydanne iap --apply`, writes every in-app purchase's name and description, in every language the app has files for, to App Store Connect and Google Play. `vydanne diff` shows where the stores differ from the files. It works for every app, and nobody types these texts into a console by hand. [owner 2026-12-16 Q-1]

## Acceptance criteria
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

## Edge cases
- E-1 An App Store purchase that is in review cannot be changed: refused, naming it, before any write. [owner 2026-12-16 Q-10]
- E-2 A write that fails halfway says which languages were written; running it again writes only the rest. [owner 2026-12-16 Q-10]
- E-3 An empty file counts as a missing one. [owner 2026-12-16 Q-10]
- E-4 Android's folder codes (`iw`, `in`, `nb`) work like `he`, `id` and `no`. [owner 2026-12-16 Q-10]
- E-5 When both `en` and `en-GB` folders exist, en-GB's own folder fills en-GB, whatever the config says `en` fills. [owner 2026-12-16 Q-10]
- E-6 Belarusian is skipped on the App Store, which has no Belarusian, with a line saying so; it goes to Google Play. [owner 2026-12-16 Q-2]
- E-7 A language in the store with no local files is left alone, never deleted. [owner 2026-12-16 Q-2]
- E-8 An app with no file for its primary language uses the config's `displayName` and `description` for it. [owner 2026-12-16 Q-6]

## Out of scope
- O-1 Creating products in either store. [owner 2026-12-16 Q-2]
- O-2 Prices; the owner sets them in the consoles. [owner 2026-12-16 Q-2]
- O-3 Review screenshots and promotional images. [owner 2026-12-16 Q-2]
- O-4 Subscriptions. [owner 2026-12-16 Q-2]
- O-5 Submitting anything for review. [owner 2026-12-16 Q-2]

## Decisions
- D-1 The files are `fastlane/iap/<productId>/<lang>/display_name.txt` and `description.txt`. [owner 2026-12-16 Q-2]
- D-2 The existing `iap` command learns to write; for Google Play it is `iap --store google`. [owner 2026-12-16 Q-2]
- D-3 The limits: App Store name 2 to 30 characters, description 45; Google Play name 55, description 200. One text outside them refuses the whole run. [owner 2026-12-16 Q-2]
- D-4 Short folder codes are mapped to each store's codes by a table per store; the app's config can override an entry. [owner 2026-12-16 Q-2]
- D-5 One folder fills several store languages when the app's config lists them, so KatyaFM's `en` fills en-GB and en-US. [owner 2026-12-16 Q-5]
- D-6 On Google Play `--apply` is enough, with no second switch; the dry run and the write both print that the change is live at once. [owner 2026-12-16 Q-4]
- D-7 The voice check stays in gulnya and the app's config, not in vydanne; this task adds `iap` to the commands it stops, in gulnya's `tools/voice/gate.mjs`, with its test. [owner 2026-12-16 Q-7]
- D-8 Tests run against recorded store answers, never the live stores. [owner 2026-12-16 Q-2]
- D-9 The npm release is the next minor version, and waits for the owner's yes at that moment. [owner 2026-12-16 Q-2]
- D-10 The first real write, KatyaFM's purchase text, waits for the owner's yes at that moment. [owner 2026-12-16 Q-2]

## Aspects
- platforms: n/a: a command-line tool with no screen and no app build [owner 2026-12-16 Q-11]
- themes: n/a: a command-line tool with no screen and no app build [owner 2026-12-16 Q-11]
- large-text: n/a: a command-line tool with no screen and no app build [owner 2026-12-16 Q-11]
- rtl: n/a: a command-line tool with no screen and no app build [owner 2026-12-16 Q-11]
- locales-voice: in (AC-5, AC-9, E-4, E-5, E-6, D-4, D-5, D-7) [owner 2026-12-16 Q-11]
- offline: n/a: a command-line tool that talks to the stores, not an app [owner 2026-12-16 Q-11]
- low-end: n/a: a command-line tool with no screen and no app build [owner 2026-12-16 Q-11]
- foldables: n/a: a command-line tool with no screen and no app build [owner 2026-12-16 Q-11]
- mac: n/a: a command-line tool with no screen and no app build [owner 2026-12-16 Q-11]
- large-screens: n/a: a command-line tool with no screen and no app build [owner 2026-12-16 Q-11]
- reduce-motion: n/a: a command-line tool with no screen and no app build [owner 2026-12-16 Q-11]
- screen-readers: n/a: a command-line tool with no screen and no app build [owner 2026-12-16 Q-11]
- purchases: n/a: a command-line tool; it changes no buying or restoring inside an app [owner 2026-12-16 Q-11]
- data-kept: n/a: it stores nothing [owner 2026-12-16 Q-11]
- games-core-pin: n/a: vydanne does not use games-core [owner 2026-12-16 Q-11]
- music-research: n/a: no music [owner 2026-12-16 Q-11]
- release-gates: in (AC-8, AC-9, D-9) [owner 2026-12-16 Q-11]

## Open questions
