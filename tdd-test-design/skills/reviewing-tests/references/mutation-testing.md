# Mutation testing

A mutation tool makes small deliberate bugs ("mutants") in the code, for example `<` → `<=`, `+` → `-`, deleting a call, or returning a constant. It runs the tests against each mutant. A mutant the tests don't catch has **survived**, which means no test would notice that bug.

Why it matters for AI-written tests:
- Böckeler (martinfowler.com, 2026) recommends mutation scores over judging tests by how they were produced.
- Meta's ACH (2025) generated tests aimed at specific mutants. 49% of the fault-catching tests added no line coverage, so a coverage gate would have discarded them.
- Google runs mutation testing in code review on changed lines only, at most one mutant per line, with unproductive mutants suppressed. In Google's study, developers rated 82% of reported mutants useful.

## Tools by stack

| Stack | Tool | Scoped run (changed code) |
|---|---|---|
| JS / TS | StrykerJS | `npx stryker run --mutate "src/cart/**/*.ts"`, or `--incremental` |
| Python | mutmut, cosmic-ray | `mutmut run --paths-to-mutate src/cart.py` |
| Java / Kotlin (JVM) | PIT (pitest) | `targetClasses` set to the changed packages; `withHistory` for incremental runs |
| C# / .NET | Stryker.NET | `dotnet stryker --mutate "**/Cart/*.cs"`, or `--since:main` |
| Go | gremlins, go-mutesting | `gremlins unleash ./internal/cart` |
| Rust | cargo-mutants | `cargo mutants --file src/cart.rs`, or `--in-diff` |
| Swift | Muter | configure files in `muter.conf.yml` |
| C / C++ | Mull, dextool | per-target configuration |
| PHP | Infection | `--filter=src/Cart` |
| Ruby | mutant | `mutant run -- 'Cart*'` |
| Elixir | Muzak | |
| Dart / Flutter | mutation_test (community) | |

Installing a tool is the user's call. Offer it once. If no tool fits, do the manual mental check from SKILL.md step 6 and say "mutation: manual" in the report.

## Workflow

1. Scope the run to the changed files. Whole-project runs belong in nightly CI.
2. Run the tool and read the survivors, not just the score.
3. For each survivor, decide:
   - **missing case**: the behavior matters and nothing tests it. Add the case to the test list (approval needed), then RED and GREEN.
   - **dead or unneeded code**: nothing should depend on it. Delete it (a structural commit).
   - **equivalent mutant**: it can't change behavior, for example a change to a log message. Note it and move on.
4. **Never write a test only to kill a mutant.** The test must express a behavior from the list, or that behavior must be added to the list with approval.

## Targets

- Changed code: no new surviving mutants that map to approved cases.
- High-risk code (money, auth, persistence, safety): aim for every non-equivalent mutant killed.
- Project-wide: treat the score as a trend, not a gate. A fixed number gets gamed.

Timeouts usually count as killed. Count compile errors (stillborn mutants) as neither killed nor survived.
