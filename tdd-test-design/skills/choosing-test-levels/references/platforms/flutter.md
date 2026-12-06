# Flutter

Source: docs.flutter.dev, "Testing Flutter apps".

## Levels

| Level | Tools | Use for |
|---|---|---|
| unit | `package:test` / `flutter_test` | models, blocs/cubits, notifiers, repositories with fakes |
| widget | `flutter_test` (`testWidgets`, `WidgetTester`) | one screen or widget: renders, taps, states. Fast, no device |
| integration | `integration_test` package, on a device or emulator | full app flows, real plugins |
| native UI | `patrol` | system dialogs, permissions, notifications, which `integration_test` can't touch |
| golden | `matchesGoldenFile` | visual regressions, with a person reviewing each update |

Commands: `flutter test` (unit and widget), `flutter test integration_test` (needs a device).

The Flutter docs recommend many unit and widget tests, plus enough integration tests to cover the important use cases.

## Rules

- Find widgets by text, `Key`, or semantics label. Use `tester.tap`, `enterText` and `drag`.
- Use `pump()` to advance one frame. Use `pumpAndSettle()` only when animations end; with infinite animations it times out.
- Scroll with `scrollUntilVisible` before interacting with items in a long list.
- Prefer **fakes** (hand-written or `mocktail` stubs) for repositories, and inject them with your state-management tool.
- Time: use `fakeAsync` or the `clock` package rather than real delays.

## RED example (widget test)

```dart
testWidgets('empty cart shows message', (tester) async {
  await tester.pumpWidget(MaterialApp(home: CartScreen(items: const [])));
  expect(find.text('Your cart is empty'), findsOneWidget);
});
```

## Flutter-specific cases to consider

Platform differences (iOS vs Android behavior), text scale factor, RTL, keyboard covering inputs, back button and `PopScope`, app lifecycle (`AppLifecycleState`), offline, plugin failures (camera unavailable), web and desktop targets if you ship them.
