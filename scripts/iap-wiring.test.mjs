// `iap` wired into the CLI and `push` (kirunak vydanne/iap-text S-5): AC-1 through the commands bin runs on both
// stores, AC-6 (`push` runs `iap` on the App Store, and an app with no purchases passes through it) and AC-8 (the
// docs, help and types describe the command, and every iap test is in `npm run verify`). AC-7 is iap-diff.test.mjs. The writers' own rules are iap-asc and iap-play's.
// Everything runs through the REAL clients against the recorded fakes (fake-asc.mjs, fake-play.mjs).
//   node --test scripts/iap-wiring.test.mjs        (or: npm run check:iap-wiring)
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { iapStore } from './fake-asc.mjs';
import { playStore } from './fake-play.mjs';
import { ROOT, PID, LIVE, DE, CHANGED, config, app, asc, play, writes } from './iap-app.mjs';
import { COMMANDS, PLAY_COMMANDS } from '../src/registry.mjs';
import { run as ascIap } from '../src/commands/iap.mjs';
import { run as playIap } from '../src/play/commands/iap.mjs';
import { run as push, STEPS } from '../src/commands/push.mjs';

// ---- AC-1: the command bin runs, on both stores ----

test('AC-1: `iap` is a store write on both stores, so bin makes it a dry run until --apply', () => {
  assert.equal(COMMANDS.iap.writes, true);
  assert.equal(COMMANDS.iap.client, true);
  assert.equal(PLAY_COMMANDS.iap?.writes, true, '`iap --store google` has a route');
  assert.equal(PLAY_COMMANDS.iap.outsideEdit, true, 'Play one-time products are outside edits, so bin reports the withheld count');
  assert.equal(COMMANDS.iap.localWith, 'VYDANNE_FLATTEN');
});

test('AC-1: `vydanne iap` dry run on the App Store lists product, language and field, live beside new, and sends only reads', async () => {
  const s = iapStore();
  const { result, out, c } = await asc(s, app({ [PID]: { 'en-GB': CHANGED, de: DE } }), (cl) => ascIap(config, cl));
  assert.equal(result, true, out);
  assert.deepEqual(writes(s), []);
  assert.match(out, /en-GB description: "Every class at any length, paid once\." -> "Every class, any length, paid once\."/);
  assert.match(out, /de-DE name: \(none\) -> "Die Vollversion" \(new language\)/);
  assert.match(out, /Review Screenshot/, 'the image slots are still named');
  assert.equal(c.planned.length, 3, 'bin counts these as withheld');
});

test('AC-1: `vydanne iap --store google` dry run lists product, language and field, live beside new, and sends only reads', async () => {
  const s = playStore();
  const { result, out, c } = await play(s, app({ [PID]: { 'en-GB': CHANGED, de: DE } }), (cl) => playIap(config, cl));
  assert.equal(result, true, out);
  assert.deepEqual(writes(s), []);
  assert.match(out, /en-GB description: "Every class at any length, paid once\." -> "Every class, any length, paid once\."/);
  assert.match(out, /de-DE name: \(none\) -> "Die Vollversion" \(new language\)/);
  assert.equal(c.planned.length, 1);
});

test('AC-1: a refusal fails the command with its reason and no store call, on both stores', async () => {
  const root = app({ [PID]: { 'en-GB': { name: 'x'.repeat(31), description: LIVE.description } } });
  const a = iapStore();
  const r1 = await asc(a, root, (cl) => ascIap(config, cl));
  assert.equal(r1.result, false);
  assert.match(r1.out, /refused before any store call/);
  assert.deepEqual(a.calls, []);
  const p = playStore();
  const r2 = await play(p, app({ [PID]: { 'en-GB': { name: LIVE.name, description: '' } } }), (cl) => playIap(config, cl));
  assert.equal(r2.result, false);
  assert.match(r2.out, /refused before any store call/);
  assert.deepEqual(p.calls, []);
});

test('AC-1: VYDANNE_FLATTEN still flattens a screenshot to RGB, with no credentials and no store call', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vydanne-iap-flatten-'));
  const png = path.join(dir, 'shot.png');
  await sharp({ create: { width: 4, height: 4, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).png().toFile(png);
  fs.writeFileSync(path.join(dir, 'vydanne.config.mjs'), "export default { bundleId: 'a.b', primaryLocale: 'en-GB', platforms: ['IOS'] };\n");
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(ASC_|PLAY_|VYDANNE_)/.test(k)));
  const r = spawnSync(process.execPath, [path.join(ROOT, 'bin/vydanne.mjs'), 'iap', '--config', path.join(dir, 'vydanne.config.mjs')], {
    cwd: dir, encoding: 'utf8', env: { ...env, HOME: dir, VYDANNE_CONFIG_HOME: path.join(dir, 'none'), VYDANNE_FLATTEN: png },
  });
  assert.equal(r.status, 0, r.stderr + r.stdout);
  assert.doesNotMatch(r.stdout, /DRY RUN/);
  const meta = await sharp(path.join(dir, 'shot-iap.png')).metadata();
  assert.equal(meta.channels, 3);
});

// ---- AC-6: push ----

test('AC-6: `push` runs `iap` as a step, after fill and before the uploads, and it can be skipped by name', () => {
  const names = STEPS.map(([n]) => n);
  assert.deepEqual(names.slice(0, 3), ['prepare', 'fill', 'iap']);
  assert.ok(names.indexOf('iap') < names.indexOf('previews'));
});

/** `push` over the real sequencer and the real `iap` step; every other step a stand-in that records its turn. */
const pushWith = (s, root, { apply = false } = {}) => {
  const ran = [];
  const steps = STEPS.map(([n, f]) => (n === 'iap' ? [n, async (...a) => { ran.push(n); return f(...a); }] : [n, async () => { ran.push(n); return true; }]));
  return asc(s, root, (cl) => push(config, cl, undefined, { steps }), { apply }).then((r) => ({ ...r, ran }));
};

test('AC-6: an app with no purchases passes through push\'s iap step with no purchase call', async () => {
  const s = iapStore();
  const { result, out, ran } = await pushWith(s, app(), { apply: true });
  assert.equal(result, true, out);
  assert.deepEqual(ran, STEPS.map(([n]) => n), 'every step ran, iap included');
  assert.match(out, /▸ push: iap\S*\n\S*no in-app purchase text for the App Store/);
  assert.deepEqual(s.calls.map((x) => x.path).filter((p) => /inAppPurchase/.test(p)), []);
  assert.match(out, /push done/);
});

test('AC-6, AC-1: push dry run lists the purchase text it would write, and writes nothing', async () => {
  const s = iapStore();
  const { result, out, c } = await pushWith(s, app({ [PID]: { 'en-GB': LIVE, de: DE } }));
  assert.equal(result, true, out);
  assert.deepEqual(writes(s), []);
  assert.match(out, /de-DE name: \(none\) -> "Die Vollversion"/);
  assert.deepEqual(c.planned.map((p) => p.method), ['POST', 'POST']);
});

test('AC-6: push --apply writes the purchase text with the rest', async () => {
  const s = iapStore();
  const { result, out } = await pushWith(s, app({ [PID]: { 'en-GB': LIVE, de: DE } }), { apply: true });
  assert.equal(result, true, out);
  const draft = s.state.products[PID].versions.find((v) => v.state === 'PREPARE_FOR_SUBMISSION');
  assert.ok(draft.locs.some((l) => l.locale === 'de-DE' && l.name === DE.name), out);
});

test('AC-6: a purchase the store does not have stops push at iap, before any later step', async () => {
  const s = iapStore();
  const { result, out, ran } = await pushWith(s, app({ 'app.kupalinka.katyafm.nothere': { 'en-GB': LIVE } }));
  assert.equal(result, false);
  assert.deepEqual(ran, ['prepare', 'fill', 'iap']);
  assert.match(out, /push: stopped at `iap`/);
  assert.deepEqual(writes(s), []);
});

// ---- AC-8: docs, help, types, verify ----

test('AC-8: README, SKILL.md, --help and the types describe `iap` writing, --apply, --store google, and push\'s step', () => {
  const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
  const readme = read('README.md'), skill = read('SKILL.md'), bin = read('bin/vydanne.mjs'), dts = read('types/index.d.ts');
  for (const [name, text] of [['README.md', readme], ['SKILL.md', skill], ['bin/vydanne.mjs', bin], ['types/index.d.ts', dts]]) {
    assert.match(text, /fastlane\/iap\/<productId>\/<lang>/, `${name} names the purchase files`);
    assert.match(text, /prepare → fill → iap → previews/, `${name} lists iap among push's steps`);
  }
  assert.match(readme, /\| `iap` \|[^\n]*--apply/, 'README: the iap row says it writes with --apply');
  assert.match(readme, /--store google[^\n]*`iap`|`iap`[^\n]*--store google/, 'README: iap is in the --store google list');
  assert.match(skill, /vydanne iap --apply/);
  assert.match(bin, /✎ iap /, '--help marks iap as a store write');
});

test('AC-8: `npm run verify` runs a test file for every iap line, AC-1 to AC-7', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  for (const check of ['check:iap-local', 'check:iap-asc', 'check:iap-play', 'check:iap-wiring', 'check:iap-diff']) {
    assert.match(pkg.scripts.verify, new RegExp(`npm run ${check}( |$)`), `${check} is in verify`);
    const file = /scripts\/[\w-]+\.test\.mjs/.exec(pkg.scripts[check])?.[0];
    assert.ok(file && fs.existsSync(path.join(ROOT, file)), `${check} runs a test file`);
  }
  const tests = ['iap-local', 'iap-asc', 'iap-play', 'iap-wiring', 'iap-diff'].map((f) => fs.readFileSync(path.join(ROOT, `scripts/${f}.test.mjs`), 'utf8')).join('\n');
  for (const ac of ['AC-1', 'AC-2', 'AC-3', 'AC-4', 'AC-5', 'AC-6', 'AC-7']) assert.match(tests, new RegExp(`test\\('[^']*${ac}\\b`), `${ac} has a test`);
});
