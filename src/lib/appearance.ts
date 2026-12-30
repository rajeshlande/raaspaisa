import { PREF_KEYS, readPref } from '../hooks/prefs';

export type Density = 'comfortable' | 'compact';

export function readDensity(): Density {
  return readPref(PREF_KEYS.density) === 'compact' ? 'compact' : 'comfortable';
}

export function readReduceMotion(): boolean {
  return readPref(PREF_KEYS.reduceMotion) === 'on';
}

/** Sets data attributes on <html> that the CSS in index.css reads. Call on start and after each change. */
export function applyAppearance(): void {
  const root = document.documentElement;
  root.dataset.density = readDensity();
  root.dataset.reduceMotion = readReduceMotion() ? 'on' : 'off';
}
