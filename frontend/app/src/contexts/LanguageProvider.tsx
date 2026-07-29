import { useEffect, useState } from "react";
import { translations } from "../i18n/i18n";
import {
  LanguageContext,
  type Language,
  type TranslationKey,
} from "./LanguageContext";

export const LanguageProvider = ({ children }: { children: React.ReactNode }) => {
  const [lang, setLang] = useState<Language>(() => {
    const saved = localStorage.getItem("lang");
    return (saved === "vi" || saved === "en") ? saved : "vi";
  });

  useEffect(() => {
    document.documentElement.setAttribute("lang", lang);
    localStorage.setItem("lang", lang);
  }, [lang]);

  const t = (key: TranslationKey) => {
    if (key in translations[lang]) {
      return translations[lang][key];
    }
    return key;
  };

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
};
