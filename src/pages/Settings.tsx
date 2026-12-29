import { Link } from 'react-router';
import { UserCircle, Settings2, ChevronRight } from 'lucide-react';
import { useAccounts } from '../hooks/data';
import { PREF_KEYS, usePref } from '../hooks/prefs';
import { useTheme, type Theme } from '../hooks/theme';
import { Card, Field, Page, Segmented, Select } from '../components/ui';

const APP_VERSION = '0.1.0';

export function Settings() {
  const accounts = useAccounts();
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
        <label className="flex min-h-11 items-center justify-between gap-3 text-sm font-medium text-gray-800">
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

      <p className="text-center text-xs text-gray-500">Raas Paisa {APP_VERSION}</p>
    </Page>
  );
}
