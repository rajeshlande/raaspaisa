import { budgetStatus, STATUS_LABEL } from '../lib/budgets';
import { BUCKETS, splitTotal, type BucketTotals, type Split } from '../lib/buckets';
import { formatINR } from '../lib/format';
import { Button, Card, ErrorText, Input } from './ui';

/** Needs, wants and savings / investment as shares of income for the selected period. */
export function BucketCard({ totals, split, onSplitChange, windowLabel, dirty, canSave, saving, onSave, error }: {
  totals: BucketTotals;
  split: Split;
  onSplitChange: (next: Split) => void;
  windowLabel: string;
  /** The split has changes that are not saved yet. Shows the Save button. */
  dirty?: boolean;
  /** Whether the split can be saved (it must add up to 100%). */
  canSave?: boolean;
  saving?: boolean;
  onSave?: () => void;
  error?: unknown;
}) {
  const total = splitTotal(split);

  return (
    <Card className="space-y-4">
      <div className="space-y-1">
        <h2 className="text-base font-medium text-gray-900">Needs, wants and savings</h2>
        <p className="text-sm text-gray-600">
          Income for {windowLabel}: <span className="font-medium text-gray-900">{formatINR(totals.income)}</span>. Each target is a share of this income.
        </p>
      </div>

      <ul className="grid gap-4 md:grid-cols-3">
        {BUCKETS.map((b) => {
          const target = (totals.income * split[b.value]) / 100;
          const spent = totals.spent[b.value];
          const status = budgetStatus(spent, target);
          const pct = target > 0 ? Math.min(100, (spent / target) * 100) : 0;
          const remaining = target - spent;
          const barClass = status === 'over' ? 'bg-red-600' : status === 'near' ? 'bg-amber-500' : 'bg-gray-900';
          return (
            <li key={b.value} className="space-y-2 rounded-lg border border-gray-200 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-gray-900">{b.label}</span>
                <label className="flex items-center gap-1 text-sm text-gray-700">
                  <span className="sr-only">{b.label} share of income, percent</span>
                  <Input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={100}
                    step={1}
                    value={split[b.value]}
                    onChange={(e) => onSplitChange({ ...split, [b.value]: Math.min(100, Math.max(0, Number(e.target.value) || 0)) })}
                    className="w-20 text-right"
                    aria-label={`${b.label} share of income, percent`}
                  />
                  <span aria-hidden="true">%</span>
                </label>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-gray-100" role="presentation">
                <div className={`h-full rounded-full ${barClass}`} style={{ width: `${pct}%` }} />
              </div>
              <p className="text-sm text-gray-700">
                Spent {formatINR(spent)} of {formatINR(target)}
              </p>
              <p className="text-xs text-gray-600">
                {target <= 0
                  ? 'Add income to see a target.'
                  : remaining >= 0
                    ? `${formatINR(remaining)} left · ${STATUS_LABEL[status]}`
                    : `${formatINR(-remaining)} over · ${STATUS_LABEL[status]}`}
              </p>
            </li>
          );
        })}
      </ul>

      {total !== 100 && (
        <p role="alert" className="text-sm text-red-700">
          The three shares add up to {total}%. They should add up to 100%.
        </p>
      )}
      {onSave && (dirty || saving) && (
        <div>
          <Button onClick={onSave} disabled={!canSave || saving}>{saving ? 'Saving…' : 'Save split'}</Button>
        </div>
      )}
      <ErrorText error={error} />
      {totals.unbucketed > 0 && (
        <p className="text-sm text-gray-600">
          {formatINR(totals.unbucketed)} of spending has no bucket (uncategorised, or in a category without one). Set a bucket in Configuration.
        </p>
      )}
    </Card>
  );
}
