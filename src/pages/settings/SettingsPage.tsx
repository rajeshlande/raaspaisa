import { NavLink, Navigate, Route, Routes } from 'react-router';
import { Palette, Settings2, UserRound } from 'lucide-react';
import { Page } from '../../components/ui';
import { ProfileSection } from './ProfileSection';
import { AppearanceSection } from './AppearanceSection';
import { GeneralSection } from './GeneralSection';

const TABS = [
  { to: '/settings/profile', label: 'Profile', icon: UserRound },
  { to: '/settings/appearance', label: 'Appearance', icon: Palette },
  { to: '/settings/general', label: 'General', icon: Settings2 },
];

export function SettingsPage() {
  return (
    <Page title="Settings">
      <nav aria-label="Settings sections" className="-mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
        <div className="flex w-max gap-1 rounded-xl bg-gray-100 p-1">
          {TABS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `inline-flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm font-medium whitespace-nowrap ${
                  isActive ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'
                }`
              }
            >
              <Icon size={16} aria-hidden="true" />
              {label}
            </NavLink>
          ))}
        </div>
      </nav>
      <div className="min-w-0 max-w-3xl space-y-6">
        <Routes>
          <Route index element={<Navigate to="profile" replace />} />
          <Route path="profile" element={<ProfileSection />} />
          <Route path="appearance" element={<AppearanceSection />} />
          <Route path="general" element={<GeneralSection />} />
          <Route path="*" element={<Navigate to="profile" replace />} />
        </Routes>
      </div>
    </Page>
  );
}
