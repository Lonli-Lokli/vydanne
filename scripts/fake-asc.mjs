// A fake App Store Connect for the tests, behind `fetch`: it answers the reads the commands make, accepts the writes a
// real run makes, and records every request — so a test can assert that a dry run sent nothing but GETs. The commands run
// through the REAL client (src/client.mjs), so the dry-run gate under test is the one that ships. Not a test file itself.
import crypto from 'node:crypto';
import fs from 'node:fs';
import { SNAPSHOT_CATALOG } from '../src/assetCatalog.mjs';
import { Client } from '../src/client.mjs';

export async function quietly(fn) {
  const { log, error } = console;
  const out = [];
  console.log = (...a) => out.push(a.join(' '));
  console.error = (...a) => out.push(a.join(' '));
  try {
    return { result: await fn(), out: out.join('\n') };
  } finally {
    console.log = log;
    console.error = error;
  }
}

export const KEY = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256', privateKeyEncoding: { type: 'pkcs8', format: 'pem' }, publicKeyEncoding: { type: 'spki', format: 'pem' } }).privateKey;

/** The store: one app, one version (or only a live one), two localizations, an Asset Library. */
export function store({ version = { id: 'v1', attributes: { versionString: '1.4', appStoreState: 'PREPARE_FOR_SUBMISSION', platform: 'IOS' } }, placements = [], library = [], refData = 'live' } = {}) {
  const calls = [];
  const state = { placements: [...placements], library: [...library], n: 0 };
  const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  const fetchImpl = async (url, init = {}) => {
    const method = init.method || 'GET';
    const u = new URL(url);
    const body = init.body && typeof init.body === 'string' ? JSON.parse(init.body) : null;
    calls.push({ method, path: u.pathname + u.search, body });
    const p = u.pathname;
    if (u.host === 'upload.example') return new Response('', { status: 200 });
    if (method === 'GET') {
      if (p === '/v1/apps') return json(200, { data: [{ id: 'app1', attributes: { name: 'Vinto', primaryLocale: 'en-GB' } }] });
      if (p === '/v1/appAssetLibraryRefData') return refData === 'live' ? json(200, { data: [{ id: '1', attributes: SNAPSHOT_CATALOG.attributes }] }) : json(500, {});
      if (p === '/v1/apps/app1/appStoreVersions') return json(200, { data: version ? [version] : [{ id: 'live', attributes: { versionString: '1.3', appStoreState: 'READY_FOR_SALE' } }] });
      if (p === '/v1/apps/app1/assetLibrary') return json(200, { data: { type: 'appAssetLibraries', id: 'lib1' } });
      if (p.endsWith('/appStoreVersionLocalizations')) return json(200, { data: [{ id: 'loc-en', attributes: { locale: 'en-GB' } }, { id: 'loc-de', attributes: { locale: 'de-DE' } }] });
      if (/^\/v1\/appAssetLibraries\/lib1\/(images|videos)$/.test(p)) {
        const kind = p.endsWith('images') ? 'image' : 'video';
        return json(200, { data: state.library.filter((a) => a.kind === kind).map((a) => ({ id: a.id, attributes: a })) });
      }
      const m = /^\/v1\/appStoreVersionLocalizations\/([^/]+)\/placements$/.exec(p);
      if (m) {
        const mine = state.placements.filter((x) => x.loc === m[1]);
        return json(200, {
          data: mine.map((x) => ({ id: x.id, attributes: { placementType: x.placementType, placementGroup: 'DEFAULT_PROFILE', state: x.state || 'PARENT_PREPARE_FOR_SUBMISSION' }, relationships: { image: { data: { type: 'appAssetLibraryImages', id: x.asset.id } } } })),
          included: mine.map((x) => ({ type: 'appAssetLibraryImages', id: x.asset.id, attributes: x.asset })),
        });
      }
      const a = /^\/v1\/appAssetLibrary(Images|Videos)\/([^/]+)$/.exec(p);
      if (a) return json(200, { data: { id: a[2], attributes: { state: 'PREPARE_FOR_SUBMISSION' } } });
      return json(404, { errors: [{ detail: `no route ${p}` }] });
    }
    if (method === 'POST' && /^\/v1\/appAssetLibrary(Images|Videos)$/.test(p)) {
      const id = `asset-${++state.n}`;
      return json(201, { data: { id, type: body.data.type, attributes: { ...body.data.attributes, state: 'AWAITING_UPLOAD', uploadOperations: [{ method: 'PUT', url: `https://upload.example/${id}`, offset: 0, length: body.data.attributes.fileSize, requestHeaders: [] }] } } });
    }
    if (method === 'PATCH' && /^\/v1\/appAssetLibrary(Images|Videos)\//.test(p)) return json(200, { data: { id: body.data.id, attributes: { state: 'UPLOAD_COMPLETE' } } });
    if (method === 'POST' && p === '/v1/appAssetLibraryPlacements') return json(201, { data: { id: `placement-${++state.n}`, attributes: body.data.attributes } });
    if (method === 'DELETE' && p.startsWith('/v1/appAssetLibraryPlacements/')) return new Response(null, { status: 204 });
    return json(400, { errors: [{ detail: `unexpected ${method} ${p}` }] });
  };
  return { calls, fetchImpl };
}

/** Run with this store behind `fetch` and these environment toggles, restoring both after. */
export async function withStore(s, fn, env = {}) {
  const realFetch = globalThis.fetch;
  const keys = ['VYDANNE_REPLACE', 'VYDANNE_SKIP_METADATA', 'VYDANNE_SKIP_SCREENSHOTS', ...Object.keys(env)];
  const saved = Object.fromEntries(keys.map((k) => [k, process.env[k]]));
  for (const k of keys) delete process.env[k];
  Object.assign(process.env, env);
  globalThis.fetch = s.fetchImpl;
  try {
    return await fn();
  } finally {
    globalThis.fetch = realFetch;
    for (const [k, v] of Object.entries(saved)) (v === undefined ? delete process.env[k] : (process.env[k] = v));
  }
}

export const client = (dryRun) => new Client({ keyId: 'K', issuerId: 'I', keyContent: KEY, dryRun });

/** The store with the extra records `preflight` and `fill` read: app info, review contact, screenshot sets. */
export function preflightStore({ placements = [], sets = [] } = {}) {
  const base = store({ placements });
  const inner = base.fetchImpl;
  const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  base.fetchImpl = async (url, init = {}) => {
    if ((init.method || 'GET') !== 'GET') return inner(url, init); // every write is recorded by the base store
    const u = new URL(url);
    const p = u.pathname;
    if (p === '/v1/apps') return json(200, { data: [{ id: 'app1', attributes: { name: 'Vinto', primaryLocale: 'en-GB', contentRightsDeclaration: 'DOES_NOT_USE_THIRD_PARTY_CONTENT' } }] });
    if (p === '/v1/apps/app1/appInfos') return json(200, { data: [{ id: 'info1', attributes: { state: 'PREPARE_FOR_SUBMISSION', appStoreAgeRating: 'FOUR_PLUS' } }] });
    if (p === '/v1/appInfos/info1/primaryCategory') return json(200, { data: { id: 'GAMES' } });
    if (p === '/v1/appInfos/info1/appInfoLocalizations') return json(200, { data: [{ id: 'il1', attributes: { locale: 'en-GB' } }] });
    if (p === '/v1/appInfoLocalizations/il1') return json(200, { data: { attributes: { name: 'Vinto', subtitle: 'Cards' } } });
    if (p === '/v1/appStoreVersions/v1/appStoreReviewDetail') return json(200, { data: { attributes: { contactFirstName: 'a', contactLastName: 'b', contactPhone: '1', contactEmail: 'e' } } });
    if (p === '/v1/apps/app1/appStoreVersions') return json(200, { data: [{ id: 'v1', attributes: { versionString: '1.4', appStoreState: 'PREPARE_FOR_SUBMISSION', copyright: '2026' } }] });
    if (/^\/v1\/appStoreVersionLocalizations\/loc-(en|de)$/.test(p)) return json(200, { data: { attributes: { description: 'd', keywords: 'k', promotionalText: 'p' } } });
    if (/\/appScreenshotSets$/.test(p)) return json(200, { data: sets.map((s, i) => ({ id: `set${i}`, attributes: { screenshotDisplayType: s.type }, relationships: { appScreenshots: { data: s.files.map((f, j) => ({ id: `${i}-${j}` })) } } })), included: sets.flatMap((s, i) => s.files.map((f, j) => ({ type: 'appScreenshots', id: `${i}-${j}`, attributes: { fileName: f, sourceFileChecksum: null } }))) });
    return inner(url, init);
  };
  return base;
}

// ── in-app purchases (kirunak vydanne/iap-text S-3) ──────────────────────────────────────────────────

const iapFixture = (name) => JSON.parse(fs.readFileSync(new URL(`./fixtures/asc-iap/${name}.json`, import.meta.url), 'utf8'));

/**
 * A fake App Store Connect holding in-app purchases, starting from S-1's recording of KatyaFM's purchase
 * (`fixtures/asc-iap/`, copied from kirunak/tasks/iap-text/research/recorded): the app `APP-1`, the purchase
 * `IAP-1` (APPROVED), its version `VER-1` (version 1, APPROVED) and one language, `LOC-1` (en-GB). While
 * a record is as recorded, its read answers with the recorded body itself.
 *
 * The recording has no write answers, no draft and nothing in review, so those are built by hand from the
 * schemas in research/stores.md: a version POST answers 201 with a PREPARE_FOR_SUBMISSION version that
 * copies the newest version's languages (Apple's description [A5]); a language POST or PATCH on a version
 * that is not a draft answers 409. `setup(state)` changes the store before the run (`state.products[pid]
 * = { id, attributes, versions: [{ id, version, state, locs: [{ id, locale, name, description }] }] }`);
 * `fail(call)` returning `{ status, code, detail }` refuses that write before it takes effect.
 */
export function iapStore({ setup, fail } = {}) {
  const calls = [];
  const app = iapFixture('asc-app');
  const byProduct = iapFixture('asc-iaps-by-product');
  const missing = iapFixture('asc-iaps-missing-product');
  const ver1Locs = iapFixture('asc-version-VER-1-localizations');
  const rec = byProduct.body.data[0];
  const state = {
    n: 1,
    products: {
      [rec.attributes.productId]: {
        id: rec.id,
        attributes: { ...rec.attributes },
        versions: byProduct.body.included.map((v) => ({
          id: v.id, version: v.attributes.version, state: v.attributes.state,
          locs: v.id === 'VER-1' ? ver1Locs.body.data.map((l) => ({ id: l.id, ...l.attributes })) : [],
        })),
      },
    },
  };
  const recorded = { product: JSON.stringify(state.products[rec.attributes.productId]) };
  setup?.(state);
  const pristine = (pid) => JSON.stringify(state.products[pid]) === recorded.product;
  const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  const refuse = (status, code, detail) => json(status, { errors: [{ id: 'x', status: String(status), code, title: code, detail }] });
  const allVersions = () => Object.values(state.products).flatMap((p) => p.versions.map((v) => ({ p, v })));
  const findLoc = (id) => allVersions().flatMap(({ v }) => v.locs.map((l) => ({ v, l }))).find((x) => x.l.id === id);
  const locJson = (l) => ({ type: 'inAppPurchaseLocalizations', id: l.id, attributes: { name: l.name, locale: l.locale, description: l.description } });

  const fetchImpl = async (url, init = {}) => {
    const method = init.method || 'GET';
    const u = new URL(url);
    const body = init.body && typeof init.body === 'string' ? JSON.parse(init.body) : null;
    const call = { method, path: u.pathname + u.search, body };
    calls.push(call);
    const p = u.pathname;
    if (method === 'GET') {
      if (p === '/v1/apps') return json(200, app.body);
      if (p === '/v1/apps/APP-1/inAppPurchasesV2') {
        const pid = u.searchParams.get('filter[productId]');
        const prod = state.products[pid];
        if (!prod) return json(200, missing.body);
        if (pristine(pid)) return json(200, byProduct.body);
        return json(200, {
          data: [{ type: 'inAppPurchases', id: prod.id, attributes: prod.attributes, relationships: { versions: { data: prod.versions.map((v) => ({ type: 'inAppPurchaseVersions', id: v.id })) } } }],
          included: prod.versions.map((v) => ({ type: 'inAppPurchaseVersions', id: v.id, attributes: { version: v.version, state: v.state } })),
        });
      }
      const m = /^\/v1\/inAppPurchaseVersions\/([^/]+)\/localizations$/.exec(p);
      if (m) {
        const hit = allVersions().find(({ v }) => v.id === m[1]);
        if (!hit) return refuse(404, 'NOT_FOUND', `no version ${m[1]}`);
        if (m[1] === 'VER-1' && pristine(rec.attributes.productId)) return json(200, ver1Locs.body);
        return json(200, { data: hit.v.locs.map(locJson) });
      }
      return refuse(404, 'NOT_FOUND', `no route ${p}`);
    }
    const f = fail?.(call);
    if (f) return refuse(f.status, f.code, f.detail);
    if (method === 'POST' && p === '/v1/inAppPurchaseVersions') {
      const prod = Object.values(state.products).find((x) => x.id === body.data.relationships.inAppPurchase.data.id);
      if (!prod) return refuse(404, 'NOT_FOUND', 'no such purchase');
      const live = prod.versions.filter((v) => v.state !== 'REPLACED_WITH_NEW_VERSION').sort((a, b) => b.version - a.version)[0];
      if (live?.state === 'PREPARE_FOR_SUBMISSION') return refuse(409, 'STATE_ERROR', 'a draft version exists already');
      const v = { id: `VER-${++state.n}`, version: (live?.version || 0) + 1, state: 'PREPARE_FOR_SUBMISSION', locs: (live?.locs || []).map((l) => ({ ...l, id: `LOC-${++state.n}` })) };
      prod.versions.push(v);
      return json(201, { data: { type: 'inAppPurchaseVersions', id: v.id, attributes: { version: v.version, state: v.state } } });
    }
    if (method === 'POST' && p === '/v2/inAppPurchaseLocalizations') {
      const hit = allVersions().find(({ v }) => v.id === body.data.relationships.version.data.id);
      if (!hit) return refuse(404, 'NOT_FOUND', 'no such version');
      if (hit.v.state !== 'PREPARE_FOR_SUBMISSION') return refuse(409, 'STATE_ERROR', `version is ${hit.v.state}`);
      const a = body.data.attributes;
      if (hit.v.locs.some((l) => l.locale === a.locale)) return refuse(409, 'ENTITY_ERROR.DUPLICATE', `${a.locale} exists`);
      const l = { id: `LOC-${++state.n}`, locale: a.locale, name: a.name, description: a.description ?? null };
      hit.v.locs.push(l);
      return json(201, { data: locJson(l) });
    }
    const pm = /^\/v2\/inAppPurchaseLocalizations\/([^/]+)$/.exec(p);
    if (method === 'PATCH' && pm) {
      const hit = findLoc(pm[1]);
      if (!hit) return refuse(404, 'NOT_FOUND', `no localization ${pm[1]}`);
      if (hit.v.state !== 'PREPARE_FOR_SUBMISSION') return refuse(409, 'STATE_ERROR', `version is ${hit.v.state}`);
      Object.assign(hit.l, body.data.attributes);
      return json(200, { data: locJson(hit.l) });
    }
    return refuse(400, 'UNEXPECTED', `unexpected ${method} ${p}`);
  };
  return { calls, fetchImpl, state };
}
