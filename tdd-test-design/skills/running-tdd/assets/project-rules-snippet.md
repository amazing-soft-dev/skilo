# TDD rules for CLAUDE.md / AGENTS.md

Paste the block below into the project's agent instructions only if the user asks for it. Fill in the commands.

```markdown
## Testing (test-first)

- Test commands: all `<cmd>` · one file `<cmd> <path>` · one test `<cmd> -t "<name>"`
- Start every session by running the full test command once.
- Work test-first: test list in `test-lists/<feature>.md`, approved by a human before any test code.
- One case at a time: write the test, see it fail for the expected reason, write the simplest code to pass, refactor while green.
- Expected values come from the spec or hand-worked examples, never from running the code.
- Never delete, skip, loosen or rewrite an approved test to get green. Ask first.
- Mock only what we don't own: network, clock, randomness, filesystem edges, hardware.
- Structural changes (refactors) and behavioral changes go in separate commits.
- Never claim "passing" without the command and its output from this session.
```
