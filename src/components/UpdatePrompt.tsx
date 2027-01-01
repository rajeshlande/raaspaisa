import { useRegisterSW } from 'virtual:pwa-register/react';

const CHECK_EVERY_MS = 60 * 60 * 1000;

/**
 * Tells the user when a new version of the app is ready, and updates only when they choose.
 * Checks for a new version on load, every hour, and when the app comes back to the front.
 */
export function UpdatePrompt() {
  const { needRefresh: [needRefresh, setNeedRefresh], updateServiceWorker } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      if (!registration) return;
      setInterval(() => void registration.update(), CHECK_EVERY_MS);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') void registration.update();
      });
    },
  });

  if (!needRefresh) return null;
  return (
    <div
      role="status"
      className="fixed inset-x-3 bottom-20 z-50 mx-auto flex max-w-md flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white p-4 text-sm text-gray-900 shadow-lg md:bottom-4"
    >
      <p>A new version of Raas Paisa is available.</p>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setNeedRefresh(false)}
          className="min-h-11 rounded-lg border border-gray-300 bg-white px-3 font-medium text-gray-900 hover:bg-gray-50"
        >
          Later
        </button>
        <button
          type="button"
          onClick={() => void updateServiceWorker(true)}
          className="min-h-11 rounded-lg bg-gray-900 px-3 font-medium text-white hover:bg-gray-800"
        >
          Update now
        </button>
      </div>
    </div>
  );
}
