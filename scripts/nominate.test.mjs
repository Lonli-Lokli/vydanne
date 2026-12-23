// `vydanne nominate`: a draft, its sending, and what is refused.
import assert from 'node:assert/strict';
import test from 'node:test';
import { run as nominate } from '../src/commands/nominate.mjs';
import { stateStore } from './fake-state-store.mjs';
import { N, NOMINATION, go, inRepo, refused } from './state-store-fixtures.mjs';

test('nominate: a draft first, then --submit sends that same one; a second run writes nothing', () => inRepo(null, async () => {
  const s = stateStore();
  assert.equal((await go(nominate, s)).result, true);
  assert.equal(s.db.nominations[0].state, 'DRAFT');
  assert.equal(s.db.nominations[0].publishStartDate, '2027-02-01T00:00:00.000Z');
  const { result, out } = await go(nominate, s, { submit: true });
  assert.equal(result, true, out);
  assert.match(out, /SUBMITTED, sent 2026-12-23/);
  assert.equal(s.db.nominations.length, 1);
  const before = s.writes().length;
  await go(nominate, s, { submit: true });
  assert.equal(s.writes().length, before);
}));

test('nominate: under three weeks it warns, and still sends', () => inRepo((put) => put(N, { ...NOMINATION, publishStartDate: '2027-01-05' }), async () => {
  const s = stateStore();
  const { result, out } = await go(nominate, s, { submit: true });
  assert.equal(result, true);
  assert.match(out, /less than 3 weeks away/);
}));

const nom = (o) => (put) => put(N, { ...NOMINATION, ...o });
const at = (o) => { const store = stateStore(); for (const x of [o].flat()) store.add('nominations', { ...NOMINATION, publishStartDate: '2027-02-01T00:00:00Z', ...x }); return { store }; };
const NOMINATION_REFUSALS = {
  'an unknown key': [nom({ note: 'x' }), /"note" is not one of/],
  'no description': [nom({ description: '' }), /"description" is missing/],
  'no date': [nom({ publishStartDate: undefined }), /no nomination without a date, not even a draft/],
  'a description over 1000': [nom({ description: 'x'.repeat(1001) }), /1001 characters, Apple takes 1000/],
  'a type Apple does not have': [nom({ type: 'NEWS' }), /"type" is one of/],
  'a flag that is no boolean': [nom({ hasInAppEvents: 'no' }), /"hasInAppEvents" is true or false/],
  'a list that is no list': [nom({ locales: 'en-GB' }), /"locales" is a list/],
  'an unknown device': [nom({ deviceFamilies: ['PHONE'] }), /"PHONE" is not one of/],
  'an unknown language': [nom({ locales: ['de'] }), /"de" is not an App Store language/],
  'a link that is no link': [nom({ supplementalMaterialsUris: ['x'] }), /"x" is not a link/],
  'six links': [nom({ supplementalMaterialsUris: Array(6).fill('https://example.com') }), /more than 5 links/],
  'a date that is no date': [nom({ publishStartDate: 'soon' }), /"publishStartDate" is not a date/],
  'a date in the past': [nom({ publishStartDate: '2026-12-01' }), /has passed/],
  'an end that is no date': [nom({ publishEndDate: 'later' }), /"publishEndDate" is not a date/],
  'an end before the start': [nom({ publishEndDate: '2027-01-01' }), /is before "publishStartDate"/],
  'a file that is not JSON': [(put) => put(N, '{'), /could not be read/],
  'two files with one name': [(put) => put('fastlane/nominations/b.json', NOMINATION), /another file here has the name/],
  '--only naming no file': [null, /there is no .*nope/, { only: 'nope' }],
  'a name Apple has twice': [null, /more than one nomination named/, at([{ state: 'DRAFT' }, { state: 'DRAFT' }])],
  'an archived one': [null, /archived, which is final/, at({ state: 'ARCHIVED' })],
  'another type after sending': [null, /does not let the type change/, { ...at({ state: 'SUBMITTED', type: 'NEW_CONTENT' }), submit: true }],
  'a change to a sent one without --submit': [null, /already sent, and Apple's editors would see/, at({ state: 'SUBMITTED', description: 'Old.' })],
};
for (const [what, [edit, why, opts]] of Object.entries(NOMINATION_REFUSALS)) test(`nominate refuses ${what}`, () => refused(nominate, edit, why, opts));

test('nominate: what Apple did not keep is said, and it is not sent', () => inRepo(null, async () => {
  const s = stateStore();
  await go(nominate, s);
  s.db.nominations[0].description = 'Old.';
  const inner = s.fetchImpl;
  s.fetchImpl = (url, init) => (init?.method === 'PATCH' && init.body.includes('description') ? new Response('{}', { status: 200 }) : inner(url, init));
  const { result, out } = await go(nominate, s, { submit: true });
  assert.equal(result, false);
  assert.match(out, /read back, still different: description/);
  assert.equal(s.db.nominations[0].state, 'DRAFT');
}));
