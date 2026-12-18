// The App Store reads behind `iap` (kirunak vydanne/iap-text S-3): each purchase, its newest version and
// that version's text, and the states that decide what the writer may do (research/stores.md, "States").
// Only GETs. src/iap/asc.mjs plans and writes from these; `liveAscIapText` is the read S-5's `diff` takes.

/** What the writer does with a purchase by its newest version's state (stores.md, "States"). */
export const ASC_IAP_VERSION_ACTION = {
  PREPARE_FOR_SUBMISSION: "fill",
  APPROVED: "new",
  REJECTED: "new",
  DEVELOPER_REJECTED: "new",
  READY_FOR_REVIEW: "refuse",
  WAITING_FOR_REVIEW: "refuse",
  IN_REVIEW: "refuse",
  ACCEPTED: "refuse",
};
/** A purchase in these states takes no text change, whatever its versions say (E-1, Apple's help [A6]). */
export const ASC_IAP_LOCKED = new Set(["READY_FOR_REVIEW", "WAITING_FOR_REVIEW", "IN_REVIEW"]);
const REPLACED = "REPLACED_WITH_NEW_VERSION";

export const errorText = (res) => {
  const e = res.json?.errors?.[0];
  return e ? `${e.code || e.title || ""}: ${e.detail || ""}`.trim() : String(res.text || "").slice(0, 200);
};
export const ok = (res) => res.status >= 200 && res.status < 300;

/** The newest version that is not replaced, or null (stores.md, "the version the writer acts on"). */
export function newestVersion(versions) {
  return versions.filter((v) => v.state !== REPLACED).sort((a, b) => b.version - a.version)[0] || null;
}

export async function localizations(client, versionId) {
  const res = await client.get(`/v1/inAppPurchaseVersions/${versionId}/localizations?limit=200`);
  if (!ok(res)) throw new Error(`vydanne iap: reading version ${versionId}'s languages: ${res.status} ${errorText(res)}`);
  const live = {};
  for (const l of res.json.data || []) {
    const a = l.attributes || {};
    live[a.locale] = { id: l.id, name: a.name ?? null, description: a.description ?? null };
  }
  return live;
}

/**
 * Reads each product's purchase, newest version and live text: `{ products, missing }`, where
 * `products[productId] = { id, state, version: { id, version, state } | null, live: { [locale]: { id, name,
 * description } } }` and `missing` lists the products the store does not have. Only GETs.
 */
export async function readAscIap(client, config, productIds) {
  if (!client.appId) await client.findApp(config.bundleId);
  const products = {};
  const missing = [];
  for (const pid of productIds) {
    const res = await client.get(`/v1/apps/${client.appId}/inAppPurchasesV2?filter[productId]=${encodeURIComponent(pid)}&include=versions&limit[versions]=50`);
    if (!ok(res)) throw new Error(`vydanne iap: finding ${pid}: ${res.status} ${errorText(res)}`);
    const iap = (res.json.data || []).find((d) => d.attributes?.productId === pid);
    if (!iap) { missing.push(pid); continue; }
    const ids = new Set((iap.relationships?.versions?.data || []).map((v) => v.id));
    const versions = (res.json.included || [])
      .filter((x) => x.type === "inAppPurchaseVersions" && (!ids.size || ids.has(x.id)))
      .map((x) => ({ id: x.id, version: x.attributes.version, state: x.attributes.state }));
    const version = newestVersion(versions);
    products[pid] = { id: iap.id, state: iap.attributes.state, version, live: version ? await localizations(client, version.id) : {} };
  }
  return { products, missing };
}

/**
 * The live App Store text per product, language and field, for `diff` (S-5): `{ products: { [productId]:
 * { [locale]: { name, description } } }, versions: { [productId]: { version, state } | null }, missing }`.
 * It reads the newest version, the draft when there is one. Only GETs.
 */
export async function liveAscIapText(client, config, productIds) {
  const { products, missing } = await readAscIap(client, config, productIds);
  const out = { products: {}, versions: {}, missing };
  for (const [pid, p] of Object.entries(products)) {
    out.products[pid] = Object.fromEntries(Object.entries(p.live).sort().map(([loc, t]) => [loc, { name: t.name, description: t.description }]));
    out.versions[pid] = p.version ? { version: p.version.version, state: p.version.state } : null;
  }
  return out;
}
