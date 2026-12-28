import WarningField from '../models/WarningField.js';
import ListboxItem from '../models/ListboxItem.js';
import type { nothing } from 'lit';

/** A generic type that represents any class constructor. */
export type Constructor<T> = new (...args: any[]) => T;

export declare class SlotCollector {
    /**
     * Renders the content collected for a slot, or the fallback when the slot was not provided.
     * A slot provided empty on purpose (an empty `<template>`) renders nothing.
     * Use it in `render()` where a `<slot>` would be placed. A slot's nodes can be rendered in one place at a time.
     * Returns the collected nodes or the fallback; `nothing` is used when the fallback is omitted or undefined.
     * @param name Slot name (`slot="..."` attribute of the children). Defaults to `'default'`.
     * @param fallback Any Lit renderable shown when the slot was not provided. Defaults to `nothing`.
     * @protected
     */
    protected renderSlot<T = typeof nothing>(name?: string, fallback?: T): (HTMLElement | Text)[] | T | typeof nothing;

    /**
     * Returns the nodes collected for a slot, e.g. to consume them as data instead of rendering them.
     * Available before the first render (from `willUpdate` on).
     * @param name Slot name. Defaults to `'default'`.
     * @protected
     */
    protected slotted(name?: string): (HTMLElement | Text)[];

    /**
     * Whether a slot was provided, including a slot provided empty on purpose (an empty `<template>`).
     * @param name Slot name. Defaults to `'default'`.
     * @protected
     */
    protected hasSlotted(name?: string): boolean;
}

export interface PropValidator {
    /**
     * Stable component identifier for logs/errors (minify-safe).
     * Falls back to `constructor.name` when not connected/upgraded.
     */
    get componentName(): string;

    /**
     * Gets the list of required field names.
     * Subclasses should override this to specify fields that must be set.
     * Throws an error if any required field is empty when validation runs.
     */
    get requiredFields(): string[];

    /**
     * Gets the list of warning field configurations.
     * Subclasses should override this to specify fields that trigger warnings.
     * A warning is logged if all fields in a configuration are empty or false.
     */
    get warningFields(): WarningField[];
}

export interface Listbox {
    /** Options currently displayed in the listbox. */
    options: ListboxItem[];
    /** Index of the active option, or -1 when no option is active. */
    activeIndex: number;
    /** Whether the listbox is positioned above its anchor. */
    directionUp: boolean;
    /** Current open state of the listbox. */
    open: boolean;
    /** Gets Listbox element's stable ID. */
    get listId(): string;
    /** Gets the listbox element within the component's render root. */
    get listboxElement(): HTMLElement | null;

    /** Opens the listbox, locks page scrolling, and positions it against its anchor. */
    openList(): void;
    /** Closes the listbox, unlocks page scrolling, and resets the active index. */
    closeList(): void;
    /** Positions the listbox against its anchor within the viewport. */
    setListPosition(): void;
    /** Scrolls the active item into view, falling back to the first option. */
    scrollToActive(instant?: boolean): void;
    /**
     * Handles the click event on a listbox option.
     * @abstract
     */
    onOptionClick(optionId: number | string): void;
    /**
     * Handles the hover event on a listbox option.
     * @abstract
     */
    onOptionHover(optionId: number | string): void;
    /** Calls the method to request the listbox to close. */
    onRequestClose(): void;

    /**
     * Renders the indicator icon for the control, typically a chevron or arrow, indicating that the control can be expanded or collapsed.
     * This method can be overridden in subclasses to provide a custom indicator.
     */
    renderIndicator(): import('lit').TemplateResult | typeof nothing;

    /** Renders the content of the listbox. */
    renderListContent(): import('lit').TemplateResult | typeof nothing;

    /** Renders the listbox and its items. */
    renderListBox(): import('lit').TemplateResult | typeof nothing;
}

export declare class MaskPlaceholder {
    /**
     * Renders the entered-value prefix and unmatched mask suffix.
     * Override to customize the underlay content while retaining its wrapper.
     * @example
     * renderMaskPlaceholderContent(currentValue, remainingPlaceholder) {
     *   return html`<pre>+${this.countryCode}</pre>
     *     ${super.renderMaskPlaceholderContent(currentValue, remainingPlaceholder)}`;
     * }
     * @param currentValue The portion of the value already entered.
     * @param remainingPlaceholder The mask suffix after the entered value.
     * @protected
     */
    protected renderMaskPlaceholderContent(currentValue: string, remainingPlaceholder: string): import('lit').TemplateResult | typeof nothing;

    /**
     * Renders the mask as an aria-hidden underlay. Call from a component render
     * method; it is not added to the render output automatically. Nullish inputs
     * become empty strings, and the component's placeholder property is not read.
     * @example
     * renderContainerContent() {
     *   const content = super.renderContainerContent();
     *   return html`${content}${this.renderMaskPlaceholder(this.value, this.placeholder)}`;
     * }
     * @param value The current input value.
     * @param placeholder The mask pattern.
     * @protected
     */
    protected renderMaskPlaceholder(value: string, placeholder: string): import('lit').TemplateResult | typeof nothing;
}
