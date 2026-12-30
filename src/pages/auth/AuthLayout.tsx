import { useEffect, useState } from 'react';
import { MotionConfig, motion } from 'motion/react';
import { Outlet, useLocation } from 'react-router';

const DESKTOP_QUERY = '(min-width: 1024px)';

/** True on desktop widths, where the two halves sit side by side. */
function useIsDesktop(): boolean {
  const [is, setIs] = useState(() => window.matchMedia(DESKTOP_QUERY).matches);
  useEffect(() => {
    const mq = window.matchMedia(DESKTOP_QUERY);
    const onChange = () => setIs(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return is;
}

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Shared frame for the auth pages. It stays mounted while moving between sign in and sign up,
 * so the brand panel can slide. On desktop the panel is on the left for sign in and on the right for sign up.
 * On mobile there is no panel: the form area is the normal page flow.
 */
export function AuthLayout() {
  const { pathname } = useLocation();
  const panelRight = pathname === '/register';
  const desktop = useIsDesktop();
  // Transforms move the halves without changing layout. Phones have no slide: the form stays in normal flow.
  const panelX = desktop ? (panelRight ? '100%' : '0%') : '0%';
  const formX = desktop ? (panelRight ? '-100%' : '0%') : '0%';

  return (
    <MotionConfig reducedMotion="user">
      <main className="relative min-h-dvh overflow-hidden bg-gray-50 lg:h-dvh">
        <motion.aside
          aria-hidden="true"
          initial={false}
          animate={{ x: panelX }}
          transition={{ duration: 0.7, ease: EASE }}
          className="hidden overflow-hidden bg-gray-900 text-white lg:absolute lg:inset-y-0 lg:left-0 lg:flex lg:w-1/2 lg:flex-col lg:justify-between lg:p-12"
        >
          <img src="/logo.png" alt="" className="h-10 w-auto brightness-0 invert" />
          <BrandIllustration />
          <motion.div
            key={panelRight ? 'register' : 'login'}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.25, ease: EASE }}
            className="space-y-3"
          >
            <p className="text-3xl font-medium tracking-tight">Track every rupee in one place.</p>
            <p className="max-w-md text-sm text-gray-300">Accounts, cards, budgets, lending and investments, kept together in one app.</p>
          </motion.div>
        </motion.aside>

        <motion.div
          initial={false}
          animate={{ x: formX }}
          transition={{ duration: 0.7, ease: EASE }}
          className="flex min-h-dvh flex-col lg:absolute lg:inset-y-0 lg:left-1/2 lg:min-h-0 lg:w-1/2"
        >
          <div className="flex flex-1 items-center justify-center p-4 lg:p-10">
            <Outlet />
          </div>
        </motion.div>
      </main>
    </MotionConfig>
  );
}

/** Abstract savings graphic in the app's black, grey and white. Decorative only. */
function BrandIllustration() {
  return (
    <svg viewBox="0 0 420 300" className="w-full max-w-md" aria-hidden="true" focusable="false">
      <rect x="40" y="40" width="250" height="160" rx="18" fill="#ffffff" fillOpacity="0.08" stroke="#ffffff" strokeOpacity="0.25" />
      <rect x="70" y="72" width="90" height="10" rx="5" fill="#ffffff" fillOpacity="0.5" />
      <rect x="70" y="92" width="150" height="8" rx="4" fill="#ffffff" fillOpacity="0.2" />
      <polyline points="70,170 120,146 160,156 210,118 260,128" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx="260" cy="128" r="6" fill="#ffffff" />
      <rect x="230" y="176" width="170" height="92" rx="16" fill="#ffffff" />
      <rect x="252" y="198" width="72" height="8" rx="4" fill="#111827" fillOpacity="0.7" />
      <rect x="252" y="216" width="112" height="8" rx="4" fill="#111827" fillOpacity="0.25" />
      <rect x="252" y="234" width="88" height="8" rx="4" fill="#111827" fillOpacity="0.25" />
      <circle cx="330" cy="70" r="26" fill="#ffffff" fillOpacity="0.9" />
      <text x="330" y="82" textAnchor="middle" fontSize="30" fontWeight="700" fontFamily="Arial, Helvetica, sans-serif" fill="#111827">₹</text>
      <circle cx="368" cy="104" r="14" fill="#ffffff" fillOpacity="0.55" />
      <circle cx="58" cy="236" r="18" fill="#ffffff" fillOpacity="0.35" />
      <circle cx="96" cy="256" r="10" fill="#ffffff" fillOpacity="0.2" />
    </svg>
  );
}
