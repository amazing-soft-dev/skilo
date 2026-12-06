# React Native / Expo

Source: reactnative.dev, "Testing overview".

## Levels

| Level | Tools | Use for |
|---|---|---|
| unit | Jest | hooks logic, reducers, formatters, API clients with fakes |
| component | Jest + **React Native Testing Library** (RNTL) | screen behavior: what the user sees and presses |
| e2e | Maestro (YAML flows), Detox (gray-box, syncs with the app), Appium | vital flows only: auth, core feature, payments |

## Rules

- Test what users see: query by text, role and accessibility label (`getByRole`, `getByText`, `getByLabelText`). Use `testID` only as a last resort.
- Use `userEvent` (RNTL) or `fireEvent.press` / `changeText`.
- Keep logic out of components (hooks or plain modules) so most tests are fast Jest tests.
- Mock native modules at the module boundary only (`jest.mock('react-native-…')`). Many libraries ship official Jest mocks; use those.
- Keep snapshots small and few. Never run `--updateSnapshot` blindly; review every change.
- Detox waits for the app to be idle, so avoid manual sleeps. For Maestro, use `assertVisible` with timeouts, not fixed waits.

## RED example (RNTL)

```tsx
test('adds an item to the grocery list', async () => {
  render(<GroceryList />);
  await userEvent.type(screen.getByLabelText('New item'), 'banana');
  await userEvent.press(screen.getByRole('button', { name: 'Add' }));
  expect(screen.getAllByText('banana')).toHaveLength(1);
});
```

## RN-specific cases to consider

iOS versus Android differences, keyboard avoiding, safe areas and notches, back button on Android, deep links, app state changes (background or foreground), permissions, offline, OTA updates (Expo Updates), Hermes versus JSC differences, accessibility labels for VoiceOver and TalkBack.
