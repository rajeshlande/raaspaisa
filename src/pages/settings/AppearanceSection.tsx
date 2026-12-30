import { Check } from 'lucide-react';
import { applyAppearance, readDensity, readReduceMotion, type Density } from '../../lib/appearance';
import { PREF_KEYS, usePref } from '../../hooks/prefs';
import { useTheme, type Theme } from '../../hooks/theme';
import { Card, Segmented } from '../../components/ui';

const THEMES: { value: Theme; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'Match system' },
];

export function AppearanceSection() {
  const [theme, setTheme] = useTheme();
  const [densityPref, setDensityPref] = usePref(PREF_KEYS.density);
  const [reducePref, setReducePref] = usePref(PREF_KEYS.reduceMotion);
  // Read through the same helpers as applyAppearance, so the screen and the page agree.
  const density: Density = densityPref === 'compact' ? 'compact' : readDensity();
  const reduce = reducePref === 'on' || (reducePref === null && readReduceMotion());

  function chooseDensity(next: Density) {
    setDensityPref(next);
    applyAppearance();
  }

  function chooseReduce(on: boolean) {
    setReducePref(on ? 'on' : 'off');
    applyAppearance();
  }

  return (
    <>
      <div>
        <h2 className="text-xl font-medium text-gray-900">Appearance</h2>
        <p className="text-sm text-gray-600">Theme and how the app moves.</p>
      </div>

      <section aria-labelledby="theme-heading" className="space-y-3">
        <div>
          <h2 id="theme-heading" className="font-medium">Theme</h2>
          <p className="text-sm text-gray-600">Pick one, or let the app follow your device.</p>
        </div>
        <Card>
          <div role="radiogroup" aria-label="Theme" className="grid gap-3 sm:grid-cols-3">
            {THEMES.map((o) => {
              const selected = theme === o.value;
              return (
                <button
                  type="button"
                  key={o.value}
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setTheme(o.value)}
                  className={`rounded-xl border p-2 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                    selected ? 'border-gray-900 ring-1 ring-gray-900' : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <ThemePreview kind={o.value} />
                  <span className="mt-2 flex min-h-6 items-center justify-between gap-2 px-1 text-sm font-medium">
                    {o.label}
                    {selected && <Check size={16} aria-hidden="true" />}
                  </span>
                </button>
              );
            })}
          </div>
        </Card>
      </section>

      <section aria-labelledby="interface-heading" className="space-y-3">
        <h2 id="interface-heading" className="font-medium">Interface</h2>
        <Card className="p-0">
          <div className="flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
            <div>
              <p className="text-sm font-medium">Density</p>
              <p className="text-sm text-gray-600">Compact fits more rows on a screen.</p>
            </div>
            <div className="w-full sm:w-64">
              <Segmented<Density>
                label="Density"
                value={density}
                onChange={chooseDensity}
                options={[{ value: 'comfortable', label: 'Comfortable' }, { value: 'compact', label: 'Compact' }]}
              />
            </div>
          </div>
          <label className="flex flex-wrap items-center justify-between gap-4 border-t border-gray-200 p-4 sm:p-5">
            <span>
              <span className="block text-sm font-medium">Reduce motion</span>
              <span className="block text-sm text-gray-600">Turns off slides, springs and shimmer. Fades are removed too. Also on if your system asks for it.</span>
            </span>
            <input
              type="checkbox"
              role="switch"
              className="size-5 accent-gray-900"
              checked={reduce}
              onChange={(e) => chooseReduce(e.target.checked)}
            />
          </label>
        </Card>
      </section>
    </>
  );
}

/** A small drawn preview of each theme. Built from plain elements, not copied from any template. */
function ThemePreview({ kind }: { kind: Theme }) {
  const background =
    kind === 'light' ? '#ffffff' : kind === 'dark' ? '#0f141c' : undefined;
  const panel = kind === 'dark' ? '#1f2734' : '#f3f4f6';
  return (
    <div
      aria-hidden="true"
      className="relative h-24 overflow-hidden rounded-lg border border-gray-200"
      style={{
        background: background ?? 'linear-gradient(135deg, #ffffff 50%, #0f141c 50%)',
      }}
    >
      <div className="absolute left-3 top-3 h-2 w-16 rounded bg-gray-300" />
      <div className="absolute inset-x-3 bottom-3 top-8 grid grid-cols-2 gap-2">
        <div className="rounded" style={{ background: panel }} />
        <div className="rounded" style={{ background: panel }} />
      </div>
    </div>
  );
}
