import path from "node:path";
import { loadCatalog } from "../assetCatalog.mjs";
import { reportCrossStore } from "../crossStore.mjs";
import { folderAt } from "../fromGit.mjs";
import { createPage, createVersion, differences, key, newestVersion, readBack, snapshot, writeVersion } from "../pageStore.mjs";
import { MAX_PAGES, checkPictures, localPages, pagesBase } from "../productPages.mjs";
import { must, sendForReview } from "../reviewSubmission.mjs";
import { green, red, yellow } from "../util.mjs";

/**
 * Extra App Store product pages ("custom product pages"), from the folders productPages.mjs describes: make the page,
 * give each language its promotional text, pictures and search words, send it to App Review by itself, read it back.
 *
 * A page has versions, like the app. An approved one cannot be edited: a new version is made beside it, and the old
 * one stays public, under the same address, until Apple approves the new one. Search words are the exception: Apple
 * takes them at any time and without a review, so a change of words alone makes no new version.
 *
 * Everything is checked before the first write, and one problem refuses the whole run. Without `--submit` it ends at
 * a draft nobody sees. `--from-git <ref>` runs the very same steps on the files of that commit.
 */
export async function run(config, client, _credentials, opts = {}) {
  const base = pagesBase(config);
  const old = opts.fromGit ? folderAt(base, opts.fromGit) : null;
  if (old) console.log(yellow(`  using ${base} as it was at ${old.commit}`));
  try {
    return await pages(config, client, { ...opts, base: old?.dir ?? base });
  } finally {
    old?.done();
  }
}

/** Versions Apple still lets us change, and those it is looking at. */
const DRAFT = ["PREPARE_FOR_SUBMISSION", "READY_FOR_REVIEW", "REJECTED"];
const LOCKED = ["WAITING_FOR_REVIEW", "IN_REVIEW", "ACCEPTED"];

async function pages(config, client, opts) {
  const refuse = (problems) => {
    console.error(red(`pages: refusing — ${problems.length} problem(s):`));
    for (const p of problems) console.error(`  ${red("x")} ${p}`);
    console.error("  Nothing was sent.");
    return false;
  };
  const { pages: local, problems } = localPages(opts.base, opts.only);
  if (problems.length) return refuse(problems);
  const clean = local.map((p) => reportCrossStore("apple", path.join(opts.base, p.slug), config.allowCrossStoreTerms));
  if (clean.includes(false) && process.env.VYDANNE_ALLOW_CROSS_STORE !== "1") return refuse(["the text names another store or platform (above)"]);

  await client.findApp(config.bundleId);
  const { data: remote } = must(await client.get(`/v1/apps/${client.appId}/appCustomProductPages?limit=200`), "read the app's product pages");
  if (!local.length) {
    console.log(`  no pages in ${opts.base}. The App Store has ${remote.length}: ${remote.map((r) => r.attributes.name).join(", ") || "none"}`);
    return true;
  }
  problems.push(...await checkPictures(local, await loadCatalog(client), config));
  problems.push(...await checkStore(client, local, remote));
  if (problems.length) return refuse(problems);

  const toSend = [];
  let ok = true;
  for (const page of local) {
    console.log(green(`page ${page.slug}: ${page.name}`));
    try {
      const r = await syncPage(client, page, remote.find((x) => x.attributes.name === page.name), opts);
      if (!r) ok = false;
      else if (r.version && DRAFT.includes(r.version.state)) toSend.push({ id: r.version.id, label: page.name });
    } catch (e) {
      console.error(red(`  ${page.slug}: ${e.message}`));
      ok = false;
    }
  }
  if (!ok) {
    if (opts.submit) console.error(red("pages: not sent to review, because of the failure above. What was written is a draft."));
    return false;
  }
  if (!toSend.length) return true;
  if (!opts.submit) {
    console.log(yellow(`  ${client.dryRun ? "would stay" : "left"} as a draft: ${toSend.map((i) => i.label).join(", ")} (--submit sends it to App Review)`));
    return true;
  }
  try {
    return await sendForReview(client, toSend);
  } catch (e) {
    console.error(red(`  not sent: ${e.message}`));
    return false;
  }
}

/** What only the store knows: is the app on sale, are the names free, does Apple offer these search words. */
async function checkStore(client, local, remote) {
  const problems = [];
  const { data: versions } = must(await client.get(`/v1/apps/${client.appId}/appStoreVersions?filter[platform]=IOS&limit=50`), "read the app's versions");
  if (!versions.some((v) => ["READY_FOR_SALE", "READY_FOR_DISTRIBUTION"].includes(v.attributes.appStoreState))) problems.push("the app has no iOS version on sale, and Apple gives extra pages only to an app that has one");
  for (const p of local) {
    if (remote.filter((r) => r.attributes.name === p.name).length > 1) problems.push(`${p.slug}: the App Store has more than one page named "${p.name}"; rename or delete one there`);
  }
  const fresh = local.filter((p) => !remote.some((r) => r.attributes.name === p.name)).length;
  if (fresh && remote.length + fresh > MAX_PAGES) problems.push(`${remote.length} pages exist and ${fresh} would be new; Apple allows ${MAX_PAGES}`);

  // Apple takes only words that are in the live version's own keyword field for that language, and the word itself
  // is the id (read on the live API, 2026-12-23, which also insists on the platform filter).
  const offered = new Map();
  for (const p of local) {
    for (const [code, loc] of Object.entries(p.locales)) {
      if (!loc.keywords.length) continue;
      if (!offered.has(code)) offered.set(code, must(await client.get(`/v1/apps/${client.appId}/searchKeywords?filter[platform]=IOS&filter[locale]=${code}&limit=200`), `read the ${code} search words`).data.map((k) => k.id));
      const known = offered.get(code);
      const missing = loc.keywords.filter((w) => !known.some((k) => key(k) === key(w)));
      if (missing.length) problems.push(`${p.slug}: ${code}: not among the live version's search words: ${missing.join(", ")} (Apple offers: ${known.join(", ") || "none"})`);
      else loc.keywords = loc.keywords.map((w) => known.find((k) => key(k) === key(w))); // Apple's own spelling of it
    }
  }
  return problems;
}
async function syncPage(client, page, found, opts) {
  let version;
  let snap;
  let id = found?.id;
  if (!found) {
    ({ id, version, snap } = await createPage(client, page));
  } else {
    version = await newestVersion(client, id);
    snap = version ? await snapshot(client, version.id) : new Map();
    const diff = differences(page, version, snap);
    const content = diff.filter((d) => !d.keywords);
    for (const d of diff) console.log(`  ${d.text}`);
    if (version && LOCKED.includes(version.state) && diff.length) {
      console.error(red(`  refusing: version ${version.version} of this page is ${version.state}. Wait for Apple's answer, or take it out of review in App Store Connect.`));
      return null;
    }
    if (!version || (version.state === "APPROVED" && content.length)) {
      version = await createVersion(client, page, id);
      snap = client.dryRun ? new Map() : await snapshot(client, version.id);
    }
    if (!diff.length) console.log(green(`  already as in the files (version ${version.version}, ${version.state})`));
  }
  await writeVersion(client, page, version, snap, opts);
  if (page.visible !== undefined && page.visible !== (found?.attributes.visible ?? true)) {
    must(await client.patch(`/v1/appCustomProductPages/${id}`, { data: { type: "appCustomProductPages", id, attributes: { visible: page.visible } } }), "change whether the page is visible");
  }
  if (client.dryRun) return { version };
  return readBack(client, page, id);
}
