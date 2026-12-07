# Test anatomy

Sources: Google "Software Engineering at Google" ch. 12; Google Testing Blog (DAMP, test behavior, change detectors); Kent Beck "Canon TDD"; obra/superpowers "writing-good-tests".

Contents: Names · Structure · Expected values (oracles) · Assertions · Data · Parameterized tests · What not to test

## Names

Name the behavior and its condition, not the method.

| Weak | Strong |
|---|---|
| `testWithdraw` | `withdraw_refused_when_balance_is_empty` |
| `test1`, `testHappyPath` | `returns_empty_list_when_no_orders` |
| `should work` | `shows "Link expired" when used after 30 minutes` |

Follow the repo's naming style (snake_case, backticks in Kotlin, string names in JS/Swift). A failing test's name should tell a reader what broke without opening the file.

Put the case ID from the test list in the name or parameter ID, for example `T12: shows "Link expired" after 30 minutes`. Then `trace-cases.mjs` (in `reviewing-tests`) can prove every approved case has a test, and a failure in CI points straight at the case. One test can cover several IDs when they are rows of one parameterized test.

## Structure

One behavior per test, in three visible parts:

```
// Arrange (Given): build the state, with concrete values
// Act (When):      one call, one action
// Assert (Then):   observable results only
```

- No `if`, loops or string-building in a test body. Google's example: `baseUrl + "/albums"` hid a double-slash bug that the literal `"http://photos.google.com//albums"` would have exposed.
- **DAMP over DRY:** repeat setup inline if that makes the test readable alone. Helpers are fine for noise (building a valid user), but the values that matter to this case stay visible in the test.
- Every test is independent: no reliance on order or on state from another test.

## Expected values (oracles)

- **From the spec or a hand-worked example, written as a literal.** For example, total for 3 × 4.99 with 20% VAT is `17.96`, worked out by hand.
- **Never from the code under test**, including its helpers or constants. Doing so is a mirror assertion and can't fail.
- **Never copied from the actual output** after a run. Kent Beck calls this out in "Canon TDD": it destroys the double-check.
- **Characterization tests** (legacy mode) are the only exception, and are labeled as such.

## Assertions

- Assert outcomes: return value, stored state, emitted event, response, UI text, exit code.
- Assert interactions only when the call is the behavior, for example "the card was charged once".
- Prefer specific matchers that print the actual value on failure: `assertThat(list).containsExactly(...)`, `toEqual`, `#expect(a == b)`. Avoid `assertTrue(x == y)`.
- Check what must **not** change too: the balance is unchanged after a refused withdrawal; no email is queued.
- Don't assert on incidental details: exact log wording, private fields, call order that doesn't matter. Those are change detectors that break on every refactor.
- **Scope the query to what the case is about.** Find the region first (a section, a landmark, a dialog, a JSON field), then assert inside it. Whole-page or whole-document queries pick up headers, footers, injected scripts and framework state.
- **Negative assertions need a positive anchor.** "No secret in the response" passes vacuously if the request never ran. First assert that the response arrived (status, a known field), then assert what must be absent.

## Data

- Use realistic, minimal values that make the case obvious: `ana@example.com`, a balance of 100.00.
- Builders and factories create complete, valid objects. A test overrides only the field it is about.
- Factories must never silently return partial objects that the real system would reject.
- Use reserved or fake domains and numbers (`example.com`, `555-0100`, test card numbers). Never real customer data.

## Parameterized tests

Use them for partitions and boundaries of one rule. Each row is a case ID from the list, with its own readable name.

```python
@pytest.mark.parametrize("amount, ok", [
    pytest.param("0.00", False, id="T5-zero-refused"),
    pytest.param("0.01", True, id="T6-min-accepted"),
    pytest.param("10000.00", True, id="T7-max-accepted"),
    pytest.param("10000.01", False, id="T8-above-max-refused"),
])
def test_transfer_amount_limits(amount, ok): ...
```

## What not to test

- Trivial getters, setters and constructors, unless they validate, default, derive or have side effects.
- The framework itself (that the ORM saves, that React renders), unless you are characterizing a surprise.
- Private methods. Test through the public seam that uses them.
- Constants and configuration values, as such. Test the behavior they drive.
