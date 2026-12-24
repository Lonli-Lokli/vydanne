// In-app purchase text from `fastlane/iap/<productId>/<lang>/` (kirunak vydanne/iap-text S-2): each store's
// languages from the folder codes, the config's text for the primary language, and every refusal of AC-5
// named before any store is called. Fixture folders are built in the system's temp folder; nothing is sent.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { readIapText, checkIapText, IapTextError, IAP_LIMITS, folderTargets } from '../src/iap/local.mjs';

const PID = 'app.example.full';
const EN = { name: 'The full version', description: 'Every class at any length, paid once.' };

/** An app folder whose purchase files are `{ [productId]: { [folder]: { name, description } } }`. */
function app(products) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'vydanne-iap-'));
  for (const [pid, langs] of Object.entries(products)) {
    for (const [lang, t] of Object.entries(langs)) {
      const dir = path.join(root, 'fastlane/iap', pid, lang);
      fs.mkdirSync(dir, { recursive: true });
      if (t.name != null) fs.writeFileSync(path.join(dir, 'display_name.txt'), `${t.name}\n`);
      if (t.description != null) fs.writeFileSync(path.join(dir, 'description.txt'), `${t.description}\n`);
    }
  }
  return root;
}

const t = (name, description = `${name} description`) => ({ name, description });
const config = (extra = {}) => ({
  primaryLocale: 'en-GB',
  iaps: [{ productId: PID, displayName: EN.name, description: EN.description }],
  ...extra,
  google: { defaultLocale: 'en-GB', ...(extra.google || {}) },
});
const has = (problems, re) => assert.ok(problems.some((p) => re.test(p)), `no problem matches ${re}:\n${problems.join('\n')}`);

test('20 language folders: each store gets its own codes, Belarusian only on Play with a line (E-6)', () => {
  const langs = { en: EN };
  for (const l of ['ar', 'be', 'bn', 'de', 'es', 'fr', 'he', 'hi', 'id', 'it', 'ja', 'ko', 'pl', 'pt', 'ru', 'tr', 'uk', 'ur', 'zh']) langs[l] = t(`Name ${l}`);
  const res = readIapText(config(), { root: app({ [PID]: langs }) });
  assert.deepEqual(res.problems, []);
  const asc = res.asc.products[PID];
  assert.deepEqual(Object.keys(asc).sort(), ['ar-SA', 'bn-BD', 'de-DE', 'en-GB', 'en-US', 'es-ES', 'fr-FR', 'he', 'hi', 'id', 'it', 'ja', 'ko', 'pl', 'pt-BR', 'ru', 'tr', 'uk', 'ur-PK', 'zh-Hans']);
  assert.equal(asc['zh-Hans'].name, 'Name zh');
  assert.equal(Object.values(asc).some((x) => x.from === 'be'), false);
  assert.equal(res.asc.notes.length, 1);
  assert.match(res.asc.notes[0], /^be \(Belarusian\): the App Store has no such language.*goes to Google Play/);
  const play = res.google.products[PID];
  assert.deepEqual(Object.keys(play).sort(), ['ar', 'be', 'bn-BD', 'de-DE', 'en-GB', 'en-US', 'es-ES', 'fr-FR', 'hi-IN', 'id', 'it-IT', 'iw-IL', 'ja-JP', 'ko-KR', 'pl-PL', 'pt-BR', 'ru-RU', 'tr-TR', 'uk', 'ur', 'zh-CN']);
  assert.equal(play.be.name, 'Name be');
  assert.equal(play['iw-IL'].from, 'he');
  assert.deepEqual(res.google.notes, []);
});

test("one folder fills every code the config lists for it, on each store (D-5) and the config overrides the table (D-4)", () => {
  const root = app({ [PID]: { en: EN, pt: t('Versão completa') } });
  const res = readIapText(config({
    localeMap: { en: ['en-GB', 'en-US'], pt: 'pt-PT' },
    google: { localeMap: { en: ['en-GB', 'en-US'], pt: ['pt-PT', 'pt-BR'] } },
  }), { root });
  assert.deepEqual(res.problems, []);
  assert.deepEqual(Object.keys(res.asc.products[PID]).sort(), ['en-GB', 'en-US', 'pt-PT']);
  assert.equal(res.asc.products[PID]['en-GB'].from, 'en');
  assert.deepEqual(Object.keys(res.google.products[PID]).sort(), ['en-GB', 'en-US', 'pt-BR', 'pt-PT']);
});

test("en-GB's own folder fills en-GB, whatever the config says en fills (E-5)", () => {
  const root = app({ [PID]: { en: t('The full version US'), 'en-GB': EN } });
  const res = readIapText(config({ localeMap: { en: ['en-GB', 'en-US'] }, google: { localeMap: { en: ['en-GB', 'en-US'] } } }), { root });
  assert.deepEqual(res.problems, []);
  for (const store of ['asc', 'google']) {
    assert.equal(res[store].products[PID]['en-GB'].from, 'en-GB', store);
    assert.equal(res[store].products[PID]['en-GB'].name, EN.name, store);
    assert.equal(res[store].products[PID]['en-US'].from, 'en', store);
  }
});

test("Android's iw, in and nb are read as he, id and no (E-4)", () => {
  const root = app({ [PID]: { en: EN, iw: t('גרסה מלאה'), in: t('Versi lengkap'), nb: t('Fullversjon') } });
  const res = readIapText(config(), { root });
  assert.deepEqual(res.problems, []);
  const asc = res.asc.products[PID];
  assert.deepEqual([asc.he.from, asc.id.from, asc.no.from], ['iw', 'in', 'nb']);
  const play = res.google.products[PID];
  assert.deepEqual([play['iw-IL'].from, play.id.from, play['no-NO'].from], ['iw', 'in', 'nb']);
  // A config entry for `he` covers an `iw` folder too.
  assert.deepEqual(folderTargets('iw', 'google', { google: { localeMap: { he: 'iw-IL' } } }).targets, ['iw-IL']);
});

test('two folders for one language refuse, naming both', () => {
  const res = readIapText(config(), { root: app({ [PID]: { en: EN, he: t('גרסה מלאה'), iw: t('גרסה') } }) });
  has(res.asc.problems, /both .*\/he and .*\/iw fill he on the App Store/);
  has(res.google.problems, /both .*\/he and .*\/iw fill iw-IL on Google Play/);
});

test('an empty file counts as a missing one, and either refuses naming the file (E-3, AC-5)', () => {
  const root = app({ [PID]: { en: EN, de: { name: '  \n', description: 'Alles, einmal bezahlt.' }, fr: { name: 'Version complète' } } });
  const res = readIapText(config(), { root });
  has(res.problems, /fastlane\/iap\/app\.example\.full\/de\/display_name\.txt is missing or empty/);
  has(res.problems, /fastlane\/iap\/app\.example\.full\/fr\/description\.txt is missing or empty/);
  assert.equal(res.problems.filter((p) => /missing or empty/.test(p)).length, 2);
});

test("text outside a store's limits refuses, naming the store, the file and the length (D-3, AC-5)", () => {
  assert.deepEqual(IAP_LIMITS, {
    asc: { name: { min: 2, max: 30 }, description: { min: 1, max: 45 } },
    google: { name: { min: 1, max: 55 }, description: { min: 1, max: 200 } },
  });
  const ok = readIapText(config(), { root: app({ [PID]: { en: EN, ru: t('П'.repeat(30), 'о'.repeat(45)) } }) });
  assert.deepEqual(ok.problems, [], 'exactly 30 and 45 Cyrillic characters pass');

  const res = readIapText(config(), {
    root: app({ [PID]: { en: EN, de: t('N'.repeat(31), 'D'.repeat(46)), fr: t('N'), ja: t('N'.repeat(56), 'D'.repeat(201)) } }),
  });
  has(res.asc.problems, /de-DE: fastlane\/iap\/app\.example\.full\/de\/display_name\.txt is 31 characters; the App Store takes 2 to 30/);
  has(res.asc.problems, /de-DE: .*\/de\/description\.txt is 46 characters; the App Store takes at most 45/);
  has(res.asc.problems, /fr-FR: .*\/fr\/display_name\.txt is 1 character; the App Store takes 2 to 30/);
  has(res.google.problems, /ja-JP: .*\/ja\/display_name\.txt is 56 characters; Google Play takes at most 55/);
  has(res.google.problems, /ja-JP: .*\/ja\/description\.txt is 201 characters; Google Play takes at most 200/);
  assert.equal(res.google.problems.some((p) => /de-DE|fr-FR/.test(p)), false, "31 and 46 are within Play's limits");
  // A store asked for alone is checked alone.
  const playOnly = readIapText(config(), { root: app({ [PID]: { en: EN, de: t('N'.repeat(31)) } }), stores: ['google'] });
  assert.deepEqual(playOnly.problems, []);
  assert.equal(playOnly.asc, undefined);
});

test("a config text and the primary language's file that differ refuse, naming both (AC-5)", () => {
  const root = app({ [PID]: { 'en-GB': t('Full version', EN.description) } });
  const res = readIapText(config(), { root });
  has(res.asc.problems, /the config's displayName "The full version" and fastlane\/iap\/app\.example\.full\/en-GB\/display_name\.txt "Full version" differ \(en-GB on the App Store\)/);
  has(res.google.problems, /displayName .* differ \(en-GB on Google Play\)/);
  assert.equal(res.problems.some((p) => /config's description/.test(p)), false);
});

test('a folder that is no known language refuses; one a config maps onto a code the store lacks refuses too (AC-5)', () => {
  const res = readIapText(config(), { root: app({ [PID]: { en: EN, xx: t('Something') } }) });
  has(res.problems, /fastlane\/iap\/app\.example\.full\/xx: 'xx' is no language either store knows/);
  const bad = readIapText(config({ localeMap: { de: 'de-AT' }, google: { localeMap: { de: 'de-XX' } } }), { root: app({ [PID]: { en: EN, de: t('Vollversion') } }) });
  has(bad.asc.problems, /localeMap: de -> de-AT is no language the App Store has/);
  has(bad.google.problems, /google\.localeMap: de -> de-XX is no language Google Play has/);
});

test("an app with no file for its primary language uses the config's displayName and description (E-8)", () => {
  // No fastlane/iap at all, as in an app that keeps its purchases in the config.
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'vydanne-iap-'));
  const res = readIapText(config({ google: { defaultLocale: 'en-US' } }), { root });
  assert.deepEqual(res.problems, []);
  assert.deepEqual(res.asc.products[PID], { 'en-GB': { ...EN, from: 'config' } });
  assert.deepEqual(res.google.products[PID], { 'en-US': { ...EN, from: 'config' } });
  // Files for other languages only: the primary one still comes from the config, the rest from the files.
  const some = readIapText(config(), { root: app({ [PID]: { de: t('Vollversion') } }) });
  assert.deepEqual(Object.keys(some.asc.products[PID]).sort(), ['de-DE', 'en-GB']);
  assert.equal(some.asc.products[PID]['en-GB'].from, 'config');
  // The config's text is checked against the limits like a file's.
  const long = readIapText({ primaryLocale: 'en-US', iaps: [{ productId: PID, displayName: 'N'.repeat(31), description: 'D' }] }, { root });
  has(long.asc.problems, /en-US: the config's displayName is 31 characters; the App Store takes 2 to 30/);
  // Half a config text is a missing one.
  const half = readIapText({ primaryLocale: 'en-US', iaps: [{ productId: PID, displayName: 'Full' }] }, { root });
  has(half.asc.problems, /no description for en-US, the primary language on the App Store/);
});

test('checkIapText refuses with every cause named, and returns the text when there is none (AC-5)', () => {
  const bad = app({ [PID]: { en: EN, de: { name: '' }, xx: t('X') } });
  assert.throws(() => checkIapText(config(), { root: bad }), (e) => {
    assert.ok(e instanceof IapTextError);
    assert.match(e.message, /refused before any store call/);
    assert.match(e.message, /de\/display_name\.txt is missing or empty/);
    assert.match(e.message, /de\/description\.txt is missing or empty/);
    assert.match(e.message, /'xx' is no language/);
    return true;
  });
  const good = checkIapText(config(), { root: app({ [PID]: { en: EN } }) });
  assert.equal(good.asc.products[PID]['en-US'].name, EN.name);
});
