(() => {
  const root = document.documentElement;

  const applyScheme = (mode, persist = true) => {
    root.setAttribute('data-scheme', mode);
    const tc = document.querySelector('meta[name="theme-color"]');
    if (tc) {
      tc.setAttribute('content', mode === 'light' ? '#FDF6F9' : '#050305');
    }
    if (persist) {
      try {
        localStorage.setItem('nz_theme_scheme', mode);
      } catch (e) {}
    }
  };

  const initThemeTokens = () => {
    const schemeDefault = root.getAttribute('data-scheme-default') || 'dark';
    let saved = null;
    try {
      saved = localStorage.getItem('nz_theme_scheme');
    } catch (e) {}
    if (saved !== 'light' && saved !== 'dark') {
      saved =
        schemeDefault === 'system'
          ? window.matchMedia('(prefers-color-scheme: dark)').matches
            ? 'dark'
            : 'light'
          : schemeDefault;
    }
    applyScheme(saved, false);

    const hex = root.getAttribute('data-accent-color');
    if (hex) {
      const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex.trim());
      if (m) {
        root.style.setProperty(
          '--cl-accent',
          `${parseInt(m[1], 16)}, ${parseInt(m[2], 16)}, ${parseInt(m[3], 16)}`,
        );
      }
    }
  };

  initThemeTokens();

  const initUI = () => {
    document.addEventListener('click', (event) => {
      const toggleBtn = event.target.closest('[data-scheme-toggle]');
      if (toggleBtn) {
        const current = root.getAttribute('data-scheme') || 'dark';
        applyScheme(current === 'dark' ? 'light' : 'dark', true);
        return;
      }

      const scrollTopBtn = event.target.closest('[data-scroll-top]');
      if (scrollTopBtn) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      const menuBtn = event.target.closest('[data-mobile-menu-toggle]');
      if (menuBtn) {
        const menu = document.getElementById('mobile-menu');
        if (menu) {
          const isHidden = menu.hasAttribute('hidden');
          if (isHidden) {
            menu.removeAttribute('hidden');
            menuBtn.setAttribute('aria-expanded', 'true');
          } else {
            menu.setAttribute('hidden', '');
            menuBtn.setAttribute('aria-expanded', 'false');
          }
        }
        return;
      }

      const mobileMenu = document.getElementById('mobile-menu');
      if (mobileMenu && !mobileMenu.hasAttribute('hidden')) {
        if (event.target.closest('#mobile-menu a') || !event.target.closest('#navbar')) {
          mobileMenu.setAttribute('hidden', '');
          const btn = document.querySelector('[data-mobile-menu-toggle]');
          if (btn) btn.setAttribute('aria-expanded', 'false');
        }
      }

      const faqBtn = event.target.closest('[data-faq-toggle]');
      if (faqBtn) {
        const item = faqBtn.closest('[data-faq-item]');
        const panel = item?.querySelector('[data-faq-panel]');
        const chevron = faqBtn.querySelector('[data-faq-chevron]');
        if (!panel) return;
        const isOpen = panel.classList.toggle('faq-panel-open');
        faqBtn.setAttribute('aria-expanded', String(isOpen));
        if (chevron) chevron.classList.toggle('rotate-180', isOpen);
      }
    });

    const nav = document.getElementById('navbar');
    if (nav) {
      const updateScroll = () => nav.classList.toggle('nav-scrolled', window.scrollY > 8);
      updateScroll();
      window.addEventListener('scroll', updateScroll, { passive: true });

      const pillContainer = nav.querySelector('[data-nav-pills]');
      const pillInd = nav.querySelector('[data-nav-pill-ind]');
      if (pillContainer && pillInd) {
        const placePill = (el) => {
          if (!el) {
            pillInd.style.opacity = '0';
            return;
          }
          const r = el.getBoundingClientRect();
          const pr = pillContainer.getBoundingClientRect();
          pillInd.style.opacity = '1';
          pillInd.style.width = r.width + 'px';
          pillInd.style.transform = `translateX(${r.left - pr.left}px)`;
        };

        const restPill = () => placePill(pillContainer.querySelector('.nav-active'));
        requestAnimationFrame(() => {
          pillInd.style.transition = 'none';
          restPill();
          void pillInd.offsetWidth;
          pillInd.style.transition = '';
        });
        window.addEventListener('resize', restPill);

        pillContainer.querySelectorAll('a').forEach((link) => {
          link.addEventListener('mouseenter', () => placePill(link));
        });
        pillContainer.addEventListener('mouseleave', restPill);
      }
    }

    const searchInput = document.getElementById('product-search');
    if (searchInput) {
      const grid = document.getElementById('product-grid');
      const searchEmpty = document.getElementById('search-empty');
      const filterProducts = () => {
        if (!grid) return;
        const query = searchInput.value.trim().toLowerCase();
        let shown = 0;
        grid.querySelectorAll('[data-category-product]').forEach((li) => {
          const name = (li.dataset.productName || '').toLowerCase();
          const matches = !query || name.includes(query);
          li.setAttribute('data-search-hidden', matches ? 'false' : 'true');
          if (matches && !li.hasAttribute('hidden')) {
            shown++;
          }
        });
        if (searchEmpty) {
          if (query && shown === 0) {
            searchEmpty.removeAttribute('hidden');
          } else {
            searchEmpty.setAttribute('hidden', '');
          }
        }
      };
      searchInput.addEventListener('input', filterProducts);
    }

    const dsrEls = document.querySelectorAll('[data-dsr]');
    if (dsrEls.length) {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduced || !('IntersectionObserver' in window)) {
        dsrEls.forEach((el) => el.classList.add('rv-in'));
      } else {
        const io = new IntersectionObserver(
          (entries) => {
            let i = 0;
            entries
              .filter((entry) => entry.isIntersecting)
              .sort((a, b) => (a.target.compareDocumentPosition(b.target) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
              .forEach((entry) => {
                entry.target.style.setProperty('--rv-i', String(Math.min(i++, 8)));
                entry.target.classList.add('rv-in');
                io.unobserve(entry.target);
              });
          },
          { threshold: 0.05, rootMargin: '0px 0px -3% 0px' },
        );
        dsrEls.forEach((el) => io.observe(el));
      }
    }

    if (
      !window.matchMedia('(pointer: coarse)').matches &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      let raf = null;
      document.addEventListener(
        'pointermove',
        (event) => {
          const el = event.target.closest?.('.hfx-spotlight');
          if (!el || raf) return;
          raf = requestAnimationFrame(() => {
            raf = null;
            const r = el.getBoundingClientRect();
            el.style.setProperty('--mx', event.clientX - r.left + 'px');
            el.style.setProperty('--my', event.clientY - r.top + 'px');
          });
        },
        { passive: true },
      );
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initUI);
  } else {
    initUI();
  }
})();
