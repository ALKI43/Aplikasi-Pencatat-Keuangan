import type { Timestamp } from 'firebase/firestore';

export type TransactionType = 'income' | 'expense';
export type WalletType = 'cash' | 'bank' | 'ewallet' | 'savings';
export type ThemePreference = 'light' | 'dark';
export type NavSection = 'ringkasan' | 'transaksi' | 'anggaran' | 'dompet' | 'laporan';

export interface UserProfile {
  uid: string;
  displayName: string;
  currency: 'IDR';
  theme: ThemePreference;
  defaultSeeded: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Wallet {
  id: string;
  uid: string;
  name: string;
  type: WalletType;
  initialBalance: number;
  color: string;
  archived: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Category {
  id: string;
  uid: string;
  name: string;
  type: TransactionType;
  color: string;
  icon: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface TransactionRecord {
  id: string;
  uid: string;
  type: TransactionType;
  amount: number;
  title: string;
  categoryId: string;
  categoryName: string;
  walletId: string;
  walletName: string;
  date: string; // YYYY-MM-DD
  monthKey: string; // YYYY-MM
  note: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Budget {
  id: string;
  uid: string;
  categoryId: string;
  categoryName: string;
  monthKey: string; // YYYY-MM
  limitAmount: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface TransactionFormInput {
  type: TransactionType;
  amount: number;
  title: string;
  categoryId: string;
  walletId: string;
  date: string;
  note: string;
}

export interface WalletFormInput {
  name: string;
  type: WalletType;
  initialBalance: number;
  color: string;
}

export interface CategoryFormInput {
  name: string;
  type: TransactionType;
  color: string;
  icon: string;
}

export interface BudgetFormInput {
  categoryId: string;
  monthKey: string;
  limitAmount: number;
}
