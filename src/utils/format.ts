import type { CurrencyCode, Language } from '../types';
import { parseISODate } from './dates';

const currencyLocale: Record<CurrencyCode, string> = {
  BRL: 'pt-BR',
  USD: 'en-US',
  EUR: 'de-DE',
};

export function formatMoney(value: number, currency: CurrencyCode): string {
  return new Intl.NumberFormat(currencyLocale[currency], {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value || 0);
}

/** Compact money for chart axes: R$ 1,2 mil / $1.2K. */
export function formatMoneyCompact(value: number, currency: CurrencyCode): string {
  return new Intl.NumberFormat(currencyLocale[currency], {
    style: 'currency',
    currency,
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(value || 0);
}

export function formatDate(iso: string, language: Language): string {
  if (!iso) return '—';
  return parseISODate(iso).toLocaleDateString(language, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function formatDateLong(iso: string, language: Language): string {
  if (!iso) return '—';
  return parseISODate(iso).toLocaleDateString(language, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatMonthLabel(monthKey: string, language: Language): string {
  const [y, m] = monthKey.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString(language, { month: 'short' });
}

export function formatPercent(value: number): string {
  return `${(Number.isFinite(value) ? value : 0).toFixed(1).replace(/\.0$/, '')}%`;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Loose parse of a user-typed money value ("1.234,56" or "1234.56"). */
export function parseMoneyInput(raw: string): number {
  if (!raw) return 0;
  let s = raw.replace(/[^\d.,-]/g, '');
  if (s.includes(',') && s.includes('.')) {
    // Assume the last separator is decimal.
    if (s.lastIndexOf(',') > s.lastIndexOf('.')) s = s.replace(/\./g, '').replace(',', '.');
    else s = s.replace(/,/g, '');
  } else if (s.includes(',')) {
    s = s.replace(',', '.');
  }
  const n = parseFloat(s);
  return Number.isFinite(n) ? n : 0;
}
