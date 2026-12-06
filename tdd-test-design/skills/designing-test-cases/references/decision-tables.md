# Decision tables

Use them when the outcome depends on a combination of conditions. One column is one rule, and one rule is one test case.

## Steps

1. List the conditions. Each one is true/false, or a few named values.
2. List the actions or outcomes.
3. Write every combination as a column: n boolean conditions give 2ⁿ columns.
4. Fill in the outcome for each column. **Any cell you can't fill is a question for the user.**
5. Collapse columns where a condition doesn't matter (mark it `–`), but only when the spec says so.
6. Write one case per remaining column.

## Example: free shipping

Conditions: member? order ≥ 50? ships to a remote area?

| | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|
| Member | Y | Y | Y | Y | N | N | N | N |
| Order ≥ 50 | Y | Y | N | N | Y | Y | N | N |
| Remote | N | Y | N | Y | N | Y | N | Y |
| **Free shipping** | ✔ | ? | ✔ | ? | ✔ | ✘ | ✘ | ✘ |

Columns 2 and 4 (member, remote) aren't in the spec, so they become questions: "Do members get free shipping to remote areas?" Finding these before code is the main value of the table.

## Writing the cases

Each column becomes a row in the test list with Technique `decision-table`. Name the column in Given:

```
| T12 | R4 | member, order 30.00, mainland address | checkout | shipping 0.00 | decision-table |
```

## When the table gets too big

- More than 4–5 conditions: check whether they really interact. Conditions that act independently go to pairwise (`pairwise.md`).
- Split along a condition that partitions the rest, for example "is the user logged in?".
