import fs from "node:fs";
import path from "node:path";
import { folderAt } from "../fromGit.mjs";
import { VALID } from "../locales.mjs";
import { must } from "../reviewSubmission.mjs";
import { green, red, yellow } from "../util.mjs";

/**
 * Featuring nominations: telling Apple's editors about something new in the app, from `<nominations.dir>/<name>.json`
 * (default fastlane/nominations), whose keys are Apple's own attribute names.
 *
 * It is written as a DRAFT first and read back. Only `--submit` sends it, and it also takes `--submit` to change one
 * already sent, because the editors are reading that one. Limits: Apple's nominations template, read 2026-12-23.
 */
export const DEFAULT_NOMINATIONS_DIR = "fastlane/nominations";
export const nominationsBase = (config) => config?.nominations?.dir || DEFAULT_NOMINATIONS_DIR;

const TYPES = ["APP_LAUNCH", "APP_ENHANCEMENTS", "NEW_CONTENT"];
const DEVICES = ["IPHONE", "IPAD", "APPLE_TV", "APPLE_WATCH", "MAC", "VISION"];
const MAX = { name: 60, description: 1000, notes: 500 };
const REQUIRED = ["name", "type", "description", "publishStartDate"];
const FLAGS = ["hasInAppEvents", "launchInSelectMarketsFirst", "preOrderEnabled"];
const LISTS = ["deviceFamilies", "locales", "supplementalMaterialsUris"];
const KEYS = [...REQUIRED, "publishEndDate", "notes", ...FLAGS, ...LISTS];
const WEEKS_AHEAD = 3;

export async function run(config, client, _credentials, opts = {}) {
  const base = nominationsBase(config);
  const old = opts.fromGit ? folderAt(base, opts.fromGit) : null;
  if (old) console.log(yellow(`  using ${base} as it was at ${old.commit}`));
  try {
    return await nominate(config, client, { ...opts, base: old?.dir ?? base });
  } finally {
    old?.done();
  }
}

/** `{ items, problems }` from the folder. `now` is a parameter so a test can hold the date still. */
export function localNominations(base, only, now = Date.now()) {
  const names = fs.existsSync(base) ? fs.readdirSync(base).filter((f) => f.endsWith(".json") && (!only || f === `${only}.json`)).sort() : [];
  const problems = only && !names.length ? [`there is no ${path.join(base, `${only}.json`)}`] : [];
  const items = [];
  for (const f of names) {
    const bad = (why) => problems.push(`${f}: ${why}`);
    let raw;
    try { raw = JSON.parse(fs.readFileSync(path.join(base, f), "utf8")); } catch (e) { bad(`could not be read (${e.message})`); continue; }
    for (const k of Object.keys(raw)) if (!KEYS.includes(k)) bad(`"${k}" is not one of ${KEYS.join(", ")}`);
    for (const k of REQUIRED) if (typeof raw[k] !== "string" || !raw[k].trim()) bad(`"${k}" is missing${k === "publishStartDate" ? ", and Apple takes no nomination without a date, not even a draft" : ""}`);
    for (const [k, n] of Object.entries(MAX)) if (raw[k]?.length > n) bad(`"${k}" has ${raw[k].length} characters, Apple takes ${n}`);
    if (raw.type && !TYPES.includes(raw.type)) bad(`"type" is one of ${TYPES.join(", ")}`);
    for (const k of FLAGS) if (raw[k] !== undefined && typeof raw[k] !== "boolean") bad(`"${k}" is true or false`);
    for (const k of LISTS) if (raw[k] !== undefined && !Array.isArray(raw[k])) bad(`"${k}" is a list`);
    const list = (k) => (Array.isArray(raw[k]) ? raw[k] : []);
    for (const d of list("deviceFamilies")) if (!DEVICES.includes(d)) bad(`"${d}" is not one of ${DEVICES.join(", ")}`);
    for (const l of list("locales")) if (!VALID.has(l)) bad(`"${l}" is not an App Store language`);
    for (const u of list("supplementalMaterialsUris")) if (!URL.canParse(u)) bad(`"${u}" is not a link`);
    if (list("supplementalMaterialsUris").length > 5) bad("more than 5 links in supplementalMaterialsUris");
    const start = Date.parse(raw.publishStartDate);
    const end = raw.publishEndDate == null ? null : Date.parse(raw.publishEndDate);
    if (raw.publishStartDate && Number.isNaN(start)) bad(`"publishStartDate" is not a date: ${raw.publishStartDate}`);
    if (start < now) bad(`"publishStartDate" ${raw.publishStartDate} has passed`);
    if (Number.isNaN(end)) bad(`"publishEndDate" is not a date: ${raw.publishEndDate}`);
    if (end !== null && end < start) bad('"publishEndDate" is before "publishStartDate"');
    const attributes = { ...raw };
    for (const k of ["publishStartDate", "publishEndDate"]) if (raw[k] && !Number.isNaN(Date.parse(raw[k]))) attributes[k] = new Date(raw[k]).toISOString();
    items.push({ file: f, attributes, soon: start - now < WEEKS_AHEAD * 7 * 86_400_000 });
  }
  for (const i of items) if (items.some((j) => j !== i && j.attributes.name === i.attributes.name)) problems.push(`${i.file}: another file here has the name "${i.attributes.name}" too`);
  return { items, problems };
}

async function nominate(config, client, opts) {
  const { items, problems } = localNominations(opts.base, opts.only, opts.now);
  const remote = [];
  if (!problems.length) {
    await client.findApp(config.bundleId);
    // One state at a time: Apple's own description takes a list here, the live API does not (2026-12-23).
    for (const state of ["DRAFT", "SUBMITTED", "ARCHIVED"]) remote.push(...must(await client.get(`/v1/nominations?filter[state]=${state}&filter[relatedApps]=${client.appId}&limit=200`), `read the ${state} nominations`).data);
    for (const r of remote) console.log(`  at Apple: ${r.attributes.name} (${r.attributes.state}${r.attributes.submittedDate ? `, sent ${r.attributes.submittedDate}` : ""})`);
  }
  for (const i of items) {
    const found = remote.filter((r) => r.attributes.name === i.attributes.name);
    i.found = found[0];
    const state = i.found?.attributes.state;
    if (found.length > 1) problems.push(`${i.file}: Apple has more than one nomination named "${i.attributes.name}"`);
    else if (state === "ARCHIVED") problems.push(`${i.file}: that nomination is archived, which is final; give this one a new name`);
    else if (state === "SUBMITTED" && changed(i).includes("type")) problems.push(`${i.file}: it was sent as ${i.found.attributes.type}, and Apple does not let the type change after that`);
    else if (state === "SUBMITTED" && changed(i).length && !opts.submit) problems.push(`${i.file}: it was already sent, and Apple's editors would see the change (${changed(i).join(", ")}); --submit makes it`);
  }
  if (problems.length) {
    console.error(red(`nominate: refusing — ${problems.length} problem(s):`));
    for (const p of problems) console.error(`  ${red("x")} ${p}`);
    console.error("  Nothing was sent.");
    return false;
  }
  if (!items.length) console.log(`  no nominations in ${opts.base}`);
  let ok = true;
  for (const i of items) {
    console.log(green(`nomination ${i.file}: ${i.attributes.name}`));
    if (i.soon) console.log(yellow(`  its date is less than ${WEEKS_AHEAD} weeks away, the notice Apple asks for`));
    try { await sync(client, i, opts); } catch (e) { console.error(red(`  ${i.file}: ${e.message}`)); ok = false; }
  }
  return ok;
}

/** The attributes in which Apple's copy differs from the file. A key the file leaves out is Apple's to fill. */
function changed({ attributes, found }) {
  const plain = (k, v) => (v == null ? null : /Date$/.test(k) ? Date.parse(v) : Array.isArray(v) ? [...v].sort().join("\n") : v);
  return Object.keys(attributes).filter((k) => plain(k, attributes[k]) !== plain(k, found.attributes[k]));
}

async function sync(client, item, { submit }) {
  const patch = async (attributes, what) => must(await client.patch(`/v1/nominations/${item.found.id}`, { data: { type: "nominations", id: item.found.id, attributes } }), what);
  const read = async () => {
    if (client.dryRun) return;
    item.found = must(await client.get(`/v1/nominations/${item.found.id}`), "read the nomination back").data;
    const left = changed(item);
    if (left.length) throw new Error(`read back, still different: ${left.join(", ")}`);
  };
  if (!item.found) {
    const { data } = must(await client.post("/v1/nominations", {
      data: { type: "nominations", attributes: { ...item.attributes, submitted: false }, relationships: { relatedApps: { data: [{ type: "apps", id: client.appId }] } } },
    }), "create the draft");
    item.found = { ...data, attributes: { ...data.attributes, state: "DRAFT" } };
    await read();
  } else if (changed(item).length) {
    const keys = changed(item);
    console.log(`  ${client.dryRun ? "would change" : "changing"}: ${keys.join(", ")}`);
    await patch(Object.fromEntries(keys.map((k) => [k, item.attributes[k]])), "change the nomination");
    await read();
  }
  if (item.found.attributes.state === "DRAFT" && submit) {
    await patch({ submitted: true }, "send the nomination");
    await read();
    if (!client.dryRun && item.found.attributes.state !== "SUBMITTED") throw new Error(`Apple still shows it as ${item.found.attributes.state}: it was not sent`);
  }
  const { state, submittedDate } = item.found.attributes;
  if (client.dryRun) return console.log(yellow(`  ${submit ? "would be sent to Apple" : "would stay a draft (--submit sends it)"}`));
  console.log(green(`  ${state}${submittedDate ? `, sent ${submittedDate}` : " (--submit sends it)"}`));
}
