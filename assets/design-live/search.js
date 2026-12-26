/* فشار — البحث: عناوين وباقات ومساعدة، بالأسهم وبدون فرق بين أ وا */
(function () {
  'use strict';
  const F = window.F = window.F || {};
  F.inits = F.inits || [];

  F.inits.push(F => {
    const dlg = F.$('#dlg-search'), q = F.$('#q'), box = F.$('#sres');
    if (!dlg || !q || !box) return;
    const sbox = F.$('.sbox', dlg);

    /* ---------- تطبيع النص العربي ---------- */
    const TASH = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/;
    const MAP = {'أ':'ا','إ':'ا','آ':'ا','ٱ':'ا','ة':'ه','ى':'ي'};
    const normCh = c => {
      if (TASH.test(c)) return '';
      if (MAP[c]) return MAP[c];
      const code = c.charCodeAt(0);
      if (code >= 0x660 && code <= 0x669) return String(code - 0x660);   // ٠-٩
      if (code >= 0x6F0 && code <= 0x6F9) return String(code - 0x6F0);   // ۰-۹
      return c.toLowerCase().charAt(0);
    };
    // يرجع النص المطبّع مع خريطة لمكان كل حرف في النص الأصلي
    const prep = s => {
      s = String(s ?? '');
      let n = ''; const idx = [];
      for (let i = 0; i < s.length; i++) { const c = normCh(s[i]); if (c) { n += c; idx.push(i); } }
      return {n, idx, s};
    };
    const norm = s => prep(s).n;
    const tokens = s => norm(s).split(/\s+/).filter(Boolean);

    // يلوّن كل كلمة مطابقة بـ mark بعد ما يهرّب النص
    const hl = (text, toks) => {
      const p = prep(text), ranges = [];
      toks.forEach(t => {
        let from = 0, at;
        while (t && (at = p.n.indexOf(t, from)) > -1) {
          const a = p.idx[at];
          let b = p.idx[at + t.length - 1] + 1;
          while (b < p.s.length && TASH.test(p.s[b])) b++;
          ranges.push([a, b]);
          from = at + t.length;
        }
      });
      if (!ranges.length) return F.esc(text);
      ranges.sort((x, y) => x[0] - y[0]);
      const merged = [];
      ranges.forEach(r => {
        const last = merged[merged.length - 1];
        if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]); else merged.push(r.slice());
      });
      let out = '', pos = 0;
      merged.forEach(([a, b]) => { out += F.esc(p.s.slice(pos, a)) + '<mark>' + F.esc(p.s.slice(a, b)) + '</mark>'; pos = b; });
      return out + F.esc(p.s.slice(pos));
    };
    const hasAll = (hay, toks) => toks.every(t => hay.includes(t));

    /* ---------- البيانات ---------- */
    const KIND = {film:'فيلم', series:'مسلسل', sport:'رياضة', kids:'أطفال', doc:'وثائقي'};
    const KIND_PL = {};
    (F.KINDS || []).forEach(k => { KIND_PL[k.id] = k.name; });
    const titleMeta = t => [t.genre, t.year].filter(Boolean).join(' · ');
    const KIND_KW = {film:'فلم افلام سينما', series:'مسلسلات حلقات', sport:'رياضه مباريات مباراه مباشر', kids:'اطفال كرتون', doc:'وثائقيات'};
    const titleHay = t => norm([t.title, t.genre, KIND[t.kind], KIND_PL[t.kind], KIND_KW[t.kind]].join(' '));

    const pkgLabel = p => 'باقة ' + p.name;
    const pkgMeta = p => {
      const s = F.saveTxt(p);
      return F.fmt(p.price) + ' ر.س · ' + (s || 'دفعة وحدة');
    };
    const pkgHay = p => norm(pkgLabel(p) + ' ' + p.months + ' شهر ' + (p.best ? 'الافضل افضل' : ''));

    const HELP = [
      {hash:'faq',      label:'الأسئلة الشائعة', meta:'أجوبة سريعة لأكثر شي ينسأل', icon:'chat',   kw:'سؤال اسئله مساعده دعم استفسار مشكله faq'},
      {hash:'apple-tv', label:'Apple TV',        meta:'كيف تشغّل فشار على أبل تي في', icon:'tv',   kw:'ابل تي في اپل تشغيل جهاز تفعيل'},
      {hash:'smart-tv', label:'التلفزيون الذكي', meta:'التشغيل على الشاشات الذكية',  icon:'tv',     kw:'شاشه سمارت تلفاز تي في تشغيل جهاز تفعيل اندرويد'},
      {hash:'compare',  label:'مقارنة الباقات',  meta:'شوف الفرق بين الباقات',      icon:'grid',   kw:'قارن فرق اسعار سعر باقه'},
      {hash:'refund',   label:'الاسترجاع',       meta:'متى وكيف ترجع فلوسك',        icon:'shield', kw:'استرداد ارجاع رجوع فلوس الغاء'}
    ].map(h => Object.assign(h, {hay: norm(h.label + ' ' + h.meta + ' ' + h.kw)}));

    const TRENDING = ['t16', 't10', 't2', 't20'];
    const TRY = ['كوميديا', 'كرة قدم', 'سنة', 'Apple TV'];

    /* ---------- عناصر إضافية داخل النافذة ---------- */
    q.setAttribute('role', 'combobox');
    q.setAttribute('aria-autocomplete', 'list');
    q.setAttribute('aria-controls', 's-list');
    q.setAttribute('aria-expanded', 'false');
    q.setAttribute('enterkeyhint', 'search');
    q.autofocus = true;
    const sin = F.$('.sin', dlg);
    if (sin && !F.$('.s-x', sin)) {
      const x = document.createElement('button');
      x.type = 'button'; x.className = 'ib s-x'; x.setAttribute('data-close', ''); x.setAttribute('aria-label', 'سكّر البحث');
      x.innerHTML = F.icon('x');
      sin.append(x);
    }
    if (sbox && !F.$('.sfoot', sbox)) {
      const foot = document.createElement('div');
      foot.className = 'sfoot';
      foot.setAttribute('aria-hidden', 'true');
      foot.innerHTML = '<span><kbd>↑</kbd><kbd>↓</kbd> تنقّل</span><span><kbd>↵</kbd> افتح</span><span><kbd>Esc</kbd> سكّر</span><span class="sf-k"><kbd>/</kbd> أو <kbd>Ctrl K</kbd> يفتح البحث</span>';
      sbox.append(foot);
    }
    const live = document.createElement('p');
    live.className = 'sr'; live.setAttribute('aria-live', 'polite');
    (sbox || dlg).append(live);

    /* ---------- الرسم ---------- */
    let items = [], act = -1, uid = 0, timer = 0, pending = null;

    const thumb = it => it.t
      ? '<span class="th" aria-hidden="true">' + F.poster(it.t) + '</span>'
      : '<span class="th ic" aria-hidden="true">' + F.icon(it.icon) + '</span>';

    const optHTML = (it, i) => {
      it.id = 's-o' + (++uid);
      const i2 = F.reduced ? 0 : Math.min(i, 12);
      return '<button type="button" role="option" tabindex="-1" aria-selected="false" class="so" id="' + it.id + '" data-i="' + i + '" style="--i:' + i2 + '">' +
        thumb(it) + '<span class="st"><b>' + it.html + '</b><small>' + it.meta + '</small></span>' +
        '<span class="s-go" aria-hidden="true">' + F.icon('arrow') + '</span></button>';
    };

    const group = (label, list, start) => {
      if (!list.length) return '';
      const gid = 's-g' + (++uid);
      return '<div role="group" aria-labelledby="' + gid + '"><h5 id="' + gid + '">' + F.esc(label) + '</h5>' +
        list.map((it, k) => optHTML(it, start + k)).join('') + '</div>';
    };

    const setAct = (i, scroll) => {
      const opts = F.$$('[role=option]', box);
      act = opts.length ? Math.max(0, Math.min(i, opts.length - 1)) : -1;
      opts.forEach((o, k) => { o.classList.toggle('act', k === act); o.setAttribute('aria-selected', k === act ? 'true' : 'false'); });
      if (act > -1) {
        q.setAttribute('aria-activedescendant', opts[act].id);
        if (scroll) opts[act].scrollIntoView({block: 'nearest'});
      } else q.removeAttribute('aria-activedescendant');
    };

    const listbox = inner => '<div role="listbox" id="s-list" aria-label="نتايج البحث"' + (inner ? '' : ' hidden') + '>' + inner + '</div>';
    // القائمة موجودة دايم (ولو فاضية ومخفية) عشان aria-controls ما يأشر على شي مو موجود
    if (box && !F.$('#s-list', box)) box.insertAdjacentHTML('beforeend', listbox(''));

    const renderEmpty = () => {
      const rec = (F.state.recent || []).slice(0, 5);
      const trend = TRENDING.map(F.titleById).filter(Boolean);
      const best = F.PKGS.find(p => p.best) || F.PKGS[F.PKGS.length - 1];
      items = trend.map(t => ({kind:'title', t, html:F.esc(t.title), meta:F.esc(titleMeta(t))}))
        .concat(best ? [{kind:'pkg', p:best, icon:'bolt', html:F.esc(pkgLabel(best)), meta:F.esc(pkgMeta(best))}] : []);
      let h = '';
      if (rec.length) {
        h += '<div class="s-row"><h5 id="s-rh">آخر بحث</h5><button type="button" class="s-clr" data-clr>امسح</button></div>' +
          '<div class="recent" role="group" aria-labelledby="s-rh">' +
          rec.map(r => '<button type="button" data-term="' + F.esc(r) + '">' + F.icon('search') + F.esc(r) + '</button>').join('') + '</div>';
      }
      h += listbox(group('رائج الحين', items.slice(0, trend.length), 0) + (best ? group('باقة مقترحة', items.slice(-1), trend.length) : ''));
      box.innerHTML = h;
      q.setAttribute('aria-expanded', 'true');
      setAct(-1);
      live.textContent = '';
    };

    const renderResults = raw => {
      const toks = tokens(raw);
      if (!toks.length) return renderEmpty();
      const nq = toks.join(' ');

      const titles = F.TITLES.map(t => {
        const hay = titleHay(t);
        if (!hasAll(hay, toks)) return null;
        const nt = norm(t.title);
        const score = nt.startsWith(nq) ? 3 : nt.includes(nq) ? 2 : toks.every(x => nt.includes(x)) ? 1.5 : 1;
        return {kind:'title', t, score, html:hl(t.title, toks), meta:hl(titleMeta(t), toks)};
      }).filter(Boolean).sort((a, b) => b.score - a.score).slice(0, 8);

      const pkgs = F.PKGS.filter(p => hasAll(pkgHay(p), toks))
        .map(p => ({kind:'pkg', p, icon:p.best ? 'bolt' : 'tag', html:hl(pkgLabel(p), toks), meta:F.esc(pkgMeta(p))}));

      const help = HELP.filter(h => hasAll(h.hay, toks))
        .map(h => ({kind:'help', hash:h.hash, icon:h.icon, html:hl(h.label, toks), meta:hl(h.meta, toks)}));

      items = titles.concat(pkgs, help);
      if (!items.length) {
        box.innerHTML = '<div class="s-empty">' +
          '<svg class="s-pop" viewBox="0 0 48 48" aria-hidden="true"><use href="#i-corn"/></svg>' +
          '<p><b>ما لقينا شي باسم «' + F.esc(raw.trim()) + '»</b></p>' +
          '<p class="note">جرّب كلمة أقصر، أو تصفح المكتبة.</p>' +
          '<button type="button" class="btn sm" data-wall>' + F.icon('grid') + 'تصفح المكتبة</button>' +
          '<div class="recent s-try"><span class="note">أو جرّب:</span>' +
          TRY.map(w => '<button type="button" data-term="' + F.esc(w) + '">' + F.esc(w) + '</button>').join('') + '</div></div>' + listbox('');
        q.setAttribute('aria-expanded', 'false');
        setAct(-1);
        live.textContent = 'ما فيه نتايج';
        return;
      }
      let n = 0, h = '';
      h += group('العناوين', titles, n); n += titles.length;
      h += group('الباقات', pkgs, n); n += pkgs.length;
      h += group('مساعدة', help, n);
      box.innerHTML = listbox(h);
      box.scrollTop = 0;
      q.setAttribute('aria-expanded', 'true');
      setAct(0);
      live.textContent = items.length === 1 ? 'نتيجة وحدة' : items.length + ' نتايج';
    };

    /* ---------- الاختيار ---------- */
    const remember = raw => {
      const v = String(raw || '').trim().slice(0, 40);
      if (!v) return;
      const nv = norm(v);
      F.state.recent = [v].concat((F.state.recent || []).filter(r => norm(r) !== nv)).slice(0, 5);
      F.persist();
    };
    const goHash = h => {
      if (location.hash === '#' + h) F.route(); else location.hash = h;
    };
    const after = fn => { pending = fn; F.close('search'); };

    const choose = i => {
      const it = items[i];
      if (!it) return;
      remember(q.value);
      if (it.kind === 'title') after(() => F.open('pkg', {id:'p12', title:it.t.id}));
      else if (it.kind === 'pkg') after(() => F.open('pkg', {id:it.p.id}));
      else if (it.kind === 'help') after(() => goHash(it.hash));
    };

    const run = () => { clearTimeout(timer); timer = 0; renderResults(q.value); };

    q.addEventListener('input', () => {
      clearTimeout(timer);
      timer = setTimeout(run, 80);
    });
    q.addEventListener('keydown', e => {
      if (e.isComposing) return;
      const n = F.$$('[role=option]', box).length;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (!n) return;
        const d = e.key === 'ArrowDown' ? 1 : -1;
        setAct(act < 0 ? (d > 0 ? 0 : n - 1) : (act + d + n) % n, true);
      } else if (e.key === 'Escape') {
        e.preventDefault(); F.close('search');
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (timer) run();               // لو كتب وضغط بسرعة
        if (act > -1) choose(+F.$$('[role=option]', box)[act].dataset.i);
      }
    });

    box.addEventListener('click', e => {
      const o = e.target.closest('[role=option]');
      if (o) { choose(+o.dataset.i); return; }
      const term = e.target.closest('[data-term]');
      if (term) { q.value = term.dataset.term; run(); q.focus(); return; }
      if (e.target.closest('[data-clr]')) {
        F.state.recent = []; F.persist(); renderEmpty(); q.focus(); return;
      }
      if (e.target.closest('[data-wall]')) { remember(q.value); after(() => goHash('wall')); }
    });
    box.addEventListener('pointermove', e => {
      const o = e.target.closest('[role=option]');
      if (!o || e.pointerType !== 'mouse') return;
      const k = F.$$('[role=option]', box).indexOf(o);
      if (k !== act) setAct(k);
    });

    /* ---------- الفتح والإغلاق ---------- */
    F.onOpen.search = () => {
      clearTimeout(timer); timer = 0; pending = null;
      q.value = '';
      renderEmpty();
      requestAnimationFrame(() => { q.focus(); });
    };
    F.onClose.search = () => {
      clearTimeout(timer); timer = 0;
      const fn = pending; pending = null;
      if (fn) fn();
    };

    const btn = F.$('#openSearch');
    if (btn) {
      btn.addEventListener('click', () => F.open('search'));
      btn.setAttribute('aria-keyshortcuts', '/ Control+K Meta+K');
      btn.setAttribute('aria-haspopup', 'dialog');
    }

    const typing = el => el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
    document.addEventListener('keydown', e => {
      if (e.defaultPrevented || e.isComposing) return;
      const slash = e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey;
      const k = (e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 'k' || e.key === 'K' || e.code === 'KeyK');
      if (!slash && !k) return;
      if (typing(e.target)) return;
      e.preventDefault();
      if (dlg.open) { q.focus(); q.select(); return; }
      if (F.$$('dialog[open]').length) return;   // نافذة ثانية مفتوحة، لا نغطيها
      F.open('search');
    });
  });
})();
