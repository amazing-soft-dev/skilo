# Final report

Keep it short. The reader wants to know what is protected now and how you know.

```
## TDD report: <feature>

Test list: test-lists/<feature>.md (status: done, approved by <name> <date>)
Mode: feature | bug fix | legacy | spike

| Case | Behavior (short) | Level | RED evidence | GREEN |
|------|------------------|-------|--------------|-------|
| T1 | empty cart totals 0 | unit | `AssertionError: expected 0, got undefined` | ✔ |

Commands run (this session):
- RED:  <command>, <n> failing as expected
- GREEN: <command>, <n> passed, 0 failed
- Full suite: <command>, <n> passed, 0 failed, <n> skipped (the same skips as before)
- Other CI gates: lint <ok>, format <ok>, type check <ok>, build <ok>, e2e <n passed>
- Frozen check: FROZEN-OK since <base commit>
- Trace: TRACE-OK, <n>/<m> cases named by tests (blocked: <IDs or none>)
- Mutation: <tool> score <x>% on changed files, surviving mutants: <list or none> | N/A: <reason>

Changed tests: none | <file>: <why, and the user's approval>
Dropped or deferred cases: <ID and reason>
Blocked cases: <ID: what it waits for> (large specs: also name the piece that unblocks each)
Failures already there before this work: <list or none>
Not verified: <e.g. instrumented tests need a device; not run>
```

Rules:
- Every command line comes from a run in this session. If something wasn't run, say so under "Not verified".
- Name skipped tests. Never fold them into "passed".
- When everything is green and verified, say so plainly, without hedging.
