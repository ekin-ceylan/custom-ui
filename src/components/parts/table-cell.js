/**
 * Declares a data table cell in markup or code. Its child nodes are moved into the rendered cell.
 * Properties reflect to attributes, so markup and code produce the same element.
 */
export default class TableCell extends HTMLElement {
    /** @returns {string} Uses the column at the same position when empty. */
    get key() {
        return this.getAttribute('key') ?? '';
    }
    /** @param {string | null | undefined} value */
    set key(value) {
        if (value == null) this.removeAttribute('key');
        else this.setAttribute('key', String(value));
    }

    /** @returns {string} Falls back to the element's text when the `value` attribute is missing. */
    get value() {
        return this.getAttribute('value') ?? this.textContent.trim();
    }
    /** @param {string | null | undefined} value */
    set value(value) {
        if (value == null) this.removeAttribute('value');
        else this.setAttribute('value', String(value));
    }
}
