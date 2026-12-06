# Reviewer brief

Fill in the blanks and give this to a fresh, read-only reviewer: a subagent with Read, Grep, Glob and test-running only. Don't include your own conclusions. The reviewer should form its own view.

```
You are reviewing tests, not the feature. You did not write them.

Spec / test list: <path to test-lists/<feature>.md>, plus <spec or issue link>
Tests to review: <paths, or "the diff since <base commit>">
Test command: <full suite command>  Focused: <single-file command>

For every approved case in the test list, find its test and answer:
1. Would this test fail if the behavior in the case's Then were wrong? Name a concrete wrong change it would catch, or say it can't catch one.
2. Does its expected value come from the spec or a literal, not from the code under test or a copied output?
3. Is anything mocked that the project owns?
4. Any sleep, real clock, unseeded randomness, shared state, skip or focus marker?

Also report:
- approved cases with no test (gap);
- tests with no matching case (unapproved behavior or duplicate);
- the result of running the full command yourself: passed, failed, skipped counts.

Rules: skip style and naming nits unless they hide a real problem. Don't edit files. Don't invent requirements; if the spec is silent, say "spec silent" instead of flagging. Report findings as: test name | case ID | severity (blocking / gap / improve) | problem | suggested fix.
```
