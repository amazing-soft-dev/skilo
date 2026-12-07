---
name: designing-test-cases
description: Expands each behavior in a test list into concrete cases using systematic techniques (equivalence partitions, boundary values, decision tables, state transitions, pairwise, property-based testing, ZOMBIES ordering, error guessing), ranks them by risk, and adds non-functional cases (security, accessibility, concurrency, time, i18n, performance). Use when choosing which inputs and scenarios to test, checking a test list or existing suite for missing cases, or deciding how many tests are enough. It does not write test code.
---

# Designing test cases

Picks the cases, not the code. The input is a draft test list from `building-test-lists`; the output is the same list with more cases, each tagged with the technique that produced it.

## Where this fits

Phase 2 of the `running-tdd` pipeline: list → design → levels → approval → red → green → review. It also works on its own, on any list or existing suite.
- No list yet? Load `building-test-lists` first, then continue here.
- If the user asked only for case design, do it, then offer the next phase in one line.
- If they asked for more ("and pick the levels", "full test plan"), carry on yourself. Load `choosing-test-levels` with the Skill tool as `tdd-test-design:choosing-test-levels`, or read `../choosing-test-levels/SKILL.md` next to this skill's folder. Never ask the user to invoke it.

## Checklist

```
- [ ] 1. Each rule classified by its input shape
- [ ] 2. Technique applied per shape; cases added with Technique set
- [ ] 3. Non-functional and failure cases considered per rule
- [ ] 4. Cases ordered (ZOMBIES) and prioritized (risk)
- [ ] 5. Stop rule met; coverage stated as partitions/rules/transitions
```

## 1–2. Pick the technique from the shape of the input

| The rule involves… | Use | Read |
|---|---|---|
| a range or a set of values (age, amount, length, enum) | equivalence partitions + boundary values | [references/partitions-and-boundaries.md](references/partitions-and-boundaries.md) |
| several conditions that combine (if A and not B, then…) | decision table | [references/decision-tables.md](references/decision-tables.md) |
| a lifecycle or modes (order, document, connection, player) | state transitions | [references/state-transitions.md](references/state-transitions.md) |
| many independent options (OS × browser × locale × plan) | pairwise | [references/pairwise.md](references/pairwise.md) |
| a law that holds for all inputs (parse/print, sort, encode) | property-based | [references/properties.md](references/properties.md) |
| a collection or a new component, where you need a build order | ZOMBIES | [references/zombies.md](references/zombies.md) |
| anything that can fail, be abused, be slow or be raced | risk + non-functional | [references/risk-and-nonfunctional.md](references/risk-and-nonfunctional.md) |
| a capability the user may not have (scripts, network, permission, storage, a feature flag, an optional config value) | degraded-mode partitions: with it, without it, and losing it midway | [references/risk-and-nonfunctional.md](references/risk-and-nonfunctional.md) |
| one rule that applies to every page, screen, endpoint or command | one cross-cutting case over a target set taken from its source of truth | the section below |
| things that refer to each other (IDs in a register, links, config keys, docs naming commands) | guard cases | the section below |
| a hosting platform, proxy, CDN or framework layer between the user and your code | host-layer cases: methods, redirects, trailing slashes, headers, error pages | [references/risk-and-nonfunctional.md](references/risk-and-nonfunctional.md) |

Most rules need two techniques. A typical pair: partitions plus boundaries for the input, and state transitions for its lifecycle.

### Cross-cutting and guard cases

- **Cross-cutting:** "no page has accessibility violations" is one case, not one case per page. Its Given names where the targets come from: the route table, sitemap, build output, command registry or API schema. A hand-copied target list goes stale as soon as someone adds a page. Then design the cases for the check itself, for example 0 violations, and one target missing from the source fails the check.
- **Guard:** for each pair of things that must agree, write a case that fails when they drift. Examples: every claim ID in the content has a register entry; every internal link resolves; every config key the code reads is documented; a secret named in docs is never committed. Guards are cheap and catch the bugs no single feature test sees.

## 3. Failure cases are first-class

For each rule, ask what invalid input, missing dependency, timeout, permission denial and duplicate request should do. Each answer is a case with an observable Then. If nobody knows the answer, add it to the list as a question.

## 4. Order and priority

- **Order:** Zero → One → Many → Boundaries → Exceptions. Simple cases first shape the interface. Hard cases then force the general solution.
- **Priority** = likelihood of a bug × impact if it ships. Rank `high` anything that touches money, auth, data loss, privacy, safety or legal requirements, plus code that changes often. High-risk rules get every boundary and every invalid partition. Low-risk rules get one happy path and one failure.

## 5. When to stop

The list is enough when all of these are true:
- every partition (valid and invalid) has at least one case;
- every boundary of every high-risk range has cases on both sides;
- every decision-table rule and every valid state transition has a case, plus the invalid transitions that matter;
- every rule has at least one refusal or failure case.

State coverage that way, for example "6/6 partitions, 4/4 boundaries, 5/5 transitions". A raw case count says nothing. Beck's heuristic for the end point: stop when your fear about the code's behavior has turned into boredom.

## Gotchas

- Don't multiply cases that exercise the same partition. Five "valid email" cases are one case.
- Name the technique in the Technique column. It lets reviewers see why each case exists, and spot what's missing.
- A decision-table cell nobody can fill in is a requirements gap. It becomes a question for the user, not a guess.
