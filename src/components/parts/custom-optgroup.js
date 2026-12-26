/**
 * Declares a select option group in markup or code. Its `custom-option` (or `option`) children are the group options.
 * Select components read it once when it is assigned (as slot content or through `options`); later changes are not reflected.
 * Properties reflect to attributes, so markup and code produce the same element.
 */
export default class CustomOptgroup extends HTMLElement {
    /** @returns {string} */
    get label() {
        return this.getAttribute('label') ?? '';
    }

    /** @param {string | null | undefined} value */
    set label(value) {
        if (value == null) this.removeAttribute('label');
        else this.setAttribute('label', String(value));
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
