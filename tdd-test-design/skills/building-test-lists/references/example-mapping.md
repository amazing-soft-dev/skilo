# Example mapping

From Matt Wynne (Cucumber, 2015). Teams use it to agree on behavior before code; here the agent runs it with the user.

## The four cards

| Card | Becomes in the list |
|---|---|
| Story (yellow) | `# Test list:` title and `Feature:` line |
| Rule (blue) | `R1`, `R2`… under `## Rules` |
| Example (green) | a case row under `## Cases`, linked to its rule |
| Question (red) | `Q1`, `Q2`… under `## Open questions` |

## How to run it alone

1. Write the story in one sentence: who, what, why.
2. List the rules the story implies. Look for "must", "only", "never", limits, permissions, time windows, money, and states.
3. For each rule, write 2–4 concrete examples. Use real values ("Ana, 15 days after purchase"), not abstractions ("a user, some time later"). Include at least one example where the rule says **no**.
4. Whenever you'd have to guess, write a question instead.
5. Look at the shape:
   - Many rules → the story is too big. Suggest splitting it.
   - Many examples under one rule → the rule is really several rules. Split it.
   - Many questions → not ready. Ask before going further.

## Worked example (Wynne's own)

**Story:** a customer returns an item to a shop.

| Rule | Examples | Questions |
|---|---|---|
| R1: refund only with proof of purchase | has receipt → refund; forgot receipt → refused (or store credit?) | Q1: does a card statement count as proof? |
| R2: within 30 days | bought 15 days ago → refund; bought 31 days ago → refused | Q2: calendar days or business days? |
| R3: damaged items get a full refund | damaged on arrival → full refund even after 30 days? | Q3: who decides "damaged"? |

The "forgot receipt" example exposes a question nobody had asked. Surfacing those before code is the point of the exercise.

## Questions that are almost always worth asking

- What happens at exactly the limit: 30 days, 0 items, the maximum length?
- What does the user see when it fails: message, code, screen?
- Who is allowed to do this? What do the others see?
- What if it happens twice (double submit, retry, replay)?
- What if a dependency is down, slow or returns garbage?
- What about time zones, daylight-saving changes and locale (decimal separator, right-to-left text)?
- Does anything already persisted need migrating?
