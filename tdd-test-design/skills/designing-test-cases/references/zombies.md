# ZOMBIES: ordering cases

James Grenning's mnemonic for choosing the **next** test so that the design grows in small, safe steps. Z, O and M set the order. B, I, E and S apply throughout.

| Letter | Meaning | Typical first cases |
|---|---|---|
| **Z**ero | nothing, empty, none, first use | empty list, new account, no items, no config file |
| **O**ne | a single item or event | one item in the cart, one message, one tick |
| **M**any | more than one: order, aggregation, capacity | three items, FIFO order, a full buffer |
| **B**oundaries | edges between behaviors | capacity, limits, wrap-around (see `partitions-and-boundaries.md`) |
| **I**nterface | decide the API from the caller's side | the test is the first caller: what's the nicest call? |
| **E**xceptions | errors and refusals | full, empty, timeout, invalid, unauthorized |
| **S**imple | simple scenarios, simplest solution | make each step pass in the most obvious way |

## Why order matters

- Zero and One cases are cheap to pass and force you to decide the interface early, while that is still cheap.
- Many cases force the general implementation, so you don't hard-code.
- Test order shapes the design. Uncle Bob's sorting kata shows that one sequence of tests drives toward bubble sort and another toward quicksort. If the design gets stuck, consider restarting with a different order (Beck, "Canon TDD").

## Applying it to the list

Sort each rule's cases Z → O → M → B → E before Gate A. The first case to build is usually the Zero case of the most central rule.

## Beyond collections

| Domain | Zero | One | Many |
|---|---|---|---|
| API | no records → `[]` | one record | pagination over 3 pages |
| UI screen | empty state with its message | one row | list scrolls; sort order |
| CLI | empty stdin | one line | 10,000 lines (streaming, not loaded all at once) |
| Event handler | no subscribers | one subscriber | order of delivery; one failing subscriber doesn't block the others |
| Game | no enemies | one enemy | spawn cap; targeting the closest |
