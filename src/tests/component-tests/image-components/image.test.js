import Image from '../../../components/image/image.js';

defineElement('typed-image', Image);

const imageUrl = width => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="1"></svg>`)}`;

async function initImage(props = {}) {
    const host = document.createElement('typed-image');
    Object.assign(host, props);
    document.body.appendChild(host);
    await host.updateComplete;
    return host;
}

describe('Image', () => {
    afterEach(() => {
        vi.restoreAllMocks();
        document.body.innerHTML = '';
    });

    describe('Component and accessibility', () => {
        it('[IMG-001] requires src when validating the component', () => {
            const host = document.createElement('typed-image');

            expect(() => host.willUpdate(new Map([['src', undefined]]))).toThrow("typed-image: 'src' attribute must be set.");
        });

        it('[IMG-001] rejects clearing src after the image has rendered', async () => {
            const host = await initImage({ src: imageUrl(1), alt: 'Image', loading: 'eager' });

            host.src = '';
            await expect(host.updateComplete).rejects.toThrow("typed-image: 'src' attribute must be set.");
        });

        it('[IMG-002] warns when alt is missing and image is not decorative', async () => {
            const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

            await initImage({ src: '/hero.jpg' });

            expect(warnSpy).toHaveBeenCalledWith(
                "typed-image: 'alt' attribute is missing. Provide descriptive text, or set 'decorative' to indicate the image is intentionally presentation-only."
            );
        });

        it('[IMG-003] does not warn about alt when alt is provided', async () => {
            const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

            await initImage({ src: '/hero.jpg', alt: 'Hero image' });

            expect(warnSpy).not.toHaveBeenCalledWith(
                "typed-image: 'alt' attribute is missing. Provide descriptive text, or set 'decorative' to indicate the image is intentionally presentation-only."
            );
        });

        it('[IMG-003] does not warn about alt when image is decorative', async () => {
            const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

            await initImage({ src: '/hero.jpg', decorative: true });

            expect(warnSpy).not.toHaveBeenCalledWith(
                "typed-image: 'alt' attribute is missing. Provide descriptive text, or set 'decorative' to indicate the image is intentionally presentation-only."
            );
        });

        it('[IMG-004] renders empty alt text when the image is decorative', async () => {
            const host = await initImage({ src: '/hero.jpg', alt: 'Hero image', decorative: true });

            expect(host.querySelector('img')?.getAttribute('alt')).toBe('');
        });

        it('[IMG-004] updates alt text when decorative mode changes', async () => {
            const host = await initImage({ src: imageUrl(1), alt: 'A landscape', loading: 'eager' });
            const image = host.querySelector('img');

            expect(image.getAttribute('alt')).toBe('A landscape');

            host.decorative = true;
            await host.updateComplete;
            expect(image.getAttribute('alt')).toBe('');

            host.decorative = false;
            await host.updateComplete;
            expect(image.getAttribute('alt')).toBe('A landscape');
        });

        it('[IMG-005] renders the supplied fallback text after a decorative image error', async () => {
            const host = await initImage({ src: imageUrl(1), decorative: true, fallbackText: 'Image unavailable', loading: 'eager' });

            host.querySelector('img').dispatchEvent(new Event('error'));
            await host.updateComplete;

            expect(host.querySelector('img')).toBeNull();
            expect(host.querySelector('[data-role="image-fallback-text"]')?.textContent).toBe('Image unavailable');
        });
    });

    describe('Attributes and responsive images', () => {
        it('[ATTR-001, ATTR-002] forwards image properties and scoped attributes and updates them on render', async () => {
            const host = document.createElement('typed-image');
            Object.assign(host, {
                src: imageUrl(1),
                alt: 'A landscape',
                width: 120,
                height: '80',
                loading: 'eager',
                decoding: 'sync',
                fetchpriority: 'high',
            });
            host.setAttribute('img:referrerpolicy', 'no-referrer');
            host.setAttribute('img:aria-describedby', 'image-help');
            document.body.appendChild(host);
            await host.updateComplete;

            const image = host.querySelector('img');
            expect(image.getAttribute('width')).toBe('120');
            expect(image.getAttribute('height')).toBe('80');
            expect(image.getAttribute('loading')).toBe('eager');
            expect(image.getAttribute('decoding')).toBe('sync');
            expect(image.getAttribute('fetchpriority')).toBe('high');
            expect(image.getAttribute('referrerpolicy')).toBe('no-referrer');
            expect(image.getAttribute('aria-describedby')).toBe('image-help');

            host.setAttribute('img:aria-describedby', 'updated-help');
            host.removeAttribute('img:referrerpolicy');
            await host.updateComplete;
            expect(image.getAttribute('aria-describedby')).toBe('image-help');
            expect(image.getAttribute('referrerpolicy')).toBe('no-referrer');

            host.width = 240;
            await host.updateComplete;

            expect(image.getAttribute('width')).toBe('240');
            expect(image.getAttribute('aria-describedby')).toBe('updated-help');
            expect(image.hasAttribute('referrerpolicy')).toBe(false);
        });

        it('[ATTR-006] currently allows a scoped alt change to override decorative alt on a later render', async () => {
            const host = document.createElement('typed-image');
            Object.assign(host, { src: imageUrl(1), alt: 'Description', decorative: true, loading: 'eager' });
            host.setAttribute('img:alt', 'Initial scoped text');
            document.body.appendChild(host);
            await host.updateComplete;

            const image = host.querySelector('img');
            expect(image.getAttribute('alt')).toBe('');

            host.setAttribute('img:alt', 'Updated scoped text');
            host.requestUpdate();
            await host.updateComplete;
            expect(image.getAttribute('alt')).toBe('Updated scoped text');

            host.decorative = false;
            await host.updateComplete;
            expect(image.getAttribute('alt')).toBe('Description');
        });

        it('[ATTR-006] currently allows a scoped src change to override the src property on a later render', async () => {
            const host = document.createElement('typed-image');
            Object.assign(host, { src: imageUrl(1), alt: 'Image', loading: 'eager' });
            host.setAttribute('img:src', imageUrl(2));
            document.body.appendChild(host);
            await host.updateComplete;

            const image = host.querySelector('img');
            expect(image.getAttribute('src')).toBe(imageUrl(1));

            host.setAttribute('img:src', imageUrl(3));
            host.requestUpdate();
            await host.updateComplete;
            expect(host.src).toBe(imageUrl(1));
            expect(image.getAttribute('src')).toBe(imageUrl(3));

            host.src = imageUrl(4);
            await host.updateComplete;
            expect(image.getAttribute('src')).toBe(imageUrl(4));
        });

        it('[ATTR-003] loads the responsive srcset candidate selected by the browser', async () => {
            const host = document.createElement('typed-image');
            const loadEvents = [];
            host.addEventListener('load', event => loadEvents.push(event));
            Object.assign(host, {
                src: imageUrl(1),
                srcset: `${imageUrl(2)} 1x`,
                sizes: '100vw',
                alt: 'Responsive image',
                loading: 'eager',
            });
            document.body.appendChild(host);
            await host.updateComplete;

            await vi.waitFor(() => expect(loadEvents.some(event => event.detail?.synthetic === false)).toBe(true));

            const image = host.querySelector('img');
            expect(image.getAttribute('srcset')).toBe(`${imageUrl(2)} 1x`);
            expect(image.getAttribute('sizes')).toBe('100vw');
            expect(image.currentSrc).toBe(imageUrl(2));
            expect(image.naturalWidth).toBe(2);

            host.srcset = `${imageUrl(3)} 1x`;
            await host.updateComplete;
            await vi.waitFor(() => expect(image.naturalWidth).toBe(3));
            expect(image.currentSrc).toBe(imageUrl(3));
        });
    });

    describe('Loading, errors and events', () => {
        it('[LOAD-001, LOAD-002] dispatches first-render once and load for the actual image load', async () => {
            const host = document.createElement('typed-image');
            const firstRenderEvents = [];
            const loadEvents = [];
            host.addEventListener('first-render', event => firstRenderEvents.push(event));
            host.addEventListener('load', event => loadEvents.push({ event, originalTarget: event.detail?.originalEvent?.target }));
            Object.assign(host, { src: imageUrl(1), alt: 'Loaded image', loading: 'eager' });
            document.body.appendChild(host);
            await host.updateComplete;

            expect(firstRenderEvents).toHaveLength(1);
            expect(firstRenderEvents[0].detail).toMatchObject({ originalEvent: null, synthetic: true });
            expect(firstRenderEvents[0].bubbles).toBe(true);
            expect(firstRenderEvents[0].composed).toBe(true);
            expect(firstRenderEvents[0].cancelable).toBe(true);

            await vi.waitFor(() => expect(loadEvents).toHaveLength(1));
            expect(loadEvents[0].event.detail.originalEvent).toBeInstanceOf(Event);
            expect(loadEvents[0].originalTarget).toBe(host.querySelector('img'));
            expect(loadEvents[0].event.detail.synthetic).toBe(false);
            expect(loadEvents[0].event.bubbles).toBe(true);
            expect(loadEvents[0].event.composed).toBe(true);
            expect(host.querySelector('img').naturalWidth).toBe(1);
            expect(host.hasError).toBe(false);

            host.width = 2;
            await host.updateComplete;
            expect(firstRenderEvents).toHaveLength(1);
            expect(loadEvents).toHaveLength(1);
        });

        it('[LOAD-003] renders fallback text when the image errors and fallbackText is provided', async () => {
            const host = await initImage({ src: '/broken.jpg', alt: 'Broken image', fallbackText: 'Image failed to load.' });

            host.querySelector('img')?.dispatchEvent(new Event('error'));
            await host.updateComplete;

            expect(host.querySelector('[data-role="image-fallback-text"]')?.textContent).toBe('Image failed to load.');
        });

        it('[LOAD-004] dispatches an error event even when fallback text is rendered', async () => {
            const host = await initImage({ src: '/broken.jpg', alt: 'Broken image', fallbackText: 'Image failed to load.' });
            const eventPromise = new Promise(resolve => host.addEventListener('error', resolve, { once: true }));

            host.querySelector('img')?.dispatchEvent(new Event('error'));

            const event = await eventPromise;

            expect(event.detail.originalEvent).toBeInstanceOf(Event);
        });

        it('[LOAD-003, LOAD-004] dispatches an error event without rendering fallback text when fallbackText is missing', async () => {
            const host = await initImage({ src: '/broken.jpg', alt: 'Broken image' });
            const eventPromise = new Promise(resolve => host.addEventListener('error', resolve, { once: true }));

            host.querySelector('img')?.dispatchEvent(new Event('error'));
            await host.updateComplete;

            const event = await eventPromise;

            expect(event.detail.originalEvent).toBeInstanceOf(Event);
            expect(host.querySelector('[data-role="image-fallback-text"]')).toBeNull();
        });

        it('[LOAD-005] clears the error fallback when src changes', async () => {
            const host = await initImage({ src: '/broken.jpg', alt: 'Broken image', fallbackText: 'Image failed to load.' });

            host.querySelector('img')?.dispatchEvent(new Event('error'));
            await host.updateComplete;
            host.src = '/hero.jpg';
            await host.updateComplete;

            expect(host.querySelector('[data-role="image-fallback-text"]')).toBeNull();
            expect(host.querySelector('img')).not.toBeNull();
        });

        it('[LOAD-005] recovers from an HTTP image decoding failure when src changes', async () => {
            const invalidUrl = '/package.json';
            const validUrl = '/stories/assets/images/context.png';
            expect((await fetch(invalidUrl)).headers.get('content-type')).toContain('application/json');
            expect((await fetch(validUrl)).headers.get('content-type')).toContain('image/png');

            const host = document.createElement('typed-image');
            const errors = [];
            const loads = [];
            host.addEventListener('error', event => errors.push(event));
            host.addEventListener('load', event => loads.push(event));
            Object.assign(host, {
                src: invalidUrl,
                alt: 'Image',
                fallbackText: 'Image unavailable',
                loading: 'eager',
            });
            document.body.appendChild(host);
            await host.updateComplete;

            await vi.waitFor(() => expect(errors).toHaveLength(1));
            await host.updateComplete;
            expect(errors[0].detail.synthetic).toBe(false);
            expect(errors[0].detail.originalEvent).toBeInstanceOf(Event);
            expect(host.hasError).toBe(true);
            expect(host.querySelector('[data-role="image-fallback-text"]')?.textContent).toBe('Image unavailable');
            expect(host.querySelector('img')).toBeNull();

            host.src = validUrl;
            await host.updateComplete;
            await vi.waitFor(() => expect(loads.some(event => event.detail?.synthetic === false)).toBe(true));

            expect(host.hasError).toBe(false);
            expect(host.querySelector('[data-role="image-fallback-text"]')).toBeNull();
            expect(host.querySelector('img').naturalWidth).toBeGreaterThan(0);
        });

        it.each([
            ['srcset', `${imageUrl(2)} 1x`],
            ['sizes', '50vw'],
        ])('[LOAD-006] keeps the existing fallback when only %s changes after an error', async (property, value) => {
            const host = await initImage({ src: imageUrl(1), alt: 'Image', fallbackText: 'Image unavailable', loading: 'eager' });

            host.querySelector('img').dispatchEvent(new Event('error'));
            await host.updateComplete;
            host[property] = value;
            await host.updateComplete;

            expect(host.hasError).toBe(true);
            expect(host.querySelector('[data-role="image-fallback-text"]')?.textContent).toBe('Image unavailable');
            expect(host.querySelector('img')).toBeNull();
        });
    });
});

/*
# Image Test Case Listesi

Test adlarındaki kodlar bu listedeki maddeleri gösterir. Bir madde birden fazla testle,
bir test de birden fazla maddeyle ilişkili olabilir. Karar maddeleri test değildir.

## 1. Bileşen ve Erişilebilirlik

* [x] IMG-001 — Başlangıçta veya render sonrasında `src` boş olduğunda zorunlu alan doğrulaması hata verir.
* [x] IMG-002 — Dekoratif olmayan ve `alt` içermeyen görsel için uyarı verilir.
* [x] IMG-003 — `alt` verilen veya dekoratif görsel için eksik `alt` uyarısı verilmez.
* [x] IMG-004 — `decorative` açıkken `alt` boş, kapatıldığında verilen `alt` olur.
* [x] IMG-005 — Dekoratif görselin hatasında açıkça verilen fallback metni gösterilir.

## 2. Öznitelikler ve Responsive Görsel

* [x] ATTR-001 — Boyut, `loading`, `decoding` ve `fetchpriority` içteki görsele aktarılır.
* [x] ATTR-002 — `img:` özniteliğinin tek başına değişmesi mevcut durumda render başlatmaz; sonraki render değişikliği aktarır veya kaldırır.
* [x] ATTR-003 — `srcset` ve `sizes` aktarılır; tarayıcı ilk ve değiştirilen `srcset` görselini yükler.
* [ ] ATTR-004 — Yalnızca `img:` özniteliği değiştiğinde otomatik güncelleme gerekip gerekmediği netleştirilir.
* [ ] ATTR-005 — `img:` ile bileşenin yönettiği `alt`, `src` gibi öznitelikler çakıştığında öncelik politikası netleştirilir.
* [x] ATTR-006 — Mevcut durumda `img:alt` ve `img:src` ilk render sonrası bileşenin değerlerini başka bir render'da geçersiz kılabilir.

## 3. Yükleme, Hata ve Olaylar

* [x] LOAD-001 — İlk render'da bir kez `first-render`, gerçek görsel yüklemesinde `load` olayı üretilir.
* [x] LOAD-002 — Gerçek görsel yüklemesi başarılı olduğunda görüntü ve olay üretilir.
* [x] LOAD-003 — Fallback metni varsa hata sonrasında gösterilir; yoksa fallback gösterilmez.
* [x] LOAD-004 — Hata olayı fallback olsa da olmasa da orijinal olayı içerir.
* [x] LOAD-005 — Hata sonrasında `src` değiştirilince fallback kalkar; HTTP üzerinden görsel olmayan içerikle hata ve yerel görselle iyileşme de doğrulanır.
* [x] LOAD-006 — Mevcut davranışta hata sonrasında yalnız `srcset` veya `sizes` değişimi fallback'i kaldırmaz.
* [ ] LOAD-007 — `srcset` veya `sizes` değişiminin hatadan sonra yeniden denemeyi başlatıp başlatmayacağı kararlaştırılır.
*/
