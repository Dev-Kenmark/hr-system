'use client';
import { createContext, useContext, useEffect, useState } from 'react';

export const THEMES = [
  { id: 'midnight', name: 'Midnight', emoji: '🌙', dark: true,  primary: '#6366f1', secondary: '#8b5cf6' },
  { id: 'ocean',    name: 'Ocean',    emoji: '🌊', dark: true,  primary: '#06b6d4', secondary: '#3b82f6' },
  { id: 'forest',   name: 'Forest',   emoji: '🌲', dark: true,  primary: '#10b981', secondary: '#14b8a6' },
  { id: 'crimson',  name: 'Crimson',  emoji: '🔥', dark: true,  primary: '#ef4444', secondary: '#ec4899' },
  { id: 'aurora',   name: 'Aurora',   emoji: '✨', dark: true,  primary: '#a855f7', secondary: '#06b6d4' },
  { id: 'cloud',    name: 'Cloud',    emoji: '☁️',  dark: false, primary: '#6366f1', secondary: '#8b5cf6' },
  { id: 'sage',     name: 'Sage',     emoji: '🌿', dark: false, primary: '#10b981', secondary: '#14b8a6' },
  { id: 'rose',     name: 'Rose',     emoji: '🌸', dark: false, primary: '#ec4899', secondary: '#f43f5e' },
  { id: 'sky',      name: 'Sky',      emoji: '🌤️', dark: false, primary: '#0ea5e9', secondary: '#6366f1' },
  { id: 'sand',     name: 'Sand',     emoji: '🏜️', dark: false, primary: '#f59e0b', secondary: '#ef4444' },
] as const;

export type ThemeId = typeof THEMES[number]['id'];

interface ThemeCtx { theme: ThemeId; setTheme: (t: ThemeId) => void; isDark: boolean; }
const Ctx = createContext<ThemeCtx>({ theme: 'midnight', setTheme: () => {}, isDark: true });

function apply(t: ThemeId) {
  const el = document.documentElement;
  el.setAttribute('data-theme', t);
  const info = THEMES.find(x => x.id === t);
  if (info && !info.dark) el.classList.add('light-mode');
  else el.classList.remove('light-mode');
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeId>('midnight');

  useEffect(() => {
    const saved = localStorage.getItem('hr-theme') as ThemeId | null;
    const initial = (saved && THEMES.find(t => t.id === saved)) ? saved : 'midnight';
    apply(initial);
    setThemeState(initial);
  }, []);

  const setTheme = (t: ThemeId) => {
    apply(t);
    setThemeState(t);
    localStorage.setItem('hr-theme', t);
  };

  const isDark = THEMES.find(t => t.id === theme)?.dark ?? true;
  return <Ctx.Provider value={{ theme, setTheme, isDark }}>{children}</Ctx.Provider>;
}

export const useTheme = () => useContext(Ctx);
