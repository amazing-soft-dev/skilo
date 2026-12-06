# Test list: Password reset request

- Feature: A user who forgot their password can request a reset link by email.
- Sources: issue #142, docs/auth-spec.md#reset
- Platform: backend
- Status: approved
- Approved by: Dana, 2026-12-01

## Rules

- R1: A reset link is sent only to a registered, verified email.
- R2: The response never reveals whether an email is registered.
- R3: A link expires 30 minutes after it is issued.

## Cases

| ID | Rule | Given | When | Then | Technique | Level | Priority | Status |
|----|------|-------|------|------|-----------|-------|----------|--------|
| T1 | R1 | verified user ana@example.com | POST /password-resets with her email | 202, one email queued to ana@example.com | zombies-one | integration | high | green |
| T2 | R2 | no user with bob@example.com | POST /password-resets with that email | 202 with the same body as T1, no email queued | partition | integration | high | red |
| T3 | R3 | link issued at 10:00 | used at 10:29:59 | password form shown | boundary | unit | high | todo |
| T4 | R3 | link issued at 10:00 | used at 10:30:00 | 410 "link expired" | boundary | unit | high | todo |

## Open questions

- Q1: Should unverified users get a reset link? Answer: No, send the verification email again instead.

## Out of scope

- Rate limiting (covered by the gateway, ticket #150).

## Discovered while coding

- None yet.
