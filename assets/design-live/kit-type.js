/* kit-type: خط ثمانية، تنسيق النصوص، والحركة المتدرجة مع السحب */
window.F = window.F || {};
(function () {
  'use strict';
  const F = window.F;
  F.inits = F.inits || [];

  // اللي نحركه: عناوين وفقرات وكروت وبنود داخل الأقسام والصفحات الداخلية
  const PICK = [
    '.tag', 'h2', 'h3', 'h4', 'p', 'li', 'dt', 'dd', 'blockquote', 'figure', 'details',
    '.card', '.tile', '[class*="-card"]:not([class*="cards"])', '[class*="-tile"]:not([class*="tiles"])', '.btn'
  ].join(',');
  const ROOTS = '#home > .sec, #home > section:not(.hero), main.page';
  // ما نلمس الهيرو وجدار البوسترات والريلز، ولا أي شي عنده نظام ظهور قبل
  const SKIP = '.hero, .reel, .wall, #wallArt, .rv, [data-inview], dialog, header, nav, .tabbar, svg, [aria-hidden="true"], .kt';
  const MAX_STAGGER = 6;

  F.inits.push(F => {
    if (F.reduced || !('IntersectionObserver' in window)) return;
    const html = document.documentElement;
    const mobile = matchMedia('(max-width:720px)').matches;
    const step = mobile ? 60 : 80;

    const done = el => {
      el.classList.add('kt-in');
      // بعد ما يخلص نشيل الكلاسات عشان ترجع حركات العنصر الأصلية (hover وغيره)
      setTimeout(() => { el.classList.remove('kt', 'kt-in'); el.style.removeProperty('--kt-d'); }, 700 + (parseFloat(el.style.getPropertyValue('--kt-d')) || 0));
    };
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { io.unobserve(e.target); done(e.target); }
    }), {threshold: 0.12, rootMargin: '0px 0px -6% 0px'});

    const shown = el => el.getClientRects().length > 0;
    const inView = el => { const r = el.getBoundingClientRect(); return r.top < innerHeight * 0.95; };

    const scan = root => {
      if (!root || !shown(root)) return;
      const els = [];
      root.querySelectorAll(PICK).forEach(el => {
        if (el.closest(SKIP) || el.querySelector('.rv,[data-inview]')) return;
        // عنصر داخل عنصر ثاني مختار: نحرك الأب بس
        for (const p of els) if (p.contains(el)) return;
        if (!shown(el)) return;
        // عناصر داخل شريط يتمرر بالعرض ما نخفيها، عشان ما تبقى باهتة لين يسحبها
        const ox = getComputedStyle(el.parentElement).overflowX;
        if (ox === 'auto' || ox === 'scroll') return;
        els.push(el);
      });
      const idx = new Map();
      els.forEach(el => {
        // العناصر اللي في الشاشة وقت التحميل أو وقت فتح الصفحة تبقى ظاهرة على طول
        if (inView(el)) return;
        const par = el.parentElement;
        const i = idx.has(par) ? idx.get(par) + 1 : 0;
        idx.set(par, i);
        el.classList.add('kt');
        el.style.setProperty('--kt-d', Math.min(i, MAX_STAGGER) * step + 'ms');
        io.observe(el);
      });
    };

    html.classList.add('kt-on');
    F.$$(ROOTS).forEach(scan);
    if (F.on) F.on('page', pg => requestAnimationFrame(() => scan(document.getElementById('pg-' + pg))));

    // لو أحد وصل لعنصر بالكيبورد أو رابط داخلي، نظهره على طول
    document.addEventListener('focusin', e => {
      const el = e.target.closest && e.target.closest('.kt:not(.kt-in)');
      if (el) { io.unobserve(el); done(el); }
    });
    addEventListener('hashchange', () => setTimeout(() => {
      F.$$('.kt:not(.kt-in)').forEach(el => { if (inView(el) && el.getBoundingClientRect().bottom > 0) { io.unobserve(el); done(el); } });
    }, 50));
    addEventListener('beforeprint', () => F.$$('.kt').forEach(done));
  });
})();
