/* =========================================================
   BIDII TEA — FLOATING WHATSAPP ENQUIRY WIDGET
   Shared across all website pages
   ========================================================= */

(() => {
  "use strict";

  // Temporary number — replace before production deployment.
  const WHATSAPP_NUMBER = "254114346235";

  const PREFILLED_MESSAGE =
    "Hello Bidii Tea Sales Team, I'm interested in your tea products and would like to make an enquiry.";

  const WHATSAPP_URL =
    `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(PREFILLED_MESSAGE)}`;

  function mount() {
    if (document.getElementById("bidii-whatsapp-widget")) {
      return;
    }

    const style = document.createElement("style");

    style.id = "bidii-whatsapp-widget-styles";

    style.textContent = `
      .bidii-wa-widget {
        position: fixed;
        right: 16px;
        bottom: calc(20px + env(safe-area-inset-bottom, 0px));
        z-index: 9999;
        display: flex;
        align-items: center;
        font-family: Arial, Helvetica, sans-serif;
      }

      .bidii-wa-button {
        position: relative;
        display: flex;
        align-items: center;
        justify-content: center;
        width: 48px;
        height: 48px;
        border-radius: 50%;
        background: #25d366;
        color: #ffffff;
        box-shadow: 0 3px 12px rgba(0, 0, 0, 0.18);
        text-decoration: none;
        transition: transform 0.2s ease,
                    box-shadow 0.2s ease,
                    background 0.2s ease;
      }

      .bidii-wa-button svg {
        width: 26px;
        height: 26px;
        fill: currentColor;
        flex-shrink: 0;
      }

      .bidii-wa-button:hover,
      .bidii-wa-button:focus-visible {
        background: #128c7e;
        transform: translateY(-2px);
        box-shadow: 0 5px 16px rgba(0, 0, 0, 0.22);
      }

      .bidii-wa-button:focus-visible {
        outline: 3px solid #c79b3b;
        outline-offset: 3px;
      }

      .bidii-wa-tooltip {
        position: absolute;
        right: calc(100% + 10px);
        top: 50%;
        transform: translateY(-50%);
        background: #073e2c;
        color: #ffffff;
        padding: 9px 13px;
        border-radius: 5px;
        font-size: 12px;
        font-weight: 600;
        white-space: nowrap;
        opacity: 0;
        visibility: hidden;
        pointer-events: none;
        transition: opacity 0.2s ease;
      }

      .bidii-wa-button:hover .bidii-wa-tooltip,
      .bidii-wa-button:focus-visible .bidii-wa-tooltip {
        opacity: 1;
        visibility: visible;
      }

      /* Coordinate with the existing back-to-top buttons. */

      .article-page .article-back-top,
      .journal-page .journal-back-top {
        right: 22px;
        bottom: calc(82px + env(safe-area-inset-bottom, 0px));
      }

      @media (max-width: 600px) {
        .bidii-wa-widget {
          right: 10px;
          bottom: calc(14px + env(safe-area-inset-bottom, 0px));
        }

        .bidii-wa-button {
          width: 44px;
          height: 44px;
        }

        .bidii-wa-button svg {
          width: 24px;
          height: 24px;
        }

        .bidii-wa-tooltip {
          display: none;
        }

        .article-page .article-back-top,
        .journal-page .journal-back-top {
          right: 15px;
          bottom: calc(70px + env(safe-area-inset-bottom, 0px));
        }

        .article-page .about-footer,
        .journal-page .about-footer {
          padding-bottom: 60px;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .bidii-wa-button,
        .bidii-wa-tooltip {
          transition: none;
        }

        .bidii-wa-button:hover,
        .bidii-wa-button:focus-visible {
          transform: none;
        }
      }

      @media print {
        .bidii-wa-widget {
          display: none !important;
        }
      }
    `;

    document.head.appendChild(style);

    const wrapper = document.createElement("div");

    wrapper.className = "bidii-wa-widget";
    wrapper.id = "bidii-whatsapp-widget";

    const link = document.createElement("a");

    link.className = "bidii-wa-button";
    link.href = WHATSAPP_URL;
    link.target = "_blank";
    link.rel = "noopener noreferrer";

    link.setAttribute(
      "aria-label",
      "Chat with Bidii Tea sales team on WhatsApp (opens a new tab)"
    );

    link.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg"
           viewBox="0 0 32 32"
           aria-hidden="true"
           focusable="false">
        <path d="M16 .8A15.1 15.1 0 0 0 3 23.5L.8 31.2l7.9-2.1A15.2 15.2 0 1 0 16 .8Zm0 27.6c-2.4 0-4.7-.7-6.7-1.9l-.5-.3-4.7 1.2 1.3-4.6-.3-.5A12.3 12.3 0 1 1 16 28.4Zm6.8-9.2c-.4-.2-2.3-1.1-2.7-1.3-.4-.1-.6-.2-.9.2-.3.4-1 1.3-1.2 1.6-.2.3-.5.3-.9.1-.4-.2-1.7-.6-3.2-2-1.2-1.1-2-2.4-2.2-2.8-.2-.4 0-.6.2-.8l.6-.7.4-.6c.1-.2 0-.5 0-.7l-1.2-2.8c-.3-.7-.6-.6-.9-.6h-.8c-.3 0-.7.1-1.1.5-.4.4-1.4 1.4-1.4 3.3s1.5 3.8 1.7 4c.2.3 2.9 4.4 7.1 6.1 1 .4 1.8.6 2.4.8 1 .3 1.9.3 2.6.2.8-.1 2.3-.9 2.6-1.9.3-.9.3-1.7.2-1.9-.1-.2-.4-.3-.8-.5Z"/>
      </svg>

      <span class="bidii-wa-tooltip" aria-hidden="true">
        Chat with us
      </span>
    `;

    wrapper.appendChild(link);
    document.body.appendChild(wrapper);
  }

  if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded",
      mount,
      { once: true }
    );
  } else {
    mount();
  }
})();