# ComboBox Reference for AI Agents

## Purpose

This document is an operational guide for AI agents and developers maintaining ComboBox with access to its source and tests. It distinguishes current behavior and known risks from desired behavior.

## Scope

- Component: `ComboBox`, conventionally registered as `<combo-box>`.
- Source: [combo-box.js](./combo-box.js); option model: [ComboOption.js](../../models/ComboOption.js).
- Base and mixin: [StandardControlBase](../../base/standard-control-base.js), [ListboxMixin](../../mixins/listbox-mixin.js); slot handling: [SlotCollectorMixin2](../../mixins/slot-collector-mixin-2.js).
- Tests: [combo-box.test.js](../../tests/select-inputs/combo-box.test.js).
- Story: [combo-box.overview.mdx](../../../stories/components/select/combobox/combo-box.overview.mdx). Where the story conflicts with the implementation, use the code and tests.
- Consumer guide: [combo-box.md](../../../stories/public/llm-guides/combo-box.md), intended for agents using the distributed library and declarations without readable source. It contains usage, customization examples, and consumer-facing prompts.
- Rendering uses light DOM. The library exports the class but consumers must register the custom element before use.

## Core Intent

ComboBox provides a searchable, single-value selection control:

- Default mode: open list, navigate active option, select with Enter.
- Native-like mode (`native-behavior`): arrow keys can change selection while closed, and the close-and-validate path commits the active option.
- Filter-gated mode (`filter-required` + `filter-threshold`): list opening can be blocked until query length reaches threshold.

The named value input participates in forms; the search input is separate and has no `name`.

## Runtime State Model

- `#options`: recognized raw option inputs; `#optionList`: normalized, non-empty-value `ComboOption` models.
- `#selectedOption`: selected model or `null`. `selectedOption` starts as `null`; after a selection change it is `{ value, label }`, where `label` is `displayText`. Clearing an existing selection produces `{ value: undefined, label: undefined }`, not `null`.
- `value`: component value; `inputElement` is the internal `type="text"` value input. Display content updates on Lit render.
- `filter` defaults to `''`; `filterRequired` defaults to `false`; `filterThreshold` defaults to `1`; `nativeBehavior` defaults to `false`.
- `open`, `activeIndex` and `directionUp` come from `ListboxMixin`. `activeIndex` indexes `filteredOptions`, not necessarily the original list.
- `interacted` comes from `FormControlMixin`: the first `open` event marks interaction; a native `invalid` event can force validation before that.
- `#initialValue` remembers the last selected option found when `options` is assigned. `resetValue` prefers a non-empty `value` attribute, then `#initialValue`, then `''`.

Derived state:

- The effective threshold is `Number(filterThreshold) || 1`; zero and non-numeric values therefore use `1`. The implementation does not clamp negative numbers.
- Below that threshold, `filteredOptions` is empty when `filterRequired` is true and is the full option list otherwise. At or above it, matching is case-insensitive `displayText.includes(filter)`.
- `displayText` prefers `text`, then `label`, `textContent`, and `value`. Each normalization generates a new option ID, used for active-descendant and delegated events; do not assume IDs survive an `options` replacement.

## Critical Invariants

Preserve these established behaviors unless a change is explicitly requested:

1. A selection change clears the previous selected model's flag and sets the new model's flag; `value`, value input, `selectedOption`, and rendered display track the selection.
2. Programmatic `options` and `value` updates do not emit selection `input`/`change`; a user-driven change does. Re-selecting the same model is a no-op.
3. Assigning a non-array to `options` throws `TypeError`. Empty-value options do not appear in the rendered option list; numeric zero is not empty.
4. With `filterRequired` and insufficient characters, `openList()` does not open and `filteredOptions` contains no options. The no-options item can still be rendered.
5. The close-and-validate path resets the filter and active index. Direct `closeList()` resets only the active index, not the filter.
6. Required feedback from the internal validation path is gated by `interacted` unless forced by an `invalid` event.
7. When an active filtered option exists, the search input's `aria-activedescendant` references its generated ID.

These are not guarantees that every raw option's selected flag is normalized, every close emits exactly once, or all global listeners are successfully removed; see Security and Risk Notes.

## Input Contract

### Public properties and attributes

| Property | Attribute | Behavior |
| --- | --- | --- |
| `label` | `label` | Required by the base class; missing or empty raises an error during validation. |
| `name`, `value` | `name`, `value` | Name and selected value of the form's value input. |
| `required`, `disabled` | same | Forwarded to the value input; disabled is also forwarded to search. |
| `hideLabel`, `clearable`, `placeholder` | `hide-label`, `clearable`, `placeholder` | Hide the visible label, expose the clear button, or set display fallback. |
| `nativeBehavior` | `native-behavior` | Enables the native-like keyboard/close behavior described below. |
| `filterRequired`, `filterThreshold` | `filter-required`, `filter-threshold` | Gate opening and configure filtering threshold. |
| `noOptionsLabel` | `no-options-label` | Fallback text when no filtered options are present; initialized from locale messages. |
| `options` | property only | Array of option inputs, replaced as a whole; not an HTML attribute. |
| `selectedOption` | property only | Selection snapshot, not the full option model. |

`readonly` is inherited and hides the clear button, but ComboBox does not otherwise implement a complete read-only interaction contract. `fieldId` is generated by the base class; do not rely on a `field-id` attribute to set it.

### Public methods and observable state

These methods are synchronous unless stated otherwise. Call methods that access `inputElement` after the component has rendered; selection and DOM rendering can require a later Lit update.

| API | Current behavior |
| --- | --- |
| `clear()` | Sets `value` to `''`. It does not itself dispatch `clear`, `input`, or `change`; selection/input synchronization and any gated validation happen during the subsequent update. This differs from clicking the clear button. |
| `reset()` | Sets `value` and the value input to `resetValue`, requests a value update, clears validation, resets `interacted`, and sets up first-interaction detection again. Selection/display synchronize through subsequent updates. It does not directly emit `clear`, `input`, or `change`. |
| `clearValidation()` | Clears `validationMessage`, `invalid`, and native custom validity. It does not change `value` or emit `validate`. |
| `checkValidity()` | Runs the inherited `validate(value)` immediately, applies its message to `invalid` and the value input's custom validity, emits `validate`, and returns `true` when the message is empty. Unlike ComboBox's private interaction-gated validation, this public method does not check `interacted`. The inherited default `validate` checks the value input's `validity.valueMissing`. |
| `openList()` | Attempts to show the list; respects `filterRequired` and the threshold. It does not focus the search input by itself. |
| `closeList()` | Hides the list, resets `activeIndex`, attempts cleanup, and emits `close`, even if already closed. It does not clear `filter`, validate, or perform the native-mode commit. |
| `setListPosition()`, `scrollToActive(instant = false)` | Schedule positioning or active-option scrolling in `requestAnimationFrame`; their results are not synchronous. |
| `inputElement`, `validationMessage`, `invalid`, `interacted`, `resetValue` | Expose the native value input, current validation message/state, interaction state, and computed reset value respectively. `invalid` maps to the component's `ariaInvalid`. |

`checkValidity()` is the component method, not the native value input's `checkValidity()`: the latter can dispatch a native `invalid` event, invoking ComboBox's forced private validation path. The inherited protected `validate(value)` hook reads native `valueMissing` by default, rather than validating the argument independently.

### Options and slots

- The array can contain `HTMLOptionElement`, `CustomOption`, other object-like option data, strings, or numbers. Primitive strings and numbers become string values. Null, unsupported primitives, and items whose normalized value is `''`, `null`, or `undefined` do not become list options. The `options` getter may still include recognized raw items whose values were excluded.
- Object data can supply `value`, `text`, `label`, `innerHTML`, `selected`, `disabled`, `hidden`, `dataset`, and `ariaset`; display/search text and HTML have different fallbacks.
- Default slot inputs support `<option>` and rich elements such as `<div data-value="ank">Ankara</div>`, directly or inside a default `<template>`. `<template prop="options">` is also supported. Text nodes and elements without a usable value do not become options.
- Initial default-slot collection can replace an `options` property assigned before connection; it is not ignored merely because the property was populated. Do not mix sources when precedence matters.
- `SlotCollectorMixin2` collects and classifies children once per instance right before the first render (waiting for `DOMContentLoaded` while the document is still being parsed); reconnection does not recollect. ComboBox reads the default slot with `slotted()` in its first `willUpdate()`, so slotted options are applied before the first render. Later child changes are not automatically recollected as options.
- A `slot="no-options"` node or template supplies the no-results content. Without it, `noOptionsLabel` is used.
- For rich elements, `aria-selected="true"` selects; the presence of `data-selected` selects even when its value is `"false"`. With multiple initially selected models, the last encountered becomes the internal selection; other initial flags are not explicitly cleared.
- `options = []` clears the list and selection. Replacing options chooses the last normalized item marked selected, including an item whose value strictly matches the current value; the updated selection becomes the fallback reset value.

## Data Flow

1. The property setter or initial slot collection converts recognized inputs to `ComboOption` models, assigns IDs, drops empty values from the list, and chooses the last selected model.
2. Selection updates the internal model, public snapshot, native value input and component `value`. Lit subsequently renders the display using sanitized option `displayContent`, or `placeholder` when there is no display content.
3. `filteredOptions` derives the visible option models from `filter` and the effective threshold. Listbox `click` and `mouseover` events resolve the nearest option ID.
4. A changed `value` is matched to an option during the Lit update; if the list is non-empty and has no match, `willUpdate` clears the value. With an empty list, do not assume unmatched values are always cleared.
5. `reset()` and the form's reset event restore `resetValue` and clear validation/interaction state. Form reset is scheduled with `requestAnimationFrame`; subsequent Lit updates synchronize the selection.

### Maintenance map

| Change area | Start here | Related implementation |
| --- | --- | --- |
| Option inputs, initial selection, reset | `options` setter, `#toListElement()`, `#parseOption()`, `resetValue` | [ComboOption](../../models/ComboOption.js), [SlotCollectorMixin2](../../mixins/slot-collector-mixin-2.js), [FormControlMixin](../../core/form-control-mixin.js) |
| Slot precedence and timing | `willUpdate()` (first update), `renderNoOptionsItem()` | `scheduleUpdate()`, `slotted()` and `renderSlot()` in SlotCollectorMixin2 |
| Value and selection synchronization | `willUpdate()`, `valueUpdated()`, `#onSelect()`, `#setInputAndDisplay()` | FormControlMixin value updates and reset |
| Search, keyboard and validation | `filteredOptions`, `#onInputSearch()`, `#openKeyboardBehavior()`, `#closedKeyboardBehavior()`, `#checkValidity()` | FormControlMixin public validation and clear handlers |
| Open, close, delegation and positioning | `openList()`, `#closeListAndValidate()`, `onRequestClose()`, `onOptionClick()`, `onOptionHover()` | [ListboxMixin](../../mixins/listbox-mixin.js) manages the popover, listeners, positioning and scrolling |
| Rendering and accessibility | `renderValueInput()`, `renderSearchInput()`, `renderListContent()`, `render()` | ComboOption option rendering and inherited listbox, label, clear and error rendering |

`#parseOption()` marks an initial value match using strict equality (`===`), while `willUpdate()` and `valueUpdated()` find matches using loose equality (`==`). Object option values can retain their original type, whereas primitive number options are converted to strings. Preserve or deliberately change this distinction with focused tests; do not assume the same match semantics in both paths.

## Event and Behavior Flow

### Open flow

1. `openList()` returns when the required filter threshold is not met.
2. On a closed list, the mixin sets `open`, shows the manual popover, locks scrolling, registers global handlers, schedules positioning, and dispatches `open`.
3. The mixin initializes an active index, then ComboBox sets it to the selected option's index in `filteredOptions` (or `-1`) and schedules scrolling. Even if the mixin was already open, the ComboBox override still performs this final active-index assignment.

### Close flow

1. Focus leaving the component, Escape, open-state Enter/Tab, selecting an option, and outside pointer/scroll/resize requests use close-and-validate.
2. That path first commits the active option when `nativeBehavior` is enabled. It calls `closeList()`, then clears `filter` and runs gated validation.
3. `closeList()` sets `open = false`, hides the popover, attempts listener/scroll-lock cleanup, resets `activeIndex`, and dispatches `close` **before** the filter reset and validation. It does not check whether the list was already closed.
4. Search below the required threshold calls `closeList()` directly: it retains the typed filter and does not commit or validate through the close-and-validate path.

### Selection flow

The selection handler returns immediately for the same model. Otherwise it clears the previous selected flag, sets the new one, updates `selectedOption`, the value input and `value`, and, for user-driven selection, dispatches `input` then `change`. The display is updated by Lit rendering, not synchronously by the selection handler.

Initial option selection and external `value` updates suppress these two events. A value change also triggers the inherited `update` event during the Lit update. The clear button invokes `clear` and then the ComboBox selection handler.

### Search input flow

1. Stop propagation of the native search input event and dispatch `search` with the original event in `detail.originalEvent`.
2. Assign the input's value to `filter`. A synchronous `search` listener must read the query from `event.detail.originalEvent.target.value`, not assume `host.filter` is already updated.
3. If filtering is required and the threshold is met, attempt to open. If filtering is required and the threshold is not met, call `closeList()` and return. If the handler has not returned, set `activeIndex = 0` and schedule scrolling.

### Delegated option events

1. Listbox receives `click` and `mouseover` at container level.
2. Handler resolves nearest `[role="option"]` from event target.
3. `click` resolves the ID in `#optionList`, selects a non-disabled option and closes. `mouseover` resolves it in `filteredOptions` and updates `activeIndex`, including for disabled options.

### Event shape

Component custom events bubble, are composed and cancelable. Their `detail` includes `originalEvent` and `synthetic`; `validate` additionally includes `validationMessage`. In addition to `search`, `input`, `change`, `open`, and `close`, the inherited control emits `clear`, `update`, `validate`, and `first-render`. `close` is not limited to real open-to-closed transitions.

| Event | When it is dispatched | State available synchronously |
| --- | --- | --- |
| `first-render` | During the first Lit update, from the base class. | Slotted options are already applied. Do not assume ComboBox's `firstUpdated` has finished caching its elements. |
| `open` | After the mixin opens the popover and schedules positioning. | `open` is `true`; final ComboBox active-index assignment and positioning occur later. The event also marks first interaction. |
| `close` | Inside `closeList()`, including calls made while closed. | `open` is `false`, `activeIndex` is `-1`; close-and-validate has not yet cleared `filter` or run validation. |
| `search` | On native search-input `input`, before assigning `filter`. | Read the typed value from `event.detail.originalEvent.target.value`; `filter` still contains its previous value. |
| `input`, `change` | In that order after a user-driven selection change, including the clear button; not for programmatic value/option synchronization. | The selection handler has set `selectedOption`, the value input, and `value`; the display may not yet be rendered. The same-model selection emits neither. |
| `clear` | From the inherited clear-button handler after it calls `clear()`, before ComboBox clears the selected model. | `value` is `''`, but `selectedOption`, the value input, and rendered display can still reflect the previous selection. The button path then emits `input` and `change` if selection changes. Direct `clear()` emits no `clear` event. |
| `validate` | When public `checkValidity()` runs or ComboBox's private validation runs after interaction/forced invalid. | `detail.validationMessage` contains the resulting message; `validationMessage`, `invalid`, and native custom validity have been assigned. Rendered error markup may update later. |
| `update` | In the inherited `updated()` hook when `value` changed and ComboBox's `valueUpdated()` ran. | Selection synchronization has run. It is not limited to programmatic changes, and another Lit update may still be scheduled. |

`search` passes the native event as `detail.originalEvent` and has `synthetic: false`; the other listed events pass no original event and have `originalEvent: null`, `synthetic: true`, including user-initiated selection events. Although custom events are cancelable, the dispatch helper does not use cancellation to veto the component action.

## Interaction Contract

### Closed state

- `Enter` or `Space`: attempt to open the list and focus the search input.
    - if `filterRequired` is true and threshold is not met, list remains closed.
- `ArrowDown` or `ArrowUp`:
    - default mode: no direct commit while closed.
    - native mode: move to adjacent option and commit immediately.
- `Escape`: close and focus combobox container.

### Open state

- `ArrowDown` or `ArrowUp`: move the active index, skipping disabled options, without wrapping; schedule scrolling.
- `Enter`:
    - default mode: commit active option.
    - then close and focus combobox container.
- `Tab`: prevent the default action, close without explicit commit in default mode, and focus the container.
- `Escape`: close and focus the container; in native mode the close-and-validate path commits the active option.
- The click path rejects disabled options, but `#selectActiveOption()` does not independently check `disabled`. Search and hover can set an active index to a disabled item; do not claim disabled options are impossible to select through every path.

## Accessibility Contract

- The search input has `role="combobox"`, `aria-controls`, `aria-expanded` and, when an active option exists, `aria-activedescendant`. The list and options have `listbox` and `option` roles.
- With a visible label, the value and search inputs use `aria-labelledby`. With `hide-label`, the value input gets `aria-label`; the search input currently receives neither of those labels. The existing hide-label test checks the value input, not the search input.
- The value input carries `aria-required`, conditional `aria-invalid` and `aria-errormessage`; an error message renders with `aria-live="assertive"`. The search input does not carry those validation attributes.
- The value input is `type="text"` with `tabindex="-1"` and is visually hidden by the supplied styles; it is not `type="hidden"`. When `filterRequired` is true the search input is in the tab order instead of the container.

## Security and Risk Notes

- Option `innerHTML` and fallback `displayText` pass through `sanitizeHtml` before the `innerHTML` sink. The sanitizer uses a blocklist; do not describe it as a comprehensive security guarantee.
- `placeholder` is passed directly to the display's `innerHTML` without that sanitizer. Do not pass untrusted placeholder content.
- `ListboxMixin` calls `bind()` separately when adding and removing its outside-pointer listener, so removal uses a different function reference. Scroll/resize cleanup tests do not establish pointer-listener cleanup; repeated openings or disconnection may leave handlers behind.
- No complete read-only contract is implemented. `disabled` is forwarded to the inputs and hides the clear button, but the container's click/keyboard handlers and `openList()` do not independently guard against it; do not claim all interactions are blocked. Disabled-option keyboard commit, hidden-label search naming, multiple initial selection flags, and repeated `close` events also require care; do not present desired behavior as already guaranteed.

## Positioning Contract

List positioning logic must keep these guarantees:

- Open upward when below-space is insufficient and above-space is better.
- Clamp list height to available viewport space.
- Anchor `left` and `minWidth` to the container, adjusting for a negative left coordinate. Positioning runs in `requestAnimationFrame`.

### Styling and localization

- The component renders in light DOM and does not inject ComboBox styles. The repository has a [base stylesheet](../../styles/combo-box.css) and a separate [Storybook stylesheet](../../../stories/assets/styles/combo-box.css); their token names and defaults differ. The ESM component export does not import either stylesheet, and the package does not declare a CSS export. Applications must provide an appropriate stylesheet rather than assume registration installs styles.
- In the repository's base stylesheet, applicable token groups are:
    - Control: `--cbx-bg-color`, `--cbx-hover-bg-color`, `--cbx-font-family`, `--cbx-font-size`, `--cbx-placeholder-color`, `--cbx-indicator-size`.
    - List and options: `--cbx-listbox-max-height`, `--cbx-listbox-bg-color`, `--cbx-listbox-border-color`, `--cbx-option-hover-bg-color`, `--cbx-option-selected-bg-color`, `--cbx-option-disabled-bg-color`, `--cbx-option-disabled-color`.
    - Clear/indicator: `--cbx-clear-color`, `--cbx-clear-hover`, `--cbx-clear-active`, `--cbx-clear-bg-hover`, `--cbx-clear-bg-active`, `--cbx-clear-right-distance`, `--cbx-chevron-right-distance`.
- Host-level stylesheet defaults can override inherited token values; set overrides on the host with a sufficiently specific selector. The listbox's calculated inline `max-height` may be smaller than the CSS maximum to fit the viewport. Custom tags require matching CSS.
- `localeMessages` uses the component's or nearest ancestor's `lang` when it is a registered locale, otherwise the active global locale. Built-in catalogs include `tr` and `en`; `setLocale`, `configure`, and `registerLocale` are exported by `custom-ui`. Locale changes dispatch `locale-change`, causing connected components to recalculate their locale and request an update.
- Required-message text is computed from `localeMessages.required(label)` when validation runs; the clear button's accessible label is read from `localeMessages.clearButtonAriaLabel` during rendering. An already stored validation message is not automatically recomputed merely because the locale changes.
- `noOptionsLabel` is initialized from locale messages in the constructor, before connection establishes the nearest `lang`; it is not automatically reassigned on a later locale change. Set `no-options-label`/`noOptionsLabel` explicitly, or provide the `no-options` slot, when the empty message needs specific or dynamically changing text.

## Test Coverage Map

Use the named groups in [combo-box.test.js](../../tests/select-inputs/combo-box.test.js) to locate relevant cases:

| Change area | Test groups and coverage |
| --- | --- |
| Labels, ARIA and validation | `Accessibility (A11y) tests` covers value-input labels and validation attributes; `Required validation` covers interaction, forced invalid handling and error clearing. The hidden-label test does not check the search input. |
| Options and slots | `Options & selection`, `Options property` and `Options normalization` cover initial selection, property replacement, slot precedence, template and rich content, selection markers, sanitization examples and empty values. |
| Selection, keyboard and events | `Options & selection`, `Extended interaction behavior` and `Event emission control (programmatic vs user-driven)` cover click/keyboard selection, delegation and selection events; native keyboard cases are in the interaction/event tests. |
| Search and thresholds | `Filtering`, `Display text filtering` and `Filter-required and filter-threshold` cover matching, gating and indicator visibility. |
| Popover and positioning | `Popover behavior` and `Extended interaction behavior` cover outside interaction, scroll/resize, disconnection, repeated cycles, multiple instances and positioning. Disconnect cleanup tests do not verify pointer-listener removal. |
| Reset | `Options normalization` covers replacement-option reset; `Reset` covers component and form reset for value attributes and initially selected options. |

The skipped native-popover-dismissal test targets a different popover design and is not evidence that the current manual-popover behavior is incomplete.

Potential additions when changing the relevant behavior: outside-pointer listener removal after close/disconnect; search/close event ordering; disabled-option keyboard commit; hidden-label naming on the search input; non-empty text remaining below a required filter threshold; one-time slot collection on reconnection; and strict versus loose matching for differently typed values.

## Change Policy for Agents

1. Limit each patch to one behavior axis when possible (selection, keyboard, validation, positioning).
2. Keep public behavior and ARIA contracts stable unless change is explicitly requested.
3. Re-check lifecycle cleanup, event ordering, filter reset and native commit paths when touching open/close logic.
4. Add focused tests for changed behavior, including the relevant risks above; run `npm test -- combo-box.test.js`.
5. Keep examples, this reference and the test coverage map aligned with implementation; distinguish intentional fixes from existing behavior. When a public contract, behavior or customization point changes, also update the [consumer guide](../../../stories/public/llm-guides/combo-box.md) and its examples where affected.
6. Avoid combining structural refactor and behavior change in one patch unless unavoidable.

## API Examples

### Choosing an extension approach

- To configure an existing ComboBox, use its attributes, properties, events, and supported slots described above. `no-options` changes only the empty-list message; it is not a general-purpose list header slot.
- To change the rendered structure while retaining ComboBox behavior, subclass `ComboBox`, override the appropriate render methods, and register the subclass under a new custom-element name. Do not register `ComboBox` itself under a second name: the Custom Elements registry requires a distinct constructor.
- Render methods return Lit templates or `nothing`. The useful extension points are:
    - `renderSearchInput()`: renders the search input with its existing private focus/input handlers, filter binding, and combobox ARIA attributes.
    - `renderListContent()`: renders the no-options item and filtered option elements. `super.renderListContent()` preserves ComboBox filtering and option rendering.
    - `renderContainerContent()`: places the value input, display, search, clear button, indicator, and listbox inside the existing container.
    - `renderListBox()`: inherited listbox wrapper with the manual popover and delegated click/hover handlers. Replacing it also replaces those bindings; the mixin's event handlers are private.
    - `renderDisplayElement()`, `renderIndicator()`, `renderNoOptionsItem()`, and the inherited `renderLabel()` and `renderClearButton()`: customize those individual regions.
- `#optionList`, `#selectedOption`, and the `#on...` handlers are JavaScript private fields/methods, not subclass hooks. Use inherited render methods to reuse their behavior rather than trying to call or override them. `onOptionClick`, `onOptionHover`, `onRequestClose`, and `openList` are overridable, but replacing their implementations can change selection or lifecycle behavior; call `super` when the original behavior is still required.
- For a label or clear icon change, override `renderLabelContent()` or `renderClearButtonContent()` rather than replacing their wrappers; the wrappers supply label linkage or clear-button behavior. Override `requiredValidationMessage` for the required text, or `validate(value)` for the inherited public `checkValidity()` path. ComboBox's private interaction/invalid validation does not call `validate(value)`, so overriding it alone does not customize every validation path.
- `onOptionClick(optionId)` and `onOptionHover(optionId)` receive generated option IDs, not values or indexes. `onRequestClose()` uses the ComboBox close-and-validate path; replacing it without `super.onRequestClose()` bypasses that path. `openList()` performs the filter gate and selected-index synchronization in addition to the mixin's opening behavior.
- Preserve exactly one search input with `data-role="search"`, the value input with `data-role="value"`, the container with `data-role="container"`, and the listbox role/ID: initialization and interaction code query or rely on them. If changing the listbox structure, its parent is also the positioning anchor.
- Rendering is in light DOM. Existing CSS uses selectors such as `combo-box > div` and `combo-box ...`, so a new tag does not automatically match those rules. Supply equivalent CSS for the new tag, including control layout, value-input hiding, popover layout, option states, and focus styling.

### Search above the options inside the popover

The following minimal subclass moves the **existing** search input to the top of the listbox, before the options. It follows the existing custom ComboBox pattern and retains the input's private handlers by using `super.renderSearchInput()`. Use the default `filterRequired = false` for this arrangement.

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
<search-list-combo name="city" label="City" placeholder="Pick a city">
    <option value="ank">Ankara</option>
    <option value="ist">Istanbul</option>
</search-list-combo>
```

The new element needs its own styles; standard `combo-box` tag selectors do not match it. See the [consumer guide](../../../stories/public/llm-guides/combo-box.md) for a styling example.

This is a structural starting point, not an accessibility or production-readiness guarantee:

- Do **not** set `filter-required` with this arrangement as-is: the closed popover hides the only search input, while the threshold gate prevents opening it. Supporting that mode requires a different design.
- The inherited listbox calls `preventDefault()` on `mousedown`; verify pointer focus, text selection and editing. The search input is nested inside `role="listbox"`; review the resulting accessibility tree and assistive-technology behavior instead of assuming this structure is accessible.
- Search is inside the scrolling popover. If it must remain fixed while options scroll, design a separate scroll region and re-check positioning and `scrollToActive`; this example does not implement that behavior.
- When implementing the subclass, test opening via pointer and keyboard, actual search focus and typing, filtered results, arrow navigation, Enter/click selection, Escape and outside close, form value, and the accessible name/roles. Also verify the selected option and events remain correct. The base ComboBox tests alone do not test this subclass.

### Basic usage

Register the class once, then use HTML:

```js
import { ComboBox } from 'custom-ui';

customElements.define('combo-box', ComboBox);
```

```html
<combo-box name="city" label="City" placeholder="Pick a city">
    <option value="ank">Ankara</option>
    <option value="ist">Istanbul</option>
</combo-box>
```

The value input is a light-DOM native input inside the host, not a form-associated custom-element implementation. The host's `name` and `disabled` are applied to that input, but its `form` attribute is not forwarded. Form reset schedules the component reset in `requestAnimationFrame`; Lit updates may then schedule further updates. Slotted options are applied before the first render, so they are available by `first-render` and the first `updateComplete`.

See the [consumer guide](../../../stories/public/llm-guides/combo-box.md) for form, reset, filtering, event, and styling examples.

## Quick Answer Cheatsheet

Use these facts for fast responses in chat:

- ComboBox uses a visually hidden text value input, display div and separate search input in light DOM.
- Options are normalized as `ComboOption` with IDs regenerated on replacement.
- `options` must be an array.
- `filter-threshold` controls minimum chars before filter/open is allowed in gated mode.
- `filter-required` hides options and blocks open until threshold is met.
- Default keyboard mode commits selection with Enter while open.
- Native mode can commit via arrows while closed and commits the active option in the close-and-validate path.
- Required validation feedback is interaction-gated.
- `search` fires before `filter` is assigned; `close` fires before close-and-validate clears the filter.
- Programmatic selection does not emit selection `input`/`change`; user-driven selection does.
