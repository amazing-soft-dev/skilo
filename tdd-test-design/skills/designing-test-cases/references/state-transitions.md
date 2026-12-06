# State transitions

Use them for anything with a lifecycle: orders, documents, connections, sessions, media players, game characters, device modes, wizards and permissions.

## Steps

1. Name the states, for example `Draft`, `Submitted`, `Paid`, `Shipped`, `Cancelled`.
2. Name the events, for example `submit`, `pay`, `ship`, `cancel`, `timeout`.
3. Draw the table: rows are states, columns are events, and each cell holds the next state or `✘` (not allowed).
4. Cases:
   - **every valid transition** at least once (0-switch coverage);
   - **the invalid transitions that matter**, especially ones a user, retry or race can trigger (pay twice, cancel after ship);
   - **important paths** of 2+ transitions (1-switch coverage) for high-risk flows;
   - what is **persisted or emitted** on each transition (events, emails, audit log).

## Example: order

| State \ Event | pay | ship | cancel |
|---|---|---|---|
| Submitted | Paid | ✘ | Cancelled |
| Paid | ✘ (no double charge) | Shipped | Cancelled + refund |
| Shipped | ✘ | ✘ | ✘ ("contact support") |
| Cancelled | ✘ | ✘ | ✘ (idempotent, no error?) → ask |

Cases this produces include "pay twice charges once", "cancel after pay issues a refund" and "cancel after ship is refused with a message".

## Platform lifecycles worth modeling

| Platform | States to include |
|---|---|
| Android | created → started → resumed → paused → stopped → destroyed; process death; configuration change (rotation) |
| iOS | not running → inactive → active → background → suspended; scene disconnect |
| Desktop | dirty/clean document; window focus; app quit with unsaved work |
| Web | logged out / logged in / session expired; tab hidden; offline |
| Network client | disconnected → connecting → connected → reconnecting; backoff |
| Embedded | boot → idle → active → sleep → fault; watchdog reset |
| Games | menu → playing → paused → game over; save/load |

## Testing tip

Pull the state machine out of the UI or framework into a plain object (`reduce(state, event) → state`). Then every row of the table becomes a fast unit test, and one UI or integration test proves the wiring.
