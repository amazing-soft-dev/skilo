# Is it red for the right reason?

A RED that fails for the wrong reason proves nothing. The VS Code TDD guide asks the agent to report three things: the command run, the actual failure, and why that failure reflects missing behavior rather than setup.

## Classify the output

| Output looks like | Verdict | Do |
|---|---|---|
| assertion failed: expected X, got Y (Y is a default, empty or old value) | ✔ right reason | record it; go to GREEN |
| "not implemented" thrown from your empty scaffold | ✔ right reason | record it; go to GREEN |
| expected element or route not found (UI or HTTP 404 for a new endpoint) | ✔ usually right, if the missing thing is the feature | check it isn't a typo in the locator or URL |
| syntax or compile error in the **test** | ✘ wrong | fix the test |
| cannot find module or symbol | ✘ wrong, until scaffolded | add the empty declaration (below) and rerun |
| fixture, setup or `beforeEach` crash; DB connection refused | ✘ wrong | fix the environment. The test hasn't run yet |
| timeout | ✘ suspicious | usually a wait problem (`waiting-and-time.md`), not missing behavior |
| 0 tests collected / no tests found | ✘ wrong | file name or pattern doesn't match the runner's discovery rules |
| passes | ✘ not red | behavior already exists, or the test is hollow. Investigate; never break code to force a failure |

## Report the RED

```
T4 RED: `pytest tests/test_reset.py::test_link_expires_at_30_minutes`
  AssertionError: assert 200 == 410
  Missing behavior: expiry isn't checked yet (scaffold returns the form).
```

## Minimal scaffolding by language

Add only what makes the test compile and reach the assertion. Add no logic.

| Language | Empty scaffold |
|---|---|
| Python | `def total(items): raise NotImplementedError` |
| TypeScript/JS | `export function total(items: Item[]): number { throw new Error('not implemented'); }` |
| Java/Kotlin | `fun total(items: List<Item>): Money = TODO()` / `throw new UnsupportedOperationException()` |
| C# | `public Money Total(IEnumerable<Item> items) => throw new NotImplementedException();` |
| Go | `func Total(items []Item) Money { panic("not implemented") }` |
| Rust | `pub fn total(items: &[Item]) -> Money { todo!() }` |
| Swift | `func total(_ items: [Item]) -> Money { fatalError("not implemented") }` |
| Dart | `Money total(List<Item> items) => throw UnimplementedError();` |
| C | `int cb_put(cb_t *b, int v) { (void)b; (void)v; return -99; /* not implemented */ }` |
| HTTP endpoint | route registered, returning `501 Not Implemented` |
| UI | the component or screen exists and renders nothing, or a placeholder |

A scaffold that returns a plausible value, like `return 0`, can make the Zero case pass by accident. Prefer one that throws, so the first GREEN is a real decision.
