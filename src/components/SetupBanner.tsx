import { Wallet } from 'lucide-react';
import { useAuth } from '@/src/contexts/AuthContext';
import { useFinance } from '@/src/contexts/FinanceContext';

interface SetupBannerProps {
  onManageManual: () => void;
}

export function SetupBanner({ onManageManual }: SetupBannerProps) {
  const { profile } = useAuth();
  const { wallets, categories, seeding, seedInitialSetup } = useFinance();

  if (profile?.defaultSeeded && (wallets.length > 0 || categories.length > 0)) {
    return null;
  }
  if (wallets.length > 0 && categories.length > 0) {
    return null;
  }

  return (
    <div className="mb-6 rounded-xl border border-emerald-200 dark:border-emerald-900/70 bg-emerald-50/70 dark:bg-emerald-950/30 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
      <div className="flex items-start gap-4">
        <div className="w-10 h-10 rounded-lg bg-emerald-800 dark:bg-emerald-700 text-white flex items-center justify-center shrink-0">
          <Wallet className="w-5 h-5" aria-hidden="true" />
        </div>
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Mulai siapkan buku keuangan Anda
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1 max-w-xl leading-relaxed">
            Muat otomatis 3 dompet dasar (Tunai, Rekening Utama, E-Wallet) beserta 9 kategori umum pendapatan dan pengeluaran agar Anda bisa langsung mencatat.
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2.5 shrink-0">
        {!profile?.defaultSeeded && (
          <button
            type="button"
            onClick={() => void seedInitialSetup()}
            disabled={seeding}
            className="px-4 py-2.5 text-sm font-semibold rounded-lg bg-emerald-800 hover:bg-emerald-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white transition-colors disabled:opacity-60 whitespace-nowrap"
          >
            {seeding ? 'Menyiapkan...' : 'Siapkan Otomatis'}
          </button>
        )}
        <button
          type="button"
          onClick={onManageManual}
          className="px-4 py-2.5 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
        >
          Atur Sendiri
        </button>
      </div>
    </div>
  );
}
