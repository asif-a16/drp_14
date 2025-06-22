import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useState } from 'react';

export type ColorPalette = 'light' | 'dark' | 'purple' | 'ocean';

export const ColorPalettes = {
  light: {
    text: '#374151',
    textSecondary: '#9ca3af',
    background: '#f9fafb',
    cardBackground: '#ffffff',
    primary: '#0aada8',
    primaryLight: '#f3f4f6',
    warning: '#eb0e0e',
    success: '#10b981',
    orange: '#f97316',
  },
  dark: {
    text: '#f9fafb',
    textSecondary: '#d1d5db',
    background: '#111827',
    cardBackground: '#1f2937',
    primary: '#a855f7',
    primaryLight: '#374151',
    warning: '#ef4444',
    success: '#22c55e',
    orange: '#fb923c',
  },
  purple: {
    text: '#4c1d95',
    textSecondary: '#7c3aed',
    background: '#f5f3ff',
    cardBackground: '#faf5ff',
    primary: '#8b5cf6',
    primaryLight: '#ede9fe',
    warning: '#dc2626',
    success: '#059669',
    orange: '#ea580c',
  },
  ocean: {
    text: '#0c4a6e',
    textSecondary: '#0284c7',
    background: '#f0f9ff',
    cardBackground: '#e0f2fe',
    primary: '#0ea5e9',
    primaryLight: '#bae6fd',
    warning: '#dc2626',
    success: '#047857',
    orange: '#ea580c',
  },
};

interface ThemeContextType {
  palette: ColorPalette;
  colors: typeof ColorPalettes.light;
  setPalette: (palette: ColorPalette) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const THEME_STORAGE_KEY = '@undiet_theme_palette';

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [palette, setPaletteState] = useState<ColorPalette>('light');

  useEffect(() => {
    loadStoredPalette();
  }, []);

  const loadStoredPalette = async () => {
    try {
      const stored = await AsyncStorage.getItem(THEME_STORAGE_KEY);
      if (stored && Object.keys(ColorPalettes).includes(stored)) {
        setPaletteState(stored as ColorPalette);
      }
    } catch (error) {
      console.error('Error loading theme palette:', error);
    }
  };

  const setPalette = async (newPalette: ColorPalette) => {
    try {
      await AsyncStorage.setItem(THEME_STORAGE_KEY, newPalette);
      setPaletteState(newPalette);
    } catch (error) {
      console.error('Error saving theme palette:', error);
    }
  };

  const colors = ColorPalettes[palette];

  return (
    <ThemeContext.Provider value={{ palette, colors, setPalette }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
