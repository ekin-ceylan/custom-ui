import { nodeToString } from '../modules/utilities.js';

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
 * Slot collector mixin that provides functionality to collect and manage slotted content in a web component. It collects child nodes, validates them, and binds them to their respective slots in the component's template.
 * - Collects child nodes right before the first render and binds them to slots defined in the template like `<slot name="...">`. Binding is complete when `updateComplete` resolves.
 * - If the document is still being parsed (e.g. the library is loaded with a classic script in `<head>`), the first render waits for `DOMContentLoaded` so children parsed after the host are collected too; they stay hidden meanwhile.
 * - Provides a `validateNode` method that can be overridden to filter out nodes that should not be included in the slots.
 * - After binding slots, it calls `afterSlotsBinded()` which can be used for any post-processing.
 * - **Constraint:** Can only be applied to classes extending `LitElement` (ensures LitElement APIs like `updateComplete` / `requestUpdate` exist).
 *
 * @template {Constructor<LitElement>} TBase
 * @param {TBase} Base - The base class to extend
 * @category mixins
 * @returns {Constructor<SlotCollector> & TBase}
 */
export default function SlotCollectorMixin(Base) {
    const Mixed = class SlotCollector extends Base {
        /** @type {(HTMLElement|Text)[]} */
        #slotNodes = [];
        #isBound = false;
        #isCollected = false;

        /** @type {Set<Node>} */
        #collectedNodes = new Set();

        /** @type {Set<Element>} */
        #hiddenByCollector = new Set();

        constructor(...args) {
            super(...args);
            SLOT_HOST_TAGS.add(this.localName);
        }

        get textContent() {
            if (this.#isBound || this.#slotNodes.length === 0) {
                return super.textContent;
            }

            return this.#slotNodes.map(node => node.textContent ?? '').join('');
        }

        set textContent(value) {
            super.textContent = value;
        }

        get innerHTML() {
            if (this.#isBound || this.#slotNodes.length === 0) {
                return super.innerHTML;
            }

            const container = document.createElement('div');

            for (const node of this.#slotNodes) {
                const clone = node.cloneNode(true);

                if (clone instanceof Element && this.#hiddenByCollector.has(/** @type {Element} */ (node))) {
                    clone.removeAttribute(HIDDEN_ATTR);
                }

                container.appendChild(clone);
            }

            return container.innerHTML;
        }

        set innerHTML(value) {
            super.innerHTML = value;
        }

        /**
         * Runs the first update only after the host's children are complete: collects them, renders, then binds slots.
         * While the document is still being parsed, children of an already-defined host arrive after it is connected,
         * so the first update waits for DOMContentLoaded. Later updates run as usual.
         * @override @protected
         */
        scheduleUpdate() {
            if (this.#isCollected) {
                return super.scheduleUpdate();
            }

            if (this.ownerDocument.readyState === 'loading') {
                return this.#collectAfterParsing();
            }

            return this.#collectRenderAndBind();
        }

        /**
         * Binds the collected nodes to their respective slot elements.
         * Removes placeholder slots and replaces them with the collected nodes. If a slot has no collected nodes, it will render its fallback content.
         * @param {(HTMLElement|Text)[]} collectedNodes - Collected nodes to bind to slots.
         * @protected
         */
        bindSlots(collectedNodes = []) {
            /** @type {Map<string, (Element|Text)[]>} */
            const bySlot = new Map();

            // validate nodes and group by slot name
            for (const node of collectedNodes) {
                const isElement = node instanceof Element;
                let nodeSlotName = 'default';

                if (isElement) {
                    if (this.#setIfProps(node)) continue;

                    nodeSlotName = node.getAttribute(SLOT_ATTR) || 'default';
                    node.removeAttribute(SLOT_ATTR);
                }

                // bu ikli if yer değiştirmeli mi?
                if (node instanceof HTMLTemplateElement) {
                    const nodes = this.#validateAndGetTemplateContent(node, nodeSlotName);
                    this.#pushToMapArray(bySlot, nodeSlotName, ...nodes);
                    continue;
                }

                if (!this.validateNode(node, nodeSlotName)) {
                    continue;
                }

                this.#pushToMapArray(bySlot, nodeSlotName, node);
            }

            const slotElements = Array.from(this.querySelectorAll(getOwnSlotSelector()));

            // Replace placeholder slots with collected nodes
            for (const slotEl of slotElements) {
                const slotName = slotEl.getAttribute('name') || 'default';
                const nodes = bySlot.get(slotName);

                if (nodes?.length) {
                    const fragment = document.createDocumentFragment();
                    fragment.append(...nodes);
                    slotEl.replaceWith(fragment);
                    bySlot.delete(slotName); // Aynı isimli ikinci bir <slot> varsa (nadir) sil
                } else {
                    slotEl.replaceWith(...slotEl.childNodes); // Fallback içerik
                }
            }
        }

        /**
         * Validates nodes for slot binding.
         * @param {HTMLElement|Text} node
         * @param {String} slotName
         * @returns {Boolean}
         * @protected
         */
        validateNode(node, slotName) {
            return true;
        }

        /**
         * Called after slots have been bound.
         * @protected
         */
        afterSlotsBinded(hasProjectedContent) {
            // Hook for child classes.
        }

        /**
         *
         * @param {HTMLTemplateElement | HTMLElement} node
         * @returns {boolean}
         */
        #setIfProps(node) {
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
         * @param {Map<string, (Element|Text)[]>} map
         * @param {string} key
         * @param {...(Element|Text)} value
         */
        #pushToMapArray(map, key, ...value) {
            if (!map.has(key)) map.set(key, []);
            map.get(key).push(...value);
        }

        /**
         * Validates the content of a template element and returns an array of valid nodes for slot binding.
         * @param {HTMLTemplateElement} template - The template element to validate.
         * @param {string} slotName - The name of the slot for which the template content is being validated.
         * @returns {(HTMLElement|Text)[]}
         */
        #validateAndGetTemplateContent(template, slotName) {
            const childNodes = template.content?.childNodes;
            /** @type {(HTMLElement|Text)[]} */
            const nodes = [];

            for (const node of childNodes) {
                if (this.#validateTemplateNode(node, slotName)) {
                    nodes.push(/** @type {HTMLElement|Text} */ (node));
                }
            }

            return nodes;
        }

        /**
         * Validates a single node from a template's content for slot binding.
         * @param {ChildNode} node - The node to validate.
         * @param {string} slotName - The name of the slot for which the node is being validated.
         * @returns {boolean}
         */
        #validateTemplateNode(node, slotName) {
            if (node.nodeType != Node.TEXT_NODE && node.nodeType != Node.ELEMENT_NODE) {
                return false;
            }

            return this.validateNode(/** @type {HTMLElement|Text} */ (node), slotName);
        }

        /**
         * Collects children (synchronously, so parent/child update order stays intact), renders and binds slots.
         */
        #collectRenderAndBind() {
            this.#collectChildren();
            this.#slotNodes = this.#slotNodes.filter(node => node.nodeType === Node.ELEMENT_NODE || node.textContent.trim());
            this.#isCollected = true;

            const result = super.scheduleUpdate();

            if (result && typeof result.then === 'function') {
                return result.then(() => this.#bind());
            }

            this.#bind();
        }

        /** Keeps children arriving during parsing hidden, then collects once the document is parsed. */
        async #collectAfterParsing() {
            const doc = this.ownerDocument;
            const observer = new MutationObserver(() => this.#collectChildren());
            observer.observe(this, { childList: true });
            this.#collectChildren();

            await new Promise(resolve => doc.addEventListener('DOMContentLoaded', resolve, { once: true }));
            observer.disconnect();

            return this.#collectRenderAndBind();
        }

        /**
         * Collects not-yet-collected children in document order.
         * Text nodes are detached right away; elements stay in place but hidden, so parent components can still read them until binding.
         * Comment nodes are left untouched so markers of a parent Lit template are not disturbed.
         */
        #collectChildren() {
            for (const node of Array.from(this.childNodes)) {
                if (this.#collectedNodes.has(node)) continue;

                if (node.nodeType === Node.TEXT_NODE) {
                    node.remove();
                } else if (node instanceof Element) {
                    if (!node.hasAttribute(HIDDEN_ATTR)) {
                        node.setAttribute(HIDDEN_ATTR, '');
                        this.#hiddenByCollector.add(node);
                    }
                } else {
                    continue;
                }

                this.#collectedNodes.add(node);
                this.#slotNodes.push(/** @type {HTMLElement|Text} */ (node));
            }
        }

        #bind() {
            for (const node of this.#slotNodes) {
                if (node instanceof Element) node.remove();
            }

            this.#hiddenByCollector.forEach(node => node.removeAttribute(HIDDEN_ATTR));
            this.#hiddenByCollector.clear();
            this.#collectedNodes.clear();

            this.bindSlots(this.#slotNodes);
            this.#isBound = true;
            this.afterSlotsBinded(this.#slotNodes.length > 0);
        }
    };

    return /** @type {Constructor<SlotCollector> & TBase} */ (/** @type {unknown} */ (Mixed));
}

const SLOT_TAG_NAME = 'slot';
const SLOT_ATTR = 'slot';
const PROP_ATTR = 'prop';
const HIDDEN_ATTR = 'hidden';

/**
 * Tag names of every SlotCollector host instantiated so far.
 * Used to exclude <slot> placeholders that belong to nested slot hosts.
 * @type {Set<string>}
 */
const SLOT_HOST_TAGS = new Set();

/**
 * Builds a selector that matches only the host's own <slot> placeholders,
 * skipping slots rendered inside nested slot hosts or not-yet-defined custom elements.
 * `:scope` limits the ancestor check to descendants of the host.
 * @returns {string}
 */
function getOwnSlotSelector() {
    const foreignHosts = [...Array.from(SLOT_HOST_TAGS, tag => CSS.escape(tag)), ':not(:defined)'].join(', ');
    return `:scope ${SLOT_TAG_NAME}:not(:scope :is(${foreignHosts}) ${SLOT_TAG_NAME})`;
}

// template testleri
// new testleri
// DOM üzerinde başlama testleri
// validateNode override testleri
// lit component ile entegrasyon testleri
// dinamik slot testleri
