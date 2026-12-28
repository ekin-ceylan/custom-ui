# DataTable Guide for Application AI Agents

## Purpose and scope

Use this guide to answer questions, use `DataTable` in an application, or customize it without changing the library. It describes the current `custom-ui` source implementation; released or installed builds may differ. Do not assume that features or guarantees not described here exist. The consuming project is assumed to have the library build, its type declarations, and this guide.

`DataTable` is a non-paginated table Web Component. It renders columns from `fields` and rows from `items`; it does not sort the data itself. This guide covers the exported `DataTable` class, conventionally registered as `<t-table>`. Examples are JavaScript; use the declarations supplied with the installed build when writing TypeScript.

## Registration and first use

The package name in these examples is `custom-ui`; adjust the import to the actual build location if the project loads a local file instead. Importing the class does not register a custom element automatically:

```js
import { DataTable } from 'custom-ui';

if (!customElements.get('t-table')) {
    customElements.define('t-table', DataTable);
}
```

```html
<t-table table:aria-label="Products"></t-table>
```

`fields`, `items`, and `sort` are JavaScript properties, not HTML attributes. The component renders into light DOM and requires application CSS. Registration alone does not install a stylesheet. See **Styling** below.

## Properties

| Property | Attribute | Default / behavior |
| --- | --- | --- |
| `fields` | Property only | `[]`; array of field configurations or `TableColumn` elements. Defines the headers and the order of cells in each row. |
| `items` | Property only | `[]`; array of data objects or `TableRow` elements. Defines the rendered rows. |
| `sort` | Property only | `[]`; current sort criteria in priority order. It is display state only; the consumer sorts `items` and updates `sort`. |

Assignments to `fields` and `items` must be arrays; other values throw `TypeError`. Assign a new array when updating data so Lit schedules a render. Mutating an existing array or item in place does not by itself request an update.

An item is read as a record keyed by field `key`. Each field needs a `key` and a header `label`:

```js
const table = document.querySelector('t-table');
table.fields = [
    { key: 'name', label: 'Product' },
    { key: 'price', label: 'Price', thClass: 'numeric', tdClass: 'numeric' },
];
table.items = [
    { name: 'Notebook', price: 80 },
    { name: 'Pencil', price: 25 },
];
```

`thClass`, `thStyle`, `tdClass`, and `tdStyle` are applied to the corresponding header and data cells. Styles are passed through as inline style strings.

If initial markup contains one or more default-slot `table-column` children, they replace `fields` on the first update. Likewise, default-slot `table-row` children replace `items`. A slot only replaces its corresponding property when at least one matching part is present; for example, markup with columns only leaves assigned `items` intact. Avoid mixing markup and property sources for the same data when precedence matters.

## Columns, rows, and cells in markup

The package exports `TableColumn`, `TableRow`, and `TableCell` part classes, but when using their markup tags, register them too unless the application entry point already does so:

```js
import { DataTable, TableCell, TableColumn, TableRow } from 'custom-ui';

for (const [name, constructor] of [
    ['t-table', DataTable],
    ['table-column', TableColumn],
    ['table-row', TableRow],
    ['table-cell', TableCell],
]) {
    if (!customElements.get(name)) customElements.define(name, constructor);
}
```

```html
<t-table table:aria-label="Employees">
    <table-column key="name" label="Name"></table-column>
    <table-column key="years" sortable><strong>Experience</strong></table-column>
    <table-row>
        <table-cell>Ada</table-cell>
        <table-cell value="5"><strong>5 years</strong></table-cell>
    </table-row>
</t-table>
```

- `table-column` reads its `key`, `label`, `sortable`, `sort-key`, `th-class`, `th-style`, `td-class`, and `td-style` attributes. See **Header rendering** for label and child-content precedence.
- `table-cell` reads `key` and `value`. If `value` is omitted, trimmed text content is used. Its child nodes are kept as rich cell content and moved into the rendered cell.
- A cell without a `key` uses the field at the same position when the row is converted. Fields must therefore be assigned before rows when supplying `TableRow` objects through properties. For slotted markup, columns are applied before rows.
- A cell with no matching key is omitted from the generated data record. Extra cells without corresponding fields do not render.
- Slotted columns and rows are consumed during the first update, not observed as a live template. Later changes to those original part elements do not update the component's field or item data.

If a `fields` array contains any `TableColumn`, those elements are converted to `TableField` instances; plain field objects in that same array are retained. If an `items` array contains any `TableRow`, those rows are converted to item objects and ordinary item objects are retained. Arrays containing no corresponding part elements are stored as provided.

## Header rendering

For a `table-column`, the `label` attribute takes precedence over its children, even when the attribute is empty. The attribute value is rendered as plain text, not parsed as HTML. Without the attribute, the original child nodes are moved into the header and the column's trimmed `textContent` becomes `field.label`, which is also used in the sort button's accessible name:

```html
<table-column key="name"><strong>Name</strong></table-column>
<table-column key="age" label="Age"><strong>Ignored</strong></table-column>
<table-column key="empty" label=""><strong>Ignored</strong></table-column>
```

The same behavior works when assigning a `TableColumn` through `fields`:

```js
const column = document.createElement('table-column');
column.key = 'name';
const strong = document.createElement('strong');
strong.textContent = 'Name';
column.append(strong);
table.fields = [column];
```

Register `table-column` first, as shown above. Assigning `column.label` sets the attribute and therefore selects the plain-text behavior instead. Similarly, a plain field object's `label` is text; there is no built-in `headerRenderer` or automatic HTML parsing for label strings.

The moved nodes retain their identity and event listeners. They remain live, but `field.label` is captured when the column is assigned: changing a moved node's text later does not update the sort button's accessible name. Include meaningful text in a sortable column's content; an icon alone may leave the text label empty. A click inside a sortable header requests sorting unless propagation is stopped, so consider that behavior when adding interactive content.

Reassigning an array containing the same converted field objects preserves their header nodes, including when reordering. Copying a field into a new object (for example, `{ ...field }`) or passing it to another table does not carry those saved nodes. After updating a converted field's `label`, request a render (for example, by assigning a new `fields` array): a different label displays as text instead of the nodes. If the label is later restored to its captured value, the original nodes are used again.

The component moves existing nodes; it does not sanitize them. Applications must ensure that any untrusted content is handled safely before inserting it into the DOM.

## Cell rendering

By default, each cell renders `item[field.key]`. To customize it, set `cellRenderer` on the field. The renderer receives the field, row item, raw value, and zero-based row index:

```js
import { html } from 'lit';

table.fields = [
    { key: 'name', label: 'Name' },
    {
        key: 'actions',
        label: 'Actions',
        cellRenderer: ({ item, index }) => html`
            <button type="button" data-index=${index}>Open ${item.name}</button>
        `,
    },
];
```

The precedence for cell content is:

1. `field.cellRenderer({ field, item, value, index })`, when defined.
2. The child nodes saved from a `table-cell`, when that item came from a `TableRow`.
3. `item[field.key]`.

The renderer's result is used even if it is `null` or otherwise empty; the component does not fall back to slot content or the item value. A renderer can return Lit-compatible content such as a template, a DOM node, text, or `nothing`. If rendering interactive controls, use proper button/link semantics and attach handlers in the returned Lit template.

## Sorting

Mark a field sortable with `sortable: true` or provide a `sortKey`. When `sortable` is true and `sortKey` is not set, the field `key` is used. A custom `sortKey` lets the event report a consumer-defined sort identifier that differs from the data field:

```js
table.fields = [
    { key: 'surname', label: 'Surname', sortable: true },
    { key: 'department', label: 'Department', sortable: true },
    { key: 'experience', label: 'Experience', sortable: true },
];

const sourceItems = [
    { surname: 'Yilmaz', department: 'Engineering', experience: 5 },
    { surname: 'Demir', department: 'Design', experience: 8 },
    { surname: 'Aydin', department: 'Engineering', experience: 2 },
];
table.items = sourceItems;

const collator = new Intl.Collator('en', { numeric: true });

table.addEventListener('sort-click', event => {
    const { column, sort, originalEvent } = event.detail;
    const existing = sort.find(entry => entry.column === column);
    const direction = !existing ? 'asc' : existing.direction === 'asc' ? 'desc' : null;
    const criterion = { column, direction };
    let nextSort;

    if (originalEvent.shiftKey) {
        if (existing) {
            nextSort = direction
                ? sort.map(entry => (entry.column === column ? criterion : entry))
                : sort.filter(entry => entry.column !== column);
        } else {
            nextSort = [...sort, criterion];
        }
    } else {
        nextSort = direction ? [criterion] : [];
    }

    table.items = [...sourceItems].sort((a, b) => {
        for (const entry of nextSort) {
            const factor = entry.direction === 'asc' ? 1 : -1;
            const comparison = collator.compare(String(a[entry.column]), String(b[entry.column]));
            if (comparison) return factor * comparison;
        }
        return 0;
    });
    table.sort = nextSort;
});
```

This example implements multi-column sorting in the consumer; the component does not provide this interaction or sorting algorithm. A normal click makes the clicked column the only criterion; if that column was already descending, it clears sorting. Shift-click adds a new column at the end (lowest priority), toggles an existing criterion from ascending to descending, or removes it when clicked again while descending. The sort order in `nextSort` is the priority order.

The comparator checks criteria in that order and returns on the first non-equal value, so later columns break ties from earlier columns. It starts from `sourceItems` on each interaction so repeated clicks do not sort an already-sorted result as the new source. Adapt the value comparison for the application's data types, locale, null handling, or custom `sortKey` mappings. In particular, if a field's `sortKey` is not an item property, map `entry.column` to the corresponding value before comparing.

Clicking a sortable header only dispatches `sort-click`; it does not change `sort` or reorder `items`. The consumer must assign both the newly sorted `items` and the matching `sort` criteria for the displayed state to stay in sync.

`sort` must be an array of `{ column: string, direction: 'asc' | 'desc' }` entries. The `column` must be a non-empty string. Invalid assigned sort state causes the Lit update to throw an error. The array order defines sort priority. The component displays the matching direction, priority, and accessible labels; it does not validate that sort columns correspond to existing fields.

The `sort-click` event bubbles, is composed and cancelable. Its `detail` contains:

| Detail property | Meaning |
| --- | --- |
| `column` | The clicked field's `sortKey`, or its `key` when no custom sort key exists. |
| `field` | The clicked field configuration. |
| `sort` | A shallow copy of the current criteria and entries, in priority order. Updating this snapshot does not update the component's `sort`. |
| `originalEvent` | The originating click event. |
| `synthetic` | `false` for this user click. |

One `sort-click` is dispatched for a header activation, including activation of its nested sort button. Canceling the custom event does not veto or replace any sorting behavior; there is no internal sorting behavior to veto.

For accessibility, only the primary criterion receives `aria-sort`. When multiple fields use the same sort key, only the first matching sortable field gets that attribute. Sort buttons use the component's locale messages for their accessible names.

## Table attributes

Attributes prefixed with `table:` are forwarded to the inner native `<table>`, with the prefix removed:

```html
<t-table table:aria-label="Product inventory" table:class="compact"></t-table>
```

These are string attributes; they do not affect the custom-element host. Unprefixed attributes remain on the host and are not automatically copied to the native table. Scoped attributes are applied on each render, and attributes removed from the host are removed from the inner table.

## Updates and events

Lit updates are asynchronous. After assigning `fields`, `items`, or `sort`, await `table.updateComplete` before reading the updated rendered DOM. The first render consumes default-slot parts and renders the table; the inherited `first-render` event fires during the first update and is not a guarantee that later application work has finished.

The component does not emit a data-change event when properties are assigned. Listen for `sort-click` to react to sort controls; handle application-level item updates in the consumer.

## Styling

The component has no Shadow DOM and does not inject CSS. Page styles affect its markup. The repository's table stylesheet can be included in a source/workspace setup:

```js
import 'custom-ui/src/styles/table.css';
```

If that path is not available in the installed package, provide application CSS. The repository stylesheet targets `<t-table>` and includes horizontal overflow, basic table spacing, sort-button styling, and the `numeric` class. Customize or replace those rules as needed. If registering the class under a different tag, adjust selectors that target `t-table`.

The inner table is a native `<table>` with `<thead>`, `<tbody>`, `<tr>`, `<th>`, and `<td>` elements. Set an accessible name on it using `table:aria-label` or another appropriate `table:`-scoped attribute. The component does not add captions, row headers, pagination controls, or selection controls.

## Localization

The accessible sort-button labels use the component locale messages. The component derives its locale from its own or nearest ancestor's `lang` attribute, otherwise the active global locale; it updates on `locale-change` events. The library exports `setLocale`, `configure`, and `registerLocale` for locale configuration.

## Troubleshooting

- **The table is empty:** verify `fields` and `items` were assigned as properties, not string attributes, and wait for `updateComplete`.
- **Markup did not display alongside assigned data:** default-slot columns replace assigned `fields`, and default-slot rows replace assigned `items` on the first update.
- **Markup cells show no data:** check cell keys; keyless cells need a field at the same position when the row is converted. When creating `TableRow` values in JavaScript, set `fields` before `items`.
- **Header markup is missing:** remove the column's `label` attribute to render its child nodes, and keep the converted field object when reassigning or reordering `fields`.
- **Sorting does not change row order:** listen for `sort-click`, sort the application's data, and assign the resulting items and current sort state.
- **Styles have no effect:** CSS is not injected or encapsulated. Include compatible styles for the registered custom-element tag.
