# LIBRARY GUIDE

Bu rehber, Light DOM tabanlı bu Lit bileşen kütüphanesiyle yeni custom component geliştirmek için pratik bir referanstır. Örneklerdeki `./src/...` import yolları, örnek dosyanın depo kökünde olduğunu varsayar.

## 1. FELSEFE

### Kütüphanenin yaklaşımı: geliştirici esnekliği

Kütüphane, erişilebilir ve genişletilebilir Web Components sunarken bileşenleri kullanan geliştiricilere özelleştirme alanı bırakır.

Pratik karşılığı:

- Birçok davranış override/hook ile özelleştirilebilir (`validate`, `renderLabelContent`, `setupFirstInteraction`, `valueUpdated`).
- Mixin kompozisyonu ile farklı davranışlar birleştirilebilir.
- `getScopedAttrs + spread` ile iç DOM attribute yönetimi geliştiriciye bırakılır.
- Event payload yapısı (`dispatchCustomEvent`) doğrudan geliştirici tarafından şekillendirilebilir.

### Light DOM neden tercih ediliyor?

Bu kütüphane `createRenderRoot() { return this; }` yaklaşımıyla Shadow DOM kullanmaz.

Avantajlar:

- Global CSS/Tasarım sistemi doğrudan bileşeni stillendirebilir.
- Form, erişilebilirlik ve DOM debugging daha görünür olur (gizli Shadow tree yok).
- Tarayıcıda ve testlerde render edilen DOM doğrudan incelenebilir.
- Başlangıç içeriği light DOM'da verilir; projeksiyon native `<slot>` yerine `SlotCollectorMixin` ile yapılır.

Trade-off:

- Stil izolasyonu yoktur; global CSS çakışmalarına dikkat edilmelidir.
- Shadow DOM’un kapsülleme avantajını (style encapsulation) bilinçli olarak bırakır.

### İşlevsel stil gereksinimleri

Kütüphane CSS sağlamaz; uygulama kendi stillerini tanımlar. Renk ve tipografinin yanı sıra aşağıdaki düzen ve etkileşim kuralları önemlidir. Örneklerdeki tag adları uygulamada kullanılan adlarla değiştirilmelidir.

- **Carousel:** Track yalnızca `display: flex` iken kaydırma konumları hesaplanır. Viewport taşmayı kırpmalı; track, `--carousel-offset` değişkenini `translateX` ile uygulamalıdır. Kartların genişliği ve viewport genişliği sayfa sayısını etkiler. Örnek: [Storybook carousel stilleri](../stories/assets/styles/carousel.css) ve [slider düzeni](../stories/assets/styles/carousel-slider.css).
- **ComboBox, Lookup ve Autocomplete:** Listbox popover'ının JS ile hesaplanan viewport koordinatları için `position: fixed`, sıfır margin ve sıfırlanmış inset kullanın; uzun listeye dikey kaydırma sağlayın. Aktif seçenek ve klavye odağı görünür olmalıdır. ComboBox ve Lookup'ın değer input'u form ve validasyon için kullanılır: görsel olarak gizleyin, fakat `display: none` veya `visibility: hidden` kullanarak odaklanmasını engellemeyin. ComboBox'ın seçili değer ve arama alanı ayrıca birlikte yerleştirilmelidir. [ComboBox stil örneği](../stories/public/llm-guides/combo-box.md#styling) bu yapıyı gösterir.
- **TcBox ve Autocomplete:** Maske yardım metni (`data-role="underlay"`) input üzerine yerleştirilmeli, font/padding ile hizalanmalı ve pointer olaylarını yakalamamalıdır. Aynı mixin'i kullanan diğer bileşenler için de geçerlidir; maskeleme mantığı CSS'ten bağımsızdır.
- **RichTextEditor:** Placeholder editörle etkileşimi engellememelidir. Kaynak alanı ve editör aynı anda DOM'dadır; `data-source-view` ile görünümü düzenleyin. Kaynak textarea form validasyonunda kullanıldığından, gizleme seçiminin odak ve validasyon davranışını doğrulayın.
- **NewPasswordBox:** `data-visually-hidden` durum metnini gizlemek isteğe bağlıdır. Gizlerseniz ekran okuyucuların erişebileceği bir yöntem kullanın; `display: none` kullanmayın.

Örneğin açılır liste ve maske katmanları için başlangıç kuralları:

```css
:is(combo-box, look-up, auto-complete) [role="listbox"][popover] {
  position: fixed;
  inset: auto;
  margin: 0;
  overflow-y: auto;
}

:is(combo-box, look-up) input[data-role="value"] {
  position: absolute;
  width: 0;
  height: 0;
  padding: 0;
  border: 0;
  opacity: 0;
}

:is(tc-box, auto-complete) > [data-role="container"] {
  position: relative;
}

:is(tc-box, auto-complete) [data-role="underlay"] {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
```

Maske katmanındaki metnin font, satır yüksekliği, harf aralığı, kenarlık ve iç boşluklarını input ile eşleştirin; input ve katman renklerini metinler çakışmayacak şekilde düzenleyin. Bunlar tam bir tema veya erişilebilirlik çözümü değildir.

### Native form entegrasyonu nasıl çalışıyor?

Kütüphanede ana yaklaşım, gerçek native form kontrolü (`input`, `textarea`, `select`) render etmektir.

- `name` ve `value` doğrudan native elemana aktarılır.
- Form submit sırasında native kontrol otomatik olarak `FormData` içine girer.
- Bazı bileşenlerde `formdata` event’i ile değer dönüştürülür (ör: masked/unmasked değer senaryosu).

Bu repo içinde:

- `SlotCollectorMixin`, desteklenen tarayıcılarda custom state için `attachInternals()` kullanır; bu, form-associated custom element kullanımı anlamına gelmez.
- Hidden input fallback ana strateji değil; native input/select/textarea ile gidiliyor.

### Shadow DOM ile farkları

- Shadow DOM: stil izolasyonu, özel DOM sınırı, CSS encapsulation.
- Bu kütüphane (Light DOM): kapsülleme yerine tasarım sistemiyle doğrudan uyum ve daha açık DOM davranışı.

## 2. SINIF HİYERARŞİSİ

### Kodda sınıf zinciri

- `LitElement`
    - `LightComponentBase` (`SlotCollectorMixin` ve `PropValidatorMixin`)
        - `FormControlBase` (`FormControlMixin`)
            - `StandardControlBase` (`StandardControlMixin`)
                - `TextControlBase` (`TextControlMixin`): ör. `TextBox`
                - `TextAreaBase`: ör. `TextArea`

`InputBase` bu depoda artık bulunmuyor. Tablo, carousel ve modal gibi form kontrolü olmayan bileşenler ihtiyaçlarına göre doğrudan `LightComponentBase` üzerinden de türeyebilir. Form kontrolü geliştirirken uygun `FormControlBase`, `StandardControlBase` veya özelleşmiş tabanı seçin.

### Katman sorumlulukları

#### LightComponentBase

Ekledikleri:

- Light DOM render root
- Zorunlu `SlotCollectorMixin` ve `PropValidatorMixin`
- `componentName`
- `getScopedAttrs(prefix)`
- `dispatchCustomEvent(name, originalEvent, data)`
- locale takibi (`lang`, `localeMessages`)

#### FormControlBase

Ekledikleri:

- Daha güçlü form control kontratı
- Zorunlu `inputElement` getter override
- Zorunlu `setupFirstInteraction()` override
- `checkValidity()`, `validate(value)`, `interacted` state
- `valueUpdated()` hook

#### StandardControlBase

Ekledikleri:

- `hideLabel`, `clearable`, `placeholder`
- `renderLabelContent`, `renderLabel`, `renderClearButtonContent`, `renderClearButton`
- `onClearClick`, `onClearKeyDown`

#### TextControlBase ve TextAreaBase

- `TextControlBase`, `TextControlMixin` üzerinden maskeleme, karakter filtreleme ve metin input'u için render/event davranışlarını sağlar.
- `TextAreaBase`, çok satırlı kontroller için açıklama, karakter sayacı ve uzunluk validasyonu sağlar; `TextArea` native `<textarea>` render eder.
- `TextControlBase` üzerindeki `pattern`, `maxlength` ve `type` gibi bazı alanlar varsayılan olarak reactive değildir. Attribute ile değiştirilebilmeleri için somut alt sınıf bunları `static properties` içinde ayrıca tanımlamalıdır.

## 3. YENİ BİLEŞEN YAZMA - BOILERPLATE

### Form kontrollerinin reactive property'leri

`FormControlBase`, alan adlandırma ve veri bağlama için şu property'leri tanımlar:

- `value`
- `name`
- `label`

Eğer `StandardControlBase` üzerinden gidiyorsanız çoğu zaten miras gelir; sadece yeni alanlarınızı ekleyin:

```js
static get properties() {
  return {
    ...super.properties,
    myProp: { type: String, attribute: 'my-prop', reflect: true },
  };
}
```

### constructor() gerekli mi?

Zorunlu değil.

- Yeni default değer atamayacaksanız yazmayın.
- Yazarsanız `super()` çağırın ve sadece ihtiyaç duyulan default’ları verin.

### render() şablonu (label + input area + error)

Önerilen iskelet (event handler'lar alt sınıfta tanımlanmalıdır):

```js
render() {
  return html`
    ${this.renderLabel()}
    <div data-role="container">
      <input
        id=${this.fieldId}
        name=${ifDefined(this.name)}
        .value=${this.value ?? ''}
        ?required=${this.required}
        ?disabled=${this.disabled}
        ?readonly=${this.readonly}
        aria-labelledby=${ifDefined(this.labelId)}
        aria-label=${ifDefined(this.hideLabel ? this.label : undefined)}
        aria-errormessage=${ifDefined(this.errorId)}
        aria-invalid=${ifDefined(this.ariaInvalid)}
        @input=${this.#onInput}
        @change=${this.#onChange}
        @blur=${this.#onBlur}
      />
      ${this.renderClearButton()}
    </div>
    ${this.renderErrorMessage()}
  `;
}
```

### defineComponent() ile kayıt

```js
defineComponent('my-control', MyControl);
```

`defineComponent()`, aynı tag adı zaten aynı constructor ile kayıtlıysa işlem yapmaz. Aynı adı farklı bir constructor ile veya aynı constructor'ı başka bir adla kaydetmek `customElements.define()` hatasına yol açabilir.

## 4. REACTIVE PROPERTIES

Aşağıdaki listeler mevcut base sınıf koduna göredir.

### LightComponentBase

- Reactive property tanımlamaz.

### FormControlBase properties

- `name: String`
- `value: String`
- `label: String`
- `ariaInvalid: String` (`attribute: false`, `reflect: false`)
- `required: Boolean` (`reflect: true`)
- `disabled: Boolean` (`reflect: true`)
- `readonly: Boolean` (`reflect: true`)

### StandardControlBase properties

- `hideLabel: Boolean` (attribute: `hide-label`)
- `clearable: Boolean` (attribute: `clearable`)
- `placeholder: String`

### Reflect edenler

- `required`, `disabled`, `readonly` (`FormControlBase` içinde)
- `placeholder`, `hideLabel` ve `clearable` attribute alır, ancak base sınıfta `reflect: true` değildir.
- `ariaInvalid` attribute olarak DOM’a otomatik yansıtılmaz (`attribute: false`)
- Alt sınıflar ek property tanımlayabilir veya kendi reflection davranışlarını belirleyebilir.

### Custom property ekleme (super.properties birleştirme)

```js
static get properties() {
  return {
    ...super.properties,
    tone: { type: String, reflect: true },
    maxItems: { type: Number, attribute: 'max-items' },
  };
}
```

## 5. GETTER'LAR

### ID getter'ları

- `componentName`: minify-safe, stabil bileşen adı
- `uniqueId`: `FormControlMixin` tarafından `generateUniqueId()` ile üretilen instance id
- `fieldId`: input/select/textarea id
- `labelId`: label id
- `errorId`: hata mesajı varsa id

Amaç:

- `for` / `id` ilişkilendirmesi
- `aria-labelledby` ve `aria-errormessage` bağlama

### Durum getter'ları

- `invalid`: `ariaInvalid` üzerinden boolean kolay erişim
- `interacted`: FormControlBase’de ilk etkileşim sonrası doğrulama akışını kontrol eder

### render içinde kullanım örneği

```js
<input
  id=${this.fieldId}
  aria-labelledby=${ifDefined(this.labelId)}
  aria-errormessage=${ifDefined(this.errorId)}
  aria-invalid=${ifDefined(this.ariaInvalid)}
/>
```

## 6. PROTECTED RENDER METOTLARI

### Temel hook'lar

- `renderLabel()`
- `renderErrorMessage()`
- `renderClearButton()`
- (`StandardControlBase`) `renderLabelContent()`
- (`StandardControlBase`) `renderClearButtonContent()`

Evet, override edilebilirler. Ama kontrat korunmalı:

- Erişilebilirlik bağları (`labelId`, `fieldId`, `errorId`) bozulmamalı.
- `clearable/readonly/disabled` kontrolleri korunmalı.

### renderLabelContent() override örneği

```js
renderLabelContent() {
  return html`${this.label}${this.required ? html`<span aria-hidden="true"> *</span>` : nothing}`;
}
```

## 7. LIFECYCLE HOOKS (override edilebilecekler)

### setupFirstInteraction() ne zaman tetiklenir?

`setupFirstInteraction()` metodu, `FormControlBase.firstUpdated()` içinde çağrılır; yani ilk DOM güncellemesi tamamlandıktan sonra çalışır. `reset()` da ilk etkileşimi yeniden takip etmek için bu metodu çağırır.

Neden önemli?

`interacted` durumu, bileşenlerin doğrulama mesajlarını ne zaman göstereceğine karar vermesinde kullanılır. Bu tek başına tüm validasyonu engellemez: örneğin doğrudan `checkValidity()` çağrısı sonucu uygular ve mesajı gösterebilir. `setupFirstInteraction()`, kullanıcının ilk etkileşiminin hangi olayla bildirileceğini belirler.

Bu bir UX kararıdır ve bileşen türüne göre değişebilir:

- Text input için ilk yazma (`input`) doğru tetikleyici olabilir.
- Combobox için ilk açılma (`open`) veya ilk seçim daha uygun olabilir.
- Bazı özel kontrollerde ilk `blur` daha doğru davranış verebilir.

Bu hook'u yanlış kurgulamak veya atlamak, validation zamanlamasını bozarak UX'i sessizce kötüleştirebilir.

Önemli nokta: Etkileşimin ne zaman "ilk etkileşim" sayılacağına alt sınıf karar verir.

- `TextControlBase` dalında pratikte ilk `input` event'inde `first-interaction` dispatch edilir (`{ once: true }`).
- İsterseniz ilk `blur`, ilk `change` veya ilk `click` olayını baz alacak şekilde farklı strateji uygulayabilirsiniz.

Örnek (ilk input'ta tetikleme):

```js
setupFirstInteraction() {
  this.inputElement?.addEventListener(
    'input',
    () => this.dispatchCustomEvent('first-interaction'),
    { once: true }
  );
}
```

### validate(value)

`FormControlBase` içinde varsayılan required kontrolünü yapar. Alt sınıfta genişletin:

```js
validate(value) {
  const baseMessage = super.validate(value);
  if (baseMessage) return baseMessage;

  if (value && !/^[A-Z]/.test(value)) {
    return 'Değer büyük harf ile başlamalıdır.';
  }

  return '';
}
```

### Form reset ve resetValue

- `FormControlMixin`, ilk güncellemede native kontrolün formuna reset listener'ı ekler ve form resetinden sonra `reset()` çağırır.
- Başlangıç değerini değiştirmek için `resetValue` getter'ını override edin; gerektiğinde `reset()` davranışını da özelleştirebilirsiniz. Private form reset handler'ı override edilemez.

### updated(changed)

Güvenle override edilebilir; mutlaka `super.updated(changed)` çağırın.

### connectedCallback / disconnectedCallback

- Gerekmedikçe override etmeyin.
- Override ederseniz `super.connectedCallback()` / `super.disconnectedCallback()` zorunlu.
- `LightComponentBase` locale event listener kurduğu için `super` çağrısı özellikle kritik.

## 8. FORM ENTEGRASYONU

### value submit'e nasıl katılır?

Native input/select/textarea kullanan kontrollerde veri bu native eleman üzerinden katılır.

- Native kontrolün `name` değeri varsa, kontrol uygun durumdaysa ve bir forma bağlıysa form verisine katılır. Örneğin `disabled` kontroller submit edilmez.
- Değerin native kontrolle senkronizasyonu ve gönderim biçimi bileşene bağlıdır. Form kontrolü olmayan bileşenler bu davranışı sağlamaz.

### name attribute nasıl çalışır?

`name` reactive property’den input elemana aktarılır.

- Boşsa submitte anahtar üretilmez.

### required validasyonu otomatik mi?

- Native `required` ve `validity` altyapısı kullanılabilir; gerekli attribute ve event bağları somut kontrolün render'ında tanımlanmalıdır.
- `checkValidity()` bileşenin `validate(value)` sonucunu uygular, `invalid` durumunu ve native custom validity mesajını günceller, ardından `validate` event'i gönderir.
- Mesajın hangi etkileşimde gösterileceği somut bileşenin davranışına bağlıdır.

## 9. EVENT SİSTEMİ

### dispatchCustomEvent() kullanımı

İmza:

```js
dispatchCustomEvent(eventName, originalEvent, data);
```

- `eventName`: custom event adı
- `originalEvent`: varsa native event
- `data`: `detail` içine eklenecek ek alanlar

```js
this.dispatchCustomEvent('change', event);
this.dispatchCustomEvent('validate', null, { validationMessage: this.validationMessage });
```

Tam örnek:

```js
onInput = event => {
    event.stopPropagation();

    this.value = event.target.value;
    this.dispatchCustomEvent('input', event, {
        value: this.value,
        source: 'user',
    });
};
```

Yukarıdaki çağrıdan sonra event'i dinleyen tarafta `event.detail` örneği:

```js
{
  value: 'abc',
  source: 'user',
  originalEvent: InputEvent,
  synthetic: false
}
```

Oluşan event ayarları:

- `bubbles: true`
- `cancelable: true`
- `composed: true`
- `detail`: ek data ile birlikte `originalEvent` ve `synthetic`; son iki alan helper tarafından belirlenir.

### Yönetilen standart eventler

Bileşene göre değişmekle birlikte yaygın olanlar:

- `input`
- `change`
- `clear`
- `validate`
- `update`
- bazı kontrollerde `open` / `close` / `search` / `complete`

Not: `focus` ve `blur` çoğunlukla internal dinlenir; hepsi custom event olarak tekrar dispatch edilmez.

### Özel event fırlatma

```js
this.dispatchCustomEvent('rating-change', null, {
    value: this.value,
    source: 'keyboard',
});
```

## 10. MİXİNLER

### ID üretimi

`FormControlMixin`, `generateUniqueId()` ile her instance için `uniqueId` üretir. `fieldId`, `labelId` ve `errorId` bu değeri erişilebilirlik bağları için kullanır. `generateUniqueId()` bağımsız bir helper olarak da export edilir; ayrı bir `UniqueIdGeneratorMixin` yoktur.

### PropValidatorMixin

Ne sağlar:

- `requiredFields` alanları boşsa hata fırlatır
- `warningFields` koşulları sağlanıyorsa console warning üretir

Tanımlama örneği:

```js
get requiredFields() {
  return [...super.requiredFields, 'label', 'name'];
}

get warningFields() {
  return [
    ...super.warningFields,
    { fields: ['placeholder', 'label'], message: 'placeholder veya label vermeniz önerilir.' },
  ];
}
```

### SlotCollectorMixin

`SlotCollectorMixin` doğrudan dışa aktarılmaz; `LightComponentBase` içinde zorunlu olarak uygulanır. Bu tabandan türeyen bir bileşene tekrar eklemeyin. Başlangıçtaki doğrudan çocukları toplar ve `slot` attribute'una göre gruplar. `slot` verilmemişse veya değeri boşsa içerik `default` slot'a gider.

Native `<slot>` placeholder'ları taranmaz veya değiştirilmez. Bileşen, topladığı içeriği render etmek ya da veri olarak kullanmak için şu protected metotları kullanır:

- `renderSlot(name = 'default', fallback = nothing)`: Slot verilmişse içeriğini, verilmemişse fallback'i render eder.
- `slotted(name = 'default')`: Toplanan düğümlerin bir dizi kopyasını verir. Düğümler aynı DOM nesneleridir; içerik veri olarak kullanılacaksa filtreleme burada yapılabilir.
- `hasSlotted(name = 'default')`: Slot'un verilip verilmediğini bildirir; bilerek boş verilmiş bir slot için de `true` döner.

Örnek bileşen şablonu:

```js
render() {
  return html`
    <div>${this.renderSlot('default', 'İçerik yok')}</div>
    <footer>${this.renderSlot('footer', 'Alt bilgi yok')}</footer>
  `;
}
```

```html
<my-panel>
  <p>Ana içerik</p>
  <span slot="footer">Alt bilgi</span>
</my-panel>
```

Bir slot render edilmezse içeriği otomatik gösterilmez. Aynı düğümler aynı anda birden fazla yerde bulunamayacağı için aynı slot'u iki yerde render etmek içerikleri son konuma taşır.

#### Toplama ve yaşam döngüsü

- Çocuklar ilk render'dan önce bir kez toplanıp sınıflandırılır; `slotted()` ve `hasSlotted()` ilk `willUpdate()` aşamasından itibaren kullanılabilir.
- Belge hâlâ yükleniyorsa ilk güncelleme `DOMContentLoaded` olayını bekler; bu sırada çocuklar yerinde ve değiştirilmeden kalır. İlk render'da `renderSlot()` ile kullanılan içerik, `first-render` event'i gönderildiğinde yerindedir; ancak alt sınıfın tüm başlangıç işlemleri henüz tamamlanmış olmayabilir.
- İlk toplama sonrasında host'a doğrudan eklenen çocuklar otomatik olarak yeniden toplanmaz. Dinamik içerik için başlangıçta bir kapsayıcı element verip onun içeriğini güncelleyin.
- İlk render sonrasında host'un doğrudan çocuklarında dışarıdan yapılan görünür değişiklikler bir kez `console.error` ile bildirilir; slot'lar yeniden toplanmaz.
- Eski `validateNode()` ve `afterSlotsBinded()` hook'ları yoktur. Veriyi `willUpdate()` içinde `slotted()` ile okuyup gerektiğinde filtreleyin; render sonrası işlemler için Lit yaşam döngüsü hook'larını kullanın.

#### Template ve prop

- `<template slot="footer">` içindeki element ve metin düğümleri `footer` slot'una aktarılır; template'in kendisi render edilmez. İçerideki elementlerin `slot` attribute'ları bu gruplamayı değiştirmez ve korunur.
- Template içindeki yorum düğümleri alınmaz; yalnızca boşluktan oluşan metinler ise korunur. Buna karşılık host'un doğrudan çocuğu olan ve yalnızca boşluktan oluşan metinler slot'a alınmaz.
- `<template slot="footer"></template>` slot'u bilerek boş verir: `hasSlotted('footer')` `true`, `slotted('footer')` boş dizidir ve fallback gösterilmez. Bu davranış default slot için de geçerlidir.
- `prop="alan"` taşıyan doğrudan çocuk, slot yerine mevcut `alan` property'sine atanır; hem `prop` hem `slot` varsa `prop` önceliklidir. Lit property seçeneğinde `type: String` tanımlıysa markup serileştirilir; aksi halde element, template durumunda içerik düğümleri dizisi atanır. Hedef property yoksa düğüm slot'a da eklenmez.

#### İlk render öncesi görünürlük

İşlenmemiş çocukların görünmesini engellemek için uygulama CSS'ini bileşen markup'ından önce yükleyin. Örneğin `my-panel` için:

```css
my-panel:not(:defined) {
  display: none;
  pointer-events: none;
}

my-panel:state(collecting) {
  display: none;
  pointer-events: none;
}
```

İlk kural tanımlanmamış elementi, ikincisi tanımlanmış ama henüz ilk render'ını tamamlamamış host'u gizler. Her kullanılan tag için uygun selector sağlayın. Kuralları ayrı tutun: `:state()` desteklemeyen tarayıcılar ilk kuralı yine uygulayabilir, ancak tanımlama sonrasındaki görünmeyi bu yöntemle engelleyemez. `SlotCollectorMixin` custom state için `attachInternals()` çağırır; aynı elementte tekrar çağrılamayacağını dikkate alın.

### Birden fazla mixin uygulama

- `mixins(LightComponentBase, M1, M2)` -> `LightComponentBase` üstüne uygular; tabanın zaten içerdiği mixin'leri tekrar eklemeyin.
- `mixins(BaseClass, M1, M2)` -> mevcut herhangi bir base üstüne uygular.
- Uygulama sırası sağdan soladır: `mixins(BaseClass, M1, M2)`, `M1(M2(BaseClass))` oluşturur.

## 11. ifDefined ve spread DİREKTİFLERİ

### ifDefined ne zaman?

Attribute hiç yazılmamalıysa kullanın.

- `null/undefined` ise Lit `nothing` döner.

Örnek:

```js
aria-errormessage=${ifDefined(this.errorId)}
```

### spread ne zaman?

Bir attribute objesini elemana topluca uygulamak için.

Örnek:

```js
<input ${spread(this.getScopedAttrs('input'))} />
```

### getScopedAttrs() nasıl çalışır?

Host üzerindeki `prefix:attr-name="value"` formatındaki attribute’ları toplar.

Örnek:

- Host: `<my-control input:aria-label="Arama" input:data-test-id="q1">`
- `getScopedAttrs('input')` sonucu:
    - `{ 'aria-label': 'Arama', 'data-test-id': 'q1' }`

`spread` bu objeyi iç elemana set eder.
Bu attribute'lar kendi başlarına reactive property değildir; sonradan değiştirildiklerinde iç elemana aktarılmaları için bileşenin yeniden render edilmesi gerekir.
Aynı attribute bileşenin kendi template'inde de bağlanıyorsa iki bağ çakışabilir; hangi attribute'ların özelleştirilebildiğini ilgili bileşenin render'ından kontrol edin.

Somut uçtan uca örnek:

```html
<slug-input label="Slug" input:title="URL slug alanı" input:data-test-id="slug-input" input:autocomplete="off"></slug-input>
```

```js
render() {
  return html`
    <input
      ${spread(this.getScopedAttrs('input'))}
      id=${this.fieldId}
      name=${ifDefined(this.name)}
    />
  `;
}
```

Bu durumda input üzerinde oluşan attribute'lar:

- `title="URL slug alanı"`
- `data-test-id="slug-input"`
- `autocomplete="off"`

## 12. i18n

### setLocale(), registerLocale(), configure()

```js
import { getMessages, setLocale, registerLocale, configure } from './src/i18n/locale.js';

// Tam mesaj haritası gerekir; örnekte çevrilmemiş mesajlar İngilizce kalır.
registerLocale('de', {
  ...getMessages('en'),
  required: label => `${label || 'Dieses Feld'} ist erforderlich.`,
});

setLocale('de');

configure({
  locale: 'en',
  messages: {
    en: {
      required: label => `${label} is mandatory.`,
    },
  },
});
```

Yerleşik locale'ler `tr` ve `en`'dir. Yeni bir locale eklerken eksiksiz mesaj haritası verin; TypeScript kullanıyorsanız `LocaleRegistry` arayüzünü de genişletin. `configure({ messages })`, kayıtlı locale'lerde verilen anahtarları mevcut mesajlarla birleştirir.

`LightComponentBase`, host veya en yakın ata üzerindeki `lang` değerini kullanır. Desteklenen bir `lang` yoksa aktif locale'e başvurulur. `setLocale()`, `locale-change` event'i gönderir ve bağlı bileşenler bu event'te locale değerlerini yeniden okuyup güncelleme ister; belirli bir `lang` atanmış bileşenler o dili kullanmaya devam eder.

### Özel validation mesajı ekleme

En pratik yol `configure({ messages: ... })` ile mevcut locale mesajlarını override etmektir.

Örnek:

```js
configure({
    messages: {
        tr: {
            minlength: (label, len) => `${label} en az ${len} karakter olmalıdır (özel mesaj).`,
        },
    },
});
```

## 12.1 Formdata event ile submit değerini özelleştirme

`TextControlBase`, `autounmask` etkinse form verisine maskesiz değeri yazmak için kendi `formdata` listener'ını kullanır. Farklı bir dönüşüm gerektiğinde uygulama, ilgili formun `formdata` event'ini ayrıca dinleyebilir:

```js
const form = document.querySelector('#checkout-form');
if (!form) throw new Error('Checkout form not found');

function normalizePrice(event) {
    const values = event.formData.getAll('price');
    if (values.length !== 1 || typeof values[0] !== 'string') {
        throw new Error('Expected exactly one text price');
    }

    const normalized = values[0].replace(/\./g, '').replace(',', '.');
    event.formData.set('price', normalized);
}

form.addEventListener('formdata', normalizePrice);

// Listener artık gerekli olmadığında:
// form.removeEventListener('formdata', normalizePrice);
```

Notlar:

- Bu örnek `price` adının formda tek bir metin değeri için kullanıldığını varsayar. `FormData.set()`, aynı adlı birden fazla değer varsa hepsini tek değerle değiştirir.
- Listener'ı kullanımı sona erdiğinde, bağlandığı aynı form referansından kaldırın. Form ilişkisinin değişmesi veya bileşenin yeniden bağlanması gerekiyorsa listener yaşam döngüsünü ayrıca yönetin.
- Yerleşik `autounmask` ve ek listener birlikte kullanılırsa event sırası ve dönüşümlerin birbiriyle uyumu dikkate alınmalıdır.

## 13. TAM ÖRNEK BİLEŞEN

Aşağıdaki örnek:

- Hidden input kullanmaz
- Native input ile value yönetir
- Custom property içerir (`strict`)
- Custom `validate()` içerir
- Custom event fırlatır (`slug-ready`)

```js
import { html } from 'lit';
import { ifDefined, defineComponent } from './src/modules/utilities.js';
import { spread } from './src/modules/spread.js';
import StandardControlBase from './src/base/standard-control-base.js';

class SlugInput extends StandardControlBase {
    static get properties() {
        return {
            ...super.properties,
            strict: { type: Boolean, reflect: true },
        };
    }

    constructor() {
        super();
        this.strict = true;
        this.value = '';
        this.label = 'Slug';
        this.name = 'slug';
    }

    get inputElement() {
        return this.renderRoot?.querySelector('input');
    }

    setupFirstInteraction() {
        this.inputElement?.addEventListener(
            'input',
            () => {
                this.dispatchCustomEvent('first-interaction');
            },
            { once: true }
        );
    }

    updated(changed) {
        super.updated(changed);

        if (changed.has('value') && this.value && this.checkValidity()) {
            this.dispatchCustomEvent('slug-ready', null, { value: this.value });
        }
    }

    onInput = event => {
        event.stopPropagation();
        const raw = event.target.value ?? '';
        const next = raw
            .toLowerCase()
            .replace(/\s+/g, '-')
            .replace(/[^a-z0-9-]/g, '');

        event.target.value = next;
        this.value = next;
        this.dispatchCustomEvent('input', event, { value: this.value });
    };

    onChange = event => {
        event.stopPropagation();
        this.dispatchCustomEvent('change', event, { value: this.value });
    };

    onBlur = () => {
        this.checkValidity();
    };

    validate(value) {
        const baseMessage = super.validate(value);
        if (baseMessage) return baseMessage;

        if (!value) return '';
        if (value.startsWith('-') || value.endsWith('-')) {
            return 'Slug tire ile başlayamaz veya bitemez.';
        }

        if (this.strict && value.includes('--')) {
            return 'Ardışık tire kullanılamaz.';
        }

        if (value.length < 3) {
            return 'Slug en az 3 karakter olmalıdır.';
        }

        return '';
    }

    renderLabelContent() {
        return html`${this.label}${this.required ? html`<span aria-hidden="true"> *</span>` : ''}`;
    }

    render() {
        return html`
            ${this.renderLabel()}
            <div data-role="container">
                <input
                    ${spread(this.getScopedAttrs('input'))}
                    id=${this.fieldId}
                    name=${ifDefined(this.name)}
                    .value=${this.value ?? ''}
                    ?required=${this.required}
                    ?disabled=${this.disabled}
                    ?readonly=${this.readonly}
                    placeholder=${ifDefined(this.placeholder)}
                    aria-labelledby=${ifDefined(this.labelId)}
                    aria-label=${ifDefined(this.hideLabel ? this.label : undefined)}
                    aria-errormessage=${ifDefined(this.errorId)}
                    aria-invalid=${ifDefined(this.ariaInvalid)}
                    @input=${this.onInput}
                    @change=${this.onChange}
                    @blur=${this.onBlur}
                />
                ${this.renderClearButton()}
            </div>
            ${this.renderErrorMessage()}
        `;
    }
}

defineComponent('slug-input', SlugInput);
```

---

## Kısa kontrol listesi

Yeni bileşen yazarken:

- `...super.properties` ile genişlet.
- Native form kontrolünü gerçekten render et (`input/select/textarea`).
- Form kontrolü için uygun `FormControlBase`, `StandardControlBase` veya özelleşmiş tabanı seç.
- `inputElement` getter’ını doğru döndür.
- `setupFirstInteraction()` unutma (FormControlBase dalında).
- `validate(value)` içinde önce `super.validate(value)` çağır.
- `fieldId/labelId/errorId` erişilebilirlik bağlarını koru.
- Gerekirse `getScopedAttrs + spread` ile scoped attribute forward et.
- Kayıt için `defineComponent()` kullan.
