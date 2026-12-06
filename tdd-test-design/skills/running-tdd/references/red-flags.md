# Red flags

AI agents, and people, skip TDD steps for reasons that sound reasonable. Kent Beck, Birgitta Böckeler (martinfowler.com) and the VS Code TDD guide all document agents deleting assertions, skipping tests, faking implementations and claiming green builds that weren't green. If one of these thoughts comes up, take the action in the right-hand column.

## Thoughts that mean stop

| Thought | Action |
|---|---|
| "This is too simple to need a test." | Simple code breaks too, and the test takes a minute. Write it. |
| "I'll add the tests after." | Tests written after the code pass immediately, so they prove nothing. Delete the code and start with the test. |
| "The test is wrong, I'll just adjust it." | Frozen tests change only with the user's approval. Explain how it conflicts with the spec, then ask. |
| "Let me make the expected value match the output." | That is a mirror assertion: it checks the code against itself. Work out the expected value from the spec. |
| "I'll mock it to be safe." | Mock only boundaries you don't own (network, clock, randomness, hardware). Use the real code otherwise. |
| "Skip this flaky one for now." | A flaky test is a bug in the test or the code. Fix the wait or the shared state (`writing-failing-tests` → waiting-and-time). |
| "It passed when I wrote it, good." | A test that never failed proves nothing. Make sure it fails for the right reason first. |
| "Tests probably pass." / "Should be fine." | Run them. Paste the command and the result. |
| "While I'm here, I'll also add…" | That is a feature nobody asked for. Add it to "Discovered while coding" and ask. |
| "Running the whole suite is slow; the one file is enough." | Use the focused run while iterating, but run the full suite before you claim green. |
| "The subagent said it passes." | A report isn't evidence. Run the command yourself. |

## Evidence that doesn't count

- Zero tests collected, or the runner passing because it found no tests (`--passWithNoTests`).
- A watch-mode run, or a run of only the changed file, offered as the final result.
- Coverage percentage offered as proof of correctness.
- A RED made up after the fact, or commit history rewritten to look test-first.
- A test that can only fail by crashing, because it has no assertion.

## When the user pushes back

If the user says to skip tests for this change, do what they decide. Tell them in one line what is lost, for example "no regression protection for the discount rules". Still write the list of expected behavior, so the work can be tested later.
