/* ==========================================================================
   FUSHAR TV — Storefront V2 Bootstrapper
   Loads fs-content-config.json + applies live Admin localStorage overrides
   and initializes Agents 2, 3, and 4 in strict order.
   ========================================================================== */
(() => {
  const CMS_KEY = 'fs_v2_cms_override';

  function deepMerge(base, patch) {
    const out = { ...(base || {}) };
    for (const [k, v] of Object.entries(patch || {})) {
      if (v && typeof v === 'object' && !Array.isArray(v)) {
        out[k] = deepMerge(out[k], v);
      } else {
        out[k] = v;
      }
    }
    return out;
  }

  function readOverride() {
    try {
      const raw = localStorage.getItem(CMS_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  async function boot() {
    let config = {};
    try {
      const res = await fetch('/assets/v2/fs-content-config.json');
      if (res.ok) config = await res.json();
    } catch {
      config = {};
    }
    config = deepMerge(config, readOverride());

    if (window.FusharV2HeroPoem) window.FusharV2HeroPoem.init(config);
    if (window.FusharV2Storefront) window.FusharV2Storefront.init(config);
    if (window.FusharV2Showcase) window.FusharV2Showcase.init(config);
  }

  document.addEventListener('DOMContentLoaded', boot);
})();
