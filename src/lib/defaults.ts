import type { TransactionType, WalletType } from '@/src/types/finance';

export interface DefaultWalletSeed {
  id: string;
  name: string;
  type: WalletType;
  initialBalance: number;
  color: string;
}

export interface DefaultCategorySeed {
  id: string;
  name: string;
  type: TransactionType;
  color: string;
  icon: string;
}

export const WALLET_TYPE_LABELS: Record<WalletType, string> = {
  cash: 'Tunai',
  bank: 'Rekening Bank',
  ewallet: 'E-Wallet',
  savings: 'Tabungan',
};

export const COLOR_PALETTE = [
  '#0f766e',
  '#15803d',
  '#0369a1',
  '#4338ca',
  '#b45309',
  '#b91c1c',
  '#6d28d9',
  '#475569',
] as const;

export const CATEGORY_ICON_OPTIONS = [
  { id: 'utensils', label: 'Makan' },
  { id: 'car', label: 'Transport' },
  { id: 'receipt', label: 'Tagihan' },
  { id: 'shopping-bag', label: 'Belanja' },
  { id: 'heart-pulse', label: 'Kesehatan' },
  { id: 'film', label: 'Hiburan' },
  { id: 'graduation-cap', label: 'Edukasi' },
  { id: 'home', label: 'Rumah' },
  { id: 'briefcase', label: 'Gaji' },
  { id: 'laptop', label: 'Freelance' },
  { id: 'gift', label: 'Bonus' },
  { id: 'trending-up', label: 'Investasi' },
  { id: 'tag', label: 'Lainnya' },
] as const;

export const DEFAULT_WALLETS: DefaultWalletSeed[] = [
  { id: 'wallet_tunai', name: 'Dompet Tunai', type: 'cash', initialBalance: 0, color: '#0f766e' },
  { id: 'wallet_bank', name: 'Rekening Utama', type: 'bank', initialBalance: 0, color: '#0369a1' },
  { id: 'wallet_ewallet', name: 'E-Wallet', type: 'ewallet', initialBalance: 0, color: '#b45309' },
];

export const DEFAULT_CATEGORIES: DefaultCategorySeed[] = [
  // Income
  { id: 'cat_gaji', name: 'Gaji Bulanan', type: 'income', color: '#15803d', icon: 'briefcase' },
  { id: 'cat_freelance', name: 'Proyek & Freelance', type: 'income', color: '#0f766e', icon: 'laptop' },
  { id: 'cat_bonus', name: 'Bonus & Hadiah', type: 'income', color: '#0369a1', icon: 'gift' },
  // Expense
  { id: 'cat_makan', name: 'Makanan & Minuman', type: 'expense', color: '#b45309', icon: 'utensils' },
  { id: 'cat_transport', name: 'Transportasi', type: 'expense', color: '#0369a1', icon: 'car' },
  { id: 'cat_tagihan', name: 'Tagihan & Utilitas', type: 'expense', color: '#b91c1c', icon: 'receipt' },
  { id: 'cat_belanja', name: 'Belanja Harian', type: 'expense', color: '#4338ca', icon: 'shopping-bag' },
  { id: 'cat_kesehatan', name: 'Kesehatan', type: 'expense', color: '#6d28d9', icon: 'heart-pulse' },
  { id: 'cat_hiburan', name: 'Hiburan', type: 'expense', color: '#475569', icon: 'film' },
];
