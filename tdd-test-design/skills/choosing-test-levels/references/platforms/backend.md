# Backend, APIs, services

## Levels

| Level | Tools (examples) | Use for |
|---|---|---|
| unit | pytest, JUnit 5, Go `testing`, xUnit/NUnit, RSpec, ExUnit, Jest/Vitest | domain rules, validation, pricing, state machines |
| integration (HTTP) | FastAPI TestClient, Spring MockMvc/WebTestClient, `httptest` (Go), Supertest, ASP.NET `WebApplicationFactory` | routing, status codes, serialization, auth middleware |
| integration (data) | Testcontainers (Postgres, Kafka, Redis), a real local DB, transaction rollback per test | queries, migrations, constraints, locking |
| contract | Pact (consumer-driven), OpenAPI schema validation (Schemathesis, Dredd) | agreement with other teams and services |
| e2e | deployed stack, smoke tests | a handful of critical flows after deploy |

## Rules

- Put most logic in a domain layer with no framework imports, and unit-test it there.
- Test HTTP endpoints in-process, with a real router and serializer and a fake or containerized DB.
- Use a **real database engine** for query tests. SQLite standing in for Postgres hides dialect bugs.
- Each test owns its data: create it in the test, roll back or truncate after. Never depend on test order.
- Pact: the consumer test generates the contract; the provider replays it with **provider states** ("user 123 exists"). Ask only for the fields you use. Contract tests check shape, not business logic.
- Inject the clock, ID generator and outbound clients.

## RED example (pytest + FastAPI)

```python
def test_reset_request_for_unknown_email_looks_identical(client, outbox):
    known = client.post("/password-resets", json={"email": "ana@example.com"})
    unknown = client.post("/password-resets", json={"email": "bob@example.com"})
    assert unknown.status_code == known.status_code == 202
    assert unknown.json() == known.json()
    assert [m.to for m in outbox] == ["ana@example.com"]
```

## Backend-specific cases to consider

Authn and authz per role, IDOR (another user's ID), validation of every field, idempotency keys and retries, pagination edges, concurrent updates (optimistic locking), transactions rolled back on partial failure, timeouts to dependencies, rate limits, migrations forward and back, time zones in stored timestamps, PII in logs.
