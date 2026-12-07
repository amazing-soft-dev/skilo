# Risk and non-functional cases

Functional cases say what the software does. These cases say what happens when the world isn't kind. Go through the checklist for each high-priority rule, and add a case wherever the answer matters to the user.

## Risk ranking

`priority = likelihood × impact`

- **Likelihood is high** for complex logic, code that changes often, code with past bugs, concurrency, time and money arithmetic, and new dependencies.
- **Impact is high** for money, auth and permissions, data loss or corruption, privacy and PII, safety, legal or regulatory requirements, and anything on the critical path of a release.

High × high cases get every boundary, every invalid partition, a contract test if they cross a team boundary, and a mutation check in review.

## Checklist

| Area | Questions that become cases |
|---|---|
| **Errors and resilience** | dependency down, slow (timeout), returns malformed data? retry is safe (idempotent)? partial failure rolls back? |
| **Security and abuse** | unauthenticated? wrong user's resource (IDOR)? input with injection payloads (SQL, script, path `../`, command)? oversized input? replayed request? secrets kept out of logs and errors? |
| **Privacy** | the response doesn't reveal whether an account exists; PII is masked; deletion actually deletes |
| **Concurrency** | two users or two taps at once (double submit)? lost update? event order reversed? cancellation mid-operation? |
| **Time** | time zones, daylight-saving jumps, leap day, clock skew between devices, expiry exactly at the limit, long-running sessions. Use an injected or fake clock |
| **Randomness** | seeded generator in tests; assert a distribution or properties, not exact values |
| **i18n and l10n** | right-to-left text, long translations that truncate, decimal comma, non-Latin input, sorting by locale, plurals |
| **Accessibility** | every control has an accessible name; keyboard-only path works; focus order; contrast; large font or dynamic type doesn't break layout; screen-reader announcements |
| **Performance budgets** | p95 latency under X ms for N records; memory doesn't grow over 1,000 iterations; frame time under 16.6 ms; app starts in under Y s. Assert a budget, never an exact time |
| **Resources** | file handles and connections closed on error; temp files cleaned up; no leak after repeated open/close |
| **Offline and mobile** | no network, flaky network, airplane mode toggled mid-request; app killed and restored; permission denied, then granted later; low storage; battery saver |
| **Upgrade and data** | old saved data or schema still loads; migration is reversible or at least safe; a new field missing from old clients |
| **Observability** | the failure is logged with enough context; the user-facing message is actionable |
| **Secrets and config** | a secret (webhook URL, key, token) never appears in a response body, error page or log line, even when the upstream call fails. Assert it with a spy logger and the raw body. A required config value that is missing gives a clear refusal (for example 503 "not configured"), not a crash or a silent success |
| **Abuse controls** | rate limit: the Nth request in the window passes, the N+1th is refused with a retry hint, and the window resets after expiry. Do refused requests count? Where is the counter kept (per process or shared)? Bot traps, such as a honeypot field, drop silently without telling the bot |
| **Degraded capability** | scripts disabled, slow hydration, network lost, storage unavailable, permission denied, optional service not configured. The core task still works, or fails with a clear message. For progressive enhancement, test both paths: the enhanced one and the plain one, such as a form posted without scripts |
| **Host and platform layer** | the CDN, static-asset layer, proxy or framework adapter in front of your code: does a POST reach your handler or get a 405 first? Redirect status and final URL, including the trailing-slash policy. Custom 404 status and body. Security headers present on every response type. Cache headers on hashed assets. These only show up through the real runtime or its local emulator (`choosing-test-levels`) |
| **Content and references** | links resolve; IDs cited in content exist in their register; no placeholder text ("TBD", "lorem", "[name]") ships; required pages and files (privacy, security contact, robots) exist |

## Writing these cases

Use the Technique column (`security`, `a11y`, `concurrency`, `time`, `i18n`, `performance`, `error`, `degraded`, `guard`), and give each one an observable Then:

```
| T30 | R1 | user Bob, logged in | GET /orders/<Ana's order id> | 404 (not 403, so existence isn't leaked) | security | integration | high |
| T31 | R2 | 2 requests with the same Idempotency-Key | both arrive within 10 ms | one charge; second returns the first's result | concurrency | integration | high |
```

Some of these need tools beyond unit tests: load tools, accessibility scanners, fuzzers. Note the right level for each case (`choosing-test-levels`) and keep the test list as the place they're tracked.
