// From Uiverse.io by vinodjangid07 - https://uiverse.io/vinodjangid07/fat-puma-69
// MIT License, Copyright (c) vinodjangid07 (Vinod Jangid)
//
// Adapted for this app: plain HTML and CSS became a display-only React component with Tailwind classes.
// The layout, gradient and type sizes are kept. Inputs are replaced with values from the account.

import { useState, type PointerEvent } from 'react';
import { siAmericanexpress, siMastercard, siVisa, type SimpleIcon } from 'simple-icons';
import { bankIcon } from '../lib/banks';
import { cardColour } from '../lib/cardLook';
import { formatDay } from '../lib/dates';
import type { Account } from '../hooks/data';

const NETWORK_MARKS: Partial<Record<string, { icon: SimpleIcon; label: string }>> = {
  visa: { icon: siVisa, label: 'Visa' },
  mastercard: { icon: siMastercard, label: 'Mastercard' },
  amex: { icon: siAmericanexpress, label: 'American Express' },
};

const TEXT_NETWORKS: Partial<Record<string, string>> = { rupay: 'RuPay', other: 'CARD' };

type Tilt = { rx: number; ry: number; sx: number; sy: number; on: boolean };
const FLAT: Tilt = { rx: 0, ry: 0, sx: 50, sy: 50, on: false };

/** Tilt and shine follow the mouse on desktop only. Touch screens and reduced-motion settings get a flat card. */
function canTilt(): boolean {
  return window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches;
}

export function CreditCardVisual({ card, nextDue }: { card: Account; nextDue: string | null }) {
  const colour = cardColour(card.card_colour);
  const [tilt, setTilt] = useState<Tilt>(FLAT);
  function onMove(e: PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== 'mouse' || !canTilt()) return;
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    setTilt({ rx: (0.5 - py) * 10, ry: (px - 0.5) * 12, sx: px * 100, sy: py * 100, on: true });
  }
  const bank = bankIcon(card.bank);
  const tail = (card.last_digits ?? '').slice(-4).padStart(4, '•');
  const network = card.card_network ? NETWORK_MARKS[card.card_network] : undefined;
  const networkText = card.card_network ? TEXT_NETWORKS[card.card_network] : undefined;

  return (
    <div
      aria-hidden="true"
      onPointerMove={onMove}
      onPointerLeave={() => setTilt(FLAT)}
      className="relative flex aspect-[5/3] w-full max-w-[300px] flex-col justify-end gap-[15px] overflow-hidden rounded-[10px] p-5 text-white transition-transform duration-150 ease-out will-change-transform"
      style={{
        backgroundImage: `radial-gradient(circle 897px at 9% 80.3%, ${colour.from} 0%, ${colour.to} 100.2%)`,
        fontFamily: 'Arial, Helvetica, sans-serif',
        transform: `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
      }}
    >
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-150"
        style={{
          opacity: tilt.on ? 1 : 0,
          backgroundImage: `radial-gradient(circle at ${tilt.sx}% ${tilt.sy}%, rgba(255, 255, 255, 0.22), transparent 60%)`,
        }}
      />
      <div className="absolute inset-x-0 top-0 flex items-center justify-between p-[18px]">
        {bank ? (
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
    </div>
  );
}
