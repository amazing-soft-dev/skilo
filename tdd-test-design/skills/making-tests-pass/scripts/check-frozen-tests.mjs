#!/usr/bin/env node
// Checks that approved (frozen) tests were not weakened since the RED commit.
// Usage: node check-frozen-tests.mjs --base <git-ref> [--allow <path>]... [--test-pattern <regex>]...
//   --base          commit where the failing tests were approved (e.g. the "test: ..." RED commit)
//   --allow         a test file the user explicitly allowed to change (repeatable)
//   --test-pattern  extra regex for test file paths, for unusual layouts (repeatable)
// Compares the working tree (staged, unstaged and untracked files) with --base.
// Exit codes: 0 = frozen tests intact, 1 = violations, 2 = usage or git error.
import { execFileSync } from 'node:child_process';

const args = process.argv.slice(2);
const opt = { base: null, allow: [], patterns: [] };
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--base') opt.base = args[++i];
  else if (a === '--allow') opt.allow.push(norm(args[++i] || ''));
  else if (a === '--test-pattern') opt.patterns.push(new RegExp(args[++i]));
  else if (a === '--help' || a === '-h') usage(0);
  else usage(2, `Unknown argument: ${a}`);
}
if (!opt.base) usage(2, 'Missing --base <git-ref>.');

function usage(code, msg) {
  if (msg) console.error(msg);
  console.error('Usage: node check-frozen-tests.mjs --base <git-ref> [--allow <path>]... [--test-pattern <regex>]...');
  process.exit(code);
}
function norm(p) { return p.replace(/\\/g, '/').replace(/^\.\//, ''); }
function git(...a) {
  try {
    return execFileSync('git', ['-c', 'core.quotepath=off', ...a], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  } catch (e) {
    console.error(`git ${a.join(' ')} failed: ${(e.stderr || e.message).toString().trim()}`);
    process.exit(2);
  }
}

// Test files by common conventions across ecosystems.
const TEST_PATH = [
  /(^|\/)(tests?|__tests__|spec|specs|androidTest|testDebug|integration_test|Tests|UITests|test_driver)\//,
  /(^|\/)test_[^/]+\.py$/, /_test\.(py|go|dart|exs|c|cc|cpp)$/,
  /\.(test|spec)\.[cm]?[jt]sx?$/, /(Test|Tests|Spec|IT)\.(java|kt|kts|swift|cs|scala|groovy)$/,
  /_spec\.rb$/, /Test\.php$/, /(^|\/)test[^/]*\.(c|cc|cpp)$/,
];
const isTest = (p) => TEST_PATH.some((r) => r.test(p)) || opt.patterns.some((r) => r.test(p));

// Lines that assert something. Removing or changing one weakens the test.
const ASSERTION = /\b(assert\w*|expect\w*|XCTAssert\w*|#expect|#require|should|verify|assertThat|QCOMPARE|QVERIFY|TEST_ASSERT\w*|CHECK\w*|REQUIRE\w*|EXPECT_\w+|ASSERT_\w+|t\.(Error|Errorf|Fatal|Fatalf)|toBe\w*|toEqual|toHave\w*|toMatch\w*|toThrow\w*|must\w*)\b/;
// Markers that skip, disable or focus tests (focus silently drops the others).
const SKIP = /(\.(skip|only|todo)\s*\(|\b(xit|xdescribe|xtest|fit|fdescribe)\s*\(|@pytest\.mark\.(skip|xfail)|@unittest\.skip|@(Ignore|Disabled)\b|\bt\.Skip(Now|f)?\s*\(|#\[ignore\]|XCTSkip|\.disabled\s*\(|\bQSKIP\b|\bTEST_IGNORE\b|\[Ignore|Skip\s*=\s*"|\bpending\s*\(|\bmarkTestSkipped\b|\bskip\s*:\s*true)/;

git('rev-parse', '--verify', `${opt.base}^{commit}`);

const changes = [];
for (const line of git('diff', '--name-status', '-M', opt.base, '--').split('\n').filter(Boolean)) {
  const [status, a, b] = line.split('\t');
  changes.push({ status: status[0], path: norm(b || a), from: norm(a) });
}
for (const p of git('ls-files', '--others', '--exclude-standard').split('\n').filter(Boolean)) {
  changes.push({ status: 'A', path: norm(p), from: norm(p) });
}

const violations = [];
const notes = [];
for (const c of changes) {
  if (!isTest(c.path) && !isTest(c.from)) continue;
  if (opt.allow.includes(c.path) || opt.allow.includes(c.from)) { notes.push(`allowed by user: ${c.path}`); continue; }
  if (c.status === 'A') { notes.push(`added test file: ${c.path} (new cases need the user's approval in the test list)`); continue; }
  if (c.status === 'D') { violations.push(`deleted test file: ${c.path}`); continue; }
  if (c.status === 'R') notes.push(`renamed test file: ${c.from} -> ${c.path}`);
  const diff = git('diff', '-U0', opt.base, '--', c.path, ...(c.from !== c.path ? [c.from] : []));
  const removed = [];
  const added = [];
  for (const l of diff.split('\n')) {
    if (l.startsWith('---') || l.startsWith('+++')) continue;
    if (l.startsWith('-')) removed.push(l.slice(1).trim());
    else if (l.startsWith('+')) added.push(l.slice(1).trim());
  }
  const addedSet = new Set(added);
  for (const r of removed) {
    if (ASSERTION.test(r) && !addedSet.has(r)) violations.push(`assertion removed or changed in ${c.path}: ${r}`);
  }
  const removedSet = new Set(removed);
  for (const a of added) {
    if (SKIP.test(a) && !removedSet.has(a)) violations.push(`skip/focus marker added in ${c.path}: ${a}`);
  }
  if (removed.length || added.length) notes.push(`edited test file: ${c.path} (-${removed.length}/+${added.length} lines; say why in the report)`);
}

for (const n of notes) console.log(`NOTE ${n}`);
for (const v of violations) console.log(`VIOLATION ${v}`);
if (violations.length) {
  console.log(`FROZEN-BROKEN: ${violations.length} violation(s) since ${opt.base}. Restore the tests, or ask the user and rerun with --allow <path>.`);
  process.exit(1);
}
console.log(`FROZEN-OK: no frozen test was deleted, skipped or had an assertion changed since ${opt.base}.`);
