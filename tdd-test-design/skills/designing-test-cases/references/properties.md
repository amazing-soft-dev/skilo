# Property-based cases

Instead of a few hand-picked examples, state a law that holds for **all** valid inputs and let a library generate hundreds of inputs. When a property fails, the library shrinks the input to a minimal counterexample.

Libraries: Hypothesis (Python), fast-check (JS/TS), jqwik (Java), Kotest (Kotlin), FsCheck (.NET), proptest/quickcheck (Rust), `testing/quick` and rapid (Go), SwiftCheck (Swift), glados (Dart), RapidCheck (C++). Adding one is the user's call; offer it once.

## Code that is a good fit

Parsers and serializers, encoders, normalizers, validators, sorting and comparators, data structures, money and unit conversions, state machines, and anything with an inverse.

## Property patterns (Scott Wlaschin, Trail of Bits)

Ordered from strongest to weakest. Assert the strongest one the code supports.

| Pattern | Law | Example |
|---|---|---|
| Round-trip | `decode(encode(x)) == x` | JSON, CSV, protobuf, URL encoding, save/load a game |
| Oracle | `fast(x) == slow_but_obvious(x)` | an optimized search against a linear scan; a new implementation against the old one |
| Invariant | something is preserved | sort keeps the same elements; transfer keeps the total balance |
| Idempotence | `f(f(x)) == f(x)` | normalize, dedupe, format, "apply migration" |
| Easy to verify | the check is simpler than the computation | `sorted(xs)` is ordered; `factor(n)` multiplies back to n |
| Commutativity | different paths give the same result | applying discounts in either order |
| No crash | `f(x)` doesn't throw for valid x | weakest: use only as a start, never on its own |

## Writing the case in the list

```
| T20 | R1 | any valid Order | serialize then deserialize | equals the original | property | unit |
```

Keep 2–3 example-based cases next to each property. They document the behavior for readers and pin the exact boundaries.

## Red flags

- **Tautology:** the property re-implements the code, as in `add(a, b) == a + b`. It can't fail.
- **Vacuity:** filters (`assume`) throw away most generated inputs, so almost nothing is tested. Write a generator that builds valid inputs directly.
- **"No crash" only:** proves nothing about correctness.
- **Unseeded or unreported failures:** make sure the seed or shrunk example is printed, so the failure can be reproduced, and add it as a fixed example test.

Research note: Vikram et al. (2023) found LLM-written property tests often unsound or incomplete. Review each property against the spec as carefully as an example test.
