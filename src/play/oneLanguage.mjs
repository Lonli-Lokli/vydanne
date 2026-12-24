// `fill --store google --lang <code> [--images-from <lang>]`: ONE Play language, and no other.
//
// A plain fill pushes every listing folder, so adding a language also publishes whatever the other folders hold that
// Play does not show yet: the next release's text, art nobody has shipped. One game's es-419 (2026-12-08) was one new
// language behind 131 such differences. `--images-from` is the same protection for the pictures: they come from what
// Play shows for another language now, and the repo's own are not read.
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { green, yellow } from "../util.mjs";
import { PLAY_API_IMAGE_TYPES } from "./manual.mjs";

const sha256 = (bytes) => crypto.createHash("sha256").update(bytes).digest("hex");

/** `--lang` and `--images-from` from the command line; `--flag value` and `--flag=value`. */
export function languageOptions(argv) {
  const value = (flag) => {
    const joined = argv.find((a) => a.startsWith(`${flag}=`));
    const at = argv.indexOf(flag);
    if (joined === undefined && at < 0) return undefined;
    const v = joined !== undefined ? joined.slice(flag.length + 1) : argv[at + 1];
    if (!v || v.startsWith("--")) throw new Error(`vydanne: ${flag} needs a language, such as ${flag} es-419`);
    return v;
  };
  return { lang: value("--lang"), imagesFrom: value("--images-from") };
}

/** Throws where the options would be ignored: a command that does not read them would push every language. */
export function checkLanguageOptions({ lang, imagesFrom }, command, store) {
  if (!lang && !imagesFrom) return;
  if (command !== "fill" || store !== "google") throw new Error("vydanne: --lang and --images-from belong to `fill --store google` alone");
  if (!lang) throw new Error("vydanne: --images-from needs --lang, the one language to push");
  if (lang === imagesFrom) throw new Error("vydanne: --images-from names another language than --lang");
}

/**
 * Put `lang`'s text and pictures into the edit. `body` is its local text, `sets` its local pictures ({ type, files });
 * with `imagesFrom` the pictures are Play's own for that language and `sets` is not read. Returns whether anything changed.
 */
export async function putOneLanguage(client, editId, { lang, imagesFrom, body, sets }) {
  const before = await readListings(client, editId);
  if (imagesFrom && !before.has(imagesFrom)) throw new Error(`fill(play): Play holds no ${imagesFrom} listing to take the pictures from`);
  const live = before.get(lang);
  let changed = false;

  const state = Object.entries(body).map(([field, text]) => [field, !live ? "new" : (live[field] ?? "").replace(/\n+$/, "") === text ? "unchanged" : "changed"]);
  if (state.some(([, s]) => s !== "unchanged")) {
    // A PUT replaces the listing, so a field with no local file (the promo video) goes back as it was.
    ok(await client.putListing(editId, lang, { ...live, ...body }), `listing ${lang}`);
    changed = true;
  }
  if (state.length) console.log(green(`  ${lang}: ${state.map(([field, s]) => `${field} ${s}`).join(", ")}`));

  const wanted = imagesFrom
    ? await Promise.all(PLAY_API_IMAGE_TYPES.map(async (type) => ({ type, images: await readImages(client, editId, imagesFrom, type) })))
    : sets.map(({ type, files }) => ({ type, images: files.map((file) => ({ file, sha256: sha256(fs.readFileSync(file)) })) }));
  // Reading the pictures of a language Play does not hold yet is an error there, so without one there is nothing to read.
  const exists = live || changed;
  for (const { type, images } of wanted) {
    if (!images.length) {
      if (!imagesFrom) console.log(yellow(`  ${lang}/${type}: local dir is empty, so the live set is left untouched`));
      continue;
    }
    const held = exists ? await readImages(client, editId, lang, type) : [];
    if (same(held, images)) { console.log(`  ${lang}/${type}: ${images.length} image(s), unchanged`); continue; }
    // Every file in hand and checked before the live set is deleted.
    const files = imagesFrom ? await download(client, imagesFrom, type, images) : { paths: images.map((i) => i.file), done: () => {} };
    try {
      await client.deleteAllImages(editId, lang, type);
      for (const f of files.paths) await client.uploadImage(editId, lang, type, f);
    } finally { files.done(); }
    if (!same(await readImages(client, editId, lang, type), images)) throw new Error(`fill(play): ${lang}/${type} is not the set that was sent`);
    console.log(green(`  ${lang}/${type}: ${images.length} image(s), Play had ${held.length}${imagesFrom ? `, from ${imagesFrom} on Play` : ""}`));
    changed = true;
  }

  const after = await readListings(client, editId);
  const others = (m) => [...m].filter(([l]) => l !== lang).map(([l, v]) => [l, JSON.stringify(Object.entries(v).sort())]);
  const was = new Map(others(before));
  const now = new Map(others(after));
  const moved = [...new Set([...was.keys(), ...now.keys()])].filter((l) => was.get(l) !== now.get(l));
  if (moved.length) throw new Error(`fill(play): languages other than ${lang} differ in this edit (${moved.join(", ")}), so it is dropped`);
  console.log(`  the other ${was.size} language(s) are as they were`);
  return changed;
}

function ok(r, what) {
  if (r.status >= 300) throw new Error(`${what} ${r.status}: ${JSON.stringify(r.json).slice(0, 160)}`);
  return r.json;
}

async function readListings(client, editId) {
  const { listings = [] } = ok(await client.getListings(editId), "listings");
  return new Map(listings.map(({ language, ...rest }) => [language, rest]));
}

async function readImages(client, editId, lang, type) {
  return ok(await client.listImages(editId, lang, type), `images ${lang}/${type}`).images ?? [];
}

const same = (a, b) => a.length === b.length && a.every((x, i) => x.sha256 === b[i].sha256);

/** Play's originals on disk, for an upload that reads files; each must be the bytes Play lists, not a resized copy. */
async function download(client, lang, type, images) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "vydanne-play-"));
  const done = () => fs.rmSync(dir, { recursive: true, force: true });
  try {
    const paths = [];
    for (const [i, image] of images.entries()) {
      const bytes = await client.downloadImage(image.url);
      if (sha256(bytes) !== image.sha256) throw new Error(`fill(play): ${lang}/${type} image ${i + 1} as downloaded is not the picture Play lists`);
      const jpeg = bytes[0] === 0xff && bytes[1] === 0xd8;
      const file = path.join(dir, `${String(i + 1).padStart(2, "0")}.${jpeg ? "jpg" : "png"}`);
      fs.writeFileSync(file, bytes);
      paths.push(file);
    }
    return { paths, done };
  } catch (e) { done(); throw e; }
}
