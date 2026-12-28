# SelectBox Guide for Application AI Agents

## Purpose and scope

Use this guide to answer questions, use `SelectBox` in an application, or customize it without changing the library. It describes the current `custom-ui` source implementation; released or installed builds may differ. Do not assume that features or guarantees not described here exist. The consuming project is assumed to have the library's minified build, its type declarations, and this guide.

`SelectBox` is a single-value Web Component that renders a native `<select>`. It supports native option groups but does not provide ComboBox-style search. This guide covers the exported `SelectBox` class, conventionally registered as `<select-box>`. Examples are JavaScript; use the declarations supplied with the installed build when writing TypeScript.

## Registration and first use

The package name in these examples is `custom-ui`; adjust the import to the actual build location if the project loads a local file instead. The ESM build imports `lit` as a peer dependency, so the project must resolve it. The class export does not register a custom element automatically:

```js
import { SelectBox } from 'custom-ui';

if (!customElements.get('select-box')) {
    customElements.define('select-box', SelectBox);
}
```

```html
<form id="city-form">
    <select-box name="city" label="City" placeholder="Choose a city" required>
        <option value="ank" selected>Ankara</option>
        <option value="ist">Istanbul</option>
    </select-box>
    <button type="submit">Submit</button>
    <button type="reset">Reset</button>
</form>
```

`label` is required even with `hide-label`. Set `name` to include the native select's value in the form. The placeholder is an empty-value, disabled, hidden option, not a selectable value.

The component renders into light DOM and requires application CSS. Registration alone does not install a stylesheet. See **Styling** below.

## Properties and attributes

Boolean HTML attributes are true when present: use `required`, not `required="false"`. In JavaScript, assign the corresponding boolean property.

| Property | Attribute | Default / behavior |
| --- | --- | --- |
| `label` | `label` | Required non-empty label. |
| `name` | `name` | Name of the internal native select. |
| `value` | `value` | Current value; initially `''` unless set by an attribute or a selected option. |
| `required` | `required` | `false`; requires a non-empty selection. It does not by itself hide the clear button. |
| `disabled` | `disabled` | `false`; disables the native select and hides the clear button. |
| `readonly` | `readonly` | `false`; prevents primary-mouse opening and selection-changing keyboard actions, but is not a complete read-only guarantee. See **Interaction and accessibility**. |
| `hideLabel` | `hide-label` | `false`; removes the visible label and labels the select with `aria-label`. |
| `clearable` | `clearable` | `false`; renders a clear button unless disabled or readonly. The button is disabled when the value is empty. |
| `placeholder` | `placeholder` | `''`; text of the empty-value placeholder option. |
| `noOptionsLabel` | `no-options-label` | Text of a disabled fallback option when no normalized options exist; initialized from locale messages. |
| `options` | Property only | Replaces the options with an array; it is not an HTML attribute. |
| `selectedOption` | Property only | Looks up a top-level raw option by current value; its shape depends on the input source and grouped selections may return `null`. |
| `selectedIndex` | Property only | Native select's index, including the placeholder and options inside groups; `-1` if unavailable. |
| `hasOptions`, `hasValue`, `open` | Properties only | Whether normalized options exist, whether the current value matches one, and the component's tracked open state. |

`fieldId` is generated internally; a `field-id` attribute does not set the native select's ID. Use the host's own `id` to locate the component.

## Options, groups, and selection

Supply options as default children, in a default `<template>`, through `<template prop="options">`, or by assigning the `options` property. Initial default children are collected before the first render and consumed during the first `willUpdate`; they can replace an `options` property assigned before connection, even if it is already populated. An empty `<template></template>` explicitly supplies an empty options list and also replaces an earlier property assignment. Avoid mixing sources when precedence matters. Later child changes are not automatically recollected.

```html
<select-box name="city" label="City" placeholder="Choose a city">
    <optgroup label="Turkey">
        <option value="ank">Ankara</option>
        <option value="ist" selected>Istanbul</option>
    </optgroup>
    <optgroup label="Germany">
        <option value="ber">Berlin</option>
    </optgroup>
</select-box>
```

Property-driven options:

```js
const city = document.querySelector('#city-form select-box');
await city.updateComplete;
await city.updateComplete;

city.options = [
    { label: 'Turkey', options: [
        { value: 'ank', text: 'Ankara' },
        { value: 'ist', text: 'Istanbul', selected: true },
    ] },
    { label: 'Germany', options: [
        { value: 'ber', text: 'Berlin', disabled: true },
    ] },
];
await city.updateComplete;
```

Wait until the component has rendered before assigning `options`: some assignment paths access the native select. Also wait for initial slot binding before replacing slotted options, or the initial children can overwrite the assignment.

- `options` must be an array; other assignments throw `TypeError`. Top-level entries can be native option/group elements, supported custom option/group elements, strings, numbers, option objects, or group objects. Primitive numbers and strings become string values. Use string `value`, `text`, and `label` fields in object options.
- Option objects support `value`, `text`, `label`, `selected`, `disabled`, `hidden`, `dataset`, and `ariaset`. Text content uses the first non-empty value among `text`, `label`, and `value`. When both `text` and `label` are non-empty and different, the native option also receives a `label` attribute; browser display can therefore differ from its text content.
- A group object uses `label` and an `options` array; it can also set `disabled`, `hidden`, `dataset`, and `ariaset`. Group `options` accepts primitive values and option-like objects. A group's `children` collection instead retains only native `<option>` and registered `<custom-option>` elements.
- `dataset` and `ariaset` use unprefixed keys, for example `dataset: { trackingId: 'city-ank' }` renders `data-tracking-id`, and `ariaset: { label: 'Ankara' }` renders `aria-label`. Arbitrary object fields such as `style` or `onclick` are not forwarded.
- Unsupported top-level values and unrelated child elements are ignored. Empty option values are omitted; numeric primitive `0` becomes the valid value `'0'`. Empty groups remain groups and count as options even if they contain no selectable children.
- If no placeholder is set, an empty-value option encountered before any accepted option or group can supply its text as the placeholder. Further empty-value options are omitted. An existing placeholder is retained when options are replaced.
- On assignment, the last selected top-level option or group wins; for a group, its last selected child supplies the value. This selected value takes precedence over an existing host value. Otherwise, a matching value is retained and a nonmatching one is cleared. If a nonmatching `value` is assigned while options exist, a later update clears it; when no options exist, an initial value can remain until options arrive.
- `options` returns a shallow array copy. Mutating that array does not replace the rendered options; assign a new array instead.

`selectedOption` is **not** a uniform `{ value, label }` snapshot: it can be the original top-level object, string, or DOM option. A grouped selection commonly returns `null`, because the lookup does not search nested raw options. Numeric primitive entries can also fail this lookup because native values are strings. For the selected native option, after rendering use `city.inputElement.selectedOptions[0]` and check `city.value`; an empty `value` represents no selection. Do not treat the placeholder as a selected application value.

Native `<option>` and `<optgroup>` work without additional registration. If using `<custom-option>` or `<custom-optgroup>`, register their exported classes before creating or parsing the SelectBox content:

```js
import { CustomOption, CustomOptgroup } from 'custom-ui';

if (!customElements.get('custom-option')) customElements.define('custom-option', CustomOption);
if (!customElements.get('custom-optgroup')) customElements.define('custom-optgroup', CustomOptgroup);
```

Options are rendered as native options using text, not as arbitrary rich HTML. The browser controls the native popup and option presentation; styling and `hidden` behavior can vary, including on iOS.

## Forms, methods, and timing

The form control is the light-DOM native select inside the host, not a form-associated custom-element implementation. Place the host inside its form and set `name`. A host `form` attribute is not automatically forwarded to the select.

After the component has rendered, use these methods:

| Method | Behavior |
| --- | --- |
| `clear()` | Sets host `value` to `''`; native selection synchronizes during a later update. It does not itself emit `clear`, `input`, or `change`. |
| `reset()` | Restores the last selected option from the current normalized options, otherwise the non-empty host `value` attribute, otherwise `''`; synchronizes the native select and clears validation and interaction state. |
| `checkValidity()` | Immediately runs the inherited validation hook, updates validation state, emits `validate`, and returns a boolean. It does not wait for interaction. |
| `clearValidation()` | Clears the validation message, invalid state, and native custom validity without changing the value or emitting `validate`. |

The selected markers used by `reset()` come from the current normalized options, not necessarily the user's latest selection. Replacing options can therefore change the reset value. Use the component's `reset()` rather than assuming it always restores the first value ever assigned.

Default validation checks native `valueMissing` and uses a localized required message. Automatic validation is normally gated until the first `open` event. A native `invalid` event and the clear button can force validation earlier. The component's `checkValidity()` is different from the native select's `checkValidity()`, which can dispatch a native `invalid` event.

Lit updates are asynchronous. If the document is still parsing, the first update waits until parsing completes. After assigning `value` or `options`, wait for updates before reading the native select or rendered DOM; an update can schedule another update. Initial options are consumed before the first render, but `first-render` does not guarantee that all component initialization has finished.

```js
const city = document.querySelector('#city-form select-box');
const form = document.querySelector('#city-form');

await customElements.whenDefined('select-box');
await city.updateComplete;
await city.updateComplete;

city.value = 'ist';
await city.updateComplete;
await city.updateComplete;

console.log(city.value); // 'ist'
console.log(new FormData(form).get('city')); // 'ist'
```

Calling `form.reset()` schedules the component reset in `requestAnimationFrame`. Wait for that frame and subsequent component updates before reading the restored value. Programmatically assigning `value` or `options` does not dispatch the user-selection `input` or `change` events.

## Events

Component custom events bubble, are composed and cancelable. Canceling them does not veto the component action. Each event's `detail` includes `originalEvent` and `synthetic`; `validate` additionally includes `validationMessage`.

| Event | When it fires / what to read |
| --- | --- |
| `input` | When the native select sends `input`, after the host `value` is assigned. `detail.originalEvent` is the native event. The clear button also dispatches a synthetic `input`. |
| `change` | When the native select sends `change`, after assigning `value`, requesting close, and running interaction-gated validation. The clear button also dispatches a synthetic `change`. |
| `clear` | On a clear-button click, after host `value` becomes `''` but before the later native-select synchronization. The button then emits synthetic `input` and `change` and forces validation. Direct `clear()` emits no `clear` event. |
| `open`, `close` | Dispatched on tracked state transitions **before** `open` is assigned its new value. The native popup is browser-controlled; do not treat these events or `open` as a guaranteed native-popup state. |
| `validate` | When validation runs; read `event.detail.validationMessage`. On the native change path it precedes the component `change` event if validation is not gated. |
| `update` | During a Lit update when `value` changed and the component's synchronization reports an update. It is not guaranteed for every selection or every programmatic assignment. |
| `first-render` | During the first update, after initial options have been consumed but before all component initialization is necessarily complete. |

Earlier builds named the base `first-render` event `load`; update listeners when upgrading.

For native selection, `input` and `change` carry their respective native events and `synthetic: false`. Clear-button `input`/`change`, `clear`, `open`, `close`, `validate`, `update`, and `first-render` have `originalEvent: null` and `synthetic: true`. During clear-button events the host value is empty, but the native select can still show the previous value until the update; the forced validation immediately after these events can therefore initially inspect the previous native value.

```js
const city = document.querySelector('#city-form select-box');

city.addEventListener('change', event => {
    console.log(city.value, event.detail.originalEvent);
});
city.addEventListener('validate', event => {
    console.log(event.detail.validationMessage);
});
```

## Interaction and accessibility

- Selection and option navigation are primarily native browser behavior. The component tracks opening on primary mouse interaction or Enter/Space keydown, and closing on the relevant mouseup, blur, or Escape/Tab/Enter keyup. Browser behavior can vary.
- `readonly` leaves the select enabled and focusable, sets `aria-readonly="true"`, hides the indicator and clear button, blocks primary-mouse opening, and prevents selection keys and printable type-ahead. Tab, Escape, and standard shortcuts remain available. Touch and direct or programmatic selection changes are not blocked; do not rely on readonly as complete enforcement.
- With a visible label, the native select is linked through `for`/`id` and `aria-labelledby`. With `hide-label`, it receives `aria-label`. The select carries `aria-required`, and validation errors can add `aria-invalid` and `aria-errormessage` linked to an assertive error message.
- `select:aria-describedby="help-id"` on the host forwards `aria-describedby` to the inner select. Similarly, `label:`-prefixed attributes are forwarded to the rendered label. Avoid scoped attributes that conflict with component-managed fields such as its generated ID, value, or validation attributes.

## Styling

The class does not inject CSS, and the package does not declare a CSS export. Supply application styles for the light-DOM structure. This minimal baseline is for the default `<select-box>` tag:

```css
select-box { display: block; max-width: 20rem; }
select-box > label { display: block; margin-bottom: 0.35rem; }
select-box > [data-role="container"] { position: relative; }

select-box select {
    appearance: none;
    box-sizing: border-box;
    width: 100%;
    padding: 0.5rem 4rem 0.5rem 0.5rem;
}

select-box [data-clear],
select-box [data-chevron] {
    position: absolute;
    top: 50%;
    width: 1rem;
    height: 1rem;
    transform: translateY(-50%);
}

select-box [data-clear] {
    right: 2rem;
    padding: 0;
    border: 0;
    background: transparent;
    cursor: pointer;
}
select-box [data-clear]:disabled { opacity: 0.4; cursor: default; }
select-box [data-chevron] { right: 0.6rem; pointer-events: none; }
select-box select:focus-visible { outline: 2px solid #005fcc; }
select-box select[aria-invalid="true"] { border-color: #b00020; }
select-box [data-role="error-message"] { color: #b00020; }
```

Adapt the styles and test them in target browsers. The native popup has platform-specific rendering and cannot be assumed to follow all application CSS. A subclass registered under another tag needs matching selectors.

To avoid showing unprocessed children before the first render, load these separate rules for the registered tag before its markup:

```css
select-box:not(:defined) { display: none; pointer-events: none; }
select-box:state(collecting) { display: none; pointer-events: none; }
```

The second rule hides the host while its children are collected. Keep the rules separate so browsers without `:state()` support still apply the first; such browsers cannot use the collecting rule to prevent a flash after definition. Adjust both selectors for a different tag.

## Localization

The library exports `setLocale`, `configure`, and `registerLocale`; built-in locales include `tr` and `en`. The component uses its own or its nearest ancestor's supported `lang`, otherwise the active global locale. Required messages are computed when validation runs; the clear button label is read during rendering.

`noOptionsLabel` is initialized when the component is constructed and is not automatically reassigned on a later locale change. Set `no-options-label` or assign `noOptionsLabel` when the empty message must change. An already stored validation message is not automatically recomputed solely because the locale changes.

```js
import { setLocale } from 'custom-ui';

setLocale('en');
document.querySelector('select-box').noOptionsLabel = 'No cities available';
```

## Customization by subclassing

Extend `SelectBox` and register the subclass under a new tag. A custom-element constructor cannot be registered under two names. Lit render methods return templates or `nothing`; use the project's resolved `lit` dependency.

| Hook | Use / constraint |
| --- | --- |
| `renderLabelContent()` | Customize the contents of the existing label without replacing its association with the select. |
| `renderClearButtonContent()` | Customize the clear icon/content while retaining the wrapper's behavior. |
| `renderIndicator()` | Customize the indicator; it is not rendered while readonly. |
| `renderNoOptions()` | Customize the native-select fallback; return valid option content or `nothing`. |
| `requiredValidationMessage`, `validate(value)` | Customize the required message or inherited validation hook. Validation still runs at the timings described above. |

For example:

```js
import { SelectBox } from 'custom-ui';
import { html } from 'lit';

class MarkedSelect extends SelectBox {
    renderLabelContent() {
        return html`${super.renderLabelContent()}${this.required ? ' *' : ''}`;
    }
}

customElements.define('marked-select', MarkedSelect);
```

Style `marked-select` separately and provide a non-empty `label`. Selection handlers and normalized options are private, and the native select markup is rendered as a single template. Replacing `render()` also replaces the component's native event and accessibility bindings; do not assume they are preserved. For a searchable or rich-content popup, use an appropriate component or design rather than assuming native options can be rearranged into a custom list.

## Troubleshooting

- **My options disappeared on startup:** initial default children can replace an earlier `options` assignment. Use one source or wait for initial slot binding before assigning.
- **Assigned value disappeared:** when options exist, an unmatched value is cleared. Assign matching options before selecting.
- **Grouped selection has no `selectedOption`:** lookup is top-level; read `value` and, after rendering, `inputElement.selectedOptions[0]`.
- **Reset restored an unexpected value:** the last selected marker in the current normalized options takes precedence over the host's `value` attribute.
- **Clear events see the old native value:** the host changes first; the native select synchronizes during a later Lit update.
- **An empty group still hides the no-options message:** a normalized group counts as an option even when it has no valid children.
- **A custom tag is unstyled:** add CSS selectors for that tag; default `select-box` selectors do not match it.

## Example prompts

These independent prompts assume an agent has the minified library, its type declarations, and this guide. Copy one at a time.

### Form and programmatic selection

```text
Create a required city SelectBox named "city" inside a form, with Ankara (ank) and
Istanbul (ist), initially selecting ank. Add a button that sets ist programmatically,
then displays the selected value and the city value in FormData. Form reset must
restore the initial selection. Provide registration, HTML, and JavaScript. Explain
programmatic versus user input/change events and when reset results can be read.
```

### Groups and option replacement

```text
Create a SelectBox with grouped cities using the options property. Provide a button
that replaces the groups and preserves the current value when it still exists. Explain
what happens if a replacement option is marked selected, and show how to read the
selected native option without assuming selectedOption works for groups.
```

### Events and validation

```text
Create a required, clearable SelectBox with input, change, clear, update, and validate
listeners. Explain which values are available synchronously during a clear-button click
and how clear(), checkValidity(), and clearValidation() differ from clicking the button.
```

### Custom label

```text
Without modifying the library, create a SelectBox subclass that adds a visible marker
to the label when required. Provide registration, usage, and CSS for the new tag.
Explain which inherited behavior is preserved and the limitations of readonly and
native option styling.
```

### Diagnose an integration

```text
Explain why the options assigned before connection may disappear, why selectedOption
can be null for a selected group child, and why this change listener does not log the
programmatic assignment. Provide corrected code and describe the update timing.

const box = document.createElement('select-box');
box.label = 'City';
box.options = [{ label: 'Cities', options: [{ value: 'ist', text: 'Istanbul', selected: true }] }];
box.innerHTML = '<option value="ank">Ankara</option>';
document.body.append(box);
box.addEventListener('change', () => console.log(box.value));
box.value = 'ist';
```
