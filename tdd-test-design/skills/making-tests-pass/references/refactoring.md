# Refactoring while green

Refactor only when every test passes. Refactoring changes structure without changing behavior, so the tests must not change. If a refactoring forces a test change, the test was coupled to internals; note that for `reviewing-tests`.

## Tidy First (Kent Beck)

- Keep **structural** changes (rename, extract, move, inline, reorder) and **behavioral** changes (new or changed functionality) in separate commits.
- When both are needed, make the structural change first, so the behavioral change is small.
- Commit messages say which kind: `refactor: extract PriceCalculator` versus `feat: apply member discount`.
- Run the tests before and after each structural change.

## What to look for

- Duplication between the new code and existing code. Extract it, but only when the duplication is real, not coincidental.
- Names that no longer describe the behavior the tests now pin down.
- Long functions mixing levels of abstraction.
- Hard-coded values from "fake it" steps that the triangulating cases have since made general.
- Test code too: repeated noisy setup can move into builders, while the values that matter stay visible in each test (DAMP).

## Safety

- Use the IDE's or language server's automated refactorings where available. They are safer than hand edits.
- Take small steps: run the tests after each step, not after ten.
- Don't refactor and fix a bug at the same time. A bug found during refactoring becomes a new case for the list.
- Stop when the code is clear enough for the next case. Refactoring has no finish line, and the user's time does.
