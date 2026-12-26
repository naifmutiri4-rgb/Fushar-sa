/* فشار — وسط الرئيسية: المكتبة، اقترح علي، المزايا، الخطوات، الأجهزة، الآراء، الأسئلة، شريط الجوال */
(function () {
  'use strict';
  const F = window.F = window.F || {};
  F.inits = F.inits || [];

  const rand = n => Math.floor(Math.random() * n);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const isRTL = () => (document.documentElement.dir || 'rtl') === 'rtl';

  /* يشتغل fn كل ما دخل العنصر الشاشة، وstop لما يطلع */
  function whileVisible(el, start, stop, threshold) {
    if (!el) return;
    const io = new IntersectionObserver(es => es.forEach(e => (e.isIntersecting ? start() : stop())), {threshold: threshold || 0.2});
    io.observe(el);
  }

  /* ───────── 1. المكتبة ───────── */
  function library(F) {
    const chips = F.$('#chips'), rail = F.$('#rail');
    const prev = F.$('#railPrev'), next = F.$('#railNext');
    if (!chips || !rail) return;
    let kind = 'all', busy = 0;

    const count = k => F.TITLES.filter(t => F.inKind(t, k)).length;
    chips.innerHTML = F.KINDS.map(k =>
      `<button type="button" data-k="${F.esc(k.id)}" aria-pressed="${k.id === kind}">${F.esc(k.name)}<small aria-hidden="true">${count(k.id)}</small></button>`
    ).join('');

    const cardHTML = (t, i) =>
      `<button type="button" class="card out" style="--i:${Math.min(i, 12)}" data-t="${F.esc(t.id)}" aria-label="${F.esc(t.title + '، ' + t.genre + '، ' + t.len + '. افتح الباقة')}">` +
      F.poster(t) +
      `<span class="meta" aria-hidden="true"><b><bdi>${F.esc(t.title)}</bdi></b><small>${F.esc(t.genre)} · ${F.esc(t.len)}</small></span></button>`;

    function paint() {
      const list = F.TITLES.filter(t => F.inKind(t, kind));
      rail.innerHTML = list.map(cardHTML).join('');
      rail.scrollLeft = 0;
      if (F.reduced) F.$$('.card', rail).forEach(c => c.classList.remove('out'));
      rail.setAttribute('aria-label', 'عناوين المكتبة: ' + (F.KINDS.find(k => k.id === kind) || {}).name + '، ' + list.length + ' عنوان');
      ends();
    }
    /* نشيل .out بعد ما تخلص الحركة عشان يرجع الـ hover سلس */
    rail.addEventListener('animationend', e => { if (e.target.classList.contains('out')) e.target.classList.remove('out'); });

    function select(k) {
      if (!F.KINDS.some(x => x.id === k)) k = 'all';
      F.$$('button', chips).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.k === k)));
      if (k === kind && rail.children.length) return;
      kind = k;
      const old = F.$$('.card', rail);
      if (F.reduced || !old.length) return paint();
      // خروج سريع للبطاقات الظاهرة ثم دخول الجديدة بتتابع
      const my = ++busy;
      old.forEach((c, i) => { c.classList.remove('out'); c.style.setProperty('--i', Math.min(i, 8)); c.classList.add('leave'); });
      setTimeout(() => { if (my === busy) paint(); }, 230);
    }

    chips.addEventListener('click', e => { const b = e.target.closest('button[data-k]'); if (b) select(b.dataset.k); });
    F.on('filter', k => select(k));

    rail.addEventListener('click', e => {
      const c = e.target.closest('.card');
      if (c) F.open('pkg', {id: 'p12', title: c.dataset.t});
    });

    /* الأسهم: التالي يمشي لنهاية القائمة، وفي العربي النهاية يسار */
    const step = () => { const c = F.$('.card', rail); return c ? c.offsetWidth + 16 : 216; };
    const go = d => rail.scrollBy({left: d * (isRTL() ? -1 : 1) * step(), behavior: F.reduced ? 'auto' : 'smooth'});
    function ends() {
      const max = rail.scrollWidth - rail.clientWidth, pos = Math.abs(rail.scrollLeft);
      if (prev) prev.setAttribute('aria-disabled', String(pos < 4));
      if (next) next.setAttribute('aria-disabled', String(pos > max - 4));
    }
    if (prev) prev.addEventListener('click', () => go(-1));
    if (next) next.addEventListener('click', () => go(1));
    let raf = 0;
    rail.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(ends); }, {passive: true});
    addEventListener('resize', ends, {passive: true});

    rail.addEventListener('keydown', e => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      const card = e.target.closest('.card');
      // يسار = للأمام بصرياً في العربي
      const forward = (e.key === 'ArrowLeft') === isRTL();
      if (card) {
        const to = forward ? card.nextElementSibling : card.previousElementSibling;
        if (to) { to.focus({preventScroll: true}); to.scrollIntoView({inline: 'nearest', block: 'nearest', behavior: F.reduced ? 'auto' : 'smooth'}); }
      } else go(forward ? 1 : -1);
    });

    paint();
  }

  /* ───────── 2. اقترح علي ───────── */
  function picker(F) {
    const slot = F.$('#slot'), btn = F.$('#pickBtn'), txt = F.$('#pickTxt');
    if (!slot || !btn || !txt) return;
    const face = slot.firstElementChild || slot.appendChild(document.createElement('div'));
    face.innerHTML = '<span class="slot-q" aria-hidden="true">؟</span>';
    txt.setAttribute('aria-live', 'polite');
    let last = null, chosen = null, rolling = false;

    // اشترك وشوفه: يوديك على قسم الباقات
    const more = document.createElement('a');
    more.href = '#shop';
    more.className = 'btn ghost pick-more';
    more.hidden = true;
    more.innerHTML = F.icon('tag') + '<span>اشترك وشوفه</span>';
    btn.after(more);

    // القصة وسنة العرض والمواسم والحلقات (أو مدة الفيلم)
    const card = (t, lead) => {
      const inf = F.info ? F.info(t) : null;
      const facts = [t.genre].concat(inf ? inf.facts : [t.len]).map(x => `<span>${F.esc(String(x))}</span>`).join('');
      return `<span class="pk-lead">${lead}</span><b class="pk-name"><bdi>${F.esc(t.title)}</bdi></b>` +
        `<span class="pk-facts">${facts}</span><span class="pk-story">${F.esc(inf ? inf.story : t.desc)}</span>`;
    };
    const other = not => { let t; do t = F.TITLES[rand(F.TITLES.length)]; while (F.TITLES.length > 1 && t === not); return t; };

    function land(t) {
      chosen = last = t;
      face.innerHTML = F.poster(t, true);
      slot.classList.remove('spin', 'busy');
      void slot.offsetWidth;
      if (!F.reduced) slot.classList.add('spin');
      txt.innerHTML = card(t, 'اقتراح الليلة');
      more.hidden = false;
      btn.removeAttribute('aria-busy');
      btn.classList.remove('rolling');
      rolling = false;
    }

    btn.addEventListener('click', () => {
      if (rolling) return;
      const final = other(last);
      if (F.reduced) return land(final);
      rolling = true;
      btn.setAttribute('aria-busy', 'true');
      btn.classList.add('rolling');
      slot.classList.remove('spin');
      slot.classList.add('busy');
      txt.textContent = 'لحظة، نقلّب المكتبة…';
      // تبطيء تدريجي مثل آلة الحظ
      const delays = [60, 60, 70, 70, 80, 90, 105, 125, 150, 185, 230];
      let prevT = last, i = 0;
      (function tick() {
        if (i >= delays.length) return land(final);
        prevT = other(prevT);
        face.innerHTML = F.poster(prevT, true);
        if (face.animate) face.animate([{transform: 'translateY(-22%)', filter: 'blur(3px)', opacity: .6}, {transform: 'none', filter: 'blur(0)', opacity: 1}], {duration: delays[i] + 30, easing: 'ease-out'});
        setTimeout(tick, delays[i++]);
      })();
    });

    // من البداية نعرض عينة حقيقية من المكتبة بدل علامة الاستفهام
    if (F.TITLES && F.TITLES.length) {
      const t = F.TITLES[rand(Math.min(8, F.TITLES.length))];
      chosen = last = t;
      face.innerHTML = F.poster(t, true);
      txt.innerHTML = card(t, 'عينة من اللي تشوفه');
      more.hidden = false;
    }
  }

  /* ───────── 3. المزايا ───────── */
  function features(F) {
    // .in لكل بلاطة عند ظهورها
    const tio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); tio.unobserve(e.target); } }), {threshold: .25});
    F.$$('#feat .tile').forEach(t => tio.observe(t));

    // نتيجة مباشرة
    const sc = F.$('#sc'), mn = F.$('#min'), board = F.$('#feat .score');
    if (sc && mn && board) {
      const crests = F.$$('.crest', board);
      const fx = document.createElement('span');
      fx.className = 'goalfx';
      fx.setAttribute('aria-hidden', 'true');
      fx.textContent = 'هدف!';
      board.append(fx);
      const m = (sc.textContent.match(/\d+/g) || ['2', '1']).map(Number);
      let home = m[0] || 0, away = m[1] || 0, minute = parseInt(mn.textContent, 10) || 67, quiet = 0, timer = 0, ended = 0;
      const show = () => { sc.textContent = home + ' - ' + away; };
      const goal = side => {
        if (side === 0) home++; else away++;
        show();
        quiet = 0;
        [sc, board, crests[side]].forEach(el => { if (!el) return; el.classList.remove('goal', 'hit'); void el.offsetWidth; el.classList.add(el === crests[side] ? 'hit' : 'goal'); });
      };
      const tick = () => {
        if (ended) {
          if (++ended > 3) { ended = 0; minute = 1; home = away = 0; show(); mn.textContent = minute; }
          return;
        }
        minute++;
        quiet++;
        if (minute > 90) { mn.textContent = '90+'; ended = 1; return; }
        mn.textContent = minute;
        if (quiet > 3 && Math.random() < .16) goal(rand(2));
      };
      whileVisible(board, () => { if (!timer) timer = setInterval(tick, 2500); }, () => { clearInterval(timer); timer = 0; });
    }

    // الجودة تتنقل
    const qual = F.$('#qual');
    if (qual) {
      const qs = F.$$('span', qual);
      let qi = 2, qt = 0;
      const set = i => qs.forEach((s, k) => s.classList.toggle('on', k === i));
      set(qi);
      whileVisible(qual, () => { if (!qt && !F.reduced) qt = setInterval(() => set(qi = (qi + 1) % qs.length), 1500); }, () => { clearInterval(qt); qt = 0; });
    }

    lens(F);
  }

  /* مشهد مجرد أصلي: ليل وقمر وكثبان */
  function scene(u) {
    return `<svg viewBox="0 0 600 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
<defs><linearGradient id="${u}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#120F22"/><stop offset=".6" stop-color="#3B2A7A"/><stop offset="1" stop-color="#D9468F"/></linearGradient>
<radialGradient id="${u}m" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#DAFF55"/><stop offset=".55" stop-color="#DAFF55"/><stop offset="1" stop-color="#DAFF55" stop-opacity="0"/></radialGradient></defs>
<rect width="600" height="200" fill="url(#${u}s)"/>
<g fill="#F8F7FF">${[[40, 30], [96, 60], [150, 22], [210, 48], [262, 18], [330, 40], [470, 26], [520, 58], [566, 20], [420, 64], [120, 92], [300, 84]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? 1.4 : 2.2}"/>`).join('')}</g>
<circle cx="395" cy="78" r="58" fill="url(#${u}m)" opacity=".35"/>
<circle cx="395" cy="78" r="32" fill="#DAFF55"/>
<circle cx="408" cy="70" r="27" fill="#3B2A7A" opacity=".55"/>
<g fill="none" stroke="#AB94FF" stroke-width="1.5" opacity=".6"><path d="M0 120 Q150 96 300 118 T600 110"/><path d="M0 134 Q160 112 320 132 T600 124"/></g>
<path d="M0 150 Q120 112 240 140 T470 132 T600 140 V200 H0Z" fill="#4B2BD6"/>
<path d="M0 168 Q140 136 290 162 T600 156 V200 H0Z" fill="#2A1F4E"/>
<path d="M0 186 Q180 166 360 182 T600 176 V200 H0Z" fill="#120F22"/>
<g fill="#120F22"><rect x="86" y="128" width="4" height="34" rx="2"/><path d="M88 130 q-16 -6 -26 4 q12 -2 26 -2z M88 130 q16 -8 28 2 q-14 -3 -28 0z M88 128 q-4 -14 -16 -18 q8 8 16 20z M88 128 q6 -14 18 -16 q-10 6 -18 18z"/></g>
<g fill="#DAFF55"><rect x="500" y="150" width="3" height="10"/><rect x="510" y="146" width="3" height="14"/><rect x="520" y="152" width="3" height="8"/></g>
</svg>`;
  }

  function lens(F) {
    const box = F.$('#lens');
    if (!box) return;
    box.innerHTML = `<div class="ly soft">${scene('lzA')}</div><div class="ly sharp">${scene('lzB')}</div>` +
      `<span class="lb l">جودة عادية</span><span class="lb r">4K</span><span class="bar"></span><span class="knob">${F.icon('prev')}${F.icon('next')}</span>`;
    let x = 50, drag = false, hold = 0, raf = 0, t0 = performance.now(), on = false;
    const put = () => box.style.setProperty('--x', x.toFixed(2) + '%');
    const fromEvent = e => { const r = box.getBoundingClientRect(); x = clamp((e.clientX - r.left) / r.width * 100, 4, 96); put(); };
    box.addEventListener('pointerdown', e => { drag = true; box.classList.add('drag'); box.setPointerCapture(e.pointerId); fromEvent(e); });
    box.addEventListener('pointermove', e => { if (drag) fromEvent(e); });
    const up = () => { if (!drag) return; drag = false; box.classList.remove('drag'); hold = performance.now() + 2600; };
    box.addEventListener('pointerup', up);
    box.addEventListener('pointercancel', up);
    function loop(now) {
      if (!on) return;
      if (!drag && now > hold) {
        const target = 50 + 30 * Math.sin((now - t0) / 1500);
        x += (target - x) * .06;
        put();
      }
      raf = requestAnimationFrame(loop);
    }
    put();
    if (F.reduced) return;
    whileVisible(box, () => { if (!on) { on = true; raf = requestAnimationFrame(loop); } }, () => { on = false; cancelAnimationFrame(raf); });
  }

  /* ───────── 4. الخطوات ───────── */
  function steps(F) {
    const box = F.$('#steps');
    if (!box) return;
    const items = F.$$('.step', box);
    let raf = 0;
    function update() {
      raf = 0;
      if (!box.offsetParent) return;
      const r = box.getBoundingClientRect(), vh = innerHeight;
      const p = clamp((vh * .85 - r.top) / (r.height + vh * .3), 0, 1);
      box.style.setProperty('--p', p.toFixed(3));
      // مواقع الخطوات على الخط: أفقي أو عمودي حسب العرض
      const horizontal = items.length > 1 && Math.abs(items[0].offsetTop - items[1].offsetTop) < 4;
      const span = box.offsetHeight - 40;
      items.forEach((s, i) => {
        const pos = horizontal ? i / Math.max(1, items.length - 1) : clamp((s.offsetTop + 35 - 20) / span, 0, 1);
        s.classList.toggle('lit', p >= pos - .02 && p > 0);
      });
    }
    const ask = () => { if (!raf) raf = requestAnimationFrame(update); };
    addEventListener('scroll', ask, {passive: true});
    addEventListener('resize', ask, {passive: true});
    F.on('page', ask);
    addEventListener('hashchange', ask);
    update();
  }

  /* ───────── 5. الأجهزة ───────── */
  const strip = (ids, cls) => `<div class="${cls}"><div class="strack">${ids.concat(ids).map(id => `<span class="mp">${F.posterById(id)}</span>`).join('')}</div></div>`;
  const wideScreen = ids => `<div class="sbar"><i></i><b>فشار</b><em>مباشر</em></div>` +
    `<div class="shero"><span class="mp">${F.posterById(ids[0])}</span><span class="sh"><b>${F.esc(F.titleById(ids[0]).title)}</b><small>▶ كمّل المشاهدة</small></span></div>` +
    strip(ids.slice(1), 'srow') + `<div class="sprog"><i></i></div>`;
  const tallScreen = ids => `<div class="sbar"><i></i><b>فشار</b></div><div class="sfade">${ids.map((id, i) => `<span class="mp" style="--k:${i}">${F.posterById(id)}</span>`).join('')}</div>` +
    `<span class="splay">${F.icon('next')}</span><div class="sprog"><i></i></div>`;

  const DEVICES = [
    {id: 'tv', name: 'التلفزيون الذكي', w: 80, vb: '0 0 400 280', scr: [5.5, 7.86, 89, 70],
      frame: '<rect x="10" y="10" width="380" height="220" rx="14" class="dv-body"/><path d="M150 232 130 270M250 232l20 38M110 270h180" class="dv-line"/>',
      screen: () => wideScreen(['t16', 't1', 't9', 't3', 't21', 't12']),
      title: 'سامسونج وإل جي وأندرويد تي في',
      lead: 'التطبيق ينزل من متجر التلفزيون نفسه، وما تحتاج أي جهاز إضافي.',
      steps: ['افتح متجر التطبيقات في التلفزيون.', 'ابحث عن المشغل اللي نرسل لك اسمه مع الكود.', 'ثبّته وافتحه، وحط كود التفعيل.', 'اختر القناة أو الفيلم وابدأ سهرتك.'],
      link: ['#smart-tv', 'الشرح الكامل للتلفزيون']},
    {id: 'atv', name: 'Apple TV', w: 76, vb: '0 0 400 300', scr: [10, 6.67, 80, 60],
      frame: '<rect x="30" y="10" width="340" height="200" rx="12" class="dv-body"/><path d="M170 212v22M120 236h160" class="dv-line"/><rect x="250" y="250" width="100" height="30" rx="9" class="dv-body"/><circle cx="300" cy="265" r="3" class="dv-dot"/><rect x="62" y="236" width="24" height="58" rx="10" class="dv-body" transform="rotate(-14 74 265)"/><circle cx="68" cy="250" r="5" class="dv-dot" transform="rotate(-14 74 265)"/>',
      screen: () => wideScreen(['t3', 't17', 't10', 't7', 't22', 't5']),
      title: 'من متجر Apple TV',
      lead: 'يشتغل على أجهزة Apple TV الحديثة، والتحكم بالريموت سهل.',
      steps: ['افتح App Store من الشاشة الرئيسية.', 'ابحث عن التطبيق اللي يوصلك اسمه مع الكود.', 'ثبّته وسجّل بكود التفعيل.', 'رتّب قنواتك المفضلة وابدأ.'],
      link: ['#apple-tv', 'الشرح الكامل لـ Apple TV']},
    {id: 'ipad', name: 'آيباد', w: 74, vb: '0 0 400 290', scr: [9, 10.69, 82, 78.62],
      frame: '<rect x="20" y="15" width="360" height="260" rx="26" class="dv-body"/><circle cx="200" cy="23" r="2.5" class="dv-dot"/>',
      screen: () => wideScreen(['t20', 't15', 't24', 't11', 't8', 't18']),
      title: 'شاشة كبيرة بيدك',
      lead: 'مناسب للسفر وغرفة النوم، وتقدر تكمل من نفس المكان اللي وقفت فيه.',
      steps: ['نزّل التطبيق من App Store.', 'افتحه وحط كود التفعيل.', 'اختر الجودة اللي تناسب نتك.', 'شغّل وكمّل على التلفزيون متى ما بغيت.'],
      link: null},
    {id: 'phone', name: 'الجوال', w: 36, vb: '0 0 240 400', scr: [9.17, 10, 81.67, 80],
      frame: '<rect x="10" y="10" width="220" height="380" rx="36" class="dv-body"/><rect x="95" y="22" width="50" height="10" rx="5" class="dv-dot"/>',
      screen: () => tallScreen(['t17', 't2', 't12']),
      title: 'آيفون وأندرويد',
      lead: 'تابع المباراة وأنت برا البيت. التطبيق خفيف وما ياكل مساحة.',
      steps: ['نزّل التطبيق من متجر جوالك.', 'سجّل بكود التفعيل.', 'فعّل الإشعارات عشان تعرف وقت المباريات.'],
      link: null}
  ];

  function devices(F) {
    const tabs = F.$('#devTabs'), pane = F.$('#devPane');
    if (!tabs || !pane) return;
    const ink = F.$('.ink', tabs);
    tabs.setAttribute('aria-label', 'الأجهزة');
    tabs.insertAdjacentHTML('beforeend', DEVICES.map((d, i) =>
      `<button type="button" role="tab" id="devtab-${d.id}" data-d="${d.id}" aria-controls="devPane" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}">${F.esc(d.name)}</button>`).join(''));
    const btns = F.$$('[role=tab]', tabs);
    pane.tabIndex = 0;

    function moveInk(b, instant) {
      if (!ink || !b) return;
      if (instant) ink.style.transition = 'none';
      ink.style.left = b.offsetLeft + 'px';
      ink.style.width = b.offsetWidth + 'px';
      if (instant) { void ink.offsetWidth; ink.style.transition = ''; }
    }

    function show(i, focus, user) {
      const d = DEVICES[i], b = btns[i];
      btns.forEach((x, k) => { x.setAttribute('aria-selected', String(k === i)); x.tabIndex = k === i ? 0 : -1; });
      if (focus) b.focus();
      moveInk(b);
      if (user && tabs.scrollWidth > tabs.clientWidth) b.scrollIntoView({inline: 'nearest', block: 'nearest', behavior: F.reduced ? 'auto' : 'smooth'});
      pane.setAttribute('aria-labelledby', b.id);
      const [l, t, w, h] = d.scr;
      pane.innerHTML =
        `<div class="art"><div class="devart dv-${d.id}" style="width:${d.w}%;aspect-ratio:${d.vb.split(' ')[2]}/${d.vb.split(' ')[3]}">` +
        `<svg viewBox="${d.vb}" aria-hidden="true">${d.frame}</svg>` +
        `<div class="scr${d.id === 'phone' ? ' tall' : ''}" style="left:${l}%;top:${t}%;width:${w}%;height:${h}%" aria-hidden="true">${d.screen()}</div>` +
        `</div></div>` +
        `<div class="devtxt"><span class="tag">${F.esc(d.name)}</span><h3>${F.esc(d.title)}</h3><p>${F.esc(d.lead)}</p>` +
        `<ol>${d.steps.map((s, k) => `<li style="--i:${k}">${F.esc(s)}</li>`).join('')}</ol>` +
        (d.link ? `<a class="btn" href="${d.link[0]}">${F.icon('tv')}${F.esc(d.link[1])}</a>`
          : `<button type="button" class="btn ghost" data-wa>${F.icon('wa')}تحتاج مساعدة؟ كلمنا</button>`) +
        `</div>`;
    }

    tabs.addEventListener('click', e => { const b = e.target.closest('[role=tab]'); if (b) show(btns.indexOf(b), false, true); });
    tabs.addEventListener('keydown', e => {
      const cur = btns.indexOf(document.activeElement);
      if (cur < 0) return;
      let n = null;
      if (e.key === 'ArrowLeft') n = cur + (isRTL() ? 1 : -1);
      else if (e.key === 'ArrowRight') n = cur + (isRTL() ? -1 : 1);
      else if (e.key === 'Home') n = 0;
      else if (e.key === 'End') n = btns.length - 1;
      if (n === null) return;
      e.preventDefault();
      show((n + btns.length) % btns.length, true, true);
    });
    const sel = () => btns.find(b => b.getAttribute('aria-selected') === 'true');
    addEventListener('resize', () => moveInk(sel(), true), {passive: true});
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => moveInk(sel(), true));
    show(0);
    requestAnimationFrame(() => moveInk(sel(), true));
  }

  /* ───────── 6. الآراء ───────── */
  function reviews(F) {
    const run = F.$('#revs');
    const entries = F.catalog.reviews.map(item => [item.name, '', item.rating, item.text]);
    if (!run || !entries.length) return;
    run.closest('section').hidden = false;
    const card = (r, i, dup) =>
      `<article class="rev"${dup ? ' aria-hidden="true"' : ''}>` +
      `<div class="stars" role="img" aria-label="${r[2]} من 5">${'★'.repeat(r[2])}<span class="dim">${'★'.repeat(5 - r[2])}</span></div>` +
      `<p>${F.esc(r[3])}</p>` +
      `<div class="who"><span class="av ${i % 2 ? 'v' : 'l'}" aria-hidden="true">${F.esc(r[0].charAt(0))}</span><span>${F.esc(r[0])}<small>${F.esc(r[1])}</small></span></div></article>`;
    run.innerHTML = entries.map((r, i) => card(r, i)).join('') + entries.map((r, i) => card(r, i, true)).join('');
  }

  /* ───────── 7. الأسئلة ───────── */
  const FAQ = [
    ['كم ياخذ التفعيل؟', 'تابع بيانات الاشتراك من حسابك بعد الدفع. إذا احتجت مساعدة تواصل مع الدعم.'],
    ['وش الأجهزة اللي يشتغل عليها؟', 'التلفزيونات الذكية مثل سامسونج وإل جي وأندرويد تي في، وApple TV، والآيباد، والجوالات آيفون وأندرويد. شرح كل جهاز تلقاه في قسم <a href="#devices">الأجهزة</a>.'],
    ['كم شاشة أقدر أشغل بنفس الوقت؟', 'الاشتراك الواحد يشتغل على جهاز واحد في نفس اللحظة. ولو تبي شاشتين، خذ اشتراك ثاني وحطه مع الأول في السلة.'],
    ['كم سرعة النت اللي أحتاجها؟', 'للجودة العالية يكفيك تقريباً 10 ميقا. للـ4K الأفضل 25 ميقا وفوق. ولو نتك ضعيف تقدر تنزّل الجودة من الإعدادات.'],
    ['الجودة كيف؟', 'توصل 4K في المحتوى اللي يدعمها، والمباريات غالباً FHD. والصورة تتعدل لحالها حسب سرعة نتك عشان ما توقف.'],
    ['وش يصير لما يخلص الاشتراك؟', 'ما يتجدد لحاله ولا ينسحب منك شي. قبل ما يخلص بثلاث أيام نرسل لك تذكير، وتجدد من الموقع متى ما بغيت.'],
    ['أنا مشترك من قبل، كيف أجدد؟', 'اختر أي باقة، وفي السلة اختر «تجديد لمشترك سابق». نفس الباقات ونفس الأسعار، وتدفع مرة وحدة. ولو تبي اكتب رقم اشتراكك القديم أو جوالك.'],
    ['أقدر أسترجع فلوسي؟', 'إذا ما اشتغل عندك وما قدرنا نحله، نرجع لك المبلغ. التفاصيل كاملة في <a href="/refund">سياسة الاسترجاع</a>.']
  ];
  function faq(F) {
    const list = F.$('#faqList');
    if (!list) return;
    // نصوص ثابتة من عندنا، وفيها روابط داخلية مقصودة
    list.innerHTML = FAQ.map((q, i) =>
      `<details class="q rv" style="--i:${Math.min(i, 4)}"><summary>${F.esc(q[0])}<i aria-hidden="true">${F.icon('plus')}</i></summary><div class="a"><div><p>${q[1]}</p></div></div></details>`).join('');
    const items = F.$$('details.q', list);
    const shut = d => {
      if (!d.open || d.classList.contains('shut')) return;
      if (F.reduced) { d.open = false; return; }
      d.classList.add('shut');
      setTimeout(() => { if (d.classList.contains('shut')) { d.open = false; d.classList.remove('shut'); } }, 380);
    };
    items.forEach(d => {
      const s = d.querySelector('summary');
      s.addEventListener('click', e => {
        e.preventDefault();
        if (d.open && !d.classList.contains('shut')) return shut(d);
        items.forEach(o => o !== d && shut(o));
        d.classList.add('shut');
        d.open = true;
        void d.offsetHeight;
        requestAnimationFrame(() => d.classList.remove('shut'));
      });
    });
  }

  /* ───────── 8. شريط الجوال ───────── */
  function tabbar(F) {
    const tabs = F.$$('.tabbar [data-tab]');
    if (!tabs.length) return;
    let raf = 0, cur = '';
    function update() {
      raf = 0;
      let on = 'home';
      const homeEl = F.$('#home');
      if (homeEl && !homeEl.hidden) {
        const mid = innerHeight * .45;
        ['shop', 'wall'].forEach(id => {
          const el = document.getElementById(id);
          if (!el) return;
          const r = el.getBoundingClientRect();
          if (r.top <= mid && r.bottom > mid) on = id;
        });
      }
      if (on === cur) return;
      cur = on;
      tabs.forEach(a => {
        const yes = a.dataset.tab === on;
        a.classList.toggle('on', yes);
        if (yes) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current');
      });
    }
    const ask = () => { if (!raf) raf = requestAnimationFrame(update); };
    addEventListener('scroll', ask, {passive: true});
    addEventListener('hashchange', ask);
    F.on('page', ask);
    update();
  }

  F.inits.push(F => {
    [library, picker, features, steps, devices, reviews, faq, tabbar].forEach(fn => {
      try { fn(F); } catch (err) { console.error('home-mid', fn.name, err); }
    });
  });
})();
