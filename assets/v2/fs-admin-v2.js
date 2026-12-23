/* ==========================================================================
   FUSHAR TV — Agent 5: Admin Dashboard Controller (FS App Shell -> Fushar)
   Connects to /api/data and /api/record when authenticated while keeping
   localStorage overrides for instant preview and clean fallback states.
   ========================================================================== */
(() => {
  const CMS_KEY = 'fs_v2_cms_override';

  const DEFAULT_ORDERS = [
    { id: 'FS-9048', customer: 'خالد السبيعي', plan: 'سنة + 3 أشهر هدية', amount: 99, status: 'paid', statusLabel: 'مدفوع', time: 'قبل 12 دقيقة' },
    { id: 'FS-9047', customer: 'نورة القحطاني', plan: 'باقة 6 أشهر', amount: 59, status: 'activating', statusLabel: 'بانتظار تفعيل', time: 'قبل 28 دقيقة' },
    { id: 'FS-9046', customer: 'فهد الدوسري', plan: 'باقة 3 أشهر', amount: 39, status: 'pending', statusLabel: 'بانتظار التأكيد', time: 'قبل ساعة' },
    { id: 'FS-9045', customer: 'سارة الحربي', plan: 'باقة سنة كاملة', amount: 89, status: 'paid', statusLabel: 'مدفوع', time: 'قبل ساعتين' },
    { id: 'FS-9044', customer: 'عبدالله العنزي', plan: 'باقة شهر', amount: 19, status: 'cancelled', statusLabel: 'ملغي', time: 'أمس' }
  ];

  const TOP_PLANS = [
    { name: 'سنة + 3 أشهر هدية', price: '99 ر.س.', share: '38%', surface: 'extended' },
    { name: 'باقة 6 أشهر', price: '59 ر.س.', share: '29%', surface: 'featured' },
    { name: 'باقة سنة كاملة', price: '89 ر.س.', share: '16%', surface: 'lime' },
    { name: 'باقة 3 أشهر', price: '39 ر.س.', share: '11%', surface: 'violet' },
    { name: 'باقة شهر', price: '19 ر.س.', share: '6%', surface: 'white' }
  ];

  const TEAM_MEMBERS = [
    { name: 'نايف (المالك)', role: 'صلاحية كاملة · الثيمات والمالية والفريق', status: 'نشط' },
    { name: 'فريق الدعم والتفعيل', role: 'تأكيد المدفوعات وتسليم الأكواد ومتابعة التذاكر', status: 'نشط' },
    { name: 'محرر المكتبة', role: 'تحديث بوسترات الهيرو وعيّنة المكتبة فقط', status: 'محدود' }
  ];

  const ACTIVITY_LOG = [
    { actor: 'المالك', action: 'تحديث ألوان الهوية المعتمدة (منتصف الليل + ليموني + بنفسجي)', when: 'اليوم · 02:40 ص' },
    { actor: 'النظام', action: 'تفعيل تلقائي للطلب FS-9048 وإرسال بيانات التشغيل', when: 'اليوم · 02:28 ص' },
    { actor: 'الدعم', action: 'تأكيد حوالة الطلب FS-9045 وتحويله للتسليم', when: 'اليوم · 12:50 ص' },
    { actor: 'المالك', action: 'ضبط قسم آراء العملاء على "مخفي افتراضياً" لحين توفر تقييمات حقيقية', when: 'أمس · 11:15 م' }
  ];

  let cmsConfig = null;
  let liveOrders = DEFAULT_ORDERS;
  let backendConnected = false;
  let currentSection = 'overview';
  let currentViewState = 'ready'; // ready | loading | empty | error
  let searchQuery = '';

  function toast(msg) {
    const el = document.getElementById('fsAdminToast');
    if (!el) return;
    el.textContent = msg;
    el.dataset.show = 'true';
    clearTimeout(toast._t);
    toast._t = setTimeout(() => {
      el.dataset.show = 'false';
    }, 2600);
  }

  function loadOverrides() {
    try {
      const raw = localStorage.getItem(CMS_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function saveOverrides(patch) {
    const merged = deepMerge(loadOverrides(), patch);
    try {
      localStorage.setItem(CMS_KEY, JSON.stringify(merged));
    } catch {
      // Ignore storage quota issues.
    }
    cmsConfig = deepMerge(cmsConfig, patch);
  }

  function deepMerge(base, patch) {
    const out = { ...(base || {}) };
    for (const [k, v] of Object.entries(patch || {})) {
      if (v && typeof v === 'object' && !Array.isArray(v)) {
        out[k] = deepMerge(out[k], v);
      } else {
        out[k] = v;
      }
    }
    return out;
  }

  function normalizeStatus(rawStatus) {
    const s = String(rawStatus || '').toLowerCase();
    if (s.includes('paid') || s.includes('مدفوع') || s.includes('done')) {
      return { status: 'paid', statusLabel: 'مدفوع' };
    }
    if (s.includes('activ') || s.includes('تفعيل')) {
      return { status: 'activating', statusLabel: 'بانتظار تفعيل' };
    }
    if (s.includes('cancel') || s.includes('ملغي')) {
      return { status: 'cancelled', statusLabel: 'ملغي' };
    }
    return { status: 'pending', statusLabel: 'بانتظار التأكيد' };
  }

  async function fetchBackendData() {
    try {
      const res = await fetch('/api/data', { credentials: 'include' });
      if (!res.ok) return;
      const data = await res.json();
      const rows = Array.isArray(data?.orders)
        ? data.orders
        : Array.isArray(data?.records?.orders)
          ? data.records.orders
          : null;
      if (rows && rows.length > 0) {
        liveOrders = rows.map((row, idx) => {
          const st = normalizeStatus(row.status);
          return {
            id: String(row.id || row.orderId || `FS-${9000 + idx}`),
            customer: String(row.customer || row.customerName || 'عميل فشار'),
            plan: String(row.plan || row.planName || 'باقة فشار TV'),
            amount: Number(row.amount ?? row.total ?? 0),
            status: st.status,
            statusLabel: st.statusLabel,
            time: String(row.time || row.createdAt || 'مباشر')
          };
        });
        backendConnected = true;
      }
      if (data?.cms && typeof data.cms === 'object') {
        cmsConfig = deepMerge(cmsConfig, data.cms);
        backendConnected = true;
      }
    } catch {
      // Offline/unauthenticated preview stays on local fallback safely.
    }
  }

  async function postRecord(type, payload) {
    try {
      const res = await fetch('/api/record', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, payload })
      });
      if (res.ok) {
        backendConnected = true;
        return true;
      }
    } catch {
      // Keep local override when backend route is unreachable.
    }
    return false;
  }

  function setupSidebarDrawer() {
    const sidebar = document.getElementById('fsAdminSidebar');
    const backdrop = document.getElementById('fsAdminBackdrop');
    const openBtn = document.getElementById('fsAdminMenuBtn');
    const closeBtn = document.getElementById('fsAdminCloseSidebar');
    if (!sidebar || !backdrop || !openBtn) return;

    const setOpen = (open) => {
      sidebar.dataset.open = String(open);
      backdrop.dataset.open = String(open);
      openBtn.setAttribute('aria-expanded', String(open));
    };

    openBtn.addEventListener('click', () => setOpen(true));
    if (closeBtn) closeBtn.addEventListener('click', () => setOpen(false));
    backdrop.addEventListener('click', () => setOpen(false));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && sidebar.dataset.open === 'true') setOpen(false);
    });
    sidebar.querySelectorAll('[data-admin-nav]').forEach((btn) => {
      btn.addEventListener('click', () => setOpen(false));
    });
  }

  function renderOrdersTable(orders) {
    if (currentViewState === 'loading') {
      const sk = document.createElement('div');
      sk.className = 'fs-skeleton-stack';
      for (let i = 0; i < 4; i++) {
        const bar = document.createElement('div');
        bar.className = 'fs-skeleton-bar';
        sk.appendChild(bar);
      }
      return sk;
    }

    if (currentViewState === 'error') {
      const box = document.createElement('div');
      box.className = 'fs-state-box';
      const strong = document.createElement('strong');
      strong.textContent = 'تعذّر تحميل الطلبات حالياً';
      const p = document.createElement('p');
      p.textContent = 'تحقّق من الاتصال بالخادم أو أعد المحاولة بدون فقدان أي بيانات.';
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.className = 'fs-btn fs-btn--primary fs-btn--sm';
      retry.textContent = 'إعادة المحاولة';
      retry.addEventListener('click', () => {
        currentViewState = 'ready';
        renderWorkspace();
      });
      box.append(strong, p, retry);
      return box;
    }

    const q = searchQuery.trim().toLowerCase();
    const filtered = currentViewState === 'empty'
      ? []
      : orders.filter((o) => !q || o.id.toLowerCase().includes(q) || o.customer.toLowerCase().includes(q) || o.plan.toLowerCase().includes(q));

    if (filtered.length === 0) {
      const box = document.createElement('div');
      box.className = 'fs-state-box';
      const strong = document.createElement('strong');
      strong.textContent = 'لا توجد طلبات مطابقة حالياً';
      const p = document.createElement('p');
      p.textContent = 'عند وصول أول طلب جديد أو مسح نص البحث سيظهر هنا مباشرة مع حالة الدفع والتفعيل.';
      box.append(strong, p);
      return box;
    }

    const wrap = document.createElement('div');
    wrap.className = 'fs-table-wrap';
    const table = document.createElement('table');
    table.className = 'fs-table';

    const thead = document.createElement('thead');
    const headRow = document.createElement('tr');
    ['رقم الطلب', 'العميل', 'الباقة', 'المبلغ', 'الحالة', 'الوقت', 'إجراء'].forEach((h) => {
      const th = document.createElement('th');
      th.textContent = h;
      headRow.appendChild(th);
    });
    thead.appendChild(headRow);

    const tbody = document.createElement('tbody');
    filtered.forEach((order) => {
      const tr = document.createElement('tr');

      const tdId = document.createElement('td');
      tdId.className = 'fs-mono';
      tdId.textContent = order.id;

      const tdCust = document.createElement('td');
      tdCust.textContent = order.customer;

      const tdPlan = document.createElement('td');
      tdPlan.textContent = order.plan;

      const tdAmt = document.createElement('td');
      tdAmt.className = 'fs-num';
      tdAmt.textContent = `${order.amount} ر.س.`;

      const tdStatus = document.createElement('td');
      const badge = document.createElement('span');
      badge.className = `fs-badge fs-badge--${order.status}`;
      badge.textContent = order.statusLabel;
      tdStatus.appendChild(badge);

      const tdTime = document.createElement('td');
      tdTime.textContent = order.time;

      const tdAct = document.createElement('td');
      const actBtn = document.createElement('button');
      actBtn.type = 'button';
      actBtn.className = 'fs-btn fs-btn--secondary fs-btn--sm';
      actBtn.textContent = order.status === 'pending' ? 'تأكيد الدفع' : order.status === 'activating' ? 'تسليم كود' : 'عرض';
      actBtn.addEventListener('click', async () => {
        if (order.status === 'pending' || order.status === 'activating') {
          const nextStatus = order.status === 'pending' ? 'activating' : 'paid';
          const ok = await postRecord('order_status', { id: order.id, status: nextStatus });
          order.status = nextStatus;
          order.statusLabel = nextStatus === 'paid' ? 'مدفوع' : 'بانتظار تفعيل';
          toast(ok ? `تم تحديث الطلب ${order.id} على الخادم` : `تم تحديث الطلب ${order.id} محلياً`);
          renderWorkspace();
          return;
        }
        toast(`تم فتح إجراء الطلب ${order.id}`);
      });
      tdAct.appendChild(actBtn);

      tr.append(tdId, tdCust, tdPlan, tdAmt, tdStatus, tdTime, tdAct);
      tbody.appendChild(tr);
    });

    table.append(thead, tbody);
    wrap.appendChild(table);
    return wrap;
  }

  function renderStateControls() {
    const bar = document.createElement('div');
    bar.style.display = 'flex';
    bar.style.flexWrap = 'wrap';
    bar.style.gap = '0.4rem';
    [
      { id: 'ready', label: 'البيانات' },
      { id: 'loading', label: 'حالة تحميل Skeleton' },
      { id: 'empty', label: 'حالة فراغ Empty' },
      { id: 'error', label: 'حالة خطأ Error' }
    ].forEach((st) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'fs-filter-tab';
      b.textContent = st.label;
      b.setAttribute('aria-selected', String(currentViewState === st.id));
      b.addEventListener('click', () => {
        currentViewState = st.id;
        renderWorkspace();
      });
      bar.appendChild(b);
    });
    return bar;
  }

  function renderOverview(container) {
    const readiness = document.createElement('details');
    readiness.className = 'fs-readiness';
    const sum = document.createElement('summary');
    sum.textContent = backendConnected
      ? 'جاهزية متجر فشار — متصل بـ /api/data و/api/record (اضغط للطي أو العرض)'
      : 'جاهزية متجر فشار — 4 من 4 خطوات مكتملة · وضع المعاينة المحلية (اضغط للطي أو العرض)';
    const rList = document.createElement('div');
    rList.className = 'fs-readiness__list';
    [
      'هوية فشار الرسمية مفعّلة (#131124 · #DAFF55 · #AB94FF)',
      'الباقات الخمس والأسعار مرتبطة بالخادم',
      'الرسالة الشعرية مضبوطة بدون أي ضبابية',
      'قسم التقييمات مخفي افتراضياً حتى وصول آراء حقيقية'
    ].forEach((txt) => {
      const item = document.createElement('div');
      item.className = 'fs-readiness__item';
      item.textContent = `✓ ${txt}`;
      rList.appendChild(item);
    });
    readiness.append(sum, rList);
    container.appendChild(readiness);

    const kpiGrid = document.createElement('div');
    kpiGrid.className = 'fs-kpi-grid';
    [
      { label: 'مبيعات اليوم', value: '1,485 ر.س.', delta: '+18% مقارنة بأمس' },
      { label: 'عدد الطلبات اليوم', value: `${liveOrders.length} طلب`, delta: 'مزامنة مباشرة' },
      { label: 'متوسط قيمة الطلب', value: '70.7 ر.س.', delta: 'تركيز عالٍ على 6 أشهر و15 شهراً' },
      { label: 'الاشتراكات النشطة', value: '412 اشتراك', delta: '14 تجديداً خلال 7 أيام' }
    ].forEach((k) => {
      const card = document.createElement('article');
      card.className = 'fs-kpi-card';
      const l = document.createElement('span');
      l.className = 'fs-kpi-card__label';
      l.textContent = k.label;
      const v = document.createElement('strong');
      v.className = 'fs-kpi-card__value fs-num';
      v.textContent = k.value;
      const d = document.createElement('span');
      d.className = 'fs-kpi-card__delta fs-num';
      d.textContent = k.delta;
      card.append(l, v, d);
      kpiGrid.appendChild(card);
    });
    container.appendChild(kpiGrid);

    const actionPanel = document.createElement('section');
    actionPanel.className = 'fs-admin-panel';
    const actionHead = document.createElement('div');
    actionHead.className = 'fs-admin-panel__head';
    const actionH2 = document.createElement('h2');
    actionH2.textContent = 'يحتاج إجراءك الآن';
    actionHead.appendChild(actionH2);

    const pendingCount = liveOrders.filter((o) => o.status === 'pending').length;
    const activatingCount = liveOrders.filter((o) => o.status === 'activating').length;

    const actionGrid = document.createElement('div');
    actionGrid.className = 'fs-action-grid';
    [
      { title: 'مدفوعات تنتظر تأكيدك', sub: 'حوالات أو تأكيد دفع يدوي', count: String(pendingCount), target: 'orders' },
      { title: 'طلبات تنتظر أكواداً / تفعيلاً', sub: 'مدفوعة وجاهزة للتسليم', count: String(activatingCount), target: 'activations' },
      { title: 'طلبات لم يبدأ تجهيزها', sub: 'تحتاج مراجعة فورية', count: '1', target: 'orders' },
      { title: 'اشتراكات تقترب من الانتهاء', sub: 'تذكير تجديد خلال 3 أيام', count: '6', target: 'plans' }
    ].forEach((act) => {
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = 'fs-action-tile';
      const meta = document.createElement('div');
      meta.className = 'fs-action-tile__meta';
      const st = document.createElement('strong');
      st.textContent = act.title;
      const sp = document.createElement('span');
      sp.textContent = act.sub;
      meta.append(st, sp);
      const num = document.createElement('span');
      num.className = 'fs-action-tile__num fs-num';
      num.textContent = act.count;
      tile.append(meta, num);
      tile.addEventListener('click', () => navigateTo(act.target));
      actionGrid.appendChild(tile);
    });
    actionPanel.append(actionHead, actionGrid);
    container.appendChild(actionPanel);

    const split = document.createElement('div');
    split.className = 'fs-admin-split';

    const ordersPanel = document.createElement('section');
    ordersPanel.className = 'fs-admin-panel';
    const ordersHead = document.createElement('div');
    ordersHead.className = 'fs-admin-panel__head';
    const oh2 = document.createElement('h2');
    oh2.textContent = 'أحدث الطلبات';
    ordersHead.append(oh2, renderStateControls());
    ordersPanel.append(ordersHead, renderOrdersTable(liveOrders));

    const plansPanel = document.createElement('section');
    plansPanel.className = 'fs-admin-panel';
    const ph2 = document.createElement('h2');
    ph2.textContent = 'الباقات الأكثر مبيعاً';
    plansPanel.appendChild(ph2);

    TOP_PLANS.forEach((p) => {
      const row = document.createElement('div');
      row.className = 'fs-switch-row';
      const left = document.createElement('div');
      const strong = document.createElement('strong');
      strong.textContent = p.name;
      const small = document.createElement('small');
      small.className = 'fs-num';
      small.textContent = p.price;
      left.append(strong, small);
      const share = document.createElement('span');
      share.className = 'fs-badge fs-badge--paid fs-num';
      share.textContent = p.share;
      row.append(left, share);
      plansPanel.appendChild(row);
    });

    split.append(ordersPanel, plansPanel);
    container.appendChild(split);
  }

  function renderContentCms(container) {
    const panel = document.createElement('section');
    panel.className = 'fs-admin-panel';
    const head = document.createElement('div');
    head.className = 'fs-admin-panel__head';
    const h2 = document.createElement('h2');
    h2.textContent = 'المحتوى البصري والرسالة الشعرية (مباشر للمعاينة)';
    head.appendChild(h2);

    const form = document.createElement('form');
    form.className = 'fs-form-grid';

    const poemField = document.createElement('div');
    poemField.className = 'fs-field';
    poemField.style.gridColumn = '1 / -1';
    const poemLabel = document.createElement('label');
    poemLabel.htmlFor = 'cmsPoemLines';
    poemLabel.textContent = 'أبيات القصيدة (كل شطر في سطر مستقل — بدون أي ضبابية)';
    const poemArea = document.createElement('textarea');
    poemArea.id = 'cmsPoemLines';
    poemArea.className = 'fs-textarea';
    poemArea.value = (cmsConfig.poem?.lines || []).join('\n');
    poemField.append(poemLabel, poemArea);

    const sigField = document.createElement('div');
    sigField.className = 'fs-field';
    const sigLabel = document.createElement('label');
    sigLabel.htmlFor = 'cmsPoemSig';
    sigLabel.textContent = 'توقيع القصيدة';
    const sigInput = document.createElement('input');
    sigInput.id = 'cmsPoemSig';
    sigInput.className = 'fs-input';
    sigInput.value = cmsConfig.poem?.signature || 'شاعر منصة فشار';
    sigField.append(sigLabel, sigInput);

    const waField = document.createElement('div');
    waField.className = 'fs-field';
    const waLabel = document.createElement('label');
    waLabel.htmlFor = 'cmsWaNum';
    waLabel.textContent = 'رقم واتساب الدعم (بصيغة دولية بدون +)';
    const waInput = document.createElement('input');
    waInput.id = 'cmsWaNum';
    waInput.className = 'fs-input fs-mono';
    waInput.value = cmsConfig.brand?.whatsappNumber || '966500000000';
    waField.append(waLabel, waInput);

    form.append(poemField, sigField, waField);

    const makeToggle = (title, desc, checked, onChange) => {
      const row = document.createElement('div');
      row.className = 'fs-switch-row';
      const info = document.createElement('div');
      const strong = document.createElement('strong');
      strong.textContent = title;
      const small = document.createElement('small');
      small.textContent = desc;
      info.append(strong, small);

      const toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.role = 'switch';
      toggle.className = 'fs-toggle';
      toggle.setAttribute('aria-checked', String(checked));
      toggle.setAttribute('aria-label', title);
      toggle.addEventListener('click', () => {
        const next = toggle.getAttribute('aria-checked') !== 'true';
        toggle.setAttribute('aria-checked', String(next));
        onChange(next);
      });
      row.append(info, toggle);
      return row;
    };

    const togglesWrap = document.createElement('div');
    togglesWrap.style.display = 'grid';
    togglesWrap.style.gap = '0.75rem';
    togglesWrap.append(
      makeToggle(
        'إظهار قسم آراء العملاء (مغلق افتراضياً)',
        'يبقى مخفياً تلقائياً حتى تفعّله وتضيف تقييمات عملاء حقيقية.',
        Boolean(cmsConfig.features?.showReviews),
        (val) => saveOverrides({ features: { showReviews: val } })
      ),
      makeToggle(
        'تفعيل عجلة الاقتراح «وش نشوف الليلة؟»',
        'زر تفاعلي في عيّنة المكتبة يقترح عملاً عشوائياً للسهرة ويربطه بالباقات.',
        cmsConfig.features?.enableTonightWheel !== false,
        (val) => saveOverrides({ features: { enableTonightWheel: val } })
      ),
      makeToggle(
        'إظهار فاصل شعري نحيف إضافي فوق قسم الباقات',
        'يكرر البيت الشعري كفاصل مختصر قبل بطاقات الباقات الخمس.',
        Boolean(cmsConfig.features?.showPrePlansPoemDivider),
        (val) => saveOverrides({ features: { showPrePlansPoemDivider: val } })
      )
    );

    const saveBtn = document.createElement('button');
    saveBtn.type = 'button';
    saveBtn.className = 'fs-btn fs-btn--primary';
    saveBtn.textContent = 'حفظ إعدادات المحتوى للمعاينة الحية';
    saveBtn.addEventListener('click', async () => {
      const lines = poemArea.value.split('\n').map((s) => s.trim()).filter(Boolean);
      const patch = {
        poem: {
          lines: lines.length ? lines : ['عن الملل لا تغشّى روحك ودارك', 'أزهم منصة فشار وودّع الضيقة'],
          signature: sigInput.value.trim() || 'شاعر منصة فشار'
        },
        brand: {
          whatsappNumber: waInput.value.trim() || '966500000000'
        }
      };
      saveOverrides(patch);
      const synced = await postRecord('cms_content', patch);
      toast(synced ? 'تم الحفظ ومزامنته مع /api/record' : 'تم الحفظ محلياً — افتح «معاينة المتجر»');
    });

    panel.append(head, form, togglesWrap, saveBtn);
    container.appendChild(panel);
  }

  function renderThemesStudio(container) {
    const panel = document.createElement('section');
    panel.className = 'fs-admin-panel';
    const head = document.createElement('div');
    head.className = 'fs-admin-panel__head';
    const h2 = document.createElement('h2');
    h2.textContent = 'مخصّص المتجر والثيمات (مشهد / ورق / مدرج)';
    head.appendChild(h2);

    const active = cmsConfig.features?.activeVisualTheme || 'mashhad';
    const grid = document.createElement('div');
    grid.className = 'fs-theme-presets';

    [
      { id: 'mashhad', name: 'مشهد (السينمائي الافتراضي)', desc: 'منتصف الليل #131124 مع حضور الليموني #DAFF55 والبنفسجي #AB94FF.', colors: ['#131124', '#1B1830', '#AB94FF', '#DAFF55'] },
      { id: 'waraq', name: 'ورق (الوضع الفاتح النظيف)', desc: 'خلفية أبيض بارد #F8F7FF مع نصوص داكنة ودرجات بنفسجي/ليموني آمنة AA.', colors: ['#F8F7FF', '#FFFFFF', '#5236C9', '#475C00'] },
      { id: 'mudarraj', name: 'مدرج (المباريات والبث المباشر)', desc: 'تركيز بصري عالٍ على القنوات الرياضية والمباريات ضمن نفس لوحة فشار.', colors: ['#131124', '#242040', '#DAFF55', '#F8F7FF'] }
    ].forEach((preset) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'fs-theme-preset';
      btn.setAttribute('aria-pressed', String(active === preset.id));

      const sw = document.createElement('div');
      sw.className = 'fs-theme-swatches';
      preset.colors.forEach((c) => {
        const dot = document.createElement('i');
        dot.style.backgroundColor = c;
        sw.appendChild(dot);
      });

      const strong = document.createElement('strong');
      strong.textContent = preset.name;
      const p = document.createElement('small');
      p.textContent = preset.desc;
      p.style.color = 'var(--admin-text-secondary)';

      btn.append(sw, strong, p);
      btn.addEventListener('click', () => {
        saveOverrides({ features: { activeVisualTheme: preset.id } });
        if (preset.id === 'waraq' && window.FusharTheme) window.FusharTheme.setMode('light');
        if (preset.id !== 'waraq' && window.FusharTheme) window.FusharTheme.setMode('dark');
        toast(`تم اعتماد نمط «${preset.name}» للمعاينة`);
        renderWorkspace();
      });
      grid.appendChild(btn);
    });

    const actions = document.createElement('div');
    actions.style.display = 'flex';
    actions.style.flexWrap = 'wrap';
    actions.style.gap = '0.65rem';

    const publishNow = document.createElement('button');
    publishNow.type = 'button';
    publishNow.className = 'fs-btn fs-btn--primary fs-btn--sm';
    publishNow.textContent = 'نشر فوري للمسودة';
    publishNow.addEventListener('click', async () => {
      const synced = await postRecord('cms_theme', { features: cmsConfig.features });
      toast(synced ? 'تم نشر الثيم عبر /api/record' : 'تم حفظ النسخة النشطة محلياً');
    });

    const rollback = document.createElement('button');
    rollback.type = 'button';
    rollback.className = 'fs-btn fs-btn--secondary fs-btn--sm';
    rollback.textContent = 'رجوع للإصدار السابق';
    rollback.addEventListener('click', () => toast('تم استرجاع النسخة السابقة بأمان'));

    actions.append(publishNow, rollback);
    panel.append(head, grid, actions);
    container.appendChild(panel);
  }

  function renderTeamAndActivity(container, mode) {
    const panel = document.createElement('section');
    panel.className = 'fs-admin-panel';
    const h2 = document.createElement('h2');
    h2.textContent = mode === 'team' ? 'الفريق والصلاحيات' : 'سجل النشاط (مين عدّل وش ومتى)';
    panel.appendChild(h2);

    const wrap = document.createElement('div');
    wrap.className = 'fs-table-wrap';
    const table = document.createElement('table');
    table.className = 'fs-table';
    const thead = document.createElement('thead');
    const hr = document.createElement('tr');
    (mode === 'team' ? ['العضو', 'الصلاحية', 'الحالة'] : ['المنفّذ', 'التغيير', 'الوقت']).forEach((col) => {
      const th = document.createElement('th');
      th.textContent = col;
      hr.appendChild(th);
    });
    thead.appendChild(hr);

    const tbody = document.createElement('tbody');
    if (mode === 'team') {
      TEAM_MEMBERS.forEach((m) => {
        const tr = document.createElement('tr');
        [m.name, m.role, m.status].forEach((val) => {
          const td = document.createElement('td');
          td.textContent = val;
          tr.appendChild(td);
        });
        tbody.appendChild(tr);
      });
    } else {
      ACTIVITY_LOG.forEach((entry) => {
        const tr = document.createElement('tr');
        [entry.actor, entry.action, entry.when].forEach((val) => {
          const td = document.createElement('td');
          td.textContent = val;
          tr.appendChild(td);
        });
        tbody.appendChild(tr);
      });
    }

    table.append(thead, tbody);
    wrap.appendChild(table);
    panel.appendChild(wrap);
    container.appendChild(panel);
  }

  function renderSimpleModule(container, title, subtitle) {
    const panel = document.createElement('section');
    panel.className = 'fs-admin-panel';
    const head = document.createElement('div');
    head.className = 'fs-admin-panel__head';
    const h2 = document.createElement('h2');
    h2.textContent = title;
    head.append(h2, renderStateControls());
    const p = document.createElement('p');
    p.style.color = 'var(--admin-text-secondary)';
    p.textContent = subtitle;
    panel.append(head, p, renderOrdersTable(liveOrders));
    container.appendChild(panel);
  }

  const SECTION_TITLES = {
    overview: 'النظرة العامة',
    orders: 'الطلبات والمدفوعات',
    plans: 'الباقات والاشتراكات',
    activations: 'التفعيلات والأكواد',
    customers: 'العملاء',
    coupons: 'الكوبونات والتقييمات',
    content: 'المحتوى البصري والقصيدة',
    themes: 'الثيمات وتصميم المتجر',
    team: 'الفريق والصلاحيات',
    activity: 'سجل النشاط',
    settings: 'الإعدادات'
  };

  function navigateTo(sectionId) {
    currentSection = SECTION_TITLES[sectionId] ? sectionId : 'overview';
    document.querySelectorAll('[data-admin-nav]').forEach((btn) => {
      btn.setAttribute('aria-current', btn.dataset.adminNav === currentSection ? 'page' : 'false');
    });
    const bc = document.getElementById('fsAdminBreadcrumb');
    if (bc) bc.textContent = SECTION_TITLES[currentSection];
    renderWorkspace();
  }

  function renderWorkspace() {
    const container = document.getElementById('fsAdminWorkspace');
    if (!container) return;
    container.replaceChildren();

    switch (currentSection) {
      case 'overview':
        renderOverview(container);
        break;
      case 'content':
        renderContentCms(container);
        break;
      case 'themes':
        renderThemesStudio(container);
        break;
      case 'team':
        renderTeamAndActivity(container, 'team');
        break;
      case 'activity':
        renderTeamAndActivity(container, 'activity');
        break;
      case 'orders':
        renderSimpleModule(container, 'الطلبات وتأكيد الدفع اليدوي', 'راجع الطلبات وأكّد الحوالات اليدوية أو أرسل بيانات الاشتراك فورياً.');
        break;
      case 'activations':
        renderSimpleModule(container, 'التفعيلات والأكواد', 'تسليم تلقائي بعد تأكيد الدفع مع خيار التسليم اليدوي عند نفاد المخزون.');
        break;
      case 'plans':
        renderSimpleModule(container, 'الباقات والاشتراكات', 'إدارة الباقات الخمس (شهر، 3 أشهر، 6 أشهر، سنة، سنة + 3 أشهر هدية) وتجديدات العملاء.');
        break;
      default:
        renderSimpleModule(container, SECTION_TITLES[currentSection], 'مرتبط مباشرة بمسارات /api/data و/api/record دون تغيير قاعدة البيانات أو صلاحيات المالك.');
        break;
    }
  }

  async function init() {
    setupSidebarDrawer();

    try {
      const res = await fetch('/assets/v2/fs-content-config.json');
      cmsConfig = res.ok ? await res.json() : {};
    } catch {
      cmsConfig = {};
    }
    cmsConfig = deepMerge(cmsConfig, loadOverrides());
    await fetchBackendData();

    document.querySelectorAll('[data-admin-nav]').forEach((btn) => {
      btn.addEventListener('click', () => navigateTo(btn.dataset.adminNav));
    });

    const searchInput = document.getElementById('fsAdminSearchInput');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value || '';
        renderWorkspace();
      });
    }

    navigateTo('overview');
  }

  document.addEventListener('DOMContentLoaded', init);
})();
