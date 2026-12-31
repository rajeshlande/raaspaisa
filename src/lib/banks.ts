import { siHdfcbank, siHsbc, siIcicibank, type SimpleIcon } from 'simple-icons';
import type { CardNetwork } from '../hooks/data';

/**
 * Banks offered on the Accounts screen.
 * - `logo` is a bank logo stored in public/banks (supplied by the owner; check licence before public release).
 * - `icon` is a CC0 brand icon from simple-icons, used where no logo file is stored.
 * A bank with neither shows a letter tile.
 */
export const BANKS: { name: string; icon?: SimpleIcon; logo?: string }[] = [
  { name: 'HDFC Bank', icon: siHdfcbank },
  { name: 'ICICI Bank', icon: siIcicibank },
  { name: 'Axis Bank', logo: '/banks/axis-bank.png' },
  { name: 'HSBC', icon: siHsbc },
  { name: 'State Bank of India' },
  { name: 'Kotak Mahindra Bank' },
  { name: 'Yes Bank' },
  { name: 'IDFC FIRST Bank' },
  { name: 'IndusInd Bank' },
  { name: 'Standard Chartered' },
  { name: 'Citibank' },
  { name: 'ABN AMRO', logo: '/banks/abn-amro.png' },
  { name: 'ADCB (Abu Dhabi Commercial Bank)', logo: '/banks/adcb.png' },
  { name: 'Airtel Payments Bank', logo: '/banks/airtel-payments-bank.png' },
  { name: 'ANZ', logo: '/banks/anz.png' },
  { name: 'AU Small Finance Bank', logo: '/banks/au-small-finance-bank.png' },
  { name: 'Bandhan Bank', logo: '/banks/bandhan-bank.png' },
  { name: 'Bank of America', logo: '/banks/bank-of-america.png' },
  { name: 'Bank of Baroda', logo: '/banks/bank-of-baroda.png' },
  { name: 'Bank of Bahrain and Kuwait', logo: '/banks/bbk.png' },
  { name: 'Bank of Ceylon', logo: '/banks/bank-of-ceylon.png' },
  { name: 'Bank of China', logo: '/banks/bank-of-china.png' },
  { name: 'Bank of India', logo: '/banks/bank-of-india.png' },
  { name: 'Bank of Maharashtra', logo: '/banks/bank-of-maharashtra.png' },
  { name: 'Barclays', logo: '/banks/barclays.png' },
  { name: 'BNP Paribas', logo: '/banks/bnp-paribas.png' },
  { name: 'Canara Bank', logo: '/banks/canara-bank.png' },
  { name: 'Central Bank of India', logo: '/banks/central-bank-of-india.png' },
  { name: 'Maybank', logo: '/banks/maybank.png' },
  { name: 'Other bank' },
];

export const CARD_NETWORKS: { value: CardNetwork; label: string; badge: string }[] = [
  { value: 'visa', label: 'Visa', badge: 'VISA' },
  { value: 'mastercard', label: 'Mastercard', badge: 'MC' },
  { value: 'rupay', label: 'RuPay', badge: 'RuPay' },
  { value: 'amex', label: 'American Express', badge: 'AMEX' },
  { value: 'other', label: 'Other network', badge: 'CARD' },
];

export function bankIcon(name: string | null): SimpleIcon | undefined {
  return name ? BANKS.find((b) => b.name === name)?.icon : undefined;
}

export function bankLogo(name: string | null): string | undefined {
  return name ? BANKS.find((b) => b.name === name)?.logo : undefined;
}
