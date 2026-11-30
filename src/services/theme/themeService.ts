import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import type { ThemeMode } from '../../domain/models';
import { loadPreferences, savePreferences } from '../preferences/preferencesService';

export function getSavedTheme(): ThemeMode {
  return loadPreferences().theme;
}

export async function applyTheme(theme: ThemeMode): Promise<void> {
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.theme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#120B08' : '#1C110C');
    }
  }

  if (Capacitor.isNativePlatform()) {
    try {
      await StatusBar.setOverlaysWebView({ overlay: false });
      await StatusBar.setBackgroundColor({
        color: theme === 'dark' ? '#120B08' : '#1C110C',
      });
      await StatusBar.setStyle({ style: Style.Dark });
    } catch {
      // Ignore if StatusBar plugin is unavailable on a specific device/API
    }
  }
}

export async function setAndPersistTheme(theme: ThemeMode): Promise<ThemeMode> {
  savePreferences({ theme });
  await applyTheme(theme);
  return theme;
}
