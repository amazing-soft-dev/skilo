# TDD Test Design

A Claude Code plugin (and portable Agent Skills) for **writing test cases before code**, on any platform: web, backend, Android, iOS/macOS, Flutter, React Native, desktop (WPF/WinForms/WinUI, Electron, Qt), CLI and libraries, embedded C, games, data/ML.

It merges the strongest ideas from public TDD skills and published guidance on testing with AI (see [docs/sources.md](docs/sources.md)) into one micro-skill architecture.

## Start here: one command for everything

You only ever need one skill, `running-tdd`. It loads the other six itself, as each phase starts. Name the phases you want, in any combination:

```
/tdd-test-design:running-tdd                         full TDD cycle, from test list to report
/tdd-test-design:running-tdd plan docs/spec.md       test cases only: list, design, levels, approval; no code
/tdd-test-design:running-tdd list design             just those phases, run in pipeline order
/tdd-test-design:running-tdd next                    RED then GREEN for the next case
/tdd-test-design:running-tdd review                  audit the tests
/tdd-test-design:running-tdd trace                   which approved cases have no test yet
```

Phases: `all`, `plan`, `list`, `design`, `levels`, `red`, `green`, `next`, `review`, `trace`. Plain requests work too ("write the test cases for this spec and pick levels").

You can still call any micro-skill directly. Each one does its own phase, then carries on to the next phases if you asked for more, so you never have to invoke several skills in the same chat.

## Micro-skills

| Skill | Phase | Does |
|---|---|---|
| `running-tdd` | entry point + orchestrator | phase selection, pipeline, standing rules, approval gate, modes (feature / bug fix / legacy / spike / plan only / large spec in several pieces), report |
| `building-test-lists` | 1 | requirement → test list (example mapping, Given/When/Then, rules, questions); lint script |
| `designing-test-cases` | 2 | partitions, boundaries, decision tables, state transitions, pairwise, properties, ZOMBIES, risk, non-functional |
| `choosing-test-levels` | 3 | level and seam per case, test doubles policy, 11 platform guides; stack-detection script |
| `writing-failing-tests` | 4 RED | one test at a time, expected values from the spec, verify it fails for the right reason |
| `making-tests-pass` | 5 GREEN/REFACTOR | simplest code, full suite, Tidy First; frozen-test check script |
| `reviewing-tests` | 6 | anti-patterns, Meta-style acceptance gates, flakiness, mutation testing, independent reviewer brief; case-to-test trace script |

```
recon → test list → case design → levels → [user approves] → RED → GREEN → refactor → review → report
                                                               ↑__________ next case __________|
```

The **test list** (`test-lists/<feature>.md`, from `skills/building-test-lists/assets/test-list-template.md`) is the single shared state between skills.

## What makes it different

- **Spec is the oracle.** Expected values never come from running the code. Research shows LLMs that read code assert its current, buggy behavior.
- **Human-approved, frozen test list** before any test code. This follows Böckeler's finding that reviewed, frozen scenarios matter more than ritual TDD.
- **Proof of RED for the right reason**, plus a deterministic **frozen-test check** that catches deleted tests, changed assertions and added skips.
- **Test design techniques** (ISTQB, ZOMBIES, property-based testing) that the other public TDD skills lack.
- **Platform guides** for 11 kinds of software, each with levels, tools, rules, a RED example and the edge cases specific to that platform.
- **Strength over ceremony:** mutation testing, Meta's acceptance gates (builds, passes, 5/5 not flaky, adds value) and an independent read-only reviewer.

## Install

As a plugin (local):

```
claude --plugin-dir ./tdd-test-design
```

Skills appear as `/tdd-test-design:running-tdd` and so on, and Claude also loads them automatically from their descriptions.

As standalone skills: copy the folders from `skills/` into `~/.claude/skills/` or `<project>/.claude/skills/`. Keep them side by side: each skill loads its siblings from `../<name>/SKILL.md` when the Skill tool can't reach them. A single folder still works alone. The orchestrator refers to `${CLAUDE_PLUGIN_ROOT}` for the stack-detection script, falling back to manual detection.

## Scripts

Node ≥ 18, no dependencies. Each prints usage with `--help`.

| Script | Purpose |
|---|---|
| `skills/building-test-lists/scripts/lint-test-list.mjs <list.md>` | validates a test list (IDs, rules ↔ cases, levels, statuses including `blocked`, open questions, approval, optional `Delivered by`) |
| `skills/reviewing-tests/scripts/trace-cases.mjs --list <list.md> <tests>` | maps case IDs to the tests that name them; fails on red/green cases with no test |
| `skills/choosing-test-levels/scripts/detect-test-stack.mjs [dir] [--json]` | finds stacks, test runners, likely commands, and which platform guide to read |
| `skills/making-tests-pass/scripts/check-frozen-tests.mjs --base <ref>` | flags deleted test files, removed or changed assertions, added skip/focus markers |

Self-tests (written before the scripts, TDD-style):

```
node --test tests/
```

## Evals

`evals/` holds trigger queries (should and shouldn't trigger, per skill) and behavior scenarios, in the shape recommended by Anthropic's skill-authoring best practices. Run them with the skill-creator plugin or `claude plugin eval`.
