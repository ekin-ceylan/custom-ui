import { html } from 'lit';
import userEvent from '@testing-library/user-event';
import DataTable from '../../components/table/data-table.js';
import TableField from '../../models/TableField.js';

defineElement('t-table', DataTable);

async function initTable(props = {}) {
    const host = document.createElement('t-table');
    Object.assign(host, props);
    document.body.appendChild(host);
    await host.updateComplete;
    return host;
}

describe.skip('DataTable', () => {
    afterEach(() => {
        document.body.innerHTML = '';
    });

    it('renders table headers and rows from fields/items', async () => {
        const host = await initTable({
            fields: [
                { key: 'name', label: 'Name' },
                { key: 'age', label: 'Age', tdClass: 'numeric' },
            ],
            items: [{ name: 'Ada', age: 37, _trClass: 'is-active' }],
        });

        const headers = Array.from(host.querySelectorAll('thead th'));
        const cells = Array.from(host.querySelectorAll('tbody td'));
        const row = host.querySelector('tbody tr');

        expect(headers.map(header => header.textContent.trim())).toEqual(['Name', 'Age']);
        expect(cells.map(cell => cell.textContent.trim())).toEqual(['Ada', '37']);
        expect(row.className).toContain('is-active');
        expect(cells[1].className).toContain('numeric');
    });

    it('dispatches sort-click with the selected sort key', async () => {
        const host = await initTable({
            fields: [{ key: 'name', label: 'Name', sortKey: 'fullName' }],
            items: [{ name: 'Ada' }],
        });

        const eventPromise = new Promise(resolve => {
            host.addEventListener('sort-click', resolve, { once: true });
        });

        host.querySelector('button.th-sort').click();

        const event = await eventPromise;

        expect(event.detail.column).toBe('fullName');
        expect(event.detail.field.key).toBe('name');
        expect(event.detail.originalEvent).toBeInstanceOf(Event);
    });

    it('renders custom cell content through field.render', async () => {
        const host = await initTable({
            fields: [
                {
                    key: 'name',
                    label: 'Name',
                    render: ({ value, index }) => html`<strong data-index=${String(index)}>${String(value).toUpperCase()}</strong>`,
                },
            ],
            items: [{ name: 'Ada' }],
        });

        const customCell = host.querySelector('tbody strong');

        expect(customCell).not.toBeNull();
        expect(customCell.textContent).toBe('ADA');
        expect(customCell.dataset.index).toBe('0');
    });

    it('shows state row when there are no items and does not render pagination', async () => {
        const host = await initTable({
            fields: [{ key: 'name', label: 'Name' }],
            items: [],
            emptyText: 'No rows yet.',
        });

        const stateRow = host.querySelector('tbody tr.table-state-row');

        expect(stateRow).not.toBeNull();
        expect(stateRow.textContent.trim()).toBe('No rows yet.');
        expect(host.querySelector('.pagination')).toBeNull();
    });
});

describe('DataTable field styles and classes', () => {
    afterEach(() => {
        document.body.innerHTML = '';
    });

    it('applies field styles and classes to headers and cells', async () => {
        const host = await initTable({
            fields: [
                {
                    key: 'name',
                    label: 'Name',
                    thStyle: 'text-align: left;',
                    thClass: 'column-heading',
                    tdStyle: 'color: red;',
                    tdClass: 'highlighted',
                },
            ],
            items: [{ name: 'Ada' }],
        });

        const header = host.querySelector('thead th');
        const cell = host.querySelector('tbody td');

        expect(header.classList.contains('column-heading')).toBe(true);
        expect(header.style.textAlign).toBe('left');
        expect(cell.classList.contains('highlighted')).toBe(true);
        expect(cell.style.color).toBe('red');
    });
});

describe('DataTable scoped attributes', () => {
    afterEach(() => {
        document.body.innerHTML = '';
    });

    it('forwards table-scoped attributes to the inner table on render', async () => {
        const host = document.createElement('t-table');
        host.setAttribute('id', 'host-id');
        host.setAttribute('table:id', 'inner-id');
        host.setAttribute('table:aria-label', 'Employees');
        host.setAttribute('other:title', 'Not forwarded');
        document.body.appendChild(host);
        await host.updateComplete;

        const table = host.querySelector('table');
        expect(host.id).toBe('host-id');
        expect(table.id).toBe('inner-id');
        expect(table.getAttribute('aria-label')).toBe('Employees');
        expect(table.hasAttribute('title')).toBe(false);

        host.setAttribute('table:aria-label', 'People');
        host.removeAttribute('table:id');
        host.requestUpdate();
        await host.updateComplete;
        expect(table.getAttribute('aria-label')).toBe('People');
        expect(table.hasAttribute('id')).toBe(false);
    });
});

describe('DataTable sorting', () => {
    afterEach(() => {
        document.body.innerHTML = '';
    });

    it('reflects multiple external sort criteria and their priorities without sorting items', async () => {
        const items = [{ name: 'Zoe' }, { name: 'Ada' }];
        const host = await initTable({
            fields: [
                { key: 'name', label: 'Name', sortKey: 'lastName' },
                { key: 'other', label: 'Other', sortable: true },
                { key: 'lastName', label: 'Non-sortable' },
            ],
            items,
        });
        const [nameHeader, otherHeader, nonSortableHeader] = host.querySelectorAll('th');

        expect(nameHeader.hasAttribute('data-sort')).toBe(false);
        expect(nameHeader.querySelectorAll('svg')).toHaveLength(2);

        host.sort = [
            { column: 'lastName', direction: 'asc' },
            { column: 'other', direction: 'desc' },
        ];
        await host.updateComplete;

        expect(nameHeader.getAttribute('data-sort')).toBe('asc');
        expect(nameHeader.getAttribute('aria-sort')).toBe('ascending');
        expect(otherHeader.getAttribute('data-sort')).toBe('desc');
        expect(otherHeader.hasAttribute('aria-sort')).toBe(false);
        expect(nameHeader.querySelector('[data-sort-priority]').textContent).toBe('1');
        expect(otherHeader.querySelector('[data-sort-priority]').textContent).toBe('2');
        expect(otherHeader.querySelector('button').getAttribute('aria-label')).toContain(host.localeMessages.sortColumnStateAriaLabel('desc', 2));
        expect(host.querySelectorAll('th[aria-sort]')).toHaveLength(1);
        expect(nonSortableHeader.hasAttribute('data-sort')).toBe(false);
        expect(host.items).toBe(items);
        expect(Array.from(host.querySelectorAll('tbody tr td:first-child'), cell => cell.textContent.trim())).toEqual(['Zoe', 'Ada']);

        host.sort = [{ column: 'other', direction: 'asc' }];
        await host.updateComplete;
        expect(nameHeader.hasAttribute('data-sort')).toBe(false);
        expect(nameHeader.hasAttribute('aria-sort')).toBe(false);
        expect(nameHeader.querySelectorAll('svg')).toHaveLength(2);
        expect(otherHeader.getAttribute('data-sort')).toBe('asc');
        expect(otherHeader.getAttribute('aria-sort')).toBe('ascending');
        expect(otherHeader.querySelector('[data-sort-priority]')).toBeNull();

        host.sort = [];
        await host.updateComplete;
        expect(otherHeader.hasAttribute('data-sort')).toBe(false);
        expect(otherHeader.hasAttribute('aria-sort')).toBe(false);
        expect(otherHeader.querySelectorAll('svg')).toHaveLength(2);
    });

    it('rejects invalid sort criteria', async () => {
        const host = await initTable();
        host.sort = [{ column: 'name', direction: 'ascending' }];
        await expect(host.updateComplete).rejects.toThrow("'sort' must be an array");
    });

    it('exposes an independent snapshot of the current criteria in sort-click', async () => {
        const host = await initTable({
            fields: [{ key: 'name', label: 'Name', sortable: true }],
            sort: [{ column: 'name', direction: 'desc' }],
        });
        const onSort = vi.fn();
        host.addEventListener('sort-click', onSort);
        host.querySelector('button').click();

        const detail = onSort.mock.calls[0][0].detail;
        expect(detail.column).toBe('name');
        expect(detail.sort).toEqual([{ column: 'name', direction: 'desc' }]);
        expect(detail.sort).not.toBe(host.sort);
        detail.sort[0].direction = 'asc';
        expect(host.sort[0].direction).toBe('desc');
        expect(host.querySelector('th').getAttribute('data-sort')).toBe('desc');
    });

    it('sets aria-sort on only one header when sort keys are shared', async () => {
        const field = { key: 'name', label: 'Name', sortable: true };
        const host = await initTable({ fields: [field, field], sort: [{ column: 'name', direction: 'desc' }] });
        expect(host.querySelectorAll('th[data-sort="desc"]')).toHaveLength(2);
        expect(host.querySelectorAll('th[aria-sort="descending"]')).toHaveLength(1);
    });

    it('renders sort icons only for sortable headers and dispatches the sort key', async () => {
        const host = await initTable({
            fields: [
                { key: 'name', label: 'Name', sortable: true },
                { key: 'fullName', label: 'Full name', sortKey: 'person.fullName' },
                { key: 'age', label: 'Age' },
            ],
            items: [],
        });

        const headers = Array.from(host.querySelectorAll('thead th'));
        const sortButtons = Array.from(host.querySelectorAll('thead button'));

        expect(headers[0].querySelectorAll('svg')).toHaveLength(2);
        expect(headers[1].querySelectorAll('svg')).toHaveLength(2);
        expect(headers[2].querySelector('button')).toBeNull();
        expect(sortButtons).toHaveLength(2);

        const eventPromise = new Promise(resolve => {
            host.addEventListener('sort-click', resolve, { once: true });
        });

        sortButtons[1].click();

        const event = await eventPromise;

        expect(event.detail.column).toBe('person.fullName');
        expect(event.detail.field.key).toBe('fullName');
        expect(event.detail.originalEvent).toBeInstanceOf(Event);

        const defaultSortEventPromise = new Promise(resolve => {
            host.addEventListener('sort-click', resolve, { once: true });
        });

        sortButtons[0].click();

        const defaultSortEvent = await defaultSortEventPromise;

        expect(defaultSortEvent.detail.column).toBe('name');
    });

    it('dispatches once from header, button and keyboard activation', async () => {
        const host = await initTable({
            fields: [
                { key: 'name', label: 'Name', sortable: true },
                { key: 'age', label: 'Age' },
            ],
        });
        const [header, nonSortableHeader] = host.querySelectorAll('th');
        const button = header.querySelector('button');
        const onSort = vi.fn();
        const user = userEvent.setup();
        host.addEventListener('sort-click', onSort);

        expect(button.getAttribute('aria-label')).toBe(host.localeMessages.sortColumnAriaLabel('Name'));
        expect(button.textContent.trim()).toBe('');

        header.click();
        expect(onSort).toHaveBeenCalledTimes(1);
        expect(onSort.mock.calls[0][0].detail.column).toBe('name');

        button.click();
        expect(onSort).toHaveBeenCalledTimes(2);

        nonSortableHeader.click();
        expect(onSort).toHaveBeenCalledTimes(2);

        button.focus();
        await user.keyboard('{Enter} ');
        expect(onSort).toHaveBeenCalledTimes(4);
    });

    it('uses the field key as sortKey when sortable is enabled', () => {
        const field = new TableField({ key: 'name', sortable: true });
        const customSortField = new TableField({ key: 'name', sortKey: 'person.name' });

        expect(field.sortKey).toBe('name');
        expect(field.sortable).toBe(true);
        expect(customSortField.sortKey).toBe('person.name');
        expect(customSortField.sortable).toBe(true);
    });
});
