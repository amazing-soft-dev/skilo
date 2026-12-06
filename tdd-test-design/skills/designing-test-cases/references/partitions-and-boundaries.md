# Equivalence partitions and boundary values

From the ISTQB black-box techniques. Use them for any input with a range, a length, a count, a type or a set of allowed values.

## Partitions

1. Split each input into classes the code should treat the same way. Include invalid classes.
2. Write one case per class. More cases from the same class add cost and catch nothing new.
3. Combine invalid classes one at a time, so a failure points at exactly one cause.

Example: transfer amount, rule "0.01 to 10,000.00, two decimals".

| Partition | Representative | Expected |
|---|---|---|
| valid range | 250.00 | accepted |
| zero or negative | -5.00 | refused "amount must be positive" |
| above max | 20,000.00 | refused "limit is 10,000.00" |
| too many decimals | 1.005 | refused, or rounded? → ask |
| not a number | "abc" | refused "invalid amount" |
| missing | (empty) | refused "amount required" |

## Boundaries

Bugs cluster at edges: `<` versus `<=`, off-by-one, empty versus one.

- **2-value:** the boundary and its nearest neighbor outside the range.
- **3-value:** the boundary and both neighbors. Use it for high-risk rules.

For 0.01–10,000.00 with 3-value BVA, the cases are 0.00, 0.01, 0.02, 9,999.99, 10,000.00, 10,000.01.

### Boundaries people forget

| Kind | Edges |
|---|---|
| collections | 0, 1, max, max+1; first and last element |
| strings | empty, 1 char, max length, max+1; whitespace only; multibyte characters (emoji, CJK) at the length limit |
| numbers | 0, −1, MAX_INT and overflow, float precision (0.1 + 0.2), negative zero, NaN |
| time | midnight, end of month, Feb 29, daylight-saving jumps, year end, epoch, time zone ±14h, expiry exactly at the limit |
| money | smallest unit, rounding mode, currency with 0 or 3 decimals (JPY, KWD) |
| files and I/O | empty file, no trailing newline, very large file, read-only, path with spaces or Unicode |
| UI | shortest and longest label, smallest supported screen, largest font scale |
| hardware | buffer full, register at max value, timer wrap-around, low battery |

## Writing the cases

Put the exact boundary value in Given or When, and the exact result in Then. Use the Technique `boundary` or `partition`.

```
| T7 | R2 | balance 100.00 | withdraw 100.00 | balance 0.00; succeeds | boundary |
| T8 | R2 | balance 100.00 | withdraw 100.01 | refused "insufficient funds"; balance unchanged | boundary |
```
