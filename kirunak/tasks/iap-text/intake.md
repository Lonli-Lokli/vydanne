# Intake: vydanne/iap-text

### Q-1 goal
Asked 2026-12-16: Is this the goal? "One command, npx vydanne iap --apply, writes every in-app purchase's name and description, in every language the app has files for, to App Store Connect and Google Play. vydanne diff shows where the stores differ from the files. It works for every app, and nobody types these texts into a console by hand."

#### Q-1 answer, 2026-12-16
> Yes

Ruling: → Goal

### Q-2 proposals
Asked 2026-12-16: Agree to all 14 proposals for vydanne/iap-text, or not? 1. Text goes only to products that already exist in the store. vydanne never creates a product. 2. Prices stay out of vydanne; you set them in the consoles. 3. The files stay as KatyaFM has them: fastlane/iap/<productId>/<lang>/display_name.txt and description.txt. 4. Short folder codes (en, zh, he) are mapped to each store's codes by a table per store; the app's config can override an entry. 5. Belarusian is skipped on the App Store, which has no Belarusian, with a line saying so. It goes to Google Play. 6. Text outside a store's limits refuses the whole run before any write: App Store name 2 to 30 characters, description 45; Google Play name 55, description 200. 7. The voice check stays in gulnya and the app's config, not in vydanne. 8. The existing iap command learns to write. On Apple, push runs it too; for Google Play it is iap --store google. 9. Without --apply it only shows what it would write. diff shows live text against the files. 10. Nothing is ever submitted for review. On an approved App Store purchase the old text stays on sale until a person submits the new one. 11. A language in the store with no local files is left alone, never deleted. 12. Out of scope: creating products, prices, review screenshots, promotional images, subscriptions. 13. Tests run against recorded store answers, never the live stores, and are part of npm run verify. 14. The npm release (the next minor version) and the first real write, KatyaFM's purchase text in 20 languages, each wait for your yes at that moment.

#### Q-2 answer, 2026-12-16
> Agree

Ruling: all 14 agreed → AC, E, O and D lines

### Q-3 other
Asked 2026-12-16: Anything else you want to mention for this task?

#### Q-3 answer, 2026-12-16
> No

Ruling: nothing added

### Q-4 play-live
Asked 2026-12-16: Google's documentation describes no draft or review step for purchase text, so on Google Play iap --apply would likely change what buyers see at once. Is --apply enough, with the run printing a line that says so first, or should live Play products need one more switch?

### Q-5 variants
Asked 2026-12-16: KatyaFM's store listing has en-GB and en-US, and es-ES and es-MX (es-419 on Play), but its purchase text has one 'en' and one 'es'. Should one folder fill several store languages when the app's config lists them (en to en-GB and en-US), so each buyer sees the purchase in the same language as the listing?

#### Q-4 answer, 2026-12-16
> Yes: --apply is enough (Recommended)

Ruling: → AC, D

#### Q-5 answer, 2026-12-16
> Yes, from the config (Recommended)

Ruling: → AC, D

### Q-6 config-text
Asked 2026-12-16: Each app's config already holds one English name and description per purchase (displayName, description). Niva, Uharu, Asilak and Vinto have only that and no files. Should iap use the config's text for the app's primary language when there is no file for it, and refuse when both exist and differ?

#### Q-4 answer, 2026-12-16
> "--apply is enough (Recommended)"

Ruling: → AC, D

#### Q-6 answer, 2026-12-16
> Yes (Recommended)

Ruling: → AC, E

### Q-7 voice-gate
Asked 2026-12-16: Our voice check in gulnya stops fill, push, prepare and prerelease when the text has an error, but it does not know iap writes to a store. Should this task also add iap to that list in gulnya (tools/voice/gate.mjs, with its test)?

#### Q-7 answer, 2026-12-16
> Yes (Recommended)

Ruling: → AC, D

### Q-8 criteria
Asked 2026-12-16: Are these the checks that say the task is done? 1. iap alone lists each product, language and field it would write, live text beside new, and writes nothing. 2. iap --apply writes every language to the App Store; a second run writes nothing. 3. On an approved App Store purchase it fills a new draft version and says the old text stays until a person submits it. 4. iap --store google --apply changes only names and descriptions; prices, purchase options and other languages stay as they were. A second run writes nothing. 5. It refuses before any write, naming the cause: text outside a limit, a missing name or description file, a product not in the store, config and file that differ, a folder that is no known language. 6. push runs iap; an app with no purchases passes through it. 7. diff shows purchase text that differs, per field, on both stores. 8. The docs and types describe it, and npm run verify passes with a test for each line above. 9. The voice check refuses iap --apply on text with an error. 10. After KatyaFM's write, diff shows no purchase text that differs on either store.

#### Q-8 answer, 2026-12-16
> I think we also should follow same as apply ? Dry run until apply flag

Ruling: → AC-1 says it plainly: a dry run until --apply, on both stores and inside push; the ten are asked again as Q-9

### Q-9 criteria
Asked 2026-12-16: Check 1 now reads: 'Like every other vydanne command, iap is a dry run until --apply, on both stores and inside push: it lists each product, language and field it would write, live text beside new, and writes nothing.' With that, do the ten checks stand (2 to 10 unchanged from Q-8)?

#### Q-9 answer, 2026-12-16
> Yes

Ruling: → AC-1 to AC-10

### Q-10 edge-cases
Asked 2026-12-16: Are these edge cases in? 1. An App Store purchase that is in review cannot be changed: refused, naming it, before any write. 2. A write that fails halfway says which languages were written; running it again writes only the rest. 3. An empty file counts as a missing one. 4. Android's folder codes (iw, in, nb) work like he, id and no. 5. When both 'en' and 'en-GB' folders exist, en-GB's own folder fills en-GB, whatever the config says 'en' fills.

#### Q-10 answer, 2026-12-16
> All in

Ruling: → E-1 to E-5

### Q-11 aspects
Asked 2026-12-16: vydanne is a command-line tool with no screen. Is this right for the checklist? Applies: languages and the voice check (the language tables, skipping Belarusian on the App Store, the voice check refusing iap --apply) and the release gates (that voice check, and npm run verify before the npm release). Does not apply: platforms and OS versions, light and dark, large text, right-to-left layout, offline, low-memory phones, folding phones, the Mac app, large screens, reduced motion, screen readers, buying and restoring inside an app, saved data, the games-core version, music.

#### Q-11 answer, 2026-12-16
> Yes

Ruling: → Aspects

### Q-12 other
Asked 2026-12-16: Last check before I hand the task over: anything else you want to mention for this task?

#### Q-12 answer, 2026-12-16
> No

Ruling: nothing added
