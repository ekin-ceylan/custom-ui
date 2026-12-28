// Timing and paint helpers used by slot-collector-mixin.test.js.

/** Waits until all pending update/bind microtask chains (including nested components) have settled. */
export async function waitForBinding() {
    await new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve)));
}

export function nextFrame(win = window) {
    return new Promise(resolve => win.requestAnimationFrame(() => resolve()));
}

export async function waitFrames(count, win = window) {
    for (let i = 0; i < count; i++) await nextFrame(win);
}

/**
 * Runs `probe` on every animation frame (right before the browser paints) until `stop()` is called.
 * Start it before the DOM change so the very first painted frame is captured.
 */
export function sampleFrames(probe, win = window) {
    const samples = [];
    let active = true;

    const tick = () => {
        if (!active) return;
        samples.push(probe());
        win.requestAnimationFrame(tick);
    };

    win.requestAnimationFrame(tick);

    return {
        samples,
        stop() {
            active = false;
        },
    };
}

export function injectNotDefinedStyle() {
    const style = document.createElement('style');
    style.textContent = '*:not(:defined) { display: none; }';
    document.head.append(style);
    return style;
}

/** Hiding rules shipped in the library CSS (src/styles/input.css). */
const LIBRARY_HIDING_STYLE = '*:not(:defined) { display: none; } :state(collecting) { display: none; }';

/**
 * Opens an iframe whose document stays in the parsing state (`readyState === 'loading'`)
 * and defines `sc-parse-box` in it, so markup written afterwards is parsed with the element already defined.
 * The library's hiding rules are loaded in the frame.
 */
export async function openParsingFrame() {
    const iframe = document.createElement('iframe');
    document.body.append(iframe);

    const win = iframe.contentWindow;
    const doc = iframe.contentDocument;
    doc.open();
    doc.write(`<!doctype html><html><head><style>${LIBRARY_HIDING_STYLE}</style></head><body>`);

    const fixtureUrl = new URL('./parse-box.js', import.meta.url).href;
    await win.eval(`import(${JSON.stringify(fixtureUrl)})`);

    return { win, doc };
}
