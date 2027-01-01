import { siHsbc, siIcicibank, type SimpleIcon } from 'simple-icons';
import type { CardNetwork } from '../hooks/data';

/**
 * Banks offered on the Accounts screen.
 * - `logo` is a bank logo stored in public/banks as SVG (supplied by the owner; check licence before public release).
 * - `icon` is a CC0 brand icon from simple-icons, used where no logo file is stored.
 * A bank with neither shows a letter tile.
 */
export const BANKS: { name: string; icon?: SimpleIcon; logo?: string }[] = [
  { name: 'HDFC Bank', logo: '/banks/hdfc-bank.svg' },
  { name: 'ICICI Bank', icon: siIcicibank },
  { name: 'American Express', logo: '/banks/american-express.svg' },
  { name: 'Axis Bank', logo: '/banks/axis-bank.svg' },
  { name: 'HSBC', icon: siHsbc },
  { name: 'ABN AMRO', logo: '/banks/abn-amro.svg' },
  { name: 'ADCB (Abu Dhabi Commercial Bank)', logo: '/banks/adcb.svg' },
  { name: 'Airtel Payments Bank', logo: '/banks/airtel-payments-bank.svg' },
  { name: 'ANZ', logo: '/banks/anz.svg' },
  { name: 'AU Small Finance Bank', logo: '/banks/au-small-finance-bank.svg' },
  { name: 'Bandhan Bank', logo: '/banks/bandhan-bank.svg' },
  { name: 'Bank of America', logo: '/banks/bank-of-america.svg' },
  { name: 'Bank of Bahrain and Kuwait', logo: '/banks/bbk.svg' },
  { name: 'Bank of Baroda', logo: '/banks/bank-of-baroda.svg' },
  { name: 'Bank of Ceylon', logo: '/banks/bank-of-ceylon.svg' },
  { name: 'Bank of China', logo: '/banks/bank-of-china.svg' },
  { name: 'Bank of India', logo: '/banks/bank-of-india.svg' },
  { name: 'Bank of Maharashtra', logo: '/banks/bank-of-maharashtra.svg' },
  { name: 'Barclays', logo: '/banks/barclays.svg' },
  { name: 'BNP Paribas', logo: '/banks/bnp-paribas.svg' },
  { name: 'Canara Bank', logo: '/banks/canara-bank.svg' },
  { name: 'Central Bank of India', logo: '/banks/central-bank-of-india.svg' },
  { name: 'Citibank', logo: '/banks/citibank.svg' },
  { name: 'City Union Bank', logo: '/banks/city-union-bank.svg' },
  { name: 'Crédit Agricole Corporate and Investment Bank', logo: '/banks/credit-agricole-corporate-and-investment-bank.svg' },
  { name: 'Credit Suisse', logo: '/banks/credit-suisse.svg' },
  { name: 'CSB Bank', logo: '/banks/csb-bank.svg' },
  { name: 'DBS Bank', logo: '/banks/dbs-bank.svg' },
  { name: 'DCB Bank', logo: '/banks/dcb-bank.svg' },
  { name: 'Deutsche Bank', logo: '/banks/deutsche-bank.svg' },
  { name: 'Dhanlaxmi Bank', logo: '/banks/dhanlaxmi-bank.svg' },
  { name: 'Doha Bank', logo: '/banks/doha-bank.svg' },
  { name: 'Emirates NBD', logo: '/banks/emirates-nbd.svg' },
  { name: 'ESAF Small Finance Bank Ltd', logo: '/banks/esaf-small-finance-bank-ltd.svg' },
  { name: 'Federal Bank', logo: '/banks/federal-bank.svg' },
  { name: 'FINO Payments Bank', logo: '/banks/fino-payments-bank.svg' },
  { name: 'First Abu Dhabi Bank', logo: '/banks/first-abu-dhabi-bank.svg' },
  { name: 'FirstRand Bank', logo: '/banks/firstrand-bank.svg' },
  { name: 'Handelsbanken', logo: '/banks/handelsbanken.svg' },
  { name: 'IDBI Bank', logo: '/banks/idbi-bank.svg' },
  { name: 'IDFC FIRST Bank', logo: '/banks/idfc-first-bank.svg' },
  { name: 'India Post Payments Bank', logo: '/banks/india-post-payments-bank.svg' },
  { name: 'Indian Bank', logo: '/banks/indian-bank.svg' },
  { name: 'Indian Overseas Bank', logo: '/banks/indian-overseas-bank.svg' },
  { name: 'IndusInd Bank', logo: '/banks/indusind-bank.svg' },
  { name: 'Industrial & Commercial Bank of China', logo: '/banks/industrial-and-commercial-bank-of-china.svg' },
  { name: 'Industrial Bank of Korea', logo: '/banks/industrial-bank-of-korea.svg' },
  { name: 'Jammu & Kashmir Bank', logo: '/banks/jammu-and-kashmir-bank.svg' },
  { name: 'Jio Payments Bank', logo: '/banks/jio-payments-bank.svg' },
  { name: 'JPMorgan Chase', logo: '/banks/jpmorgan-chase.svg' },
  { name: 'Karnataka Bank', logo: '/banks/karnataka-bank.svg' },
  { name: 'KEB Hana Bank', logo: '/banks/keb-hana-bank.svg' },
  { name: 'Kookmin Bank', logo: '/banks/kookmin-bank.svg' },
  { name: 'Kotak Mahindra Bank', logo: '/banks/kotak-mahindra-bank.svg' },
  { name: 'Krung Thai Bank', logo: '/banks/krung-thai-bank.svg' },
  { name: 'Mizuho Corporate Bank', logo: '/banks/mizuho-corporate-bank.svg' },
  { name: 'MUFG Bank', logo: '/banks/mufg-bank.svg' },
  { name: 'Nainital Bank', logo: '/banks/nainital-bank.svg' },
  { name: 'NatWest Bank', logo: '/banks/natwest-bank.svg' },
  { name: 'Paytm Payments Bank', logo: '/banks/paytm-payments-bank.svg' },
  { name: 'Punjab & Sind Bank', logo: '/banks/punjab-and-sind-bank.svg' },
  { name: 'Punjab National Bank', logo: '/banks/punjab-national-bank.svg' },
  { name: 'Qatar National Bank', logo: '/banks/qatar-national-bank.svg' },
  { name: 'Rabobank', logo: '/banks/rabobank.svg' },
  { name: 'RBL Bank', logo: '/banks/rbl-bank.svg' },
  { name: 'SAXO Bank', logo: '/banks/saxo-bank.svg' },
  { name: 'Sberbank', logo: '/banks/sberbank.svg' },
  { name: 'Scotia Bank', logo: '/banks/scotia-bank.svg' },
  { name: 'Shinhan Bank', logo: '/banks/shinhan-bank.svg' },
  { name: 'Société Générale', logo: '/banks/societe-generale.svg' },
  { name: 'Sonali Bank', logo: '/banks/sonali-bank.svg' },
  { name: 'South Indian Bank', logo: '/banks/south-indian-bank.svg' },
  { name: 'Standard Chartered', logo: '/banks/standard-chartered.svg' },
  { name: 'State Bank of India', logo: '/banks/state-bank-of-india.svg' },
  { name: 'Sumitomo Mitsui Banking Corporation', logo: '/banks/sumitomo-mitsui-banking-corporation.svg' },
  { name: 'Tamilnad Mercantile Bank', logo: '/banks/tamilnad-mercantile-bank.svg' },
  { name: 'UCO Bank', logo: '/banks/uco-bank.svg' },
  { name: 'Ujjivan Small Finance Bank', logo: '/banks/ujjivan-small-finance-bank.svg' },
  { name: 'Union Bank', logo: '/banks/union-bank.svg' },
  { name: 'United Overseas Bank', logo: '/banks/united-overseas-bank.svg' },
  { name: 'Westpac', logo: '/banks/westpac.svg' },
  { name: 'Woori Bank', logo: '/banks/woori-bank.svg' },
  { name: 'Yes Bank', logo: '/banks/yes-bank.svg' },
  { name: 'Other bank' },
];

export const CARD_NETWORKS: { value: CardNetwork; label: string; badge: string }[] = [
  { value: 'visa', label: 'Visa', badge: 'VISA' },
  { value: 'mastercard', label: 'Mastercard', badge: 'MC' },
  { value: 'rupay', label: 'RuPay', badge: 'RuPay' },
  { value: 'amex', label: 'American Express', badge: 'AMXE' },
  { value: 'other', label: 'Other network', badge: 'CARD' },
];

export function bankIcon(name: string | null): SimpleIcon | undefined {
  return name ? BANKS.find((b) => b.name === name)?.icon : undefined;
}

export function bankLogo(name: string | null): string | undefined {
  return name ? BANKS.find((b) => b.name === name)?.logo : undefined;
}
