import { siAxisbank, siHdfcbank, siHsbc, siIcicibank, type SimpleIcon } from 'simple-icons';
import type { CardNetwork } from '../hooks/data';

/** Banks offered on the Accounts screen. `icon` is a CC0 brand icon from simple-icons, where one exists. */
export const BANKS: { name: string; icon?: SimpleIcon }[] = [
  { name: 'HDFC Bank', icon: siHdfcbank },
  { name: 'ICICI Bank', icon: siIcicibank },
  { name: 'Axis Bank', icon: siAxisbank },
  { name: 'HSBC', icon: siHsbc },
  { name: 'State Bank of India' },
  { name: 'Kotak Mahindra Bank' },
  { name: 'Yes Bank' },
  { name: 'IDFC FIRST Bank' },
  { name: 'IndusInd Bank' },
  { name: 'Standard Chartered' },
  { name: 'Citibank' },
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
