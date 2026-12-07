# Test list format

The lint script checks these rules. If you can't run it, check them by hand.

## Header lines

| Line | Rule |
|---|---|
| `# Test list: <feature>` | required |
| `- Status:` | `draft` → `approved` → `done` |
| `- Approved by:` | name and date, required when status is `approved` or `done`. Only the user approves; never fill it in yourself |
| `- Sources:`, `- Platform:`, `- Feature:` | recommended |

## Rules section

`- R<n>: <rule>`. Every rule needs at least one case. Every case's Rule cell names defined rules; several rules are comma-separated.

## Cases table

| Column | Allowed values / rule |
|---|---|
| ID | `T1`, `T2`… unique. In a list split across files, add an area prefix: `AUTH-T1`. Never renumber: later phases, tests and commits refer to IDs |
| Rule | `R1`, or `R1, R3` |
| Given | the state before: data, user, time, device state. Concrete values |
| When | exactly one action or event |
| Then | an observable result: return value, response, stored state, emitted event, UI text, exit code, log, message on the wire |
| Technique | how the case was chosen: `zombies-zero`, `zombies-one`, `zombies-many`, `partition`, `boundary`, `decision-table`, `state-transition`, `pairwise`, `property`, `error`, `security`, `a11y`, `concurrency`, `time`, `i18n`, `performance`, `degraded` (a capability is missing: scripts off, offline, permission denied), `guard` (things that refer to each other stay consistent), `characterization`, `regression`, `example` |
| Level | `unit`, `component`, `integration`, `contract`, `e2e`, `manual` |
| Priority | `high`, `medium`, `low`, from risk: likelihood × impact |
| Status | `todo` → `red` → `green`; `blocked` (waits on work not built yet; needs a line under `## Blocked`); or `dropped` (give the reason under Out of scope) |
| Delivered by | optional column: the issue, PR or milestone that ships the case. Use it when one spec is delivered in several pieces. The lint warns when a cell is empty |

`done` requires every case to be `green` or `dropped`. A `blocked` case keeps the list from being `done`.

## Blocked section

`- T<n>: <what the case waits for, and which piece delivers it>`. Required for every `blocked` case. Remove the line when the case goes back to `todo`.

## Tracing cases to tests

Put the case ID in each test's name or parameter ID: `test('T7: refuses an expired link')`, `pytest.param(..., id="T7-expired")`. `reviewing-tests/scripts/trace-cases.mjs` then finds red or green cases that no test names.

## Open questions

`- Q<n>: <question> Answer: <answer>`. An approved list has an answer on every line. Write `- None.` if there were none.

## Writing good cells

| Weak | Strong |
|---|---|
| Then: works correctly | Then: returns `422` with `{"field":"email","error":"invalid"}` |
| Given: a user | Given: verified user ana@example.com with 2 saved cards |
| When: user edits and saves | Split into two cases: "edits" and "saves" |
| Then: error is handled | Then: banner "Couldn't save. Retry?" is shown and the draft is kept |
| Given: some time later | Given: link issued at 10:00, clock at 10:30:00 |

## Status flow during the loop

- `writing-failing-tests` sets `red` only after the failure reason has been checked.
- `making-tests-pass` sets `green` only after the full suite passes and the frozen check is OK.
- `reviewing-tests` may set a case back to `todo` if its test turned out to be hollow.
