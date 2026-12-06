# Acceptance gates for generated tests

Real-world basis: Meta, "Automated Unit Test Improvement using Large Language Models at Meta" (TestGen-LLM, FSE 2024). Meta applied these filters to every LLM-generated test before a human saw it.

| # | Gate | Meta's reason |
|---|---|---|
| 1 | **Builds** | the rest is meaningless otherwise |
| 2 | **Passes** | for *improving* existing suites, failing tests were discarded, since the tool can't tell a real bug from a wrong assertion |
| 3 | **Not flaky: passes 5 of 5 runs** | flaky tests erode trust in the whole suite |
| 4 | **Adds value** | Meta measured new line coverage. Use coverage **or** killed mutants **or** a new partition or behavior from the list |

Published results:
- In the Reels/Stories evaluation, 75% of classes got a test that built, 57% one that passed reliably, and 25% one that increased coverage.
- Engineers accepted 73% of the tests that passed all gates.

Rejected tests were mostly trivial getters, tests with no assertion, tests checking several responsibilities, and near-duplicates.

## How TDD changes gate 2

In TDD, a **new** test must fail first (RED) for the right reason, and pass only after the production change. So check gate 2 twice: fails before, passes after. A test that passed before any production code existed fails this gate.

## Flakiness

Run each new or changed test repeatedly:

| Stack | Repeat command |
|---|---|
| pytest | `pytest --count=5 -p no:randomly path::test` (pytest-repeat), or a shell loop |
| Go | `go test -run TestName -count=5 ./...` |
| Jest / Vitest | `vitest --repeat 5`, or a loop over `jest -t "<name>"` |
| JUnit 5 | `@RepeatedTest(5)` temporarily, or a Gradle `--rerun` loop |
| Xcode | `xcodebuild test -test-iterations 5 -run-tests-until-failure` |
| .NET | loop over `dotnet test --filter` |
| Flutter | loop over `flutter test --plain-name "<name>"` |

Also run in **random order** when the runner supports it (`pytest-randomly`, `go test -shuffle=on`, Jest `--randomize`, RSpec `--order random`) to expose shared state.

Common causes of flakiness:
- real time or sleeps;
- unseeded randomness;
- shared DB rows or files;
- test order;
- real network;
- animations;
- parallel runs on shared resources;
- time zone and locale.

Fix the cause (`writing-failing-tests` → waiting-and-time).

## Quarantine policy

Google reports that test value erodes as flakiness nears 1%. If a test can't be fixed now:
1. Keep it running but non-blocking, in a quarantine group. Never delete it silently.
2. File an issue with the failure output and the suspected cause.
3. Get the user's approval, since quarantining changes a frozen test's effect.
