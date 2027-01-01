import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react';

export function Page({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="mx-auto w-full max-w-[1600px] space-y-6 p-4 md:p-8 xl:px-10">
      <header className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-medium text-gray-900">{title}</h1>
        {action}
      </header>
      {children}
    </section>
  );
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-xl border border-gray-200 bg-white p-4 ${className}`}>{children}</div>;
}

export function Button({ variant = 'primary', className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' | 'danger' }) {
  const styles = {
    primary: 'bg-gray-900 text-white hover:bg-gray-800',
    ghost: 'border border-gray-300 bg-white text-gray-900 hover:bg-gray-50',
    danger: 'text-red-700 hover:bg-red-50',
  }[variant];
  return (
    <button
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium transition-[transform,background-color,color,border-color] duration-[160ms] ease-out-strong active:scale-[0.97] motion-reduce:active:scale-100 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${styles} ${className}`}
      {...props}
    />
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="grid gap-1.5 text-sm font-medium text-gray-900">
      {label}
      {children}
    </label>
  );
}

const inputClass =
  'min-h-11 w-full rounded-lg border border-gray-300 bg-white px-3 text-base text-gray-900 placeholder:text-gray-500 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600';

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={inputClass} {...props} />;
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={inputClass} {...props} />;
}

/** A small outlined label, used for tags such as a bucket or a count. */
export function Badge({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <span className={`inline-flex shrink-0 items-center rounded-full border border-gray-300 px-2 py-0.5 text-xs font-normal text-gray-700 ${className}`}>{children}</span>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-xl border border-dashed border-gray-300 p-6 text-center text-sm text-gray-600">{children}</p>;
}

export function ErrorText({ error }: { error: unknown }) {
  if (!error) return null;
  return <p role="alert" className="text-sm text-red-700">{error instanceof Error ? error.message : 'Something went wrong.'}</p>;
}

export function Chip({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`min-h-11 max-w-full rounded-lg border px-4 py-2 text-left text-sm font-medium transition-[transform,background-color,color,border-color] duration-[160ms] ease-out-strong active:scale-[0.97] motion-reduce:active:scale-100 ${selected ? 'border-gray-500 bg-gray-100 text-gray-900' : 'border-gray-300 bg-white text-gray-900 hover:bg-gray-50'}`}
    >
      {children}
    </button>
  );
}

/** A group of chips with a visible label, for choosing one option from a short list. */
export function ChipGroup<T extends string>({ label, options, value, onChange }: {
  label: string; options: { value: T; label: string }[]; value: T; onChange: (v: T) => void;
}) {
  const id = `chips-${label.replace(/\s+/g, '-').toLowerCase()}`;
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-gray-900" id={id}>{label}</p>
      <div role="group" aria-labelledby={id} className="flex flex-wrap gap-2">
        {options.map((o) => (
          <Chip key={o.value} selected={value === o.value} onClick={() => onChange(o.value)}>{o.label}</Chip>
        ))}
      </div>
    </div>
  );
}

/** Two-to-three option switch, the same style as the Expense / Income control. */
export function Segmented<T extends string>({ label, options, value, onChange }: {
  label: string; options: { value: T; label: string }[]; value: T; onChange: (v: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="grid gap-2 rounded-xl bg-gray-100 p-1" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map((o) => (
        <button
          type="button"
          key={o.value}
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={`min-h-11 rounded-lg px-3 text-sm font-medium ${value === o.value ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** A grey placeholder block shown while data loads. Still for reduced-motion users. */
export function Skeleton({ className = '' }: { className?: string }) {
  return <span aria-hidden="true" className={`block rounded-md bg-gray-200 ${className}`} />;
}

/** Placeholder rows for a list. Announced to screen readers as a loading status. */
export function ListSkeleton({ rows = 4, label = 'Loading' }: { rows?: number; label?: string }) {
  return (
    <div role="status" className="space-y-4 py-1">
      <span className="sr-only">{label}…</span>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-4 w-2/5" />
            <Skeleton className="h-3 w-1/4" />
          </div>
          <Skeleton className="h-4 w-20" />
        </div>
      ))}
    </div>
  );
}

