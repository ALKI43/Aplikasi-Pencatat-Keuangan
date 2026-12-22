import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { useAuth } from '@/src/contexts/AuthContext';
import { DEFAULT_CATEGORIES, DEFAULT_WALLETS } from '@/src/lib/defaults';
import { db, handleFirestoreError, OperationType } from '@/src/lib/firebase';
import {
  isValidDateKey,
  isValidHexColor,
  isValidMonthKey,
  isValidNonNegativeMoney,
  isValidPositiveMoney,
  sanitizeText,
  VALIDATION_LIMITS,
  VALIDATION_PATTERNS,
} from '@/src/lib/validation';
import type {
  Budget,
  BudgetFormInput,
  Category,
  CategoryFormInput,
  TransactionFormInput,
  TransactionRecord,
  Wallet,
  WalletFormInput,
} from '@/src/types/finance';

interface FinanceContextValue {
  wallets: Wallet[];
  categories: Category[];
  transactions: TransactionRecord[];
  budgets: Budget[];
  walletBalances: Record<string, number>;
  totalBalance: number;
  loading: boolean;
  seeding: boolean;
  dataError: string | null;
  refreshData: () => Promise<void>;
  seedInitialSetup: () => Promise<void>;
  addTransaction: (input: TransactionFormInput) => Promise<void>;
  updateTransaction: (id: string, input: TransactionFormInput) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
  addWallet: (input: WalletFormInput) => Promise<void>;
  updateWallet: (id: string, input: WalletFormInput) => Promise<void>;
  toggleArchiveWallet: (id: string, archived: boolean) => Promise<void>;
  deleteWallet: (id: string) => Promise<void>;
  addCategory: (input: CategoryFormInput) => Promise<void>;
  updateCategory: (id: string, input: Omit<CategoryFormInput, 'type'>) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;
  saveBudget: (input: BudgetFormInput) => Promise<void>;
  deleteBudget: (id: string) => Promise<void>;
}

const FinanceContext = createContext<FinanceContextValue | null>(null);

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  return `${prefix}_${ts}_${rand}`;
}

function sortTransactions(list: TransactionRecord[]): TransactionRecord[] {
  return [...list].sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    const aMs = a.createdAt?.toMillis?.() ?? 0;
    const bMs = b.createdAt?.toMillis?.() ?? 0;
    return bMs - aMs;
  });
}

export function FinanceProvider({ children }: { children: React.ReactNode }) {
  const { user, profile, authReady, markProfileSeeded } = useAuth();
  const uid = user?.uid ?? null;

  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [loading, setLoading] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const loadAllData = useCallback(async (activeUid: string) => {
    setLoading(true);
    setDataError(null);
    try {
      const walletsQ = query(
        collection(db, 'users', activeUid, 'wallets'),
        where('uid', '==', activeUid),
        limit(50)
      );
      const categoriesQ = query(
        collection(db, 'users', activeUid, 'categories'),
        where('uid', '==', activeUid),
        limit(100)
      );
      const txQ = query(
        collection(db, 'users', activeUid, 'transactions'),
        where('uid', '==', activeUid),
        limit(500)
      );
      const budgetsQ = query(
        collection(db, 'users', activeUid, 'budgets'),
        where('uid', '==', activeUid),
        limit(200)
      );

      const [walletSnap, catSnap, txSnap, budgetSnap] = await Promise.all([
        getDocs(walletsQ),
        getDocs(categoriesQ),
        getDocs(txQ),
        getDocs(budgetsQ),
      ]);

      const walletList = walletSnap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<Wallet, 'id'>) }))
        .sort((a, b) => a.name.localeCompare(b.name, 'id'));

      const catList = catSnap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<Category, 'id'>) }))
        .sort((a, b) => a.name.localeCompare(b.name, 'id'));

      const txList = sortTransactions(
        txSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TransactionRecord, 'id'>) }))
      );

      const budgetList = budgetSnap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<Budget, 'id'>) }))
        .sort((a, b) => a.categoryName.localeCompare(b.categoryName, 'id'));

      setWallets(walletList);
      setCategories(catList);
      setTransactions(txList);
      setBudgets(budgetList);
    } catch (error) {
      setDataError('Gagal memuat data keuangan Anda. Coba segarkan halaman.');
      handleFirestoreError(error, OperationType.LIST, `users/${activeUid}`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authReady) return;
    if (!uid || !profile) {
      setWallets([]);
      setCategories([]);
      setTransactions([]);
      setBudgets([]);
      setDataError(null);
      return;
    }
    void loadAllData(uid);
  }, [authReady, uid, profile?.uid, loadAllData]);

  const refreshData = useCallback(async () => {
    if (!uid) return;
    await loadAllData(uid);
  }, [uid, loadAllData]);

  const seedInitialSetup = useCallback(async () => {
    if (!uid) return;
    if (profile?.defaultSeeded) return;
    setSeeding(true);
    try {
      const batch = writeBatch(db);
      const now = Timestamp.now();

      const nextWallets: Wallet[] = [];
      for (const w of DEFAULT_WALLETS) {
        const ref = doc(db, 'users', uid, 'wallets', w.id);
        const payload = {
          uid,
          name: w.name,
          type: w.type,
          initialBalance: w.initialBalance,
          color: w.color,
          archived: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        batch.set(ref, payload);
        nextWallets.push({
          id: w.id,
          ...payload,
          createdAt: now,
          updatedAt: now,
        });
      }

      const nextCategories: Category[] = [];
      for (const c of DEFAULT_CATEGORIES) {
        const ref = doc(db, 'users', uid, 'categories', c.id);
        const payload = {
          uid,
          name: c.name,
          type: c.type,
          color: c.color,
          icon: c.icon,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        batch.set(ref, payload);
        nextCategories.push({
          id: c.id,
          ...payload,
          createdAt: now,
          updatedAt: now,
        });
      }

      const profileRef = doc(db, 'users', uid);
      batch.update(profileRef, {
        defaultSeeded: true,
        updatedAt: serverTimestamp(),
      });

      await batch.commit();

      setWallets((prev) => {
        const merged = [...prev];
        for (const w of nextWallets) {
          if (!merged.some((x) => x.id === w.id)) merged.push(w);
        }
        return merged.sort((a, b) => a.name.localeCompare(b.name, 'id'));
      });
      setCategories((prev) => {
        const merged = [...prev];
        for (const c of nextCategories) {
          if (!merged.some((x) => x.id === c.id)) merged.push(c);
        }
        return merged.sort((a, b) => a.name.localeCompare(b.name, 'id'));
      });
      markProfileSeeded();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${uid}/seed`);
    } finally {
      setSeeding(false);
    }
  }, [uid, profile?.defaultSeeded, markProfileSeeded]);

  const addTransaction = useCallback(
    async (input: TransactionFormInput) => {
      if (!uid) throw new Error('Silakan masuk terlebih dahulu.');
      const title = sanitizeText(input.title, VALIDATION_LIMITS.transactionTitleMax);
      const note = sanitizeText(input.note || '', VALIDATION_LIMITS.transactionNoteMax);
      const amount = Math.round(input.amount);
      if (!title) throw new Error('Keterangan transaksi wajib diisi.');
      if (!isValidPositiveMoney(amount)) throw new Error('Nominal harus lebih dari Rp0.');
      if (!isValidDateKey(input.date)) throw new Error('Format tanggal tidak valid.');
      const monthKey = input.date.slice(0, 7);
      const category = categories.find((c) => c.id === input.categoryId);
      const wallet = wallets.find((w) => w.id === input.walletId);
      if (!category) throw new Error('Kategori tidak ditemukan.');
      if (!wallet) throw new Error('Dompet tidak ditemukan.');

      const id = makeId('tx');
      const path = `users/${uid}/transactions/${id}`;
      const payload = {
        uid,
        type: input.type,
        amount,
        title,
        categoryId: category.id,
        categoryName: sanitizeText(category.name, VALIDATION_LIMITS.categoryNameMax),
        walletId: wallet.id,
        walletName: sanitizeText(wallet.name, VALIDATION_LIMITS.walletNameMax),
        date: input.date,
        monthKey,
        note,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      try {
        await setDoc(doc(db, 'users', uid, 'transactions', id), payload);
        const now = Timestamp.now();
        setTransactions((prev) =>
          sortTransactions([{ id, ...payload, createdAt: now, updatedAt: now }, ...prev])
        );
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    [uid, categories, wallets]
  );

  const updateTransaction = useCallback(
    async (id: string, input: TransactionFormInput) => {
      if (!uid) throw new Error('Silakan masuk terlebih dahulu.');
      const title = sanitizeText(input.title, VALIDATION_LIMITS.transactionTitleMax);
      const note = sanitizeText(input.note || '', VALIDATION_LIMITS.transactionNoteMax);
      const amount = Math.round(input.amount);
      if (!title) throw new Error('Keterangan transaksi wajib diisi.');
      if (!isValidPositiveMoney(amount)) throw new Error('Nominal harus lebih dari Rp0.');
      if (!isValidDateKey(input.date)) throw new Error('Format tanggal tidak valid.');
      const monthKey = input.date.slice(0, 7);
      const category = categories.find((c) => c.id === input.categoryId);
      const wallet = wallets.find((w) => w.id === input.walletId);
      if (!category) throw new Error('Kategori tidak ditemukan.');
      if (!wallet) throw new Error('Dompet tidak ditemukan.');

      const path = `users/${uid}/transactions/${id}`;
      const updates = {
        type: input.type,
        amount,
        title,
        categoryId: category.id,
        categoryName: sanitizeText(category.name, VALIDATION_LIMITS.categoryNameMax),
        walletId: wallet.id,
        walletName: sanitizeText(wallet.name, VALIDATION_LIMITS.walletNameMax),
        date: input.date,
        monthKey,
        note,
        updatedAt: serverTimestamp(),
      };
      try {
        await updateDoc(doc(db, 'users', uid, 'transactions', id), updates);
        const now = Timestamp.now();
        setTransactions((prev) =>
          sortTransactions(
            prev.map((tx) => (tx.id === id ? { ...tx, ...updates, updatedAt: now } : tx))
          )
        );
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [uid, categories, wallets]
  );

  const deleteTransaction = useCallback(
    async (id: string) => {
      if (!uid) return;
      const path = `users/${uid}/transactions/${id}`;
      try {
        await deleteDoc(doc(db, 'users', uid, 'transactions', id));
        setTransactions((prev) => prev.filter((tx) => tx.id !== id));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    },
    [uid]
  );

  const addWallet = useCallback(
    async (input: WalletFormInput) => {
      if (!uid) throw new Error('Silakan masuk terlebih dahulu.');
      const name = sanitizeText(input.name, VALIDATION_LIMITS.walletNameMax);
      const initialBalance = Math.round(input.initialBalance);
      if (!name) throw new Error('Nama dompet wajib diisi.');
      if (!isValidNonNegativeMoney(initialBalance)) throw new Error('Saldo awal tidak valid.');
      const color = isValidHexColor(input.color) ? input.color : '#0f766e';

      const id = makeId('wlt');
      const path = `users/${uid}/wallets/${id}`;
      const payload = {
        uid,
        name,
        type: input.type,
        initialBalance,
        color,
        archived: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      try {
        await setDoc(doc(db, 'users', uid, 'wallets', id), payload);
        const now = Timestamp.now();
        setWallets((prev) =>
          [...prev, { id, ...payload, createdAt: now, updatedAt: now }].sort((a, b) =>
            a.name.localeCompare(b.name, 'id')
          )
        );
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    [uid]
  );

  const updateWallet = useCallback(
    async (id: string, input: WalletFormInput) => {
      if (!uid) throw new Error('Silakan masuk terlebih dahulu.');
      const name = sanitizeText(input.name, VALIDATION_LIMITS.walletNameMax);
      const initialBalance = Math.round(input.initialBalance);
      if (!name) throw new Error('Nama dompet wajib diisi.');
      if (!isValidNonNegativeMoney(initialBalance)) throw new Error('Saldo awal tidak valid.');
      const color = isValidHexColor(input.color) ? input.color : '#0f766e';

      const path = `users/${uid}/wallets/${id}`;
      const updates = {
        name,
        type: input.type,
        initialBalance,
        color,
        updatedAt: serverTimestamp(),
      };
      try {
        await updateDoc(doc(db, 'users', uid, 'wallets', id), updates);
        const now = Timestamp.now();
        setWallets((prev) =>
          prev
            .map((w) => (w.id === id ? { ...w, ...updates, updatedAt: now } : w))
            .sort((a, b) => a.name.localeCompare(b.name, 'id'))
        );
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [uid]
  );

  const toggleArchiveWallet = useCallback(
    async (id: string, archived: boolean) => {
      if (!uid) return;
      const path = `users/${uid}/wallets/${id}`;
      try {
        await updateDoc(doc(db, 'users', uid, 'wallets', id), {
          archived,
          updatedAt: serverTimestamp(),
        });
        const now = Timestamp.now();
        setWallets((prev) =>
          prev.map((w) => (w.id === id ? { ...w, archived, updatedAt: now } : w))
        );
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [uid]
  );

  const deleteWallet = useCallback(
    async (id: string) => {
      if (!uid) return;
      const path = `users/${uid}/wallets/${id}`;
      try {
        await deleteDoc(doc(db, 'users', uid, 'wallets', id));
        setWallets((prev) => prev.filter((w) => w.id !== id));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    },
    [uid]
  );

  const addCategory = useCallback(
    async (input: CategoryFormInput) => {
      if (!uid) throw new Error('Silakan masuk terlebih dahulu.');
      const name = sanitizeText(input.name, VALIDATION_LIMITS.categoryNameMax);
      if (!name) throw new Error('Nama kategori wajib diisi.');
      const color = isValidHexColor(input.color) ? input.color : '#0f766e';
      const icon = VALIDATION_PATTERNS.icon.test(input.icon) ? input.icon : 'tag';

      const id = makeId('cat');
      const path = `users/${uid}/categories/${id}`;
      const payload = {
        uid,
        name,
        type: input.type,
        color,
        icon,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      try {
        await setDoc(doc(db, 'users', uid, 'categories', id), payload);
        const now = Timestamp.now();
        setCategories((prev) =>
          [...prev, { id, ...payload, createdAt: now, updatedAt: now }].sort((a, b) =>
            a.name.localeCompare(b.name, 'id')
          )
        );
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    [uid]
  );

  const updateCategory = useCallback(
    async (id: string, input: Omit<CategoryFormInput, 'type'>) => {
      if (!uid) throw new Error('Silakan masuk terlebih dahulu.');
      const name = sanitizeText(input.name, VALIDATION_LIMITS.categoryNameMax);
      if (!name) throw new Error('Nama kategori wajib diisi.');
      const color = isValidHexColor(input.color) ? input.color : '#0f766e';
      const icon = VALIDATION_PATTERNS.icon.test(input.icon) ? input.icon : 'tag';

      const path = `users/${uid}/categories/${id}`;
      const updates = {
        name,
        color,
        icon,
        updatedAt: serverTimestamp(),
      };
      try {
        await updateDoc(doc(db, 'users', uid, 'categories', id), updates);
        const now = Timestamp.now();
        setCategories((prev) =>
          prev
            .map((c) => (c.id === id ? { ...c, ...updates, updatedAt: now } : c))
            .sort((a, b) => a.name.localeCompare(b.name, 'id'))
        );
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [uid]
  );

  const deleteCategory = useCallback(
    async (id: string) => {
      if (!uid) return;
      const path = `users/${uid}/categories/${id}`;
      try {
        await deleteDoc(doc(db, 'users', uid, 'categories', id));
        setCategories((prev) => prev.filter((c) => c.id !== id));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    },
    [uid]
  );

  const saveBudget = useCallback(
    async (input: BudgetFormInput) => {
      if (!uid) throw new Error('Silakan masuk terlebih dahulu.');
      if (!isValidMonthKey(input.monthKey)) throw new Error('Periode bulan tidak valid.');
      const limitAmount = Math.round(input.limitAmount);
      if (!isValidPositiveMoney(limitAmount)) throw new Error('Batas anggaran harus lebih dari Rp0.');
      const category = categories.find((c) => c.id === input.categoryId && c.type === 'expense');
      if (!category) throw new Error('Pilih kategori pengeluaran yang valid.');

      const id = `${input.monthKey}_${category.id}`;
      const path = `users/${uid}/budgets/${id}`;
      const existing = budgets.find((b) => b.id === id);
      const categoryName = sanitizeText(category.name, VALIDATION_LIMITS.categoryNameMax);

      try {
        if (existing) {
          const updates = {
            limitAmount,
            categoryName,
            updatedAt: serverTimestamp(),
          };
          await updateDoc(doc(db, 'users', uid, 'budgets', id), updates);
          const now = Timestamp.now();
          setBudgets((prev) =>
            prev.map((b) => (b.id === id ? { ...b, ...updates, updatedAt: now } : b))
          );
        } else {
          const payload = {
            uid,
            categoryId: category.id,
            categoryName,
            monthKey: input.monthKey,
            limitAmount,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(doc(db, 'users', uid, 'budgets', id), payload);
          const now = Timestamp.now();
          setBudgets((prev) =>
            [...prev, { id, ...payload, createdAt: now, updatedAt: now }].sort((a, b) =>
              a.categoryName.localeCompare(b.categoryName, 'id')
            )
          );
        }
      } catch (error) {
        handleFirestoreError(
          error,
          existing ? OperationType.UPDATE : OperationType.CREATE,
          path
        );
      }
    },
    [uid, categories, budgets]
  );

  const deleteBudget = useCallback(
    async (id: string) => {
      if (!uid) return;
      const path = `users/${uid}/budgets/${id}`;
      try {
        await deleteDoc(doc(db, 'users', uid, 'budgets', id));
        setBudgets((prev) => prev.filter((b) => b.id !== id));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    },
    [uid]
  );

  const { walletBalances, totalBalance } = useMemo(() => {
    const balances: Record<string, number> = {};
    for (const w of wallets) {
      balances[w.id] = w.initialBalance;
    }
    for (const tx of transactions) {
      if (balances[tx.walletId] === undefined) continue;
      if (tx.type === 'income') {
        balances[tx.walletId] += tx.amount;
      } else {
        balances[tx.walletId] -= tx.amount;
      }
    }
    const total = wallets
      .filter((w) => !w.archived)
      .reduce((sum, w) => sum + (balances[w.id] ?? 0), 0);
    return { walletBalances: balances, totalBalance: total };
  }, [wallets, transactions]);

  return (
    <FinanceContext.Provider
      value={{
        wallets,
        categories,
        transactions,
        budgets,
        walletBalances,
        totalBalance,
        loading,
        seeding,
        dataError,
        refreshData,
        seedInitialSetup,
        addTransaction,
        updateTransaction,
        deleteTransaction,
        addWallet,
        updateWallet,
        toggleArchiveWallet,
        deleteWallet,
        addCategory,
        updateCategory,
        deleteCategory,
        saveBudget,
        deleteBudget,
      }}
    >
      {children}
    </FinanceContext.Provider>
  );
}

export function useFinance(): FinanceContextValue {
  const ctx = useContext(FinanceContext);
  if (!ctx) {
    throw new Error('useFinance must be used inside FinanceProvider');
  }
  return ctx;
}
