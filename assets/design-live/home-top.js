/* home-top: شريط البوسترات أعلى الصفحة، جدار الواجهة، الأرقام، الأبيات، الباقات */
(function () {
  'use strict';
  window.F = window.F || {};
  window.F.inits = window.F.inits || [];

  F.inits.push(function (F) {
    var fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
    var motion = !F.reduced;

    /* ---------- 1. شريط البوسترات ---------- */
    (function reel() {
      var box = F.$('#reelRows'), reelEl = F.$('#reel');
      if (!box || !F.TITLES) return;
      // البوسترات الحقيقية من مكتبة فشار، صورة وحدة لكل عنوان والمتصفح يعيد استخدامها
      // اللي يبان أول تحميل يجي فوراً، والباقي lazy عشان ما ننزل ١٢٢ بوستر مع أول فتحة للصفحة
      var eagerN = Math.ceil((window.innerWidth || 1280) / 110) + 2;
      var item = function (t, i) {
        return '<span class="rp" data-id="' + F.esc(t.id) + '" data-kind="' + F.esc(t.kind) + '">' +
          '<img src="' + F.esc(t.img) + '" alt="" width="300" height="450" decoding="async" draggable="false"' + (i < eagerN ? '' : ' loading="lazy"') + '>' +
          '<b>' + F.esc(t.title) + '</b></span>';
      };
      var mid = Math.ceil(F.TITLES.length / 2);
      var rowA = F.TITLES.slice(0, mid);
      var rowB = F.TITLES.slice(mid).reverse();
      // النصف (٦١ بوستر) أعرض من أي شاشة، فنسختين تكفي للفة بدون فراغ
      var track = function (list, cls) { var h = list.map(item).join(''); return '<div class="trk ' + cls + '">' + h + h + '</div>'; };
      box.innerHTML = '<div class="lane">' + track(rowA, 'a') + '</div><div class="lane b2">' + track(rowB, 'b') + '</div>';

      box.addEventListener('click', function (e) {
        var p = e.target.closest('.rp');
        if (!p) return;
        p.classList.remove('hit'); void p.offsetWidth; p.classList.add('hit');
        var kind = p.dataset.kind;
        var home = F.$('#home');
        if (home && home.hidden) {
          location.hash = '#wall';
          setTimeout(function () { F.emit('filter', kind); }, 60);
        } else {
          var w = F.$('#wall');
          if (w) w.scrollIntoView({behavior: motion ? 'smooth' : 'auto', block: 'start'});
          F.emit('filter', kind);
        }
      });

      if (!motion) { reelEl.classList.add('still'); return; }

      // السرعة: تهدى بنعومة عند المرور بالماوس، وتسرع شوي مع التمرير
      var anims = function () {
        return F.$$('.trk', box).map(function (el) { return el.getAnimations ? el.getAnimations()[0] : null; }).filter(Boolean);
      };
      var rate = 1, hover = false, boost = 0, lastY = scrollY, raf = 0;
      var setRate = function (r) {
        anims().forEach(function (a) { if (a.updatePlaybackRate) a.updatePlaybackRate(r); else a.playbackRate = r; });
      };
      var tick = function () {
        boost *= 0.9;
        var target = hover ? 0 : 1 + boost;
        rate += (target - rate) * 0.12;
        if (Math.abs(target - rate) < 0.01 && boost < 0.01) { rate = target; setRate(rate); raf = 0; return; }
        setRate(rate);
        raf = requestAnimationFrame(tick);
      };
      var kick = function () { if (!raf) raf = requestAnimationFrame(tick); };
      box.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { hover = true; kick(); } });
      box.addEventListener('pointerleave', function () { hover = false; kick(); });
      addEventListener('scroll', function () {
        var dy = Math.abs(scrollY - lastY); lastY = scrollY;
        boost = Math.min(3, boost + dy * 0.02);
        kick();
      }, {passive: true});
      // لا يشتغل وهو برا الشاشة
      new IntersectionObserver(function (es) {
        reelEl.classList.toggle('off', !es[0].isIntersecting);
      }).observe(reelEl);
    })();

    /* ---------- 2. جدار الواجهة ---------- */
    (function wall() {
      var wallEl = F.$('#wallArt'), stage = F.$('#stage');
      if (!wallEl || !F.TITLES) return;
      var narrow = !!(window.matchMedia && window.matchMedia('(max-width:700px)').matches);
      var n = narrow ? 3 : 4, cols = [];
      for (var c = 0; c < n; c++) cols.push([]);
      // الجدار يكفيه أول ٣٦ عنوان، والباقي في الشريط والمكتبة
      F.TITLES.slice(0, 36).forEach(function (t, i) { cols[i % n].push(t); });
      wallEl.innerHTML = cols.map(function (list) {
        var h = function () { return list.map(function (t) {
          return '<div class="pst"><img alt="" width="300" height="450" decoding="async" src="' + F.esc(t.img) + '"></div>';
        }).join(''); };
        return '<div class="col">' + h() + h() + '</div>';
      }).join('');

      /* جوال فيه تصميم متجر فشار نفسه، قدام جدار البوسترات */
      if (stage && F.PKGS.length && !F.$('.hp', stage)) {
        var best = F.pkg('p15'), mini = F.TITLES.slice(3, 7);
        var hp = document.createElement('div');
        hp.className = 'hp kc-device kc-ring';
        hp.setAttribute('aria-hidden', 'true');
        hp.innerHTML = '<div class="kc-screen hp-scr">' +
          '<div class="kc-sbar"><span>9:41</span><i class="kc-island"></i><span>5G</span></div>' +
          '<div class="hp-ann">الكود يوصلك فوري</div>' +
          '<div class="hp-top"><b class="hp-logo">فشار <i>TV</i></b><span class="hp-ics">' + F.icon('search') + F.icon('user') + '</span></div>' +
          '<p class="hp-pill"><i></i>مباريات مباشرة · أفلام ومسلسلات</p>' +
          '<p class="hp-h">كل منصاتك في <em>اشتراك واحد</em></p>' +
          '<div class="hp-chips"><span>نتفليكس</span><span>شاهد</span><span>أبل TV</span></div>' +
          '<div class="hp-plan"><img src="/assets/design-live/img/' + F.esc(best.id) + '-s.webp" alt="" width="360" height="360" decoding="async"><div><small>الأوفر · ' + F.esc(best.name) + '</small><b>' + F.fmt(best.price) + ' <span>ر.س</span></b><em>' + F.esc(F.monthTxt(best)) + '</em></div></div>' +
          '<span class="hp-btn">اختر باقتك الحين</span>' +
          '<div class="hp-rail">' + mini.map(function (t) { return '<img src="' + F.esc(t.img) + '" alt="" width="300" height="450" decoding="async">'; }).join('') + '</div>' +
          '<div class="kc-tabs"><span class="on">' + F.icon('home') + '</span><span>' + F.icon('tag') + '</span><span>' + F.icon('grid') + '</span><span>' + F.icon('user') + '</span></div>' +
        '</div>';
        stage.insertBefore(hp, F.$('.price', stage));
      }

      if (!motion || !fine || !stage || narrow) return;
      var base = {x: 14, y: -16}, cur = {x: 14, y: -16}, tgt = {x: 14, y: -16}, raf = 0;
      wallEl.style.transition = 'none';
      var paint = function () {
        cur.x += (tgt.x - cur.x) * 0.08;
        cur.y += (tgt.y - cur.y) * 0.08;
        wallEl.style.transform = 'rotateX(' + cur.x.toFixed(2) + 'deg) rotateY(' + cur.y.toFixed(2) + 'deg) rotateZ(6deg)';
        if (Math.abs(tgt.x - cur.x) + Math.abs(tgt.y - cur.y) > 0.02) raf = requestAnimationFrame(paint); else raf = 0;
      };
      var go = function () { if (!raf) raf = requestAnimationFrame(paint); };
      stage.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse') return;
        var r = stage.getBoundingClientRect();
        var nx = (e.clientX - r.left) / r.width * 2 - 1, ny = (e.clientY - r.top) / r.height * 2 - 1;
        tgt.x = base.x - ny * 6;
        tgt.y = base.y + nx * 8;
        go();
      });
      stage.addEventListener('pointerleave', function () { tgt.x = base.x; tgt.y = base.y; go(); });
    })();

    /* ---------- 3. الأرقام ---------- */
    (function nums() {
      var box = F.$('#nums');
      if (!box) return;
      var NUMS = [
        {to: F.TITLES.length, txt: 'عنوان في عيّنة المكتبة'},
        {to: F.PKGS.length, val: '0', txt: 'مدد اشتراك متاحة'},
        {val: 'مباشر', txt: 'قنوات ومباريات'},
        {val: 'مدى', txt: 'دفع إلكتروني'},
        {val: '4K', txt: 'أعلى جودة', cls: 'shine'}
      ];
      box.innerHTML = NUMS.map(function (n, i) {
        var shown = n.to ? (motion ? '0' : F.fmt(n.to)) : n.val;
        return '<div class="num ' + (n.cls || '') + '" style="--i:' + i + '"><b><span dir="ltr">' +
          (n.pre ? '<i>' + n.pre + '</i>' : '') +
          '<span class="v"' + (n.to ? ' data-to="' + n.to + '"' : '') + '>' + F.esc(shown) + '</span></span></b>' +
          '<span>' + F.esc(n.txt) + '</span></div>';
      }).join('');
      if (!motion) { box.classList.add('go'); return; }
      var run = function () {
        box.classList.add('go');
        F.$$('[data-to]', box).forEach(function (el, k) {
          var to = +el.dataset.to, dur = 1700 + k * 250, t0 = 0;
          var step = function (t) {
            if (!t0) t0 = t;
            var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 4);
            el.textContent = F.fmt(Math.round(to * e));
            if (p < 1) requestAnimationFrame(step);
          };
          requestAnimationFrame(step);
        });
      };
      var io = new IntersectionObserver(function (es) {
        if (es[0].isIntersecting) { io.disconnect(); run(); }
      }, {threshold: .4});
      io.observe(box);
    })();

    /* ---------- 4. الأبيات ---------- */
    (function abyat() {
      var box = F.$('#abyat');
      if (!box) return;
      // * قبل الكلمة = كلمة مميزة
      var B = [
        // البيت الأصلي من موقع فشار، حرف بحرف
        ['عن *الملل لا تغشّى روحك *ودارك', 'أزهم منصة *فشار وودّع *الضيقة']
      ];
      var wrap = function (line, start) {
        return line.split(' ').map(function (w, i) {
          var hl = w.indexOf('*') > -1;
          var txt = w.replace('*', '');
          return '<span class="w' + (hl ? ' hl' : '') + '" style="--d:' + (start + i) + '">' + F.esc(txt) + '</span>';
        }).join(' ');
      };
      box.innerHTML = B.map(function (b) {
        var n1 = b[0].split(' ').length;
        return '<p class="bayt" data-inview><span class="s1">' + wrap(b[0], 0) + '</span>' +
          '<span class="dot" aria-hidden="true"></span><span class="s2">' + wrap(b[1], n1 + 1) + '</span></p>';
      }).join('');
      F.reveal(box);

      // الكلمات تطلع وحدة ورا الثانية لحالها أول ما يبان البيت، وكل كلمة تبدأ قبل ما تكمل اللي قبلها
      var words = F.$$('.w', box);
      if (motion && words.length && 'IntersectionObserver' in window) {
        box.classList.add('scrub');
        var N = words.length, OV = 2.6, DUR = 2400, t0 = 0, started = false;
        var ease = function (k) { return k * k * (3 - 2 * k); };
        var set = function (t) {
          words.forEach(function (w, i) {
            var k = ease(Math.max(0, Math.min(1, (t - i) / OV)));
            w.style.setProperty('--k', k.toFixed(3));
            w.classList.toggle('on', k > 0.55);
          });
        };
        var tick = function (now) {
          if (!t0) t0 = now;
          var p = Math.min(1, (now - t0) / DUR);
          set(p * (N - 1 + OV));
          if (p < 1) requestAnimationFrame(tick);
        };
        set(0);
        var io = new IntersectionObserver(function (es) {
          if (started || !es[0].isIntersecting) return;
          started = true; io.disconnect(); requestAnimationFrame(tick);
        }, {threshold: 0.35});
        io.observe(box);
      }

      // حبات فشار تطفو بهدوء ورا الأبيات
      var sec = F.$('#verse');
      if (!sec || !motion) return;
      var bits = '';
      for (var i = 0; i < 12; i++) {
        var x = (i * 37 + 7) % 100, s = 10 + (i * 7) % 14, d = 14 + (i * 5) % 11, dl = -((i * 3.7) % d);
        bits += '<i class="kern" style="--x:' + x + '%;--s:' + s + 'px;--t:' + d + 's;--dl:' + dl.toFixed(1) + 's;--r:' + ((i % 2 ? 1 : -1) * (120 + i * 20)) + 'deg"></i>';
      }
      var layer = document.createElement('div');
      layer.className = 'kerns';
      layer.setAttribute('aria-hidden', 'true');
      layer.innerHTML = bits;
      sec.prepend(layer);
    })();

    /* زر المفضلة في الكروت */
    document.addEventListener('click', function (e) {
      var f = e.target.closest && e.target.closest('.fc-fav');
      if (!f) return;
      var id = f.closest('.plan').dataset.id;
      var on = !F.state.favorites.includes(id);
      F.state.favorites = on ? F.state.favorites.concat(id) : F.state.favorites.filter(item => item !== id);
      F.persist();
      f.setAttribute('aria-pressed', String(on));
      if (F.toast) F.toast(on ? 'انحفظت في المفضلة' : 'انشالت من المفضلة', {icon: on ? 'check' : 'x', ms: 1800});
    });

    /* ---------- 5. الباقات ---------- */
    (function plans() {
      var box = F.$('#plans');
      if (!box || !F.PKGS) return;
      var FIRST = {
        p1: 'جرّب الخدمة بدون التزام',
        p3: 'موسم كامل بدون تجديد',
        p6: 'نص سنة براحتك',
        p12: 'سنة كاملة بدفعة وحدة',
        p15: '3 أشهر زيادة على السنة'
      };
      var list = F.PKGS.slice();
      box.innerHTML = list.map(function (p, i) {
        var save = F.savePct(p), full = F.full(p);
        var id = F.esc(p.id), nm = F.esc(p.name);
        return '<article class="plan fc rv' + (p.best ? ' best' : '') + '" data-id="' + id + '" style="--i:' + i + '">' +
          '<button type="button" class="fc-pic" data-pkg="' + id + '" aria-label="تفاصيل باقة ' + nm + '">' +
            '<img class="plan-img" src="/assets/design-live/img/' + id + '.webp" srcset="/assets/design-live/img/' + id + '-s.webp 360w, /assets/design-live/img/' + id + '.webp 800w" sizes="(max-width:700px) 46vw, 260px" alt="" width="800" height="800" loading="lazy" decoding="async">' +
            '<span class="fc-badge' + (p.best ? ' best' : save > 0 ? '' : ' calm') + '">' + F.esc(F.cardBadge(p)) + '</span>' +
          '</button>' +
          '<div class="fc-body">' +
            '<h3 class="dur">باقة ' + nm + '</h3>' +
            '<p class="fc-sub">' + F.esc(F.monthTxt(p)) + '</p>' +
            '<p class="fc-price"><b>' + F.fmt(p.price) + '</b><small>ر.س</small>' + (save > 0 ? '<s>' + F.fmt(full) + '</s>' : '') + '</p>' +
            '<p class="once">' + F.icon('check') + 'تدفع ' + F.fmt(p.price) + ' ر.س مرة وحدة</p>' +
            '<p class="fc-save">' + (save > 0 ? F.esc(F.saveTxt(p)) : 'بدون التزام ولا تجديد') + '</p>' +
          '</div>' +
          '<div class="fc-acts">' +
            '<button type="button" class="fc-buy" data-pkg="' + id + '" aria-label="اختر باقة ' + nm + '"><span class="n">اختر الباقة</span><span class="r">جدّد الباقة</span></button>' +
            '<button type="button" class="fc-fav" aria-pressed="' + F.state.favorites.includes(p.id) + '" aria-label="المفضلة، باقة ' + nm + ' في المفضلة">' + F.HEART + '</button>' +
          '</div>' +
        '</article>';
      }).join('');
      F.reveal(box);
      box.addEventListener('transitionend', function (e) {
        var c = e.target;
        if (e.propertyName === 'opacity' && c.classList && c.classList.contains('plan') && c.classList.contains('in')) c.classList.add('done');
      });

      // ضوء يلحق الماوس
      box.addEventListener('pointermove', function (e) {
        var c = e.target.closest('.plan');
        if (!c) return;
        var r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
        c.style.setProperty('--mx', x + 'px');
        c.style.setProperty('--my', y + 'px');
        if (fine && motion && e.pointerType === 'mouse') {
          var nx = x / r.width * 2 - 1, ny = y / r.height * 2 - 1;
          var k = c.classList.contains('best') ? 2 : 6;
          // في RTL الإحداثيات نفسها، الدوران يتبع مكان الماوس
          c.style.setProperty('--ry', (nx * k).toFixed(2) + 'deg');
          c.style.setProperty('--rx', (-ny * 5).toFixed(2) + 'deg');
        }
      });
      box.addEventListener('pointerout', function (e) {
        var c = e.target.closest('.plan');
        if (c && !c.contains(e.relatedTarget)) { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); }
      });
    })();
  });
})();

/* نهاية الصفحة: يبدأ الفشار يفقّع أول ما تشوفه */
F.inits.push(() => {
  const end = document.querySelector('.pc-end');
  if (!end) return;
  if (!('IntersectionObserver' in window)) { end.classList.add('in'); return; }
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { end.classList.add('in'); io.disconnect(); } }), {threshold: .25});
  io.observe(end);
});
