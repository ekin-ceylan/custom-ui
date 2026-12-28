import {
    createBoxClass,
    createLifeBoxClass,
    uniqueTag,
    ReactiveComposite,
    TextBindingHost,
    ElementBindingHost,
    ListHost,
    WrappedListHost,
    ReactiveBox,
    ConditionalSlotHost,
    FallbackBindingHost,
    ForwardingHost,
    DynamicForwardingHost,
    PropHost,
    WillUpdateProbeHost,
} from './fixtures/slot-hosts.js';
import { waitForBinding, nextFrame, waitFrames, sampleFrames, injectNotDefinedStyle, openParsingFrame } from './fixtures/frame-utils.js';
import { LIBRARY_NAME } from '../../../modules/constants.js';

function getPart(host, role) {
    return host.querySelector(`:scope > [data-role="${role}"]`);
}

function getBodyChild(host, role) {
    return getPart(host, 'box-body')?.querySelector(`:scope > [data-role="${role}"]`) ?? null;
}

function createSpan(role, text = role) {
    const span = document.createElement('span');
    span.dataset.role = role;
    span.textContent = text;
    return span;
}

/** Removes comment markup (e.g. Lit markers) from serialized HTML. */
function withoutComments(markup) {
    return markup.replace(/<!--[\s\S]*?-->/g, '');
}

/** Spies on console.error and returns only the external slot change errors of the slot collector. */
function spyExternalChangeErrors() {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});

    return {
        get messages() {
            return spy.mock.calls.map(args => String(args[0])).filter(message => message.startsWith(`[${LIBRARY_NAME}] External slot change: `));
        },
        restore: () => spy.mockRestore(),
    };
}

describe('SlotCollectorMixin - Collection Timing / Lifecycle', () => {
    afterEach(() => {
        document.body.innerHTML = '';
    });

    it('SC-101 upgrading an element that is already in the DOM with children binds those children into its slots', async () => {
        const tag = uniqueTag();
        document.body.innerHTML = `<${tag}><span data-role="content">content</span></${tag}>`;

        defineElement(tag, createLifeBoxClass());
        await waitForBinding();

        const host = document.querySelector(tag);

        expect(getBodyChild(host, 'content')?.checkVisibility()).toBe(true);
        expect(host.bindCalls).toEqual([true]);
    });

    it('SC-102 an element created via document.createElement binds children appended before connecting', async () => {
        const host = document.createElement('sc-life-box');
        host.append(createSpan('content'));
        document.body.append(host);
        await waitForBinding();

        expect(getBodyChild(host, 'content')?.checkVisibility()).toBe(true);
    });

    it('SC-103 an element created via document.createElement binds children set via innerHTML before connecting', async () => {
        const host = document.createElement('sc-life-box');
        host.innerHTML = '<span data-role="content">content</span><span slot="footer" data-role="footer">footer</span>';
        document.body.append(host);
        await waitForBinding();

        expect(getBodyChild(host, 'content')).not.toBeNull();
        expect(getPart(host, 'box-footer').querySelector(':scope > [data-role="footer"]')).not.toBeNull();
    });

    it('SC-104 a host without children renders fallbacks without errors and reports no projected content', async () => {
        const host = document.createElement('sc-life-box');
        document.body.append(host);
        await waitForBinding();

        expect(getPart(host, 'box-body').textContent.trim()).toBe('box fallback');
        expect(getPart(host, 'box-footer').textContent.trim()).toBe('box footer fallback');
        expect(host.querySelectorAll('slot')).toHaveLength(0);
        expect(host.bindCalls).toEqual([false]);
    });

    it('SC-105 removing and re-appending a bound host does not duplicate or rebind its content', async () => {
        document.body.innerHTML = '<sc-life-box><span data-role="content">content</span></sc-life-box>';
        await waitForBinding();

        const host = document.querySelector('sc-life-box');
        host.remove();
        document.body.append(host);
        await waitForBinding();

        expect(host.querySelectorAll('[data-role="box-body"]')).toHaveLength(1);
        expect(host.querySelectorAll('[data-role="content"]')).toHaveLength(1);
        expect(getBodyChild(host, 'content')?.checkVisibility()).toBe(true);
        expect(host.bindCalls).toEqual([true]);
    });

    it('SC-106 moving a bound host to another parent keeps its content intact', async () => {
        document.body.innerHTML = '<div id="from"><sc-life-box><span data-role="content">content</span></sc-life-box></div><div id="to"></div>';
        await waitForBinding();

        const host = document.querySelector('sc-life-box');
        document.getElementById('to').append(host);
        await waitForBinding();

        expect(host.parentElement.id).toBe('to');
        expect(getBodyChild(host, 'content')?.checkVisibility()).toBe(true);
        expect(host.bindCalls).toEqual([true]);
    });

    it('SC-107 an element upgraded in a disconnected tree binds both its initial children and children added before connecting', async () => {
        const tag = uniqueTag();
        const container = document.createElement('div');
        container.innerHTML = `<${tag}><span data-role="early">early</span></${tag}>`;

        defineElement(tag, createLifeBoxClass());
        const host = container.firstElementChild;
        customElements.upgrade(host);
        host.append(createSpan('late'));

        document.body.append(container);
        await waitForBinding();

        expect(getBodyChild(host, 'early')).not.toBeNull();
        expect(getBodyChild(host, 'late')).not.toBeNull();
    });

    it('SC-108 children appended after binding are not moved into slots (documents current behavior)', async () => {
        document.body.innerHTML = '<sc-life-box><span data-role="content">content</span></sc-life-box>';
        await waitForBinding();

        const host = document.querySelector('sc-life-box');
        host.append(createSpan('late'));
        await waitForBinding();

        expect(getBodyChild(host, 'content')).not.toBeNull();
        expect(getBodyChild(host, 'late')).toBeNull();
        expect(host.bindCalls).toEqual([true]);
    });

    it('SC-109 slotted content is in place as soon as host.updateComplete resolves', async () => {
        const host = document.createElement('sc-life-box');
        host.append(createSpan('content'));
        document.body.append(host);
        await host.updateComplete;

        expect(getBodyChild(host, 'content')).not.toBeNull();
        expect(host.querySelectorAll('slot')).toHaveLength(0);
    });

    // Superseded by SC-114: with SlotCollectorMixin slotted content is already in place when 'first-render' fires.
    // it("SC-110 'first-render' fires before slots are bound", async () => {
    //     const host = document.createElement('sc-life-box');
    //     host.append(createSpan('content'));
    //
    //     let boundAtFirstRender = null;
    //     host.addEventListener('first-render', () => {
    //         boundAtFirstRender = getBodyChild(host, 'content') !== null;
    //     });
    //
    //     document.body.append(host);
    //     await waitForBinding();
    //
    //     expect(boundAtFirstRender).toBe(false);
    //     expect(getBodyChild(host, 'content')).not.toBeNull();
    // });

    it('SC-111 removing the host before binding completes and re-appending it later still binds content once', async () => {
        const host = document.createElement('sc-life-box');
        host.append(createSpan('content'));
        document.body.append(host);
        host.remove();
        await waitForBinding();

        document.body.append(host);
        await waitForBinding();

        expect(host.querySelectorAll('[data-role="content"]')).toHaveLength(1);
        expect(getBodyChild(host, 'content')?.checkVisibility()).toBe(true);
        expect(host.bindCalls).toEqual([true]);
    });

    it('SC-112 children appended synchronously right after connecting are bound (same sequence as parsing an already-defined element)', async () => {
        const host = document.createElement('sc-life-box');
        document.body.append(host);
        host.append(createSpan('content'));
        await waitForBinding();

        expect(getBodyChild(host, 'content')?.checkVisibility()).toBe(true);
        expect(host.bindCalls).toEqual([true]);
    });

    it('SC-113 moving the host to another parent before binding completes binds content once in the new position', async () => {
        document.body.innerHTML = '<div id="from"></div><div id="to"></div>';

        const host = document.createElement('sc-life-box');
        host.append(createSpan('content'));
        document.getElementById('from').append(host);
        document.getElementById('to').append(host);
        await waitForBinding();

        expect(host.parentElement.id).toBe('to');
        expect(host.querySelectorAll('[data-role="content"]')).toHaveLength(1);
        expect(getBodyChild(host, 'content')?.checkVisibility()).toBe(true);
        expect(host.bindCalls).toEqual([true]);
    });

    it("SC-114 slotted content is already in place when 'first-render' fires", async () => {
        const host = document.createElement('sc-life-box');
        host.append(createSpan('content'));

        let boundAtFirstRender = null;
        host.addEventListener('first-render', () => {
            boundAtFirstRender = getBodyChild(host, 'content') !== null;
        });

        document.body.append(host);
        await waitForBinding();

        expect(boundAtFirstRender).toBe(true);
    });

    it('SC-115 children appended after binding report a single external slot change error', async () => {
        const errors = spyExternalChangeErrors();

        try {
            document.body.innerHTML = '<sc-life-box><span data-role="content">content</span></sc-life-box>';
            await waitForBinding();

            const host = document.querySelector('sc-life-box');
            host.append(createSpan('late'));
            await waitForBinding();
            host.append(createSpan('later'));
            await waitForBinding();

            expect(errors.messages).toHaveLength(1);
            expect(errors.messages[0]).toContain('<sc-life-box> content changed after slot collection');
        } finally {
            errors.restore();
        }
    });
});

/**
 * Starts parsing `<sc-parse-box>` in a still-loading document and writes `children` into it, without closing the host.
 * @param {string} children
 */
async function parseChildren(children) {
    const { win, doc } = await openParsingFrame();

    doc.write('<sc-parse-box id="host">');
    const host = doc.getElementById('host');
    await nextFrame(win);
    doc.write(children);
    await nextFrame(win);

    return {
        host,
        doc,
        async finish() {
            doc.write('</sc-parse-box></body></html>');
            doc.close();
            await waitFrames(2, win);
        },
    };
}

describe('SlotCollectorMixin - Collection / Classification', () => {
    afterEach(() => {
        document.body.innerHTML = '';
    });

    /**
     * Creates a probe host with the given markup and connects it.
     * @param {string} markup
     */
    async function connectProbe(markup) {
        /** @type {WillUpdateProbeHost} */
        const host = document.createElement('sc-will-update-probe');
        host.innerHTML = markup;
        const initialChildNodes = [...host.childNodes];
        document.body.append(host);
        await waitForBinding();
        return { host, initialChildNodes };
    }

    it('SC-201 while the document is parsing, children stay in place untouched and the host is hidden by the collecting state', async () => {
        const { host, doc, finish } = await parseChildren('<span data-role="content">content</span>');
        const content = doc.querySelector('[data-role="content"]');

        expect(content.parentNode).toBe(host);
        expect(content.hasAttribute('hidden')).toBe(false);
        expect(host.matches(':state(collecting)')).toBe(true);
        expect(host.checkVisibility()).toBe(false);
        expect(content.checkVisibility()).toBe(false);

        await finish();

        expect(getPart(host, 'box-body').contains(content)).toBe(true);
        expect(content.checkVisibility()).toBe(true);
    });

    it('SC-202 text nodes stay in the host while the document is parsing and are moved into the slot on classification', async () => {
        const { host, finish } = await parseChildren('text<span data-role="content">content</span>');
        const [text] = Array.from(host.childNodes).filter(node => node.nodeType === Node.TEXT_NODE);

        expect(text?.textContent).toBe('text');

        await finish();

        expect(getPart(host, 'box-body').contains(text)).toBe(true);
        expect(getPart(host, 'box-body').textContent).toBe('textcontent');
    });

    it('SC-203 whitespace-only text nodes are removed from the DOM and are not part of slotted()', async () => {
        const { host, initialChildNodes } = await connectProbe('\n    <span data-role="content">content</span>\n    ');
        const whitespaceNodes = initialChildNodes.filter(node => node.nodeType === Node.TEXT_NODE);

        expect(whitespaceNodes).toHaveLength(2);
        expect(whitespaceNodes.every(node => node.parentNode === null)).toBe(true);
        expect(host.firstWillUpdate.slotted).toEqual([getBodyChild(host, 'content')]);
    });

    it('SC-204 non-whitespace text nodes keep their position relative to elements in the default slot', async () => {
        const { host, initialChildNodes } = await connectProbe('before<span data-role="content">middle</span>after');

        expect(host.firstWillUpdate.slotted).toEqual(initialChildNodes);
        expect(Array.from(getPart(host, 'box-body').childNodes).filter(node => node.nodeType !== Node.COMMENT_NODE)).toEqual(initialChildNodes);
        expect(getPart(host, 'box-body').textContent).toBe('beforemiddleafter');
    });

    it('SC-205 comment nodes are not collected and remain in the host light DOM', async () => {
        const { host, initialChildNodes } = await connectProbe('<!-- note --><span data-role="content">content</span>');
        const [comment] = initialChildNodes;

        expect(comment.nodeType).toBe(Node.COMMENT_NODE);
        expect(comment.parentNode).toBe(host);
        expect(host.firstWillUpdate.slotted).not.toContain(comment);
        expect(getPart(host, 'box-body').contains(comment)).toBe(false);
    });

    it('SC-206 the collecting state is set from construction and removed after the first render', async () => {
        const host = document.createElement('sc-will-update-probe');
        host.append(createSpan('content'));

        expect(host.matches(':state(collecting)')).toBe(true);

        document.body.append(host);
        await waitForBinding();

        expect(host.matches(':state(collecting)')).toBe(false);

        const { host: parsedHost, finish } = await parseChildren('<span data-role="content">content</span>');
        expect(parsedHost.matches(':state(collecting)')).toBe(true);

        await finish();

        expect(parsedHost.matches(':state(collecting)')).toBe(false);
        expect(parsedHost.checkVisibility()).toBe(true);
    });

    it('SC-207 element hidden by the user (hidden attribute) stays invisible after classification', async () => {
        const { host, doc, finish } = await parseChildren('<span data-role="hidden" hidden>hidden</span><span data-role="content">content</span>');
        await finish();

        const userHidden = doc.querySelector('[data-role="hidden"]');
        expect(getPart(host, 'box-body').contains(userHidden)).toBe(true);
        expect(userHidden.hasAttribute('hidden')).toBe(true);
        expect(userHidden.checkVisibility()).toBe(false);
        expect(doc.querySelector('[data-role="content"]').checkVisibility()).toBe(true);

        const { host: connectedHost } = await connectProbe('<span data-role="hidden" hidden>hidden</span>');
        const connectedHidden = getBodyChild(connectedHost, 'hidden');
        expect(connectedHidden.hasAttribute('hidden')).toBe(true);
        expect(connectedHidden.checkVisibility()).toBe(false);
    });

    it('SC-208 collected elements are no longer children of the host in the first willUpdate', async () => {
        const { host, initialChildNodes } = await connectProbe('<!-- note --><span data-role="content">content</span><span slot="footer">footer</span>');
        const [comment, content, footer] = initialChildNodes;

        expect(host.firstWillUpdate.childNodes).toEqual([comment]);
        expect(host.firstWillUpdate.slotted).toEqual([content]);
        expect(footer.parentNode).toBeNull();
    });
});

describe('SlotCollectorMixin - textContent / innerHTML', () => {
    afterEach(() => {
        document.body.innerHTML = '';
    });

    /**
     * Writes `markup` into a still-loading document and waits until its hosts have collected their children.
     * @param {string} markup
     */
    async function parseMarkup(markup) {
        const { win, doc } = await openParsingFrame();

        doc.write(markup);
        await waitFrames(2, win);

        return {
            doc,
            async finish() {
                doc.write('</body></html>');
                doc.close();
                await waitFrames(2, win);
            },
        };
    }

    it('SC-301 textContent while the document is parsing returns the source text (text nodes are not detached)', async () => {
        const { host, finish } = await parseChildren('before<span data-role="content">middle</span>after');

        expect(host.textContent).toBe('beforemiddleafter');

        await finish();
    });

    it('SC-302 innerHTML while the document is parsing returns the source markup unchanged (including a user-authored hidden attribute)', async () => {
        const { host, finish } = await parseChildren('before<span data-role="content" class="a">middle</span><span hidden>hidden</span>after');

        expect(host.innerHTML).toBe('before<span data-role="content" class="a">middle</span><span hidden="">hidden</span>after');

        await finish();
    });

    it("SC-303 an ancestor's innerHTML while the document is parsing serializes a nested host's source markup", async () => {
        const { doc, finish } = await parseMarkup('<div id="wrapper"><sc-parse-box>before<b>bold</b></sc-parse-box></div>');

        expect(doc.getElementById('wrapper').innerHTML).toBe('<sc-parse-box>before<b>bold</b></sc-parse-box>');

        await finish();
    });

    it("SC-304 a component that reads a nested host's markup while the document is parsing and re-renders it shows the content", async () => {
        const { doc, finish } = await parseMarkup(
            '<sc-html-reader id="through-item"><sc-item><sc-parse-box>before<b>bold</b></sc-parse-box></sc-item></sc-html-reader>' +
                '<sc-html-reader id="direct"><sc-parse-box>before<b>bold</b></sc-parse-box></sc-html-reader>'
        );
        await finish();

        expect(doc.getElementById('through-item').readHtml).toBe('<sc-parse-box>before<b>bold</b></sc-parse-box>');

        for (const id of ['through-item', 'direct']) {
            const copy = doc.getElementById(id).querySelector('[data-role="copy"]');
            const bold = copy.querySelector('b');

            expect(bold.hasAttribute('hidden')).toBe(false);
            expect(bold.checkVisibility()).toBe(true);
            expect(copy.textContent).toBe('beforebold');
        }
    });

    it('SC-305 textContent and innerHTML of a host whose children are not collected yet (not connected) return its children', () => {
        const host = document.createElement('sc-will-update-probe');
        host.innerHTML = 'text<span data-role="content">content</span>';

        expect(host.textContent).toBe('textcontent');
        expect(host.innerHTML).toBe('text<span data-role="content">content</span>');
    });

    it('SC-306 textContent after classification returns the rendered textContent', async () => {
        const { host, finish } = await parseChildren('before<span data-role="content">middle</span>after');
        await finish();

        expect(host.textContent).toBe('beforemiddleafter');
        expect(getPart(host, 'box-body').textContent).toBe('beforemiddleafter');
    });

    it('SC-307 innerHTML after classification returns the rendered innerHTML', async () => {
        const { host, finish } = await parseChildren('<span data-role="content">content</span>');
        await finish();

        expect(withoutComments(host.innerHTML)).toBe('<div data-role="box-body"><span data-role="content">content</span></div>');
    });

    it('SC-308 text assigned with textContent before connecting is collected into the default slot', async () => {
        const host = document.createElement('sc-will-update-probe');
        host.textContent = 'assigned text';

        expect(host.childNodes).toHaveLength(1);

        document.body.append(host);
        await waitForBinding();

        expect(host.firstWillUpdate.slotted.map(node => node.textContent)).toEqual(['assigned text']);
        expect(getPart(host, 'box-body').textContent).toBe('assigned text');
    });

    it('SC-309 markup assigned with innerHTML before connecting is collected into its slots', async () => {
        const host = document.createElement('sc-will-update-probe');
        host.innerHTML = '<span data-role="content">content</span>';

        expect(host.firstElementChild?.getAttribute('data-role')).toBe('content');

        document.body.append(host);
        await waitForBinding();

        expect(getBodyChild(host, 'content')?.textContent).toBe('content');
    });

    it('SC-310 the same host returns the source content while the document is parsing and the rendered content after classification', async () => {
        const { host, finish } = await parseChildren('before<span>middle</span>after');

        expect(host.textContent).toBe('beforemiddleafter');
        expect(host.innerHTML).toBe('before<span>middle</span>after');

        await finish();

        expect(host.textContent).toBe('beforemiddleafter');
        expect(withoutComments(host.innerHTML)).toBe('<div data-role="box-body">before<span>middle</span>after</div>');
    });

    it('SC-311 a host whose template has its own text returns the source content before connecting and the rendered content after it', async () => {
        const host = document.createElement('sc-labelled-host');
        host.innerHTML = '<b>content</b>';

        expect(host.textContent).toBe('content');
        expect(host.innerHTML).toBe('<b>content</b>');

        document.body.append(host);
        await waitForBinding();

        expect(host.textContent).toBe('Label: content');
        expect(withoutComments(host.innerHTML)).toBe('<div>Label: <b>content</b></div>');
    });

    it('SC-312 a host without content returns an empty textContent before connecting and the rendered fallback after it', async () => {
        const host = document.createElement('sc-labelled-host');

        expect(host.textContent).toBe('');

        document.body.append(host);
        await waitForBinding();

        expect(host.textContent).toBe('Label: empty');
    });

    it('SC-313 children removed from the host while the document is parsing are not slotted', async () => {
        const { host, doc, finish } = await parseChildren('<span data-role="removed">removed</span>text<span data-role="content">content</span>');
        const text = Array.from(host.childNodes).find(node => node.nodeType === Node.TEXT_NODE);

        doc.querySelector('[data-role="removed"]').remove();
        text.remove();

        await finish();

        expect(getPart(host, 'box-body').textContent).toBe('content');
        expect(doc.querySelector('[data-role="removed"]')).toBeNull();
    });
});

describe('SlotCollectorMixin - Default / Named Slot Binding', () => {
    afterEach(() => {
        document.body.innerHTML = '';
    });

    /**
     * Renders `<tag>{markup}</tag>` and returns the host plus the given child elements, captured before slot collection.
     * @param {string} tag
     * @param {string} markup
     * @param {...string} roles `data-role` values of children to capture.
     */
    async function setupHost(tag, markup, ...roles) {
        document.body.innerHTML = `<${tag}>${markup}</${tag}>`;
        const host = document.querySelector(tag);
        const children = roles.map(role => host.querySelector(`[data-role="${role}"]`));
        await waitForBinding();
        return { host, children };
    }

    /** Child nodes of a part without Lit's comment markers. */
    function contentNodes(part) {
        return Array.from(part.childNodes).filter(node => node.nodeType !== Node.COMMENT_NODE);
    }

    it('SC-401 nodes without a slot attribute are rendered by renderSlot() for the default slot', async () => {
        const { host, children } = await setupHost('sc-nest-box', '<span data-role="content">content</span>', 'content');

        expect(contentNodes(getPart(host, 'box-body'))).toEqual(children);
        expect(getPart(host, 'box-footer').textContent).toBe('box footer fallback');
    });

    it('SC-402 an element with slot="default" goes to the default slot; renderSlot() and renderSlot(\'default\') are the same slot', async () => {
        const { host: bareHost, children: bareChildren } = await setupHost('sc-bare-slot-host', '<span slot="default" data-role="content">content</span>', 'content');

        expect(contentNodes(getPart(bareHost, 'box-body'))).toEqual(bareChildren);

        const { host: boxHost, children: boxChildren } = await setupHost('sc-nest-box', '<span slot="default" data-role="content">content</span>', 'content');

        expect(contentNodes(getPart(boxHost, 'box-body'))).toEqual(boxChildren);
    });

    it('SC-403 nodes with slot="x" are rendered by renderSlot(\'x\')', async () => {
        const { host, children } = await setupHost('sc-nest-box', '<span slot="footer" data-role="footer">footer</span>', 'footer');

        expect(contentNodes(getPart(host, 'box-footer'))).toEqual(children);
        expect(getPart(host, 'box-body').textContent).toBe('box fallback');
    });

    it('SC-404 the slot attribute is removed from bound elements', async () => {
        const { children } = await setupHost(
            'sc-nest-box',
            '<span slot="default" data-role="content">content</span><span slot="footer" data-role="footer">footer</span>',
            'content',
            'footer'
        );

        expect(children.map(child => child.hasAttribute('slot'))).toEqual([false, false]);
    });

    it('SC-405 multiple nodes for the same slot keep their source order', async () => {
        const { host, children } = await setupHost(
            'sc-nest-box',
            '<span slot="footer" data-role="f1">f1</span><span data-role="a">a</span><span slot="footer" data-role="f2">f2</span><span data-role="b">b</span>',
            'f1',
            'a',
            'f2',
            'b'
        );
        const [f1, a, f2, b] = children;

        expect(contentNodes(getPart(host, 'box-body'))).toEqual([a, b]);
        expect(contentNodes(getPart(host, 'box-footer'))).toEqual([f1, f2]);
    });

    it('SC-406 renderSlot renders its fallback for a slot without collected nodes', async () => {
        const { host: emptyHost } = await setupHost('sc-nest-box', '');

        expect(getPart(emptyHost, 'box-body').textContent).toBe('box fallback');
        expect(getPart(emptyHost, 'box-footer').textContent).toBe('box footer fallback');

        const { host: footerOnlyHost } = await setupHost('sc-nest-box', '<span slot="footer">footer</span>');

        expect(getPart(footerOnlyHost, 'box-body').textContent).toBe('box fallback');
    });

    it('SC-407 a slot without collected nodes and without a fallback renders nothing', async () => {
        const { host } = await setupHost('sc-bare-slot-host', '');

        expect(contentNodes(getPart(host, 'box-body'))).toEqual([]);
    });

    it('SC-408 text nodes always go to the default slot', async () => {
        const { host, children } = await setupHost('sc-nest-box', 'before<span slot="footer" data-role="footer">footer</span>after', 'footer');

        expect(getPart(host, 'box-body').textContent).toBe('beforeafter');
        expect(contentNodes(getPart(host, 'box-footer'))).toEqual(children);
    });

    it('SC-409 a template that never calls renderSlot drops all collected children (the mixin is mandatory)', async () => {
        const { host, children } = await setupHost(
            'sc-no-slot-host',
            'text<span data-role="content">content</span><span slot="footer" data-role="footer">footer</span>',
            'content',
            'footer'
        );

        expect(children.map(child => child.parentNode)).toEqual([null, null]);
        expect(withoutComments(host.innerHTML)).toBe('<div data-role="box-body">static</div>');
    });

    it("SC-410 a renderSlot call inside another slot's fallback renders its own content or fallback", async () => {
        const { host: emptyHost } = await setupHost('sc-nested-fallback-host', '');

        expect(getPart(emptyHost, 'box-body').textContent).toBe('footer fallback');

        const { host: footerHost, children: footerChildren } = await setupHost('sc-nested-fallback-host', '<span slot="footer" data-role="footer">footer</span>', 'footer');
        const fallback = getPart(footerHost, 'box-body').querySelector(':scope > [data-role="fallback"]');

        expect(contentNodes(fallback)).toEqual(footerChildren);

        const { host: fullHost, children: fullChildren } = await setupHost(
            'sc-nested-fallback-host',
            '<span data-role="content">content</span><span slot="footer" data-role="footer">footer</span>',
            'content',
            'footer'
        );
        const [content, footer] = fullChildren;

        expect(contentNodes(getPart(fullHost, 'box-body'))).toEqual([content]);
        expect(footer.parentNode).toBeNull();
    });

    it('SC-411 <slot> elements in the slotted content are rendered as is, not treated as placeholders', async () => {
        const { host, children } = await setupHost(
            'sc-nest-box',
            '<slot data-role="raw-slot">top</slot><span data-role="content"><slot name="footer">inner</slot></span>',
            'raw-slot',
            'content'
        );

        expect(contentNodes(getPart(host, 'box-body'))).toEqual(children);
        expect(children[1].querySelector('slot')?.textContent).toBe('inner');
        expect(getPart(host, 'box-footer').textContent).toBe('box footer fallback');
    });
});

describe('SlotCollectorMixin - Template Element Support', () => {
    afterEach(() => {
        document.body.innerHTML = '';
    });

    /**
     * Renders `<tag>{markup}</tag>` and returns the host plus the content nodes of its first `<template>`, captured before slot collection.
     * @param {string} tag
     * @param {string} markup
     */
    async function setupTemplateHost(tag, markup) {
        document.body.innerHTML = `<${tag}>${markup}</${tag}>`;
        const host = document.querySelector(tag);
        const templateNodes = Array.from(host.querySelector('template')?.content.childNodes ?? []);
        await waitForBinding();
        return { host, templateNodes };
    }

    function contentNodes(part) {
        return Array.from(part.childNodes).filter(node => node.nodeType !== Node.COMMENT_NODE);
    }

    it('SC-501 the content of a <template> is expanded into the default slot', async () => {
        const { host, templateNodes } = await setupTemplateHost('sc-nest-box', '<template><span>a</span>text<span>b</span></template>');

        expect(templateNodes).toHaveLength(3);
        expect(contentNodes(getPart(host, 'box-body'))).toEqual(templateNodes);
        expect(getPart(host, 'box-footer').textContent).toBe('box footer fallback');
    });

    it('SC-502 the content of a <template slot="x"> is expanded into the named slot', async () => {
        const { host, templateNodes } = await setupTemplateHost('sc-nest-box', '<template slot="footer"><span>a</span><span>b</span></template>');

        expect(contentNodes(getPart(host, 'box-footer'))).toEqual(templateNodes);
        expect(getPart(host, 'box-body').textContent).toBe('box fallback');
    });

    it("SC-503 the template's slot wins; slot attributes of elements inside the template are ignored and kept as is", async () => {
        const { host, templateNodes } = await setupTemplateHost('sc-nest-box', '<template slot="footer"><span slot="other">a</span><span slot="default">b</span></template>');

        expect(contentNodes(getPart(host, 'box-footer'))).toEqual(templateNodes);
        expect(templateNodes.map(node => node.getAttribute('slot'))).toEqual(['other', 'default']);
        expect(getPart(host, 'box-body').textContent).toBe('box fallback');
    });

    it('SC-504 comment nodes inside a template are not collected', async () => {
        const { host } = await setupTemplateHost('sc-nest-box', '<template><!-- note --><span>a</span><!-- note --></template>');

        expect(host.slotted().map(node => node.nodeType)).toEqual([Node.ELEMENT_NODE]);
    });

    it('SC-505 whitespace-only text nodes inside a template are kept as content', async () => {
        const { host, templateNodes } = await setupTemplateHost('sc-nest-box', '<template> <span>a</span> </template>');

        expect(host.slotted()).toEqual(templateNodes);
        expect(getPart(host, 'box-body').textContent).toBe(' a ');
    });

    it('SC-506 an empty <template> empties its slot on purpose: no fallback is rendered and hasSlotted returns true', async () => {
        const { host } = await setupTemplateHost('sc-nest-box', '<template slot="footer"></template><template></template>');

        expect(contentNodes(getPart(host, 'box-footer'))).toEqual([]);
        expect(contentNodes(getPart(host, 'box-body'))).toEqual([]);
        expect(host.hasSlotted('footer')).toBe(true);
        expect(host.hasSlotted()).toBe(true);
        expect(host.slotted('footer')).toEqual([]);
    });

    it('SC-507 the <template> element itself is not rendered', async () => {
        const { host } = await setupTemplateHost('sc-nest-box', '<template><span>a</span></template><template slot="footer"><span>b</span></template>');

        expect(host.querySelector('template')).toBeNull();
    });

    it('SC-508 custom elements inside a template are inert until rendered and upgraded once rendered in the host', async () => {
        document.body.innerHTML = '<sc-bare-slot-host><template><sc-nest-box><span data-role="inner">inner</span></sc-nest-box></template></sc-bare-slot-host>';
        const host = document.querySelector('sc-bare-slot-host');
        const inertBox = host.querySelector('template').content.querySelector('sc-nest-box');
        const inner = inertBox.querySelector('[data-role="inner"]');

        expect(inertBox).not.toBeInstanceOf(customElements.get('sc-nest-box'));

        await waitForBinding();
        const renderedBox = getPart(host, 'box-body').querySelector(':scope > sc-nest-box');
        await renderedBox.updateComplete;

        expect(renderedBox).toBe(inertBox);
        expect(renderedBox).toBeInstanceOf(customElements.get('sc-nest-box'));
        expect(contentNodes(getPart(renderedBox, 'box-body'))).toEqual([inner]);
    });
});

describe('SlotCollectorMixin - Prop Attribute Support', () => {
    afterEach(() => {
        document.body.innerHTML = '';
    });

    /**
     * Inserts the markup and returns the host plus the given child elements, captured before slot collection.
     * @param {string} markup
     * @param {...string} roles `data-role` values of children to capture.
     */
    async function setupPropHost(markup, ...roles) {
        document.body.innerHTML = `<sc-prop-host>${markup}</sc-prop-host>`;
        /** @type {PropHost} */
        const host = document.querySelector('sc-prop-host');
        const children = roles.map(role => host.querySelector(`[data-role="${role}"]`));
        await waitForBinding();
        return { host, children };
    }

    it('SC-601 an element with prop="x" is assigned to the property and not slotted', async () => {
        const { host, children } = await setupPropHost('<span prop="icon" data-role="icon">i</span><span data-role="content">content</span>', 'icon');
        const [icon] = children;

        expect(host.icon).toBe(icon);
        expect(icon.isConnected).toBe(false);
        expect(getBodyChild(host, 'content')).not.toBeNull();
        expect(host.querySelector('[data-role="icon"]')).toBeNull();
    });

    it('SC-602 the prop and slot attributes are removed from the assigned element', async () => {
        const { host } = await setupPropHost('<span prop="icon" slot="footer" data-role="icon">i</span>');

        expect(host.icon.hasAttribute('prop')).toBe(false);
        expect(host.icon.hasAttribute('slot')).toBe(false);
        expect(host.icon.dataset.role).toBe('icon');
    });

    it('SC-603 a String property receives the serialized markup of the element, including the element itself', async () => {
        const { host } = await setupPropHost('<span prop="heading" class="title"><b>Bold</b> text</span>');

        expect(host.heading).toBe('<span class="title"><b>Bold</b> text</span>');
    });

    it('SC-604 a property without a String type receives the element itself', async () => {
        const { host, children } = await setupPropHost('<button prop="icon" data-role="icon" type="button">x</button>', 'icon');

        expect(host.icon).toBe(children[0]);
        expect(host.icon).toBeInstanceOf(HTMLButtonElement);
    });

    it('SC-605 <template prop="x"> with a String property receives its content serialized, without the template itself', async () => {
        const { host } = await setupPropHost('<template prop="heading"><b>A</b> and <i>B</i></template>');

        expect(host.heading).toBe('<b>A</b> and <i>B</i>');
    });

    it('SC-606 <template prop="x"> with a non-String property receives the array of its content nodes', async () => {
        const { host } = await setupPropHost('<template prop="parts"><b>A</b><i>B</i></template>');

        expect(Array.isArray(host.parts)).toBe(true);
        expect(host.parts.map(node => node.localName)).toEqual(['b', 'i']);
    });

    it('SC-607 prop pointing to a non-existent property silently drops the node', async () => {
        const { host, children } = await setupPropHost('<span prop="missing" data-role="missing">x</span><span data-role="content">content</span>', 'missing');

        expect('missing' in host).toBe(false);
        expect(children[0].isConnected).toBe(false);
        expect(getBodyChild(host, 'content')).not.toBeNull();
    });

    it("SC-608 prop pointing to a plain (non-reactive) field is treated as a String property (Lit's default type) and receives serialized markup", async () => {
        const { host } = await setupPropHost('<span prop="plainField"><b>x</b></span>');

        expect(host.plainField).toBe('<span><b>x</b></span>');
    });

    it('SC-609 prop elements are not part of slotted() or renderSlot() content', async () => {
        const { host } = await setupPropHost('<span prop="icon">i</span><template prop="heading">h</template>');

        expect(host.hasSlotted()).toBe(false);
        expect(host.slotted()).toEqual([]);
        expect(getPart(host, 'box-body').textContent.trim()).toBe('box fallback');
    });

    it('SC-610 prop takes precedence over slot when both attributes exist', async () => {
        const { host, children } = await setupPropHost('<span prop="icon" slot="footer" data-role="icon">i</span>', 'icon');

        expect(host.icon).toBe(children[0]);
        expect(host.hasSlotted('footer')).toBe(false);
        expect(getPart(host, 'box-footer').textContent.trim()).toBe('box footer fallback');
    });
});

describe('SlotCollectorMixin - Lit Updates After Binding', () => {
    afterEach(() => {
        document.body.innerHTML = '';
    });

    it('SC-1001 slotted content stays in place, once, after property updates and requestUpdate', async () => {
        document.body.innerHTML = `
            <sc-reactive-box label="first">
                <span data-role="content">content</span>
                <span slot="footer" data-role="footer">footer</span>
            </sc-reactive-box>`;
        await waitForBinding();

        /** @type {ReactiveBox} */
        const host = document.querySelector('sc-reactive-box');
        const content = getBodyChild(host, 'content');
        const footer = getPart(host, 'box-footer').querySelector(':scope > [data-role="footer"]');

        host.label = 'second';
        await host.updateComplete;
        host.requestUpdate();
        await host.updateComplete;

        expect(getPart(host, 'label').textContent).toBe('second');
        expect(getBodyChild(host, 'content')).toBe(content);
        expect(getPart(host, 'box-footer').querySelector(':scope > [data-role="footer"]')).toBe(footer);
        expect(host.querySelectorAll('[data-role="content"]')).toHaveLength(1);
        expect(host.querySelectorAll('[data-role="box-body"]')).toHaveLength(1);
        expect(host.querySelectorAll('slot')).toHaveLength(0);
    });

    // Superseded by SC-1007: with SlotCollectorMixin a conditionally rendered slot shows its collected content.
    // it('SC-1002 a <slot> rendered conditionally after the first update is not bound: it stays as a raw <slot> (documents current limitation)', async () => {
    //     document.body.innerHTML = `
    //         <sc-conditional-slot-host>
    //             <span data-role="content">content</span>
    //             <span slot="extra" data-role="extra-content">extra</span>
    //         </sc-conditional-slot-host>`;
    //     await waitForBinding();
    //
    //     /** @type {ConditionalSlotHost} */
    //     const host = document.querySelector('sc-conditional-slot-host');
    //     host.showExtra = true;
    //     await host.updateComplete;
    //
    //     expect(getBodyChild(host, 'content')).not.toBeNull();
    //     expect(getPart(host, 'extra').querySelector(':scope > slot')).not.toBeNull();
    //     expect(host.querySelector('[data-role="extra-content"]')).toBeNull();
    // });

    // Superseded by SC-1008: with SlotCollectorMixin a slot removed and re-added by a conditional re-render gets its content back.
    // it('SC-1003 a bound <slot> removed by a conditional re-render loses its content and does not get it back (documents current limitation)', async () => {
    //     document.body.innerHTML = `
    //         <sc-conditional-slot-host show-extra>
    //             <span slot="extra" data-role="extra-content">extra</span>
    //         </sc-conditional-slot-host>`;
    //     await waitForBinding();
    //
    //     /** @type {ConditionalSlotHost} */
    //     const host = document.querySelector('sc-conditional-slot-host');
    //     const extraContent = getPart(host, 'extra').querySelector(':scope > [data-role="extra-content"]');
    //
    //     expect(extraContent).not.toBeNull();
    //
    //     host.showExtra = false;
    //     await host.updateComplete;
    //
    //     expect(extraContent.isConnected).toBe(false);
    //
    //     host.showExtra = true;
    //     await host.updateComplete;
    //
    //     expect(extraContent.isConnected).toBe(false);
    //     expect(getPart(host, 'extra').querySelector(':scope > slot')).not.toBeNull();
    // });

    it('SC-1004 slotted nodes are moved, not cloned: identity and event listeners added before binding are kept', async () => {
        const host = document.createElement('sc-reactive-box');
        const button = document.createElement('button');
        button.dataset.role = 'action';
        const onClick = vi.fn();
        button.addEventListener('click', onClick);
        host.append(button);

        document.body.append(host);
        await waitForBinding();

        expect(getBodyChild(host, 'action')).toBe(button);

        button.click();

        expect(onClick).toHaveBeenCalledTimes(1);
    });

    it('SC-1005 attribute and text bindings on and inside the slot container update without disturbing slotted content', async () => {
        document.body.innerHTML = '<sc-reactive-box><span data-role="content">content</span></sc-reactive-box>';
        await waitForBinding();

        /** @type {ReactiveBox} */
        const host = document.querySelector('sc-reactive-box');
        const content = getBodyChild(host, 'content');

        host.tone = 'warning';
        host.prefix = 'Note: ';
        await host.updateComplete;

        const body = getPart(host, 'box-body');

        expect(body.dataset.tone).toBe('warning');
        expect(body.textContent.trim()).toBe('Note: content');
        expect(getBodyChild(host, 'content')).toBe(content);

        host.prefix = 'Info: ';
        await host.updateComplete;

        expect(body.textContent.trim()).toBe('Info: content');
        expect(body.querySelectorAll('[data-role="content"]')).toHaveLength(1);
    });

    it('SC-1006 a binding inside slot fallback content (combo-box no-options pattern) keeps updating when the fallback is used, and is ignored when content is slotted', async () => {
        document.body.innerHTML = `
            <sc-fallback-binding-host id="empty" fallback-label="first"></sc-fallback-binding-host>
            <sc-fallback-binding-host id="filled" fallback-label="first"><span data-role="content">content</span></sc-fallback-binding-host>`;
        await waitForBinding();

        /** @type {FallbackBindingHost} */
        const empty = document.getElementById('empty');
        /** @type {FallbackBindingHost} */
        const filled = document.getElementById('filled');

        expect(getPart(empty, 'box-body').textContent.trim()).toBe('first');

        empty.fallbackLabel = 'second';
        filled.fallbackLabel = 'second';
        await Promise.all([empty.updateComplete, filled.updateComplete]);

        expect(getPart(empty, 'box-body').textContent.trim()).toBe('second');
        expect(getPart(filled, 'box-body').textContent.trim()).toBe('content');
    });

    it('SC-1007 a slot rendered conditionally after the first update shows its collected content', async () => {
        document.body.innerHTML = `
            <sc-conditional-slot-host>
                <span data-role="content">content</span>
                <span slot="extra" data-role="extra-content">extra</span>
            </sc-conditional-slot-host>`;
        await waitForBinding();

        /** @type {ConditionalSlotHost} */
        const host = document.querySelector('sc-conditional-slot-host');

        expect(host.querySelector('[data-role="extra-content"]')).toBeNull();

        host.showExtra = true;
        await host.updateComplete;

        const extraContent = getPart(host, 'extra').querySelector(':scope > [data-role="extra-content"]');

        expect(getBodyChild(host, 'content')).not.toBeNull();
        expect(extraContent?.checkVisibility()).toBe(true);
        expect(host.querySelectorAll('slot')).toHaveLength(0);
    });

    it('SC-1008 a slot removed and re-added by a conditional re-render gets the same content nodes back', async () => {
        document.body.innerHTML = `
            <sc-conditional-slot-host show-extra>
                <span slot="extra" data-role="extra-content">extra</span>
            </sc-conditional-slot-host>`;
        await waitForBinding();

        /** @type {ConditionalSlotHost} */
        const host = document.querySelector('sc-conditional-slot-host');
        const extraContent = getPart(host, 'extra').querySelector(':scope > [data-role="extra-content"]');

        expect(extraContent).not.toBeNull();

        host.showExtra = false;
        await host.updateComplete;

        expect(extraContent.isConnected).toBe(false);

        host.showExtra = true;
        await host.updateComplete;

        expect(getPart(host, 'extra').querySelector(':scope > [data-role="extra-content"]')).toBe(extraContent);
        expect(extraContent.checkVisibility()).toBe(true);
        expect(host.querySelectorAll('[data-role="extra-content"]')).toHaveLength(1);
    });
});

describe('SlotCollectorMixin - Nested / Composed Components', () => {
    afterEach(() => {
        document.body.innerHTML = '';
    });

    it('SC-1101 a light component slotted inside another light component is collected and bound by its own collector', async () => {
        document.body.innerHTML = '<sc-nest-panel><sc-nest-box><span data-role="leaf">leaf</span></sc-nest-box></sc-nest-panel>';
        await waitForBinding();

        const panel = document.querySelector('sc-nest-panel');
        const box = getPart(panel, 'panel-body').querySelector(':scope > sc-nest-box');
        const leaf = getPart(box, 'box-body').querySelector(':scope > [data-role="leaf"]');

        expect(box).not.toBeNull();
        expect(leaf).not.toBeNull();
        expect(leaf.checkVisibility()).toBe(true);
        expect(getPart(box, 'box-body').textContent).not.toContain('box fallback');
        expect(getPart(box, 'box-footer').textContent.trim()).toBe('box footer fallback');
        expect(document.querySelectorAll('slot')).toHaveLength(0);
    });

    it('SC-1102 parent bindSlots does not consume <slot> placeholders rendered by a nested light child component', async () => {
        document.body.innerHTML = '<sc-nest-composite><span data-role="user-content">user</span></sc-nest-composite>';
        await waitForBinding();

        const composite = document.querySelector('sc-nest-composite');
        const box = composite.querySelector(':scope > sc-nest-box');
        const userContent = composite.querySelector('[data-role="user-content"]');

        expect(getPart(composite, 'composite-body').contains(userContent)).toBe(true);
        expect(box.contains(userContent)).toBe(false);
        expect(getPart(box, 'box-footer').textContent.trim()).toBe('box footer fallback');
        expect(document.querySelectorAll('slot')).toHaveLength(0);
    });

    it('SC-1103 nested component with same slot names as the parent does not steal parent slotted content', async () => {
        document.body.innerHTML = `
            <sc-nest-panel>
                <sc-nest-box><span slot="footer" data-role="box-footer-content">box footer</span></sc-nest-box>
                <span slot="footer" data-role="panel-footer-content">panel footer</span>
            </sc-nest-panel>`;
        await waitForBinding();

        const panel = document.querySelector('sc-nest-panel');
        const box = panel.querySelector('sc-nest-box');
        const panelFooter = getPart(panel, 'panel-footer');
        const boxFooter = getPart(box, 'box-footer');

        expect(panelFooter.querySelector(':scope > [data-role="panel-footer-content"]')).not.toBeNull();
        expect(panelFooter.querySelector('[data-role="box-footer-content"]')).toBeNull();
        expect(boxFooter.querySelector(':scope > [data-role="box-footer-content"]')).not.toBeNull();
        expect(boxFooter.querySelector('[data-role="panel-footer-content"]')).toBeNull();
    });

    it('SC-1104 sibling instances of the same component collect their own children independently', async () => {
        document.body.innerHTML = `
            <sc-nest-panel id="first"><span data-role="content">A</span></sc-nest-panel>
            <sc-nest-panel id="second"><span data-role="content">B</span></sc-nest-panel>`;
        await waitForBinding();

        const first = document.getElementById('first');
        const second = document.getElementById('second');

        expect(getPart(first, 'panel-body').textContent.trim()).toBe('A');
        expect(getPart(second, 'panel-body').textContent.trim()).toBe('B');
    });

    it("SC-1105 a light component rendered by the parent's own template (not user-slotted) binds its own slotted content correctly", async () => {
        document.body.innerHTML = '<sc-nest-composite><span>user</span></sc-nest-composite>';
        await waitForBinding();

        const box = document.querySelector('sc-nest-composite > sc-nest-box');
        const staticChild = getPart(box, 'box-body').querySelector(':scope > [data-role="static-child"]');

        expect(staticChild).not.toBeNull();
        expect(staticChild.checkVisibility()).toBe(true);
        expect(getPart(box, 'box-footer').textContent.trim()).toBe('box footer fallback');
    });

    it("SC-1106 three-level nesting (grandparent > parent > child) renders every level's content in the right slots", async () => {
        document.body.innerHTML = `
            <sc-nest-panel id="outer">
                <sc-nest-box>
                    <sc-nest-panel id="inner">
                        <span data-role="leaf">leaf</span>
                        <span slot="footer" data-role="inner-footer">inner footer</span>
                    </sc-nest-panel>
                    <span slot="footer" data-role="box-footer-content">box footer</span>
                </sc-nest-box>
            </sc-nest-panel>`;
        await waitForBinding();

        const outer = document.getElementById('outer');
        const box = getPart(outer, 'panel-body').querySelector(':scope > sc-nest-box');
        const inner = getPart(box, 'box-body').querySelector(':scope > #inner');

        expect(inner).not.toBeNull();
        expect(getPart(inner, 'panel-body').querySelector(':scope > [data-role="leaf"]')).not.toBeNull();
        expect(getPart(inner, 'panel-footer').querySelector(':scope > [data-role="inner-footer"]')).not.toBeNull();
        expect(getPart(box, 'box-footer').querySelector(':scope > [data-role="box-footer-content"]')).not.toBeNull();
        expect(getPart(outer, 'panel-footer').textContent.trim()).toBe('panel footer fallback');
        expect(document.querySelector('[data-role="leaf"]').checkVisibility()).toBe(true);
        expect(document.querySelectorAll('slot')).toHaveLength(0);
    });

    it.each([
        ['parent defined first', ['parent', 'child']],
        ['child defined first', ['child', 'parent']],
    ])('SC-1107 nested components work regardless of definition order (%s)', async (_label, order) => {
        const suffix = order.join('-');
        const tags = { parent: `sc-order-parent-${suffix}`, child: `sc-order-child-${suffix}` };
        document.body.innerHTML = `<${tags.parent}><${tags.child}><span data-role="leaf">leaf</span></${tags.child}></${tags.parent}>`;

        for (const kind of order) {
            defineElement(tags[kind], createBoxClass(kind));
        }
        await waitForBinding();

        const parent = document.querySelector(tags.parent);
        const child = getPart(parent, 'parent-body').querySelector(`:scope > ${tags.child}`);
        const leaf = getPart(child, 'child-body').querySelector(':scope > [data-role="leaf"]');

        expect(leaf).not.toBeNull();
        expect(leaf.checkVisibility()).toBe(true);
        expect(document.querySelectorAll('slot')).toHaveLength(0);
    });

    it('SC-1108 nested components work when the whole tree is created via document.createElement before connecting', async () => {
        const panel = document.createElement('sc-nest-panel');
        const box = document.createElement('sc-nest-box');
        const leaf = document.createElement('span');
        const footer = document.createElement('span');

        leaf.dataset.role = 'leaf';
        footer.slot = 'footer';
        footer.dataset.role = 'box-footer-content';
        box.append(leaf, footer);
        panel.append(box);
        document.body.append(panel);
        await waitForBinding();

        expect(getPart(panel, 'panel-body').querySelector(':scope > sc-nest-box')).toBe(box);
        expect(getPart(box, 'box-body').querySelector(':scope > [data-role="leaf"]')).toBe(leaf);
        expect(getPart(box, 'box-footer').querySelector(':scope > [data-role="box-footer-content"]')).toBe(footer);
        expect(leaf.checkVisibility()).toBe(true);
    });

    it("SC-1109 child component inside a parent's slot is never painted before the parent finishes binding", async () => {
        const sampler = sampleFrames(() => {
            const panel = document.querySelector('sc-nest-panel');
            const leaf = document.querySelector('[data-role="leaf"]');
            return Boolean(panel && isPaintedOutsideSlot(panel, leaf, 'panel-body'));
        });

        document.body.innerHTML = '<sc-nest-panel><sc-nest-box><span data-role="leaf">leaf</span></sc-nest-box></sc-nest-panel>';
        await waitFrames(3);
        sampler.stop();

        const leaf = document.querySelector('[data-role="leaf"]');

        expect(sampler.samples.length).toBeGreaterThan(0);
        expect(sampler.samples).not.toContain(true);
        expect(document.querySelector('sc-nest-box').checkVisibility()).toBe(true);
        expect(leaf.checkVisibility()).toBe(true);
    });

    // Obsolete with SlotCollectorMixin (no <slot> scanning, so no foreign slots to skip). See SC-1119 for rendering a slot twice.
    // it('SC-1110 a <slot> inside a not-yet-defined custom element in the template is skipped and left untouched', async () => {
    //     document.body.innerHTML = '<sc-undefined-wrapper-host><span data-role="user-content">user</span></sc-undefined-wrapper-host>';
    //     await waitForBinding();
    //
    //     const host = document.querySelector('sc-undefined-wrapper-host');
    //     const wrapper = host.querySelector(':scope > sc-undefined-wrapper');
    //     const userContent = host.querySelector('[data-role="user-content"]');
    //
    //     expect(getPart(host, 'own-body').contains(userContent)).toBe(true);
    //     expect(wrapper.contains(userContent)).toBe(false);
    //     expect(wrapper.querySelector(':scope > slot')?.textContent).toBe('wrapper fallback');
    // });

    it('SC-1111 renderSlot inside a defined custom element that is not a slot host renders the host content', async () => {
        document.body.innerHTML = '<sc-plain-wrapper-host><span data-role="user-content">user</span></sc-plain-wrapper-host>';
        await waitForBinding();

        const host = document.querySelector('sc-plain-wrapper-host');
        const wrapper = host.querySelector(':scope > sc-plain-wrapper');
        const userContent = wrapper.querySelector(':scope > [data-role="user-content"]');

        expect(userContent).not.toBeNull();
        expect(userContent.checkVisibility()).toBe(true);
        expect(wrapper.textContent).not.toContain('plain fallback');
        expect(host.querySelectorAll('slot')).toHaveLength(0);
    });

    // Superseded by SC-1120..SC-1123: with SlotCollectorMixin renderSlot can be forwarded into a nested slot host.
    // it('SC-1112 forwarding a host <slot> into a nested slot host is not supported: slotted content is not rendered (documents current limitation)', async () => {
    //     document.body.innerHTML = '<sc-forwarding-host><span data-role="user-content">user</span></sc-forwarding-host>';
    //     await waitForBinding();
    //
    //     const host = document.querySelector('sc-forwarding-host');
    //
    //     expect(host.querySelector('[data-role="user-content"]')).toBeNull();
    // });

    it("SC-1113 named slot content of the parent goes to the parent's named slot, not to the same-named slot of a template-rendered child", async () => {
        document.body.innerHTML = '<sc-named-composite><span slot="footer" data-role="user-footer">user footer</span></sc-named-composite>';
        await waitForBinding();

        const host = document.querySelector('sc-named-composite');
        const box = host.querySelector(':scope > sc-nest-box');
        const compositeFooter = getPart(host, 'composite-footer');
        const boxFooter = getPart(box, 'box-footer');

        expect(compositeFooter.querySelector(':scope > [data-role="user-footer"]')).not.toBeNull();
        expect(boxFooter.querySelector(':scope > [data-role="static-footer"]')).not.toBeNull();
        expect(boxFooter.querySelector('[data-role="user-footer"]')).toBeNull();
    });

    it("SC-1114 parent re-render keeps the nested child's bound content intact", async () => {
        document.body.innerHTML = '<sc-reactive-composite label="first"><span data-role="user-content">user</span></sc-reactive-composite>';
        await waitForBinding();

        /** @type {ReactiveComposite} */
        const host = document.querySelector('sc-reactive-composite');
        host.label = 'second';
        await host.updateComplete;
        await waitForBinding();

        const box = host.querySelector(':scope > sc-nest-box');

        expect(getPart(host, 'label').textContent).toBe('second');
        expect(getPart(box, 'box-body').querySelector(':scope > [data-role="static-child"]')).not.toBeNull();
        expect(getPart(host, 'composite-body').querySelector(':scope > [data-role="user-content"]')).not.toBeNull();
    });

    it('SC-1115 an unwrapped text binding passed into a nested host is not supported: updates do not reach the slot (documents current limitation)', async () => {
        document.body.innerHTML = '<sc-text-binding-host label="first"></sc-text-binding-host>';
        await waitForBinding();

        /** @type {TextBindingHost} */
        const host = document.querySelector('sc-text-binding-host');
        const box = host.querySelector(':scope > sc-nest-box');

        expect(getPart(box, 'box-body').textContent.trim()).toBe('first');

        host.label = 'second';
        await host.updateComplete;
        await waitForBinding();

        // Wrap dynamic content in an element instead; see SC-1116 and the Slot Support guide.
        expect(getPart(box, 'box-body').textContent.trim()).toBe('first');
    });

    it('SC-1116 an element with a binding passed as child content into a nested host renders and updates inside the slot', async () => {
        document.body.innerHTML = '<sc-element-binding-host label="first"></sc-element-binding-host>';
        await waitForBinding();

        /** @type {ElementBindingHost} */
        const host = document.querySelector('sc-element-binding-host');
        const box = host.querySelector(':scope > sc-nest-box');
        const bound = getPart(box, 'box-body').querySelector(':scope > [data-role="bound"]');

        expect(bound.textContent).toBe('first');

        host.label = 'second';
        await host.updateComplete;
        await waitForBinding();

        expect(bound.textContent).toBe('second');
        expect(getPart(box, 'box-body').contains(bound)).toBe(true);
    });

    it('SC-1117 an unwrapped dynamic list passed into a nested host is not supported: new items do not reach the slot (documents current limitation)', async () => {
        document.body.innerHTML = '<sc-list-host></sc-list-host>';
        await waitForBinding();

        /** @type {ListHost} */
        const host = document.querySelector('sc-list-host');
        const box = host.querySelector(':scope > sc-nest-box');
        const getBodyItems = () => Array.from(getPart(box, 'box-body').querySelectorAll(':scope > [data-role="item"]'), el => el.textContent);

        expect(getBodyItems()).toEqual(['a', 'b']);

        host.items = ['a', 'b', 'c'];
        await host.updateComplete;
        await waitForBinding();

        // Wrap dynamic content in an element instead; see SC-1118 and the Slot Support guide.
        expect(getBodyItems()).toEqual(['a', 'b']);
    });

    it('SC-1118 a dynamic list wrapped in an element inside a nested host keeps new items inside the slot', async () => {
        document.body.innerHTML = '<sc-wrapped-list-host></sc-wrapped-list-host>';
        await waitForBinding();

        /** @type {WrappedListHost} */
        const host = document.querySelector('sc-wrapped-list-host');
        const box = host.querySelector(':scope > sc-nest-box');
        const list = getPart(box, 'box-body').querySelector(':scope > [data-role="list"]');
        const getListItems = () => Array.from(list.querySelectorAll(':scope > [data-role="item"]'), el => el.textContent);

        expect(getListItems()).toEqual(['a', 'b']);

        host.items = ['a', 'b', 'c'];
        await host.updateComplete;
        await waitForBinding();

        expect(getListItems()).toEqual(['a', 'b', 'c']);
        expect(box.querySelectorAll('[data-role="item"]')).toHaveLength(3);
    });

    it('SC-1119 rendering the same slot twice shows the content only at the last position; the earlier position stays empty (documents current limitation)', async () => {
        document.body.innerHTML = '<sc-duplicate-slot-host><span data-role="user-content">user</span></sc-duplicate-slot-host>';
        await waitForBinding();

        const host = document.querySelector('sc-duplicate-slot-host');
        const userContent = host.querySelector('[data-role="user-content"]');

        // A node can only be in one place, so it ends up at the last renderSlot call.
        expect(getPart(host, 'second').contains(userContent)).toBe(true);
        expect(getPart(host, 'first').textContent.trim()).toBe('');
        expect(host.querySelectorAll('[data-role="user-content"]')).toHaveLength(1);
    });

    it('SC-1120 content forwarded with renderSlot into a nested slot host renders in its slot and survives parent re-renders and re-creation of the nested host', async () => {
        document.body.innerHTML = '<sc-forwarding-host><span data-role="user-content">user</span></sc-forwarding-host>';
        await waitForBinding();

        /** @type {ForwardingHost} */
        const host = document.querySelector('sc-forwarding-host');
        const getBox = () => host.querySelector(':scope > sc-nest-box');
        const content = getBodyChild(getBox(), 'user-content');

        expect(content?.checkVisibility()).toBe(true);

        host.requestUpdate();
        await host.updateComplete;
        await waitForBinding();

        expect(getBodyChild(getBox(), 'user-content')).toBe(content);

        const firstBox = getBox();
        host.showInner = false;
        await host.updateComplete;

        expect(getBox()).toBeNull();

        host.showInner = true;
        await host.updateComplete;
        await waitForBinding();

        expect(getBox()).not.toBe(firstBox);
        expect(getBodyChild(getBox(), 'user-content')).toBe(content);
        expect(host.querySelectorAll('[data-role="user-content"]')).toHaveLength(1);
    });

    it('SC-1121 a static fallback forwarded with renderSlot into a nested slot host is rendered in its slot', async () => {
        document.body.innerHTML = '<sc-forwarding-host></sc-forwarding-host>';
        await waitForBinding();

        /** @type {ForwardingHost} */
        const host = document.querySelector('sc-forwarding-host');
        const getBox = () => host.querySelector(':scope > sc-nest-box');

        expect(getPart(getBox(), 'box-body').textContent.trim()).toBe('forward fallback');

        host.showInner = false;
        await host.updateComplete;
        host.showInner = true;
        await host.updateComplete;
        await waitForBinding();

        expect(getPart(getBox(), 'box-body').textContent.trim()).toBe('forward fallback');
        expect(getPart(getBox(), 'box-footer')).not.toBeNull();
    });

    it('SC-1122 a dynamic fallback wrapped in an element and forwarded into a nested slot host keeps updating', async () => {
        document.body.innerHTML = '<sc-dynamic-forwarding-host wrapped label="first"></sc-dynamic-forwarding-host>';
        await waitForBinding();

        /** @type {DynamicForwardingHost} */
        const host = document.querySelector('sc-dynamic-forwarding-host');
        const box = host.querySelector(':scope > sc-nest-box');
        const bodyText = () => getPart(box, 'box-body')?.textContent.trim();

        expect(bodyText()).toBe('first');

        for (const label of ['second', '', 'third']) {
            host.label = label;
            await host.updateComplete;

            expect(bodyText()).toBe(label);
        }

        expect(getPart(box, 'box-footer')).not.toBeNull();
    });

    it('SC-1123 an unwrapped dynamic fallback forwarded into a nested slot host is not supported: updates are lost and clearing it removes the nested host parts (documents current limitation)', async () => {
        const errors = spyExternalChangeErrors();

        try {
            document.body.innerHTML = '<sc-dynamic-forwarding-host label="first"></sc-dynamic-forwarding-host>';
            await waitForBinding();

            /** @type {DynamicForwardingHost} */
            const host = document.querySelector('sc-dynamic-forwarding-host');
            const box = host.querySelector(':scope > sc-nest-box');

            expect(getPart(box, 'box-body').textContent.trim()).toBe('first');

            host.label = 'second';
            await host.updateComplete;

            expect(getPart(box, 'box-body').textContent.trim()).toBe('first');

            host.label = '';
            await host.updateComplete;

            // Wrap dynamic fallback in an element instead; see SC-1122 and the Slot Support guide.
            expect(getPart(box, 'box-body')).toBeNull();
            expect(getPart(box, 'box-footer')).toBeNull();
        } finally {
            errors.restore();
        }
    });

    it('SC-1124 an unwrapped dynamic list growing inside a nested slot host reports a single external slot change error', async () => {
        const errors = spyExternalChangeErrors();

        try {
            document.body.innerHTML = '<sc-list-host></sc-list-host>';
            await waitForBinding();

            /** @type {ListHost} */
            const host = document.querySelector('sc-list-host');
            host.items = ['a', 'b', 'c'];
            await host.updateComplete;
            await waitForBinding();
            host.items = ['a', 'b', 'c', 'd'];
            await host.updateComplete;
            await waitForBinding();

            expect(errors.messages).toHaveLength(1);
            expect(errors.messages[0]).toContain('<sc-nest-box> content changed after slot collection');
        } finally {
            errors.restore();
        }
    });

    it('SC-1125 clearing an unwrapped dynamic fallback forwarded into a nested slot host reports an external slot change error', async () => {
        const errors = spyExternalChangeErrors();

        try {
            document.body.innerHTML = '<sc-dynamic-forwarding-host label="first"></sc-dynamic-forwarding-host>';
            await waitForBinding();

            /** @type {DynamicForwardingHost} */
            const host = document.querySelector('sc-dynamic-forwarding-host');
            host.label = '';
            await host.updateComplete;
            await waitForBinding();

            expect(errors.messages).toHaveLength(1);
            expect(errors.messages[0]).toContain('<sc-nest-box> content changed after slot collection');
        } finally {
            errors.restore();
        }
    });

    it('SC-1126 static forwarding, wrapped dynamic content and own conditional slots do not report an external slot change error', async () => {
        const errors = spyExternalChangeErrors();

        try {
            document.body.innerHTML = `
                <sc-forwarding-host><span data-role="user-content">user</span></sc-forwarding-host>
                <sc-dynamic-forwarding-host wrapped label="first"></sc-dynamic-forwarding-host>
                <sc-wrapped-list-host></sc-wrapped-list-host>
                <sc-conditional-slot-host show-extra><span slot="extra">extra</span></sc-conditional-slot-host>`;
            await waitForBinding();

            /** @type {ForwardingHost} */
            const forwarding = document.querySelector('sc-forwarding-host');
            /** @type {DynamicForwardingHost} */
            const dynamic = document.querySelector('sc-dynamic-forwarding-host');
            /** @type {WrappedListHost} */
            const list = document.querySelector('sc-wrapped-list-host');
            /** @type {ConditionalSlotHost} */
            const conditional = document.querySelector('sc-conditional-slot-host');

            forwarding.requestUpdate();
            forwarding.showInner = false;
            await forwarding.updateComplete;
            forwarding.showInner = true;
            dynamic.label = '';
            list.items = ['a', 'b', 'c'];
            conditional.showExtra = false;
            await waitForBinding();
            dynamic.label = 'second';
            conditional.showExtra = true;
            await waitForBinding();

            expect(errors.messages).toEqual([]);
        } finally {
            errors.restore();
        }
    });
});

function isFallbackPainted(host) {
    const body = host ? getPart(host, 'box-body') : null;
    return Boolean(body?.checkVisibility() && body.textContent.includes('box fallback'));
}

function isPaintedOutsideSlot(host, node, bodyRole = 'box-body') {
    if (!node?.checkVisibility()) return false;
    return !getPart(host, bodyRole)?.contains(node);
}

describe('SlotCollectorMixin - Flicker / Visual Stability', () => {
    afterEach(() => {
        document.body.innerHTML = '';
    });

    it('SC-1301 with the :not(:defined) CSS loaded, the host and its children are not visible before the element is defined', async () => {
        const style = injectNotDefinedStyle();

        try {
            const tag = uniqueTag();
            document.body.innerHTML = `<${tag}><span data-role="content">content</span></${tag}>`;

            const host = document.querySelector(tag);
            const content = host.querySelector('[data-role="content"]');

            expect(host.checkVisibility()).toBe(false);
            expect(content.checkVisibility()).toBe(false);

            defineElement(tag, createLifeBoxClass());
            await waitForBinding();

            expect(getBodyChild(host, 'content')?.checkVisibility()).toBe(true);
        } finally {
            style.remove();
        }
    });

    it('SC-1302 without the :not(:defined) CSS, raw children are visible before the element is defined (documents the CSS requirement)', () => {
        const tag = uniqueTag();
        document.body.innerHTML = `<${tag}><span data-role="content">content</span></${tag}>`;

        expect(document.querySelector('[data-role="content"]').checkVisibility()).toBe(true);
    });

    it('SC-1303 after upgrade, slotted children are never painted outside their slot', async () => {
        const tag = uniqueTag();
        document.body.innerHTML = `<${tag}><span data-role="content">content</span></${tag}>`;

        const host = document.querySelector(tag);
        const content = host.querySelector('[data-role="content"]');
        const sampler = sampleFrames(() => isPaintedOutsideSlot(host, content));

        defineElement(tag, createLifeBoxClass());

        await waitFrames(3);
        sampler.stop();

        expect(sampler.samples.length).toBeGreaterThan(0);
        expect(sampler.samples).not.toContain(true);
        expect(getBodyChild(host, 'content')?.checkVisibility()).toBe(true);
    });

    it('SC-1304 binding completes before the next animation frame (no painted frame between connecting and binding)', async () => {
        const host = document.createElement('sc-life-box');
        host.append(createSpan('content'));
        document.body.append(host);

        await nextFrame();

        expect(getBodyChild(host, 'content')).not.toBeNull();
    });

    it('SC-1305 slot fallback content is never painted when matching slotted content exists', async () => {
        const sampler = sampleFrames(() => isFallbackPainted(document.querySelector('sc-life-box')));

        document.body.innerHTML = '<sc-life-box><span data-role="content">content</span></sc-life-box>';
        await waitFrames(3);
        sampler.stop();

        expect(sampler.samples.length).toBeGreaterThan(0);
        expect(sampler.samples).not.toContain(true);
    });

    it('SC-1306 raw <slot> placeholders are never present in a painted frame', async () => {
        const sampler = sampleFrames(() => document.querySelectorAll('sc-life-box slot').length);

        document.body.innerHTML = '<sc-life-box><span data-role="content">content</span></sc-life-box>';
        await waitFrames(3);
        sampler.stop();

        expect(sampler.samples.length).toBeGreaterThan(0);
        expect(sampler.samples.every(count => count === 0)).toBe(true);
    });

    it('SC-1307 element defined before parsing: children arriving while the page is still parsed are never painted outside their slot', async () => {
        const { win, doc } = await openParsingFrame();

        doc.write('<sc-parse-box id="host">');
        const host = doc.getElementById('host');
        await nextFrame(win);

        doc.write('<span data-role="content">content</span>');
        const content = doc.querySelector('[data-role="content"]');
        const sampler = sampleFrames(() => isPaintedOutsideSlot(host, content), win);
        await waitFrames(2, win);

        doc.write('</sc-parse-box></body></html>');
        doc.close();
        await waitFrames(2, win);
        sampler.stop();

        expect(sampler.samples).not.toContain(true);
    });

    it('SC-1308 element defined before parsing: content is bound once parsing completes and the fallback is never painted', async () => {
        const { win, doc } = await openParsingFrame();

        doc.write('<sc-parse-box id="host">');
        const host = doc.getElementById('host');
        const sampler = sampleFrames(() => isFallbackPainted(host), win);
        await nextFrame(win);

        doc.write('<span data-role="content">content</span>');
        await nextFrame(win);

        doc.write('</sc-parse-box></body></html>');
        doc.close();
        await waitFrames(2, win);
        sampler.stop();

        const content = doc.querySelector('[data-role="content"]');

        expect(getPart(host, 'box-body').contains(content)).toBe(true);
        expect(content.checkVisibility()).toBe(true);
        expect(sampler.samples).not.toContain(true);
    });
});

/*
TEST CASES FOR SLOT COLLECTOR MIXIN
(applied mandatorily through LightComponentBase -> every light component inherits this behavior)

COLLECTION TIMING / LIFECYCLE
[x] SC-101 upgrading an element that is already in the DOM with children binds those children into its slots
[x] SC-102 an element created via document.createElement binds children appended before connecting
[x] SC-103 an element created via document.createElement binds children set via innerHTML before connecting
[x] SC-104 a host without children renders fallbacks without errors and reports no projected content
[x] SC-105 removing and re-appending a bound host does not duplicate or rebind its content
[x] SC-106 moving a bound host to another parent keeps its content intact
[x] SC-107 an element upgraded in a disconnected tree binds both its initial children and children added before connecting
[x] SC-108 children appended after binding are not moved into slots (documents current behavior)
[x] SC-109 slotted content is in place as soon as host.updateComplete resolves
[-] SC-110 'first-render' fires before slots are bound
[x] SC-111 removing the host before binding completes and re-appending it later still binds content once
[x] SC-112 children appended synchronously right after connecting are bound (same sequence as parsing an already-defined element)
[x] SC-113 moving the host to another parent before binding completes binds content once in the new position
[x] SC-114 slotted content is already in place when 'first-render' fires
[x] SC-115 children appended after binding report a single external slot change error

COLLECTION / CLASSIFICATION
[x] SC-201 while the document is parsing, children stay in place untouched and the host is hidden by the collecting state (parse-time waiting period only; see SC-1307)
[x] SC-202 text nodes stay in the host while the document is parsing and are moved into the slot on classification
[x] SC-203 whitespace-only text nodes are removed from the DOM and are not part of slotted()
[x] SC-204 non-whitespace text nodes keep their position relative to elements in the default slot (slot order itself: SC-1401)
[x] SC-205 comment nodes are not collected and remain in the host light DOM
[x] SC-206 the collecting state is set from construction and removed after the first render
[x] SC-207 element hidden by the user (hidden attribute) stays invisible after classification
[x] SC-208 collected elements are no longer children of the host in the first willUpdate

TEXTCONTENT / INNERHTML (native: the collector does not modify children before classification)
[x] SC-301 textContent while the document is parsing returns the source text (text nodes are not detached)
[x] SC-302 innerHTML while the document is parsing returns the source markup unchanged (including a user-authored hidden attribute)
[x] SC-303 an ancestor's innerHTML while the document is parsing serializes a nested host's source markup
[x] SC-304 a component that reads a nested host's markup while the document is parsing and re-renders it shows the content
[x] SC-305 textContent and innerHTML of a host whose children are not collected yet (not connected) return its children
[x] SC-306 textContent after classification returns the rendered textContent
[x] SC-307 innerHTML after classification returns the rendered innerHTML
[x] SC-308 text assigned with textContent before connecting is collected into the default slot
[x] SC-309 markup assigned with innerHTML before connecting is collected into its slots
[x] SC-310 the same host returns the source content while the document is parsing and the rendered content after classification
[x] SC-311 a host whose template has its own text returns the source content before connecting and the rendered content after it
[x] SC-312 a host without content returns an empty textContent before connecting and the rendered fallback after it
[x] SC-313 children removed from the host while the document is parsing are not slotted

DEFAULT / NAMED SLOT BINDING (rendering the same slot twice: SC-1119)
[x] SC-401 nodes without a slot attribute are rendered by renderSlot() for the default slot
[x] SC-402 an element with slot="default" goes to the default slot; renderSlot() and renderSlot('default') are the same slot
[x] SC-403 nodes with slot="x" are rendered by renderSlot('x')
[x] SC-404 the slot attribute is removed from bound elements
[x] SC-405 multiple nodes for the same slot keep their source order
[x] SC-406 renderSlot renders its fallback for a slot without collected nodes
[x] SC-407 a slot without collected nodes and without a fallback renders nothing
[x] SC-408 text nodes always go to the default slot
[x] SC-409 a template that never calls renderSlot drops all collected children (the mixin is mandatory; nodes never passed to renderSlot: SC-1503)
[x] SC-410 a renderSlot call inside another slot's fallback renders its own content or fallback
[x] SC-411 <slot> elements in the slotted content are rendered as is, not treated as placeholders

TEMPLATE ELEMENT SUPPORT
[x] SC-501 the content of a <template> is expanded into the default slot
[x] SC-502 the content of a <template slot="x"> is expanded into the named slot
[x] SC-503 the template's slot wins; slot attributes of elements inside the template are ignored and kept as is
[x] SC-504 comment nodes inside a template are not collected
[x] SC-505 whitespace-only text nodes inside a template are kept as content (the template content is used as is)
[x] SC-506 an empty <template> empties its slot on purpose: no fallback is rendered and hasSlotted returns true
[x] SC-507 the <template> element itself is not rendered
[x] SC-508 custom elements inside a template are inert until rendered and upgraded once rendered in the host

PROP ATTRIBUTE SUPPORT
[x] SC-601 an element with prop="x" is assigned to the property and not slotted
[x] SC-602 the prop and slot attributes are removed from the assigned element
[x] SC-603 a String property receives the serialized markup of the element, including the element itself
[x] SC-604 a property without a String type receives the element itself
[x] SC-605 <template prop="x"> with a String property receives its content serialized, without the template itself
[x] SC-606 <template prop="x"> with a non-String property receives the array of its content nodes
[x] SC-607 prop pointing to a non-existent property silently drops the node
[x] SC-608 prop pointing to a plain (non-reactive) field is treated as a String property (Lit's default type) and receives serialized markup
[x] SC-609 prop elements are not part of slotted() or renderSlot() content
[x] SC-610 prop takes precedence over slot when both attributes exist

VALIDATENODE OVERRIDE (removed in SlotCollectorMixin: the mixin does not filter nodes; consumers filter what they read from slotted())
[-] SC-701 default validateNode accepts every node
[-] SC-702 validateNode receives (node, slotName) with the resolved slot name ('default' when absent)
[-] SC-703 nodes rejected by validateNode are not rendered
[-] SC-704 when all nodes of a slot are rejected, the slot renders its fallback
[-] SC-705 validateNode is called for text nodes as well as elements
[-] SC-706 slot attribute is already removed from the element when validateNode is called

AFTERSLOTSBINDED HOOK (removed in SlotCollectorMixin: replaced by Lit's willUpdate / firstUpdated, see SC-15xx)
[-] SC-801 afterSlotsBinded is called exactly once after binding
[-] SC-802 afterSlotsBinded(true) when any node was collected
[-] SC-803 afterSlotsBinded(false) when no node was collected
[-] SC-804 afterSlotsBinded receives true even if every node was rejected by validateNode or consumed by prop (current behavior)
[-] SC-805 bound content is in the DOM when afterSlotsBinded runs

BINDSLOTS (PROTECTED API) (removed in SlotCollectorMixin: templates call renderSlot() instead)
[-] SC-901 bindSlots called with no argument does not throw and renders fallbacks
[-] SC-902 subclass overriding bindSlots and calling super keeps standard behavior

LIT UPDATES AFTER BINDING
[x] SC-1001 slotted content stays in place, once, after property updates and requestUpdate
[-] SC-1002 a <slot> rendered conditionally after the first update is not bound: it stays as a raw <slot> (documents current limitation)
[-] SC-1003 a bound <slot> removed by a conditional re-render loses its content and does not get it back (documents current limitation)
[x] SC-1004 slotted nodes are moved, not cloned: identity and event listeners added before binding are kept
[x] SC-1005 attribute and text bindings on and inside the slot container update without disturbing slotted content
[x] SC-1006 a binding inside slot fallback content (combo-box no-options pattern) keeps updating when the fallback is used, and is ignored when content is slotted
[x] SC-1007 a slot rendered conditionally after the first update shows its collected content
[x] SC-1008 a slot removed and re-added by a conditional re-render gets the same content nodes back

NESTED / COMPOSED COMPONENTS
[x] SC-1101 a light component slotted inside another light component is collected and bound by its own collector
[x] SC-1102 parent bindSlots does not consume <slot> placeholders rendered by a nested light child component
[x] SC-1103 nested component with same slot names as the parent does not steal parent slotted content
[x] SC-1104 sibling instances of the same component collect their own children independently
[x] SC-1105 a light component rendered by the parent's own template (not user-slotted) binds its own slotted content correctly
[x] SC-1106 three-level nesting (grandparent > parent > child) renders every level's content in the right slots
[x] SC-1107 nested components work regardless of definition order (parent defined first / child defined first)
[x] SC-1108 nested components work when the whole tree is created via document.createElement before connecting
[x] SC-1109 child component inside a parent's slot is never painted before the parent finishes binding
[-] SC-1110 a <slot> inside a not-yet-defined custom element in the template is skipped and left untouched
[x] SC-1111 renderSlot inside a defined custom element that is not a slot host renders the host content
[-] SC-1112 forwarding a host <slot> into a nested slot host is not supported: slotted content is not rendered (documents current limitation)
[x] SC-1113 named slot content of the parent goes to the parent's named slot, not to the same-named slot of a template-rendered child
[x] SC-1114 parent re-render keeps the nested child's bound content intact
[x] SC-1115 an unwrapped text binding passed into a nested host is not supported: updates do not reach the slot (documents current limitation)
[x] SC-1116 an element with a binding passed as child content into a nested host renders and updates inside the slot
[x] SC-1117 an unwrapped dynamic list passed into a nested host is not supported: new items do not reach the slot (documents current limitation)
[x] SC-1118 a dynamic list wrapped in an element inside a nested host keeps new items inside the slot
[x] SC-1119 rendering the same slot twice shows the content only at the last position; the earlier position stays empty (documents current limitation)
[x] SC-1120 content forwarded with renderSlot into a nested slot host renders in its slot and survives parent re-renders and re-creation of the nested host
[x] SC-1121 a static fallback forwarded with renderSlot into a nested slot host is rendered in its slot
[x] SC-1122 a dynamic fallback wrapped in an element and forwarded into a nested slot host keeps updating
[x] SC-1123 an unwrapped dynamic fallback forwarded into a nested slot host is not supported: updates are lost and clearing it removes the nested host parts (documents current limitation)
[x] SC-1124 an unwrapped dynamic list growing inside a nested slot host reports a single external slot change error
[x] SC-1125 clearing an unwrapped dynamic fallback forwarded into a nested slot host reports an external slot change error
[x] SC-1126 static forwarding, wrapped dynamic content and own conditional slots do not report an external slot change error

MIXIN APPLICATION / COMPOSITION
[ ] SC-1201 mixin works through LightComponentBase together with PropValidatorMixin (mixins order)
[ ] SC-1202 mixin applied directly to a bare LitElement subclass works without LightComponentBase
[ ] SC-1203 component without any slotted children behaves identically to a component without the mixin

FLICKER / VISUAL STABILITY
[x] SC-1301 with the :not(:defined) CSS loaded, the host and its children are not visible before the element is defined
[x] SC-1302 without the :not(:defined) CSS, raw children are visible before the element is defined (documents the CSS requirement)
[x] SC-1303 after upgrade, slotted children are never painted outside their slot
[x] SC-1304 binding completes before the next animation frame (no painted frame between connecting and binding)
[x] SC-1305 slot fallback content is never painted when matching slotted content exists
[x] SC-1306 raw <slot> placeholders are never present in a painted frame
[x] SC-1307 element defined before parsing: children arriving while the page is still parsed are never painted outside their slot
[x] SC-1308 element defined before parsing: content is bound once parsing completes and the fallback is never painted

SLOTTED() / HASSLOTTED() API
[ ] SC-1401 slotted() without an argument returns the default slot nodes (ordering with text nodes: SC-204)
[ ] SC-1402 slotted(name) returns only the nodes with slot="name", without their slot attribute
[ ] SC-1403 slotted() returns an empty array for a slot without content and for an unknown slot name
[ ] SC-1404 slotted() returns a copy: changing the returned array affects neither later slotted() calls nor renderSlot()
[ ] SC-1405 slotted() returns the same node identities that renderSlot() renders
[ ] SC-1406 <template> children are returned expanded by slotted(); the template element itself is not included
[ ] SC-1407 hasSlotted() is true for default and named slots with content, false for empty and unknown slots
[ ] SC-1408 hasSlotted() is false when the host contains only whitespace text and comments
[ ] SC-1409 hasSlotted() is false for a slot whose only elements were consumed by prop

LIFECYCLE USAGE (DATA CONSUMERS)
[ ] SC-1501 slotted() and hasSlotted() already return the collected content in the first willUpdate, before the first render
[ ] SC-1502 a property assigned from slotted() in the first willUpdate is rendered by the first render (no extra update)
[ ] SC-1503 nodes consumed as data and never passed to renderSlot() are not in the rendered DOM
[ ] SC-1504 slotted() keeps returning the same nodes in later updates (collection is not repeated)
[ ] SC-1505 children appended after the first update are not added to slotted() or hasSlotted()
[ ] SC-1506 rendered slot content is in place in firstUpdated
[ ] SC-1507 a host without children has hasSlotted() false in the first willUpdate and keeps properties assigned before connecting

SMOKE TESTS (planned — separate suite, not component tests)
Run against the built `dist` bundles after `npm run build` (e.g. at the end of prepublishOnly), loading real HTML pages.
[ ] SM-01 IIFE loaded with a classic script in <head> (README setup): select-box options, text-area initial value and default/named slot content of components parsed afterwards are bound
[ ] SM-02 IIFE loaded at the end of <body> (components upgraded after parsing) binds the same content
[ ] SM-03 ESM bundle via importmap + <script type="module"> (README setup) binds the same content
[ ] SM-04 IIFE exposes window.CustomUI with the documented exports (LightComponentBase, html, component classes)
[ ] SM-05 page streamed in chunks from a slow server with IIFE in <head>: raw children are never painted outside their slot while parsing (real-network counterpart of SC-1307)
[ ] SM-06 the library's :not(:defined) CSS rule (src/styles, as shipped to users) hides components and their children until they are defined
[ ] SM-07 nested slot hosts on an IIFE page (select-box with custom-optgroup > custom-option) render all options
[ ] SM-08 <template prop="..."> content on an IIFE page is assigned to the property (e.g. text-area description)
*/
