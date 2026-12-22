import { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Download,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { MonthSwitcher } from '@/src/components/MonthSwitcher';
import { useFinance } from '@/src/contexts/FinanceContext';
import {
  exportTransactionsToCsv,
  formatDateLabel,
  formatIDR,
} from '@/src/lib/format';
import type { TransactionRecord } from '@/src/types/finance';

interface TransactionsViewProps {
  selectedMonth: string;
  onChangeMonth: (monthKey: string) => void;
  onOpenNewTransaction: () => void;
  onEditTransaction: (tx: TransactionRecord) => void;
  onRequestDeleteTransaction: (tx: TransactionRecord) => void;
}

type TypeFilter = 'all' | 'income' | 'expense';

export function TransactionsView({
  selectedMonth,
  onChangeMonth,
  onOpenNewTransaction,
  onEditTransaction,
  onRequestDeleteTransaction,
}: TransactionsViewProps) {
  const { transactions, categories, wallets, loading } = useFinance();

  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [walletFilter, setWalletFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (tx.monthKey !== selectedMonth) return false;
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (categoryFilter !== 'all' && tx.categoryId !== categoryFilter) return false;
      if (walletFilter !== 'all' && tx.walletId !== walletFilter) return false;
      if (q) {
        const hay = `${tx.title} ${tx.categoryName} ${tx.walletName} ${tx.note}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [transactions, selectedMonth, typeFilter, categoryFilter, walletFilter, searchQuery]);

  const { totalIncome, totalExpense } = useMemo(() => {
    let inc = 0;
    let exp = 0;
    for (const tx of filtered) {
      if (tx.type === 'income') inc += tx.amount;
      else exp += tx.amount;
    }
    return { totalIncome: inc, totalExpense: exp };
  }, [filtered]);

  const handleExport = () => {
    exportTransactionsToCsv(filtered, `hustle-lab-transaksi-${selectedMonth}.csv`);
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <MonthSwitcher monthKey={selectedMonth} onChange={onChangeMonth} />
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800">
            {(
              [
                { id: 'all', label: 'Semua' },
                { id: 'income', label: 'Pendapatan' },
                { id: 'expense', label: 'Pengeluaran' },
              ] as Array<{ id: TypeFilter; label: string }>
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTypeFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  typeFilter === tab.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={handleExport}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Ekspor CSV
          </button>
        </div>
      </div>

      {/* Filters row */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
        <div className="sm:col-span-6 relative">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari keterangan, kategori, dompet, atau catatan..."
            aria-label="Cari transaksi"
            className="w-full pl-10 pr-4 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
          />
        </div>
        <div className="sm:col-span-3">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter kategori"
            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
          >
            <option value="all">Semua Kategori</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.type === 'income' ? 'Masuk' : 'Keluar'})
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-3">
          <select
            value={walletFilter}
            onChange={(e) => setWalletFilter(e.target.value)}
            aria-label="Filter dompet"
            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
          >
            <option value="all">Semua Dompet</option>
            {wallets.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Filtered summary bar */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800">
        <div className="px-5 py-4 flex items-center justify-between sm:block">
          <p className="text-xs text-slate-500 dark:text-slate-400">Total Pendapatan</p>
          <p className="text-base font-semibold font-mono tabular-nums text-emerald-700 dark:text-emerald-400 sm:mt-1">
            {formatIDR(totalIncome)}
          </p>
        </div>
        <div className="px-5 py-4 flex items-center justify-between sm:block">
          <p className="text-xs text-slate-500 dark:text-slate-400">Total Pengeluaran</p>
          <p className="text-base font-semibold font-mono tabular-nums text-red-700 dark:text-red-400 sm:mt-1">
            {formatIDR(totalExpense)}
          </p>
        </div>
        <div className="px-5 py-4 flex items-center justify-between sm:block">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Selisih ({filtered.length} transaksi)
          </p>
          <p
            className={`text-base font-semibold font-mono tabular-nums sm:mt-1 ${
              totalIncome - totalExpense >= 0
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-red-700 dark:text-red-400'
            }`}
          >
            {formatIDR(totalIncome - totalExpense, true)}
          </p>
        </div>
      </div>

      {/* Table */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3 animate-pulse">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="h-11 rounded bg-slate-100 dark:bg-slate-800/70" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
              Tidak ada transaksi yang cocok
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-5">
              Coba ubah kata kunci pencarian, filter bulan, atau tambahkan catatan baru.
            </p>
            <button
              type="button"
              onClick={onOpenNewTransaction}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg bg-emerald-800 hover:bg-emerald-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white transition-colors"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Catat Transaksi
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 pl-5 lg:pl-6 pr-3">Tanggal</th>
                  <th className="py-3 px-3">Keterangan</th>
                  <th className="py-3 px-3 hidden md:table-cell">Kategori</th>
                  <th className="py-3 px-3 hidden sm:table-cell">Dompet</th>
                  <th className="py-3 px-3 text-right">Nominal</th>
                  <th className="py-3 pl-2 pr-5 lg:pr-6 text-right w-20">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
                {filtered.map((tx) => {
                  const isIncome = tx.type === 'income';
                  return (
                    <tr
                      key={tx.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 pl-5 lg:pl-6 pr-3 text-xs text-slate-600 dark:text-slate-400 tabular-nums whitespace-nowrap">
                        {formatDateLabel(tx.date)}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {tx.title}
                        </div>
                        {tx.note && (
                          <div className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-xs mt-0.5">
                            {tx.note}
                          </div>
                        )}
                        <div className="text-xs text-slate-500 dark:text-slate-400 md:hidden mt-0.5">
                          {tx.categoryName}
                          <span className="sm:hidden"> · {tx.walletName}</span>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-xs text-slate-600 dark:text-slate-400 hidden md:table-cell whitespace-nowrap">
                        {tx.categoryName}
                      </td>
                      <td className="py-3 px-3 text-xs text-slate-600 dark:text-slate-400 hidden sm:table-cell whitespace-nowrap">
                        {tx.walletName}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-medium tabular-nums whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 ${
                            isIncome
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-red-700 dark:text-red-400'
                          }`}
                        >
                          {isIncome ? (
                            <ArrowDownLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          ) : (
                            <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          )}
                          {formatIDR(isIncome ? tx.amount : -tx.amount, true)}
                        </span>
                      </td>
                      <td className="py-3 pl-2 pr-5 lg:pr-6 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEditTransaction(tx)}
                            aria-label={`Ubah ${tx.title}`}
                            className="p-1.5 rounded-md text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onRequestDeleteTransaction(tx)}
                            aria-label={`Hapus ${tx.title}`}
                            className="p-1.5 rounded-md text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
