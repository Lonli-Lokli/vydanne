// What `pages` and `nominate` have in common: the dry run, --submit, --from-git, and a store that does not answer.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { run as nominate } from '../src/commands/nominate.mjs';
import { run as pages } from '../src/commands/pages.mjs';
import { client, quietly } from './fake-asc.mjs';
import { stateStore } from './fake-state-store.mjs';
import { commit, config, go, inRepo } from './state-store-fixtures.mjs';

test('both: without --apply nothing but reads leaves, --submit included', () => inRepo(null, async () => {
  for (const cmd of [pages, nominate]) {
    const s = stateStore();
    const { result, out } = await go(cmd, s, { submit: true }, false);
    assert.equal(result, true, out);
    assert.match(out, /would POST/);
    assert.deepEqual(s.writes(), []);
  }
}));

test('both: a sending Apple answers with 200 and does not carry out is a failure', () => inRepo(null, async () => {
  for (const cmd of [pages, nominate]) {
    const s = stateStore({ dropWrites: (c) => c.method === 'PATCH' && c.body.data.attributes?.submitted });
    const { result, out } = await go(cmd, s, { submit: true });
    assert.equal(result, false);
    assert.match(out, /it was not sent/);
  }
}));

test('both: a list Apple does not answer is an error, never an empty store', () => inRepo(null, async () => {
  for (const [cmd, route] of [[pages, '/appCustomProductPages'], [nominate, '/v1/nominations']]) {
    const s = stateStore();
    const inner = s.fetchImpl;
    s.fetchImpl = (url, init) => (new URL(url).pathname.endsWith(route) && init.method === 'GET' ? new Response('{"errors":[{"detail":"this key may not"}]}', { status: 403 }) : inner(url, init));
    await assert.rejects(go(cmd, s), /HTTP 403 this key may not/);
    assert.deepEqual(s.writes(), []);
  }
}));

test('--from-git refuses a commit there is not, and a folder that commit does not have', () => inRepo(null, async (put, dir) => {
  commit(dir);
  await assert.rejects(go(pages, stateStore(), { fromGit: 'nope' }), /'nope' is not a commit/);
  const elsewhere = { ...config, productPages: { dir: 'other' } };
  await assert.rejects(quietly(() => pages(elsewhere, client(true), undefined, { fromGit: 'HEAD' })), /there is no other at HEAD/);
}));

test('the command line refuses an option without its value, and one the command would ignore', () => {
  const cli = (...args) => spawnSync(process.execPath, [path.resolve(import.meta.dirname, '../bin/vydanne.mjs'), ...args], { encoding: 'utf8' });
  assert.match(cli('pages', '--from-git', '--apply').stderr, /--from-git needs a value/);
  assert.match(cli('fill', '--submit').stderr, /--submit only works with pages and nominate, not 'fill'/);
});

test('--from-git says so when the old files cannot be unpacked', () => inRepo(null, async (put, dir) => {
  commit(dir);
  put('bin/tar', '#!/bin/sh\nexit 1\n');
  fs.chmodSync('bin/tar', 0o755);
  const s = stateStore();
  await assert.rejects(go(pages, s, { fromGit: 'HEAD' }, true, { PATH: `${path.join(dir, 'bin')}:${process.env.PATH}` }), /could not unpack .* at HEAD/);
  assert.deepEqual(s.writes(), []);
}));
