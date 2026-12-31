import { useId, useMemo, useState, type KeyboardEvent } from 'react';
import { Input } from './ui';

export type CategoryOption = {
  /** Empty string means "no category". */
  id: string;
  /** Text shown in the list, e.g. "Food › Groceries". */
  label: string;
  /** Lower-case text searched, e.g. "groceries food". */
  search: string;
};

/**
 * A text field that filters a long category list as you type.
 * Clicking the field or the arrow keys open the list; Enter picks the highlighted option,
 * Escape closes it, and the × button clears the category.
 */
export function CategoryCombobox({ label, options, value, onChange }: {
  label: string;
  options: CategoryOption[];
  value: string;
  onChange: (id: string) => void;
}) {
  const uid = useId();
  const listId = `${uid}-list`;
  const [query, setQuery] = useState<string | null>(null); // null: showing the chosen option, not searching
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  const selected = options.find((o) => o.id === value) ?? options[0];
  const shownText = query ?? selected?.label ?? '';

  const matches = useMemo(() => {
    const terms = (query ?? '').trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (terms.length === 0) return options;
    return options.filter((o) => terms.every((t) => o.search.includes(t)));
  }, [options, query]);

  const highlighted = matches.length === 0 ? -1 : Math.min(active, matches.length - 1);

  function pick(id: string) {
    onChange(id);
    setQuery(null);
    setOpen(false);
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      setOpen(true);
      if (matches.length === 0) return;
      const step = e.key === 'ArrowDown' ? 1 : -1;
      setActive((highlighted + step + matches.length) % matches.length);
    } else if (e.key === 'Enter') {
      if (open && highlighted >= 0) {
        e.preventDefault();
        pick(matches[highlighted].id);
      }
    } else if (e.key === 'Escape') {
      if (open) {
        e.preventDefault();
        setQuery(null);
        setOpen(false);
      }
    }
  }

  return (
    <div className="grid gap-1.5 text-sm font-medium text-gray-900">
      <span id={`${uid}-label`}>{label}</span>
      <div className="relative">
        <Input
          role="combobox"
          aria-labelledby={`${uid}-label`}
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={highlighted >= 0 ? `${uid}-opt-${matches[highlighted].id || 'none'}` : undefined}
          autoComplete="off"
          placeholder="Search or choose a category"
          value={shownText}
          style={value !== '' ? { paddingRight: '2.75rem' } : undefined}
          onFocus={() => {
            setQuery('');
            setActive(0);
            setOpen(true);
          }}
          onBlur={() => {
            setQuery(null);
            setOpen(false);
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
            setOpen(true);
          }}
          onKeyDown={onKeyDown}
        />
        {value !== '' && (
          <button
            type="button"
            aria-label="Clear category"
            className="absolute inset-y-0 right-1 my-auto grid size-9 place-items-center rounded-md text-gray-600 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-blue-600"
            // Keep focus in the field so the list does not close before the click lands.
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => pick('')}
          >
            <span aria-hidden="true" className="text-lg leading-none">×</span>
          </button>
        )}
        {open && (
          <ul
            id={listId}
            role="listbox"
            aria-label={label}
            className="absolute z-20 mt-1 max-h-64 w-full overflow-auto rounded-lg border border-gray-200 bg-white py-1 shadow-lg"
          >
            {matches.length === 0 && (
              <li className="px-3 py-2 text-sm font-normal text-gray-600">No category matches</li>
            )}
            {matches.map((o, i) => (
              <li
                key={o.id || 'none'}
                id={`${uid}-opt-${o.id || 'none'}`}
                role="option"
                aria-selected={o.id === value}
                className={`cursor-pointer px-3 py-2 text-sm font-normal ${i === highlighted ? 'bg-gray-100' : ''} ${o.id === value ? 'font-medium text-gray-900' : 'text-gray-800'}`}
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => setActive(i)}
                onClick={() => pick(o.id)}
              >
                {o.label}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
