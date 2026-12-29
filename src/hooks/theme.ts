import { useEffect, useState } from 'react';

export type Theme = 'light' | 'dark' | 'system';
export const THEME_KEY = 'raaspaisa-theme';

const isTheme = (v: string | null): v is Theme => v === 'light' || v === 'dark' || v === 'system';

export function readTheme(): Theme {
  try {
    const v = localStorage.getItem(THEME_KEY);
    return isTheme(v) ? v : 'system';
  } catch {
    return 'system';
  }
}

/** Applies the chosen theme by toggling the `dark` class on <html>. */
export function applyTheme(theme: Theme): void {
  const dark = theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.classList.toggle('dark', dark);
}

export function useTheme(): [Theme, (t: Theme) => void] {
  const [theme, setThemeState] = useState<Theme>(() => readTheme());

  useEffect(() => {
    applyTheme(theme);
    if (theme !== 'system') return;
    const mql = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => applyTheme('system');
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, [theme]);

  const setTheme = (t: Theme) => {
    try {
      localStorage.setItem(THEME_KEY, t);
    } catch {
      // Storage blocked: the choice lasts for this visit only.
    }
    setThemeState(t);
  };

  return [theme, setTheme];
}
