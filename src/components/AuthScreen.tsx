import { useState } from 'react';
import { Wallet, ShieldCheck, PieChart, AlertCircle } from 'lucide-react';
import { useAuth } from '@/src/contexts/AuthContext';

export function AuthScreen() {
  const { loginWithGoogle, authLoading, authError, clearAuthError } = useAuth();
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-stretch">
      {/* Left column: calm editorial login */}
      <div className="w-full lg:w-1/2 flex flex-col justify-between p-6 sm:p-10 lg:p-16">
        <header className="flex items-center justify-between">
          <span className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0">
            Hustle Lab
          </span>
        </header>

        <main className="w-full max-w-md mx-auto lg:mx-0 py-12">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-100 leading-tight mb-4 [text-wrap:balance]">
            Catat pendapatan dan pengeluaran tanpa ribet.
          </h1>
          <p className="text-base text-slate-600 dark:text-slate-400 leading-relaxed mb-8">
            Pantau saldo dompet, atur batas anggaran bulanan, dan lihat ringkasan arus kas pribadi Anda dalam satu tempat yang rapi dan aman.
          </p>

          {authError && (
            <div
              role="alert"
              className="mb-6 flex items-start gap-3 p-4 rounded-lg border border-red-200 dark:border-red-900/70 bg-red-50 dark:bg-red-950/40 text-sm text-red-700 dark:text-red-300"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="flex-1">
                <p>{authError}</p>
                <button
                  type="button"
                  onClick={clearAuthError}
                  className="mt-1 text-xs font-medium underline hover:no-underline"
                >
                  Tutup
                </button>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => void loginWithGoogle()}
            disabled={authLoading}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-6 py-3.5 text-sm font-semibold rounded-lg bg-emerald-800 hover:bg-emerald-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white transition-colors disabled:opacity-60 disabled:cursor-not-allowed whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="currentColor"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="currentColor"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="currentColor"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            {authLoading ? 'Menghubungkan...' : 'Masuk dengan Google'}
          </button>

          <div className="mt-12 pt-8 border-t border-slate-200 dark:border-slate-800 space-y-5">
            <div className="flex items-start gap-3.5">
              <Wallet className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Saldo Dompet Terpisah
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Kelola uang tunai, rekening bank, e-wallet, dan tabungan secara akurat.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3.5">
              <PieChart className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Anggaran & Laporan Bulanan
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Pantau batas pengeluaran tiap kategori serta tren arus kas setiap bulan.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3.5">
              <ShieldCheck className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Tersimpan Aman di Cloud
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Setiap catatan terisolasi khusus untuk akun Google pribadi Anda.
                </p>
              </div>
            </div>
          </div>
        </main>

        <footer className="text-xs text-slate-500 dark:text-slate-500">
          Hustle Lab · Buku Keuangan Pribadi
        </footer>
      </div>

      {/* Right column: editorial photography */}
      <div className="hidden lg:block lg:w-1/2 relative overflow-hidden bg-slate-200 dark:bg-slate-900">
        {!imgFailed ? (
          <img
            src="/src/assets/images/kasku_auth_visual_1797945531005.jpg"
            alt="Buku catatan kulit hijau zamrud dan pena kuningan di atas meja batu minimalis"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-emerald-950 via-slate-900 to-slate-950 flex items-center justify-center p-12">
            <div className="text-center max-w-sm">
              <Wallet className="w-12 h-12 text-emerald-400 mx-auto mb-4" aria-hidden="true" />
              <p className="text-lg font-semibold text-slate-100">Hustle Lab</p>
              <p className="text-sm text-slate-400 mt-1">
                Buku catatan arus kas pribadi yang tenang dan terorganisir.
              </p>
            </div>
          </div>
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-slate-950/15 to-transparent"
        />
        <div className="absolute bottom-10 left-10 right-10 text-white">
          <p className="text-lg font-semibold leading-snug max-w-md [text-wrap:balance]">
            Kejelasan finansial dimulai dari satu kebiasaan sederhana: mencatat setiap rupiah yang masuk dan keluar.
          </p>
        </div>
      </div>
    </div>
  );
}
