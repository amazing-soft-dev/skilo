# Pairwise (combinatorial) testing

Use it when many independent parameters each take a few values and the full cross-product is too large. Typical examples are an OS × browser × locale × plan matrix, feature flags, device configurations and build settings.

## Why it works

NIST research (Kuhn et al.) on real failures found that most faults are triggered by one parameter value, or by an interaction of two. Covering every pair of values catches most interaction bugs at a fraction of the cost.

Example: 4 parameters with 3 values each give 81 combinations in full, but about 9–10 cases cover every pair.

## Steps

1. List the parameters and their values, using partitions, not every possible value.
2. Write down constraints, for example "Safari only on macOS/iOS".
3. Generate the set with a tool. Don't do it by hand past 3 parameters:
   - Microsoft PICT (`pict model.txt`), which is free and supports constraints;
   - `allpairspy` (Python), `pairwise` packages for JS, or the generators built into Hypothesis or JUnit Pioneer.
   Adding a tool or dependency is the user's call. Ask first.
4. Add the high-risk combinations explicitly on top of the generated set, for example the most popular configuration and the one from the last incident.
5. Use the Technique `pairwise` and list the generated rows as cases, or as one parameterized test.

## Example PICT model

```
OS:      Windows, macOS, Linux
Browser: Chrome, Firefox, Safari
Locale:  en-US, de-DE, ar-SA
Plan:    Free, Pro
IF [Browser] = "Safari" THEN [OS] = "macOS";
```

## Don't use pairwise for

- Conditions whose combinations have different specified outcomes. Use a decision table.
- Sequences of actions. Use state transitions.
