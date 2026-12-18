# S-10: KatyaFM's purchase text, dry runs on both stores (2026-12-18)

KatyaFM commit `11722dc2` on master (not pushed): `vydanne` pinned to `^1.7.0` (package.json and package-lock.json,
locked 1.7.0), and `vydanne.config.mjs` gains `localeMap: { en: ["en-GB", "en-US"] }` and the same under `google`
(D-5). Every run was made from `~/sources/katyafm` with S-5's `get-only.mjs` preloaded (`NODE_OPTIONS=--import=…`),
so `fetch` refuses anything but a GET. No `--apply` was used, and nothing was written to either store.

## What the runs show

| | App Store | Google Play |
|---|---|---|
| Local folders | 20 (`ar be bn de en es fr he hi id it ja ko pl pt ru tr uk ur zh`) | the same 20 |
| Store languages the files fill | 20: `en` → en-GB and en-US, `be` skipped | 21: `en` → en-GB and en-US, `be` included |
| Languages listed to write | 19, all "new language", 2 fields each | 20, all "new language", 2 fields each |
| Not listed | en-GB: live text equals the file | en-GB: live text equals the file |
| Belarusian (E-6) | skipped, with the line "be (Belarusian): the App Store has no such language, so it is skipped there; it goes to Google Play" | written (`be`) |
| Writes withheld | 20 (1 draft version POST, as version 1 is APPROVED, plus 19 localization POSTs) | 1 PATCH, `updateMask=listings` only, 20 languages |
| Store calls sent | 3, all GET | 1, all GET |
| Refusals | none | none |

`diff` (App Store) lists 38 purchase-text differences: 19 languages × name and description, all `local-only`.
en-GB is not among them, and Belarusian is absent because it is skipped. AC-10 can only be judged after S-12's `--apply`.

**How en-GB was confirmed as filled and in sync.** The files were read with vydanne's own `readIapText`
(src/iap/local.mjs, identical to v1.7.0) on KatyaFM's config. It gives `en-GB` and `en-US` on both stores, each
`from: "en"`. The App Store has 20 targets with the Belarusian note, and Play has 21. Each dry run lists every target
except en-GB, and the writer leaves out a language whose live text already matches. So the live en-GB on both stores
already holds "The full version" / "Every class at any length, paid once.". Before this step, the built-in table
sent `en` to en-US only (S-5's runs). en-US is new on both stores.

**`npm run store:iap` still works.** After `npm ci --ignore-scripts` (node_modules is gitignored), `npm run store:iap`
ran the locked 1.7.0 (exit 0), and its output matches `npx vydanne iap` line for line
(`S-10/store-iap-script.txt`).

**Commands** (exit code 0 for each):

```sh
npx --yes vydanne@1.7.0 iap
npx --yes vydanne@1.7.0 iap --store google
npx --yes vydanne@1.7.0 diff
npm run store:iap
```

`diff --store google` was not run. It opens and deletes a Play edit, which is a POST, and the step names only `diff`.
Play's purchase text, live beside new, is in the `iap --store google` run.

## `npx vydanne iap`, whole

```
DRY RUN — 'iap' will not change App Store Connect. Add --apply to write.
be (Belarusian): the App Store has no such language, so it is skipped there; it goes to Google Play
IAP app.kupalinka.katyafm.full (App Store): version 1 is APPROVED, so a new draft version
  ar-SA name: (none) -> "النسخة الكاملة" (new language)
  ar-SA description: (none) -> "كل جلسة بأي مدة، والدفع مرة واحدة." (new language)
  bn-BD name: (none) -> "পূর্ণ সংস্করণ" (new language)
  bn-BD description: (none) -> "যেকোনো সময়কালে প্রতিটি ক্লাস, দাম একবারই।" (new language)
  de-DE name: (none) -> "Die Vollversion" (new language)
  de-DE description: (none) -> "Jeder Kurs in jeder Dauer, einmal bezahlt." (new language)
  en-US name: (none) -> "The full version" (new language)
  en-US description: (none) -> "Every class at any length, paid once." (new language)
  es-ES name: (none) -> "Versión completa" (new language)
  es-ES description: (none) -> "Todas las clases y duraciones, un solo pago." (new language)
  fr-FR name: (none) -> "La version complète" (new language)
  fr-FR description: (none) -> "Chaque séance, toute durée, un seul achat." (new language)
  he name: (none) -> "הגרסה המלאה" (new language)
  he description: (none) -> "כל שיעור בכל משך, משלמים פעם אחת." (new language)
  hi name: (none) -> "फ़ुल वर्ज़न" (new language)
  hi description: (none) -> "हर क्लास किसी भी अवधि की, भुगतान एक बार।" (new language)
  id name: (none) -> "Versi lengkap" (new language)
  id description: (none) -> "Semua kelas, durasi apa pun, sekali bayar." (new language)
  it name: (none) -> "La versione completa" (new language)
  it description: (none) -> "Ogni lezione, ogni durata. Paghi una volta." (new language)
  ja name: (none) -> "フルバージョン" (new language)
  ja description: (none) -> "どのクラスも好きな長さで。お支払いは1回だけ。" (new language)
  ko name: (none) -> "풀 버전" (new language)
  ko description: (none) -> "모든 수업을 원하는 길이로, 한 번만 결제해요." (new language)
  pl name: (none) -> "Pełna wersja" (new language)
  pl description: (none) -> "Każde zajęcia, dowolna długość, płatne raz." (new language)
  pt-BR name: (none) -> "A versão completa" (new language)
  pt-BR description: (none) -> "Todas as aulas e durações, num só pagamento." (new language)
  ru name: (none) -> "Полная версия" (new language)
  ru description: (none) -> "Все занятия любой длины, оплата один раз." (new language)
  tr name: (none) -> "Tam sürüm" (new language)
  tr description: (none) -> "Her seans her uzunlukta. Bir kez ödenir." (new language)
  uk name: (none) -> "Повна версія" (new language)
  uk description: (none) -> "Заняття будь-якої тривалості, одна оплата." (new language)
  ur-PK name: (none) -> "مکمل ورژن" (new language)
  ur-PK description: (none) -> "ہر کلاس کسی بھی دورانیے کی، ایک بار ادائیگی۔" (new language)
  zh-Hans name: (none) -> "完整版" (new language)
  zh-Hans description: (none) -> "每节课可选任意时长，只需付费一次。" (new language)
      would POST /v1/inAppPurchaseVersions
      would POST /v2/inAppPurchaseLocalizations — locale, name, description
      would POST /v2/inAppPurchaseLocalizations — locale, name, description
      would POST /v2/inAppPurchaseLocalizations — locale, name, description
      would POST /v2/inAppPurchaseLocalizations — locale, name, description
      would POST /v2/inAppPurchaseLocalizations — locale, name, description
      would POST /v2/inAppPurchaseLocalizations — locale, name, description
      would POST /v2/inAppPurchaseLocalizations — locale, name, description
      would POST /v2/inAppPurchaseLocalizations — locale, name, description
      would POST /v2/inAppPurchaseLocalizations — locale, name, description
      would POST /v2/inAppPurchaseLocalizations — locale, name, description
      would POST /v2/inAppPurchaseLocalizations — locale, name, description
      would POST /v2/inAppPurchaseLocalizations — locale, name, description
      would POST /v2/inAppPurchaseLocalizations — locale, name, description
      would POST /v2/inAppPurchaseLocalizations — locale, name, description
      would POST /v2/inAppPurchaseLocalizations — locale, name, description
      would POST /v2/inAppPurchaseLocalizations — locale, name, description
      would POST /v2/inAppPurchaseLocalizations — locale, name, description
      would POST /v2/inAppPurchaseLocalizations — locale, name, description
      would POST /v2/inAppPurchaseLocalizations — locale, name, description
  app.kupalinka.katyafm.full: the text on sale stays version 1's until a person submits the new version in App Store Connect (once --apply makes it)
Images are not written by `iap`: the Review Screenshot (tall, required, RGB; VYDANNE_FLATTEN=<png> makes one) and the Promotional Image (1024x1024, optional, from zdymak).
DRY RUN — 20 store write(s) withheld. Re-run with --apply to perform them.
[get-only] store requests sent: 3, all GET: true, exit 0
[get-only] store requests sent: 0, all GET: true, exit 0
```

## `npx vydanne iap --store google`, whole

```
DRY RUN — 'iap --store google' only reads Play and sends no write. Add --apply to write.
IAP app.kupalinka.katyafm.full (Google Play): 20 languages to write
  ar name: (none) -> "النسخة الكاملة" (new language)
  ar description: (none) -> "كل جلسة بأي مدة، والدفع مرة واحدة." (new language)
  be name: (none) -> "Поўная версія" (new language)
  be description: (none) -> "Кожны занятак любой працягласці. Адна плата." (new language)
  bn-BD name: (none) -> "পূর্ণ সংস্করণ" (new language)
  bn-BD description: (none) -> "যেকোনো সময়কালে প্রতিটি ক্লাস, দাম একবারই।" (new language)
  de-DE name: (none) -> "Die Vollversion" (new language)
  de-DE description: (none) -> "Jeder Kurs in jeder Dauer, einmal bezahlt." (new language)
  en-US name: (none) -> "The full version" (new language)
  en-US description: (none) -> "Every class at any length, paid once." (new language)
  es-ES name: (none) -> "Versión completa" (new language)
  es-ES description: (none) -> "Todas las clases y duraciones, un solo pago." (new language)
  fr-FR name: (none) -> "La version complète" (new language)
  fr-FR description: (none) -> "Chaque séance, toute durée, un seul achat." (new language)
  hi-IN name: (none) -> "फ़ुल वर्ज़न" (new language)
  hi-IN description: (none) -> "हर क्लास किसी भी अवधि की, भुगतान एक बार।" (new language)
  id name: (none) -> "Versi lengkap" (new language)
  id description: (none) -> "Semua kelas, durasi apa pun, sekali bayar." (new language)
  it-IT name: (none) -> "La versione completa" (new language)
  it-IT description: (none) -> "Ogni lezione, ogni durata. Paghi una volta." (new language)
  iw-IL name: (none) -> "הגרסה המלאה" (new language)
  iw-IL description: (none) -> "כל שיעור בכל משך, משלמים פעם אחת." (new language)
  ja-JP name: (none) -> "フルバージョン" (new language)
  ja-JP description: (none) -> "どのクラスも好きな長さで。お支払いは1回だけ。" (new language)
  ko-KR name: (none) -> "풀 버전" (new language)
  ko-KR description: (none) -> "모든 수업을 원하는 길이로, 한 번만 결제해요." (new language)
  pl-PL name: (none) -> "Pełna wersja" (new language)
  pl-PL description: (none) -> "Każde zajęcia, dowolna długość, płatne raz." (new language)
  pt-BR name: (none) -> "A versão completa" (new language)
  pt-BR description: (none) -> "Todas as aulas e durações, num só pagamento." (new language)
  ru-RU name: (none) -> "Полная версия" (new language)
  ru-RU description: (none) -> "Все занятия любой длины, оплата один раз." (new language)
  tr-TR name: (none) -> "Tam sürüm" (new language)
  tr-TR description: (none) -> "Her seans her uzunlukta. Bir kez ödenir." (new language)
  uk name: (none) -> "Повна версія" (new language)
  uk description: (none) -> "Заняття будь-якої тривалості, одна оплата." (new language)
  ur name: (none) -> "مکمل ورژن" (new language)
  ur description: (none) -> "ہر کلاس کسی بھی دورانیے کی، ایک بار ادائیگی۔" (new language)
  zh-CN name: (none) -> "完整版" (new language)
  zh-CN description: (none) -> "每节课可选任意时长，只需付费一次。" (new language)
Nothing is sent now. With --apply, this change is live on Google Play at once, with no review, and reaches buyers within minutes.
      would PATCH /onetimeproducts/app.kupalinka.katyafm.full?updateMask=listings&regionsVersion.version=2026%2F01 — listings: ar, be, bn-BD, de-DE, en-US, es-ES, fr-FR, hi-IN, id, it-IT, iw-IL, ja-JP, ko-KR, pl-PL, pt-BR, ru-RU, tr-TR, uk, ur, zh-CN
DRY RUN — 1 Play write(s) withheld. Re-run with --apply to perform them.
[get-only] store requests sent: 1, all GET: true, exit 0
[get-only] store requests sent: 0, all GET: true, exit 0
```

## `npx vydanne diff`, whole

```
IOS  v1.2 READY_FOR_SALE
in-app purchases (the App Store)
  app.kupalinka.katyafm.full: compared with version 1 (APPROVED)
  IAP app.kupalinka.katyafm.full ar-SA name local-only: (none) -> "النسخة الكاملة"
  IAP app.kupalinka.katyafm.full ar-SA description local-only: (none) -> "كل جلسة بأي مدة، والدفع مرة واحدة."
  IAP app.kupalinka.katyafm.full bn-BD name local-only: (none) -> "পূর্ণ সংস্করণ"
  IAP app.kupalinka.katyafm.full bn-BD description local-only: (none) -> "যেকোনো সময়কালে প্রতিটি ক্লাস, দাম একবারই।"
  IAP app.kupalinka.katyafm.full de-DE name local-only: (none) -> "Die Vollversion"
  IAP app.kupalinka.katyafm.full de-DE description local-only: (none) -> "Jeder Kurs in jeder Dauer, einmal bezahlt."
  IAP app.kupalinka.katyafm.full en-US name local-only: (none) -> "The full version"
  IAP app.kupalinka.katyafm.full en-US description local-only: (none) -> "Every class at any length, paid once."
  IAP app.kupalinka.katyafm.full es-ES name local-only: (none) -> "Versión completa"
  IAP app.kupalinka.katyafm.full es-ES description local-only: (none) -> "Todas las clases y duraciones, un solo pago."
  IAP app.kupalinka.katyafm.full fr-FR name local-only: (none) -> "La version complète"
  IAP app.kupalinka.katyafm.full fr-FR description local-only: (none) -> "Chaque séance, toute durée, un seul achat."
  IAP app.kupalinka.katyafm.full he name local-only: (none) -> "הגרסה המלאה"
  IAP app.kupalinka.katyafm.full he description local-only: (none) -> "כל שיעור בכל משך, משלמים פעם אחת."
  IAP app.kupalinka.katyafm.full hi name local-only: (none) -> "फ़ुल वर्ज़न"
  IAP app.kupalinka.katyafm.full hi description local-only: (none) -> "हर क्लास किसी भी अवधि की, भुगतान एक बार।"
  IAP app.kupalinka.katyafm.full id name local-only: (none) -> "Versi lengkap"
  IAP app.kupalinka.katyafm.full id description local-only: (none) -> "Semua kelas, durasi apa pun, sekali bayar."
  IAP app.kupalinka.katyafm.full it name local-only: (none) -> "La versione completa"
  IAP app.kupalinka.katyafm.full it description local-only: (none) -> "Ogni lezione, ogni durata. Paghi una volta."
  IAP app.kupalinka.katyafm.full ja name local-only: (none) -> "フルバージョン"
  IAP app.kupalinka.katyafm.full ja description local-only: (none) -> "どのクラスも好きな長さで。お支払いは1回だけ。"
  IAP app.kupalinka.katyafm.full ko name local-only: (none) -> "풀 버전"
  IAP app.kupalinka.katyafm.full ko description local-only: (none) -> "모든 수업을 원하는 길이로, 한 번만 결제해요."
  IAP app.kupalinka.katyafm.full pl name local-only: (none) -> "Pełna wersja"
  IAP app.kupalinka.katyafm.full pl description local-only: (none) -> "Każde zajęcia, dowolna długość, płatne raz."
  IAP app.kupalinka.katyafm.full pt-BR name local-only: (none) -> "A versão completa"
  IAP app.kupalinka.katyafm.full pt-BR description local-only: (none) -> "Todas as aulas e durações, num só pagamento."
  IAP app.kupalinka.katyafm.full ru name local-only: (none) -> "Полная версия"
  IAP app.kupalinka.katyafm.full ru description local-only: (none) -> "Все занятия любой длины, оплата один раз."
  IAP app.kupalinka.katyafm.full tr name local-only: (none) -> "Tam sürüm"
  IAP app.kupalinka.katyafm.full tr description local-only: (none) -> "Her seans her uzunlukta. Bir kez ödenir."
  IAP app.kupalinka.katyafm.full uk name local-only: (none) -> "Повна версія"
  IAP app.kupalinka.katyafm.full uk description local-only: (none) -> "Заняття будь-якої тривалості, одна оплата."
  IAP app.kupalinka.katyafm.full ur-PK name local-only: (none) -> "مکمل ورژن"
  IAP app.kupalinka.katyafm.full ur-PK description local-only: (none) -> "ہر کلاس کسی بھی دورانیے کی، ایک بار ادائیگی۔"
  IAP app.kupalinka.katyafm.full zh-Hans name local-only: (none) -> "完整版"
  IAP app.kupalinka.katyafm.full zh-Hans description local-only: (none) -> "每节课可选任意时长，只需付费一次。"

38 actionable difference(s) — run `fill` / `previews` / `creative` / `iap` to sync
[get-only] store requests sent: 51, all GET: true, exit 0
[get-only] store requests sent: 0, all GET: true, exit 0
```

