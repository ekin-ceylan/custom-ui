// Loaded inside an iframe realm to define a slot host before the parser reaches its markup.
import { html } from 'lit';
import LightComponentBase from '../../../../base/light-component-base.js';

class ParseBox extends LightComponentBase {
    render() {
        return html`<div data-role="box-body">${this.renderSlot('default', 'box fallback')}</div>`;
    }
}

customElements.define('sc-parse-box', ParseBox);
