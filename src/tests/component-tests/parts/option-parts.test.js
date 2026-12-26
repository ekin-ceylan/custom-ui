import CustomOption from '../../../components/parts/custom-option.js';
import CustomOptgroup from '../../../components/parts/custom-optgroup.js';
import SuggestionOption from '../../../components/parts/suggestion-option.js';

defineElement('custom-option', CustomOption);
defineElement('custom-optgroup', CustomOptgroup);
defineElement('suggestion-option', SuggestionOption);

describe('Option parts - Programmatic setters', () => {
    it('reflects custom-option properties and clears them when reset', () => {
        const option = document.createElement('custom-option');
        option.value = 'ank';
        option.label = 'Ankara';
        option.text = '  Ankara text  ';
        option.selected = true;
        option.disabled = true;

        expect(option.getAttribute('value')).toBe('ank');
        expect(option.getAttribute('label')).toBe('Ankara');
        expect(option.textContent).toBe('  Ankara text  ');
        expect(option.text).toBe('Ankara text');
        expect(option.hasAttribute('selected')).toBe(true);
        expect(option.hasAttribute('disabled')).toBe(true);

        option.value = '';
        expect(option.getAttribute('value')).toBe('');

        option.value = null;
        option.label = undefined;
        option.text = null;
        option.selected = false;
        option.disabled = false;

        expect(option.getAttributeNames()).toEqual([]);
        expect(option.textContent).toBe('');
    });

    it('reflects custom-optgroup label and disabled without changing its options', () => {
        const group = document.createElement('custom-optgroup');
        const option = document.createElement('custom-option');
        group.append(option);
        group.label = 'Cities';
        group.disabled = true;

        expect(group.getAttribute('label')).toBe('Cities');
        expect(group.hasAttribute('disabled')).toBe(true);

        group.label = null;
        group.disabled = false;

        expect(group.getAttributeNames()).toEqual([]);
        expect(group.firstElementChild).toBe(option);
    });

    it('reflects suggestion-option properties and falls back to its content when suggestionText is cleared', () => {
        const option = document.createElement('suggestion-option');
        option.textContent = 'Ankara display';
        option.suggestionText = 'Ankara';
        option.disabled = true;

        expect(option.getAttribute('suggestion-text')).toBe('Ankara');
        expect(option.suggestionText).toBe('Ankara');
        expect(option.hasAttribute('disabled')).toBe(true);

        option.suggestionText = '';
        expect(option.getAttribute('suggestion-text')).toBe('');
        expect(option.suggestionText).toBe('Ankara display');

        option.suggestionText = undefined;
        option.disabled = false;

        expect(option.getAttributeNames()).toEqual([]);
        expect(option.suggestionText).toBe('Ankara display');
    });
});
