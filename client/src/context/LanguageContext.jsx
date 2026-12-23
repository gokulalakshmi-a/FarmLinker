import React, { createContext, useContext, useState, useEffect } from 'react';
import en from '../i18n/en';
import ta from '../i18n/ta';
import hi from '../i18n/hi';

const translations = { en, ta, hi };

export const AVAILABLE_LANGUAGES = [
  { code: 'en', label: 'English', nativeName: 'English' },
  { code: 'ta', label: 'Tamil', nativeName: 'தமிழ்' },
  { code: 'hi', label: 'Hindi', nativeName: 'हिन्दी' },
];

const LanguageContext = createContext(null);

export const LanguageProvider = ({ children }) => {
  const [language, setLanguageState] = useState(() => {
    try {
      const saved = localStorage.getItem('farmlinker_language');
      return saved && translations[saved] ? saved : 'en';
    } catch {
      return 'en';
    }
  });

  const setLanguage = (langCode) => {
    if (translations[langCode]) {
      setLanguageState(langCode);
      try {
        localStorage.setItem('farmlinker_language', langCode);
      } catch (err) {
        console.warn('Could not save language to localStorage:', err);
      }
    }
  };

  const t = (key, params = {}) => {
    const dict = translations[language] || translations.en;
    let text = dict[key] || translations.en[key] || key;

    // Support parameter substitution like {price}, {distance}
    if (typeof text === 'string' && params && Object.keys(params).length > 0) {
      Object.entries(params).forEach(([paramKey, val]) => {
        text = text.replace(new RegExp(`\\{${paramKey}\\}`, 'g'), val);
      });
    }

    return text;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t, availableLanguages: AVAILABLE_LANGUAGES }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    // Fallback if rendered outside provider
    return {
      language: 'en',
      setLanguage: () => {},
      t: (key) => en[key] || key,
      availableLanguages: AVAILABLE_LANGUAGES,
    };
  }
  return context;
};

export default LanguageContext;
