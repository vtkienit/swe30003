import { useEffect, useState } from "react";
import { ThemeContext, type Theme } from "./ThemeContext";

// Store and apply the selected page theme
export const ThemeProvider = ({ children }: { children: React.ReactNode }) => {
  // Restore the last theme selected by the user
  const [theme, setTheme] = useState<Theme>(() => {
    const saved = localStorage.getItem("theme");
    return (saved === "light" || saved === "dark") ? saved : "light";
  });

  // Save theme changes and update page colors
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("theme", theme);
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};
