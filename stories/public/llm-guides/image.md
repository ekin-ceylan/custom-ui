# Image Guide for Application AI Agents

## Purpose and scope

Use this guide to answer questions, use `Image` in an application, or customize it without changing the library. It describes the current `custom-ui` source implementation; released or installed builds may differ. The consuming project is assumed to have the library's minified build, its type declarations, and this guide. Do not assume features or guarantees not described here exist.

`Image` renders a native `<img>`, supports responsive image attributes and decorative images, and can display text after a load error. This guide uses `<basic-img>` as the custom-element name. Examples are JavaScript; use the declarations supplied with the installed build for TypeScript.

## Registration and first use

The class is exported as `Image` but does not register a tag automatically. The ESM build imports `lit` as a peer dependency, so the project must resolve it. Adjust the import if the project loads a local build instead.

```js
import { Image } from 'custom-ui';

if (!customElements.get('basic-img')) {
    customElements.define('basic-img', Image);
}
```

```html
<basic-img
    src="/images/landscape.jpg"
    alt="Sunrise over the mountains"
    width="800"
    height="450"
    fallback-text="Image unavailable."
></basic-img>
```

Use URLs available to the consuming application; the paths in this guide are examples. A custom-element constructor cannot be registered under two names. If another tag already uses `Image`, use that tag or register a subclass under a new name.

`src` must be set before the element connects; it is also validated when changed. An empty value causes an error. When creating an element in JavaScript, assign `src` before appending it:

```js
const image = document.createElement('basic-img');
image.src = '/images/landscape.jpg';
image.alt = 'Sunrise over the mountains';
document.querySelector('#gallery').appendChild(image);
```

## Properties and attributes

Properties are reactive Lit properties. Set them in JavaScript using the property names below; property changes are not reflected back to the host attributes. HTML boolean attributes are true when present: use `decorative`, not `decorative="false"`.

| Property | Attribute | Default / behavior |
| --- | --- | --- |
| `src` | `src` | `''`; required image URL. Changing it clears error fallback state and renders an image again. |
| `srcset` | `srcset` | `''`; responsive candidate list passed to the image. |
| `sizes` | `sizes` | `''`; responsive size hints passed to the image. The browser selects the source. |
| `alt` | `alt` | `''`; alternative text for a meaningful image. |
| `decorative` | `decorative` | `false`; normally renders the inner image with `alt=""`, ignoring the `alt` property. |
| `fallbackText` | `fallback-text` | `''`; nonempty text displayed in place of the image after an error. |
| `width`, `height` | `width`, `height` | `null`; number or string attributes forwarded to the image when supplied. |
| `loading` | `loading` | `'lazy'`; forwarded to the image. Set `'eager'` when appropriate. |
| `decoding` | `decoding` | `'async'`; forwarded to the image. |
| `fetchpriority` | `fetchpriority` | `undefined`; optional browser priority hint such as `'high'`, `'low'`, or `'auto'`. |
| `hasError` | None | Component-managed state. After an error it is true only when `fallbackText` is nonempty; do not use it as a general network-error indicator. |

Use the corresponding component properties rather than changing the inner image directly. `updateComplete` waits for a Lit update, not for the browser to load or decode an image. Lazy loading can delay the request.

## Accessibility

- Give meaningful images an `alt` appropriate to their context. If neither `alt` nor `decorative` is supplied, the component logs a warning; the warning does not prevent rendering.
- For a purely decorative image, use `decorative`. The component normally renders an empty inner `alt`. Do not use `img:alt`, which can override that value on a later render.
- An explicitly provided `fallback-text` is rendered even for a decorative image. If no visible fallback is desired for a decorative image, omit it.
- The fallback is a plain text `<span data-role="image-fallback-text">`, not an image with the original alternative text. Choose suitable localized fallback text and verify the resulting experience with assistive technology.
- Supply `width` and `height` when dimensions are known to help browsers reserve space. Provide application CSS if the image should scale responsively.

## Responsive images and scoped attributes

```html
<basic-img
    src="/images/mountains-800.jpg"
    srcset="/images/mountains-400.jpg 400w, /images/mountains-800.jpg 800w"
    sizes="(max-width: 600px) 100vw, 800px"
    alt="Sunrise over the mountains"
    width="800"
    height="450"
    img:referrerpolicy="no-referrer"
></basic-img>
```

The browser chooses a candidate from `srcset`; it need not load the `src` URL. `src` remains required even when `srcset` is present. `img:` attributes are forwarded to the inner `<img>` with the prefix removed, allowing attributes such as `img:referrerpolicy` or `img:aria-describedby`. A referenced description must exist in the document.

Do not use `img:` to duplicate properties managed by the component, such as `src`, `srcset`, `sizes`, `alt`, or `loading`. In the current implementation, changing `img:alt` or `img:src` can override the component's values on a later render, including overriding decorative `alt=""`. The conflict policy is not settled; do not rely on precedence.

Changing or removing an `img:` attribute alone does not schedule a component update. A subsequent render applies the change. If an immediate update is needed, set the attribute and call `requestUpdate()`, then await `updateComplete`:

```js
const image = document.querySelector('basic-img');
image.setAttribute('img:referrerpolicy', 'no-referrer');
image.requestUpdate();
await image.updateComplete;
```

## Loading, fallback and recovery

On a native image error, the component dispatches `error`. If `fallbackText` is nonempty, `hasError` becomes true and the next render replaces the `<img>` with the fallback text. Without fallback text, `hasError` remains false and the broken `<img>` remains. An error is dispatched in both cases.

Changing `src` to a different nonempty value clears the fallback state on the next update and creates an image again; it does not guarantee that the new request will succeed. If `srcset` remains set, the browser may still select a candidate from it. Changing only `srcset` or `sizes` while fallback text is displayed does not currently clear the fallback or retry. Do not rely on that behavior as a permanent API policy.

## Events

The component emits bubbling, composed, cancelable custom events. Canceling them does not veto its action. Each `detail` includes `originalEvent` and `synthetic`.

| Event | When it fires | Detail |
| --- | --- | --- |
| `first-render` | Once during the first Lit update; the image need not have loaded. | `originalEvent: null`, `synthetic: true` |
| `load` | When the inner image reports a load. | `originalEvent` is the native image event; `synthetic: false` |
| `error` | When the inner image reports an error, whether or not fallback text is configured. | `originalEvent` is the native image event; `synthetic: false` |

`load` and `error` are component events dispatched on the host. Read the inner image from `event.detail.originalEvent.target` while handling the event; fallback rendering may later remove it. On `error`, the component sets `hasError` before dispatching, but the fallback DOM is updated asynchronously. `synthetic` reflects whether the component received an `Event` as its original event; it does not establish that the event was trusted.

Earlier builds named the base `first-render` event `load`, so an Image could emit `load` both on initial render and on image loading. Update listeners when upgrading and check which build is installed.

Attach listeners before connecting the element when the first event matters:

```js
const image = document.createElement('basic-img');
image.src = '/images/landscape.jpg';
image.alt = 'Sunrise over the mountains';
image.fallbackText = 'Image unavailable.';

image.addEventListener('load', event => {
    console.log('Loaded:', event.detail.originalEvent.target.currentSrc);
});
image.addEventListener('error', event => {
    console.error('Image failed:', event.detail.originalEvent.target.currentSrc);
});
document.querySelector('#gallery').appendChild(image);
```

## Styling and customization

The component renders into light DOM and injects no stylesheet. Style the registered host tag, its inner image, and its fallback from application CSS:

```css
basic-img {
    display: block;
}

basic-img > img {
    display: block;
    max-width: 100%;
    height: auto;
}

basic-img > [data-role="image-fallback-text"] {
    color: #555;
}
```

Choose CSS that fits the application's layout; `height: auto` changes the displayed height while preserving the image's aspect ratio. If a custom tag is registered, update the selectors accordingly. When extending `Image`, register a subclass under a new tag and preserve its required-source validation, image events, accessibility, scoped attributes, and fallback behavior if overriding lifecycle or rendering methods.

To avoid showing unprocessed children before the first render, load these separate rules for the registered tag before its markup:

```css
basic-img:not(:defined) { display: none; pointer-events: none; }
basic-img:state(collecting) { display: none; pointer-events: none; }
```

The second rule hides the host while its children are collected. Keep the rules separate so browsers without `:state()` support still apply the first; such browsers cannot use the collecting rule to prevent a flash after definition. Adjust both selectors for a different tag.

## Troubleshooting

- **The component throws a missing `src` error:** provide a nonempty `src` before connection and do not clear it later.
- **A warning says `alt` is missing:** add meaningful `alt`, or mark a decorative image with `decorative`.
- **A decorative image still has alternative text:** remove conflicting `img:alt`; use the component's `decorative` and `alt` properties.
- **A changed `img:` attribute has no immediate effect:** request an update after changing it.
- **Fallback remains after changing `srcset` or `sizes`:** change `src` to a different valid URL to clear the fallback; check `srcset` as well.
- **`load` seems to fire before the image is loaded:** check the installed build; older builds also used `load` for the base component's initial render.
- **`updateComplete` resolves but the image is not loaded:** wait for the image's `load` or `error` event; lazy loading can delay it.

## Example prompts

These independent prompts assume an agent has the minified library, its type declarations, and this guide. Copy one at a time.

### Accessible image

```text
Register Image and render a meaningful landscape with descriptive alternative text,
known dimensions, and localized fallback text. Provide HTML and responsive CSS.
Explain when to use decorative instead.
```

### Responsive source and scoped attributes

```text
Create a responsive Image using src, srcset, and sizes, and forward a referrer policy
to the native image. Explain browser source selection and why src is still required.
Avoid conflicting img: attributes.
```

### Error recovery and events

```text
Create an Image in JavaScript with first-render, load, and error listeners attached
before connection. Show a fallback on failure and provide a user-triggered retry with
a different source. Explain updateComplete, the event detail, and srcset caveats.
```

### Diagnose an integration

```text
Explain why the inner alternative text can become nonempty, why changing sizes does
not remove the fallback, and how to correct this without modifying the library:

image.decorative = true;
image.setAttribute('img:alt', 'Decoration');
image.requestUpdate();
// After an image error with fallback text:
image.sizes = '50vw';
```
