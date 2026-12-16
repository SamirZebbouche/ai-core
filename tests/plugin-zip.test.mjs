import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync, execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT = join(dirname(fileURLToPath(import.meta.url)), '..', 'tools', 'plugin-zip.mjs');

function withRepo(fn) {
  const repo = mkdtempSync(join(tmpdir(), 'kb-plugin-'));
  const git = (...args) => execFileSync('git', ['-c', 'user.name=kb', '-c', 'user.email=kb@example.invalid', ...args], { cwd: repo, stdio: 'pipe' });
  try {
    mkdirSync(join(repo, 'plugin', '.claude-plugin'), { recursive: true });
    mkdirSync(join(repo, 'plugin', 'skills', 'apply'), { recursive: true });
    writeFileSync(join(repo, 'plugin', '.claude-plugin', 'plugin.json'), JSON.stringify({ name: 'ai-core', version: '9.9.9' }));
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

test('Should_ZipTheCommittedPluginFolderUnderItsVersion_When_Run', () => {
  withRepo(repo => {
    writeFileSync(join(repo, 'plugin', 'skills', 'apply', 'NOT-COMMITTED.md'), 'draft\n');
    const r = spawnSync(process.execPath, [SCRIPT], { cwd: repo, encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    const zip = join(repo, 'dist', 'ai-core-9.9.9.zip');
    assert.ok(existsSync(zip), r.stdout);
    const names = readFileSync(zip).toString('latin1');
    assert.match(names, /\.claude-plugin\/plugin\.json/);
    assert.match(names, /skills\/apply\/SKILL\.md/);
    assert.doesNotMatch(names, /plugin\/skills/, 'entries are relative to the plug-in folder');
    assert.doesNotMatch(names, /README\.md|NOT-COMMITTED/);
    assert.match(r.stdout, /dist[\\/]ai-core-9\.9\.9\.zip/);
  });
});

test('Should_FailWithAMessage_When_PluginManifestIsMissing', () => {
  withRepo((repo, git) => {
    git('rm', '-q', '-r', 'plugin');
    git('commit', '-q', '-m', 'no plugin');
    const r = spawnSync(process.execPath, [SCRIPT], { cwd: repo, encoding: 'utf8' });
    assert.equal(r.status, 1);
    assert.match(r.stderr, /plugin\/\.claude-plugin\/plugin\.json/);
  });
});
