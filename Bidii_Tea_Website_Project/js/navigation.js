/* Shared accessible menu; old page-specific selectors are intentionally not used. */
(() => {
  'use strict';
  const header = document.querySelector('[data-bidii-header]');
  if (header) {
    const button = header.querySelector('.bidii-menu-button');
    const nav = header.querySelector('.bidii-navigation');
    const setOpen = open => {
      nav.classList.toggle('is-open', open);
      button.setAttribute('aria-expanded', String(open));
      button.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    };
    button.hidden = false;
    header.dataset.ready = '';
    button.addEventListener('click', () => setOpen(button.getAttribute('aria-expanded') !== 'true'));
    nav.addEventListener('click', e => { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('click', e => { if (!header.contains(e.target)) setOpen(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && button.getAttribute('aria-expanded') === 'true') { setOpen(false); button.focus(); } });
    const media = matchMedia('(max-width:1050px)');
    media.addEventListener('change', () => setOpen(false));
  }
  const ticker = document.querySelector('.homepage-ticker');
  if (ticker) {
    const update = () => document.documentElement.style.setProperty('--homepage-ticker-height', `${ticker.offsetHeight}px`);
    update();
    if ('ResizeObserver' in window) new ResizeObserver(update).observe(ticker);
    else window.addEventListener('resize', update);
  }
  document.querySelectorAll('[data-bidii-year]').forEach(el => { el.textContent = new Date().getFullYear(); });
})();
