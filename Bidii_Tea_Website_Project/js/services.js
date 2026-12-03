/* Services carousel: reusable lifecycle for normal and partial navigation. */
(() => {
  "use strict";
  let cleanup = () => {};
  window.BidiiServices = {
    destroy() { cleanup(); cleanup = () => {}; },
    init() {
      this.destroy();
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
    refreshRotation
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

  cleanup = () => {
    stopRotation();
    document.removeEventListener("visibilitychange", refreshRotation);
    if (reducedMotion.removeEventListener) reducedMotion.removeEventListener("change", handleMotionPreference);
    else if (reducedMotion.removeListener) reducedMotion.removeListener(handleMotionPreference);
  };
  showSlide(0);

  updatePauseButton();

  refreshRotation();

    }
  };
})();
