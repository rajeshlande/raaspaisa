import { NavLink, Navigate, Route, Routes } from 'react-router';
import { Page } from '../../components/ui';
import { ProfileSection } from './ProfileSection';
import { AppearanceSection } from './AppearanceSection';
import { GeneralSection } from './GeneralSection';

const GROUPS = [
  {
    label: 'Account',
    items: [
      { to: '/settings/profile', label: 'Profile' },
      { to: '/settings/appearance', label: 'Appearance' },
    ],
  },
  {
    label: 'App',
    items: [{ to: '/settings/general', label: 'General' }],
  },
];

export function SettingsPage() {
  return (
    <Page title="Settings">
      <div className="grid gap-6 md:grid-cols-[13rem_minmax(0,1fr)]">
        <nav aria-label="Settings sections" className="-mx-4 flex gap-1 overflow-x-auto px-4 md:mx-0 md:flex-col md:overflow-visible md:px-0">
          {GROUPS.map((group) => (
            <div key={group.label} className="flex gap-1 md:block md:space-y-1">
              <p className="hidden px-3 pb-1 pt-2 text-xs text-gray-600 md:block">{group.label}</p>
              {group.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `flex min-h-11 shrink-0 items-center rounded-lg px-3 text-sm font-medium whitespace-nowrap ${
                      isActive ? 'bg-gray-100 text-gray-900' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="min-w-0 space-y-6">
          <Routes>
            <Route index element={<Navigate to="profile" replace />} />
            <Route path="profile" element={<ProfileSection />} />
            <Route path="appearance" element={<AppearanceSection />} />
            <Route path="general" element={<GeneralSection />} />
            <Route path="*" element={<Navigate to="profile" replace />} />
          </Routes>
        </div>
      </div>
    </Page>
  );
}
