/* =========================================================
   BIDII TEA — INTERACTIVE CONTACT ENGINE
   Version: 1.1.0
   ========================================================= */

(() => {
    "use strict";

    const currentScript = document.currentScript;

    const projectRoot = currentScript
        ? new URL("../", currentScript.src)
        : new URL("./", window.location.href);

    const configURL = new URL(
        "data/contact-config.json",
        projectRoot
    );

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    );

    const $ = (selector, root = document) =>
        root.querySelector(selector);

    const $$ = (selector, root = document) =>
        Array.from(root.querySelectorAll(selector));


    /* =====================================================
       01. FALLBACK CONFIGURATION
       ===================================================== */

    const fallbackConfig = {
        business: {
            name: "Bidii Tea",
            email: "exports@bidiitea.com",

            phone: {
                display: "+254 722 900 950",
                international: "+254722900950"
            },

            whatsapp: {
                enabled: false,
                number: "",
                defaultMessage:
                    "Hello Bidii Tea, I would like to make a business enquiry."
            },

            address: {
                building: "Red Heron Centre",
                town: "Kitengela",
                country: "Kenya",
                mapUrl: ""
            },

            businessHours: {
                enabled: false,
                timezone: "Africa/Nairobi",
                schedule: []
            }
        },

        enquiryCategories: [
            {
                id: "tea",
                label: "Tea Buying & Export",
                formTitle: "Tell us your tea requirements",
                submitLabel: "Send Quotation Request",
                emailSubject: "New Tea Buying and Export Enquiry",
                enabled: true
            },
            {
                id: "samples",
                label: "Tea Samples",
                formTitle: "Request tea samples",
                submitLabel: "Send Sample Request",
                emailSubject: "New Tea Sample Request",
                enabled: true
            },
            {
                id: "gifts",
                label: "Gift Collections",
                formTitle: "Tell us about your gifting requirements",
                submitLabel: "Send Gift Enquiry",
                emailSubject: "New Gift Collection Enquiry",
                enabled: true
            },
            {
                id: "engineering",
                label: "Engineering Partnerships",
                formTitle: "Explore engineering collaboration",
                submitLabel: "Send Engineering Enquiry",
                emailSubject: "New Engineering Partnership Enquiry",
                enabled: true
            },
            {
                id: "partnerships",
                label: "Business Partnerships",
                formTitle: "Let's explore business opportunities",
                submitLabel: "Send Partnership Enquiry",
                emailSubject: "New Business Partnership Enquiry",
                enabled: true
            },
            {
                id: "general",
                label: "General Enquiry",
                formTitle: "How can we assist you?",
                submitLabel: "Send Enquiry",
                emailSubject: "New General Website Enquiry",
                enabled: true
            }
        ],

        teaGrades: [
            {
                id: "pf1",
                label: "PF1",
                fullName: "Pekoe Fannings 1"
            },
            {
                id: "bp1",
                label: "BP1",
                fullName: "Broken Pekoe 1"
            },
            {
                id: "pd",
                label: "PD",
                fullName: "Pekoe Dust"
            },
            {
                id: "d1",
                label: "D1",
                fullName: "Dust 1"
            },
            {
                id: "orthodox",
                label: "Orthodox",
                fullName: "Orthodox Tea"
            },
            {
                id: "specialty",
                label: "Specialty",
                fullName: "Specialty Tea"
            },
            {
                id: "multiple",
                label: "Not sure yet",
                fullName: "Multiple Grades or Assistance Required"
            }
        ],

        form: {
            provider: "php-smtp",
            endpoint:
                "api/contact.php",

            deliveryVerified: false,
            captcha: true,
            honeypot: true,
            requireConsent: true,
            maximumMessageLength: 3000,
            maximumNameLength: 120,
            maximumCompanyLength: 150,
            preventDuplicateSubmission: true,
            defaultCategory: "tea"
        },

        features: {
            dynamicEnquiryForms: true,
            multipleTeaGradeSelection: true,
            productPreselection: true,
            categoryPreselection: true,
            liveValidation: true,
            characterCounter: true,
            copyContactDetails: true,
            smartWhatsAppEnquiries: false,
            interactiveFAQs: true,
            officeMap: false,
            businessHoursIndicator: false,
            enquiryAnalytics: false
        },

        privacy: {
            storeFormDataLocally: false
        }
    };


    /* =====================================================
       02. APPLICATION STATE
       ===================================================== */

    let cleanup = () => {};
    window.BidiiContact = { init() { this.destroy(); cleanup = mount(); }, destroy() { cleanup(); cleanup = () => {}; } };
    function mount() {
    if (!document.body.classList.contains('contact-page')) return () => {};
    const controller = new AbortController();
    const state = {
        config: fallbackConfig,
        activeCategory: "tea",
        submitting: false,
        initialized: false,
        copyTimeout: null,
        hoursInterval: null,
        scrollScheduled: false
    };

    let elements = {};


    /* =====================================================
       03. CONFIGURATION LOADING
       ===================================================== */

    async function loadConfiguration() {
        try {
            const response = await fetch(configURL, {
                cache: "no-cache",
                credentials: "same-origin", signal: controller.signal
            });

            if (!response.ok) {
                throw new Error(
                    `Configuration request failed: ${response.status}`
                );
            }

            const config = await response.json();

            if (!config || typeof config !== "object") {
                throw new Error("Invalid contact configuration.");
            }

            return {
                ...fallbackConfig,
                ...config,

                business: {
                    ...fallbackConfig.business,
                    ...config.business,

                    phone: {
                        ...fallbackConfig.business.phone,
                        ...config.business?.phone
                    },

                    whatsapp: {
                        ...fallbackConfig.business.whatsapp,
                        ...config.business?.whatsapp
                    },

                    address: {
                        ...fallbackConfig.business.address,
                        ...config.business?.address
                    },

                    businessHours: {
                        ...fallbackConfig.business.businessHours,
                        ...config.business?.businessHours
                    }
                },

                form: {
                    ...fallbackConfig.form,
                    ...config.form
                },

                features: {
                    ...fallbackConfig.features,
                    ...config.features
                },

                privacy: {
                    ...fallbackConfig.privacy,
                    ...config.privacy
                },

                enquiryCategories:
                    Array.isArray(config.enquiryCategories)
                    && config.enquiryCategories.length
                        ? config.enquiryCategories
                        : fallbackConfig.enquiryCategories,

                teaGrades:
                    Array.isArray(config.teaGrades)
                    && config.teaGrades.length
                        ? config.teaGrades
                        : fallbackConfig.teaGrades
            };

        } catch (error) {
            console.warn(
                "Bidii Tea Contact: using fallback configuration.",
                error.message
            );

            return fallbackConfig;
        }
    }


    /* =====================================================
       04. ELEMENT REFERENCES
       ===================================================== */

    function collectElements() {
        elements = {
            form: $("#quote-form"),
            formTitle: $("#contact-form-title"),
            formStatus: $("#form-notice"),
            submitButton: $("#contact-submit"),
            submitLabel: $("#contact-submit-label"),

            categoryInput: $("#enquiry-category"),
            subjectInput: $("#enquiry-subject"),

            categoryButtons: $$(".contact-category"),

            dynamicSections:
                $$("[data-enquiry-section]"),

            gradeOptions:
                $$("#contact-grade-options input[type='checkbox']"),

            gradeGroup: $("#contact-grade-options"),
            gradeError: $("#tea-grade-error"),

            selectionNotice:
                $("#contact-selection-notice"),

            message: $("#contact-message"),
            messageLabel: $("#contact-message-label"),
            characterCount: $("#contact-character-count"),

            consent: $("#contact-consent"),

            copyStatus: $("#contact-copy-status"),
            copyButtons: $$("[data-copy]"),

            whatsappAction:
                $("#contact-whatsapp-action"),

            enquiryChannel:
                $("#contact-enquiry-channel"),

            enquiryChannelTitle:
                $("#contact-enquiry-channel-title"),

            enquiryChannelText:
                $("#contact-enquiry-channel-text"),

            faqItems: $$(".contact-faq-item"),

            faqCategoryButtons:
                $$("[data-select-category]"),

            mapLink: $("#contact-map-link"),
            mapSection: $("#contact-map-section"),
            mapContainer: $("#contact-map-container"),

            hoursPanel: $("#contact-business-hours"),
            hoursIndicator: $("#contact-hours-indicator"),
            hoursText: $("#contact-hours-text"),

            menuToggle: $(".menu-toggle"),
            navigation: $("#about-navigation"),

            backTop: $("#contact-back-top"),
            year: $("#about-year")
        };
    }


    /* =====================================================
       05. UTILITY FUNCTIONS
       ===================================================== */

    function getCategory(id) {
        return state.config.enquiryCategories.find(
            category =>
                category.id === id
                && category.enabled !== false
        );
    }

    function getGrade(id) {
        return state.config.teaGrades.find(
            grade => grade.id === id
        );
    }

    function setText(element, value) {
        if (element) {
            element.textContent = value;
        }
    }

    function safeHTTPSURL(value) {
        try {
            const url = new URL(value);

            if (url.protocol !== "https:") {
                return null;
            }

            return url;

        } catch {
            return null;
        }
    }

    function scrollToElement(element) {
        if (!element) {
            return;
        }

        element.scrollIntoView({
            behavior: reducedMotion.matches
                ? "auto"
                : "smooth",

            block: "start"
        });
    }

    function localDateString() {
        const date = new Date();

        const year = date.getFullYear();

        const month = String(
            date.getMonth() + 1
        ).padStart(2, "0");

        const day = String(
            date.getDate()
        ).padStart(2, "0");

        return `${year}-${month}-${day}`;
    }

    function setFormStatus(message, type = "info") {
        if (!elements.formStatus) {
            return;
        }

        elements.formStatus.hidden = false;
        elements.formStatus.dataset.status = type;
        elements.formStatus.textContent = message;
    }

    function clearFormStatus() {
        if (!elements.formStatus) {
            return;
        }

        elements.formStatus.hidden = true;
        elements.formStatus.textContent = "";

        delete elements.formStatus.dataset.status;
    }


    /* =====================================================
       06. BUSINESS CONTACT INFORMATION
       ===================================================== */

    function renderBusinessInformation() {
        const business = state.config.business;

        const email = String(
            business.email || ""
        ).trim();

        const phone = String(
            business.phone.international || ""
        ).trim();

        const displayPhone =
            business.phone.display || phone;

        if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            $$("[data-contact-email]").forEach(link => {
                link.href = `mailto:${email}`;
            });

            $$("[data-email-text]").forEach(element => {
                element.textContent = email;
            });
        }

        if (/^\+?[0-9]{7,15}$/.test(phone)) {
            $$("[data-contact-phone]").forEach(link => {
                link.href = `tel:${phone}`;
            });

            $$("[data-phone-text]").forEach(element => {
                element.textContent = displayPhone;
            });
        }

        const address = [
            business.address.building,
            business.address.town,
            business.address.country
        ].filter(Boolean).join(", ");

        setText(
            $("#contact-office-address"),
            address
        );

        setText(
            $(".contact-location-panel h3 + p"),
            address
        );

        if (elements.year) {
            elements.year.textContent =
                new Date().getFullYear();
        }
    }


    /* =====================================================
       07. CATEGORY-SPECIFIC MESSAGE SETTINGS
       ===================================================== */

    const messageSettings = {
        tea: {
            label: "Additional requirements",
            placeholder:
                "Tell us about your specifications, preferred delivery arrangements or additional requirements...",
            required: false
        },

        samples: {
            label: "Additional sample requirements",
            placeholder:
                "Tell us about the samples you need, intended evaluation and any specific quality requirements...",
            required: false
        },

        gifts: {
            label: "Additional gifting requirements",
            placeholder:
                "Tell us about the occasion, packaging preferences, branding and any special requirements...",
            required: false
        },

        engineering: {
            label: "Proposed collaboration",
            placeholder:
                "Describe your engineering capabilities, machinery requirements or proposed collaboration...",
            required: true
        },

        partnerships: {
            label: "Partnership proposal",
            placeholder:
                "Introduce your organisation and describe the business opportunity you would like to explore...",
            required: true
        },

        general: {
            label: "Your enquiry",
            placeholder:
                "Tell us how we can assist you...",
            required: true
        }
    };

    function updateMessageField(categoryID) {
        if (!elements.message) {
            return;
        }

        const settings =
            messageSettings[categoryID]
            || messageSettings.general;

        elements.message.placeholder =
            settings.placeholder;

        elements.message.required =
            settings.required;

        if (elements.messageLabel) {
            elements.messageLabel.textContent =
                settings.label;

            if (settings.required) {
                const marker =
                    document.createElement("span");

                marker.className = "required-mark";
                marker.textContent = " *";

                elements.messageLabel.append(marker);
            }
        }

        elements.message.removeAttribute("aria-invalid");
    }


    /* =====================================================
       08. DYNAMIC ENQUIRY CATEGORY SWITCHING
       ===================================================== */

    function selectCategory(
        categoryID,
        options = {}
    ) {
        if (state.submitting) {
            return false;
        }

        const category = getCategory(categoryID);

        if (!category) {
            return false;
        }

        state.activeCategory = categoryID;

        elements.categoryButtons.forEach(button => {
            const active =
                button.dataset.category === categoryID;

            button.classList.toggle(
                "is-active",
                active
            );

            button.setAttribute(
                "aria-pressed",
                String(active)
            );
        });

        elements.dynamicSections.forEach(section => {
            const categories = String(
                section.dataset.enquirySection || ""
            ).split(/\s+/);

            const active =
                categories.includes(categoryID);

            section.hidden = !active;
            section.disabled = !active;

            $$(
                "input, select, textarea",
                section
            ).forEach(field => {
                field.required =
                    active
                    && field.dataset.required === "true";

                field.removeAttribute("aria-invalid");
            });

            section.classList.remove("is-entering");

            if (active && !reducedMotion.matches) {
                requestAnimationFrame(() => {
                    if (!section.hidden) {
                        section.classList.add("is-entering");
                    }
                });
            }
        });

        setText(
            elements.formTitle,
            category.formTitle
        );

        setText(
            elements.submitLabel,
            category.submitLabel
        );

        if (elements.categoryInput) {
            elements.categoryInput.value =
                category.label;
        }

        if (elements.subjectInput) {
            elements.subjectInput.value =
                category.emailSubject;
        }

        updateMessageField(categoryID);

        clearGradeError();
        clearFormStatus();

        if (
            elements.selectionNotice
            && !options.preserveNotice
        ) {
            elements.selectionNotice.hidden = true;
        }

        if (options.scroll) {
            scrollToElement($("#quote"));
        }

        if (options.focus) {
            const selectedButton =
                elements.categoryButtons.find(
                    button =>
                        button.dataset.category === categoryID
                );

            selectedButton?.focus({
                preventScroll: true
            });
        }

        return true;
    }

    function initializeCategories() {
        elements.categoryButtons.forEach(button => {
            const category = getCategory(
                button.dataset.category
            );

            if (!category) {
                button.hidden = true;
                button.disabled = true;
                return;
            }

            button.addEventListener("click", () => {
                selectCategory(
                    button.dataset.category
                );
            });
        });

        elements.faqCategoryButtons.forEach(button => {
            button.addEventListener("click", () => {
                selectCategory(
                    button.dataset.selectCategory,
                    {
                        scroll: true,
                        focus: true
                    }
                );
            });
        });

        const defaultCategory =
            state.config.form.defaultCategory;

        const availableCategory =
            state.config.enquiryCategories.find(
                category => category.enabled !== false
            );

        selectCategory(
            getCategory(defaultCategory)
                ? defaultCategory
                : availableCategory?.id || "tea"
        );
    }


    /* =====================================================
       09. PRODUCT AND CATEGORY PRESELECTION
       ===================================================== */

    const categoryAliases = {
        tea: "tea",
        quote: "tea",
        export: "tea",
        sample: "samples",
        samples: "samples",
        gift: "gifts",
        gifts: "gifts",
        engineering: "engineering",
        machinery: "engineering",
        partner: "partnerships",
        partnership: "partnerships",
        partnerships: "partnerships",
        general: "general"
    };

    function initializeURLPreselection() {
        const params =
            new URLSearchParams(window.location.search);

        const requestedCategory = String(
            params.get("category")
            || params.get("enquiry")
            || ""
        ).trim().toLowerCase();

        const requestedProduct = String(
            params.get("product")
            || params.get("grade")
            || ""
        ).trim().toLowerCase();

        let selectedCategory =
            categoryAliases[requestedCategory];

        const grade = getGrade(requestedProduct);

        if (
            grade
            && state.config.features.productPreselection
        ) {
            if (
                selectedCategory !== "samples"
                && selectedCategory !== "tea"
            ) {
                selectedCategory = "tea";
            }
        }

        if (
            selectedCategory
            && (
                state.config.features.categoryPreselection
                || (
                    grade
                    && state.config.features.productPreselection
                )
            )
        ) {
            selectCategory(selectedCategory);
        }

        if (state.activeCategory === "gifts" && requestedCategory === "gifts") {
            const occasion = params.get("occasion");
            const types = {"Corporate Gifting":"Corporate gifts", "Personal Gifting":"Personal gifts", "Celebrations":"Events and special occasions", "Festive Gifting":"Events and special occasions"};
            const tea = params.get("gift_tea");
            const range = params.get("gift_range");
            if (Object.hasOwn(types, occasion)) {
                $("#gift-type").value = types[occasion];
                $("#gift-branding").value = params.get("gift_personal") === "yes" ? "Interested" : "";
                const message = $("textarea[name=message]");
                const lines = ["Occasion: " + occasion];
                if (["Kenyan CTC black tea","Orthodox tea","Specialty tea","Help me choose"].includes(tea)) lines.push("Tea preference: " + tea);
                if (["1–10","11–49","50–100","100+"].includes(range)) lines.push("Estimated quantity: " + range + " (exact quantity to be confirmed)");
                if (params.get("gift_personal") === "yes") lines.push("Personalised branding or messaging requested.");
                const requirements = (params.get("gift_requirements") || "").trim().slice(0, 500);
                if (requirements) lines.push("Additional requirements: " + requirements);
                if (message && !message.value) message.value = lines.join("\n");
                updateCharacterCounter();
            }
        }

        if (
            grade
            && state.config.features.productPreselection
            && (
                state.activeCategory === "tea"
                || state.activeCategory === "samples"
            )
        ) {
            const checkbox =
                elements.gradeOptions.find(
                    option => option.value === grade.id
                );

            if (checkbox) {
                checkbox.checked = true;

                if (elements.selectionNotice) {
                    elements.selectionNotice.textContent =
                        `Selected tea preference: ${grade.label} — ${grade.fullName}. You can select additional grades below.`;

                    elements.selectionNotice.hidden = false;
                }
            }
        }
    }


    /* =====================================================
       10. MULTIPLE TEA GRADE SELECTION
       ===================================================== */

    function selectedGrades() {
        return elements.gradeOptions.filter(
            option =>
                option.checked
                && !option.matches(":disabled")
        );
    }

    function clearGradeError() {
        if (elements.gradeError) {
            elements.gradeError.hidden = true;
        }

        elements.gradeGroup?.removeAttribute(
            "aria-invalid"
        );
    }

    function validateGrades(showError = true) {
        const requiresGrades =
            state.activeCategory === "tea"
            || state.activeCategory === "samples";

        if (!requiresGrades) {
            clearGradeError();
            return true;
        }

        const valid = selectedGrades().length > 0;

        if (valid) {
            clearGradeError();
            return true;
        }

        if (showError) {
            if (elements.gradeError) {
                elements.gradeError.hidden = false;
            }

            elements.gradeGroup?.setAttribute(
                "aria-invalid",
                "true"
            );
        }

        return false;
    }

    function initializeGradeSelection() {
        elements.gradeOptions.forEach(option => {
            option.addEventListener("change", () => {
                if (option.checked) {
                    if (option.value === "multiple") {
                        elements.gradeOptions.forEach(other => {
                            if (other !== option) {
                                other.checked = false;
                            }
                        });

                    } else {
                        elements.gradeOptions.forEach(other => {
                            if (other.value === "multiple") {
                                other.checked = false;
                            }
                        });
                    }
                }

                if (selectedGrades().length) {
                    clearGradeError();
                }
            });
        });
    }


    /* =====================================================
       11. MESSAGE CHARACTER COUNTER
       ===================================================== */

    function updateCharacterCounter() {
        if (
            !elements.message
            || !elements.characterCount
        ) {
            return;
        }

        const maximum =
            elements.message.maxLength > 0
                ? elements.message.maxLength
                : 3000;

        const length =
            elements.message.value.length;

        elements.characterCount.textContent =
            `${length} / ${maximum}`;

        elements.characterCount.classList.toggle(
            "is-near-limit",
            length >= maximum * 0.9
            && length < maximum
        );

        elements.characterCount.classList.toggle(
            "is-at-limit",
            length >= maximum
        );
    }

    function initializeCharacterCounter() {
        if (!elements.message) {
            return;
        }

        const maximum = Number(
            state.config.form.maximumMessageLength
        );

        elements.message.maxLength =
            Number.isInteger(maximum)
            && maximum > 0
                ? Math.min(maximum, 10000)
                : 3000;

        if (
            !state.config.features.characterCounter
            && elements.characterCount
        ) {
            elements.characterCount.hidden = true;
        }

        elements.message.addEventListener(
            "input",
            updateCharacterCounter
        );

        updateCharacterCounter();
    }


    /* =====================================================
       12. FORM FIELD VALIDATION
       ===================================================== */

    function validateField(field) {
        if (
            !field
            || field.matches(":disabled")
            || !field.willValidate
        ) {
            return true;
        }

        field.setCustomValidity("");

        if (
            field.required
            && (
                field.type === "text"
                || field.tagName === "TEXTAREA"
            )
            && !field.value.trim()
        ) {
            field.setCustomValidity(
                "Please complete this required field."
            );
        }

        if (
            field.type === "tel"
            && field.value.trim()
        ) {
            const phone = field.value.trim();

            const digits =
                phone.replace(/\D/g, "");

            if (
                !/^[+0-9()\s.-]+$/.test(phone)
                || digits.length < 7
                || digits.length > 15
            ) {
                field.setCustomValidity(
                    "Please enter a valid telephone number."
                );
            }
        }

        if (
            field.type === "url"
            && field.value.trim()
        ) {
            try {
                const url = new URL(field.value);

                if (
                    !["https:", "http:"].includes(
                        url.protocol
                    )
                ) {
                    throw new Error("Invalid protocol");
                }

            } catch {
                field.setCustomValidity(
                    "Please enter a valid website address."
                );
            }
        }

        const valid = field.validity.valid;

        if (valid) {
            field.removeAttribute("aria-invalid");

        } else {
            field.setAttribute(
                "aria-invalid",
                "true"
            );
        }

        return valid;
    }

    function initializeValidation() {
        if (!elements.form) {
            return;
        }

        const fields = $$(
            "input, select, textarea",
            elements.form
        );

        fields.forEach(field => {
            if (
                field.type === "hidden"
                || field.name === "_honey"
            ) {
                return;
            }

            field.addEventListener("blur", () => {
                if (
                    state.config.features.liveValidation
                    && (
                        field.value.trim()
                        || field.required
                    )
                ) {
                    validateField(field);
                }
            });

            field.addEventListener("input", () => {
                field.setCustomValidity("");

                if (
                    field.hasAttribute("aria-invalid")
                    && state.config.features.liveValidation
                ) {
                    validateField(field);
                }
            });

            field.addEventListener("change", () => {
                field.setCustomValidity("");

                if (state.config.features.liveValidation) {
                    validateField(field);
                }
            });
        });

        $$(
            "input[type='date']",
            elements.form
        ).forEach(field => {
            field.min = localDateString();
        });
    }

    function validateForm() {
        if (!elements.form) {
            return false;
        }

        const fields = $$(
            "input, select, textarea",
            elements.form
        );

        fields.forEach(validateField);

        if (!elements.form.checkValidity()) {
            elements.form.reportValidity();

            setFormStatus(
                "Please review the required fields and correct any invalid information.",
                "error"
            );

            return false;
        }

        if (!validateGrades()) {
            setFormStatus(
                "Please select at least one tea preference before continuing.",
                "error"
            );

            const firstGrade =
                elements.gradeOptions.find(
                    option => !option.matches(":disabled")
                );

            scrollToElement(elements.gradeGroup);

            firstGrade?.focus({
                preventScroll: true
            });

            return false;
        }

        clearFormStatus();

        return true;
    }


    /* =====================================================
       13. COPY BUSINESS CONTACT DETAILS
       ===================================================== */

    async function copyText(value) {
        if (!value) {
            return false;
        }

        if (
            navigator.clipboard
            && window.isSecureContext
        ) {
            try {
                await navigator.clipboard.writeText(value);
                return true;

            } catch {
                // Use fallback when clipboard access is denied.
            }
        }

        const temporary =
            document.createElement("textarea");

        temporary.value = value;
        temporary.readOnly = true;

        temporary.style.position = "fixed";
        temporary.style.left = "-9999px";
        temporary.style.top = "0";

        const previouslyFocused =
            document.activeElement;

        document.body.append(temporary);

        temporary.select();
        temporary.setSelectionRange(
            0,
            temporary.value.length
        );

        let copied = false;

        try {
            copied = document.execCommand("copy");

        } catch {
            copied = false;
        }

        temporary.remove();

        previouslyFocused?.focus();

        return copied;
    }

    function initializeCopyButtons() {
        if (!state.config.features.copyContactDetails) {
            elements.copyButtons.forEach(button => {
                button.hidden = true;
            });

            return;
        }

        elements.copyButtons.forEach(button => {
            button.addEventListener("click", async () => {
                const type = button.dataset.copy;

                const value =
                    type === "email"
                        ? state.config.business.email
                        : state.config.business.phone.international;

                const copied = await copyText(value);
                if (controller.signal.aborted) return;

                clearTimeout(state.copyTimeout);

                elements.copyButtons.forEach(item => {
                    item.classList.remove("is-copied");
                });

                if (copied) {
                    button.classList.add("is-copied");

                    setText(
                        elements.copyStatus,
                        type === "email"
                            ? "Email address copied."
                            : "Telephone number copied."
                    );

                } else {
                    setText(
                        elements.copyStatus,
                        "Unable to copy automatically. Please select and copy the contact details."
                    );
                }

                state.copyTimeout = setTimeout(() => {
                    button.classList.remove("is-copied");

                    setText(
                        elements.copyStatus,
                        ""
                    );
                }, 3000);
            });
        });
    }


    /* =====================================================
       14. SMART WHATSAPP ENQUIRIES
       ===================================================== */

    function getWhatsAppNumber() {
        const settings =
            state.config.business.whatsapp;

        if (!settings.enabled) {
            return "";
        }

        const number = String(
            settings.number || ""
        ).replace(/\D/g, "");

        return /^[1-9][0-9]{7,14}$/.test(number)
            ? number
            : "";
    }

    function buildWhatsAppMessage() {
        const category =
            getCategory(state.activeCategory);

        const formData =
            new FormData(elements.form);

        const lines = [
            "Hello Bidii Tea,",
            "",
            `I would like to make an enquiry regarding ${category?.label || "your services"}.`
        ];

        const grades = selectedGrades().map(option => {
            return getGrade(option.value)?.label
                || option.value;
        });

        if (grades.length) {
            lines.push(
                `Tea preferences: ${grades.join(", ")}`
            );
        }

        const allowedFields = {
            company: "Company",
            destination: "Country / destination",
            quantity: "Estimated quantity",
            packaging: "Packaging",
            purchase_frequency: "Purchasing frequency",
            sample_quantity: "Sample quantity",
            sample_purpose: "Sample purpose",
            gift_type: "Gift type",
            gift_quantity: "Gift quantity",
            gift_branding: "Customized branding",
            engineering_interest: "Engineering interest",
            engineering_business_activity: "Business activity",
            partnership_type: "Partnership type",
            target_market: "Target market",
            general_subject: "Subject"
        };

        Object.entries(allowedFields).forEach(
            ([name, label]) => {
                const value = String(
                    formData.get(name) || ""
                ).trim();

                if (value) {
                    lines.push(`${label}: ${value}`);
                }
            }
        );

        lines.push(
            "",
            "I look forward to discussing the available options."
        );

        return lines.join("\n");
    }

    function initializeWhatsApp() {
        const number = getWhatsAppNumber();

        if (
            !number
            || !state.config.features.smartWhatsAppEnquiries
        ) {
            if (elements.whatsappAction) {
                elements.whatsappAction.hidden = true;
            }

            return;
        }

        if (elements.enquiryChannel) {
            const message =
                state.config.business.whatsapp.defaultMessage;

            elements.enquiryChannel.href =
                `https://wa.me/${number}?text=${encodeURIComponent(message)}`;

            elements.enquiryChannel.target = "_blank";
            elements.enquiryChannel.rel =
                "noopener noreferrer";

            setText(
                elements.enquiryChannelTitle,
                "WhatsApp Us"
            );

            setText(
                elements.enquiryChannelText,
                "Start a business conversation"
            );
        }

        if (elements.whatsappAction) {
            elements.whatsappAction.hidden = false;

            elements.whatsappAction.addEventListener(
                "click",
                () => {
                    if (!validateForm()) {
                        return;
                    }

                    const message =
                        buildWhatsAppMessage();

                    const url =
                        `https://wa.me/${number}?text=${encodeURIComponent(message)}`;

                    window.open(
                        url,
                        "_blank",
                        "noopener,noreferrer"
                    );
                }
            );
        }
    }


    /* =====================================================
       15. FAQ ACCORDION
       ===================================================== */

    function initializeFAQs() {
        if (!state.config.features.interactiveFAQs) {
            return;
        }

        elements.faqItems.forEach(item => {
            item.addEventListener("toggle", () => {
                if (!item.open) {
                    return;
                }

                elements.faqItems.forEach(other => {
                    if (
                        other !== item
                        && other.open
                    ) {
                        other.open = false;
                    }
                });
            });
        });
    }


    /* =====================================================
       16. VERIFIED OFFICE LOCATION
       ===================================================== */

    function initializeOfficeMap() {
        if (!state.config.features.officeMap) {
            return;
        }

        const mapURL = safeHTTPSURL(
            state.config.business.address.mapUrl
        );

        if (!mapURL) {
            return;
        }

        const permittedHosts = [
            "www.google.com",
            "maps.google.com",
            "maps.app.goo.gl",
            "www.openstreetmap.org"
        ];

        if (!permittedHosts.includes(mapURL.hostname)) {
            return;
        }

        if (elements.mapLink) {
            elements.mapLink.href = mapURL.href;
            elements.mapLink.hidden = false;
        }

        /*
         * Only a verified directions link is enabled.
         * Embedded maps can be introduced separately
         * after reviewing privacy and provider settings.
         */
    }


    /* =====================================================
       17. BUSINESS HOURS INDICATOR
       ===================================================== */

    function getBusinessLocalTime(timezone) {
        const formatter = new Intl.DateTimeFormat(
            "en-GB",
            {
                timeZone: timezone,
                weekday: "long",
                hour: "2-digit",
                minute: "2-digit",
                hourCycle: "h23"
            }
        );

        const parts =
            formatter.formatToParts(new Date());

        const values = {};

        parts.forEach(part => {
            values[part.type] = part.value;
        });

        return {
            day: values.weekday.toLowerCase(),

            minutes:
                Number(values.hour) * 60
                + Number(values.minute)
        };
    }

    function parseBusinessTime(value) {
        const match =
            /^([01]\d|2[0-3]):([0-5]\d)$/.exec(
                String(value || "")
            );

        if (!match) {
            return null;
        }

        return Number(match[1]) * 60
            + Number(match[2]);
    }

    function updateBusinessHours() {
        const settings =
            state.config.business.businessHours;

        if (
            !settings.enabled
            || !Array.isArray(settings.schedule)
            || !settings.schedule.length
            || !elements.hoursPanel
        ) {
            return;
        }

        try {
            const local = getBusinessLocalTime(
                settings.timezone || "Africa/Nairobi"
            );

            const today = settings.schedule.filter(
                entry =>
                    String(entry.day).toLowerCase()
                    === local.day
            );

            const open = today.some(entry => {
                if (entry.closed === true) {
                    return false;
                }

                const opening =
                    parseBusinessTime(entry.open);

                const closing =
                    parseBusinessTime(entry.close);

                return opening !== null
                    && closing !== null
                    && closing > opening
                    && local.minutes >= opening
                    && local.minutes < closing;
            });

            elements.hoursPanel.hidden = false;

            elements.hoursIndicator?.classList.toggle(
                "is-open",
                open
            );

            elements.hoursIndicator?.classList.toggle(
                "is-closed",
                !open
            );

            setText(
                elements.hoursText,
                open
                    ? "Within scheduled office hours"
                    : "Outside scheduled office hours"
            );

        } catch (error) {
            elements.hoursPanel.hidden = true;

            console.warn(
                "Bidii Tea Contact: business hours unavailable.",
                error.message
            );
        }
    }

    function initializeBusinessHours() {
        if (
            !state.config.features.businessHoursIndicator
            || !state.config.business.businessHours.enabled
        ) {
            return;
        }

        updateBusinessHours();

        state.hoursInterval = setInterval(
            updateBusinessHours,
            60000
        );
    }


    /* =====================================================
       18. FORM SUBMISSION CONFIGURATION
       ===================================================== */

    function configureForm() {
        if (!elements.form) {
            return;
        }

        const settings = state.config.form;

        elements.form.action = new URL("api/contact.php", projectRoot).href;
        elements.form.method = "POST";

        if (elements.consent) {
            elements.consent.required =
                settings.requireConsent !== false;
        }

        const nameField = $("#contact-name");

        const companyField = $("#contact-company");

        if (nameField) {
            nameField.maxLength =
                Number(settings.maximumNameLength)
                || 120;
        }

        if (companyField) {
            companyField.maxLength =
                Number(settings.maximumCompanyLength)
                || 150;
        }
    }


    /* =====================================================
       19. FORM SUBMISSION HANDLING
       ===================================================== */

    function setSubmitting(submitting) {
        state.submitting = submitting;

        if (elements.submitButton) {
            elements.submitButton.disabled = submitting;

            elements.submitButton.classList.toggle(
                "is-loading",
                submitting
            );
        }

        if (elements.form) {
            elements.form.setAttribute(
                "aria-busy",
                String(submitting)
            );
        }

        if (submitting) {
            setText(
                elements.submitLabel,
                "Processing enquiry..."
            );

        } else {
            const category =
                getCategory(state.activeCategory);

            setText(
                elements.submitLabel,
                category?.submitLabel || "Send Enquiry"
            );
        }
    }

    function initializeSubmission() {
        if (!elements.form) return;
        elements.form.noValidate = true;
        elements.form.addEventListener("submit", async event => {
            event.preventDefault();
            if (state.submitting || !validateForm()) return;
            const endpoint = new URL("api/contact.php", projectRoot);
            if (endpoint.protocol !== "https:" || endpoint.origin !== location.origin ||
                !["bidiitea.com", "www.bidiitea.com"].includes(endpoint.hostname)) {
                setFormStatus("Email submission is available on the hosted website only. No enquiry has been sent.", "info");
                return;
            }
            const data = new FormData(elements.form);
            data.set("enquiry_type", getCategory(state.activeCategory).label);
            data.set("consent", elements.consent?.checked ? "yes" : "no");
            data.delete("tea_grades");
            data.delete("tea_grades[]");
            data.delete("tea_grade");
            data.delete("selected_tea_grades");
            for (const option of selectedGrades()) {
                const grade = getGrade(option.value);
                data.append("tea_grades[]", grade ? `${grade.label} — ${grade.fullName}` : option.value);
            }
            const aliases = {purchase_frequency: "frequency", gift_branding: "branding", engineering_interest: "engineering_type", general_subject: "subject"};
            for (const [source, target] of Object.entries(aliases)) {
                if (data.has(source)) data.set(target, data.get(source));
            }
            const extras = {sample_purpose: "Sample purpose", engineering_business_activity: "Business activity", target_market: "Target market"};
            const extraLines = Object.entries(extras).filter(([key]) => data.get(key)).map(([key,label]) => `${label}: ${data.get(key)}`);
            if (extraLines.length) data.set("proposal", extraLines.join("\n"));
            for (const key of ["_subject", "_captcha", "_template", "_next", "_autoresponse"]) data.delete(key);
            setSubmitting(true);
            setFormStatus("Sending your enquiry…", "info");
            const controls = Array.from(elements.form.elements).filter(el => !el.disabled && el !== elements.submitButton);
            controls.forEach(el => el.disabled = true);
            let succeeded = false;
            try {
                const response = await fetch(endpoint, {method: "POST", body: data, credentials: "same-origin", redirect: "error", headers: {Accept: "application/json"}});
                const result = await response.json();
                if (response.ok && result.success === true && result.status === "success") {
                    succeeded = true;
                    setFormStatus(`${result.message}${result.reference ? ` Reference: ${result.reference}` : ""}`, "success");
                } else {
                    setFormStatus(typeof result.message === "string" ? result.message : "Unable to submit your enquiry. Please contact us directly.", "error");
                }
            } catch {
                setFormStatus("We could not confirm delivery. Please contact us directly before retrying to avoid duplicate enquiries.", "error");
            } finally {
                controls.forEach(el => el.disabled = false);
                setSubmitting(false);
                if (succeeded) {
                    elements.form.reset();
                    const category = getCategory(state.activeCategory);
                    if (elements.categoryInput) elements.categoryInput.value = category.label;
                    if (elements.subjectInput) elements.subjectInput.value = category.emailSubject;
                    updateCharacterCounter();
                    clearGradeError();
                    if (elements.selectionNotice) elements.selectionNotice.hidden = true;
                }
            }
        });
    }


    /* =====================================================
       20. MOBILE NAVIGATION
       ===================================================== */

    function initializeNavigation() {
        const toggle = elements.menuToggle;

        const navigation = elements.navigation;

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
                open ? "Close menu" : "Open menu"
            );
        }

        toggle.addEventListener("click", () => {
            setMenu(
                toggle.getAttribute("aria-expanded")
                !== "true"
            );
        });

        $$("a", navigation).forEach(link => {
            link.addEventListener("click", () => {
                setMenu(false);
            });
        });

        document.addEventListener("keydown", event => {
            if (
                event.key === "Escape"
                && toggle.getAttribute("aria-expanded")
                    === "true"
            ) {
                setMenu(false);
                toggle.focus();
            }
        });

        document.addEventListener("click", event => {
            if (
                !navigation.contains(event.target)
                && !toggle.contains(event.target)
            ) {
                setMenu(false);
            }
        });

        window.matchMedia(
            "(min-width: 851px)"
        ).addEventListener("change", event => {
            if (event.matches) {
                setMenu(false);
            }
        });
    }


    /* =====================================================
       21. BACK TO TOP
       ===================================================== */

    function updateBackToTop() {
        if (controller.signal.aborted) return;
        if (elements.backTop) {
            elements.backTop.hidden =
                window.scrollY < 500;
        }

        state.scrollScheduled = false;
    }

    function initializeBackToTop() {
        if (!elements.backTop) {
            return;
        }

        window.addEventListener(
            "scroll",
            () => {
                if (state.scrollScheduled) {
                    return;
                }

                state.scrollScheduled = true;

                requestAnimationFrame(
                    updateBackToTop
                );
            },
            { passive: true, signal: controller.signal }
        );

        elements.backTop.addEventListener(
            "click",
            () => {
                window.scrollTo({
                    top: 0,

                    behavior: reducedMotion.matches
                        ? "auto"
                        : "smooth"
                });
            }
        );

        updateBackToTop();
    }


    /* =====================================================
       22. APPLICATION INITIALIZATION
       ===================================================== */

    async function initialize() {
        if (
            state.initialized
            || !document.body.classList.contains(
                "contact-page"
            )
        ) {
            return;
        }

        state.initialized = true;

        collectElements();

        state.config = await loadConfiguration();
        if (controller.signal.aborted) return;

        renderBusinessInformation();

        configureForm();

        initializeCategories();

        initializeGradeSelection();

        initializeURLPreselection();

        initializeCharacterCounter();

        initializeValidation();

        initializeCopyButtons();

        initializeWhatsApp();

        initializeFAQs();

        initializeOfficeMap();

        initializeBusinessHours();

        initializeSubmission();

        // Shared navigation owns the header.

        initializeBackToTop();

        console.info(
            "Bidii Tea Contact: interactive engine initialized."
        );

        

        document.dispatchEvent(
            new CustomEvent("bidii:contact-ready", {
                detail: {
                    category: state.activeCategory,
                    deliveryVerified:
                        state.config.form.deliveryVerified
                }
            })
        );
    }

    initialize();
    return () => { controller.abort(); clearTimeout(state.copyTimeout); clearInterval(state.hoursInterval); };
    }

})();

/* =========================================================
   END OF BIDII TEA CONTACT ENGINE
   ========================================================= */
