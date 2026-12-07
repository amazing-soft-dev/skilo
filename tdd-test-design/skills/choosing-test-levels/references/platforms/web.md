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
- **Wait for hydration before interacting** with server-rendered islands or SPAs. Have the component set a readiness marker once its handlers are attached, such as `data-ready` on the form, and wait for it. Clicking before hydration exercises the no-script path by accident and produces flaky results.
- **Test progressive enhancement on purpose.** For forms and links that must work without scripts, run the case in a context with JavaScript disabled (Playwright: `test.use({ javaScriptEnabled: false })`) and assert the final URL and page after the native submit.
- **Scope locators to the region the case is about**: `page.getByRole('main').getByRole('heading', { level: 2 })`, or a section by its label. A page-wide query also counts headers, footers, dialogs and hero widgets.
- **Never regex the raw HTML** (`page.content()`, the response text) for words or placeholders. Frameworks inject inline scripts, JSON state and hydration data that match by accident. Assert on rendered text, roles and attributes.
- **Run e2e against the production build** served the way production serves it (the framework's preview, or the host's local emulator), not the dev server. Dev servers skip the adapter, routing rules, headers and asset handling.
- **Assert exact final URLs** after redirects, including the host's trailing-slash policy (`/thanks/` vs `/thanks`). Or compare normalized URLs on purpose, and say so in the test.
- **Viewports are parameters**: loop the same assertion over the widths from the spec (for example 320, 375, 768, 1024, 1280, 1440) rather than writing one test per width.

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

Keyboard-only use and focus management, screen-reader names, back/forward and deep links, refresh mid-flow, slow network (loading states), double submit, session expiry, responsive breakpoints, no horizontal scroll at the narrowest width, hydration mismatches (SSR), scripts disabled, browser storage unavailable, dark and light color schemes, `prefers-reduced-motion`, the custom 404 returning status 404, security headers on HTML and API responses, and form endpoints reached through the host's routing layer.
