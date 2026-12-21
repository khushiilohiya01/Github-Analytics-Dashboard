import { useState } from "react";

// The script in index.html picks the first theme, before React starts
export function useTheme() {
  const [theme, setTheme] = useState(document.documentElement.dataset.theme);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    setTheme(next);
    try {
      localStorage.setItem("devscope-theme", next);
    } catch {
      // Browser storage is blocked, so the choice lasts only until the page reloads
    }
  }

  return { theme, toggleTheme };
}
