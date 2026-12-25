/**
 * Declares a data table column in markup. It is read once on the table's first render.
 */
export default class TableColumn extends HTMLElement {
    /** @returns {string} */
    get key() {
        return this.getAttribute('key') ?? '';
    }

    /** @returns {string} Falls back to the element's text when the `label` attribute is missing. */
    get label() {
        return this.getAttribute('label') ?? this.textContent.trim();
    }

    /** @returns {boolean} */
    get sortable() {
        return this.hasAttribute('sortable');
    }

    /** @returns {string} */
    get sortKey() {
        return this.getAttribute('sort-key') ?? '';
    }

    /** @returns {string | undefined} */
    get thClass() {
        return this.getAttribute('th-class') ?? undefined;
    }

    /** @returns {string | undefined} */
    get thStyle() {
        return this.getAttribute('th-style') ?? undefined;
    }

    /** @returns {string | undefined} */
    get tdClass() {
        return this.getAttribute('td-class') ?? undefined;
    }

    /** @returns {string | undefined} */
    get tdStyle() {
        return this.getAttribute('td-style') ?? undefined;
    }
}
