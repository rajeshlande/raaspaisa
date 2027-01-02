import { Select, Field, Input } from './ui';
import { BROKERS, DEPOSITORIES, typesFor } from '../lib/accounts';
import { CARD_NETWORKS, BANKS, bankIcon, bankLogo } from '../lib/banks';
import type { Account, AccountKind } from '../hooks/data';
import type { LucideIcon } from 'lucide-react';

// Only bank and credit card accounts have a bank; only credit cards have a network.
export const takesBank = (kind: AccountKind) => kind === 'bank' || kind === 'credit_card';
export const takesNetwork = (kind: AccountKind) => kind === 'credit_card';

// Bank accounts have a type (savings, current, ...). Investment accounts have a type (demat, trading) and a depository.
// Bank and credit card accounts take last digits; investment accounts take the last digits of their client ID.
export const takesType = (kind: AccountKind) => kind === 'bank' || kind === 'investment';
export const takesDepository = (kind: AccountKind) => kind === 'investment';
export const takesBroker = (kind: AccountKind) => kind === 'investment';
export const takesDigits = (kind: AccountKind) => takesBank(kind) || kind === 'investment';

export function BankFields({ kind, bank, network, accountType, lastDigits, depository, broker }: {
  kind: AccountKind; bank?: string | null; network?: string | null; accountType?: string | null; lastDigits?: string | null; depository?: string | null; broker?: string | null;
}) {
  return (
    <>
      {takesBank(kind) && (
        <Field label="Bank">
          <Select name="bank" defaultValue={bank ?? ''}>
            <option value="">Not set</option>
            {BANKS.map((b) => <option key={b.name} value={b.name}>{b.name}</option>)}
          </Select>
        </Field>
      )}
      {takesType(kind) && (
        <Field label="Account type">
          <Select name="account_type" defaultValue={accountType ?? ''}>
            <option value="">Not set</option>
            {typesFor(kind).map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </Select>
        </Field>
      )}
      {takesBroker(kind) && (
        <Field label="Broker (optional)">
          <Input name="broker" list="broker-options" maxLength={60} placeholder="e.g. Zerodha" defaultValue={broker ?? ''} autoComplete="off" />
          <datalist id="broker-options">
            {BROKERS.map((b) => <option key={b} value={b} />)}
          </datalist>
        </Field>
      )}
      {takesDepository(kind) && (
        <Field label="Depository">
          <Select name="depository" defaultValue={depository ?? ''}>
            <option value="">Not set</option>
            {DEPOSITORIES.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
          </Select>
        </Field>
      )}
      {takesDigits(kind) && (
        <Field label={kind === 'investment' ? 'Client ID last digits (optional, up to 6)' : 'Last digits (optional, up to 6)'}>
          <Input name="last_digits" inputMode="numeric" pattern="[0-9]{1,6}" maxLength={6} placeholder="e.g. 4821" defaultValue={lastDigits ?? ''} />
        </Field>
      )}
      {takesNetwork(kind) && (
        <Field label="Card network">
          <Select name="card_network" defaultValue={network ?? ''}>
            <option value="">Not set</option>
            {CARD_NETWORKS.map((n) => <option key={n.value} value={n.value}>{n.label}</option>)}
          </Select>
        </Field>
      )}
    </>
  );
}

export function cleanOptional(value: FormDataEntryValue | null): string | null {
  const v = String(value ?? '').trim();
  return v ? v : null;
}

/** The logo tile: a card network badge, a bank's brand icon, a bank monogram, or the kind icon. */
export function AccountLogo({ account, Icon }: { account: Account; Icon: LucideIcon }) {
  const logo = bankLogo(account.bank);
  if (logo) {
    return (
      <span aria-hidden="true" className="flex h-10 max-w-28 shrink-0 items-center rounded-lg border border-gray-200 bg-white px-2">
        <img src={logo} alt="" className="h-6 w-auto max-w-24 object-contain" />
      </span>
    );
  }
  const icon = bankIcon(account.bank);
  if (icon) {
    return (
      <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-lg border border-gray-200 bg-white">
        <svg viewBox="0 0 24 24" className="size-5" role="presentation" focusable="false">
          <path d={icon.path} fill={`#${icon.hex}`} />
        </svg>
      </span>
    );
  }
  if (account.kind === 'credit_card' && account.card_network) {
    if (account.card_network === 'rupay') {
      return (
        <span aria-hidden="true" className="grid h-10 min-w-12 shrink-0 place-items-center rounded-lg border border-gray-200 bg-white px-2">
          <img src="/banks/RuPay.svg" alt="" className="h-4 w-auto" />
        </span>
      );
    }
    const net = CARD_NETWORKS.find((n) => n.value === account.card_network);
    return (
      <span aria-hidden="true" className="grid h-10 min-w-12 shrink-0 place-items-center rounded-lg border border-gray-200 bg-white px-2 text-xs font-semibold text-gray-900">
        {net?.badge ?? 'CARD'}
      </span>
    );
  }
  const named = account.bank ?? account.broker;
  if (named) {
    const letters = named.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
    return <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-lg border border-gray-200 bg-gray-100 text-xs font-semibold text-gray-700">{letters}</span>;
  }
  return <span className="grid size-10 shrink-0 place-items-center rounded-lg border border-gray-200 bg-white text-gray-900"><Icon size={20} aria-hidden="true" /></span>;
}
