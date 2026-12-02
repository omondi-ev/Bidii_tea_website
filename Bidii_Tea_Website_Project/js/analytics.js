
/* ==========================================================
   BIDII TEA — WEBSITE ANALYTICS ENGINE
   Version 1.0
   Aggregate readership and engagement tracking
   ========================================================== */

"use strict";

(function () {

  const currentScript = document.currentScript;

  const projectRoot = currentScript
    ? new URL("../", currentScript.src)
    : new URL("./", document.baseURI);

  const configURL = new URL(
    "data/analytics-config.json",
    projectRoot
  );

  const state = {

    config: null,
    initialized: false,
    trackingAllowed: false,

    articleID: "",
    articleContent: null,

    activeSeconds: 0,
    maximumScroll: 0,
    estimatedReadingSeconds: 0,

    lastActivity: performance.now(),
    lastHeartbeat: performance.now(),

    sessionID: "",
    sentEvents: new Set(),
    pendingEvents: new Set(),
    scrollMilestones: new Set(),

    statistics: new Map(),

    heartbeatTimer: null,
    statisticsTimer: null,
    scrollFrame: null,
    statisticsLoading: false

  };


  /* ========================================================
     01. CONFIGURATION
     ======================================================== */

  async function loadConfiguration() {

    const response = await fetch(
      configURL,
      {
        cache: "no-cache",
        credentials: "same-origin"
      }
    );

    if (!response.ok) {

      throw new Error(
        "Analytics configuration unavailable."
      );

    }

    return response.json();

  }

  function debug(message, details) {

    if (!state.config?.analytics?.debug) {
      return;
    }

    console.info(
      "[Bidii Analytics]",
      message,
      details || ""
    );

  }


  /* ========================================================
     02. TEMPORARY SESSION IDENTIFIER

     Exists only in the current page memory.
     No cookies, localStorage or sessionStorage.
     ======================================================== */

  function createTemporaryID() {

    if (
      window.crypto &&
      typeof window.crypto.randomUUID === "function"
    ) {

      return window.crypto.randomUUID();

    }

    const bytes = new Uint8Array(16);

    window.crypto.getRandomValues(bytes);

    return Array.from(bytes)
      .map(function (byte) {

        return byte.toString(16).padStart(2, "0");

      })
      .join("");

  }


  /* ========================================================
     03. BROWSER PRIVACY SIGNALS
     ======================================================== */

  function browserPrivacyRequested() {

    const privacy = state.config.privacy || {};

    if (
      privacy.respectGlobalPrivacyControl &&
      navigator.globalPrivacyControl === true
    ) {

      return true;

    }

    const doNotTrack =

      navigator.doNotTrack ||
      window.doNotTrack ||
      navigator.msDoNotTrack;

    if (
      privacy.respectDoNotTrack &&
      (
        doNotTrack === "1" ||
        doNotTrack === "yes"
      )
    ) {

      return true;

    }

    return false;

  }

  function canTrack() {

    if (!state.config?.analytics?.enabled) {

      return false;

    }

    if (browserPrivacyRequested()) {

      return false;

    }

    /*
      Version 1 has no consent interface.

      If consent is required by configuration,
      tracking remains disabled.

      Do not bypass this safeguard.
    */

    if (
      state.config.privacy?.requireConsent !== false
    ) {

      return false;

    }

    return true;

  }


  /* ========================================================
     04. ARTICLE INFORMATION
     ======================================================== */

  function initializeArticleInformation() {

    state.articleID =
      document.body.dataset.articleId || "";

    state.articleContent =
      document.querySelector(".article-content");

    if (
      !state.articleID ||
      !state.articleContent
    ) {

      return;

    }

    const words = state.articleContent
      .textContent
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .length;

    state.estimatedReadingSeconds =
      Math.max(
        60,
        Math.ceil(words / 200 * 60)
      );

  }

  function validArticleID(articleID) {

    const pattern =
      state.config.security?.allowedArticleIdPattern ||
      "^[a-zA-Z0-9_-]{1,100}$";

    try {

      return new RegExp(pattern).test(
        articleID
      );

    } catch (error) {

      return false;

    }

  }


  /* ========================================================
     05. SAFE PROVIDER CONFIGURATION
     ======================================================== */

  function getProvider() {

    const provider =
      state.config?.providers?.supabase;

    if (
      !provider ||
      !provider.enabled ||
      !provider.projectUrl
    ) {

      return null;

    }

    try {

      const projectURL =
        new URL(provider.projectUrl);

      if (projectURL.protocol !== "https:") {

        return null;

      }

      return provider;

    } catch (error) {

      return null;

    }

  }

  function getEndpoint(endpointName) {

    const provider = getProvider();

    if (
      !provider ||
      !provider[endpointName]
    ) {

      return null;

    }

    try {

      const baseURL =
        new URL(provider.projectUrl);

      const endpoint = new URL(
        provider[endpointName],
        baseURL
      );

      if (
        endpoint.protocol !== "https:" ||
        endpoint.origin !== baseURL.origin
      ) {

        return null;

      }

      return endpoint.href;

    } catch (error) {

      return null;

    }

  }

  function getRequestHeaders() {

    const provider = getProvider();

    const headers = {

      "Content-Type": "application/json"

    };

    if (provider?.publishableKey) {

      headers.apikey =
        provider.publishableKey;

    }

    return headers;

  }


  /* ========================================================
     06. SAFE PAGE IDENTIFICATION

     Excludes query strings and URL fragments.
     ======================================================== */

  function getPagePath() {

    return window.location.pathname
      .slice(0, 250);

  }


  /* ========================================================
     07. ANALYTICS EVENT TRANSMISSION
     ======================================================== */

  async function sendEvent(
    eventName,
    properties = {},
    deduplicate = false
  ) {

    if (
      !state.trackingAllowed ||
      !canTrack()
    ) {

      return false;

    }

    const endpoint = getEndpoint(
      "trackingEndpoint"
    );

    if (!endpoint) {

      debug(
        "Tracking endpoint not configured."
      );

      return false;

    }

    const eventKey = [

      eventName,
      state.articleID || getPagePath(),
      properties.milestone || ""

    ].join(":");

    if (
      deduplicate &&
      (
        state.sentEvents.has(eventKey) ||
        state.pendingEvents.has(eventKey)
      )
    ) {

      return false;

    }

    if (deduplicate) {

      state.pendingEvents.add(eventKey);

    }

    const payload = {

      event_id: createTemporaryID(),

      event_name: eventName,

      session_id: state.sessionID,

      article_id:
        validArticleID(state.articleID)
          ? state.articleID
          : null,

      page_path: getPagePath(),

      active_seconds:
        Math.floor(state.activeSeconds),

      scroll_percentage:
        Math.round(state.maximumScroll),

      properties: properties

    };

    const body = JSON.stringify(payload);

    const maximumBytes =
      state.config.security
        ?.maximumEventPayloadBytes || 4096;

    if (
      new TextEncoder().encode(body).length >
      maximumBytes
    ) {

      state.pendingEvents.delete(eventKey);

      return false;

    }

    const controller =
      new AbortController();

    const timeout = window.setTimeout(

      function () {

        controller.abort();

      },

      getProvider()
        ?.requestTimeoutMilliseconds || 8000

    );

    try {

      const response = await fetch(
        endpoint,
        {

          method: "POST",

          headers: getRequestHeaders(),

          body: body,

          credentials: "omit",

          referrerPolicy: "no-referrer",

          signal: controller.signal

        }
      );

      if (!response.ok) {

        throw new Error(
          "Analytics request rejected."
        );

      }

      if (deduplicate) {

        state.sentEvents.add(eventKey);

      }

      debug(
        "Event recorded:",
        eventName
      );

      return true;

    } catch (error) {

      debug(
        "Analytics event unavailable:",
        error.message
      );

      return false;

    } finally {

      window.clearTimeout(timeout);

      state.pendingEvents.delete(eventKey);

    }

  }


  /* ========================================================
     08. PAGE VIEW TRACKING
     ======================================================== */

  function trackPageView() {

    if (
      !state.config.analytics.trackPageViews
    ) {

      return;

    }

    sendEvent(

      state.config.events.pageView,

      {},

      true

    );

  }


  /* ========================================================
     09. ARTICLE VIEW TRACKING
     ======================================================== */

  function trackArticleView() {

    if (
      !state.config.analytics.trackArticleViews ||
      !validArticleID(state.articleID) ||
      !state.articleContent
    ) {

      return;

    }

    sendEvent(

      state.config.events.articleView,

      {},

      true

    );

  }


  /* ========================================================
     10. VISITOR ACTIVITY DETECTION
     ======================================================== */

  function registerActivity() {

    state.lastActivity =
      performance.now();

  }

  function isReaderActive() {

    const settings =
      state.config.readership;

    if (
      settings.pauseWhenTabHidden &&
      document.hidden
    ) {

      return false;

    }

    if (
      settings.pauseWhenWindowUnfocused &&
      !document.hasFocus()
    ) {

      return false;

    }

    const idleSeconds =

      (
        performance.now() -
        state.lastActivity
      ) / 1000;

    if (
      idleSeconds >
      settings.idleTimeoutSeconds
    ) {

      return false;

    }

    if (!state.articleContent) {

      return false;

    }

    const rect =
      state.articleContent
        .getBoundingClientRect();

    return (

      rect.bottom > 0 &&
      rect.top < window.innerHeight

    );

  }


  /* ========================================================
     11. ARTICLE SCROLL DEPTH
     ======================================================== */

  function calculateScrollDepth() {

    if (!state.articleContent) {

      return 0;

    }

    const rect =
      state.articleContent
        .getBoundingClientRect();

    const articleHeight =
      Math.max(rect.height, 1);

    const visibleProgress =

      window.innerHeight - rect.top;

    const percentage =

      visibleProgress /
      articleHeight *
      100;

    return Math.max(

      0,

      Math.min(100, percentage)

    );

  }

  function updateScrollDepth() {

    if (
      !state.articleContent ||
      document.hidden
    ) {

      return;

    }

    state.maximumScroll = Math.max(

      state.maximumScroll,

      calculateScrollDepth()

    );

    trackScrollMilestones();

    evaluateReadership();

  }


  /* ========================================================
     12. SCROLL MILESTONES
     ======================================================== */

  function trackScrollMilestones() {

    if (
      !state.config.analytics.trackScrollDepth
    ) {

      return;

    }

    const milestones =
      state.config.readership.scrollMilestones ||
      [];

    milestones.forEach(function (milestone) {

      if (
        state.maximumScroll >= milestone &&
        !state.scrollMilestones.has(milestone)
      ) {

        state.scrollMilestones.add(milestone);

        sendEvent(

          state.config.events.articleScroll,

          {

            milestone: milestone

          },

          true

        );

      }

    });

  }


  /* ========================================================
     13. ACTIVE READING TIME
     ======================================================== */

  function updateActiveReadingTime() {

    const now = performance.now();

    const elapsedSeconds =

      (now - state.lastHeartbeat) / 1000;

    state.lastHeartbeat = now;

    if (
      !state.config.analytics.trackReadingTime ||
      !isReaderActive()
    ) {

      return;

    }

    const heartbeatInterval =

      state.config.readership
        .heartbeatIntervalSeconds || 5;

    /*
      Avoid counting long periods when the
      browser has suspended JavaScript.
    */

    if (
      elapsedSeconds >
      heartbeatInterval * 2
    ) {

      return;

    }

    state.activeSeconds += Math.max(

      0,

      elapsedSeconds

    );

  }


  /* ========================================================
     14. QUALIFYING ARTICLE READ
     ======================================================== */

  function trackQualifyingRead() {

    if (
      !state.config.analytics.trackArticleReads
    ) {

      return;

    }

    const settings =
      state.config.readership;

    const qualified =

      state.activeSeconds >=
        settings.minimumActiveSeconds &&

      state.maximumScroll >=
        settings.minimumScrollPercentage;

    if (!qualified) {

      return;

    }

    sendEvent(

      state.config.events.articleRead,

      {},

      true

    ).then(function (recorded) {

      if (recorded) {

        refreshPublicStatistics();

      }

    });

  }


  /* ========================================================
     15. COMPLETED ARTICLE READ
     ======================================================== */

  function trackCompletedRead() {

    if (
      !state.config.analytics.trackCompletedReads
    ) {

      return;

    }

    const settings =
      state.config.readership;

    const minimumSeconds = Math.max(

      settings.minimumCompletionSeconds || 60,

      state.estimatedReadingSeconds *
        (
          settings.completionReadingTimeRatio ||
          0.4
        )

    );

    const completed =

      state.activeSeconds >= minimumSeconds &&

      state.maximumScroll >=
        settings.completionScrollPercentage;

    if (!completed) {

      return;

    }

    sendEvent(

      state.config.events.articleCompleted,

      {},

      true

    ).then(function (recorded) {

      if (recorded) {

        refreshPublicStatistics();

      }

    });

  }

  function evaluateReadership() {

    if (
      !state.trackingAllowed ||
      !state.articleContent ||
      !validArticleID(state.articleID)
    ) {

      return;

    }

    trackQualifyingRead();

    trackCompletedRead();

  }


  /* ========================================================
     16. PERIODIC ENGAGEMENT PROCESSING
     ======================================================== */

  function initializeHeartbeat() {

    const interval = Math.max(

      1,

      state.config.readership
        .heartbeatIntervalSeconds || 5

    ) * 1000;

    state.lastHeartbeat =
      performance.now();

    state.heartbeatTimer = window.setInterval(

      function () {

        updateActiveReadingTime();

        updateScrollDepth();

        evaluateReadership();

      },

      interval

    );

  }


  /* ========================================================
     17. ACTIVITY AND VISIBILITY EVENTS
     ======================================================== */

  function initializeActivityTracking() {

    [
      "pointerdown",
      "pointermove",
      "keydown",
      "touchstart"
    ].forEach(function (eventName) {

      window.addEventListener(

        eventName,

        registerActivity,

        { passive: true }

      );

    });

    window.addEventListener(

      "scroll",

      function () {

        registerActivity();

        if (state.scrollFrame !== null) {

          return;

        }

        state.scrollFrame =
          window.requestAnimationFrame(

            function () {

              updateScrollDepth();

              state.scrollFrame = null;

            }

          );

      },

      { passive: true }

    );

    document.addEventListener(

      "visibilitychange",

      function () {

        state.lastHeartbeat =
          performance.now();

        if (!document.hidden) {

          registerActivity();

        }

      }

    );

    window.addEventListener(

      "focus",

      function () {

        state.lastHeartbeat =
          performance.now();

        registerActivity();

      }

    );

    window.addEventListener(

      "blur",

      function () {

        state.lastHeartbeat =
          performance.now();

      }

    );

  }


  /* ========================================================
     18. SOCIAL SHARING INTERACTIONS
     ======================================================== */

  function initializeShareTracking() {

    if (
      !state.config.analytics.trackArticleShares
    ) {

      return;

    }

    const allowedPlatforms = new Set([

      "whatsapp",
      "facebook",
      "linkedin",
      "email",
      "copy",
      "native"

    ]);

    document.addEventListener(

      "click",

      function (event) {

        if (!(event.target instanceof Element)) {

          return;

        }

        const control =
          event.target.closest("[data-share]");

        if (!control) {

          return;

        }

        const platform =
          control.dataset.share;

        if (
          !allowedPlatforms.has(platform)
        ) {

          return;

        }

        sendEvent(

          state.config.events.articleShare,

          {

            platform: platform

          }

        );

      }

    );

  }


  /* ========================================================
     19. BUSINESS INQUIRY INTERACTIONS
     ======================================================== */

  function initializeBusinessTracking() {

    document.addEventListener(

      "click",

      function (event) {

        if (!(event.target instanceof Element)) {

          return;

        }

        const link =
          event.target.closest("a[href]");

        if (!link) {

          return;

        }

        let url;

        try {

          url = new URL(

            link.href,

            document.baseURI

          );

        } catch (error) {

          return;

        }

        if (
          url.protocol !== "http:" &&
          url.protocol !== "https:"
        ) {

          return;

        }

        const hostname =
          url.hostname.toLowerCase();

        const isWhatsApp =

          hostname === "wa.me" ||

          hostname === "api.whatsapp.com" ||

          hostname === "web.whatsapp.com";

        if (
          isWhatsApp &&
          state.config.analytics.trackWhatsAppClicks
        ) {

          sendEvent(

            state.config.events.whatsappClick,

            {

              channel: "whatsapp"

            }

          );

          return;

        }

        const isInquiry =

          url.origin === projectRoot.origin &&

          url.pathname.endsWith(
            "/contact.html"
          );

        if (
          isInquiry &&
          state.config.analytics.trackInquiryClicks
        ) {

          sendEvent(

            state.config.events.inquiryClick,

            {

              destination: "contact"

            }

          );

          return;

        }

        if (
          url.origin !== projectRoot.origin &&
          state.config.analytics.trackOutboundLinks
        ) {

          sendEvent(

            state.config.events.outboundClick,

            {

              destination_domain: hostname

            }

          );

        }

      }

    );

  }


  /* ========================================================
     20. PUBLIC STATISTICS VALIDATION
     ======================================================== */

  function normalizeCount(value) {

    if (
      typeof value !== "number" ||
      !Number.isSafeInteger(value) ||
      value < 0
    ) {

      return null;

    }

    return value;

  }

  function normalizeStatistics(record) {

    if (
      !record ||
      !validArticleID(record.article_id)
    ) {

      return null;

    }

    return {

      articleID: record.article_id,

      views: normalizeCount(record.views),

      reads: normalizeCount(record.reads),

      completedReads: normalizeCount(
        record.completed_reads
      )

    };

  }


  /* ========================================================
     21. FORMAT PUBLIC COUNTERS
     ======================================================== */

  function formatCount(value) {

    const compact =

      state.config.publicCounters
        .numberFormat === "compact";

    return new Intl.NumberFormat(

      "en-KE",

      {

        notation:
          compact ? "compact" : "standard",

        maximumFractionDigits:
          compact ? 1 : 0

      }

    ).format(value);

  }


  /* ========================================================
     22. UPDATE PUBLIC COUNTER ELEMENTS
     ======================================================== */

  function renderPublicCounters() {

    const settings =
      state.config.publicCounters;

    document.querySelectorAll(

      "[data-analytics-counter]"

    ).forEach(function (container) {

      const articleID =

        container.dataset.articleId ||

        state.articleID;

      const statistics =
        state.statistics.get(articleID);

      if (!statistics) {

        container.hidden = true;

        return;

      }

      let visibleStatistics = 0;

      container.querySelectorAll(

        "[data-analytics-stat]"

      ).forEach(function (item) {

        const metric =
          item.dataset.analyticsStat;

        const value = statistics[metric];

        const allowed =

          (
            metric === "views" &&
            settings.showArticleViews
          ) ||

          (
            metric === "reads" &&
            settings.showArticleReads
          ) ||

          (
            metric === "completedReads" &&
            settings.showCompletedReads
          );

        if (
          !allowed ||
          value === null ||
          value === undefined ||
          value <
            settings.minimumDisplayCount
        ) {

          item.hidden = true;

          return;

        }

        const numberElement =
          item.querySelector(
            ".analytics-stat-value"
          );

        if (numberElement) {

          numberElement.textContent =
            formatCount(value);

        }

        item.hidden = false;

        visibleStatistics += 1;

      });

      container.hidden =
        visibleStatistics === 0;

      container.setAttribute(

        "aria-busy",

        "false"

      );

    });

  }


  /* ========================================================
     23. RETRIEVE PUBLIC ARTICLE STATISTICS
     ======================================================== */

  async function refreshPublicStatistics() {

    if (
      !state.config?.publicCounters?.enabled ||
      state.statisticsLoading
    ) {

      return;

    }

    const endpoint = getEndpoint(

      "statisticsEndpoint"

    );

    if (!endpoint) {

      return;

    }

    state.statisticsLoading = true;

    const controller =
      new AbortController();

    const timeout = window.setTimeout(

      function () {

        controller.abort();

      },

      getProvider()
        ?.requestTimeoutMilliseconds || 8000

    );

    try {

      const response = await fetch(

        endpoint,

        {

          method: "GET",

          headers: getRequestHeaders(),

          credentials: "omit",

          referrerPolicy: "no-referrer",

          cache: "no-cache",

          signal: controller.signal

        }

      );

      if (!response.ok) {

        throw new Error(

          "Public statistics unavailable."

        );

      }

      const data = await response.json();

      if (!Array.isArray(data.articles)) {

        throw new Error(

          "Invalid statistics response."

        );

      }

      const statistics = new Map();

      data.articles.forEach(

        function (record) {

          const normalized =
            normalizeStatistics(record);

          if (normalized) {

            statistics.set(

              normalized.articleID,

              normalized

            );

          }

        }

      );

      state.statistics = statistics;

      renderPublicCounters();

      document.dispatchEvent(

        new CustomEvent(

          "bidii:statistics-updated",

          {

            detail: {

              articles: Array.from(

                state.statistics.values()

              ).map(function (record) {

                return { ...record };

              })

            }

          }

        )

      );

    } catch (error) {

      debug(

        "Unable to retrieve statistics:",

        error.message

      );

    } finally {

      window.clearTimeout(timeout);

      state.statisticsLoading = false;

    }

  }


  /* ========================================================
     24. PERIODIC PUBLIC COUNTER REFRESH
     ======================================================== */

  function initializePublicStatistics() {

    if (
      !state.config.publicCounters.enabled
    ) {

      return;

    }

    refreshPublicStatistics();

    const interval = Math.max(

      30,

      state.config.publicCounters
        .refreshIntervalSeconds || 60

    ) * 1000;

    state.statisticsTimer = window.setInterval(

      function () {

        if (!document.hidden) {

          refreshPublicStatistics();

        }

      },

      interval

    );

  }


  /* ========================================================
     25. PUBLIC STATISTICS INTERFACE

     Allows Journal cards and Most Read sorting
     to access aggregate statistics.
     ======================================================== */

  window.BidiiAnalytics = Object.freeze({

    getArticleStatistics: function (articleID) {

      const record =
        state.statistics.get(articleID);

      return record

        ? { ...record }

        : null;

    },

    getAllArticleStatistics: function () {

      return Array.from(

        state.statistics.values()

      ).map(function (record) {

        return { ...record };

      });

    },

    renderCounters: function () {

      if (state.initialized) {

        renderPublicCounters();

      }

    },

    refreshStatistics: function () {

      if (state.initialized) {

        return refreshPublicStatistics();

      }

      return Promise.resolve();

    }

  });


  /* ========================================================
     26. APPLICATION INITIALIZATION
     ======================================================== */

  async function initializeAnalytics() {

    if (state.initialized) {

      return;

    }

    try {

      state.config =
        await loadConfiguration();

      initializeArticleInformation();

      state.trackingAllowed =
        canTrack();

      state.initialized = true;

      /*
        Public aggregate statistics can be
        displayed independently of tracking.
      */

      initializePublicStatistics();

      if (!state.trackingAllowed) {

        debug(

          "Analytics collection is disabled."

        );

        return;

      }

      state.sessionID =
        createTemporaryID();

      trackPageView();

      trackArticleView();

      initializeShareTracking();

      initializeBusinessTracking();

      if (
        state.articleContent &&
        validArticleID(state.articleID)
      ) {

        initializeActivityTracking();

        initializeHeartbeat();

        updateScrollDepth();

      }

      debug(

        "Analytics engine initialized."

      );

    } catch (error) {

      console.warn(

        "Bidii Tea analytics unavailable:",

        error.message

      );

    }

  }


  /* ========================================================
     27. START ANALYTICS APPLICATION
     ======================================================== */

  if (document.readyState === "loading") {

    document.addEventListener(

      "DOMContentLoaded",

      initializeAnalytics,

      { once: true }

    );

  } else {

    initializeAnalytics();

  }

})();
