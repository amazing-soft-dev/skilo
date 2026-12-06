# Test doubles

## Vocabulary (Gerard Meszaros, as popularized by Martin Fowler's "Mocks Aren't Stubs")

| Double | What it is | Example |
|---|---|---|
| dummy | passed but never used | a logger argument |
| stub | returns canned answers | `rates.get("EUR") → 1.08` |
| spy | a stub that records calls | an email sender that remembers what was sent |
| mock | pre-programmed expectations about calls, verified | "expect `charge(42)` exactly once" |
| fake | a working, lightweight implementation | in-memory repository, fake clock, local SMTP |

## Order of preference

1. **Real implementation**, when it is fast, deterministic and has no side effects outside the test.
2. **Fake.** It behaves like the real thing, so tests check state, not calls. Keep a fake honest by running the same contract tests against the fake and the real implementation.
3. **Stub**, for inputs from outside: time, config, an HTTP response.
4. **Mock or interaction check**, only when the call itself is the behavior: "the card was charged once", "the cache was not hit". Verify state-changing calls only, never reads.

## What to double

| Double it | Use the real thing |
|---|---|
| network and third-party APIs (payments, maps, LLMs) | your own classes and modules |
| clock and timers | pure functions, value objects, mappers |
| randomness and UUIDs (seed or inject them) | in-memory collections |
| hardware registers, sensors, GPU | your domain logic |
| the OS where it's slow or dangerous (sending email, printing) | the framework, in an integration test |

Never mock the code under test, or a type you own just to isolate a class. That couples tests to the internal structure, and they break on every refactor.

## Warning signs

- Mock setup is longer than the test → move up to an integration test with real parts.
- The test asserts only that a mock was called with what you just told it → it tests the mock.
- Mock data is missing fields the real response has → build test data from complete, realistic fixtures.
- A test-only method was added to production code → put it in test utilities instead.
- Mocks of the same dependency are copy-pasted across files → write one fake.

## Make code easy to double

- Inject dependencies through the constructor or parameters, not global singletons.
- Wrap each external system in a thin interface with one method per operation (the "SDK-style" seam from Matt Pocock's TDD skill). The test double then needs no conditional logic.
- Inject a clock, `now()` or a `TimeSource`, instead of calling the system time directly.
