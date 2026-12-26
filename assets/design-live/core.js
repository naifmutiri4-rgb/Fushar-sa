/* فشار — النواة: البيانات والحالة والنوافذ والتنقل. كل ملف ثاني يسجل نفسه في F.inits */
window.F = window.F || {};
(function(){
  const F = window.F;
  F.inits = F.inits || [];
  F.onOpen = F.onOpen || {};
  F.onClose = F.onClose || {};
  F.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  F.$ = (s, r) => (r || document).querySelector(s);
  F.$$ = (s, r) => [...(r || document).querySelectorAll(s)];
  F.esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  F.icon = n => `<svg class="icon" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  F.fmt = n => Number(n).toLocaleString('en-US', {maximumFractionDigits: 2});

  const catalog = JSON.parse(document.getElementById('store-config').textContent);
  F.catalog = catalog;
  const names = ['شهر','3 أشهر','6 أشهر','سنة','سنة + 3 أشهر'];
  const prices = catalog.prices[5] || [];
  const discount = Number(catalog.offers[5]?.percent || 0);
  F.PKGS = [1,3,6,12,15].flatMap((months, index) => {
    if (prices[index] == null) return [];
    const price = Math.round(prices[index] * (100 - discount)) / 100;
    return [{ id:'p' + months, months, name:names[index], price, best:months === 15 }];
  });
  F.pkg = id => F.PKGS.find(p => p.id === id) || F.PKGS[0];
  F.full = p => (F.PKGS.find(plan => plan.months === 1)?.price ?? p.price / p.months) * p.months;
  F.savePct = p => Math.round((1 - p.price / F.full(p)) * 100);
  // التوفير نحسبه بالشهر بس. perDay باقي لملفات قديمة، لا تستخدمه
  F.perDay = p => (p.price / (p.months * 30)).toFixed(2);
  F.perMonth = p => Math.round(p.price / p.months * 10) / 10;
  F.monthSave = p => Math.max(0, Math.round(((F.PKGS.find(plan => plan.months === 1)?.price ?? p.price / p.months) - F.perMonth(p)) * 10) / 10);
  F.monthTxt = p => p.months > 1 ? 'يطلع الشهر بـ ' + F.fmt(F.perMonth(p)) + ' ر.س' : 'دفعة وحدة لشهر كامل';
  F.HEART = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>';
  // شارة زاوية الكرت: الأوفر، أو نسبة الخصم، أو تفعيل فوري للشهر
  F.cardBadge = p => p.best ? 'الأوفر' : F.savePct(p) > 0 ? 'خصم ' + F.savePct(p) + '%' : 'تفعيل فوري';
  F.saveTxt = p => F.monthSave(p) > 0 ? 'توفّر ' + F.fmt(F.monthSave(p)) + ' ر.س بالشهر' : '';

  const preferencesKey = 'fushar-storefront-preferences';
  F.state = {kind:'new', recent:[], favorites:[]};
  try {
    const saved = JSON.parse(localStorage.getItem(preferencesKey) || '{}');
    F.state.recent = Array.isArray(saved.recent) ? saved.recent.filter(value => typeof value === 'string').slice(0, 5) : [];
    F.state.favorites = Array.isArray(saved.favorites) ? saved.favorites.filter(id => F.PKGS.some(plan => plan.id === id)) : [];
  } catch {}
  F.persist = () => {
    try {
      localStorage.setItem(preferencesKey, JSON.stringify({recent:F.state.recent, favorites:F.state.favorites}));
    } catch {}
  };
  /* أحداث بسيطة */
  const bus = {};
  F.on = (e, fn) => (bus[e] = bus[e] || []).push(fn);
  F.emit = (e, d) => (bus[e] || []).forEach(fn => fn(d));

  F.changed = () => {
    let count = 0;
    try {
      const items = JSON.parse(localStorage.getItem('fashar-cart') || '[]');
      if (Array.isArray(items)) {
        count = items.reduce((total, item) => total + Math.min(9, Math.max(0, Number(item?.q) || 0)), 0);
      }
    } catch {}
    F.$$('[data-count]').forEach(badge => {
      badge.textContent = String(count);
      badge.classList.toggle('has', count > 0);
    });
  };
  addEventListener('pageshow', F.changed);
  addEventListener('storage', event => { if (event.key === 'fashar-cart') F.changed(); });
  F.addToCart = (id, qty = 1) => {
    F.addPlans(new Map([[id, qty]]));
  };
  F.addPlans = counts => {
    const items = [...counts].filter(([id, qty]) => F.PKGS.some(plan => plan.id === id) && Number.isInteger(qty) && qty >= 1 && qty <= 9);
    if (!items.length || items.length !== counts.size) return;
    window.openCommerce('add-' + items.map(([id, qty]) => id + '-' + qty).join(','));
  };
  /* الإشعارات */
  F.toast = (msg, opt = {}) => {
    const box = F.$('#toasts'), t = document.createElement('div');
    t.className = 'toast';
    t.innerHTML = (opt.icon ? F.icon(opt.icon) : '') + '<span></span>' + (opt.action ? '<button type="button"></button>' : '');
    t.querySelector('span').textContent = msg;
    if (opt.action) { const b = t.querySelector('button'); b.textContent = opt.action.label; b.onclick = () => { opt.action.fn(); bye(); }; }
    box.append(t);
    while (box.children.length > 3) box.firstElementChild.remove();
    const bye = () => { t.classList.add('bye'); setTimeout(() => t.remove(), 320); };
    setTimeout(bye, opt.ms || 3400);
  };

  /* النوافذ: dialog#dlg-NAME
     كل نافذة تحفظ مؤقت إغلاقها: لو انفتحت وهي تتسكر نلغي الإغلاق،
     ولو انفتحت نافذة ثانية وهذي تتسكر نخلص إغلاقها أول عشان التركيز يرجع صح */
  const finish = d => {
    if (!d._fxClose) return;
    clearTimeout(d._fxClose); d._fxClose = 0;
    d._fxDone = d._fxSeq;
    if (d.open) d.close();
    const n = d.id.slice(4);
    if (F.onClose[n]) F.onClose[n](d);
  };
  // لو المتصفح سكّر النافذة بنفسه (مثلاً Esc مرتين في كروم) نسوي نفس التنظيف
  const nativeClosed = d => {
    if (d.open || d._fxDone === d._fxSeq) return;
    clearTimeout(d._fxClose); d._fxClose = 0;
    cancelAnimationFrame(d._fxRaf); d._fxRaf = 0;
    d._fxDone = d._fxSeq;
    d.classList.remove('open');
    const n = d.id.slice(4);
    if (F.onClose[n]) F.onClose[n](d);
  };
  F.open = (name, opts = {}) => {
    if (name === 'pkg' && opts.title) {
      const title = F.titleById(opts.title);
      const panel = F.$('#dlg-title');
      if (title && panel) {
        F.$('#title-preview-name').textContent = title.title;
        F.$('#title-preview-meta').textContent = title.genre;
        F.$('#title-preview-poster').src = title.img;
        return F.open('title');
      }
    }
    if (name === 'pkg') {
      const plan = F.pkg(opts.id);
      if (plan) F.selectProduct?.(plan.id);
      return;
    }
    if (name === 'cart' || name === 'account') return window.openCommerce(name);
    const d = F.$('#dlg-' + name);
    if (!d) return;
    F.$$('dialog').forEach(x => { if (x !== d && x._fxClose) finish(x); });
    if (d._fxClose) { clearTimeout(d._fxClose); d._fxClose = 0; }
    if (F.onOpen[name]) F.onOpen[name](opts, d);
    if (!d.open) { d._fxSeq = (d._fxSeq || 0) + 1; d.showModal(); }
    cancelAnimationFrame(d._fxRaf);
    d._fxRaf = requestAnimationFrame(() => { d._fxRaf = requestAnimationFrame(() => { d._fxRaf = 0; if (d.open && !d._fxClose) d.classList.add('open'); }); });
  };
  F.close = name => {
    const d = typeof name === 'string' ? F.$('#dlg-' + name) : name;
    if (!d || !d.open || d._fxClose) return;
    cancelAnimationFrame(d._fxRaf); d._fxRaf = 0;
    d.classList.remove('open');
    d._fxClose = setTimeout(() => { d._fxClose = -1; finish(d); }, F.reduced ? 0 : 320);
  };

  /* الظهور عند التمرير */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), {threshold: .15, rootMargin: '0px 0px -40px 0px'});
  F.reveal = root => F.$$('.rv:not(.in),[data-inview]:not(.in)', root).forEach(el => io.observe(el));

  /* التنقل بالـ hash: صفحات منفصلة أو أقسام الرئيسية */
  /* الصفحات المنفصلة: أي وحدة تقدر تضيف صفحتها بـ F.addPage('name') قبل التشغيل */
  const PAGES = F.PAGES = ['products', 'product', 'compare', 'apple-tv', 'smart-tv', 'terms', 'refund', 'privacy'];
  F.addPage = name => { if (!PAGES.includes(name)) PAGES.push(name); };
  F.route = () => {
    let h = '';
    try { h = decodeURIComponent(location.hash.slice(1)); } catch (e) { h = location.hash.slice(1); }
    // رابط لبند داخل صفحة منفصلة (مثل #refund-2): نفتح الصفحة وننزل للبند
    const inner = h && !PAGES.includes(h) ? document.getElementById(h) : null;
    const host = inner && inner.closest('main.page');
    const pg = PAGES.includes(h) ? h : host ? host.id.slice(3) : '';
    const isPage = !!pg;
    F.$('#home').hidden = isPage;
    F.$$('main.page').forEach(m => m.hidden = m.id !== 'pg-' + pg);
    if (isPage) {
      scrollTo({top: 0});
      F.reveal(F.$('#pg-' + pg));
      if (pg === 'compare' && F.animateBars) F.animateBars();
      F.emit('page', pg);
      if (host) requestAnimationFrame(() => inner.scrollIntoView({behavior: 'auto', block: 'start'}));
    } else if (h) {
      const el = document.getElementById(h);
      if (el) requestAnimationFrame(() => el.scrollIntoView({behavior: F.reduced ? 'auto' : 'smooth'}));
    } else scrollTo({top: 0, behavior: F.reduced ? 'auto' : 'smooth'});
    F.$$('.nav a').forEach(a => a.classList.toggle('cur', a.getAttribute('href') === '#' + h));
  };

  function boot() {
    // نقرات عامة
    document.addEventListener('click', e => {
      const t = e.target.closest('[data-open],[data-pkg],[data-close],[data-wa],[data-go]');
      if (!t) return;
      if (t.dataset.open) F.open(t.dataset.open);
      else if (t.dataset.pkg) F.open('pkg', {id: t.dataset.pkg});
      else if (t.hasAttribute('data-close')) F.close(t.closest('dialog'));
      else if (t.hasAttribute('data-wa')) { const number = F.catalog.contact?.whatsapp; if (/^\d{8,15}$/.test(number || '')) location.href = 'https://wa.me/' + number; else location.href = '/#faq'; }
      else if (t.dataset.go === 'home') { e.preventDefault(); history.pushState(null, '', location.pathname); F.route(); }
    });
    F.$$('dialog').forEach(d => {
      d.addEventListener('cancel', e => { e.preventDefault(); F.close(d); });
      d.addEventListener('close', () => nativeClosed(d));
      // نسكّر بالضغط على الخلفية بس لو الضغطة بدأت عليها، عشان سحب تحديد نص من حقل ما يسكّر النافذة
      let downOnBackdrop = false;
      d.addEventListener('pointerdown', e => { downOnBackdrop = e.target === d; });
      d.addEventListener('click', e => { if (e.target === d && downOnBackdrop) F.close(d); downOnBackdrop = false; });
    });
    const whatsapp = String(F.catalog.contact?.whatsapp || '').trim();
    const support = F.$('.pc-help');
    if (support) {
      if (/^\d{8,15}$/.test(whatsapp)) {
        const link = document.createElement('a');
        link.className = 'pc-wa';
        link.href = 'https://wa.me/' + whatsapp;
        link.textContent = 'كلمنا واتساب';
        support.querySelector('button')?.replaceWith(link);
      } else {
        support.remove();
      }
    }
    const help = F.$('#faq-support');
    if (help) {
      if (/^\d{8,15}$/.test(whatsapp)) help.querySelector('a').href = 'https://wa.me/' + whatsapp;
      else help.remove();
    }
    F.$('#title-preview-plans')?.addEventListener('click', () => F.close('title'));
    // أسعار عامة في أي مكان
    F.$$('[data-price]').forEach(el => {
      const plan = F.PKGS.find(p => p.id === el.dataset.price);
      if (plan) { el.textContent = F.fmt(plan.price); const card = el.closest('.price,.hp-plan'); if (card) card.hidden = false; }
    });
    F.$$('[data-save]').forEach(el => el.textContent = F.pkg(el.dataset.save) ? F.saveTxt(F.pkg(el.dataset.save)) : '');
    F.$$('[data-day]').forEach(el => el.textContent = F.pkg(el.dataset.day) ? F.monthTxt(F.pkg(el.dataset.day)) : '');
    // الهيدر عند التمرير
    const top = F.$('#top');
    addEventListener('scroll', () => top.classList.toggle('on', scrollY > 8), {passive: true});
    // الوحدات
    if (!F.PKGS.length) document.getElementById('plans').textContent = 'الباقات غير متاحة حالياً.';
    if (F.renderPages) F.renderPages(F.PKGS);
    F.inits.forEach(fn => { try { fn(F); } catch (err) { console.error(err); } });
    F.changed();
    F.reveal(document);
    addEventListener('hashchange', F.route);
    F.route();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
