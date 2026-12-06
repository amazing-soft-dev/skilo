# Web front end

## Levels

| Level | Tools | Use for |
|---|---|---|
| unit | Vitest, Jest | formatters, validators, reducers, hooks with no DOM, state machines |
| component | Testing Library (+ Vitest/Jest + jsdom/happy-dom), Vitest browser mode, Playwright component tests | a component's behavior: renders, user events, states |
| integration | Testing Library with real children, MSW (Mock Service Worker) for the network | a page or feature with a fake API |
| e2e | Playwright, Cypress | a few journeys: sign up, checkout, critical forms |
| visual / a11y | Playwright screenshots, axe-core (`@axe-core/playwright`) | layout regressions, automated accessibility checks |

## Rules (Testing Library guiding principles, Playwright best practices)

- Test what the user sees and does, not component internals, props or state.
- Query in this order: `getByRole` (with name) → `getByLabelText` → `getByPlaceholderText` → `getByText` → `getByDisplayValue` → alt and title → `getByTestId`, as a last resort.
- Use `userEvent` rather than `fireEvent`, because it simulates a real user.
- Playwright: use web-first assertions such as `await expect(locator).toBeVisible()`. Never use `expect(await locator.isVisible())`, which doesn't retry.
- Keep each test isolated, with its own storage and data. Use a setup project for login state.
- Fake third-party services with `page.route` or MSW, never with live sandboxes.
- No `waitForTimeout` or sleeps. Wait for a visible condition.

## RED example (Vitest + Testing Library)

```ts
test('shows an error when the email is invalid', async () => {
  render(<SignupForm />);
  await userEvent.type(screen.getByLabelText('Email'), 'ana@');
  await userEvent.click(screen.getByRole('button', { name: 'Create account' }));
  expect(screen.getByRole('alert')).toHaveTextContent('Enter a valid email');
});
```

It fails first with "Unable to find role alert". That is the right reason: the behavior is missing.

## Web-specific cases to consider

Keyboard-only use and focus management, screen-reader names, back/forward and deep links, refresh mid-flow, slow network (loading states), double submit, session expiry, responsive breakpoints, hydration mismatches (SSR), browser storage unavailable.
