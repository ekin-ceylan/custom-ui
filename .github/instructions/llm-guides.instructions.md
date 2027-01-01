---
applyTo: "stories/public/llm-guides/**/*.md"
---

# LLM guide conventions

## Purpose and scope

- Write in English for AI agents working in consumer applications. A guide
  should enable an agent to answer user questions, implement typical requested
  integrations, and create custom components using the documented extension
  points without modifying the library.
- Make each guide usable with the guide, the installed library and its type
  declarations, and the stated dependencies; do not require access to this
  repository or its Storybook assets. Identify the component and the library
  version or source revision the guide describes when known, and explain that
  installed builds can differ.
- These are consumer guides, not `.reference.md` maintenance documents. Adapt
  sections to the subject rather than imposing the reference-document template.

## Required content

- Explain registration, dependencies, public properties and attributes,
  methods, events, timing, interactions, accessibility, and limitations as
  applicable. Distinguish application responsibilities from built-in behavior.
- Include realistic integration, troubleshooting, and question-answering
  scenarios. Provide runnable HTML, JavaScript, and CSS examples as applicable,
  with necessary setup and published entry points. State prerequisites and how
  examples connect when snippets depend on each other.
- Explain supported subclassing and render hooks, their contracts and limitations,
  and what inherited behavior must be preserved. Include a practical custom
  component example when supported; if a requested customization is not
  supported, state the limitation instead of relying on private APIs.
- The library does not provide CSS. Include adaptable CSS examples for the
  component, particularly for functional layout, interaction, focus, and
  visibility. Explain selector changes for custom tags and relevant accessibility
  limitations. Do not imply that examples guarantee production readiness.
- Document security-sensitive inputs and rendering risks accurately. Do not
  promise undocumented or unimplemented behavior.

## Accuracy and maintenance

- When creating or updating a guide, verify claims against current source,
  public exports, and relevant tests. Distinguish observed behavior and known
  limitations from intended behavior; avoid presenting a source-only API as
  available in an installed package.
- Recheck examples, styling requirements, accessibility, and risks when related
  implementation, shared base classes, dependencies, or exports change. Update
  affected guides rather than silently retaining stale guidance.
- Verify new or changed examples and representative integration and
  customization scenarios when practical. Report what was checked and any
  verification limitations; do not claim unperformed validation.
