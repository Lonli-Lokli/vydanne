// `fill --store google --lang <code>`: one Play language goes out, its text and its pictures, and no other language is
// written to. With `--images-from <lang>` the pictures are the ones Play already shows for that other language, so a
// picture in the repo that Play does not show yet stays in the repo. A fake Play holds the listings (nothing is sent).
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { run } from '../src/play/commands/fill.mjs';

const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const BIN = fileURLToPath(new URL('../bin/vydanne.mjs', import.meta.url));
const TEXT = { title: 'Juego', shortDescription: 'Corto', fullDescription: 'Largo' };

/** A repo with en-US, es-ES and es-419 listings, and one phone screenshot every language would share. */
function app() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'vydanne-lang-'));
  const metadataDir = path.join(root, 'meta');
  for (const [lang, title] of [['en-US', 'Game, unreleased'], ['es-ES', 'Juego, sin publicar'], ['es-419', 'Juego']]) {
    const dir = path.join(metadataDir, lang);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'title.txt'), `${title}\n`);
    fs.writeFileSync(path.join(dir, 'short_description.txt'), 'Corto\n');
    fs.writeFileSync(path.join(dir, 'full_description.txt'), 'Largo\n');
  }
  const phone = path.join(root, 'phone');
  fs.mkdirSync(phone);
  fs.writeFileSync(path.join(phone, '01.png'), 'a picture Play does not show yet');
  return { root, phone, config: { google: { packageName: 'app.example', metadataDir, defaultLocale: 'en-US', imageLocales: '*', images: { phoneScreenshots: phone } } } };
}

/** Play with en-US and es-ES live; `pictures` is { lang: { type: [content, ...] } }; `listings` adds or replaces languages. */
function fakePlay({ pictures = {}, listings = {}, dryRun = true } = {}) {
  const held = { 'en-US': { title: 'Game', shortDescription: 'Short', fullDescription: 'Long' }, 'es-ES': { ...TEXT }, ...listings };
  const set = (lang, type) => ((pictures[lang] ??= {})[type] ??= []);
  const served = new Map();
  const writes = [];
  const ended = [];
  return {
    dryRun, writes, ended, held, pictures,
    async newEdit() { return 'e'; },
    async getListings() { return { status: 200, json: { listings: Object.entries(held).map(([language, l]) => ({ language, ...l })) } }; },
    async putListing(e, lang, body) { writes.push(['listing', lang]); held[lang] = { ...body }; return { status: 200, json: {} }; },
    async listImages(e, lang, type) {
      return { status: 200, json: { images: set(lang, type).map((content) => { const url = `https://play/${sha(content)}`; served.set(url, content); return { url, sha256: sha(content) }; }) } };
    },
    async downloadImage(url) { return Buffer.from(served.get(url)); },
    async deleteAllImages(e, lang, type) { writes.push(['delete', lang, type]); set(lang, type).length = 0; return { status: 200, json: {} }; },
    async uploadImage(e, lang, type, f) { writes.push(['upload', lang, type]); set(lang, type).push(fs.readFileSync(f, 'utf8')); return {}; },
    async validate() { return { status: 200, json: {} }; },
    async commit() { ended.push('commit'); return { status: 200, json: {} }; },
    async deleteEdit() { ended.push('dropped'); return { status: 200, json: {} }; },
  };
}

async function quiet(fn) {
  const out = [];
  const { log, error } = console;
  console.log = (...a) => out.push(a.join(' ')); console.error = (...a) => out.push(a.join(' '));
  try { return { result: await fn(), out: out.join('\n') }; } finally { Object.assign(console, { log, error }); }
}
const languages = (client) => [...new Set(client.writes.map((w) => w[1]))];

test('--lang pushes that language\'s text and pictures, and writes to no other language', async () => {
  const { config } = app();
  const client = fakePlay();
  const { result, out } = await quiet(() => run(config, client, { lang: 'es-419' }));
  assert.equal(result, true);
  assert.deepEqual(languages(client), ['es-419']);
  assert.deepEqual(client.held['es-419'], TEXT);
  assert.deepEqual(client.held['es-ES'], TEXT);
  assert.deepEqual(client.pictures['es-419'].phoneScreenshots, ['a picture Play does not show yet']);
  assert.match(out, /es-419: title new/);
  assert.match(out, /es-419\/phoneScreenshots: 1 image\(s\), Play had 0/);
  assert.deepEqual(client.ended, ['dropped']);
});

test('--lang without pictures of its own in the config sends text alone', async () => {
  const { config } = app();
  delete config.google.imageLocales;
  const client = fakePlay();
  await quiet(() => run(config, client, { lang: 'es-419' }));
  assert.deepEqual(client.writes, [['listing', 'es-419']]);
});

test('--images-from takes the pictures Play shows for the other language, in order, and reads none from the repo', async () => {
  const { config, root } = app();
  // The shot gate would refuse the repo's picture: it is not asked, because no repo picture is sent.
  config.compare = { approvals: path.join(root, 'none.json') };
  const client = fakePlay({ dryRun: false, pictures: {
    'es-ES': { phoneScreenshots: ['two', 'one'], featureGraphic: ['banner'] },
    'es-419': { featureGraphic: ['banner'], tenInchScreenshots: ['kept'] },
  } });
  const { result, out } = await quiet(() => run(config, client, { lang: 'es-419', imagesFrom: 'es-ES' }));
  assert.equal(result, true);
  assert.deepEqual(client.writes, [['listing', 'es-419'], ['delete', 'es-419', 'phoneScreenshots'], ['upload', 'es-419', 'phoneScreenshots'], ['upload', 'es-419', 'phoneScreenshots']]);
  assert.deepEqual(client.pictures['es-419'].phoneScreenshots, ['two', 'one']);
  assert.deepEqual(client.pictures['es-419'].tenInchScreenshots, ['kept'], 'a set es-ES does not have is left alone');
  assert.match(out, /es-419\/featureGraphic: 1 image\(s\), unchanged/);
  assert.deepEqual(client.ended, ['commit']);
});

test('a language already as it should be is neither written nor committed, and a video on it is kept', async () => {
  const { config } = app();
  let client = fakePlay({ dryRun: false, listings: { 'es-419': { ...TEXT, video: 'https://youtu.be/x' } } });
  let { result, out } = await quiet(() => run(config, client, { lang: 'es-419', imagesFrom: 'es-ES' }));
  assert.equal(result, true);
  assert.deepEqual(client.writes, []);
  assert.deepEqual(client.ended, ['dropped']);
  assert.match(out, /nothing to change/);

  client = fakePlay({ dryRun: false, listings: { 'es-419': { ...TEXT, title: 'Viejo', video: 'https://youtu.be/x' } } });
  ({ out } = await quiet(() => run(config, client, { lang: 'es-419', imagesFrom: 'es-ES' })));
  assert.match(out, /es-419: title changed, shortDescription unchanged, fullDescription unchanged/);
  assert.equal(client.held['es-419'].video, 'https://youtu.be/x');
  assert.deepEqual(client.ended, ['commit']);
});

test('a downloaded picture that is not the one Play listed drops the edit, the live set not replaced', async () => {
  const { config } = app();
  const client = fakePlay({ dryRun: false, pictures: { 'es-ES': { phoneScreenshots: ['one'] }, 'es-419': { phoneScreenshots: ['old'] } } });
  client.downloadImage = async () => Buffer.from('a smaller copy');
  await assert.rejects(quiet(() => run(config, client, { lang: 'es-419', imagesFrom: 'es-ES' })), /phoneScreenshots.*not the picture Play lists/);
  assert.deepEqual(client.pictures['es-419'].phoneScreenshots, ['old']);
  assert.deepEqual(client.ended, ['dropped']);
});

test('another language\'s text differing inside the edit drops it', async () => {
  const { config } = app();
  const client = fakePlay({ dryRun: false });
  const put = client.putListing;
  client.putListing = async (...a) => { client.held['es-ES'] = { title: 'Otro' }; return put(...a); };
  await assert.rejects(quiet(() => run(config, client, { lang: 'es-419' })), /es-ES/);
  assert.deepEqual(client.ended, ['dropped']);
});

test('a language with no folder, or pictures from a language Play does not hold, is refused and nothing is written', async () => {
  const { config } = app();
  let client = fakePlay();
  let { result, out } = await quiet(() => run(config, client, { lang: 'es-491' }));
  assert.equal(result, false);
  assert.match(out, /no listing folder .*es-491/);
  assert.deepEqual([...client.writes, ...client.ended], []);

  client = fakePlay({ dryRun: false });
  await assert.rejects(quiet(() => run(config, client, { lang: 'es-419', imagesFrom: 'es-EX' })), /Play holds no es-EX listing/);
  assert.deepEqual(client.writes, []);
  assert.deepEqual(client.ended, ['dropped']);
});

test('the flags are refused wherever they would be ignored, so one language never becomes all of them', () => {
  const cli = (...args) => spawnSync(process.execPath, [BIN, ...args], { encoding: 'utf8', cwd: os.tmpdir() });
  for (const [args, why] of [
    [['fill', '--lang', 'es-419'], /--lang .*fill --store google/],
    [['diff', '--store', 'google', '--lang', 'es-419'], /--lang .*fill --store google/],
    [['fill', '--store', 'google', '--lang'], /--lang needs a language/],
    [['fill', '--store', 'google', '--lang', '--apply'], /--lang needs a language/],
    [['fill', '--store', 'google', '--images-from', 'es-ES'], /--images-from .*--lang/],
    [['fill', '--store', 'google', '--lang=es-ES', '--images-from=es-ES'], /--images-from .*another language/],
  ]) {
    const r = cli(...args);
    assert.equal(r.status, 1, args.join(' '));
    assert.match(r.stderr, why, args.join(' '));
  }
});

test('a fill of every language gives back the fields no file holds: the promo video stays', async () => {
  const { config } = app();
  const client = fakePlay({ dryRun: false, listings: { 'es-419': { ...TEXT, title: 'Viejo', video: 'https://youtu.be/x' } } });
  await quiet(() => run(config, client));
  assert.equal(client.held['es-419'].title, 'Juego');
  assert.equal(client.held['es-419'].video, 'https://youtu.be/x');
  assert.equal(client.held['en-US'].video, undefined);
});
