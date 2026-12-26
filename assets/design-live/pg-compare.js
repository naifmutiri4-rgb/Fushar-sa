/* فشار — صفحة المقارنة: حاسبة التوفير، تمييز الشريط الأقرب، وجدول وش في كل باقة */
(function () {
  const F = window.F;
  F.inits.push(F => {
    let built = false;
    F.on('page', h => { if (h === 'compare' && !built) { built = true; build(); } else if (h === 'compare') mark(); });

    const MAX = 24;
    let months = 12;
    const shown = {total: 0, monthly: 0, save: 0};
    let combo = [];

    /* أرخص تشكيلة تغطي عدد الأشهر المطلوب على الأقل */
    function cheapest(m) {
      const P = F.PKGS, top = m + Math.max(...P.map(p => p.months));
      const best = new Array(top + 1).fill(null);
      best[0] = {cost: 0, n: 0, pick: []};
      for (let i = 1; i <= top; i++) {
        P.forEach(p => {
          const prev = best[Math.max(0, i - p.months)];
          if (!prev) return;
          const c = {cost: prev.cost + p.price, n: prev.n + 1, pick: prev.pick.concat(p.id)};
          const cur = best[i];
          if (!cur || c.cost < cur.cost || (c.cost === cur.cost && c.n < cur.n)) best[i] = c;
        });
      }
      let win = null, winM = 0;
      for (let i = m; i <= top; i++) {
        const b = best[i];
        if (b && (!win || b.cost < win.cost || (b.cost === win.cost && b.n < win.n))) { win = b; winM = i; }
      }
      const pick = win.pick.map(F.pkg).sort((a, b) => b.months - a.months);
      return {cost: win.cost, covers: pick.reduce((a, p) => a + p.months, 0) || winM, pick};
    }

    function closest(m) {
      let k = 0;
      F.PKGS.forEach((p, i) => {
        const d = Math.abs(p.months - m), dk = Math.abs(F.PKGS[k].months - m);
        if (d < dk || (d === dk && p.months > F.PKGS[k].months)) k = i;
      });
      return k;
    }

    function tween(el, key, to) {
      const from = shown[key];
      shown[key] = to;
      if (F.reduced || from === to) { el.textContent = F.fmt(to); return; }
      const t0 = performance.now(), dur = 520;
      const run = now => {
        const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        el.textContent = F.fmt(k === 1 ? to : Math.round((from + (to - from) * e) * 100) / 100);
        if (k < 1 && shown[key] === to) requestAnimationFrame(run);
      };
      requestAnimationFrame(run);
    }

    const monthsWord = m => m === 1 ? 'شهر' : m === 2 ? 'شهرين' : m <= 10 ? m + ' أشهر' : m + ' شهر';

    function build() {
      const page = F.$('#pg-compare'), bars = F.$('#bars');
      if (!page || !bars) return;
      if (!F.PKGS.length) {
        const empty = document.createElement('p');
        empty.className = 'note';
        empty.textContent = 'المقارنة غير متاحة حتى تتوفر باقات للاشتراك.';
        bars.before(empty);
        return;
      }

      const calc = document.createElement('section');
      calc.className = 'cz rv';
      calc.setAttribute('aria-labelledby', 'czT');
      calc.innerHTML = `
        <div class="cz-head">
          <h2 id="czT" class="cz-t">${F.icon('tag')}حاسبة التوفير</h2>
          <p class="cz-sub">حرّك المؤشر على المدة اللي تبيها، ونطلع لك أرخص تشكيلة.</p>
        </div>
        <label class="cz-q" for="czR">كم شهر ناوي تشترك؟ <output id="czOut" for="czR" class="cz-m"></output></label>
        <div class="cz-range">
          <input type="range" id="czR" min="1" max="${MAX}" step="1" value="${months}" aria-describedby="czCombo">
          <div class="cz-ticks" aria-hidden="true"><span>1</span><span>6</span><span>12</span><span>18</span><span>24</span></div>
        </div>
        <div class="cz-combo" id="czCombo" aria-live="polite"></div>
        <div class="cz-nums">
          <div class="cz-n main"><small>تدفع</small><b><span data-k="total">0</span> <em>ر.س</em></b></div>
          <div class="cz-n"><small>بباقة الشهر كل مرة</small><b><s><span data-k="monthly">0</span></s> <em>ر.س</em></b></div>
          <div class="cz-n save"><small>توفر</small><b><span data-k="save">0</span> <em>ر.س</em></b></div>
        </div>
        <div class="cz-act">
          <button type="button" class="btn" id="czAdd">${F.icon('bag')}أضف التشكيلة للسلة</button>
          <p class="note">السعر النهائي مع أي خصم يطلع لك في السلة.</p>
        </div>`;
      bars.before(calc);

      const tbl = document.createElement('section');
      tbl.className = 'cz-tb rv';
      tbl.setAttribute('aria-labelledby', 'czTbT');
      tbl.innerHTML = `<h2 id="czTbT" class="cz-t">وش في كل باقة؟</h2>
        <p class="cz-sub">المحتوى واحد في كل الباقات. اللي يتغير المدة والسعر بس.</p>
        <div class="cz-scroll" tabindex="0" role="region" aria-labelledby="czTbT">${tableHTML()}</div>`;
      bars.after(tbl);

      const r = F.$('#czR', calc);
      r.addEventListener('input', () => { months = +r.value; update(); });
      F.$('#czAdd', calc).addEventListener('click', addAll);
      update(true);
      F.reveal(page);
    }

    function tableHTML() {
      const P = F.PKGS, yes = `<span class="cz-yes" role="img" aria-label="متوفر">${F.icon('check')}</span>`;
      const same = ['القنوات', 'المكتبة', 'جودة 4K', 'الأجهزة', 'الدعم'];
      const diff = [
        ['المدة', p => F.esc(monthsWord(p.months))],
        ['السعر', p => F.fmt(p.price) + ' ر.س'],
        ['الشهر يطلع بـ', p => F.fmt(F.perMonth(p)) + ' ر.س'],
        ['توفّر بالشهر', p => F.monthSave(p) > 0 ? '<span class="cz-pct">' + F.fmt(F.monthSave(p)) + ' ر.س</span>' : '<span class="cz-dash">ما فيه</span>']
      ];
      const head = '<tr><th scope="col"><span class="sr">الميزة</span></th>' + P.map(p =>
        `<th scope="col"${p.best ? ' class="best"' : ''}>${F.esc(p.name)}${p.best ? '<small>الأوفر</small>' : ''}</th>`).join('') + '</tr>';
      const rowsSame = same.map(n => `<tr class="same"><th scope="row">${F.esc(n)}</th>${P.map(p => `<td${p.best ? ' class="best"' : ''}>${yes}</td>`).join('')}</tr>`).join('');
      const rowsDiff = diff.map(([n, f]) => `<tr class="diff"><th scope="row">${F.esc(n)}</th>${P.map(p => `<td${p.best ? ' class="best"' : ''}>${f(p)}</td>`).join('')}</tr>`).join('');
      return `<table class="cz-table"><caption class="sr">مقارنة محتوى الباقات وأسعارها</caption>
        <thead>${head}</thead><tbody>${rowsSame}<tr class="sep" aria-hidden="true"><td colspan="${P.length + 1}">الفرق بينها</td></tr>${rowsDiff}</tbody></table>`;
    }

    function update(first) {
      const calc = F.$('#pg-compare .cz');
      if (!calc) return;
      const r = F.$('#czR', calc);
      r.style.setProperty('--p', ((months - 1) / (MAX - 1) * 100) + '%');
      r.setAttribute('aria-valuetext', monthsWord(months));
      F.$('#czOut', calc).textContent = monthsWord(months);

      const res = cheapest(months);
      combo = res.pick.map(p => p.id);
      const counts = {};
      res.pick.forEach(p => counts[p.id] = (counts[p.id] || 0) + 1);
      const chips = Object.keys(counts).map(id => {
        const p = F.pkg(id), n = counts[id];
        return `<span class="cz-chip${first ? '' : ' pop'}">${F.esc(p.name)}${n > 1 ? ' <i>×' + n + '</i>' : ''}</span>`;
      }).join('<span class="cz-plus" aria-hidden="true">+</span>');
      const extra = res.covers > months ? `<p class="cz-extra">تغطي ${F.esc(monthsWord(res.covers))}، باشتراكات منفصلة عند اختيار أكثر من باقة.</p>` : '';
      F.$('#czCombo', calc).innerHTML = `<span class="sr">أرخص تشكيلة: </span><div class="cz-chips">${chips}</div>${extra}`;

      const monthlyPlan = F.PKGS.find(plan => plan.months === 1);
      const monthly = monthlyPlan ? monthlyPlan.price * months : 0;
      calc.querySelector('.cz-n:has([data-k=monthly])').hidden = !monthlyPlan;
      calc.querySelector('.cz-n.save').hidden = !monthlyPlan;
      const action = F.$('#czAdd', calc);
      action.disabled = Object.values(counts).some(count => count > 9);
      action.title = action.disabled ? 'الحد 9 اشتراكات من الباقة الواحدة في الطلب' : '';
      tween(F.$('[data-k=total]', calc), 'total', res.cost);
      tween(F.$('[data-k=monthly]', calc), 'monthly', monthly);
      tween(F.$('[data-k=save]', calc), 'save', Math.max(0, monthly - res.cost));
      calc.querySelector('.cz-n.save').classList.toggle('zero', monthly - res.cost <= 0);
      mark();
    }

    function mark() {
      const k = closest(months);
      F.$$('#bars .bar').forEach((b, i) => {
        b.classList.toggle('cz-hit', i === k);
        if (i === k) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
      });
    }

    function addAll() {
      if (!combo.length) return;
      const counts = new Map();
      combo.forEach(id => counts.set(id, (counts.get(id) || 0) + 1));
      F.addPlans(counts);
    }
  });
})();
