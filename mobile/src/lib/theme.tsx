import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useState } from 'react';

export interface Palette {
  bg: string;
  card: string;
  cardAlt: string;
  surface: string;
  text: string;
  textMuted: string;
  textSubtle: string;
  border: string;
  primary: string;
  primaryDark: string;
  primarySoft: string;
  accent: string;
  emerald: string;
  emeraldSoft: string;
  amber: string;
  amberSoft: string;
  rose: string;
  roseSoft: string;
  isDark: boolean;
}

const LIGHT_PALETTE: Palette = {
  bg: '#F8FAFC',
  card: '#FFFFFF',
  cardAlt: '#F1F5F9',
  surface: '#EFF6FF',
  text: '#0F172A',
  textMuted: '#475569',
  textSubtle: '#64748B',
  border: '#E2E8F0',
  primary: '#2563EB',
  primaryDark: '#1E40AF',
  primarySoft: '#DBEAFE',
  accent: '#0891B2',
  emerald: '#059669',
  emeraldSoft: '#D1FAE5',
  amber: '#D97706',
  amberSoft: '#FEF3C7',
  rose: '#E11D48',
  roseSoft: '#FFE4E6',
  isDark: false,
};

const DARK_PALETTE: Palette = {
  bg: '#060B18',
  card: '#0B1221',
  cardAlt: '#111A2E',
  surface: '#0F172A',
  text: '#F8FAFC',
  textMuted: '#CBD5E1',
  textSubtle: '#94A3B8',
  border: 'rgba(255,255,255,0.12)',
  primary: '#3B82F6',
  primaryDark: '#2563EB',
  primarySoft: 'rgba(59,130,246,0.18)',
  accent: '#22D3EE',
  emerald: '#34D399',
  emeraldSoft: 'rgba(16,185,129,0.16)',
  amber: '#FBBF24',
  amberSoft: 'rgba(245,158,11,0.16)',
  rose: '#FB7185',
  roseSoft: 'rgba(244,63,94,0.16)',
  isDark: true,
};

const THEME_STORAGE_KEY = 'ci_theme_mode';

interface ThemeContextValue {
  isDark: boolean;
  colors: Palette;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  isDark: false,
  colors: LIGHT_PALETTE,
  toggleTheme: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  // Default to Light Mode per brand preference
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(THEME_STORAGE_KEY)
      .then((val) => {
        if (val === 'dark') setIsDark(true);
      })
      .catch(() => {});
  }, []);

  const toggleTheme = () => {
    setIsDark((prev) => {
      const next = !prev;
      AsyncStorage.setItem(THEME_STORAGE_KEY, next ? 'dark' : 'light').catch(() => {});
      return next;
    });
  };

  return (
    <ThemeContext.Provider
      value={{
        isDark,
        colors: isDark ? DARK_PALETTE : LIGHT_PALETTE,
        toggleTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
