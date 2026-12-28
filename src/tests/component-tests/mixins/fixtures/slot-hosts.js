// Slot host components used by slot-collector-mixin.test.js. Importing this module registers all of them.
import { html, nothing } from 'lit';
import LightComponentBase from '../../../../base/light-component-base.js';

/**
 * Generic slot host. Renders:
 * `<div data-role="{role}-body">{renderSlot('default', '{role} fallback')}</div>`
 * `<div data-role="{role}-footer">{renderSlot('footer', '{role} footer fallback')}</div>`
 */
export function createBoxClass(role) {
    return class extends LightComponentBase {
        render() {
            return html`<div data-role="${role}-body">${this.renderSlot('default', `${role} fallback`)}</div>
                <div data-role="${role}-footer">${this.renderSlot('footer', `${role} footer fallback`)}</div>`;
        }
    };
}

/** `createBoxClass('box')` that records, on first render, whether any slot content was collected (`bindCalls`). */
export function createLifeBoxClass() {
    return class extends createBoxClass('box') {
        bindCalls = [];

        firstUpdated(changedProperties) {
            super.firstUpdated(changedProperties);
            this.bindCalls.push(this.hasSlotted('default') || this.hasSlotted('footer'));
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
            <div data-role="composite-body">${this.renderSlot('default', 'composite fallback')}</div>`;
    }
}

/** Renders the default slot twice: `<div data-role="first">` and then `<div data-role="second">`, each with its own fallback. */
export class DuplicateSlotHost extends LightComponentBase {
    render() {
        return html`<div data-role="first">${this.renderSlot('default', 'first fallback')}</div>
            <div data-role="second">${this.renderSlot('default', 'second fallback')}</div>`;
    }
}

/** Defined custom element that is not a slot host. */
export class PlainWrapper extends HTMLElement {}

/** Own default slot rendered inside `<sc-plain-wrapper>`. */
export class PlainWrapperHost extends LightComponentBase {
    render() {
        return html`<sc-plain-wrapper>${this.renderSlot('default', 'plain fallback')}</sc-plain-wrapper>`;
    }
}

/**
 * Own default slot rendered as children of a nested slot host while `showInner` (default true) is set:
 * `<sc-nest-box>{renderSlot('default', 'forward fallback')}</sc-nest-box>`
 */
export class ForwardingHost extends LightComponentBase {
    static properties = { showInner: { type: Boolean } };

    constructor() {
        super();
        this.showInner = true;
    }

    render() {
        return this.showInner ? html`<sc-nest-box>${this.renderSlot('default', 'forward fallback')}</sc-nest-box>` : nothing;
    }
}

/**
 * Forwards a fallback bound to `label` into a nested slot host:
 * `<sc-nest-box>{renderSlot('default', wrapped ? <span data-role="label">{label}</span> : label)}</sc-nest-box>`
 */
export class DynamicForwardingHost extends LightComponentBase {
    static properties = { label: { type: String }, wrapped: { type: Boolean } };

    render() {
        const fallback = this.wrapped ? html`<span data-role="label">${this.label}</span>` : this.label;
        return html`<sc-nest-box>${this.renderSlot('default', fallback)}</sc-nest-box>`;
    }
}

/** `<sc-nest-box>` with a static `slot="footer"` child + own `composite-footer` named `footer` slot. */
export class NamedComposite extends LightComponentBase {
    render() {
        return html`<sc-nest-box><span slot="footer" data-role="static-footer">static footer</span></sc-nest-box>
            <div data-role="composite-footer">${this.renderSlot('footer', 'composite footer fallback')}</div>`;
    }
}

/** Reactive `label` part + `<sc-nest-box>` with a static child + own `composite-body` default slot. */
export class ReactiveComposite extends LightComponentBase {
    static properties = { label: { type: String } };

    render() {
        return html`<div data-role="label">${this.label}</div>
            <sc-nest-box><span data-role="static-child">static</span></sc-nest-box>
            <div data-role="composite-body">${this.renderSlot()}</div>`;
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
 * `<div data-role="box-body" data-tone={tone}>{prefix}{renderSlot('default', 'box fallback')}</div>`
 * `<div data-role="box-footer">{renderSlot('footer', 'box footer fallback')}</div>`
 */
export class ReactiveBox extends LightComponentBase {
    static properties = { label: { type: String }, tone: { type: String }, prefix: { type: String } };

    render() {
        return html`<div data-role="label">${this.label}</div>
            <div data-role="box-body" data-tone=${this.tone ?? ''}>${this.prefix ?? ''}${this.renderSlot('default', 'box fallback')}</div>
            <div data-role="box-footer">${this.renderSlot('footer', 'box footer fallback')}</div>`;
    }
}

/** Box whose `extra` named slot is rendered only while `showExtra` (`show-extra`) is true. */
export class ConditionalSlotHost extends LightComponentBase {
    static properties = { showExtra: { type: Boolean, attribute: 'show-extra' } };

    render() {
        return html`<div data-role="box-body">${this.renderSlot('default', 'box fallback')}</div>
            ${this.showExtra ? html`<div data-role="extra">${this.renderSlot('extra', 'extra fallback')}</div>` : nothing}`;
    }
}

/** Fallback content bound to a reactive property (combo-box `no-options` pattern): `<div data-role="box-body">{renderSlot('default', fallbackLabel)}</div>` */
export class FallbackBindingHost extends LightComponentBase {
    static properties = { fallbackLabel: { type: String, attribute: 'fallback-label' } };

    render() {
        return html`<div data-role="box-body">${this.renderSlot('default', this.fallbackLabel)}</div>`;
    }
}

/**
 * Host with properties that `prop="..."` children can target, plus a default and a `footer` slot:
 * - `heading`: String property (receives serialized markup)
 * - `icon`, `parts`: properties without a type (receive the element / template content nodes)
 * - `plainField`: plain, non-reactive field
 */
export class PropHost extends LightComponentBase {
    static properties = {
        heading: { type: String },
        icon: { attribute: false },
        parts: { attribute: false },
    };

    constructor() {
        super();
        this.heading = '';
        this.icon = null;
        this.parts = null;
        this.plainField = null;
    }

    render() {
        return html`<div data-role="box-body">${this.renderSlot('default', 'box fallback')}</div>
            <div data-role="box-footer">${this.renderSlot('footer', 'box footer fallback')}</div>`;
    }
}

/** Records the host's child nodes and default slot content in the first willUpdate: `<div data-role="box-body">{renderSlot()}</div>` */
export class WillUpdateProbeHost extends LightComponentBase {
    /** @type {{ childNodes: ChildNode[], slotted: (HTMLElement|Text)[] } | null} */
    firstWillUpdate = null;

    willUpdate(changedProperties) {
        if (!this.hasUpdated) this.firstWillUpdate = { childNodes: [...this.childNodes], slotted: this.slotted() };
        super.willUpdate(changedProperties);
    }

    render() {
        return html`<div data-role="box-body">${this.renderSlot('default', 'box fallback')}</div>`;
    }
}

/** Template with its own text: `<div>Label: {renderSlot('default', 'empty')}</div>` */
export class LabelledHost extends LightComponentBase {
    render() {
        return html`<div>Label: ${this.renderSlot('default', 'empty')}</div>`;
    }
}

/** Default slot rendered without a name argument and without a fallback: `<div data-role="box-body">{renderSlot()}</div>` */
export class BareSlotHost extends LightComponentBase {
    render() {
        return html`<div data-role="box-body">${this.renderSlot()}</div>`;
    }
}

/** Template that never calls renderSlot: `<div data-role="box-body">static</div>` */
export class NoSlotHost extends LightComponentBase {
    render() {
        return html`<div data-role="box-body">static</div>`;
    }
}

/**
 * Footer slot rendered inside the default slot's fallback:
 * `<div data-role="box-body">{renderSlot('default', <div data-role="fallback">{renderSlot('footer', 'footer fallback')}</div>)}</div>`
 */
export class NestedFallbackHost extends LightComponentBase {
    render() {
        const fallback = html`<div data-role="fallback">${this.renderSlot('footer', 'footer fallback')}</div>`;
        return html`<div data-role="box-body">${this.renderSlot('default', fallback)}</div>`;
    }
}

defineElement('sc-bare-slot-host', BareSlotHost);
defineElement('sc-no-slot-host', NoSlotHost);
defineElement('sc-nested-fallback-host', NestedFallbackHost);
defineElement('sc-labelled-host', LabelledHost);
defineElement('sc-will-update-probe', WillUpdateProbeHost);
defineElement('sc-prop-host', PropHost);
defineElement('sc-life-box', createLifeBoxClass());
defineElement('sc-nest-box', createBoxClass('box'));
defineElement('sc-nest-panel', createBoxClass('panel'));
defineElement('sc-nest-composite', NestComposite);
defineElement('sc-duplicate-slot-host', DuplicateSlotHost);
defineElement('sc-plain-wrapper', PlainWrapper);
defineElement('sc-plain-wrapper-host', PlainWrapperHost);
defineElement('sc-forwarding-host', ForwardingHost);
defineElement('sc-dynamic-forwarding-host', DynamicForwardingHost);
defineElement('sc-named-composite', NamedComposite);
defineElement('sc-reactive-composite', ReactiveComposite);
defineElement('sc-text-binding-host', TextBindingHost);
defineElement('sc-element-binding-host', ElementBindingHost);
defineElement('sc-list-host', ListHost);
defineElement('sc-wrapped-list-host', WrappedListHost);
defineElement('sc-reactive-box', ReactiveBox);
defineElement('sc-conditional-slot-host', ConditionalSlotHost);
defineElement('sc-fallback-binding-host', FallbackBindingHost);
