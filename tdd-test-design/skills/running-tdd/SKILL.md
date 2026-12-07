---
name: running-tdd
description: Orchestrates test-first development (TDD) on any platform (web, backend, Android, iOS, Flutter, React Native, desktop, CLI, libraries, embedded, games, data). It turns a requirement into a test list the user approves, writes failing tests, then makes them pass without weakening the tests, loading each phase's sibling micro-skill itself. It is the single entry point for the whole plugin; naming phases (plan, list, design, levels, red, green, review, trace) runs just those. Use when the user asks for TDD, test-first, red/green, tests before code, a test plan from a spec, or several test phases at once, for a new feature, a bug fix or a change to legacy code.
argument-hint: "[all | plan | list | design | levels | red | green | next | review | trace] [feature, issue, spec file or test list]"
---

# Running TDD

The orchestrator and the plugin's **single entry point**. It owns the order of phases, the gates between them and the rules that hold throughout. Each phase is a separate micro-skill in this plugin, and this skill loads them itself. The user never has to name or invoke a micro-skill.

## One entry point: choose the phases

Read the phases from the arguments or the request. With none, run the whole pipeline.

| The user says | Phases run | Stops after |
|---|---|---|
| nothing, `all`, "TDD this", "build it test-first" | 0 → 6, looping 4–5 per case | the report |
| `plan`, "test cases for", "test plan from this spec" | 0 → 3, then Gate A | approval. No test or production code |
| `list` | 1 | the draft list |
| `design` | 2 on an existing list | the expanded list |
| `levels` | 3 on an existing list | levels filled in |
| `red` | 4 for the next `todo` case (or the IDs given) | one failing test |
| `green` | 5 for the cases that are `red` | green suite, frozen check OK |
| `next` | 4 then 5 for the next case | that case `green` |
| `review` | 6 | findings |
| `trace` | the traceability check only (`reviewing-tests`, step 5) | the gap list |

Several phases can be combined in one request, such as `list design levels` or "write the test cases and pick levels". Run them in pipeline order, whatever order they were named in. Skip a phase only when its output already exists and is current.

**Loading a micro-skill.** When a phase starts, read that skill's instructions:
1. **Plugin install:** use the Skill tool with `tdd-test-design:<name>`.
2. **Folder install, or when the Skill tool isn't available:** read `<name>/SKILL.md` in the folder next to this skill. Its path is `../<name>/SKILL.md` from the base directory shown when this skill loaded.
3. **Neither works:** follow the phase summary in the Pipeline table and say that the micro-skill wasn't found.

Load one micro-skill at a time, as its phase starts, not all of them up front. Never ask the user to invoke a micro-skill or to repeat their request to one.

## Standing rules (they hold in every phase)

1. **The spec is the oracle, not the code.** Expected values come from the requirement, the user or hand-worked examples. Never take them from running the implementation. An AI that reads code asserts what the code does, bugs included.
2. **No production code before a test that fails for the right reason.** Production code written first is deleted, not "kept as reference".
3. **Approved tests are frozen.** Never delete, skip, loosen or rewrite a frozen test, and never change an expected value to get green. If a test looks wrong, stop, explain how it conflicts with the spec, and ask.
4. **Design the whole list first, then build one case at a time.** Every case is designed and approved before any code is written. Code is written in vertical slices: one test red, then green, then the next.
5. **Evidence or it didn't happen.** Every "fails", "passes" or "done" claim comes with the command run in this session and its output. "The full suite" means every gate the project's CI runs: lint and format checks, type checks, unit tests, the build and end-to-end tests. Unit tests alone are not the full suite.
6. **The repository's conventions win.** Use its test framework, folder layout, naming and commit style. Never add a test dependency without asking.

## Pipeline

```
0 recon ─► 1 list ─► 2 design ─► 3 levels ─► GATE A: user approves list ─► 4 red ─► 5 green+refactor ─► 6 review ─► report
                                                                              ▲              │
                                                                              └─ next case ──┘
```

| Phase | Micro-skill | Output |
|---|---|---|
| 0. Recon | this file, step 0 below | test command, stack, existing test conventions |
| 1. Test list | `building-test-lists` | `test-lists/<feature>.md`, status `draft` |
| 2. Case design | `designing-test-cases` | the list expanded with partitions, boundaries, states and other techniques |
| 3. Levels and seams | `choosing-test-levels` | a level per case, plus the platform's harness and doubles |
| Gate A | this file | list status `approved`, with an approver and date |
| 4. RED | `writing-failing-tests` | one failing test, failure reason checked, case status `red` |
| 5. GREEN + refactor | `making-tests-pass` | simplest passing code, full suite green, frozen check OK, case status `green` |
| 6. Review | `reviewing-tests` | findings fixed, mutation check, evidence report |

Loop phases 4 and 5 for each case in list order. Run phase 6 when the list is done, or sooner if the user asks.

The test list file is the single shared state. Every phase reads it and updates the case status. After a break or context reset, read the list and resume at the first case that isn't `green`.

## Step 0: recon

1. Run the existing checks first, before changing anything. This teaches you the commands and the project's size, and shows what already fails. Record the failures already there, so they aren't blamed on the new work.
2. Find the commands in the CI config first, then README, CLAUDE.md, AGENTS.md or Makefile. CI is the definition of done: list every gate it runs (lint, format, type check, unit, build, e2e) and the order it runs them in. If they aren't there, run `node ${CLAUDE_PLUGIN_ROOT}/skills/choosing-test-levels/scripts/detect-test-stack.mjs <repo>`. If Node isn't available, read the build files by hand.
3. Read two or three existing tests to learn the naming, structure, fixtures and helpers.
4. Pick the mode from [references/modes.md](references/modes.md): feature, bug fix, legacy change, spike, test plan only, or a large spec delivered in several pieces.
5. Note what the test environment shares with other work: ports, local servers, databases, caches. Parallel branches or worktrees often leave a server running that a test runner will silently reuse (see `choosing-test-levels`, step 4).

## Gate A: approval

Show the user the whole list: rules, cases, open questions and out-of-scope items. Then ask one question: approve, change, or cancel.
- On **approve**: set `Status: approved` and `Approved by: <name>, <date>`, then run the list lint (`building-test-lists`).
- On **change**: revise the list and ask again.
- When nobody can answer, for example an unattended run: save the list as `draft`, report where it is, and stop. Never self-approve.

A case found later goes under "Discovered while coding" and needs the same approval before it is coded.

**Changes after approval.** When a decision changes after Gate A (a new stack, host or dependency, an answered question that turns out wrong, a rewritten requirement), don't redo the whole list. Edit only the affected rules and cases, mark each with `(changed <date>)`, and ask for approval of just that change. Cases already `green` that the change touches go back to `todo`.

## Build style

- **Slices** (the default): write one test, make it pass, then the next. The interface grows from real feedback.
- **All tests first**: when the user asks for every failing test up front, for example as a contract for another team or another agent. Write all of them, prove each fails for the right reason, then get them reviewed and frozen in one commit. Warn the user that interface choices made this early may need re-approval.

## Master checklist

Copy this into your response or the task list, and tick each box only with evidence.

```
- [ ] 0 recon: test command ran; failures already there are recorded; mode chosen
- [ ] 1-3 list: rules, cases, techniques and levels written; lint OK
- [ ] A approved: user approved; status and approver set
- [ ] 4-5 loop: each case red (right reason), then green; every CI gate green; frozen check OK
- [ ] 6 review: trace check shows no gaps; no blocking findings; mutation check done or "N/A" with the reason
- [ ] report: written from references/report.md
```

## When the rules bend

Throwaway spikes, generated code and pure configuration may skip test-first, but only with the user's explicit agreement. Even then, the outcome checks still apply: a written list of expected behavior, the review phase and the evidence report. When you notice yourself reasoning toward skipping a step, read [references/red-flags.md](references/red-flags.md).

## Files

| File | Read when |
|---|---|
| [references/modes.md](references/modes.md) | step 0, to choose feature / bug fix / legacy / spike |
| [references/red-flags.md](references/red-flags.md) | you are about to bend a rule, or the user pushes to skip tests |
| [references/report.md](references/report.md) | writing the final report |
| [assets/project-rules-snippet.md](assets/project-rules-snippet.md) | the user wants TDD rules saved in CLAUDE.md or AGENTS.md (offer it once; never edit those files unasked) |
