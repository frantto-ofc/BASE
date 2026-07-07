import { pt, type TranslationKey } from './pt';
import { en } from './en';
import type { Language } from '../types';

const dictionaries: Record<Language, Record<TranslationKey, string>> = {
  'pt-BR': pt,
  'en-US': en,
};

export type { TranslationKey };

/**
 * Returns the translated string for `key`, with `{placeholder}` interpolation.
 * Falls back to pt-BR, then to the key itself, so a missing key never crashes.
 */
export function translate(
  language: Language,
  key: TranslationKey,
  params?: Record<string, string | number>,
): string {
  let text: string = dictionaries[language]?.[key] ?? pt[key] ?? key;
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      text = text.replaceAll(`{${k}}`, String(v));
    }
  }
  return text;
}
