// vydanne/iap-text S-1: record read-only store answers for one in-app purchase, for S-3 and S-4's fixtures.
// GET only, through vydanne's own clients in dry run. Run from the app's folder:
//   cd ~/sources/katyafm && node ~/sources/vydanne/kirunak/tasks/iap-text/evidence/S-1/record.mjs <outDir> [productId]
// Every id the stores give (app, purchase, version, localization) is replaced by a stable placeholder, and
// no key, token, key id, issuer id or service-account field is written.
import fs from "node:fs";
import path from "node:path";
import { loadConfig } from "../../../../../src/config.mjs";
import { Client } from "../../../../../src/client.mjs";
import { PlayClient } from "../../../../../src/play/client.mjs";

const outDir = path.resolve(process.argv[2]);
const productId = process.argv[3] || "app.kupalinka.katyafm.full";
fs.mkdirSync(outDir, { recursive: true });
const config = await loadConfig();

// Placeholders: one per id, stable across every file of this recording.
const ids = new Map();
const secrets = [config.keyId, config.issuerId].filter(Boolean);
const keep = (id, kind) => { if (id && !ids.has(String(id))) ids.set(String(id), `${kind}-${[...ids.values()].filter((v) => v.startsWith(kind)).length + 1}`); };
const scrub = (value) => {
  let s = JSON.stringify(value, null, 2);
  for (const [id, ph] of [...ids].sort((a, b) => b[0].length - a[0].length)) s = s.split(id).join(ph);
  for (const x of secrets) s = s.split(x).join("REDACTED");
  return JSON.parse(s);
};
const recorded = [];
const save = (name, method, urlPath, res) => recorded.push({ name, method, path: urlPath, status: res.status, body: res.json });
const getOnly = (method) => { if (method !== "GET") throw new Error(`record.mjs refuses ${method}: GET only`); };

// ── App Store Connect ──────────────────────────────────────────────────────────────────────────────
const asc = new Client({ keyId: config.keyId, issuerId: config.issuerId, keyPath: config.keyPath, keyContent: config.keyContent, dryRun: true });
const ascGet = async (name, p) => { getOnly("GET"); const r = await asc.get(p); save(name, "GET", p, r); return r; };
const appRes = await ascGet("asc-app", `/v1/apps?filter[bundleId]=${config.bundleId}&limit=1&fields[apps]=bundleId,name,primaryLocale`);
const appId = appRes.json.data?.[0]?.id;
keep(appId, "APP");
if (appId) {
  const list = await ascGet("asc-iaps-by-product", `/v1/apps/${appId}/inAppPurchasesV2?filter[productId]=${productId}&include=versions&limit[versions]=50`);
  const iap = list.json.data?.[0];
  keep(iap?.id, "IAP");
  await ascGet("asc-iaps-all", `/v1/apps/${appId}/inAppPurchasesV2?limit=200&fields[inAppPurchases]=name,productId,inAppPurchaseType,state`);
  await ascGet("asc-iaps-missing-product", `/v1/apps/${appId}/inAppPurchasesV2?filter[productId]=app.kupalinka.no-such-product`);
  if (iap) {
    await ascGet("asc-iap", `/v2/inAppPurchases/${iap.id}`);
    const versions = await ascGet("asc-iap-versions", `/v2/inAppPurchases/${iap.id}/versions?limit=50`);
    for (const v of versions.json.data || []) keep(v.id, "VER");
    for (const v of versions.json.data || []) {
      const locs = await ascGet(`asc-version-${ids.get(v.id)}-localizations`, `/v1/inAppPurchaseVersions/${v.id}/localizations?limit=200`);
      for (const l of locs.json.data || []) keep(l.id, "LOC");
      await ascGet(`asc-version-${ids.get(v.id)}`, `/v1/inAppPurchaseVersions/${v.id}?include=localizations`);
      const first = locs.json.data?.[0];
      if (first) await ascGet(`asc-localization-${ids.get(first.id)}`, `/v2/inAppPurchaseLocalizations/${first.id}`);
    }
    const old = await ascGet("asc-iap-localizations-deprecated", `/v2/inAppPurchases/${iap.id}/inAppPurchaseLocalizations?limit=200`);
    for (const l of old.json.data || []) keep(l.id, "LOC");
  }
}
if (asc.planned.length) throw new Error("record.mjs: the App Store client planned a write; nothing is saved");

// ── Google Play ────────────────────────────────────────────────────────────────────────────────────
if (config.google?.serviceAccountKey) {
  const play = await PlayClient.create({ keyPath: config.google.serviceAccountKey, packageName: config.google.packageName, dryRun: true });
  const playGet = async (name, sub) => { const r = await play.req("GET", sub); save(name, "GET", `/applications/${config.google.packageName}${sub}`, r); return r; };
  await playGet("play-onetimeproduct", `/oneTimeProducts/${productId}`);
  await playGet("play-onetimeproducts-list", `/oneTimeProducts?pageSize=100`);
  await playGet("play-onetimeproduct-missing", `/oneTimeProducts/app.kupalinka.no-such-product`);
  await playGet("play-inappproduct-legacy", `/inappproducts/${productId}`);
}

// ── Write ──────────────────────────────────────────────────────────────────────────────────────────
for (const r of recorded) fs.writeFileSync(path.join(outDir, `${r.name}.json`), JSON.stringify(scrub({ ...r, recorded: new Date().toISOString().slice(0, 10) }), null, 2) + "\n");
console.log(`recorded ${recorded.length} answers into ${outDir}`);
for (const r of recorded) console.log(`  ${r.status} ${r.name}`);
