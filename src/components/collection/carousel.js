import { html } from 'lit';
import LightComponentBase from '../../base/light-component-base.js';

const DRAG_THRESHOLD = 6;
const EDGE_RESISTANCE = 0.3;
const NATIVE_DRAG_CONTROLS = 'select, textarea, input:not([type="radio"], [type="checkbox"], [type="button"], [type="submit"], [type="reset"]), [draggable="true"]';

/**
 * Responsive carousel. Each direct child element is projected as a card.
 * The library supplies no CSS. For sliding, style the viewport to clip overflow and the track as a
 * horizontal flex container with appropriately sized cards; apply `transform: translateX(var(--carousel-offset, 0px))`
 * to the track. Sliding positions are calculated only when the track has `display: flex`.
 * Add `touch-action: pan-y pinch-zoom` to the draggable viewport and optional transitions to the track.
 * `page-change` reports changes to the active page or page count as `{ page, pageCount }`.
 */
export default class Carousel extends LightComponentBase {
    /** @type {HTMLElement | null} */
    #viewport = null;
    /** @type {HTMLElement | null} */
    #track = null;
    /** @type {Element[]} Element children collected from the default slot, rendered into the track. */
    #slottedCards = [];
    /** @type {Element[]} */
    #cards = [];
    #positions = [0];
    #page = 0;
    #direction = 1;
    /** @type {{id: number, x: number, y: number, origin: number | null, listeners: AbortController} | null} */
    #drag = null;

    #resizeObserver = new ResizeObserver(() => this.#measure());
    #mutationObserver = new MutationObserver(records => {
        if (records.some(({ target }) => target === this.#track || target.parentNode === this.#track)) this.#measure();
    });

    /** @returns {number} Active page, starting at 1. */
    get currentPage() {
        return this.#page + 1;
    }

    /** @param {number} page An integer clamped to the measured page range. */
    set currentPage(page) {
        if (!Number.isInteger(page)) throw new TypeError('Carousel currentPage must be an integer.');
        this.#clearDrag();
        this.#goTo(page - 1);
    }

    /** @returns {number} Number of reachable pages, or 1 when no sliding is needed. */
    get pageCount() {
        return this.#positions.length;
    }

    connectedCallback() {
        super.connectedCallback();
        if (this.#track) this.#observeLayout();
    }

    disconnectedCallback() {
        super.disconnectedCallback();
        this.#resizeObserver.disconnect();
        this.#mutationObserver.disconnect();
        window.removeEventListener('resize', this.#onResize);
        this.#clearDrag();
        this.#paint(this.#positions[this.#page]);
    }

    /** @override @param {Map<string, any>} changedProperties */
    willUpdate(changedProperties) {
        // Slot content is collected before the first render; only element children become cards.
        if (!this.hasUpdated) {
            this.#slottedCards = this.slotted().filter(node => node instanceof Element);
        }

        super.willUpdate(changedProperties);
    }

    /** @override @param {Map<string, any>} changedProperties */
    firstUpdated(changedProperties) {
        super.firstUpdated(changedProperties);

        const viewport = this.querySelector(':scope > [data-role="viewport"]');
        const track = viewport?.firstElementChild;
        if (!(viewport instanceof HTMLElement) || !(track instanceof HTMLElement)) throw new Error('Carousel viewport and track were not rendered.');

        this.#viewport = viewport;
        this.#track = track;
        if (this.isConnected) this.#observeLayout();
    }

    #observeLayout() {
        this.#resizeObserver.observe(this.#viewport);
        this.#mutationObserver.observe(this.#track, { childList: true, attributes: true, attributeFilter: ['hidden'], subtree: true });
        window.addEventListener('resize', this.#onResize);
        this.#measure();
    }

    #onResize = () => this.#measure();

    #measure = () => {
        const track = this.#track;
        const viewport = this.#viewport;
        const style = getComputedStyle(track);
        const direction = style.direction === 'rtl' ? -1 : 1;
        const positions = [0];
        const width = viewport.getBoundingClientRect().width;
        const cards = [];

        if (style.display === 'flex' && width > 0) {
            const bounds = [];

            for (const card of track.children) {
                const rect = card.getBoundingClientRect();
                if (rect.width === 0) continue;
                cards.push(card);
                bounds.push(rect);
            }

            if (bounds.length > 1) {
                const start = direction === 1 ? bounds[0].left : -bounds[0].right;
                const last = bounds.at(-1);
                const limit = (direction === 1 ? last.right : -last.left) - start - width;
                if (limit > 0.5) {
                    // Clamp the last stop so the final card ends flush with the viewport.
                    for (const card of bounds.slice(1)) {
                        const offset = (direction === 1 ? card.left : -card.right) - start;
                        positions.push(Math.min(offset, limit));
                        if (offset >= limit) break;
                    }
                }
            }
        }

        this.#cards = cards;
        const countChanged = positions.length !== this.#positions.length;
        if (!countChanged && direction === this.#direction && positions.every((position, index) => Math.abs(position - this.#positions[index]) < 0.01)) {
            return;
        }

        this.#clearDrag();
        this.#positions = positions;
        this.#direction = direction;
        viewport.toggleAttribute('data-draggable', positions.length > 1);
        this.#goTo(this.#page, { animate: false, countChanged });
    };

    /**
     * @param {number} page Zero-based position index.
     * @param {{animate?: boolean, countChanged?: boolean, originalEvent?: Event | null}} [options]
     */
    #goTo(page, { animate = true, countChanged = false, originalEvent = null } = {}) {
        const next = Math.min(Math.max(page, 0), this.#positions.length - 1);
        this.#paint(this.#positions[next], animate);
        if (next === this.#page && !countChanged) return;

        this.#page = next;
        this.dispatchCustomEvent('page-change', originalEvent, { page: this.currentPage, pageCount: this.pageCount });
    }

    /** @param {number} offset */
    #paint(offset, animate = false) {
        this.#track?.toggleAttribute('data-animated', animate);
        this.#track?.style.setProperty('--carousel-offset', `${-offset * this.#direction}px`);
    }

    /** @param {PointerEvent} event */
    #onPointerDown(event) {
        const target = event.target;
        if (
            this.#drag ||
            this.#positions.length < 2 ||
            !event.isPrimary ||
            event.button !== 0 ||
            !(target instanceof Element) ||
            target.closest(this.localName) !== this ||
            target.closest(NATIVE_DRAG_CONTROLS) ||
            (target instanceof HTMLElement && target.isContentEditable)
        ) {
            return;
        }

        const listeners = new AbortController();
        this.#drag = { id: event.pointerId, x: event.clientX, y: event.clientY, origin: null, listeners };
        const { signal } = listeners;
        window.addEventListener('pointermove', this.#onPointerMove, { signal });
        window.addEventListener('pointerup', this.#onPointerUp, { signal });
        window.addEventListener('pointercancel', this.#onPointerCancel, { signal });
        window.addEventListener('blur', this.#onBlur, { signal });
    }

    /** @param {PointerEvent} event */
    #onPointerMove = event => {
        const drag = this.#drag;
        if (drag?.id !== event.pointerId) return;

        const dx = event.clientX - drag.x;

        if (drag.origin === null) {
            const dy = event.clientY - drag.y;
            if (Math.max(Math.abs(dx), Math.abs(dy)) < DRAG_THRESHOLD) return;

            if (Math.abs(dy) >= Math.abs(dx)) {
                this.#clearDrag();
                return;
            }

            const transform = getComputedStyle(this.#track).transform;
            drag.origin = transform === 'none' ? 0 : -new DOMMatrixReadOnly(transform).m41 * this.#direction;
            this.#viewport.setPointerCapture(drag.id);
            this.#viewport.toggleAttribute('data-dragging', true);
        }

        event.preventDefault();
        const offset = drag.origin - dx * this.#direction;
        const limit = this.#positions.at(-1);
        const clamped = Math.min(Math.max(offset, 0), limit);
        this.#paint(clamped + (offset - clamped) * EDGE_RESISTANCE);
    };

    /** @param {PointerEvent} event */
    #onPointerUp = event => {
        const drag = this.#drag;
        if (drag?.id !== event.pointerId) return;

        // Let the browser release capture after pointerup so a drag cannot click a card control.
        this.#clearDrag(false);
        if (drag.origin === null) return;

        const delta = (drag.x - event.clientX) * this.#direction;
        const offset = drag.origin + delta;
        const nextPage = this.#positions.findIndex(position => position >= offset);

        if (nextPage < 1) {
            this.#goTo(nextPage === 0 ? 0 : this.#positions.length - 1, { originalEvent: event });
            return;
        }

        const previous = this.#positions[nextPage - 1];
        const fraction = (offset - previous) / (this.#positions[nextPage] - previous);
        const threshold = delta > 0 ? 0.25 : 0.75;
        const targetPage = fraction >= threshold ? nextPage : nextPage - 1;
        this.#goTo(targetPage, { originalEvent: event });
    };

    /** @param {PointerEvent} event */
    #onPointerCancel = event => {
        if (this.#drag?.id === event.pointerId) this.#resetDrag();
    };

    /** @param {PointerEvent} event */
    #onLostPointerCapture(event) {
        if (event.target === this.#viewport) this.#onPointerCancel(event);
    }

    /** @param {DragEvent} event */
    #onDragStart(event) {
        if (this.#drag) event.preventDefault();
    }

    #onBlur = () => this.#resetDrag();

    #resetDrag = () => {
        const wasDragging = this.#drag?.origin != null;
        this.#clearDrag();
        if (wasDragging) this.#goTo(this.#page);
    };

    #clearDrag(releaseCapture = true) {
        const drag = this.#drag;
        if (!drag) return;

        this.#drag = null;
        drag.listeners.abort();
        delete this.#viewport.dataset.dragging;
        if (releaseCapture && this.#viewport.hasPointerCapture(drag.id)) this.#viewport.releasePointerCapture(drag.id);
    }

    /** @param {FocusEvent} event */
    #onFocusIn(event) {
        if (this.#drag || this.#positions.length < 2 || !(event.target instanceof Element)) return;

        const target = event.target;
        const viewport = this.#viewport.getBoundingClientRect();
        const rect = target.getBoundingClientRect();
        if (rect.left >= viewport.left && rect.right <= viewport.right) return;

        const cardIndex = this.#cards.findIndex(card => card.contains(target));
        if (cardIndex >= 0) this.#goTo(cardIndex, { animate: false, originalEvent: event });
    }

    render() {
        return html`
            <div
                data-role="viewport"
                @pointerdown=${this.#onPointerDown}
                @lostpointercapture=${this.#onLostPointerCapture}
                @dragstart=${this.#onDragStart}
                @focusin=${this.#onFocusIn}
            >
                <div data-role="track">${this.#slottedCards}</div>
            </div>
        `;
    }
}
