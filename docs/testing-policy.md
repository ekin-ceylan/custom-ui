# Testing Policy

Tests live under `src/tests` in three layers. Choose the layer that matches the
behavior being tested rather than treating the layers as interchangeable.

## Test Layers

### Unit tests

Unit tests in `src/tests/unit-tests` verify an individual unit's behavior in
isolation. Keep their scope focused on that unit and its observable results.

### Component tests

Component tests in `src/tests/component-tests` verify Web Components from a
user's perspective. Treat the component as a black box: interact through its
public interface and verify observable behavior rather than private state,
private methods, or implementation details.

Examples include rendering and slot behavior, keyboard and pointer interaction,
focus, accessibility, lifecycle effects, events, and user-visible validation.

### Smoke tests

`src/tests/smoke-tests` is reserved for smoke tests. Their scope and detailed
standards have not yet been established.

## Test Design

- Keep cases focused on a single behavior and use clear, explicit expectations.
- Prefer realistic interactions and avoid implementation-coupled assertions.
- Avoid snapshot-heavy tests for dynamic UI behavior.
- Every bug fix should include a regression test that fails without the fix.
- Keep tests under `src/tests` in feature-oriented folders and name them
  `*.test.js`.

### Characterization tests

Tests may document current behavior without making it a guaranteed contract.
Clearly identify such tests. If one fails, review the behavior change rather
than assuming it is a bug or automatically changing the expectation.

## Contexts and Case Codes

For unit and component tests, group related cases by context. Each context has
its own `describe`, and the `describe` name starts with that context's first
case code. Each test case name starts with its own code.

Codes use a descriptive prefix and a context number followed by a two-digit case
number. Start each context at `X01`: for example, the first context can contain
`XXX-101` and `XXX-102`, the second `YYY-201` and `YYY-202`, and the third
`ZZZ-301`. After the ninth context, continue with `1001`, `1101`, and so on.

For parameterized tests, use one case code when multiple inputs exercise the same
behavior. Assign separate codes when the rows represent different cases. List
each case once in the case list, even if it runs with multiple inputs.

```js
describe('LAYOUT-101 Responsive layout', () => {
    it('LAYOUT-101 shows one card on a narrow screen', () => {
        // Test the first case.
    });

    it('LAYOUT-102 shows multiple cards on a wider screen', () => {
        // Test the second case.
    });
});

describe('PAGER-201 Page navigation', () => {
    it('PAGER-201 moves to the next page', () => {
        // Test the first case in this context.
    });
});
```

## Case List

At the end of each unit and component test file, maintain a commented list of
its test cases, grouped by context. Include each case's code and a short
description. Keep the list consistent with the tests and use these statuses:

- `[ ]` - The test has not yet been written.
- `[x]` - The test has been written, whether it passes or fails.
- `[-]` - The case has been cancelled or is out of scope, for example after a
  design decision changes. These entries are generally temporary; remove them
  once the design is stable.

```js
/*
 * Responsive layout
 * [x] LAYOUT-101 - Shows one card on a narrow screen.
 * [x] LAYOUT-102 - Shows multiple cards on a wider screen.
 *
 * Page navigation
 * [x] PAGER-201 - Moves to the next page.
 */
```

## Running Tests

The Vitest browser configuration is the canonical runner for the repository.
Run relevant tests while iterating with `npm test -- <test-file>`; `npm test`
runs the complete suite. All tests are expected to run together successfully.
