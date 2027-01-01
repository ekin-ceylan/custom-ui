---
applyTo: "src/components/**/*.js"
---

# Component conventions

## Class structure

- Group class members using `// #region` and `// #endregion` comments.
- Order applicable sections as follows: statics, fields and getters; lifecycle hooks;
  public API; internal hooks; event handlers; private methods; render hooks.
- Within the statics, fields and getters section, order properties, private fields,
  public fields, and getters/setters. Keep each getter and setter together.
- Omit sections that do not apply. Preserve Lit reactive property initialization;
  do not replace constructor assignments with class fields just to satisfy the order.

## JSDoc

- Write helpful component and API documentation in English.
- Include `@extends` in component documentation where useful.
- Document render hooks with their parameters, `@protected`, `@category rendering`,
  and an accurate return type. Use `@override` only for inherited methods.
- Place `@param` tags before `@protected` and `@category`.
