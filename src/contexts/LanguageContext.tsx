import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  getLanguageMeta,
  getTranslations,
  LanguageMeta,
  SUPPORTED_LANGUAGES,
  TranslationBundle,
} from '../data/i18n';

const LANG_STORAGE_KEY = 'club_legacy_language_v1';

interface LanguageContextValue {
  langCode: string;
  language: LanguageMeta;
  t: TranslationBundle;
  setLanguage: (code: string) => void;
  allLanguages: LanguageMeta[];
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function detectInitialLanguage(): string {
  try {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (saved && SUPPORTED_LANGUAGES.some((l) => l.code === saved)) {
      return saved;
    }
  } catch {
    // ignore
  }
  return 'et';
}

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [langCode, setLangCode] = useState<string>(() => detectInitialLanguage());

  const language = useMemo(() => getLanguageMeta(langCode), [langCode]);
  const t = useMemo(() => getTranslations(langCode), [langCode]);

  useEffect(() => {
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, langCode);
    } catch {
      // ignore
    }
    document.documentElement.lang = langCode;
    document.documentElement.dir = language.rtl ? 'rtl' : 'ltr';
  }, [langCode, language.rtl]);

  const value = useMemo<LanguageContextValue>(
    () => ({
      langCode,
      language,
      t,
      setLanguage: (code: string) => {
        if (SUPPORTED_LANGUAGES.some((l) => l.code === code)) {
          setLangCode(code);
        }
      },
      allLanguages: SUPPORTED_LANGUAGES,
    }),
    [langCode, language, t]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within LanguageProvider');
  }
  return ctx;
}
