import { html, nothing } from 'lit';
import { triangle } from '../../modules/icons.js';
import { spread } from '../../modules/spread.js';
import LightComponentBase from '../../base/light-component-base.js';

/** @typedef {import('../../models/TableField.js').TableFieldConfig} TableField */
/** @typedef {{column: string, direction: 'asc' | 'desc'}} TableSort */

/**
 * Paginationsız veri tablosu bileşeni.
 * Sıralama durumunu öncelik sırasındaki `sort` dizisi üzerinden gösterir;
 * verinin sıralanması ve durumun güncellenmesi tüketiciye aittir.
 * `table:` önekli attribute'lar render sırasında içteki table elemanına aktarılır.
 * `field.cellRenderer({ field, item, value, index })` hücre içeriğini özelleştirir.
 */
export default class DataTable extends LightComponentBase {
    static get properties() {
        return {
            fields: { attribute: false },
            items: { attribute: false },
            sort: { attribute: false },
        };
    }

    constructor() {
        super();

        /** @type {TableField[]} */
        this.fields = [];
        /** @type {Record<string, unknown>[]} */
        this.items = [];
        /** @type {TableSort[]} Active sort criteria in priority order. */
        this.sort = [];
    }

    // TODO: PROP VALIDATOR EKLE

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
     * @param {TableField} field
     * @param {Record<string, unknown>} item
     * @param {number} index
     */
    renderCell(field, item, index) {
        const value = item[field.key];
        const style = field.tdStyle ?? nothing;
        const className = field.tdClass ?? nothing;
        const content = field.cellRenderer === undefined ? value : field.cellRenderer({ field, item, value, index });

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
     * @param {TableField} field
     * @param {MouseEvent} event
     */
    requestSort(sortKey, field, event) {
        this.dispatchCustomEvent('sort-click', event, { column: sortKey, field, sort: this.sort.map(entry => ({ ...entry })) });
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
