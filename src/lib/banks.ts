import { siHdfcbank, siHsbc, siIcicibank, type SimpleIcon } from 'simple-icons';
import type { CardNetwork } from '../hooks/data';

/**
 * Banks offered on the Accounts screen.
 * - `logo` is a bank logo stored in public/banks as SVG (supplied by the owner; check licence before public release).
 * - `icon` is a CC0 brand icon from simple-icons, used where no logo file is stored.
 * A bank with neither shows a letter tile.
 */
export const BANKS: { name: string; icon?: SimpleIcon; logo?: string }[] = [
  { name: 'HDFC Bank', icon: siHdfcbank },
  { name: 'ICICI Bank', icon: siIcicibank },
  { name: 'Axis Bank', logo: '/banks/axis-bank.svg' },
  { name: 'HSBC', icon: siHsbc },
  { name: 'State Bank of India' },
  { name: 'Kotak Mahindra Bank' },
  { name: 'Yes Bank' },
  { name: 'IDFC FIRST Bank' },
  { name: 'IndusInd Bank' },
  { name: 'Standard Chartered' },
  { name: 'Citibank' },
  { name: 'ABN AMRO', logo: '/banks/abn-amro.svg' },
  { name: 'ADCB (Abu Dhabi Commercial Bank)', logo: '/banks/adcb.svg' },
  { name: 'Airtel Payments Bank', logo: '/banks/airtel-payments-bank.svg' },
  { name: 'ANZ', logo: '/banks/anz.svg' },
  { name: 'AU Small Finance Bank', logo: '/banks/au-small-finance-bank.svg' },
  { name: 'Bandhan Bank', logo: '/banks/bandhan-bank.svg' },
  { name: 'Bank of America', logo: '/banks/bank-of-america.svg' },
  { name: 'Bank of Baroda', logo: '/banks/bank-of-baroda.svg' },
  { name: 'Bank of Bahrain and Kuwait', logo: '/banks/bbk.svg' },
  { name: 'Bank of Ceylon', logo: '/banks/bank-of-ceylon.svg' },
  { name: 'Bank of China', logo: '/banks/bank-of-china.svg' },
  { name: 'Bank of India', logo: '/banks/bank-of-india.svg' },
  { name: 'Bank of Maharashtra', logo: '/banks/bank-of-maharashtra.svg' },
  { name: 'Barclays', logo: '/banks/barclays.svg' },
  { name: 'BNP Paribas', logo: '/banks/bnp-paribas.svg' },
  { name: 'Canara Bank', logo: '/banks/canara-bank.svg' },
  { name: 'Central Bank of India', logo: '/banks/central-bank-of-india.svg' },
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
