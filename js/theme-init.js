/*
 * Classic (non-module) script that applies the stored colour theme before the first paint.
 * It only reads settings.theme from the versioned preferences after validating it,
 * and falls back to the system preference on any problem.
 */
(function applyStoredTheme() {
  const STORAGE_KEY = 'skycast:preferences:v1';
  const THEMES = ['system', 'light', 'dark'];

  function readStoredTheme() {
    try {
      const preferences = JSON.parse(window.localStorage.getItem(STORAGE_KEY));
      const theme = preferences && preferences.version === 1 && preferences.settings
        ? preferences.settings.theme
        : null;
      return THEMES.includes(theme) ? theme : 'system';
    } catch {
      return 'system';
    }
  }

  function systemPrefersDark() {
    return typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches;
  }

  const stored = readStoredTheme();
  const resolved = stored === 'system' ? (systemPrefersDark() ? 'dark' : 'light') : stored;
  document.documentElement.setAttribute('data-theme', resolved);
})();
