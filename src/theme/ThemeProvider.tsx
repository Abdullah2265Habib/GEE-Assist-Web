import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

/** The three themes the desktop app offers in View → Theme, plus five website-only ones. */
export type ThemeName = "light" | "dark-green" | "dark-grey" | "earth" | "navy" | "midnight" | "seal-crimson" | "ocean-teal";

export const LOGO_LIGHT = "/media/GEE%20Assist%20Earth%20Satellite%20Logo%20Light.png";
export const LOGO_DARK = "/media/Gee%20Assist%20Orbit%20Logo%20Dark.png";

export const THEMES: { name: ThemeName; label: string; icon: string; inApp: boolean }[] = [
  { name: "light", label: "Light", icon: LOGO_LIGHT, inApp: true },
  { name: "dark-green", label: "Dark blue-green", icon: LOGO_DARK, inApp: true },
  { name: "dark-grey", label: "Dark grey", icon: LOGO_DARK, inApp: true },
  { name: "earth", label: "Ocean, forest & sand", icon: LOGO_LIGHT, inApp: false },
  { name: "navy", label: "Navy & sand", icon: LOGO_DARK, inApp: false },
  { name: "midnight", label: "Midnight, electric blue & cantaloupe", icon: LOGO_DARK, inApp: false },
  { name: "seal-crimson", label: "Seal, navy & crimson", icon: LOGO_DARK, inApp: false },
  { name: "ocean-teal", label: "Ocean teal, court blue & lime", icon: LOGO_DARK, inApp: false },
];

const THEME_NAMES = THEMES.map((t) => t.name) as string[];

const STORAGE_KEY = "gee-assist-theme";

interface ThemeContextValue {
  theme: ThemeName;
  setTheme: (theme: ThemeName) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function readInitialTheme(): ThemeName {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && THEME_NAMES.includes(saved)) return saved as ThemeName;
  } catch {
    /* storage unavailable: fall through */
  }
  if (typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches) {
    return "midnight";
  }
  return "light";
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeName>(readInitialTheme);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    const icon = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (icon) icon.href = THEMES.find((t) => t.name === theme)?.icon ?? icon.href;
  }, [theme]);

  const setTheme = useCallback((next: ThemeName) => {
    setThemeState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* ignore */
    }
  }, []);

  const value = useMemo(() => ({ theme, setTheme }), [theme, setTheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used inside ThemeProvider");
  return ctx;
}
