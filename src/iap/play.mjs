// The Google Play side of `iap` (kirunak vydanne/iap-text S-4): writes each one-time product's name and
// description, per language, from S-2's checked text (src/iap/local.mjs) to Google Play's
// monetization.onetimeproducts.
//
// Every rule here is from research/stores.md, "Google Play":
// - Each product is read first (GET `oneTimeProducts/{id}`). One the store does not have (404), or will not read
//   (a 403 for a product never migrated, U-9, or any other answer), refuses the whole run before any write (AC-5).
//   The old `inappproducts` API is never called.
// - Read, merge, write, read back (AC-4, E-7, whichever way U-6 falls): the live `listings` are kept in the order
//   they came, each language with local text has its title and description replaced, the local languages the
//   store lacks are added at the end, and every other entry is sent back exactly as read. A language in the store
//   with no local file is never dropped. If Google appends instead of replacing, the duplicate codes are refused
//   and nothing is lost.
// - The PATCH goes to the lowercase `onetimeproducts/{id}` path with `updateMask=listings` and the
//   `regionsVersion.version` the GET returned, and nothing else: no `allowMissing` (products are never created),
//   no `latencyTolerance`. Its body is `packageName`, `productId` and `listings`, so it carries no price and the
//   purchase options stay as they were (U-7 is open: whether Google takes a body without `purchaseOptions`).
// - A product whose merged list equals the live one is not sent (AC-4's second run). After each PATCH the product
//   is read again, and a live language gone or a text that differs is an error naming it.
// - There is no review and no commit: a change is live on Google Play at once and reaches buyers within minutes,
//   and both the dry run and the write say so (D-6).
// - A PATCH is whole per product, so a failure falls between products: the run stops, naming the products and
//   languages written and the ones left, and a second run finds the written ones equal (E-2). A 5xx counts.
//
// Dry run: the writer has its own guard. One-time products sit outside edits, and PlayClient's dry run gates only
// an edit's commit; `req` itself would send a PATCH. So with `client.dryRun` the writer sends nothing but GETs and
// records what it would send in `client.planned`.
import { yellow, green } from "../util.mjs";
import { checkIapText } from "./local.mjs";
import { IapStoreRefusal, IapWriteError } from "./asc.mjs";

export { IapStoreRefusal, IapWriteError } from "./asc.mjs";

const WHERE = "Google Play";
const FIELDS = [["name", "title"], ["description", "description"]];
/** D-6: one-time products have no review and no commit. */
export const PLAY_IAP_LIVE = "is live on Google Play at once, with no review, and reaches buyers within minutes";

const ok = (res) => res.status >= 200 && res.status < 300;
const errorText = (res) => {
  const j = res.json;
  if (j && typeof j === "object") return j.error?.message || JSON.stringify(j).slice(0, 200);
  return String(j ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 200);
};
const show = (s) => (s == null ? "(none)" : JSON.stringify(s));
const getPath = (pid) => `/oneTimeProducts/${encodeURIComponent(pid)}`;
const patchPath = (pid, version) =>
  `/onetimeproducts/${encodeURIComponent(pid)}?updateMask=listings&regionsVersion.version=${encodeURIComponent(version)}`;

/**
 * Reads each product: `{ products, missing, unreadable }`, where `products[productId]` is the OneTimeProduct as the
 * store sent it, `missing` lists the products the store does not have (404) and `unreadable[productId]` is the
 * answer for one it would not read. Only GETs.
 */
export async function readPlayIap(client, productIds) {
  const products = {};
  const missing = [];
  const unreadable = {};
  for (const pid of productIds) {
    let res;
    try { res = await client.req("GET", getPath(pid)); } catch (e) { unreadable[pid] = e.message; continue; }
    if (ok(res)) products[pid] = res.json;
    else if (res.status === 404) missing.push(pid);
    else unreadable[pid] = `${res.status} ${errorText(res)}`;
  }
  return { products, missing, unreadable };
}

/** A product's live text per language: `{ [languageCode]: { name, description } }`. */
const liveText = (product) =>
  Object.fromEntries((product.listings || []).map((l) => [l.languageCode, { name: l.title ?? null, description: l.description ?? null }]));

/**
 * The live Google Play text per product, language and field, for `diff` (S-5): `{ products: { [productId]:
 * { [languageCode]: { name, description } } }, missing, unreadable }`. Only GETs.
 */
export async function livePlayIapText(client, config, productIds) {
  const { products, missing, unreadable } = await readPlayIap(client, productIds);
  const out = { products: {}, missing, unreadable };
  for (const [pid, p] of Object.entries(products)) {
    out.products[pid] = Object.fromEntries(Object.entries(liveText(p)).sort(([a], [b]) => a.localeCompare(b)));
  }
  return out;
}

/**
 * One product's plan: the merged listings and what changes. `{ changes: [{ locale, fields: [{ field, live, text }],
 * added }], untouched, listings }`. The live entries keep their order and every field they came with; a local
 * language replaces only its entry's title and description; one the store lacks goes at the end (E-7).
 */
export function mergeListings(local, product) {
  const live = product.listings || [];
  const byCode = new Map(live.map((l) => [l.languageCode, l]));
  const changes = [];
  for (const [locale, t] of Object.entries(local).sort(([a], [b]) => a.localeCompare(b))) {
    const l = byCode.get(locale);
    const fields = FIELDS.filter(([f, k]) => t[f] != null && (l?.[k] ?? null) !== t[f])
      .map(([f, k]) => ({ field: f, live: l?.[k] ?? null, text: t[f] }));
    if (fields.length) changes.push({ locale, fields, added: !l });
  }
  const changed = new Set(changes.map((c) => c.locale));
  const entry = (locale, base) => ({ ...base, languageCode: locale, title: local[locale].name ?? base.title, description: local[locale].description ?? base.description });
  const listings = live.map((l) => (changed.has(l.languageCode) ? entry(l.languageCode, l) : l));
  for (const c of changes) if (c.added) listings.push(entry(c.locale, {}));
  const untouched = live.map((l) => l.languageCode).filter((code) => !(code in local)).sort();
  return { changes, untouched, listings };
}

function printPlan(plan) {
  const n = plan.changes.length;
  console.log(`IAP ${plan.productId} (Google Play): ${n ? `${n} language${n === 1 ? "" : "s"} to write` : green("nothing to change")}`);
  for (const c of plan.changes) {
    for (const f of c.fields) console.log(`  ${c.locale} ${f.field}: ${show(f.live)} -> ${show(f.text)}${c.added ? " (new language)" : ""}`);
  }
  for (const code of plan.untouched) console.log(`  ${code}: on Google Play with no local file, left alone`);
}

/** What the store holds after a write, against what was sent: the problems, or none. */
function readBackProblems(sent, product) {
  const now = new Map((product.listings || []).map((l) => [l.languageCode, l]));
  const problems = [];
  for (const l of sent) {
    const got = now.get(l.languageCode);
    if (!got) { problems.push(`${l.languageCode} is gone from Google Play after the write`); continue; }
    for (const [f, k] of FIELDS) if ((got[k] ?? null) !== (l[k] ?? null)) problems.push(`${l.languageCode} ${f} reads ${show(got[k])}, not ${show(l[k])}`);
  }
  return problems;
}

/**
 * `iap` on Google Play: read and check the local text (S-2), read every product, refuse before any write, print
 * the plan, and with a client that is not a dry run write it. Returns `{ ok, plans, written }`, where `written`
 * lists `productId locale` per language written. Throws `IapTextError` (local causes), `IapStoreRefusal` (store
 * causes, before any write) or `IapWriteError` (a write refused partway, or a read back that differs).
 *
 * `opts` is passed to `checkIapText` (`root`, `dir`).
 */
export async function runPlayIap(config, client, opts = {}) {
  const local = checkIapText(config, { ...opts, stores: ["google"] }).google;
  for (const n of local.notes) console.log(yellow(n));
  const productIds = Object.keys(local.products).sort();
  if (!productIds.length) { console.log(yellow("no in-app purchase text for Google Play")); return { ok: true, plans: [], written: [] }; }

  const store = await readPlayIap(client, productIds);
  const problems = [
    ...store.missing.map((pid) => `${pid}: no such one-time product on Google Play (create it in the Play Console first)`),
    ...Object.entries(store.unreadable).map(([pid, why]) => `${pid}: Google Play would not read it: ${why}`),
  ];
  const plans = [];
  for (const pid of productIds) {
    const product = store.products[pid];
    if (!product) continue;
    const version = product.regionsVersion?.version;
    if (!version) { problems.push(`${pid}: Google Play's answer has no regionsVersion.version, which a write needs`); continue; }
    plans.push({ productId: pid, regionsVersion: version, ...mergeListings(local.products[pid], product) });
  }
  if (problems.length) throw new IapStoreRefusal(problems.sort(), WHERE);
  for (const plan of plans) printPlan(plan);

  const pending = plans.filter((p) => p.changes.length);
  if (!pending.length) { console.log(green("Google Play in-app purchase text matches the files: nothing to write")); return { ok: true, plans, written: [] }; }
  console.log(yellow(client.dryRun ? `Nothing is sent now. With --apply, this change ${PLAY_IAP_LIVE}.` : `This change ${PLAY_IAP_LIVE}.`));

  const written = [];
  const names = (plan) => plan.changes.map((c) => `${plan.productId} ${c.locale}`);
  for (const [i, plan] of pending.entries()) {
    const path = patchPath(plan.productId, plan.regionsVersion);
    const body = { packageName: client.pkg, productId: plan.productId, listings: plan.listings };
    const languages = plan.changes.map((c) => c.locale);
    if (client.dryRun) {
      (client.planned ||= []).push({ method: "PATCH", path, languages });
      console.log(yellow(`      would PATCH ${path} — listings: ${languages.join(", ")}`));
      continue;
    }
    const fail = (extra) => new IapWriteError({
      where: WHERE, productId: plan.productId, locale: languages.join(", "), written: [...written],
      left: pending.slice(i).flatMap(names), ...extra,
    });
    let res;
    try { res = await client.req("PATCH", path, { body }); } catch (e) { throw fail({ status: "no answer", detail: e.message }); }
    if (!ok(res)) throw fail({ status: res.status, detail: errorText(res) });

    let back;
    try { back = await client.req("GET", getPath(plan.productId)); } catch (e) { back = { status: "no answer", json: e.message }; }
    if (!ok(back)) throw fail({ status: back.status, detail: errorText(back), headline: `${WHERE} took ${plan.productId}'s write, but reading it back failed: ${back.status} ${errorText(back)}` });
    const differs = readBackProblems(plan.listings, back.json);
    if (differs.length) throw fail({ status: "read back", detail: differs.join("; "), headline: `${WHERE} took ${plan.productId}'s write, but reading it back: ${differs.join("; ")}` });

    written.push(...names(plan));
    console.log(green(`  wrote ${plan.productId} ${languages.join(", ")}`));
  }
  return { ok: true, plans, written };
}
