// The App Store side of `iap` (kirunak vydanne/iap-text S-3), one test per line of the task it covers:
// AC-1, AC-2, AC-3, AC-5, E-1, E-2, E-6, E-7, and the live-text read S-5's `diff` takes. It runs through the
// REAL client (src/client.mjs) against `iapStore`, which starts from S-1's recording of KatyaFM's purchase;
// the write answers, drafts and review states are built by hand from research/stores.md (see fake-asc.mjs).
//   node --test scripts/iap-asc.test.mjs        (or: npm run check:iap-asc)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { iapStore, withStore, quietly, client } from './fake-asc.mjs';
import { runAscIap, liveAscIapText, IapStoreRefusal, IapWriteError } from '../src/iap/asc.mjs';
import { IapTextError } from '../src/iap/local.mjs';

const PID = 'app.kupalinka.katyafm.full';
const LIVE = { name: 'The full version', description: 'Every class at any length, paid once.' };
const DE = { name: 'Die Vollversion', description: 'Jede Stunde in jeder Länge, einmal bezahlt.' };
const FR = { name: 'La version complète', description: 'Chaque séance, toute durée, payée une fois.' };
const config = { bundleId: 'app.kupalinka.katyafm', primaryLocale: 'en-GB' };

/** An app folder whose purchase files are `{ [productId]: { [folder]: { name, description } } }`. */
function app(products) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'vydanne-iap-asc-'));
  for (const [pid, langs] of Object.entries(products)) {
    for (const [lang, t] of Object.entries(langs)) {
      const dir = path.join(root, 'fastlane/iap', pid, lang);
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'display_name.txt'), `${t.name}\n`);
      fs.writeFileSync(path.join(dir, 'description.txt'), `${t.description}\n`);
    }
  }
  return root;
}

const run = (s, root, { apply = false } = {}) => {
  const c = client(!apply);
  return withStore(s, () => quietly(async () => {
    try { return await runAscIap(config, c, { root }); } catch (e) { return e; }
  })).then(({ result, out }) => ({ result, out, c }));
};
const writes = (s) => s.calls.filter((x) => x.method !== 'GET');
const locs = (s, versionId) => Object.values(s.state.products).flatMap((p) => p.versions).find((v) => v.id === versionId)?.locs || [];

test('AC-1: a dry run lists each product, language and field, live text beside new, and sends only reads', async () => {
  const root = app({ [PID]: { 'en-GB': { ...LIVE, description: 'Every class, any length, paid once.' }, de: DE } });
  const s = iapStore();
  const { result, out, c } = await run(s, root);
  assert.equal(result.ok, true, out);
  assert.deepEqual(writes(s), [], 'nothing but reads left the process');
  assert.match(out, /IAP app\.kupalinka\.katyafm\.full \(App Store\): version 1 is APPROVED, so a new draft version/);
  assert.match(out, /en-GB description: "Every class at any length, paid once\." -> "Every class, any length, paid once\."/);
  assert.match(out, /de-DE name: \(none\) -> "Die Vollversion" \(new language\)/);
  assert.match(out, /de-DE description: \(none\) -> "Jede Stunde/);
  assert.doesNotMatch(out, /en-GB name:/, 'an equal field is not listed');
  assert.deepEqual(c.planned.map((p) => `${p.method} ${p.path}`), [
    'POST /v1/inAppPurchaseVersions',
    'POST /v2/inAppPurchaseLocalizations',
    "PATCH /v2/inAppPurchaseLocalizations/(the new version's en-GB)",
  ]);
  assert.deepEqual(c.planned[2].attributes, { description: 'Every class, any length, paid once.' }, 'only the field that differs');
});

test('AC-2: --apply writes every language, and a second run writes nothing', async () => {
  const root = app({ [PID]: { 'en-GB': LIVE, de: DE, fr: FR } });
  const s = iapStore();
  const first = await run(s, root, { apply: true });
  assert.equal(first.result.ok, true, first.out);
  assert.deepEqual(first.result.written, [`${PID} de-DE`, `${PID} fr-FR`]);
  const draft = s.state.products[PID].versions.find((v) => v.state === 'PREPARE_FOR_SUBMISSION');
  assert.deepEqual(locs(s, draft.id).map((l) => [l.locale, l.name, l.description]).sort(), [
    ['de-DE', DE.name, DE.description], ['en-GB', LIVE.name, LIVE.description], ['fr-FR', FR.name, FR.description],
  ]);

  const before = s.calls.length;
  const second = await run(s, root, { apply: true });
  assert.equal(second.result.ok, true, second.out);
  assert.deepEqual(s.calls.slice(before).filter((x) => x.method !== 'GET'), [], 'the second run sent no write');
  assert.deepEqual(second.result.written, []);
  assert.match(second.out, /nothing to write/);
});

test('AC-2: a run whose text matches the store makes no version', async () => {
  const s = iapStore();
  const { result, out } = await run(s, app({ [PID]: { 'en-GB': LIVE } }), { apply: true });
  assert.equal(result.ok, true, out);
  assert.deepEqual(writes(s), []);
  assert.equal(s.state.products[PID].versions.length, 1);
  assert.match(out, /IAP app\.kupalinka\.katyafm\.full \(App Store\): [^\n]*nothing to change/);
});

test('AC-3: an approved purchase gets its text in a new draft version, and the run says the old text stays on sale', async () => {
  const s = iapStore();
  const { result, out } = await run(s, app({ [PID]: { 'en-GB': { ...LIVE, description: 'Every class, any length, paid once.' } } }), { apply: true });
  assert.equal(result.ok, true, out);
  const w = writes(s);
  assert.deepEqual(w.map((x) => `${x.method} ${x.path}`), ['POST /v1/inAppPurchaseVersions', 'PATCH /v2/inAppPurchaseLocalizations/LOC-3']);
  assert.deepEqual(w[0].body.data.relationships.inAppPurchase.data, { type: 'inAppPurchases', id: 'IAP-1' });
  assert.ok(s.calls.some((x) => x.method === 'GET' && x.path.startsWith('/v1/inAppPurchaseVersions/VER-2/localizations')), 'the new version is read again (U-1)');
  assert.deepEqual(locs(s, 'VER-1')[0], { id: 'LOC-1', locale: 'en-GB', ...LIVE }, 'the approved version is untouched');
  assert.equal(locs(s, 'VER-2')[0].description, 'Every class, any length, paid once.');
  assert.match(out, /the text on sale stays version 1's until a person submits the new version in App Store Connect/);
});

test('AC-3: a draft version is filled, and no second version is made', async () => {
  const s = iapStore({ setup: (st) => { st.products[PID].versions[0].state = 'PREPARE_FOR_SUBMISSION'; } });
  const { result, out } = await run(s, app({ [PID]: { 'en-GB': LIVE, de: DE } }), { apply: true });
  assert.equal(result.ok, true, out);
  assert.deepEqual(writes(s).map((x) => `${x.method} ${x.path}`), ['POST /v2/inAppPurchaseLocalizations']);
  assert.equal(writes(s)[0].body.data.relationships.version.data.id, 'VER-1');
  assert.doesNotMatch(out, /stays on sale|text on sale/);
});

test('AC-5: a product not in the store refuses before any write, naming it (the recorded empty answer)', async () => {
  const s = iapStore();
  const root = app({ [PID]: { 'en-GB': LIVE, de: DE }, 'app.kupalinka.no-such-product': { 'en-GB': LIVE } });
  const { result } = await run(s, root, { apply: true });
  assert.ok(result instanceof IapStoreRefusal, String(result));
  assert.deepEqual(result.problems, ['app.kupalinka.no-such-product: no such in-app purchase in the App Store (create it in App Store Connect first)']);
  assert.deepEqual(writes(s), []);
});

test('AC-5: text outside the limit refuses before any store call', async () => {
  const s = iapStore();
  const { result } = await run(s, app({ [PID]: { 'en-GB': { ...LIVE, name: 'A name far longer than thirty characters' } } }), { apply: true });
  assert.ok(result instanceof IapTextError, String(result));
  assert.deepEqual(s.calls, [], 'the store was never called');
});

test('E-1: a purchase in review refuses the whole run, naming it, before any write', async () => {
  const OTHER = 'app.kupalinka.katyafm.tip';
  const s = iapStore({
    setup: (st) => {
      st.products[OTHER] = { id: 'IAP-2', attributes: { productId: OTHER, state: 'APPROVED' }, versions: [{ id: 'VER-9', version: 2, state: 'IN_REVIEW', locs: [] }] };
      st.products['app.kupalinka.katyafm.gift'] = { id: 'IAP-3', attributes: { productId: 'app.kupalinka.katyafm.gift', state: 'WAITING_FOR_REVIEW' }, versions: [] };
    },
  });
  const root = app({ [PID]: { 'en-GB': LIVE, de: DE }, [OTHER]: { 'en-GB': LIVE }, 'app.kupalinka.katyafm.gift': { 'en-GB': LIVE } });
  const { result } = await run(s, root, { apply: true });
  assert.ok(result instanceof IapStoreRefusal, String(result));
  assert.deepEqual(result.problems, [
    'app.kupalinka.katyafm.gift: the purchase is WAITING_FOR_REVIEW, and its text cannot change until review ends',
    'app.kupalinka.katyafm.tip: version 2 is IN_REVIEW, and its text cannot change until review ends',
  ]);
  assert.deepEqual(writes(s), [], 'KatyaFM\'s own change was not written either');
});

test('E-2: a write that fails halfway names the languages written, and a second run writes only the rest', async () => {
  const root = app({ [PID]: { 'en-GB': LIVE, de: DE, fr: FR } });
  let failing = true;
  const s = iapStore({ fail: (call) => (failing && call.body?.data?.attributes?.locale === 'fr-FR' ? { status: 409, code: 'ENTITY_ERROR.ATTRIBUTE.INVALID', detail: 'refused for the test' } : null) });
  const first = await run(s, root, { apply: true });
  assert.ok(first.result instanceof IapWriteError, String(first.result));
  assert.deepEqual(first.result.written, [`${PID} de-DE`]);
  assert.deepEqual(first.result.left, [`${PID} fr-FR`]);
  assert.match(first.result.message, /written: app\.kupalinka\.katyafm\.full de-DE\n {2}left: app\.kupalinka\.katyafm\.full fr-FR/);
  assert.match(first.result.message, /409 ENTITY_ERROR\.ATTRIBUTE\.INVALID: refused for the test/);

  failing = false;
  const before = s.calls.length;
  const second = await run(s, root, { apply: true });
  assert.equal(second.result.ok, true, second.out);
  const w = s.calls.slice(before).filter((x) => x.method !== 'GET');
  assert.deepEqual(w.map((x) => `${x.method} ${x.path} ${x.body.data.attributes.locale}`), ['POST /v2/inAppPurchaseLocalizations fr-FR'], 'only the rest, in the first run\'s draft');
  assert.equal(s.state.products[PID].versions.length, 2, 'no second new version');
});

test('E-6: Belarusian is skipped on the App Store with a line saying so', async () => {
  const s = iapStore();
  const { result, out } = await run(s, app({ [PID]: { 'en-GB': LIVE, be: { name: 'Поўная версія', description: 'Кожны занятак любой даўжыні.' } } }), { apply: true });
  assert.equal(result.ok, true, out);
  assert.match(out, /be \(Belarusian\): the App Store has no such language, so it is skipped there; it goes to Google Play/);
  assert.deepEqual(writes(s), [], 'nothing else differs, so nothing is written');
});

test('E-7: a language in the store with no local file is left alone, never deleted', async () => {
  const s = iapStore({ setup: (st) => { st.products[PID].versions[0].locs.push({ id: 'LOC-AU', locale: 'en-AU', name: 'Full', description: 'Kept as it is.' }); } });
  const { result, out } = await run(s, app({ [PID]: { 'en-GB': { ...LIVE, name: 'Full version' } } }), { apply: true });
  assert.equal(result.ok, true, out);
  assert.match(out, /en-AU: in the App Store with no local file, left alone/);
  const w = writes(s);
  assert.ok(w.every((x) => x.method !== 'DELETE'));
  assert.ok(w.every((x) => !JSON.stringify(x.body).includes('en-AU')), 'en-AU is never sent');
  const draft = locs(s, 'VER-2');
  assert.deepEqual(draft.find((l) => l.locale === 'en-AU'), { id: draft.find((l) => l.locale === 'en-AU').id, locale: 'en-AU', name: 'Full', description: 'Kept as it is.' });
  assert.equal(draft.find((l) => l.locale === 'en-GB').name, 'Full version');
});

test('the live text per product, language and field, for diff (S-5), read with GETs only', async () => {
  const s = iapStore();
  const c = client(true);
  const live = await withStore(s, () => liveAscIapText(c, config, [PID, 'app.kupalinka.no-such-product']));
  assert.deepEqual(live, {
    products: { [PID]: { 'en-GB': LIVE } },
    versions: { [PID]: { version: 1, state: 'APPROVED' } },
    missing: ['app.kupalinka.no-such-product'],
  });
  assert.deepEqual(writes(s), []);
});

test('E-2: a failure names the later products\' languages as left too', async () => {
  const TIP = 'app.kupalinka.katyafm.tip';
  const s = iapStore({
    setup: (st) => { st.products[TIP] = { id: 'IAP-2', attributes: { productId: TIP, state: 'APPROVED' }, versions: [{ id: 'VER-7', version: 1, state: 'PREPARE_FOR_SUBMISSION', locs: [] }] }; },
    fail: (call) => (call.body?.data?.attributes?.locale === 'de-DE' ? { status: 422, code: 'ENTITY_ERROR', detail: 'refused for the test' } : null),
  });
  const { result } = await run(s, app({ [PID]: { 'en-GB': LIVE, de: DE }, [TIP]: { 'en-GB': LIVE } }), { apply: true });
  assert.ok(result instanceof IapWriteError, String(result));
  assert.deepEqual(result.written, []);
  assert.deepEqual(result.left, [`${PID} de-DE`, `${TIP} en-GB`]);
});
