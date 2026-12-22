import React, { useMemo, useState } from 'react';
import { AlertCircle, Pencil, Plus, Trash2, X } from 'lucide-react';
import { CategoryIcon } from '@/src/components/CategoryIcon';
import { ConfirmModal } from '@/src/components/ConfirmModal';
import { MonthSwitcher } from '@/src/components/MonthSwitcher';
import { useFinance } from '@/src/contexts/FinanceContext';
import {
  formatIDR,
  formatMonthLabel,
  formatNumberInput,
  parseCurrencyInput,
} from '@/src/lib/format';
import type { Budget } from '@/src/types/finance';

interface BudgetsViewProps {
  selectedMonth: string;
  onChangeMonth: (monthKey: string) => void;
}

export function BudgetsView({ selectedMonth, onChangeMonth }: BudgetsViewProps) {
  const { budgets, categories, transactions, saveBudget, deleteBudget } = useFinance();

  const expenseCategories = useMemo(
    () => categories.filter((c) => c.type === 'expense'),
    [categories]
  );

  const monthBudgets = useMemo(
    () => budgets.filter((b) => b.monthKey === selectedMonth),
    [budgets, selectedMonth]
  );

  const spentByCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const tx of transactions) {
      if (tx.monthKey !== selectedMonth || tx.type !== 'expense') continue;
      map.set(tx.categoryId, (map.get(tx.categoryId) ?? 0) + tx.amount);
    }
    return map;
  }, [transactions, selectedMonth]);

  const totalLimit = useMemo(
    () => monthBudgets.reduce((sum, b) => sum + b.limitAmount, 0),
    [monthBudgets]
  );

  const totalBudgetedSpent = useMemo(
    () => monthBudgets.reduce((sum, b) => sum + (spentByCategory.get(b.categoryId) ?? 0), 0),
    [monthBudgets, spentByCategory]
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);
  const [categoryId, setCategoryId] = useState('');
  const [limitRaw, setLimitRaw] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [deletingBudget, setDeletingBudget] = useState<Budget | null>(null);

  const openAdd = () => {
    setEditingBudget(null);
    const unbudgeted = expenseCategories.find(
      (c) => !monthBudgets.some((b) => b.categoryId === c.id)
    );
    setCategoryId(unbudgeted?.id ?? expenseCategories[0]?.id ?? '');
    setLimitRaw('');
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (budget: Budget) => {
    setEditingBudget(budget);
    setCategoryId(budget.categoryId);
    setLimitRaw(formatNumberInput(budget.limitAmount));
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const limitAmount = parseCurrencyInput(limitRaw);
    if (!categoryId) {
      setFormError('Pilih kategori pengeluaran terlebih dahulu.');
      return;
    }
    if (!limitAmount || limitAmount <= 0) {
      setFormError('Masukkan batas anggaran lebih dari Rp0.');
      return;
    }
    setSubmitting(true);
    try {
      await saveBudget({ categoryId, monthKey: selectedMonth, limitAmount });
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan anggaran.');
    } finally {
      setSubmitting(false);
    }
  };

  const confirmDelete = async () => {
    if (!deletingBudget) return;
    setSubmitting(true);
    try {
      await deleteBudget(deletingBudget.id);
      setDeletingBudget(null);
    } finally {
      setSubmitting(false);
    }
  };

  const overallPct = totalLimit > 0 ? Math.min(Math.round((totalBudgetedSpent / totalLimit) * 100), 100) : 0;
  const overallOver = totalBudgetedSpent > totalLimit && totalLimit > 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <MonthSwitcher monthKey={selectedMonth} onChange={onChangeMonth} />
        <button
          type="button"
          onClick={openAdd}
          disabled={expenseCategories.length === 0}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors disabled:opacity-50 whitespace-nowrap"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          Atur Anggaran
        </button>
      </div>

      {/* Overall Summary */}
      {monthBudgets.length > 0 && (
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 lg:p-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-4">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Total Pemakaian Anggaran · <span className="capitalize">{formatMonthLabel(selectedMonth)}</span>
              </p>
              <p className="text-2xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-1">
                {formatIDR(totalBudgetedSpent)}{' '}
                <span className="text-sm font-normal text-slate-500 dark:text-slate-400">
                  dari {formatIDR(totalLimit)}
                </span>
              </p>
            </div>
            <p
              className={`text-sm font-medium tabular-nums ${
                overallOver
                  ? 'text-red-700 dark:text-red-400'
                  : 'text-emerald-700 dark:text-emerald-400'
              }`}
            >
              {overallOver
                ? `Melebihi ${formatIDR(totalBudgetedSpent - totalLimit)}`
                : `Sisa ${formatIDR(totalLimit - totalBudgetedSpent)}`}
            </p>
          </div>
          <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-transform duration-300 origin-left ${
                overallOver
                  ? 'bg-red-600 dark:bg-red-500'
                  : overallPct >= 80
                    ? 'bg-amber-500'
                    : 'bg-emerald-700 dark:bg-emerald-500'
              }`}
              style={{ transform: `scaleX(${Math.min(totalBudgetedSpent / Math.max(totalLimit, 1), 1)})` }}
            />
          </div>
        </section>
      )}

      {/* Budget list */}
      {monthBudgets.length === 0 ? (
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-6 py-14 text-center">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Belum ada anggaran untuk bulan ini
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5 max-w-md mx-auto mb-6">
            Tetapkan batas pengeluaran bulanan per kategori seperti Makanan, Transportasi, atau Hiburan agar belanja lebih terkendali.
          </p>
          <button
            type="button"
            onClick={openAdd}
            disabled={expenseCategories.length === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold rounded-lg bg-emerald-800 hover:bg-emerald-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white transition-colors disabled:opacity-50"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Buat Anggaran Pertama
          </button>
        </section>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {monthBudgets.map((budget) => {
            const cat = categories.find((c) => c.id === budget.categoryId);
            const spent = spentByCategory.get(budget.categoryId) ?? 0;
            const ratio = spent / Math.max(budget.limitAmount, 1);
            const pct = Math.round(ratio * 100);
            const isOver = spent > budget.limitAmount;
            const isWarning = !isOver && ratio >= 0.8;
            const statusLabel = isOver
              ? 'Melebihi Batas'
              : isWarning
                ? 'Hampir Penuh'
                : 'Aman';
            const statusColor = isOver
              ? 'text-red-700 dark:text-red-400'
              : isWarning
                ? 'text-amber-700 dark:text-amber-400'
                : 'text-emerald-700 dark:text-emerald-400';
            const barColor = isOver
              ? 'bg-red-600 dark:bg-red-500'
              : isWarning
                ? 'bg-amber-500'
                : 'bg-emerald-700 dark:bg-emerald-500';

            return (
              <div
                key={budget.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"
              >
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-9 h-9 rounded-lg flex items-center justify-center text-white shrink-0"
                      style={{ backgroundColor: cat?.color ?? '#0f766e' }}
                    >
                      <CategoryIcon icon={cat?.icon ?? 'tag'} className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {budget.categoryName}
                      </h3>
                      <p className={`text-xs font-medium mt-0.5 tabular-nums ${statusColor}`}>
                        {statusLabel} · {pct}%
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEdit(budget)}
                      aria-label={`Ubah anggaran ${budget.categoryName}`}
                      className="p-1.5 rounded-md text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingBudget(budget)}
                      aria-label={`Hapus anggaran ${budget.categoryName}`}
                      className="p-1.5 rounded-md text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden mb-3">
                  <div
                    className={`h-full rounded-full transition-transform duration-300 origin-left ${barColor}`}
                    style={{ transform: `scaleX(${Math.min(ratio, 1)})` }}
                  />
                </div>

                <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                  <span className="text-slate-700 dark:text-slate-300">
                    Terpakai {formatIDR(spent)}
                  </span>
                  <span className="text-slate-500 dark:text-slate-400">
                    Batas {formatIDR(budget.limitAmount)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Add / Edit Budget */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="budget-modal-title"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <div className="flex items-center justify-between mb-5">
              <h2
                id="budget-modal-title"
                className="text-lg font-semibold text-slate-900 dark:text-slate-100"
              >
                {editingBudget ? 'Ubah Batas Anggaran' : 'Atur Anggaran Bulanan'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Tutup"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {formError && (
              <div
                role="alert"
                className="mb-4 flex items-center gap-2 p-3 rounded-lg border border-red-200 dark:border-red-900/70 bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300"
              >
                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
              <div>
                <label
                  htmlFor="budget-category"
                  className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Kategori Pengeluaran
                </label>
                <select
                  id="budget-category"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  disabled={Boolean(editingBudget)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600 disabled:opacity-60"
                >
                  {expenseCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="budget-limit"
                  className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Batas Maksimal ({formatMonthLabel(selectedMonth)})
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-mono font-medium text-slate-500">
                    Rp
                  </span>
                  <input
                    id="budget-limit"
                    type="text"
                    inputMode="numeric"
                    value={limitRaw}
                    onChange={(e) => setLimitRaw(formatNumberInput(e.target.value))}
                    placeholder="0"
                    autoFocus
                    className="w-full pl-11 pr-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-mono text-base tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-sm font-semibold rounded-lg bg-emerald-800 hover:bg-emerald-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white disabled:opacity-60"
                >
                  {submitting ? 'Menyimpan...' : 'Simpan Anggaran'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deletingBudget)}
        title="Hapus Anggaran"
        description={
          deletingBudget
            ? `Hapus batas anggaran untuk kategori "${deletingBudget.categoryName}" pada bulan ${formatMonthLabel(selectedMonth)}?`
            : ''
        }
        loading={submitting}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeletingBudget(null)}
      />
    </div>
  );
}
