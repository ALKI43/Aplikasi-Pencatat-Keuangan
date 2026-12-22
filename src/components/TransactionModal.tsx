import React, { useEffect, useMemo, useState } from 'react';
import { X, ArrowDownLeft, ArrowUpRight, AlertCircle } from 'lucide-react';
import { useFinance } from '@/src/contexts/FinanceContext';
import {
  formatNumberInput,
  getCurrentDateKey,
  parseCurrencyInput,
} from '@/src/lib/format';
import { VALIDATION_LIMITS } from '@/src/lib/validation';
import type { TransactionRecord, TransactionType } from '@/src/types/finance';

interface TransactionModalProps {
  open: boolean;
  editingTransaction: TransactionRecord | null;
  defaultType?: TransactionType;
  defaultDate?: string;
  onClose: () => void;
  onOpenWallets?: () => void;
}

export function TransactionModal({
  open,
  editingTransaction,
  defaultType = 'expense',
  defaultDate,
  onClose,
  onOpenWallets,
}: TransactionModalProps) {
  const { wallets, categories, addTransaction, updateTransaction } = useFinance();

  const activeWallets = useMemo(
    () => wallets.filter((w) => !w.archived || w.id === editingTransaction?.walletId),
    [wallets, editingTransaction?.walletId]
  );

  const [type, setType] = useState<TransactionType>(defaultType);
  const [amountRaw, setAmountRaw] = useState('');
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [walletId, setWalletId] = useState('');
  const [date, setDate] = useState(defaultDate || getCurrentDateKey());
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filteredCategories = useMemo(
    () => categories.filter((c) => c.type === type),
    [categories, type]
  );

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingTransaction) {
      setType(editingTransaction.type);
      setAmountRaw(formatNumberInput(editingTransaction.amount));
      setTitle(editingTransaction.title);
      setCategoryId(editingTransaction.categoryId);
      setWalletId(editingTransaction.walletId);
      setDate(editingTransaction.date);
      setNote(editingTransaction.note);
    } else {
      setType(defaultType);
      setAmountRaw('');
      setTitle('');
      const initialCats = categories.filter((c) => c.type === defaultType);
      setCategoryId(initialCats[0]?.id ?? '');
      const initialWallets = wallets.filter((w) => !w.archived);
      setWalletId(initialWallets[0]?.id ?? '');
      setDate(defaultDate || getCurrentDateKey());
      setNote('');
    }
  }, [open, editingTransaction, defaultType, defaultDate, categories, wallets]);

  useEffect(() => {
    if (!open) return;
    if (!filteredCategories.some((c) => c.id === categoryId)) {
      setCategoryId(filteredCategories[0]?.id ?? '');
    }
  }, [filteredCategories, categoryId, open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, submitting, onClose]);

  if (!open) return null;

  const missingPrerequisites = activeWallets.length === 0 || filteredCategories.length === 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const amount = parseCurrencyInput(amountRaw);
    if (!amount || amount <= 0) {
      setError('Masukkan nominal lebih dari Rp0.');
      return;
    }
    if (!title.trim()) {
      setError('Keterangan transaksi wajib diisi.');
      return;
    }
    if (!categoryId) {
      setError('Pilih kategori terlebih dahulu.');
      return;
    }
    if (!walletId) {
      setError('Pilih dompet terlebih dahulu.');
      return;
    }
    if (!date) {
      setError('Tanggal transaksi wajib dipilih.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        type,
        amount,
        title: title.trim(),
        categoryId,
        walletId,
        date,
        note: note.trim(),
      };
      if (editingTransaction) {
        await updateTransaction(editingTransaction.id, payload);
      } else {
        await addTransaction(payload);
      }
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal menyimpan transaksi. Coba lagi.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-[1px] overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-modal-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 my-8">
        <div className="flex items-center justify-between mb-6">
          <h2
            id="tx-modal-title"
            className="text-lg font-semibold text-slate-900 dark:text-slate-100"
          >
            {editingTransaction ? 'Ubah Transaksi' : 'Catat Transaksi Baru'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Tutup"
            className="w-9 h-9 flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Type segmented control */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 mb-5">
          <button
            type="button"
            onClick={() => setType('expense')}
            className={`inline-flex items-center justify-center gap-2 py-2.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
              type === 'expense'
                ? 'bg-white dark:bg-slate-900 text-red-700 dark:text-red-400 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            Pengeluaran
          </button>
          <button
            type="button"
            onClick={() => setType('income')}
            className={`inline-flex items-center justify-center gap-2 py-2.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
              type === 'income'
                ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <ArrowDownLeft className="w-4 h-4" aria-hidden="true" />
            Pendapatan
          </button>
        </div>

        {missingPrerequisites && (
          <div className="mb-5 p-4 rounded-lg border border-amber-200 dark:border-amber-900/70 bg-amber-50 dark:bg-amber-950/40 text-sm text-amber-800 dark:text-amber-300">
            <p className="font-medium mb-1">Dompet atau kategori belum tersedia</p>
            <p className="text-xs leading-relaxed">
              Buat minimal satu dompet aktif dan satu kategori {type === 'income' ? 'pendapatan' : 'pengeluaran'} sebelum mencatat transaksi.
            </p>
            {onOpenWallets && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenWallets();
                }}
                className="mt-2 text-xs font-semibold underline hover:no-underline"
              >
                Buka Dompet & Kategori
              </button>
            )}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mb-5 flex items-center gap-2.5 p-3.5 rounded-lg border border-red-200 dark:border-red-900/70 bg-red-50 dark:bg-red-950/40 text-sm text-red-700 dark:text-red-300"
          >
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div>
            <label
              htmlFor="tx-amount"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Nominal (Rupiah)
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-mono font-medium text-slate-500 dark:text-slate-400">
                Rp
              </span>
              <input
                id="tx-amount"
                type="text"
                inputMode="numeric"
                value={amountRaw}
                onChange={(e) => setAmountRaw(formatNumberInput(e.target.value))}
                placeholder="0"
                autoFocus
                className="w-full pl-11 pr-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-mono text-lg font-medium tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="tx-title"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Keterangan
            </label>
            <input
              id="tx-title"
              type="text"
              maxLength={VALIDATION_LIMITS.transactionTitleMax}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={type === 'income' ? 'Contoh: Gaji bulan Desember' : 'Contoh: Makan siang warteg'}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="tx-category"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Kategori
              </label>
              <select
                id="tx-category"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                disabled={filteredCategories.length === 0}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 disabled:opacity-50"
              >
                {filteredCategories.length === 0 ? (
                  <option value="">Belum ada kategori</option>
                ) : (
                  filteredCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label
                htmlFor="tx-wallet"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Dompet
              </label>
              <select
                id="tx-wallet"
                value={walletId}
                onChange={(e) => setWalletId(e.target.value)}
                disabled={activeWallets.length === 0}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 disabled:opacity-50"
              >
                {activeWallets.length === 0 ? (
                  <option value="">Belum ada dompet</option>
                ) : (
                  activeWallets.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="tx-date"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Tanggal
            </label>
            <input
              id="tx-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
            />
          </div>

          <div>
            <label
              htmlFor="tx-note"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Catatan <span className="text-slate-400 font-normal">(opsional)</span>
            </label>
            <textarea
              id="tx-note"
              rows={2}
              maxLength={VALIDATION_LIMITS.transactionNoteMax}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Detail tambahan jika diperlukan"
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2.5 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting || missingPrerequisites}
              className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-emerald-800 hover:bg-emerald-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white transition-colors disabled:opacity-60 disabled:cursor-not-allowed whitespace-nowrap"
            >
              {submitting
                ? 'Menyimpan...'
                : editingTransaction
                  ? 'Simpan Perubahan'
                  : 'Simpan Transaksi'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
