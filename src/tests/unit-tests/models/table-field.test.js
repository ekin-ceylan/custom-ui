import TableField from '../../../models/TableField.js';

describe('SORT-101 TableField sorting defaults', () => {
    it('SORT-101 uses the field key as sortKey when sortable is enabled', () => {
        const field = new TableField({ key: 'name', sortable: true });

        expect(field.sortKey).toBe('name');
        expect(field.sortable).toBe(true);
    });

    it('SORT-102 makes a field sortable when a sortKey is provided', () => {
        const field = new TableField({ key: 'name', sortKey: 'person.name' });

        expect(field.sortKey).toBe('person.name');
        expect(field.sortable).toBe(true);
    });
});

/*
 * TableField sorting defaults
 * [x] SORT-101 - Uses the field key as sortKey when sortable is enabled.
 * [x] SORT-102 - Makes a field sortable when a sortKey is provided.
 */
