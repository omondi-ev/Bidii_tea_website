
/* ==========================================================
   BIDII TEA — SERVICES & PARTNERSHIPS
   Dedicated Services Page JavaScript
   ========================================================== */

"use strict";

document.addEventListener("DOMContentLoaded", function () {

  /* ========================================================
     01. MOBILE NAVIGATION
     ======================================================== */

  const menuToggle = document.querySelector(".menu-toggle");
  const navigation = document.getElementById("about-navigation");

  if (menuToggle && navigation) {

    function closeMenu() {
      navigation.classList.remove("is-open");
      menuToggle.setAttribute("aria-expanded", "false");
      menuToggle.setAttribute("aria-label", "Open menu");
    }

    menuToggle.addEventListener("click", function () {

      const isOpen = navigation.classList.toggle("is-open");

      menuToggle.setAttribute(
        "aria-expanded",
        String(isOpen)
      );

      menuToggle.setAttribute(
        "aria-label",
        isOpen ? "Close menu" : "Open menu"
      );

    });

    navigation.querySelectorAll("a").forEach(function (link) {

      link.addEventListener("click", closeMenu);

    });

    document.addEventListener("click", function (event) {

      if (
        !navigation.contains(event.target) &&
        !menuToggle.contains(event.target)
      ) {
        closeMenu();
      }

    });

    document.addEventListener("keydown", function (event) {

      if (
        event.key === "Escape" &&
        navigation.classList.contains("is-open")
      ) {
        closeMenu();
        menuToggle.focus();
      }

    });

    window.addEventListener("resize", function () {

      if (window.innerWidth > 850) {
        closeMenu();
      }

    });

  }


  /* ========================================================
     02. AUTOMATIC FOOTER YEAR
     ======================================================== */

  const footerYear = document.getElementById("about-year");

  if (footerYear) {
    footerYear.textContent = new Date().getFullYear();
  }


  /* ========================================================
     03. SERVICE ADVERTISING CAROUSEL
     ======================================================== */

  const carousel = document.getElementById("service-carousel");

  if (!carousel) {
    return;
  }

  const slides = Array.from(
    carousel.querySelectorAll(".advert-slide")
  );

  const dots = Array.from(
    carousel.querySelectorAll(".advert-dot")
  );

  const slidesContainer =
    document.getElementById("advert-slides");

  const previousButton =
    document.getElementById("advert-prev");

  const nextButton =
    document.getElementById("advert-next");

  const pauseButton =
    document.getElementById("advert-pause");

  if (slides.length === 0) {
    return;
  }


  /* ========================================================
     04. CAROUSEL CONFIGURATION
     ======================================================== */

  const rotationInterval = 6000;

  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  );

  let currentSlide = 0;
  let rotationTimer = null;

  let manuallyPaused = reducedMotion.matches;
  let isHovered = false;
  let hasFocus = false;


  /* ========================================================
     05. DISPLAY SELECTED ADVERTISEMENT
     ======================================================== */

  function showSlide(index) {

    currentSlide =
      ((index % slides.length) + slides.length) %
      slides.length;

    slides.forEach(function (slide, slideIndex) {

      const isActive = slideIndex === currentSlide;

      slide.classList.toggle("is-active", isActive);

      slide.hidden = !isActive;

    });

    dots.forEach(function (dot, dotIndex) {

      const isActive = dotIndex === currentSlide;

      dot.classList.toggle("is-active", isActive);

      if (isActive) {
        dot.setAttribute("aria-current", "true");
      } else {
        dot.removeAttribute("aria-current");
      }

    });

  }


  /* ========================================================
     06. NEXT AND PREVIOUS ADVERTISEMENTS
     ======================================================== */

  function nextSlide() {

    showSlide(currentSlide + 1);

  }

  function previousSlide() {

    showSlide(currentSlide - 1);

  }


  /* ========================================================
     07. AUTOMATIC ROTATION MANAGEMENT
     ======================================================== */

  function stopRotation() {

    if (rotationTimer !== null) {

      window.clearInterval(rotationTimer);

      rotationTimer = null;

    }

  }

  function canRotate() {

    return (
      slides.length > 1 &&
      !manuallyPaused &&
      !isHovered &&
      !hasFocus &&
      !document.hidden
    );

  }

  function startRotation() {

    stopRotation();

    if (!canRotate()) {
      return;
    }

    rotationTimer = window.setInterval(function () {

      nextSlide();

    }, rotationInterval);

  }

  function refreshRotation() {

    startRotation();

    if (slidesContainer) {

      slidesContainer.setAttribute(
        "aria-live",
        canRotate() ? "off" : "polite"
      );

    }

  }


  /* ========================================================
     08. PAUSE AND RESUME BUTTON
     ======================================================== */

  function updatePauseButton() {

    if (!pauseButton) {
      return;
    }

    const pauseIcon =
      pauseButton.querySelector(".pause-icon");

    const pauseLabel =
      pauseButton.querySelector(".pause-label");

    if (manuallyPaused) {

      pauseButton.setAttribute(
        "aria-label",
        "Resume advertisements"
      );

      if (pauseIcon) {
        pauseIcon.textContent = "\u25B6";
      }

      if (pauseLabel) {
        pauseLabel.textContent = "Play";
      }

    } else {

      pauseButton.setAttribute(
        "aria-label",
        "Pause advertisements"
      );

      if (pauseIcon) {
        pauseIcon.textContent = "\u275A\u275A";
      }

      if (pauseLabel) {
        pauseLabel.textContent = "Pause";
      }

    }

  }

  if (pauseButton) {

    pauseButton.addEventListener("click", function () {

      manuallyPaused = !manuallyPaused;

      updatePauseButton();

      refreshRotation();

    });

  }


  /* ========================================================
     09. PREVIOUS AND NEXT BUTTON CONTROLS
     ======================================================== */

  if (previousButton) {

    previousButton.addEventListener("click", function () {

      previousSlide();

      refreshRotation();

    });

  }

  if (nextButton) {

    nextButton.addEventListener("click", function () {

      nextSlide();

      refreshRotation();

    });

  }


  /* ========================================================
     10. ADVERTISEMENT INDICATOR DOTS
     ======================================================== */

  dots.forEach(function (dot) {

    dot.addEventListener("click", function () {

      const selectedSlide = Number(dot.dataset.slide);

      if (
        Number.isInteger(selectedSlide) &&
        selectedSlide >= 0 &&
        selectedSlide < slides.length
      ) {

        showSlide(selectedSlide);

        refreshRotation();

      }

    });

  });


  /* ========================================================
     11. PAUSE ON MOUSE HOVER
     ======================================================== */

  carousel.addEventListener("mouseenter", function () {

    isHovered = true;

    refreshRotation();

  });

  carousel.addEventListener("mouseleave", function () {

    isHovered = false;

    refreshRotation();

  });


  /* ========================================================
     12. PAUSE DURING KEYBOARD INTERACTION
     ======================================================== */

  carousel.addEventListener("focusin", function () {

    hasFocus = true;

    refreshRotation();

  });

  carousel.addEventListener("focusout", function (event) {

    if (!carousel.contains(event.relatedTarget)) {

      hasFocus = false;

      refreshRotation();

    }

  });


  /* ========================================================
     13. KEYBOARD NAVIGATION
     ======================================================== */

  carousel.addEventListener("keydown", function (event) {

    if (event.key === "ArrowLeft") {

      event.preventDefault();

      previousSlide();

      if (previousButton) {
        previousButton.focus();
      }

      refreshRotation();

    }

    if (event.key === "ArrowRight") {

      event.preventDefault();

      nextSlide();

      if (nextButton) {
        nextButton.focus();
      }

      refreshRotation();

    }

  });


  /* ========================================================
     14. MOBILE TOUCH AND SWIPE NAVIGATION
     ======================================================== */

  let touchStartX = 0;
  let touchStartY = 0;

  if (slidesContainer) {

    slidesContainer.addEventListener(
      "touchstart",
      function (event) {

        if (event.touches.length !== 1) {
          return;
        }

        touchStartX = event.touches[0].clientX;
        touchStartY = event.touches[0].clientY;

      },
      { passive: true }
    );

    slidesContainer.addEventListener(
      "touchend",
      function (event) {

        if (event.changedTouches.length !== 1) {
          return;
        }

        const touchEndX =
          event.changedTouches[0].clientX;

        const touchEndY =
          event.changedTouches[0].clientY;

        const horizontalDistance =
          touchStartX - touchEndX;

        const verticalDistance =
          touchStartY - touchEndY;

        const swipeThreshold = 60;

        if (
          Math.abs(horizontalDistance) >
            Math.abs(verticalDistance) &&
          Math.abs(horizontalDistance) >
            swipeThreshold
        ) {

          if (horizontalDistance > 0) {

            nextSlide();

          } else {

            previousSlide();

          }

          refreshRotation();

        }

      },
      { passive: true }
    );

  }


  /* ========================================================
     15. BROWSER TAB VISIBILITY
     ======================================================== */

  document.addEventListener(
    "visibilitychange",
    function () {

      refreshRotation();

    }
  );


  /* ========================================================
     16. REDUCED MOTION PREFERENCES
     ======================================================== */

  function handleMotionPreference(event) {

    if (event.matches) {

      manuallyPaused = true;

      updatePauseButton();

      refreshRotation();

    }

  }

  if (typeof reducedMotion.addEventListener === "function") {

    reducedMotion.addEventListener(
      "change",
      handleMotionPreference
    );

  } else if (typeof reducedMotion.addListener === "function") {

    reducedMotion.addListener(handleMotionPreference);

  }


  /* ========================================================
     17. INITIALIZE SERVICES CAROUSEL
     ======================================================== */

  showSlide(0);

  updatePauseButton();

  refreshRotation();

});
