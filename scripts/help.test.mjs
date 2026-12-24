// `vydanne <command> --help`: every command explains itself, with no config, and is not run.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { COMMAND_NAMES } from '../src/registry.mjs';

const BIN = fileURLToPath(new URL('../bin/vydanne.mjs', import.meta.url));
const empty = fs.mkdtempSync(path.join(os.tmpdir(), 'vydanne-help-'));
const run = (...args) => spawnSync(process.execPath, [BIN, ...args], { cwd: empty, encoding: 'utf8' });

test('every command has its own help, in a folder with no config', () => {
  for (const name of COMMAND_NAMES) {
    const { status, stdout, stderr } = run(name, '--help');
    assert.equal(status, 0, `${name}: ${stderr}`);
    assert.match(stdout, new RegExp(`^usage: vydanne ${name} `));
    assert.ok(!stdout.includes('credentials: env'), `${name} has no part of its own in the usage text`);
  }
});

test('pages and nominate name the options that send', () => {
  assert.match(run('pages', '--help').stdout, /--submit[\s\S]*--only[\s\S]*--from-git/);
  assert.match(run('nominate', '-h').stdout, /--submit[\s\S]*--only[\s\S]*--from-git/);
});

test('--help wins over options that would write or be refused', () => {
  const { status, stdout } = run('pages', '--submit', '--apply', '--only', '--help');
  assert.equal(status, 0);
  assert.match(stdout, /A dry run unless you add --apply/);
});

test('help alone, and for a name that is no command, is the whole text', () => {
  for (const args of [['help'], ['--help'], ['nothing', '--help']]) assert.match(run(...args).stdout, /credentials: env/);
  assert.equal(run('help', 'pages').stdout, run('pages', '--help').stdout);
});

test('the example config and the getting-started guide name both new blocks', () => {
  for (const f of ['vydanne.config.example.mjs', 'GETTING_STARTED.md']) {
    const text = fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
    for (const key of ['productPages', 'nominations']) assert.ok(text.includes(key), `${f} does not mention ${key}`);
  }
});
