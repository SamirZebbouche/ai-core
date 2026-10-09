---
id: react-navigation-tests
title: Navigation is tested behaviour
version: 1
delivery: on-demand
origin: personal practice, distilled from several React projects
description: Use when adding or changing a route, a redirect or a long-running action in a React single-page application — every observable route transition gets a failing test first.
---

## Rule
- Every **observable route transition** (after login, logout, an insufficient role, the end of an action)
  is user-facing behaviour: **no navigation or redirect without a failing test first**.
- Keep a table of the baseline transitions (trigger → expected destination) and extend it with every route.
- Starting a **long-running action changes the URL** (route parameter or query), so that re-opening the
  page or the menu entry resets the view; test the URL change before writing the action.

## Why
A redirect without a test is not a contract: it regresses silently during the next refactor of routes or
guards, and users discover it. Tying long-running state to the URL makes it shareable, reloadable and
resettable, and makes it testable.

## When to apply
Single-page applications with client-side routing. Server-rendered navigation is covered by endpoint tests.

## Examples
Render the page under a memory router, with a catch-all route that prints the current path, drive the user
action, then assert the path:

```tsx
function LocationProbe() {
  const { pathname } = useLocation();
  return <div data-testid="path">{pathname}</div>;
}

it('goes back to the list after saving', async () => {
  render(
    <MemoryRouter initialEntries={['/items/42']}>
      <Routes>
        <Route path="/items/:id" element={<ItemPage />} />
        <Route path="*" element={<LocationProbe />} />
      </Routes>
    </MemoryRouter>,
  );
  await userEvent.click(screen.getByRole('button', { name: /save/i }));
  expect(await screen.findByTestId('path')).toHaveTextContent('/items');
});
```
