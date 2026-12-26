/* فشار — تصميم المنتجات: صفحة المتجر (#products) وصفحة تفاصيل الباقة (#product) */
(function () {
  const F = window.F;
  let uid = 0;
  const KEY = 'fushar-prod';
  const motion = () => !F.reduced;

  /* ألوان كل باقة: نفس هوية فشار بدرجات مختلفة */
  const TONE = {
    p1:  {a: '#2A2160', b: '#6E57D9', k: '#AB94FF'},
    p3:  {a: '#1E2257', b: '#4B5BD6', k: '#9DB2FF'},
    p6:  {a: '#2B1F55', b: '#8A5CF0', k: '#C9B6FF'},
    p12: {a: '#16202E', b: '#3E6B3A', k: '#DAFF55'},
    p15: {a: '#120F22', b: '#4B2BD6', k: '#DAFF55'}
  };
  const BADGE = {p15: 'الأوفر'};

  F.prodId = 'p15';
  try { const s = sessionStorage.getItem(KEY); if (s && F.PKGS.some(p => p.id === s)) F.prodId = s; } catch (e) {}
  const setProd = id => { F.prodId = id; try { sessionStorage.setItem(KEY, id); } catch (e) {} };

  /* ---------- رسومات أصلية للباقة ---------- */
  function tvShot(p) {
    const i = 'pt' + (++uid) + '_', t = TONE[p.id] || TONE.p1;
    const ps = (F.TITLES || []).slice(0, 3).map((x, n) =>
      `<image x="${58 + n * 66}" y="112" width="58" height="87" preserveAspectRatio="xMidYMid slice" href="${F.esc(x.img)}"/>`).join('');
    return `<svg viewBox="0 0 300 400" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
<defs><linearGradient id="${i}r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1A1631"/><stop offset="1" stop-color="#0B0916"/></linearGradient>
<radialGradient id="${i}gl" cx=".5" cy=".38" r=".6"><stop offset="0" stop-color="${t.k}" stop-opacity=".28"/><stop offset="1" stop-color="${t.k}" stop-opacity="0"/></radialGradient></defs>
<rect width="300" height="400" fill="url(#${i}r)"/><rect width="300" height="400" fill="url(#${i}gl)"/>
<rect x="34" y="70" width="232" height="148" rx="10" fill="#05040B" stroke="#3A335F" stroke-width="3"/>
<rect x="42" y="78" width="216" height="132" rx="5" fill="#120F22"/>
<text x="246" y="100" text-anchor="end" font-family="Alexandria, sans-serif" font-size="11" font-weight="700" fill="#F8F7FF" direction="rtl">جديد الليلة</text>${ps}
<rect x="138" y="218" width="24" height="26" fill="#2F2953"/><rect x="104" y="242" width="92" height="7" rx="3.5" fill="#2F2953"/>
<path d="M0 330 C80 300 220 300 300 330 V400 H0Z" fill="#221D3F"/>
<g transform="translate(150 318)"><rect x="-70" y="-14" width="140" height="44" rx="22" fill="#221D3F" stroke="#3A335F"/><text y="14" text-anchor="middle" font-family="Alexandria, sans-serif" font-size="14" font-weight="700" fill="#F8F7FF" direction="rtl">على التلفزيون</text></g>
</svg>`;
  }

  function phoneShot(p) {
    const i = 'pp' + (++uid) + '_', t = TONE[p.id] || TONE.p1;
    return `<svg viewBox="0 0 300 400" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
<defs><linearGradient id="${i}b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${t.a}"/><stop offset="1" stop-color="${t.b}"/></linearGradient></defs>
<rect width="300" height="400" fill="url(#${i}b)"/>
<g transform="rotate(-8 150 200)"><rect x="88" y="44" width="124" height="252" rx="22" fill="#05040B"/><rect x="95" y="51" width="110" height="238" rx="16" fill="#120F22"/>
<rect x="132" y="58" width="36" height="8" rx="4" fill="#05040B"/>
<rect x="104" y="84" width="92" height="20" rx="10" fill="#ff4d6d"/><text x="150" y="98" text-anchor="middle" font-family="Alexandria, sans-serif" font-size="11" font-weight="700" fill="#fff" direction="rtl">مباشر الحين</text>
<circle cx="124" cy="140" r="15" fill="#AB94FF"/><circle cx="176" cy="140" r="15" fill="#DAFF55"/>
<text x="150" y="146" text-anchor="middle" font-family="Alexandria, sans-serif" font-size="18" font-weight="900" fill="#F8F7FF">2 - 1</text>
<text x="150" y="176" text-anchor="middle" font-family="Alexandria, sans-serif" font-size="10" fill="#C7C2E4" direction="rtl">الدقيقة 78</text>
<g fill="#221D3F"><rect x="104" y="192" width="92" height="12" rx="6"/><rect x="104" y="212" width="70" height="12" rx="6"/><rect x="104" y="232" width="82" height="12" rx="6"/></g>
<rect x="104" y="256" width="92" height="22" rx="11" fill="#DAFF55"/><text x="150" y="271" text-anchor="middle" font-family="Alexandria, sans-serif" font-size="10" font-weight="700" fill="#120F22" direction="rtl">كمّل المشاهدة</text></g>
<g transform="translate(150 344)"><rect x="-62" y="-14" width="124" height="44" rx="22" fill="#120F22" fill-opacity=".55"/><text y="14" text-anchor="middle" font-family="Alexandria, sans-serif" font-size="14" font-weight="700" fill="#F8F7FF" direction="rtl">وعلى الجوال</text></g>
</svg>`;
  }

  function inShot(p) {
    const i = 'pi' + (++uid) + '_', t = TONE[p.id] || TONE.p1;
    const items = [['رياضة', '#DAFF55'], ['أفلام', '#AB94FF'], ['مسلسلات', '#9DB2FF'], ['أطفال', '#FFC83D'], ['وثائقي', '#7EE0B5'], ['مباشر', '#ff7d93']];
    const tiles = items.map(([n, c], k) => {
      const x = 32 + (k % 2) * 124, y = 96 + Math.floor(k / 2) * 84;
      return `<rect x="${x}" y="${y}" width="112" height="72" rx="16" fill="#F8F7FF" fill-opacity=".08" stroke="#F8F7FF" stroke-opacity=".12"/><circle cx="${x + 88}" cy="${y + 24}" r="9" fill="${c}"/><text x="${x + 96}" y="${y + 56}" text-anchor="end" font-family="Alexandria, sans-serif" font-size="15" font-weight="700" fill="#F8F7FF" direction="rtl">${n}</text>`;
    }).join('');
    return `<svg viewBox="0 0 300 400" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
<defs><linearGradient id="${i}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#120F22"/><stop offset="1" stop-color="${t.a}"/></linearGradient></defs>
<rect width="300" height="400" fill="url(#${i}b)"/>
<text x="268" y="60" text-anchor="end" font-family="Alexandria, sans-serif" font-size="20" font-weight="800" fill="#F8F7FF" direction="rtl">وش داخل الباقة</text>${tiles}
</svg>`;
  }

  /* صورة الباقة الحقيقية من متجر فشار */
  const src = (p, big) => '/assets/design-live/img/' + p.id + (big ? '' : '-s') + '.webp';
  const set = p => `srcset="${src(p)} 360w, ${src(p, 1)} 800w"`;
  function photo(p) {
    return `<img class="pv-bg" src="${src(p)}" alt="" aria-hidden="true" loading="lazy" decoding="async"><img class="pv-img" ${set(p)} sizes="(max-width:900px) 92vw, 560px" src="${src(p, 1)}" alt="صورة باقة ${F.esc(p.name)}" decoding="async">`;
  }
  const SHOTS = [['الباقة', photo], ['التلفزيون', tvShot], ['الجوال', phoneShot], ['المحتوى', inShot]];

  /* المدة الثابتة لكل باقة */
  const dur = p => p.months === 1 ? 'شهر واحد' : p.months === 15 ? 'سنة و3 أشهر (15 شهر)' : p.months === 12 ? 'سنة (12 شهر)' : p.months + ' أشهر';

  /* ---------- كرت المنتج ---------- */
  function card(p, k) {
    const save = F.savePct(p), nm = F.esc(p.name);
    return `<article class="pd-card fc rv${p.best ? ' best' : ''}" style="--i:${k}" data-id="${p.id}">
  <a class="fc-pic" href="#product" data-prod="${p.id}" aria-label="تفاصيل باقة ${nm}">
    <img ${set(p)} sizes="(max-width:700px) 46vw, 280px" src="${src(p)}" alt="" width="800" height="800" loading="lazy" decoding="async">
    <span class="fc-badge${p.best ? ' best' : save > 0 ? '' : ' calm'}">${F.esc(F.cardBadge(p))}</span>
  </a>
  <div class="fc-body">
    <h3><a href="#product" data-prod="${p.id}">باقة ${nm}</a></h3>
    <p class="fc-sub">${F.esc(F.monthTxt(p))}</p>
    <p class="fc-price"><b>${F.fmt(p.price)}</b><small>ر.س</small>${save > 0 ? `<s>${F.fmt(F.full(p))}</s>` : ''}</p>
    <p class="fc-save">${save > 0 ? F.esc(F.saveTxt(p)) : 'بدون التزام ولا تجديد'}</p>
  </div>
  <div class="fc-acts">
    <button class="fc-buy" type="button" data-quick="${p.id}" aria-label="أضف باقة ${nm} للسلة"><span class="t1">أضف إلى السلة</span><span class="t2">${F.icon('check')}انضافت</span></button>
    <button type="button" class="fc-fav" aria-pressed="false" aria-label="احفظ باقة ${nm} في المفضلة">${F.HEART}</button>
  </div>
</article>`;
  }

  /* ---------- صفحة المتجر ---------- */
  let sort = 'best';
  function renderStore() {
    const grid = F.$('#pdGrid');
    if (!grid) return;
    const list = F.PKGS.slice();
    if (sort === 'best') list.sort((a, b) => F.perMonth(a) - F.perMonth(b));
    else if (sort === 'short') list.sort((a, b) => a.months - b.months);
    grid.innerHTML = list.map(card).join('');
    F.$$('.pd-sort button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.sort === sort)));
    F.reveal(grid);
  }

  /* ---------- صفحة الباقة ---------- */
  let shot = 0, qty = 1, shown = 0, tw = 0, bar;
  function renderProduct(animate) {
    const box = F.$('#pdView');
    if (!box) return;
    const p = F.pkg(F.prodId), save = F.savePct(p);
    F.$('#pdCrumb').textContent = 'باقة ' + p.name;
    box.innerHTML = `
<div class="pv-grid">
  <div class="pv-gal">
    <div class="pv-stage" id="pvStage">${SHOTS.map((s, k) => `<figure class="pv-shot${k === shot ? ' on' : ''}" data-k="${k}">${s[1](p)}</figure>`).join('')}
      ${BADGE[p.id] ? `<span class="pd-badge${p.best ? ' best' : ''}">${BADGE[p.id]}</span>` : ''}
      <button class="pv-nav prev" type="button" data-shot="-1" aria-label="الصورة السابقة">${F.icon('next')}</button>
      <button class="pv-nav next" type="button" data-shot="1" aria-label="الصورة التالية">${F.icon('prev')}</button>
    </div>
    <div class="pv-thumbs" role="tablist" aria-label="صور الباقة">${SHOTS.map((s, k) =>
      `<button type="button" role="tab" aria-selected="${k === shot}" data-thumb="${k}"><span class="pv-tart">${s[1](p)}</span><small>${s[0]}</small></button>`).join('')}</div>
  </div>
  <div class="pv-info">
    <p class="tag">باقة فشار</p>
    <h1>باقة ${F.esc(p.name)}</h1>
    
    <div class="pv-price">
      <b id="pvAmt">${F.fmt(p.price * qty)}</b><span>ر.س</span>
      ${save > 0 ? `<s>${F.fmt(F.full(p) * qty)} ر.س</s><span class="chip">${F.esc(F.saveTxt(p))}</span>` : ''}
    </div>
    <p class="pv-day">${p.months > 1 ? F.esc(F.monthTxt(p)) + ' · ' : ''}شامل الضريبة</p>
    <ul class="pv-fixed" aria-label="تفاصيل الباقة">
      <li><small>المدة</small><b>${F.esc(dur(p))}</b></li>
      <li><small>الدفع</small><b>مرة وحدة</b></li>
      <li><small>التجديد</small><b>مو تلقائي</b></li>
    </ul>
    <div class="pv-buy" id="pvBuy">
      <div class="pv-qty" aria-label="العدد">
        <button type="button" data-q="1" aria-label="زيادة">${F.icon('plus')}</button>
        <output id="pvQty" aria-live="polite">${qty}</output>
        <button type="button" data-q="-1" aria-label="نقص"${qty <= 1 ? ' disabled' : ''}><span aria-hidden="true">−</span></button>
      </div>
      <button class="btn lime pv-add" type="button" id="pvAdd"><span class="t1">${F.icon('bag')}أضف للسلة</span><span class="t2">${F.icon('check')}انضافت</span></button>
    </div>
    <p class="pv-note">${F.icon('bolt')}كود التفعيل يوصلك على الواتساب والإيميل بعد الدفع.</p>
    <p class="pv-note">${F.icon('tag')}مشترك من قبل؟ جدّد بنفس الباقة ونفس السعر، واختر «تجديد لمشترك سابق» في السلة.</p>
    <ul class="pv-feat">
      <li>${F.icon('tv')}<span><b>القنوات الرياضية والمباريات المباشرة</b>نفس المحتوى في كل الباقات</span></li>
      <li>${F.icon('grid')}<span><b>أفلام ومسلسلات عربية وأجنبية</b>يدخلها جديد كل أسبوع</span></li>
      <li>${F.icon('shield')}<span><b>يشتغل على التلفزيون والجوال والآيباد</b>شاشة وحدة لكل اشتراك</span></li>
    </ul>
    <div class="pv-acc">
      <details open><summary>وش يصير بعد الطلب</summary><ol class="pv-steps"><li>تدفع وتوصلك رسالة فيها كود التفعيل</li><li>تنزّل التطبيق على جهازك</li><li>تحط الكود وتبدأ المشاهدة</li></ol></details>
      <details><summary>الأجهزة</summary><p>شوف طريقة التشغيل على <a href="#apple-tv">Apple TV</a> أو <a href="#smart-tv">التلفزيون الذكي</a>.</p></details>
      <details><summary>الاسترجاع</summary><p>التفاصيل كاملة في <a href="#refund">سياسة الاسترجاع</a>.</p></details>
    </div>
  </div>
</div>
<section class="pv-rel" id="pvRel"><h2>باقات ثانية</h2><div class="pv-rail">${F.PKGS.filter(x => x.id !== p.id).map(card).join('')}</div></section>`;
    shown = p.price * qty;
    if (animate && motion()) box.querySelector('.pv-grid').classList.add('swap');
    F.reveal(box);
    stickyBar(p);
  }

  function setShot(k) {
    const n = SHOTS.length;
    shot = (k + n) % n;
    F.$$('#pvStage .pv-shot').forEach(f => f.classList.toggle('on', +f.dataset.k === shot));
    F.$$('.pv-thumbs [data-thumb]').forEach(b => b.setAttribute('aria-selected', String(+b.dataset.thumb === shot)));
  }

  function tweenPrice() {
    const p = F.pkg(F.prodId), to = p.price * qty, el = F.$('#pvAmt');
    if (!el) return;
    const s = F.$('.pv-price s');
    if (s) s.textContent = F.fmt(F.full(p) * qty) + ' ر.س';
    cancelAnimationFrame(tw);
    if (!motion()) { el.textContent = F.fmt(to); shown = to; return; }
    const from = shown, t0 = performance.now();
    const step = now => {
      const k = Math.min(1, (now - t0) / 420), e = 1 - Math.pow(1 - k, 3);
      el.textContent = F.fmt(Math.round(from + (to - from) * e));
      if (k < 1) tw = requestAnimationFrame(step); else shown = to;
    };
    tw = requestAnimationFrame(step);
  }

  /* شريط الشراء الثابت في الجوال */
  let io;
  function stickyBar(p) {
    bar = F.$('#pvBar');
    if (!bar) return;
    bar.innerHTML = `<span><small>باقة ${F.esc(p.name)}</small><b>${F.fmt(p.price)} ر.س</b></span><button class="btn lime sm" type="button" data-baradd>أضف للسلة</button>`;
    if (io) io.disconnect();
    const buy = F.$('#pvBuy');
    if (!buy || !('IntersectionObserver' in window)) return;
    io = new IntersectionObserver(es => es.forEach(e => bar.classList.toggle('show', !e.isIntersecting && e.boundingClientRect.top < 0)));
    io.observe(buy);
  }

  F.selectProduct = id => {
    setProd(id);
    if (location.hash === '#product') F.route();
    else location.hash = '#product';
  };

  function add(id, quantity) {
    F.addToCart(id, quantity);
  }

  F.inits.push(() => {
    if (!F.PKGS.length) return;
    renderStore();
    F.on('page', pg => {
      if (pg === 'product') { qty = 1; shot = 0; renderProduct(); }
      if (bar && pg !== 'product') bar.classList.remove('show');
    });
    document.addEventListener('click', e => {
      const t = e.target.closest('[data-prod],[data-quick],[data-sort],[data-thumb],[data-shot],[data-q],#pvAdd,[data-baradd],[data-pvrel]');
      if (!t) return;
      if (t.dataset.prod) {
        setProd(t.dataset.prod);
        if (location.hash === '#product') { e.preventDefault(); qty = 1; shot = 0; renderProduct(true); scrollTo({top: 0, behavior: F.reduced ? 'auto' : 'smooth'}); }
      } else if (t.dataset.quick) add(t.dataset.quick, 1, t);
      else if (t.dataset.sort) { sort = t.dataset.sort; renderStore(); }
      else if (t.dataset.thumb) setShot(+t.dataset.thumb);
      else if (t.dataset.shot) setShot(shot + (+t.dataset.shot));
      else if (t.dataset.q) {
        qty = Math.max(1, Math.min(9, qty + (+t.dataset.q)));
        F.$('#pvQty').textContent = qty;
        F.$('.pv-qty [data-q="-1"]').disabled = qty <= 1;
        F.$('.pv-qty [data-q="1"]').disabled = qty >= 9;
        tweenPrice();
      } else if (t.id === 'pvAdd') add(F.prodId, qty, t);
      else if (t.hasAttribute('data-baradd')) add(F.prodId, 1, null);
      else if (t.hasAttribute('data-pvrel')) { const r = F.$('#pvRel'); if (r) { r.scrollIntoView({behavior: F.reduced ? 'auto' : 'smooth', block: 'start'}); const a = F.$('.pd-card a', r); if (a) a.focus({preventScroll: true}); } }
    });
    /* سحب الصور في الجوال */
    let sx = null;
    document.addEventListener('pointerdown', e => { if (e.target.closest('#pvStage') && e.pointerType !== 'mouse') sx = e.clientX; });
    document.addEventListener('pointerup', e => {
      if (sx === null) return;
      const dx = e.clientX - sx; sx = null;
      if (Math.abs(dx) > 40) setShot(shot + (dx > 0 ? 1 : -1));
    });
    /* لمعة تتبع المؤشر على الكروت */
    if (motion() && matchMedia('(pointer:fine)').matches) {
      document.addEventListener('pointermove', e => {
        const a = e.target.closest && e.target.closest('.pd-art');
        if (!a) return;
        const r = a.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        a.style.setProperty('--rx', (-y * 8).toFixed(2) + 'deg');
        a.style.setProperty('--ry', (x * 10).toFixed(2) + 'deg');
        a.style.setProperty('--mx', ((x + .5) * 100).toFixed(1) + '%');
      });
      document.addEventListener('pointerout', e => {
        const a = e.target.closest && e.target.closest('.pd-art');
        if (a && !a.contains(e.relatedTarget)) { a.style.removeProperty('--rx'); a.style.removeProperty('--ry'); }
      });
    }
  });
})();
