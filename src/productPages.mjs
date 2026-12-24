import fs from "node:fs";
import path from "node:path";
import { matchFile } from "./assetCatalog.mjs";
import { VALID } from "./locales.mjs";
import { IMAGE_FILE, deviceMap } from "./screenshots.mjs";
import { refusedShots } from "./shotGate.mjs";
import { md5 } from "./upload.mjs";
import { LIMITS } from "./util.mjs";

/**
 * The app's extra product pages (Apple's "custom product pages") as files, one folder per page:
 *
 *   <productPages.dir>/<page>/page.json                      { "name", "deepLink"?, "visible"? }
 *   <productPages.dir>/<page>/<locale>/promotional_text.txt  optional
 *   <productPages.dir>/<page>/<locale>/keywords.txt          optional, comma separated
 *   <productPages.dir>/<page>/<locale>/iphone69_01.png …     named as `fill` wants them
 *
 * The folder is the whole page: a language, text or picture that is not in it is not on the page. That is what
 * lets an old version come back from git exactly as it was.
 */
export const DEFAULT_PAGES_DIR = "fastlane/product-pages";
export const pagesBase = (config) => config?.productPages?.dir || DEFAULT_PAGES_DIR;
/** Apple's limit per app (developer.apple.com/app-store/custom-product-pages, read 2026-12-23). */
export const MAX_PAGES = 70;

const PAGE_KEYS = ["name", "deepLink", "visible"];
const TEXTS = ["promotional_text.txt", "keywords.txt"];
const folders = (dir) => fs.readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();
const same = (a, b) => a.toLowerCase() === b.toLowerCase();

/** `{ pages, problems }`: what the folder says, and everything in it that cannot be sent as it stands. */
export function localPages(base, only) {
  const problems = [];
  if (!fs.existsSync(base)) return { pages: [], problems: only ? [`there is no ${path.join(base, only)}`] : problems };
  const slugs = folders(base).filter((s) => !only || s === only);
  if (only && !slugs.length) problems.push(`there is no ${path.join(base, only)}`);
  const pages = slugs.map((slug) => readPage(path.join(base, slug), slug, problems));
  for (const p of pages) {
    if (p.name && pages.some((q) => q !== p && q.name === p.name)) problems.push(`${p.slug}: another page here has the name "${p.name}" too, and the name is how a page is found again`);
  }
  return { pages, problems };
}

function readPage(dir, slug, problems) {
  const bad = (why) => problems.push(`${slug}: ${why}`);
  let raw = {};
  try { raw = JSON.parse(fs.readFileSync(path.join(dir, "page.json"), "utf8")); } catch (e) { bad(`page.json could not be read (${e.message})`); }
  for (const k of Object.keys(raw)) if (!PAGE_KEYS.includes(k)) bad(`page.json has "${k}", which is not one of ${PAGE_KEYS.join(", ")}`);
  if (typeof raw.name !== "string" || !raw.name.trim()) bad('page.json needs a "name"');
  if (raw.visible !== undefined && typeof raw.visible !== "boolean") bad('page.json: "visible" is true or false');
  if (raw.deepLink != null && !URL.canParse(raw.deepLink)) bad('page.json: "deepLink" is not a link');

  const locales = {};
  for (const code of folders(dir)) {
    if (!VALID.has(code)) { bad(`${code} is not an App Store language (\`vydanne locales\` lists them)`); continue; }
    const at = path.join(dir, code);
    const read = (f) => (fs.existsSync(path.join(at, f)) ? fs.readFileSync(path.join(at, f), "utf8").trim() : "");
    const promo = read(TEXTS[0]);
    if (promo.length > LIMITS.promotional_text) bad(`${code}: the promotional text has ${promo.length} characters, Apple takes ${LIMITS.promotional_text}`);
    const words = read(TEXTS[1]).split(",").map((w) => w.trim()).filter(Boolean);
    const keywords = words.filter((w, i) => words.findIndex((x) => same(x, w)) === i);
    const shots = {};
    for (const f of fs.readdirSync(at).filter((x) => !x.startsWith(".") && !TEXTS.includes(x)).sort()) {
      const type = IMAGE_FILE.test(f) ? deviceMap("IOS")[f.split("_")[0]] : null;
      // Dropping it quietly would send a page without the text or picture somebody wrote for it.
      if (!type) { bad(`${code}/${f} is neither ${TEXTS.join(", ")} nor a picture named for a device (iphone69_01.png)`); continue; }
      const file = path.join(at, f);
      (shots[type] ||= []).push({ name: f, file, sum: md5(fs.readFileSync(file)) });
    }
    if (!Object.keys(shots).length) bad(`${code} has no pictures`);
    locales[code] = { promo, keywords, shots };
  }
  if (!Object.keys(locales).length) bad("no language folder");
  return { slug, name: raw.name, deepLink: raw.deepLink ?? null, visible: raw.visible, locales };
}

/** Every picture against Apple's catalog: how many a set holds, and each file's size and kind. */
export async function checkPictures(pages, catalog, config) {
  const problems = [];
  for (const page of pages) {
    for (const [code, loc] of Object.entries(page.locales)) {
      for (const [type, shots] of Object.entries(loc.shots)) {
        const where = `${page.slug}: ${code}`;
        const max = catalog.screenshotLimit(type);
        if (max != null && shots.length > max) problems.push(`${where}/${type} has ${shots.length} pictures, Apple takes ${max}`);
        const specs = catalog.screenshotSpecs(type);
        for (const s of shots) {
          const { problem } = specs.length ? await matchFile(s.file, specs) : {};
          if (problem) problems.push(`${where}/${s.name}: ${problem}`);
        }
        for (const r of refusedShots(config, shots.map((s) => s.file)) || []) problems.push(`${where}/${path.basename(r.file)}: ${r.why}`);
      }
    }
  }
  return problems;
}
