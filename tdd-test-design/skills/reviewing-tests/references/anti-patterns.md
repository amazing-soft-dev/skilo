# Test anti-patterns

Sources: obra/superpowers "writing-good-tests"; Google SWE book ch. 12–13 and the Testing Blog; Meta TestGen-LLM reviewer feedback; Kent Beck "Canon TDD"; Böckeler (martinfowler.com).

Contents: Blocking · Weakening · Coupling · Waste · Quick test for each test

## Blocking: the test can't do its job

| Anti-pattern | Looks like | Fix |
|---|---|---|
| **Mirror / tautological assertion** | `expect(price(x)).toBe(x.base * (1 + TAX))`, which uses the same formula as the code | literal from a hand-worked example: `toBe(11.99)` |
| **Copied actual** | expected value pasted from a run's output | recompute from the spec. If unsure, ask |
| **No assertion** | only calls the code, so it can fail only by crashing | assert the observable outcome |
| **Asserting the mock** | `stub.returns(5); expect(sut.get()).toBe(5)` with nothing in between | test real behavior, or delete it |
| **Skipped / focused** | `.skip`, `xit`, `@Ignore`, `.only`, `@pytest.mark.skip` | fix or remove it, with the user's approval |
| **Swallowed failure** | `try { ... } catch {}` around the act or the assertion | let it fail; assert the expected exception explicitly |
| **Enshrined bug** | test asserts current wrong behavior. Böckeler's example summed headcount into dollar totals | compare with the spec; fix the test with approval, or file the bug |
| **Name ≠ assertion** | "rejects negative deposit" but it tests 0 (seen in GitHub's own Copilot docs example) | make them agree |

## Weakening: passes too easily

| Anti-pattern | Looks like | Fix |
|---|---|---|
| Loose matcher | `toBeDefined()`, `assertNotNull`, `toBeTruthy()` where a value is known | exact matcher on the value |
| Partial check | checks the status code but not the body; the new state but not the unchanged state | assert every effect named in Then |
| Happy path only | no invalid partitions or boundaries | add cases (`designing-test-cases`) |
| Vacuous property | `assume()` rejects most inputs | build valid generators |
| Snapshot rubber-stamp | large snapshot updated without review | small targeted snapshots; review each diff |
| Over-wide selector | page-wide count or text match that also hits headers, widgets or injected scripts | scope to the region; assert on roles and rendered text |
| Vacuous negative | "secret not in body" with no check that a response arrived | anchor with a positive assertion first |
| Hand-copied target list | a11y or link check loops over a fixed array of pages | read targets from the route table, sitemap or build output |
| Wrong runtime | host-layer behavior (redirects, methods, headers) tested on the dev server | production build through the real runtime or its emulator |

## Coupling: breaks when it shouldn't

| Anti-pattern | Looks like | Fix |
|---|---|---|
| Change detector | asserts private calls, call order, SQL strings, exact log text | assert outcomes at the public seam |
| Over-mocking | mocks your own classes; mock setup longer than the test | real objects or fakes; move up a level |
| Testing the framework | checks that the ORM saves or React renders | test your rule, not theirs |
| Test-only production API | `resetForTests()` in production code | test utilities, injection |
| Logic in tests | loops, `if`, string-building of expected values | literals; parameterized rows |

## Waste: costs without protecting

| Anti-pattern | Fix |
|---|---|
| trivial getter, setter or constructor tests (Meta reviewers rejected these) | delete them unless there is logic |
| near-duplicates covering the same partition | keep one per partition |
| one test checking several behaviors ("and" in the name) | split it |
| sleeps and long timeouts | condition waits, fake clock |
| order-dependent tests | own data per test |
| tests that can't be traced to a case (no ID in the name) | add the case ID so `trace-cases.mjs` can see it |

## Quick test for each test

1. Can I name the production bug that makes this fail?
2. Does the expected value come from outside the code under test?
3. Would a refactor that keeps behavior leave this test untouched?
4. Does it fail with a message that says what broke?
5. Does it pass 5 out of 5 times, in any order?

Five yeses and it stays. A no on question 1 or 2 is blocking.
