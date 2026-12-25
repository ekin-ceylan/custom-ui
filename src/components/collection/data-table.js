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
 * Paginationsız veri tablosu bileşeni.
 * Sıralama durumunu öncelik sırasındaki `sort` dizisi üzerinden gösterir;
 * verinin sıralanması ve durumun güncellenmesi tüketiciye aittir.
 * `table:` önekli attribute'lar render sırasında içteki table elemanına aktarılır.
 * `field.cellRenderer({ field, item, value, index })` hücre içeriğini özelleştirir.
 * İlk render'da `table-column` ve `table-row`/`table-cell` içerikleri, ilgili property boşsa
 * `fields` ve `items` değerlerine dönüştürülür. Hücre içerikleri render edilen hücreye taşınır.
 */
export default class DataTable extends LightComponentBase {
    /** @type {TableColumn[]} */
    #slotColumns = [];
    /** @type {TableRow[]} */
    #slotRows = [];
    /** @type {WeakMap<object, Map<string, ChildNode[]>>} */
    #slotCellContents = new WeakMap();

    static get properties() {
        return {
            fields: { attribute: false },
            items: { attribute: false },
            sort: { attribute: false },
        };
    }

    constructor() {
        super();

        /** @type {TableFieldConfig[]} */
        this.fields = [];
        /** @type {Record<string, unknown>[]} */
        this.items = [];
        /** @type {TableSort[]} Active sort criteria in priority order. */
        this.sort = [];
    }

    // TODO: PROP VALIDATOR EKLE

    /** @override @protected */
    validateNode(node, slotName) {
        if (slotName != 'default') return true;

        if (node instanceof TableColumn) this.#slotColumns.push(node);
        else if (node instanceof TableRow) this.#slotRows.push(node);

        return false;
    }

    /** @inheritdoc */
    afterSlotsBinded() {
        if (this.#slotColumns.length && !this.fields.length) {
            this.fields = this.#slotColumns.map(column => new TableField(column));
        }

        if (this.#slotRows.length && !this.items.length) {
            this.items = this.#slotRows.map(row => this.#parseRow(row));
        }

        this.#slotColumns = [];
        this.#slotRows = [];
    }

    /** @override @param {Map<string, any>} changedProperties */
    willUpdate(changedProperties) {
        super.willUpdate(changedProperties);
        if (
            changedProperties.has('sort') &&
            (!Array.isArray(this.sort) || this.sort.some(entry => !entry || typeof entry.column !== 'string' || !entry.column || !['asc', 'desc'].includes(entry.direction)))
        ) {
            throw new Error(`${this.componentName}: 'sort' must be an array of { column: string, direction: 'asc' | 'desc' }.`);
        }
    }

    renderHeadCell(field, fieldIndex) {
        const style = field.thStyle ?? nothing;
        const className = field.thClass ?? nothing;
        const sortable = Boolean(field.sortable || field.sortKey);
        const sortKey = field.sortKey || field.key;

        if (!sortable) return html`<th style=${style} class=${className}>${field.label}</th>`;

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
            ${field.label} <button type="button" aria-label=${sortLabel ? `${ariaLabel}. ${sortLabel}` : ariaLabel}>${sortIcons}</button>
            ${sortEntry && this.sort.length > 1 ? html`<span data-sort-priority aria-hidden="true">${sortIndex + 1}</span>` : nothing}
        </th>`;
    }

    /**
     * @param {TableFieldConfig} field
     * @param {Record<string, unknown>} item
     * @param {number} index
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
     * @param {Record<string, unknown>} item
     * @param {number} index
     */
    renderBodyRow(item, index) {
        return html`
            <tr>
                ${this.fields.map(field => this.renderCell(field, item, index))}
            </tr>
        `;
    }

    renderFoot() {
        return nothing;
    }

    /**
     * Dispatches a sort request with the current sort criteria.
     * @param {string} sortKey
     * @param {TableFieldConfig} field
     * @param {MouseEvent} event
     */
    requestSort(sortKey, field, event) {
        this.dispatchCustomEvent('sort-click', event, { column: sortKey, field, sort: this.sort.map(entry => ({ ...entry })) });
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
}
