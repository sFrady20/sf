"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  THEME_CLASS_NAMES,
  THEME_COOKIE,
  resolveThemeClass,
} from "@/lib/theme";

type ThemeContextValue = {
  selection: string;
  setTheme: (selection: string) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

function applyTheme(selection: string) {
  const root = document.documentElement;
  for (const c of Array.from(root.classList)) {
    if (c.startsWith("theme-")) root.classList.remove(c);
  }

  //dev-only: ?theme-holiday=<id> forces a holiday preset for testing
  const override = new URLSearchParams(window.location.search).get(
    "theme-holiday",
  );

  let cls: string;
  if (override && THEME_CLASS_NAMES.includes(`theme-holiday-${override}`)) {
    cls = `theme-holiday-${override}`;
  } else {
    cls = resolveThemeClass({
      selection,
      date: new Date(),
      prefersDark: window.matchMedia("(prefers-color-scheme: dark)").matches,
    });
  }
  root.classList.add(cls);
}

export function ThemeProvider(props: {
  initialSelection: string;
  children: ReactNode;
}) {
  const { initialSelection, children } = props;

  const [selection, setSelection] = useState(initialSelection);

  useEffect(() => {
    applyTheme(selection);
  }, [selection]);

  //follow the OS while on system
  useEffect(() => {
    if (selection !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => applyTheme("system");
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [selection]);

  const setTheme = useCallback((next: string) => {
    setSelection(next);
    document.cookie = `${THEME_COOKIE}=${encodeURIComponent(next)}; path=/; max-age=31536000; samesite=lax`;
  }, []);

  const value = useMemo(
    () => ({ selection, setTheme }),
    [selection, setTheme],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}
