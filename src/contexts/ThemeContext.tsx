import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { getPlatformSettings } from '@/lib/db';

export type AccentName = 'cyan' | 'rose' | 'emerald' | 'crimson' | 'violet';
export type Mode = 'light' | 'dark';

export interface AccentConfig {
  name: AccentName;
  label: string;
  primary: string;
}

export const ACCENTS: AccentConfig[] = [
  { name: 'cyan', label: 'سيان كهربائي', primary: '#06b6d4' },
  { name: 'rose', label: 'ذهبي وردي', primary: '#f43f5e' },
  { name: 'emerald', label: 'زمردي مخملي', primary: '#10b981' },
  { name: 'crimson', label: 'قرمزي الغروب', primary: '#ef4444' },
  { name: 'violet', label: 'بنفسجي مهيب', primary: '#7c3aed' },
];

interface ThemeContextValue {
  accent: AccentName;
  setAccent: (a: AccentName) => void;
  mode: Mode;
  toggleMode: () => void;
  setMode: (m: Mode) => void;
  accents: AccentConfig[];
  globalDefaultAccent: AccentName;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);
const ACCENT_KEY = 'tasawa9-accent';
const MODE_KEY = 'tasawa9-mode';

function applyAccent(accent: AccentName) {
  const root = document.documentElement;
  ACCENTS.forEach((a) => root.classList.remove(`accent-${a.name}`));
  root.classList.add(`accent-${accent}`);
  root.dataset.accent = accent;
}

function applyMode(mode: Mode) {
  const root = document.documentElement;
  root.classList.toggle('dark', mode === 'dark');
  root.dataset.mode = mode;
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [globalDefaultAccent, setGlobalDefaultAccent] = useState<AccentName>('emerald');
  const [accent, setAccentState] = useState<AccentName>(() => {
    const saved = localStorage.getItem(ACCENT_KEY) as AccentName | null;
    return saved && ACCENTS.some((a) => a.name === saved) ? saved : 'emerald';
  });
  const [mode, setModeState] = useState<Mode>(() => {
    const saved = localStorage.getItem(MODE_KEY) as Mode | null;
    if (saved === 'light' || saved === 'dark') return saved;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  useEffect(() => {
    getPlatformSettings().then((data) => {
      if (data?.default_theme) {
        const map: Record<string, AccentName> = {
          emerald: 'emerald', midnight: 'violet', sunset: 'crimson',
          royal: 'cyan', cyber: 'violet', gold: 'rose', pastel: 'rose', mono: 'emerald',
        };
        const mapped = map[data.default_theme] ?? 'emerald';
        setGlobalDefaultAccent(mapped);
        const saved = localStorage.getItem(ACCENT_KEY);
        if (!saved || !ACCENTS.some((a) => a.name === saved)) {
          setAccentState(mapped);
        }
      }
    }).catch(() => { /* use built-in default */ });
  }, []);

  const setAccent = (a: AccentName) => { setAccentState(a); };
  const setMode = (m: Mode) => { setModeState(m); };
  const toggleMode = () => { setModeState((m) => (m === 'dark' ? 'light' : 'dark')); };

  useEffect(() => {
    applyAccent(accent);
    localStorage.setItem(ACCENT_KEY, accent);
  }, [accent]);

  useEffect(() => {
    applyMode(mode);
    localStorage.setItem(MODE_KEY, mode);
  }, [mode]);

  return (
    <ThemeContext.Provider value={{ accent, setAccent, mode, toggleMode, setMode, accents: ACCENTS, globalDefaultAccent }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
