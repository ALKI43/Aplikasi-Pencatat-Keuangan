import { useMemo } from 'react';
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { MonthSwitcher } from '@/src/components/MonthSwitcher';
import { SetupBanner } from '@/src/components/SetupBanner';
import { useAuth } from '@/src/contexts/AuthContext';
import { useFinance } from '@/src/contexts/FinanceContext';
import {
  formatCompactIDR,
  formatDateLabel,
  formatIDR,
  formatShortMonthLabel,
  getRecentMonthKeys,
  shiftMonthKey,
} from '@/src/lib/format';
import type { TransactionRecord, TransactionType } from '@/src/types/finance';

interface OverviewViewProps {
  selectedMonth: string;
  onChangeMonth: (monthKey: string) => void;
  onOpenNewTransaction: (type?: TransactionType) => void;
  onEditTransaction: (tx: TransactionRecord) => void;
  onRequestDeleteTransaction: (tx: TransactionRecord) => void;
  onViewAllTransactions: () => void;
  onOpenWallets: () => void;
}

export function OverviewView({
  selectedMonth,
  onChangeMonth,
  onOpenNewTransaction,
  onEditTransaction,
  onRequestDeleteTransaction,
  onViewAllTransactions,
  onOpenWallets,
}: OverviewViewProps) {
  const { theme } = useAuth();
  const { wallets, categories, transactions, totalBalance, loading } = useFinance();

  const isDark = theme === 'dark';
  const gridColor = isDark ? '#1e293b' : '#e2e8f0';
  const tickColor = isDark ? '#94a3b8' : '#64748b';

  const {
    monthIncome,
    monthExpense,
    monthNet,
    savingRate,
    incomeDeltaPct,
    expenseDeltaPct,
    recentTransactions,
    expenseByCategory,
    sixMonthTrend,
  } = useMemo(() => {
    const prevMonth = shiftMonthKey(selectedMonth, -1);

    let inc = 0;
    let exp = 0;
    let prevInc = 0;
    let prevExp = 0;
    const catTotals = new Map<string, { name: string; value: number; color: string }>();
    const categoryMap = new Map(categories.map((c) => [c.id, c]));

    const monthTxs: TransactionRecord[] = [];
    const trendBuckets = new Map<string, { income: number; expense: number }>();
    const monthKeys = getRecentMonthKeys(selectedMonth, 6);
    for (const k of monthKeys) {
      trendBuckets.set(k, { income: 0, expense: 0 });
    }

    for (const tx of transactions) {
      if (tx.monthKey === selectedMonth) {
        monthTxs.push(tx);
        if (tx.type === 'income') {
          inc += tx.amount;
        } else {
          exp += tx.amount;
          const cat = categoryMap.get(tx.categoryId);
          const color = cat?.color ?? '#64748b';
          const prev = catTotals.get(tx.categoryId);
          if (prev) {
            prev.value += tx.amount;
          } else {
            catTotals.set(tx.categoryId, {
              name: tx.categoryName,
              value: tx.amount,
              color,
            });
          }
        }
      } else if (tx.monthKey === prevMonth) {
        if (tx.type === 'income') prevInc += tx.amount;
        else prevExp += tx.amount;
      }

      const bucket = trendBuckets.get(tx.monthKey);
      if (bucket) {
        if (tx.type === 'income') bucket.income += tx.amount;
        else bucket.expense += tx.amount;
      }
    }

    const net = inc - exp;
    const rate = inc > 0 ? Math.round((net / inc) * 100) : null;
    const incDelta = prevInc > 0 ? Math.round(((inc - prevInc) / prevInc) * 100) : null;
    const expDelta = prevExp > 0 ? Math.round(((exp - prevExp) / prevExp) * 100) : null;

    const catBreakdown = Array.from(catTotals.values()).sort((a, b) => b.value - a.value);
    const trendData = monthKeys.map((k) => {
      const b = trendBuckets.get(k) ?? { income: 0, expense: 0 };
      return {
        monthKey: k,
        label: formatShortMonthLabel(k),
        pendapatan: b.income,
        pengeluaran: b.expense,
      };
    });

    return {
      monthIncome: inc,
      monthExpense: exp,
      monthNet: net,
      savingRate: rate,
      incomeDeltaPct: incDelta,
      expenseDeltaPct: expDelta,
      recentTransactions: monthTxs.slice(0, 7),
      expenseByCategory: catBreakdown,
      sixMonthTrend: trendData,
    };
  }, [transactions, categories, selectedMonth]);

  const activeWalletCount = wallets.filter((w) => !w.archived).length;

  return (
    <div className="space-y-6">
      <SetupBanner onManageManual={onOpenWallets} />

      {/* Workspace toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <MonthSwitcher monthKey={selectedMonth} onChange={onChangeMonth} />
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenNewTransaction('income')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-emerald-800 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 transition-colors whitespace-nowrap"
          >
            <ArrowDownLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Pemasukan
          </button>
          <button
            type="button"
            onClick={() => onOpenNewTransaction('expense')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors whitespace-nowrap"
          >
            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            Pengeluaran
          </button>
        </div>
      </div>

      {/* 4-column KPI strip with hairline dividers */}
      <section
        aria-label="Ringkasan metrik keuangan"
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
      >
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="p-5 lg:p-6 space-y-3 animate-pulse">
                <div className="h-3.5 w-24 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-7 w-36 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-3 w-28 rounded bg-slate-100 dark:bg-slate-800/70" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800">
            <div className="p-5 lg:p-6">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                Total Saldo Aktif
              </p>
              <p className="text-xl lg:text-2xl font-semibold font-mono tabular-nums tracking-tight text-slate-900 dark:text-slate-100">
                {formatIDR(totalBalance)}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
                {activeWalletCount} dompet aktif
              </p>
            </div>

            <div className="p-5 lg:p-6">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                Pendapatan Bulan Ini
              </p>
              <p className="text-xl lg:text-2xl font-semibold font-mono tabular-nums tracking-tight text-emerald-700 dark:text-emerald-400">
                {formatIDR(monthIncome)}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 tabular-nums">
                {incomeDeltaPct === null
                  ? 'Belum ada pembanding bulan lalu'
                  : `${incomeDeltaPct >= 0 ? 'Naik' : 'Turun'} ${Math.abs(incomeDeltaPct)}% dari bulan lalu`}
              </p>
            </div>

            <div className="p-5 lg:p-6">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                Pengeluaran Bulan Ini
              </p>
              <p className="text-xl lg:text-2xl font-semibold font-mono tabular-nums tracking-tight text-red-700 dark:text-red-400">
                {formatIDR(monthExpense)}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 tabular-nums">
                {expenseDeltaPct === null
                  ? 'Belum ada pembanding bulan lalu'
                  : `${expenseDeltaPct >= 0 ? 'Naik' : 'Turun'} ${Math.abs(expenseDeltaPct)}% dari bulan lalu`}
              </p>
            </div>

            <div className="p-5 lg:p-6">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                Arus Kas Bersih
              </p>
              <p
                className={`text-xl lg:text-2xl font-semibold font-mono tabular-nums tracking-tight ${
                  monthNet > 0
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : monthNet < 0
                      ? 'text-red-700 dark:text-red-400'
                      : 'text-slate-900 dark:text-slate-100'
                }`}
              >
                {formatIDR(monthNet, true)}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 tabular-nums">
                {monthNet > 0
                  ? 'Surplus'
                  : monthNet < 0
                    ? 'Defisit'
                    : 'Imbang'}
                {savingRate !== null ? ` · Rasio simpan ${savingRate}%` : ''}
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* 6-month Cashflow Bar Chart */}
        <section className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 lg:p-6 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Tren Arus Kas 6 Bulan
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Perbandingan pendapatan dan pengeluaran per bulan
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-700 dark:bg-emerald-500" aria-hidden="true" />
                Pendapatan
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-red-600 dark:bg-red-500" aria-hidden="true" />
                Pengeluaran
              </span>
            </div>
          </div>

          <div className="h-64 w-full mt-auto">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sixMonthTrend} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: tickColor, fontSize: 12 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: tickColor, fontSize: 11 }}
                  tickFormatter={(v: number) => formatCompactIDR(v).replace('Rp', '')}
                  width={56}
                />
                <Tooltip
                  cursor={{ fill: isDark ? 'rgba(30,41,59,0.5)' : 'rgba(241,245,249,0.8)' }}
                  contentStyle={{
                    backgroundColor: isDark ? '#0f172a' : '#ffffff',
                    borderColor: isDark ? '#334155' : '#e2e8f0',
                    borderRadius: '0.5rem',
                    fontSize: '12px',
                    color: isDark ? '#f1f5f9' : '#0f172a',
                  }}
                  formatter={(value: unknown, name: unknown) => [
                    formatIDR(Number(value ?? 0)),
                    name === 'pendapatan' ? 'Pendapatan' : 'Pengeluaran',
                  ]}
                />
                <Bar
                  dataKey="pendapatan"
                  fill={isDark ? '#10b981' : '#047857'}
                  radius={[4, 4, 0, 0]}
                  maxBarSize={28}
                />
                <Bar
                  dataKey="pengeluaran"
                  fill={isDark ? '#ef4444' : '#dc2626'}
                  radius={[4, 4, 0, 0]}
                  maxBarSize={28}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Expense Breakdown Donut */}
        <section className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 lg:p-6 flex flex-col">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Komposisi Pengeluaran
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Rincian kategori pengeluaran bulan terpilih
            </p>
          </div>

          {expenseByCategory.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-10 text-center">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Belum ada pengeluaran bulan ini
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-4">
                Catat pengeluaran pertama Anda untuk melihat grafik kategori.
              </p>
              <button
                type="button"
                onClick={() => onOpenNewTransaction('expense')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                Catat Pengeluaran
              </button>
            </div>
          ) : (
            <div className="flex flex-col flex-1 justify-between gap-4">
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={expenseByCategory}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={74}
                      paddingAngle={2}
                      stroke="none"
                    >
                      {expenseByCategory.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: isDark ? '#0f172a' : '#ffffff',
                        borderColor: isDark ? '#334155' : '#e2e8f0',
                        borderRadius: '0.5rem',
                        fontSize: '12px',
                        color: isDark ? '#f1f5f9' : '#0f172a',
                      }}
                      formatter={(value: unknown) => [formatIDR(Number(value ?? 0)), 'Nominal']}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="space-y-2.5 max-h-40 overflow-y-auto pr-1">
                {expenseByCategory.map((item) => {
                  const pct = monthExpense > 0 ? Math.round((item.value / monthExpense) * 100) : 0;
                  return (
                    <div
                      key={item.name}
                      className="flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-sm shrink-0"
                          style={{ backgroundColor: item.color }}
                          aria-hidden="true"
                        />
                        <span className="text-slate-700 dark:text-slate-300 truncate">
                          {item.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0 font-mono tabular-nums">
                        <span className="text-slate-500 dark:text-slate-400">{pct}%</span>
                        <span className="text-slate-900 dark:text-slate-100 font-medium">
                          {formatIDR(item.value)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Recent transactions ledger */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-5 lg:px-6 py-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Transaksi Terbaru
          </h2>
          <button
            type="button"
            onClick={onViewAllTransactions}
            className="inline-flex items-center gap-1 text-xs font-medium text-emerald-800 dark:text-emerald-400 hover:underline whitespace-nowrap"
          >
            Lihat Semua
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        {loading ? (
          <div className="p-6 space-y-3 animate-pulse">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-10 rounded bg-slate-100 dark:bg-slate-800/70" />
            ))}
          </div>
        ) : recentTransactions.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
              Belum ada transaksi pada bulan ini
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-5">
              Mulai catat pendapatan atau pengeluaran harian Anda agar ringkasan terisi otomatis.
            </p>
            <button
              type="button"
              onClick={() => onOpenNewTransaction('expense')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg bg-emerald-800 hover:bg-emerald-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white transition-colors"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Catat Transaksi Pertama
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 pl-5 lg:pl-6 pr-3">Keterangan</th>
                  <th className="py-3 px-3 hidden sm:table-cell">Kategori · Dompet</th>
                  <th className="py-3 px-3 hidden md:table-cell">Tanggal</th>
                  <th className="py-3 px-3 text-right">Nominal</th>
                  <th className="py-3 pl-2 pr-5 lg:pr-6 text-right w-20">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
                {recentTransactions.map((tx) => {
                  const isIncome = tx.type === 'income';
                  return (
                    <tr
                      key={tx.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 pl-5 lg:pl-6 pr-3">
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {tx.title}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 sm:hidden mt-0.5">
                          {tx.categoryName} · {tx.walletName} · {formatDateLabel(tx.date)}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-xs text-slate-600 dark:text-slate-400 hidden sm:table-cell">
                        <span>{tx.categoryName}</span>
                        <span className="mx-1.5 text-slate-300 dark:text-slate-600" aria-hidden="true">
                          ·
                        </span>
                        <span>{tx.walletName}</span>
                      </td>
                      <td className="py-3 px-3 text-xs text-slate-600 dark:text-slate-400 tabular-nums whitespace-nowrap hidden md:table-cell">
                        {formatDateLabel(tx.date)}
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
