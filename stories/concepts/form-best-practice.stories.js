import { html } from 'lit';

export default {
    title: 'Kavramlar/Form/Örnekler',
    tags: ['!dev'],
};

export const NativeValidation = {
    render: () => html`
        <style>
            .form-validation-demo {
                max-width: 24rem;
            }

            .form-validation-demo form {
                display: grid;
                gap: 1.5rem;
            }

            .form-validation-demo label {
                display: grid;
                gap: 0.4rem;
            }

            .form-validation-demo input,
            .form-validation-demo select,
            .form-validation-demo button {
                font: inherit;
                padding: 0.4rem;
            }

            .form-validation-demo button {
                margin-left: auto;
                width: 150px;
            }

            .form-validation-demo input:user-invalid,
            .form-validation-demo select:user-invalid {
                border: 2px solid #b42318;
            }

            .form-validation-demo p {
                margin: 0;
            }
        </style>
        <div class="form-validation-demo">
            <form
                @submit=${event => {
                    event.preventDefault();
                    const form = event.currentTarget;
                    const data = new FormData(form);
                    const status = form.querySelector('[role="status"]');

                    if (!data.get('fullName').trim()) {
                        status.textContent = 'Ad soyad alanını doldurun.';
                        return;
                    }

                    status.textContent = 'Gönderim simüle edildi; sunucuya veri gönderilmedi.';
                }}
            >
                <label>
                    Ad soyad
                    <input name="fullName" type="text" placeholder="Ad soyad" required />
                </label>
                <label>
                    E-posta
                    <input name="email" type="email" placeholder="E-posta" required />
                </label>
                <label>
                    Katılım türü
                    <select name="attendance" required>
                        <option value="">Katılım türü seçin</option>
                        <option value="in-person">Yüz yüze</option>
                        <option value="online">Çevrim içi</option>
                    </select>
                </label>
                <button type="submit">Kayıt ol</button>
                <p role="status"></p>
            </form>
        </div>
    `,
    parameters: {
        docs: {
            codePanel: true,
            source: {
                code: `<style>
            input:user-invalid,
            select:user-invalid {
                border: 2px solid #b42318;
            }

            /* ... */
        </style>

        <form>
            <label>
                Ad soyad
                <input name="fullName" type="text" placeholder="Ad soyad" required />
            </label>
            <label>
                E-posta
                <input name="email" type="email" placeholder="E-posta" required />
            </label>
            <label>
                Katılım türü
                <select name="attendance" required>
                    <option value="">Katılım türü seçin</option>
                    <option value="in-person">Yüz yüze</option>
                    <option value="online">Çevrim içi</option>
                </select>
            </label>

            <button type="submit">Kayıt ol</button>

            <p role="status"></p>
        </form>`,
                language: 'html',
            },
        },
    },
};

export const AccessibleForm = {
    render: () => html`
        <style>
            .form-accessibility-demo {
                display: grid;
                gap: 1.5rem;
                max-width: 24rem;
            }

            .form-accessibility-demo div {
                display: grid;
                gap: 0.4rem;
            }

            .form-accessibility-demo input,
            .form-accessibility-demo select,
            .form-accessibility-demo button {
                font: inherit;
                padding: 0.4rem;
            }

            .form-accessibility-demo button {
                margin-left: auto;
                width: 150px;
            }

            .form-accessibility-demo input:user-invalid,
            .form-accessibility-demo select:user-invalid {
                border: 2px solid #b42318;
            }

            .form-accessibility-demo p {
                margin: 0;
            }
        </style>
        <form
            class="form-accessibility-demo"
            @submit=${event => {
                event.preventDefault();
                const form = event.currentTarget;
                const data = new FormData(form);
                const status = form.querySelector('[role="status"]');

                if (!data.get('fullName').trim()) {
                    status.textContent = 'Ad soyad alanını doldurun.';
                    return;
                }

                status.textContent = 'Gönderim simüle edildi; sunucuya veri gönderilmedi.';
            }}
        >
            <div>
                <label for="accessible-full-name">Ad soyad</label>
                <input id="accessible-full-name" name="fullName" type="text" placeholder="Ad soyad" autocomplete="name" required />
            </div>
            <div>
                <label for="accessible-email">E-posta</label>
                <input id="accessible-email" name="email" type="email" placeholder="E-posta" autocomplete="email" required />
            </div>
            <div>
                <label for="accessible-attendance">Katılım türü</label>
                <select id="accessible-attendance" name="attendance" required>
                    <option value="">Katılım türü seçin</option>
                    <option value="in-person">Yüz yüze</option>
                    <option value="online">Çevrim içi</option>
                </select>
            </div>
            <button type="submit">Kayıt ol</button>
            <p role="status"></p>
        </form>
    `,
    parameters: {
        docs: {
            codePanel: true,
            source: {
                code: `<form >
            <div>
                <label for="accessible-full-name">Ad soyad</label>
                <input id="accessible-full-name" name="fullName" type="text" placeholder="Ad soyad" autocomplete="name" required />
            </div>
            <div>
                <label for="accessible-email">E-posta</label>
                <input id="accessible-email" name="email" type="email" placeholder="E-posta" autocomplete="email" required />
            </div>
            <div>
                <label for="accessible-attendance">Katılım türü</label>
                <select id="accessible-attendance" name="attendance" required>
                    <option value="">Katılım türü seçin</option>
                    <option value="in-person">Yüz yüze</option>
                    <option value="online">Çevrim içi</option>
                </select>
            </div>
            <button type="submit">Kayıt ol</button>
            <p role="status"></p>
        </form>`,
                language: 'html',
            },
        },
    },
};

export const FormControls = {
    render: () => html`
        <style>
            .form-controls-demo {
                display: grid;
                gap: 1.5rem;
                max-width: 24rem;
            }

            .form-controls-demo .field {
                display: grid;
                gap: 0.4rem;
            }

            .form-controls-demo fieldset {
                display: grid;
                gap: 0.5rem;
            }

            .form-controls-demo input,
            .form-controls-demo button {
                font: inherit;
            }

            .form-controls-demo input:not([type='radio']),
            .form-controls-demo button {
                padding: 0.4rem;
            }

            .form-controls-demo button {
                margin-left: auto;
                width: 150px;
            }

            .form-controls-demo input:user-invalid {
                border: 2px solid #b42318;
            }

            .form-controls-demo p,
            .form-controls-demo pre {
                margin: 0;
            }

            .form-controls-demo pre {
                white-space: pre-wrap;
                overflow-wrap: anywhere;
            }
        </style>
        <form
            class="form-controls-demo"
            @submit=${event => {
                event.preventDefault();
                const form = event.currentTarget;
                const data = new FormData(form);
                const status = form.querySelector('[role="status"]');

                if (!data.get('fullName').trim()) {
                    status.textContent = 'Ad soyad alanını doldurun.';
                    return;
                }

                status.textContent = `Gönderim simüle edildi; sunucuya veri gönderilmedi.\nForm verisi:\n${new URLSearchParams(data).toString()}`;
            }}
        >
            <div class="field">
                <label for="controls-event">Etkinlik</label>
                <input id="controls-event" name="event" type="text" value="Web Atölyesi" readonly />
            </div>
            <div class="field">
                <label for="controls-full-name">Ad soyad</label>
                <input id="controls-full-name" name="fullName" type="text" autocomplete="name" required />
            </div>
            <div class="field">
                <label for="controls-email">E-posta</label>
                <input id="controls-email" name="email" type="email" autocomplete="email" required />
            </div>
            <fieldset>
                <legend>Katılım türü</legend>
                <label><input type="radio" name="attendance" value="in-person" required /> Yüz yüze</label>
                <label><input type="radio" name="attendance" value="online" /> Çevrim içi</label>
            </fieldset>
            <div class="field">
                <label for="controls-discount">İndirim kodu</label>
                <input id="controls-discount" name="discountCode" type="text" disabled aria-describedby="controls-discount-hint" />
                <p id="controls-discount-hint">Bu etkinlikte indirim kodu kullanılamıyor.</p>
            </div>
            <button type="submit">Kayıt ol</button>
            <pre role="status"></pre>
        </form>
    `,
};
