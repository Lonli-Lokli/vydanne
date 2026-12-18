// The App Store side of `iap` (kirunak vydanne/iap-text S-3): writes each in-app purchase's name and
// description, per language, from S-2's checked text (src/iap/local.mjs) to App Store Connect.
//
// Every rule here is from research/stores.md, "App Store Connect":
// - A purchase is found by productId; one the store does not have refuses the run before any write (AC-5).
// - The writer acts on the purchase's newest version (the highest `version` not replaced). A draft is
//   filled; an approved (or rejected, or missing) one gets a new draft version, and the run says that the
//   old text stays on sale until a person submits it (AC-3). A purchase or version in review refuses the
//   whole run, naming it, before any write (E-1).
// - Per language only the fields that differ are sent; a language the store has with no local text is
//   never touched (E-7); a run with nothing to change sends nothing and makes no version (AC-2).
// - Apple has no transaction: the first refused write stops the run, naming the languages written and the
//   ones left, and a second run finds the draft and writes only the rest (E-2).
//
// Dry run: the writer has its own guard. With `client.dryRun` it sends no write at all, not even one the
// client would withhold, and records what it would send in `client.planned` for the count bin/ prints.
// So it never reads back a planned (`dry-run-<n>`) id: the planned new version counts as holding the
// approved version's text, as Apple's version POST copies it.
import { yellow, green } from "../util.mjs";
import { checkIapText } from "./local.mjs";
import { ASC_IAP_VERSION_ACTION, ASC_IAP_LOCKED, errorText, ok, localizations, readAscIap } from "./ascRead.mjs";

export { ASC_IAP_VERSION_ACTION, ASC_IAP_LOCKED, newestVersion, readAscIap, liveAscIapText } from "./ascRead.mjs";

const FIELDS = ["name", "description"];

/** A refusal before any write: every cause named, nothing sent (AC-5, E-1). `where` names the store. */
export class IapStoreRefusal extends Error {
  constructor(problems, where = "the App Store") {
    super(`vydanne iap: ${where} refused before any write:\n${problems.map((p) => `  - ${p}`).join("\n")}`);
    this.name = "IapStoreRefusal";
    this.problems = problems;
    this.where = where;
  }
}

/** A write the store refused partway: what was written and what is left (E-2). */
export class IapWriteError extends Error {
  constructor({ productId, locale, status, detail, written, left, where = "the App Store", headline }) {
    const list = (xs) => (xs.length ? xs.join(", ") : "none");
    super(
      `vydanne iap: ${headline ?? `${where} refused ${productId} ${locale}: ${status} ${detail}`}\n` +
      `  written: ${list(written)}\n  left: ${list(left)}\n` +
      "  Run it again once the cause is fixed: it writes only what is left.",
    );
    this.name = "IapWriteError";
    Object.assign(this, { productId, locale, status, detail, written, left, where });
  }
}

const show = (s) => (s == null ? "(none)" : JSON.stringify(s));

/** Per language, what differs between the local text and the live one: `{ changes, untouched }`. */
export function diffLanguages(local, live) {
  const changes = [];
  for (const [locale, t] of Object.entries(local)) {
    const l = live[locale];
    const fields = FIELDS.filter((f) => t[f] != null && (l?.[f] ?? null) !== t[f])
      .map((f) => ({ field: f, live: l?.[f] ?? null, text: t[f] }));
    if (fields.length) changes.push({ locale, id: l?.id ?? null, fields });
  }
  const untouched = Object.keys(live).filter((loc) => !(loc in local)).sort();
  return { changes, untouched };
}

/**
 * The plan for every product, and every refusal: `{ plans, problems }`. A plan is `{ productId, iapId,
 * action: "none" | "fill" | "new", version, changes, untouched, local }`.
 */
export function planAscIap(localProducts, store) {
  const problems = store.missing.map((pid) => `${pid}: no such in-app purchase in the App Store (create it in App Store Connect first)`);
  const plans = [];
  for (const pid of Object.keys(localProducts).sort()) {
    const p = store.products[pid];
    if (!p) continue;
    if (ASC_IAP_LOCKED.has(p.state)) {
      problems.push(`${pid}: the purchase is ${p.state}, and its text cannot change until review ends`);
      continue;
    }
    const v = p.version;
    const action = v ? ASC_IAP_VERSION_ACTION[v.state] : "new";
    if (action === "refuse" || !action) {
      problems.push(`${pid}: version ${v.version} is ${v.state}, ${action ? "and its text cannot change until review ends" : "a state vydanne does not know, so it writes nothing"}`);
      continue;
    }
    const { changes, untouched } = diffLanguages(localProducts[pid], p.live);
    plans.push({ productId: pid, iapId: p.id, action: changes.length ? action : "none", version: v, changes, untouched, local: localProducts[pid] });
  }
  return { plans, problems };
}

function printPlan(plan) {
  const v = plan.version;
  const where = !v ? "no version yet, so a new draft version" : plan.action === "fill" ? `draft version ${v.version}` : `version ${v.version} is ${v.state}, so a new draft version`;
  console.log(`IAP ${plan.productId} (App Store): ${plan.action === "none" ? green("nothing to change") : where}`);
  for (const c of plan.changes) {
    for (const f of c.fields) console.log(`  ${c.locale} ${f.field}: ${show(f.live)} -> ${show(f.text)}${c.id ? "" : " (new language)"}`);
  }
  for (const loc of plan.untouched) console.log(`  ${loc}: in the App Store with no local file, left alone`);
}

const localizationBody = (versionId, c) => ({
  data: {
    type: "inAppPurchaseLocalizations",
    attributes: { locale: c.locale, ...Object.fromEntries(c.fields.map((f) => [f.field, f.text])) },
    relationships: { version: { data: { type: "inAppPurchaseVersions", id: versionId } } },
  },
});
const patchBody = (c) => ({
  data: { type: "inAppPurchaseLocalizations", id: c.id, attributes: Object.fromEntries(c.fields.map((f) => [f.field, f.text])) },
});
const versionBody = (iapId) => ({
  data: { type: "inAppPurchaseVersions", relationships: { inAppPurchase: { data: { type: "inAppPurchases", id: iapId } } } },
});

/** The writer's own dry-run guard: what would be sent goes to `client.planned`, nothing is sent. */
function withhold(client, method, path, body) {
  const attributes = body?.data?.attributes || {};
  client.planned.push({ method, path, attributes });
  console.log(yellow(`      would ${method} ${path}${Object.keys(attributes).length ? ` — ${Object.keys(attributes).join(", ")}` : ""}`));
}

/**
 * `iap` on the App Store: read and check the local text (S-2), find every product, refuse before any write,
 * print the plan, and with a client that is not a dry run write it. Returns `{ ok, plans, written }`, where
 * `written` lists `productId locale` per language written. Throws `IapTextError` (local causes),
 * `IapStoreRefusal` (store causes, before any write) or `IapWriteError` (a write refused partway).
 *
 * `opts` is passed to `checkIapText` (`root`, `dir`).
 */
export async function runAscIap(config, client, opts = {}) {
  const local = checkIapText(config, { ...opts, stores: ["asc"] }).asc;
  for (const n of local.notes) console.log(yellow(n));
  const productIds = Object.keys(local.products).sort();
  if (!productIds.length) { console.log(yellow("no in-app purchase text for the App Store")); return { ok: true, plans: [], written: [] }; }

  const store = await readAscIap(client, config, productIds);
  const { plans, problems } = planAscIap(local.products, store);
  if (problems.length) throw new IapStoreRefusal(problems);
  for (const plan of plans) printPlan(plan);

  const apply = !client.dryRun;
  const written = [];
  for (const [i, plan] of plans.entries()) {
    if (plan.action === "none") continue;
    let versionId = plan.version?.id;
    let changes = plan.changes;
    // E-2: what is left is this product's unwritten languages and every later product's.
    const left = () => [
      ...changes.map((c) => `${plan.productId} ${c.locale}`).filter((x) => !written.includes(x)),
      ...plans.slice(i + 1).flatMap((p) => p.changes.map((c) => `${p.productId} ${c.locale}`)),
    ];

    if (plan.action === "new") {
      if (!apply) { withhold(client, "POST", "/v1/inAppPurchaseVersions", versionBody(plan.iapId)); versionId = null; }
      else {
        const res = await client.post("/v1/inAppPurchaseVersions", versionBody(plan.iapId));
        if (!ok(res)) throw new IapWriteError({ productId: plan.productId, locale: "(new version)", status: res.status, detail: errorText(res), written, left: left() });
        versionId = res.json.data.id;
        // Apple says the new version copies the current text [A5]; whether it does is U-1, so read it again.
        changes = diffLanguages(plan.local, await localizations(client, versionId)).changes;
      }
    }

    for (const c of changes) {
      // In a dry run a new version is only planned, so its copy of a language has no id yet.
      const id = !apply && plan.action === "new" ? `(the new version's ${c.locale})` : c.id;
      const [method, path, body] = c.id
        ? ["PATCH", `/v2/inAppPurchaseLocalizations/${id}`, patchBody({ ...c, id })]
        : ["POST", "/v2/inAppPurchaseLocalizations", localizationBody(versionId ?? "(the new version)", c)];
      if (!apply) { withhold(client, method, path, body); continue; }
      const res = await client.req(method, path, { body });
      if (!ok(res)) throw new IapWriteError({ productId: plan.productId, locale: c.locale, status: res.status, detail: errorText(res), written, left: left() });
      written.push(`${plan.productId} ${c.locale}`);
      console.log(green(`  wrote ${plan.productId} ${c.locale}: ${c.fields.map((f) => f.field).join(", ")}`));
    }

    if (plan.action === "new" && plan.version?.state === "APPROVED") {
      console.log(yellow(`  ${plan.productId}: the text on sale stays version ${plan.version.version}'s until a person submits the new version in App Store Connect${apply ? "" : " (once --apply makes it)"}`));
    }
  }
  if (!plans.some((p) => p.action !== "none")) console.log(green("App Store in-app purchase text matches the files: nothing to write"));
  return { ok: true, plans, written };
}
