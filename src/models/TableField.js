/**
 * @typedef {Partial<TableField> & Pick<TableField, 'key' | 'label'>} TableFieldConfig
 * @typedef {{ field: TableFieldConfig, item: Record<string, unknown>, value: unknown, index: number }} TableCellContext
 * @typedef {(context: TableCellContext) => unknown} TableCellRenderer
 */

/**
 * Describes a table column and its header and cell presentation.
 */
export default class TableField {
    /** @param {Partial<TableFieldConfig>} data */
    constructor(data = {}) {
        /** @type {string} */
        this.key = data.key ?? '';
        /** @type {string} */
        this.label = data.label ?? '';
        /** @type {string} */
        this.sortKey = data.sortKey ?? (data.sortable ? this.key : '');
        /** @type {string | undefined} */
        this.thStyle = data.thStyle;
        /** @type {string | undefined} */
        this.thClass = data.thClass;
        /** @type {string | undefined} */
        this.tdStyle = data.tdStyle;
        /** @type {string | undefined} */
        this.tdClass = data.tdClass;
        /** @type {TableCellRenderer | undefined} Renders cell content for this field. */
        this.cellRenderer = data.cellRenderer;
        /** @type {boolean} */
        this.sortable = Boolean(data.sortable || this.sortKey);
        if (this.sortable && !this.sortKey) this.sortKey = this.key;
    }
}
