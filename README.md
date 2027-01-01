# Custom UI

Custom UI is a collection of extensible [Lit](https://lit.dev/)-based Web Components for forms, data display, and other application interfaces. Components render in light DOM, so applications can style their markup with their own CSS.

> **Custom UI** and the package name `custom-ui` are temporary. Examples below use the current package name; they do not assume that this project is available from the public npm registry.

## What is included?

- Form controls such as `TextBox`, `TextArea`, `SelectBox`, and `ComboBox`.
- Collection components including `DataTable`, `Pagination`, and `Carousel`.
- Components such as `ModalDialog` and `Image`, plus base classes and mixins for building custom components.
- A separate `RichTextEditor` entry point based on TipTap.
- English and Turkish message catalogs, with locale configuration APIs.

See the [exports](./src/exports/custom-ui.js) for the current core API. The rich-text add-on has its own [entry point](./src/exports/custom-ui-rich-text.js).

## Using the library

The following example assumes the current `custom-ui` package or a local build is available to your bundler. The ESM build requires `lit` as a peer dependency. Importing a class does **not** register its custom element.

```js
import { TextBox, SelectBox } from 'custom-ui';

customElements.define('text-box', TextBox);
customElements.define('select-box', SelectBox);
```

```html
<form>
    <text-box name="name" label="Name" required></text-box>

    <select-box name="city" label="City" placeholder="Choose a city" required>
        <option value="ank">Ankara</option>
        <option value="ist">Istanbul</option>
    </select-box>

    <button type="submit">Submit</button>
</form>
```

Place form controls inside the form and provide a `name` to include their native control values in form submission. Component updates are asynchronous; use `updateComplete` when reading rendered state after a property change.

### Styling

The library does **not** provide or inject CSS. Supply application styles for the registered tags and their light-DOM contents. Some components require structural styles for their intended behavior: for example, `Carousel` needs a flex track and an application of its `--carousel-offset` variable for sliding.

The [library guide](./docs/library-guide.md#işlevsel-stil-gereksinimleri) explains functional styling requirements, and the [LLM guides](./stories/public/llm-guides) provide component-specific integration guidance and, where available, CSS examples.

### Rich text

The editor is a separate ESM entry point. In addition to `lit`, it requires `@tiptap/core` and `@tiptap/starter-kit` in the consuming application:

```js
import { RichTextEditor } from 'custom-ui/rich-text';

customElements.define('rich-text-editor', RichTextEditor);
```

```html
<rich-text-editor name="description" label="Description"></rich-text-editor>
```

Provide your own editor styles; registration does not install a stylesheet.

### Browser script

After building the repository, the IIFE bundle can be served directly. The example assumes the page and `dist` are served from the same directory:

```html
<text-box name="name" label="Name"></text-box>

<script src="./dist/custom-ui.iife.js"></script>
<script>
    customElements.define('text-box', CustomUI.TextBox);
</script>
```

The IIFE exposes `CustomUI` and includes Lit. It does not include the separate rich-text add-on.

## Package entry points

| Entry point | Output | Description |
| --- | --- | --- |
| `custom-ui` | `dist/custom-ui.js` | Core ESM bundle; Lit is external. |
| `custom-ui/rich-text` | `dist/custom-ui-rich-text.js` | Rich-text ESM add-on; core, Lit, and TipTap are external. |
| `custom-ui/iife` | `dist/custom-ui.iife.js` | Browser IIFE with Lit, exposed as `CustomUI`. |
| `custom-ui/vendor/lit` | `dist/custom-ui-lit-vendor.js` | Separate vendor bundle exposing selected Lit APIs. |
| `custom-ui/vendor/tiptap` | `dist/custom-ui-tiptap-vendor.js` | Separate vendor bundle exposing selected TipTap APIs. |

The build also generates `dist/custom-ui.d.ts` and `dist/custom-ui-rich-text.d.ts`. Vendor bundles are separate entry points; they are not automatically substituted for the ESM bundles' external dependencies.

## Documentation

- [Library guide](./docs/library-guide.md): architecture, component development, and styling.
- [Testing policy](./docs/testing-policy.md): unit, component, and planned smoke-test conventions.
- [LLM guides](./stories/public/llm-guides): guides for AI agents integrating and customizing individual components. These are served by Storybook, but are not included in the npm package.
- Storybook: component examples and documentation, available locally with `npm run storybook`.

The [carousel story](./stories/components/collection/carousel/carousel.stories.js) demonstrates application-provided carousel styles. Pagination is separate: handle `page-change-request` and synchronize it with the carousel's page state when combining them.

## Development

Use Node.js and npm; Node.js 24 is a suitable choice for the current development dependencies.

```bash
# Install dependencies
npm install

# Install Chromium for browser tests
npx playwright install chromium

# Build bundles and type declarations into dist/
npm run build

# Start Storybook (its stories use the dist/ bundles)
npm run storybook
```

Other commands:

```bash
# Run all tests, or one test file
npm test
npm test -- src/tests/component-tests/collection/carousel.test.js

# Run tests in watch mode or with coverage
npm run test:watch
npm run test:coverage

# Check or apply formatting to src/
npm run lint
npm run format
```

For local manual experiments, `npm run dev` starts Vite. The personal `playground/` directory is ignored by Git and is not included in a fresh checkout.

## License

[MIT](./LICENSE)
