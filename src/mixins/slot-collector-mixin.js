import { nothing } from 'lit';
import { nodeToString } from '../modules/utilities.js';
import { LIBRARY_NAME } from '../modules/constants.js';

/**
 * @typedef {import('lit').LitElement} LitElement
 */

/**
 * @template T
 * @typedef {import('./types').Constructor<T>} Constructor
 */

/**
 * @typedef {import('./types').SlotCollector} SlotCollector
 */

/**
 * Slot collector mixin that lets Lit render slotted content instead of replacing `<slot>` placeholders.
 * - Collects the host's children right before the first render. If the document is still being parsed
 *   (e.g. the library is loaded with a classic script in `<head>`), the first render waits for `DOMContentLoaded`
 *   so children parsed after the host are collected too. Children are not modified meanwhile (native `innerHTML` /
 *   `textContent` stay accurate); when custom states are supported, the host carries the `collecting`
 *   state until its first render. Applications may use `:state(collecting)` to hide it.
 * - Classifies collected nodes by their `slot` attribute (default: `'default'`), expands `<template>` content as is
 *   (an empty `<template>` provides a slot with no content, which suppresses the fallback)
 *   and assigns `prop="..."` nodes to properties. The result is kept on the host, so it is available before the first render.
 * - Templates render a slot with `${this.renderSlot(name, fallback)}`; Lit owns the inserted nodes, so bindings next to it,
 *   conditional slots and re-renders work. Components that consume slot content as data read it with `slotted(name)`.
 * - **Constraint:** Can only be applied to classes extending `LitElement`.
 *
 * @example
 * render() {
 *     return html`<div class="body">${this.prefix}${this.renderSlot('default', 'Empty')}</div>
 *         ${this.hasSlotted('footer') ? html`<footer>${this.renderSlot('footer')}</footer>` : nothing}`;
 * }
 *
 * @template {Constructor<LitElement>} TBase
 * @param {TBase} Base - The base class to extend
 * @category mixins
 * @returns {Constructor<SlotCollector> & TBase}
 */
export default function SlotCollectorMixin(Base) {
    const Mixed = class SlotCollector extends Base {
        /** @type {Map<string, (HTMLElement|Text)[]>} */
        #slots = new Map();

        /** Children collected so far, in document order, waiting to be classified. @type {(HTMLElement|Text)[]} */
        #pendingNodes = [];

        /** @type {Set<Node>} */
        #pendingSet = new Set();

        #isCollected = false;

        /** Watches the host's direct children after the first render to report changes made from outside. @type {MutationObserver | null} */
        #externalChangeObserver = null;

        #hasReportedExternalChange = false;

        /** Custom states of the host; `null` when the browser does not support them. @type {CustomStateSet | null} */
        #states = null;

        constructor(...args) {
            super(...args);
            // Set in the constructor so the host is never `:defined` without the state (no flash between the two CSS rules).
            try {
                this.#states = this.attachInternals().states;
                this.#states.add(COLLECTING_STATE);
            } catch {
                this.#states = null;
            }
        }

        /**
         * Renders the content collected for a slot, or the fallback when the slot was not provided.
         * A slot provided empty on purpose (an empty `<template>`) renders nothing.
         * Use it in `render()` where a `<slot>` would be placed. A slot's nodes can be rendered in one place at a time.
         * Returns the collected nodes or the fallback; `nothing` is used when the fallback is omitted or undefined.
         * @template [T=typeof nothing]
         * @param {string} [name='default'] - Slot name (`slot="..."` attribute of the children).
         * @param {T | typeof nothing} [fallback] - Any Lit renderable shown when the slot was not provided. Defaults to `nothing`.
         * @returns {(HTMLElement|Text)[] | T | typeof nothing}
         * @protected
         */
        renderSlot(name = DEFAULT_SLOT, fallback = nothing) {
            const nodes = this.#slots.get(name);
            return nodes ?? fallback;
        }

        /**
         * Returns the nodes collected for a slot, e.g. to consume them as data instead of rendering them.
         * Available before the first render (from `willUpdate` on).
         * @param {string} [name='default'] - Slot name.
         * @returns {(HTMLElement|Text)[]}
         * @protected
         */
        slotted(name = DEFAULT_SLOT) {
            return [...(this.#slots.get(name) ?? [])];
        }

        /**
         * Whether a slot was provided, including a slot provided empty on purpose (an empty `<template>`).
         * @param {string} [name='default'] - Slot name.
         * @returns {boolean}
         * @protected
         */
        hasSlotted(name = DEFAULT_SLOT) {
            return this.#slots.has(name);
        }

        /**
         * Runs the first update only after the host's children are complete: collects and classifies them, then renders.
         * Later updates run as usual.
         * @override @protected
         */
        scheduleUpdate() {
            if (this.#isCollected) {
                return super.scheduleUpdate();
            }

            if (this.ownerDocument.readyState === 'loading') {
                return this.#collectAfterParsing();
            }

            return this.#collectAndUpdate();
        }

        /**
         * Separates the host's own render mutations from external ones: records queued before the update came from outside,
         * records produced by the update cycle (including subclass `updated` hooks) are discarded.
         * @override @protected
         */
        performUpdate() {
            this.#reportExternalChanges(this.#externalChangeObserver?.takeRecords() ?? []);
            super.performUpdate();

            if (this.hasUpdated) {
                this.#states?.delete(COLLECTING_STATE);
            }

            if (this.#externalChangeObserver) {
                this.#externalChangeObserver.takeRecords();
            } else if (this.hasUpdated) {
                this.#externalChangeObserver = new MutationObserver(records => this.#reportExternalChanges(records));
                this.#externalChangeObserver.observe(this, { childList: true });
            }
        }

        /**
         * Reports once when the host's direct children are changed from outside after slot collection (e.g. an unwrapped
         * dynamic binding of a parent Lit template). Such changes are not reflected in the slots and can break the host's rendered parts.
         * @param {MutationRecord[]} records
         */
        #reportExternalChanges(records) {
            if (this.#hasReportedExternalChange) return;

            const hasVisibleChange = records.some(record => [...record.addedNodes, ...record.removedNodes].some(isVisibleNode));
            if (!hasVisibleChange) return;

            this.#hasReportedExternalChange = true;
            console.error(
                `[${LIBRARY_NAME}] External slot change: <${this.localName}> content changed after slot collection and is not rendered. ` +
                    'Wrap dynamic content passed into slot hosts in an element.'
            );
        }

        /** Collects and classifies children synchronously (keeping parent/child update order intact), then renders. */
        #collectAndUpdate() {
            this.#collectChildren();
            this.#classify();
            this.#isCollected = true;

            return super.scheduleUpdate();
        }

        /** Collects children arriving during parsing (left in place, untouched), then classifies once the document is parsed. */
        async #collectAfterParsing() {
            const doc = this.ownerDocument;
            const observer = new MutationObserver(() => this.#collectChildren());
            observer.observe(this, { childList: true });
            this.#collectChildren();

            await new Promise(resolve => doc.addEventListener('DOMContentLoaded', resolve, { once: true }));
            observer.disconnect();

            return this.#collectAndUpdate();
        }

        /**
         * Records not-yet-collected element and text children in document order. The nodes are not modified or moved
         * until classification, so reading the host or an ancestor (`innerHTML`, `textContent`) returns the source content.
         * Comment nodes are left untouched.
         */
        #collectChildren() {
            for (const node of Array.from(this.childNodes)) {
                if (this.#pendingSet.has(node)) continue;
                if (node.nodeType !== Node.TEXT_NODE && !(node instanceof Element)) continue;

                this.#pendingSet.add(node);
                this.#pendingNodes.push(/** @type {HTMLElement|Text} */ (node));
            }
        }

        /**
         * Detaches collected nodes and groups them by slot name; `prop` nodes are assigned to properties.
         * Nodes removed from the host since they were recorded are skipped.
         */
        #classify() {
            for (const node of this.#pendingNodes) {
                if (node.parentNode !== this) continue;

                node.remove();

                if (node.nodeType === Node.TEXT_NODE) {
                    if (node.textContent.trim()) this.#addToSlot(DEFAULT_SLOT, node);
                    continue;
                }

                const element = /** @type {HTMLElement} */ (node);

                if (this.#assignProp(element)) continue;

                const slotName = element.getAttribute(SLOT_ATTR) || DEFAULT_SLOT;
                element.removeAttribute(SLOT_ATTR);

                if (element instanceof HTMLTemplateElement) {
                    this.#addToSlot(slotName, ...getTemplateNodes(element));
                } else {
                    this.#addToSlot(slotName, element);
                }
            }

            this.#pendingNodes = [];
            this.#pendingSet.clear();
        }

        /**
         * Assigns an element with a `prop` attribute to the matching property.
         * String properties receive serialized markup; others receive the element (or template content nodes).
         * @param {HTMLElement} node
         * @returns {boolean} Whether the node was a `prop` node (consumed even if the property does not exist).
         */
        #assignProp(node) {
            const propName = node.getAttribute(PROP_ATTR);
            if (propName === null) return false;

            node.removeAttribute(PROP_ATTR);
            node.removeAttribute(SLOT_ATTR);

            if (propName in this) {
                const componentClass = /** @type {typeof import('lit').LitElement} */ (this.constructor);
                const { type } = componentClass.getPropertyOptions(propName);
                const isTemplate = node instanceof HTMLTemplateElement;
                const nodes = isTemplate ? Array.from(node.content.childNodes) : [node];

                if (type === String) {
                    this[propName] = nodes.map(nodeToString).join('');
                } else {
                    this[propName] = isTemplate ? nodes : node;
                }
            }

            return true;
        }

        /**
         * @param {string} name
         * @param {...(HTMLElement|Text)} nodes
         */
        #addToSlot(name, ...nodes) {
            if (!this.#slots.has(name)) this.#slots.set(name, []);
            this.#slots.get(name).push(...nodes);
        }
    };

    return /** @type {Constructor<SlotCollector> & TBase} */ (/** @type {unknown} */ (Mixed));
}

/**
 * Whether a node is visible content (an element or non-whitespace text), as opposed to comments such as Lit markers.
 * @param {Node} node
 * @returns {boolean}
 */
function isVisibleNode(node) {
    return node.nodeType === Node.ELEMENT_NODE || (node.nodeType === Node.TEXT_NODE && node.textContent.trim() !== '');
}

/**
 * Returns the element and text nodes of a template's content (comments are dropped).
 * @param {HTMLTemplateElement} template
 * @returns {(HTMLElement|Text)[]}
 */
function getTemplateNodes(template) {
    return /** @type {(HTMLElement|Text)[]} */ (Array.from(template.content.childNodes).filter(node => node.nodeType === Node.ELEMENT_NODE || node.nodeType === Node.TEXT_NODE));
}

const DEFAULT_SLOT = 'default';
const SLOT_ATTR = 'slot';
const PROP_ATTR = 'prop';
const COLLECTING_STATE = 'collecting';
