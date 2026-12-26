/* فشار — kit-load
   1. الرئيسية: هيكل يلمع مكان صور الواجهة والشريط والباقات لين تحمّل (حد أقصى 1.2 ثانية)
   2. الصفحات الداخلية: شريط تقدم فوق ودوّارة فشار في النص لثواني بسيطة، بعدها تبان الصفحة
   3. قائمة طلباتي بأربع حالات: تتحمّل، فاضية، فشلت مع إعادة المحاولة، ممتلية
   4. بعد الدفع: وقت الطلب ووش تقدر تغيّر لين متى */
(function () {
  'use strict';
  const F = window.F;
  if (!F) return;
  const CAP = 1200;

  /* ───────── 1. هيكل الرئيسية ───────── */
  function homeSkeleton() {
    const home = F.$('#home');
    if (!home) return;
    // الملصقات في الرف لها لمعة من kit-ui (.pimg)، هنا بس الجدار والشريط وصور الباقات
    const imgs = F.$$('#wallArt img, #reelRows img, #plans img.plan-img');
    const ready = i => i.complete && i.naturalWidth > 0;
    const finish = img => {
      if (!img.classList.contains('kd-sk')) return;
      img.classList.remove('kd-sk');
      if (!F.reduced) {
        img.classList.add('kd-in');
        setTimeout(() => img.classList.remove('kd-in'), 450);
      }
    };
    const onDone = e => finish(e.currentTarget);
    const start = list => {
      list = list.filter(i => !ready(i) && !i.classList.contains('kd-sk'));
      if (!list.length) return;
      list.forEach(i => {
        i.classList.add('kd-sk');
        i.addEventListener('load', onDone, {once: true});
        i.addEventListener('error', onDone, {once: true});
      });
      // ما نخلي الهيكل أكثر من 1.2 ثانية، الصورة تكمل تحميلها عادي بعدها
      setTimeout(() => list.forEach(i => i.classList.remove('kd-sk')), CAP);
    };
    // ننتظر لحظة قبل ما نحط اللمعة، عشان الصور اللي في الكاش تطلع على طول بدون وميض
    const eager = imgs.filter(i => i.loading !== 'lazy');
    const lazy = imgs.filter(i => i.loading === 'lazy');
    setTimeout(() => start(eager), 90);
    if (!lazy.length) return;
    // صور الباقات تتحمّل لما تقرب من الشاشة، فهيكلها يبدأ وقتها
    if (!('IntersectionObserver' in window)) { start(lazy); return; }
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      const img = e.target;
      setTimeout(() => start([img]), 90);
    }), {rootMargin: '200px 0px'});
    lazy.forEach(i => io.observe(i));
  }

  /* ───────── 2. مؤشر تحميل الصفحات الداخلية ───────── */
  const LONG = ['products', 'product', 'orders', 'me', 'ui', 'blog', 'links', 'start'];
  let bar = null, veil = null, busyPg = null, timer = 0, last = '';
  function loaderBuild() {
    bar = document.createElement('div');
    bar.className = 'kd-bar';
    bar.setAttribute('aria-hidden', 'true');
    bar.innerHTML = '<i></i>';
    veil = document.createElement('div');
    veil.className = 'kd-veil';
    veil.setAttribute('role', 'status');
    veil.setAttribute('aria-live', 'polite');
    veil.innerHTML = `<div class="kd-spin" aria-hidden="true"><svg class="kd-ring" viewBox="0 0 64 64"><circle cx="32" cy="32" r="28"/><circle class="kd-arc" cx="32" cy="32" r="28"/></svg><svg class="kd-corn" viewBox="0 0 48 48"><use href="#i-corn"/></svg></div><span class="kd-sr"></span>`;
    document.body.append(bar, veil);
  }
  function loaderEnd(instant) {
    clearTimeout(timer); timer = 0;
    if (busyPg) {
      const m = busyPg;
      m.classList.remove('kd-busy');
      m.removeAttribute('aria-busy');
      if (!instant && !F.reduced) {
        m.classList.add('kd-shown');
        setTimeout(() => m.classList.remove('kd-shown'), 420);
      }
      busyPg = null;
    }
    if (bar) { bar.classList.remove('go'); bar.classList.add('end'); setTimeout(() => bar.classList.remove('end'), 380); }
    if (veil) { veil.classList.remove('on'); F.$('.kd-sr', veil).textContent = ''; }
  }
  function loaderStart(pg) {
    const m = F.$('#pg-' + pg);
    if (!m) return;
    if (busyPg && busyPg !== m) { busyPg.classList.remove('kd-busy'); busyPg.removeAttribute('aria-busy'); }
    clearTimeout(timer);
    busyPg = m;
    // ما نستخدم hidden: الصفحة موجودة وتشتغل، بس شفافة لين يخلص المؤشر
    m.classList.remove('kd-shown');
    m.classList.add('kd-busy');
    m.setAttribute('aria-busy', 'true');
    bar.classList.remove('end', 'go'); void bar.offsetWidth; bar.classList.add('go');
    veil.classList.add('on');
    F.$('.kd-sr', veil).textContent = 'نجهّز الصفحة…';
    const ms = F.reduced ? 200 : LONG.includes(pg) ? 440 : 320;
    timer = setTimeout(() => loaderEnd(false), ms);
  }
  function pageLoader() {
    loaderBuild();
    F.on('page', pg => {
      // نفس الصفحة (مثل رابط لبند داخلها) ما تحتاج مؤشر ثاني
      if (pg === last) return;
      last = pg;
      loaderStart(pg);
    });
    // الرجوع للرئيسية يلغي أي مؤشر شغّال
    const home = F.$('#home');
    if (home) new MutationObserver(() => {
      if (!home.hidden) { last = ''; loaderEnd(true); }
    }).observe(home, {attributes: true, attributeFilter: ['hidden']});
  }

  /* ───────── 3. قائمة طلباتي: أربع حالات ───────── */
  const STATES = [['load', 'تتحمّل'], ['empty', 'فاضية'], ['err', 'فشلت'], ['full', 'ممتلية']];
  const skRow = i => `<div class="kd-srow" style="--i:${i}"><i class="kd-b kd-pic"></i><span class="kd-lines"><i class="kd-b w5"></i><i class="kd-b w8"></i></span><i class="kd-b kd-pill"></i><i class="kd-b kd-amt"></i><i class="kd-b kd-btn"></i></div>`;
  const SVG_BOX = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M10 24 32 12l22 12v22L32 58 10 46z"/><path d="M10 24l22 12 22-12M32 36v22"/></svg>';
  const SVG_CLOUD = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M20 46h26a10 10 0 0 0 0-20 14 14 0 0 0-27-3A11 11 0 0 0 20 46z"/><path d="m27 31 10 10M37 31 27 41"/></svg>';
  function ordersStates() {
    const page = F.$('#pg-orders'), hist = page && F.$('.ks-hist', page), list = F.$('#ksOList');
    if (!hist || !list) return;
    const head = F.$('.ks-hhead', hist);
    const tools = document.createElement('div');
    tools.className = 'kd-otools';
    tools.innerHTML = `<button type="button" class="btn ghost sm kd-ref" data-kd-ref>${F.icon('bolt')}<span>حدّث القائمة</span></button>
      <div class="kd-demo" role="group" aria-label="جرّب حالات القائمة"><span>جرّب الحالات:</span>${STATES.map(s => `<button type="button" data-kd-st="${s[0]}" aria-pressed="${s[0] === 'full'}">${s[1]}</button>`).join('')}</div>`;
    const panel = document.createElement('div');
    panel.className = 'kd-ost';
    panel.setAttribute('aria-live', 'polite');
    (head || list).after(tools);
    list.before(panel);
    let t = 0, state = 'full';
    const press = s => F.$$('[data-kd-st]', tools).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.kdSt === s)));
    const focusHead = () => { const h = F.$('h3', panel); if (h) h.focus({preventScroll: true}); };
    function set(s, opt) {
      opt = opt || {};
      clearTimeout(t);
      state = s;
      press(s);
      hist.removeAttribute('aria-busy');
      F.$('[data-kd-ref]', tools).disabled = s === 'load';
      if (s === 'full') {
        delete hist.dataset.kdState;
        panel.innerHTML = '';
        if (opt.user) {
          // نعيد رسم الصفوف عشان تطلع بحركتها، بدون ما نغيّر الفلتر
          const f = F.$('.ks-ofilt input:checked', hist);
          if (f) f.dispatchEvent(new Event('change', {bubbles: true}));
          F.reveal(hist);
        }
        return;
      }
      hist.dataset.kdState = s;
      if (s === 'load') {
        hist.setAttribute('aria-busy', 'true');
        panel.innerHTML = `<p class="kd-sr">نجيب طلباتك…</p><div class="kd-skl">${[0, 1, 2, 3].map(skRow).join('')}</div><div class="kd-sfoot"><i class="kd-b w3"></i></div>`;
        t = setTimeout(() => set(opt.then || 'full', {user: true}), F.reduced ? 400 : 1000);
      } else if (s === 'empty') {
        panel.innerHTML = `<div class="kd-es"><span class="kd-esic">${SVG_BOX}</span>
          <h3 tabindex="-1">ما عندك طلبات للحين</h3>
          <p>أول ما تدفع، يظهر طلبك هنا وكوده يوصلك فوري في ثواني على الواتساب والإيميل.</p>
          <a class="btn" href="#products">${F.icon('grid')}اختر باقتك</a></div>`;
        if (opt.user) focusHead();
      } else if (s === 'err') {
        panel.innerHTML = `<div class="kd-es kd-err" role="alert"><span class="kd-esic">${SVG_CLOUD}</span>
          <h3 tabindex="-1">ما قدرنا نجيب طلباتك</h3>
          <p>طلباتك محفوظة عندنا وما راح منها شي. الاتصال انقطع بس، شيّك على النت وجرّب مرة ثانية.</p>
          <button type="button" class="btn" data-kd-retry>${F.icon('bolt')}جرّب مرة ثانية</button></div>`;
        if (opt.user) focusHead();
      }
    }
    tools.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.hasAttribute('data-kd-ref')) set('load', {then: 'full'});
      else if (b.dataset.kdSt === 'load') set('load', {then: 'full'});
      else if (b.dataset.kdSt) set(b.dataset.kdSt, {user: true});
    });
    panel.addEventListener('click', e => {
      if (e.target.closest('[data-kd-retry]')) {
        set('load', {then: 'full'});
        const r = F.$('[data-kd-ref]', tools); if (r && !r.disabled) r.focus({preventScroll: true});
      }
    });
    // تغيير الفلتر يرجّع القائمة الحقيقية
    hist.addEventListener('change', e => { if (e.target.name === 'ksOf' && state !== 'full' && state !== 'load') set('full'); });
    F.on('page', pg => { if (pg !== 'orders' && state !== 'full') set('full'); });
    const home = F.$('#home');
    if (home) new MutationObserver(() => { if (!home.hidden && state !== 'full') set('full'); }).observe(home, {attributes: true, attributeFilter: ['hidden']});
  }

  /* ───────── 4. بعد الدفع: وقت الطلب ووش تقدر تغيّر ───────── */
  const clock = d => {
    let h = d.getHours();
    const m = String(d.getMinutes()).padStart(2, '0'), pm = h >= 12;
    h = h % 12 || 12;
    return h + ':' + m + (pm ? ' م' : ' ص');
  };
  function afterPay() {
    const body = F.$('#cartBody');
    if (!body) return;
    let at = null;
    const add = () => {
      const pnl = body.firstElementChild;
      if (!pnl || pnl.dataset.step !== '3') { at = null; return; }
      const ok = F.$('.ok', pnl);
      if (!ok || F.$('.kd-after', ok)) return;
      at = at || new Date();
      const anchor = F.$('.cx-no', ok) || F.$('.cx-okt', ok);
      if (!anchor) return;
      anchor.insertAdjacentHTML('afterend', `<ul class="kd-after">
        <li>${F.icon('check')}<span>انطلب اليوم الساعة <b>${F.esc(clock(at))}</b></span></li>
        <li>${F.icon('shield')}<span>تقدر تلغيه وترجع فلوسك كاملة لين ما تفعّل الكود. <a href="#refund" data-close>شروط الاسترجاع</a></span></li>
      </ul>`);
    };
    new MutationObserver(add).observe(body, {childList: true});
    add();
  }

  F.inits.push(() => {
    [homeSkeleton, pageLoader, ordersStates, afterPay].forEach(fn => {
      try { fn(); } catch (err) { console.error('kit-load', fn.name, err); }
    });
  });
})();

/* الصور: كل صورة يبان مكانها بهيكل يمر عليه ضو لين توصل، وبعدها تظهر بنعومة */
(function () {
  var mark = function (img) {
    if (img.dataset.sk) return;
    img.dataset.sk = '1';
    if (img.complete && img.naturalWidth) return;
    img.classList.add('sk');
    var done = function () { img.classList.add('ld'); };
    img.addEventListener('load', done, {once: true});
    img.addEventListener('error', done, {once: true});
  };
  var scan = function (n) {
    if (n.nodeType !== 1) return;
    if (n.tagName === 'IMG') mark(n);
    else if (n.querySelectorAll) n.querySelectorAll('img').forEach(mark);
  };
  F.inits.unshift(function () {
    scan(document.body);
    if (!window.MutationObserver) return;
    new MutationObserver(function (ms) {
      ms.forEach(function (m) { m.addedNodes.forEach(scan); });
    }).observe(document.body, {childList: true, subtree: true});
  });
})();
