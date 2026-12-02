
/* ==========================================================
   BIDII TEA — ARTICLE INTERACTIVE ENGINE
   Shared functionality for all Tea Journal publications
   ========================================================== */

"use strict";

(function () {

  const currentScript = document.currentScript;

  const projectRoot = currentScript
    ? new URL("../", currentScript.src)
    : new URL("../", document.baseURI);

  const catalogueURL = new URL(
    "data/articles.json",
    projectRoot
  );

  const motionPreference = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  );

  const mobilePreference = window.matchMedia(
    "(max-width: 850px)"
  );

  const state = {
    articleID: "",
    headings: [],
    tocLinks: [],
    framePending: false,
    activeSection: "",
    statusTimer: null
  };

  const elements = {};


  /* ========================================================
     01. CACHE ARTICLE ELEMENTS
     ======================================================== */

  function cacheElements() {

    elements.content = document.querySelector(
      ".article-content"
    );

    elements.progress = document.querySelector(
      ".article-progress"
    );

    elements.progressBar = document.querySelector(
      ".article-progress-bar"
    );

    elements.toc = document.querySelector(
      ".article-toc"
    );

    elements.tocList = document.querySelector(
      ".article-toc-list"
    );

    elements.tocToggle = document.querySelector(
      ".article-toc-toggle"
    );

    elements.shareStatus = document.querySelector(
      ".article-share-status"
    );

    elements.relatedSection = document.querySelector(
      ".article-related"
    );

    elements.relatedGrid = document.querySelector(
      ".article-related-grid"
    );

    elements.backTop = document.querySelector(
      ".article-back-top"
    );

    elements.title = document.querySelector(
      ".article-header h1"
    );

    state.articleID =
      document.body.dataset.articleId || "";

  }


  /* ========================================================
     02. SAFE DOM UTILITIES
     ======================================================== */

  function createElement(tag, className, text) {

    const element = document.createElement(tag);

    if (className) {
      element.className = className;
    }

    if (text !== undefined && text !== null) {
      element.textContent = String(text);
    }

    return element;

  }

  function resolveURL(value) {

    if (typeof value !== "string" || !value.trim()) {
      return null;
    }

    try {

      const url = new URL(value, projectRoot);

      if (
        url.protocol !== "http:" &&
        url.protocol !== "https:"
      ) {
        return null;
      }

      if (url.origin !== projectRoot.origin) {
        return null;
      }

      if (!url.pathname.startsWith(projectRoot.pathname)) {
        return null;
      }

      return url.href;

    } catch (error) {

      return null;

    }

  }

  function normalizeText(value) {

    return String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();

  }

  function slugify(value) {

    return normalizeText(value)
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");

  }

  function createLink(className, text, url) {

    const link = createElement(
      "a",
      className,
      text
    );

    link.href = url;

    return link;

  }

  function scrollBehaviour() {

    return motionPreference.matches
      ? "auto"
      : "smooth";

  }


  /* ========================================================
     03. AUTOMATIC READING TIME
     ======================================================== */

  function initializeReadingTime() {

    if (!elements.content) {
      return;
    }

    const articleText =
      elements.content.textContent.trim();

    const words = articleText
      .split(/\s+/)
      .filter(Boolean).length;

    const wordsPerMinute = 200;

    const minutes = Math.max(
      1,
      Math.ceil(words / wordsPerMinute)
    );

    document.querySelectorAll(
      "[data-reading-time]"
    ).forEach(function (element) {

      element.textContent =
        minutes + " min read";

    });

  }


  /* ========================================================
     04. READING PROGRESS
     ======================================================== */

  function updateReadingProgress() {

    if (
      !elements.content ||
      !elements.progressBar
    ) {
      return;
    }

    const rect =
      elements.content.getBoundingClientRect();

    const articleStart =
      window.scrollY + rect.top;

    const articleEnd =
      window.scrollY + rect.bottom;

    const viewportOffset = Math.min(
      110,
      window.innerHeight * 0.2
    );

    const start = Math.max(
      0,
      articleStart - viewportOffset
    );

    const end = Math.max(
      start + 1,
      articleEnd - window.innerHeight
    );

    const progress = Math.min(
      1,
      Math.max(
        0,
        (window.scrollY - start) /
        (end - start)
      )
    );

    elements.progressBar.style.transform =
      "scaleX(" + progress + ")";

    if (elements.progress) {

      elements.progress.setAttribute(
        "aria-valuenow",
        String(Math.round(progress * 100))
      );

    }

  }


  /* ========================================================
     05. GENERATE TABLE OF CONTENTS
     ======================================================== */

  function initializeTableOfContents() {

    if (
      !elements.content ||
      !elements.toc ||
      !elements.tocList
    ) {
      return;
    }

    state.headings = Array.from(
      elements.content.querySelectorAll(
        "h2, h3"
      )
    );

    if (state.headings.length === 0) {

      elements.toc.hidden = true;

      return;

    }

    const fragment =
      document.createDocumentFragment();

    state.tocLinks = [];

    state.headings.forEach(
      function (heading, index) {

        if (!heading.id) {

          const base =
            slugify(heading.textContent) ||
            "section-" + (index + 1);

          let candidate = base;
          let suffix = 2;

          while (
            document.getElementById(candidate)
          ) {

            candidate = base + "-" + suffix;
            suffix += 1;

          }

          heading.id = candidate;

        }

        const item = createElement("li");

        if (heading.tagName === "H3") {

          item.classList.add(
            "toc-subheading"
          );

        }

        const link = createLink(
          "",
          heading.textContent.trim(),
          "#" + encodeURIComponent(heading.id)
        );

        link.dataset.sectionId = heading.id;

        link.addEventListener(
          "click",
          function (event) {

            event.preventDefault();

            heading.tabIndex = -1;

            heading.focus({
              preventScroll: true
            });

            if (mobilePreference.matches) {

              setTOCExpanded(false);

            }

            heading.scrollIntoView({
              behavior: scrollBehaviour(),
              block: "start"
            });

            try {

              history.replaceState(
                null,
                "",
                "#" + encodeURIComponent(
                  heading.id
                )
              );

            } catch (error) {

              console.warn(
                "Unable to update section URL."
              );

            }

          }
        );

        state.tocLinks.push(link);

        item.appendChild(link);

        fragment.appendChild(item);

      }
    );

    elements.tocList.replaceChildren(fragment);

    elements.toc.hidden = false;

    elements.toc.classList.add(
      "is-enhanced"
    );

    initializeMobileTOC();

    updateActiveSection();

  }


  /* ========================================================
     06. ACTIVE SECTION TRACKING
     ======================================================== */

  function updateActiveSection() {

    if (state.headings.length === 0) {
      return;
    }

    let activeHeading = state.headings[0];

    const activationOffset = 160;

    state.headings.forEach(function (heading) {

      const rect =
        heading.getBoundingClientRect();

      if (rect.top <= activationOffset) {

        activeHeading = heading;

      }

    });

    if (
      state.activeSection === activeHeading.id
    ) {
      return;
    }

    state.activeSection = activeHeading.id;

    state.tocLinks.forEach(function (link) {

      const active =
        link.dataset.sectionId ===
        state.activeSection;

      link.classList.toggle(
        "is-active",
        active
      );

      if (active) {

        link.setAttribute(
          "aria-current",
          "location"
        );

      } else {

        link.removeAttribute(
          "aria-current"
        );

      }

    });

  }


  /* ========================================================
     07. COLLAPSIBLE MOBILE TABLE OF CONTENTS
     ======================================================== */

  function setTOCExpanded(expanded) {

    if (
      !elements.tocList ||
      !elements.tocToggle
    ) {
      return;
    }

    elements.tocList.hidden = !expanded;

    elements.tocToggle.setAttribute(
      "aria-expanded",
      String(expanded)
    );

  }

  function initializeMobileTOC() {

    if (!elements.tocToggle) {
      return;
    }

    function synchronizeLayout() {

      elements.tocToggle.hidden =
        !mobilePreference.matches;

      setTOCExpanded(
        !mobilePreference.matches
      );

    }

    elements.tocToggle.addEventListener(
      "click",
      function () {

        const expanded =
          elements.tocToggle.getAttribute(
            "aria-expanded"
          ) === "true";

        setTOCExpanded(!expanded);

      }
    );

    if (
      typeof mobilePreference.addEventListener
        === "function"
    ) {

      mobilePreference.addEventListener(
        "change",
        synchronizeLayout
      );

    } else if (
      typeof mobilePreference.addListener
        === "function"
    ) {

      mobilePreference.addListener(
        synchronizeLayout
      );

    }

    synchronizeLayout();

  }


  /* ========================================================
     08. ARTICLE SHARING INFORMATION
     ======================================================== */

  function getArticleTitle() {

    return elements.title
      ? elements.title.textContent.trim()
      : document.title;

  }

  function getShareURL() {

    const canonical = document.querySelector(
      'link[rel="canonical"]'
    );

    if (canonical && canonical.href) {

      try {

        const url = new URL(canonical.href);

        if (
          url.protocol === "https:" ||
          url.protocol === "http:"
        ) {

          url.hash = "";

          return url.href;

        }

      } catch (error) {

        console.warn(
          "Invalid article canonical URL."
        );

      }

    }

    const currentURL = new URL(
      window.location.href
    );

    currentURL.hash = "";
    currentURL.search = "";

    return currentURL.href;

  }


  /* ========================================================
     09. SOCIAL SHARING LINKS
     ======================================================== */

  function getSocialShareURL(platform) {

    const url = encodeURIComponent(
      getShareURL()
    );

    const title = encodeURIComponent(
      getArticleTitle()
    );

    switch (platform) {

      case "whatsapp":

        return (
          "https://wa.me/?text=" +
          title +
          "%0A" +
          url
        );

      case "facebook":

        return (
          "https://www.facebook.com/sharer/sharer.php?u=" +
          url
        );

      case "linkedin":

        return (
          "https://www.linkedin.com/sharing/share-offsite/?url=" +
          url
        );

      case "email":

        return (
          "mailto:?subject=" +
          title +
          "&body=" +
          title +
          "%0A%0A" +
          url
        );

      default:

        return null;

    }

  }


  /* ========================================================
     10. SHARING STATUS MESSAGES
     ======================================================== */

  function showShareStatus(message) {

    if (!elements.shareStatus) {
      return;
    }

    window.clearTimeout(
      state.statusTimer
    );

    elements.shareStatus.textContent =
      message;

    state.statusTimer = window.setTimeout(
      function () {

        elements.shareStatus.textContent = "";

      },
      4500
    );

  }


  /* ========================================================
     11. COPY ARTICLE LINK
     ======================================================== */

  async function copyArticleLink() {

    const url = getShareURL();

    try {

      if (
        navigator.clipboard &&
        window.isSecureContext
      ) {

        await navigator.clipboard.writeText(
          url
        );

      } else {

        const textarea =
          document.createElement("textarea");

        textarea.value = url;

        textarea.setAttribute(
          "readonly",
          ""
        );

        textarea.style.position = "fixed";
        textarea.style.opacity = "0";

        const previousFocus =
          document.activeElement;

        document.body.appendChild(textarea);

        textarea.select();

        let copied = false;

        try {

          copied = document.execCommand(
            "copy"
          );

        } finally {

          textarea.remove();

          if (
            previousFocus &&
            typeof previousFocus.focus ===
              "function"
          ) {

            previousFocus.focus();

          }

        }

        if (!copied) {

          throw new Error(
            "Clipboard copy unavailable."
          );

        }

      }

      showShareStatus(
        "Article link copied successfully."
      );

    } catch (error) {

      window.prompt(
        "Copy this article link:",
        url
      );

    }

  }


  /* ========================================================
     12. NATIVE DEVICE SHARING
     ======================================================== */

  async function nativeShare() {

    if (!navigator.share) {

      await copyArticleLink();

      return;

    }

    try {

      await navigator.share({

        title: getArticleTitle(),
        url: getShareURL()

      });

    } catch (error) {

      if (error.name !== "AbortError") {

        await copyArticleLink();

      }

    }

  }


  /* ========================================================
     13. INITIALIZE SHARING CONTROLS
     ======================================================== */

  // Local SVG icons: no external libraries or network requests.
  function addShareIcon(control, platform) {
    if (control.querySelector("svg")) return;
    const paths = {
      whatsapp: "M20.5 11.7a8.5 8.5 0 0 1-12.6 7.5L3 20.5l1.3-4.7a8.5 8.5 0 1 1 16.2-4.1Z M9 7.5c-2 1-1 4 1 6s5 3 6 1l-2.5-1.5-1 1c-1.5-.5-2.5-1.5-3-3l1-1Z",
      linkedin: "M4 9h3v11H4Z M5.5 4a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z M11 9h3v2c1-3 6-3 6 2v7h-3v-6c0-3-3-3-3 0v6h-3Z",
      facebook: "M14 21v-8h3l.5-3H14V8c0-1 .5-2 2-2h2V3h-3c-3 0-5 2-5 5v2H7v3h3v8",
      email: "M3 5h18v14H3Z M3 6l9 7 9-7",
      copy: "M10 13l4-4 M8 16l-1 1a4 4 0 0 1-6-6l5-5a4 4 0 0 1 6 0 M12 18a4 4 0 0 0 6 0l5-5a4 4 0 0 0-6-6l-1 1",
      native: "M12 15V3 M7 8l5-5 5 5 M5 12H3v9h18v-9h-2"
    };
    if (!Object.prototype.hasOwnProperty.call(paths, platform)) return;
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    const attributes = {viewBox:"0 0 24 24", width:"15", height:"15", fill:"none", stroke:"currentColor", "stroke-width":"1.7", "stroke-linecap":"round", "stroke-linejoin":"round", "aria-hidden":"true", focusable:"false"};
    Object.entries(attributes).forEach(function (entry) {
      svg.setAttribute(entry[0], entry[1]);
    });
    const path = document.createElementNS(ns, "path");
    path.setAttribute("d", paths[platform]);
    svg.appendChild(path);
    control.prepend(svg);
  }

  function initializeSharing() {

    const controls = document.querySelectorAll(
      "[data-share]"
    );

    controls.forEach(function (control) {

      const platform = control.dataset.share;

      addShareIcon(control, platform);

      if (platform === "copy") {

        control.addEventListener(
          "click",
          function (event) {

            event.preventDefault();

            copyArticleLink();

          }
        );

        return;

      }

      if (platform === "native") {

        control.hidden = !navigator.share;

        control.addEventListener(
          "click",
          function (event) {

            event.preventDefault();

            nativeShare();

          }
        );

        return;

      }

      const shareURL =
        getSocialShareURL(platform);

      if (!shareURL) {
        return;
      }

      if (control.tagName === "A") {

        control.href = shareURL;

        if (platform !== "email") {

          control.target = "_blank";

          control.rel =
            "noopener noreferrer";

        }

      } else {

        control.addEventListener(
          "click",
          function () {

            if (platform === "email") {

              window.location.href =
                shareURL;

            } else {

              window.open(
                shareURL,
                "_blank",
                "noopener,noreferrer"
              );

            }

          }
        );

      }

    });

  }


  /* ========================================================
     14. RELATED ARTICLE SCORING
     ======================================================== */

  function calculateRelevance(
    currentArticle,
    candidate
  ) {

    let score = 0;

    if (
      currentArticle.category ===
      candidate.category
    ) {

      score += 10;

    }

    const currentTags = new Set(
      (Array.isArray(currentArticle.tags)
        ? currentArticle.tags
        : []
      ).map(normalizeText)
    );

    const candidateTags =
      Array.isArray(candidate.tags)
        ? candidate.tags
        : [];

    candidateTags.forEach(function (tag) {

      if (
        currentTags.has(
          normalizeText(tag)
        )
      ) {

        score += 3;

      }

    });

    const explicitRelated = Array.isArray(
      currentArticle.relatedArticles
    )
      ? currentArticle.relatedArticles
      : [];

    if (
      explicitRelated.includes(candidate.id)
    ) {

      score += 100;

    }

    return score;

  }


  /* ========================================================
     15. CREATE RELATED ARTICLE CARD
     ======================================================== */

  function createRelatedCard(
    article,
    categories
  ) {

    const articleURL = resolveURL(
      article.url
    );

    if (!articleURL) {
      return null;
    }

    const card = createElement(
      "article",
      "article-related-card"
    );

    const imageLink = createLink(
      "article-related-image",
      "",
      articleURL
    );

    imageLink.setAttribute(
      "aria-label",
      "Read " + article.title
    );

    const imageURL = resolveURL(
      article.image
    );

    if (imageURL) {

      const image = createElement("img");

      image.src = imageURL;

      image.alt =
        article.imageAlt || "";

      image.width = 1200;
      image.height = 800;
      image.loading = "lazy";
      image.decoding = "async";

      image.addEventListener(
        "error",
        function () {

          image.hidden = true;

        },
        { once: true }
      );

      imageLink.appendChild(image);

    }

    const content = createElement(
      "div",
      "article-related-content"
    );

    const category = categories.find(
      function (item) {

        return item.id === article.category;

      }
    );

    const categoryLabel = createElement(
      "p",
      "article-related-category",
      category
        ? category.name
        : "Tea Journal"
    );

    const title = createElement("h3");

    title.appendChild(
      createLink(
        "",
        article.title,
        articleURL
      )
    );

    const excerpt = createElement(
      "p",
      "article-related-excerpt",
      article.excerpt || ""
    );

    const readMore = createLink(
      "article-related-link",
      "Read Article",
      articleURL
    );

    readMore.setAttribute(
      "aria-label",
      "Read " + article.title
    );

    const arrow = createElement(
      "span",
      "",
      "\u2192"
    );

    arrow.setAttribute(
      "aria-hidden",
      "true"
    );

    readMore.appendChild(arrow);

    content.append(
      categoryLabel,
      title,
      excerpt,
      readMore
    );

    card.append(
      imageLink,
      content
    );

    return card;

  }


  /* ========================================================
     16. LOAD RELATED PUBLICATIONS
     ======================================================== */

  async function loadRelatedArticles() {

    if (
      !elements.relatedSection ||
      !elements.relatedGrid
    ) {
      return;
    }

    elements.relatedSection.hidden = true;

    try {

      const response = await fetch(
        catalogueURL,
        {
          cache: "no-cache"
        }
      );

      if (!response.ok) {

        throw new Error(
          "Unable to load article catalogue."
        );

      }

      const data = await response.json();

      if (
        !data ||
        !Array.isArray(data.articles)
      ) {

        throw new Error(
          "Invalid article catalogue."
        );

      }

      const categories = Array.isArray(
        data.categories
      )
        ? data.categories
        : [];

      const currentPath =
        window.location.pathname;

      const currentArticle =
        data.articles.find(function (article) {

          if (!article) {
            return false;
          }

          if (
            state.articleID &&
            article.id === state.articleID
          ) {
            return true;
          }

          const url = resolveURL(article.url);

          return (
            url &&
            new URL(url).pathname === currentPath
          );

        });

      if (!currentArticle) {
        return;
      }

      const currentURL = resolveURL(
        currentArticle.url
      );

      const usedIDs = new Set();

      const related = data.articles

        .filter(function (article) {

          if (
            !article ||
            article.status !== "published" ||
            typeof article.id !== "string" ||
            typeof article.title !== "string" ||
            !article.title.trim() ||
            article.id === currentArticle.id ||
            usedIDs.has(article.id)
          ) {

            return false;

          }

          const url = resolveURL(article.url);

          if (
            !url ||
            url === currentURL
          ) {

            return false;

          }

          usedIDs.add(article.id);

          return true;

        })

        .map(function (article) {

          return {

            article,

            score: calculateRelevance(
              currentArticle,
              article
            )

          };

        })

        .sort(function (a, b) {

          const scoreDifference =
            b.score - a.score;

          if (scoreDifference !== 0) {

            return scoreDifference;

          }

          const dateA =
            Date.parse(
              a.article.publishedDate
            ) || 0;

          const dateB =
            Date.parse(
              b.article.publishedDate
            ) || 0;

          return dateB - dateA;

        })

        .slice(0, 3);

      const fragment =
        document.createDocumentFragment();

      related.forEach(function (item) {

        const card = createRelatedCard(
          item.article,
          categories
        );

        if (card) {

          fragment.appendChild(card);

        }

      });

      elements.relatedGrid.replaceChildren(
        fragment
      );

      elements.relatedSection.hidden =
        elements.relatedGrid.childElementCount === 0;

    } catch (error) {

      console.warn(
        "Bidii Tea related articles:",
        error
      );

      elements.relatedSection.hidden = true;

    }

  }


  /* ========================================================
     17. RESPONSIVE WEBSITE NAVIGATION
     ======================================================== */

  function initializeNavigation() {

    const toggle = document.querySelector(
      ".menu-toggle"
    );

    const navigation = document.getElementById(
      "about-navigation"
    );

    if (!toggle || !navigation) {
      return;
    }

    function setMenu(open) {

      navigation.classList.toggle(
        "is-open",
        open
      );

      toggle.setAttribute(
        "aria-expanded",
        String(open)
      );

      toggle.setAttribute(
        "aria-label",
        open
          ? "Close menu"
          : "Open menu"
      );

    }

    toggle.addEventListener(
      "click",
      function () {

        const open =
          toggle.getAttribute(
            "aria-expanded"
          ) === "true";

        setMenu(!open);

      }
    );

    navigation.addEventListener(
      "click",
      function (event) {

        if (event.target.closest("a")) {

          setMenu(false);

        }

      }
    );

    document.addEventListener(
      "click",
      function (event) {

        if (
          !navigation.contains(event.target) &&
          !toggle.contains(event.target)
        ) {

          setMenu(false);

        }

      }
    );

    document.addEventListener(
      "keydown",
      function (event) {

        if (
          event.key === "Escape" &&
          toggle.getAttribute(
            "aria-expanded"
          ) === "true"
        ) {

          setMenu(false);

          toggle.focus();

        }

      }
    );

    window.addEventListener(
      "resize",
      function () {

        if (window.innerWidth > 850) {

          setMenu(false);

        }

      }
    );

  }


  /* ========================================================
     18. BACK TO TOP
     ======================================================== */

  function updateBackToTop() {

    if (!elements.backTop) {
      return;
    }

    elements.backTop.hidden =
      window.scrollY < 500;

  }

  function initializeBackToTop() {

    if (!elements.backTop) {
      return;
    }

    elements.backTop.addEventListener(
      "click",
      function () {

        if (elements.title) {

          elements.title.tabIndex = -1;

          elements.title.focus({
            preventScroll: true
          });

        }

        window.scrollTo({

          top: 0,
          behavior: scrollBehaviour()

        });

      }
    );

    updateBackToTop();

  }


  /* ========================================================
     19. OPTIMIZED SCROLL PROCESSING
     ======================================================== */

  function updateScrollFeatures() {

    updateReadingProgress();

    updateActiveSection();

    updateBackToTop();

    state.framePending = false;

  }

  function requestScrollUpdate() {

    if (state.framePending) {
      return;
    }

    state.framePending = true;

    window.requestAnimationFrame(
      updateScrollFeatures
    );

  }

  function initializeScrollEvents() {

    window.addEventListener(
      "scroll",
      requestScrollUpdate,
      { passive: true }
    );

    window.addEventListener(
      "resize",
      requestScrollUpdate,
      { passive: true }
    );

    window.addEventListener(
      "load",
      requestScrollUpdate,
      { once: true }
    );

    if (
      typeof ResizeObserver === "function" &&
      elements.content
    ) {

      const observer = new ResizeObserver(
        requestScrollUpdate
      );

      observer.observe(elements.content);

    }

    requestScrollUpdate();

  }


  /* ========================================================
     20. AUTOMATIC COPYRIGHT YEAR
     ======================================================== */

  function updateCopyrightYear() {

    const year = document.getElementById(
      "about-year"
    );

    if (year) {

      year.textContent =
        new Date().getFullYear();

    }

  }


  /* ========================================================
     21. ARTICLE APPLICATION INITIALIZATION
     ======================================================== */

  function initializeArticle() {

    if (
      !document.body.classList.contains(
        "article-page"
      )
    ) {
      return;
    }

    cacheElements();

    if (!elements.content) {

      console.warn(
        "Bidii Tea: article content not found."
      );

      return;

    }

    initializeNavigation();

    initializeReadingTime();

    initializeTableOfContents();

    initializeSharing();

    initializeBackToTop();

    initializeScrollEvents();

    updateCopyrightYear();

    loadRelatedArticles();

  }


  /* ========================================================
     22. START ARTICLE APPLICATION
     ======================================================== */

  if (document.readyState === "loading") {

    document.addEventListener(
      "DOMContentLoaded",
      initializeArticle
    );

  } else {

    initializeArticle();

  }

})();
