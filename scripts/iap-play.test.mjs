// The Google Play side of `iap` (kirunak vydanne/iap-text S-4), one test per line of the task it covers: AC-1,
// AC-4 (a second run, and a request body with no price), AC-5, E-2, E-7 (a language the files lack survives the
// patch, whether Google replaces or appends the list, U-6), D-6 (live at once), and the per-field read S-5's
// `diff` takes. It runs through the REAL PlayClient (src/play/client.mjs) against `playStore`, which starts from
// S-1's recording of KatyaFM's product; the PATCH answers are built by hand from research/stores.md (fake-play.mjs).
//   node --test scripts/iap-play.test.mjs        (or: npm run check:iap-play)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { quietly } from './fake-asc.mjs';
import { playStore, withPlayStore, playClient } from './fake-play.mjs';
import { runPlayIap, livePlayIapText } from '../src/iap/play.mjs';
import { IapStoreRefusal, IapWriteError } from '../src/iap/asc.mjs';
import { IapTextError } from '../src/iap/local.mjs';

const PID = 'app.kupalinka.katyafm.full';
const EXTRA = 'app.kupalinka.katyafm.extra';
const LIVE = { name: 'The full version', description: 'Every class at any length, paid once.' };
const DE = { name: 'Die Vollversion', description: 'Jede Stunde in jeder Länge, einmal bezahlt.' };
const FR = { name: 'La version complète', description: 'Chaque séance, toute durée, payée une fois.' };
const ES = { title: 'La versión completa', description: 'Cada clase, cualquier duración, un solo pago.' };
const config = { primaryLocale: 'en-GB', google: { defaultLocale: 'en-GB' } };

/** An app folder whose purchase files are `{ [productId]: { [folder]: { name, description } } }`. */
function app(products) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'vydanne-iap-play-'));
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
  const c = playClient(!apply);
  return withPlayStore(s, () => quietly(async () => {
    try { return await runPlayIap(config, c, { root }); } catch (e) { return e; }
  })).then(({ result, out }) => ({ result, out, c }));
};
const writes = (s) => s.calls.filter((x) => x.method !== 'GET');
const listings = (s, pid = PID) => s.state.products[pid].listings.map((l) => [l.languageCode, l.title, l.description]);
const recorded = JSON.parse(fs.readFileSync(new URL('./fixtures/play-iap/play-onetimeproduct.json', import.meta.url), 'utf8')).body;
/** A second product beside the recorded one: its own listing, the recorded prices. */
const addExtra = (state) => {
  state.products[EXTRA] = { ...structuredClone(recorded), productId: EXTRA, listings: [{ languageCode: 'en-GB', title: 'Extra', description: 'More.' }] };
};

test('AC-1, D-6: a dry run lists each product, language and field, live text beside new, says it goes live at once, and sends only reads', async () => {
  const root = app({ [PID]: { 'en-GB': { ...LIVE, description: 'Every class, any length, paid once.' }, de: DE } });
  const s = playStore();
  const { result, out, c } = await run(s, root);
  assert.equal(result.ok, true, out);
  assert.deepEqual(writes(s), [], 'nothing but reads left the process');
  assert.match(out, /IAP app\.kupalinka\.katyafm\.full \(Google Play\): 2 languages to write/);
  assert.match(out, /en-GB description: "Every class at any length, paid once\." -> "Every class, any length, paid once\."/);
  assert.match(out, /de-DE name: \(none\) -> "Die Vollversion" \(new language\)/);
  assert.match(out, /de-DE description: \(none\) -> "Jede Stunde/);
  assert.doesNotMatch(out, /en-GB name:/, 'an equal field is not listed');
  assert.match(out, /live on Google Play at once, with no review/);
  assert.deepEqual(c.planned.map((p) => `${p.method} ${p.path}`), [
    `PATCH /onetimeproducts/${PID}?updateMask=listings&regionsVersion.version=2026%2F01`,
  ]);
  assert.deepEqual(c.planned[0].languages, ['de-DE', 'en-GB']);
});

test('AC-4: --apply writes the names and descriptions, prices stay as they were, and a second run writes nothing', async () => {
  const root = app({ [PID]: { 'en-GB': LIVE, de: DE, fr: FR } });
  const s = playStore();
  const first = await run(s, root, { apply: true });
  assert.equal(first.result.ok, true, first.out);
  assert.deepEqual(first.result.written, [`${PID} de-DE`, `${PID} fr-FR`]);
  assert.deepEqual(listings(s), [
    ['en-GB', LIVE.name, LIVE.description], ['de-DE', DE.name, DE.description], ['fr-FR', FR.name, FR.description],
  ]);
  assert.deepEqual(s.state.products[PID].purchaseOptions, recorded.purchaseOptions, 'every price as recorded');
  assert.deepEqual(s.state.products[PID].regionsVersion, recorded.regionsVersion);
  assert.match(first.out, /live on Google Play at once/);

  const before = s.calls.length;
  const second = await run(s, root, { apply: true });
  assert.equal(second.result.ok, true, second.out);
  assert.deepEqual(s.calls.slice(before).filter((x) => x.method !== 'GET'), [], 'the second run sent no write');
  assert.deepEqual(second.result.written, []);
  assert.match(second.out, /nothing to write/);
});

test('AC-4: the PATCH names only the listings, on the lowercase path, and its body carries no price', async () => {
  const root = app({ [PID]: { de: DE } });
  const s = playStore();
  const { result, out } = await run(s, root, { apply: true });
  assert.equal(result.ok, true, out);
  const [patch, ...more] = writes(s);
  assert.deepEqual(more, [], 'one request per product');
  assert.equal(patch.method, 'PATCH');
  assert.equal(patch.pathname, `/androidpublisher/v3/applications/app.kupalinka.katyafm/onetimeproducts/${PID}`);
  assert.deepEqual(patch.query, { updateMask: 'listings', 'regionsVersion.version': '2026/01' }, 'no allowMissing, no latencyTolerance');
  assert.deepEqual(Object.keys(patch.body).sort(), ['listings', 'packageName', 'productId']);
  assert.doesNotMatch(patch.rawBody, /price|purchaseOption|regional|currencyCode|units|nanos|tax/i, 'no price in the request body');
  assert.equal(s.calls.some((x) => /inappproducts/.test(x.path)), false, 'the old inappproducts API is never called');
});

test('E-7: a language in the store with no local files survives the patch, in its place, untouched', async () => {
  const root = app({ [PID]: { 'en-GB': { ...LIVE, name: 'The whole thing' }, de: DE } });
  const s = playStore({ setup: (st) => st.products[PID].listings.push({ languageCode: 'es-419', ...ES }) });
  const { result, out } = await run(s, root, { apply: true });
  assert.equal(result.ok, true, out);
  assert.match(out, /es-419: on Google Play with no local file, left alone/);
  assert.deepEqual(listings(s), [
    ['en-GB', 'The whole thing', LIVE.description], ['es-419', ES.title, ES.description], ['de-DE', DE.name, DE.description],
  ]);
  assert.deepEqual(writes(s)[0].body.listings[1], { languageCode: 'es-419', ...ES }, 'sent back exactly as read');
  assert.deepEqual(result.written, [`${PID} de-DE`, `${PID} en-GB`]);
});

test('E-7, U-6: if Google appends the list instead of replacing it, the write is refused and nothing is lost', async () => {
  const root = app({ [PID]: { de: DE } });
  const s = playStore({ listingsPatch: 'append' });
  const { result } = await run(s, root, { apply: true });
  assert.ok(result instanceof IapWriteError, String(result));
  assert.match(result.message, /Google Play refused app\.kupalinka\.katyafm\.full/);
  assert.match(result.message, /duplicate/);
  assert.deepEqual(result.written, []);
  assert.deepEqual(result.left, [`${PID} de-DE`]);
  assert.deepEqual(listings(s), [['en-GB', LIVE.name, LIVE.description]]);
});

test('AC-5: a product not in the store refuses before any write, naming it', async () => {
  const root = app({ [PID]: { de: DE }, 'app.kupalinka.no-such-product': { 'en-GB': LIVE } });
  const s = playStore();
  const { result } = await run(s, root, { apply: true });
  assert.ok(result instanceof IapStoreRefusal, String(result));
  assert.match(result.message, /Google Play refused before any write/);
  assert.match(result.message, /app\.kupalinka\.no-such-product: no such one-time product on Google Play/);
  assert.deepEqual(writes(s), [], 'not even the product that exists was written');
});

test('AC-5, U-9: a product the store will not read refuses before any write, naming it and the answer', async () => {
  const root = app({ [PID]: { de: DE } });
  const s = playStore({ setup: (st) => { st.refuseRead[PID] = { status: 403, message: 'Please migrate to the new publishing API.' }; } });
  const { result } = await run(s, root, { apply: true });
  assert.ok(result instanceof IapStoreRefusal, String(result));
  assert.match(result.message, /app\.kupalinka\.katyafm\.full: Google Play would not read it: 403 Please migrate/);
  assert.deepEqual(writes(s), []);
});

test('AC-5: text the local check refuses stops the run before any store call', async () => {
  const root = app({ [PID]: { de: { name: 'x'.repeat(56), description: DE.description } } });
  const s = playStore();
  const { result } = await run(s, root, { apply: true });
  assert.ok(result instanceof IapTextError, String(result));
  assert.deepEqual(s.calls, []);
});

test('E-2: a write that fails halfway says which languages were written, and a second run writes only the rest', async () => {
  const root = app({ [PID]: { de: DE, fr: FR }, [EXTRA]: { de: { name: 'Extra (de)', description: 'Mehr.' } } });
  let down = true;
  const s = playStore({
    setup: addExtra,
    fail: (call) => (down && call.pathname.endsWith(`/${PID}`) ? { status: 500, message: 'Internal error encountered.' } : null),
  });
  const first = await run(s, root, { apply: true });
  assert.ok(first.result instanceof IapWriteError, String(first.result));
  assert.deepEqual(first.result.written, [`${EXTRA} de-DE`]);
  assert.deepEqual(first.result.left, [`${PID} de-DE`, `${PID} fr-FR`]);
  assert.match(first.result.message, /500 .*Internal error/);
  assert.match(first.result.message, /written: app\.kupalinka\.katyafm\.extra de-DE/);

  down = false;
  const before = s.calls.length;
  const second = await run(s, root, { apply: true });
  assert.equal(second.result.ok, true, second.out);
  const again = s.calls.slice(before).filter((x) => x.method !== 'GET');
  assert.deepEqual(again.map((x) => x.pathname.split('/').pop()), [PID], 'only the product left is patched');
  assert.deepEqual(second.result.written, [`${PID} de-DE`, `${PID} fr-FR`]);
});

test('read back: a store that loses a language after the patch is an error naming it', async () => {
  const root = app({ [PID]: { de: DE } });
  const s = playStore({
    setup: (st) => st.products[PID].listings.push({ languageCode: 'es-419', ...ES }),
    afterPatch: (prod) => { prod.listings = prod.listings.filter((l) => l.languageCode !== 'es-419'); },
  });
  const { result } = await run(s, root, { apply: true });
  assert.ok(result instanceof IapWriteError, String(result));
  assert.match(result.message, /es-419 is gone from Google Play after the write/);
  assert.deepEqual(result.written, []);
});

test('the live text per product, language and field, for diff', async () => {
  const s = playStore({ setup: (st) => { st.products[PID].listings.push({ languageCode: 'es-419', ...ES }); } });
  const c = playClient(true);
  const live = await withPlayStore(s, () => livePlayIapText(c, config, [PID, 'app.kupalinka.no-such-product']));
  assert.deepEqual(live, {
    products: { [PID]: { 'en-GB': LIVE, 'es-419': { name: ES.title, description: ES.description } } },
    missing: ['app.kupalinka.no-such-product'],
    unreadable: {},
  });
  assert.deepEqual(writes(s), []);
});
