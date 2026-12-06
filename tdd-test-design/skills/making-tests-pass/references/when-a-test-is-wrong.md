# When a frozen test seems wrong

Sometimes an approved test really is wrong: a typo in an expected value, a misread requirement, or an interface that turned out impossible. The fix goes through the user, never around them.

## Protocol

1. **Stop.** Don't edit the test, and don't change production code to fit a test you believe is wrong.
2. **Show the conflict** in one short message:
   ```
   T7 conflicts with the spec, I think:
   - Test expects: 410 when the link is used at 10:30:00
   - Spec (auth-spec.md#reset) says: "valid for 30 minutes inclusive"
   - So 10:30:00 should still be valid.
   Options: (a) change T7's expected value to 200 and add T8 at 10:30:01 → 410, (b) keep T7, the spec is wrong.
   ```
3. **Wait for the user's decision.** If nobody can answer (an unattended run), leave the case `red`, note the question in the list, and move to the next case.
4. **On approval:** change the test in its own commit, `test: correct T7 expiry boundary (approved by <name>)`. Update the case row in the list. Run the frozen check with `--allow <path>` and quote the approval in the report.

## Not valid reasons to change a test

- "It's hard to make pass."
- "The implementation naturally returns something slightly different."
- "The assertion is too strict" (unless the spec says the detail doesn't matter).
- "It's flaky." Fix the cause instead (`writing-failing-tests` → waiting-and-time).
- "Other tests already cover it." Deleting a test needs the user's approval like any other change.

## Interface changes

If the approved test calls an interface you now think should be different (for example, a function should become a method), that is a design discussion. Propose it with the trade-off. Once agreed, update the test as a pure rename or move (no assertion changes), so the frozen check only shows the move.
