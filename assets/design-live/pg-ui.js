/* pg-ui: حركة الانتقال بين الصفحات، شريط زخرفي أعلى الصفحات، الإشعارات فوق النوافذ، زر الرجوع لفوق، ومؤشر القائمة */
(function () {
  'use strict';

  F.inits.push(F => {
    const home = F.$('#home');
    const pages = () => F.$$('main.page');
    const pageIds = () => pages().map(m => m.id.slice(3));
    const shown = () => {
      if (home && !home.hidden) return 'home';
      const m = pages().find(x => !x.hidden);
      return m ? m.id.slice(3) : 'home';
    };
    const target = h => pageIds().includes(h) ? h : 'home';

    /* ───────── 1. حركة دخول الصفحة ───────── */
    function stagger(main) {
      const wrap = F.$(':scope > .wrap', main);
      const kids = wrap ? [...wrap.children] : [...main.children];
      let i = 0, n = 0;
      kids.forEach(el => {
        const head = el.matches('.pgx-band,.crumbs,h1,.lead,.draft');
        // رأس الصفحة أول، وبعده المحتوى بتأخير بسيط
        el.style.setProperty('--pgx-i', head ? i++ : 5 + Math.min(n++, 4));
      });
    }
    function play(el, cls) {
      if (F.reduced || !el) return;
      el.classList.remove(cls);
      void el.offsetWidth;
      el.classList.add(cls);
      clearTimeout(el._pgxT);
      el._pgxT = setTimeout(() => el.classList.remove(cls), 1400);
    }

    F.on('page', h => {
      const main = F.$('#pg-' + h);
      if (!main) return;
      addBand(main);
      stagger(main);
      play(main, 'pgx-enter');
    });

    // الرجوع للرئيسية: نراقب ظهور #home مهما كان السبب (هاش، زر رجوع، الشعار)
    if (home) {
      new MutationObserver(() => { if (!home.hidden) play(home, 'pgx-home'); })
        .observe(home, {attributes: true, attributeFilter: ['hidden']});
    }

    // View Transitions لما يضغط رابط ينقله بين الرئيسية وصفحة منفصلة
    const canVT = typeof document.startViewTransition === 'function';
    addEventListener('click', e => {
      if (!canVT || F.reduced || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a || a.hasAttribute('data-go') || a.target) return;
      if (document.querySelector('dialog[open]')) return;
      const h = decodeURIComponent(a.getAttribute('href').slice(1));
      if (h === decodeURIComponent(location.hash.slice(1))) return;
      if (target(h) === shown()) return;
      e.preventDefault();
      const root = document.documentElement;
      try {
        root.classList.add('pgx-vt');
        const vt = document.startViewTransition(() => new Promise(done => {
          let t = 0;
          const fin = () => { clearTimeout(t); removeEventListener('hashchange', late); done(); };
          // نسجل بعد مستمع النواة، فيوصلنا الحدث بعد ما تتبدل الصفحة
          const late = () => fin();
          addEventListener('hashchange', late, {once: true});
          t = setTimeout(fin, 400);
          location.hash = h;
        }));
        const clean = () => root.classList.remove('pgx-vt');
        vt.finished.then(clean, clean);
      } catch (err) {
        root.classList.remove('pgx-vt');
        location.hash = h;
      }
    });

    /* ───────── 2. شريط زخرفي أعلى الصفحات ───────── */
    function bandSVG() {
      let holes = '', frames = '';
      for (let x = -168; x <= 1368; x += 28) {
        holes += `<rect x="${x}" y="33" width="14" height="6" rx="2"/><rect x="${x}" y="61" width="14" height="6" rx="2"/>`;
      }
      for (let x = -168; x <= 1368; x += 84) frames += `<rect x="${x + 6}" y="43" width="70" height="14" rx="3"/>`;
      const puff = '<circle cx="-5" cy="1" r="7"/><circle cx="4" cy="-3" r="6.5"/><circle cx="5" cy="5" r="5.5"/><circle cx="-3" cy="6" r="5"/><circle cx="0" cy="-7" r="5"/>';
      const K = [
        [70, 24, .9, 'p', 5.2, -1], [190, 70, .7, 'b', 6.4, -3], [300, 20, 1.05, 'a', 4.8, -2],
        [380, 74, .75, 'p', 5.8, -4], [470, 26, .8, 'b', 6.8, -1.5], [560, 72, 1, 'p', 5, -.5],
        [650, 22, .7, 'a', 6, -3.5], [735, 70, .9, 'b', 5.4, -2.5], [830, 26, 1.1, 'p', 6.6, -1],
        [910, 74, .7, 'a', 5.1, -4.2], [1010, 22, .85, 'b', 6.2, -2], [1120, 68, 1, 'p', 5.6, -3]
      ];
      const kern = K.map(([x, y, s, c, d, dl]) =>
        `<g transform="translate(${x} ${y}) scale(${s})"><g class="pgx-k pgx-k-${c}" style="--d:${d}s;--dl:${dl}s">${puff}<circle class="pgx-dot" cx="2" cy="-2" r="1.8"/></g></g>`).join('');
      const seeds = [[130, 50], [420, 48], [600, 52], [780, 46], [960, 54], [1080, 44]].map(([x, y], i) =>
        `<ellipse class="pgx-seed" style="--dl:${-i * .9}s" cx="${x}" cy="${y}" rx="3" ry="4.5"/>`).join('');
      return `<svg viewBox="0 0 1200 100" preserveAspectRatio="xMidYMid slice" focusable="false">
        <g transform="rotate(-3 600 50)">
          <rect class="pgx-film" x="-200" y="28" width="1600" height="44"/>
          <g class="pgx-run"><g class="pgx-frames">${frames}</g><g class="pgx-holes">${holes}</g></g>
        </g>
        ${seeds}${kern}
      </svg>`;
    }
    function addBand(main) {
      const wrap = F.$(':scope > .wrap', main);
      if (!wrap || F.$(':scope > .pgx-band', wrap)) return;
      const crumbs = F.$(':scope > .crumbs', wrap);
      const band = document.createElement('div');
      band.className = 'pgx-band';
      band.setAttribute('aria-hidden', 'true');
      band.innerHTML = bandSVG();
      wrap.insertBefore(band, crumbs || wrap.firstChild);
    }
    pages().forEach(addBand);

    /* ───────── 3. الإشعارات فوق النافذة المفتوحة ───────── */
    const stack = [];
    function placeToasts() {
      const box = F.$('#toasts');
      if (!box) return;
      try { if (box.matches(':popover-open')) return; } catch (e) {}
      for (let i = stack.length - 1; i >= 0; i--) if (!stack[i].open || !stack[i].isConnected) stack.splice(i, 1);
      const top = stack[stack.length - 1] || null;
      const want = top || document.body;
      if (box.parentNode !== want) want.append(box);
    }
    new MutationObserver(list => {
      let hit = false;
      list.forEach(m => {
        const d = m.target;
        if (d.tagName !== 'DIALOG') return;
        hit = true;
        const at = stack.indexOf(d);
        if (at > -1) stack.splice(at, 1);
        if (d.open) stack.push(d);
      });
      if (hit) placeToasts();
    }).observe(document.body, {attributes: true, attributeFilter: ['open'], subtree: true});
    F.$$('dialog[open]').forEach(d => stack.push(d));
    placeToasts();

    /* ───────── 4. زر الرجوع لفوق ───────── */
    const up = document.createElement('button');
    up.type = 'button';
    up.className = 'pgx-up';
    up.setAttribute('aria-label', 'ارجع لأول الصفحة');
    up.innerHTML = F.icon('arrow');
    document.body.append(up);
    up.addEventListener('click', () => {
      scrollTo({top: 0, behavior: F.reduced ? 'auto' : 'smooth'});
      const logo = F.$('.top .logo');
      if (logo) logo.focus({preventScroll: true});
    });
    let upRaf = 0;
    const upCheck = () => {
      upRaf = 0;
      up.classList.toggle('on', scrollY > innerHeight * 1.5);
    };
    const upAsk = () => { if (!upRaf) upRaf = requestAnimationFrame(upCheck); };
    addEventListener('scroll', upAsk, {passive: true});
    // بالجوال: الفقاعة تختفي وقت التمرير وترجع لما توقف
    let scT = 0;
    addEventListener('scroll', () => {
      document.documentElement.classList.add('ku-scrolling');
      clearTimeout(scT);
      scT = setTimeout(() => document.documentElement.classList.remove('ku-scrolling'), 900);
    }, {passive: true});
    addEventListener('resize', upAsk, {passive: true});
    upCheck();

    /* ───────── 5. مؤشر القائمة المتحرك ───────── */
    const nav = F.$('.top .nav');
    if (nav) {
      const ink = document.createElement('span');
      ink.className = 'pgx-ink';
      ink.setAttribute('aria-hidden', 'true');
      nav.append(ink);
      const links = F.$$('a[href^="#"]', nav);
      const secs = links.map(a => document.getElementById(decodeURIComponent(a.getAttribute('href').slice(1))));
      let raf = 0;

      function moveInk(a) {
        if (!a || !a.offsetWidth) { ink.classList.remove('on'); return; }
        ink.style.setProperty('--x', (a.offsetLeft + 14) + 'px');
        ink.style.setProperty('--w', Math.max(12, a.offsetWidth - 28) + 'px');
        ink.classList.add('on');
        if (!ink.classList.contains('ready')) requestAnimationFrame(() => ink.classList.add('ready'));
      }
      function spy() {
        raf = 0;
        let found = null;
        if (home && !home.hidden) {
          const line = Math.min(innerHeight * .38, 320);
          secs.forEach((s, i) => {
            if (!s) return;
            const r = s.getBoundingClientRect();
            if (r.top <= line && r.bottom > line) found = links[i];
          });
        } else {
          // صفحة منفصلة: نعلّم رابطها في القائمة (صفحة الباقة تتبع المتجر)
          const m = F.$('main.page:not([hidden])'), pg = m ? m.id.slice(3) : '';
          const want = '#' + (pg === 'product' ? 'products' : pg);
          found = links.find(a => a.getAttribute('href') === want) || null;
        }
        // نطبقها كل مرة لأن النواة تعدل .cur مع تغيير الهاش
        links.forEach(a => {
          const yes = a === found;
          a.classList.toggle('cur', yes);
          if (yes !== a.hasAttribute('aria-current')) {
            if (yes) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current');
          }
        });
        moveInk(found);
      }
      const ask = () => { if (!raf) raf = requestAnimationFrame(spy); };
      addEventListener('scroll', ask, {passive: true});
      addEventListener('resize', ask, {passive: true});
      // النواة تعدل .cur بعد كل تغيير هاش، فنرجع نحسبها بعدها
      addEventListener('hashchange', () => requestAnimationFrame(ask));
      F.on('page', ask);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(ask);
      ask();
    }
  });
})();
