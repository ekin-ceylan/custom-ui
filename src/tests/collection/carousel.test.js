import { cdp, page } from '@vitest/browser/context';
import Carousel from '../../components/collection/carousel.js';
import './carousel.test.css';

defineElement('typed-carousel', Carousel);

const viewportHeight = 600;

async function initCarousel(width, cardCount = 4) {
    await page.viewport(width, viewportHeight);

    const carousel = new Carousel();
    const cards = Array.from({ length: cardCount }, (_, index) => {
        const card = document.createElement('article');
        card.textContent = `Card ${index + 1}`;
        return card;
    });
    carousel.append(...cards);
    document.body.append(carousel);
    await carousel.updateComplete;

    const viewport = carousel.querySelector('[data-role="viewport"]');
    if (!viewport) throw new Error('Carousel viewport was not rendered.');

    return { carousel, cards, viewport };
}

/** @param {Element} card @param {Element} viewport @param {'left' | 'right'} edge */
function expectCardAtEdge(card, viewport, edge) {
    return expect.poll(() => card.getBoundingClientRect()[edge] - viewport.getBoundingClientRect()[edge]).toBeCloseTo(0, 1);
}

/** @param {Element} card @param {Element} viewport @param {'left' | 'right'} [edge] */
function edgeOffset(card, viewport, edge = 'left') {
    return card.getBoundingClientRect()[edge] - viewport.getBoundingClientRect()[edge];
}

/** @param {Element} element */
function centerOf(element) {
    const rect = element.getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

/**
 * Sends trusted mouse or touch input through the Chrome DevTools Protocol.
 * @param {'mouse' | 'touch'} type
 */
function createPointer(type) {
    const session = cdp();
    const frame = window.frameElement?.getBoundingClientRect() ?? { left: 0, top: 0 };
    let position = { x: 0, y: 0 };
    let buttons = 0;
    const at = (x, y) => {
        position = { x, y };
        return { x: x + frame.left, y: y + frame.top };
    };
    const mouse = (eventType, x, y) => session.send('Input.dispatchMouseEvent', { type: eventType, ...at(x, y), button: 'left', buttons, clickCount: 1 });
    const touch = (eventType, points) => session.send('Input.dispatchTouchEvent', { type: eventType, touchPoints: points });

    return {
        down: ({ x, y }) => {
            buttons = 1;
            return type === 'mouse' ? mouse('mousePressed', x, y) : touch('touchStart', [at(x, y)]);
        },
        moveTo: ({ x, y }) => (type === 'mouse' ? mouse('mouseMoved', x, y) : touch('touchMove', [at(x, y)])),
        up: () => {
            buttons = 0;
            return type === 'mouse' ? mouse('mouseReleased', position.x, position.y) : touch('touchEnd', []);
        },
        cancel: () => {
            buttons = 0;
            return touch('touchCancel', []);
        },
        /** Moves from the current position in small steps, like a real gesture. */
        async moveBy(dx, dy = 0, steps = 5) {
            const start = position;
            for (let step = 1; step <= steps; step++) {
                await this.moveTo({ x: start.x + (dx * step) / steps, y: start.y + (dy * step) / steps });
                // Touch gestures need frame-spaced moves to be recognized as scrolls by the browser.
                if (type === 'touch') await new Promise(resolve => setTimeout(resolve, 16));
            }
        },
    };
}

/** @param {Element} element @param {number} dx @param {'mouse' | 'touch'} [type] */
async function dragBy(element, dx, type = 'mouse') {
    const pointer = createPointer(type);
    await pointer.down(centerOf(element));
    await pointer.moveBy(dx);
    await pointer.up();
}

let originalViewport;

beforeEach(() => {
    originalViewport = { width: window.innerWidth, height: window.innerHeight };
});

afterEach(async () => {
    document.body.replaceChildren();
    await page.viewport(originalViewport.width, originalViewport.height);
});

describe('Carousel responsive layout', () => {
    it('LAYOUT-001 shows one full card and a preview of the next card on mobile', async () => {
        const { cards, viewport } = await initCarousel(767);
        const bounds = viewport.getBoundingClientRect();
        const [first, second, third] = cards.map(card => card.getBoundingClientRect());

        expect(first.left).toBeCloseTo(bounds.left, 1);
        expect(first.right).toBeLessThanOrEqual(bounds.right);
        expect(second.left).toBeGreaterThanOrEqual(first.right);
        expect(second.left).toBeLessThan(bounds.right);
        expect(second.right).toBeGreaterThan(bounds.right);
        expect(third.left).toBeGreaterThanOrEqual(bounds.right);
        expect(document.documentElement.scrollWidth).toBe(document.documentElement.clientWidth);
    });

    it('LAYOUT-002 shows two full cards and supports horizontal navigation on tablets', async () => {
        const { carousel, cards, viewport } = await initCarousel(991);
        const bounds = viewport.getBoundingClientRect();
        const [first, second, third] = cards.map(card => card.getBoundingClientRect());

        expect(first.left).toBeCloseTo(bounds.left, 1);
        expect(second.left).toBeGreaterThanOrEqual(first.right);
        expect(second.right).toBeLessThanOrEqual(bounds.right);
        expect(third.right).toBeGreaterThan(bounds.right);

        carousel.currentPage = 2;

        expect(carousel.currentPage).toBe(2);
        await expectCardAtEdge(cards[1], viewport, 'left');
    });

    it('LAYOUT-003 wraps cards into three columns with one reachable page on desktop', async () => {
        const { carousel, cards } = await initCarousel(992);
        const [first, second, third, fourth] = cards.map(card => card.getBoundingClientRect());

        expect([second.top, third.top]).toEqual([first.top, first.top]);
        expect(second.left).toBeGreaterThanOrEqual(first.right);
        expect(third.left).toBeGreaterThanOrEqual(second.right);
        expect(fourth.left).toBeCloseTo(first.left, 1);
        expect(fourth.top).toBeGreaterThanOrEqual(first.bottom);
        expect(carousel.pageCount).toBe(1);
    });

    it('LAYOUT-004 starts at the first card with one reachable page when all cards fit', async () => {
        const { carousel, cards, viewport } = await initCarousel(768, 2);
        const bounds = viewport.getBoundingClientRect();
        const [first, second] = cards.map(card => card.getBoundingClientRect());

        expect(first.left).toBeCloseTo(bounds.left, 1);
        expect(second.left).toBeGreaterThanOrEqual(first.right);
        expect(second.right).toBeLessThanOrEqual(bounds.right);
        expect(carousel.currentPage).toBe(1);
        expect(carousel.pageCount).toBe(1);
    });

    it('LAYOUT-005 publishes page state on resize and preserves or clamps the current position', async () => {
        const { carousel, cards, viewport } = await initCarousel(768);
        expect(carousel.pageCount).toBe(3);
        carousel.currentPage = 2;
        await expectCardAtEdge(cards[1], viewport, 'left');
        const onPageChange = vi.fn();
        carousel.addEventListener('page-change', onPageChange);

        await page.viewport(767, viewportHeight);

        await expect.poll(() => onPageChange.mock.lastCall?.[0].detail).toMatchObject({ page: 2, pageCount: 4 });
        expect(carousel.currentPage).toBe(2);
        await expectCardAtEdge(cards[1], viewport, 'left');

        carousel.currentPage = 4;
        await expectCardAtEdge(cards[3], viewport, 'right');
        onPageChange.mockClear();
        await page.viewport(768, viewportHeight);

        await expect.poll(() => onPageChange.mock.lastCall?.[0].detail).toMatchObject({ page: 3, pageCount: 3 });
        expect(carousel.currentPage).toBe(3);
        await expectCardAtEdge(cards[3], viewport, 'right');
    });
});

describe('Carousel page state', () => {
    it('PAGER-001 reports reachable positions instead of cards when multiple cards fit', async () => {
        const { carousel } = await initCarousel(768, 6);

        expect(carousel.pageCount).toBe(5);
    });

    it('PAGER-002 moves to an assigned page and dispatches a synthetic page-change', async () => {
        const { carousel, cards, viewport } = await initCarousel(768);
        const onPageChange = vi.fn();
        carousel.addEventListener('page-change', onPageChange);

        carousel.currentPage = 2;

        expect(onPageChange).toHaveBeenCalledOnce();
        expect(onPageChange.mock.lastCall[0].detail).toEqual({ page: 2, pageCount: 3, originalEvent: null, synthetic: true });
        expect(carousel.currentPage).toBe(2);
        await expectCardAtEdge(cards[1], viewport, 'left');
    });

    it('PAGER-003 advances by one card per page even when multiple cards fit', async () => {
        const { carousel, cards, viewport } = await initCarousel(768, 6);

        for (let pageNumber = 1; pageNumber < carousel.pageCount; pageNumber++) {
            carousel.currentPage = pageNumber;
            await expectCardAtEdge(cards[pageNumber - 1], viewport, 'left');
        }
    });

    it('PAGER-004 fully reveals the last card without trailing space on the last page', async () => {
        const { carousel, cards, viewport } = await initCarousel(768, 6);

        carousel.currentPage = carousel.pageCount;

        await expectCardAtEdge(cards.at(-1), viewport, 'right');
    });

    it('PAGER-005 clamps out-of-range pages and rejects non-integer pages', async () => {
        const { carousel, cards, viewport } = await initCarousel(768);

        carousel.currentPage = 99;
        expect(carousel.currentPage).toBe(3);
        await expectCardAtEdge(cards[3], viewport, 'right');

        carousel.currentPage = 0;
        expect(carousel.currentPage).toBe(1);
        await expectCardAtEdge(cards[0], viewport, 'left');

        expect(() => (carousel.currentPage = 1.5)).toThrow(TypeError);
        expect(() => (carousel.currentPage = /** @type {any} */ ('2'))).toThrow(TypeError);
        expect(carousel.currentPage).toBe(1);
    });

    it('PAGER-006 does not dispatch page-change when the current page is assigned again', async () => {
        const { carousel } = await initCarousel(768);
        const onPageChange = vi.fn();
        carousel.addEventListener('page-change', onPageChange);

        carousel.currentPage = 1;
        carousel.currentPage = 2;
        carousel.currentPage = 2;

        expect(onPageChange).toHaveBeenCalledOnce();
        expect(onPageChange.mock.lastCall[0].detail).toMatchObject({ page: 2 });
    });
});

describe('Carousel dragging and swiping', () => {
    it.each(['mouse', 'touch'])('DRAG-001 moves the cards with a horizontal %s drag', async type => {
        const { cards, viewport } = await initCarousel(768);
        const pointer = createPointer(type);

        await pointer.down(centerOf(viewport));
        await pointer.moveBy(-100);
        await expect.poll(() => edgeOffset(cards[0], viewport)).toBeCloseTo(-100, 1);

        await pointer.moveBy(40);
        await expect.poll(() => edgeOffset(cards[0], viewport)).toBeCloseTo(-60, 1);

        await pointer.up();
    });

    it('DRAG-002 scrolls the page with a vertical touch gesture without moving the carousel', async () => {
        const { carousel, cards, viewport } = await initCarousel(768);
        const spacer = document.createElement('div');
        spacer.style.height = '2000px';
        document.body.append(spacer);
        const onPageChange = vi.fn();
        carousel.addEventListener('page-change', onPageChange);
        const pointer = createPointer('touch');

        await pointer.down(centerOf(viewport));
        await pointer.moveBy(-10, -200, 10);
        await pointer.up();

        await expect.poll(() => window.scrollY).toBeGreaterThan(0);
        expect(edgeOffset(cards[0], viewport)).toBeCloseTo(0, 1);
        expect(carousel.currentPage).toBe(1);
        expect(onPageChange).not.toHaveBeenCalled();
    });

    it('DRAG-003 returns after a short drag and snaps in the drag direction after a long drag', async () => {
        const { carousel, cards, viewport } = await initCarousel(768);
        const onPageChange = vi.fn();
        carousel.addEventListener('page-change', onPageChange);

        await dragBy(viewport, -40);
        await expectCardAtEdge(cards[0], viewport, 'left');
        expect(onPageChange).not.toHaveBeenCalled();

        await dragBy(viewport, -120);
        await expectCardAtEdge(cards[1], viewport, 'left');
        expect(carousel.currentPage).toBe(2);
        expect(onPageChange.mock.lastCall[0].detail).toMatchObject({ page: 2, pageCount: 3, synthetic: false });
        expect(onPageChange.mock.lastCall[0].detail.originalEvent.type).toBe('pointerup');

        await dragBy(viewport, 40);
        await expectCardAtEdge(cards[1], viewport, 'left');
        expect(carousel.currentPage).toBe(2);

        await dragBy(viewport, 120);
        await expectCardAtEdge(cards[0], viewport, 'left');
        expect(carousel.currentPage).toBe(1);
    });

    it.each([
        ['first', 1, 100, 0, 'left'],
        ['last', 3, -100, 3, 'right'],
    ])('DRAG-004 resists dragging past the %s page and snaps back on release', async (_, startPage, dx, cardIndex, edge) => {
        const { carousel, cards, viewport } = await initCarousel(768);
        carousel.currentPage = startPage;
        const onPageChange = vi.fn();
        carousel.addEventListener('page-change', onPageChange);
        const pointer = createPointer('mouse');

        await pointer.down(centerOf(viewport));
        await pointer.moveBy(dx);
        const overscroll = edgeOffset(cards[cardIndex], viewport, edge);
        expect(Math.sign(overscroll)).toBe(Math.sign(dx));
        expect(Math.abs(overscroll)).toBeLessThan(Math.abs(dx));

        await pointer.up();

        await expectCardAtEdge(cards[cardIndex], viewport, edge);
        expect(carousel.currentPage).toBe(startPage);
        expect(onPageChange).not.toHaveBeenCalled();
    });

    it('DRAG-005 settles and ends the drag when released outside the carousel', async () => {
        const { carousel, cards, viewport } = await initCarousel(768);
        const pointer = createPointer('mouse');
        const start = centerOf(viewport);

        await pointer.down(start);
        await pointer.moveBy(-120);
        await pointer.moveTo({ x: start.x - 120, y: 500 });
        expect(document.elementFromPoint(start.x - 120, 500)).not.toBe(viewport);
        await pointer.up();

        await expectCardAtEdge(cards[1], viewport, 'left');
        expect(carousel.currentPage).toBe(2);

        await pointer.moveBy(-200);
        expect(edgeOffset(cards[1], viewport)).toBeCloseTo(0, 1);
    });

    it('DRAG-006 ends a cancelled gesture at a valid position', async () => {
        const { carousel, cards, viewport } = await initCarousel(768);
        const onPageChange = vi.fn();
        carousel.addEventListener('page-change', onPageChange);
        const pointer = createPointer('touch');

        await pointer.down(centerOf(viewport));
        await pointer.moveBy(-120);
        await pointer.cancel();

        await expectCardAtEdge(cards[0], viewport, 'left');
        expect(carousel.currentPage).toBe(1);
        expect(onPageChange).not.toHaveBeenCalled();
    });

    it('DRAG-007 does not change the position or page of another carousel', async () => {
        const first = await initCarousel(768);
        const second = await initCarousel(768);
        const onSecondPageChange = vi.fn();
        second.carousel.addEventListener('page-change', onSecondPageChange);

        await dragBy(first.viewport, -120);

        await expectCardAtEdge(first.cards[1], first.viewport, 'left');
        expect(first.carousel.currentPage).toBe(2);
        expect(edgeOffset(second.cards[0], second.viewport)).toBeCloseTo(0, 1);
        expect(second.carousel.currentPage).toBe(1);
        expect(onSecondPageChange).not.toHaveBeenCalled();
    });
});

/*
 * Carousel test cases
 *
 * Responsive layout
 * [x] LAYOUT-001 — On mobile, show one full card and a preview of the next card.
 * [x] LAYOUT-002 — On tablets, show two full cards while keeping horizontal navigation.
 * [x] LAYOUT-003 — On desktop, wrap the cards into a three-column grid with one reachable page.
 * [x] LAYOUT-004 — When all cards fit, expose one reachable page and keep the cards at their starting position.
 * [x] LAYOUT-005 — On resize, keep the current position if reachable or move to the last reachable position,
 *                  and report the new page state through `page-change`.
 *
 * Page state
 * [x] PAGER-001 — `pageCount` reports reachable positions, not cards, when multiple cards fit.
 * [x] PAGER-002 — Assigning `currentPage` moves to that position and dispatches `page-change` with
 *                 `{ page, pageCount }`, `synthetic: true` and no original event.
 * [x] PAGER-003 — Consecutive pages advance the carousel by one card, even when multiple cards fit.
 * [x] PAGER-004 — On the last page, fully reveal the last card without leaving trailing space.
 * [x] PAGER-005 — Out-of-range `currentPage` values are clamped; non-integer values throw a `TypeError`.
 * [x] PAGER-006 — Assigning the current page again does not dispatch `page-change`.
 *
 * Dragging and swiping
 * [x] DRAG-001 — Horizontal mouse drags and touch swipes move the cards with the pointer.
 * [x] DRAG-002 — Vertical touch gestures scroll the page without moving the carousel.
 * [x] DRAG-003 — A short drag returns to the current position; a long enough drag snaps in its direction.
 * [x] DRAG-004 — Dragging past either end meets resistance and snaps back to the boundary on release.
 * [x] DRAG-005 — Releasing outside the carousel still settles the position and ends the drag.
 * [x] DRAG-006 — Cancelling a gesture ends the drag and leaves the carousel at a valid position.
 * [x] DRAG-007 — Dragging one carousel does not change the position or page of another.
 *
 * Interactive content and accessibility
 * [ ] INTERACT-001 — Card links and form controls work on click or tap without starting carousel navigation.
 * [ ] INTERACT-002 — Dragging from interactive content does not accidentally activate that content.
 * [ ] INTERACT-003 — Changing carousel position does not change which card's form control is selected.
 * [ ] INTERACT-004 — Keyboard focus on card controls remains visible, including when tabbing to a card
 *                    that was outside the viewport.
 */
