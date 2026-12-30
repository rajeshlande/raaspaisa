import { Drawer } from '@base-ui/react/drawer';
import { NavLink } from 'react-router';
import type { LucideIcon } from 'lucide-react';
import { sideLinkClass } from './navStyles';

export interface MoreSection { title: string; items: { to: string; label: string; icon: LucideIcon }[] }

/**
 * The "More" sheet on phones. It lives in its own file so the drawer library loads only when the sheet is first opened.
 * Escape, focus trap and scroll lock come from the Drawer.
 */
export function MoreSheet({ open, onOpenChange, sections, triggerRef }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sections: MoreSection[];
  triggerRef: React.RefObject<HTMLButtonElement | null>;
}) {
  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange} swipeDirection="down">
      <Drawer.Portal>
        <Drawer.Backdrop className="fixed inset-0 z-40 bg-black/30 opacity-100 transition-opacity duration-[200ms] ease-out-strong data-[starting-style]:opacity-0 data-[ending-style]:opacity-0 md:hidden" />
        <Drawer.Viewport className="fixed inset-0 z-50 flex items-end md:hidden">
          <Drawer.Popup finalFocus={triggerRef} className="max-h-[80dvh] w-full overflow-y-auto rounded-t-2xl bg-white p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] transition-[translate,opacity] duration-[250ms] ease-out-strong [transform:translateY(var(--drawer-swipe-movement-y))] data-[ending-style]:duration-[200ms] data-[starting-style]:translate-y-full data-[ending-style]:translate-y-full motion-reduce:translate-none motion-reduce:data-[starting-style]:translate-none motion-reduce:data-[ending-style]:translate-none">
            <Drawer.Content>
              <div className="mb-2 flex items-center justify-between">
                <Drawer.Title className="font-medium">More</Drawer.Title>
                <Drawer.Close className="min-h-11 px-3 text-gray-900">Close</Drawer.Close>
              </div>
              {sections.map((section) => (
                <div key={section.title} className="mt-3">
                  <h2 className="px-3 pb-1 text-xs font-medium text-gray-500">{section.title}</h2>
                  <ul className="grid gap-1">
                    {section.items.map(({ to, label, icon: Icon }) => (
                      <li key={to}>
                        <NavLink to={to} onClick={() => onOpenChange(false)} className={({ isActive }) => sideLinkClass(isActive, false)}>
                          <Icon aria-hidden="true" size={20} strokeWidth={1.75} />{label}
                        </NavLink>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </Drawer.Content>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
