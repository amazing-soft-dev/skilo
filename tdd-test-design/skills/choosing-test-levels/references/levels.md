# Test levels and portfolio shapes

## Sizes by resources (Google)

Google classifies tests by what they may use, not by what they're called ("Software Engineering at Google", ch. 11):

| Size | May use | Should not use |
|---|---|---|
| small | one process, one thread preferred | network, disk, sleep, system clock |
| medium | one machine, localhost network, local DB or container | external hosts |
| large | many machines, real external services | — (run less often) |

This is useful when "unit" versus "integration" is argued: ask what resources the test touches. Google's suggested mix is about 80% small, 15% medium and 5% large, with flakiness kept very low. Google reports about 0.15%, and test value erodes near 1%.

## Portfolio shapes

| Shape | Who | Emphasis | Fits |
|---|---|---|---|
| Pyramid | Mike Cohn, Google | many unit, fewer integration, few e2e | logic-heavy code: libraries, backends, firmware, game rules |
| Trophy | Kent C. Dodds | static checks → some unit → **most integration** → few e2e | UI-heavy front ends, where integration tests give the most confidence per test |
| Honeycomb | Spotify | **mostly integration tests at service edges**, few implementation-detail tests, almost no tests that depend on another live service | microservices |

Anti-patterns:
- **Ice-cream cone:** mostly manual and e2e, few unit tests. Slow, flaky and expensive.
- **Hourglass:** many unit and many e2e tests with nothing in between, so wiring bugs show up only in slow tests.

## How to decide per case

1. Can a pure function or object show the bug? → **unit**.
2. Is the bug in how you use a framework, DB, file format or OS API? → **integration** with the real thing, in a container or temp dir.
3. Is the bug in the agreement with another team's service? → **contract** (Pact or schema tests).
4. Is the bug only visible when everything is assembled: navigation, auth, deploy config? → **e2e**, and only for critical journeys.
5. Is it about rendering or layout? → a **component** test plus a few screenshot or visual tests, reviewed by a person.

## Speed budget

A focused run should finish in seconds so you can run it every TDD cycle. If the full suite is slow:
- run the focused tests while iterating;
- run the full suite before claiming green;
- run large tests in CI, and tell the user which ones you didn't run locally.
