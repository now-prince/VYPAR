import { PreferencesSchema, type Preferences } from '../../domain/models';

const STORAGE_KEY = 'wypar_preferences';

const DEFAULT_PREFERENCES: Preferences = {
  includeBrokerageInExport: false,
  lastExportFormat: 'pdf',
};

export function loadPreferences(): Preferences {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = PreferencesSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : DEFAULT_PREFERENCES;
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function savePreferences(prefs: Preferences): void {
  try {
    const validated = PreferencesSchema.parse(prefs);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(validated));
  } catch {
    // Ignore storage quota or serialization errors for non-critical UI preferences
  }
}
