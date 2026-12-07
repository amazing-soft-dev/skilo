---
name: building-test-lists
description: Turns a requirement, user story, issue or bug report into a test list before any code exists. Each behavior is written as Given/When/Then and traced to a rule, and open questions go to the user. Use when starting test-first work, planning what to test, turning acceptance criteria into test cases, or asked "what tests do we need". It does not choose techniques per input (designing-test-cases), pick test levels (choosing-test-levels) or write test code (writing-failing-tests).
---

# Building test lists

A test list is Kent Beck's first TDD step: every behavior you expect to verify, written down before any test code. Here it is also the contract the user approves and the shared state that the other micro-skills update.

## Where this fits

Phase 1 of the `running-tdd` pipeline: list → design → levels → approval → red → green → review. It also works on its own.
- If the user asked only for a list, write it, then offer the next phase in one line.
- If they asked for more ("and the edge cases", "and which level", "a full test plan", "all of it"), carry on yourself. Load the next skill, `designing-test-cases`, with the Skill tool as `tdd-test-design:designing-test-cases`, or read `../designing-test-cases/SKILL.md` next to this skill's folder. Never ask the user to invoke it.
- If they asked for the whole TDD cycle, load `running-tdd` the same way and let it drive.

## Checklist

```
- [ ] 1. Sources read; the spec, not existing code, is the oracle
- [ ] 2. Rules, examples and questions mapped
- [ ] 3. List written from the template; seams confirmed
- [ ] 4. Open questions asked; answers recorded
- [ ] 5. Lint passes
- [ ] 6. Handed to designing-test-cases (or straight to Gate A for a small change)
```

## Steps

### 1. Read the sources

Read the requirement, issue, acceptance criteria, designs, ADRs, the glossary and related existing tests. Write each source into the list's `Sources:` line.

If you read production code, use it only to learn names and seams. Expected values never come from it (`running-tdd`, rule 1).

### 2. Map rules, examples and questions

Use example mapping ([references/example-mapping.md](references/example-mapping.md)):
- Each **rule** (a constraint or business rule) becomes an `R` line.
- Each **example** that illustrates a rule becomes a case.
- Each **unknown** becomes a `Q` line. Never invent the answer.

Lots of rules means the story is too big, so suggest splitting it. Lots of questions means it isn't ready for code.

### 3. Write the list

Copy [assets/test-list-template.md](assets/test-list-template.md) to `test-lists/<feature-slug>.md`, or wherever the repo keeps specs. Fill it in following [references/test-list-format.md](references/test-list-format.md).

- **Behaviors, not methods.** Write one case per observable behavior, for example "withdrawal from an empty account is refused". Don't write one case per function, like "test withdraw()".
- **One action per case.** If When contains "and", split the case.
- **Observable Then.** Name the exact value, message, state, event, screen or exit code. Avoid "works" or "is handled".
- **Order: simple first.** Zero, then One, then Many, then the edges (ZOMBIES).
- **Cover the unhappy paths.** For each rule, include at least one invalid input or refusal case.
- **Seams.** Agree on the public entry points with the user: function, endpoint, screen, command or message. Note what each seam catches and what it misses.
- **Out of scope.** List what you deliberately don't test, and why.
- **Cross-cutting cases** (every page has no accessibility violations, every endpoint needs auth, every screen fits at the smallest width): write each once. In Given, name where the full set of targets comes from, such as a route table, sitemap or registry, rather than copying the case per target.
- **Guard cases** keep things that refer to each other consistent: content that cites an ID in a register, links that must resolve, config keys the code reads, docs that name commands. Use Technique `guard`. They catch drift that no single feature test sees.

### Large specs

When the spec is a whole product or ships in several issues or PRs, follow "Large spec delivered in several pieces" in `running-tdd`'s [modes](../running-tdd/references/modes.md). In short:
- Write one list for the whole spec before the work is split. Split a very large list into area files with ID prefixes (`AUTH-T1`).
- Add the optional `Delivered by` column.
- Mark cases that wait on a later piece as `blocked`, with a line under `## Blocked`.

### 4. Ask

Send every `Q` to the user in a single message, with your suggested answer for each. Record each answer on its line as `Answer: ...`. Unanswered questions block approval.

### 5. Lint

```
node <this skill>/scripts/lint-test-list.mjs test-lists/<feature>.md
```

Fix every `ERROR`. Fix each `WARN` too, or justify it in the list. If Node isn't available, check the rules in [references/test-list-format.md](references/test-list-format.md) by hand.

### 6. Hand off

For anything with branching rules, numeric ranges, states or many inputs, pass the list to `designing-test-cases`, then `choosing-test-levels`, then back to `running-tdd` Gate A. For a small change with one or two obvious cases, fill in Technique and Level directly and go to Gate A.

## Gotchas

- An LLM that writes tests from code asserts the code's current, possibly buggy, behavior (Konstantinou et al., 2024). That is why the list comes from the spec.
- Don't turn the list into test code yet. Beck counts converting every item into a concrete test up front as a classic mistake. The list holds the ideas; the code comes one slice at a time.
- During coding, add a newly discovered case under "Discovered while coding". It joins Cases only after the user approves it.
- When a decision changes after approval (stack, host, dependency, an answer), revise only the affected cases, mark them `(changed <date>)` and get just those re-approved (`running-tdd`, Gate A).
- A list can be correct and still go stale: a case whose test was never written. Run the trace check (`reviewing-tests`, step 5) at the end of each piece of work, not only at the end of the project.

## Files

| File | Read when |
|---|---|
| [references/example-mapping.md](references/example-mapping.md) | step 2 |
| [references/test-list-format.md](references/test-list-format.md) | step 3, or when the lint fails |
| [references/examples.md](references/examples.md) | you want a worked list to imitate (backend, mobile, desktop, CLI, embedded, game) |
| [assets/test-list-template.md](assets/test-list-template.md) | step 3 |
| `scripts/lint-test-list.mjs` | step 5 (run it; don't read it) |
