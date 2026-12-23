import { must } from "./reviewSubmission.mjs";
import { uploadAsset } from "./upload.mjs";
import { red } from "./util.mjs";

// The App Store's half of an extra product page: reading one, telling how it differs from its files, writing it and
// reading it back. What to do and when is decided in commands/pages.mjs.

/** Search words are compared without regard to capitals. */
export const key = (w) => w.toLowerCase();

export async function newestVersion(client, pageId) {
  const { data } = must(await client.get(`/v1/appCustomProductPages/${pageId}/appCustomProductPageVersions?limit=200`), "read the page's versions");
  const [v] = data.sort((a, b) => Number(b.attributes.version) - Number(a.attributes.version));
  return v ? { id: v.id, ...v.attributes } : null;
}

const planned = { id: "dry-run", version: "new", state: "PREPARE_FOR_SUBMISSION" };

/** The page, its first version and every language in one request, as Apple's own example does it. */
export async function createPage(client, page) {
  const codes = Object.keys(page.locales);
  const ref = (code) => ({ type: "appCustomProductPageLocalizations", id: `\${${code}}` });
  const version = { type: "appCustomProductPageVersions", id: "${version}" };
  const { data } = must(await client.post("/v1/appCustomProductPages", {
    data: {
      type: "appCustomProductPages",
      attributes: { name: page.name },
      relationships: { app: { data: { type: "apps", id: client.appId } }, appCustomProductPageVersions: { data: [version] } },
    },
    included: [
      { ...version, attributes: { deepLink: page.deepLink }, relationships: { appCustomProductPageLocalizations: { data: codes.map(ref) } } },
      ...codes.map((code) => ({ ...ref(code), attributes: { locale: code, promotionalText: page.locales[code].promo || null } })),
    ],
  }), "create the page");
  if (client.dryRun) {
    return { id: data.id, version: { ...planned, deepLink: page.deepLink }, snap: new Map(codes.map((c) => [c, { id: `dry-run-${c}`, promo: page.locales[c].promo, keywords: [], sets: [] }])) };
  }
  const made = await newestVersion(client, data.id);
  if (!made) throw new Error("Apple made the page without a version");
  return { id: data.id, version: made, snap: await snapshot(client, made.id) };
}

export async function createVersion(client, page, pageId) {
  const { data } = must(await client.post("/v1/appCustomProductPageVersions", {
    data: { type: "appCustomProductPageVersions", attributes: { deepLink: page.deepLink }, relationships: { appCustomProductPage: { data: { type: "appCustomProductPages", id: pageId } } } },
  }), "create a new version of the page");
  return client.dryRun ? { ...planned, deepLink: page.deepLink } : { id: data.id, ...data.attributes };
}

/** What a version holds: language -> `{ id, promo, keywords, sets: [{ id, type, shots: [{ id, name, sum }] }] }`. */
export async function snapshot(client, versionId) {
  const { data } = must(await client.get(`/v1/appCustomProductPageVersions/${versionId}/appCustomProductPageLocalizations?limit=200`), "read the page's languages");
  const out = new Map();
  for (const { id } of data) {
    // One by one: Apple's lists leave the texts out.
    const { data: loc } = must(await client.get(`/v1/appCustomProductPageLocalizations/${id}`), "read a language of the page");
    const words = must(await client.get(`/v1/appCustomProductPageLocalizations/${id}/searchKeywords?limit=200`), "read the page's search words").data;
    const sets = must(await client.get(`/v1/appCustomProductPageLocalizations/${id}/appScreenshotSets?include=appScreenshots&limit=50&limit[appScreenshots]=50`), "read the page's pictures");
    const shots = new Map((sets.included || []).map((s) => [s.id, s.attributes]));
    out.set(loc.attributes.locale, {
      id,
      promo: loc.attributes.promotionalText || "",
      keywords: words.map((w) => w.id),
      sets: sets.data.map((s) => ({
        id: s.id,
        type: s.attributes.screenshotDisplayType,
        shots: (s.relationships?.appScreenshots?.data || []).map((r) => ({ id: r.id, name: shots.get(r.id)?.fileName, sum: shots.get(r.id)?.sourceFileChecksum ?? null })),
      })),
    });
  }
  return out;
}

const sameList = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
const sameWords = (a, b) => sameList(a.map(key).sort(), b.map(key).sort());
const samePictures = (local, remote) => sameList(local.map((s) => `${s.name} ${s.sum}`), remote.map((s) => `${s.name} ${s.sum}`));

/** Everything in which the store differs from the files; `keywords` marks the kind that needs no new version. */
export function differences(page, version, snap) {
  const out = [];
  const add = (text, keywords = false) => out.push({ text, keywords });
  if ((version?.deepLink ?? null) !== page.deepLink) add(`link into the app: ${version?.deepLink ?? "none"} -> ${page.deepLink ?? "none"}`);
  for (const [code, loc] of Object.entries(page.locales)) {
    const there = snap.get(code);
    if (!there) { add(`${code}: not on the page yet`); continue; }
    if (there.promo !== loc.promo) add(`${code} promotional text: "${there.promo}" -> "${loc.promo}"`);
    for (const type of new Set([...Object.keys(loc.shots), ...there.sets.map((s) => s.type)])) {
      const mine = loc.shots[type] || [];
      const theirs = there.sets.find((s) => s.type === type)?.shots || [];
      if (!samePictures(mine, theirs)) add(`${code} ${type}: ${theirs.length} picture(s) there, ${mine.length} here, not the same`);
    }
    if (!sameWords(there.keywords, loc.keywords)) add(`${code} search words: ${there.keywords.join(", ") || "none"} -> ${loc.keywords.join(", ") || "none"}`, true);
  }
  for (const code of snap.keys()) if (!page.locales[code]) add(`${code}: on the page, not in the files`);
  return out;
}

export async function writeVersion(client, page, version, snap, opts) {
  if ((version.deepLink ?? null) !== page.deepLink) {
    must(await client.patch(`/v1/appCustomProductPageVersions/${version.id}`, { data: { type: "appCustomProductPageVersions", id: version.id, attributes: { deepLink: page.deepLink } } }), "set the link into the app");
  }
  const uploaded = [];
  for (const [code, loc] of Object.entries(page.locales)) {
    let there = snap.get(code);
    if (!there) {
      const { data } = must(await client.post("/v1/appCustomProductPageLocalizations", {
        data: {
          type: "appCustomProductPageLocalizations",
          attributes: { locale: code, promotionalText: loc.promo || null },
          relationships: { appCustomProductPageVersion: { data: { type: "appCustomProductPageVersions", id: version.id } } },
        },
      }), `add ${code} to the page`);
      there = { id: data.id, promo: loc.promo, keywords: [], sets: [] };
    }
    if (there.promo !== loc.promo) {
      must(await client.patch(`/v1/appCustomProductPageLocalizations/${there.id}`, { data: { type: "appCustomProductPageLocalizations", id: there.id, attributes: { promotionalText: loc.promo || null } } }), `write the ${code} promotional text`);
    }
    for (const set of there.sets.filter((s) => !loc.shots[s.type])) must(await client.del(`/v1/appScreenshotSets/${set.id}`), `remove the ${code} ${set.type} pictures`);
    for (const [type, shots] of Object.entries(loc.shots)) {
      const set = there.sets.find((s) => s.type === type);
      if (set && samePictures(shots, set.shots)) continue;
      for (const s of set?.shots || []) must(await client.del(`/v1/appScreenshots/${s.id}`), `remove ${code}/${s.name}`);
      const setId = set?.id ?? must(await client.post("/v1/appScreenshotSets", {
        data: {
          type: "appScreenshotSets",
          attributes: { screenshotDisplayType: type },
          relationships: { appCustomProductPageLocalization: { data: { type: "appCustomProductPageLocalizations", id: there.id } } },
        },
      }), `make the ${code} ${type} set`).data.id;
      for (const s of shots) uploaded.push({ id: await uploadAsset(client, { type: "appScreenshots", setType: "appScreenshotSet", setId, filePath: s.file }), label: `${code}/${s.name}` });
    }
    await writeWords(client, code, there, loc.keywords);
  }
  for (const [code, there] of snap) if (!page.locales[code]) must(await client.del(`/v1/appCustomProductPageLocalizations/${there.id}`), `remove ${code} from the page`);
  if (!client.dryRun) await processed(client, uploaded, opts);
}

async function writeWords(client, code, there, words) {
  const at = `/v1/appCustomProductPageLocalizations/${there.id}/relationships/searchKeywords`;
  const without = (a, b) => a.filter((w) => !b.some((x) => key(x) === key(w))).map((id) => ({ type: "appKeywords", id }));
  const gone = without(there.keywords, words);
  const fresh = without(words, there.keywords);
  if (gone.length) must(await client.req("DELETE", at, { body: { data: gone } }), `remove ${code} search words`);
  if (fresh.length) must(await client.post(at, { data: fresh }), `add ${code} search words`);
}

/** Apple works on a picture after it arrives, and refuses a page whose pictures are not ready. */
async function processed(client, uploaded, { delayMs = 5000, tries = 60 } = {}) {
  for (const u of uploaded) {
    for (let n = 0; ; n++) {
      const { data } = must(await client.get(`/v1/appScreenshots/${u.id}`), `read ${u.label}`);
      const { state, errors } = data.attributes.assetDeliveryState || {};
      if (state === "COMPLETE") break;
      if (state === "FAILED") throw new Error(`Apple could not use ${u.label}: ${(errors || []).map((e) => e.description || e.code).join("; ") || "no reason given"}`);
      if (n >= tries) throw new Error(`${u.label} is still ${state || "being worked on"}; run this again later`);
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }
}

/** The page as Apple shows it now, compared with the files once more: a write that answered 200 is not yet proof. */
export async function readBack(client, page, id) {
  const { data } = must(await client.get(`/v1/appCustomProductPages/${id}`), "read the page back");
  const version = await newestVersion(client, id);
  const snap = await snapshot(client, version.id);
  console.log(`  ${data.attributes.url} (${data.attributes.visible ? "visible" : "hidden"}), version ${version.version} ${version.state}`);
  for (const [code, l] of snap) console.log(`    ${code}: "${l.promo}" · ${l.sets.map((s) => `${s.type} ${s.shots.length}`).join(", ")} · words: ${l.keywords.join(", ") || "none"}`);
  const left = differences(page, version, snap).map((d) => d.text);
  if (page.visible !== undefined && data.attributes.visible !== page.visible) left.push(`visible: ${data.attributes.visible} -> ${page.visible}`);
  for (const text of left) console.error(red(`  read back, still different: ${text}`));
  return left.length ? null : { version };
}
