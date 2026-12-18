// Shared by iap-wiring.test.mjs and iap-diff.test.mjs (kirunak vydanne/iap-text S-5): an app folder with purchase
// files, and runners that put a command in that folder behind the recorded fakes, through the REAL clients. Not a test.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { withStore, quietly, client } from './fake-asc.mjs';
import { withPlayStore, playClient } from './fake-play.mjs';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const PID = 'app.kupalinka.katyafm.full';
export const LIVE = { name: 'The full version', description: 'Every class at any length, paid once.' };
export const DE = { name: 'Die Vollversion', description: 'Jede Stunde in jeder Länge, einmal bezahlt.' };
export const CHANGED = { ...LIVE, description: 'Every class, any length, paid once.' };
export const config = { bundleId: 'app.kupalinka.katyafm', primaryLocale: 'en-GB', platforms: ['IOS'], google: { defaultLocale: 'en-GB', metadataDir: 'fastlane/metadata/android' } };

/** An app folder whose purchase files are `{ [productId]: { [folder]: { name, description } } }`. */
export function app(products = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'vydanne-iap-wiring-'));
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

/** Runs `fn` in `root`, as bin does in an app's folder: the commands read fastlane/iap from the working directory. */
export async function inApp(root, fn) {
  const cwd = process.cwd();
  process.chdir(root);
  try { return await fn(); } finally { process.chdir(cwd); }
}
export const asc = (s, root, fn, { apply = false } = {}) => {
  const c = client(!apply);
  return inApp(root, () => withStore(s, () => quietly(() => fn(c)))).then(({ result, out }) => ({ result, out, c }));
};
export const play = (s, root, fn, { apply = false } = {}) => {
  const c = playClient(!apply);
  return inApp(root, () => withPlayStore(s, () => quietly(() => fn(c)))).then(({ result, out }) => ({ result, out, c }));
};
export const writes = (s) => s.calls.filter((x) => x.method !== 'GET');

