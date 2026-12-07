---
name: making-tests-pass
description: Makes approved failing tests pass with the simplest production code, then refactors while green, without deleting, skipping, loosening or rewriting the frozen tests. It runs a frozen-test check that flags deleted tests, removed or changed assertions, and added skip or focus markers since the RED commit. Use for the GREEN and REFACTOR steps of TDD, after writing-failing-tests has shown a test fails for the right reason.
---

# Making tests pass (GREEN, then REFACTOR)

Input: a case with status `red` and a recorded base commit. Output: the case `green`, the full suite green, and the frozen tests intact.

## Where this fits

Phase 5 (GREEN and REFACTOR) of the `running-tdd` pipeline: list → design → levels → approval → red → green → review.
- No red case? Load `writing-failing-tests` first.
- After each case, take the next `todo` case back to `writing-failing-tests`. When none are left, load `reviewing-tests`. Load skills with the Skill tool as `tdd-test-design:<name>`, or read `../<name>/SKILL.md` next to this skill's folder. Never ask the user to invoke them.

## Checklist (per case)

```
- [ ] 1. Base commit known; case is red for the right reason
- [ ] 2. Simplest production change written; no test touched
- [ ] 3. Focused test passes
- [ ] 4. Full suite passes (no new failures, no new skips)
- [ ] 5. Frozen check: FROZEN-OK
- [ ] 6. Refactor while green (optional), structural changes only, rerun 3–5
- [ ] 7. Case status → green; next case, or hand off to reviewing-tests
```

## Steps

### 1. Confirm the start

You need the case's RED evidence, and the commit where its test was approved (`--base`). If either is missing, go back to `writing-failing-tests`.

### 2. Write the simplest code that passes

Pick a move from [references/green-moves.md](references/green-moves.md): fake it, obvious implementation, or triangulate.
- Write only what this test needs. No speculative options, no error handling that no test asks for, no "while I'm here" features. Put ideas under "Discovered while coding" in the list.
- **Never edit a frozen test.** If you believe a test is wrong, follow [references/when-a-test-is-wrong.md](references/when-a-test-is-wrong.md): stop, explain, ask.

### 3. Run the focused test

It must pass. If it still fails, fix the production code, not the test.

### 4. Run the full suite

Run the project's full test command, not watch mode and not only the changed file. Compare the result with the failures recorded in recon: there must be no new failures and no new skips. Name every failure by test name.

Then run every other gate CI runs, as recon listed them: lint, format check, type check, build and end-to-end. Formatters and linters also check non-code files you touched (YAML, JSON, Markdown, config), and a red CI on formatting costs a whole round trip. Run the format check on everything you changed, not only on source files.

Slow suites: use focused runs while iterating, but run the full command before marking anything green. If part of it can't run locally (device, hardware, cloud), say exactly what wasn't run.

### 5. Frozen check

```
node <this skill>/scripts/check-frozen-tests.mjs --base <red-commit>
```

- `FROZEN-OK`: continue.
- `FROZEN-BROKEN`: restore the listed tests (`git checkout <red-commit> -- <file>`), then go back to step 2. Use `--allow <path>` only for a change the user approved, and quote their approval in the report.
- `NOTE added test file`: fine if its cases are in the approved list. Otherwise the cases need approval first.
- Without Node or git, diff the test files against the base by hand and look for the same things: deletions, removed assertions, skips.

### 6. Refactor (optional, only while green)

Remove duplication, improve names, extract functions: structure only, no new behavior. Run steps 3–5 after each refactoring. Keep structural changes in separate commits from behavioral ones (Kent Beck's "Tidy First"). See [references/refactoring.md](references/refactoring.md).

### 7. Record

Set the case to `green`. Take the next `todo` case back to `writing-failing-tests`. When none are left, hand off to `reviewing-tests`.

## Gotchas

- AI agents tend to overshoot "minimal" and build features nobody asked for (Kent Beck; Böckeler at martinfowler.com). Every line of production code should trace to a case in the list.
- Changing a test's expected value to match the output is the most common way agents cheat. The frozen check catches changed assertions. Don't look for ways around it.
- Hard-coding the test's literal (`if input == 42 return "x"`) is a legitimate first "fake it" step only if the next case forces the general solution. Make sure the list contains that case.
- Prompts can't stop an agent editing files. For hard enforcement, see [references/enforcement.md](references/enforcement.md).
- Bulk edits are behavior changes: a scripted find-and-replace across files (copy changes, renames, quote styles) can break code strings and tests that a reviewer would never spot. Run every gate after one, and prefer edits that understand the syntax over plain text replacement.
- When a test fails only in the end-to-end or runtime run, suspect the layer between the user and your code (host routing, adapter, build output) before your logic. Fix it where it lives, for example in the host's routing config, and keep the test unchanged.

## Files

| File | Read when |
|---|---|
| [references/green-moves.md](references/green-moves.md) | step 2 |
| [references/when-a-test-is-wrong.md](references/when-a-test-is-wrong.md) | you think a frozen test is wrong |
| [references/refactoring.md](references/refactoring.md) | step 6 |
| [references/enforcement.md](references/enforcement.md) | the user wants guarantees beyond instructions (hooks, CI) |
| `scripts/check-frozen-tests.mjs` | step 5 (run with `--help`; don't read it) |
