/**
 * Declares a select option in markup or code. Select components read it once when it is assigned
 * (as slot content or through `options`); later changes are not reflected.
 * Properties reflect to attributes, so markup and code produce the same element.
 */
export default class CustomOption extends HTMLElement {
    /** @returns {string} */
    get value() {
        return this.getAttribute('value') ?? '';
    }
    /** @param {string | null | undefined} value */
    set value(value) {
        if (value == null) this.removeAttribute('value');
        else this.setAttribute('value', String(value));
    }

    /** @returns {string} */
    get label() {
        return this.getAttribute('label') ?? '';
    }
    /** @param {string | null | undefined} value */
    set label(value) {
        if (value == null) this.removeAttribute('label');
        else this.setAttribute('label', String(value));
    }

    /** @returns {string} The trimmed text content. */
    get text() {
        return this.textContent.trim();
    }
    /** @param {string | null | undefined} value */
    set text(value) {
        this.textContent = value ?? '';
    }

    /** @returns {boolean} */
    get selected() {
        return this.hasAttribute('selected');
    }
    /** @param {boolean} value */
    set selected(value) {
        this.toggleAttribute('selected', Boolean(value));
    }

    /** @returns {boolean} */
    get disabled() {
        return this.hasAttribute('disabled');
    }
    /** @param {boolean} value */
    set disabled(value) {
        this.toggleAttribute('disabled', Boolean(value));
    }
}
