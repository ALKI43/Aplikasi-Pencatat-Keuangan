import { ChevronLeft, ChevronRight } from 'lucide-react';
import { formatMonthLabel, getCurrentMonthKey, shiftMonthKey } from '@/src/lib/format';

interface MonthSwitcherProps {
  monthKey: string;
  onChange: (nextMonthKey: string) => void;
}

export function MonthSwitcher({ monthKey, onChange }: MonthSwitcherProps) {
  const currentMonthKey = getCurrentMonthKey();
  const isCurrentMonth = monthKey === currentMonthKey;

  return (
    <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1">
      <button
        type="button"
        onClick={() => onChange(shiftMonthKey(monthKey, -1))}
        aria-label="Bulan sebelumnya"
        className="w-8 h-8 flex items-center justify-center rounded-md text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
      >
        <ChevronLeft className="w-4 h-4" aria-hidden="true" />
      </button>
      <span className="px-3 text-sm font-medium text-slate-900 dark:text-slate-100 min-w-[138px] text-center whitespace-nowrap capitalize tabular-nums">
        {formatMonthLabel(monthKey)}
      </span>
      <button
        type="button"
        onClick={() => onChange(shiftMonthKey(monthKey, 1))}
        aria-label="Bulan berikutnya"
        className="w-8 h-8 flex items-center justify-center rounded-md text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
      >
        <ChevronRight className="w-4 h-4" aria-hidden="true" />
      </button>
      {!isCurrentMonth && (
        <button
          type="button"
          onClick={() => onChange(currentMonthKey)}
          className="ml-1 px-2.5 h-8 text-xs font-medium rounded-md text-emerald-800 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 transition-colors whitespace-nowrap shrink-0"
        >
          Bulan Ini
        </button>
      )}
    </div>
  );
}
