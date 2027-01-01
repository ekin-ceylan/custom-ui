import { html } from 'lit';
import userEvent from '@testing-library/user-event';
import DataTable from '../../../components/collection/data-table.js';
import TableField from '../../../models/TableField.js';
import TableColumn from '../../../components/parts/table-column.js';
import TableRow from '../../../components/parts/table-row.js';
import TableCell from '../../../components/parts/table-cell.js';

defineElement('t-table', DataTable);
defineElement('table-column', TableColumn);
defineElement('table-row', TableRow);
defineElement('table-cell', TableCell);

async function initTable(props = {}) {
    const host = document.createElement('t-table');
    Object.assign(host, props);
    document.body.appendChild(host);
    await host.updateComplete;
    return host;
}

describe('TABLE-101 DataTable rendering', () => {
    afterEach(() => {
        document.body.innerHTML = '';
    });

    it('TABLE-101 renders table headers and rows from fields/items', async () => {
        const host = await initTable({
            fields: [
                { key: 'name', label: 'Name' },
                { key: 'age', label: 'Age', tdClass: 'numeric' },
            ],
            items: [{ name: 'Ada', age: 37 }],
        });

        const headers = Array.from(host.querySelectorAll('thead th'));
        const cells = Array.from(host.querySelectorAll('tbody td'));

        expect(headers.map(header => header.textContent.trim())).toEqual(['Name', 'Age']);
        expect(cells.map(cell => cell.textContent.trim())).toEqual(['Ada', '37']);
        expect(cells[1].className).toContain('numeric');
    });
});

describe('STYLE-201 DataTable field styles and classes', () => {
    afterEach(() => {
        document.body.innerHTML = '';
    });

    it('STYLE-201 applies field styles and classes to headers and cells', async () => {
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

describe('CELL-301 DataTable cell renderer', () => {
    afterEach(() => {
        document.body.innerHTML = '';
    });

    it('CELL-301 renders interactive custom content with row context', async () => {
        const items = [{ name: 'Ada' }, { name: 'Grace' }];
        const onAction = vi.fn();
        const renderer = vi.fn(({ item, index }) => html`<button type="button" @click=${() => onAction(item)}>Open ${index}</button>`);
        const actionField = new TableField({ key: 'actions', label: 'Actions', tdClass: 'actions', tdStyle: 'text-align: right;', cellRenderer: renderer });
        const host = await initTable({
            fields: [{ key: 'name', label: 'Name' }, actionField],
            items,
        });

        const rows = host.querySelectorAll('tbody tr');
        const cell = rows[1].querySelectorAll('td')[1];
        expect(renderer).toHaveBeenNthCalledWith(2, { field: actionField, item: items[1], value: undefined, index: 1 });
        expect(cell.querySelector('button').textContent.trim()).toBe('Open 1');
        cell.querySelector('button').click();
        expect(onAction).toHaveBeenCalledWith(items[1]);
        expect(rows[0].querySelector('td').textContent.trim()).toBe('Ada');
    });

    it('CELL-302 retains cell styles when using a custom renderer', async () => {
        const field = new TableField({
            key: 'name',
            label: 'Name',
            tdClass: 'actions',
            tdStyle: 'text-align: right;',
            cellRenderer: ({ value }) => html`<span>${value}</span>`,
        });
        const host = await initTable({ fields: [field], items: [{ name: 'Ada' }] });
        const cell = host.querySelector('tbody td');

        expect(cell.className).toBe('actions');
        expect(cell.style.textAlign).toBe('right');
        expect(cell.querySelector('span').textContent).toBe('Ada');
    });

    it('CELL-303 updates the renderer index when rows change', async () => {
        const items = [{ name: 'Ada' }, { name: 'Grace' }];
        const host = await initTable({
            fields: [{ key: 'name', label: 'Name', cellRenderer: ({ index }) => html`<span>${index}</span>` }],
            items,
        });

        expect(host.querySelectorAll('tbody span')[1].textContent).toBe('1');
        host.items = [items[1]];
        await host.updateComplete;
        expect(host.querySelector('tbody span').textContent).toBe('0');
    });

    it('CELL-304 passes the cell value and uses an empty renderer result', async () => {
        const renderer = vi.fn(() => null);
        const field = { key: 'name', label: 'Name', cellRenderer: renderer };
        const item = { name: 'Ada' };
        const host = await initTable({
            fields: [field],
            items: [item],
        });

        expect(renderer).toHaveBeenCalledWith({ field, item, value: 'Ada', index: 0 });
        expect(host.querySelector('tbody td').textContent.trim()).toBe('');
    });
});

describe('ATTR-401 DataTable scoped attributes', () => {
    afterEach(() => {
        document.body.innerHTML = '';
    });

    it('ATTR-401 forwards table-scoped attributes to the inner table on render', async () => {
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

describe('SORT-501 DataTable sorting', () => {
    afterEach(() => {
        document.body.innerHTML = '';
    });

    it('SORT-501 reflects external sort criteria and priorities without sorting items', async () => {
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

    it('SORT-502 rejects invalid sort criteria', async () => {
        const host = await initTable();
        host.sort = [{ column: 'name', direction: 'ascending' }];
        await expect(host.updateComplete).rejects.toThrow("'sort' must be an array");
    });

    it('SORT-503 exposes an independent snapshot of the current criteria in sort-click', async () => {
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

    it('SORT-504 sets aria-sort on only one header when sort keys are shared', async () => {
        const field = { key: 'name', label: 'Name', sortable: true };
        const host = await initTable({ fields: [field, field], sort: [{ column: 'name', direction: 'desc' }] });
        expect(host.querySelectorAll('th[data-sort="desc"]')).toHaveLength(2);
        expect(host.querySelectorAll('th[aria-sort="descending"]')).toHaveLength(1);
    });

    it('SORT-505 renders sort controls only for sortable headers', async () => {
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
    });

    it('SORT-506 dispatches the custom or default sort key', async () => {
        const host = await initTable({
            fields: [
                { key: 'name', label: 'Name', sortable: true },
                { key: 'fullName', label: 'Full name', sortKey: 'person.fullName' },
            ],
        });
        const sortButtons = Array.from(host.querySelectorAll('thead button'));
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

    it('SORT-507 dispatches once from header, button and keyboard activation', async () => {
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
});

describe('MARKUP-601 DataTable markup parts', () => {
    afterEach(() => {
        document.body.innerHTML = '';
    });

    /** @param {string} markup */
    async function initMarkupTable(markup) {
        document.body.innerHTML = markup;
        const host = document.body.querySelector('t-table');
        await host.updateComplete;
        await host.updateComplete;
        return host;
    }

    it('MARKUP-601 converts columns, rows and cells into fields and items', async () => {
        const host = await initMarkupTable(`
            <t-table>
                <table-column key="name" label="Name" sortable th-class="heading" th-style="color: red;" td-class="cell" td-style="color: blue;"></table-column>
                <table-column key="experience" sort-key="years">Experience</table-column>
                <table-column key="actions" label="Actions"></table-column>
                <table-row>
                    <table-cell>Ada</table-cell>
                    <table-cell value="5"><strong>5 years</strong></table-cell>
                    <table-cell key="actions"><button type="button">Delete</button></table-cell>
                </table-row>
            </t-table>
        `);

        expect(host.fields.map(({ key, label, sortable, sortKey }) => ({ key, label, sortable, sortKey }))).toEqual([
            { key: 'name', label: 'Name', sortable: true, sortKey: 'name' },
            { key: 'experience', label: 'Experience', sortable: true, sortKey: 'years' },
            { key: 'actions', label: 'Actions', sortable: false, sortKey: '' },
        ]);
        expect(host.items).toEqual([{ name: 'Ada', experience: '5', actions: 'Delete' }]);
        expect(host.querySelector('table-column, table-row, table-cell')).toBeNull();

        const header = host.querySelector('th');
        const cells = host.querySelectorAll('tbody td');
        expect(header.className).toBe('heading');
        expect(header.style.color).toBe('red');
        expect(cells[0].className).toBe('cell');
        expect(cells[0].style.color).toBe('blue');
        expect(cells[1].querySelector('strong').textContent).toBe('5 years');
        expect(cells[2].querySelector('button').textContent).toBe('Delete');
    });

    it('MARKUP-602 renders column child nodes while keeping a text label for sorting', async () => {
        const host = await initMarkupTable(`
            <t-table>
                <table-column key="name" sortable th-class="heading"><strong>Name</strong> <em>and surname</em></table-column>
                <table-column key="age"><span>Age</span></table-column>
            </t-table>
        `);
        const [sortableHeader, plainHeader] = host.querySelectorAll('th');
        const strong = sortableHeader.querySelector('strong');
        const onSort = vi.fn();
        host.addEventListener('sort-click', onSort);

        expect(host.fields[0].label).toBe('Name and surname');
        expect(sortableHeader.className).toBe('heading');
        expect(strong.textContent).toBe('Name');
        expect(plainHeader.querySelector('span').textContent).toBe('Age');
        expect(sortableHeader.querySelector('button').getAttribute('aria-label')).toBe(host.localeMessages.sortColumnAriaLabel('Name and surname'));

        strong.click();
        expect(onSort).toHaveBeenCalledTimes(1);
        expect(onSort.mock.calls[0][0].detail.column).toBe('name');

        host.sort = [{ column: 'name', direction: 'asc' }];
        await host.updateComplete;
        expect(sortableHeader.querySelector('strong')).toBe(strong);
        expect(sortableHeader.getAttribute('aria-sort')).toBe('ascending');
        expect(sortableHeader.querySelector('button').getAttribute('aria-label')).toContain(host.localeMessages.sortColumnAriaLabel('Name and surname'));
    });

    it('MARKUP-603 renders label attributes as text instead of child nodes, including empty labels', async () => {
        const host = await initMarkupTable(`
            <t-table>
                <table-column key="name" label="&lt;strong&gt;Name&lt;/strong&gt;"><em>Ignored</em></table-column>
                <table-column key="empty" label=""><strong>Ignored</strong></table-column>
                <table-column key="text">  Plain text  </table-column>
            </t-table>
        `);
        const headers = host.querySelectorAll('th');

        expect(headers[0].textContent).toBe('<strong>Name</strong>');
        expect(headers[0].querySelector('strong, em')).toBeNull();
        expect(headers[1].textContent).toBe('');
        expect(headers[1].querySelector('strong')).toBeNull();
        expect(headers[2].textContent.trim()).toBe('Plain text');
        expect(host.fields.map(field => field.label)).toEqual(['<strong>Name</strong>', '', 'Plain text']);
    });

    it('MARKUP-604 keeps markup cell content with its item when items are reordered', async () => {
        const host = await initMarkupTable(`
            <t-table>
                <table-column key="name" label="Name"></table-column>
                <table-row><table-cell><button type="button">Ada</button></table-cell></table-row>
                <table-row><table-cell><button type="button">Grace</button></table-cell></table-row>
            </t-table>
        `);
        const [adaButton, graceButton] = host.querySelectorAll('tbody button');

        host.items = [...host.items].reverse();
        await host.updateComplete;

        expect(Array.from(host.querySelectorAll('tbody button'))).toEqual([graceButton, adaButton]);
    });

    it('MARKUP-605 replaces assigned properties with markup of the same kind', async () => {
        const host = document.createElement('t-table');
        host.innerHTML = '<table-column key="name" label="Markup"></table-column><table-row><table-cell>Markup</table-cell></table-row>';
        host.fields = [{ key: 'name', label: 'Property' }];
        host.items = [{ name: 'Property' }];
        document.body.appendChild(host);
        await host.updateComplete;
        await host.updateComplete;

        expect(host.querySelector('th').textContent.trim()).toBe('Markup');
        expect(host.querySelector('td').textContent.trim()).toBe('Markup');
    });

    it('MARKUP-606 keeps assigned items when markup contains only columns', async () => {
        const host = document.createElement('t-table');
        host.innerHTML = '<table-column key="name" label="Markup"></table-column>';
        host.items = [{ name: 'Property' }];
        document.body.appendChild(host);
        await host.updateComplete;
        await host.updateComplete;

        expect(host.querySelector('th').textContent.trim()).toBe('Markup');
        expect(host.querySelector('td').textContent.trim()).toBe('Property');
    });
});

describe('PART-701 DataTable programmatic parts', () => {
    afterEach(() => {
        document.body.innerHTML = '';
    });

    /**
     * @param {Record<string, string>} [values]
     * @param {Node[]} [nodes]
     */
    function createCell(values = {}, nodes = []) {
        const cell = /** @type {TableCell} */ (document.createElement('table-cell'));
        Object.assign(cell, values);
        cell.append(...nodes);
        return cell;
    }

    /** @param {...TableCell} cells */
    function createRow(...cells) {
        const row = document.createElement('table-row');
        row.append(...cells);
        return row;
    }

    it('PART-701 produces the same fields, items and cell content as markup', async () => {
        const name = /** @type {TableColumn} */ (document.createElement('table-column'));
        Object.assign(name, { key: 'name', label: 'Name', sortable: true, tdClass: 'cell' });
        const action = /** @type {TableColumn} */ (document.createElement('table-column'));
        Object.assign(action, { key: 'action', label: 'Action' });
        const button = document.createElement('button');
        button.textContent = 'Delete';

        const host = await initTable({ fields: [name, action] });
        host.items = [createRow(createCell({}, [document.createTextNode('Ada')]), createCell({ value: 'delete' }, [button]))];
        await host.updateComplete;

        expect(host.fields.every(field => field instanceof TableField)).toBe(true);
        expect(host.fields.map(({ key, label, sortable, tdClass }) => ({ key, label, sortable, tdClass }))).toEqual([
            { key: 'name', label: 'Name', sortable: true, tdClass: 'cell' },
            { key: 'action', label: 'Action', sortable: false, tdClass: undefined },
        ]);
        expect(host.items).toEqual([{ name: 'Ada', action: 'delete' }]);

        const cells = host.querySelectorAll('tbody td');
        expect(cells[0].className).toBe('cell');
        expect(cells[0].textContent.trim()).toBe('Ada');
        expect(cells[1].querySelector('button')).toBe(button);
    });

    it('PART-702 preserves programmatic header nodes and their listeners across field reordering', async () => {
        const name = /** @type {TableColumn} */ (document.createElement('table-column'));
        const age = /** @type {TableColumn} */ (document.createElement('table-column'));
        name.key = 'name';
        age.key = 'age';
        const nameContent = document.createElement('span');
        const ageContent = document.createElement('strong');
        nameContent.textContent = 'Name';
        ageContent.textContent = 'Age';
        const onClick = vi.fn();
        nameContent.addEventListener('click', onClick);
        name.append(nameContent);
        age.append(ageContent);

        const host = await initTable({ fields: [name, age, { key: 'city', label: 'City' }] });
        expect(host.querySelector('th span')).toBe(nameContent);
        host.fields = [host.fields[1], host.fields[0], host.fields[2]];
        await host.updateComplete;

        const headers = host.querySelectorAll('th');
        expect(headers[0].querySelector('strong')).toBe(ageContent);
        expect(headers[1].querySelector('span')).toBe(nameContent);
        expect(headers[2].textContent).toBe('City');
        nameContent.click();
        expect(onClick).toHaveBeenCalledTimes(1);
    });

    it('PART-703 renders an updated label instead of header nodes after reordering', async () => {
        const name = /** @type {TableColumn} */ (document.createElement('table-column'));
        name.key = 'name';
        const nameContent = document.createElement('span');
        nameContent.textContent = 'Name';
        name.append(nameContent);
        const host = await initTable({ fields: [name, { key: 'age', label: 'Age' }] });
        expect(host.querySelector('th span')).toBe(nameContent);

        host.fields = [host.fields[1], host.fields[0]];
        await host.updateComplete;
        expect(host.querySelectorAll('th')[1].querySelector('span')).toBe(nameContent);

        host.fields[1].label = 'Updated';
        host.fields = [...host.fields];
        await host.updateComplete;
        expect(host.querySelectorAll('th')[1].textContent).toBe('Updated');
        expect(host.querySelectorAll('th')[1].querySelector('span')).toBeNull();
    });

    it('PART-704 accepts plain items and rows together while keeping plain items as given', async () => {
        const plain = { name: 'Grace' };
        const host = await initTable({ fields: [{ key: 'name', label: 'Name' }] });
        host.items = [plain, createRow(createCell({}, [document.createTextNode('Ada')]))];
        await host.updateComplete;

        expect(host.items[0]).toBe(plain);
        expect(host.items).toEqual([{ name: 'Grace' }, { name: 'Ada' }]);
        expect(Array.from(host.querySelectorAll('tbody td'), cell => cell.textContent.trim())).toEqual(['Grace', 'Ada']);
    });

    it('PART-705 resolves keyless cells with the fields assigned before the rows', async () => {
        const host = await initTable();
        host.items = [createRow(createCell({}, [document.createTextNode('Ada')]), createCell({ key: 'age' }, [document.createTextNode('37')]))];
        host.fields = [
            { key: 'name', label: 'Name' },
            { key: 'age', label: 'Age' },
        ];
        await host.updateComplete;

        expect(host.items).toEqual([{ age: '37' }]);
    });

    it('PART-706 rejects non-array fields', async () => {
        const host = await initTable();

        expect(() => {
            host.fields = /** @type {any} */ ('nope');
        }).toThrow(/fields must be an array/i);
    });

    it('PART-707 rejects non-array items', async () => {
        const host = await initTable();
        expect(() => {
            host.items = /** @type {any} */ ({});
        }).toThrow(/items must be an array/i);
    });
});

/*
 * DataTable test cases
 *
 * Rendering
 * [x] TABLE-101 - Renders headers and rows from fields and items.
 *
 * Field styles and classes
 * [x] STYLE-201 - Applies configured header and cell styles and classes.
 *
 * Cell renderer
 * [x] CELL-301 - Renders interactive custom content with row context.
 * [x] CELL-302 - Retains cell styles when using a custom renderer.
 * [x] CELL-303 - Updates the renderer index when rows change.
 * [x] CELL-304 - Passes the cell value and uses an empty renderer result.
 *
 * Scoped attributes
 * [x] ATTR-401 - Forwards table-scoped attributes to the inner table on render.
 *
 * Sorting
 * [x] SORT-501 - Reflects external sort criteria and priorities without sorting items.
 * [x] SORT-502 - Rejects invalid sort criteria.
 * [x] SORT-503 - Exposes an independent snapshot of the current criteria in sort-click.
 * [x] SORT-504 - Sets aria-sort on only one header when sort keys are shared.
 * [x] SORT-505 - Renders sort controls only for sortable headers.
 * [x] SORT-506 - Dispatches the custom or default sort key.
 * [x] SORT-507 - Dispatches once from header, button and keyboard activation.
 *
 * Markup parts
 * [x] MARKUP-601 - Converts columns, rows and cells into fields and items.
 * [x] MARKUP-602 - Renders column child nodes while keeping a text label for sorting.
 * [x] MARKUP-603 - Renders label attributes as text instead of child nodes, including empty labels.
 * [x] MARKUP-604 - Keeps markup cell content with its item when items are reordered.
 * [x] MARKUP-605 - Replaces assigned properties with markup of the same kind.
 * [x] MARKUP-606 - Keeps assigned items when markup contains only columns.
 *
 * Programmatic parts
 * [x] PART-701 - Produces the same fields, items and cell content as markup.
 * [x] PART-702 - Preserves programmatic header nodes and their listeners across field reordering.
 * [x] PART-703 - Renders an updated label instead of header nodes after reordering.
 * [x] PART-704 - Accepts plain items and rows together while keeping plain items as given.
 * [x] PART-705 - Resolves keyless cells with the fields assigned before the rows.
 * [x] PART-706 - Rejects non-array fields.
 * [x] PART-707 - Rejects non-array items.
 */
