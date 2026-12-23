// What the tests of `pages` and `nominate` share: a folder with one page and one nomination in it, and a run through the
// real client on a store that keeps state (fake-state-store.mjs). Not a test file itself.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { client, quietly, withStore } from './fake-asc.mjs';
import { stateStore } from './fake-state-store.mjs';

export const png = (r, width = 1320, height = 2868) => sharp({ create: { width, height, channels: 3, background: { r, g: 90, b: 90 } } }).png().toBuffer();
export const [RED, BLUE, SMALL] = [await png(200), await png(10), await png(10, 100, 100)];
export const config = { bundleId: 'app.example', platforms: ['IOS'] };
const NOW = Date.parse('2026-12-23T00:00:00Z');

/** Run in a folder of its own holding one page and one nomination; `edit(put, dir)` changes it first. */
export async function inRepo(edit, fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vydanne-test-'));
  const back = process.cwd();
  const put = (f, data) => { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.writeFileSync(path.join(dir, f), typeof data === 'string' || Buffer.isBuffer(data) ? data : JSON.stringify(data)); };
  put(`${P}/page.json`, { name: 'Exam' });
  put(`${P}/en-GB/promotional_text.txt`, 'Pass it.\n');
  put(`${P}/en-GB/keywords.txt`, 'cards, exam');
  put(`${P}/en-GB/iphone69_01.png`, RED);
  put(`${P}/de-DE/promotional_text.txt`, 'Besteh sie.');
  put(`${P}/de-DE/iphone69_01.png`, RED);
  put(N, NOMINATION);
  process.chdir(dir);
  try { await edit?.(put, dir); return await fn(put, dir); } finally { process.chdir(back); fs.rmSync(dir, { recursive: true, force: true }); }
}
export const P = 'fastlane/product-pages/exam';
export const N = 'fastlane/nominations/spring.json';
export const NOMINATION = { name: 'Spring', type: 'APP_ENHANCEMENTS', description: 'A new screen.', publishStartDate: '2027-02-01', locales: ['en-GB', 'de-DE'] };
export const go = (cmd, s, opts = {}, apply = true, env = {}) => withStore(s, () => quietly(() => cmd(config, client(!apply), undefined, { now: NOW, delayMs: 0, tries: 1, ...opts })), env);
export const commit = (dir) => { for (const a of [['init', '-q'], ['add', '.'], ['-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', 'commit', '-qm', 'x', '--no-verify']]) execFileSync('git', a, { cwd: dir }); };
export const newest = (s) => s.db.versions.at(-1);
export const locale = (s, v, code) => s.db.locs.find((l) => l.version === v.id && l.locale === code);

/** The run is refused, says why, and not one write left the process. */
export async function refused(cmd, edit, why, { store = stateStore(), ...opts } = {}) {
  await inRepo(edit, async () => {
    const { result, out } = await go(cmd, store, opts);
    assert.match(out, why);
    assert.equal(result, false);
    assert.deepEqual(store.writes(), []);
  });
}
