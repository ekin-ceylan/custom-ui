# Library guide

- When developing components, consult the relevant sections of `docs/library-guide.md`
  and verify guidance against the current code.
- When shared architecture, component development conventions, or documented
  APIs and behavior change, update the affected sections of `docs/library-guide.md`.

# Styling

- The library does not provide CSS. Document styles needed for correct behavior
  in the relevant JSDoc and documentation.
- Storybook component examples use Storybook's own styles.

# Testing

- Follow `docs/testing-policy.md` when writing or changing tests and when fixing bugs.
- Use the appropriate unit or component test layer; component tests must exercise
  observable behavior through the public interface, not private implementation.

# Reference documentation

- When a module's public API, input contract, state model, invariants, accessibility,
  validation, events, interactions, or security-sensitive rendering changes, update
  its corresponding `.reference.md` if one exists.
- When reviewing changes to module behavior, check that the corresponding
  `.reference.md`, if one exists, still matches the implementation, examples,
  test coverage, and risks.

# LLM guides

- When public APIs, behavior, shared bases, dependencies, or exports change,
  check and update affected guides in `stories/public/llm-guides`, if they exist.
  Keep their examples, styling, accessibility, and limitations accurate.