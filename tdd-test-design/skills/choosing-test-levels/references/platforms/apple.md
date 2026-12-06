# iOS, macOS, watchOS, visionOS

Sources: Apple's Swift Testing and XCTest documentation.

## Levels

| Level | Tools | Use for |
|---|---|---|
| unit | **Swift Testing** (`@Test`, `#expect`, `#require`), or XCTest | models, view models, reducers, services with fakes |
| integration | Swift Testing or XCTest with real persistence (SwiftData or Core Data in-memory store), `URLProtocol` stubs for networking | storage, decoding, networking layer |
| UI | **XCUITest** (`XCUIApplication`) | critical flows; launch arguments put the app in a known state |
| performance | XCTest `measure` / `XCTMetric` | budgets for launch time, scrolling, heavy work |
| snapshot | swift-snapshot-testing (third party) | visual regressions, with a person reviewing each update |

Commands: `swift test` (packages), or `xcodebuild test -scheme <S> -destination 'platform=iOS Simulator,name=<Device>'`.

## Rules

- Swift Testing: `#expect` records a failure and continues; `#require` stops the test (use it to unwrap optionals). Use `@Test(arguments:)` for parameterized partitions and boundaries.
- Swift Testing runs tests in parallel by default. Shared state needs `.serialized` or, better, no sharing.
- UI tests and performance tests still use XCTest. Both frameworks can live in one target.
- Put logic in plain Swift types or `@Observable` view models with injected dependencies (protocols), not in views.
- Async code: use `async` tests with `await`, and inject a clock (`Clock` protocol). Avoid `sleep`.
- UI tests: find elements by accessibility identifier or label. Pass launch arguments to stub the network and reset state.

## RED example (Swift Testing)

```swift
@Test("withdrawal above balance is refused and balance unchanged")
func withdrawAboveBalance() throws {
    var account = Account(balance: 100)
    #expect(throws: AccountError.insufficientFunds) { try account.withdraw(100.01) }
    #expect(account.balance == 100)
}
```

## Apple-specific cases to consider

Scene and app lifecycle (background, suspended, terminated), state restoration, permission prompts (camera, location, notifications), Dynamic Type sizes, VoiceOver labels, dark mode, low-power mode, iPad multitasking and size classes, keychain, offline, OS-version availability checks.
