---
applyTo: "src/tests/**/*.test.js"
---

# Test conventions

Follow `docs/testing-policy.md` when writing or updating tests.

- Use the appropriate test layer. Treat components as black boxes and test their
  observable behavior through public interfaces and realistic interactions.
- For unit and component tests, group cases by context in separate `describe`
  blocks. Start each `describe` name with its first case code (`CODE-X01`) and
  each test name with its own code (for example, `CODE-201`, `CODE-202`).
- For parameterized tests, use one code for inputs exercising the same case and
  separate codes for different cases. List each case once.
- Clearly identify characterization tests. Review a behavior change when one
  fails instead of assuming it is a bug or automatically updating the test.
- Maintain a commented, context-grouped list of case codes and descriptions at
  the end of each unit and component test file. Keep its statuses and cases in
  sync with the tests.
- Smoke test standards have not yet been established; do not assume the unit
  and component conventions apply to smoke tests.
