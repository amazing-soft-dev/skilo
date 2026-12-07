# Modes

Pick one in step 0. The mode changes where the cases come from and what the first test is.

## Feature (new behavior)

- **Source of cases:** the requirement, user story, acceptance criteria, designs and the user's answers.
- **First test:** the simplest case that proves the feature exists, following ZOMBIES: Zero, then One, then Many.
- **Watch for:** the interface is still undecided. Agree on the seams (the public entry points tests will call) with the user during the test list. Every case is written against a confirmed seam.

## Bug fix

1. Reproduce the bug at the level where the user saw it: an API call, a screen or a command. This is the **outer** failing test.
2. Narrow it down to the smallest unit that shows the defect. This is the **inner** failing test.
3. Both tests fail first, with the failure the bug report describes. If they don't, you haven't reproduced the bug yet. Keep searching; don't fix anything.
4. Fix until both pass and the full suite passes.
5. Add neighboring cases the bug suggests, such as the same boundary on the other side or the same input in another field. They go through Gate A like any other case.

Kent Beck's rule: write the API-level failing test first, then the smallest test that reproduces the defect.

## Legacy change (code without tests)

You can't write a spec-first test for behavior that already exists without knowing whether that behavior is correct.

1. **Characterization tests first.** Pin down what the code does today around the part you will change, at the nearest seam. Label them `characterization` in the Technique column.
2. Ask the user about every characterized behavior that looks wrong. Never quietly turn a bug into a protected behavior.
3. Then switch to feature or bug-fix mode for the change itself. New behavior gets spec-first tests.
4. If there is no seam, make the smallest structural change that creates one, such as extracting a function or injecting a dependency. Use automated refactorings where the IDE has them, and keep it in its own commit (Tidy First).

Characterization tests are the only tests whose expected values come from running the code. Mark them as such, so nobody mistakes them for a spec.

## Spike (exploration)

- Only when the user agrees the code is throwaway.
- Explore without tests, in a branch or scratch folder.
- What carries forward is the test list the spike taught you. Delete the spike code, then rebuild the feature test-first.

## Test plan only (no code yet)

The user wants the test cases now and the code later, or by someone else: "write test cases from this spec", "what should QA test", a list to attach to a ticket.

- Run phases 0–3 and Gate A, and stop there. Write no test code and no production code.
- Recon still matters: the levels depend on the stack, and the seams on how the product is built. If the stack isn't chosen yet, write `Level` as the intended level and add a question about the stack.
- An approved plan is a normal test list. When building starts later, the loop begins at the first `todo` case, with no new approval needed unless something changed.

## Large spec delivered in several pieces

The spec is a whole product or a large feature, and it ships as several issues, pull requests or milestones.

1. **One plan up front.** Build and approve the test list for the whole spec before splitting the work, so cases aren't lost between pieces. Split a very large list into one file per area, each with an ID prefix (`AUTH-T1`, `PAY-T1`). IDs stay stable across files and are never renumbered.
2. **Map cases to pieces.** Fill in the optional `Delivered by` column with the issue, PR or milestone that ships each case. Every case belongs to exactly one piece. Each piece's acceptance criteria name its case IDs, for example "T37–T56 pass".
3. **Cross-cutting cases** apply to every page, screen, endpoint or command, for example "no accessibility violations", "no horizontal scroll at 320 px" or "every link resolves". Write each one once. Say in Given where the full set of targets comes from, such as the route table, sitemap or command registry, not a hand-copied list. Each new piece then adds its targets to that source, and the tests pick them up.
4. **Cases that depend on a later piece**, such as a link to a page that isn't built yet, get status `blocked`, with a line under `## Blocked` naming what they wait for. They aren't failures. The piece that unblocks them sets them back to `todo` and delivers them.
5. **Close each piece with a trace check** (`reviewing-tests`, step 5): every case delivered by this piece is `green` and named by a test, and nothing from another piece was skipped silently.
6. Report per piece: which cases it delivered, which are still blocked, and what a later piece must remember.
