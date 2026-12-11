(() => {
  const GOOGLE_SCRIPT_URL =
    "https://script.google.com/macros/s/AKfycbxPpEHNHYnva1v3Q9_RtK6bbgz9FocgO6G2BIz2qRzwB0_AevWbXE1nvGQo4cGk9ub1/exec";

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function svgIcon(symbolId, extraCls = "") {
    return `<svg class="fa-svg ${extraCls}" width="16" height="16" aria-hidden="true" focusable="false"><use href="#${symbolId}"></use></svg>`;
  }

  function initHeaderAndMobileNav() {
    const mobileToggle = document.getElementById("mobile-nav-toggle");
    const mobileMenu = document.getElementById("mobile-menu");
    const header = document.querySelector(".site-header");

    if (mobileToggle && mobileMenu) {
      const closeMenu = () => {
        mobileMenu.classList.remove("open");
        mobileToggle.setAttribute("aria-expanded", "false");
        const useEl = mobileToggle.querySelector("use");
        if (useEl) useEl.setAttribute("href", "#ic-solid-bars");
      };

      mobileToggle.addEventListener("click", (e) => {
        e.stopPropagation();
        const isOpen = mobileMenu.classList.toggle("open");
        mobileToggle.setAttribute("aria-expanded", String(isOpen));
        const useEl = mobileToggle.querySelector("use");
        if (useEl) {
          useEl.setAttribute("href", isOpen ? "#ic-solid-xmark" : "#ic-solid-bars");
        }
      });

      mobileMenu.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", closeMenu);
      });

      document.addEventListener("click", (e) => {
        if (
          mobileMenu.classList.contains("open") &&
          !mobileMenu.contains(e.target) &&
          !mobileToggle.contains(e.target)
        ) {
          closeMenu();
        }
      });
    }

    if (header) {
      let ticking = false;
      const onScroll = () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
          header.classList.toggle("scrolled", window.scrollY > 20);
          ticking = false;
        });
      };
      window.addEventListener("scroll", onScroll, { passive: true });
      onScroll();
    }
  }

  function initScrollSpy() {
    const sections = document.querySelectorAll(".scrollspy");
    const navLinks = Array.from(
      document.querySelectorAll('#nav-links-all a[href^="#"]')
    );
    if (!sections.length || !navLinks.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const id = `#${entry.target.id}`;
            navLinks.forEach((link) => {
              link.classList.toggle("active", link.getAttribute("href") === id);
            });
          }
        }
      },
      { threshold: [0.25, 0.5], rootMargin: "-15% 0px -30% 0px" }
    );
    sections.forEach((sec) => observer.observe(sec));
  }

  function initMetricCounters() {
    const strip = document.querySelector(".hero-metrics-strip");
    if (!strip) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let ran = false;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && !ran) {
            ran = true;
            strip.querySelectorAll(".hero-metric-num[data-count]").forEach((el) => {
              const target = parseInt(el.dataset.count, 10);
              const suffix = el.dataset.suffix || "";
              if (Number.isNaN(target)) return;
              const start = performance.now();
              const duration = 1200;
              const tick = (now) => {
                const p = Math.min((now - start) / duration, 1);
                const eased = 1 - Math.pow(1 - p, 3);
                el.textContent = `${Math.floor(eased * target)}${suffix}`;
                if (p < 1) requestAnimationFrame(tick);
                else el.textContent = `${target}${suffix}`;
              };
              requestAnimationFrame(tick);
            });
            observer.disconnect();
          }
        }
      },
      { threshold: 0.2 }
    );
    observer.observe(strip);
  }

  function initProjects() {
    const container = document.getElementById("projects-container");
    const tabs = document.querySelectorAll(".filter-tab[data-filter]");
    const modal = document.getElementById("project-modal");
    if (!container || !tabs.length) return;

    let catalogCache = null;
    const projectsMap = new Map();

    const loadCatalog = async () => {
      if (catalogCache) return catalogCache;
      const res = await fetch("/assets/projects-catalog.json");
      if (!res.ok) return [];
      catalogCache = await res.json();
      catalogCache.forEach((p) => projectsMap.set(p.slug, p));
      return catalogCache;
    };

    const renderDynamicCard = (p) => {
      const card = document.createElement("article");
      card.className = "project-card";
      card.dataset.category = p.category;
      const hasPlay = p.playStore && p.playStore !== "N/A";
      const hasWeb = p.webLink && p.webLink !== "N/A";
      const hasGH = p.github && p.github !== "N/A";
      const btns = [
        hasPlay ? `<a href="${escapeHtml(p.playStore)}" target="_blank" rel="noopener noreferrer" class="overlay-btn btn-play" aria-label="Play Store: ${escapeHtml(p.title)}">${svgIcon("ic-brands-google-play")} Play Store</a>` : "",
        hasWeb ? `<a href="${escapeHtml(p.webLink)}" target="_blank" rel="noopener noreferrer" class="overlay-btn btn-web" aria-label="Visit Site: ${escapeHtml(p.title)}">${svgIcon("ic-solid-globe")} Visit Site</a>` : "",
        hasGH ? `<a href="${escapeHtml(p.github)}" target="_blank" rel="noopener noreferrer" class="overlay-btn btn-gh" aria-label="GitHub: ${escapeHtml(p.title)}">${svgIcon("ic-brands-github")} GitHub</a>` : "",
      ].filter(Boolean).join("");
      const srcsetAttr = p.src160
        ? `srcset="/${escapeHtml(p.src160)} 160w, /${escapeHtml(p.optImg)} 280w" sizes="160px"`
        : "";
      card.innerHTML = `
        <div class="project-image">
          <img class="project-img" loading="lazy" decoding="async" src="/${escapeHtml(p.optImg)}" ${srcsetAttr} alt="${escapeHtml(p.title)}" width="${p.width || 160}" height="${p.height || 160}" />
          ${btns ? `<div class="project-overlay">${btns}</div>` : ""}
        </div>
        <div class="project-content">
          <div class="project-badge ${escapeHtml(p.badgeCls)}">${svgIcon(p.badgeIcon)} ${escapeHtml(p.badgeLabel)}</div>
          <div class="project-header"><h3><a href="${escapeHtml(p.url)}">${escapeHtml(p.title)}</a></h3></div>
          ${p.result ? `<p class="project-result">${svgIcon("ic-solid-chart-line")} ${escapeHtml(p.result)}</p>` : ""}
          <p class="project-desc">${escapeHtml(p.desc)}</p>
          <div class="project-actions-row">
            <button type="button" class="details-btn" data-slug="${escapeHtml(p.slug)}">${svgIcon("ic-solid-circle-info")} Quick View</button>
            <a href="${escapeHtml(p.url)}" class="details-page-link" aria-label="Open ${escapeHtml(p.title)} case study">Case Study</a>
          </div>
        </div>
      `;
      return card;
    };

    const applyFilter = async (filter) => {
      tabs.forEach((t) => {
        const active = t.dataset.filter === filter;
        t.classList.toggle("active", active);
        t.setAttribute("aria-pressed", String(active));
      });

      const existing = Array.from(container.querySelectorAll(".project-card"));
      const hasCategoryRendered =
        filter === "all"
          ? existing.length >= 30
          : existing.some((c) => c.dataset.category === filter);

      if (!hasCategoryRendered) {
        const allProjects = await loadCatalog();
        const existingSlugs = new Set(
          Array.from(container.querySelectorAll(".details-btn[data-slug]")).map(
            (b) => b.dataset.slug
          )
        );
        for (const p of allProjects) {
          if (!existingSlugs.has(p.slug)) {
            container.appendChild(renderDynamicCard(p));
          }
        }
      }

      container.querySelectorAll(".project-card").forEach((card) => {
        const show = filter === "all" || card.dataset.category === filter;
        card.classList.toggle("is-hidden", !show);
      });
    };

    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        applyFilter(tab.dataset.filter);
      });
    });

    const tabsRow = document.querySelector(".project-filter-tabs");
    if (tabsRow) {
      let touchStartX = 0;
      tabsRow.addEventListener(
        "touchstart",
        (e) => {
          touchStartX = e.touches[0].clientX;
        },
        { passive: true }
      );
      tabsRow.addEventListener(
        "touchend",
        (e) => {
          const delta = e.changedTouches[0].clientX - touchStartX;
          if (Math.abs(delta) < 60) return;
          const arr = Array.from(tabs);
          const idx = arr.findIndex((t) => t.classList.contains("active"));
          const nextIdx =
            delta < 0 ? Math.min(idx + 1, arr.length - 1) : Math.max(idx - 1, 0);
          if (nextIdx !== idx && arr[nextIdx]) arr[nextIdx].click();
        },
        { passive: true }
      );
    }

    if (!modal) return;
    const modalContent = modal.querySelector(".project-modal-content");
    let lastFocused = null;

    const closeModal = () => {
      modal.classList.remove("active");
      modal.setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";
      if (lastFocused && typeof lastFocused.focus === "function") {
        lastFocused.focus();
      }
    };

    const openModal = async (slug, trigger) => {
      if (!projectsMap.has(slug)) {
        await loadCatalog();
      }
      const p = projectsMap.get(slug);
      if (!p || !modalContent) return;
      lastFocused = trigger || null;

      const hasPlay = p.playStore && p.playStore !== "N/A";
      const hasWeb = p.webLink && p.webLink !== "N/A";
      const hasGH = p.github && p.github !== "N/A";

      const techHtml = (p.techItems || [])
        .map(
          (t) => `
          <div class="modal-tech-pill">
            <img src="/${escapeHtml(t.src)}" alt="${escapeHtml(t.label)}" width="16" height="16" loading="lazy">
            <span>${escapeHtml(t.label)}</span>
          </div>`
        )
        .join("");

      modalContent.innerHTML = `
        <button type="button" class="modal-close" id="modal-close-btn" aria-label="Close project details">
          ${svgIcon("ic-solid-xmark")}
        </button>
        <div class="modal-header-hero">
          <div class="modal-icon-box">
            <img src="/${escapeHtml(p.optImg)}" alt="${escapeHtml(p.title)}" class="modal-app-icon" width="60" height="60">
          </div>
          <div class="modal-title-meta">
            <div class="modal-tag-row">
              <span class="project-badge ${escapeHtml(p.badgeCls)}">${escapeHtml(p.badgeLabel)}</span>
              ${p.result ? `<span class="modal-result-tag">${escapeHtml(p.result)}</span>` : ""}
            </div>
            <h2 class="modal-title" id="modal-dialog-title">${escapeHtml(p.title)}</h2>
          </div>
        </div>
        <div class="modal-action-bar">
          ${hasPlay ? `<a href="${escapeHtml(p.playStore)}" target="_blank" rel="noopener noreferrer" class="modal-btn btn-playstore">${svgIcon("ic-brands-google-play")} Get on Google Play</a>` : ""}
          ${hasWeb ? `<a href="${escapeHtml(p.webLink)}" target="_blank" rel="noopener noreferrer" class="modal-btn btn-weblink">${svgIcon("ic-solid-arrow-up-right-from-square")} Visit Website</a>` : ""}
          ${hasGH ? `<a href="${escapeHtml(p.github)}" target="_blank" rel="noopener noreferrer" class="modal-btn btn-github">${svgIcon("ic-brands-github")} View Source</a>` : ""}
          <a href="${escapeHtml(p.url)}" class="modal-btn" style="background:#f4f0ea;color:#1c1917;">Full Case Study &rarr;</a>
        </div>
        <div class="modal-section">
          <h3 class="modal-section-title">${svgIcon("ic-solid-align-left")} About the Project</h3>
          <p class="modal-desc">${escapeHtml(p.desc)}</p>
        </div>
        ${
          techHtml
            ? `<div class="modal-section">
                 <h3 class="modal-section-title">${svgIcon("ic-solid-layer-group")} Technologies &amp; Architecture</h3>
                 <div class="modal-tech-pills-wrap">${techHtml}</div>
               </div>`
            : ""
        }
      `;

      modal.classList.add("active");
      modal.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
      const closeBtn = document.getElementById("modal-close-btn");
      if (closeBtn) {
        closeBtn.addEventListener("click", closeModal);
        closeBtn.focus();
      }
    };

    container.addEventListener("click", (e) => {
      const btn = e.target.closest(".details-btn[data-slug]");
      if (!btn) return;
      e.preventDefault();
      openModal(btn.dataset.slug, btn);
    });

    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeModal();
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && modal.classList.contains("active")) {
        closeModal();
      }
    });
  }

  function initServicesTabs() {
    const tabs = document.querySelectorAll(".service-tab[data-category]");
    const grids = document.querySelectorAll(".services-category[data-category]");
    if (!tabs.length || !grids.length) return;

    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        const cat = tab.dataset.category;
        tabs.forEach((t) => {
          const active = t.dataset.category === cat;
          t.classList.toggle("active", active);
          t.setAttribute("aria-selected", String(active));
        });
        grids.forEach((g) => {
          g.classList.toggle("active", g.dataset.category === cat);
        });
      });
    });
  }

  function initTestimonialsCarousel() {
    const carousel = document.querySelector(".testimonials-carousel");
    const track = document.querySelector(".testimonials-track");
    const dotsWrap = document.getElementById("carousel-dots");
    const prevBtn = document.getElementById("carousel-prev");
    const nextBtn = document.getElementById("carousel-next");
    if (!carousel || !track || !track.children.length) return;

    const total = track.children.length;
    const mqMobile = window.matchMedia("(max-width: 680px)");
    const mqTablet = window.matchMedia("(max-width: 990px)");

    let currentSlide = 0;
    let autoplayTimer = null;

    const getVisible = () => (mqMobile.matches ? 1 : mqTablet.matches ? 2 : 3);
    const getMaxSlide = () => Math.max(0, total - getVisible());

    const syncView = () => {
      const max = getMaxSlide();
      currentSlide = Math.max(0, Math.min(currentSlide, max));
      carousel.style.setProperty("--slide", String(currentSlide));
      carousel.style.setProperty("--drag-x", "0px");

      if (dotsWrap) {
        Array.from(dotsWrap.children).forEach((dot, idx) => {
          dot.hidden = idx > max;
          dot.classList.toggle("active", idx === currentSlide);
          dot.setAttribute("aria-current", idx === currentSlide ? "true" : "false");
        });
      }
    };

    const goTo = (idx) => {
      const max = getMaxSlide();
      if (idx > max) currentSlide = 0;
      else if (idx < 0) currentSlide = max;
      else currentSlide = idx;
      syncView();
    };

    const startAutoplay = () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      clearInterval(autoplayTimer);
      autoplayTimer = setInterval(() => goTo(currentSlide + 1), 4800);
    };

    if (prevBtn) {
      prevBtn.addEventListener("click", () => {
        goTo(currentSlide - 1);
        startAutoplay();
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        goTo(currentSlide + 1);
        startAutoplay();
      });
    }

    if (dotsWrap) {
      Array.from(dotsWrap.children).forEach((dot, idx) => {
        dot.addEventListener("click", () => {
          goTo(idx);
          startAutoplay();
        });
      });
    }

    let isDragging = false;
    let startX = 0;
    let deltaX = 0;

    const posX = (e) => (e.type.includes("mouse") ? e.pageX : e.touches[0].clientX);

    const onStart = (e) => {
      isDragging = true;
      startX = posX(e);
      deltaX = 0;
      track.classList.add("dragging");
      clearInterval(autoplayTimer);
    };

    const onMove = (e) => {
      if (!isDragging) return;
      deltaX = posX(e) - startX;
      carousel.style.setProperty("--drag-x", `${deltaX}px`);
    };

    const onEnd = () => {
      if (!isDragging) return;
      isDragging = false;
      track.classList.remove("dragging");
      if (deltaX < -40) goTo(currentSlide + 1);
      else if (deltaX > 40) goTo(currentSlide - 1);
      else goTo(currentSlide);
      deltaX = 0;
      startAutoplay();
    };

    track.addEventListener("touchstart", onStart, { passive: true });
    track.addEventListener("touchmove", onMove, { passive: true });
    track.addEventListener("touchend", onEnd);
    track.addEventListener("mousedown", onStart);
    track.addEventListener("mousemove", onMove);
    track.addEventListener("mouseup", onEnd);
    track.addEventListener("mouseleave", () => {
      if (isDragging) onEnd();
    });

    carousel.addEventListener("mouseenter", () => clearInterval(autoplayTimer));
    carousel.addEventListener("mouseleave", startAutoplay);

    mqMobile.addEventListener("change", syncView);
    mqTablet.addEventListener("change", syncView);

    syncView();
    startAutoplay();
  }

  function initCertificatesToggle() {
    const toggleBtn = document.getElementById("toggle-certs-btn");
    const collapsible = document.getElementById("certs-collapsible");
    if (!toggleBtn || !collapsible) return;

    toggleBtn.addEventListener("click", () => {
      const expanded = collapsible.classList.toggle("expanded");
      toggleBtn.classList.toggle("active", expanded);
      toggleBtn.setAttribute("aria-expanded", String(expanded));
      const label = toggleBtn.querySelector("span");
      if (label) {
        label.textContent = expanded
          ? "Hide Certifications"
          : "View Certifications & Achievements";
      }
    });
  }

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  function isValidPhoneOrUrl(val) {
    if (!val) return true;
    if (/^https?:\/\//i.test(val) || val.toLowerCase().includes("linkedin.com")) {
      return true;
    }
    const digits = val.replace(/[\s+\-()]/g, "");
    return /^\d{7,15}$/.test(digits);
  }

  function initContactForm() {
    const form = document.forms["contact"];
    if (!form) return;

    const statusEl = document.getElementById("msg-sent");
    const showStatus = (msg, type) => {
      if (!statusEl) return;
      statusEl.textContent = msg;
      statusEl.className = type;
      setTimeout(() => {
        statusEl.textContent = "";
        statusEl.className = "";
      }, 4500);
    };

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = document.getElementById("name-id")?.value.trim() || "";
      const email = document.getElementById("email-id")?.value.trim() || "";
      const subject = document.getElementById("subject-id")?.value.trim() || "";
      const message = document.getElementById("msg-id")?.value.trim() || "";
      const submitBtn = form.querySelector('button[type="submit"]');

      if (!name || !email || !subject || !message) {
        showStatus("Please fill in all the fields.", "error");
        return;
      }
      if (!isValidEmail(email)) {
        showStatus("Please enter a valid email address.", "error");
        return;
      }

      const fd = new FormData(form);
      fd.append("ToEmail", "ramanand.in7@gmail.com");
      fd.append("Source", `Portfolio Website (${window.location.pathname})`);

      const prevHtml = submitBtn ? submitBtn.innerHTML : "";
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Sending...";
      }

      try {
        await fetch(GOOGLE_SCRIPT_URL, { method: "POST", body: fd });
        form.reset();
        showStatus("Message sent! I'll get back to you soon.", "success");
      } catch {
        showStatus(
          "Unable to send right now. Please email ramanand.in7@gmail.com or connect on LinkedIn.",
          "error"
        );
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = prevHtml;
        }
      }
    });
  }

  function showToast(msg, type = "success") {
    const toast = document.getElementById("toast-message");
    const toastText = document.getElementById("toast-text");
    if (!toast || !toastText) return;
    toastText.textContent = msg;
    toast.classList.toggle("error", type === "error");
    toast.classList.add("show");
    setTimeout(() => toast.classList.remove("show"), 5000);
  }

  function initServiceInquiryForm() {
    const form = document.getElementById("service-inquiry-form");
    if (!form) return;

    const serviceTitle = form.dataset.serviceTitle || document.getElementById("service-title")?.textContent || "Service Inquiry";
    const serviceCategory = form.dataset.serviceCategory || "Software";

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = document.getElementById("inquiry-name")?.value.trim() || "";
      const email = document.getElementById("inquiry-email")?.value.trim() || "";
      const phone = document.getElementById("inquiry-phone")?.value.trim() || "";
      const msg = document.getElementById("inquiry-message")?.value.trim() || "";
      const btn = form.querySelector(".submit-button");
      const btnLabel = document.getElementById("submit-button-text");

      if (!name || !email || !msg) {
        showToast("Please fill all required fields!", "error");
        return;
      }
      if (!isValidEmail(email)) {
        showToast("Please enter a valid email address!", "error");
        return;
      }
      if (phone && !isValidPhoneOrUrl(phone)) {
        showToast("Please enter a valid phone number or LinkedIn URL!", "error");
        return;
      }

      const prevText = btnLabel ? btnLabel.textContent : "Send Inquiry";
      if (btn) btn.disabled = true;
      if (btnLabel) btnLabel.textContent = "Sending...";

      const fd = new FormData();
      fd.append("Name", name);
      fd.append("Email", email);
      fd.append("Phone", phone || "Not provided");
      fd.append("Subject", `Service Inquiry: ${serviceTitle}`);
      fd.append("Message", `Service: ${serviceTitle} (${serviceCategory})\n\n${msg}`);
      fd.append("ToEmail", "ramanand.in7@gmail.com");
      fd.append("Source", `Portfolio - ${serviceCategory}: ${serviceTitle}`);

      try {
        const res = await fetch(GOOGLE_SCRIPT_URL, { method: "POST", body: fd });
        const result = await res.json();
        if (result.result === "success") {
          showToast("Your inquiry has been sent! I'll respond within 24 hours.", "success");
          form.reset();
        } else {
          throw new Error(result.error || "Request failed");
        }
      } catch {
        showToast(
          "Failed to send inquiry. Please email ramanand.in7@gmail.com or connect on LinkedIn.",
          "error"
        );
      } finally {
        if (btn) btn.disabled = false;
        if (btnLabel) btnLabel.textContent = prevText;
      }
    });
  }

  function initLegacyServiceDetailFallback() {
    if (!window.location.pathname.endsWith("service-detail.html")) return;
    const params = new URLSearchParams(window.location.search);
    const serviceParam = params.get("service");
    const dataEl = document.getElementById("services-catalog-data");
    if (!dataEl) return;
    let services = [];
    try {
      services = JSON.parse(dataEl.textContent || "[]");
    } catch {
      return;
    }

    const LEGACY_SERVICE_MAP = {
      "business website development": "/services/full-stack-web-engineering/",
      "portfolio website": "/services/full-stack-web-engineering/",
      "web development": "/services/full-stack-web-engineering/",
      "android app development": "/services/mobile-app-development/",
      "app development": "/services/mobile-app-development/",
      "flutter app development": "/services/mobile-app-development/",
      "ai chatbot": "/services/ai-agents-custom-chatbots/",
      "python automation": "/services/data-analysis-python-automation/",
    };

    const key = serviceParam ? serviceParam.trim().toLowerCase() : "";
    const match = key
      ? services.find((s) => s.title.toLowerCase() === key)
      : null;

    if (match) {
      window.location.replace(match.url);
    } else if (key && LEGACY_SERVICE_MAP[key]) {
      window.location.replace(LEGACY_SERVICE_MAP[key]);
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    initLegacyServiceDetailFallback();
    initHeaderAndMobileNav();
    initScrollSpy();
    initMetricCounters();
    initProjects();
    initServicesTabs();
    initTestimonialsCarousel();
    initCertificatesToggle();
    initContactForm();
    initServiceInquiryForm();
  });
})();
