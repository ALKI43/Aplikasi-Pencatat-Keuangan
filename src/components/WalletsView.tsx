import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Archive,
  ArchiveRestore,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { CategoryIcon } from '@/src/components/CategoryIcon';
import { ConfirmModal } from '@/src/components/ConfirmModal';
import { useFinance } from '@/src/contexts/FinanceContext';
import {
  CATEGORY_ICON_OPTIONS,
  COLOR_PALETTE,
  WALLET_TYPE_LABELS,
} from '@/src/lib/defaults';
import {
  formatIDR,
  formatNumberInput,
  parseCurrencyInput,
} from '@/src/lib/format';
import { VALIDATION_LIMITS } from '@/src/lib/validation';
import type {
  Category,
  TransactionType,
  Wallet,
  WalletType,
} from '@/src/types/finance';

export function WalletsView() {
  const {
    wallets,
    categories,
    transactions,
    walletBalances,
    totalBalance,
    addWallet,
    updateWallet,
    toggleArchiveWallet,
    deleteWallet,
    addCategory,
    updateCategory,
    deleteCategory,
  } = useFinance();

  const [activeTab, setActiveTab] = useState<'wallets' | 'categories'>('wallets');

  // Wallet modal state
  const [walletModalOpen, setWalletModalOpen] = useState(false);
  const [editingWallet, setEditingWallet] = useState<Wallet | null>(null);
  const [wName, setWName] = useState('');
  const [wType, setWType] = useState<WalletType>('bank');
  const [wInitialRaw, setWInitialRaw] = useState('');
  const [wColor, setWColor] = useState<string>(COLOR_PALETTE[0]);
  const [wError, setWError] = useState<string | null>(null);

  // Category modal state
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [cName, setCName] = useState('');
  const [cType, setCType] = useState<TransactionType>('expense');
  const [cColor, setCColor] = useState<string>(COLOR_PALETTE[0]);
  const [cIcon, setCIcon] = useState<string>('utensils');
  const [cError, setCError] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [deletingWallet, setDeletingWallet] = useState<Wallet | null>(null);
  const [deletingCat, setDeletingCat] = useState<Category | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const walletTxCount = useMemo(() => {
    const map = new Map<string, number>();
    for (const tx of transactions) {
      map.set(tx.walletId, (map.get(tx.walletId) ?? 0) + 1);
    }
    return map;
  }, [transactions]);

  const catTxCount = useMemo(() => {
    const map = new Map<string, number>();
    for (const tx of transactions) {
      map.set(tx.categoryId, (map.get(tx.categoryId) ?? 0) + 1);
    }
    return map;
  }, [transactions]);

  const openAddWallet = () => {
    setEditingWallet(null);
    setWName('');
    setWType('bank');
    setWInitialRaw('');
    setWColor(COLOR_PALETTE[0]);
    setWError(null);
    setWalletModalOpen(true);
  };

  const openEditWallet = (wallet: Wallet) => {
    setEditingWallet(wallet);
    setWName(wallet.name);
    setWType(wallet.type);
    setWInitialRaw(wallet.initialBalance > 0 ? formatNumberInput(wallet.initialBalance) : '');
    setWColor(wallet.color);
    setWError(null);
    setWalletModalOpen(true);
  };

  const submitWallet = async (e: React.FormEvent) => {
    e.preventDefault();
    setWError(null);
    if (!wName.trim()) {
      setWError('Nama dompet wajib diisi.');
      return;
    }
    const initialBalance = parseCurrencyInput(wInitialRaw);
    setSubmitting(true);
    try {
      const payload = {
        name: wName.trim(),
        type: wType,
        initialBalance,
        color: wColor,
      };
      if (editingWallet) {
        await updateWallet(editingWallet.id, payload);
      } else {
        await addWallet(payload);
      }
      setWalletModalOpen(false);
    } catch (err) {
      setWError(err instanceof Error ? err.message : 'Gagal menyimpan dompet.');
    } finally {
      setSubmitting(false);
    }
  };

  const requestDeleteWallet = (wallet: Wallet) => {
    setNotice(null);
    const count = walletTxCount.get(wallet.id) ?? 0;
    if (count > 0) {
      setNotice(
        `Dompet "${wallet.name}" masih digunakan oleh ${count} transaksi. Arsipkan dompet ini atau hapus transaksinya terlebih dahulu.`
      );
      return;
    }
    setDeletingWallet(wallet);
  };

  const confirmDeleteWallet = async () => {
    if (!deletingWallet) return;
    setSubmitting(true);
    try {
      await deleteWallet(deletingWallet.id);
      setDeletingWallet(null);
    } finally {
      setSubmitting(false);
    }
  };

  const openAddCategory = (defaultType: TransactionType) => {
    setEditingCat(null);
    setCName('');
    setCType(defaultType);
    setCColor(defaultType === 'income' ? '#15803d' : '#b45309');
    setCIcon(defaultType === 'income' ? 'briefcase' : 'utensils');
    setCError(null);
    setCatModalOpen(true);
  };

  const openEditCategory = (cat: Category) => {
    setEditingCat(cat);
    setCName(cat.name);
    setCType(cat.type);
    setCColor(cat.color);
    setCIcon(cat.icon);
    setCError(null);
    setCatModalOpen(true);
  };

  const submitCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setCError(null);
    if (!cName.trim()) {
      setCError('Nama kategori wajib diisi.');
      return;
    }
    setSubmitting(true);
    try {
      if (editingCat) {
        await updateCategory(editingCat.id, {
          name: cName.trim(),
          color: cColor,
          icon: cIcon,
        });
      } else {
        await addCategory({
          name: cName.trim(),
          type: cType,
          color: cColor,
          icon: cIcon,
        });
      }
      setCatModalOpen(false);
    } catch (err) {
      setCError(err instanceof Error ? err.message : 'Gagal menyimpan kategori.');
    } finally {
      setSubmitting(false);
    }
  };

  const requestDeleteCategory = (cat: Category) => {
    setNotice(null);
    const count = catTxCount.get(cat.id) ?? 0;
    if (count > 0) {
      setNotice(
        `Kategori "${cat.name}" masih digunakan oleh ${count} transaksi. Pindahkan atau hapus transaksinya terlebih dahulu.`
      );
      return;
    }
    setDeletingCat(cat);
  };

  const confirmDeleteCategory = async () => {
    if (!deletingCat) return;
    setSubmitting(true);
    try {
      await deleteCategory(deletingCat.id);
      setDeletingCat(null);
    } finally {
      setSubmitting(false);
    }
  };

  const incomeCategories = categories.filter((c) => c.type === 'income');
  const expenseCategories = categories.filter((c) => c.type === 'expense');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 self-start">
          <button
            type="button"
            onClick={() => {
              setActiveTab('wallets');
              setNotice(null);
            }}
            className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'wallets'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            Dompet ({wallets.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('categories');
              setNotice(null);
            }}
            className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'categories'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            Kategori ({categories.length})
          </button>
        </div>

        {activeTab === 'wallets' ? (
          <button
            type="button"
            onClick={openAddWallet}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Tambah Dompet
          </button>
        ) : (
          <button
            type="button"
            onClick={() => openAddCategory('expense')}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Tambah Kategori
          </button>
        )}
      </div>

      {notice && (
        <div
          role="status"
          className="flex items-start justify-between gap-3 p-4 rounded-lg border border-amber-200 dark:border-amber-900/70 bg-amber-50 dark:bg-amber-950/40 text-sm text-amber-800 dark:text-amber-300"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{notice}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Tutup pemberitahuan"
            className="p-0.5 rounded hover:bg-amber-100 dark:hover:bg-amber-900/50"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {activeTab === 'wallets' ? (
        <div className="space-y-6">
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 lg:p-6">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Total Saldo Seluruh Dompet Aktif
            </p>
            <p className="text-2xl lg:text-3xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-1">
              {formatIDR(totalBalance)}
            </p>
          </section>

          {wallets.length === 0 ? (
            <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-6 py-12 text-center">
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                Belum ada dompet yang dibuat
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-5">
                Tambahkan dompet tunai, rekening bank, atau e-wallet untuk mulai melacak saldo Anda.
              </p>
              <button
                type="button"
                onClick={openAddWallet}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg bg-emerald-800 hover:bg-emerald-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                Buat Dompet Pertama
              </button>
            </section>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {wallets.map((w) => {
                const currentBalance = walletBalances[w.id] ?? w.initialBalance;
                const txCount = walletTxCount.get(w.id) ?? 0;
                return (
                  <div
                    key={w.id}
                    className={`rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4 ${
                      w.archived ? 'opacity-65' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className="w-3 h-8 rounded-sm shrink-0"
                          style={{ backgroundColor: w.color }}
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {w.name}
                          </h3>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {WALLET_TYPE_LABELS[w.type]} · {txCount} transaksi
                            {w.archived ? ' · Diarsipkan' : ''}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditWallet(w)}
                          aria-label={`Ubah ${w.name}`}
                          className="p-1.5 rounded-md text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void toggleArchiveWallet(w.id, !w.archived)}
                          aria-label={w.archived ? `Pulihkan ${w.name}` : `Arsipkan ${w.name}`}
                          title={w.archived ? 'Pulihkan' : 'Arsipkan'}
                          className="p-1.5 rounded-md text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          {w.archived ? (
                            <ArchiveRestore className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : (
                            <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => requestDeleteWallet(w)}
                          aria-label={`Hapus ${w.name}`}
                          className="p-1.5 rounded-md text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-baseline justify-between gap-2">
                      <span className="text-xs text-slate-500 dark:text-slate-400">Saldo</span>
                      <span
                        className={`text-lg font-semibold font-mono tabular-nums ${
                          currentBalance < 0
                            ? 'text-red-700 dark:text-red-400'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {formatIDR(currentBalance)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {(
            [
              { title: 'Kategori Pengeluaran', type: 'expense' as const, items: expenseCategories },
              { title: 'Kategori Pendapatan', type: 'income' as const, items: incomeCategories },
            ]
          ).map((group) => (
            <section
              key={group.type}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
            >
              <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {group.title}
                </h2>
                <button
                  type="button"
                  onClick={() => openAddCategory(group.type)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-emerald-800 dark:text-emerald-400 hover:underline whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  Tambah
                </button>
              </div>
              {group.items.length === 0 ? (
                <p className="px-5 py-10 text-center text-xs text-slate-500 dark:text-slate-400">
                  Belum ada {group.title.toLowerCase()}.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {group.items.map((cat) => (
                    <li
                      key={cat.id}
                      className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-white shrink-0"
                          style={{ backgroundColor: cat.color }}
                        >
                          <CategoryIcon icon={cat.icon} className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                            {cat.name}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                            {catTxCount.get(cat.id) ?? 0} transaksi
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditCategory(cat)}
                          aria-label={`Ubah kategori ${cat.name}`}
                          className="p-1.5 rounded-md text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => requestDeleteCategory(cat)}
                          aria-label={`Hapus kategori ${cat.name}`}
                          className="p-1.5 rounded-md text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
      )}

      {/* Wallet Modal */}
      {walletModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="wallet-modal-title"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <div className="flex items-center justify-between mb-5">
              <h2
                id="wallet-modal-title"
                className="text-lg font-semibold text-slate-900 dark:text-slate-100"
              >
                {editingWallet ? 'Ubah Dompet' : 'Tambah Dompet Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setWalletModalOpen(false)}
                aria-label="Tutup"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {wError && (
              <div role="alert" className="mb-4 p-3 rounded-lg border border-red-200 dark:border-red-900/70 bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300">
                {wError}
              </div>
            )}

            <form onSubmit={(e) => void submitWallet(e)} className="space-y-4">
              <div>
                <label htmlFor="w-name" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Nama Dompet
                </label>
                <input
                  id="w-name"
                  type="text"
                  maxLength={VALIDATION_LIMITS.walletNameMax}
                  value={wName}
                  onChange={(e) => setWName(e.target.value)}
                  placeholder="Contoh: BCA Utama"
                  autoFocus
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div>
                <label htmlFor="w-type" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Jenis Akun
                </label>
                <select
                  id="w-type"
                  value={wType}
                  onChange={(e) => setWType(e.target.value as WalletType)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                >
                  {Object.entries(WALLET_TYPE_LABELS).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="w-balance" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Saldo Awal (Rupiah)
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-mono text-slate-500">
                    Rp
                  </span>
                  <input
                    id="w-balance"
                    type="text"
                    inputMode="numeric"
                    value={wInitialRaw}
                    onChange={(e) => setWInitialRaw(formatNumberInput(e.target.value))}
                    placeholder="0"
                    className="w-full pl-11 pr-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>

              <div>
                <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Warna Penanda
                </span>
                <div className="flex flex-wrap gap-2">
                  {COLOR_PALETTE.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setWColor(hex)}
                      aria-label={`Pilih warna ${hex}`}
                      className={`w-7 h-7 rounded-md transition-transform ${
                        wColor === hex ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-slate-100 dark:ring-offset-slate-900 scale-105' : ''
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setWalletModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-sm font-semibold rounded-lg bg-emerald-800 hover:bg-emerald-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white disabled:opacity-60"
                >
                  {submitting ? 'Menyimpan...' : 'Simpan Dompet'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Category Modal */}
      {catModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cat-modal-title"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <div className="flex items-center justify-between mb-5">
              <h2
                id="cat-modal-title"
                className="text-lg font-semibold text-slate-900 dark:text-slate-100"
              >
                {editingCat ? 'Ubah Kategori' : 'Tambah Kategori Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setCatModalOpen(false)}
                aria-label="Tutup"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {cError && (
              <div role="alert" className="mb-4 p-3 rounded-lg border border-red-200 dark:border-red-900/70 bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300">
                {cError}
              </div>
            )}

            <form onSubmit={(e) => void submitCategory(e)} className="space-y-4">
              {!editingCat && (
                <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
                  <button
                    type="button"
                    onClick={() => setCType('expense')}
                    className={`py-2 text-xs font-medium rounded-md transition-colors ${
                      cType === 'expense'
                        ? 'bg-white dark:bg-slate-900 text-red-700 dark:text-red-400 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Pengeluaran
                  </button>
                  <button
                    type="button"
                    onClick={() => setCType('income')}
                    className={`py-2 text-xs font-medium rounded-md transition-colors ${
                      cType === 'income'
                        ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Pendapatan
                  </button>
                </div>
              )}

              <div>
                <label htmlFor="c-name" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Nama Kategori
                </label>
                <input
                  id="c-name"
                  type="text"
                  maxLength={VALIDATION_LIMITS.categoryNameMax}
                  value={cName}
                  onChange={(e) => setCName(e.target.value)}
                  placeholder="Contoh: Langganan Digital"
                  autoFocus
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div>
                <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Ikon
                </span>
                <div className="grid grid-cols-5 sm:grid-cols-7 gap-2">
                  {CATEGORY_ICON_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setCIcon(opt.id)}
                      title={opt.label}
                      aria-label={opt.label}
                      className={`h-9 rounded-lg flex items-center justify-center border transition-colors ${
                        cIcon === opt.id
                          ? 'border-emerald-700 bg-emerald-50 text-emerald-800 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      <CategoryIcon icon={opt.id} className="w-4 h-4" />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Warna
                </span>
                <div className="flex flex-wrap gap-2">
                  {COLOR_PALETTE.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setCColor(hex)}
                      aria-label={`Pilih warna ${hex}`}
                      className={`w-7 h-7 rounded-md transition-transform ${
                        cColor === hex ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-slate-100 dark:ring-offset-slate-900 scale-105' : ''
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setCatModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-sm font-semibold rounded-lg bg-emerald-800 hover:bg-emerald-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white disabled:opacity-60"
                >
                  {submitting ? 'Menyimpan...' : 'Simpan Kategori'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deletingWallet)}
        title="Hapus Dompet"
        description={
          deletingWallet
            ? `Dompet "${deletingWallet.name}" akan dihapus permanen. Lanjutkan?`
            : ''
        }
        loading={submitting}
        onConfirm={() => void confirmDeleteWallet()}
        onCancel={() => setDeletingWallet(null)}
      />

      <ConfirmModal
        open={Boolean(deletingCat)}
        title="Hapus Kategori"
        description={
          deletingCat
            ? `Kategori "${deletingCat.name}" akan dihapus permanen. Lanjutkan?`
            : ''
        }
        loading={submitting}
        onConfirm={() => void confirmDeleteCategory()}
        onCancel={() => setDeletingCat(null)}
      />
    </div>
  );
}
