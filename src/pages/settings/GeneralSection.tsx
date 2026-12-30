import { Link } from 'react-router';
import { ChevronRight, Settings2 } from 'lucide-react';
import { accountLabel } from '../../lib/accounts';
import { useAccounts, useDatabaseSchemaVersion } from '../../hooks/data';
import { APP_VERSION, SCHEMA_VERSION, compareVersions } from '../../lib/version';
import { PREF_KEYS, usePref } from '../../hooks/prefs';
import { CURRENCIES, formatMoney, isCurrency, DEFAULT_CURRENCY } from '../../lib/currency';
import { Card, Field, Select } from '../../components/ui';

export function GeneralSection() {
  const accounts = useAccounts();
  const dbVersion = useDatabaseSchemaVersion();
  const db = dbVersion.data;
  const versionStatus = dbVersion.isPending
    ? { tone: 'text-gray-600', text: 'Checking the database…' }
    : dbVersion.isError
      ? { tone: 'text-red-700', text: 'Could not read the database version. Sign in again, and check that db/schema.sql has been run.' }
      : !db
        ? { tone: 'text-red-700', text: 'No schema version found in the database. Run db/schema.sql in the Supabase SQL editor.' }
        : compareVersions(db, SCHEMA_VERSION) < 0
          ? { tone: 'text-amber-800', text: `Your database is on ${db}, but this app needs ${SCHEMA_VERSION}. Run db/schema.sql in the Supabase SQL editor.` }
          : compareVersions(db, SCHEMA_VERSION) > 0
            ? { tone: 'text-amber-800', text: `Your database is on ${db}, which is newer than this app (${SCHEMA_VERSION}). Update the app.` }
            : { tone: 'text-green-700', text: 'Database and app schema match.' };
  const [defaultAccount, setDefaultAccount] = usePref(PREF_KEYS.defaultAccount);
  const [sidebar, setSidebar] = usePref(PREF_KEYS.sidebar);
  const [currencyPref, setCurrencyPref] = usePref(PREF_KEYS.defaultCurrency);
  const [stylePref, setStylePref] = usePref(PREF_KEYS.currencyStyle);
  const currency = isCurrency(currencyPref) ? currencyPref : DEFAULT_CURRENCY;
  const style = stylePref === 'code' ? 'code' : 'symbol';
  const example = formatMoney(12345.5, currency, style);

  return (
    <>
      <div>
        <h2 className="text-xl font-medium text-gray-900">General</h2>
        <p className="text-sm text-gray-600">Defaults, layout and version details.</p>
      </div>

      <section aria-labelledby="entry-heading" className="space-y-3">
        <div>
          <h2 id="entry-heading" className="font-medium">Adding transactions</h2>
          <p className="text-sm text-gray-600">Stored on this device only.</p>
        </div>
        <Card className="space-y-4">
          <Field label="Default account for new transactions">
            <Select value={defaultAccount ?? ''} onChange={(e) => setDefaultAccount(e.target.value || null)}>
              <option value="">No default</option>
              {accounts.data?.map((a) => <option key={a.id} value={a.id}>{accountLabel(a)}</option>)}
            </Select>
          </Field>
          <p className="text-sm text-gray-600">Used to pre-fill the account on the Add transaction page.</p>
        </Card>
      </section>

      <section aria-labelledby="currency-heading" className="space-y-3">
        <div>
          <h2 id="currency-heading" className="font-medium">Currency</h2>
          <p className="text-sm text-gray-600">Stored on this device only.</p>
        </div>
        <Card className="space-y-4">
          <Field label="Default currency">
            <Select value={currency} onChange={(e) => setCurrencyPref(e.target.value)}>
              {CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.code} · {c.name}</option>)}
            </Select>
          </Field>
          <Field label="How amounts are written">
            <Select value={style} onChange={(e) => setStylePref(e.target.value)}>
              <option value="symbol">Symbol (for example ₹ or $)</option>
              <option value="code">Code (for example INR or USD)</option>
            </Select>
          </Field>
          <p className="text-sm text-gray-600">
            New accounts use this currency. Summaries on the dashboard, net worth, credit cards, budgets and reports include only accounts in this currency. Each account keeps its own currency on the Accounts page. Example: <span className="tabular-nums text-gray-900">{example}</span>
          </p>
        </Card>
      </section>

      <section aria-labelledby="display-heading" className="space-y-3">
        <div>
          <h2 id="display-heading" className="font-medium">Display</h2>
          <p className="text-sm text-gray-600">Choose the currency for summaries and how amounts are written.</p>
        </div>
        <Card className="space-y-3">
          <label className="flex min-h-11 items-center justify-between gap-3 text-sm font-medium text-gray-900">
            Start with the sidebar collapsed
            <input
              type="checkbox"
              className="size-5 accent-gray-900"
              checked={sidebar === 'collapsed'}
              onChange={(e) => setSidebar(e.target.checked ? 'collapsed' : 'open')}
            />
          </label>
          <p className="text-sm text-gray-600">Applies on desktop. You can also use the collapse button in the sidebar.</p>
        </Card>
      </section>

      <section aria-labelledby="configuration-heading" className="space-y-3">
        <h2 id="configuration-heading" className="sr-only">Configuration</h2>
        <Card className="p-0">
          <Link to="/configuration" className="flex min-h-14 items-center justify-between gap-3 px-4 text-sm font-medium text-gray-900 hover:bg-gray-50">
            <span className="flex items-center gap-3"><Settings2 size={20} aria-hidden="true" />Categories, payment methods and income types</span>
            <ChevronRight size={18} aria-hidden="true" className="text-gray-500" />
          </Link>
        </Card>
      </section>

      <section aria-labelledby="versions-heading" className="space-y-3">
        <h2 id="versions-heading" className="font-medium">Versions</h2>
        <Card className="space-y-3">
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
            <dt className="text-gray-600">App</dt>
            <dd className="tabular-nums text-gray-900">{APP_VERSION}</dd>
            <dt className="text-gray-600">Schema this app needs</dt>
            <dd className="tabular-nums text-gray-900">{SCHEMA_VERSION}</dd>
            <dt className="text-gray-600">Schema in your database</dt>
            <dd className="tabular-nums text-gray-900">{dbVersion.isPending ? '…' : db ?? 'Not found'}</dd>
          </dl>
          <p role="status" className={`text-sm ${versionStatus.tone}`}>{versionStatus.text}</p>
          <p className="text-xs text-gray-600">See CHANGELOG.md for what changed in each version.</p>
        </Card>
      </section>
    </>
  );
}
