# Pagination Guide for Application AI Agents

## Purpose and scope

Use this guide to answer questions, use `Pagination` in an application, or customize it without changing the library. It describes the current `custom-ui` source implementation; released or installed builds may differ. The consuming project is assumed to have the library's minified build, its type declarations, and this guide. Do not assume features or guarantees not described here exist.

`Pagination` provides page-based navigation controls. It does not load data, change the URL, or update the current page itself: the application handles requests and supplies the state. This guide uses `<typed-pagination>` as the custom-element name; Storybook uses `<t-pagination>`. Examples are JavaScript; use the declarations supplied with the installed build for TypeScript.

## Registration and first use

The class is exported as `Pagination` but does not register a tag automatically. The ESM build imports `lit` as a peer dependency, so the project must resolve it. Adjust the import if the project loads a local build instead.

```js
import { Pagination } from 'custom-ui';

if (!customElements.get('typed-pagination')) {
    customElements.define('typed-pagination', Pagination);
}
```

```html
<typed-pagination
    current-page="5"
    page-count="20"
    sibling-count="2"
    aria-label="Search result pages"
></typed-pagination>
```

```js
const pagination = document.querySelector('typed-pagination');

pagination.addEventListener('page-change-request', event => {
    const requestedPage = event.detail.page;
    pagination.currentPage = requestedPage;
    // Also update the application's displayed data for requestedPage.
});
```

The example updates the control only; the application must also render or fetch the corresponding page. A custom-element constructor cannot be registered under two names. If another tag already uses `Pagination`, use that tag or register a subclass under a new name.

## Properties and page calculations

Page numbers are **1-based**. Supply finite integers: `pageCount` at least 1, `currentPage` between 1 and `pageCount`, and `siblingCount` at least 0. Validate values from URLs or external data before assigning them. Lit properties are reactive, but changes to properties are not reflected back to the host attributes. Read the property, not the original HTML attribute, for the current value.

| Property | Attribute | Default / behavior |
| --- | --- | --- |
| `currentPage` | `current-page` | `1`; page supplied by the application. |
| `pageCount` | `page-count` | `1`; total pages, not total records or page size. |
| `siblingCount` | `sibling-count` | `2`; number of neighboring pages on each side when available. |
| `ariaLabel` | `aria-label` | `'Pagination'`; label of the inner navigation landmark. |
| `firstPageLabel` | `first-page-label` | `'İlk sayfaya git'`; first-page control label. |
| `lastPageLabel` | `last-page-label` | `'Son sayfaya git'`; last-page control label. |
| `prevPageLabel` | `prev-page-label` | `'Önceki Sayfaya git: Sayfa {0}'`; previous-page control label. |
| `nextPageLabel` | `next-page-label` | `'Sonraki Sayfaya git: Sayfa {0}'`; next-page control label. |
| `pageLabel` | `page-label` | `'Sayfaya git: Sayfa {0}'`; numbered-page control label. |

`{0}` in a label is replaced with the target page number; first and last labels can use it too. Supply all labels in the application's language: the default labels are a mixture of English and Turkish and are not automatically translated by changing `lang`.

The component derives `normalizedPageCount` with a minimum of 1 and `normalizedCurrentPage` clamped to that range. These getters do **not** rewrite `pageCount` or `currentPage`. They do not generally round numbers or validate finite integers, so do not treat them as input validation. When the total changes, the application should update its own current page as well.

When the normalized page count is 1, the component renders no pagination navigation. For larger counts, it renders first and previous buttons, a window of numbered pages, and next and last buttons. Ellipses indicate hidden pages before or after the window, even if only one page is hidden. Numeric buttons for page 1 and the last page are not guaranteed to appear; the first/last controls remain available. For example, page 10 of 20 with two siblings displays `8 9 10 11 12`, with an ellipsis on each side.

## Application state and data

Update the page count when the total number of records or page size changes. If a filter or page count change makes the current page invalid, clamp or reset the application's own state before fetching and assigning it. The component has no built-in page-size selector or data-fetching API.

For asynchronous requests, decide how to handle failures and overlapping requests in application code. For example, retain the previous `currentPage` until a requested page has loaded, report failures, and prevent an older response from overwriting a newer one. An event does not imply a successful page load.

Lit updates the rendered buttons asynchronously. After setting a property, await `pagination.updateComplete` before inspecting the rendered DOM. This does not wait for application data requests.

## Events

Component custom events bubble, are composed and cancelable. Each `detail` includes `originalEvent` and `synthetic`.

| Event | When it fires | Detail |
| --- | --- | --- |
| `page-change-request` | When an enabled default control requests a different page within the normalized range. | `page` is the requested number; `originalEvent` is the originating click and `synthetic` is `false`. |
| `first-render` | Once during the first Lit update. | `originalEvent: null`, `synthetic: true`. |

`page-change-request` is dispatched synchronously, before the component changes any page state. The default controls call `requestPage(pageNo, event)`, which calls `event.preventDefault()` on the originating event even for an invalid or unchanged request. It does not emit a request for an out-of-range or currently active page. Canceling the custom event does not itself control navigation or state; the application decides whether to assign `currentPage`.

Programmatically assigning `currentPage` does not emit `page-change-request`. Listen for the event before a user interaction; do not wait for one after a programmatic assignment. Earlier builds named the base `first-render` event `load`; check the installed build when migrating listeners.

## Accessibility and localization

- The default output uses `<nav aria-label="..."><ul>...</ul></nav>` with native `type="button"` controls. Use a meaningful, localized `aria-label`, especially when the page contains multiple navigation landmarks.
- The current page button has `aria-current="page"` and is disabled. First/previous are disabled on the first page; next/last are disabled on the last page. Enabled buttons support normal Tab, Enter, and Space behavior. There is no custom arrow-key navigation.
- Ellipses are noninteractive and have `aria-hidden="true"`. There is no built-in live region, loading announcement, focus management for new content, or result-count announcement. Add appropriate application-level behavior where needed.
- Localize all five control labels and the landmark label. The default `title` on directional controls uses the same formatted label as `aria-label`.

```html
<typed-pagination
    current-page="1"
    page-count="8"
    aria-label="Search result pages"
    first-page-label="First page"
    prev-page-label="Previous page: {0}"
    next-page-label="Next page: {0}"
    last-page-label="Last page"
    page-label="Page {0}"
></typed-pagination>
```

## Styling

The component renders into light DOM and does not inject a stylesheet. Registration does not install CSS. Supply application styles for the registered tag and its inner elements. The following is a minimal baseline:

```css
typed-pagination {
    display: block;
}

typed-pagination > nav {
    max-width: 100%;
    overflow-x: auto;
}

typed-pagination > nav > ul {
    display: flex;
    gap: 0.25rem;
    margin: 0;
    padding: 0;
    list-style: none;
}

typed-pagination button {
    min-width: 2.5rem;
    min-height: 2.5rem;
}

typed-pagination button[aria-current="page"] {
    font-weight: bold;
    border: 2px solid currentColor;
}

typed-pagination button:focus-visible {
    outline: 2px solid #005fcc;
    outline-offset: 2px;
}
```

Adjust the selectors for a different registered tag or subclass. The component does not consume design tokens itself; token-based styling must be provided by the application's stylesheet.

### Responsive layouts

The component does not switch layouts based on viewport size. Start with CSS: reduce gaps and button dimensions at narrow widths, or keep the controls on one line and let the navigation scroll horizontally when space is limited.

```css
typed-pagination > nav > ul {
    flex-wrap: nowrap;
    width: max-content;
    min-width: 100%;
}

@media (max-width: 40rem) {
    typed-pagination > nav > ul {
        gap: 0.125rem;
    }

    typed-pagination button {
        min-width: 2.25rem;
        min-height: 2.25rem;
        padding-inline: 0.375rem;
    }
}
```

For a more compact mobile layout, reduce `siblingCount` at a breakpoint and optionally add a page summary with `renderAdornment()`. The summary is shown only on narrow screens in this example; the component's first/previous/next/last controls remain available.

For the subclass below, apply the baseline styles above using `responsive-pagination` in place of `typed-pagination`; the following rules add the narrow-screen adjustments.

```js
import { Pagination } from 'custom-ui';
import { html } from 'lit';

class ResponsivePagination extends Pagination {
    renderAdornment() {
        return html`<li class="pagination-summary">Page ${this.normalizedCurrentPage} of ${this.normalizedPageCount}</li>`;
    }
}

if (!customElements.get('responsive-pagination')) {
    customElements.define('responsive-pagination', ResponsivePagination);
}

const pagination = document.querySelector('responsive-pagination');
const compactLayout = window.matchMedia('(max-width: 40rem)');
const updateSiblingCount = () => {
    pagination.siblingCount = compactLayout.matches ? 0 : 2;
};

compactLayout.addEventListener('change', updateSiblingCount);
updateSiblingCount();
```

```css
responsive-pagination .pagination-summary {
    display: none;
    white-space: nowrap;
}

@media (max-width: 40rem) {
    responsive-pagination .pagination-summary {
        display: list-item;
    }
}
```

If the component is mounted and unmounted dynamically, remove the media-query change listener during teardown. Keep layout changes in application CSS or a subclass; the base component does not provide a built-in responsive mode.

To avoid showing unprocessed children before the first render, load these separate rules for the registered tag before its markup:

```css
typed-pagination:not(:defined) { display: none; pointer-events: none; }
typed-pagination:state(collecting) { display: none; pointer-events: none; }
```

The second rule hides the host while its children are collected. Keep the rules separate so browsers without `:state()` support still apply the first; such browsers cannot use the collecting rule to prevent a flash after definition. Adjust both selectors for a different tag.

## Customization by subclassing

Extend `Pagination` and register the subclass under a new tag. Lit render hooks return templates or `nothing`; use the project's resolved `lit` dependency.

| Hook or getter | Default purpose |
| --- | --- |
| `renderFirstItem()`, `renderSecondItem()` | First and previous page controls. |
| `renderPageItem(pageNo)` | Numbered page button. |
| `renderSecondLastItem()`, `renderLastItem()` | Next and last page controls. |
| `renderEllipsis()` | Noninteractive ellipsis content. |
| `renderAdornment()` | Extra content inside the `<ul>`, after numbered pages; defaults to `nothing`. Return an `<li>` for valid list markup. |
| `visiblePages`, `showLeftEllipsis`, `showRightEllipsis` | Control the numbered page window and its ellipses. |

For example, add a page-count summary without replacing the controls:

```js
import { Pagination } from 'custom-ui';
import { html } from 'lit';

class SummaryPagination extends Pagination {
    renderAdornment() {
        return html`<li><span>Page ${this.normalizedCurrentPage} of ${this.normalizedPageCount}</span></li>`;
    }
}

if (!customElements.get('summary-pagination')) {
    customElements.define('summary-pagination', SummaryPagination);
}
```

```html
<summary-pagination current-page="2" page-count="8" aria-label="Search result pages"></summary-pagination>
```

The subclass still emits `page-change-request` and still needs an application listener. Add CSS matching `summary-pagination`. When overriding page calculations, ensure the generated page numbers remain valid even when there are fewer pages than the requested window. When overriding controls, preserve accessible labels, current-page state, disabled behavior, keyboard operation, and valid list markup.

For shareable URLs, a subclass can render actual `<a href="...">` links and let the browser navigate, with application/server code reading the page from the URL. Do not call `requestPage()` on a link if normal navigation is desired: it prevents the click's default action. An anchor's `disabled` attribute does not disable navigation; render a non-link or otherwise handle unavailable controls accessibly. Design first/previous and next/last boundary behavior explicitly.

## Troubleshooting

- **A click does not change the active page:** handle `page-change-request` and assign `currentPage` after updating or loading the data.
- **Nothing is visible:** the normalized page count must exceed 1; set `pageCount` to the number of pages, not records.
- **The host attribute shows an old page:** properties do not reflect to attributes. Read `currentPage` or `normalizedCurrentPage`.
- **The visible page and application state differ:** normalization does not change the supplied properties. Validate and synchronize application state when the total changes.
- **Page 1 or the last page has no numbered button:** the component displays a window around the current page; use the separate first/last controls or customize the window.
- **A link does not navigate:** a handler that calls `requestPage()` prevents the default click. Use a real link without that handler for normal navigation.
- **Controls have no visual styling:** provide application CSS; the component does not load it.

## Example prompts

These independent prompts assume an agent has the minified library, its type declarations, and this guide. Copy one at a time.

### Paginated results

```text
Register Pagination and connect it to a list of search results. Calculate pageCount
from the total and page size, handle page-change-request, update currentPage, and
render the requested items. Include accessible labels and basic CSS.
```

### Server-side pagination

```text
Connect Pagination to an asynchronous page API. Keep application state and controls
consistent if a request fails or responses arrive out of order. Explain when to update
currentPage, how page-count is computed, and how to report loading and errors.
```

### Custom summary

```text
Without modifying the library, create a Pagination subclass that adds a localized
"Page X of Y" summary while preserving the default controls. Register the subclass,
show how to handle requests, and provide CSS for its tag.
```

### Shareable page URLs

```text
Create a Pagination subclass with real page links suitable for shareable URLs.
Handle first and last page boundaries accessibly and explain why requestPage should
not be called when the browser should follow the link. Explain how URL state is read.
```

### Diagnose an integration

```text
Explain why the selected page does not move and why the numeric page 1 is missing:

<typed-pagination current-page="10" page-count="20"></typed-pagination>
<script>
  const pagination = document.querySelector('typed-pagination');
  pagination.addEventListener('page-change-request', event => console.log(event.detail.page));
</script>
```
