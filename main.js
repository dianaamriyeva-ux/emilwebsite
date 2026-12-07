/* ===========================================================
   EMIL AMRIEV — Photographer Portfolio
   Shared site behaviour: mobile nav toggle, active link state
   =========================================================== */

(function () {
  'use strict';

  // Intro preloader: lock scrolling while the name is showing, then
  // release it and remove the overlay once the curtain has risen.
  const preloader = document.querySelector('.preloader');
  if (preloader) {
    document.body.classList.add('is-loading');

    preloader.addEventListener('animationend', (event) => {
      if (event.animationName === 'preloader-rise') {
        document.body.classList.remove('is-loading');
        preloader.remove();
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    const toggle = document.querySelector('.nav__toggle');
    const links = document.querySelector('.nav__links');

    if (toggle && links) {
      toggle.addEventListener('click', () => {
        const isOpen = links.classList.toggle('is-open');
        toggle.classList.toggle('is-open', isOpen);
        toggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
        document.body.style.overflow = isOpen ? 'hidden' : '';
        document.body.classList.toggle('nav-open', isOpen);
      });

      // Close the menu after choosing a destination.
      links.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', () => {
          links.classList.remove('is-open');
          toggle.classList.remove('is-open');
          toggle.setAttribute('aria-expanded', 'false');
          document.body.style.overflow = '';
          document.body.classList.remove('nav-open');
        });
      });
    }

    // Mark the current page's nav link as active.
    const currentPage = (window.location.pathname.split('/').pop() || 'index.html');
    document.querySelectorAll('.nav__links a').forEach((link) => {
      const href = link.getAttribute('href');
      if (href === currentPage) {
        link.classList.add('is-active');
      }
    });
  });
})();


// Contact modal: opens on any [data-modal-open="contact-modal"] trigger,
// closes on the × button, overlay click, or Escape key.
(function () {
  'use strict';

  const modal = document.getElementById('contact-modal');
  if (!modal) return;

  const openTriggers = document.querySelectorAll('[data-modal-open="contact-modal"]');
  const closeTriggers = modal.querySelectorAll('[data-modal-close]');
  let lastFocused = null;

  function openModal(e) {
    e.preventDefault();
    lastFocused = document.activeElement;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    modal.querySelector('.modal__close').focus();
  }

  function closeModal() {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
    if (lastFocused) lastFocused.focus();
  }

  openTriggers.forEach((btn) => btn.addEventListener('click', openModal));
  closeTriggers.forEach((el) => el.addEventListener('click', closeModal));

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('is-open')) closeModal();
  });
})();

// Back to top: smooth-scrolls to the top of the page on click.
(function () {
  'use strict';

  const backToTop = document.getElementById('back-to-top');
  if (!backToTop) return;

  backToTop.addEventListener('click', () => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  });
})();

// Stacked panels: every .panel is sticky and the next one slides over it.
// - a panel taller than the screen gets a negative `top`, so it only
//   pins once its bottom edge reaches the bottom of the screen;
// - the panel being covered gets --cover (0 → 1) so its content recedes;
// - nav links (#works, #about, #contacts) scroll to their panel.
(function () {
  'use strict';

  const panels = Array.from(document.querySelectorAll('.panel'));
  if (!panels.length) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let ticking = false;

  function isPinned() {
    return getComputedStyle(panels[0]).position === 'sticky';
  }

  const header = document.querySelector('.site-header');

  // Height of the fixed navbar: panels pin just below it.
  function headerHeight() {
    return header ? header.offsetHeight : 0;
  }

  function setTops() {
    const vh = window.innerHeight;
    const hh = headerHeight();
    const pinned = isPinned();
    document.documentElement.style.setProperty('--header-h', hh + 'px');
    panels.forEach((panel) => {
      panel.style.top = pinned ? Math.min(hh, vh - panel.offsetHeight) + 'px' : '';
    });
  }

  function updateCover() {
    ticking = false;
    if (reduceMotion || !isPinned()) {
      panels.forEach((panel) => panel.style.removeProperty('--cover'));
      return;
    }
    const vh = window.innerHeight;
    const hh = headerHeight();
    for (let i = 0; i < panels.length - 1; i++) {
      const rect = panels[i].getBoundingClientRect();
      const nextTop = panels[i + 1].getBoundingClientRect().top;
      const visible = Math.min(rect.bottom - Math.max(rect.top, hh), vh - hh) || 1;
      const p = Math.min(Math.max((rect.bottom - nextTop) / visible, 0), 1);
      if (p > 0) panels[i].style.setProperty('--cover', p.toFixed(3));
      else panels[i].style.removeProperty('--cover');
    }
  }

  function requestUpdate() {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(updateCover);
    }
  }

  // Where a panel starts in the normal page flow (sticky offsets ignored).
  function panelStart(target) {
    let y = 0;
    for (const panel of panels) {
      if (panel === target) return y;
      y += panel.offsetHeight;
    }
    return null;
  }

  function scrollToPanel(id, smooth) {
    const target = document.getElementById(id);
    if (!target || !target.classList.contains('panel')) return false;
    const y = panelStart(target);
    if (y === null) return false;
    // the navbar sits above the first panel in the flow, so the
    // panel's own start is exactly where it reaches the navbar
    const top = Math.max(0, y);
    window.scrollTo({ top, behavior: smooth && !reduceMotion ? 'smooth' : 'auto' });
    return true;
  }

  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    const id = link.getAttribute('href').slice(1);
    if (!id) return;
    link.addEventListener('click', (e) => {
      if (scrollToPanel(id, true)) {
        e.preventDefault();
        history.replaceState(null, '', '#' + id);
      }
    });
  });

  // Arriving from another page with e.g. index.html#about:
  // skip the intro animation and jump straight to the section.
  const hash = window.location.hash.slice(1);
  if (hash && document.getElementById(hash)) {
    const preloader = document.querySelector('.preloader');
    if (preloader) preloader.remove();
    document.body.classList.remove('is-loading');
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    window.addEventListener('load', () => {
      setTops();
      scrollToPanel(hash, false);
      requestUpdate();
    });
  }

  setTops();
  updateCover();
  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', () => { setTops(); requestUpdate(); });
  window.addEventListener('load', () => { setTops(); requestUpdate(); });
})();
