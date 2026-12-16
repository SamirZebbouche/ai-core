import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync, execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflateRawSync } from 'node:zlib';

const SCRIPT = join(dirname(fileURLToPath(import.meta.url)), '..', 'tools', 'plugin-zip.mjs');

function withRepo(fn) {
  const repo = mkdtempSync(join(tmpdir(), 'kb-plugin-'));
  const git = (...args) => execFileSync('git', ['-c', 'user.name=kb', '-c', 'user.email=kb@example.invalid', ...args], { cwd: repo, stdio: 'pipe' });
  try {
    mkdirSync(join(repo, 'plugin', '.claude-plugin'), { recursive: true });
    mkdirSync(join(repo, 'plugin', 'skills', 'apply'), { recursive: true });
    writeFileSync(join(repo, 'plugin', '.claude-plugin', 'plugin.json'), JSON.stringify({ name: 'ai-core', description: 'd' }));
    writeFileSync(join(repo, 'plugin', 'skills', 'apply', 'SKILL.md'), '---\nname: apply\n---\n');
    writeFileSync(join(repo, 'README.md'), 'outside the plug-in\n');
    git('init', '-q');
    git('add', '.');
    git('commit', '-q', '-m', 'plugin');
    return fn(repo, git);
  } finally {
    rmSync(repo, { recursive: true, force: true });
  }
}

// Minimal zip reader (central directory), enough for the archives `git archive` writes.
function readZip(file) {
  const buf = readFileSync(file);
  const eocd = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  const count = buf.readUInt16LE(eocd + 10);
  let at = buf.readUInt32LE(eocd + 16);
  const entries = {};
  for (let i = 0; i < count; i++) {
    const method = buf.readUInt16LE(at + 10);
    const size = buf.readUInt32LE(at + 20);
    const [nameLen, extraLen, commentLen] = [28, 30, 32].map(o => buf.readUInt16LE(at + o));
    const local = buf.readUInt32LE(at + 42);
    const name = buf.toString('utf8', at + 46, at + 46 + nameLen);
    const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
    const raw = buf.subarray(start, start + size);
    entries[name] = (method === 8 ? inflateRawSync(raw) : raw).toString('utf8');
    at += 46 + nameLen + extraLen + commentLen;
  }
  return entries;
}

const run = repo => spawnSync(process.execPath, [SCRIPT], { cwd: repo, encoding: 'utf8' });

test('Should_ZipThePluginOfTheLastTagUnderItsVersion_When_Run', () => {
  withRepo((repo, git) => {
    git('tag', 'v9.9.9');
    writeFileSync(join(repo, 'plugin', 'skills', 'apply', 'AFTER-TAG.md'), 'later\n');
    git('add', '.');
    git('commit', '-q', '-m', 'after the tag');
    writeFileSync(join(repo, 'plugin', 'skills', 'apply', 'NOT-COMMITTED.md'), 'draft\n');
    const r = run(repo);
    assert.equal(r.status, 0, r.stderr);
    const entries = readZip(join(repo, 'dist', 'ai-core-9.9.9.zip'));
    const names = Object.keys(entries).filter(n => !n.endsWith('/'));
    assert.deepEqual(names.sort(), ['.claude-plugin/plugin.json', 'skills/apply/SKILL.md']);
    assert.match(r.stdout, /dist[\\/]ai-core-9\.9\.9\.zip/);
  });
});

test('Should_WriteTheTagVersionIntoTheZippedManifest_When_Run', () => {
  withRepo((repo, git) => {
    git('tag', 'v9.9.9');
    const r = run(repo);
    assert.equal(r.status, 0, r.stderr);
    const manifest = JSON.parse(readZip(join(repo, 'dist', 'ai-core-9.9.9.zip'))['.claude-plugin/plugin.json']);
    assert.deepEqual(manifest, { name: 'ai-core', version: '9.9.9', description: 'd' });
  });
});

test('Should_FailWithAMessage_When_NoVersionTagExists', () => {
  withRepo(repo => {
    const r = run(repo);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /no v\* tag/);
  });
});

test('Should_FailWithAMessage_When_TheTagHasNoPluginManifest', () => {
  withRepo((repo, git) => {
    git('rm', '-q', '-r', 'plugin');
    git('commit', '-q', '-m', 'no plugin');
    git('tag', 'v9.9.9');
    const r = run(repo);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /plugin\/\.claude-plugin\/plugin\.json/);
  });
});

const zipsIn = repo => (existsSync(join(repo, 'dist')) ? readdirSync(join(repo, 'dist')) : []).sort();

test('Should_ZipTheHighestVersionTag_When_SeveralTagsExist', () => {
  withRepo((repo, git) => {
    git('tag', 'v10.0.0');
    git('commit', '-q', '--allow-empty', '-m', 'later');
    git('tag', 'v9.9.9');
    const r = run(repo);
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(zipsIn(repo), ['ai-core-10.0.0.zip']);
  });
});

test('Should_ZipTheLastTag_When_ItIsNotReachableFromHead', () => {
  withRepo((repo, git) => {
    git('tag', 'v1.0.0');
    git('switch', '-q', '-c', 'side');
    git('commit', '-q', '--allow-empty', '-m', 'squashed away');
    git('tag', 'v2.0.0');
    git('switch', '-q', '-');
    const r = run(repo);
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(zipsIn(repo), ['ai-core-2.0.0.zip']);
  });
});

test('Should_ZipTheGivenTag_When_ATagIsPassed', () => {
  withRepo((repo, git) => {
    git('tag', 'v1.0.0');
    git('commit', '-q', '--allow-empty', '-m', 'later');
    git('tag', 'v2.0.0');
    const r = spawnSync(process.execPath, [SCRIPT, 'v1.0.0'], { cwd: repo, encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(zipsIn(repo), ['ai-core-1.0.0.zip']);
  });
});

test('Should_OverrideAVersionLeftInTheManifest_When_Zipping', () => {
  withRepo((repo, git) => {
    writeFileSync(join(repo, 'plugin', '.claude-plugin', 'plugin.json'), JSON.stringify({ name: 'ai-core', version: '0.1.0' }));
    git('commit', '-q', '-am', 'stale version');
    git('tag', 'v9.9.9');
    const r = run(repo);
    assert.equal(r.status, 0, r.stderr);
    assert.equal(JSON.parse(readZip(join(repo, 'dist', 'ai-core-9.9.9.zip'))['.claude-plugin/plugin.json']).version, '9.9.9');
  });
});
