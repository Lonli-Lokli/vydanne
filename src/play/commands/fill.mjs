import fs from "node:fs";
import path from "node:path";
import { green, yellow, red } from "../../util.mjs";
import { reportCrossStore } from "../../crossStore.mjs";
import { playImages, imageLocales } from "../images.mjs";
import { checkLargeScreenSet, manualImages, PLAY_API_IMAGE_TYPES } from "../manual.mjs";
import { refusedShots } from "../../shotGate.mjs";
import { putOneLanguage } from "../oneLanguage.mjs";

const FIELDS = [["title", "title"], ["shortDescription", "short_description"], ["fullDescription", "full_description"]];

/** The listing fields `lang` has a local file for. */
function localText(g, lang) {
  const body = {};
  for (const [attr, file] of FIELDS) {
    const p = path.join(g.metadataDir, lang, `${file}.txt`);
    if (fs.existsSync(p)) body[attr] = fs.readFileSync(p, "utf8").replace(/\n+$/, "");
  }
  return body;
}

// Push the Play listing (text + images) inside one Edit, then validate and commit. iOS/Android are separate
// stores — this is the Google half. Images only touch a type whose local asset EXISTS (so a missing local
// set never deletes the live one). Without `--apply` it validates and discards without committing.
// `lang` pushes that one language and no other (src/play/oneLanguage.mjs); `imagesFrom` gives it Play's own pictures.
export async function run(config, client, { lang, imagesFrom } = {}) {
  const g = config.google;
  // SAFE BY DEFAULT: validate + discard the edit unless `--apply`. A store-mutating commit must be an
  // explicit opt-in — never the default (a stale/partial local set could otherwise clobber a live one).
  const commit = !client.dryRun;
  const IMAGES = playImages(config);
  const localLangs = fs.existsSync(g.metadataDir)
    ? fs.readdirSync(g.metadataDir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name)
    : [];
  if (lang && !localLangs.includes(lang)) {
    console.error(red(`fill(play): no listing folder ${path.join(g.metadataDir, lang)}, so there is nothing to push for ${lang}.`));
    return false;
  }
  const haveImages = IMAGES.some(([, src]) => fs.existsSync(src));
  if (!localLangs.length && !haveImages) {
    console.log(yellow(`fill(play): no local listing folders under ${g.metadataDir} and no local play assets — nothing to upload yet (populate them, or run \`vydanne bridge\`).`));
    return true;
  }

  if (process.env.VYDANNE_ALLOW_CROSS_STORE !== "1"
      && !reportCrossStore("google", g.metadataDir, config.allowCrossStoreTerms)) {
    console.error(red("fill(play): refusing to upload — fix the listing text, or set VYDANNE_ALLOW_CROSS_STORE=1."));
    return false;
  }

  // Every image set this fill would send, planned before an edit is opened, so a refusal touches nothing.
  const sets = [];
  const pictured = imagesFrom ? [] : imageLocales(g, localLangs).filter((l) => !lang || l === lang);
  for (const lang of pictured) {
    for (const [type, src, kind] of IMAGES) {
      // A per-locale override directory (`<src>/<lang>`) wins when it exists, so an app can localize
      // some slots and leave the rest shared without listing every combination in the config.
      const localized = path.join(src, lang);
      const from = kind === "dir" && fs.existsSync(localized) ? localized : src;
      if (!fs.existsSync(from)) continue;
      const files = kind === "dir" ? fs.readdirSync(from).filter((f) => /\.(png|jpe?g)$/i.test(f)).sort().map((f) => path.join(from, f)) : [from];
      sets.push({ lang, type, kind, files });
    }
  }

  // The approval gate (src/shotGate.mjs): a screenshot beyond its threshold that the owner has not approved stops
  // the whole fill. Screenshots only; the icon and the feature graphic are not compared shots.
  const shots = sets.filter((s) => s.kind === "dir").flatMap((s) => s.files);
  // Sets the API cannot take (the Chromebook set): checked like the rest, and named for Play Console.
  const manual = (pictured.length ? manualImages(config) : []).filter(([, dir]) => fs.existsSync(dir))
    .map(([type, dir]) => ({ type, dir: path.resolve(dir), ...checkLargeScreenSet(dir) }));
  const refused = refusedShots(config, [...shots, ...manual.flatMap((m) => m.files)]) || [];
  if (refused.length) {
    for (const r of refused) console.error(red(`  refused ${r.file}: ${r.why}`));
    console.error(red(`fill(play): refusing to upload: ${refused.length} shot(s) are not cleared by their comparison or the owner.`));
    return false;
  }
  for (const m of manual) {
    if (m.problems.length) {
      for (const p of m.problems) console.error(red(`  ${m.type}: ${p}`));
      console.error(red(`fill(play): refusing to upload: the ${m.type} set in ${m.dir} does not meet Play's rule.`));
      return false;
    }
    console.log(yellow(`  ${m.type}: Play's API cannot take this set (its image types are ${PLAY_API_IMAGE_TYPES.join(", ")}), so it is not pushed. ${m.files.length} image(s) checked; upload the folder ${m.dir} by hand in Play Console, in the listing's Chromebook screenshots.`));
  }

  // One language is put whole by putOneLanguage, so the two loops below have nothing left to send.
  const [everyLang, everySet] = lang ? [[], []] : [localLangs, sets];
  const editId = await client.newEdit();
  try {
    if (lang && !(await putOneLanguage(client, editId, { lang, imagesFrom, body: localText(g, lang), sets }))) {
      await client.deleteEdit(editId);
      console.log(green(`fill(play): nothing to change, Play's ${lang} is already this.`));
      return true;
    }
    // Listing text. A PUT replaces the listing, so a field with no local file (the promo video) goes back as it was.
    const live = new Map();
    if (everyLang.length) {
      const r = await client.getListings(editId);
      if (r.status >= 300) throw new Error(`listings ${r.status}: ${JSON.stringify(r.json).slice(0, 160)}`);
      for (const { language, ...rest } of r.json.listings ?? []) live.set(language, rest);
    }
    for (const lang of everyLang) {
      const body = localText(g, lang);
      if (Object.keys(body).length) {
        const r = await client.putListing(editId, lang, { ...live.get(lang), ...body });
        if (r.status >= 300) throw new Error(`listing ${lang} ${r.status}: ${JSON.stringify(r.json).slice(0, 160)}`);
        console.log(green(`  ${lang}: listing (${Object.keys(body).join(", ")})`));
      }
    }
    // Images — replace a type only when the local asset exists (delete-all then upload).
    for (const { lang, type, files } of everySet) {
      // A dir that EXISTS but is empty is different from a missing one: someone (the store-assets
      // bridge, when zdymak stops producing a form factor) deliberately emptied it, expecting the live
      // set to follow. It doesn't — never-delete-by-omission holds — but that must be said, because the
      // silent skip is how a listing keeps showing screenshots of a UI the app no longer has.
      if (!files.length) { console.log(yellow(`  ${lang}/${type}: local dir is empty — live set left untouched (delete it in Play Console if it is stale)`)); continue; }
      await client.deleteAllImages(editId, lang, type);
      for (const f of files) await client.uploadImage(editId, lang, type, f);
      console.log(green(`  ${lang}/${type}: ${files.length} image(s)`));
    }

    const v = await client.validate(editId);
    if (v.status >= 300) throw new Error(`validate ${v.status}: ${JSON.stringify(v.json).slice(0, 200)}`);
    if (!commit) { await client.deleteEdit(editId); console.log(yellow("fill(play): validated — DRY (nothing changed). Review the above, then re-run with --apply to commit.")); return true; }
    const co = await client.commit(editId);
    if (co.status >= 300) throw new Error(`commit ${co.status}: ${JSON.stringify(co.json).slice(0, 200)}`);
    console.log(green("fill(play): committed."));
  } catch (e) {
    await client.deleteEdit(editId).catch(() => {});
    throw e;
  }
  return true;
}
