/* ==========================================================================
   FUSHAR TV — Agent 4: Live Site 4-Tab Showcase, Lightbox, Device Stage & Reviews
   Safe DOM builders, hidden-by-default reviews, interactive hotspots.
   ========================================================================== */
(() => {
  function createIcon(id, cls = 'fs-ico') {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', cls);
    svg.setAttribute('aria-hidden', 'true');
    const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    use.setAttribute('href', `/assets/v2/fs-icons.svg#${id}`);
    svg.appendChild(use);
    return svg;
  }

  function setupLightbox() {
    const dlg = document.getElementById('fsLightboxDialog');
    if (!dlg) return () => {};

    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) dlg.close();
    });

    return (src, title) => {
      dlg.replaceChildren();
      const body = document.createElement('div');
      body.className = 'fs-lightbox-body';

      const head = document.createElement('div');
      head.className = 'fs-lightbox-head';
      const h3 = document.createElement('h3');
      h3.textContent = title || 'معاينة بالحجم الكامل';
      const closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'fs-icon-btn';
      closeBtn.setAttribute('aria-label', 'إغلاق التكبير');
      closeBtn.appendChild(createIcon('ico-close'));
      closeBtn.addEventListener('click', () => dlg.close());
      head.append(h3, closeBtn);

      const img = document.createElement('img');
      img.className = 'fs-lightbox-img';
      img.src = src;
      img.alt = title || 'لقطة شاشة';

      body.append(head, img);
      dlg.appendChild(body);
      if (typeof dlg.showModal === 'function') {
        if (!dlg.open) dlg.showModal();
      } else {
        dlg.setAttribute('open', '');
      }
    };
  }

  function setupLiveSite(config, openLightbox) {
    const tabsEl = document.getElementById('fsLiveTabs');
    const desktopImg = document.getElementById('fsLiveDesktopImg');
    const mobileImg = document.getElementById('fsLiveMobileImg');
    const captionEl = document.getElementById('fsLiveCaption');
    const zoomDesktop = document.getElementById('fsLiveZoomDesktop');
    const zoomMobile = document.getElementById('fsLiveZoomMobile');
    const tabs = Array.isArray(config.liveSiteTabs) ? config.liveSiteTabs : [];
    if (!tabsEl || tabs.length === 0) return;

    let current = tabs[0];

    const renderTab = (tab) => {
      current = tab;
      if (desktopImg) {
        desktopImg.src = tab.desktopSrc;
        desktopImg.alt = `${tab.label} — نسخة سطح المكتب`;
      }
      if (mobileImg) {
        mobileImg.src = tab.mobileSrc;
        mobileImg.alt = `${tab.label} — نسخة الجوال`;
      }
      if (captionEl) {
        captionEl.textContent = tab.caption || tab.label;
      }
    };

    tabsEl.replaceChildren();
    tabs.forEach((tab, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.role = 'tab';
      btn.className = 'fs-filter-tab';
      btn.textContent = tab.label;
      btn.setAttribute('aria-selected', String(idx === 0));
      btn.addEventListener('click', () => {
        tabsEl.querySelectorAll('.fs-filter-tab').forEach((b) => b.setAttribute('aria-selected', 'false'));
        btn.setAttribute('aria-selected', 'true');
        renderTab(tab);
      });
      tabsEl.appendChild(btn);
    });

    if (zoomDesktop) {
      zoomDesktop.addEventListener('click', () => openLightbox(current.desktopSrc, `${current.label} — سطح المكتب`));
    }
    if (zoomMobile) {
      zoomMobile.addEventListener('click', () => openLightbox(current.mobileSrc, `${current.label} — الجوال`));
    }

    renderTab(current);
  }

  function setupDeviceStage(config, openLightbox) {
    const tabsEl = document.getElementById('fsStageTabs');
    const tvImg = document.getElementById('fsStageTvImg');
    const ipadImg = document.getElementById('fsStageIpadImg');
    const phoneImg = document.getElementById('fsStagePhoneImg');
    const hotspotsWrap = document.getElementById('fsStageHotspots');
    const hotspotNote = document.getElementById('fsHotspotNote');
    const zoomTv = document.getElementById('fsStageZoomTv');
    const zoomIpad = document.getElementById('fsStageZoomIpad');
    const zoomPhone = document.getElementById('fsStageZoomPhone');
    const tabs = Array.isArray(config.deviceStageTabs) ? config.deviceStageTabs : [];
    if (!tabsEl || tabs.length === 0) return;

    let current = tabs[0];

    const showNote = (spot) => {
      if (!hotspotNote) return;
      if (!spot) {
        hotspotNote.hidden = true;
        return;
      }
      hotspotNote.hidden = false;
      hotspotNote.replaceChildren();
      const wrap = document.createElement('div');
      const strong = document.createElement('strong');
      strong.textContent = spot.title;
      const p = document.createElement('p');
      p.textContent = spot.desc;
      wrap.append(strong, p);
      hotspotNote.appendChild(wrap);
    };

    const renderTab = (tab) => {
      current = tab;
      if (tvImg) {
        tvImg.src = tab.tvSrc;
        tvImg.alt = `${tab.label} على Smart TV`;
      }
      if (ipadImg) {
        ipadImg.src = tab.ipadSrc;
        ipadImg.alt = `${tab.label} على iPad`;
      }
      if (phoneImg) {
        phoneImg.src = tab.phoneSrc;
        phoneImg.alt = `${tab.label} على الجوال`;
      }

      if (hotspotsWrap) {
        hotspotsWrap.replaceChildren();
        const spots = Array.isArray(tab.hotspots) ? tab.hotspots : [];
        spots.forEach((spot, idx) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'fs-hotspot fs-num';
          btn.style.insetInlineStart = `${spot.x}%`;
          btn.style.insetBlockStart = `${spot.y}%`;
          btn.setAttribute('aria-label', spot.title);
          btn.textContent = String(idx + 1);
          btn.addEventListener('click', () => showNote(spot));
          hotspotsWrap.appendChild(btn);
        });
        showNote(spots[0] || null);
      }
    };

    tabsEl.replaceChildren();
    tabs.forEach((tab, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.role = 'tab';
      btn.className = 'fs-filter-tab';
      btn.textContent = tab.label;
      btn.setAttribute('aria-selected', String(idx === 0));
      btn.addEventListener('click', () => {
        tabsEl.querySelectorAll('.fs-filter-tab').forEach((b) => b.setAttribute('aria-selected', 'false'));
        btn.setAttribute('aria-selected', 'true');
        renderTab(tab);
      });
      tabsEl.appendChild(btn);
    });

    if (zoomTv) zoomTv.addEventListener('click', () => openLightbox(current.tvSrc, `${current.label} — Smart TV`));
    if (zoomIpad) zoomIpad.addEventListener('click', () => openLightbox(current.ipadSrc, `${current.label} — iPad`));
    if (zoomPhone) zoomPhone.addEventListener('click', () => openLightbox(current.phoneSrc, `${current.label} — الجوال`));

    renderTab(current);
  }

  function setupReviews(config) {
    const sec = document.getElementById('reviews');
    const grid = document.getElementById('fsReviewsGrid');
    if (!sec || !grid) return;

    const show = Boolean(config.features && config.features.showReviews);
    const reviews = Array.isArray(config.reviews) ? config.reviews : [];
    // Strictly hidden by default until enabled AND real reviews exist
    if (!show || reviews.length === 0) {
      sec.hidden = true;
      return;
    }

    sec.hidden = false;
    grid.replaceChildren();
    reviews.forEach((rev) => {
      const card = document.createElement('article');
      card.className = 'fs-review-card';
      const header = document.createElement('strong');
      header.textContent = rev.name || 'عميل فشار';
      const body = document.createElement('p');
      body.textContent = rev.text || '';
      const rating = document.createElement('span');
      rating.className = 'fs-num';
      rating.textContent = `${rev.rating || 5} / 5`;
      card.append(header, body, rating);
      grid.appendChild(card);
    });
  }

  function setupWhatsapp(config) {
    const brand = config.brand || {};
    const num = String(brand.whatsappNumber || '966500000000').replace(/[^\d]/g, '');
    const text = encodeURIComponent(brand.whatsappPrefill || 'السلام عليكم، أستفسر عن اشتراكات فشار TV');
    const url = `https://wa.me/${num}?text=${text}`;
    document.querySelectorAll('[data-fs-wa-link]').forEach((a) => {
      a.href = url;
    });
  }

  window.FusharV2Showcase = Object.freeze({
    init(config) {
      const openLightbox = setupLightbox();
      setupLiveSite(config, openLightbox);
      setupDeviceStage(config, openLightbox);
      setupReviews(config);
      setupWhatsapp(config);
    }
  });
})();
