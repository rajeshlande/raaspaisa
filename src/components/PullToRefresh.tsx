import { useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';

// Pull down from the top of a page to reload it. The URL stays the same, so the user lands on the
// same route with the same query string. Works on touch devices, both in the browser and when the
// app is installed (standalone). Native pull-to-refresh is turned off by index.css on coarse pointers.

const THRESHOLD = 70; // px of pull needed to trigger a reload
const MAX_PULL = 120; // px, the indicator stops moving past this
const RESISTANCE = 0.5; // the page moves half as far as the finger

export function PullToRefresh() {
  const [pull, setPull] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const startY = useRef<number | null>(null);
  const pullRef = useRef(0);

  useEffect(() => {
    if (!window.matchMedia('(pointer: coarse)').matches) return;

    function onStart(e: TouchEvent) {
      // Only start when the page is at the very top and the touch is not inside a dialog or drawer.
      const target = e.target as Element | null;
      if (window.scrollY > 0 || target?.closest('[role="dialog"]')) {
        startY.current = null;
        return;
      }
      startY.current = e.touches[0].clientY;
    }

    function onMove(e: TouchEvent) {
      if (startY.current === null) return;
      if (window.scrollY > 0) {
        // The user scrolled down after starting. Stop tracking this gesture.
        startY.current = null;
        pullRef.current = 0;
        setPull(0);
        return;
      }
      const dy = e.touches[0].clientY - startY.current;
      if (dy <= 0) {
        pullRef.current = 0;
        setPull(0);
        return;
      }
      // Stop the browser from scrolling while we handle the pull.
      if (e.cancelable) e.preventDefault();
      const next = Math.min(dy * RESISTANCE, MAX_PULL);
      pullRef.current = next;
      setPull(next);
    }

    function onEnd() {
      if (startY.current === null) return;
      startY.current = null;
      if (pullRef.current >= THRESHOLD) {
        setRefreshing(true);
        // Reloading keeps the same URL, so the user stays on the current page.
        window.location.reload();
        return;
      }
      pullRef.current = 0;
      setPull(0);
    }

    // touchmove must be non-passive so that preventDefault can stop the scroll during the pull.
    window.addEventListener('touchstart', onStart, { passive: true });
    window.addEventListener('touchmove', onMove, { passive: false });
    window.addEventListener('touchend', onEnd);
    window.addEventListener('touchcancel', onEnd);
    return () => {
      window.removeEventListener('touchstart', onStart);
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onEnd);
      window.removeEventListener('touchcancel', onEnd);
    };
  }, []);

  const visible = pull > 0 || refreshing;
  if (!visible) return null;
  const ready = pull >= THRESHOLD || refreshing;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={refreshing ? 'Refreshing' : ready ? 'Release to refresh' : 'Pull to refresh'}
      className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center"
      style={{ transform: `translateY(${refreshing ? 56 : pull - 24}px)`, transition: pull === 0 || refreshing ? 'transform 200ms ease-out' : 'none' }}
    >
      <span className="grid size-10 place-items-center rounded-full border border-gray-200 bg-white text-gray-700 shadow-md">
        <Loader2 size={18} aria-hidden="true" className={refreshing ? 'animate-spin' : ready ? 'text-gray-900' : ''} style={refreshing ? undefined : { transform: `rotate(${pull * 3}deg)` }} />
      </span>
    </div>
  );
}
