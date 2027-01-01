import { html, nothing } from 'lit';
import { triangle } from '../../modules/icons.js';
import { spread } from '../../modules/spread.js';
import LightComponentBase from '../../base/light-component-base.js';
import TableField from '../../models/TableField.js';
import TableColumn from '../parts/table-column.js';
import TableRow from '../parts/table-row.js';
import TableCell from '../parts/table-cell.js';

/** @typedef {import('../../models/TableField.js').TableFieldConfig} TableFieldConfig */
/** @typedef {{column: string, direction: 'asc' | 'desc'}} TableSort */

/**
 * A data table without built-in pagination or sorting.
 *
 * Set `fields` to column configurations and `items` to row objects. A field's `key` selects the corresponding item value, and `cellRenderer({ field, item, value, index })`
 * can customize its cell content. Use `thClass`, `thStyle`, `tdClass`, and `tdStyle` to customize the column's header and cells.
 *
 * Set `sortable` or `sortKey` on a field to make its header request sorting. The `sort` array displays the active criteria in priority order, but the consumer must
 * handle `sort-click`, sort `items`, and update `sort`. Each event's `detail` contains `column` (the sort key), `field`, `sort` (a copy of the current criteria), and
 * `originalEvent` (the click event).
 *
 * `fields` also accepts `table-column` elements, and `items` accepts `table-row` elements. These are converted when assigned. Direct child columns and rows are
 * read on the first update and replace their respective properties when present. A `table-cell` without a key uses the field at the same position; assign fields
 * before rows when setting the properties separately. Cell child nodes and column child nodes without a `label` attribute are moved into the rendered table.
 * A field's `cellRenderer`, when provided, takes precedence over cell child nodes. Arrays without elements to convert are retained by reference.
 *
 * Attributes prefixed with `table:` are forwarded to the inner table on render; for example, `table:aria-label="People"` sets its accessible label.
 *
 * @fires sort-click - Requests sorting; the consumer controls the resulting sort state.
 * @example
 * table.fields = [
 *     { key: 'name', label: 'Name', sortable: true },
 *     { key: 'age', label: 'Age', tdClass: 'numeric' },
 * ];
 * table.items = [{ name: 'Ada', age: 37 }];
 * table.addEventListener('sort-click', event => {
 *     console.log(event.detail.column, event.detail.sort);
 * });
 * @extends {LightComponentBase}
 */
export default class DataTable extends LightComponentBase {
    // #region STATICS, FIELDS, GETTERS

    static get properties() {
        return {
            sort: { attribute: false },
        };
    }

    /** @type {WeakMap<object, Map<string, ChildNode[]>>} */
    #slotCellContents = new WeakMap();
    /** @type {WeakMap<TableFieldConfig, {label: string, nodes: ChildNode[]}>} */
    #columnContents = new WeakMap();
    /** @type {TableFieldConfig[]} */
    #fields = [];
    /** @type {Record<string, unknown>[]} */
    #items = [];

    /** @returns {TableFieldConfig[]} Column configurations in display order. */
    get fields() {
        return this.#fields;
    }

    /** @param {Array<TableFieldConfig | TableColumn>} value */
    set fields(value) {
        if (!Array.isArray(value)) throw new TypeError('fields must be an array');

        const oldValue = this.#fields;
        this.#fields = value.some(field => field instanceof TableColumn)
            ? value.map(field => {
                  if (!(field instanceof TableColumn)) return field;
                  const parsed = new TableField(field);

                  if (!field.hasAttribute('label')) {
                      this.#columnContents.set(parsed, { label: parsed.label, nodes: Array.from(field.childNodes) });
                  }

                  return parsed;
              })
            : value;
        this.requestUpdate('fields', oldValue);
    }

    /** @returns {Record<string, unknown>[]} Row objects in display order. */
    get items() {
        return this.#items;
    }

    /** @param {Array<Record<string, unknown> | TableRow>} value */
    set items(value) {
        if (!Array.isArray(value)) throw new TypeError('items must be an array');

        const oldValue = this.#items;
        this.#items = value.some(item => item instanceof TableRow)
            ? value.map(item => (item instanceof TableRow ? this.#parseRow(item) : item))
            : /** @type {Record<string, unknown>[]} */ (value);
        this.requestUpdate('items', oldValue);
    }

    // #endregion STATICS, FIELDS, GETTERS

    // #region LIFECYCLE HOOKS

    constructor() {
        super();

        /** @type {TableSort[]} Active sort criteria in priority order; does not sort items. */
        this.sort = [];
    }

    /** @override @param {Map<string, any>} changedProperties */
    willUpdate(changedProperties) {
        if (!this.hasUpdated && this.hasSlotted()) {
            this.#applySlottedContent(this.slotted());
        }

        super.willUpdate(changedProperties);

        const invalidSort = this.sort.some(entry => !entry || typeof entry.column !== 'string' || !entry.column || !['asc', 'desc'].includes(entry.direction));

        if (changedProperties.has('sort') && (!Array.isArray(this.sort) || invalidSort)) {
            throw new Error(`${this.componentName}: 'sort' must be an array of { column: string, direction: 'asc' | 'desc' }.`);
        }
    }

    // #endregion LIFECYCLE HOOKS

    // #region PUBLIC API

    /**
     * Dispatches a sort request with the current sort criteria.
     * @param {string} sortKey
     * @param {TableFieldConfig} field
     * @param {MouseEvent} event
     */
    requestSort(sortKey, field, event) {
        this.dispatchCustomEvent('sort-click', event, { column: sortKey, field, sort: this.sort.map(entry => ({ ...entry })) });
    }

    // #endregion PUBLIC API

    // #region PRIVATE METHODS

    /**
     * Replaces `fields` and `items` with default-slot `table-column` and `table-row` children.
     * Fields are applied first so cells without a `key` can use the column at the same position.
     * @param {Node[]} nodes
     */
    #applySlottedContent(nodes) {
        const columns = nodes.filter(node => node instanceof TableColumn);
        const rows = nodes.filter(node => node instanceof TableRow);

        if (columns.length) this.fields = columns;
        if (rows.length) this.items = rows;
    }

    /**
     * Converts a markup row to an item and keeps its cell contents for rendering.
     * @param {TableRow} row
     * @returns {Record<string, unknown>}
     */
    #parseRow(row) {
        /** @type {Record<string, unknown>} */
        const item = {};
        /** @type {Map<string, ChildNode[]>} */
        const contents = new Map();
        const cells = Array.from(row.children).filter(cell => cell instanceof TableCell);

        cells.forEach((cell, index) => {
            const key = cell.key || this.fields[index]?.key;
            if (!key) return;

            item[key] = cell.value;
            contents.set(key, Array.from(cell.childNodes));
        });

        this.#slotCellContents.set(item, contents);
        return item;
    }

    // #endregion PRIVATE METHODS

    // #region RENDER HOOKS

    /**
     * Renders a column header, including its sort control when applicable.
     * @param {TableFieldConfig} field - Column configuration.
     * @param {number} fieldIndex - Column index.
     * @protected
     * @category rendering
     * @returns {import('lit').TemplateResult | typeof nothing}
     */
    renderHeadCell(field, fieldIndex) {
        const style = field.thStyle ?? nothing;
        const className = field.thClass ?? nothing;
        const sortable = Boolean(field.sortable || field.sortKey);
        const sortKey = field.sortKey || field.key;
        const columnContent = this.#columnContents.get(field);
        const labelContent = columnContent?.label === field.label ? columnContent.nodes : field.label;

        if (!sortable) return html`<th style=${style} class=${className}>${labelContent}</th>`;

        const sortIcons = html`${triangle()} ${triangle()}`;
        const sortIndex = this.sort.findIndex(entry => entry.column === sortKey);
        const sortEntry = this.sort[sortIndex];
        const sortDirection = sortEntry?.direction ?? nothing;
        const firstMatchingIndex = this.fields.findIndex(candidate => (candidate.sortable || candidate.sortKey) && (candidate.sortKey || candidate.key) === sortKey);
        /** @type {string | typeof nothing} */
        let ariaSort = nothing;

        if (sortIndex === 0 && fieldIndex === firstMatchingIndex) {
            ariaSort = sortEntry.direction === 'asc' ? 'ascending' : 'descending';
        }

        const ariaLabel = this.localeMessages.sortColumnAriaLabel(field.label);
        const sortLabel = sortEntry ? this.localeMessages.sortColumnStateAriaLabel(sortEntry.direction, sortIndex + 1) : '';

        return html`<th style=${style} class=${className} data-sort=${sortDirection} aria-sort=${ariaSort} @click=${event => this.requestSort(sortKey, field, event)}>
            ${labelContent} <button type="button" aria-label=${sortLabel ? `${ariaLabel}. ${sortLabel}` : ariaLabel}>${sortIcons}</button>
            ${sortEntry && this.sort.length > 1 ? html`<span data-sort-priority aria-hidden="true">${sortIndex + 1}</span>` : nothing}
        </th>`;
    }

    /**
     * Renders a cell for a field and row.
     * @param {TableFieldConfig} field - Column configuration.
     * @param {Record<string, unknown>} item - Row data.
     * @param {number} index - Row index.
     * @protected
     * @category rendering
     * @returns {import('lit').TemplateResult | typeof nothing}
     */
    renderCell(field, item, index) {
        const value = item[field.key];
        const style = field.tdStyle ?? nothing;
        const className = field.tdClass ?? nothing;
        const slotContent = this.#slotCellContents.get(item)?.get(field.key);
        let content = value;

        if (field.cellRenderer !== undefined) {
            content = field.cellRenderer({ field, item, value, index });
        } else if (slotContent) {
            content = slotContent;
        }

        return html`<td style=${style} class=${className}>${content}</td>`;
    }

    /**
     * Renders a row of cells for an item.
     * @param {Record<string, unknown>} item - Row data.
     * @param {number} index - Row index.
     * @protected
     * @category rendering
     * @returns {import('lit').TemplateResult | typeof nothing}
     */
    renderBodyRow(item, index) {
        return html`
            <tr>
                ${this.fields.map(field => this.renderCell(field, item, index))}
            </tr>
        `;
    }

    /**
     * Renders the table footer; empty by default.
     * @protected
     * @category rendering
     * @returns {import('lit').TemplateResult | typeof nothing}
     */
    renderFoot() {
        return nothing;
    }

    /**
     * Renders the table with its header, body, and optional footer.
     * @override
     * @protected
     * @category rendering
     * @returns {import('lit').TemplateResult}
     */
    render() {
        return html`
            <table ${spread(this.getScopedAttrs('table'))}>
                <thead>
                    <tr>
                        ${this.fields.map(this.renderHeadCell.bind(this))}
                    </tr>
                </thead>
                <tbody>
                    ${this.items.map(this.renderBodyRow.bind(this))}
                </tbody>
                ${this.renderFoot()}
            </table>
        `;
    }

    // #endregion RENDER HOOKS
}
