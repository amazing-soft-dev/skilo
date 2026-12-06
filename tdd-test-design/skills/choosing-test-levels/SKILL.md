---
name: choosing-test-levels
description: Chooses the cheapest test level and seam that can catch each case (unit, component, integration, contract, end-to-end), when to use real code, fakes, stubs or mocks, and the native test tools for the platform (web, backend/API, Android, iOS/macOS, Flutter, React Native, desktop Windows/macOS/Electron/Qt, CLI and libraries, embedded C, games, data/ML). Use when deciding where a test belongs, setting up a test harness on an unfamiliar platform, or when tests are slow or flaky because they sit at the wrong level.
---

# Choosing test levels

For each case in the test list, choose **where** it runs and **what is real**. Then fill in the Level column.

## Checklist

```
- [ ] 1. Stack detected; platform file read
- [ ] 2. Level chosen per case (lowest level that gives real confidence)
- [ ] 3. Seam and doubles chosen per case
- [ ] 4. Harness exists, or the setup work is listed as a task
```

## 1. Detect the stack

```
node <this skill>/scripts/detect-test-stack.mjs <repo> [--json]
```

It prints each stack, its runners, likely commands and the platform file to read. Commands in README, CLAUDE.md or CI take priority over its guesses. If it finds nothing, ask the user.

| Platform | Read |
|---|---|
| Web front end (React, Vue, Svelte, Angular, plain) | [references/platforms/web.md](references/platforms/web.md) |
| Backend, API, services, microservices | [references/platforms/backend.md](references/platforms/backend.md) |
| Android (Kotlin, Compose, Views) | [references/platforms/android.md](references/platforms/android.md) |
| iOS, macOS, watchOS (Swift, SwiftUI, UIKit) | [references/platforms/apple.md](references/platforms/apple.md) |
| Flutter | [references/platforms/flutter.md](references/platforms/flutter.md) |
| React Native / Expo | [references/platforms/react-native.md](references/platforms/react-native.md) |
| Desktop: WPF, WinForms, WinUI, Electron, Qt, AppKit | [references/platforms/desktop.md](references/platforms/desktop.md) |
| CLI tools, libraries, SDKs | [references/platforms/cli-library.md](references/platforms/cli-library.md) |
| Embedded C/C++, firmware | [references/platforms/embedded.md](references/platforms/embedded.md) |
| Games (Unity, Unreal, Godot, custom engines) | [references/platforms/games.md](references/platforms/games.md) |
| Data pipelines, ML | [references/platforms/data-ml.md](references/platforms/data-ml.md) |

## 2. Choose the level

**Rule:** use the lowest level that can catch the bug with real confidence. Go up a level only when the bug lives in the wiring between parts, in the framework, or in what the user actually sees.

| Level | Catches | Cost | Use for |
|---|---|---|---|
| unit | logic, rules, calculations, state machines | ms; no I/O | most rules, partitions, boundaries, decision tables |
| component | one UI component or module with its real children, fake edges | ms to s | screen behavior, view models with real mappers |
| integration | your code plus a real DB, filesystem, queue or framework | s | queries, migrations, serialization, the HTTP layer |
| contract | agreement between consumer and provider | s | API shape between teams or services |
| e2e | whole system as the user sees it | s to min; flaky risk | a few critical journeys: sign in, pay, the core flow |
| manual | what you can't yet automate | human time | exploratory testing, hardware feel; write the steps down |

The portfolio shape depends on the architecture ([references/levels.md](references/levels.md)): a pyramid for logic-heavy code, a trophy for UI-heavy front ends, a honeycomb for microservices. In all three, keep e2e to a few critical journeys.

## 3. Seam and doubles

A **seam** is the place a test calls in and observes from: a public function, endpoint, screen, command or message. Test through public seams, never private methods.

Doubles, in order of preference (Google, "Software Engineering at Google", ch. 13): **real → fake → stub → mock**. Mock only what you don't own or can't run fast: network, clock, randomness, payment providers, hardware. Details: [references/test-doubles.md](references/test-doubles.md).

## 4. Harness

If the level a case needs has no harness yet (no UI test runner, no test database, no host build for firmware), add the setup as its own task before RED. Ask before adding any dependency.

## Gotchas

- Tests that are slow or flaky usually sit too high. Push the logic down into a pure unit and keep one wiring test.
- "Unit" means a unit of behavior, not one class. A test that uses three real classes and no I/O is still a fast unit test.
- An e2e test that fails because a third-party sandbox is down tells you nothing about your code. Prefer contract tests with fakes for third parties.
