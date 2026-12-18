// `diff` and purchase text (kirunak vydanne/iap-text S-5, AC-7): `diff` shows the purchase text that differs, per
// product, language and field, on both stores, through the commands bin runs and the REAL clients against the
// recorded fakes (fake-asc.mjs, fake-play.mjs). Only reads leave the process.
//   node --test scripts/iap-diff.test.mjs        (or: npm run check:iap-diff)
import test from 'node:test';
import assert from 'node:assert/strict';
import { iapStore } from './fake-asc.mjs';
import { playStore } from './fake-play.mjs';
import { PID, LIVE, DE, CHANGED, config, app, asc, play, writes } from './iap-app.mjs';
import { run as ascDiff } from '../src/commands/diff.mjs';
import { run as playDiff } from '../src/play/commands/diff.mjs';
import { iapDiff } from '../src/iap/diff.mjs';

// ---- AC-7: diff ----

test('AC-7: `diff` on the App Store shows the purchase text that differs, per product, language and field', async () => {
  const s = iapStore();
  const { result, out } = await asc(s, app({ [PID]: { 'en-GB': CHANGED, de: DE } }), (cl) => ascDiff(config, cl));
  assert.equal(result, true, out);
  assert.deepEqual(writes(s), []);
  assert.match(out, /in-app purchases \(the App Store\)/);
  assert.match(out, /IAP app\.kupalinka\.katyafm\.full en-GB description .*differs.*: "Every class at any length, paid once\." -> "Every class, any length, paid once\."/);
  assert.match(out, /IAP app\.kupalinka\.katyafm\.full de-DE name .*local-only.*: \(none\) -> "Die Vollversion"/);
  assert.match(out, /IAP app\.kupalinka\.katyafm\.full de-DE description .*local-only/);
  assert.doesNotMatch(out, /en-GB name/, 'an equal field is not shown');
  assert.match(out, /3 actionable difference\(s\).*`iap`/);
});

test('AC-7: `diff --store google` shows the purchase text that differs, per product, language and field', async () => {
  const s = playStore();
  const { result, out } = await play(s, app({ [PID]: { 'en-GB': CHANGED, de: DE } }), (cl) => {
    // The listing half runs inside an edit the purchase fake does not serve: stand in for it with an empty one.
    Object.assign(cl, { newEdit: async () => 'E', getListings: async () => ({ json: { listings: [] } }), deleteEdit: async () => {} });
    return playDiff(config, cl);
  });
  assert.equal(result, true, out);
  assert.deepEqual(writes(s), []);
  assert.match(out, /in-app purchases \(Google Play\)/);
  assert.match(out, /IAP app\.kupalinka\.katyafm\.full en-GB description .*differs.*: "Every class at any length, paid once\." -> "Every class, any length, paid once\."/);
  assert.match(out, /IAP app\.kupalinka\.katyafm\.full de-DE name .*local-only/);
  assert.match(out, /3 actionable difference\(s\).*`iap --store google`/);
});

test('AC-7: purchase text equal to the store is in sync, a store language with no file is shown but not counted, and a missing product is counted', async () => {
  const s = playStore({ setup: (st) => st.products[PID].listings.push({ languageCode: 'es-419', title: 'La versión completa', description: 'Un solo pago.' }) });
  const same = await play(s, app({ [PID]: { 'en-GB': LIVE } }), (cl) => iapDiff('google', config, cl));
  assert.equal(same.result, 0, same.out);
  assert.match(same.out, /in sync — 1 product/);
  assert.match(same.out, /app\.kupalinka\.katyafm\.full es-419: on Google Play with no local file, left alone/);

  const a = await asc(iapStore(), app({ 'app.kupalinka.katyafm.nothere': { 'en-GB': LIVE } }), (cl) => iapDiff('asc', config, cl));
  assert.equal(a.result, 1);
  assert.match(a.out, /IAP app\.kupalinka\.katyafm\.nothere: .*no such product on the App Store/);

  const none = await asc(iapStore(), app(), (cl) => iapDiff('asc', config, cl));
  assert.equal(none.result, 0);
  assert.equal(none.out, '', 'an app with no purchases adds nothing to diff');
});

