import { html, render } from 'lit';
import { DataTable, defineComponent } from '../../../../dist/custom-ui.js';
import '../../../../src/styles/table.css';

defineComponent('t-table', DataTable);

export default {
    title: 'Bileşenler/Liste Bileşenleri/Table',
};

export const Default = {
    render: () => {
        const host = document.createElement('div');

        render(
            html`<t-table
                table:aria-label="Ürünler"
                .fields=${[
                    { key: 'name', label: 'Ürün' },
                    { key: 'price', label: 'Fiyat (TL)', tdClass: 'numeric', thClass: 'numeric' },
                ]}
                .items=${[
                    { name: 'Defter', price: 80 },
                    { name: 'Kalem', price: 25 },
                    { name: 'Ajanda', price: 150 },
                ]}
            ></t-table>`,
            host
        );

        return host.firstElementChild;
    },
};
