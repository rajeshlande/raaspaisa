import { useCallback, useMemo } from 'react';
import { useAccounts } from './data';
import { isInDefaultCurrency } from '../lib/currency';

/**
 * Whether an account's amounts count in totals: only accounts in the Settings default currency.
 * An account that has not loaded yet counts, so totals do not go blank while loading.
 */
export function useCountsInTotals(): (accountId: string | null | undefined) => boolean {
  const accounts = useAccounts();
  const byId = useMemo(() => new Map((accounts.data ?? []).map((a) => [a.id, a])), [accounts.data]);
  return useCallback((accountId) => {
    if (!accountId) return true;
    const a = byId.get(accountId);
    return !a || isInDefaultCurrency(a);
  }, [byId]);
}
