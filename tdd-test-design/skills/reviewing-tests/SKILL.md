---
name: reviewing-tests
description: Audits tests, AI-written or human, for strength and honesty. It checks for tautological or mirror assertions, change detectors, over-mocking, cases missing from the test list, flaky waits and fake evidence (zero tests collected, watch-mode results), and whether the tests catch injected bugs (mutation testing). Use before accepting AI-generated tests, at the end of a TDD cycle, or when asked whether a test suite really protects the code. Reports findings; it does not write the feature.
---

# Reviewing tests

The last phase of `running-tdd`, and also usable on its own for any suite. The question is: **would these tests fail if the code were wrong?**

## Checklist

```
- [ ] 1. Independent reviewer set up (fresh context, read-only)
- [ ] 2. Evidence is real (runs from this session; nothing fake)
- [ ] 3. Acceptance gates: builds, passes, not flaky (5/5), adds value
- [ ] 4. Anti-pattern scan per test
- [ ] 5. Traceability: every approved case has a test; every test has a case
- [ ] 6. Mutation check: mental, plus a tool when available
- [ ] 7. Findings reported; hollow cases set back to todo
```

## Steps

### 1. Review independently

A reviewer that didn't write the tests isn't swayed by the reasoning that produced them. Where subagents exist, run the review in a fresh one with read-only tools (Read, Grep, Glob, plus running tests), using [assets/reviewer-brief.md](assets/reviewer-brief.md). Include "skip style": a reviewer asked to find problems always finds something, and style nits crowd out real gaps. Without subagents, review in a separate pass and re-read the spec first.

### 2. Evidence

Reject these as proof: zero tests collected, `--passWithNoTests`, watch-mode or single-file runs offered as the final result, coverage numbers offered as correctness, RED steps nobody saw. Rerun the full command yourself.

### 3. Acceptance gates

Meta's TestGen-LLM filters, in order ([references/acceptance-gates.md](references/acceptance-gates.md)):
1. builds;
2. passes;
3. passes 5 out of 5 runs;
4. adds value: kills a mutant, covers a new behavior or partition, or adds coverage.

Meta's ACH work found that 49% of the tests that caught injected faults added no line coverage. Coverage alone undercounts value.

### 4. Anti-pattern scan

Go through each test with [references/anti-patterns.md](references/anti-patterns.md). The blocking ones are:
- mirror or tautological assertions;
- no assertion;
- assertions only on mocks;
- expected values copied from output;
- skipped or focused tests;
- sleeps;
- shared state between tests.

### 5. Traceability

Map tests to the list's case IDs, using names, parameter IDs or comments:
- An approved case with no test is a **gap**.
- A test with no case is either an unapproved behavior or a duplicate. Ask the user.
- A case whose test can't fail for its named break is **hollow**. Set it back to `todo`.

### 6. Mutation check

First, mentally: for each changed function, imagine a wrong constant, `<` versus `<=`, a deleted branch, an early return, a skipped side effect, and a missing check for empty, zero, null or unauthorized input. At least one test must fail for each. Then run a tool if the stack has one ([references/mutation-testing.md](references/mutation-testing.md)), scoped to the changed files.

Never add a test only to kill a mutant. A surviving mutant means one of three things: a case is missing (add it to the list, approval needed), the code is dead (remove it), or the mutant is equivalent (note it).

### 7. Report

| Severity | Meaning |
|---|---|
| blocking | the test can't catch the bug it claims to, or the evidence is false |
| gap | an approved case or a high-risk partition has no real test |
| improve | readability, naming or speed; doesn't change protection |

For each finding, give the test, the problem, the concrete fix, and the case ID it affects. Blocking findings send the case back through RED.

## Files

| File | Read when |
|---|---|
| [references/anti-patterns.md](references/anti-patterns.md) | step 4 |
| [references/acceptance-gates.md](references/acceptance-gates.md) | step 3, or when a test is flaky |
| [references/mutation-testing.md](references/mutation-testing.md) | step 6 |
| [assets/reviewer-brief.md](assets/reviewer-brief.md) | step 1: the brief to give a reviewer subagent |
