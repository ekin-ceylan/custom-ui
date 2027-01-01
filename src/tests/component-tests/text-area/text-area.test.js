import TextArea from '../../../components/text-area/text-area.js';
import { getLocale, setLocale } from '../../../i18n/locale.js';

defineElement('text-area', TextArea);

describe('PROP-101 Property content binding', () => {
    it('PROP-101 serializes template content while preserving whitespace and dropping comments', async () => {
        const fixture = await initTestFixture('<text-area label="Description"><template prop="value"> Hello <strong>world</strong><!-- dropped --> ! </template></text-area>');
        await fixture.host.updateComplete;

        expect(fixture.host.value).toBe(' Hello <strong>world</strong> ! ');
        expect(fixture.input.value).toBe(' Hello <strong>world</strong> ! ');
    });

    it('PROP-102 serializes a regular element without collector attributes and gives prop precedence', async () => {
        const fixture = await initTestFixture('<text-area label="Description"><div prop="value" slot="description" data-test="content">Hello</div></text-area>');
        await fixture.host.updateComplete;

        expect(fixture.host.value).toBe('<div data-test="content">Hello</div>');
        expect(fixture.input.value).toBe('<div data-test="content">Hello</div>');
    });

    it('PROP-103 preserves node binding for an Object property', async () => {
        const fixture = await initTestFixture('<text-area label="Description"><strong prop="description">Hello</strong></text-area>');
        await fixture.host.updateComplete;

        expect(fixture.host.description).toBeInstanceOf(HTMLElement);
        expect(fixture.host.querySelector('[data-role="description"] strong')).toBe(fixture.host.description);
    });

    it('PROP-104 preserves template node arrays across renders for an Object property', async () => {
        const fixture = await initTestFixture('<text-area label="Description"><template prop="description">Hello <strong>world</strong></template></text-area>');
        await fixture.host.updateComplete;
        const nodes = fixture.host.description;

        expect(Array.isArray(nodes)).toBe(true);
        expect(nodes).toHaveLength(2);
        fixture.host.requestUpdate();
        await fixture.host.updateComplete;

        expect(fixture.host.description).toBe(nodes);
        expect(fixture.host.querySelector('[data-role="description"]').textContent).toBe('Hello world');
    });

    it('PROP-105 decodes escaped text when serializing template content for a String property', async () => {
        const fixture = await initTestFixture('<text-area label="Description"><template prop="value">&lt;p&gt;Hello &amp; world&lt;/p&gt;</template></text-area>');
        await fixture.host.updateComplete;

        expect(fixture.host.value).toBe('<p>Hello & world</p>');
        expect(fixture.input.value).toBe('<p>Hello & world</p>');
    });

    it.each([
        ['template', '<template prop="value">a<!-- note -->b</template>', 'ab'],
        ['template nested element', '<template prop="value"><span>a<!-- note -->b</span></template>', '<span>ab</span>'],
        ['root element', '<span prop="value">a<!-- note -->b</span>', '<span>ab</span>'],
    ])('PROP-106 drops comments from %s prop content', async (_name, markup, expected) => {
        const fixture = await initTestFixture(`<text-area label="Description">${markup}</text-area>`);
        await fixture.host.updateComplete;

        expect(fixture.host.value).toBe(expected);
        expect(fixture.input.value).toBe(expected);
    });

    it('PROP-107 keeps escaped comment text from prop content as literal text', async () => {
        const fixture = await initTestFixture('<text-area label="Description"><template prop="value">a&lt;!-- note --&gt;b</template></text-area>');
        await fixture.host.updateComplete;

        expect(fixture.host.value).toBe('a<!-- note -->b');
        expect(fixture.input.value).toBe('a<!-- note -->b');
    });
});

describe('CONTRACT-201 Component contract', () => {
    afterEach(() => {
        document.body.innerHTML = '';
    });

    it('CONTRACT-201 reports a missing label when the component is connected', async () => {
        const host = document.createElement('text-area');
        const errors = [];
        const onError = event => {
            if (event.error?.message === "text-area: 'label' attribute must be set.") {
                event.preventDefault();
                errors.push(event.error);
            }
        };
        window.addEventListener('error', onError);
        try {
            document.body.appendChild(host);
            host.label = 'Description';
            await host.updateComplete;
            expect(errors).toHaveLength(1);
        } finally {
            window.removeEventListener('error', onError);
        }
    });

    it('CONTRACT-202 rejects clearing the label after the initial render', async () => {
        const fixture = await initTestFixture('<text-area label="Description"></text-area>');
        fixture.host.label = '';
        await expect(fixture.host.updateComplete).rejects.toThrow("text-area: 'label' attribute must be set.");
    });
});

describe('VALID-301 Validation', () => {
    /** @type {import('../../types.js').TestFixture<HTMLTextAreaElement>} */
    let fixture;

    beforeEach(async () => {
        fixture = await initTestFixture('<text-area label="Description" required minlength="3" maxlength="5"></text-area>');
    });

    it('VALID-301 shows a required error when value is cleared after interaction', async () => {
        await fixture.user.type(fixture.input, 'x');
        await fixture.user.clear(fixture.input);
        await fixture.user.tab();

        expect(fixture.input.validity.valueMissing).toBe(true);
        expect(fixture.error).not.toBeNull();
        expect(fixture.error.textContent.trim()).toContain('zorunludur');
    });

    it('VALID-302 shows a minlength error on blur when below the minimum', async () => {
        await fixture.user.type(fixture.input, 'a');
        await fixture.user.tab();

        expect(fixture.error).not.toBeNull();
        expect(fixture.error.textContent.trim()).toContain('en az');
    });

    it('VALID-303 prevents typing beyond maxlength without showing an error', async () => {
        await fixture.user.type(fixture.input, 'abcdef');
        await fixture.user.tab();

        expect(fixture.input.value).toBe('abcde');
        expect(fixture.error).toBeNull();
    });

    it('VALID-304 does not show validation while the field is valid', async () => {
        await fixture.user.type(fixture.input, 'abc');

        expect(fixture.error).toBeNull();
    });

    it('VALID-305 clears the error after editing an invalid field back to valid', async () => {
        await fixture.user.type(fixture.input, 'a');
        await fixture.user.tab();
        expect(fixture.error).not.toBeNull();

        fixture.input.focus();
        await fixture.user.type(fixture.input, 'bc');
        await fixture.user.tab();

        expect(fixture.error).toBeNull();
    });

    it('VALID-306 defers a programmatic maxlength error and clears it when valid', async () => {
        fixture = await initTestFixture('<text-area label="Description" maxlength="5"></text-area>');
        fixture.host.value = '123456';
        await fixture.host.updateComplete;

        expect(fixture.input.value).toBe('123456');
        expect(fixture.error).toBeNull();
        expect(fixture.host.checkValidity()).toBe(false);
        await fixture.host.updateComplete;
        expect(fixture.error).not.toBeNull();

        fixture.host.value = '1234';
        await fixture.host.updateComplete;
        await new Promise(resolve => requestAnimationFrame(resolve));
        await fixture.host.updateComplete;
        expect(fixture.error).toBeNull();
    });
});

describe('COUNT-401 Character counter', () => {
    it.each([
        ['tr', '', 'Karakter sayısı'],
        ['tr', 'maxlength="5"', 'Karakter sayısı'],
        ['en', '', 'Character count'],
        ['en', 'maxlength="5"', 'Character count'],
    ])('COUNT-401 renders the localized counter title for %s with %s', async (lang, maxAttr, title) => {
        const fixture = await initTestFixture(`<text-area lang="${lang}" label="Description" show-counter ${maxAttr}></text-area>`);

        expect(fixture.querySelector('[data-role="counter"]').title).toBe(title);
    });

    it('COUNT-402 updates the counter title when the locale changes', async () => {
        const previousLocale = getLocale();
        const fixture = await initTestFixture('<text-area lang="en" label="Description" show-counter maxlength="5"></text-area>');

        try {
            expect(fixture.querySelector('[data-role="counter"]').title).toBe('Character count');
            fixture.host.setAttribute('lang', 'tr');
            setLocale('tr');
            await fixture.host.updateComplete;

            expect(fixture.querySelector('[data-role="counter"]').title).toBe('Karakter sayısı');
        } finally {
            setLocale(previousLocale);
        }
    });

    it('COUNT-403 renders the counter when show-counter and maxlength are set', async () => {
        const fixture = await initTestFixture('<text-area label="Description" show-counter maxlength="5"></text-area>');
        const counter = fixture.querySelector('[data-role="counter"]');

        expect(counter).not.toBeNull();
        expect(counter.textContent.trim()).toBe('0/5');
    });

    it('COUNT-404 updates the counter based on maxlength while typing', async () => {
        const fixture = await initTestFixture('<text-area label="Description" show-counter maxlength="5"></text-area>');
        await fixture.user.type(fixture.input, 'ab');

        const counter = fixture.querySelector('[data-role="counter"]');
        expect(counter).not.toBeNull();
        expect(counter.textContent.trim()).toBe('2/5');
    });

    it('COUNT-405 renders the counter and counts forward without maxlength', async () => {
        const fixture = await initTestFixture('<text-area label="Description" show-counter></text-area>');

        const initialCounter = fixture.querySelector('[data-role="counter"]');
        expect(initialCounter).not.toBeNull();
        expect(initialCounter.textContent.trim()).toBe('0');

        await fixture.user.type(fixture.input, 'ab');
        const counter = fixture.querySelector('[data-role="counter"]');

        expect(counter).not.toBeNull();
        expect(counter.textContent.trim()).toBe('2');
    });

    it.each([
        ['COUNT-406', 'shows count and limit for a programmatic value', '5', 'abc', '3/5'],
        ['COUNT-407', 'shows a programmatic count beyond maxlength', '5', 'abcdef', '6/5'],
        ['COUNT-408', 'shows a zero maxlength', '0', '', '0/0'],
        ['COUNT-409', 'shows a programmatic count without maxlength', '', 'abcd', '4'],
    ])('%s %s', async (_code, _description, maxlength, input, expected) => {
        const maxAttr = maxlength ? `maxlength="${maxlength}"` : '';
        const fixture = await initTestFixture(`<text-area label="Description" show-counter ${maxAttr}></text-area>`);

        fixture.host.value = input;
        await fixture.host.updateComplete;
        const counter = fixture.querySelector('[data-role="counter"]');

        expect(counter).not.toBeNull();
        expect(counter.textContent.trim()).toBe(expected);
    });
});

describe('VALUE-501 Value and slot behavior', () => {
    afterEach(() => {
        document.body.innerHTML = '';
    });

    it('VALUE-501 does not show a minlength error for an initial value attribute', async () => {
        document.body.innerHTML = '<text-area label="Description" minlength="20" value="<p>Initial</p>"></text-area>';
        const host = document.body.firstElementChild;
        await host.updateComplete;
        await new Promise(resolve => requestAnimationFrame(resolve));
        await host.updateComplete;

        expect(host.value).toBe('<p>Initial</p>');
        expect(host.inputElement.value).toBe('<p>Initial</p>');
        expect(host.querySelector('[data-role="error-message"]')).toBeNull();
    });

    it('VALUE-502 does not show a minlength error for initial slot content', async () => {
        document.body.innerHTML = '<text-area label="Description" minlength="20"><p>Initial</p></text-area>';
        const host = document.body.firstElementChild;
        await host.updateComplete;
        await new Promise(resolve => requestAnimationFrame(resolve));
        await host.updateComplete;

        expect(host.value).toBe('<p>Initial</p>');
        expect(host.inputElement.value).toBe('<p>Initial</p>');
        expect(host.querySelector('[data-role="error-message"]')).toBeNull();
    });

    it.each([
        ['value attribute', '<text-area label="Description" minlength="20" value="Initial"></text-area>'],
        ['slot', '<text-area label="Description" minlength="20">Initial</text-area>'],
    ])('VALUE-503 does not show a minlength error for initial plain text from %s', async (_source, markup) => {
        document.body.innerHTML = markup;
        const host = document.body.firstElementChild;
        await host.updateComplete;
        await new Promise(resolve => requestAnimationFrame(resolve));
        await host.updateComplete;

        expect(host.value).toBe('Initial');
        expect(host.inputElement.value).toBe('Initial');
        expect(host.querySelector('[data-role="error-message"]')).toBeNull();
    });

    // Characterization only: a change in precedence requires review, not necessarily a fix.
    it('VALUE-504 documents current precedence of default slot content over the value attribute', async () => {
        const fixture = await initTestFixture('<text-area label="Desc" value="preset">fallback</text-area>');
        await fixture.host.updateComplete;

        expect(fixture.host.value).toBe('fallback');
        expect(fixture.input.value).toBe('fallback');
    });

    it('VALUE-505 preserves the value attribute initial value when only named slot content exists', async () => {
        const fixture = await initTestFixture('<text-area label="Desc" value="preset"><span slot="suffix">icon</span></text-area>');
        await fixture.host.updateComplete;

        expect(fixture.host.value).toBe('preset');
        expect(fixture.input.value).toBe('preset');
    });

    it('VALUE-506 hydrates value from default slotted text when value is empty', async () => {
        const fixture = await initTestFixture('<text-area label="Desc">Hello world</text-area>');

        expect(fixture.host.value).toBe('Hello world');
        expect(fixture.input.value).toBe('Hello world');
    });

    it('VALUE-507 serializes default slotted element nodes as literal text (outerHTML)', async () => {
        const fixture = await initTestFixture('<text-area label="Desc"><b>Hi</b></text-area>');

        expect(fixture.host.value).toContain('<b>Hi</b>');
        expect(fixture.input.value).toContain('<b>Hi</b>');
    });

    it.each([
        ['direct mixed content', ' Hello <b>world</b> ! ', false],
        ['template siblings', ' First <b>second</b> third <i>fourth</i> last ', true],
    ])('VALUE-508 preserves %s in the same order and spacing as native textarea', async (_name, content, useTemplate) => {
        const nativeContainer = document.createElement('div');
        nativeContainer.innerHTML = `<textarea>${content}</textarea>`;
        const native = nativeContainer.querySelector('textarea');
        const markup = useTemplate ? `<template>${content}</template>` : content;
        const fixture = await initTestFixture(`<text-area label="Desc">${markup}</text-area>`);
        await fixture.host.updateComplete;

        expect(fixture.host.value).toBe(native.value);
        expect(fixture.input.value).toBe(native.value);

        fixture.host.requestUpdate();
        await fixture.host.updateComplete;

        expect(fixture.input.value).toBe(native.value);
    });

    it('VALUE-509 decodes character references like native textarea', async () => {
        const content = '&lt;b&gt;Hello&lt;/b&gt; &amp; world';
        const nativeContainer = document.createElement('div');
        nativeContainer.innerHTML = `<textarea>${content}</textarea>`;
        const native = nativeContainer.querySelector('textarea');
        const fixture = await initTestFixture(`<text-area label="Desc">${content}</text-area>`);
        await fixture.host.updateComplete;

        expect(native.value).toBe('<b>Hello</b> & world');
        expect(fixture.host.value).toBe(native.value);
        expect(fixture.input.value).toBe(native.value);
    });

    it.each([
        ['direct', 'a<!-- note -->b', 'ab'],
        ['nested element', '<span>a<!-- note -->b</span>', '<span>ab</span>'],
        ['template', '<template>a<!-- note -->b</template>', 'ab'],
    ])('VALUE-510 drops comments from %s default slot content', async (_name, markup, expected) => {
        const fixture = await initTestFixture(`<text-area label="Desc">${markup}</text-area>`);
        await fixture.host.updateComplete;

        expect(fixture.host.value).toBe(expected);
        expect(fixture.input.value).toBe(expected);
    });

    it('VALUE-511 keeps escaped comment text from default slot as literal text like native textarea', async () => {
        const content = 'a&lt;!-- note --&gt;b';
        const nativeContainer = document.createElement('div');
        nativeContainer.innerHTML = `<textarea>${content}</textarea>`;
        const native = nativeContainer.querySelector('textarea');
        const fixture = await initTestFixture(`<text-area label="Desc">${content}</text-area>`);
        await fixture.host.updateComplete;

        expect(native.value).toBe('a<!-- note -->b');
        expect(fixture.host.value).toBe(native.value);
        expect(fixture.input.value).toBe(native.value);
    });

    it('VALUE-512 preserves a prop-bound value when there is no default content', async () => {
        const fixture = await initTestFixture('<text-area label="Desc" value="preset"><template prop="value"><b>Prop content</b></template></text-area>');
        await fixture.host.updateComplete;

        expect(fixture.host.value).toBe('<b>Prop content</b>');
        expect(fixture.input.value).toBe('<b>Prop content</b>');
    });

    it('VALUE-513 documents current precedence of default content over a value assigned before connection', async () => {
        const host = document.createElement('text-area');
        host.setAttribute('label', 'Desc');
        host.value = 'preset';
        host.appendChild(document.createTextNode('Default content'));

        try {
            document.body.appendChild(host);
            await host.updateComplete;
            await host.updateComplete;

            expect(host.value).toBe('Default content');
            expect(host.inputElement.value).toBe('Default content');
        } finally {
            host.remove();
        }
    });

    it.each([
        ['VALUE-514', 'direct', '   ', 'preset'],
        ['VALUE-515', 'template', '<template>   </template>', '   '],
    ])('%s handles whitespace-only %s content according to collector rules', async (_code, _name, markup, expected) => {
        const fixture = await initTestFixture(`<text-area label="Desc" value="preset">${markup}</text-area>`);
        await fixture.host.updateComplete;

        expect(fixture.host.value).toBe(expected);
        expect(fixture.input.value).toBe(expected);
    });
});

describe('PARITY-601 Native textarea parity', () => {
    afterEach(() => {
        document.body.innerHTML = '';
    });

    /** @param {string} content */
    function getNativeValue(content) {
        const container = document.createElement('div');
        container.innerHTML = `<textarea>${content}</textarea>`;
        return container.querySelector('textarea').value;
    }

    /** @param {string} markup */
    async function getComponentValue(markup) {
        const fixture = await initTestFixture(`<text-area label="Desc">${markup}</text-area>`);
        await fixture.host.updateComplete;
        expect(fixture.input.value).toBe(fixture.host.value);
        return fixture.host.value;
    }

    // [name, content, root-bound markup or null, include default slot]
    const parityCases = [
        ['plain text', 'Hello world', null, true],
        ['encoded markup', '&lt;b&gt;Hello&lt;/b&gt; &amp; world', null, true],
        ['bare & and >', 'a && b > c', null, true],
        ['named and numeric entities', '&copy; &#169; &#xA9; &euro; &nbsp;|', null, true],
        ['element with entity', '<b>A &amp; B</b>', '<b prop="value">A &amp; B</b>', true],
        ['attributes with entities', '<a href="?a=1&amp;b=2" title="x &quot;y&quot;">link</a>', '<a prop="value" href="?a=1&amp;b=2" title="x &quot;y&quot;">link</a>', true],
        ['nested elements', '<p class="x"><i>A</i> &lt;B&gt; <span>C &amp; D</span></p>', '<p prop="value" class="x"><i>A</i> &lt;B&gt; <span>C &amp; D</span></p>', true],
        ['mixed text and elements', 'Önce <b>kalın</b> sonra &lt;i&gt;', null, true],
        ['void elements', 'satır<br>satır<br><img src="x.png" alt="a &amp; b">', null, true],
        ['root void element', '<img src="x.png" alt="a &amp; b">', '<img prop="value" src="x.png" alt="a &amp; b">', true],
        ['encoded closing textarea', 'x &lt;/textarea&gt; y', null, true],
        ['inner whitespace and line breaks', '  satır 1\n  satır 2  ', null, true],
        ['script content', "<script>alert('x & y')</script>", null, true],
        // Out-of-context <td> is dropped when parsed in a regular element, so only template preserves it.
        ['context-dependent tag', '<td>hücre</td>', null, false],
        // A top-level template in the default slot is unwrapped by the collector.
        ['nested template', '<template><b>T</b></template>', null, false],
    ];

    const defaultSlotCases = parityCases.filter(([, , , includeDefaultSlot]) => includeDefaultSlot);
    const rootPropCases = parityCases.filter(([, , rootMarkup]) => rootMarkup !== null);

    it.each(defaultSlotCases)('PARITY-601 default slot matches native for %s', async (_name, content) => {
        expect(await getComponentValue(content)).toBe(getNativeValue(content));
    });

    it.each(parityCases)('PARITY-602 template prop binding matches native for %s', async (_name, content) => {
        expect(await getComponentValue(`<template prop="value">${content}</template>`)).toBe(getNativeValue(content));
    });

    it.each(rootPropCases)('PARITY-603 root prop binding matches native for %s', async (_name, content, rootMarkup) => {
        expect(await getComponentValue(rootMarkup)).toBe(getNativeValue(content));
    });

    it('PARITY-604 normalizes tag and attribute casing because content is parsed as HTML', async () => {
        const content = '<B CLASS=x>Hi</B>';
        const expected = '<b class="x">Hi</b>';

        expect(getNativeValue(content)).toBe(content);
        expect(await getComponentValue(content)).toBe(expected);
        expect(await getComponentValue(`<template prop="value">${content}</template>`)).toBe(expected);
        expect(await getComponentValue('<B prop="value" CLASS=x>Hi</B>')).toBe(expected);
    });

    it('PARITY-605 drops comments because they are not slottable', async () => {
        const content = 'a<!-- note -->b';

        expect(getNativeValue(content)).toBe(content);
        expect(await getComponentValue(content)).toBe('ab');
        expect(await getComponentValue(`<template prop="value">${content}</template>`)).toBe('ab');
    });

    it('PARITY-606 keeps the leading line break that native textarea strips', async () => {
        const content = '\nilk satır';

        expect(getNativeValue(content)).toBe('ilk satır');
        expect(await getComponentValue(`<template prop="value">${content}</template>`)).toBe(content);
    });
});

describe('A11Y-701 Accessibility', () => {
    it('A11Y-701 associates label with textarea via for/id and aria-labelledby', async () => {
        const fixture = await initTestFixture('<text-area label="Description"></text-area>');

        expect(fixture.label).not.toBeNull();
        expect(fixture.label.getAttribute('for')).toBe(fixture.host.fieldId);
        expect(fixture.label.id).toBe(fixture.host.labelId);

        expect(fixture.input.id).toBe(fixture.host.fieldId);
        expect(fixture.input.getAttribute('aria-labelledby')).toBe(fixture.host.labelId);
    });

    it('A11Y-702 uses aria-label when hide-label is enabled', async () => {
        const fixture = await initTestFixture('<text-area label="Description" hide-label></text-area>');

        expect(fixture.label).toBeNull();
        expect(fixture.input.getAttribute('aria-label')).toBe('Description');
        expect(fixture.input.hasAttribute('aria-labelledby')).toBe(false);
    });

    it('A11Y-703 forwards helper attributes: autocomplete, spellcheck, inputmode', async () => {
        const fixture = await initTestFixture('<text-area label="Description" autocomplete="off" inputmode="text" spellcheck></text-area>');

        expect(fixture.input.getAttribute('autocomplete')).toBe('off');
        expect(fixture.input.getAttribute('inputmode')).toBe('text');
        expect(fixture.input.hasAttribute('spellcheck')).toBe(true);
        expect(fixture.input.spellcheck).toBe(true);
    });

    it('A11Y-704 forwards rows, cols and wrap attributes', async () => {
        const fixture = await initTestFixture('<text-area label="Description" rows="4" cols="30" wrap="soft"></text-area>');

        expect(fixture.input.getAttribute('rows')).toBe('4');
        expect(fixture.input.getAttribute('cols')).toBe('30');
        expect(fixture.input.getAttribute('wrap')).toBe('soft');
    });
});

describe('RESET-801 Reset', () => {
    afterEach(() => {
        document.body.innerHTML = '';
    });

    it.each([
        ['RESET-801', 'value attribute', 'component', false, '<text-area label="Desc" value="initial"></text-area>'],
        ['RESET-802', 'value attribute', 'form', false, '<text-area label="Desc" value="initial"></text-area>'],
        ['RESET-801', 'slot', 'component', false, '<text-area label="Desc">initial</text-area>'],
        ['RESET-802', 'slot', 'form', false, '<text-area label="Desc">initial</text-area>'],
        ['RESET-801', 'value attribute', 'component', true, '<text-area label="Desc" value="initial"></text-area>'],
        ['RESET-802', 'value attribute', 'form', true, '<text-area label="Desc" value="initial"></text-area>'],
        ['RESET-801', 'slot', 'component', true, '<text-area label="Desc">initial</text-area>'],
        ['RESET-802', 'slot', 'form', true, '<text-area label="Desc">initial</text-area>'],
    ])('%s restores the initial %s value with %s reset (changed: %s)', async (_code, _source, resetType, changed, markup) => {
        /** @type {import('../../types.js').TestFixture<HTMLTextAreaElement>} */
        const fixture = await initTestFixture(markup);

        if (changed) {
            fixture.host.value = 'changed';
            await fixture.host.updateComplete;
        }

        if (resetType === 'component') {
            fixture.host.reset();
            await fixture.host.updateComplete;
        } else {
            fixture.reset.click();
            await new Promise(resolve => requestAnimationFrame(resolve));
        }

        expect(fixture.host.value).toBe('initial');
        expect(fixture.input.value).toBe('initial');
    });
});

describe('DESC-901 Description', () => {
    afterEach(() => {
        document.body.innerHTML = '';
    });

    it('DESC-901 renders description element when string property is set', async () => {
        const fixture = await initTestFixture('<text-area label="Description"></text-area>');

        fixture.host.description = 'Helper text for the field';
        await fixture.host.updateComplete;
        const descElement = fixture.host.querySelector('[data-role="description"]');

        expect(descElement).not.toBeNull();
        expect(descElement.textContent.trim()).toBe('Helper text for the field');
    });

    it('DESC-902 sets aria-describedby when description property is set', async () => {
        const fixture = await initTestFixture('<text-area label="Description"></text-area>');

        fixture.host.description = 'Helper text';
        await fixture.host.updateComplete;

        expect(fixture.input.getAttribute('aria-describedby')).toBe(fixture.host.descriptionId);
    });

    it('DESC-903 does not set aria-describedby when description is not set', async () => {
        const fixture = await initTestFixture('<text-area label="Description"></text-area>');

        expect(fixture.input.hasAttribute('aria-describedby')).toBe(false);
    });

    it('DESC-904 renders HTMLElement description property', async () => {
        const fixture = await initTestFixture('<text-area label="Description"></text-area>');

        const descDiv = document.createElement('div');
        descDiv.innerHTML = '<strong>Important:</strong> This is required';
        fixture.host.description = descDiv;
        await fixture.host.updateComplete;
        const descElement = fixture.querySelector('[data-role="description"]');

        expect(descElement).not.toBeNull();
        expect(descElement.querySelector('strong')).not.toBeNull();
        expect(descElement.querySelector('strong').textContent).toBe('Important:');
    });

    it('DESC-905 renders description slot when provided', async () => {
        const fixture = await initTestFixture('<text-area label="Description"><span prop="description">Slotted helper</span></text-area>');
        await fixture.host.updateComplete;
        const descElement = fixture.querySelector('[data-role="description"]');

        expect(descElement).not.toBeNull();
        expect(descElement.textContent).toContain('Slotted helper');
    });

    it('DESC-906 prefers property over slot when both are provided', async () => {
        const fixture = await initTestFixture('<text-area label="Description"><span prop="description">Slotted</span></text-area>');

        fixture.host.description = 'Property text';
        await fixture.host.updateComplete;
        const descElement = fixture.querySelector('[data-role="description"]');

        expect(descElement.textContent).toContain('Property text');
        expect(descElement.textContent).not.toContain('Slotted');
    });

    it('DESC-907 does not render description element when neither property nor slot is provided', async () => {
        const fixture = await initTestFixture('<text-area label="Description"></text-area>');
        const descElement = fixture.querySelector('[data-role="description"]');

        expect(descElement).toBeNull();
    });

    it('DESC-908 removes description when property is cleared', async () => {
        const fixture = await initTestFixture('<text-area label="Description"></text-area>');

        fixture.host.description = 'Helper text';
        await fixture.host.updateComplete;
        expect(fixture.querySelector('[data-role="description"]')).not.toBeNull();

        fixture.host.description = undefined;
        await fixture.host.updateComplete;
        expect(fixture.querySelector('[data-role="description"]')).toBeNull();
    });

    it('DESC-909 has correct description id format', async () => {
        const fixture = await initTestFixture('<text-area label="Description"></text-area>');

        fixture.host.description = 'Helper';
        await fixture.host.updateComplete;
        const descElement = fixture.querySelector('[data-role="description"]');

        expect(descElement.id).toBe(fixture.host.descriptionId);
        expect(descElement.id).toContain('description');
        expect(descElement.id).toContain(fixture.host.uniqueId);
    });
});

/*
 * TextArea test cases
 *
 * Property content binding
 * [x] PROP-101 - Serializes template content while preserving whitespace and dropping comments.
 * [x] PROP-102 - Serializes a regular element without collector attributes and gives prop precedence.
 * [x] PROP-103 - Preserves node binding for an Object property.
 * [x] PROP-104 - Preserves template node arrays across renders for an Object property.
 * [x] PROP-105 - Decodes escaped text when serializing template content for a String property.
 * [x] PROP-106 - Drops comments from prop content in different markup forms.
 * [x] PROP-107 - Keeps escaped comment text from prop content as literal text.
 *
 * Component contract
 * [x] CONTRACT-201 - Reports a missing label when the component is connected.
 * [x] CONTRACT-202 - Rejects clearing the label after the initial render.
 *
 * Validation
 * [x] VALID-301 - Shows a required error when value is cleared after interaction.
 * [x] VALID-302 - Shows a minlength error on blur when below the minimum.
 * [x] VALID-303 - Prevents typing beyond maxlength without showing an error.
 * [x] VALID-304 - Does not show validation while the field is valid.
 * [x] VALID-305 - Clears the error after editing an invalid field back to valid.
 * [x] VALID-306 - Defers a programmatic maxlength error and clears it when valid.
 * [ ] VALID-307 - Shows a required error immediately when a previously edited field is cleared.
 *
 * Character counter
 * [x] COUNT-401 - Renders the localized counter title with and without maxlength.
 * [x] COUNT-402 - Updates the counter title when the locale changes.
 * [x] COUNT-403 - Renders the counter when show-counter and maxlength are set.
 * [x] COUNT-404 - Updates the counter based on maxlength while typing.
 * [x] COUNT-405 - Renders the counter and counts forward without maxlength.
 * [x] COUNT-406 - Shows count and limit for a programmatic value.
 * [x] COUNT-407 - Shows a programmatic count beyond maxlength.
 * [x] COUNT-408 - Shows a zero maxlength.
 * [x] COUNT-409 - Shows a programmatic count without maxlength.
 *
 * Value and slot behavior
 * [x] VALUE-501 - Does not show a minlength error for an initial value attribute.
 * [x] VALUE-502 - Does not show a minlength error for initial slot content.
 * [x] VALUE-503 - Does not show a minlength error for initial plain text from either source.
 * [x] VALUE-504 - Documents current precedence of default slot content over the value attribute.
 * [x] VALUE-505 - Preserves the value attribute initial value when only named slot content exists.
 * [x] VALUE-506 - Hydrates value from default slotted text when value is empty.
 * [x] VALUE-507 - Serializes default slotted element nodes as literal text.
 * [x] VALUE-508 - Preserves mixed content order and spacing like a native textarea.
 * [x] VALUE-509 - Decodes character references like a native textarea.
 * [x] VALUE-510 - Drops comments from default slot content in different markup forms.
 * [x] VALUE-511 - Keeps escaped comment text from the default slot as literal text.
 * [x] VALUE-512 - Preserves a prop-bound value when there is no default content.
 * [x] VALUE-513 - Documents current precedence of default content over a value assigned before connection.
 * [x] VALUE-514 - Ignores whitespace-only direct content.
 * [x] VALUE-515 - Preserves whitespace-only template content.
 * [ ] VALUE-516 - Preserves standard non-default slot behavior.
 * [-] VALUE-517 - Previous expectation that default content is ignored and a warning is logged;
 *                 precedence is not a guaranteed contract. Current behavior is recorded in VALUE-504.
 *
 * Native textarea parity
 * [x] PARITY-601 - Default slot content matches native textarea across representative inputs.
 * [x] PARITY-602 - Template prop binding matches native textarea across representative inputs.
 * [x] PARITY-603 - Root prop binding matches native textarea across representative inputs.
 * [x] PARITY-604 - Normalizes tag and attribute casing when parsing HTML.
 * [x] PARITY-605 - Drops comments that are not slottable.
 * [x] PARITY-606 - Keeps the leading line break that native textarea strips.
 *
 * Accessibility and textarea attributes
 * [x] A11Y-701 - Associates label with textarea via for/id and aria-labelledby.
 * [x] A11Y-702 - Uses aria-label when hide-label is enabled.
 * [x] A11Y-703 - Forwards autocomplete, spellcheck and inputmode.
 * [x] A11Y-704 - Forwards rows, cols and wrap.
 * [ ] A11Y-705 - Sets aria-required to false when required is not set.
 * [ ] A11Y-706 - Connects aria-errormessage to the rendered error element.
 * [ ] A11Y-707 - Removes aria-errormessage when the field becomes valid.
 * [ ] A11Y-708 - Keeps the label as the accessible name when a placeholder is present.
 * [ ] A11Y-709 - Allows keyboard focus and updates invalid UI on blur.
 * [ ] A11Y-710 - Updates aria-invalid when validity changes.
 * [ ] A11Y-711 - Prevents focus when disabled.
 * [ ] A11Y-712 - Respects readonly behavior.
 *
 * Reset
 * [x] RESET-801 - Component reset restores the initial attribute or slot value before and after changes.
 * [x] RESET-802 - Form reset restores the initial attribute or slot value before and after changes.
 *
 * Description
 * [x] DESC-901 - Renders a description when a string property is set.
 * [x] DESC-902 - Sets aria-describedby when a description is set.
 * [x] DESC-903 - Does not set aria-describedby when no description is set.
 * [x] DESC-904 - Renders an HTMLElement description property.
 * [x] DESC-905 - Renders prop-bound description content.
 * [x] DESC-906 - Prefers a subsequently assigned property over prop-bound content.
 * [x] DESC-907 - Does not render a description when none is provided.
 * [x] DESC-908 - Removes the description when the property is cleared.
 * [x] DESC-909 - Uses the expected description id.
 *
 * Event tests (not yet written)
 * [ ] EVENT-001 - Input updates the host value and dispatches a custom input event.
 * [ ] EVENT-002 - Change updates the host value and dispatches a custom change event.
 * [ ] EVENT-003 - Blur triggers interaction-based validation.
 * [ ] EVENT-004 - The invalid event forces validation.
 */
