/* ==========================================================================
   FUSHAR TV — Agent 3: Marquee, Filterable Library, Tonight Picker & 5 Plans
   Safe DOM construction, native <dialog>, hooks cleanly into live cart.js
   and catalog.js when available while preserving V2 fallback data.
   ========================================================================== */
(() => {
  const CATEGORIES = [
    { id: 'all', label: 'الكل' },
    { id: 'global', label: 'مسلسلات عالمية' },
    { id: 'movies', label: 'أفلام' },
    { id: 'gulf', label: 'دراما خليجية' },
    { id: 'live', label: 'بث مباشر ومباريات' },
    { id: 'top', label: 'الأعلى تقييماً' }
  ];

  function createIcon(id, cls = 'fs-ico') {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', cls);
    svg.setAttribute('aria-hidden', 'true');
    const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    use.setAttribute('href', `/assets/v2/fs-icons.svg#${id}`);
    svg.appendChild(use);
    return svg;
  }

  function renderMarquee(items) {
    const track = document.getElementById('fsMarqueeTrack');
    if (!track || !Array.isArray(items) || items.length === 0) return;
    track.replaceChildren();

    const appendPass = (isClone) => {
      items.forEach((feat) => {
        const pill = document.createElement('div');
        pill.className = 'fs-marquee-pill';
        if (isClone) {
          pill.dataset.clone = 'true';
          pill.setAttribute('aria-hidden', 'true');
        }
        pill.append(createIcon(feat.icon || 'ico-check'), document.createTextNode(feat.label));
        track.appendChild(pill);
      });
    };

    appendPass(false);
    appendPass(true);
  }

  function setupLibrary(config) {
    const tabsEl = document.getElementById('fsLibraryTabs');
    const gridEl = document.getElementById('fsLibraryGrid');
    const dialogEl = document.getElementById('fsMediaDialog');
    const tonightBtn = document.getElementById('fsTonightBtn');
    const items = Array.isArray(config.librarySample) ? config.librarySample : [];
    if (!tabsEl || !gridEl) return;

    let activeCat = 'all';

    if (tonightBtn) {
      const enabled = !config.features || config.features.enableTonightWheel !== false;
      tonightBtn.hidden = !enabled;
      tonightBtn.addEventListener('click', () => {
        if (items.length === 0) return;
        const pick = items[Math.floor(Math.random() * items.length)];
        openMediaModal(pick, true);
      });
    }

    function openMediaModal(item, fromTonight = false) {
      if (!dialogEl) return;
      dialogEl.replaceChildren();

      const layout = document.createElement('div');
      layout.className = 'fs-media-modal';

      const posterBox = document.createElement('div');
      posterBox.className = 'fs-media-modal__poster';
      const img = document.createElement('img');
      img.src = item.src;
      img.alt = item.title;
      img.loading = 'eager';
      posterBox.appendChild(img);

      const info = document.createElement('div');
      info.className = 'fs-media-modal__info';

      const head = document.createElement('div');
      head.className = 'fs-media-modal__head';

      const titleWrap = document.createElement('div');
      if (fromTonight) {
        const sug = document.createElement('span');
        sug.className = 'fs-sec-eyebrow';
        sug.textContent = 'اقتراح السهرة الليلة';
        titleWrap.appendChild(sug);
      }
      const h3 = document.createElement('h3');
      const bdi = document.createElement('bdi');
      bdi.textContent = item.title;
      h3.appendChild(bdi);
      titleWrap.appendChild(h3);

      const closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'fs-icon-btn';
      closeBtn.setAttribute('aria-label', 'إغلاق المعاينة');
      closeBtn.appendChild(createIcon('ico-close'));
      closeBtn.addEventListener('click', () => dialogEl.close());
      head.append(titleWrap, closeBtn);

      const tags = document.createElement('div');
      tags.className = 'fs-media-modal__tags';
      [item.categoryLabel, item.year, `التقييم ${item.rating}`].filter(Boolean).forEach((t) => {
        const tag = document.createElement('span');
        tag.className = 'fs-media-modal__tag fs-num';
        tag.textContent = t;
        tags.appendChild(tag);
      });

      const summary = document.createElement('p');
      summary.className = 'fs-sec-sub';
      summary.textContent = item.summary || 'متوفر ضمن جميع باقات فشار TV بنفس الجودة.';

      const actions = document.createElement('div');
      actions.className = 'fs-media-modal__actions';

      const goPlans = document.createElement('a');
      goPlans.href = '#plans';
      goPlans.className = 'fs-btn fs-btn--primary';
      goPlans.textContent = 'متوفر ضمن الباقات — اختر باقتك';
      goPlans.addEventListener('click', () => dialogEl.close());

      actions.appendChild(goPlans);
      if (fromTonight) {
        const another = document.createElement('button');
        another.type = 'button';
        another.className = 'fs-btn fs-btn--secondary';
        another.append(createIcon('ico-shuffle'), document.createTextNode('اقتراح ثاني'));
        another.addEventListener('click', () => {
          const next = items[Math.floor(Math.random() * items.length)];
          openMediaModal(next, true);
        });
        actions.appendChild(another);
      }

      info.append(head, tags, summary, actions);
      layout.append(posterBox, info);
      dialogEl.appendChild(layout);

      if (typeof dialogEl.showModal === 'function') {
        if (!dialogEl.open) dialogEl.showModal();
      } else {
        dialogEl.setAttribute('open', '');
      }
    }

    if (dialogEl) {
      dialogEl.addEventListener('click', (e) => {
        if (e.target === dialogEl) dialogEl.close();
      });
    }

    function renderGrid() {
      gridEl.replaceChildren();
      const filtered = items.filter((item) => {
        if (activeCat === 'all') return true;
        if (activeCat === 'top') return Boolean(item.topRated);
        return item.category === activeCat;
      });

      filtered.forEach((item) => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'fs-poster-card';
        card.setAttribute('aria-label', `معاينة ${item.title}`);

        const media = document.createElement('div');
        media.className = 'fs-poster-card__media';
        const img = document.createElement('img');
        img.src = item.src;
        img.alt = item.title;
        img.loading = 'lazy';
        img.decoding = 'async';
        img.width = 300;
        img.height = 450;

        const rating = document.createElement('span');
        rating.className = 'fs-poster-card__rating fs-num';
        rating.textContent = item.rating;

        media.append(img, rating);

        const body = document.createElement('div');
        body.className = 'fs-poster-card__body';
        const title = document.createElement('strong');
        title.className = 'fs-poster-card__title';
        const bdi = document.createElement('bdi');
        bdi.textContent = item.title;
        title.appendChild(bdi);

        const meta = document.createElement('span');
        meta.className = 'fs-poster-card__meta fs-num';
        meta.textContent = `${item.categoryLabel} · ${item.year}`;

        body.append(title, meta);
        card.append(media, body);
        card.addEventListener('click', () => openMediaModal(item, false));
        gridEl.appendChild(card);
      });
    }

    tabsEl.replaceChildren();
    CATEGORIES.forEach((cat) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.role = 'tab';
      btn.className = 'fs-filter-tab';
      btn.textContent = cat.label;
      btn.setAttribute('aria-selected', String(cat.id === activeCat));
      btn.addEventListener('click', () => {
        activeCat = cat.id;
        tabsEl.querySelectorAll('.fs-filter-tab').forEach((b) => b.setAttribute('aria-selected', 'false'));
        btn.setAttribute('aria-selected', 'true');
        renderGrid();
      });
      tabsEl.appendChild(btn);
    });

    renderGrid();
  }

  function resolveCatalogPlan(plan, idx) {
    const catalog = window.FS_CATALOG || window.FusharCatalog || window.catalog || null;
    const list = Array.isArray(catalog?.plans)
      ? catalog.plans
      : Array.isArray(catalog?.items)
        ? catalog.items
        : null;
    if (!list) return plan;
    const matched = list.find(
      (entry) =>
        (entry && plan.months && Number(entry.months) === Number(plan.months)) ||
        (entry && plan.id && entry.id === plan.id)
    ) || list[idx];
    if (!matched || typeof matched !== 'object') return plan;
    return {
      ...plan,
      id: matched.id || plan.id,
      name: matched.name || matched.title || plan.name,
      price: Number.isFinite(Number(matched.price)) ? Number(matched.price) : plan.price,
      sku: matched.sku || matched.code || plan.sku || plan.id
    };
  }

  function addPlanToLiveCart(plan) {
    const cartApi = window.FSCart || window.FusharCart || window.cart || null;
    if (cartApi && typeof cartApi.addItem === 'function') {
      cartApi.addItem({
        id: plan.id,
        sku: plan.sku || plan.id,
        name: plan.name,
        price: plan.price,
        months: plan.months,
        qty: 1
      });
      if (typeof cartApi.open === 'function') cartApi.open();
      return true;
    }

    const legacyBtn = document.querySelector(
      `[data-ftv-add="${plan.index}"], [data-add-plan="${plan.id}"], #ftvPk`
    );
    if (legacyBtn && legacyBtn.tagName === 'BUTTON') {
      legacyBtn.click();
      return true;
    }

    const cartDrawer = document.querySelector('#cartDrawer, [data-cart-drawer], .fs-cart-drawer');
    if (cartDrawer) {
      cartDrawer.setAttribute('data-open', 'true');
      cartDrawer.removeAttribute('hidden');
      return true;
    }
    return false;
  }

  function renderPlans(config) {
    const row1 = document.getElementById('fsPlansRow1');
    const row2 = document.getElementById('fsPlansRow2');
    const rawPlans = Array.isArray(config.plans) ? config.plans : [];
    if (!row1 || !row2) return;

    row1.replaceChildren();
    row2.replaceChildren();

    const sharedPerks = [
      'جميع القنوات المباشرة والمباريات',
      'كامل مكتبة الأفلام والمسلسلات',
      'تسليم فوري ومتابعة حتى يشتغل'
    ];

    rawPlans.forEach((rawPlan, idx) => {
      const plan = resolveCatalogPlan(rawPlan, idx);
      const card = document.createElement('article');
      card.className = 'fs-plan-v2 fs-plan-card fs-product-card';
      card.dataset.surface = plan.surface || 'white';
      card.dataset.ftv = String(plan.index ?? idx);

      const swirl = document.createElement('div');
      swirl.className = 'fs-plan-v2__swirl';
      swirl.setAttribute('aria-hidden', 'true');

      const top = document.createElement('div');
      top.className = 'fs-plan-v2__top';

      const badge = document.createElement('span');
      badge.className = 'fs-plan-v2__badge';
      badge.textContent = plan.badge || plan.durationLabel;

      const art = document.createElement('div');
      art.className = 'fs-plan-v2__art';
      const img = document.createElement('img');
      img.src = plan.art;
      img.alt = plan.name;
      img.loading = 'lazy';
      img.decoding = 'async';
      img.width = 96;
      img.height = 96;
      art.appendChild(img);

      top.append(badge, art);

      const name = document.createElement('h3');
      name.className = 'fs-plan-v2__name';
      name.textContent = plan.name;

      const priceRow = document.createElement('div');
      priceRow.className = 'fs-plan-v2__price-row';

      const price = document.createElement('strong');
      price.className = 'fs-plan-v2__price fs-num';
      price.textContent = String(plan.price);

      const cur = document.createElement('span');
      cur.className = 'fs-plan-v2__currency';
      cur.textContent = 'ر.س.';

      const monthlyVal = plan.months > 1 ? (plan.price / plan.months).toFixed(1) : null;
      priceRow.append(price, cur);

      if (monthlyVal) {
        const mo = document.createElement('span');
        mo.className = 'fs-plan-v2__monthly fs-num';
        mo.textContent = `≈ ${monthlyVal} ر.س. / شهر`;
        priceRow.appendChild(mo);
      }

      const note = document.createElement('p');
      note.className = 'fs-plan-v2__note';
      note.textContent = plan.note || '';

      const ul = document.createElement('ul');
      ul.className = 'fs-plan-v2__list';
      sharedPerks.forEach((perk) => {
        const li = document.createElement('li');
        li.append(createIcon('ico-check'), document.createTextNode(perk));
        ul.appendChild(li);
      });

      const cta = document.createElement('button');
      cta.type = 'button';
      const useDarkBtn = ['white', 'violet', 'lime'].includes(plan.surface);
      cta.className = `fs-btn fs-plan-v2__cta ${useDarkBtn ? 'fs-btn--dark' : 'fs-btn--primary'}`;
      cta.dataset.planId = plan.id;
      cta.dataset.ftvAdd = String(plan.index ?? idx);
      cta.textContent = `اختر ${plan.name}`;
      cta.addEventListener('click', () => {
        if (typeof window.fsSelectPlan === 'function') {
          window.fsSelectPlan(plan);
          return;
        }
        window.dispatchEvent(new CustomEvent('fs:plan-select', { detail: plan }));
        if (addPlanToLiveCart(plan)) return;
        window.location.href = `/#shop?plan=${encodeURIComponent(plan.id)}`;
      });

      card.append(swirl, top, name, priceRow, note, ul, cta);
      if (plan.row === 2) {
        row2.appendChild(card);
      } else {
        row1.appendChild(card);
      }
    });
  }

  window.FusharV2Storefront = Object.freeze({
    init(config) {
      renderMarquee(config.marqueeFeatures || []);
      setupLibrary(config);
      renderPlans(config);
    }
  });
})();
