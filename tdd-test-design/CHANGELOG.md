# Changelog

## 0.2.0

### One entry point
- `running-tdd` is now the single entry point. Name phases (`plan`, `list`, `design`, `levels`, `red`, `green`, `next`, `review`, `trace`, `all`) or describe them in plain words, and it runs just those, in pipeline order.
- The orchestrator and every micro-skill load their siblings themselves: with the Skill tool, or from `../<name>/SKILL.md` for folder installs. Each micro-skill has a "Where this fits" section: it does its phase, then carries on if the user asked for more. Nobody has to invoke several skills in one chat.

### New
- `reviewing-tests/scripts/trace-cases.mjs`: maps test-list case IDs to the test files that name them. It fails on red or green cases with no test, and warns on unknown IDs and dropped cases that still have tests. Supports several lists, area-prefixed IDs and `--json`.
- Test lists: `blocked` case status with a `## Blocked` section; optional `Delivered by` column; area-prefixed IDs (`AUTH-T1`) for lists split across files; `degraded` and `guard` techniques.
- Modes: "test plan only" and "large spec delivered in several pieces".
- Gate A: approval of just the changed cases when a decision changes after approval.

### Guidance added
- The full suite means every CI gate (lint, format, type check, unit, build, e2e), including formatting of non-code files.
- The runtime seam: host and adapter behavior (routing, methods, redirects, headers) needs a test on the production build through the real runtime or its emulator.
- Functional core, thin shell, for code that reads platform globals.
- Harness traps: test runners reusing a stale server from another worktree, stale builds, hand-copied target lists for cross-cutting checks.
- Web: wait for hydration readiness, test the no-script path on purpose, scope locators, never regex raw HTML, assert exact final URLs, parameterize viewports.
- Risk checklist: secrets in responses and logs, rate limits and bot traps, degraded capabilities, the host layer, content and reference integrity.
- Test anatomy: case IDs in test names, scoped queries, anchored negative assertions. Gotchas about shell-edited test code and bulk text replacement.

### Fixed
- The lint's vague-Then warning no longer fires on quoted UI text, code spans, literals or paths ("How it works", `/how-it-works`), or on "work" used as a noun.
