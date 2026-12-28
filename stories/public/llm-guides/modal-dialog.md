# ModalDialog Guide for Application AI Agents

## Purpose and scope

Use this guide to answer questions, use `ModalDialog` in an application, or customize it without changing the library. It describes the current `custom-ui` source implementation; released or installed builds may differ. Do not assume that features or guarantees not described here exist. The consuming project is assumed to have the library's minified build, its type declarations, and this guide.

`ModalDialog` renders a native `<dialog>` and opens it modally. This guide covers the exported `ModalDialog` class, conventionally registered as `<modal-dialog>`. Examples are JavaScript; use the declarations supplied with the installed build when writing TypeScript.

## Registration and first use

The package name in these examples is `custom-ui`; adjust the import to the actual build location if the project loads a local file instead. The ESM build imports `lit` as a peer dependency, so the project must resolve it. The class export does not register a custom element automatically:

```js
import { ModalDialog } from 'custom-ui';

if (!customElements.get('modal-dialog')) {
    customElements.define('modal-dialog', ModalDialog);
}
```

```html
<button id="open-settings" type="button">Open settings</button>

<modal-dialog id="settings" dialog:aria-labelledby="settings-title" esc-close backdrop-close>
    <h2 id="settings-title">Settings</h2>
    <p>Update your preferences here.</p>
    <button type="button" data-role="close">Done</button>
</modal-dialog>
```

```js
const modal = document.querySelector('#settings');
document.querySelector('#open-settings').addEventListener('click', () => modal.show());
```

The component renders into light DOM and does not inject application CSS. Registration alone does not install a stylesheet. See **Styling** below. Use a unique accessible title or label for each dialog; the component does not generate one.

## Properties and methods

Boolean HTML attributes are true when present: use `esc-close`, not `esc-close="false"`. In JavaScript, assign the corresponding boolean property.

| API | Attribute | Default / behavior |
| --- | --- | --- |
| `open` | `open` | `false`; an initial attribute or property opens the dialog. Property changes are not reflected back to the host attribute. |
| `backdropClose` | `backdrop-close` | `false`; permits a click on the backdrop to request closing. |
| `escClose` | `esc-close` | `false`; permits Escape or a native cancel request to close. When false, the component prevents the default cancel behavior. |
| `show()` | None | Sets `open = true`; the native modal opens during a later Lit update. |
| `hide()` | None | Sets `open = false`; the native dialog closes after the closing delay. |

`show()` and `hide()` do not return promises. Setting `open` directly has the same state effect. Read the property, not the host's `open` attribute, to inspect the requested state. Do not set `dialog:open`, call the inner dialog's `showModal()` or `close()` directly, or use a `method="dialog"` form to close it: these can bypass the component's state and scroll-lock management. Handle a form submission in application code and call the host's `hide()` instead.

### Timing and transitions

After an opening update, the component calls the native `showModal()` and locks body scrolling. About 20 ms later it adds `data-active` to the inner dialog and emits `show`. After a closing update, it removes `data-active`; about 300 ms later it restores body scrolling, calls the native `close()`, and emits `hide`. Actual timing can be delayed by the browser. `updateComplete` waits for Lit's update, not these timers.

The host's `open` becomes `false` before the native dialog actually closes. Wait for `hide` before reopening. In particular, if `show()` is called after the closing update but before the 300 ms close finishes, the still-open native dialog can cause the pending close to run despite the host being set back to `true`. Repeated calls or state changes that do not cause a native state transition do not guarantee another event.

```js
modal.addEventListener('show', () => console.log('Opening delay completed'));
modal.addEventListener('hide', () => console.log('Native dialog closed'));

modal.show();
// Later, for an application action:
// modal.hide();
```

Use the component events to coordinate transitions; do not assume that setting `open`, awaiting one Lit update, or receiving `first-render` means the dialog has finished opening or closing. Keep the element connected while a close is in progress.

## Content and closing controls

- Initial default children become the dialog body. A default `<template>` can also provide that content. Children are collected once before the first render; the body is rendered before `first-render`. If the document is still parsing, the first update waits until parsing completes.
- The default header contains a button with `data-role="close"`, `type="button"`, and `aria-label="Close"`. Its label is fixed English, not locale-driven.
- A click on an element inside the dialog with `data-role="close"`, or a descendant of one, calls `hide()`. The component prevents the click's default action; use `type="button"` for non-submit close buttons.
- By default `renderFooter()` returns nothing. There is no built-in `footer` slot: adding `slot="footer"` to a child alone will not display it. Add action buttons as default content or use a subclass that renders a named slot.
- Initial children are collected once; adding new direct host children later does not automatically project them into the dialog. For changing content, keep a known element inside the initial body and update it, taking care not to replace component-managed structure.

## Events

The component emits bubbling, composed, cancelable custom events. Canceling them does not veto the component action. Their `detail` includes `originalEvent: null` and `synthetic: true`, including when closing was initiated by a user.

| Event | When it fires |
| --- | --- |
| `first-render` | During the first Lit update, after the initial body is rendered but before the component has necessarily finished initializing the native dialog. |
| `show` | After the opening delay, after `data-active` is added. |
| `hide` | After the closing delay, after scroll restoration and the native dialog's `close()`. |

Earlier builds named the base `first-render` event `load`; update listeners when upgrading.

There is no component event carrying a close reason or the clicked button. Handle specific actions in application code before calling `hide()` if that distinction matters. Pending transition callbacks can be canceled by later state transitions, so do not assume every call produces an event.

## Interaction and accessibility

- The inner native dialog has `role="dialog"`, `aria-modal="true"`, and `tabindex="-1"`; `showModal()` provides browser-native modal behavior. The component does not implement a separate focus trap or explicit focus restoration.
- Provide an accessible name with `dialog:aria-labelledby` referring to a unique heading ID, or `dialog:aria-label` for a concise label. Use `dialog:aria-describedby` when appropriate. Prefixes forward attributes to the inner dialog; do not override the component-managed `open`, `role`, `aria-modal`, or `tabindex` fields.
- Choose appropriate initial focus and verify focus placement, keyboard navigation, focus restoration, and screen-reader behavior in the supported browsers. Modal behavior and native dialog support depend on the browser.
- `esc-close` and `backdrop-close` are both off by default. Keep an accessible close action available, especially when these options are disabled. The default close button is always present unless a subclass replaces the header.
- The default close button's English `aria-label` does not change with locale. For a localized label, override `renderHeader()` and retain an accessible `data-role="close"` button.

## Styling

The class does not inject CSS, and the package does not declare a CSS export. Supply application styles for the light-DOM structure. This minimal baseline is for the default `<modal-dialog>` tag:

```css
modal-dialog > dialog {
    box-sizing: border-box;
    width: min(32rem, calc(100vw - 2rem));
    max-height: calc(100vh - 2rem);
    overflow: auto;
    padding: 1.5rem;
    border: 0;
    border-radius: 0.5rem;
    background: white;
    color: #222;
}

modal-dialog > dialog::backdrop {
    background: rgba(0, 0, 0, 0.5);
}

modal-dialog > dialog > [data-role="close"] {
    position: absolute;
    top: 0.5rem;
    right: 0.5rem;
    min-width: 2rem;
    min-height: 2rem;
    cursor: pointer;
}

modal-dialog button:focus-visible {
    outline: 2px solid #005fcc;
}
```

The component sets `data-active` on the inner dialog after opening and removes it when closing. Applications can use `dialog[open][data-active]` for an opening/closing transition, keeping the component's 300 ms close delay in mind. Respect reduced-motion preferences. A subclass registered under another tag needs matching CSS selectors.

To avoid showing unprocessed children before the first render, load these separate rules for the registered tag before its markup:

```css
modal-dialog:not(:defined) { display: none; pointer-events: none; }
modal-dialog:state(collecting) { display: none; pointer-events: none; }
```

The second rule hides the host while its children are collected. Keep the rules separate so browsers without `:state()` support still apply the first; such browsers cannot use the collecting rule to prevent a flash after definition. Adjust both selectors for a different tag.

## Customization by subclassing

Extend `ModalDialog` and register the subclass under a new tag. A custom-element constructor cannot be registered under two names. Lit render methods return templates or `nothing`; use the project's resolved `lit` dependency.

| Hook | Use / constraint |
| --- | --- |
| `renderHeader()` | Replace the default close button or add header content. Retain an accessible close control if needed. |
| `renderBody()` | Replace the body template. Use `this.renderSlot()` to render initial default children. |
| `renderFooter()` | Add footer content or use `this.renderSlot('footer')` for named content; the default implementation renders nothing. |

For example, this subclass adds a Turkish close-button label and a footer slot while preserving the default body:

```js
import { ModalDialog } from 'custom-ui';
import { html } from 'lit';

class SettingsDialog extends ModalDialog {
    renderHeader() {
        return html`<button type="button" data-role="close" aria-label="Ayarları kapat">×</button>`;
    }

    renderFooter() {
        return html`<footer>${this.renderSlot('footer')}</footer>`;
    }
}

customElements.define('settings-dialog', SettingsDialog);
```

```html
<settings-dialog id="settings" dialog:aria-labelledby="settings-title">
    <h2 id="settings-title">Settings</h2>
    <p>Choose your preferences.</p>
    <button slot="footer" type="button" data-role="close">Done</button>
</settings-dialog>
```

Register the subclass before using its tag, add styles for that tag, and supply its initial slots before connection where possible. Private dialog state and handlers cannot be called or overridden by a subclass. Replacing the whole `render()` can remove the native dialog, scoped attributes, and hooks that the component depends on.

## Troubleshooting

- **Escape or backdrop clicks do not close:** enable `esc-close` or `backdrop-close` respectively.
- **The modal remains visible briefly after `hide()`:** native closing and the `hide` event occur after the 300 ms closing delay.
- **The modal closed after an immediate reopen:** wait for `hide` before calling `show()` again.
- **The title is not announced:** add a unique heading and connect it with `dialog:aria-labelledby`, or supply `dialog:aria-label`.
- **Footer content is missing:** the default component has no footer slot; put actions in the body or render a footer slot in a subclass.
- **The modal is unstyled:** provide application CSS, including selectors matching the registered tag.
- **State and native dialog disagree:** use the host's `show()`, `hide()`, or `open` rather than controlling the native `<dialog>` directly.

## Example prompts

These independent prompts assume an agent has the minified library, its type declarations, and this guide. Copy one at a time.

### Basic accessible modal

```text
Create a settings modal with an external open button, a heading that names the dialog,
body text, and a close action. Allow Escape and backdrop dismissal. Provide registration,
HTML, JavaScript, and basic CSS. Explain the accessible name and closing delay.
```

### Events and reopening

```text
Create a modal with show and hide listeners. Add an action that closes it and then
reopens it only after closing has finished. Explain the distinction between the host's
open property, updateComplete, and the show/hide events.
```

### Custom header and footer

```text
Without modifying the library, create a ModalDialog subclass with a localized close
button and a footer slot. Provide registration, usage, and CSS for the new tag. Preserve
the default body and explain how footer content is supplied.
```

### Form inside a modal

```text
Create a modal containing a form with Save and Cancel actions. Validate and handle
submission in application code, then close through the component API. Explain why the
example does not close the native dialog directly or use a method="dialog" form.
```

### Diagnose an integration

```text
Explain why the footer does not appear and why the dialog may still close after an
immediate reopen. Provide corrected code:

const modal = document.querySelector('modal-dialog');
modal.innerHTML = '<button slot="footer">Done</button>';
modal.hide();
await modal.updateComplete;
modal.show();
```
