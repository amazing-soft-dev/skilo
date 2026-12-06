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
