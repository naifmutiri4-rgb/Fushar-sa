/* فشار — صفحتا تشغيل Apple TV والتلفزيون الذكي: رسم تلفزيون تتغير شاشته مع كل خطوة */
(function () {
  'use strict';
  const F = window.F;

  /* وش تعرض الشاشة في كل خطوة */
  const FLOW = {
    apple: ['store', 'install', 'code', 'play'],
    smart: ['store', 'install', 'code', 'play', 'help']
  };

  /* أنواع التلفزيونات وتلميحة لكل خطوة */
  const BRANDS = [
    {id: 'samsung', name: 'سامسونج', store: 'Apps', tips: [
      'اضغط زر البيت في الريموت، وروح لـ Apps من الشريط اللي تحت.',
      'البحث تلقاه فوق في صفحة Apps. اكتب الاسم واضغط تثبيت.',
      'تقدر تكتب الأرقام من أزرار الريموت، أو من اللوحة اللي تطلع على الشاشة.',
      'الجودة تتغير من إعدادات التطبيق نفسه، مو من إعدادات التلفزيون.',
      'رقم الموديل في الإعدادات، تحت الدعم، في «حول هذا التلفزيون». وتلقاه بعد على ملصق ورا الشاشة.'
    ]},
    {id: 'lg', name: 'إل جي', store: 'LG Content Store', tips: [
      'اضغط زر البيت وافتح LG Content Store. في الموديلات الجديدة اسمه Apps.',
      'لو ريموتك Magic Remote حرّكه وأشّر على البحث مثل الماوس.',
      'بالـ Magic Remote أشّر على الرقم واضغط العجلة اللي في النص.',
      'إذا الصورة تقطّع نزّل الجودة درجة وجرّب.',
      'رقم الموديل في الإعدادات، تحت الدعم أو «معلومات التلفزيون». وتلقاه بعد على ملصق ورا الشاشة.'
    ]},
    {id: 'android', name: 'أندرويد تي في', store: 'Google Play', tips: [
      'من الشاشة الرئيسية افتح Google Play، أو تبويب التطبيقات.',
      'اضغط زر المايك في الريموت وقل اسم التطبيق. أسرع من الكتابة.',
      'لو الكيبورد ما طلع، اضغط على خانة الكود مرة ثانية بالزر اللي في النص.',
      'إذا الصورة تقطّع نزّل الجودة درجة، وارفعها لما يتحسن النت.',
      'رقم الموديل في الإعدادات، تحت تفضيلات الجهاز، بعدها «حول».'
    ]}
  ];
  const BKEY = 'fushar-tv-brand';
  const getBrand = () => { try { return localStorage.getItem(BKEY) || 'samsung'; } catch (e) { return 'samsung'; } };
  const setBrand = id => { try { localStorage.setItem(BKEY, id); } catch (e) {} };

  /* ---------- شاشات الرسم (إحداثيات محلية 400×225) ---------- */

  function tile(x, y, fushar) {
    if (fushar) return `<rect class="k-lime" x="${x}" y="${y}" width="104" height="64" rx="10"/>` +
      `<text class="k-on" x="${x + 52}" y="${y + 40}" text-anchor="middle" font-size="20" font-weight="800">فشار</text>`;
    return `<rect class="k-card" x="${x}" y="${y}" width="104" height="64" rx="10"/>` +
      `<circle class="k-card2" cx="${x + 84}" cy="${y + 20}" r="8"/>` +
      `<rect class="k-card2" x="${x + 40}" y="${y + 42}" width="52" height="6" rx="3"/>`;
  }

  function scrStore(name) {
    let tiles = '';
    for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) tiles += tile(26 + c * 122, 56 + r * 80, r === 0 && c === 2);
    return `<g class="dv-scr" data-k="store">
      <text class="k-h dv-store" x="374" y="34" text-anchor="end" font-size="15" font-weight="700">${F.esc(name)}</text>
      <circle class="k-card2" cx="32" cy="29" r="9"/><rect class="k-card2" x="48" y="23" width="42" height="12" rx="6"/>
      ${tiles}
      <rect class="k-ring" x="264" y="50" width="116" height="76" rx="14"/>
    </g>`;
  }

  function scrInstall() {
    return `<g class="dv-scr" data-k="install">
      <rect class="k-card" x="40" y="20" width="320" height="36" rx="18"/>
      <circle class="k-stroke" cx="340" cy="37" r="7"/><path class="k-stroke" d="M335 42l-6 6"/>
      <text class="k-txt k-type" x="322" y="43" text-anchor="end" font-size="16" font-weight="700">فشار</text>
      <g class="k-res">
        <rect class="k-lime" x="286" y="74" width="74" height="74" rx="18"/>
        <text class="k-on" x="323" y="117" text-anchor="middle" font-size="17" font-weight="800">فشار</text>
        <text class="k-h" x="272" y="96" text-anchor="end" font-size="16" font-weight="700">فشار TV</text>
        <rect class="k-card2" x="150" y="108" width="122" height="7" rx="3.5"/>
        <rect class="k-card2" x="190" y="122" width="82" height="7" rx="3.5"/>
        <rect class="k-card" x="40" y="172" width="320" height="12" rx="6"/>
        <rect class="k-lime k-fill" x="40" y="172" width="320" height="12" rx="6"/>
        <text class="k-mut k-wait" x="360" y="206" text-anchor="end" font-size="12.5">جاري التثبيت…</text>
        <text class="k-txt k-done" x="360" y="206" text-anchor="end" font-size="12.5" font-weight="700">تم التثبيت</text>
      </g>
    </g>`;
  }

  function scrCode() {
    const digits = ['4', '8', '2', '7'];
    let boxes = '';
    digits.forEach((d, i) => {
      const x = 68 + i * 70, dl = (0.3 + i * 0.5).toFixed(2);
      boxes += `<rect class="k-card k-box" style="--d:${dl}" x="${x}" y="72" width="54" height="64" rx="12"/>` +
        `<text class="k-txt k-dig" style="--d:${dl}" x="${x + 27}" y="116" text-anchor="middle" font-size="30" font-weight="800">${d}</text>`;
    });
    return `<g class="dv-scr" data-k="code">
      <text class="k-h" x="200" y="46" text-anchor="middle" font-size="16" font-weight="700">أدخل كود التفعيل</text>
      ${boxes}
      <rect class="k-btn" x="130" y="160" width="140" height="36" rx="18"/>
      <text class="k-on k-btnt" x="200" y="183" text-anchor="middle" font-size="14" font-weight="800">تفعيل</text>
    </g>`;
  }

  function scrPlay(kind) {
    return `<g class="dv-scr" data-k="play">
      <rect x="0" y="0" width="400" height="225" fill="url(#dvsky-${kind})"/>
      <circle class="k-lime k-sun" cx="120" cy="78" r="30"/>
      <g class="k-hills">
        <path class="k-card2" d="M-30 170 Q60 110 150 150 T330 140 T460 150 V240 H-30Z"/>
        <path class="k-card" d="M-30 196 Q90 150 210 186 T460 176 V240 H-30Z"/>
      </g>
      <g class="k-qual">
        <rect class="k-chip" x="350" y="16" width="36" height="24" rx="8"/><text class="k-mut" x="368" y="32" text-anchor="middle" font-size="11" font-weight="700">HD</text>
        <rect class="k-chip" x="310" y="16" width="36" height="24" rx="8"/><text class="k-mut" x="328" y="32" text-anchor="middle" font-size="11" font-weight="700">FHD</text>
        <rect class="k-chip" x="270" y="16" width="36" height="24" rx="8"/><text class="k-txt" x="288" y="32" text-anchor="middle" font-size="11" font-weight="800">4K</text>
        <rect class="k-q" x="268" y="14" width="40" height="28" rx="10"/>
      </g>
      <g class="k-playbtn"><circle class="k-shade" cx="200" cy="112" r="28"/><path class="k-lime" d="M191 98l24 14-24 14z"/></g>
      <rect class="k-shade" x="24" y="198" width="352" height="6" rx="3"/>
      <rect class="k-lime k-prog" x="24" y="198" width="352" height="6" rx="3"/>
    </g>`;
  }

  function scrHelp() {
    return `<g class="dv-scr" data-k="help">
      <rect class="k-card" x="0" y="0" width="400" height="42"/>
      <circle class="k-lime" cx="378" cy="21" r="10"/>
      <text class="k-h" x="360" y="26" text-anchor="end" font-size="14" font-weight="700">دعم فشار</text>
      <g class="k-b1"><rect class="k-card2" x="24" y="58" width="210" height="38" rx="14"/>
        <text class="k-txt" x="222" y="82" text-anchor="end" font-size="12.5">أرسل لنا موديل تلفزيونك</text></g>
      <g class="k-b2"><rect class="k-lime" x="200" y="108" width="176" height="38" rx="14"/>
        <text class="k-on" x="364" y="132" text-anchor="end" font-size="12.5" font-weight="700">هذا هو، تفضل</text></g>
      <g class="k-b3"><rect class="k-card2" x="24" y="158" width="66" height="32" rx="14"/>
        <circle class="k-txt k-dot" style="--d:0" cx="42" cy="174" r="4"/>
        <circle class="k-txt k-dot" style="--d:.15" cx="57" cy="174" r="4"/>
        <circle class="k-txt k-dot" style="--d:.3" cx="72" cy="174" r="4"/></g>
    </g>`;
  }

  function screens(kind, store) {
    const map = {store: () => scrStore(store), install: scrInstall, code: scrCode, play: () => scrPlay(kind), help: scrHelp};
    return FLOW[kind].map(k => map[k]()).join('');
  }

  const defs = kind => `<defs>
    <linearGradient id="dvsky-${kind}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="k-s1"/><stop offset="1" class="k-s2"/></linearGradient>
    <clipPath id="dvclip-${kind}"><rect x="0" y="0" width="400" height="225" rx="3"/></clipPath>
  </defs>`;

  /* الشاشة نفسها: خلفية ثم الشاشات ثم لمعة الزجاج ووميض التشغيل */
  const glass = (kind, tr) => `<g transform="${tr}" clip-path="url(#dvclip-${kind})">
      <rect class="k-bg" x="0" y="0" width="400" height="225"/>
      ${screens(kind, kind === 'apple' ? 'App Store' : (BRANDS.find(b => b.id === getBrand()) || BRANDS[0]).store)}
      <path class="k-glare" d="M250 0h90L190 225h-90z"/>
      <rect class="k-pow" x="0" y="0" width="400" height="225"/>
    </g>`;

  function svgApple() {
    return `<svg class="dv-tv" viewBox="0 0 480 340" aria-hidden="true" focusable="false">${defs('apple')}
      <ellipse class="k-floor" cx="240" cy="270" rx="220" ry="10"/>
      <rect class="k-frame" x="56" y="8" width="368" height="216" rx="10"/>
      ${glass('apple', 'translate(63 15) scale(.885)')}
      <rect class="k-table" x="24" y="262" width="432" height="7" rx="3.5"/>
      <g class="k-box">
        <rect class="k-frame" x="146" y="234" width="100" height="28" rx="8"/>
        <rect class="k-sheen" x="152" y="237" width="88" height="3" rx="1.5"/>
        <circle class="k-led" cx="232" cy="251" r="2"/>
      </g>
      <g class="k-remote" transform="rotate(-10 345 280)">
        <rect class="k-frame" x="330" y="222" width="32" height="104" rx="16"/>
        <circle class="k-card2" cx="346" cy="246" r="11"/>
        <circle class="k-touch" cx="346" cy="246" r="11"/>
        <circle class="k-card2" cx="339" cy="272" r="4"/><circle class="k-card2" cx="353" cy="272" r="4"/>
        <circle class="k-card2" cx="339" cy="286" r="4"/><circle class="k-card2" cx="353" cy="286" r="4"/>
      </g>
    </svg>`;
  }

  function svgSmart() {
    return `<svg class="dv-tv" viewBox="0 0 480 320" aria-hidden="true" focusable="false">${defs('smart')}
      <ellipse class="k-floor" cx="240" cy="300" rx="190" ry="9"/>
      <rect class="k-frame" x="24" y="14" width="432" height="250" rx="12"/>
      ${glass('smart', 'translate(32 22) scale(1.04)')}
      <circle class="k-led" cx="240" cy="261" r="1.8"/>
      <rect class="k-frame" x="230" y="264" width="20" height="24" rx="3"/>
      <rect class="k-frame" x="170" y="286" width="140" height="9" rx="4.5"/>
      <g class="k-remote" transform="rotate(18 420 270)">
        <rect class="k-frame" x="408" y="232" width="24" height="78" rx="12"/>
        <circle class="k-card2" cx="420" cy="252" r="8"/>
        <circle class="k-touch" cx="420" cy="252" r="8"/>
        <circle class="k-card2" cx="420" cy="272" r="3.5"/><circle class="k-card2" cx="420" cy="286" r="3.5"/>
      </g>
    </svg>`;
  }

  /* ---------- البناء ---------- */

  const built = {};
  const wide = matchMedia('(min-width: 900px)');

  function build(kind, page) {
    const guide = F.$('.guide', page);
    if (!guide) return null;
    const steps = F.$$('.gstep', guide);
    const titles = steps.map(s => (F.$('h3', s) || {}).textContent || '');
    const n = steps.length;

    const lay = document.createElement('div');
    lay.className = 'dv-lay';
    lay.dataset.kind = kind;
    const dots = titles.map((t, i) =>
      `<button type="button" class="dv-dot" data-i="${i}" aria-label="${F.esc('الخطوة ' + (i + 1) + ': ' + t)}"><i></i></button>`).join('');
    lay.innerHTML = `
      <div class="dv-stage" data-s="0">
        <div class="dv-glow" aria-hidden="true"></div>
        <div class="dv-art">${kind === 'apple' ? svgApple() : svgSmart()}</div>
        <div class="dv-cap"><span class="dv-n"></span><b class="dv-t"></b></div>
        <div class="dv-dots" role="group" aria-label="اختر خطوة تشوف شكلها">${dots}</div>
      </div>
      <div class="dv-col"></div>`;
    guide.before(lay);
    const col = F.$('.dv-col', lay);

    /* اختيار نوع التلفزيون (صفحة التلفزيون الذكي فقط) */
    if (kind === 'smart') {
      const b0 = getBrand();
      const k0 = Math.max(0, BRANDS.findIndex(b => b.id === b0));
      const pick = document.createElement('div');
      pick.className = 'dv-pick rv';
      pick.innerHTML = `<span class="dv-q" id="dv-q">وش نوع تلفزيونك؟</span>
        <div class="dv-seg" role="group" aria-labelledby="dv-q" style="--k:${k0}">
          <i class="dv-thumb" aria-hidden="true"></i>
          ${BRANDS.map((b, i) => `<button type="button" data-b="${b.id}" aria-pressed="${i === k0}">${F.esc(b.name)}</button>`).join('')}
        </div>`;
      col.append(pick);
      steps.forEach((s, i) => {
        const p = document.createElement('p');
        p.className = 'dv-hint';
        p.innerHTML = F.icon('bolt') + `<span>${F.esc(BRANDS[k0].tips[i] || '')}</span>`;
        (s.firstElementChild || s).append(p);
      });
      const seg = F.$('.dv-seg', pick);
      seg.addEventListener('click', e => {
        const btn = e.target.closest('button[data-b]');
        if (!btn || btn.getAttribute('aria-pressed') === 'true') return;
        const k = BRANDS.findIndex(b => b.id === btn.dataset.b);
        const br = BRANDS[k];
        setBrand(br.id);
        seg.style.setProperty('--k', k);
        F.$$('button', seg).forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
        F.$$('.dv-hint span', lay).forEach((sp, i) => {
          sp.textContent = br.tips[i] || '';
          swap(sp);
        });
        const st = F.$('.dv-store', lay);
        if (st) st.textContent = br.store;
      });
    }
    col.append(guide);

    /* بطاقة المساعدة */
    const help = document.createElement('section');
    help.className = 'dv-help rv';
    help.setAttribute('aria-labelledby', 'dv-help-' + kind);
    help.innerHTML = `
      <span class="dv-help-ic" aria-hidden="true">${F.icon('chat')}</span>
      <div><h2 id="dv-help-${kind}">ما ضبط معك؟</h2>
        <p>${kind === 'apple'
          ? 'قل لنا رقم الخطوة اللي وقفت عندها. نرد عليك على الواتساب ونمشي معك لين يشتغل.'
          : 'أرسل لنا موديل تلفزيونك ورقم الخطوة. نرد عليك على الواتساب ونمشي معك لين يشتغل.'}</p></div>
      <div class="dv-help-act">
        <button type="button" class="btn" data-wa>${F.icon('wa')}كلمنا على الواتساب</button>
        <a class="btn ghost" href="#faq">الأسئلة الشائعة</a>
      </div>`;
    lay.after(help);

    steps.forEach((s, i) => s.style.setProperty('--i', i));

    const stage = F.$('.dv-stage', lay);
    const svg = F.$('svg', stage);
    const scrs = F.$$('.dv-scr', svg);
    const capN = F.$('.dv-n', stage), capT = F.$('.dv-t', stage), cap = F.$('.dv-cap', stage);
    const dotEls = F.$$('.dv-dot', stage);
    let cur = -1;

    function setCur(i) {
      i = Math.max(0, Math.min(n - 1, i));
      if (i === cur) return;
      cur = i;
      steps.forEach((s, j) => s.classList.toggle('cur', j === i));
      scrs.forEach((g, j) => g.classList.toggle('on', j === i));
      dotEls.forEach((d, j) => { if (j === i) d.setAttribute('aria-current', 'step'); else d.removeAttribute('aria-current'); });
      stage.dataset.s = i;
      capN.textContent = 'الخطوة ' + (i + 1) + ' من ' + n;
      capT.textContent = titles[i];
      swap(cap);
      if (!F.reduced) { svg.classList.remove('tap'); void svg.getBoundingClientRect(); svg.classList.add('tap'); }
    }

    stage.addEventListener('click', e => {
      const d = e.target.closest('.dv-dot');
      if (!d) return;
      const i = +d.dataset.i;
      setCur(i);
      if (wide.matches) steps[i].scrollIntoView({behavior: F.reduced ? 'auto' : 'smooth', block: 'center'});
    });

    /* الخطوة اللي في نص الشاشة هي الحالية */
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => es.forEach(e => {
        if (e.isIntersecting) setCur(steps.indexOf(e.target));
      }), {rootMargin: '-42% 0px -48% 0px', threshold: 0});
      steps.forEach(s => io.observe(s));
    }

    return {lay, help, setCur: i => { cur = -1; setCur(i); }};
  }

  function swap(el) {
    if (F.reduced) return;
    el.classList.remove('sw');
    void el.offsetWidth;
    el.classList.add('sw');
  }

  /* كل مرة تنفتح الصفحة نعيد حركة الدخول */
  function show(kind, page) {
    if (!built[kind]) built[kind] = build(kind, page);
    const b = built[kind];
    if (!b) return;
    b.setCur(0);
    b.lay.classList.remove('go');
    F.$$('.rv', page).forEach(el => { if (el.closest('.dv-lay') || el === b.help) el.classList.remove('in'); });
    void b.lay.offsetWidth;
    if (!F.reduced) b.lay.classList.add('go');
    requestAnimationFrame(() => F.reveal(page));
  }

  F.inits.push(F => {
    F.on('page', h => {
      if (h === 'apple-tv') show('apple', F.$('#pg-apple-tv'));
      else if (h === 'smart-tv') show('smart', F.$('#pg-smart-tv'));
    });
  });
})();
