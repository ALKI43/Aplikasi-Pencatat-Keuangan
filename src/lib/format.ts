import { addMonths, format, parse, subMonths } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';

export function formatIDR(amount: number, showSign = false): string {
  const abs = Math.abs(Math.round(amount));
  const formatted = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(abs);

  if (showSign) {
    if (amount > 0) return `+${formatted}`;
    if (amount < 0) return `-${formatted}`;
  }
  return amount < 0 ? `-${formatted}` : formatted;
}

export function formatCompactIDR(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (abs >= 1_000_000_000) {
    return `${sign}Rp${(abs / 1_000_000_000).toFixed(1).replace('.', ',')} M`;
  }
  if (abs >= 1_000_000) {
    return `${sign}Rp${(abs / 1_000_000).toFixed(1).replace('.', ',')} jt`;
  }
  if (abs >= 1_000) {
    return `${sign}Rp${Math.round(abs / 1_000)} rb`;
  }
  return `${sign}Rp${Math.round(abs)}`;
}

export function getCurrentDateKey(): string {
  return format(new Date(), 'yyyy-MM-dd');
}

export function getCurrentMonthKey(): string {
  return format(new Date(), 'yyyy-MM');
}

export function formatMonthLabel(monthKey: string): string {
  try {
    const parsed = parse(monthKey + '-01', 'yyyy-MM-dd', new Date());
    return format(parsed, 'MMMM yyyy', { locale: idLocale });
  } catch {
    return monthKey;
  }
}

export function formatShortMonthLabel(monthKey: string): string {
  try {
    const parsed = parse(monthKey + '-01', 'yyyy-MM-dd', new Date());
    return format(parsed, 'MMM yy', { locale: idLocale });
  } catch {
    return monthKey;
  }
}

export function formatDateLabel(dateKey: string): string {
  try {
    const parsed = parse(dateKey, 'yyyy-MM-dd', new Date());
    return format(parsed, 'd MMM yyyy', { locale: idLocale });
  } catch {
    return dateKey;
  }
}

export function shiftMonthKey(monthKey: string, delta: number): string {
  const parsed = parse(monthKey + '-01', 'yyyy-MM-dd', new Date());
  const shifted = delta >= 0 ? addMonths(parsed, delta) : subMonths(parsed, Math.abs(delta));
  return format(shifted, 'yyyy-MM');
}

export function getRecentMonthKeys(endMonthKey: string, count: number): string[] {
  const keys: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    keys.push(shiftMonthKey(endMonthKey, -i));
  }
  return keys;
}

export function parseCurrencyInput(raw: string): number {
  const digits = raw.replace(/[^0-9]/g, '');
  if (!digits) return 0;
  return Math.min(Number(digits), 999999999999);
}

export function formatNumberInput(value: number | string): string {
  const num = typeof value === 'string' ? parseCurrencyInput(value) : Math.round(value);
  if (!num) return '';
  return new Intl.NumberFormat('id-ID').format(num);
}

export function exportTransactionsToCsv(
  rows: Array<{
    date: string;
    type: 'income' | 'expense';
    title: string;
    categoryName: string;
    walletName: string;
    amount: number;
    note: string;
  }>,
  filename: string
): void {
  const headers = ['Tanggal', 'Jenis', 'Keterangan', 'Kategori', 'Dompet', 'Nominal (IDR)', 'Catatan'];
  const escapeCsv = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const lines = [
    headers.join(','),
    ...rows.map((r) =>
      [
        escapeCsv(r.date),
        escapeCsv(r.type === 'income' ? 'Pendapatan' : 'Pengeluaran'),
        escapeCsv(r.title),
        escapeCsv(r.categoryName),
        escapeCsv(r.walletName),
        escapeCsv(r.amount),
        escapeCsv(r.note),
      ].join(',')
    ),
  ];
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
