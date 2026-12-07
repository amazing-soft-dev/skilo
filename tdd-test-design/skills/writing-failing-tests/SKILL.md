---
name: writing-failing-tests
description: Writes approved test cases as failing tests, one at a time, and proves each fails for the right reason before any production code exists. Tests are named by behavior, structured Arrange/Act/Assert, take expected values from the spec, use real collaborators over mocks, and wait on conditions instead of sleeping. Use for the RED step of TDD, a reproduction test for a bug, or turning a test list into test code. It does not write production logic (making-tests-pass).
---

# Writing failing tests (RED)

Input: an **approved** test list and the next case with status `todo`. Output: one test that fails for the expected reason, and the case set to `red`.

## Where this fits

Phase 4 (RED) of the `running-tdd` pipeline: list → design → levels → approval → red → green → review.
- No approved list? Stop and load `running-tdd`, which runs the planning phases and Gate A first.
- If the user asked only for failing tests, write them, then offer GREEN in one line.
- If they asked for the cycle ("and make it pass", "next case", "all of it"), carry on yourself. Load `making-tests-pass` with the Skill tool as `tdd-test-design:making-tests-pass`, or read `../making-tests-pass/SKILL.md` next to this skill's folder. Never ask the user to invoke it.

## Checklist (per case)

```
- [ ] 1. Case picked (next todo, in list order); list is approved
- [ ] 2. Break named: the production bug this test would catch
- [ ] 3. Test written, backward from the assertion; repo conventions followed
- [ ] 4. Only the scaffolding needed to compile (no logic)
- [ ] 5. Ran it: fails, and the failure message shows the missing behavior
- [ ] 6. Case status → red, with the failure line recorded
```

## Steps

### 1. Pick the case

Take the next `todo` case in list order. If the list isn't approved, stop and go back to `running-tdd` Gate A.

### 2. Name the break

Before writing the body, write down which wrong production change this test would catch, for example "uses `<` instead of `<=` at the 10:30:00 expiry". If you can't name one, the case is redundant or too vague, so raise it with the user.

### 3. Write the test

Follow [references/test-anatomy.md](references/test-anatomy.md):
- Name it after the behavior, and include the case ID: `T7: refuses withdrawal above balance`, `test_t7_refuses_withdrawal_above_balance`, or a parameter ID `T7-above-balance`. The ID is how the trace check (`reviewing-tests`, step 5) links tests to the list.
- Use one Arrange / Act / Assert (Given / When / Then), mirroring the case row.
- Start by writing the assertion, then work backward to the act and the arrangement. This is where you decide the interface, from the caller's side.
- Take expected values as literals from the case row or the spec. Never compute them with the code under test, or with the same formula it uses.
- Use real collaborators. Doubles go only where `choosing-test-levels` said so.
- Put the test where the repo keeps tests, and name the file the way the repo does.

### 4. Scaffold only

If the test doesn't compile because the function, type or endpoint doesn't exist yet, add the **empty** declaration: a signature that throws "not implemented", or returns a zero value. Don't add logic. Compiled and statically typed languages need this so the failure is an assertion, not a build error.

### 5. Run it and read the failure

Run the focused test (the single file or single test command). Classify the result with [references/failure-reasons.md](references/failure-reasons.md):
- **Right reason:** an assertion failed, or "not implemented" was thrown, because the behavior is missing. Continue.
- **Wrong reason:** syntax error, import error, fixture or setup crash, wrong path, environment problem. Fix the test or the setup and rerun. That is not RED yet.
- **It passed:** either the behavior already exists (go back to the list, and mark the case as covered after checking it with the user) or the test is hollow (it asserts nothing, or asserts the wrong thing). Never break working code to manufacture a failure.

### 6. Record it

Set the case's Status to `red`. Keep the failure line for the report, for example `T3: AssertionError: expected 410, got 200`. Then hand off to `making-tests-pass`.

## Writing all tests first (only if the user asked)

Repeat steps 1–6 for every case, then run the whole new set and confirm every one fails for its right reason. Commit them as one RED commit (`test: add failing tests for <feature>`, or the repo's style), and tell the user it's ready for review. After approval these tests are frozen. Record the commit hash: `making-tests-pass` uses it as the `--base` of the frozen check.

In slice mode, commit tests and code together per case, or the RED commit first if the repo's history style prefers that. Either way, record the base commit before GREEN starts.

## Gotchas

- A test that can only fail by crashing (no assertion) is not a test.
- Async UI and network tests fail randomly when they sleep. Wait on conditions and inject clocks: [references/waiting-and-time.md](references/waiting-and-time.md).
- If one test needs more than one assertion to describe a single behavior (status code and body), that's fine. Two behaviors in one test are not.
- Write and edit test code with the file-editing tools, not with shell heredocs, `sed` or `echo`. Quotes, backslashes, `$` and backticks get silently rewritten by the shell, and the corrupted test may still run and fail for the wrong reason.
- A selector or pattern that matches more than you meant makes a test pass or fail for the wrong reason, for example a page-wide heading count that includes a widget's heading, or a regex over raw HTML that matches an injected script. When a new test fails, read what it actually matched before blaming the missing behavior.
- A case that can only be observed through the host or runtime layer (redirects, HTTP methods, headers, scripts disabled) fails for the right reason only on the production build with the real runtime. On the dev server it may pass or fail for unrelated reasons.

## Files

| File | Read when |
|---|---|
| [references/test-anatomy.md](references/test-anatomy.md) | step 3: naming, structure, assertions, data, parameterization |
| [references/failure-reasons.md](references/failure-reasons.md) | step 5: classifying the failure; per-language scaffolding |
| [references/waiting-and-time.md](references/waiting-and-time.md) | anything async, timed, random, UI or networked |
