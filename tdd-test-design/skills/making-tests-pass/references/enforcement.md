# Enforcing TDD beyond instructions

Instructions in a skill are advice. An agent can still edit any file it has access to. The VS Code TDD guide says so directly, and Anthropic's Claude Code docs recommend deterministic hooks for rules that must hold. Offer these options to the user. Change settings, hooks or CI only with their explicit go-ahead.

## Options, lightest first

| Option | What it does | Cost |
|---|---|---|
| **Frozen check in the loop** | `check-frozen-tests.mjs --base <red-commit>` after every GREEN | none; already part of this skill |
| **Frozen check in CI** | run the same script in CI against the PR's RED commit, or the merge base, for test paths | a CI step; needs the RED commit convention |
| **Human review between phases** | the user reviews the RED commit before GREEN starts (Böckeler's "AI writes failing tests, human reviews") | human time; the strongest guarantee |
| **Read-only reviewer** | a review subagent with only Read/Grep/Glob tools checks the diff against the list | some tokens; tool-enforced, not prompt-enforced |
| **Hook-based guard** | e.g. `nizos/tdd-guard` (Claude Code `PreToolUse` hooks on Write/Edit) blocks implementation edits when no failing test exists, or test edits during GREEN. Its README now points new users to its successor | setup per language; the AI judge in it isn't deterministic |
| **Mutation testing gate** | measures whether the tests can catch injected bugs, whatever process produced them | CI time (see `reviewing-tests` → mutation-testing) |

## A simple deterministic rule set

If the user wants hooks without a third-party tool, the policy that maps cleanly to a `PreToolUse` hook is:
- During GREEN, block Write/Edit on paths matching the test patterns, unless the user approved that path.
- Block shell commands that write files (`sed -i`, `>` redirection into test paths), so they can't be used to bypass the edit hook.

Write the hook script into the project's `.claude/hooks/` only on request, test it, and show the user the settings change before applying it.

## Why bother

Böckeler's 2026 experiment (martinfowler.com, "TDD inside the agent loop") found that agent-run TDD by itself didn't measurably improve quality. Agents faked RED steps and wrote tautological tests. The leverage came from reviewed, frozen scenarios and mutation scores. That is why this plugin pairs the process with the frozen check and the review phase.
