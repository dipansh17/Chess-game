import { useEffect, useState } from "react";

export type Theme = "light" | "dark";

const UseTheme = () => {
  const [theme, setTheme] = useState<Theme>(() => {
    const saved = localStorage.getItem("chess-theme");
    if (saved === "dark" || saved === "light") return saved;
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("chess-theme", theme);
  }, [theme]);

  return { theme, toggleTheme: () => setTheme(current => current === "light" ? "dark" : "light") };
};

export default UseTheme;
