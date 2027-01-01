import { bankIcon, bankLogo } from '../lib/banks';
import { accountLabel } from '../lib/accounts';
import type { Account } from '../hooks/data';
import { NetworkMark } from './NetworkMark';
import type { LogoOption } from './LogoPicker';

/** Compact account for lists: bank logo, name and last digits, and the card network for credit cards. */
export function AccountMini({ account }: { account: Pick<Account, 'name' | 'kind' | 'bank' | 'card_network' | 'last_digits'> }) {
  const logo = bankLogo(account.bank);
  const icon = logo ? undefined : bankIcon(account.bank);
  return (
    <span className="inline-flex max-w-full items-center gap-1.5 align-middle">
      {logo ? <img src={logo} alt="" aria-hidden="true" className="h-4 w-auto max-w-12 shrink-0 object-contain" /> : null}
      {icon ? (
        <svg viewBox="0 0 24 24" className="size-4 shrink-0" role="presentation" focusable="false" aria-hidden="true">
          <path d={icon.path} fill={`#${icon.hex}`} />
        </svg>
      ) : null}
      <span className="truncate">{accountLabel(account)}</span>
      {account.kind === 'credit_card' ? <NetworkMark network={account.card_network} /> : null}
    </span>
  );
}

/** Options for a LogoPicker, one per account, each showing the account's logo. */
export function accountOptions(list: Pick<Account, 'id' | 'name' | 'kind' | 'bank' | 'card_network' | 'last_digits'>[]): LogoOption[] {
  return list.map((a) => ({ id: a.id, text: accountLabel(a), content: <AccountMini account={a} /> }));
}
