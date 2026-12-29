import { Link } from 'react-router';
import { UserCircle, Settings2, ChevronRight } from 'lucide-react';
import { useAccounts, useDatabaseSchemaVersion } from '../hooks/data';
import { APP_VERSION, SCHEMA_VERSION, compareVersions } from '../lib/version';
import { PREF_KEYS, usePref } from '../hooks/prefs';
import { useTheme, type Theme } from '../hooks/theme';
import { Card, Field, Page, Segmented, Select } from '../components/ui';

export function Settings() {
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
  const collapsedAtStart = sidebar === 'collapsed';
  const [theme, setTheme] = useTheme();

  return (
    <Page title="Settings">
      <Card className="space-y-4">
        <h2 className="font-medium">Transactions</h2>
        <Field label="Default account for new transactions">
          <Select value={defaultAccount ?? ''} onChange={(e) => setDefaultAccount(e.target.value || null)}>
            <option value="">No default</option>
            {accounts.data?.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </Select>
        </Field>
        <p className="text-sm text-gray-600">Used to pre-fill the account on the Add transaction page. Stored on this device only.</p>
      </Card>

      <Card className="space-y-4">
        <h2 className="font-medium">Appearance</h2>
        <Segmented<Theme>
          label="Theme"
          value={theme}
          onChange={setTheme}
          options={[{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }, { value: 'system', label: 'System' }]}
        />
        <p className="text-sm text-gray-600">System follows your device setting. Your choice is saved on this device.</p>
      </Card>

      <Card className="space-y-4">
        <h2 className="font-medium">Display</h2>
        <label className="flex min-h-11 items-center justify-between gap-3 text-sm font-medium text-gray-900">
          Start with the sidebar collapsed
          <input
            type="checkbox"
            className="size-5 accent-gray-900"
            checked={collapsedAtStart}
            onChange={(e) => setSidebar(e.target.checked ? 'collapsed' : 'open')}
          />
        </label>
        <p className="text-sm text-gray-600">Applies on desktop. You can also use the collapse button in the sidebar.</p>
        <p className="text-sm text-gray-600">Amounts are shown in rupees (₹) with Indian digit grouping.</p>
      </Card>

      <Card className="p-0">
        <ul className="divide-y divide-gray-100">
          <li>
            <Link to="/profile" className="flex min-h-14 items-center justify-between gap-3 px-4 text-sm font-medium text-gray-900 hover:bg-gray-50">
              <span className="flex items-center gap-3"><UserCircle size={20} aria-hidden="true" />Profile</span>
              <ChevronRight size={18} aria-hidden="true" className="text-gray-500" />
            </Link>
          </li>
          <li>
            <Link to="/configuration" className="flex min-h-14 items-center justify-between gap-3 px-4 text-sm font-medium text-gray-900 hover:bg-gray-50">
              <span className="flex items-center gap-3"><Settings2 size={20} aria-hidden="true" />Configuration</span>
              <ChevronRight size={18} aria-hidden="true" className="text-gray-500" />
            </Link>
          </li>
        </ul>
      </Card>

      <Card className="space-y-3">
        <h2 className="font-medium">Versions</h2>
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
    </Page>
  );
}
