# S-12: KatyaFM's purchase text written to both stores, and diff clean (2026-12-18)

Gate: the owner's yes for both stores, evidence/S-11-write-yes.md (2026-12-18, "Both"). Every run was made from
`~/sources/katyafm` (commit `11722dc2`, master) with the installed vydanne 1.7.0, using the plan's commands as written,
in this order, each once. Every run exited 0; nothing was refused, nothing failed, nothing was retried. Nothing was
submitted for review (O-5): the App Store's new purchase version stays `PREPARE_FOR_SUBMISSION`.

| AC | What the runs show | Run |
|---|---|---|
| AC-2 | The App Store: a new draft version, 19 languages written, name and description each (en-GB already matched; `be` skipped, E-6). The second run: "nothing to change … nothing to write". | `iap-asc-apply-1.txt`, `iap-asc-apply-2.txt` |
| AC-3 | Version 1 was APPROVED, so the writer filled a new draft version and printed "the text on sale stays version 1's until a person submits the new version in App Store Connect". `diff` now compares with "version 2 (PREPARE_FOR_SUBMISSION)". | `iap-asc-apply-1.txt`, `diff-asc.txt` |
| AC-4 | Google Play: one listings-only PATCH (`updateMask=listings`, S-10's dry run), 20 languages written, `be` included; "live on Google Play at once". The second run writes nothing. A GET afterwards shows 21 listings (en-GB, never in the PATCH, kept), purchase option `buy` still ACTIVE, 174 regional prices, all AVAILABLE. | `iap-google-apply-1.txt`, `iap-google-apply-2.txt`, `play-product-get.txt` |
| AC-10 | `diff`: "in sync — 1 product(s)" and "in sync — local matches App Store Connect". `diff --store google`: "in sync — 1 product(s)" and "in sync — local matches Play". | `diff-asc.txt`, `diff-google.txt` |

**Notes for the reviewer.**

- Plain `diff` compares only the App Store's purchase text (`src/commands/diff.mjs:90`). Play's is compared by
  `diff --store google` (`src/play/commands/diff.mjs:86`), so "on either store" took both. `diff --store google`
  opens a Play edit for its listing half and deletes it uncommitted; it changes nothing on the store. S-10 left it
  out only because its dry runs were held to GETs.
- AC-4's "prices and purchase options stay as they were": no full GET of the product was saved before the write, so
  there is no before-and-after comparison of prices. What holds is the PATCH's `updateMask=listings` (S-10's dry run
  names it, and the writer builds no other mask), plus the after-record: the one purchase option is ACTIVE and every
  one of the 174 regions is AVAILABLE with a price. en-GB, the one language outside the PATCH, is still there.
- `play-product-get.mjs` is the script behind `play-product-get.txt`: one GET through the installed PlayClient in
  dry-run, under S-5's `get-only.mjs` ("store requests sent: 1, all GET: true").
- The App Store's Review Screenshot and Promotional Image are not `iap`'s (its own closing line); the new version
  waits for a person to submit it in App Store Connect.

## `iap-asc-apply-1.txt`, whole

```
$ npx vydanne iap --apply   (2026-12-18T15:16:23Z, vydanne 1.7.0, katyafm 11722dc2)

0 error(s), 0 warning(s) in 277 file(s) read.
voice gate (listing): passed.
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
  wrote app.kupalinka.katyafm.full ar-SA: name, description
  wrote app.kupalinka.katyafm.full bn-BD: name, description
  wrote app.kupalinka.katyafm.full de-DE: name, description
  wrote app.kupalinka.katyafm.full en-US: name, description
  wrote app.kupalinka.katyafm.full es-ES: name, description
  wrote app.kupalinka.katyafm.full fr-FR: name, description
  wrote app.kupalinka.katyafm.full he: name, description
  wrote app.kupalinka.katyafm.full hi: name, description
  wrote app.kupalinka.katyafm.full id: name, description
  wrote app.kupalinka.katyafm.full it: name, description
  wrote app.kupalinka.katyafm.full ja: name, description
  wrote app.kupalinka.katyafm.full ko: name, description
  wrote app.kupalinka.katyafm.full pl: name, description
  wrote app.kupalinka.katyafm.full pt-BR: name, description
  wrote app.kupalinka.katyafm.full ru: name, description
  wrote app.kupalinka.katyafm.full tr: name, description
  wrote app.kupalinka.katyafm.full uk: name, description
  wrote app.kupalinka.katyafm.full ur-PK: name, description
  wrote app.kupalinka.katyafm.full zh-Hans: name, description
  app.kupalinka.katyafm.full: the text on sale stays version 1's until a person submits the new version in App Store Connect
Images are not written by `iap`: the Review Screenshot (tall, required, RGB; VYDANNE_FLATTEN=<png> makes one) and the Promotional Image (1024x1024, optional, from zdymak).
[exit 0]
```

## `iap-asc-apply-2.txt`, whole

```
$ npx vydanne iap --apply   (second run, 2026-12-18T15:18:06Z)

0 error(s), 0 warning(s) in 277 file(s) read.
voice gate (listing): passed.
be (Belarusian): the App Store has no such language, so it is skipped there; it goes to Google Play
IAP app.kupalinka.katyafm.full (App Store): nothing to change
App Store in-app purchase text matches the files: nothing to write
Images are not written by `iap`: the Review Screenshot (tall, required, RGB; VYDANNE_FLATTEN=<png> makes one) and the Promotional Image (1024x1024, optional, from zdymak).
[exit 0]
```

## `iap-google-apply-1.txt`, whole

```
$ npx vydanne iap --store google --apply   (2026-12-18T15:18:15Z)

0 error(s), 0 warning(s) in 277 file(s) read.
voice gate (listing): passed.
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
This change is live on Google Play at once, with no review, and reaches buyers within minutes.
  wrote app.kupalinka.katyafm.full ar, be, bn-BD, de-DE, en-US, es-ES, fr-FR, hi-IN, id, it-IT, iw-IL, ja-JP, ko-KR, pl-PL, pt-BR, ru-RU, tr-TR, uk, ur, zh-CN
[exit 0]
```

## `iap-google-apply-2.txt`, whole

```
$ npx vydanne iap --store google --apply   (second run, 2026-12-18T15:18:25Z)

0 error(s), 0 warning(s) in 277 file(s) read.
voice gate (listing): passed.
IAP app.kupalinka.katyafm.full (Google Play): nothing to change
Google Play in-app purchase text matches the files: nothing to write
[exit 0]
```

## `diff-asc.txt`, whole

```
$ npx vydanne diff   (2026-12-18T15:18:35Z)
IOS  v1.2 READY_FOR_SALE
in-app purchases (the App Store)
  app.kupalinka.katyafm.full: compared with version 2 (PREPARE_FOR_SUBMISSION)
  in sync — 1 product(s)

in sync — local matches App Store Connect
[exit 0]
```

## `diff-google.txt`, whole

```
$ npx vydanne diff --store google   (2026-12-18T15:18:55Z)
in-app purchases (Google Play)
  in sync — 1 product(s)

in sync — local matches Play
[exit 0]
```

## `play-product-get.txt`, its head and tail (1570 lines, whole in the file)

```
$ node --import evidence/S-5/get-only.mjs evidence/S-12/play-product-get.mjs   (2026-12-18T15:19:16Z)
status 200
listings: 21 languages: ar, be, bn-BD, de-DE, en-GB, en-US, es-ES, fr-FR, hi-IN, id, it-IT, iw-IL, ja-JP, ko-KR, pl-PL, pt-BR, ru-RU, tr-TR, uk, ur, zh-CN
{
  "packageName": "app.kupalinka.katyafm",
  "productId": "app.kupalinka.katyafm.full",
  "purchaseOptions": [
    {
      "purchaseOptionId": "buy",
      "state": "ACTIVE",
      "buyOption": {
        "legacyCompatible": true
  …
      }
    }
  ],
  "regionsVersion": {
    "version": "2026/01"
  }
}
[get-only] store requests sent: 1, all GET: true, exit 0
[exit 0]
```
