/**
 * Calm Default UI primitives (shadcn-style API, themed to DESIGN.md tokens).
 * Only token classes are used here — no raw hex. Pressed/hover/focus follow
 * DESIGN.md: primary = ink, hover = tertiary, 2px tertiary focus ring, 44px
 * minimum tap target.
 */
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { ArrowLeft, X } from "lucide-react";
import { cn } from "@/lib/utils";

/* ------------------------------ Button --------------------------------- */

const buttonStyles = cva(
  "inline-flex items-center justify-center gap-sm rounded-md text-[14px] font-medium leading-[1.4] min-h-[44px] px-md transition-colors [transition-duration:var(--duration-enter)] ease-calm active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none",
  {
    variants: {
      variant: {
        primary: "bg-primary text-on-primary hover:bg-tertiary hover:text-on-tertiary",
        accent: "bg-tertiary text-on-tertiary hover:opacity-90",
        secondary: "bg-secondary text-on-secondary hover:opacity-90",
        ghost: "bg-transparent text-secondary hover:bg-surface-muted",
      },
      size: {
        md: "",
        sm: "min-h-[36px] px-sm text-[14px]",
        icon: "min-h-[44px] min-w-[44px] px-0",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export function Button({
  variant,
  size,
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof buttonStyles>) {
  return <button className={cn(buttonStyles({ variant, size }), className)} {...props} />;
}

/* ------------------------------- Card ---------------------------------- */

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <section className={cn("rounded-md bg-surface p-md motion-enter", className)}>
      {children}
    </section>
  );
}

/* ------------------------------- Form ---------------------------------- */

const fieldBase =
  "w-full min-h-[44px] rounded-md border border-field-border bg-surface px-md py-sm text-[16px] text-on-surface placeholder:text-muted focus:border-tertiary focus:outline-none focus:ring-2 focus:ring-tertiary disabled:opacity-50";

export function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: (id: string) => ReactNode;
}) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errId = `${id}-err`;
  return (
    <div className="flex flex-col gap-xs">
      <label htmlFor={id} className="text-[14px] font-medium text-on-surface">
        {label}
      </label>
      {children(id)}
      {hint && !error && (
        <p id={hintId} className="text-[12px] text-secondary">
          {hint}
        </p>
      )}
      {error && (
        <p id={errId} role="alert" className="text-[14px] text-on-surface">
          {error}
        </p>
      )}
    </div>
  );
}

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cn(fieldBase, props.className)} />;
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={cn(fieldBase, "pr-lg", props.className)} />;
}

export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea rows={2} {...props} className={cn(fieldBase, props.className)} />;
}

/* ------------------------------- Badge --------------------------------- */

/** Status uses text + outline, never color alone (DESIGN.md accessibility rule). */
export function Badge({ children, strong = false }: { children: ReactNode; strong?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-sm px-sm py-[2px] text-[12px] font-medium leading-[1.4] tracking-caps uppercase",
        strong ? "bg-primary text-on-primary" : "bg-surface-muted text-on-surface",
      )}
    >
      {children}
    </span>
  );
}

/* ----------------------------- Skeleton -------------------------------- */

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn("animate-pulse rounded-md bg-surface-muted", className)} />;
}

export function LoadingBlock({ label = "Loading" }: { label?: string }) {
  return (
    <div role="status" aria-label={label} className="flex flex-col gap-sm">
      <Skeleton className="h-[56px]" />
      <Skeleton className="h-[56px]" />
      <Skeleton className="h-[56px]" />
    </div>
  );
}

/* ---------------------------- EmptyState ------------------------------- */

export function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-start gap-sm rounded-md bg-surface-muted p-lg">
      <h3>{title}</h3>
      <p className="text-[14px] text-secondary">{body}</p>
      {action && <div className="mt-xs">{action}</div>}
    </div>
  );
}

/* ----------------------------- StatCard -------------------------------- */

export function StatCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="flex flex-col gap-xs rounded-md bg-surface p-md">
      <span className="text-[12px] font-medium uppercase tracking-caps text-secondary">{label}</span>
      <span className="tabular text-[24px] font-medium tracking-[-0.01em] text-on-surface">{value}</span>
      {hint && <span className="text-[12px] text-secondary">{hint}</span>}
    </div>
  );
}

/* ------------------------------- Modal --------------------------------- */

/**
 * Task-depth surface: a modal for focused entry (DESIGN.md "choose surface by
 * task depth"). Escape closes; focus moves into the dialog.
 */
/** Dialogs with fewer than this many input fields open full screen instead of as a popup. */
export const FULL_SCREEN_BELOW_FIELDS = 3;

/** Projected travel (px) of a flick, using UIKit's normal-scroll decay (rate 0.998). */
const project = (velocityPxPerSec: number) => ((velocityPxPerSec / 1000) * 0.998) / (1 - 0.998);

/**
 * Phone sheet dismissal by dragging its handle. The sheet tracks the pointer 1:1,
 * reads its live transform when a new grab starts (so an in-flight settle is
 * caught without a jump), and on release projects where momentum would carry it.
 * Past 40% of its height it dismisses, otherwise it settles back. Written to the
 * DOM directly so tracking stays off the React render path.
 */
function useSheetGesture(sheetRef: React.RefObject<HTMLDivElement | null>, onClose: () => void) {
  const drag = useRef<{ startY: number; startOffset: number; samples: { y: number; t: number }[] } | null>(null);
  const offset = useRef(0);

  const apply = (px: number, duration: string | null) => {
    const el = sheetRef.current;
    if (!el) return;
    el.style.transition = duration ? `transform ${duration} var(--ease-calm)` : "none";
    el.style.transform = `translateY(${px}px)`;
    offset.current = px;
  };

  const isPhone = () => typeof window !== "undefined" && window.matchMedia("(max-width: 639px)").matches;

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isPhone() || !sheetRef.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    // Start from where the sheet is right now, even if it is mid-settle.
    const t = getComputedStyle(sheetRef.current).transform;
    const current = new DOMMatrixReadOnly(t === "none" ? undefined : t).m42;
    apply(current, null);
    drag.current = { startY: e.clientY, startOffset: current, samples: [{ y: e.clientY, t: e.timeStamp }] };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    d.samples.push({ y: e.clientY, t: e.timeStamp });
    d.samples = d.samples.filter((s) => e.timeStamp - s.t <= 100);
    apply(Math.max(0, d.startOffset + (e.clientY - d.startY)), null);
  };

  const onPointerEnd = () => {
    const d = drag.current;
    drag.current = null;
    const el = sheetRef.current;
    if (!d || !el) return;
    const first = d.samples[0];
    const last = d.samples[d.samples.length - 1];
    const dt = last && first ? last.t - first.t : 0;
    const velocity = dt > 0 ? ((last.y - first.y) / dt) * 1000 : 0;
    const projected = offset.current + project(velocity);
    if (projected > el.offsetHeight * 0.4) {
      apply(el.offsetHeight, "var(--duration-exit)");
      window.setTimeout(onClose, 140);
    } else {
      apply(0, "var(--duration-enter)");
    }
  };

  return {
    onPointerDown,
    onPointerMove,
    onPointerEnd,
  };
}

export function Modal({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const sheetRef = ref;
  const [fullScreen, setFullScreen] = useState(false);

  // Keep the latest onClose without re-running focus handling on every render.
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  // Focus moves in on open and returns to the opener on close (WCAG 2.4.3).
  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    ref.current?.querySelector<HTMLElement>("input,select,textarea,button")?.focus();
    return () => {
      if (opener && document.contains(opener)) opener.focus();
    };
  }, [open]);

  // Escape closes. Tab and Shift+Tab stay inside the dialog.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onCloseRef.current();
        return;
      }
      if (e.key !== "Tab" || !ref.current) return;
      const items = Array.from(
        ref.current.querySelectorAll<HTMLElement>("input,select,textarea,button,a[href],[tabindex]:not([tabindex='-1'])"),
      ).filter((el) => !el.hasAttribute("disabled") && el.getAttribute("aria-hidden") !== "true");
      if (items.length === 0) {
        e.preventDefault();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      const inside = active instanceof Node && ref.current.contains(active);
      if (e.shiftKey && (!inside || active === first)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (!inside || active === last)) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // Count input fields after each render, since forms can change (e.g. a card's extra fields).
  useLayoutEffect(() => {
    if (!open || !ref.current) return;
    const count = ref.current.querySelectorAll(
      "input:not([type=hidden]):not([type=button]):not([type=submit]),select,textarea",
    ).length;
    const next = count < FULL_SCREEN_BELOW_FIELDS;
    if (next !== fullScreen) setFullScreen(next);
  });

  const sheet = useSheetGesture(sheetRef, onClose);
  if (!open) return null;
  if (fullScreen) {
    return (
      <div className="fixed inset-0 z-[300] overflow-y-auto bg-background motion-enter">
        <div
          ref={ref}
          role="dialog"
          aria-modal="true"
          aria-label={title}
          className="mx-auto flex min-h-dvh w-full max-w-[560px] flex-col gap-md p-md pt-[max(16px,env(safe-area-inset-top))]"
        >
          <div className="flex items-center gap-sm">
            <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close">
              <ArrowLeft size={20} aria-hidden="true" />
            </Button>
            <h2>{title}</h2>
          </div>
          {children}
        </div>
      </div>
    );
  }
  return (
    <div className="fixed inset-0 z-[300] flex items-end justify-center bg-primary/40 p-0 motion-enter sm:items-center sm:p-md">
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="max-h-[92vh] w-full overflow-y-auto rounded-t-lg bg-surface p-lg sm:max-w-[520px] sm:rounded-lg"
      >
        {/* Phone-only grab handle. Dragging it down follows the finger and dismisses past the threshold. */}
        <div
          aria-hidden="true"
          onPointerDown={sheet.onPointerDown}
          onPointerMove={sheet.onPointerMove}
          onPointerUp={sheet.onPointerEnd}
          onPointerCancel={sheet.onPointerEnd}
          className="-mx-lg -mt-lg mb-sm flex h-[32px] cursor-grab touch-none items-center justify-center sm:hidden"
        >
          <span className="h-[4px] w-[36px] rounded-full bg-field-border" />
        </div>
        <div className="mb-md flex items-center justify-between">
          <h2>{title}</h2>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close">
            <X size={20} aria-hidden="true" />
          </Button>
        </div>
        {children}
      </div>
    </div>
  );
}
