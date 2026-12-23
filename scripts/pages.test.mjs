// `vydanne pages`: extra product pages, made, changed, sent and put back.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import sharp from 'sharp';
import { run as pages } from '../src/commands/pages.mjs';
import { client, quietly, withStore } from './fake-asc.mjs';
import { stateStore } from './fake-state-store.mjs';
import { BLUE, P, RED, SMALL, commit, config, go, inRepo, locale, newest, refused } from './state-store-fixtures.mjs';

test('pages: a new page gets its text, pictures and words in each language, and stays a draft', () => inRepo(null, async () => {
  const s = stateStore();
  const { result, out } = await go(pages, s);
  assert.equal(result, true, out);
  assert.equal(locale(s, newest(s), 'en-GB').promo, 'Pass it.');
  assert.deepEqual(locale(s, newest(s), 'en-GB').words, ['cards', 'Exam'], "Apple's spelling of the word is what is sent");
  assert.equal(locale(s, newest(s), 'de-DE').promo, 'Besteh sie.');
  assert.equal(s.db.shots.length, 2);
  assert.equal(newest(s).state, 'PREPARE_FOR_SUBMISSION');
  assert.deepEqual(s.db.submissions, []);
  assert.match(out, /en-GB: "Pass it\." · APP_IPHONE_67 1 · words: cards, Exam/, 'read back');
  const before = s.writes().length;
  await go(pages, s);
  assert.equal(s.writes().length, before, 'a second run has nothing to write');
}));

test('pages: --submit sends the page alone, and leaves a basket with an app version in it', () => inRepo(null, async () => {
  const s = stateStore();
  const other = s.add('submissions', { state: 'READY_FOR_REVIEW', items: ['app-version'], app: 'v2' });
  const { result, out } = await go(pages, s, { submit: true });
  assert.equal(result, true, out);
  assert.equal(other.state, 'READY_FOR_REVIEW');
  assert.deepEqual(other.items, ['app-version']);
  assert.deepEqual(s.db.submissions.at(-1).items, [newest(s).id]);
  assert.equal(newest(s).state, 'WAITING_FOR_REVIEW');
}));

test('pages: an approved page is changed in a new version; words alone need none', () => inRepo(null, async (put) => {
  const s = stateStore();
  await go(pages, s, { submit: true });
  s.approve();
  put(`${P}/en-GB/keywords.txt`, 'study');
  assert.equal((await go(pages, s)).result, true);
  assert.equal(s.db.versions.length, 1);
  assert.deepEqual(locale(s, newest(s), 'en-GB').words, ['study']);
  put(`${P}/en-GB/promotional_text.txt`, 'New words.');
  assert.equal((await go(pages, s)).result, true);
  assert.equal(s.db.versions.length, 2);
  assert.equal(locale(s, s.db.versions[0], 'en-GB').promo, 'Pass it.', 'the public version is untouched');
  assert.equal(locale(s, newest(s), 'en-GB').promo, 'New words.');
}));

test('pages: --from-git puts the last version back, texts, pictures and languages', () => inRepo(null, async (put, dir) => {
  const s = stateStore();
  commit(dir);
  await go(pages, s, { submit: true });
  s.approve();
  put(`${P}/en-GB/promotional_text.txt`, 'Worse.');
  put(`${P}/en-GB/iphone69_01.png`, BLUE);
  fs.rmSync(path.join(dir, P, 'de-DE'), { recursive: true });
  await go(pages, s, { submit: true });
  s.approve();
  assert.equal(locale(s, newest(s), 'de-DE'), undefined);
  const { result, out } = await go(pages, s, { submit: true, fromGit: 'HEAD' });
  assert.equal(result, true, out);
  const v = newest(s);
  assert.equal(v.state, 'WAITING_FOR_REVIEW');
  assert.equal(locale(s, v, 'en-GB').promo, 'Pass it.');
  assert.equal(locale(s, v, 'de-DE').promo, 'Besteh sie.');
  const sum = (loc) => s.db.shots.find((x) => x.set === s.db.sets.find((y) => y.loc === loc.id).id).sum;
  assert.equal(sum(locale(s, v, 'en-GB')), sum(locale(s, s.db.versions[0], 'en-GB')), 'the old picture, by its checksum');
  assert.equal(fs.readFileSync(path.join(dir, P, 'en-GB/promotional_text.txt'), 'utf8'), 'Worse.', "today's files stay");
}));

test('pages: a draft made to match drops the language and pictures the files no longer have; visible is set', () => inRepo(null, async (put, dir) => {
  const s = stateStore();
  await sharp({ create: { width: 2064, height: 2752, channels: 3, background: '#333' } }).png().toFile(path.join(dir, P, 'en-GB/ipad13_01.png'));
  assert.equal((await go(pages, s)).result, true);
  fs.rmSync(path.join(dir, P, 'en-GB/ipad13_01.png'));
  fs.rmSync(path.join(dir, P, 'de-DE'), { recursive: true });
  put(`${P}/page.json`, { name: 'Exam', visible: false });
  assert.equal((await go(pages, s)).result, true);
  assert.deepEqual([s.db.sets.length, s.db.locs.length, s.db.pages[0].visible], [1, 1, false]);
}));

const page = (o) => (put) => put(`${P}/page.json`, { name: 'Exam', ...o });
const PAGE_REFUSALS = {
  'an unknown key in page.json': [page({ titel: 'x' }), /"titel", which is not one of/],
  'no name': [page({ name: '' }), /needs a "name"/],
  'visible that is no boolean': [page({ visible: 'no' }), /"visible" is true or false/],
  'a deep link that is no link': [page({ deepLink: 'nowhere' }), /"deepLink" is not a link/],
  'page.json that is not JSON': [(put) => put(`${P}/page.json`, '{'), /page\.json could not be read/],
  'two folders with one name': [(put) => { put('fastlane/product-pages/b/page.json', { name: 'Exam' }); put('fastlane/product-pages/b/en-GB/iphone69_01.png', RED); }, /another page here has the name/],
  'a language Apple does not have': [(put) => put(`${P}/de/keywords.txt`, 'x'), /de is not an App Store language/],
  'a promotional text over 170': [(put) => put(`${P}/en-GB/promotional_text.txt`, 'x'.repeat(171)), /171 characters, Apple takes 170/],
  'a file it does not know': [(put) => put(`${P}/en-GB/promo.txt`, 'x'), /promo\.txt is neither/],
  'a language without pictures': [(put) => put(`${P}/fr-FR/promotional_text.txt`, 'x'), /fr-FR has no pictures/],
  'a page without a language': [(put) => put('fastlane/product-pages/b/page.json', { name: 'B' }), /b: no language folder/],
  'a picture of the wrong size': [(put) => put(`${P}/en-GB/iphone69_01.png`, SMALL), /100×100/],
  'eleven pictures in a set': [(put) => { for (let i = 10; i < 21; i++) put(`${P}/en-GB/iphone69_${i}.png`, RED); }, /12 pictures, Apple takes 10/],
  'a text that names the other store': [(put) => put(`${P}/en-GB/promotional_text.txt`, 'Also on Google Play'), /names another store/],
  'a word the live version does not have': [(put) => put(`${P}/en-GB/keywords.txt`, 'cards, latin'), /not among the live version's search words: latin/],
  '--only naming no page': [null, /there is no .*nope/, { only: 'nope' }],
  'an app with no version on sale': [null, /no iOS version on sale/, { store: stateStore({ onSale: false }) }],
};
for (const [what, [edit, why, opts]] of Object.entries(PAGE_REFUSALS)) test(`pages refuses ${what}`, () => refused(pages, edit, why, opts));

test('pages refuses a name Apple has twice, and a 71st page', async () => {
  const twice = stateStore();
  for (const name of ['Exam', 'Exam']) twice.add('pages', { name, visible: true });
  await refused(pages, null, /more than one page named "Exam"/, { store: twice });
  const full = stateStore();
  for (let i = 0; i < 70; i++) full.add('pages', { name: `p${i}`, visible: true });
  await refused(pages, null, /Apple allows 70/, { store: full });
});

test('pages refuses to change a page that is in review', () => inRepo(null, async (put) => {
  const s = stateStore();
  await go(pages, s, { submit: true });
  const before = s.writes().length;
  put(`${P}/en-GB/promotional_text.txt`, 'Later.');
  const { result, out } = await go(pages, s, { submit: true });
  assert.equal(result, false);
  assert.match(out, /refusing: version 1 of this page is WAITING_FOR_REVIEW/);
  assert.equal(s.writes().length, before);
}));

test('pages refuses to send while another submission without an app version is waiting', () => inRepo(null, async () => {
  const s = stateStore();
  s.add('submissions', { state: 'IN_REVIEW', items: ['event'] });
  const { result, out } = await go(pages, s, { submit: true });
  assert.equal(result, false);
  assert.match(out, /already IN_REVIEW, and Apple allows one at a time/);
  assert.equal(s.db.submissions.length, 1);
  assert.equal(newest(s).state, 'PREPARE_FOR_SUBMISSION');
}));

test('pages refuses to send a submission in which something else has appeared', () => inRepo(null, async () => {
  const s = stateStore();
  const inner = s.fetchImpl;
  s.fetchImpl = async (url, init) => {
    const r = await inner(url, init);
    if (init?.method === 'POST' && String(url).endsWith('/reviewSubmissionItems')) s.db.submissions[0].items.push('app-version');
    return r;
  };
  const { result, out } = await go(pages, s, { submit: true });
  assert.equal(result, false);
  assert.match(out, /holds 2 item\(s\), not just the 1 page/);
  assert.equal(s.db.submissions[0].state, 'READY_FOR_REVIEW');
}));

test('pages: a picture Apple cannot use, or a text it did not keep, stops the sending', () => inRepo(null, async () => {
  for (const [s, why] of [
    [stateStore({ stuck: 'FAILED' }), /could not use en-GB\/iphone69_01|could not use de-DE\/iphone69_01/],
    [stateStore({ stuck: 'UPLOAD_COMPLETE' }), /still UPLOAD_COMPLETE/],
    [stateStore({ dropWrites: (c) => c.method === 'POST' && c.path.endsWith('/searchKeywords') }), /read back, still different: en-GB search words/],
  ]) {
    const { result, out } = await go(pages, s, { submit: true });
    assert.match(out, why);
    assert.equal(result, false);
    assert.deepEqual(s.db.submissions, []);
  }
}));

test('pages refuses a picture the approvals gate has not cleared', () => inRepo(null, async () => {
  const s = stateStore();
  const { result, out } = await withStore(s, () => quietly(() => pages({ ...config, compare: { approvals: 'none.json' } }, client(false), undefined, {})));
  assert.match(out, /no approvals file/);
  assert.equal(result, false);
  assert.deepEqual(s.writes(), []);
}));

test('pages: a page Apple makes without a version is an error', () => inRepo(null, async () => {
  const s = stateStore();
  const inner = s.fetchImpl;
  s.fetchImpl = (url, init) => (init.method === 'GET' && new URL(url).pathname.endsWith('/appCustomProductPageVersions') ? new Response('{"data":[]}', { status: 200 }) : inner(url, init));
  const { result, out } = await go(pages, s);
  assert.equal(result, false);
  assert.match(out, /Apple made the page without a version/);
}));
