/* ==========================================================================
   FUSHAR TV — Agent 2: Header Drawer, Hero Poster Wall & Poem Sticky Reveal
   Safe DOM construction (no raw HTML injection), reduced-motion compliant.
   ========================================================================== */
(() => {
  const reducedMotion = () =>
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = () =>
    window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  function setupDrawer() {
    const openBtn = document.getElementById('fsMenuOpen');
    const closeBtn = document.getElementById('fsMenuClose');
    const drawer = document.getElementById('fsDrawer');
    const backdrop = document.getElementById('fsDrawerBackdrop');
    if (!openBtn || !drawer || !backdrop) return;

    let lastFocused = null;
    const setOpen = (isOpen) => {
      drawer.dataset.open = String(isOpen);
      backdrop.dataset.open = String(isOpen);
      drawer.setAttribute('aria-hidden', String(!isOpen));
      openBtn.setAttribute('aria-expanded', String(isOpen));
      document.body.style.overflow = isOpen ? 'hidden' : '';
      if (isOpen) {
        lastFocused = document.activeElement;
        (closeBtn || drawer).focus();
      } else if (lastFocused && typeof lastFocused.focus === 'function') {
        lastFocused.focus();
      }
    };

    openBtn.addEventListener('click', () => setOpen(true));
    if (closeBtn) closeBtn.addEventListener('click', () => setOpen(false));
    backdrop.addEventListener('click', () => setOpen(false));
    drawer.querySelectorAll('a[href^="#"]').forEach((link) => {
      link.addEventListener('click', () => setOpen(false));
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && drawer.dataset.open === 'true') {
        setOpen(false);
      }
    });
  }

  function renderHeroWall(posters) {
    const plane = document.getElementById('fsHeroWallPlane');
    if (!plane || !Array.isArray(posters) || posters.length === 0) return;
    plane.replaceChildren();

    const cols = 4;
    for (let c = 0; c < cols; c++) {
      const col = document.createElement('div');
      col.className = 'fs-hero-col';
      col.dataset.dir = c % 2 === 0 ? 'up' : 'down';

      const slice = posters.filter((_, idx) => idx % cols === c);
      const looped = [...slice, ...slice];
      looped.forEach((item) => {
        const card = document.createElement('div');
        card.className = 'fs-hero-poster';
        const img = document.createElement('img');
        img.src = item.src;
        img.alt = '';
        img.decoding = 'async';
        img.loading = 'eager';
        img.width = 300;
        img.height = 450;
        card.appendChild(img);
        col.appendChild(card);
      });
      plane.appendChild(col);
    }

    if (reducedMotion() || !finePointer()) return;

    const hero = document.getElementById('top');
    if (!hero) return;
    let rafId = 0;
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;

    const tick = () => {
      currentX += (targetX - currentX) * 0.08;
      currentY += (targetY - currentY) * 0.08;
      plane.style.transform =
        `rotateX(${12 + currentY}deg) rotateZ(-8deg) translate3d(${currentX * 14}px, ${currentY * 10}px, 0) scale(1.12)`;
      if (Math.abs(targetX - currentX) > 0.01 || Math.abs(targetY - currentY) > 0.01) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    hero.addEventListener('pointermove', (e) => {
      const rect = hero.getBoundingClientRect();
      targetX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      targetY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      if (!rafId) rafId = requestAnimationFrame(tick);
    }, { passive: true });
  }

  function appendHighlightedText(container, text, highlights) {
    if (!Array.isArray(highlights) || highlights.length === 0) {
      container.textContent = text;
      return;
    }

    let remaining = text;
    while (remaining.length > 0) {
      let earliestIndex = -1;
      let matchedRule = null;

      for (const rule of highlights) {
        if (!rule || !rule.text) continue;
        const idx = remaining.indexOf(rule.text);
        if (idx !== -1 && (earliestIndex === -1 || idx < earliestIndex)) {
          earliestIndex = idx;
          matchedRule = rule;
        }
      }

      if (earliestIndex === -1 || !matchedRule) {
        container.appendChild(document.createTextNode(remaining));
        break;
      }

      if (earliestIndex > 0) {
        container.appendChild(document.createTextNode(remaining.slice(0, earliestIndex)));
      }

      const span = document.createElement('span');
      span.className = matchedRule.tone === 'violet' ? 'fs-poem-hl-violet' : 'fs-poem-hl-lime';
      span.textContent = matchedRule.text;
      container.appendChild(span);

      remaining = remaining.slice(earliestIndex + matchedRule.text.length);
    }
  }

  function setupPoemSection(config) {
    const section = document.getElementById('poem');
    const linesWrap = document.getElementById('fsPoemLines');
    const sigEl = document.getElementById('fsPoemSignature');
    const miniDivider = document.getElementById('fsPoemMiniDivider');
    if (!section || !linesWrap) return;

    const poem = config.poem || {
      lines: [
        'عن الملل لا تغشّى روحك ودارك',
        'أزهم منصة فشار وودّع الضيقة'
      ],
      signature: 'شاعر منصة فشار',
      highlights: [
        { text: 'فشار', tone: 'lime' },
        { text: 'ودّع الضيقة', tone: 'violet' }
      ]
    };

    const lines = Array.isArray(poem.lines) && poem.lines.length ? poem.lines : [
      'عن الملل لا تغشّى روحك ودارك',
      'أزهم منصة فشار وودّع الضيقة'
    ];

    section.style.setProperty('--fs-poem-lines', String(lines.length));
    linesWrap.replaceChildren();

    const lineEls = lines.map((lineText) => {
      const p = document.createElement('p');
      p.className = 'fs-poem-line';
      appendHighlightedText(p, lineText, poem.highlights);
      linesWrap.appendChild(p);
      return p;
    });

    if (sigEl) {
      sigEl.textContent = `— ${poem.signature || 'شاعر منصة فشار'}`;
    }

    // Optional thin poetic divider above plans
    if (miniDivider) {
      const showDivider = Boolean(config.features && config.features.showPrePlansPoemDivider);
      miniDivider.hidden = !showDivider;
      if (showDivider) {
        miniDivider.replaceChildren();
        const wrap = document.createElement('div');
        wrap.className = 'fs-wrap';
        const quote = document.createElement('p');
        appendHighlightedText(quote, lines.join(' — '), poem.highlights);
        const small = document.createElement('small');
        small.textContent = `— ${poem.signature || 'شاعر منصة فشار'}`;
        wrap.append(quote, small);
        miniDivider.appendChild(wrap);
      }
    }

    if (reducedMotion()) {
      lineEls.forEach((el) => {
        el.style.setProperty('--line-opacity', '1');
        el.style.setProperty('--line-y', '0px');
      });
      return;
    }

    let ticking = false;
    const updateScroll = () => {
      ticking = false;
      const rect = section.getBoundingClientRect();
      const scrollSpan = Math.max(1, section.offsetHeight - window.innerHeight * 0.72);
      const progress = Math.min(1, Math.max(0, -rect.top / scrollSpan));
      const activeFloat = progress * (lineEls.length - 0.15);

      lineEls.forEach((el, idx) => {
        const diff = idx - activeFloat;
        let opacity = 1;
        let translateY = 0;

        if (diff > 0.35) {
          // Upcoming line (crisp text, no blur)
          opacity = 0.18;
          translateY = 18;
        } else if (diff < -0.55) {
          // Passed line (crisp text, no blur)
          opacity = 0.35;
          translateY = -8;
        } else {
          // Current focus line
          opacity = 1;
          translateY = Math.round(diff * 14);
        }

        el.style.setProperty('--line-opacity', String(opacity));
        el.style.setProperty('--line-y', `${translateY}px`);
      });

      if (sigEl) {
        sigEl.style.setProperty('--sig-opacity', progress > 0.55 ? '1' : '0.45');
      }
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(updateScroll);
      }
    };

    updateScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
  }

  window.FusharV2HeroPoem = Object.freeze({
    init(config) {
      setupDrawer();
      renderHeroWall(config.heroPosters || []);
      setupPoemSection(config);
    }
  });
})();
