import { useState, createContext, useContext } from 'react';
import { translations } from '../translations';

const LanguageContext = createContext();

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within LanguageProvider');
  }
  return context;
};

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState('ko');

  const toggleLanguage = () => {
    setLanguage(prev => prev === 'ko' ? 'en' : 'ko');
  };

  const t = translations[language];

  return (
    <LanguageContext.Provider value={{ language, toggleLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function LanguageToggle() {
  const { language, toggleLanguage, t } = useLanguage();

  return (
    <button className="language-toggle-admin" onClick={toggleLanguage}>
      {language === 'ko' ? '?êµ­?? : 'EN'}
    </button>
  );
}
