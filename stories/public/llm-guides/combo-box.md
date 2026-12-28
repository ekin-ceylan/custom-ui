# ComboBox Guide for Application AI Agents

## Purpose and scope

Use this guide to answer questions, use `ComboBox` in an application, or customize it without changing the library. It describes the current `custom-ui` source implementation; released or installed builds may differ. Do not assume that features or guarantees not described here exist. The consuming project is assumed to have the library's minified build, its type declarations, and this guide.

`ComboBox` is a searchable, single-value Web Component. This guide covers the exported `ComboBox` class, conventionally registered as `<combo-box>`. Examples are JavaScript; use the declarations supplied with the installed build when writing TypeScript.

## Registration and first use

The package name in these examples is `custom-ui`; adjust the import to the actual build location if the project loads a local file instead. The ESM build imports `lit` as a peer dependency, so the project must resolve it. The class export does not register a custom element automatically:

```js
import { ComboBox } from 'custom-ui';

if (!customElements.get('combo-box')) {
    customElements.define('combo-box', ComboBox);
}
```

```html
<form id="city-form">
    <combo-box name="city" label="City" placeholder="Choose a city" required>
        <option value="ank" selected>Ankara</option>
        <option value="ist">Istanbul</option>
    </combo-box>
    <button type="submit">Submit</button>
</form>
```

`label` is required even with `hide-label`. Set `name` to include the selected value in the form. `placeholder` is a display fallback, not an option.

The component renders into light DOM and requires application CSS. Registration alone does not install a stylesheet. See **Styling** below.

## Properties and attributes

Boolean HTML attributes are true when present: use `required`, not `required="false"`. In JavaScript, assign the corresponding boolean property.

| Property | Attribute | Default / behavior |
| --- | --- | --- |
| `label` | `label` | Required non-empty label. |
| `name` | `name` | Name of the internal form value input. |
| `value` | `value` | Selected value; initially `''` unless set by an attribute or a selected option. |
| `required` | `required` | `false`; value input requires a selection when true. |
| `disabled` | `disabled` | `false`; disables the value and search inputs and hides the clear button. See limitations below. |
| `hideLabel` | `hide-label` | `false`; hides the visible label. See accessibility limitations below. |
| `clearable` | `clearable` | `false`; shows a clear button unless disabled or readonly. |
| `placeholder` | `placeholder` | `''`; fallback display content when no option is selected. |
| `nativeBehavior` | `native-behavior` | `false`; enables native-like arrow and close behavior. |
| `filterRequired` | `filter-required` | `false`; blocks opening until the search reaches the threshold. |
| `filterThreshold` | `filter-threshold` | `1`; minimum query length for filtering and, when required, opening. |
| `noOptionsLabel` | `no-options-label` | Fallback text when no options match. |
| `options` | Property only | Replaces the options with an array; it is not an HTML attribute. |
| `selectedOption` | Property only | Current selection snapshot `{ value, label }`, not the original option object. |

`selectedOption` starts as `null`. After clearing a previous selection it can be `{ value: undefined, label: undefined }`; use `value` to check whether there is a selection.

`readonly` is inherited, but it does not implement a complete read-only interaction contract. Do not rely on it to prevent selection. Similarly, `disabled` disables the native inputs but the container handlers do not consistently prevent all interactions. A `field-id` attribute does not set the generated internal input ID.

## Options and selection

Options can be supplied as default children, through a default `<template>`, or by assigning the `options` property. A `<template prop="options">` is also supported.

```js
const city = document.querySelector('combo-box');
city.options = [
    { value: 'ank', label: 'Ankara' },
    { value: 'ist', label: 'Istanbul' },
    { value: 'iz', label: 'Izmir', disabled: true },
];
```

- `options` must be an array; other assignments throw `TypeError`. Supported entries include option elements, objects, strings, and numbers. Primitive strings and numbers become string values. Use string `value`, `text`, and `label` fields in object options.
- An object may provide `value`, `label`, `text`, `innerHTML`, `selected`, `disabled`, `hidden`, `dataset`, and `ariaset`. Display and search text use the first non-empty value among `text`, `label`, `textContent`, and `value`.
- Empty values (`''`, `null`, or `undefined`) are not rendered as options; zero is retained. Assigning `[]` clears the list and selection.
- Initial default children can replace an `options` property assigned before connection. Avoid mixing sources when precedence matters.
- An empty default `<template></template>` explicitly supplies an empty options list, replacing an earlier property assignment.
- If several options are initially marked selected, the last encountered becomes the component's selection. Do not rely on other initially selected flags being normalized.
- Replacing `options` can change or clear selection and the reset fallback. A non-empty `value` attribute takes precedence on reset.

Rich option content can be supplied using an element with `data-value`:

```html
<combo-box name="city" label="City">
    <div data-value="ank"><strong>Ankara</strong></div>
    <div data-value="ist">Istanbul</div>
</combo-box>
```

For rich elements, `aria-selected="true"` selects an item. The presence of `data-selected` selects it even if the attribute value is `"false"`. Option HTML is sanitized before display, but do not assume the sanitizer is a comprehensive security boundary. `placeholder` is inserted as HTML without that option sanitizer: do not pass untrusted content as `placeholder`.

## Filtering and empty results

```html
<combo-box label="Product" filter-required filter-threshold="2">
    <option value="apple">Apple</option>
    <option value="apricot">Apricot</option>
    <option value="pear">Pear</option>
    <template slot="no-options">No products found</template>
</combo-box>
```

- Filtering is a case-insensitive substring match against the option's display text.
- Below the threshold, all options are available when `filterRequired` is false; with `filterRequired` true, there are no filtered options and `openList()` will not open.
- The default threshold is `1`. A zero or non-numeric threshold falls back to `1`; negative values are not clamped.
- The `no-options` slot replaces the fallback `noOptionsLabel`. The no-results content can exist even when the list is closed.
- An empty `<template slot="no-options"></template>` suppresses the fallback. Whitespace inside a template is preserved as content.
- When typing falls below a required threshold, the list closes but the typed filter is retained. Other close-and-validate paths clear the filter.

## Forms, methods, and timing

The form value is held by a light-DOM native text input inside the component. Put the component inside its form and set `name`; the search input is not submitted. A `form` attribute on the host is not forwarded to the value input.

After the component has rendered, use these methods:

| Method | Behavior |
| --- | --- |
| `clear()` | Sets `value` to `''`; selection and display synchronize during a later update. It does not itself emit `clear`, `input`, or `change`. |
| `reset()` | Restores a non-empty `value` attribute, otherwise the selected value from the most recent options assignment, otherwise `''`; clears validation and interaction state. |
| `checkValidity()` | Immediately checks the value input using the inherited validation hook, updates validation state, emits `validate`, and returns a boolean. It does not wait for user interaction. |
| `clearValidation()` | Clears the validation message, invalid state, and native custom validity without changing the value or emitting `validate`. |
| `openList()` | Attempts to open, respecting the filter gate; does not itself focus search. |
| `closeList()` | Closes and emits `close`; it does not clear the filter, validate, or perform the native-mode commit. It can emit `close` even if already closed. |

The component's `checkValidity()` is different from the native value input's `checkValidity()`, which can dispatch a native `invalid` event. Default validation checks whether the required value is missing. Automatic validation feedback is normally interaction-gated; the native `invalid` event can force it earlier.

Initial children are collected before the first render, and default-slot options are consumed during the first `willUpdate`. If the document is still parsing, the first update waits until parsing completes. Lit updates are asynchronous: after assigning `value`, wait for `updateComplete` before reading the synchronized selection or rendered DOM; an update can schedule another update. `first-render` does not guarantee that all component initialization has finished.

For example, with the form from **Registration and first use**, wait for initial binding before interacting:

```js
const city = document.querySelector('#city-form combo-box');
const form = document.querySelector('#city-form');

await customElements.whenDefined('combo-box');
await city.updateComplete;
await city.updateComplete;

city.value = 'ist';
await city.updateComplete;
await city.updateComplete;

console.log(city.selectedOption); // { value: 'ist', label: 'Istanbul' }
console.log(new FormData(form).get('city')); // 'ist'
```

Calling `form.reset()` schedules the component reset in `requestAnimationFrame`. Wait for that frame and subsequent component updates before reading the restored selection. Programmatically assigning `value` or `options` does not emit selection `input` or `change`.

## Events

The component emits bubbling, composed, cancelable custom events. Canceling them does not veto the component action. Each event's `detail` includes `originalEvent` and `synthetic`; `validate` additionally includes `validationMessage`.

| Event | When it fires / what to read |
| --- | --- |
| `search` | Before `filter` is assigned. Read the new text from `event.detail.originalEvent.target.value`, not synchronously from `filter`. |
| `input`, `change` | In that order when a user changes selection. At dispatch, `value` and `selectedOption` are set; the rendered display may update later. Selecting the same option again does not emit them. |
| `clear` | On a clear-button click after `value` becomes `''`, but before the selected snapshot and input have necessarily been cleared. The selection change can then emit `input` and `change`. Calling `clear()` directly does not emit `clear`. |
| `open` | After opening is initiated; `open` is true, but positioning and final active-option synchronization are not necessarily complete. |
| `close` | Inside `closeList()` after resetting the active index, before close-and-validate clears the filter and validates. It can also occur while already closed. |
| `validate` | When validation runs; read `event.detail.validationMessage`. |
| `update` | During a Lit update when a value change is synchronized; it is not restricted to programmatic changes. |
| `first-render` | During the first update, after initial options have been consumed but before all component initialization is necessarily complete. |

Earlier builds named the base `first-render` event `load`; update listeners when upgrading.

`search` has the native input event in `detail.originalEvent` and `synthetic: false`. The other listed events have `originalEvent: null` and `synthetic: true`, including user-initiated selection events.

```js
const city = document.querySelector('combo-box');

city.addEventListener('search', event => {
    console.log(event.detail.originalEvent.target.value);
});
city.addEventListener('change', () => {
    console.log(city.value, city.selectedOption);
});
city.addEventListener('validate', event => {
    console.log(event.detail.validationMessage);
});
```

## Interaction and accessibility

- In default mode, Enter or Space attempts to open the list. Open-state arrows move the active item; Enter selects it. Escape or Tab closes the list; Tab is prevented and focus returns to the container.
- With `native-behavior`, closed-state arrows can immediately select an adjacent option. The close-and-validate path commits the active option, including on Escape or Tab; direct `closeList()` does not.
- Click selection rejects disabled options and arrow navigation skips them, but the active-option commit path does not independently check disabled state. Do not promise that disabled options are impossible to select through every path.
- The search input has `role="combobox"` and references the listbox and active option. The value input carries required and error semantics.
- With `hide-label`, the value input receives an `aria-label`, but the search input currently receives neither `aria-label` nor `aria-labelledby`. Do not claim that this mode provides a complete accessible name for the search input.
- The component uses the browser's manual Popover API; ensure the target browser supports it.

## Styling

The class does not inject CSS, and the package does not declare a CSS export. Supply application styles for the light-DOM structure. The following minimal baseline is for the default `<combo-box>` tag and can be adapted to the application's design:

```css
combo-box > [data-role="container"] {
    position: relative;
    display: inline-block;
    width: 15rem;
}

combo-box input[data-role="value"] {
    position: absolute;
    width: 0;
    height: 0;
    padding: 0;
    border: 0;
    opacity: 0;
}

combo-box [data-role="display"] {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    padding: 0 2.5rem 0 0.5rem;
    overflow: hidden;
    pointer-events: none;
}

combo-box > [data-open] [data-role="display"],
combo-box > [data-filtered] [data-role="display"] {
    opacity: 0;
}

combo-box input[data-role="search"] {
    box-sizing: border-box;
    width: 100%;
    padding: 0.5rem 2.5rem 0.5rem 0.5rem;
    background: transparent;
}

combo-box [data-clear],
combo-box [data-chevron] {
    position: absolute;
    top: 50%;
    width: 1rem;
    height: 1rem;
    transform: translateY(-50%);
}

combo-box [data-clear] { right: 1.5rem; }
combo-box [data-chevron] { right: 0.4rem; pointer-events: none; }

combo-box [role="listbox"][popover] {
    position: fixed;
    inset: unset;
    margin: 0;
    padding: 0.25rem;
    max-height: 12rem;
    overflow-y: auto;
    box-sizing: border-box;
    background: white;
    border: 1px solid #777;
}

combo-box [role="option"] { padding: 0.4rem; }
combo-box [role="option"][data-active] { background: #dcecff; }
combo-box [role="option"][aria-disabled="true"] { color: #666; }
combo-box [data-role="container"]:focus-visible { outline: 2px solid #005fcc; }
```

The list is positioned by the component and its calculated inline maximum height can be smaller than the CSS maximum. Different custom-element names need matching selectors; styles targeting `combo-box` do not automatically match a subclass registered under another tag.

To avoid showing unprocessed children before the first render, load these separate rules for the registered tag before its markup:

```css
combo-box:not(:defined) { display: none; pointer-events: none; }
combo-box:state(collecting) { display: none; pointer-events: none; }
```

The second rule hides the host while its children are collected. Keep the rules separate so browsers without `:state()` support still apply the first; such browsers cannot use the collecting rule to prevent a flash after definition. Adjust both selectors for a different tag.

## Localization

The library exports `setLocale`, `configure`, and `registerLocale`; built-in locales include `tr` and `en`. The component uses its own or its nearest ancestor's supported `lang`, otherwise the active global locale. Required messages are computed when validation runs; the clear button label is read during rendering.

`noOptionsLabel` is initialized when the component is constructed and is not automatically reassigned on a later locale change. Set `no-options-label`, assign `noOptionsLabel`, or supply a `no-options` slot when the empty message must change. An already stored validation message is not automatically recomputed solely because the locale changes.

```js
import { setLocale } from 'custom-ui';

setLocale('en');
document.querySelector('combo-box').noOptionsLabel = 'No matching cities';
```

## Customization by subclassing

To change markup, extend `ComboBox` and register the subclass under a new tag. A custom-element constructor cannot be registered under two names. Lit render methods return templates or `nothing`; use the project's resolved `lit` dependency.

| Hook | Use / constraint |
| --- | --- |
| `renderSearchInput()` | Renders the existing search field, including its event handling and ARIA bindings. |
| `renderListContent()` | Renders the no-results item and filtered options. `super.renderListContent()` retains that behavior. |
| `renderContainerContent()` | Arranges value input, display, search, clear button, indicator, and listbox. |
| `renderListBox()` | Renders the popover wrapper and delegated option handlers. Replacing it also replaces those bindings; their handlers are private. |
| `renderDisplayElement()`, `renderIndicator()`, `renderNoOptionsItem()` | Customize individual regions. |
| `renderLabelContent()`, `renderClearButtonContent()` | Customize label or clear-button content without replacing their behavior-bearing wrappers. |

Keep one search input with `data-role="search"`, a value input with `data-role="value"`, a container with `data-role="container"`, and the listbox role and ID. JavaScript private fields and handlers cannot be called or overridden by a subclass. `onOptionClick`, `onOptionHover`, `onRequestClose`, and `openList` can be overridden; call `super` when the original behavior is still needed. Option hooks receive generated IDs, not values.

### Example: search above the options

This structural example moves the existing search input into the popover before its options:

```js
import { ComboBox } from 'custom-ui';
import { html, nothing } from 'lit';

class SearchListCombo extends ComboBox {
    renderSearchInput() {
        return nothing;
    }

    renderListContent() {
        return html`${super.renderSearchInput()}${super.renderListContent()}`;
    }
}

customElements.define('search-list-combo', SearchListCombo);
```

```html
<search-list-combo label="City">
    <option value="ank">Ankara</option>
    <option value="ist">Istanbul</option>
</search-list-combo>
```

Supply CSS for `search-list-combo`; the default-tag CSS above does not match it. Treat this as a starting point, not an accessibility or production-readiness guarantee:

- Do not use `filter-required` with this layout as-is: the input is inside the closed popover while the filter gate prevents opening it.
- The listbox prevents default `mousedown` behavior, which can affect pointer focus and text editing. Search is inside the scrolling popover and is not fixed above a separate scrolling options region.
- The search input is nested inside `role="listbox"`; assess the accessibility tree and assistive-technology behavior for the intended application.

For a custom required message, subclasses can override `requiredValidationMessage`. Overriding `validate(value)` affects the inherited public `checkValidity()` path, but not every automatic ComboBox validation path.

## Troubleshooting

- **Search text appears one character behind:** `search` fires before `filter` changes. Read `event.detail.originalEvent.target.value`.
- **Setting `value` did not fire `change`:** programmatic updates do not emit selection `input`/`change`; observe the value after the Lit update or handle the assignment in application code.
- **Assigned value disappeared:** if options exist and none matches, the next update clears the value. Assign matching options before selecting.
- **Initial property options were replaced:** default children collected during initialization can replace an earlier `options` assignment.
- **List does not open:** check `filter-required`, the effective threshold, and the current search text.
- **Reset did not immediately update the form:** form reset is scheduled for an animation frame and followed by Lit updates.
- **New custom tag is unstyled:** add CSS selectors for that tag; default `combo-box` selectors do not match it.

## Example prompts

These independent prompts assume an agent has the minified library, its type declarations, and this guide. Copy one at a time.

### Form and programmatic selection

```text
Create a required city ComboBox named "city" inside a form. Provide Ankara (ank) and
Istanbul (ist), initially selecting ank. Add a button that sets ist programmatically,
then displays the selected value and label and the city value in FormData. Form reset
must restore the initial value.

Provide registration, HTML, and JavaScript. Explain programmatic versus user
input/change events and when the reset result can be read.
```

### Filter and empty results

```text
Create a product ComboBox with at least three local options. Require two search
characters before opening, display "No products found" when nothing matches, and
log the current search text. Provide registration, HTML, and JavaScript. Explain
search event timing and what happens below the threshold.
```

### Events and validation

```text
Create a required, clearable ComboBox with listeners for search, input, change, clear,
update, and validate. Explain the data available synchronously in each event. Compare
calling clear(), checkValidity(), and clearValidation() with clicking the clear button.
```

### Custom search layout

```text
Without modifying the library, create a ComboBox subclass with the search input above
the options inside the popover. Provide registration, usage, and CSS for its new tag.
Explain the render hooks used and the limitations involving filter-required, focus,
scrolling, and accessibility.
```

### Diagnose an integration

```text
Explain why the search text appears one character behind and why assigning the value
does not log it. Provide corrected code and explain option assignment and update timing.

const box = document.querySelector('combo-box');
box.addEventListener('search', () => console.log(box.filter));
box.addEventListener('change', () => console.log(box.value));
box.value = 'ist';
```
