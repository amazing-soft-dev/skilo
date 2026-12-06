// Self-tests for the plugin's helper scripts. Run: node --test tests/
// Written before the scripts existed (RED), then the scripts were built to pass them.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync, execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, mkdirSync, rmSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const LINT = join(root, 'skills/building-test-lists/scripts/lint-test-list.mjs');
const FROZEN = join(root, 'skills/making-tests-pass/scripts/check-frozen-tests.mjs');
const DETECT = join(root, 'skills/choosing-test-levels/scripts/detect-test-stack.mjs');
const VALID = readFileSync(join(here, 'fixtures/valid-test-list.md'), 'utf8');

function run(script, args, cwd) {
  const r = spawnSync(process.execPath, [script, ...args], { cwd, encoding: 'utf8' });
  return { code: r.status, out: (r.stdout || '') + (r.stderr || '') };
}
function tmp(prefix) { return mkdtempSync(join(tmpdir(), prefix)); }
function lintText(text) {
  const dir = tmp('tl-');
  const file = join(dir, 'list.md');
  writeFileSync(file, text);
  const r = run(LINT, [file]);
  rmSync(dir, { recursive: true, force: true });
  return r;
}

describe('lint-test-list', () => {
  test('accepts a complete, approved list', () => {
    const r = lintText(VALID);
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /OK/);
  });

  test('rejects duplicate case IDs', () => {
    const r = lintText(VALID.replace('| T4 |', '| T3 |'));
    assert.equal(r.code, 1);
    assert.match(r.out, /duplicate.*T3/i);
  });

  test('rejects an unknown level', () => {
    const r = lintText(VALID.replace('| boundary | unit | high | todo |\n| T4', '| boundary | quantum | high | todo |\n| T4'));
    assert.equal(r.code, 1);
    assert.match(r.out, /level.*quantum/i);
  });

  test('rejects an unknown status', () => {
    const r = lintText(VALID.replace('| high | red |', '| high | maybe |'));
    assert.equal(r.code, 1);
    assert.match(r.out, /status.*maybe/i);
  });

  test('rejects an empty Then cell', () => {
    const r = lintText(VALID.replace('| password form shown |', '|  |'));
    assert.equal(r.code, 1);
    assert.match(r.out, /T3.*then/i);
  });

  test('rejects template placeholders left in', () => {
    const r = lintText(VALID.replace('password form shown', '<observable result>'));
    assert.equal(r.code, 1);
    assert.match(r.out, /placeholder/i);
  });

  test('rejects a rule with no case', () => {
    const r = lintText(VALID.replace('## Cases', '- R4: Admins can reset any password.\n\n## Cases'));
    assert.equal(r.code, 1);
    assert.match(r.out, /R4/);
  });

  test('rejects a case pointing at an undefined rule', () => {
    const r = lintText(VALID.replace('| T4 | R3 |', '| T4 | R9 |'));
    assert.equal(r.code, 1);
    assert.match(r.out, /R9/);
  });

  test('rejects approval while a question is still open', () => {
    const r = lintText(VALID.replace('## Out of scope', '- Q2: Do links work across devices?\n\n## Out of scope'));
    assert.equal(r.code, 1);
    assert.match(r.out, /Q2/);
  });

  test('rejects approval with no approver', () => {
    const r = lintText(VALID.replace('- Approved by: Dana, 2026-12-01', '- Approved by:'));
    assert.equal(r.code, 1);
    assert.match(r.out, /approved by/i);
  });

  test('allows open questions and no approver while draft', () => {
    const draft = VALID.replace('- Status: approved', '- Status: draft')
      .replace('- Approved by: Dana, 2026-12-01', '- Approved by:')
      .replace('## Out of scope', '- Q2: Do links work across devices?\n\n## Out of scope');
    const r = lintText(draft);
    assert.equal(r.code, 0, r.out);
  });

  test('rejects done while a case is not green', () => {
    const r = lintText(VALID.replace('- Status: approved', '- Status: done'));
    assert.equal(r.code, 1);
    assert.match(r.out, /done/i);
  });

  test('warns, without failing, on a vague Then', () => {
    const r = lintText(VALID.replace('password form shown', 'it works correctly'));
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /WARN.*T3/);
  });

  test('fails with usage help when no file is given', () => {
    const r = run(LINT, []);
    assert.equal(r.code, 2);
    assert.match(r.out, /usage/i);
  });
});

describe('check-frozen-tests', () => {
  function repo() {
    const dir = tmp('fz-');
    const git = (...a) => execFileSync('git', a, { cwd: dir, encoding: 'utf8' });
    git('init', '-q');
    git('config', 'user.email', 'selftest@example.invalid');
    git('config', 'user.name', 'selftest');
    git('config', 'commit.gpgsign', 'false');
    mkdirSync(join(dir, 'src'));
    mkdirSync(join(dir, 'tests'));
    writeFileSync(join(dir, 'src/cart.js'), 'export const total = () => 0;\n');
    writeFileSync(join(dir, 'tests/cart.test.js'),
      "import { total } from '../src/cart.js';\n" +
      "test('empty cart totals zero', () => {\n  expect(total([])).toBe(0);\n});\n" +
      "test('one item totals its price', () => {\n  expect(total([{ price: 5 }])).toBe(5);\n});\n");
    writeFileSync(join(dir, 'tests/test_tax.py'), 'def test_tax():\n    assert tax(100) == 20\n');
    git('add', '-A');
    git('commit', '-q', '-m', 'test: red');
    return { dir, git };
  }

  test('passes when only production code changed', () => {
    const { dir } = repo();
    writeFileSync(join(dir, 'src/cart.js'), 'export const total = (i) => i.reduce((s, x) => s + x.price, 0);\n');
    const r = run(FROZEN, ['--base', 'HEAD'], dir);
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /FROZEN-OK/);
  });

  test('fails when a test file is deleted', () => {
    const { dir } = repo();
    unlinkSync(join(dir, 'tests/test_tax.py'));
    const r = run(FROZEN, ['--base', 'HEAD'], dir);
    assert.equal(r.code, 1);
    assert.match(r.out, /deleted.*test_tax\.py/i);
  });

  test('fails when an assertion is removed or changed', () => {
    const { dir } = repo();
    const f = join(dir, 'tests/cart.test.js');
    writeFileSync(f, readFileSync(f, 'utf8').replace('toBe(5)', 'toBeDefined()'));
    const r = run(FROZEN, ['--base', 'HEAD'], dir);
    assert.equal(r.code, 1);
    assert.match(r.out, /assertion/i);
  });

  test('fails when a skip or focus marker is added', () => {
    const { dir } = repo();
    const f = join(dir, 'tests/cart.test.js');
    writeFileSync(f, readFileSync(f, 'utf8').replace("test('one item", "test.skip('one item"));
    const r = run(FROZEN, ['--base', 'HEAD'], dir);
    assert.equal(r.code, 1);
    assert.match(r.out, /skip/i);
  });

  test('fails on a python skip decorator', () => {
    const { dir } = repo();
    const f = join(dir, 'tests/test_tax.py');
    writeFileSync(f, '@pytest.mark.skip\n' + readFileSync(f, 'utf8'));
    const r = run(FROZEN, ['--base', 'HEAD'], dir);
    assert.equal(r.code, 1);
    assert.match(r.out, /skip/i);
  });

  test('allows a new test file but reports it', () => {
    const { dir } = repo();
    writeFileSync(join(dir, 'tests/discount.test.js'), "test('d', () => { expect(1).toBe(1); });\n");
    const r = run(FROZEN, ['--base', 'HEAD'], dir);
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /added.*discount\.test\.js/i);
  });

  test('allows an edit the user approved with --allow', () => {
    const { dir } = repo();
    unlinkSync(join(dir, 'tests/test_tax.py'));
    const r = run(FROZEN, ['--base', 'HEAD', '--allow', 'tests/test_tax.py'], dir);
    assert.equal(r.code, 0, r.out);
  });

  test('exits 2 with usage when --base is missing', () => {
    const { dir } = repo();
    const r = run(FROZEN, [], dir);
    assert.equal(r.code, 2);
    assert.match(r.out, /usage/i);
  });
});

describe('detect-test-stack', () => {
  function project(files) {
    const dir = tmp('ds-');
    for (const [p, body] of Object.entries(files)) {
      mkdirSync(dirname(join(dir, p)), { recursive: true });
      writeFileSync(join(dir, p), body);
    }
    return dir;
  }
  const detect = (dir) => JSON.parse(run(DETECT, [dir, '--json']).out);

  test('detects a vitest web project and its test script', () => {
    const d = detect(project({
      'package.json': JSON.stringify({ scripts: { test: 'vitest run' }, devDependencies: { vitest: '1', '@playwright/test': '1', react: '18' } }),
      'pnpm-lock.yaml': '',
    }));
    const s = d.stacks[0];
    assert.ok(s.runners.includes('vitest'));
    assert.ok(s.runners.includes('playwright'));
    assert.ok(s.commands.includes('pnpm test'));
    assert.equal(s.reference, 'platforms/web.md');
  });

  test('detects an Android app with gradle', () => {
    const d = detect(project({
      'settings.gradle.kts': '',
      'app/build.gradle.kts': 'plugins { id("com.android.application") }',
    }));
    const s = d.stacks.find((x) => x.stack === 'android');
    assert.ok(s, JSON.stringify(d));
    assert.equal(s.reference, 'platforms/android.md');
    assert.ok(s.commands.some((c) => c.includes('testDebugUnitTest')));
  });

  test('detects Flutter', () => {
    const d = detect(project({ 'pubspec.yaml': 'name: app\ndependencies:\n  flutter:\n    sdk: flutter\n' }));
    assert.equal(d.stacks[0].stack, 'flutter');
    assert.ok(d.stacks[0].commands.includes('flutter test'));
  });

  test('detects Go, Rust and Python with uv', () => {
    const d = detect(project({ 'go.mod': 'module x', 'tool/Cargo.toml': '[package]', 'py/pyproject.toml': '[tool.pytest.ini_options]', 'py/uv.lock': '' }));
    const names = d.stacks.map((s) => s.stack);
    assert.ok(names.includes('go') && names.includes('rust') && names.includes('python'), names.join());
    assert.ok(d.stacks.find((s) => s.stack === 'python').commands.includes('uv run pytest'));
  });

  test('detects embedded C via platformio and a Unity game project', () => {
    const d = detect(project({ 'fw/platformio.ini': '[env:esp32]', 'game/ProjectSettings/ProjectVersion.txt': 'm_EditorVersion: 6000.0', 'game/Assets/.keep': '' }));
    const names = d.stacks.map((s) => s.stack);
    assert.ok(names.includes('embedded'), names.join());
    assert.ok(names.includes('unity'), names.join());
  });

  test('detects an Electron desktop app', () => {
    const d = detect(project({ 'package.json': JSON.stringify({ devDependencies: { electron: '30', jest: '29' } }) }));
    assert.equal(d.stacks[0].reference, 'platforms/desktop.md');
  });

  test('ignores node_modules', () => {
    const d = detect(project({ 'node_modules/x/package.json': '{}', 'go.mod': 'module x' }));
    assert.equal(d.stacks.length, 1);
  });

  test('reports nothing found with a hint', () => {
    const r = run(DETECT, [project({ 'notes.txt': 'hi' })]);
    assert.equal(r.code, 0);
    assert.match(r.out, /no test stack/i);
  });
});
