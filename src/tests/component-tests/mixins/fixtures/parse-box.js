// Loaded inside an iframe realm to define a slot host before the parser reaches its markup.
import { html } from 'lit';
import LightComponentBase from '../../../../base/light-component-base.js';

class ParseBox extends LightComponentBase {
    render() {
        return html`<div data-role="box-body">${this.renderSlot('default', 'box fallback')}</div>`;
    }
}

customElements.define('sc-parse-box', ParseBox);

/** Plain (non slot host) element used as a data part. */
class ParseItem extends HTMLElement {}

/**
 * Reads the native innerHTML of its slotted elements in the first willUpdate and renders a copy with `.innerHTML`
 * (the same pattern ComboOption uses for custom-option content).
 */
class HtmlReader extends LightComponentBase {
    readHtml = '';

    willUpdate(changedProperties) {
        if (!this.hasUpdated) {
            this.readHtml = this.slotted()
                .filter(node => node instanceof Element)
                .map(node => node.innerHTML)
                .join('');
        }

        super.willUpdate(changedProperties);
    }

    render() {
        return html`<div data-role="copy" .innerHTML=${this.readHtml}></div>`;
    }
}

customElements.define('sc-item', ParseItem);
customElements.define('sc-html-reader', HtmlReader);
