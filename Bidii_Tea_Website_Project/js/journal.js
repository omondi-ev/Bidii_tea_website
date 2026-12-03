
(function () {
  "use strict";

  /* =====================================================
     BIDII TEA JOURNAL
     Interactive Editorial Catalogue
     ===================================================== */

  const currentScript = document.currentScript;

  const projectRoot = currentScript
    ? new URL("../", currentScript.src)
    : new URL("./", window.location.href);

  const catalogueURL = new URL(
    "data/articles.json",
    projectRoot
  );

  let cleanup = () => {};
  window.BidiiJournal = { destroy() { cleanup(); cleanup = () => {}; }, init() { this.destroy(); cleanup = mount(); } };
  function mount() {
  const controller = new AbortController();
  const signal = controller.signal;
  function listen(target, type, handler, options = {}) { target.addEventListener(type, handler, {...options, signal}); }
  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  );

  const localDevelopment = [
    "localhost",
    "127.0.0.1",
    "[::1]"
  ].includes(window.location.hostname);


  /* =====================================================
     APPLICATION STATE
     ===================================================== */

  const state = {
    config: {},
    categories: [],
    articles: [],
    featuredArticles: [],
    filteredArticles: [],
    activeCategory: "all",
    searchQuery: "",
    sort: "latest",
    expanded: false,
    initialVisible: 3,
    featuredIndex: 0,
    carouselTimer: null,
    carouselPaused: false,
    carouselHovered: false,
    carouselFocused: false,
    carouselInterval: 7000,
    statistics: new Map(),
    loading: false,
    previewMode: false
  };


  /* =====================================================
     DOM REFERENCES
     ===================================================== */

  const elements = {
    featured: document.getElementById("journal-featured"),
    carousel: document.getElementById("featured-carousel"),
    slides: document.getElementById("featured-slides"),
    controls: document.getElementById("featured-controls"),
    previous: document.getElementById("featured-prev"),
    next: document.getElementById("featured-next"),
    dots: document.getElementById("featured-dots"),
    pause: document.getElementById("featured-pause"),
    current: document.getElementById("featured-current"),
    total: document.getElementById("featured-total"),

    categories: document.getElementById("journal-categories"),
    search: document.getElementById("journal-search"),
    searchClear: document.getElementById("search-clear"),
    sort: document.getElementById("journal-sort"),
    resultsCount: document.getElementById("journal-results-count"),
    reset: document.getElementById("journal-reset"),

    loading: document.getElementById("journal-loading"),
    grid: document.getElementById("journal-grid"),
    empty: document.getElementById("journal-empty"),
    emptyTitle: document.getElementById("journal-empty-title"),
    emptyMessage: document.getElementById("journal-empty-message"),
    emptyReset: document.getElementById("empty-reset"),

    error: document.getElementById("journal-error"),
    retry: document.getElementById("journal-retry"),

    pagination: document.getElementById("journal-pagination"),
    loadMore: document.getElementById("journal-load-more"),
    paginationCount: document.getElementById(
      "journal-pagination-count"
    ),

    backTop: document.getElementById("journal-back-top"),
    footerYear: document.getElementById("about-year"),

    menuToggle: document.querySelector(".menu-toggle"),
    navigation: document.getElementById("about-navigation")
  };


  /* =====================================================
     GENERAL UTILITIES
     ===================================================== */

  function createElement(tag, className, content) {
    const element = document.createElement(tag);

    if (className) {
      element.className = className;
    }

    if (content !== undefined && content !== null) {
      element.textContent = String(content);
    }

    return element;
  }


  function setHidden(element, hidden) {
    if (element) {
      element.hidden = Boolean(hidden);
    }
  }


  function safeText(value, fallback = "") {
    return typeof value === "string"
      ? value.trim()
      : fallback;
  }


  function safeNumber(value, fallback = 0) {
    const number = Number(value);

    return Number.isFinite(number)
      ? number
      : fallback;
  }


  function normalizeText(value) {
    return String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();
  }


  function resolveProjectURL(path) {
    if (typeof path !== "string" || !path.trim()) {
      return null;
    }

    try {
      const url = new URL(path, projectRoot);

      if (!["http:", "https:"].includes(url.protocol)) {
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


  function getCategoryName(categoryId) {
    const category = state.categories.find(
      (item) => item.id === categoryId
    );

    return category
      ? category.name
      : "Tea Journal";
  }


  function formatDate(value) {
    if (!value) {
      return "";
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return "";
    }

    return new Intl.DateTimeFormat("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "UTC"
    }).format(date);
  }


  function getDateValue(value) {
    if (!value) {
      return 0;
    }

    const date = new Date(value).getTime();

    return Number.isFinite(date)
      ? date
      : 0;
  }


  function formatNumber(value) {
    return new Intl.NumberFormat("en-GB").format(
      Math.max(0, Math.floor(safeNumber(value)))
    );
  }


  function scrollToElement(element) {
    if (!element) {
      return;
    }

    element.scrollIntoView({
      behavior: reducedMotion.matches ? "instant" : "smooth",
      block: "start"
    });
  }


  /* =====================================================
     ARTICLE VALIDATION
     ===================================================== */

  function validateCategory(category) {
    if (!category || typeof category !== "object") {
      return null;
    }

    const id = safeText(category.id);
    const name = safeText(category.name);

    if (!id || !name) {
      return null;
    }

    return {
      id,
      name
    };
  }


  function validateArticle(article) {
    if (!article || typeof article !== "object") {
      return null;
    }

    const id = safeText(article.id);
    const title = safeText(article.title);
    const url = resolveProjectURL(article.url);
    const image = resolveProjectURL(article.image);

    if (!id || !title || !url || !image) {
      return null;
    }

    const status = safeText(article.status).toLowerCase();

    const published = status === "published";

    const previewAllowed =
      state.previewMode &&
      status === "preview";

    if (!published && !previewAllowed) {
      return null;
    }

    return {
      id,
      title,
      url,
      image,

      slug: safeText(article.slug),

      category: safeText(
        article.category,
        "industry"
      ),

      author: safeText(
        article.author,
        "Bidii Tea Editorial"
      ),

      excerpt: safeText(article.excerpt),

      imageAlt: safeText(
        article.imageAlt,
        title
      ),

      publishedDate: article.publishedDate || null,
      updatedDate: article.updatedDate || null,

      readingTime: Math.max(
        1,
        Math.round(safeNumber(article.readingTime, 5))
      ),

      featured: article.featured === true,

      featuredOrder: safeNumber(
        article.featuredOrder,
        999
      ),

      displayOrder: safeNumber(
        article.displayOrder,
        999
      ),

      status,

      tags: Array.isArray(article.tags)
        ? article.tags.filter(
            (tag) => typeof tag === "string"
          )
        : [],

      relatedArticles: Array.isArray(article.relatedArticles)
        ? article.relatedArticles.filter(
            (item) => typeof item === "string"
          )
        : []
    };
  }


  /* =====================================================
     CATALOGUE LOADING
     ===================================================== */

  async function loadCatalogue() {
    if (state.loading) {
      return;
    }

    state.loading = true;

    stopCarousel();

    setHidden(elements.loading, false);
    setHidden(elements.error, true);
    setHidden(elements.empty, true);
    setHidden(elements.grid, true);
    setHidden(elements.pagination, true);
    setHidden(elements.featured, true);

    try {
      const response = await fetch(catalogueURL.href, {
        cache: "no-cache",
        credentials: "same-origin", signal
      });

      if (!response.ok) {
        throw new Error(
          "Unable to load the article catalogue."
        );
      }

      const data = await response.json();
      if (signal.aborted) return;

      if (!data || !Array.isArray(data.articles)) {
        throw new Error(
          "Invalid article catalogue structure."
        );
      }

      state.config = data.journal || {};

      state.previewMode =
        state.config.previewMode === true &&
        localDevelopment;

      state.initialVisible = Math.max(
        1,
        Math.floor(
          safeNumber(
            state.config.initialVisibleArticles,
            3
          )
        )
      );

      state.carouselInterval = Math.max(
        4000,
        safeNumber(
          state.config.featuredRotationInterval,
          7000
        )
      );

      state.categories = Array.isArray(data.categories)
        ? data.categories
            .map(validateCategory)
            .filter(Boolean)
        : [];

      const seenIds = new Set();

      state.articles = data.articles
        .map(validateArticle)
        .filter(Boolean)
        .filter((article) => {
          if (seenIds.has(article.id)) {
            return false;
          }

          seenIds.add(article.id);

          return true;
        });

      state.articles.sort(
        (a, b) => a.displayOrder - b.displayOrder
      );

      state.activeCategory = "all";
      state.searchQuery = "";
      state.expanded = false;
      state.featuredIndex = 0;

      state.sort = safeText(
        state.config.defaultSort,
        "latest"
      );

      if (elements.search) {
        elements.search.value = "";
      }

      if (elements.sort) {
        elements.sort.value = state.sort;

        if (!elements.sort.value) {
          elements.sort.value = "latest";
          state.sort = "latest";
        }
      }

      if (state.previewMode) {
        document.body.classList.add(
          "journal-preview-mode"
        );

        console.info(
          "Bidii Tea Journal: local preview mode enabled."
        );

      } else {
        document.body.classList.remove(
          "journal-preview-mode"
        );
      }

      prepareFeaturedArticles();

      renderCategories();

      renderFeaturedCarousel();

      applyFilters();

      initializeStatistics();

      setHidden(elements.loading, true);

    } catch (error) {
      if (signal.aborted) return;
      console.error(
        "Bidii Tea Journal:",
        error
      );

      setHidden(elements.loading, true);
      setHidden(elements.error, false);
      setHidden(elements.grid, true);
      setHidden(elements.featured, true);
      setHidden(elements.pagination, true);

    } finally {
      state.loading = false;
    }
  }


  /* =====================================================
     PREFERRED AND FEATURED ARTICLES
     ===================================================== */

  function prepareFeaturedArticles() {
    const configuredIds = Array.isArray(
      state.config.featuredArticleIds
    )
      ? state.config.featuredArticleIds
      : [];

    let featured = [];

    if (configuredIds.length) {
      featured = configuredIds
        .map((id) =>
          state.articles.find(
            (article) => article.id === id
          )
        )
        .filter(Boolean);

    } else {
      featured = state.articles
        .filter((article) => article.featured)
        .sort(
          (a, b) => a.featuredOrder - b.featuredOrder
        );
    }

    const uniqueFeatured = [
      ...new Map(
        featured.map((article) => [
          article.id,
          article
        ])
      ).values()
    ];

    const maximumFeatured = Math.max(
      1,
      Math.floor(
        safeNumber(
          state.config.featuredArticleCount,
          3
        )
      )
    );

    state.featuredArticles = uniqueFeatured.slice(
      0,
      maximumFeatured
    );
  }


  function getPreferredRank(article) {
    const index = state.featuredArticles.findIndex(
      (item) => item.id === article.id
    );

    return index === -1
      ? 999
      : index;
  }


  /* =====================================================
     ARTICLE METADATA
     ===================================================== */

  function createMetadata(article, className) {
    const metadata = createElement(
      "div",
      className || "journal-card-meta"
    );

    metadata.appendChild(
      createElement(
        "span",
        "journal-card-author",
        article.author
      )
    );

    metadata.appendChild(
      createElement(
        "span",
        "journal-meta-separator",
        "\u2022"
      )
    );

    metadata.appendChild(
      createElement(
        "span",
        "journal-card-reading-time",
        `${article.readingTime} min read`
      )
    );

    const date = formatDate(article.publishedDate);

    if (date) {
      metadata.appendChild(
        createElement(
          "span",
          "journal-meta-separator",
          "\u2022"
        )
      );

      const dateElement = createElement(
        "time",
        "journal-card-date",
        date
      );

      dateElement.dateTime = article.publishedDate;

      metadata.appendChild(dateElement);
    }

    return metadata;
  }


  /* =====================================================
     ARTICLE READERSHIP COUNTERS
     ===================================================== */

  function createReadershipCounter(article) {
    const container = createElement(
      "div",
      "analytics-stats"
    );

    container.dataset.analyticsCounter = "";
    container.dataset.articleId = article.id;
    container.hidden = true;

    [
      ["views", "views"],
      ["reads", "reads"]
    ].forEach(([key, label]) => {
      const item = createElement(
        "span",
        "analytics-stat"
      );

      item.dataset.analyticsStat = key;
      item.hidden = true;

      item.appendChild(
        createElement(
          "span",
          "analytics-stat-value"
        )
      );

      item.appendChild(
        createElement(
          "span",
          "analytics-stat-label",
          label
        )
      );

      container.appendChild(item);
    });

    return container;
  }


  /* =====================================================
     ARTICLE LINKS
     ===================================================== */

  function createReadMoreLink(article, className) {
    const link = createElement(
      "a",
      className || "journal-card-link"
    );

    link.href = article.url;

    link.setAttribute(
      "aria-label",
      `Read more: ${article.title}`
    );

    link.appendChild(
      createElement(
        "span",
        "",
        state.config.readMoreButtonLabel || "Read More"
      )
    );

    const arrow = createElement(
      "span",
      "journal-link-arrow",
      "\u2197"
    );

    arrow.setAttribute("aria-hidden", "true");

    link.appendChild(arrow);

    return link;
  }


  /* =====================================================
     ARTICLE CARD GENERATION
     ===================================================== */

  function createArticleCard(article) {
    const card = createElement(
      "article",
      "journal-card"
    );

    card.dataset.articleId = article.id;

    const imageLink = createElement(
      "a",
      "journal-card-image"
    );

    imageLink.href = article.url;

    imageLink.setAttribute(
      "aria-label",
      article.title
    );

    const image = document.createElement("img");

    image.src = article.image;
    image.alt = article.imageAlt;
    image.width = 1200;
    image.height = 800;
    image.loading = "lazy";
    image.decoding = "async";

    imageLink.appendChild(image);

    card.appendChild(imageLink);

    const content = createElement(
      "div",
      "journal-card-content"
    );

    content.appendChild(
      createElement(
        "span",
        "journal-card-category",
        getCategoryName(article.category)
      )
    );

    const heading = createElement(
      "h3",
      "journal-card-title"
    );

    const headingLink = createElement(
      "a",
      "",
      article.title
    );

    headingLink.href = article.url;

    heading.appendChild(headingLink);

    content.appendChild(heading);

    content.appendChild(
      createElement(
        "p",
        "journal-card-excerpt",
        article.excerpt
      )
    );

    content.appendChild(
      createMetadata(article)
    );

    content.appendChild(
      createReadershipCounter(article)
    );

    content.appendChild(
      createReadMoreLink(article)
    );

    card.appendChild(content);

    return card;
  }


  /* =====================================================
     FEATURED ARTICLE CAROUSEL
     ===================================================== */

  function createFeaturedSlide(article, index) {
    const slide = createElement(
      "article",
      "featured-slide"
    );

    slide.dataset.slideIndex = String(index);

    slide.setAttribute(
      "aria-roledescription",
      "slide"
    );

    slide.setAttribute(
      "aria-label",
      `${index + 1} of ${state.featuredArticles.length}`
    );

    const imageLink = createElement(
      "a",
      "featured-image"
    );

    imageLink.href = article.url;

    imageLink.setAttribute(
      "aria-label",
      article.title
    );

    const image = document.createElement("img");

    image.src = article.image;
    image.alt = article.imageAlt;
    image.width = 1200;
    image.height = 800;
    image.decoding = "async";
    image.loading = index === 0 ? "eager" : "lazy";

    if (index === 0) {
      image.fetchPriority = "high";
    }

    imageLink.appendChild(image);

    slide.appendChild(imageLink);

    const content = createElement(
      "div",
      "featured-content"
    );

    content.appendChild(
      createElement(
        "span",
        "featured-category",
        getCategoryName(article.category)
      )
    );

    const title = createElement(
      "h2",
      "featured-title"
    );

    const titleLink = createElement(
      "a",
      "",
      article.title
    );

    titleLink.href = article.url;

    title.appendChild(titleLink);

    content.appendChild(title);

    content.appendChild(
      createElement(
        "p",
        "featured-excerpt",
        article.excerpt
      )
    );

    content.appendChild(
      createMetadata(
        article,
        "featured-meta"
      )
    );

    content.appendChild(
      createReadershipCounter(article)
    );

    content.appendChild(
      createReadMoreLink(
        article,
        "featured-read-more gold-button"
      )
    );

    slide.appendChild(content);

    slide.hidden = index !== state.featuredIndex;

    return slide;
  }


  function renderFeaturedCarousel() {
    stopCarousel();

    if (!elements.featured || !elements.slides) {
      return;
    }

    elements.slides.replaceChildren();

    if (elements.dots) {
      elements.dots.replaceChildren();
    }

    if (
      !state.featuredArticles.length ||
      state.config.enableFeaturedCarousel === false
    ) {
      setHidden(elements.featured, true);
      return;
    }

    state.featuredArticles.forEach(
      (article, index) => {
        elements.slides.appendChild(
          createFeaturedSlide(article, index)
        );

        if (elements.dots) {
          const dot = createElement(
            "button",
            "featured-dot"
          );

          dot.type = "button";

          dot.setAttribute(
            "aria-label",
            `Show featured article ${index + 1}`
          );

          dot.addEventListener("click", () => {
            showFeaturedSlide(index);
            restartCarousel();
          });

          elements.dots.appendChild(dot);
        }
      }
    );

    setHidden(elements.featured, false);

    setHidden(
      elements.controls,
      state.featuredArticles.length < 2
    );

    showFeaturedSlide(0);

    updatePauseButton();

    startCarousel();
  }


  function showFeaturedSlide(index) {
    const total = state.featuredArticles.length;

    if (!total || !elements.slides) {
      return;
    }

    state.featuredIndex =
      ((index % total) + total) % total;

    const slides = elements.slides.querySelectorAll(
      ".featured-slide"
    );

    slides.forEach((slide, slideIndex) => {
      const active =
        slideIndex === state.featuredIndex;

      slide.hidden = !active;

      slide.classList.toggle(
        "is-active",
        active
      );

      slide.setAttribute(
        "aria-hidden",
        String(!active)
      );
    });

    if (elements.dots) {
      elements.dots
        .querySelectorAll("button")
        .forEach((dot, dotIndex) => {
          const active =
            dotIndex === state.featuredIndex;

          dot.classList.toggle(
            "is-active",
            active
          );

          dot.setAttribute(
            "aria-pressed",
            String(active)
          );
        });
    }

    if (elements.current) {
      elements.current.textContent = String(
        state.featuredIndex + 1
      ).padStart(2, "0");
    }

    if (elements.total) {
      elements.total.textContent = String(
        total
      ).padStart(2, "0");
    }
  }


  function nextFeaturedSlide() {
    showFeaturedSlide(
      state.featuredIndex + 1
    );
  }


  function previousFeaturedSlide() {
    showFeaturedSlide(
      state.featuredIndex - 1
    );
  }


  function canRotateCarousel() {
    return (
      !signal.aborted && state.featuredArticles.length > 1 &&
      !state.carouselPaused &&
      !state.carouselHovered &&
      !state.carouselFocused &&
      !document.hidden &&
      !reducedMotion.matches
    );
  }


  function startCarousel() {
    stopCarousel();

    if (!canRotateCarousel()) {
      return;
    }

    state.carouselTimer = window.setInterval(
      nextFeaturedSlide,
      state.carouselInterval
    );
  }


  function stopCarousel() {
    if (state.carouselTimer !== null) {
      window.clearInterval(
        state.carouselTimer
      );

      state.carouselTimer = null;
    }
  }


  function restartCarousel() {
    stopCarousel();
    startCarousel();
  }


  function updatePauseButton() {
    if (!elements.pause) {
      return;
    }

    const paused =
      state.carouselPaused ||
      reducedMotion.matches;

    elements.pause.setAttribute(
      "aria-pressed",
      String(paused)
    );

    elements.pause.setAttribute(
      "aria-label",
      paused
        ? "Resume featured articles"
        : "Pause featured articles"
    );

    elements.pause.title = paused
      ? "Resume featured articles"
      : "Pause featured articles";

    elements.pause.disabled =
      reducedMotion.matches;

    elements.pause.replaceChildren();

    const icon = createElement(
      "span",
      "featured-pause-icon",
      paused ? "\u25B6" : "\u275A\u275A"
    );

    icon.setAttribute("aria-hidden", "true");

    const label = createElement(
      "span",
      "featured-pause-label",
      paused ? "Play" : "Pause"
    );

    elements.pause.append(icon, label);
  }


  /* =====================================================
     CATEGORY FILTERS
     ===================================================== */

  function getCategoryCount(categoryId) {
    if (categoryId === "all") {
      return state.articles.length;
    }

    return state.articles.filter(
      (article) =>
        article.category === categoryId
    ).length;
  }


  function renderCategories() {
    if (!elements.categories) {
      return;
    }

    elements.categories.replaceChildren();

    const categories = [
      {
        id: "all",
        name: "All Articles"
      },
      ...state.categories
    ];

    categories.forEach((category) => {
      const button = createElement(
        "button",
        "journal-category-button category-filter"
      );

      button.type = "button";
      button.dataset.category = category.id;

      const active =
        category.id === state.activeCategory;

      button.classList.toggle(
        "is-active",
        active
      );

      button.setAttribute(
        "aria-pressed",
        String(active)
      );

      button.appendChild(
        createElement(
          "span",
          "category-name",
          category.name
        )
      );

      button.appendChild(
        createElement(
          "span",
          "category-count",
          getCategoryCount(category.id)
        )
      );

      button.addEventListener("click", () => {
        state.activeCategory = category.id;
        state.expanded = false;

        updateCategorySelection();

        applyFilters();
      });

      elements.categories.appendChild(button);
    });

    setHidden(
      elements.categories,
      state.config.enableCategoryFilters === false
    );
  }


  function updateCategorySelection() {
    if (!elements.categories) {
      return;
    }

    elements.categories
      .querySelectorAll("[data-category]")
      .forEach((button) => {
        const active =
          button.dataset.category ===
          state.activeCategory;

        button.classList.toggle(
          "is-active",
          active
        );

        button.setAttribute(
          "aria-pressed",
          String(active)
        );
      });
  }


  /* =====================================================
     SEARCH ENGINE
     ===================================================== */

  function matchesSearch(article) {
    const query = normalizeText(
      state.searchQuery
    );

    if (!query) {
      return true;
    }

    const searchableContent = normalizeText([
      article.title,
      article.excerpt,
      article.author,
      getCategoryName(article.category),
      ...article.tags
    ].join(" "));

    const tokens = query
      .split(/\s+/)
      .filter(Boolean);

    return tokens.every(
      (token) =>
        searchableContent.includes(token)
    );
  }


  function updateSearchClear() {
    setHidden(
      elements.searchClear,
      !state.searchQuery
    );
  }


  /* =====================================================
     ARTICLE SORTING
     ===================================================== */

  function sortArticles(articles) {
    const sorted = [...articles];

    switch (state.sort) {

      case "oldest":

        sorted.sort(
          (a, b) =>
            getDateValue(a.publishedDate) -
            getDateValue(b.publishedDate) ||
            a.displayOrder - b.displayOrder
        );

        break;


      case "title-az":

        sorted.sort(
          (a, b) =>
            a.title.localeCompare(b.title)
        );

        break;


      case "shortest":

        sorted.sort(
          (a, b) =>
            a.readingTime - b.readingTime ||
            a.displayOrder - b.displayOrder
        );

        break;


      case "most-read":

        sorted.sort((a, b) => {
          const aStats = state.statistics.get(a.id);
          const bStats = state.statistics.get(b.id);

          const aReads = aStats
            ? aStats.reads
            : -1;

          const bReads = bStats
            ? bStats.reads
            : -1;

          return (
            bReads - aReads ||
            a.displayOrder - b.displayOrder
          );
        });

        break;


      case "latest":
      default:

        sorted.sort((a, b) => {
          if (state.previewMode) {
            return (
              getPreferredRank(a) -
              getPreferredRank(b) ||
              a.displayOrder - b.displayOrder
            );
          }

          return (
            getDateValue(b.publishedDate) -
            getDateValue(a.publishedDate) ||
            a.displayOrder - b.displayOrder
          );
        });

        break;
    }

    return sorted;
  }


  /* =====================================================
     APPLY SEARCH AND CATEGORY FILTERS
     ===================================================== */

  function applyFilters() {
    const filtered = state.articles.filter(
      (article) => {
        const matchesCategory =
          state.activeCategory === "all" ||
          article.category === state.activeCategory;

        return (
          matchesCategory &&
          matchesSearch(article)
        );
      }
    );

    state.filteredArticles = sortArticles(filtered);

    updateSearchClear();

    renderArticleCollection();
  }


  /* =====================================================
     EXPANDABLE ARTICLE COLLECTION
     ===================================================== */

  function renderArticleCollection() {
    if (!elements.grid) {
      return;
    }

    elements.grid.replaceChildren();

    const total = state.filteredArticles.length;

    const filtering =
      Boolean(state.searchQuery) ||
      state.activeCategory !== "all";

    const expandable =
      state.config.enableExpandableCollection !== false;

    const visibleLimit =
      state.expanded ||
      filtering ||
      !expandable
        ? total
        : state.initialVisible;

    const visibleArticles =
      state.filteredArticles.slice(
        0,
        visibleLimit
      );

    if (!total) {
      renderEmptyState();
      return;
    }

    setHidden(elements.empty, true);
    setHidden(elements.grid, false);

    const fragment = document.createDocumentFragment();

    visibleArticles.forEach((article) => {
      fragment.appendChild(
        createArticleCard(article)
      );
    });

    elements.grid.appendChild(fragment);

    updateResultsCount(
      visibleArticles.length,
      total
    );

    updateExpansionControls(
      visibleArticles.length,
      total,
      filtering
    );

    updateResetButton();

    refreshRenderedCounters();
  }


  function updateResultsCount(visible, total) {
    if (!elements.resultsCount) {
      return;
    }

    if (visible === total) {
      elements.resultsCount.textContent =
        `${total} ${total === 1 ? "article" : "articles"}`;

    } else {
      elements.resultsCount.textContent =
        `Showing ${visible} of ${total} articles`;
    }
  }


  function updateExpansionControls(
    visible,
    total,
    filtering
  ) {
    if (!elements.pagination || !elements.loadMore) {
      return;
    }

    const expandable =
      state.config.enableExpandableCollection !== false;

    const canExpand =
      total > state.initialVisible &&
      !filtering &&
      expandable;

    setHidden(
      elements.pagination,
      !canExpand
    );

    if (!canExpand) {
      return;
    }

    const button = elements.loadMore;

    button.type = "button";

    button.setAttribute(
      "aria-controls",
      "journal-grid"
    );

    button.setAttribute(
      "aria-expanded",
      String(state.expanded)
    );

    button.classList.toggle(
      "is-expanded",
      state.expanded
    );

    button.replaceChildren();

    const hiddenCount = Math.max(
      0,
      total - state.initialVisible
    );

    const label = state.expanded
      ? (
          state.config.collapseButtonLabel ||
          "Show Less"
        )
      : `${
          state.config.expandButtonLabel ||
          "Explore More Articles"
        } (${hiddenCount})`;

    button.appendChild(
      createElement(
        "span",
        "journal-expand-label",
        label
      )
    );

    const arrow = createElement(
      "span",
      "journal-expand-arrow",
      state.expanded ? "\u2303" : "\u2304"
    );

    arrow.setAttribute("aria-hidden", "true");

    button.appendChild(arrow);

    if (elements.paginationCount) {
      elements.paginationCount.textContent =
        `${visible} of ${total} articles displayed`;
    }
  }


  function toggleArticleCollection() {
    const wasExpanded = state.expanded;

    state.expanded = !state.expanded;

    renderArticleCollection();

    if (wasExpanded) {
      scrollToElement(elements.grid);
    }

    if (elements.loadMore) {
      elements.loadMore.focus({
        preventScroll: true
      });
    }
  }


  /* =====================================================
     EMPTY RESULTS AND RESET
     ===================================================== */

  function renderEmptyState() {
    setHidden(elements.grid, true);
    setHidden(elements.pagination, true);
    setHidden(elements.empty, false);

    if (elements.resultsCount) {
      elements.resultsCount.textContent =
        "0 articles";
    }

    const filtering =
      Boolean(state.searchQuery) ||
      state.activeCategory !== "all";

    if (elements.emptyTitle) {
      elements.emptyTitle.textContent = filtering
        ? "No matching articles"
        : "New publications are on the way";
    }

    if (elements.emptyMessage) {
      elements.emptyMessage.textContent = filtering
        ? "Try a different search term or select another category."
        : "Explore our tea industry publications as they become available.";
    }

    setHidden(
      elements.emptyReset,
      !filtering
    );

    updateResetButton();
  }


  function updateResetButton() {
    const active =
      Boolean(state.searchQuery) ||
      state.activeCategory !== "all" ||
      state.sort !== (
        state.config.defaultSort || "latest"
      );

    setHidden(elements.reset, !active);
  }


  function resetFilters() {
    state.activeCategory = "all";
    state.searchQuery = "";
    state.expanded = false;

    state.sort =
      state.config.defaultSort || "latest";

    if (elements.search) {
      elements.search.value = "";
    }

    if (elements.sort) {
      elements.sort.value = state.sort;
    }

    updateCategorySelection();

    applyFilters();
  }


  /* =====================================================
     READERSHIP STATISTICS INTEGRATION
     ===================================================== */

  function updateStatistics(records) {
    if (!Array.isArray(records)) {
      return;
    }

    const nextStatistics = new Map();

    records.forEach((record) => {
      if (!record || typeof record !== "object") {
        return;
      }

      const articleId = safeText(
        record.article_id || record.articleId
      );

      if (!articleId) {
        return;
      }

      if (
        !Number.isSafeInteger(record.reads) ||
        record.reads < 0
      ) {
        return;
      }

      nextStatistics.set(articleId, {
        reads: record.reads,

        views:
          Number.isSafeInteger(record.views) &&
          record.views >= 0
            ? record.views
            : null,

        completedReads:
          Number.isSafeInteger(record.completed_reads) &&
          record.completed_reads >= 0
            ? record.completed_reads
            : null
      });
    });

    state.statistics = nextStatistics;

    updateMostReadOption();

    if (state.sort === "most-read") {
      applyFilters();

    } else {
      refreshRenderedCounters();
    }
  }


  function updateMostReadOption() {
    if (!elements.sort) {
      return;
    }

    const available =
      state.config.enableMostReadSorting !== false &&
      state.statistics.size > 0;

    let option = elements.sort.querySelector(
      'option[value="most-read"]'
    );

    if (!option) {
      option = document.createElement("option");

      option.value = "most-read";
      option.textContent = "Most Read";

      elements.sort.appendChild(option);
    }

    option.disabled = !available;
    option.hidden = !available;

    if (!available && state.sort === "most-read") {
      state.sort = "latest";
      elements.sort.value = "latest";
    }
  }


  function refreshRenderedCounters() {
    if (
      window.BidiiAnalytics &&
      typeof window.BidiiAnalytics.renderCounters ===
        "function"
    ) {
      try {
        window.BidiiAnalytics.renderCounters();

      } catch (error) {
        console.warn(
          "Readership counters unavailable:",
          error
        );
      }
    }
  }


  function initializeStatistics() {
    updateMostReadOption();

    if (
      window.BidiiAnalytics &&
      typeof window.BidiiAnalytics.getAllArticleStatistics ===
        "function"
    ) {
      try {
        const statistics =
          window.BidiiAnalytics.getAllArticleStatistics();

        if (Array.isArray(statistics)) {
          updateStatistics(statistics);
        }

      } catch (error) {
        console.warn(
          "Readership statistics unavailable:",
          error
        );
      }
    }

    refreshRenderedCounters();
  }


  /* =====================================================
     FEATURED CAROUSEL INTERACTIONS
     ===================================================== */

  function initializeCarouselEvents() {
    if (elements.previous) {
      elements.previous.addEventListener(
        "click",
        () => {
          previousFeaturedSlide();
          restartCarousel();
        }
      );
    }

    if (elements.next) {
      elements.next.addEventListener(
        "click",
        () => {
          nextFeaturedSlide();
          restartCarousel();
        }
      );
    }

    if (elements.pause) {
      elements.pause.addEventListener(
        "click",
        () => {
          state.carouselPaused =
            !state.carouselPaused;

          updatePauseButton();

          restartCarousel();
        }
      );
    }

    if (elements.carousel) {
      elements.carousel.addEventListener(
        "mouseenter",
        () => {
          state.carouselHovered = true;
          stopCarousel();
        }
      );

      elements.carousel.addEventListener(
        "mouseleave",
        () => {
          state.carouselHovered = false;
          startCarousel();
        }
      );

      elements.carousel.addEventListener(
        "focusin",
        () => {
          state.carouselFocused = true;
          stopCarousel();
        }
      );

      elements.carousel.addEventListener(
        "focusout",
        (event) => {
          if (
            !elements.carousel.contains(
              event.relatedTarget
            )
          ) {
            state.carouselFocused = false;
            startCarousel();
          }
        }
      );

      elements.carousel.addEventListener(
        "keydown",
        (event) => {
          if (event.key === "ArrowLeft") {
            event.preventDefault();
            previousFeaturedSlide();
            restartCarousel();
          }

          if (event.key === "ArrowRight") {
            event.preventDefault();
            nextFeaturedSlide();
            restartCarousel();
          }
        }
      );

      let touchStartX = 0;
      let touchStartY = 0;

      elements.carousel.addEventListener(
        "touchstart",
        (event) => {
          if (event.touches.length !== 1) {
            return;
          }

          touchStartX =
            event.touches[0].clientX;

          touchStartY =
            event.touches[0].clientY;
        },
        {
          passive: true
        }
      );

      elements.carousel.addEventListener(
        "touchend",
        (event) => {
          if (!event.changedTouches.length) {
            return;
          }

          const differenceX =
            event.changedTouches[0].clientX -
            touchStartX;

          const differenceY =
            event.changedTouches[0].clientY -
            touchStartY;

          if (
            Math.abs(differenceX) < 60 ||
            Math.abs(differenceX) <
              Math.abs(differenceY)
          ) {
            return;
          }

          if (differenceX < 0) {
            nextFeaturedSlide();

          } else {
            previousFeaturedSlide();
          }

          restartCarousel();
        },
        {
          passive: true
        }
      );
    }

    listen(document,
      "visibilitychange",
      () => {
        if (document.hidden) {
          stopCarousel();

        } else {
          startCarousel();
        }
      }
    );

    listen(reducedMotion,
      "change",
      () => {
        updatePauseButton();
        restartCarousel();
      }
    );
  }


  /* =====================================================
     SEARCH AND COLLECTION INTERACTIONS
     ===================================================== */

  function initializeCatalogueEvents() {
    if (elements.search) {
      elements.search.addEventListener(
        "input",
        (event) => {
          state.searchQuery =
            event.target.value.trim();

          state.expanded = false;

          applyFilters();
        }
      );
    }

    if (elements.searchClear) {
      elements.searchClear.addEventListener(
        "click",
        () => {
          state.searchQuery = "";
          state.expanded = false;

          if (elements.search) {
            elements.search.value = "";
            elements.search.focus();
          }

          applyFilters();
        }
      );
    }

    if (elements.sort) {
      elements.sort.addEventListener(
        "change",
        (event) => {
          state.sort = event.target.value;
          state.expanded = false;

          applyFilters();
        }
      );
    }

    if (elements.loadMore) {
      elements.loadMore.addEventListener(
        "click",
        toggleArticleCollection
      );
    }

    if (elements.reset) {
      elements.reset.addEventListener(
        "click",
        resetFilters
      );
    }

    if (elements.emptyReset) {
      elements.emptyReset.addEventListener(
        "click",
        resetFilters
      );
    }

    if (elements.retry) {
      elements.retry.addEventListener(
        "click",
        loadCatalogue
      );
    }

    listen(window,
      "bidii:statistics-updated",
      (event) => {
        if (
          event.detail &&
          Array.isArray(event.detail.articles)
        ) {
          updateStatistics(
            event.detail.articles
          );
        }
      }
    );
  }


  /* =====================================================
     MOBILE NAVIGATION
     ===================================================== */

  function initializeNavigation() {
    const toggle = elements.menuToggle;
    const navigation = elements.navigation;

    if (!toggle || !navigation) {
      return;
    }

    function closeMenu() {
      navigation.classList.remove("is-open");

      toggle.setAttribute(
        "aria-expanded",
        "false"
      );

      toggle.setAttribute(
        "aria-label",
        "Open menu"
      );
    }

    toggle.addEventListener("click", () => {
      const open = navigation.classList.toggle(
        "is-open"
      );

      toggle.setAttribute(
        "aria-expanded",
        String(open)
      );

      toggle.setAttribute(
        "aria-label",
        open ? "Close menu" : "Open menu"
      );
    });

    navigation.querySelectorAll("a").forEach(
      (link) => {
        link.addEventListener(
          "click",
          closeMenu
        );
      }
    );

    document.addEventListener(
      "click",
      (event) => {
        if (
          !navigation.contains(event.target) &&
          !toggle.contains(event.target)
        ) {
          closeMenu();
        }
      }
    );

    document.addEventListener(
      "keydown",
      (event) => {
        if (
          event.key === "Escape" &&
          navigation.classList.contains("is-open")
        ) {
          closeMenu();
          toggle.focus();
        }
      }
    );

    const desktopViewport = window.matchMedia(
      "(min-width: 851px)"
    );

    desktopViewport.addEventListener(
      "change",
      (event) => {
        if (event.matches) {
          closeMenu();
        }
      }
    );
  }


  /* =====================================================
     BACK TO TOP
     ===================================================== */

  function initializeBackToTop() {
    if (!elements.backTop) {
      return;
    }

    let scheduled = false;

    function updateButton() {
      setHidden(
        elements.backTop,
        window.scrollY < 500
      );

      scheduled = false;
    }

    listen(window,
      "scroll",
      () => {
        if (!scheduled) {
          scheduled = true;

          window.requestAnimationFrame(
            updateButton
          );
        }
      },
      {
        passive: true
      }
    );

    elements.backTop.addEventListener(
      "click",
      () => {
        window.scrollTo({
          top: 0,
          behavior: reducedMotion.matches
            ? "instant"
            : "smooth"
        });
      }
    );

    updateButton();
  }


  /* =====================================================
     FOOTER
     ===================================================== */

  function initializeFooter() {
    if (elements.footerYear) {
      elements.footerYear.textContent =
        String(new Date().getFullYear());
    }
  }


  /* =====================================================
     APPLICATION INITIALIZATION
     ===================================================== */

  function initializeJournal() {
    if (!elements.grid) {
      return;
    }

    // Shared navigation owns the header.

    // Shared navigation owns the footer.

    initializeBackToTop();

    initializeCarouselEvents();

    initializeCatalogueEvents();

    loadCatalogue();
  }


  initializeJournal();
  return () => { controller.abort(); stopCarousel(); };
  }
})();
