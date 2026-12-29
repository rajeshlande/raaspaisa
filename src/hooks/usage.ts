import { useCallback } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from './auth';
import { loadUsage, openUsageDb, recordUsage } from '../lib/usage';

/** Counts for one chooser field, e.g. "account". Empty until the local database is ready. */
export function useUsage(field: string): Record<string, number> {
  const { user } = useAuth();
  const userId = user?.id ?? '';
  const q = useQuery({
    queryKey: ['usage', userId, field],
    enabled: Boolean(userId),
    queryFn: async () => loadUsage(await openUsageDb(userId), field),
    staleTime: 0,
  });
  return q.data ?? {};
}

/** Records the choices made in a saved transaction. Failures are ignored: usage tracking is optional. */
export function useRecordUsage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const userId = user?.id ?? '';
  const mutation = useMutation({
    mutationFn: async (picks: { field: string; value: string }[]) => {
      if (!userId || picks.length === 0) return;
      await recordUsage(await openUsageDb(userId), picks);
    },
    onSettled: (_data, _err, picks) => {
      for (const p of picks ?? []) queryClient.invalidateQueries({ queryKey: ['usage', userId, p.field] });
    },
  });
  return useCallback((picks: { field: string; value: string }[]) => mutation.mutate(picks), [mutation]);
}
