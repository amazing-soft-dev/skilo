# Worked test lists

Short lists to copy the shape from, one per kind of software. Examples 1 and 2 come from published sources. The rest are illustrative, built with the same techniques. Each shows the rules first, then cases ordered simple → edge → failure.

Contents: 1 Embedded circular buffer · 2 Stock trade (BDD) · 3 Password reset API · 4 Mobile offline cart · 5 Desktop "unsaved changes" · 6 CLI converter · 7 Game cooldown

## 1. Circular buffer, embedded C (James Grenning, "TDD Guided by ZOMBIES")

Rules: R1 FIFO order; R2 fixed capacity; R3 put to a full buffer fails; R4 get from empty returns the default value.

| ID | Rule | Given | When | Then | Technique |
|---|---|---|---|---|---|
| T1 | R1 | new buffer, capacity 3 | check state | empty, not full | zombies-zero |
| T2 | R1 | empty buffer | put 42, then get | returns 42; buffer empty again | zombies-one |
| T3 | R1 | empty buffer | put 41, 42, 43 then get ×3 | 41, 42, 43 in that order | zombies-many |
| T4 | R2 | 3 items in a capacity-3 buffer | check state | full | boundary |
| T5 | R2 | full, then 1 get, then 1 put | get ×3 | FIFO order kept across the wrap-around | boundary |
| T6 | R3 | full buffer | put 99 | returns failure; contents unchanged | error |
| T7 | R4 | empty buffer, default −1 | get | returns −1 | error |

In Grenning's write-up, the wrap-around case (T5) exposed a wrong `IsFull()`. Boundary cases earn their place.

## 2. Selling shares (Martin Fowler, "GivenWhenThen")

| ID | Given | When | Then |
|---|---|---|---|
| T1 | 100 MSFT and 150 APPL shares; before close of trading | user sells 20 MSFT | holds 80 MSFT, 150 APPL; a sell order for 20 MSFT was executed |

Then names every observable effect: both holdings and the order. Holdings that should stay the same are checked too.

## 3. Password reset request, backend API

Rules: R1 a link is sent only to a registered, verified email; R2 the response never reveals whether an email is registered; R3 a link expires 30 minutes after issue.

| ID | Rule | Given | When | Then | Technique | Level |
|---|---|---|---|---|---|---|
| T1 | R1 | verified user ana@example.com | POST /password-resets with her email | 202; one email queued to ana@example.com | zombies-one | integration |
| T2 | R2 | no user bob@example.com | POST /password-resets with that email | 202 with the same body as T1; no email queued | partition | integration |
| T3 | R3 | link issued at 10:00 | used at 10:29:59 | password form shown | boundary | unit |
| T4 | R3 | link issued at 10:00 | used at 10:30:00 | 410 "link expired" | boundary | unit |

Answered question: "Should unverified users get a link?" Answer: "No, resend the verification email." That answer becomes a case too. R2 is a privacy rule: Then compares two responses, not one.

## 4. Offline cart sync, mobile (Android/iOS)

Rules: R1 items added offline are kept locally; R2 they sync once, in order, when online; R3 a server price change is shown before checkout.

| ID | Rule | Given | When | Then | Technique | Level |
|---|---|---|---|---|---|---|
| T1 | R1 | airplane mode, empty cart | add "Milk" | cart shows 1 item; stored locally | zombies-one | unit (ViewModel + fake repo) |
| T2 | R1 | 2 items added offline | app is killed and relaunched | both items still in cart | state-transition | integration (real local DB) |
| T3 | R2 | 2 queued adds; network returns | connectivity event | 2 POSTs, in order; queue empty | zombies-many | unit (fake API) |
| T4 | R2 | first POST times out | retry runs | no duplicate item on server (idempotency key reused) | error | contract |
| T5 | R3 | "Milk" queued at 1.99; server says 2.49 | sync finishes | banner "Price changed: Milk 2.49"; total updated | example | component (UI test) |

Mobile-specific Givens: connectivity, process death, permissions, background or foreground state.

## 5. Unsaved changes on close, desktop editor

Rules: R1 closing a clean document closes at once; R2 closing a dirty document asks Save / Don't save / Cancel.

| ID | Rule | Given | When | Then | Technique |
|---|---|---|---|---|---|
| T1 | R1 | opened, unedited doc | close window | window closes; no prompt | state-transition |
| T2 | R2 | edited doc | close window | prompt with 3 choices; window still open | state-transition |
| T3 | R2 | prompt shown | choose Save, then save succeeds | file written; window closes | state-transition |
| T4 | R2 | prompt shown; disk full | choose Save | error shown; window stays open; edits kept | error |
| T5 | R2 | prompt shown | choose Cancel | prompt closes; doc still dirty | state-transition |
| T6 | R2 | edited, then undone back to the saved text | close window | no prompt | boundary |

Model the prompt as a state machine with no UI, so T1–T6 run as fast unit tests. One UI test proves the wiring.

## 6. `csv2json` CLI

Rules: R1 converts stdin to stdout; R2 exit codes (0 ok, 1 bad input, 2 usage); R3 errors go to stderr with a line number.

| ID | Rule | Given | When | Then | Technique |
|---|---|---|---|---|---|
| T1 | R1 | empty stdin | run | stdout `[]`; exit 0 | zombies-zero |
| T2 | R1 | header + 1 row | run | stdout equals golden file `one-row.json` | zombies-one |
| T3 | R1 | quoted field with a comma and a newline | run | field kept whole | boundary |
| T4 | R3 | row 3 has too many columns | run | stderr `line 3: expected 2 fields, got 3`; exit 1; stdout empty | error |
| T5 | R2 | unknown flag `--foo` | run | usage on stderr; exit 2 | error |

## 7. Ability cooldown, game logic

Rules: R1 an ability can't be used again for 5.0 s after use; R2 cooldown pauses while the game is paused.

| ID | Rule | Given | When | Then | Technique | Level |
|---|---|---|---|---|---|---|
| T1 | R1 | used at t=0 | try at t=4.999 (fake clock) | refused; remaining 0.001 | boundary | unit (edit mode) |
| T2 | R1 | used at t=0 | try at t=5.000 | allowed | boundary | unit |
| T3 | R2 | used at t=0; paused 2 s at t=1 | try at t=6.5 | refused | state-transition | unit |
| T4 | R1 | a real scene at 60 fps | press key twice, 1 frame apart | one projectile spawned | example | play mode |

Time comes from an injected clock, never real time.
