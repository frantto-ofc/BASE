import { useCallback } from 'react';
import { useApp } from './store';
import { translate, type TranslationKey } from '../i18n';
import {
  formatDate,
  formatDateLong,
  formatMoney,
  formatMoneyCompact,
  formatMonthLabel,
} from '../utils/format';

export type TFunction = (key: TranslationKey, params?: Record<string, string | number>) => string;

/** Translation function bound to the configured language. */
export function useT(): TFunction {
  const { settings } = useApp();
  return useCallback<TFunction>(
    (key, params) => translate(settings.language, key, params),
    [settings.language],
  );
}

export interface Formatters {
  money: (v: number) => string;
  moneyCompact: (v: number) => string;
  date: (iso: string) => string;
  dateLong: (iso: string) => string;
  monthLabel: (key: string) => string;
}

/** Money/date formatters bound to the configured currency and language. */
export function useFmt(): Formatters {
  const { settings } = useApp();
  const { currency, language } = settings;
  return {
    money: (v) => formatMoney(v, currency),
    moneyCompact: (v) => formatMoneyCompact(v, currency),
    date: (iso) => formatDate(iso, language),
    dateLong: (iso) => formatDateLong(iso, language),
    monthLabel: (key) => formatMonthLabel(key, language),
  };
}
