import { html } from 'lit';

export default {
    title: 'Kavramlar/Erişilebilirlik/Örnekler',
};

export const VisibleFocus = {
    render: () => html`
        <style>
            .accessibility-focus-demo:focus-visible {
                outline: 3px solid #005fcc;
                outline-offset: 2px;
            }
        </style>
        <button type="button" class="accessibility-focus-demo">Kaydet</button>
    `,
    tags: ['!dev'],
    parameters: {
        docs: {
            canvas: { sourceState: 'shown' },
            codePanel: true,
            source: {
                code: `<button type="button" class="accessibility-focus-demo">Kaydet</button>

<style>
    .accessibility-focus-demo:focus-visible {
        outline: 3px solid #005fcc;
        outline-offset: 2px;
    }
</style>`,
                language: 'html',
            },
        },
    },
};

export const ColorAndAccessibleError = {
    render: () => html`
        <style>
            .accessibility-invalid-email {
                display: grid;
                gap: 0.35rem;
                max-width: 24rem;
            }

            .accessibility-invalid-email__control {
                display: flex;
                align-items: center;
                gap: 0.4rem;
            }

            .accessibility-invalid-email input {
                flex: 1;
                padding: 0.5rem;
                font: inherit;
            }

            .accessibility-invalid-email input[aria-invalid='true'] {
                border: 2px solid #b42318;
            }

            .accessibility-invalid-email__icon,
            .accessibility-invalid-email__message {
                color: #b42318;
            }

            .accessibility-invalid-email__icon {
                font-weight: 700;
            }

            .accessibility-invalid-email__message {
                margin: 0;
            }
        </style>
        <form class="accessibility-invalid-email">
            <label for="accessibility-invalid-email">E-posta adresi</label>
            <div class="accessibility-invalid-email__control">
                <input id="accessibility-invalid-email" name="email" type="email" value="ali" required aria-invalid="true" aria-errormessage="accessibility-email-error" />
                <span class="accessibility-invalid-email__icon" aria-hidden="true">!</span>
            </div>
            <p id="accessibility-email-error" class="accessibility-invalid-email__message">Geçerli bir e-posta adresi girin. Örnek: ad@ornek.com.</p>
        </form>
    `,
    tags: ['!dev'],
    parameters: {
        docs: {
            canvas: { sourceState: 'shown' },
            codePanel: true,
            source: {
                code: `
<form>
    <label for="accessibility-invalid-email">E-posta adresi</label>
    <div>
        <input
            id="accessibility-invalid-email"
            name="email"
            type="email"
            value="ali"
            required
            aria-invalid="true"
            aria-errormessage="accessibility-email-error"
        />
        <span aria-hidden="true">!</span>
    </div>
    <p id="accessibility-email-error">
        Geçerli bir e-posta adresi girin. Örnek: ad@ornek.com.
    </p>
</form>`,
                language: 'html',
            },
        },
    },
};
