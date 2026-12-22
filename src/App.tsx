import { useState } from 'react';
import { AppShell } from '@/src/components/AppShell';
import { AuthScreen } from '@/src/components/AuthScreen';
import { BudgetsView } from '@/src/components/BudgetsView';
import { ConfirmModal } from '@/src/components/ConfirmModal';
import { ErrorBoundary } from '@/src/components/ErrorBoundary';
import { OverviewView } from '@/src/components/OverviewView';
import { ReportsView } from '@/src/components/ReportsView';
import { TransactionModal } from '@/src/components/TransactionModal';
import { TransactionsView } from '@/src/components/TransactionsView';
import { WalletsView } from '@/src/components/WalletsView';
import { AuthProvider, useAuth } from '@/src/contexts/AuthContext';
import { FinanceProvider, useFinance } from '@/src/contexts/FinanceContext';
import { formatIDR, getCurrentDateKey, getCurrentMonthKey } from '@/src/lib/format';
import type { NavSection, TransactionRecord, TransactionType } from '@/src/types/finance';

function Workspace() {
  const { user, authReady } = useAuth();
  const { deleteTransaction, dataError } = useFinance();

  const [activeSection, setActiveSection] = useState<NavSection>('ringkasan');
  const [selectedMonth, setSelectedMonth] = useState<string>(() => getCurrentMonthKey());

  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<TransactionRecord | null>(null);
  const [txDefaultType, setTxDefaultType] = useState<TransactionType>('expense');

  const [deletingTx, setDeletingTx] = useState<TransactionRecord | null>(null);
  const [deletingLoading, setDeletingLoading] = useState(false);

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 rounded-full border-2 border-emerald-800 dark:border-emerald-400 border-t-transparent animate-spin" />
          <p className="text-sm text-slate-600 dark:text-slate-400">Memuat Hustle Lab...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  const openNewTransaction = (type: TransactionType = 'expense') => {
    setEditingTx(null);
    setTxDefaultType(type);
    setTxModalOpen(true);
  };

  const openEditTransaction = (tx: TransactionRecord) => {
    setEditingTx(tx);
    setTxDefaultType(tx.type);
    setTxModalOpen(true);
  };

  const handleConfirmDeleteTx = async () => {
    if (!deletingTx) return;
    setDeletingLoading(true);
    try {
      await deleteTransaction(deletingTx.id);
      setDeletingTx(null);
    } finally {
      setDeletingLoading(false);
    }
  };

  const defaultTxDate =
    selectedMonth === getCurrentMonthKey() ? getCurrentDateKey() : `${selectedMonth}-01`;

  return (
    <AppShell
      activeSection={activeSection}
      onSelectSection={setActiveSection}
      onOpenNewTransaction={() => openNewTransaction('expense')}
    >
      {dataError && (
        <div
          role="alert"
          className="mb-6 p-4 rounded-lg border border-red-200 dark:border-red-900/70 bg-red-50 dark:bg-red-950/40 text-sm text-red-700 dark:text-red-300"
        >
          {dataError}
        </div>
      )}

      {activeSection === 'ringkasan' && (
        <OverviewView
          selectedMonth={selectedMonth}
          onChangeMonth={setSelectedMonth}
          onOpenNewTransaction={openNewTransaction}
          onEditTransaction={openEditTransaction}
          onRequestDeleteTransaction={setDeletingTx}
          onViewAllTransactions={() => setActiveSection('transaksi')}
          onOpenWallets={() => setActiveSection('dompet')}
        />
      )}

      {activeSection === 'transaksi' && (
        <TransactionsView
          selectedMonth={selectedMonth}
          onChangeMonth={setSelectedMonth}
          onOpenNewTransaction={() => openNewTransaction('expense')}
          onEditTransaction={openEditTransaction}
          onRequestDeleteTransaction={setDeletingTx}
        />
      )}

      {activeSection === 'anggaran' && (
        <BudgetsView selectedMonth={selectedMonth} onChangeMonth={setSelectedMonth} />
      )}

      {activeSection === 'dompet' && <WalletsView />}

      {activeSection === 'laporan' && (
        <ReportsView selectedMonth={selectedMonth} onChangeMonth={setSelectedMonth} />
      )}

      <TransactionModal
        open={txModalOpen}
        editingTransaction={editingTx}
        defaultType={txDefaultType}
        defaultDate={defaultTxDate}
        onClose={() => setTxModalOpen(false)}
        onOpenWallets={() => setActiveSection('dompet')}
      />

      <ConfirmModal
        open={Boolean(deletingTx)}
        title="Hapus Transaksi"
        description={
          deletingTx
            ? `Hapus transaksi "${deletingTx.title}" sebesar ${formatIDR(deletingTx.amount)}? Saldo dompet akan diperbarui otomatis.`
            : ''
        }
        loading={deletingLoading}
        onConfirm={() => void handleConfirmDeleteTx()}
        onCancel={() => setDeletingTx(null)}
      />
    </AppShell>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <FinanceProvider>
          <Workspace />
        </FinanceProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
