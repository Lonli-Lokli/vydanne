# Notes: vydanne/iap-text

Background from the draft kirunak/drafts/iap-text.md, written 2026-10-22, now kirunak/tasks/iap-text/draft.md, read 2026-12-16. Background only: nothing in a draft is a ruling, and every line is asked again in the intake, starting from its questions.

## draft.md
Headings:
- Who raised it
- Why
- What was found
- Questions
Questions:
1. Only the text of a product that already exists in the store (A), or also create the product when it is missing (B)? Today a person creates it in App Store Connect and the Play Console.
2. The price stays out of vydanne, and the owner sets it in the consoles: yes or no?
3. The files stay where KatyaFM has them, `fastlane/iap/<productId>/<lang>/display_name.txt` and `description.txt`, as vydanne's layout: yes, or another layout?
4. The folders use short language codes (en, zh, he); vydanne maps them to Apple's (en-US, zh-Hans, he) and Play's (en-US, zh-CN, iw-IL) with one table: yes or no?
5. Belarusian (be) has no App Store language: skip it on the App Store and keep it on Play: yes or no?
6. Text over a store's limit (Apple's name 30 characters and description 45, and Play's own) is refused before any upload: yes or no?
7. Buyers read this text, so it passes the voice gate (voice-lint) like the listing: yes or no?
8. Which command: A, part of `fill` and `push`, so one push sends the listing and the purchase text; B, a separate command; or C, the `iap` command learning to write?
9. Dry by default, `--apply` to write, and `diff` shows this text local against live, like every other vydanne command: yes or no?
10. Nothing is ever submitted for review: yes or no?
11. It works for every app in the portfolio, not only KatyaFM: yes or no?
12. A new vydanne on npm is outward-facing, so it waits for the owner's yes at the time: yes or no?
13. KatyaFM runs `npx --yes vydanne` with no node_modules; pin the vydanne version in its package.json instead: yes or no?
14. Tests run against recorded API answers, never against the live stores: yes or no?
15. The task lives in vydanne (vydanne/iap-text, as this draft does), not in gulnya: yes or no?
16. When it lands, this task pushes KatyaFM's full version text in the 20 languages with it and checks it with `diff` (katyafm/settings O-6): yes or no?
17. The goal, in one paragraph: `npx vydanne iap --apply` writes each in-app purchase's name and description in every language of its folder to App Store Connect and Google Play, and `diff` shows where they differ, so no one types them in a console. Yes or no?
18. The criteria: (a) a dry run lists each store, language and field it would write, and writes nothing; (b) `--apply` creates or updates one localization per language on Apple and one listing per language on Play, and a second run changes nothing; (c) over-limit text, a missing `description.txt` or an unknown product id refuses before any request; (d) `be` is skipped on Apple with a line saying so; (e) `diff` reports local against live per field; (f) the tests above pass in `verify`. Yes or no?
19. Edge cases and out of scope: a product the store does not have yet is an error that names it; a language in the store but not in the folder is left alone, never deleted; prices, review screenshots, promotional images and product creation are out. Yes or no?
20. Aspects: vydanne is a command-line tool with no screen, so accessibility, light and dark, localization of its own messages and screenshots are all n/a. Yes or no?
21. Research first: App Store Connect's in-app purchase localizations (In-App Purchases v2, inAppPurchaseLocalizations) and Google Play's one-time products (inappproducts against monetization.onetimeproducts: which to use and what each accepts, with its limits). Yes or no?
22. The plan: 1, research and the length limits; 2, the Apple writer and its tests; 3, the Play writer and its tests; 4, `iap` and `push` wiring, `diff`, docs, types and guards; 5, release 1.5.0 on the owner's yes; 6, KatyaFM pushes its text (question 16). Yes or no?

## Found at the intake, 2026-12-16 (background for the plan)
- npm has vydanne 1.6.0 (tag v1.6.0), so the draft's "1.5.0" is taken; package.json on master says 1.5.0.
- The draft's question 13 (pin vydanne in KatyaFM) already landed: its package.json has `"vydanne": "^1.3.0"`.
- Apple: localizations now sit on an in-app purchase version. Current: GET /v1/apps/{id}/inAppPurchasesV2?filter[productId], GET /v1/inAppPurchaseVersions/{id}/localizations, POST /v2/inAppPurchaseLocalizations, PATCH /v2/inAppPurchaseLocalizations/{id}. The older v2 inAppPurchases/{id}/inAppPurchaseLocalizations and the v1 POST are deprecated. The v2 request schemas were not read, nor how a new version is made for an approved purchase. https://developer.apple.com/documentation/appstoreconnectapi/managing-in-app-purchases
- Apple's help: changed text needs review, the existing text stays until approved; name 2 to 30, description 45. https://developer.apple.com/help/app-store-connect/reference/in-app-purchases-and-subscriptions/in-app-purchase-information/
- Play: monetization.onetimeproducts has listings[] {languageCode, title <= 55, description <= 200}; patch needs updateMask and regionsVersion.version. Not documented: whether a patch of `listings` replaces the whole list (assume it does: read, merge, write, or E-7 and AC-4 break), and whether a change is live at once (assumed). inappproducts is not marked deprecated for one-time products, but cannot reach migrated ones. https://developers.google.com/android-publisher/api-ref/rest/v3/monetization.onetimeproducts
- PlayClient's dry run gates only the edit's commit; one-time products are outside edits, so the iap writer needs its own dry-run guard (src/play/client.mjs).
- gulnya's voice readers already read fastlane/iap (tools/voice/readers.mjs:77-80); the gate's SHIPS list lacks `iap` (tools/voice/gate.mjs:27).
- Niva, Uharu, Asilak and Vinto have purchase text only in their config's `iaps`, in English; only KatyaFM has fastlane/iap.

## S-9: who pushes (owner 2026-12-18)
- dia-olka, the only GitHub account on this Mac, has pull-only access to Lonli-Lokli/vydanne (checked with
  `gh api repos/Lonli-Lokli/vydanne`). Asked: (a) log gh in as Lonli-Lokli here, (b) give dia-olka write access,
  or (c) the owner pushes master and creates the v1.7.0 release from a machine logged in as Lonli-Lokli, and S-9 only
  watches the run and checks npm. The owner answered: "C".
- 2026-12-18, the owner: "I pushed and released myself". Seen by the session: origin/master 2ceec0e (release: v1.7.0)
  holds local master; release v1.7.0 published 14:56:25Z; the publish run succeeded; npm's registry has 1.7.0 as
  `latest` since 15:01:07Z. S-9 has only its evidence left to write.
