#!/usr/bin/env node
// Validates a test list written from assets/test-list-template.md.
// Usage: node lint-test-list.mjs <test-list.md>
// Exit codes: 0 = no errors (warnings may be printed), 1 = errors found, 2 = usage or read error.
import { readFileSync } from 'node:fs';

const LEVELS = ['unit', 'component', 'integration', 'contract', 'e2e', 'manual'];
const PRIORITIES = ['high', 'medium', 'low'];
const CASE_STATUSES = ['todo', 'red', 'green', 'blocked', 'dropped'];
// Case IDs: T1, T2... or, when a large spec is split into several lists, an area prefix: AUTH-T1.
const CASE_ID = /^(?:[A-Z][A-Z0-9]*-)?T\d+$/;
const LIST_STATUSES = ['draft', 'approved', 'done'];
const REQUIRED_COLUMNS = ['id', 'rule', 'given', 'when', 'then', 'technique', 'level', 'priority', 'status'];
// A Then cell must name something a test can observe. These phrases name nothing.
const VAGUE_THEN = /\b(works|correctly|properly|as expected|should work|is handled|fine|ok)\b/i;
// Quoted UI text, code spans, literals and paths are exact observables, so they are never vague:
// "How it works", `/how-it-works`, ["a","b"], {x: 1}.
const LITERALS = /"[^"]*"|'[^']*'|`[^`]*`|\[[^\]]*\]|\{[^}]*\}|\S*[/\\]\S*|\S+-\S+/g;
const isVague = (then) => VAGUE_THEN.test(then.replace(LITERALS, ' '));
const PLACEHOLDER = /<[^>]+>/;

const file = process.argv[2];
if (!file || file === '--help' || file === '-h') {
  console.error('Usage: node lint-test-list.mjs <test-list.md>\nChecks a test list against the building-test-lists template.');
  process.exit(2);
}

let text;
try {
  text = readFileSync(file, 'utf8');
} catch (e) {
  console.error(`Cannot read ${file}: ${e.message}`);
  process.exit(2);
}

const lines = text.split(/\r?\n/);
const errors = [];
const warnings = [];
const err = (line, msg) => errors.push(`ERROR line ${line}: ${msg}`);
const warn = (line, msg) => warnings.push(`WARN line ${line}: ${msg}`);

// Split the document into sections by "## " headings.
const sections = {};
let current = '_head';
lines.forEach((raw, i) => {
  const h = raw.match(/^##\s+(.+?)\s*$/);
  if (h) { current = h[1].toLowerCase(); sections[current] = []; return; }
  (sections[current] ||= []).push({ text: raw, line: i + 1 });
});
const head = sections._head || [];

if (!lines.some((l) => /^#\s+Test list:\s*\S/.test(l))) err(1, 'missing title "# Test list: <feature>"');

const field = (name) => head.find((l) => new RegExp(`^-\\s*${name}:`, 'i').test(l.text));
const fieldValue = (f) => (f ? f.text.replace(/^-\s*[^:]+:\s*/, '').trim() : '');

const statusLine = field('Status');
const listStatus = fieldValue(statusLine).toLowerCase();
if (!statusLine) err(1, 'missing "- Status:" line');
else if (!LIST_STATUSES.includes(listStatus)) err(statusLine.line, `list status "${listStatus}" is not one of ${LIST_STATUSES.join(', ')}`);

const approved = listStatus === 'approved' || listStatus === 'done';
const approver = field('Approved by');
if (approved && (!approver || !fieldValue(approver) || PLACEHOLDER.test(fieldValue(approver)))) {
  err(approver ? approver.line : 1, 'status is approved/done but "Approved by:" has no name and date');
}

// Rules
const ruleIds = new Map();
for (const l of sections.rules || []) {
  const m = l.text.match(/^-\s*(R\d+)\s*:\s*(.*)$/);
  if (!m) continue;
  if (ruleIds.has(m[1])) err(l.line, `duplicate rule ${m[1]}`);
  ruleIds.set(m[1], l.line);
  if (PLACEHOLDER.test(m[2])) err(l.line, `rule ${m[1]} still has a template placeholder`);
}

// Cases table
const caseLines = (sections.cases || []).filter((l) => l.text.trim().startsWith('|'));
const cells = (t) => t.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
if (caseLines.length < 2) {
  err(1, 'missing "## Cases" table');
} else {
  const header = cells(caseLines[0].text).map((c) => c.toLowerCase());
  const col = Object.fromEntries(REQUIRED_COLUMNS.map((c) => [c, header.indexOf(c)]));
  // Optional column for specs delivered in several issues or PRs.
  col.delivered = header.indexOf('delivered by');
  const blockedIds = new Set(
    (sections.blocked || []).map((l) => l.text.match(/^-\s*([A-Z0-9-]+)\s*:\s*\S/)).filter(Boolean).map((m) => m[1]),
  );
  const missing = REQUIRED_COLUMNS.filter((c) => col[c] < 0);
  if (missing.length) err(caseLines[0].line, `Cases table is missing columns: ${missing.join(', ')}`);
  else {
    const seen = new Set();
    const rulesUsed = new Set();
    const rows = caseLines.slice(1).filter((l) => !/^\|?\s*:?-{3,}/.test(l.text.trim()));
    if (!rows.length) err(caseLines[0].line, 'Cases table has no rows');
    for (const row of rows) {
      const c = cells(row.text);
      const get = (k) => (c[col[k]] ?? '').trim();
      const id = get('id');
      const tag = id || `row at line ${row.line}`;
      if (!CASE_ID.test(id)) err(row.line, `case ID "${id}" must look like T1, T2... (or AREA-T1 in a split list)`);
      if (seen.has(id)) err(row.line, `duplicate case ID ${id}`);
      seen.add(id);
      if (c.some((x) => PLACEHOLDER.test(x))) err(row.line, `${tag} still has a template placeholder`);
      for (const k of ['given', 'when', 'then', 'technique']) {
        if (!get(k)) err(row.line, `${tag}: ${k} is empty`);
      }
      const level = get('level').toLowerCase();
      if (!LEVELS.includes(level)) err(row.line, `${tag}: level "${level}" is not one of ${LEVELS.join(', ')}`);
      const prio = get('priority').toLowerCase();
      if (!PRIORITIES.includes(prio)) err(row.line, `${tag}: priority "${prio}" is not one of ${PRIORITIES.join(', ')}`);
      const status = get('status').toLowerCase();
      if (!CASE_STATUSES.includes(status)) err(row.line, `${tag}: status "${status}" is not one of ${CASE_STATUSES.join(', ')}`);
      if (listStatus === 'done' && status !== 'green' && status !== 'dropped') {
        err(row.line, `list status is done but ${tag} is "${status}" (must be green or dropped)`);
      }
      if (status === 'blocked' && !blockedIds.has(id)) {
        err(row.line, `${tag} is blocked but has no "- ${id}: <what it waits for>" line under ## Blocked`);
      }
      if (col.delivered >= 0 && status !== 'dropped' && !get('delivered')) {
        warn(row.line, `${tag}: Delivered by is empty; name the issue, PR or milestone that ships it`);
      }
      for (const r of get('rule').split(/[,\s]+/).filter(Boolean)) {
        rulesUsed.add(r);
        if (ruleIds.size && !ruleIds.has(r)) err(row.line, `${tag} points at rule ${r}, which is not defined under ## Rules`);
      }
      if (isVague(get('then'))) warn(row.line, `${tag}: Then "${get('then')}" is vague; name the exact observable result`);
    }
    for (const [r, line] of ruleIds) {
      if (!rulesUsed.has(r)) err(line, `rule ${r} has no case; every rule needs at least one example`);
    }
  }
}

// Open questions block approval.
if (approved) {
  for (const l of sections['open questions'] || []) {
    const m = l.text.match(/^-\s*(Q\d+)\s*:/);
    if (!m) continue;
    const answer = l.text.match(/Answer:\s*(.*)$/i);
    if (!answer || !answer[1].trim() || PLACEHOLDER.test(answer[1])) {
      err(l.line, `${m[1]} is still open; answer it or set Status back to draft`);
    }
  }
}

for (const w of warnings) console.log(w);
for (const e of errors) console.log(e);
if (errors.length) {
  console.log(`FAIL: ${errors.length} error(s), ${warnings.length} warning(s) in ${file}`);
  process.exit(1);
}
console.log(`OK: ${file} (${warnings.length} warning(s))`);
