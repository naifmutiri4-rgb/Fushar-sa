/* ==========================================================================
   FUSHAR TV — Zero-FOUC Theme Initializer & Switcher (auto / light / dark)
   Agent 1: brand-tokens-architect
   Include in <head> before stylesheets render to prevent theme flash.
   ========================================================================== */
(() => {
  const STORAGE_KEY = 'fs_v2_theme_mode';
  const VALID = new Set(['auto', 'light', 'dark']);
  const mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: light)') : null;

  function getSavedMode() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return VALID.has(saved) ? saved : 'dark';
    } catch {
      return 'dark';
    }
  }

  function resolveMode(mode) {
    if (mode === 'auto') {
      return mq && mq.matches ? 'light' : 'dark';
    }
    return mode === 'light' ? 'light' : 'dark';
  }

  function apply(mode) {
    const clean = VALID.has(mode) ? mode : 'dark';
    const resolved = resolveMode(clean);
    const root = document.documentElement;
    root.dataset.themeMode = clean;
    root.dataset.theme = resolved;
    syncButtons(clean);
    window.dispatchEvent(new CustomEvent('fs:theme-change', { detail: { mode: clean, resolved } }));
    return resolved;
  }

  function syncButtons(activeMode) {
    document.querySelectorAll('[data-fs-theme-btn]').forEach((btn) => {
      const target = btn.getAttribute('data-fs-theme-btn');
      btn.setAttribute('aria-pressed', String(target === activeMode));
    });
  }

  function setMode(mode) {
    const clean = VALID.has(mode) ? mode : 'dark';
    try {
      localStorage.setItem(STORAGE_KEY, clean);
    } catch {
      // Storage disabled — still apply in memory.
    }
    return apply(clean);
  }

  // Apply immediately on parse to avoid FOUC
  apply(getSavedMode());

  // React to OS theme changes when in 'auto' mode
  if (mq && typeof mq.addEventListener === 'function') {
    mq.addEventListener('change', () => {
      if (getSavedMode() === 'auto') apply('auto');
    });
  }

  // Delegate clicks on theme switch buttons once DOM is ready
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-fs-theme-btn]');
    if (!btn) return;
    setMode(btn.getAttribute('data-fs-theme-btn'));
  });

  document.addEventListener('DOMContentLoaded', () => {
    syncButtons(getSavedMode());
  });

  window.FusharTheme = Object.freeze({
    getMode: getSavedMode,
    getResolved: () => resolveMode(getSavedMode()),
    setMode
  });
})();
