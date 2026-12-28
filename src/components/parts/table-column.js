/**
 * Declares a data table column in markup or code. It is read once when assigned to the table (as slot content or through `fields`).
 * When `label` is absent, its child nodes are moved into the rendered header.
 * Properties reflect to attributes, so markup and code produce the same element.
 */
export default class TableColumn extends HTMLElement {
    /** @returns {string} */
    get key() {
        return this.getAttribute('key') ?? '';
    }
    /** @param {string | null | undefined} value */
    set key(value) {
        if (value == null) this.removeAttribute('key');
        else this.setAttribute('key', String(value));
    }

    /** @returns {string} Falls back to the element's text when the `label` attribute is missing. */
    get label() {
        return this.getAttribute('label') ?? this.textContent.trim();
    }
    /** @param {string | null | undefined} value */
    set label(value) {
        if (value == null) this.removeAttribute('label');
        else this.setAttribute('label', String(value));
    }

    /** @returns {boolean} */
    get sortable() {
        return this.hasAttribute('sortable');
    }
    /** @param {boolean} value */
    set sortable(value) {
        this.toggleAttribute('sortable', Boolean(value));
    }

    /** @returns {string} */
    get sortKey() {
        return this.getAttribute('sort-key') ?? '';
    }
    /** @param {string | null | undefined} value */
    set sortKey(value) {
        if (value == null) this.removeAttribute('sort-key');
        else this.setAttribute('sort-key', String(value));
    }

    /** @returns {string | undefined} */
    get thClass() {
        return this.getAttribute('th-class') ?? undefined;
    }
    /** @param {string | null | undefined} value */
    set thClass(value) {
        if (value == null) this.removeAttribute('th-class');
        else this.setAttribute('th-class', String(value));
    }

    /** @returns {string | undefined} */
    get thStyle() {
        return this.getAttribute('th-style') ?? undefined;
    }
    /** @param {string | null | undefined} value */
    set thStyle(value) {
        if (value == null) this.removeAttribute('th-style');
        else this.setAttribute('th-style', String(value));
    }

    /** @returns {string | undefined} */
    get tdClass() {
        return this.getAttribute('td-class') ?? undefined;
    }
    /** @param {string | null | undefined} value */
    set tdClass(value) {
        if (value == null) this.removeAttribute('td-class');
        else this.setAttribute('td-class', String(value));
    }

    /** @returns {string | undefined} */
    get tdStyle() {
        return this.getAttribute('td-style') ?? undefined;
    }
    /** @param {string | null | undefined} value */
    set tdStyle(value) {
        if (value == null) this.removeAttribute('td-style');
        else this.setAttribute('td-style', String(value));
    }
}
