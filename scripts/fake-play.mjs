// A fake Google Play holding one-time products (monetization.onetimeproducts), for the tests of the Play side of
// `iap` (kirunak vydanne/iap-text S-4). It sits behind `fetch`, so the writer runs through the REAL PlayClient
// (src/play/client.mjs), and it records every request, so a test can assert that a dry run sent nothing but GETs.
// Not a test file itself.
//
// It starts from S-1's recording of KatyaFM's product (`fixtures/play-iap/`, copied from
// kirunak/tasks/iap-text/research/recorded, the same JSON on one line): `app.kupalinka.katyafm.full`, one listing (en-GB), one purchase
// option `buy` with 174 regional prices, `regionsVersion.version` 2026/01. While a product is as recorded, its GET
// answers with the recorded body itself; an unknown product answers the recorded 404, and the old `inappproducts`
// path the recorded 403.
//
// No PATCH answer was recorded, so the PATCH is built by hand from research/stores.md, "Google Play":
// - the path is lowercase `onetimeproducts` (the camel-case one gives Google's HTML 404, [G5]);
// - `updateMask` and `regionsVersion.version` are required, and only the masked fields change (protobuf's
//   FieldMask rule, [G3]); a body without `purchaseOptions` is accepted (U-7 is open: this is the hope the
//   writer's no-price body rests on);
// - `listingsPatch` picks how a patch of `listings` lands, since that is open (U-6): `"replace"` takes the list
//   sent, `"append"` adds it to the live one, and a duplicate language code is refused with 400, as Google's
//   resource forbids duplicates [G1];
// - `allowMissing` on an unknown product would create it; the fake refuses that, since the writer must never send it.
// `setup(state)` changes the store before the run (`state.products[pid]` is a OneTimeProduct); `fail(call)`
// returning `{ status, message }` refuses that write before it takes effect; `afterPatch(product)` lets a test
// change what the store holds once a PATCH has landed (a store that drops or rewrites text).
import fs from 'node:fs';
import { PlayClient } from '../src/play/client.mjs';

const fixture = (name) => JSON.parse(fs.readFileSync(new URL(`./fixtures/play-iap/${name}.json`, import.meta.url), 'utf8'));

export const PACKAGE = 'app.kupalinka.katyafm';
export const playClient = (dryRun) => new PlayClient('test-token', PACKAGE, dryRun);

export function playStore({ setup, fail, afterPatch, listingsPatch = 'replace' } = {}) {
  const calls = [];
  const product = fixture('play-onetimeproduct');
  const missing = fixture('play-onetimeproduct-missing');
  const legacy = fixture('play-inappproduct-legacy');
  const recordedPid = product.body.productId;
  const state = { products: { [recordedPid]: structuredClone(product.body) }, refuseRead: {} };
  const recorded = JSON.stringify(product.body);
  setup?.(state);

  const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  const error = (status, message, code = status === 404 ? 'NOT_FOUND' : 'INVALID_ARGUMENT') => json(status, { error: { code: status, message, status: code } });
  const html404 = () => new Response('<!DOCTYPE html><html><body>Error 404 (Not Found)</body></html>', { status: 404, headers: { 'content-type': 'text/html' } });
  const prefix = `/androidpublisher/v3/applications/${PACKAGE}`;

  const fetchImpl = async (url, init = {}) => {
    const method = init.method || 'GET';
    const u = new URL(url);
    const body = init.body && typeof init.body === 'string' ? JSON.parse(init.body) : null;
    const call = { method, path: u.pathname + u.search, pathname: u.pathname, query: Object.fromEntries(u.searchParams), body, rawBody: init.body ?? null };
    calls.push(call);
    if (!u.pathname.startsWith(prefix)) return html404();
    const p = u.pathname.slice(prefix.length);

    if (method === 'GET') {
      const g = /^\/oneTimeProducts\/([^/]+)$/.exec(p);
      if (g) {
        const pid = decodeURIComponent(g[1]);
        if (state.refuseRead[pid]) return error(state.refuseRead[pid].status, state.refuseRead[pid].message, 'PERMISSION_DENIED');
        const prod = state.products[pid];
        if (!prod) return json(404, { error: { ...missing.body.error, message: `One-time product not found for package name '${PACKAGE}' and product ID '${pid}'` } });
        if (pid === recordedPid && JSON.stringify(prod) === recorded) return json(200, product.body);
        return json(200, prod);
      }
      if (/^\/inappproducts\//.test(p)) return json(legacy.status, legacy.body);
      return html404();
    }

    const m = /^\/onetimeproducts\/([^/]+)$/.exec(p);
    if (method === 'PATCH' && m) {
      const pid = decodeURIComponent(m[1]);
      const f = fail?.(call);
      if (f) return error(f.status, f.message, f.code || (f.status >= 500 ? 'INTERNAL' : 'INVALID_ARGUMENT'));
      if (!call.query.updateMask) return error(400, 'updateMask is required');
      if (!call.query['regionsVersion.version']) return error(400, 'regionsVersion.version is required');
      const prod = state.products[pid];
      if (!prod) return call.query.allowMissing === 'true' ? error(400, 'the fake refuses to create a product') : error(404, `One-time product not found for package name '${PACKAGE}' and product ID '${pid}'`);
      if (body?.productId !== pid || body?.packageName !== PACKAGE) return error(400, 'packageName and productId must match the path');
      for (const field of call.query.updateMask.split(',')) {
        if (field === 'listings') {
          const next = listingsPatch === 'append' ? [...prod.listings, ...body.listings] : body.listings;
          const codes = next.map((l) => l.languageCode);
          if (new Set(codes).size !== codes.length) return error(400, 'Listings must not have duplicate entries with the same language_code');
          prod.listings = structuredClone(next);
        } else {
          return error(400, `the fake has no rule for updateMask ${field}`);
        }
      }
      afterPatch?.(prod);
      return json(200, prod);
    }
    return html404();
  };
  return { calls, fetchImpl, state };
}

/** Runs `fn` with `fetch` answered by the fake store `s`. */
export async function withPlayStore(s, fn) {
  const realFetch = globalThis.fetch;
  globalThis.fetch = s.fetchImpl;
  try {
    return await fn();
  } finally {
    globalThis.fetch = realFetch;
  }
}
