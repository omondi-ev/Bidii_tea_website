/* Bidii Tea: eight-page progressive navigation. */
(() => {
  'use strict';
  const allowed = new Set(['index.html','about.html','services.html','products.html','gifts.html','team.html','journal.html','contact.html']);
  const base = new URL('./', location.href);
  const page = url => url.pathname.slice(base.pathname.length) || "index.html";
  const eligible = url => url.origin === base.origin && url.pathname.startsWith(base.pathname) && allowed.has(page(url)) && (!url.search || page(url) === "contact.html");
  const modules = {'services.html':window.BidiiServices,'products.html':window.BidiiProducts,'gifts.html':window.BidiiGifts,'journal.html':window.BidiiJournal,'contact.html':window.BidiiContact};
  let current = new URL(location.href), pending;
  const init = () => modules[page(current)]?.init();
  init();
  if (!window.fetch || !window.AbortController || !history.pushState) return;
  const shared = new Set(['css/navigation.css','css/ticker.css']);
  const localStyles = doc => [...doc.querySelectorAll('head link[rel="stylesheet"]')].filter(link => !link.hasAttribute("data-pending-style") && !shared.has(new URL(link.getAttribute('href'),base).pathname.slice(base.pathname.length)));
  async function navigate(url, pop = false) {
    pending?.abort();
    const controller = new AbortController(); pending = controller;
    const old = document.querySelector('main');
    if (!old) { location.href = url.href; return; }
    old.setAttribute('aria-busy','true');
    const staged = [];
    let committed = false;
    try {
      const response = await fetch(url.href,{signal:controller.signal,credentials:'same-origin'});
      if (!response.ok || !eligible(new URL(response.url))) throw Error('Invalid response');
      const doc = new DOMParser().parseFromString(await response.text(),'text/html');
      const main = doc.querySelector('main');
      if (!main || !doc.querySelector('[data-bidii-header]')) throw Error('Missing content');
      const oldStyles = localStyles(document);
      await Promise.all(localStyles(doc).map(source => new Promise((resolve,reject) => {
        const link = document.createElement('link');
        link.rel = 'stylesheet'; link.href = new URL(source.getAttribute('href'),url).href;
        link.dataset.pendingStyle = ""; link.media = 'not all'; staged.push([link,source.media || 'all']);
        link.onload = resolve; link.onerror = reject;
        controller.signal.addEventListener('abort',reject,{once:true});
        document.head.insertBefore(link,document.querySelector('link[href$="css/navigation.css"]'));
      })));
      if (controller.signal.aborted) return;
      modules[page(current)]?.destroy();
      if (!pop) history.pushState(null,'',url.href);
      current = url;
      document.body.className = doc.body.className;
      const header = document.querySelector('[data-bidii-header]');
      const incomingHeader = doc.querySelector('[data-bidii-header]');
      header.className = incomingHeader.className;
      document.documentElement.style.setProperty('--bidii-header-height', `${header.offsetHeight}px`);
      document.title = doc.title;
      for (const selector of ['meta[name="description"]','meta[name="theme-color"]','link[rel="canonical"]']) {
        document.head.querySelector(selector)?.remove();
        const source = doc.head.querySelector(selector);
        if (source) document.head.append(document.importNode(source,true));
      }
      oldStyles.forEach(link => link.remove());
      staged.forEach(([link,media]) => {link.media = media; delete link.dataset.pendingStyle;});
      committed = true;
      const next = document.importNode(main,true); old.replaceWith(next);
      const skip = document.querySelector('.skip-link'); if (skip && next.id) skip.href = '#'+next.id;
      document.querySelectorAll('.bidii-navigation a').forEach(a => {
        if (!a.classList.contains('bidii-nav-cta') && page(new URL(a.href)) === page(url)) a.setAttribute('aria-current','page'); else a.removeAttribute('aria-current');
      });
      init(); next.setAttribute('tabindex','-1'); next.focus({preventScroll:true});
      const target = url.hash && document.getElementById(decodeURIComponent(url.hash.slice(1)));
      if (target) target.scrollIntoView({behavior:'instant'}); else window.scrollTo({top:0,behavior:'instant'});
    } catch (error) {
      if (!controller.signal.aborted) location.href = url.href;
    } finally {
      if (!committed) staged.forEach(([link]) => link.remove());
      if (pending === controller) {pending = null; old.removeAttribute('aria-busy');}
    }
  }
  document.addEventListener('click',event => {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const a = event.target.closest('a[href]');
    if (!a || a.hasAttribute('download') || (a.target && a.target !== '_self')) return;
    const url = new URL(a.href);
    if (!eligible(url) || (url.pathname === location.pathname && url.search === location.search && url.hash)) return;
    event.preventDefault();
    if (url.href === location.href) {pending?.abort(); return;}
    navigate(url);
  });
  window.addEventListener('popstate',() => {
    const url = new URL(location.href);
    if (!eligible(url)) {location.reload(); return;}
    if (url.pathname === current.pathname && url.search === current.search) {pending?.abort(); current = url; return;}
    navigate(url,true);
  });
  window.addEventListener('pagehide',() => pending?.abort());
})();
