// Slot host components used by slot-collector-mixin.test.js. Importing this module registers all of them.
import { html, nothing } from 'lit';
import LightComponentBase from '../../../base/light-component-base.js';

/**
 * Generic slot host. Renders:
 * `<div data-role="{role}-body"><slot>{role} fallback</slot></div>`
 * `<div data-role="{role}-footer"><slot name="footer">{role} footer fallback</slot></div>`
 */
export function createBoxClass(role) {
    return class extends LightComponentBase {
        render() {
            return html`<div data-role="${role}-body"><slot>${role} fallback</slot></div>
                <div data-role="${role}-footer"><slot name="footer">${role} footer fallback</slot></div>`;
        }
    };
}

/** `createBoxClass('box')` that records every afterSlotsBinded call in `bindCalls`. */
export function createLifeBoxClass() {
    return class extends createBoxClass('box') {
        bindCalls = [];

        afterSlotsBinded(hasProjectedContent) {
            this.bindCalls.push(hasProjectedContent);
        }
    };
}

let tagCounter = 0;

/** Returns a fresh, not-yet-defined tag name for tests that control definition timing. */
export function uniqueTag() {
    tagCounter += 1;
    return `sc-life-late-${tagCounter}`;
}

/** `<sc-nest-box>` with a static child + own `composite-body` default slot. */
export class NestComposite extends LightComponentBase {
    render() {
        return html`<sc-nest-box><span data-role="static-child">static</span></sc-nest-box>
            <div data-role="composite-body"><slot>composite fallback</slot></div>`;
    }
}

/** `<slot>` inside a never-defined `<sc-undefined-wrapper>` + own `own-body` default slot. */
export class UndefinedWrapperHost extends LightComponentBase {
    render() {
        return html`<sc-undefined-wrapper><slot>wrapper fallback</slot></sc-undefined-wrapper>
            <div data-role="own-body"><slot>own fallback</slot></div>`;
    }
}

/** Defined custom element that is not a slot host. */
export class PlainWrapper extends HTMLElement {}

/** Own default `<slot>` placed inside `<sc-plain-wrapper>`. */
export class PlainWrapperHost extends LightComponentBase {
    render() {
        return html`<sc-plain-wrapper><slot>plain fallback</slot></sc-plain-wrapper>`;
    }
}

/** Own default `<slot>` forwarded into a nested slot host `<sc-nest-box>`. */
export class ForwardingHost extends LightComponentBase {
    render() {
        return html`<sc-nest-box><slot>forward fallback</slot></sc-nest-box>`;
    }
}

/** `<sc-nest-box>` with a static `slot="footer"` child + own `composite-footer` named `footer` slot. */
export class NamedComposite extends LightComponentBase {
    render() {
        return html`<sc-nest-box><span slot="footer" data-role="static-footer">static footer</span></sc-nest-box>
            <div data-role="composite-footer"><slot name="footer">composite footer fallback</slot></div>`;
    }
}

/** Reactive `label` part + `<sc-nest-box>` with a static child + own `composite-body` default slot. */
export class ReactiveComposite extends LightComponentBase {
    static properties = { label: { type: String } };

    render() {
        return html`<div data-role="label">${this.label}</div>
            <sc-nest-box><span data-role="static-child">static</span></sc-nest-box>
            <div data-role="composite-body"><slot></slot></div>`;
    }
}

/** Unwrapped text binding passed into `<sc-nest-box>`. */
export class TextBindingHost extends LightComponentBase {
    static properties = { label: { type: String } };

    render() {
        return html`<sc-nest-box>${this.label}</sc-nest-box>`;
    }
}

/** Text binding wrapped in `<span data-role="bound">` passed into `<sc-nest-box>`. */
export class ElementBindingHost extends LightComponentBase {
    static properties = { label: { type: String } };

    render() {
        return html`<sc-nest-box><span data-role="bound">${this.label}</span></sc-nest-box>`;
    }
}

/** Unwrapped list of `<span data-role="item">` passed into `<sc-nest-box>`; `items` defaults to `['a', 'b']`. */
export class ListHost extends LightComponentBase {
    static properties = { items: { type: Array } };

    constructor() {
        super();
        this.items = ['a', 'b'];
    }

    render() {
        return html`<sc-nest-box>${this.items.map(item => html`<span data-role="item">${item}</span>`)}</sc-nest-box>`;
    }
}

/** Same list as ListHost, wrapped in `<div data-role="list">`. */
export class WrappedListHost extends ListHost {
    render() {
        return html`<sc-nest-box><div data-role="list">${this.items.map(item => html`<span data-role="item">${item}</span>`)}</div></sc-nest-box>`;
    }
}

/**
 * Box with reactive parts around its slots:
 * `<div data-role="label">{label}</div>`
 * `<div data-role="box-body" data-tone={tone}>{prefix}<slot>box fallback</slot></div>`
 * `<div data-role="box-footer"><slot name="footer">box footer fallback</slot></div>`
 */
export class ReactiveBox extends LightComponentBase {
    static properties = { label: { type: String }, tone: { type: String }, prefix: { type: String } };

    render() {
        return html`<div data-role="label">${this.label}</div>
            <div data-role="box-body" data-tone=${this.tone ?? ''}>${this.prefix ?? ''}<slot>box fallback</slot></div>
            <div data-role="box-footer"><slot name="footer">box footer fallback</slot></div>`;
    }
}

/** Box whose `extra` named slot is rendered only while `showExtra` (`show-extra`) is true. */
export class ConditionalSlotHost extends LightComponentBase {
    static properties = { showExtra: { type: Boolean, attribute: 'show-extra' } };

    render() {
        return html`<div data-role="box-body"><slot>box fallback</slot></div>
            ${this.showExtra ? html`<div data-role="extra"><slot name="extra">extra fallback</slot></div>` : nothing}`;
    }
}

/** Fallback content bound to a reactive property (combo-box `no-options` pattern): `<div data-role="box-body"><slot>{fallbackLabel}</slot></div>` */
export class FallbackBindingHost extends LightComponentBase {
    static properties = { fallbackLabel: { type: String, attribute: 'fallback-label' } };

    render() {
        return html`<div data-role="box-body"><slot>${this.fallbackLabel}</slot></div>`;
    }
}

defineElement('sc-life-box', createLifeBoxClass());
defineElement('sc-nest-box', createBoxClass('box'));
defineElement('sc-nest-panel', createBoxClass('panel'));
defineElement('sc-nest-composite', NestComposite);
defineElement('sc-undefined-wrapper-host', UndefinedWrapperHost);
defineElement('sc-plain-wrapper', PlainWrapper);
defineElement('sc-plain-wrapper-host', PlainWrapperHost);
defineElement('sc-forwarding-host', ForwardingHost);
defineElement('sc-named-composite', NamedComposite);
defineElement('sc-reactive-composite', ReactiveComposite);
defineElement('sc-text-binding-host', TextBindingHost);
defineElement('sc-element-binding-host', ElementBindingHost);
defineElement('sc-list-host', ListHost);
defineElement('sc-wrapped-list-host', WrappedListHost);
defineElement('sc-reactive-box', ReactiveBox);
defineElement('sc-conditional-slot-host', ConditionalSlotHost);
defineElement('sc-fallback-binding-host', FallbackBindingHost);
