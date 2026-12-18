// `diff` for in-app purchase text (kirunak vydanne/iap-text AC-7): the app's files against each store, per
// product, language and field. It reads the files the way `iap` does and compares them the way `iap`'s plan
// does (`diffLanguages`), so the two commands cannot disagree about what is out of step. Only GETs.
import { yellow, red, green } from "../util.mjs";
import { readIapText, STORE_NAMES } from "./local.mjs";
import { diffLanguages, liveAscIapText } from "./asc.mjs";
import { livePlayIapText } from "./play.mjs";

const show = (s) => (s == null ? "(none)" : JSON.stringify(s));

/**
 * Local text `{ [productId]: { [code]: { name, description } } }` against a store's live read (`liveAscIapText`
 * or `livePlayIapText`): `{ rows, untouched }`. A row is `{ productId, kind, locale?, field?, live?, text? }` with
 * `kind` one of `differs`, `new-language`, `missing` (no such product) or `unreadable`; `untouched` lists
 * `productId code` for a store language with no local file, which `iap` leaves alone and so is never counted.
 */
export function compareIapText(local, live) {
  const rows = [];
  const untouched = [];
  for (const pid of Object.keys(local).sort()) {
    if (live.missing?.includes(pid)) { rows.push({ productId: pid, kind: "missing" }); continue; }
    if (live.unreadable?.[pid]) { rows.push({ productId: pid, kind: "unreadable", text: live.unreadable[pid] }); continue; }
    const store = live.products?.[pid] || {};
    const { changes, untouched: left } = diffLanguages(local[pid], store);
    for (const c of changes) {
      const kind = store[c.locale] ? "differs" : "new-language";
      for (const f of c.fields) rows.push({ productId: pid, kind, locale: c.locale, field: f.field, live: f.live, text: f.text });
    }
    untouched.push(...left.map((code) => `${pid} ${code}`));
  }
  return { rows, untouched };
}

/**
 * Prints one store's purchase-text differences and returns how many there are. `store` is `"asc"` or
 * `"google"`; `opts` goes to `readIapText` (`root`, `dir`). An app with no purchase text prints nothing.
 */
export async function iapDiff(store, config, client, opts = {}) {
  const res = readIapText(config, { ...opts, stores: [store] });
  const where = STORE_NAMES[store];
  const local = res[store].products;
  const productIds = Object.keys(local).sort();
  const problems = [...new Set(res.problems)];
  if (!productIds.length && !problems.length) return 0;

  console.log(`in-app purchases (${where})`);
  for (const p of problems) console.log(`  ${yellow("iap")} invalid locally: ${p}  (\`iap\` refuses it)`);
  if (!productIds.length) return problems.length;

  const live = store === "asc"
    ? await liveAscIapText(client, config, productIds)
    : await livePlayIapText(client, config, productIds);
  for (const [pid, v] of Object.entries(live.versions || {})) {
    console.log(`  ${pid}: compared with ${v ? `version ${v.version} (${v.state})` : "no version"}`);
  }
  const { rows, untouched } = compareIapText(local, live);
  for (const r of rows) {
    if (r.kind === "missing") console.log(`  ${pid(r)}: ${red(`no such product on ${where}`)}  (create it in the store's console first)`);
    else if (r.kind === "unreadable") console.log(`  ${pid(r)}: ${red(`${where} would not read it`)}: ${r.text}`);
    else console.log(`  ${pid(r)} ${r.locale} ${r.field} ${r.kind === "differs" ? red("differs") : yellow("local-only")}: ${show(r.live)} -> ${show(r.text)}`);
  }
  for (const u of untouched) console.log(`  ${u}: on ${where} with no local file, left alone`);
  if (!rows.length && !problems.length) console.log(green(`  in sync — ${productIds.length} product(s)`));
  return rows.length + problems.length;
}

const pid = (r) => `IAP ${r.productId}`;
