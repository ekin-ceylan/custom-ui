/**
 * Declares an autocomplete suggestion in markup or code. Autocomplete reads it once when it is assigned
 * (as slot content or through `options`); later changes are not reflected.
 * Properties reflect to attributes, so markup and code produce the same element.
 */
export default class SuggestionOption extends HTMLElement {
    /** @returns {string} Falls back to the element's text when the `suggestion-text` attribute is missing or empty. */
    get suggestionText() {
        return this.getAttribute('suggestion-text') || this.textContent;
    }

    /** @param {string | null | undefined} value */
    set suggestionText(value) {
        if (value == null) this.removeAttribute('suggestion-text');
        else this.setAttribute('suggestion-text', String(value));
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
