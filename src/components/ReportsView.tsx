import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { MonthSwitcher } from '@/src/components/MonthSwitcher';
import { useAuth } from '@/src/contexts/AuthContext';
import { useFinance } from '@/src/contexts/FinanceContext';
import {
  exportTransactionsToCsv,
  formatCompactIDR,
  formatIDR,
  formatMonthLabel,
  formatShortMonthLabel,
  getRecentMonthKeys,
} from '@/src/lib/format';

interface ReportsViewProps {
  selectedMonth: string;
  onChangeMonth: (monthKey: string) => void;
}

export function ReportsView({ selectedMonth, onChangeMonth }: ReportsViewProps) {
  const { theme } = useAuth();
  const { transactions, categories } = useFinance();
  const [rangeMonths, setRangeMonths] = useState<6 | 12>(6);

  const isDark = theme === 'dark';
  const gridColor = isDark ? '#1e293b' : '#e2e8f0';
  const tickColor = isDark ? '#94a3b8' : '#64748b';

  const {
    monthlyRows,
    periodIncome,
    periodExpense,
    periodNet,
    avgMonthlyExpense,
    topCategories,
    filteredTransactions,
  } = useMemo(() => {
    const keys = getRecentMonthKeys(selectedMonth, rangeMonths);
    const keySet = new Set(keys);
    const buckets = new Map<string, { income: number; expense: number }>();
    for (const k of keys) {
      buckets.set(k, { income: 0, expense: 0 });
    }

    const catMap = new Map(categories.map((c) => [c.id, c]));
    const catTotals = new Map<string, { name: string; value: number; color: string }>();
    const periodTxs = transactions.filter((tx) => keySet.has(tx.monthKey));

    let inc = 0;
    let exp = 0;
    for (const tx of periodTxs) {
      const b = buckets.get(tx.monthKey);
      if (!b) continue;
      if (tx.type === 'income') {
        b.income += tx.amount;
        inc += tx.amount;
      } else {
        b.expense += tx.amount;
        exp += tx.amount;
        const existing = catTotals.get(tx.categoryId);
        if (existing) {
          existing.value += tx.amount;
        } else {
          catTotals.set(tx.categoryId, {
            name: tx.categoryName,
            value: tx.amount,
            color: catMap.get(tx.categoryId)?.color ?? '#64748b',
          });
        }
      }
    }

    let runningNet = 0;
    const rows = keys.map((k) => {
      const b = buckets.get(k) ?? { income: 0, expense: 0 };
      const net = b.income - b.expense;
      runningNet += net;
      const savingPct = b.income > 0 ? Math.round((net / b.income) * 100) : null;
      return {
        monthKey: k,
        label: formatShortMonthLabel(k),
        fullLabel: formatMonthLabel(k),
        income: b.income,
        expense: b.expense,
        net,
        cumulativeNet: runningNet,
        savingPct,
      };
    });

    const activeExpenseMonths = rows.filter((r) => r.expense > 0).length;
    const avgExp = activeExpenseMonths > 0 ? exp / activeExpenseMonths : 0;

    return {
      monthlyRows: rows,
      periodIncome: inc,
      periodExpense: exp,
      periodNet: inc - exp,
      avgMonthlyExpense: avgExp,
      topCategories: Array.from(catTotals.values())
        .sort((a, b) => b.value - a.value)
        .slice(0, 6),
      filteredTransactions: periodTxs,
    };
  }, [transactions, categories, selectedMonth, rangeMonths]);

  const handleExportPeriod = () => {
    exportTransactionsToCsv(
      filteredTransactions,
      `hustle-lab-laporan-${rangeMonths}bulan-sampai-${selectedMonth}.csv`
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <MonthSwitcher monthKey={selectedMonth} onChange={onChangeMonth} />
        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setRangeMonths(6)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                rangeMonths === 6
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              6 Bulan
            </button>
            <button
              type="button"
              onClick={() => setRangeMonths(12)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                rangeMonths === 12
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              12 Bulan
            </button>
          </div>

          <button
            type="button"
            onClick={handleExportPeriod}
            disabled={filteredTransactions.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors disabled:opacity-50 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Ekspor CSV
          </button>
        </div>
      </div>

      {/* Period Summary KPIs */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800">
        <div className="p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Total Pendapatan ({rangeMonths} bln)
          </p>
          <p className="text-xl font-semibold font-mono tabular-nums text-emerald-700 dark:text-emerald-400 mt-1.5">
            {formatIDR(periodIncome)}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Total Pengeluaran ({rangeMonths} bln)
          </p>
          <p className="text-xl font-semibold font-mono tabular-nums text-red-700 dark:text-red-400 mt-1.5">
            {formatIDR(periodExpense)}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Arus Kas Bersih</p>
          <p
            className={`text-xl font-semibold font-mono tabular-nums mt-1.5 ${
              periodNet >= 0
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-red-700 dark:text-red-400'
            }`}
          >
            {formatIDR(periodNet, true)}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Rata-rata Pengeluaran/Bln</p>
          <p className="text-xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-1.5">
            {formatIDR(avgMonthlyExpense)}
          </p>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Cumulative Cashflow Chart */}
        <section className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 lg:p-6 flex flex-col">
          <div className="mb-5">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Akumulasi Arus Kas Bersih
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Pertumbuhan kumulatif selisih pendapatan dan pengeluaran
            </p>
          </div>
          <div className="h-64 w-full mt-auto">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyRows} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="kaskuNetGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={isDark ? '#10b981' : '#047857'} stopOpacity={0.25} />
                    <stop offset="95%" stopColor={isDark ? '#10b981' : '#047857'} stopOpacity={0} />
                  </linearGradient>
                </defs>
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
                  contentStyle={{
                    backgroundColor: isDark ? '#0f172a' : '#ffffff',
                    borderColor: isDark ? '#334155' : '#e2e8f0',
                    borderRadius: '0.5rem',
                    fontSize: '12px',
                    color: isDark ? '#f1f5f9' : '#0f172a',
                  }}
                  formatter={(value: unknown) => [
                    formatIDR(Number(value ?? 0), true),
                    'Akumulasi Bersih',
                  ]}
                />
                <Area
                  type="monotone"
                  dataKey="cumulativeNet"
                  stroke={isDark ? '#10b981' : '#047857'}
                  strokeWidth={2}
                  fill="url(#kaskuNetGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Top Expense Categories */}
        <section className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 lg:p-6 flex flex-col">
          <div className="mb-5">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Kategori Pengeluaran Terbesar
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Akumulasi selama {rangeMonths} bulan terakhir
            </p>
          </div>

          {topCategories.length === 0 ? (
            <div className="flex-1 flex items-center justify-center py-10 text-center text-xs text-slate-500 dark:text-slate-400">
              Belum ada data pengeluaran pada periode ini.
            </div>
          ) : (
            <div className="space-y-4">
              {topCategories.map((cat) => {
                const ratio = periodExpense > 0 ? cat.value / periodExpense : 0;
                const pct = Math.round(ratio * 100);
                return (
                  <div key={cat.name} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                        {cat.name}
                      </span>
                      <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400 shrink-0">
                        {formatIDR(cat.value)} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full origin-left"
                        style={{
                          backgroundColor: cat.color,
                          transform: `scaleX(${Math.min(ratio, 1)})`,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Monthly breakdown table */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-5 lg:px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Rekapitulasi per Bulan
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-3 pl-5 lg:pl-6 pr-3">Bulan</th>
                <th className="py-3 px-3 text-right">Pendapatan</th>
                <th className="py-3 px-3 text-right">Pengeluaran</th>
                <th className="py-3 px-3 text-right">Arus Kas Bersih</th>
                <th className="py-3 pl-3 pr-5 lg:pr-6 text-right">Rasio Simpan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
              {[...monthlyRows].reverse().map((row) => (
                <tr
                  key={row.monthKey}
                  className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <td className="py-3 pl-5 lg:pl-6 pr-3 font-medium text-slate-900 dark:text-slate-100 capitalize whitespace-nowrap">
                    {row.fullLabel}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                    {formatIDR(row.income)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-red-700 dark:text-red-400 whitespace-nowrap">
                    {formatIDR(row.expense)}
                  </td>
                  <td
                    className={`py-3 px-3 text-right font-mono font-medium tabular-nums whitespace-nowrap ${
                      row.net > 0
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : row.net < 0
                          ? 'text-red-700 dark:text-red-400'
                          : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {formatIDR(row.net, true)}
                  </td>
                  <td className="py-3 pl-3 pr-5 lg:pr-6 text-right font-mono tabular-nums text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                    {row.savingPct === null ? '—' : `${row.savingPct}%`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
