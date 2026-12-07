# Waiting, time and randomness

Most flaky tests come from three sources: guessing how long to wait, reading the real clock, and unseeded randomness. Fix the cause. Never add a retry or a longer sleep.

## Wait on conditions, never on time

| Instead of | Use |
|---|---|
| `sleep(2)` then assert | poll until the condition holds, with a timeout and a clear message |
| Playwright `waitForTimeout(1000)` | `await expect(locator).toHaveText('Saved')` (web-first assertions retry) |
| Espresso / Compose sleeps | idling resources; the Compose rule waits for idle automatically |
| XCUITest `sleep` | `element.waitForExistence(timeout:)` / `XCTNSPredicateExpectation` |
| Flutter `Future.delayed` | `tester.pump(duration)`; `pumpAndSettle()` only when animations end |
| Appium `Thread.sleep` | explicit waits on element conditions |

A polling helper, from obra/superpowers "condition-based-waiting":
- re-read the state inside the loop (don't cache it before the loop);
- poll briefly (about 10–50 ms), with an overall timeout;
- on timeout, fail with the condition that wasn't met ("order status never became PAID; last: PENDING").

A fixed delay is acceptable only when timing itself is the behavior, such as debounce or a rate limit. Even then, prefer a fake clock.

**Readiness signals.** When the thing under test becomes interactive asynchronously (a hydrated web component, an app finishing startup, a service warming up), have it expose a signal the test can wait on: an attribute such as `data-ready`, a health endpoint, a log line, an idling resource. Interacting before that point tests a half-started system, and the result depends on machine speed.

## Control time

- Inject a clock: `now()` function, `Clock` / `TimeSource` / `java.time.Clock` / Swift `Clock` / Go interface.
- Fake timers: Jest/Vitest `vi.useFakeTimers()`, Python `freezegun` or `time-machine`, kotlinx `runTest` virtual time, Flutter `fakeAsync`, .NET `TimeProvider` + `FakeTimeProvider`, Rx `TestScheduler`.
- Test the edges with exact instants, for example 10:29:59.999 and 10:30:00.000.
- Use time zones explicitly. Set the test's zone (`TZ=UTC`, or a fixed zone per test) and add cases for daylight-saving transitions in a zone that has them.

## Control randomness

- Inject a random source, or seed it, and print the seed on failure.
- Generate IDs and UUIDs through an injected generator, so assertions can be exact.
- Where outcomes are random by design, assert properties: in range, a distribution over many runs, invariants.

## Shared state and order

- No test depends on another's leftovers. Each creates and cleans up its own data.
- Parallel runners (Swift Testing, pytest-xdist, Vitest threads, Go `t.Parallel`) expose hidden shared state. Fix the sharing; don't serialize everything.
- Run new tests repeatedly before trusting them. Meta's TestGen-LLM accepted a test only if it passed 5 times out of 5. Repeat runs: `pytest --count=5` (pytest-repeat), `go test -count=5`, `vitest --repeat`, Jest loop, `xcodebuild -test-iterations 5`.

## Network and external services

- No real third-party calls in unit or integration tests. Use fakes, `page.route` / MSW, `URLProtocol` stubs, WireMock, or Testcontainers for things you own.
- Make timeouts configurable, so tests can use small values.
