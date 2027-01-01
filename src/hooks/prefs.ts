import { useEffect, useState } from 'react';

export const PREF_KEYS = {
  defaultAccount: 'raaspaisa-default-account',
  sidebar: 'raaspaisa-sidebar',
  density: 'raaspaisa-density',
  reduceMotion: 'raaspaisa-reduce-motion',
  emergencyMonths: 'raaspaisa-emergency-months',
  defaultCurrency: 'raaspaisa-default-currency',
  currencyDisplay: 'raaspaisa-currency-display',
} as const;

export function readPref(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writePref(key: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // Storage can be blocked (private mode). Preferences then last for this session only.
  }
}

export function usePref(key: string): [string | null, (value: string | null) => void] {
  const [value, setValue] = useState<string | null>(() => readPref(key));
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === key) setValue(e.newValue);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [key]);
  return [value, (next) => { writePref(key, next); setValue(next); }];
}
