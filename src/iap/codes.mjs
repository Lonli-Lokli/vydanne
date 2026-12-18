// Each store's language codes and limits for in-app purchase text (kirunak vydanne/iap-text D-3, D-4, E-4):
// the one place they live. src/iap/local.mjs reads the files and applies them.
import { VALID, UI_TO_ASC } from "../locales.mjs";

export const STORES = ["asc", "google"];
export const STORE_NAMES = { asc: "the App Store", google: "Google Play" };

// D-3, the one place these numbers live. Characters are counted as code points. One text outside them
// refuses the whole run.
export const IAP_LIMITS = {
  asc: { name: { min: 2, max: 30 }, description: { min: 1, max: 45 } },
  google: { name: { min: 1, max: 55 }, description: { min: 1, max: 200 } },
};

// E-4: Android's old spellings, read as the codes everyone else uses (`ji` is Android's Yiddish).
export const ANDROID_ALIASES = { iw: "he", in: "id", nb: "no", ji: "yi" };

// Google Play's store-listing language codes (Play Console Help, "Add languages and translations to your
// store listing", answer/9844778, the list fastlane supply keeps too). Whether a one-time product takes
// exactly this list is open (research/stores.md U-8).
export const PLAY_CODES = new Set([
  "af", "am", "ar", "az-AZ", "be", "bg", "bn-BD", "ca", "cs-CZ", "da-DK", "de-DE", "el-GR", "en-AU", "en-CA",
  "en-GB", "en-IN", "en-SG", "en-US", "en-ZA", "es-419", "es-ES", "es-US", "et", "eu-ES", "fa", "fa-AE",
  "fa-AF", "fa-IR", "fi-FI", "fil", "fr-CA", "fr-FR", "gl-ES", "gu", "hi-IN", "hr", "hu-HU", "hy-AM", "id",
  "is-IS", "it-IT", "iw-IL", "ja-JP", "ka-GE", "kk", "km-KH", "kn-IN", "ko-KR", "ky-KG", "lo-LA", "lt", "lv",
  "mk-MK", "ml-IN", "mn-MN", "mr-IN", "ms", "ms-MY", "my-MM", "ne-NP", "nl-NL", "no-NO", "pa", "pl-PL",
  "pt-BR", "pt-PT", "rm", "ro", "ru-RU", "si-LK", "sk", "sl", "sr", "sv-SE", "sw", "ta-IN", "te-IN", "th",
  "tr-TR", "uk", "ur", "vi", "zh-CN", "zh-HK", "zh-TW", "zu",
]);

// Folder code -> Play code (research/stores.md, "the Play table"), with the App Store's own spellings of the
// same languages, so a folder named for Apple still reaches Play. Android aliases are read through
// ANDROID_ALIASES first, so `iw`, `in` and `nb` need no rows of their own.
export const FOLDER_TO_PLAY = {
  he: "iw-IL", id: "id", no: "no-NO", ar: "ar", be: "be", bn: "bn-BD", de: "de-DE", es: "es-ES", fr: "fr-FR",
  hi: "hi-IN", it: "it-IT", ja: "ja-JP", ko: "ko-KR", pl: "pl-PL", pt: "pt-BR", ru: "ru-RU", tr: "tr-TR",
  uk: "uk", ur: "ur", zh: "zh-CN", en: "en-US",
  "ar-SA": "ar", "ur-PK": "ur", "zh-Hans": "zh-CN", "zh-Hant": "zh-TW", cs: "cs-CZ", da: "da-DK",
  el: "el-GR", fi: "fi-FI", hu: "hu-HU", nl: "nl-NL", sv: "sv-SE", "sl-SI": "sl", "gu-IN": "gu", "pa-IN": "pa",
};

const languageName = (code) => {
  try { return new Intl.DisplayNames(["en"], { type: "language" }).of(code); } catch { return null; }
};
/** A folder code with its language's English name, for the lines `iap` prints: `be (Belarusian)`. */
export const named = (code) => {
  const n = languageName(ANDROID_ALIASES[code] ?? code);
  return n && n !== code ? `${code} (${n})` : code;
};

/**
 * The store codes one folder fills on one store, and whether the folder is that store's own spelling of
 * them (`own`, which beats a folder mapped onto the same code, E-5). `bad` lists config entries that name a
 * code the store does not have.
 */
export function folderTargets(folder, store, config = {}) {
  const alias = ANDROID_ALIASES[folder];
  if (store === "asc") {
    const own = VALID.has(folder) ? folder : alias && VALID.has(alias) ? alias : null;
    if (own) return { targets: [own], own: true, bad: [] };
    const extra = config.localeMap || {};
    const listed = [extra[folder] ?? (alias && extra[alias]) ?? UI_TO_ASC[folder] ?? (alias && UI_TO_ASC[alias]) ?? []].flat();
    const fromConfig = extra[folder] != null || (alias && extra[alias] != null);
    return {
      targets: [...new Set(listed.filter((c) => VALID.has(c)))],
      own: false,
      bad: fromConfig ? listed.filter((c) => !VALID.has(c)) : [],
    };
  }
  if (store === "google") {
    if (PLAY_CODES.has(folder)) return { targets: [folder], own: true, bad: [] };
    const extra = config.google?.localeMap || {};
    const fromConfig = extra[folder] ?? (alias && extra[alias]);
    const listed = [fromConfig ?? FOLDER_TO_PLAY[folder] ?? (alias && FOLDER_TO_PLAY[alias]) ?? []].flat();
    return {
      targets: [...new Set(listed.filter((c) => PLAY_CODES.has(c)))],
      own: false,
      bad: fromConfig != null ? listed.filter((c) => !PLAY_CODES.has(c)) : [],
    };
  }
  throw new Error(`vydanne: unknown store '${store}'`);
}
