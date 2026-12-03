
/* ==========================================================
   BIDII TEA — REUSABLE RUNNING UPDATES TICKER
   Dynamic updates, continuous scrolling and accessibility
   ========================================================== */

"use strict";

(function () {

  /* ========================================================
     01. PROJECT PATH CONFIGURATION
     ======================================================== */

  const currentScript = document.currentScript;

  const projectRoot = currentScript
    ? new URL("../", currentScript.src)
    : new URL("./", document.baseURI);

  const updatesURL = new URL(
    "data/updates.json",
    projectRoot
  );


  /* ========================================================
     02. DEFAULT CONFIGURATION
     ======================================================== */

  const defaultConfig = {
    enabled: true,
    label: "LATEST UPDATES",
    speed: 45,
    pauseOnHover: true,
    updates: [
      {
        id: "fallback-001",
        headline: "Discover Bidii Tea Products and Services",
        url: "products.html",
        active: true
      },
      {
        id: "fallback-002",
        headline: "Explore Tea Trading and Engineering Opportunities",
        url: "services.html",
        active: true
      },
      {
        id: "fallback-003",
        headline: "Connect With Bidii Tea",
        url: "contact.html",
        active: true
      }
    ]
  };


  /* ========================================================
     03. SVG ICONS
     ======================================================== */

  const icons = {

    news: `
      <svg viewBox="0 0 24 24"
           fill="none"
           stroke="currentColor"
           stroke-width="1.8"
           stroke-linecap="round"
           stroke-linejoin="round"
           aria-hidden="true">
        <rect x="3" y="4" width="18" height="16" rx="2"/>
        <path d="M7 8h4v4H7z"/>
        <path d="M14 8h3M14 12h3M7 16h10"/>
      </svg>
    `,

    pause: `
      <svg viewBox="0 0 24 24"
           fill="currentColor"
           aria-hidden="true">
        <rect x="6" y="4" width="4" height="16" rx="1"/>
        <rect x="14" y="4" width="4" height="16" rx="1"/>
      </svg>
    `,

    play: `
      <svg viewBox="0 0 24 24"
           fill="currentColor"
           aria-hidden="true">
        <path d="M7 4L20 12L7 20Z"/>
      </svg>
    `

  };


  /* ========================================================
     04. LOAD UPDATE CONFIGURATION
     ======================================================== */

  async function loadUpdates() {

    try {

      const response = await fetch(updatesURL, {
        cache: "no-cache"
      });

      if (!response.ok) {

        throw new Error(
          "Unable to retrieve ticker updates."
        );

      }

      const configuration = await response.json();

      if (
        !configuration ||
        !Array.isArray(configuration.updates)
      ) {

        throw new Error(
          "Invalid ticker configuration."
        );

      }

      return {
        ...defaultConfig,
        ...configuration
      };

    } catch (error) {

      console.warn(
        "Bidii Tea ticker: using fallback updates.",
        error
      );

      return defaultConfig;

    }

  }


  /* ========================================================
     05. VALIDATE UPDATE LINKS
     ======================================================== */

  function resolveLink(value) {

    if (
      typeof value !== "string" ||
      !value.trim()
    ) {
      return null;
    }

    try {

      const destination = new URL(
        value,
        projectRoot
      );

      if (
        destination.protocol !== "http:" &&
        destination.protocol !== "https:"
      ) {
        return null;
      }

      return destination.href;

    } catch (error) {

      return null;

    }

  }


  /* ========================================================
     06. FILTER ACTIVE UPDATES
     ======================================================== */

  function getActiveUpdates(updates) {

    return updates
      .filter(function (update) {

        return (
          update &&
          update.active !== false &&
          typeof update.headline === "string" &&
          update.headline.trim().length > 0
        );

      })
      .map(function (update) {

        return {
          headline: update.headline.trim(),
          url: resolveLink(update.url)
        };

      });

  }


  /* ========================================================
     07. CREATE INDIVIDUAL HEADLINES
     ======================================================== */

  function createTickerItem(update, duplicate) {

    const item = document.createElement("span");

    item.className = "ticker-item";

    let headline;

    if (update.url) {

      headline = document.createElement("a");

      headline.href = update.url;

      if (duplicate) {
        headline.tabIndex = -1;
      }

    } else {

      headline = document.createElement("span");

    }

    headline.className = "ticker-link";

    headline.textContent = update.headline;

    const separator = document.createElement("span");

    separator.className = "ticker-separator";

    separator.setAttribute(
      "aria-hidden",
      "true"
    );

    item.appendChild(headline);
    item.appendChild(separator);

    return item;

  }


  /* ========================================================
     08. CREATE HEADLINE GROUP
     ======================================================== */

  function createTickerGroup(
    updates,
    repetitions,
    duplicate
  ) {

    const group = document.createElement("div");

    group.className = "ticker-group";

    if (duplicate) {

      group.setAttribute(
        "aria-hidden",
        "true"
      );

    }

    for (
      let index = 0;
      index < repetitions;
      index++
    ) {

      updates.forEach(function (update) {

        const item = createTickerItem(
          update,
          duplicate || index > 0
        );

        if (index > 0) {

          item.setAttribute(
            "aria-hidden",
            "true"
          );

        }

        group.appendChild(item);

      });

    }

    return group;

  }


  /* ========================================================
     09. INITIALIZE INDIVIDUAL TICKER
     ======================================================== */

  function initializeTicker(root, configuration) {

    if (root.dataset.tickerInitialized === "true") {
      return;
    }

    root.dataset.tickerInitialized = "true";

    const updates = getActiveUpdates(
      configuration.updates
    );

    if (
      configuration.enabled === false ||
      updates.length === 0
    ) {

      root.hidden = true;

      return;

    }

    root.hidden = false;

    root.classList.add("bidii-ticker");

    root.setAttribute("role", "region");

    root.setAttribute(
      "aria-label",
      "Latest Bidii Tea updates"
    );


    /* ======================================================
       10. BUILD TICKER HTML
       ====================================================== */

    root.innerHTML = `
      <div class="ticker-shell">

        <div class="ticker-label">

          <span class="ticker-label-icon">
            ${icons.news}
          </span>

          <span class="ticker-label-text"></span>

        </div>

        <div class="ticker-viewport">

          <div class="ticker-track"></div>

        </div>

        <div class="ticker-controls">

          <button
            class="ticker-toggle"
            type="button"
            aria-label="Pause running updates"
            title="Pause running updates">

            ${icons.pause}

          </button>

        </div>

      </div>
    `;

    const label = root.querySelector(
      ".ticker-label-text"
    );

    const viewport = root.querySelector(
      ".ticker-viewport"
    );

    const track = root.querySelector(
      ".ticker-track"
    );

    const toggle = root.querySelector(
      ".ticker-toggle"
    );

    label.textContent =
      typeof configuration.label === "string"
        ? configuration.label
        : defaultConfig.label;


    /* ======================================================
       11. PLAYBACK CONFIGURATION
       ====================================================== */

    const motionPreference = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    const requestedSpeed = Number(
      configuration.speed
    );

    const speed =
      Number.isFinite(requestedSpeed) &&
      requestedSpeed > 0
        ? Math.min(150, Math.max(15, requestedSpeed))
        : defaultConfig.speed;

    let manuallyPaused = false;

    let reducedMotion = motionPreference.matches;

    let resizeFrame = null;

    let lastViewportWidth = 0;


    /* ======================================================
       12. BUILD SEAMLESS SCROLLING TRACK
       ====================================================== */

    function buildTrack() {

      track.replaceChildren();

      const firstGroup = createTickerGroup(
        updates,
        1,
        false
      );

      track.appendChild(firstGroup);

      const groupWidth =
        firstGroup.getBoundingClientRect().width;

      const viewportWidth =
        viewport.clientWidth;

      if (
        groupWidth <= 0 ||
        viewportWidth <= 0
      ) {
        return;
      }

      const repetitions = Math.max(
        1,
        Math.ceil(viewportWidth / groupWidth) + 1
      );

      const primaryGroup = createTickerGroup(
        updates,
        repetitions,
        false
      );

      const duplicateGroup = createTickerGroup(
        updates,
        repetitions,
        true
      );

      track.replaceChildren(
        primaryGroup,
        duplicateGroup
      );

      const scrollingDistance =
        primaryGroup.getBoundingClientRect().width;

      const duration = Math.max(
        1,
        scrollingDistance / speed
      );

      root.style.setProperty(
        "--ticker-duration",
        `${duration}s`
      );

      lastViewportWidth = viewportWidth;

    }


    /* ======================================================
       13. UPDATE PLAYBACK STATE
       ====================================================== */

    function updatePlayback() {

      const paused =
        manuallyPaused || reducedMotion;

      root.classList.toggle(
        "is-paused",
        manuallyPaused
      );

      root.classList.toggle(
        "is-static",
        reducedMotion
      );

      root.classList.toggle(
        "is-page-hidden",
        document.hidden
      );

      toggle.innerHTML =
        paused ? icons.play : icons.pause;

      const action = paused
        ? "Resume running updates"
        : "Pause running updates";

      toggle.setAttribute(
        "aria-label",
        action
      );

      toggle.title = action;

      toggle.disabled = reducedMotion;

      if (reducedMotion) {

        toggle.setAttribute(
          "aria-label",
          "Animation disabled by reduced motion preference"
        );

        toggle.title =
          "Animation disabled by reduced motion preference";

      }

      if (!paused) {

        viewport.scrollLeft = 0;

      }

    }


    /* ======================================================
       14. PAUSE AND RESUME BUTTON
       ====================================================== */

    toggle.addEventListener(
      "click",
      function () {

        if (reducedMotion) {
          return;
        }

        manuallyPaused = !manuallyPaused;

        updatePlayback();

      }
    );


    /* ======================================================
       15. PAUSE ON MOUSE HOVER
       ====================================================== */

    if (configuration.pauseOnHover !== false) {

      root.addEventListener(
        "mouseenter",
        function () {

          root.classList.add("is-hovered");

        }
      );

      root.addEventListener(
        "mouseleave",
        function () {

          root.classList.remove("is-hovered");

        }
      );

    }


    /* ======================================================
       16. KEYBOARD ACCESSIBILITY
       ====================================================== */

    viewport.addEventListener(
      "focusin",
      function (event) {

        const focusedElement = event.target;

        if (
          focusedElement.classList.contains(
            "ticker-link"
          )
        ) {

          const viewportRect =
            viewport.getBoundingClientRect();

          const focusedRect =
            focusedElement.getBoundingClientRect();

          if (focusedRect.right > viewportRect.right) {

            viewport.scrollLeft +=
              focusedRect.right - viewportRect.right + 10;

          } else if (
            focusedRect.left < viewportRect.left
          ) {

            viewport.scrollLeft -=
              viewportRect.left - focusedRect.left + 10;

          }

        }

      }
    );

    root.addEventListener(
      "focusout",
      function (event) {

        if (
          !root.contains(event.relatedTarget) &&
          !manuallyPaused &&
          !reducedMotion
        ) {

          viewport.scrollLeft = 0;

        }

      }
    );


    /* ======================================================
       17. BROWSER TAB VISIBILITY
       ====================================================== */

    document.addEventListener(
      "visibilitychange",
      updatePlayback
    );


    /* ======================================================
       18. REDUCED MOTION SUPPORT
       ====================================================== */

    function handleMotionChange(event) {

      reducedMotion = event.matches;

      updatePlayback();

    }

    if (
      typeof motionPreference.addEventListener
        === "function"
    ) {

      motionPreference.addEventListener(
        "change",
        handleMotionChange
      );

    } else if (
      typeof motionPreference.addListener
        === "function"
    ) {

      motionPreference.addListener(
        handleMotionChange
      );

    }


    /* ======================================================
       19. RESPONSIVE WIDTH CALCULATION
       ====================================================== */

    function scheduleTrackRebuild() {

      if (resizeFrame !== null) {

        window.cancelAnimationFrame(
          resizeFrame
        );

      }

      resizeFrame = window.requestAnimationFrame(
        function () {

          if (
            Math.abs(
              viewport.clientWidth -
              lastViewportWidth
            ) > 1
          ) {

            buildTrack();

          }

          resizeFrame = null;

        }
      );

    }

    if ("ResizeObserver" in window) {

      const observer = new ResizeObserver(
        scheduleTrackRebuild
      );

      observer.observe(viewport);

    } else {

      window.addEventListener(
        "resize",
        scheduleTrackRebuild
      );

    }


    /* ======================================================
       20. COMPLETE TICKER INITIALIZATION
       ====================================================== */

    buildTrack();

    updatePlayback();

    root.classList.remove("is-loading");

    if (document.fonts && document.fonts.ready) {

      document.fonts.ready.then(function () {

        buildTrack();

      });

    }

  }


  /* ========================================================
     21. INITIALIZE ALL TICKERS ON THE PAGE
     ======================================================== */

  async function initializeAllTickers() {

    const tickers = document.querySelectorAll(
      "[data-bidii-ticker]"
    );

    if (tickers.length === 0) {
      return;
    }

    tickers.forEach(function (ticker) {

      ticker.classList.add(
        "bidii-ticker",
        "is-loading"
      );

    });

    const configuration = await loadUpdates();

    tickers.forEach(function (ticker) {

      initializeTicker(
        ticker,
        configuration
      );

    });

  }


  /* ========================================================
     22. START COMPONENT
     ======================================================== */

  if (document.readyState === "loading") {

    document.addEventListener(
      "DOMContentLoaded",
      initializeAllTickers
    );

  } else {

    initializeAllTickers();

  }

})();

/* Measure the strip after asynchronous headline loading. */
(() => {
  const strip = document.querySelector('.bidii-sticky-ticker');
  if (!strip) return;
  const measure = () => document.documentElement.style.setProperty('--bidii-ticker-height', `${strip.offsetHeight}px`);
  measure();
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(strip);
  else { new MutationObserver(measure).observe(strip, { subtree: true, attributes: true, childList: true }); window.addEventListener('resize', measure); }
})();

/* Keep sticky offsets synchronized with the actual header size. */
(() => {
  const header = document.querySelector('body > .bidii-header, body > .about-header');
  if (!header) return;
  const measure = () => document.documentElement.style.setProperty('--bidii-header-height', `${header.offsetHeight}px`);
  measure();
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(header);
  else window.addEventListener('resize', measure);
})();
