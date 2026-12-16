/**
 * garut — Editorial Paper Boutique Shopify Theme JS
 */
(function () {
  'use strict';

  const STORAGE_WISHLIST = 'mm_wishlist_handles';

  /* --------------------------------------------------------------------------
     1. Scroll Reveal (IntersectionObserver)
     -------------------------------------------------------------------------- */
  function initReveals() {
    const nodes = document.querySelectorAll('[data-reveal]');
    if (!nodes.length) return;

    if (!('IntersectionObserver' in window)) {
      nodes.forEach((el) => el.setAttribute('data-reveal', 'visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.setAttribute('data-reveal', 'visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -32px 0px' }
    );

    nodes.forEach((el, idx) => {
      const delay = el.getAttribute('data-reveal-delay');
      if (delay) {
        el.style.transitionDelay = delay + 'ms';
      } else if (el.closest('.mm-product-grid, .mm-comparison-grid, .mm-showcase-grid')) {
        el.style.transitionDelay = Math.min((idx % 4) * 60, 240) + 'ms';
      }
      observer.observe(el);
    });
  }

  /* --------------------------------------------------------------------------
     2. Header Mega-Menu, Search Drawer, Cart Drawer & Discount Modal
     -------------------------------------------------------------------------- */
  function initOverlays() {
    const backdrop = document.getElementById('mm-backdrop');
    const shopTrigger = document.querySelectorAll('[data-drawer-trigger="shop"]');
    const searchTrigger = document.querySelectorAll('[data-drawer-trigger="search"]');
    const shopDrawer = document.getElementById('mm-shop-drawer');
    const searchDrawer = document.getElementById('mm-search-drawer');
    const cartDrawer = document.getElementById('mm-cart-drawer');
    const discountModal = document.getElementById('mm-discount-modal');

    function closeAll() {
      [shopDrawer, searchDrawer, cartDrawer, discountModal].forEach((el) => {
        if (el) el.classList.remove('is-open');
      });
      document.querySelectorAll('[data-drawer-trigger]').forEach((btn) => {
        btn.setAttribute('aria-expanded', 'false');
      });
      if (backdrop) backdrop.classList.remove('is-visible');
      document.body.style.overflow = '';
    }

    function openTarget(target, triggerType) {
      const wasOpen = target && target.classList.contains('is-open');
      closeAll();
      if (wasOpen || !target) return;

      target.classList.add('is-open');
      if (backdrop) backdrop.classList.add('is-visible');
      if (triggerType) {
        document
          .querySelectorAll('[data-drawer-trigger="' + triggerType + '"]')
          .forEach((btn) => btn.setAttribute('aria-expanded', 'true'));
      }
      if (target === cartDrawer || target === discountModal) {
        document.body.style.overflow = 'hidden';
      }
      if (target === searchDrawer) {
        const input = searchDrawer.querySelector('input[type="search"]');
        if (input) setTimeout(() => input.focus(), 120);
      }
    }

    shopTrigger.forEach((btn) => {
      btn.addEventListener('click', () => openTarget(shopDrawer, 'shop'));
    });

    searchTrigger.forEach((btn) => {
      btn.addEventListener('click', () => openTarget(searchDrawer, 'search'));
    });

    document.querySelectorAll('[data-open-cart]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        if (window.MM_THEME && window.MM_THEME.cartDrawerEnabled === false) return;
        e.preventDefault();
        openTarget(cartDrawer);
      });
    });

    document.querySelectorAll('[data-open-discount-modal]').forEach((btn) => {
      btn.addEventListener('click', () => openTarget(discountModal));
    });

    document.querySelectorAll('[data-close-overlay]').forEach((btn) => {
      btn.addEventListener('click', closeAll);
    });

    if (backdrop) {
      backdrop.addEventListener('click', closeAll);
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeAll();
    });

    window.MM_openCartDrawer = () => openTarget(cartDrawer);
    window.MM_closeOverlays = closeAll;
  }

  /* --------------------------------------------------------------------------
     3. Predictive Search Filter (Shopify /search/suggest.json + fallback)
     -------------------------------------------------------------------------- */
  function initPredictiveSearch() {
    const input = document.getElementById('mm-predictive-input');
    const resultsEl = document.getElementById('mm-predictive-results');
    if (!input || !resultsEl) return;

    let timer = null;
    input.addEventListener('input', () => {
      clearTimeout(timer);
      const q = input.value.trim();
      if (q.length < 2) {
        resultsEl.innerHTML = '';
        return;
      }

      timer = setTimeout(async () => {
        try {
          const url = (window.MM_THEME?.routes?.predictiveSearch || '/search/suggest.json') +
            '?q=' + encodeURIComponent(q) + '&resources[type]=product&resources[limit]=4';
          const res = await fetch(url);
          if (!res.ok) throw new Error('Search unavailable');
          const data = await res.json();
          const products = data?.resources?.results?.products || [];
          if (!products.length) {
            resultsEl.innerHTML = '<p style="color:var(--color-iron);font-size:14px;">No products found for "' + escapeHtml(q) + '".</p>';
            return;
          }
          resultsEl.innerHTML =
            '<div class="mm-mega-cards">' +
            products
              .map(
                (p) => `
                <a class="mm-mega-card" href="${p.url}">
                  <div class="mm-mega-card__media">
                    ${p.image ? `<img src="${p.image}" alt="${escapeHtml(p.title)}" loading="lazy">` : ''}
                  </div>
                  <p class="mm-mega-card__title">${escapeHtml(p.title)}</p>
                  <p class="mm-mega-card__sub">${p.price_min ? formatMoney(p.price_min * 100) : ''}</p>
                </a>`
              )
              .join('') +
            '</div>';
        } catch (err) {
          resultsEl.innerHTML = '';
        }
      }, 220);
    });
  }

  /* --------------------------------------------------------------------------
     4. AJAX Cart & Quantity Deals / Free Shipping Progress
     -------------------------------------------------------------------------- */
  function initCart() {
    document.addEventListener('click', async (e) => {
      const addBtn = e.target.closest('[data-add-to-cart]');
      if (!addBtn) return;

      const variantId = addBtn.getAttribute('data-variant-id');
      if (!variantId) return;

      const qty = Math.max(1, parseInt(addBtn.getAttribute('data-quantity') || '1', 10) || 1);
      const originalText = addBtn.textContent;
      addBtn.disabled = true;
      addBtn.textContent = 'Adding...';

      try {
        const res = await fetch('/cart/add.js', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ id: Number(variantId), quantity: qty }),
        });
        if (!res.ok) throw new Error('Cart add failed');
        await refreshCartDrawer();
        await refreshCartPageSection();
        addBtn.textContent = 'Added';
        setTimeout(() => {
          addBtn.textContent = originalText;
          addBtn.disabled = false;
        }, 900);
        if (window.MM_openCartDrawer && !document.querySelector('[data-cart-page-root]')) {
          window.MM_openCartDrawer();
        }
      } catch (err) {
        addBtn.textContent = originalText;
        addBtn.disabled = false;
      }
    });

    document.addEventListener('click', async (e) => {
      const qtyBtn = e.target.closest('[data-cart-change]');
      if (!qtyBtn) return;
      const line = Number(qtyBtn.getAttribute('data-line'));
      const quantity = Number(qtyBtn.getAttribute('data-quantity'));
      try {
        await fetch('/cart/change.js', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ line, quantity }),
        });
        await refreshCartDrawer();
        await refreshCartPageSection();
      } catch (err) {
        // Ignore when static preview
      }
    });
  }

  async function refreshCartPageSection() {
    const root = document.querySelector('[data-cart-page-root]');
    if (!root) return;
    const sectionId = root.getAttribute('data-section-id');
    const cartUrl = root.getAttribute('data-cart-url') || '/cart';
    if (!sectionId) return;
    try {
      const res = await fetch(cartUrl + '?section_id=' + encodeURIComponent(sectionId));
      if (!res.ok) return;
      const html = await res.text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const nextRoot = doc.querySelector('[data-cart-page-root]');
      if (nextRoot) {
        root.innerHTML = nextRoot.innerHTML;
      }
    } catch {}
  }

  function initCartPage() {
    document.addEventListener('click', async (e) => {
      const changeBtn = e.target.closest('[data-cart-page-change]');
      if (changeBtn) {
        const line = Number(changeBtn.getAttribute('data-line'));
        const quantity = Math.max(0, Number(changeBtn.getAttribute('data-quantity')));
        const row = changeBtn.closest('[data-cart-line-row]');
        if (row) row.classList.add('is-updating');
        try {
          const res = await fetch('/cart/change.js', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({ line, quantity }),
          });
          if (res.ok) {
            const cart = await res.json();
            updateCartUI(cart);
            await refreshCartPageSection();
          }
        } catch {
          if (row) row.classList.remove('is-updating');
        }
        return;
      }

      const applyBtn = e.target.closest('[data-cart-discount-apply]');
      if (applyBtn) {
        const root = applyBtn.closest('[data-cart-page-root]');
        const input = root ? root.querySelector('[data-cart-discount-input]') : null;
        const feedback = root ? root.querySelector('[data-cart-discount-feedback]') : null;
        const code = input ? input.value.trim() : '';
        if (!code) {
          if (feedback) {
            feedback.textContent = 'Please enter a valid discount code.';
            feedback.hidden = false;
          }
          return;
        }
        window.location.href = '/discount/' + encodeURIComponent(code) + '?redirect=' + encodeURIComponent(window.location.pathname || '/cart');
      }
    });
  }

  async function refreshCartDrawer() {
    try {
      const res = await fetch('/cart.js', { headers: { Accept: 'application/json' } });
      if (!res.ok) return;
      const cart = await res.json();
      updateCartUI(cart);
    } catch (err) {
      // Ignore in static preview
    }
  }

  function updateCartUI(cart) {
    document.querySelectorAll('[data-cart-count]').forEach((el) => {
      el.textContent = String(cart.item_count);
      el.setAttribute('data-count', String(cart.item_count));
    });

    const bodyEl = document.getElementById('mm-cart-items');
    const subtotalEl = document.getElementById('mm-cart-subtotal');
    const progressTextEl = document.getElementById('mm-cart-progress-text');
    const progressFillEl = document.getElementById('mm-cart-progress-fill');
    const dealTextEl = document.getElementById('mm-cart-deal-text');

    if (subtotalEl) {
      subtotalEl.textContent = formatMoney(cart.total_price);
    }

    const thresholdCents = (window.MM_THEME?.freeShippingThreshold || 100) * 100;
    if (progressTextEl && progressFillEl) {
      const pct = Math.min(100, Math.round((cart.total_price / thresholdCents) * 100));
      progressFillEl.style.width = pct + '%';
      if (cart.total_price >= thresholdCents) {
        progressTextEl.textContent = 'Free shipping unlocked!';
      } else {
        const diff = formatMoney(thresholdCents - cart.total_price);
        progressTextEl.textContent = 'Add ' + diff + ' more for free shipping';
      }
    }

    if (dealTextEl) {
      const c = cart.item_count;
      if (c >= 10) {
        dealTextEl.textContent = '15% quantity deal unlocked (10+ items)';
      } else if (c >= 5) {
        dealTextEl.textContent = '10% off unlocked! Add ' + (10 - c) + ' more for 15% off.';
      } else if (c >= 3) {
        dealTextEl.textContent = '5% off unlocked! Add ' + (5 - c) + ' more for 10% off.';
      } else {
        dealTextEl.textContent = 'Buy 3 items to get 5% off · 5 for 10% · 10+ for 15%';
      }
    }

    if (!bodyEl) return;
    if (!cart.items.length) {
      bodyEl.innerHTML =
        '<p style="color:var(--color-iron);margin:0;">Your bag is currently empty.</p>' +
        '<a href="/collections/all" class="mm-btn mm-btn--primary" style="margin-top:20px;">Continue shopping</a>';
      return;
    }

    bodyEl.innerHTML = cart.items
      .map(
        (item, index) => `
        <div class="mm-cart-item">
          <img class="mm-cart-item__img" src="${item.image || ''}" alt="${escapeHtml(item.title)}" loading="lazy">
          <div>
            <div style="display:flex;justify-content:space-between;gap:8px;">
              <a href="${item.url}" style="font-weight:500;font-size:15px;">${escapeHtml(item.product_title)}</a>
              <span style="font-size:14px;">${formatMoney(item.final_line_price)}</span>
            </div>
            ${item.variant_title ? `<p style="margin:4px 0 0;font-size:13px;color:var(--color-iron);">${escapeHtml(item.variant_title)}</p>` : ''}
            <div style="display:flex;align-items:center;justify-content:space-between;margin-top:12px;">
              <div class="mm-cart-qty">
                <button type="button" aria-label="Decrease quantity" data-cart-change data-line="${index + 1}" data-quantity="${item.quantity - 1}">−</button>
                <span>${item.quantity}</span>
                <button type="button" aria-label="Increase quantity" data-cart-change data-line="${index + 1}" data-quantity="${item.quantity + 1}">+</button>
              </div>
              <button type="button" class="mm-btn--nav" style="font-size:12px;color:var(--color-iron);" data-cart-change data-line="${index + 1}" data-quantity="0">Remove</button>
            </div>
          </div>
        </div>`
      )
      .join('');
  }

  /* --------------------------------------------------------------------------
     5. Wishlist Toggle (persisted in localStorage)
     -------------------------------------------------------------------------- */
  function initWishlist() {
    function getWishlist() {
      try {
        return JSON.parse(localStorage.getItem(STORAGE_WISHLIST) || '[]');
      } catch {
        return [];
      }
    }

    function syncWishlistUI() {
      const list = getWishlist();
      document.querySelectorAll('[data-wishlist-count]').forEach((badge) => {
        badge.textContent = String(list.length);
        badge.setAttribute('data-count', String(list.length));
      });
      document.querySelectorAll('[data-wishlist-toggle]').forEach((btn) => {
        const handle = btn.getAttribute('data-wishlist-toggle');
        const saved = list.includes(handle);
        btn.setAttribute('aria-pressed', saved ? 'true' : 'false');
      });
    }

    document.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-wishlist-toggle]');
      if (!btn) return;
      e.preventDefault();
      const handle = btn.getAttribute('data-wishlist-toggle');
      const list = getWishlist();
      const idx = list.indexOf(handle);
      if (idx === -1) {
        list.push(handle);
      } else {
        list.splice(idx, 1);
      }
      try {
        localStorage.setItem(STORAGE_WISHLIST, JSON.stringify(list));
      } catch {}
      syncWishlistUI();
    });

    syncWishlistUI();
  }

  /* --------------------------------------------------------------------------
     6. Horizontal Snap Carousels + Card Inner Media Sliders
     -------------------------------------------------------------------------- */
  function initCarousels() {
    document.querySelectorAll('[data-carousel-section]').forEach((section) => {
      const rail = section.querySelector('[data-carousel-rail]');
      const prevBtn = section.querySelector('[data-carousel-prev]');
      const nextBtn = section.querySelector('[data-carousel-next]');
      if (!rail) return;

      const step = () => Math.min(rail.clientWidth * 0.8, 380);
      if (prevBtn) {
        prevBtn.addEventListener('click', () => rail.scrollBy({ left: -step(), behavior: 'smooth' }));
      }
      if (nextBtn) {
        nextBtn.addEventListener('click', () => rail.scrollBy({ left: step(), behavior: 'smooth' }));
      }
    });

    document.querySelectorAll('[data-story-card]').forEach((card) => {
      const track = card.querySelector('.mm-story-card__slides');
      const dots = card.querySelectorAll('.mm-story-card__dot');
      if (!track || dots.length < 2) return;

      dots.forEach((dot, idx) => {
        dot.addEventListener('click', () => {
          track.scrollTo({ left: idx * track.clientWidth, behavior: 'smooth' });
        });
      });

      track.addEventListener('scroll', () => {
        const activeIdx = Math.round(track.scrollLeft / Math.max(track.clientWidth, 1));
        dots.forEach((d, i) => d.setAttribute('data-active', i === activeIdx ? 'true' : 'false'));
      });
    });
  }

  /* --------------------------------------------------------------------------
     7. Footer Mobile Accordions
     -------------------------------------------------------------------------- */
  function initAccordions() {
    document.querySelectorAll('[data-accordion-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (window.innerWidth >= 768 && btn.closest('.mm-footer__col')) return;
        const expanded = btn.getAttribute('aria-expanded') === 'true';
        const targetId = btn.getAttribute('aria-controls');
        const panel = targetId ? document.getElementById(targetId) : null;
        btn.setAttribute('aria-expanded', expanded ? 'false' : 'true');
        if (panel) {
          panel.setAttribute('data-collapsed', expanded ? 'true' : 'false');
        }
      });
    });
  }

  /* --------------------------------------------------------------------------
     8. Discount Modal Copy Code & Newsletter Interactive Forms
     -------------------------------------------------------------------------- */
  function initFormsAndCopy() {
    document.querySelectorAll('[data-copy-code]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const code = btn.getAttribute('data-copy-code');
        try {
          await navigator.clipboard.writeText(code);
          const orig = btn.textContent;
          btn.textContent = 'Copied ' + code + '!';
          setTimeout(() => (btn.textContent = orig), 1800);
        } catch {}
      });
    });

    document.querySelectorAll('[data-claim-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const formId = btn.getAttribute('data-claim-toggle');
        const form = document.getElementById(formId);
        if (form) {
          form.hidden = false;
          btn.hidden = true;
          const input = form.querySelector('input[type="email"]');
          if (input) input.focus();
        }
      });
    });
  }

  function formatMoney(cents) {
    if (typeof Shopify !== 'undefined' && typeof Shopify.formatMoney === 'function') {
      return Shopify.formatMoney(cents);
    }
    return '€' + (Number(cents || 0) / 100).toFixed(2);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* --------------------------------------------------------------------------
     9. Video Duration Sync (exact loop duration match when configured)
     -------------------------------------------------------------------------- */
  function initVideoDurations() {
    document.querySelectorAll('video[data-loop-duration]').forEach((video) => {
      const target = parseFloat(video.getAttribute('data-loop-duration'));
      if (!target || Number.isNaN(target) || target <= 0) return;

      let prevTime = 0;
      let loops = 0;

      video.addEventListener('timeupdate', () => {
        const dur = video.duration;
        if (!dur || Number.isNaN(dur)) return;

        if (video.currentTime < prevTime) {
          loops += 1;
        }
        prevTime = video.currentTime;

        const elapsed = loops * dur + video.currentTime;
        if (elapsed >= target) {
          loops = 0;
          prevTime = 0;
          video.currentTime = 0;
          video.play().catch(() => {});
        }
      });
    });
  }

  /* --------------------------------------------------------------------------
     10. Product Detail Page (Gallery Thumbs, Qty Stepper, Variants, Recs)
     -------------------------------------------------------------------------- */
  function initProductPage() {
    const pdpRoot = document.querySelector('[data-pdp-root]');
    if (pdpRoot) {
      const items = pdpRoot.querySelectorAll('[data-pdp-media-item]');
      const thumbs = pdpRoot.querySelectorAll('[data-pdp-thumb]');

      thumbs.forEach((thumb) => {
        thumb.addEventListener('click', () => {
          const idx = thumb.getAttribute('data-pdp-thumb');
          items.forEach((item) => {
            item.classList.toggle('is-active', item.getAttribute('data-pdp-media-item') === idx);
          });
          thumbs.forEach((btn) => {
            btn.classList.toggle('is-active', btn === thumb);
          });
        });
      });

      const qtyVal = pdpRoot.querySelector('[data-pdp-qty-val]');
      const qtyMinus = pdpRoot.querySelector('[data-pdp-qty-minus]');
      const qtyPlus = pdpRoot.querySelector('[data-pdp-qty-plus]');
      const addBtn = pdpRoot.querySelector('[data-add-to-cart]');
      let qty = 1;

      function syncQty() {
        if (qtyVal) qtyVal.textContent = String(qty);
        if (addBtn) addBtn.setAttribute('data-quantity', String(qty));
      }

      if (qtyMinus) {
        qtyMinus.addEventListener('click', () => {
          if (qty > 1) {
            qty -= 1;
            syncQty();
          }
        });
      }

      if (qtyPlus) {
        qtyPlus.addEventListener('click', () => {
          qty += 1;
          syncQty();
        });
      }

      const variantsJsonEl = pdpRoot.querySelector('[data-pdp-variants]');
      const optionSelects = pdpRoot.querySelectorAll('[data-pdp-option]');
      if (variantsJsonEl && optionSelects.length) {
        let variants = [];
        try {
          variants = JSON.parse(variantsJsonEl.textContent || '[]');
        } catch {}

        const variantInput = pdpRoot.querySelector('[data-pdp-variant-input]');
        const priceEl = pdpRoot.querySelector('[data-pdp-price]');
        const compareEl = pdpRoot.querySelector('[data-pdp-compare]');
        const badgeEl = pdpRoot.querySelector('[data-pdp-badge]');
        const tierUnits = pdpRoot.querySelectorAll('[data-pdp-tier-discount]');

        function updateVariant() {
          const selected = Array.from(optionSelects).map((sel) => sel.value);
          const match = variants.find((v) =>
            selected.every((val, i) => v.options[i] === val)
          );
          if (!match) return;

          if (variantInput) variantInput.value = String(match.id);
          if (priceEl) priceEl.textContent = formatMoney(match.price);
          if (compareEl) {
            if (match.compare_at_price && match.compare_at_price > match.price) {
              compareEl.textContent = formatMoney(match.compare_at_price);
              compareEl.hidden = false;
            } else {
              compareEl.hidden = true;
            }
          }
          if (badgeEl) {
            if (match.compare_at_price && match.compare_at_price > match.price) {
              const pct = Math.round(((match.compare_at_price - match.price) / match.compare_at_price) * 100);
              badgeEl.textContent = pct + '% OFF';
              badgeEl.hidden = false;
            } else {
              badgeEl.hidden = true;
            }
          }
          tierUnits.forEach((el) => {
            const disc = Number(el.getAttribute('data-pdp-tier-discount') || '0');
            const discounted = Math.round(match.price * (1 - disc / 100));
            el.textContent = formatMoney(discounted) + ' / ea';
          });
          if (addBtn) {
            addBtn.setAttribute('data-variant-id', String(match.id));
            addBtn.disabled = !match.available;
            addBtn.textContent = match.available
              ? (addBtn.getAttribute('data-label-add') || 'Add to cart')
              : (addBtn.getAttribute('data-label-sold') || 'Sold out');
          }
        }

        optionSelects.forEach((sel) => sel.addEventListener('change', updateVariant));
      }
    }

    document.querySelectorAll('[data-product-recommendations]').forEach((section) => {
      const url = section.getAttribute('data-url');
      if (!url) return;
      fetch(url)
        .then((res) => (res.ok ? res.text() : ''))
        .then((html) => {
          if (!html) return;
          const doc = new DOMParser().parseFromString(html, 'text/html');
          const nextGrid = doc.querySelector('[data-rec-grid]');
          const curGrid = section.querySelector('[data-rec-grid]');
          if (nextGrid && nextGrid.children.length > 0 && curGrid) {
            curGrid.innerHTML = nextGrid.innerHTML;
            initReveals();
            initWishlist();
          }
        })
        .catch(() => {});
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initReveals();
    initOverlays();
    initPredictiveSearch();
    initCart();
    initWishlist();
    initCarousels();
    initAccordions();
    initFormsAndCopy();
    initVideoDurations();
    initProductPage();
    initCartPage();
  });
})();
