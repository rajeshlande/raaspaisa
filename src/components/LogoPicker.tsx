import type { ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';

export interface LogoOption { id: string; text: string; content: ReactNode }

/**
 * A dropdown whose options show logos, which a native select cannot do.
 * Built on <details> so it works on phones and desktops without extra scripts. Picking an option closes it.
 */
export function LogoPicker({ label, value, options, placeholder, onChange }: {
  label: string; value: string; options: LogoOption[]; placeholder: string; onChange: (id: string) => void;
}) {
  const selected = options.find((o) => o.id === value);
  return (
    <details className="group relative">
      <summary
        aria-label={label}
        className="flex min-h-11 w-full cursor-pointer list-none items-center justify-between gap-2 rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-900 [&::-webkit-details-marker]:hidden"
      >
        <span className="min-w-0 truncate">{selected ? selected.content : <span className="text-gray-600">{placeholder}</span>}</span>
        <ChevronDown size={16} aria-hidden="true" className="shrink-0 text-gray-600" />
      </summary>
      <ul role="listbox" aria-label={label} className="absolute z-20 mt-1 max-h-72 w-full overflow-auto rounded-lg border border-gray-200 bg-white p-1 shadow-lg">
        {options.map((o) => (
          <li key={o.id}>
            <button
              type="button"
              role="option"
              aria-selected={o.id === value}
              onClick={(e) => {
                onChange(o.id);
                const details = e.currentTarget.closest('details');
                if (details) details.open = false;
              }}
              className={`flex min-h-11 w-full items-center rounded-md px-2 text-left text-sm text-gray-900 hover:bg-gray-50 ${o.id === value ? 'bg-gray-100 font-medium' : ''}`}
            >
              <span className="min-w-0 truncate">{o.content}</span>
            </button>
          </li>
        ))}
      </ul>
    </details>
  );
}
