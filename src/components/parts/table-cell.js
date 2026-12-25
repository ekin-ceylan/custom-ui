/**
 * Declares a data table cell in markup. Its child nodes are moved into the rendered cell.
 */
export default class TableCell extends HTMLElement {
    /** @returns {string} Uses the column at the same position when empty. */
    get key() {
        return this.getAttribute('key') ?? '';
    }

    /** @returns {string} Falls back to the element's text when the `value` attribute is missing. */
    get value() {
        return this.getAttribute('value') ?? this.textContent.trim();
    }
}
