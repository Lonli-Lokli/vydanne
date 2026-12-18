// In-app purchase text, read from the app's own files and checked before any store is called.
//
// The files are `fastlane/iap/<productId>/<lang>/display_name.txt` and `description.txt` (kirunak
// vydanne/iap-text D-1), one folder per language. A folder's code is a short one (`en`, `zh`, `he`), an
// Android spelling (`iw`, `in`, `nb`) or a store's own (`en-GB`, `iw-IL`); each store's table in codes.mjs turns it
// into the codes that store takes, and the app's config can override an entry (D-4): `localeMap` for the
// App Store, as for the listing, and `google.localeMap` for Google Play. An entry may name several codes,
// so one folder fills several store languages (D-5: `en: ["en-GB", "en-US"]`).
//
// Nothing here calls a store. `readIapText` returns, per store, each product's text per store language and
// every problem it found; `checkIapText` refuses with every cause named when there is one (AC-5).
import fs from "node:fs";
import path from "node:path";
import { STORES, STORE_NAMES, IAP_LIMITS, folderTargets, named } from "./codes.mjs";

export { STORES, STORE_NAMES, IAP_LIMITS, PLAY_CODES, FOLDER_TO_PLAY, ANDROID_ALIASES, folderTargets } from "./codes.mjs";

export const IAP_DIR = "fastlane/iap";
export const NAME_FILE = "display_name.txt";
export const DESCRIPTION_FILE = "description.txt";

const primaryOf = (store, config) =>
  store === "asc" ? config.primaryLocale : (config.google?.defaultLocale || config.primaryLocale);

const dirs = (p) =>
  fs.existsSync(p) ? fs.readdirSync(p, { withFileTypes: true }).filter((e) => e.isDirectory() && !e.name.startsWith(".")).map((e) => e.name).sort() : [];

/** A file's text, trimmed; null when it is missing or holds nothing but white space (E-3). */
function readText(file) {
  if (!fs.existsSync(file)) return null;
  const t = fs.readFileSync(file, "utf8").replace(/^\uFEFF/, "").trim();
  return t ? t : null;
}

const length = (s) => [...s].length;

/**
 * Reads every product's files and returns, per store asked for, `{ products, notes, problems }`:
 * `products[productId][storeCode] = { name, description, from }`, where `from` is the folder or `"config"`
 * (E-8); `notes` are the lines to print (a folder a store has no language for, E-6); `problems` are the
 * causes to refuse on. The top-level `problems` gathers every store's, the files' own first.
 *
 * `root` is the app's folder (the working directory by default), `dir` the purchase folder under it.
 */
export function readIapText(config = {}, { root = process.cwd(), dir = IAP_DIR, stores = STORES } = {}) {
  const base = path.resolve(root, dir);
  const shown = (...p) => path.join(dir, ...p);
  const problems = [];

  // The files, per product and folder.
  const files = {};
  for (const pid of dirs(base)) {
    files[pid] = {};
    for (const folder of dirs(path.join(base, pid))) {
      const name = readText(path.join(base, pid, folder, NAME_FILE));
      const description = readText(path.join(base, pid, folder, DESCRIPTION_FILE));
      if (name == null) problems.push(`${shown(pid, folder, NAME_FILE)} is missing or empty`);
      if (description == null) problems.push(`${shown(pid, folder, DESCRIPTION_FILE)} is missing or empty`);
      files[pid][folder] = { name, description };
    }
  }

  // A folder no store has a language for is a mistake; one only the other store has is skipped with a line.
  const folders = [...new Set(Object.values(files).flatMap((f) => Object.keys(f)))].sort();
  const known = {};
  for (const folder of folders) {
    known[folder] = Object.fromEntries(STORES.map((s) => [s, folderTargets(folder, s, config)]));
    if (STORES.every((s) => !known[folder][s].targets.length && !known[folder][s].bad.length)) {
      const where = Object.keys(files).filter((pid) => files[pid][folder]).map((pid) => shown(pid, folder));
      problems.push(`${where.join(", ")}: '${folder}' is no language either store knows`);
    }
  }

  const byConfig = Object.fromEntries((config.iaps || []).filter((i) => i?.productId).map((i) => [i.productId, i]));
  const productIds = [...new Set([...Object.keys(files), ...Object.keys(byConfig)])].sort();

  const out = { problems, dir: base };
  for (const store of stores) {
    const res = { products: {}, notes: [], problems: [], primary: primaryOf(store, config) };
    const where = STORE_NAMES[store];
    const otherStore = STORES.find((s) => s !== store);

    for (const folder of folders) {
      const k = known[folder][store];
      for (const b of k.bad) {
        const key = store === "asc" ? "localeMap" : "google.localeMap";
        res.problems.push(`${key}: ${folder} -> ${b} is no language ${where} has`);
      }
      const elsewhere = known[folder][otherStore].targets.length > 0;
      if (!k.targets.length && !k.bad.length && elsewhere) {
        res.notes.push(`${named(folder)}: ${where} has no such language, so it is skipped there; it goes to ${STORE_NAMES[otherStore]}`);
      }
    }

    for (const pid of productIds) {
      const text = {};
      const rank = {};
      for (const [folder, t] of Object.entries(files[pid] || {})) {
        const k = known[folder][store];
        for (const code of k.targets) {
          const r = k.own ? 2 : 1;
          if (rank[code] === r) {
            res.problems.push(`${pid}: both ${shown(pid, text[code].from)} and ${shown(pid, folder)} fill ${code} on ${where}`);
            continue;
          }
          if ((rank[code] ?? 0) > r) continue; // a store code's own folder wins (E-5)
          rank[code] = r;
          text[code] = { name: t.name, description: t.description, from: folder };
        }
      }

      // The config's text is the primary language's: it fills it when no file does (E-8), and must agree
      // with the file when one does.
      const cfg = byConfig[pid];
      const primary = res.primary;
      if (cfg && primary) {
        const fileText = text[primary];
        if (fileText) {
          for (const [field, key, file] of [["name", "displayName", NAME_FILE], ["description", "description", DESCRIPTION_FILE]]) {
            const c = cfg[key] == null ? null : String(cfg[key]).trim();
            if (c && fileText[field] != null && c !== fileText[field]) {
              res.problems.push(`${pid}: the config's ${key} "${c}" and ${shown(pid, fileText.from, file)} "${fileText[field]}" differ (${primary} on ${where})`);
            }
          }
        } else {
          const name = cfg.displayName ? String(cfg.displayName).trim() : null;
          const description = cfg.description ? String(cfg.description).trim() : null;
          if (name || description) {
            if (!name) res.problems.push(`${pid}: no name for ${primary}, the primary language on ${where}: no file fills it and the config has no displayName`);
            if (!description) res.problems.push(`${pid}: no description for ${primary}, the primary language on ${where}: no file fills it and the config has no description`);
            text[primary] = { name, description, from: "config" };
          }
        }
      }

      for (const [code, t] of Object.entries(text)) {
        for (const field of ["name", "description"]) {
          if (t[field] == null) continue;
          const { min, max } = IAP_LIMITS[store][field];
          const n = length(t[field]);
          if (n < min || n > max) {
            const src = t.from === "config" ? `the config's ${field === "name" ? "displayName" : "description"}` : shown(pid, t.from, field === "name" ? NAME_FILE : DESCRIPTION_FILE);
            res.problems.push(`${pid} ${code}: ${src} is ${n} character${n === 1 ? "" : "s"}; ${where} takes ${min === 1 ? `at most ${max}` : `${min} to ${max}`}`);
          }
        }
      }
      if (Object.keys(text).length) {
        res.products[pid] = Object.fromEntries(Object.keys(text).sort().map((c) => [c, text[c]]));
      }
    }
    out[store] = res;
    problems.push(...res.problems);
  }
  return out;
}

export class IapTextError extends Error {
  constructor(problems) {
    super(`vydanne iap: refused before any store call:\n${problems.map((p) => `  - ${p}`).join("\n")}`);
    this.name = "IapTextError";
    this.problems = problems;
  }
}

/** `readIapText`, refusing with every cause named when there is one (AC-5). */
export function checkIapText(config, opts) {
  const res = readIapText(config, opts);
  if (res.problems.length) throw new IapTextError(res.problems);
  return res;
}
