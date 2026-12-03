/* Pilot: About and Services only. All other links use normal navigation. */
(() => {
  'use strict';
  const allowed = new Set(['about.html', 'services.html']);
  const base = new URL('./', location.href);
  const eligible = url => url.origin === base.origin && allowed.has(url.pathname.slice(base.pathname.length)) && url.pathname.startsWith(base.pathname) && !url.search && !url.hash;
  let current = location.href;
  let pending;
  const init = () => window.BidiiServices?.init();
  init();
  if (!window.fetch || !window.AbortController || !history.pushState) return;
  async function navigate(url, pop = false) {
    pending?.abort();
    const controller = new AbortController();
    pending = controller;
    const old = document.querySelector('main#main');
    if (!old) { location.href = url.href; return; }
    old.setAttribute('aria-busy', 'true');
    try {
      const response = await fetch(url.href, {signal: controller.signal, credentials: 'same-origin'});
      if (!response.ok || !eligible(new URL(response.url))) throw Error('Invalid page response');
      const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
      const main = doc.querySelector('main#main');
      if (!main || !doc.querySelector('[data-bidii-header]')) throw Error('Missing page content');
      if (controller.signal.aborted) return;
      window.BidiiServices?.destroy();
      if (!pop) history.pushState(null, '', url.href);
      current = url.href;
      document.body.className = doc.body.className;
      document.title = doc.title;
      const description = document.querySelector('meta[name="description"]');
      if (description) description.content = doc.querySelector('meta[name="description"]')?.content || '';
      const next = document.importNode(main, true);
      old.replaceWith(next);
      document.querySelectorAll('.bidii-navigation a').forEach(a => {
        if (new URL(a.href).href === url.href) a.setAttribute('aria-current','page');
        else a.removeAttribute('aria-current');
      });
      init();
      next.setAttribute('tabindex','-1');
      next.focus({preventScroll:true});
      window.scrollTo({top:0,behavior:'instant'});
    } catch (error) {
      if (!controller.signal.aborted) location.href = url.href;
    } finally {
      if (pending === controller) { pending = null; old.removeAttribute('aria-busy'); }
    }
  }
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const a = event.target.closest('a[href]');
    if (!a || a.hasAttribute('download') || (a.target && a.target !== '_self')) return;
    const url = new URL(a.href);
    if (!eligible(url)) return;
    event.preventDefault();
    if (url.href === current) { pending?.abort(); document.querySelector('main#main')?.removeAttribute('aria-busy'); return; }
    navigate(url);
  });
  window.addEventListener('popstate', () => {
    const url = new URL(location.href);
    if (eligible(url)) navigate(url, true);
    else location.reload();
  });
  window.addEventListener('pagehide', () => pending?.abort());
})();
