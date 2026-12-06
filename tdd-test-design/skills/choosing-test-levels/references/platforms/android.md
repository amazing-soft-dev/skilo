# Android

Source: developer.android.com, "Fundamentals of testing" and "Test your Compose layout".

## Levels

| Level | Where it runs | Tools | Use for |
|---|---|---|---|
| local unit | host JVM (`src/test`) | JUnit 4/5, kotlinx-coroutines-test, Turbine (Flow), MockK, Truth | ViewModels, use cases, repositories with fakes, mappers |
| local, Android APIs | host JVM | Robolectric | code that touches the Android framework, without an emulator |
| instrumented | device or emulator (`src/androidTest`) | AndroidX Test, Espresso, Compose UI test, Room in-memory DB | UI behavior, DB integration, real framework behavior |
| e2e / flows | device farm or emulator | UI Automator, Maestro, Appium | journeys across apps or system UI (permissions, notifications) |

Commands: `./gradlew testDebugUnitTest` (local) and `./gradlew connectedDebugAndroidTest` (needs a running device or emulator).

## Rules

- Keep logic out of Activities and Fragments, and keep `Context` out of ViewModels, so most tests run locally in milliseconds.
- Inject dependencies (Hilt or manual) and use **fakes** for repositories rather than mocks.
- Coroutines: use `runTest` with `StandardTestDispatcher`, and inject dispatchers rather than hard-coding `Dispatchers.IO`.
- Compose: test through the semantics tree with `createComposeRule()`. Find nodes by text, content description, or `testTag` as a last resort. The rule waits for the UI to be idle, so don't sleep.
- Feed screens a fake UI state to test every state: loading, empty, error, content.

## RED example (Compose)

```kotlin
@Test fun emptyCart_showsEmptyMessage() {
    composeRule.setContent { CartScreen(state = CartUiState(items = emptyList())) }
    composeRule.onNodeWithText("Your cart is empty").assertIsDisplayed()
}
```

## Android-specific cases to consider

Rotation and configuration changes, process death and restore (`SavedStateHandle`), back navigation, runtime permissions denied or granted later, notifications, Doze and background limits, offline, dark theme, font scale, RTL, small screens and foldables, API-level differences.
