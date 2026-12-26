import { html, nothing } from 'lit';
import StandardControlBase from '../base/standard-control-base.js';
import { isEmpty, nodeToString } from '../modules/utilities.js';

/**
 * Base class for text area components. Provides common functionality for multi-line text input components.
 * - Extends `StandardControlBase`
 * - Handles properties like `maxlength`, `minlength`, `rows`, `cols`, and `wrap`.
 * - Provides methods for validation, rendering adornments, counters, and descriptions.
 * @abstract Not intended to be used directly in component definitions (for example, with customElements.define). Extend this class to create concrete components.
 * @category base
 * @extends {StandardControlBase}
 */
export default class TextAreaBase extends StandardControlBase {
    // #region STATICS, FIELDS, GETTERS

    static get properties() {
        return {
            ...super.properties,
            showCounter: { type: Boolean, reflect: true, attribute: 'show-counter' },
            description: { type: Object, attribute: false },
            maxlength: { type: Number },
            minlength: { type: Number },
            // rows: { type: Number, reflect: true },
            // cols: { type: Number, reflect: true },
            // wrap: { type: String, reflect: true },
        };
    }

    #slotContent = '';
    #cachedInput = undefined;

    get resetValue() {
        return this.getAttribute('value') || this.#slotContent || '';
    }

    /**
     * Returns the reference to the native input element within the component. Caches the reference after the first query for performance optimization.
     * @returns {HTMLTextAreaElement | null}
     */
    get inputElement() {
        if (this.#cachedInput === undefined) {
            this.#cachedInput = this.renderRoot?.querySelector('textarea');
        }

        return this.#cachedInput;
    }

    /**
     * The value length and, when set, maxlength in the format "count/limit".
     * Without maxlength, only the value length is returned.
     * @returns {string}
     */
    get counterText() {
        const valueLength = this.value?.length ?? 0;

        return this.maxlength == null ? `${valueLength}` : `${valueLength}/${this.maxlength}`;
    }

    get descriptionId() {
        return `${this.componentName}-description-${this.uniqueId}`;
    }

    /**
     * Returns the validation message for the minlength constraint.
     * @returns {string}
     */
    get minLengthValidationMessage() {
        return this.localeMessages.minlength(this.label, this.minlength);
    }

    /**
     * Returns the validation message for the maxlength constraint.
     * @returns {string}
     */
    get maxLengthValidationMessage() {
        return this.localeMessages.maxlength(this.label, this.maxlength);
    }

    // #endregion STATICS, FIELDS, GETTERS

    constructor() {
        super();

        /** @type {boolean} Whether the character counter is shown */
        this.showCounter = false;
        /** @type {string | HTMLElement | Text | undefined} The description text or HTML element for the textarea */
        this.description = undefined;
        /** @type {number | undefined} The maximum length of the input value */
        this.maxlength = undefined;
        /** @type {number | undefined} The minimum length of the input value */
        this.minlength = undefined;
    }

    // #region INTERNAL HOOKS

    /** @override @param {Map<string, any>} changedProperties */
    willUpdate(changedProperties) {
        // Slot content is collected before the first render; default-slot children become the initial value.
        if (!this.hasUpdated && this.hasSlotted()) {
            this.#slotContent = this.slotted().map(nodeToString).join('');

            if (!isEmpty(this.#slotContent)) {
                this.value = this.#slotContent;
            }
        }

        super.willUpdate(changedProperties);
    }

    /** @override @protected */
    setupFirstInteraction() {
        // programatik atama etkiler mi native ile dene
        this.inputElement?.addEventListener('input', _e => this.dispatchCustomEvent('first-interaction'), { once: true });
    }

    /** @override */
    validate(value) {
        if (this.required && !value) return this.requiredValidationMessage;
        if (value?.length > 0 && value?.length < this.minlength) return this.minLengthValidationMessage;
        if (value?.length > this.maxlength) return this.maxLengthValidationMessage;

        return '';
    }

    // #endregion INTERNAL HOOKS

    // #region PRIVATE METHODS

    // #endregion PRIVATE METHODS

    // #region RENDER HOOKS

    /**
     * Renders the counter element for the textarea.
     * It can be overridden by subclasses to provide custom counter rendering logic.
     * @protected
     * @category rendering
     * @return {import('lit').TemplateResult | typeof nothing}
     */
    renderCounter() {
        if (!this.showCounter) return nothing;
        return html`<span data-role="counter" aria-live="polite" title=${this.localeMessages.counterTitle}>${this.counterText}</span>`;
    }

    /**
     * Renders the description element for the textarea.
     * It can be overridden by subclasses to provide custom description rendering logic.
     * @protected
     * @category rendering
     * @return {import('lit').TemplateResult | typeof nothing}
     */
    renderDescription() {
        if (!this.description) return nothing;
        return html`<div data-role="description" id=${this.descriptionId}>${this.description}</div>`;
    }

    // #endregion RENDER HOOKS
}
