// From Uiverse.io by vinodjangid07 - https://uiverse.io/vinodjangid07/fat-puma-69
// MIT License, Copyright (c) vinodjangid07 (Vinod Jangid)
//
// Adapted for this app: plain HTML and CSS became a display-only React component with Tailwind classes.
// The layout, gradient and type sizes are kept. Inputs are replaced with values from the account.

import type { PointerEvent } from 'react';
import { motion, useMotionTemplate, useMotionValue, useSpring } from 'motion/react';
import { siMastercard, siVisa, type SimpleIcon } from 'simple-icons';
import { bankIcon, bankLogo } from '../lib/banks';
import { cardColour } from '../lib/cardLook';
import { formatDay } from '../lib/dates';
import type { Account } from '../hooks/data';

const NETWORK_MARKS: Partial<Record<string, { icon: SimpleIcon; label: string }>> = {
  visa: { icon: siVisa, label: 'Visa' },
  mastercard: { icon: siMastercard, label: 'Mastercard' },
};

const TEXT_NETWORKS: Partial<Record<string, string>> = { rupay: 'RuPay', other: 'CARD' };

/** Tilt and shine follow the mouse on desktop only. Touch screens and reduced-motion settings get a flat card. */
function canTilt(): boolean {
  return window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches;
}

export function CreditCardVisual({ card, nextDue }: { card: Account; nextDue: string | null }) {
  const colour = cardColour(card.card_colour);
  // Motion values update the card without re-rendering React on every pointer move. Springs smooth the motion.
  const rx = useSpring(0, { stiffness: 220, damping: 22 });
  const ry = useSpring(0, { stiffness: 220, damping: 22 });
  const sx = useMotionValue(50);
  const sy = useMotionValue(50);
  const shineOpacity = useSpring(0, { stiffness: 260, damping: 30 });
  const shineBackground = useMotionTemplate`radial-gradient(circle at ${sx}% ${sy}%, rgba(255, 255, 255, 0.22), transparent 60%)`;

  function onMove(e: PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== 'mouse' || !canTilt()) return;
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    rx.set((0.5 - py) * 10);
    ry.set((px - 0.5) * 12);
    sx.set(px * 100);
    sy.set(py * 100);
    shineOpacity.set(1);
  }
  function onLeave() {
    rx.set(0);
    ry.set(0);
    shineOpacity.set(0);
  }
  const bank = bankIcon(card.bank);
  const bankImage = bankLogo(card.bank);
  const tail = (card.last_digits ?? '').slice(-4).padStart(4, '•');
  const network = card.card_network ? NETWORK_MARKS[card.card_network] : undefined;
  const networkText = card.card_network ? TEXT_NETWORKS[card.card_network] : undefined;

  return (
    <motion.div
      aria-hidden="true"
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className="relative flex aspect-[5/3] w-full max-w-[300px] flex-col justify-end gap-[15px] overflow-hidden rounded-[10px] p-5 text-white hover:will-change-transform"
      style={{
        backgroundImage: `radial-gradient(circle 897px at 9% 80.3%, ${colour.from} 0%, ${colour.to} 100.2%)`,
        fontFamily: 'Arial, Helvetica, sans-serif',
        rotateX: rx,
        rotateY: ry,
        transformPerspective: 900,
      }}
    >
      <motion.div
        className="pointer-events-none absolute inset-0"
        style={{ opacity: shineOpacity, backgroundImage: shineBackground }}
      />
      <div className="absolute inset-x-0 top-0 flex items-center justify-between p-[18px]">
        {bankImage ? (
          <span className="flex h-8 max-w-32 items-center rounded-md bg-white/95 px-2">
            <img src={bankImage} alt="" className="h-5 w-auto max-w-28 object-contain" />
          </span>
        ) : bank ? (
          <span className="grid size-8 place-items-center rounded-md bg-white/95">
            <svg viewBox="0 0 24 24" className="size-5" focusable="false"><path d={bank.path} fill={`#${bank.hex}`} /></svg>
          </span>
        ) : (
          <span />
        )}
        {network ? (
          <svg viewBox="0 0 24 24" className="h-9 w-9" focusable="false" role="img" aria-label={network.label}>
            <path d={network.icon.path} fill="#ffffff" />
          </svg>
        ) : card.card_network === 'amex' ? (
          <img src="/banks/american-express.svg" alt="American Express" className="h-9 w-9" />
        ) : card.card_network === 'rupay' ? (
          <span className="rounded bg-white/95 px-2 py-1"><img src="/banks/RuPay.svg" alt="RuPay" className="h-3.5 w-auto" /></span>
        ) : networkText ? (
          <span className="rounded bg-white/95 px-2 py-0.5 text-xs font-semibold text-gray-900">{networkText}</span>
        ) : null}
      </div>

      <div className="flex w-full flex-col">
        <span className="text-[8px] tracking-[1.5px] text-[#e2e2e2]">CARD NUMBER</span>
        <span className="h-[25px] text-[13px] tracking-[1.5px]">•••• •••• •••• {tail}</span>
      </div>

      <div className="flex w-full gap-[10px]">
        <div className="flex w-[60%] min-w-0 flex-col">
          <span className="text-[8px] tracking-[1.5px] text-[#e2e2e2]">CARD NAME</span>
          <span className="truncate text-[13px] uppercase tracking-[1.5px]">{card.name}</span>
        </div>
        <div className="flex w-[40%] flex-col">
          <span className="text-[8px] tracking-[1.5px] text-[#e2e2e2]">DUE</span>
          <span className="text-[13px] tracking-[1.5px]">{nextDue ? formatDay(nextDue) : '—'}</span>
        </div>
      </div>
    </motion.div>
  );
}
