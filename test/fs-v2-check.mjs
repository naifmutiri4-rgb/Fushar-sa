/**
 * Agent 6 (qa-contrast-rtl-agent) — Automated Static & Integrity Check for Fushar V2
 * Run in Codespaces: node test/fs-v2-check.mjs
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const read = (p) => readFileSync(join(root, p), 'utf8');

const storeHtml = read('store/v2.html');
const adminHtml = read('admin/v2.html');
const config = JSON.parse(read('assets/v2/fs-content-config.json'));

// 1. Mandatory section order (1 -> 9)
const orderedIds = [
  'class="fs-header-v2',
  'id="top"',
  'id="poem"',
  'id="features"',
  'id="library"',
  'id="plans"',
  'id="live-site"',
  'id="app-stage"',
  'id="steps"',
  'id="devices"',
  'id="reviews"',
  'id="faq"',
  'id="footer"'
];
let lastIdx = -1;
for (const marker of orderedIds) {
  const idx = storeHtml.indexOf(marker);
  assert(idx > lastIdx, `Section order violated at marker: ${marker}`);
  lastIdx = idx;
}

// 2. Verbatim poem & signature + zero blur rule
assert(config.poem.lines.includes('عن الملل لا تغشّى روحك ودارك'), 'Missing poem line 1');
assert(config.poem.lines.includes('أزهم منصة فشار وودّع الضيقة'), 'Missing poem line 2');
assert.equal(config.poem.signature, 'شاعر منصة فشار', 'Poem signature mismatch');
assert.match(read('assets/v2/fs-hero-poem.css'), /\.fs-poem-line[\s\S]*filter:\s*none\s*!important/, 'Poem must enforce zero blur');

// 3. Reviews hidden by default
assert.equal(config.features.showReviews, false, 'Reviews must be hidden by default');
assert.match(storeHtml, /<section id="reviews"[^>]*\bhidden\b/, 'Reviews section must have hidden attribute by default');

// 4. All 5 plans & 4 live site tabs present
assert.equal(config.plans.length, 5, 'Must have 5 plans');
assert.equal(config.liveSiteTabs.length, 4, 'Must have 4 live site preview tabs');

// 5. No physical left/right CSS properties in V2 stylesheets
const cssFiles = [
  'assets/v2/fs-tokens.css',
  'assets/v2/fs-base.css',
  'assets/v2/fs-hero-poem.css',
  'assets/v2/fs-storefront.css',
  'assets/v2/fs-showcase-trust.css',
  'assets/v2/fs-admin-v2.css'
];
const physicalRe = /(^|[;\s{])(margin-left|margin-right|padding-left|padding-right|border-left|border-right|\bleft\s*:|\bright\s*:|text-align\s*:\s*(left|right))/m;
for (const f of cssFiles) {
  const css = read(f);
  assert(!physicalRe.test(css), `Physical left/right CSS found in ${f}`);
}

// 6. All referenced local image assets exist on disk
const assetPaths = new Set([
  ...config.heroPosters.map((p) => p.src),
  ...config.librarySample.map((p) => p.src),
  ...config.plans.map((p) => p.art),
  ...config.liveSiteTabs.flatMap((t) => [t.desktopSrc, t.mobileSrc]),
  ...config.deviceStageTabs.flatMap((t) => [t.tvSrc, t.ipadSrc, t.phoneSrc])
]);
for (const asset of assetPaths) {
  const rel = asset.replace(/^\//, '');
  assert(existsSync(join(root, rel)), `Missing referenced asset: ${rel}`);
}

// 7. Admin V2 sanity checks
assert(adminHtml.includes('معاينة المتجر'), 'Admin missing Store Preview link');
assert(adminHtml.includes('fs-theme-init.js'), 'Admin missing anti-FOUC theme init');

console.log('PASS: Fushar V2 section order, poem verbatim/no-blur, hidden reviews, RTL logical CSS, and all local assets verified.');
