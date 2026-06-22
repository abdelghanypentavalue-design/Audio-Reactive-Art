import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { I18nManager } from 'react-native';
import { en, type TranslationKeys } from './en';
import { ar } from './ar';

export type Locale = 'en' | 'ar';

const translations: Record<Locale, TranslationKeys> = { en, ar };
const LOCALE_KEY = '@arae/locale';

interface I18nState {
  locale: Locale;
  isRTL: boolean;
  t: TranslationKeys;
  setLocale: (locale: Locale) => Promise<void>;
  init: () => Promise<void>;
}

function applyRTL(isRTL: boolean): void {
  if (I18nManager.isRTL !== isRTL) {
    I18nManager.allowRTL(isRTL);
    I18nManager.forceRTL(isRTL);
  }
}

export const useI18n = create<I18nState>((set) => ({
  locale: 'en',
  isRTL: false,
  t: en,

  setLocale: async (locale: Locale) => {
    const isRTL = locale === 'ar';
    applyRTL(isRTL);
    await AsyncStorage.setItem(LOCALE_KEY, locale);
    set({ locale, isRTL, t: translations[locale] });
  },

  init: async () => {
    const saved = (await AsyncStorage.getItem(LOCALE_KEY)) as Locale | null;
    const locale = saved === 'ar' ? 'ar' : 'en';
    const isRTL = locale === 'ar';
    applyRTL(isRTL);
    set({ locale, isRTL, t: translations[locale] });
  },
}));

export function interpolate(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => String(vars[key] ?? ''));
}
