import React, { createContext, useContext, useState, useLayoutEffect, useCallback } from 'react';
import { Sun, Moon } from 'lucide-react';
import { cn } from '@/utils/cn';

// Same key the inline script in index.html reads to set the class before
// React mounts, so a dark-theme visitor doesn't get a white flash on load.
const STORAGE_KEY = 'amc_catalyst_theme';

const ThemeContext = createContext(undefined);

const readStoredTheme = () => {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
};

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(readStoredTheme);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(STORAGE_KEY, next); } catch { /* private mode */ }
      return next;
    });
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within a ThemeProvider');
  return ctx;
};

/**
 * Applies the chosen theme to <html> while mounted. The public and student
 * pages are wrapped in this; admin isn't styled for dark, so leaving for it
 * (unmount) always drops back to light.
 */
export const ThemeArea = ({ children }) => {
  const { theme } = useTheme();

  // Before paint, so switching between public and student pages doesn't flash.
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    return () => root.classList.remove('dark');
  }, [theme]);

  return children;
};

export const ThemeToggle = ({ className }) => {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      title={isDark ? 'Light theme' : 'Dark theme'}
      className={cn(
        'p-2 rounded-lg text-slate-600 hover:text-brand-blue hover:bg-slate-100 transition-colors',
        className
      )}
    >
      {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
    </button>
  );
};
