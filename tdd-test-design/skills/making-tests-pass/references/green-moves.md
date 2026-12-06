# Green moves

From Kent Beck, "Test-Driven Development: By Example". There are three ways to get from red to green. Choose by how sure you are of the implementation.

| Move | When | How |
|---|---|---|
| **Obvious implementation** | the solution is clear and small | type it, run the test. If it fails unexpectedly, back off to fake it |
| **Fake it** | unsure, or the first case of a rule | return the literal the test expects, then let the next case force the generalization |
| **Triangulate** | you need a second example to see the general rule | add the next case from the list (already approved) and generalize when two examples disagree with the fake |

## Triangulation example

```
T1: total([]) == 0          → return 0                          (fake)
T2: total([5]) == 5         → return items.length ? items[0] : 0 (still faking)
T3: total([5, 3]) == 8      → return sum(items)                  (forced to generalize)
```

Each step is tiny, and the test list, not the agent, decides when generalization happens. That is why ZOMBIES ordering matters.

## Rules for GREEN

- Change production code only.
- Write the least code that passes. Error handling, options and edge cases arrive when their own cases do.
- Keep it compiling and green as often as possible. If you've been red for a long time, step back: undo, pick a smaller case, or split the case (and ask the user).
- No new dependencies without asking.
- If passing needs a design change bigger than this case, make the structural change first, as its own green-to-green refactoring. Then make the behavioral change. Beck's "parallel change" keeps the old and new paths side by side until the switch.

## Signs you're overshooting

- Code paths no test executes. Run coverage on the changed files to find them.
- New public functions, parameters or config flags that no case mentions.
- "Generic" frameworks or abstractions for a single use. Duplication is a hint, not a command (Beck).
- Error messages or handling for situations the list doesn't contain. Add them as cases, or remove them.
