import { useEffect, useState } from "react";
import { translations } from "../i18n/i18n";
import {
  LanguageContext,
  type Language,
  type TranslationKey,
} from "./LanguageContext";

// Store the selected language and translation helper
export const LanguageProvider = ({ children }: { children: React.ReactNode }) => {
  // Restore the last language selected by the user
  const [lang, setLang] = useState<Language>(() => {
    const saved = localStorage.getItem("lang");
    return (saved === "vi" || saved === "en") ? saved : "vi";
  });

  // Save language changes for the next visit
  useEffect(() => {
    document.documentElement.setAttribute("lang", lang);
    localStorage.setItem("lang", lang);
  }, [lang]);

  // Return translated text for one interface key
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
