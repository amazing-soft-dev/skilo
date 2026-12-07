#!/usr/bin/env node
// Traces test-list case IDs to the test files that name them.
// Usage: node trace-cases.mjs --list <test-list.md> [--list <another.md>] [--json] <test paths...>
// A test "names" a case when its file contains the case ID as a whole token, for example
// test('T7: refuses an expired link') or pytest.param(..., id="T7-expired").
// Exit codes: 0 = every red/green case has a test, 1 = gaps found, 2 = usage or read error.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, extname, basename, sep } from 'node:path';

const USAGE = `Usage: node trace-cases.mjs --list <test-list.md> [--list <more.md>] [--json] <test paths...>

Maps every case ID in the test list(s) to the test files that mention it.
  GAP      a red or green case that no test names (fails the run)
  WARN     an ID used in tests but defined in no list, or a dropped case that still has a test
  Not started: todo or blocked cases with no test yet (information only)
Put the case ID in each test's name or parameter ID so this check can see it.`;

const SKIP_DIRS = new Set([
  'node_modules', '.git', 'dist', 'build', 'out', 'coverage', '.next', '.nuxt', '.astro', '.svelte-kit',
  'target', 'vendor', 'Pods', '.venv', 'venv', '__pycache__', '.gradle', 'test-results', 'playwright-report',
  '.wrangler', '.turbo', 'DerivedData', 'bin', 'obj',
]);
const CODE_EXT = new Set([
  '.js', '.mjs', '.cjs', '.jsx', '.ts', '.mts', '.cts', '.tsx', '.vue', '.svelte', '.astro', '.py', '.rb', '.go',
  '.rs', '.java', '.kt', '.kts', '.swift', '.cs', '.fs', '.vb', '.dart', '.php', '.ex', '.exs', '.scala', '.c',
  '.cc', '.cpp', '.h', '.hpp', '.m', '.mm', '.lua', '.gd', '.feature', '.robot', '.sh', '.bats', '.ps1',
]);
const TEST_NAME = /(^|[._-])(test|tests|spec|specs)([._-]|$)|Tests?\.[A-Za-z]+$|^test_/i;
const TEST_DIR = /^(tests?|__tests__|specs?|e2e|integration_tests?|androidTest|testFixtures|Tests|UITests)$/i;
const TOKEN = /(?<![A-Za-z0-9-])(?:[A-Z][A-Z0-9]*-)?T\d+(?![A-Za-z0-9])/g;

const args = process.argv.slice(2);
const lists = [];
const paths = [];
let json = false;
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--help' || a === '-h') { console.log(USAGE); process.exit(0); }
  else if (a === '--json') json = true;
  else if (a === '--list') { if (!args[i + 1]) { console.error(USAGE); process.exit(2); } lists.push(args[++i]); }
  else paths.push(a);
}
if (!lists.length) { console.error(USAGE); process.exit(2); }
if (!paths.length) paths.push('.');

// Read case IDs and statuses from each list's "## Cases" table.
const cases = new Map(); // id -> { status, list }
for (const file of lists) {
  let text;
  try { text = readFileSync(file, 'utf8'); } catch (e) { console.error(`Cannot read ${file}: ${e.message}`); process.exit(2); }
  let inCases = false;
  let header = null;
  for (const raw of text.split(/\r?\n/)) {
    const h = raw.match(/^##\s+(.+?)\s*$/);
    if (h) { inCases = h[1].toLowerCase() === 'cases'; header = null; continue; }
    if (!inCases || !raw.trim().startsWith('|')) continue;
    const cells = raw.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
    if (!header) { header = cells.map((c) => c.toLowerCase()); continue; }
    if (/^:?-{3,}/.test(cells[0])) continue;
    const id = cells[header.indexOf('id')];
    const status = (cells[header.indexOf('status')] || '').toLowerCase();
    if (id && /^(?:[A-Z][A-Z0-9]*-)?T\d+$/.test(id)) cases.set(id, { status, list: file });
  }
}
if (!cases.size) { console.error(`No cases found in ${lists.join(', ')} (expected a "## Cases" table with ID and Status columns)`); process.exit(2); }
const prefixOf = (id) => (id.includes('-') ? id.slice(0, id.lastIndexOf('-') + 1) : '');
const knownPrefixes = new Set([...cases.keys()].map(prefixOf));

// Collect test files.
const files = [];
function walk(p, underTestDir) {
  let st;
  try { st = statSync(p); } catch { return; }
  if (st.isDirectory()) {
    const name = basename(p);
    if (SKIP_DIRS.has(name)) return;
    const inTests = underTestDir || TEST_DIR.test(name);
    for (const child of readdirSync(p)) walk(join(p, child), inTests);
  } else if (CODE_EXT.has(extname(p).toLowerCase()) && (underTestDir || TEST_NAME.test(basename(p)))) {
    files.push(p);
  }
}
for (const p of paths) {
  let st;
  try { st = statSync(p); } catch { console.error(`Cannot read ${p}`); process.exit(2); }
  if (st.isFile()) files.push(p); else walk(p, false);
}

// Find case IDs in test files.
const covered = {};
const unknown = {};
const rel = (f) => relative(process.cwd(), f).split(sep).join('/') || f;
for (const f of files) {
  const text = readFileSync(f, 'utf8');
  for (const id of new Set(text.match(TOKEN) || [])) {
    if (cases.has(id)) (covered[id] ||= []).push(rel(f));
    else if (knownPrefixes.has(prefixOf(id))) (unknown[id] ||= []).push(rel(f));
  }
}

const gaps = [];
const notStarted = [];
const droppedWithTests = {};
for (const [id, { status }] of cases) {
  const has = Boolean(covered[id]);
  if (status === 'dropped') { if (has) droppedWithTests[id] = covered[id]; continue; }
  if (!has && (status === 'red' || status === 'green')) gaps.push(id);
  else if (!has) notStarted.push(id);
}

if (json) {
  console.log(JSON.stringify({ lists, testFiles: files.length, gaps, covered, notStarted, unknown, droppedWithTests }, null, 2));
  process.exit(gaps.length ? 1 : 0);
}

for (const id of gaps) console.log(`GAP ${id} (${cases.get(id).status}): no test file names this case`);
for (const [id, where] of Object.entries(unknown)) console.log(`WARN ${id}: used in ${where.join(', ')} but defined in no list`);
for (const [id, where] of Object.entries(droppedWithTests)) console.log(`WARN ${id} is dropped but still has a test: ${where.join(', ')}`);
if (notStarted.length) console.log(`Not started (todo or blocked, no test yet): ${notStarted.join(', ')}`);
const live = [...cases].filter(([, c]) => c.status !== 'dropped');
const named = live.filter(([id]) => covered[id]).length;
console.log(`${named}/${live.length} cases named by ${files.length} test file(s)`);
if (gaps.length) { console.log(`TRACE-FAIL: ${gaps.length} red/green case(s) with no test`); process.exit(1); }
console.log('TRACE-OK');
