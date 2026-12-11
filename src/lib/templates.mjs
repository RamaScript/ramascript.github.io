import fs from "node:fs";
import path from "node:path";
import { SITE } from "../data/profile.mjs";
import { PROJECTS, PROJECT_BADGES } from "../data/projects.mjs";
import { SKILLS_CATEGORIES } from "../data/skills.mjs";
import { SERVICES_BY_CATEGORY, ALL_SERVICES } from "../data/services.mjs";
import { TESTIMONIALS } from "../data/testimonials.mjs";
import { CERTIFICATES, CERT_CATEGORY_ICONS } from "../data/certificates.mjs";
import { FAQ_ITEMS } from "../data/faq.mjs";
import { BLOG_POSTS } from "../data/blog.mjs";
import { IconCollector, getSymbolData, resolveIconKey } from "./icons.mjs";
import {
  buildHomeSchema,
  buildAboutSchema,
  buildProjectsIndexSchema,
  buildProjectDetailSchema,
  buildServicesIndexSchema,
  buildServiceDetailSchema,
  buildBlogIndexSchema,
  buildBlogPostSchema,
  buildContactSchema,
  buildHireSchema,
  wordCountOfPost,
} from "./schema.mjs";

const IMAGE_META_PATH = path.join(process.cwd(), "src/generated/image-meta.json");
const IMAGE_META = JSON.parse(fs.readFileSync(IMAGE_META_PATH, "utf8"));

function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const META_WEAK_END_WORDS = new Set([
  "a", "an", "and", "are", "as", "at", "be", "built", "by", "can", "designed",
  "for", "from", "in", "into", "is", "it", "its", "of", "on", "or", "our",
  "powered", "that", "the", "their", "this", "to", "using", "via", "was",
  "were", "which", "who", "with", "your",
]);

function fitMetaTitle(raw, maxLen = 64) {
  const s = String(raw ?? "").replace(/\s+/g, " ").trim();
  if (!s || s.length <= maxLen) return s;
  for (const sep of [" | ", " — "]) {
    const idx = s.lastIndexOf(sep);
    if (idx > 0) {
      const suffix = s.slice(idx);
      const headBudget = maxLen - suffix.length;
      if (headBudget >= 20) {
        const cut = s.slice(0, headBudget + 1);
        const sp = cut.lastIndexOf(" ");
        const trimmedHead = (sp > 14 ? cut.slice(0, sp) : cut.slice(0, headBudget))
          .replace(/[,;:\-—–&\s]+$/g, "")
          .trim();
        return `${trimmedHead}${suffix}`;
      }
    }
  }
  const sp = s.lastIndexOf(" ", maxLen);
  return (sp > 15 ? s.slice(0, sp) : s.slice(0, maxLen))
    .replace(/[,;:\-—–&\s]+$/g, "")
    .trim();
}

function fitMetaDescription(raw, minLen = 120, maxLen = 158) {
  let s = String(raw ?? "").replace(/\s+/g, " ").trim();
  if (!s) return "";
  if (s.length < minLen) {
    s = `${s.replace(/[.!?]+$/, "")}. Built by Ramanand Kumar (RamaScript).`;
    if (s.length < minLen) {
      s = `${s.replace(/[.!?]+$/, "")}. AI, Flutter & web portfolio.`;
    }
  }
  if (s.length <= maxLen) return s;

  const candidates = [];
  for (const sep of [
    /\.\s+/g,
    /\s+[—–]\s+/g,
    /,\s+(?:and\s+(?:a|an|the|supports?)|with\s+(?:a|an|stunning|a\s+clean|a\s+sleek|child)|designed\s+to|built\s+to|plus\s+)/gi,
    /,\s+/g,
  ]) {
    let m;
    while ((m = sep.exec(s)) !== null) {
      const part = s.slice(0, m.index).replace(/[,;:\-—–\s]+$/g, "").trim();
      if (part.length >= minLen - 30 && part.length <= maxLen - 1) {
        candidates.push(/[.!?]$/.test(part) ? part : `${part}.`);
      }
    }
  }
  const exact = candidates
    .filter((c) => c.length >= minLen && c.length <= maxLen)
    .sort((a, b) => b.length - a.length);
  if (exact.length) return exact[0];

  const attributed = candidates
    .map((c) => {
      const wShort = `${c} Built by Ramanand Kumar.`;
      if (wShort.length >= minLen && wShort.length <= maxLen) return wShort;
      const wBrand = `${c} Built by Ramanand Kumar (RamaScript).`;
      if (wBrand.length >= minLen && wBrand.length <= maxLen) return wBrand;
      return null;
    })
    .filter(Boolean)
    .sort((a, b) => b.length - a.length);
  if (attributed.length) return attributed[0];

  for (let i = Math.min(maxLen - 1, s.length - 1); i >= minLen - 1; i--) {
    if (s[i] === " " || i === s.length - 1) {
      let cut = s.slice(0, i).replace(/[,;:\-—–]+$/g, "").trim();
      if (!cut) continue;
      const lastWord = cut.split(/\s+/).pop().toLowerCase().replace(/[^a-z0-9]/g, "");
      if (META_WEAK_END_WORDS.has(lastWord)) continue;
      if (!/[.!?]$/.test(cut)) cut += ".";
      if (cut.length >= minLen && cut.length <= maxLen) return cut;
    }
  }

  const sp = s.lastIndexOf(" ", maxLen - 1);
  return (sp >= minLen - 10 ? s.slice(0, sp) : s.slice(0, maxLen - 1))
    .replace(/[,;:\-—–\s]+$/g, "") + ".";
}

function imgDims(relPath, fallbackW = 124, fallbackH = 124) {
  const m = IMAGE_META.images[relPath];
  if (m && m.width && m.height) return { width: m.width, height: m.height };
  return { width: fallbackW, height: fallbackH };
}

function certHref(origPath) {
  return "/" + (IMAGE_META.certificates[origPath] || origPath);
}

function techLabel(file) {
  return file.split(".")[0].replace(/[-_]/g, " ").toUpperCase();
}

function techImgSrc(file) {
  if (file.endsWith(".svg")) return `res/images/logo/${file}`;
  const base = file.replace(/\.[^.]+$/, "");
  const opt = `res/images/opt/logos/${base}.webp`;
  return IMAGE_META.images[opt] ? opt : `res/images/logo/${file}`;
}

function projectSrc160(optImg) {
  if (!optImg.endsWith(".webp")) return null;
  const candidate = optImg.replace(/\.webp$/, "-160.webp");
  return IMAGE_META.images[candidate] ? candidate : null;
}

export function buildProjectsCatalogJson() {
  return JSON.stringify(
    PROJECTS.map((p) => {
      const badge = PROJECT_BADGES[p.category] || {
        cls: "badge-client",
        icon: "fas fa-folder",
        label: "Project",
      };
      const dims = imgDims(p.optImg, 240, 240);
      return {
        slug: p.slug,
        category: p.category,
        title: p.title,
        optImg: p.optImg,
        src160: projectSrc160(p.optImg),
        width: dims.width,
        height: dims.height,
        result: p.result,
        desc: p.desc,
        playStore: p.playStore,
        webLink: p.webLink,
        github: p.github,
        url: p.url,
        badgeCls: badge.cls,
        badgeIcon: getSymbolData(resolveIconKey(badge.icon)).id,
        badgeLabel: badge.label,
        techItems: (p.techStack || []).map((f) => ({
          src: techImgSrc(f),
          label: techLabel(f),
        })),
      };
    })
  );
}

function renderHeader(icons, { isHome = false, activeNav = "home" } = {}) {
  const navItems = isHome
    ? [
        { key: "home", label: "Home", href: "#home", icon: "fas fa-house" },
        { key: "about", label: "About", href: "#about", icon: "fas fa-user" },
        { key: "projects", label: "Projects", href: "#projects", icon: "fas fa-folder-open" },
        { key: "skills", label: "Skills", href: "#skills", icon: "fas fa-code" },
        { key: "services", label: "Services", href: "#services", icon: "fas fa-briefcase" },
        { key: "blog", label: "Blog", href: "/blog/", icon: "fas fa-newspaper" },
        { key: "contact", label: "Contact", href: "#contact", icon: "fas fa-envelope" },
      ]
    : [
        { key: "home", label: "Home", href: "/", icon: "fas fa-house" },
        { key: "about", label: "About", href: "/about/", icon: "fas fa-user" },
        { key: "projects", label: "Projects", href: "/projects/", icon: "fas fa-folder-open" },
        { key: "skills", label: "Skills", href: "/#skills", icon: "fas fa-code" },
        { key: "services", label: "Services", href: "/services/", icon: "fas fa-briefcase" },
        { key: "blog", label: "Blog", href: "/blog/", icon: "fas fa-newspaper" },
        { key: "contact", label: "Contact", href: "/contact/", icon: "fas fa-envelope" },
      ];

  const desktopLinks = navItems
    .map((n) => {
      const aria =
        isHome && n.href.startsWith("#")
          ? ` aria-label="${esc(n.label)} section"`
          : "";
      return `<li><a href="${n.href}"${n.key === activeNav ? ' class="active"' : ""}${aria}>${esc(n.label)}</a></li>`;
    })
    .join("");

  const mobileLinks = navItems
    .map(
      (n) =>
        `<a href="${n.href}"${n.key === activeNav ? ' class="active"' : ""}>${icons.use(n.icon)} ${esc(n.label)}</a>`
    )
    .join("");

  return `
  <header class="site-header">
    <nav class="nav-container" aria-label="Primary navigation">
      <a href="${isHome ? "#home" : "/"}" class="nav-brand">
        <div class="brand-avatar-wrap">
          <img
            src="/res/images/opt/avatar-72.webp"
            alt=""
            width="36"
            height="36"
            class="brand-avatar"
            decoding="async"
          />
          <span class="avatar-online-dot" aria-hidden="true"></span>
        </div>
        <span class="brand-name">Ramanand <span class="brand-accent">Kumar</span></span>
      </a>
      <ul id="nav-links-all">${desktopLinks}</ul>
      <div class="nav-actions">
        <a
          href="${SITE.socials.linkedin}"
          target="_blank"
          rel="noopener noreferrer"
          class="nav-hire-btn"
          aria-label="Connect on LinkedIn"
        >
          ${icons.use("fab fa-linkedin-in")}
          <span>Connect</span>
        </a>
        <button
          type="button"
          class="nav-toggle-btn"
          id="mobile-nav-toggle"
          aria-label="Toggle navigation"
          aria-expanded="false"
          aria-controls="mobile-menu"
        >
          ${icons.use("fas fa-bars")}
        </button>
      </div>
    </nav>
    <div class="mobile-nav-menu" id="mobile-menu" aria-label="Mobile navigation">
      ${mobileLinks}
      <a
        href="${SITE.socials.linkedin}"
        target="_blank"
        rel="noopener noreferrer"
        class="mobile-hire-btn"
      >
        ${icons.use("fab fa-linkedin-in")} Connect on LinkedIn
      </a>
    </div>
  </header>`;
}

function renderFooter(icons, { isHome = false } = {}) {
  const links = isHome
    ? [
        { label: "Home", href: "#home" },
        { label: "Hire Me", href: "/hire/" },
        { label: "About", href: "/about/" },
        { label: "Projects", href: "/projects/" },
        { label: "Services", href: "/services/" },
        { label: "Blog", href: "/blog/" },
        { label: "Contact", href: "/contact/" },
      ]
    : [
        { label: "Home", href: "/" },
        { label: "Hire Me", href: "/hire/" },
        { label: "About", href: "/about/" },
        { label: "Projects", href: "/projects/" },
        { label: "Services", href: "/services/" },
        { label: "Blog", href: "/blog/" },
        { label: "Contact", href: "/contact/" },
        { label: "llms.txt", href: "/llms.txt" },
      ];

  return `
  <footer class="site-footer">
    <div class="footer-inner">
      <nav class="footer-nav" aria-label="Footer navigation">
        ${links.map((l) => `<a href="${l.href}">${esc(l.label)}</a>`).join("")}
      </nav>
      <div class="footer-social">
        <a href="${SITE.socials.linkedin}" target="_blank" rel="noopener noreferrer" title="LinkedIn" aria-label="LinkedIn">${icons.use("fab fa-linkedin")}</a>
        <a href="${SITE.socials.github}" target="_blank" rel="noopener noreferrer" title="GitHub" aria-label="GitHub">${icons.use("fab fa-github")}</a>
        <a href="${SITE.socials.youtube}" target="_blank" rel="noopener noreferrer" title="YouTube" aria-label="YouTube">${icons.use("fab fa-youtube")}</a>
        <a href="${SITE.socials.x}" target="_blank" rel="noopener noreferrer" title="X" aria-label="X (Twitter)">${icons.use("fab fa-x-twitter")}</a>
        <a href="${SITE.socials.instagram}" target="_blank" rel="noopener noreferrer" title="Instagram" aria-label="Instagram">${icons.use("fab fa-instagram")}</a>
      </div>
      <p class="footer-tagline">Building AI systems and mobile apps that actually ship.</p>
      <p class="footer-copy">&copy; 2026 Ramanand Kumar. All rights reserved.</p>
    </div>
  </footer>
  <a
    id="linkedin-fab"
    href="${SITE.socials.linkedin}"
    target="_blank"
    rel="noopener noreferrer"
    title="Connect on LinkedIn"
    aria-label="Connect on LinkedIn"
  >
    ${icons.use("fab fa-linkedin-in")}
    <span class="linkedin-tooltip">Connect on LinkedIn</span>
  </a>`;
}

function renderProjectCardsHtml(icons, { defaultCategory = "client", showAllInitially = false } = {}) {
  const list = showAllInitially
    ? PROJECTS
    : PROJECTS.filter((p) => p.category === defaultCategory);

  return list
    .map((project) => {
      const badge = PROJECT_BADGES[project.category] || {
        cls: "badge-client",
        icon: "fas fa-folder",
        label: "Project",
      };
      const dims = imgDims(project.optImg, 240, 240);
      const src160 = projectSrc160(project.optImg);
      const srcsetAttr = src160
        ? `srcset="/${esc(src160)} 160w, /${esc(project.optImg)} 280w" sizes="160px"`
        : "";
      const hasPlay = project.playStore && project.playStore !== "N/A";
      const hasWeb = project.webLink && project.webLink !== "N/A";
      const hasGH = project.github && project.github !== "N/A";

      const overlayBtns = [
        hasPlay
          ? `<a href="${esc(project.playStore)}" target="_blank" rel="noopener noreferrer" class="overlay-btn btn-play" aria-label="Play Store: ${esc(project.title)}">${icons.use("fab fa-google-play")} Play Store</a>`
          : "",
        hasWeb
          ? `<a href="${esc(project.webLink)}" target="_blank" rel="noopener noreferrer" class="overlay-btn btn-web" aria-label="Visit Site: ${esc(project.title)}">${icons.use("fas fa-globe")} Visit Site</a>`
          : "",
        hasGH
          ? `<a href="${esc(project.github)}" target="_blank" rel="noopener noreferrer" class="overlay-btn btn-gh" aria-label="GitHub: ${esc(project.title)}">${icons.use("fab fa-github")} GitHub</a>`
          : "",
      ]
        .filter(Boolean)
        .join("");

      return `
      <article class="project-card" data-category="${esc(project.category)}">
        <div class="project-image">
          <img
            class="project-img"
            loading="lazy"
            decoding="async"
            src="/${esc(project.optImg)}"
            ${srcsetAttr}
            alt="${esc(project.title)}"
            width="${dims.width}"
            height="${dims.height}"
          />
          ${overlayBtns ? `<div class="project-overlay">${overlayBtns}</div>` : ""}
        </div>
        <div class="project-content">
          <div class="project-badge ${badge.cls}">
            ${icons.use(badge.icon)} ${esc(badge.label)}
          </div>
          <div class="project-header">
            <h3><a href="${esc(project.url)}">${esc(project.title)}</a></h3>
          </div>
          ${
            project.result
              ? `<p class="project-result">${icons.use("fas fa-chart-line")} ${esc(project.result)}</p>`
              : ""
          }
          <p class="project-desc">${esc(project.desc)}</p>
          <div class="project-actions-row">
            <button type="button" class="details-btn" data-slug="${esc(project.slug)}">
              ${icons.use("fas fa-info-circle")} Quick View
            </button>
            <a href="${esc(project.url)}" class="details-page-link" aria-label="Open ${esc(project.title)} case study">
              Case Study
            </a>
          </div>
        </div>
      </article>`;
    })
    .join("");
}

function renderProjectModal(icons) {
  [
    "fas fa-xmark",
    "fab fa-google-play",
    "fas fa-arrow-up-right-from-square",
    "fab fa-github",
    "fas fa-align-left",
    "fas fa-layer-group",
    "fas fa-globe",
    "fas fa-star",
    "fas fa-mobile-alt",
    "fas fa-tools",
    "fas fa-eye",
    "fas fa-chart-line",
    "fas fa-info-circle",
  ].forEach((ic) => icons.use(ic));

  return `
  <div id="project-modal" class="project-modal" role="dialog" aria-modal="true" aria-labelledby="modal-dialog-title" aria-hidden="true">
    <div class="project-modal-content"></div>
  </div>`;
}

function renderFaqSection(icons, items = FAQ_ITEMS) {
  return `
  <section class="faq-section" id="faq" aria-labelledby="faq-heading">
    <div class="section-banner">
      <h2 id="faq-heading">Frequently Asked Questions</h2>
      <p class="section-subtitle">Clear answers on hiring, AI agents, RAG systems, mobile apps, and project delivery.</p>
    </div>
    <div class="faq-list">
      ${items
        .map(
          (item, i) => `
        <details class="faq-item"${i === 0 ? " open" : ""}>
          <summary class="faq-question">
            <span>${esc(item.question)}</span>
            <span class="faq-chevron">${icons.use("fas fa-chevron-down")}</span>
          </summary>
          <div class="faq-answer">
            <p>${esc(item.answer)}</p>
          </div>
        </details>`
        )
        .join("")}
    </div>
  </section>`;
}

function renderContactSection(icons, { headingTag = "h2" } = {}) {
  return `
  <section class="contact scrollspy" id="contact">
    ${
      headingTag === "h2"
        ? `<div class="section-banner"><h2>Contact</h2></div>`
        : ""
    }
    <div class="contact-content">
      <div class="column left">
        <div class="text">Don't be shy</div>
        <p>
          Feel free to get in touch with me. I am always open to discussing new
          projects, creative ideas or opportunities to be part of your visions.
        </p>
        <div class="icons">
          <div class="row">
            <div class="contact-icon-wrap">${icons.use("fas fa-user")}</div>
            <div class="info">
              <div class="head">Name</div>
              <div class="sub-title">Ramanand Kumar</div>
            </div>
          </div>
          <div class="row">
            <div class="contact-icon-wrap">${icons.use("fas fa-map-marker-alt")}</div>
            <div class="info">
              <div class="head">Address</div>
              <div class="sub-title">Buxar, Bihar, India</div>
            </div>
          </div>
          <div class="row">
            <div class="contact-icon-wrap">${icons.use("fas fa-envelope")}</div>
            <div class="info">
              <div class="head">Email</div>
              <div class="sub-title"><a href="mailto:${SITE.email}" style="color:inherit;text-decoration:none;">${SITE.email}</a></div>
            </div>
          </div>
        </div>
      </div>
      <div class="column right">
        <div class="text">Message me</div>
        <form action="" method="post" name="contact" toolname="contact_ramanand_kumar" tooldescription="Send a project inquiry, freelance brief, or collaboration message to Ramanand Kumar (RamaScript).">
          <div class="fields">
            <div class="field name">
              <label for="name-id" class="sr-only">Name</label>
              <input id="name-id" name="Name" type="text" placeholder="Name" required />
            </div>
            <div class="field email">
              <label for="email-id" class="sr-only">Email</label>
              <input id="email-id" name="Email" type="email" placeholder="Email" required />
            </div>
          </div>
          <div class="field">
            <label for="subject-id" class="sr-only">Subject</label>
            <input id="subject-id" name="Subject" type="text" placeholder="Subject" required />
          </div>
          <div class="field textarea">
            <label for="msg-id" class="sr-only">Message</label>
            <textarea id="msg-id" name="Message" cols="30" rows="5" placeholder="Message.." required></textarea>
          </div>
          <div class="button-area">
            <button type="submit">Send message</button>
          </div>
          <p id="msg-sent" role="status" aria-live="polite"></p>
        </form>
      </div>
    </div>
  </section>`;
}

function wrapDocument({
  title,
  description,
  canonicalUrl,
  markdownUrl,
  ogType = "website",
  robots = "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
  schema,
  preloadHero = false,
  asyncBelowCss = false,
  inlineCss,
  icons,
  headerHtml,
  mainHtml,
  footerHtml,
  extraBottomHtml = "",
}) {
  const safeTitle = fitMetaTitle(title);
  const safeDescription = fitMetaDescription(description);
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${esc(safeTitle)}</title>
    <meta name="description" content="${esc(safeDescription)}" />
    <meta name="author" content="${SITE.name}" />
    <meta name="robots" content="${esc(robots)}" />
    <meta name="theme-color" content="${SITE.themeColor}" />
    ${
      canonicalUrl && !robots.toLowerCase().startsWith("noindex")
        ? `<link rel="canonical" href="${esc(canonicalUrl)}" />`
        : ""
    }
    ${
      markdownUrl
        ? `<link rel="alternate" type="text/markdown" href="${esc(markdownUrl)}" />`
        : ""
    }
    <link rel="llms-txt" href="${SITE.origin}/llms.txt" />
    <link rel="ard" href="/.well-known/ard.json" />
    <link rel="alternate" type="application/rss+xml" title="${SITE.brand} — ${SITE.name} Engineering Blog" href="${SITE.origin}/rss.xml" />
    <link rel="manifest" href="/manifest.webmanifest" />
    <link rel="icon" type="image/png" sizes="64x64" href="/res/images/opt/favicon-64.png" />
    <link rel="apple-touch-icon" sizes="180x180" href="/res/images/apple-touch-icon.png" />

    <meta property="og:type" content="${esc(ogType)}" />
    <meta property="og:site_name" content="${SITE.brand} — ${SITE.name}" />
    <meta property="og:title" content="${esc(safeTitle)}" />
    <meta property="og:description" content="${esc(safeDescription)}" />
    <meta property="og:url" content="${esc(canonicalUrl)}" />
    <meta property="og:image" content="${SITE.ogImage}" />
    <meta property="og:image:width" content="${SITE.ogImageWidth}" />
    <meta property="og:image:height" content="${SITE.ogImageHeight}" />
    <meta property="og:image:alt" content="Ramanand Kumar — AI Engineer & Flutter Developer" />

    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:site" content="@RamaScript" />
    <meta name="twitter:creator" content="@RamaScript" />
    <meta name="twitter:title" content="${esc(safeTitle)}" />
    <meta name="twitter:description" content="${esc(safeDescription)}" />
    <meta name="twitter:image" content="${SITE.ogImage}" />

    <link rel="preload" as="font" type="font/woff2" href="/res/fonts/inter-latin-wght-normal.woff2" crossorigin />
    <link rel="preload" as="font" type="font/woff2" href="/res/fonts/plus-jakarta-sans-latin-wght-normal.woff2" crossorigin />
    ${
      preloadHero
        ? `<link rel="preload" as="image" href="/res/images/opt/hero-580.webp" imagesrcset="/res/images/opt/hero-280.webp 280w, /res/images/opt/hero-580.webp 580w" imagesizes="(max-width: 520px) 140px, (max-width: 960px) 200px, 290px" fetchpriority="high" />`
        : ""
    }
    ${
      schema
        ? `<script type="application/ld+json">${JSON.stringify(schema)}</script>`
        : ""
    }
    <style>${inlineCss}</style>
    ${
      asyncBelowCss
        ? `<link rel="stylesheet" href="/assets/below.min.css" media="print" onload="this.media='all'" /><noscript><link rel="stylesheet" href="/assets/below.min.css" /></noscript>`
        : `<link rel="stylesheet" href="/assets/below.min.css" />`
    }
  </head>
  <body>
    <a href="#main-content" class="sr-only">Skip to main content</a>
    ${icons.renderSprite()}
    <div class="main">
      ${headerHtml}
      <main id="main-content" class="sections">
        ${mainHtml}
      </main>
      ${footerHtml}
    </div>
    ${extraBottomHtml}
    <script src="/assets/app.min.js" defer></script>
  </body>
</html>
`;
}

export function renderHomePage(inlineCss) {
  const icons = new IconCollector();
  const headerHtml = renderHeader(icons, { isHome: true, activeNav: "home" });

  const heroDims = imgDims("res/images/opt/hero-580.webp", 580, 634);
  const aboutDims = imgDims("res/images/opt/about-640.webp", 640, 840);

  const clientCount = PROJECTS.filter((p) => p.category === "client").length;
  const personalCount = PROJECTS.filter((p) => p.category === "personal").length;
  const miniCount = PROJECTS.filter((p) => p.category === "mini").length;
  const demoCount = PROJECTS.filter((p) => p.category === "demo").length;

  const certHtml = Object.entries(CERTIFICATES)
    .map(([category, certs]) => {
      const catIcon = CERT_CATEGORY_ICONS[category] || "fas fa-certificate";
      return `
        <div class="cert-group">
          <div class="cert-group-header">${icons.use(catIcon)} ${esc(category)}</div>
          <div class="cert-chips">
            ${certs
              .map((cert) => {
                const isHl = ["won", "first", "winner", "prize"].some((kw) =>
                  cert.title.toLowerCase().includes(kw)
                );
                return `<a class="cert-chip${isHl ? " highlight" : ""}" href="${esc(certHref(cert.image))}" target="_blank" rel="noopener noreferrer" title="${esc(cert.title)} — ${esc(cert.issuer)}">${icons.use(isHl ? "fas fa-trophy" : "fas fa-external-link-alt")} ${esc(cert.title)}</a>`;
              })
              .join("")}
          </div>
        </div>`;
    })
    .join("");

  const mainHtml = `
    <section class="home scrollspy" id="home">
      <div class="home-container">
        <div class="home-hero-grid">
          <div class="hero-text-col">
            <span class="hero-greeting">Hi, I'm</span>
            <h1 class="hero-name">Ramanand <span class="hero-name-highlight">Kumar</span></h1>
            <div class="hero-headline-lead">
              AI Engineer · <span class="gradient-text">Mobile, Web &amp; Intelligent Systems</span>
            </div>
            <p class="hero-bio">
              I build intelligent <strong>AI Agents &amp; LLM Systems</strong>,
              high-performance <strong>Mobile Apps</strong>, and modern
              <strong>Web Platforms</strong>. Focused on practical AI that solves
              real problems — clean architecture, reliable delivery.
            </p>
            <div class="hero-capabilities-grid">
              ${SITE.capabilities
                .map(
                  (c) => `
                <div class="capability-item">
                  <div class="cap-icon-box">${icons.use(c.icon)}</div>
                  <div class="cap-text">
                    <span class="cap-title">${esc(c.title)}</span>
                    <span class="cap-sub">${esc(c.sub)}</span>
                  </div>
                </div>`
                )
                .join("")}
            </div>
            <div class="hero-cta-buttons">
              <a href="${SITE.socials.linkedin}" target="_blank" rel="noopener noreferrer" class="btn-primary">
                ${icons.use("fab fa-linkedin-in")} Connect on LinkedIn
              </a>
              <a href="#projects" class="btn-secondary">
                ${icons.use("fas fa-arrow-down")} See My Work
              </a>
            </div>
            <div class="hero-social-links">
              <a href="${SITE.socials.github}" target="_blank" rel="noopener noreferrer" class="hero-social-btn" title="GitHub" aria-label="GitHub">${icons.use("fab fa-github")}</a>
              <a href="${SITE.socials.linkedin}" target="_blank" rel="noopener noreferrer" class="hero-social-btn" title="LinkedIn" aria-label="LinkedIn">${icons.use("fab fa-linkedin-in")}</a>
              <a href="${SITE.socials.x}" target="_blank" rel="noopener noreferrer" class="hero-social-btn" title="X (Twitter)" aria-label="X (Twitter)">${icons.use("fab fa-x-twitter")}</a>
              <a href="${SITE.socials.instagram}" target="_blank" rel="noopener noreferrer" class="hero-social-btn" title="Instagram" aria-label="Instagram">${icons.use("fab fa-instagram")}</a>
            </div>
          </div>
          <div class="hero-visual-col">
            <div class="hero-photo-halo" aria-hidden="true"></div>
            <div class="hero-photo-frame">
              <div class="hero-photo-box">
                <img
                  src="/res/images/opt/hero-580.webp"
                  srcset="/res/images/opt/hero-280.webp 280w, /res/images/opt/hero-580.webp 580w"
                  sizes="(max-width: 520px) 140px, (max-width: 960px) 200px, 290px"
                  alt="Ramanand Kumar — AI Engineer and Flutter Developer"
                  width="${heroDims.width}"
                  height="${heroDims.height}"
                  loading="eager"
                  fetchpriority="high"
                  decoding="async"
                />
              </div>
            </div>
          </div>
        </div>

        <div class="hero-metrics-strip">
          ${SITE.metrics
            .map(
              (m, i) => `
            ${i > 0 ? '<div class="hero-metric-divider" aria-hidden="true"></div>' : ""}
            <a href="${m.href}" class="hero-metric-item" title="${esc(m.title)}">
              <div class="hero-metric-icon">${icons.use(m.icon)}</div>
              <div class="hero-metric-content">
                <span class="hero-metric-num" data-count="${m.count}" data-suffix="${esc(m.suffix)}">${m.count}${esc(m.suffix)}</span>
                <span class="hero-metric-label">${esc(m.label)}</span>
              </div>
            </a>`
            )
            .join("")}
        </div>

        <a href="#projects" class="hero-scroll-cue" aria-label="Scroll to explore projects">
          <span>Scroll to explore</span>
          ${icons.use("fas fa-arrow-down")}
        </a>
      </div>
    </section>

    <section class="about scrollspy" id="about">
      <div class="section-banner"><h2>About Me</h2></div>
      <div class="about-content">
        <div class="left">
          <div class="about-img-wrapper">
            <img
              loading="lazy"
              decoding="async"
              src="/res/images/opt/about-640.webp"
              srcset="/res/images/opt/about-420.webp 420w, /res/images/opt/about-640.webp 640w"
              sizes="(max-width: 520px) 230px, 320px"
              alt="Portrait of Ramanand Kumar"
              width="${aboutDims.width}"
              height="${aboutDims.height}"
              class="about-portrait-img"
            />
            <div class="about-img-halo" aria-hidden="true"></div>
          </div>
          <div class="about-quick-specs">
            <div class="spec-item">${icons.use("fas fa-location-dot")} <span>${esc(SITE.locationShort)}</span></div>
            <div class="spec-item">${icons.use("fas fa-code-branch")} <span>AI · Mobile · Web</span></div>
          </div>
        </div>
        <div class="right">
          <div class="about-header-block">
            <span class="about-eyebrow">${esc(SITE.aboutEyebrow)}</span>
            <h3 class="about-heading">${esc(SITE.aboutHeading)}</h3>
          </div>
          <div class="about-narrative">
            ${SITE.aboutParagraphs.map((p) => `<p>${esc(p)}</p>`).join("")}
          </div>
          <div class="about-cta-row">
            <a href="${SITE.resumePath}" class="about-btn-resume" target="_blank" rel="noopener noreferrer">
              ${icons.use("fas fa-file-arrow-down")} View Resume
            </a>
            <a href="/about/" class="about-btn-contact">
              ${icons.use("fas fa-user")} Full Profile &amp; Credentials
            </a>
            <a href="#contact" class="about-btn-contact">
              ${icons.use("fas fa-paper-plane")} Get in Touch
            </a>
          </div>
          <div class="about-principles-grid">
            ${SITE.principles
              .map(
                (p) => `
              <div class="principle-card">
                <div class="principle-icon-box">${icons.use(p.icon)}</div>
                <div class="principle-info">
                  <h4>${esc(p.title)}</h4>
                  <p>${esc(p.desc)}</p>
                </div>
              </div>`
              )
              .join("")}
          </div>
        </div>
      </div>
    </section>

    <section class="testimonials-section scrollspy" id="testimonials">
      <div class="section-banner">
        <h2>Client Reviews</h2>
        <p class="section-subtitle">What founders &amp; product owners say about working together.</p>
      </div>
      <div class="testimonials-carousel">
        <div class="testimonials-track">
          ${TESTIMONIALS.map(
            (t) => `
            <div class="testimonial-card">
              <div class="testimonial-stars" role="img" aria-label="5 out of 5 stars">
                ${Array.from({ length: 5 }, () => icons.use("fas fa-star")).join("")}
              </div>
              <p class="testimonial-text">"${esc(t.text)}"</p>
              <div class="testimonial-author">
                <div class="testimonial-avatar">${icons.use(t.icon)}</div>
                <div class="testimonial-author-info">
                  <h3>${esc(t.name)}</h3>
                  <p>${esc(t.role)}</p>
                </div>
              </div>
            </div>`
          ).join("")}
        </div>
      </div>
      <div class="carousel-controls">
        <button type="button" class="carousel-btn" id="carousel-prev" aria-label="Previous review">
          ${icons.use("fas fa-chevron-left")}
        </button>
        <div class="carousel-dots" id="carousel-dots">
          ${TESTIMONIALS.map(
            (_, i) =>
              `<button type="button" class="carousel-dot${i === 0 ? " active" : ""}" aria-label="Go to review slide ${i + 1}"${i > 3 ? " hidden" : ""}></button>`
          ).join("")}
        </div>
        <button type="button" class="carousel-btn" id="carousel-next" aria-label="Next review">
          ${icons.use("fas fa-chevron-right")}
        </button>
      </div>
    </section>

    <section class="projects scrollspy" id="projects">
      <div class="section-banner">
        <h2>Projects</h2>
        <p class="section-subtitle">${PROJECTS.length} shipped client builds, Google Play apps, AI &amp; computer vision tools, and web platforms.</p>
      </div>
      <div class="project-filter-tabs" role="group" aria-label="Filter projects by category">
        <button type="button" class="filter-tab active" data-filter="client" aria-pressed="true">
          ${icons.use("fas fa-star")} Client Projects <span class="tab-count">${clientCount}</span>
        </button>
        <button type="button" class="filter-tab" data-filter="personal" aria-pressed="false">
          ${icons.use("fas fa-mobile-alt")} My Apps <span class="tab-count">${personalCount}</span>
        </button>
        <button type="button" class="filter-tab" data-filter="mini" aria-pressed="false">
          ${icons.use("fas fa-tools")} Mini Projects <span class="tab-count">${miniCount}</span>
        </button>
        <button type="button" class="filter-tab" data-filter="demo" aria-pressed="false">
          ${icons.use("fas fa-eye")} Demo <span class="tab-count">${demoCount}</span>
        </button>
      </div>
      <div class="projects-content" id="projects-container">
        ${renderProjectCardsHtml(icons, { defaultCategory: "client", showAllInitially: false })}
      </div>
      <div class="section-footer-cta">
        <a href="/projects/" class="btn-secondary">
          ${icons.use("fas fa-folder-open")} Browse All ${PROJECTS.length} Projects &amp; Case Studies
        </a>
      </div>
    </section>

    <section class="skills scrollspy" id="skills">
      <div class="section-banner">
        <h2>Technical Skills</h2>
        <p class="section-subtitle">Core technologies and frameworks I use to engineer products.</p>
      </div>
      <div class="skills-content">
        ${SKILLS_CATEGORIES.map(
          (group) => `
          <div class="skills-group">
            <div class="skills-group-header">
              <div class="skills-group-icon-box">${icons.use(group.icon)}</div>
              <div class="skills-group-title-wrap">
                <h3>${esc(group.category)}</h3>
                <p>${esc(group.description)}</p>
              </div>
            </div>
            <div class="skills-group-items">
              ${group.skills
                .map((s) => {
                  const iconHtml = s.image
                    ? (() => {
                        const dims = imgDims(s.image, 24, 24);
                        return `<div class="skill-icon-wrap"><img loading="lazy" decoding="async" src="/${esc(s.image)}" alt="${esc(s.name)}" width="${dims.width}" height="${dims.height}" class="skill-icons" /></div>`;
                      })()
                    : "";
                  return `<div class="skills-chip">${iconHtml}<span class="skill-name">${esc(s.name)}</span></div>`;
                })
                .join("")}
            </div>
          </div>`
        ).join("")}
      </div>
    </section>

    <section class="services scrollspy" id="services">
      <div class="section-banner">
        <h2>Services</h2>
        <p class="section-subtitle">Production AI agents, RAG engines, Flutter mobile apps, full-stack web builds, and Python automation.</p>
      </div>
      <div class="services-content">
        <div class="services-tabs" role="tablist" aria-label="Service categories">
          <button type="button" class="service-tab active" data-category="Software" role="tab" aria-selected="true">
            ${icons.use("fas fa-code")} <span>Software &amp; AI Services</span>
          </button>
          <button type="button" class="service-tab" data-category="Mentorship" role="tab" aria-selected="false">
            ${icons.use("fas fa-chalkboard-user")} <span>1-on-1 Mentorship</span>
          </button>
        </div>
        ${Object.entries(SERVICES_BY_CATEGORY)
          .map(
            ([category, list]) => `
          <div class="services-category${category === "Software" ? " active" : ""}" data-category="${esc(category)}">
            ${list
              .map(
                (svc) => `
              <article class="service-card">
                <div>
                  <div class="service-card-top">
                    <div class="service-icon-box">${icons.use(svc.icon)}</div>
                    ${svc.highlight ? `<span class="service-highlight-badge">${esc(svc.highlight)}</span>` : ""}
                  </div>
                  <div class="service-card-body">
                    <h3 class="service-title">${esc(svc.title)}</h3>
                    <p class="service-desc">${esc(svc.description)}</p>
                    <div class="service-features-list">
                      ${(svc.features || [])
                        .slice(0, 6)
                        .map((f) => `<span class="service-feature-tag">${icons.use("fas fa-check")} ${esc(f)}</span>`)
                        .join("")}
                    </div>
                  </div>
                </div>
                <div class="service-card-footer">
                  <a href="${esc(svc.url)}" class="service-cta-btn" aria-label="View Scope &amp; Details for ${esc(svc.title)}">
                    <span>View Scope &amp; Details</span>
                    ${icons.use("fas fa-arrow-right")}
                  </a>
                </div>
              </article>`
              )
              .join("")}
          </div>`
          )
          .join("")}
      </div>
      <div class="section-footer-cta">
        <a href="/hire/" class="btn-secondary">
          ${icons.use("fas fa-briefcase")} Compare Solutions &amp; Hiring Guide
        </a>
      </div>
    </section>

    <section class="blog-section" id="blog">
      <div class="section-banner">
        <h2>Engineering Blog</h2>
        <p class="section-subtitle">Deep dives on RAG pipelines, AI agents, Flutter architecture, privacy-first Android apps, and web engineering.</p>
      </div>
      <div class="blog-grid">
        ${[...BLOG_POSTS]
          .slice(-4)
          .reverse()
          .map((post) => {
            const wc = wordCountOfPost(post);
            const mins = Math.max(2, Math.ceil(wc / 200));
            return `
          <article class="blog-card">
            <div class="blog-card-meta">
              <span class="blog-category-pill">${esc(post.category)}</span>
              <span>${esc(post.datePublished)} · ${mins} min read</span>
            </div>
            <h3><a href="/blog/${esc(post.slug)}/">${esc(post.title)}</a></h3>
            <p>${esc(post.description)}</p>
            <a href="/blog/${esc(post.slug)}/" class="blog-read-more" aria-label="Read article: ${esc(post.title)}">
              Read article ${icons.use("fas fa-arrow-right")}
            </a>
          </article>`;
          })
          .join("")}
      </div>
      <div class="section-footer-cta">
        <a href="/blog/" class="btn-secondary">
          ${icons.use("fas fa-book-open")} Read All ${BLOG_POSTS.length} Engineering Articles
        </a>
      </div>
    </section>

    <section class="education scrollspy" id="education">
      <div class="section-banner"><h2>Education</h2></div>
      <div class="education-content">
        ${SITE.education
          .map(
            (edu) => `
          <div class="card">
            <div class="box">
              <a href="${esc(edu.url)}" target="_blank" rel="noopener noreferrer">
                ${icons.use(edu.icon)}
                <div class="text">${esc(edu.degree)}</div>
                <p>${esc(edu.fullName)}<br />${esc(edu.institution)}<br />(${esc(edu.period)})</p>
              </a>
            </div>
          </div>`
          )
          .join("")}
      </div>
      <div class="certifications-toggle-wrapper">
        <button
          type="button"
          id="toggle-certs-btn"
          class="btn-cert-toggle"
          aria-expanded="false"
          aria-controls="certs-collapsible"
        >
          <span>View Certifications &amp; Achievements</span>
          ${icons.use("fas fa-chevron-down")}
        </button>
      </div>
      <div class="certifications-collapsible" id="certs-collapsible">
        <div class="certificate-content">${certHtml}</div>
      </div>
    </section>

    ${renderFaqSection(icons, FAQ_ITEMS)}
    ${renderContactSection(icons)}
  `;

  const footerHtml = renderFooter(icons, { isHome: true });
  const modalHtml = renderProjectModal(icons);

  return wrapDocument({
    title: SITE.fullTitle,
    description:
      "Ramanand Kumar (RamaScript) — AI Engineer & Flutter Developer building LLM agents, RAG systems, mobile apps, and fast web platforms for global clients.",
    canonicalUrl: `${SITE.origin}/`,
    markdownUrl: `${SITE.origin}/index.md`,
    schema: buildHomeSchema(),
    preloadHero: true,
    asyncBelowCss: true,
    inlineCss,
    icons,
    headerHtml,
    mainHtml,
    footerHtml,
    extraBottomHtml: modalHtml,
  });
}

export function renderAboutPage(inlineCss) {
  const icons = new IconCollector();
  const aboutDims = imgDims("res/images/opt/about-640.webp", 640, 840);
  const headerHtml = renderHeader(icons, { isHome: false, activeNav: "about" });

  const certHtml = Object.entries(CERTIFICATES)
    .map(([category, certs]) => {
      const catIcon = CERT_CATEGORY_ICONS[category] || "fas fa-certificate";
      return `
        <div class="cert-group">
          <div class="cert-group-header">${icons.use(catIcon)} ${esc(category)}</div>
          <div class="cert-chips">
            ${certs
              .map((cert) => {
                const isHl = ["won", "first", "winner", "prize"].some((kw) =>
                  cert.title.toLowerCase().includes(kw)
                );
                return `<a class="cert-chip${isHl ? " highlight" : ""}" href="${esc(certHref(cert.image))}" target="_blank" rel="noopener noreferrer">${icons.use(isHl ? "fas fa-trophy" : "fas fa-external-link-alt")} ${esc(cert.title)} (${esc(cert.issuer)})</a>`;
              })
              .join("")}
          </div>
        </div>`;
    })
    .join("");

  const mainHtml = `
    <div class="page-wrapper">
      <nav class="page-breadcrumb" aria-label="Breadcrumb">
        <a href="/">${icons.use("fas fa-house")} Home</a>
        <span aria-hidden="true">/</span>
        <span>About</span>
      </nav>
      <div class="page-hero-card">
        <span class="about-eyebrow">${esc(SITE.aboutEyebrow)}</span>
        <h1>About ${esc(SITE.name)} (${esc(SITE.brand)})</h1>
        <p class="page-hero-lead">${esc(SITE.bioLead)}</p>
      </div>

      <section class="about" style="padding:0 0 3rem;">
        <div class="about-content">
          <div class="left">
            <div class="about-img-wrapper">
              <img
                src="/res/images/opt/about-640.webp"
                srcset="/res/images/opt/about-420.webp 420w, /res/images/opt/about-640.webp 640w"
                sizes="(max-width: 520px) 230px, 320px"
                alt="Portrait of Ramanand Kumar"
                width="${aboutDims.width}"
                height="${aboutDims.height}"
                class="about-portrait-img"
              />
              <div class="about-img-halo" aria-hidden="true"></div>
            </div>
            <div class="about-quick-specs">
              <div class="spec-item">${icons.use("fas fa-location-dot")} <span>${esc(SITE.locationShort)}</span></div>
              <div class="spec-item">${icons.use("fas fa-code-branch")} <span>AI · Mobile · Web</span></div>
            </div>
          </div>
          <div class="right">
            <div class="about-header-block">
              <h2 class="about-heading">${esc(SITE.aboutHeading)}</h2>
            </div>
            <div class="about-narrative">
              ${SITE.aboutParagraphs.map((p) => `<p>${esc(p)}</p>`).join("")}
            </div>
            <div class="about-cta-row">
              <a href="${SITE.resumePath}" class="about-btn-resume" target="_blank" rel="noopener noreferrer">
                ${icons.use("fas fa-file-arrow-down")} View Resume (PDF)
              </a>
              <a href="/projects/" class="btn-secondary">${icons.use("fas fa-folder-open")} View ${PROJECTS.length} Projects</a>
              <a href="/contact/" class="btn-primary">${icons.use("fas fa-paper-plane")} Hire / Contact</a>
            </div>
            <div class="about-principles-grid">
              ${SITE.principles
                .map(
                  (p) => `
                <div class="principle-card">
                  <div class="principle-icon-box">${icons.use(p.icon)}</div>
                  <div class="principle-info">
                    <h3>${esc(p.title)}</h3>
                    <p>${esc(p.desc)}</p>
                  </div>
                </div>`
                )
                .join("")}
            </div>
          </div>
        </div>
      </section>

      <section class="education" style="padding:1rem 0 2rem;">
        <div class="section-banner" style="padding-top:1rem;"><h2>Education &amp; Verified Credentials</h2></div>
        <div class="education-content">
          ${SITE.education
            .map(
              (edu) => `
            <div class="card">
              <div class="box">
                <a href="${esc(edu.url)}" target="_blank" rel="noopener noreferrer">
                  ${icons.use(edu.icon)}
                  <div class="text">${esc(edu.degree)}</div>
                  <p>${esc(edu.fullName)}<br />${esc(edu.institution)}<br />(${esc(edu.period)})</p>
                </a>
              </div>
            </div>`
            )
            .join("")}
        </div>
        <div class="certificate-content">${certHtml}</div>
      </section>
    </div>`;

  return wrapDocument({
    title: `About ${SITE.name} (${SITE.brand}) — AI & Flutter Engineer`,
    description:
      "Learn about Ramanand Kumar (RamaScript): AI Engineer and Flutter developer from Bihar, India with 15+ Google Play apps, BCA degree, and 20+ certificates.",
    canonicalUrl: `${SITE.origin}/about/`,
    markdownUrl: `${SITE.origin}/about.md`,
    schema: buildAboutSchema(),
    inlineCss,
    icons,
    headerHtml,
    mainHtml,
    footerHtml: renderFooter(icons),
  });
}

export function renderProjectsIndexPage(inlineCss) {
  const icons = new IconCollector();
  const headerHtml = renderHeader(icons, { isHome: false, activeNav: "projects" });

  const clientCount = PROJECTS.filter((p) => p.category === "client").length;
  const personalCount = PROJECTS.filter((p) => p.category === "personal").length;
  const miniCount = PROJECTS.filter((p) => p.category === "mini").length;
  const demoCount = PROJECTS.filter((p) => p.category === "demo").length;

  const mainHtml = `
    <div class="page-wrapper">
      <nav class="page-breadcrumb" aria-label="Breadcrumb">
        <a href="/">${icons.use("fas fa-house")} Home</a>
        <span aria-hidden="true">/</span>
        <span>Projects</span>
      </nav>
      <div class="page-hero-card">
        <span class="about-eyebrow">Shipped Portfolio</span>
        <h1>All ${PROJECTS.length} Projects &amp; Google Play Apps</h1>
        <p class="page-hero-lead">
          Client SaaS platforms, business websites, 15+ Google Play Store Flutter &amp; Android apps, browser computer vision experiments, and interactive demos built by ${SITE.name}.
        </p>
      </div>

      <section class="projects" style="padding:0;" aria-labelledby="projects-catalog-heading">
        <h2 id="projects-catalog-heading" class="sr-only">Project Catalog</h2>
        <div class="project-filter-tabs" role="group" aria-label="Filter projects by category">
          <button type="button" class="filter-tab active" data-filter="all" aria-pressed="true">
            ${icons.use("fas fa-layer-group")} All Projects <span class="tab-count">${PROJECTS.length}</span>
          </button>
          <button type="button" class="filter-tab" data-filter="client" aria-pressed="false">
            ${icons.use("fas fa-star")} Client <span class="tab-count">${clientCount}</span>
          </button>
          <button type="button" class="filter-tab" data-filter="personal" aria-pressed="false">
            ${icons.use("fas fa-mobile-alt")} My Apps <span class="tab-count">${personalCount}</span>
          </button>
          <button type="button" class="filter-tab" data-filter="mini" aria-pressed="false">
            ${icons.use("fas fa-tools")} Mini <span class="tab-count">${miniCount}</span>
          </button>
          <button type="button" class="filter-tab" data-filter="demo" aria-pressed="false">
            ${icons.use("fas fa-eye")} Demo <span class="tab-count">${demoCount}</span>
          </button>
        </div>
        <div class="projects-content" id="projects-container">
          ${renderProjectCardsHtml(icons, { showAllInitially: true })}
        </div>
      </section>
    </div>`;

  const footerHtml = renderFooter(icons);
  const modalHtml = renderProjectModal(icons);

  return wrapDocument({
    title: `Projects & Google Play Apps — ${SITE.name} (${SITE.brand})`,
    description: `Explore ${PROJECTS.length} projects, Flutter and Android Google Play apps, MediaPipe AI computer vision tools, and SaaS web platforms built by Ramanand Kumar.`,
    canonicalUrl: `${SITE.origin}/projects/`,
    markdownUrl: `${SITE.origin}/projects.md`,
    schema: buildProjectsIndexSchema(),
    inlineCss,
    icons,
    headerHtml,
    mainHtml,
    footerHtml,
    extraBottomHtml: modalHtml,
  });
}

export function renderProjectDetailPage(project, inlineCss) {
  const icons = new IconCollector();
  const headerHtml = renderHeader(icons, { isHome: false, activeNav: "projects" });
  const badge = PROJECT_BADGES[project.category] || {
    cls: "badge-client",
    icon: "fas fa-folder",
    label: "Project",
  };
  const dims = imgDims(project.optImg, 240, 240);
  const hasPlay = project.playStore && project.playStore !== "N/A";
  const hasWeb = project.webLink && project.webLink !== "N/A";
  const hasGH = project.github && project.github !== "N/A";

  const relatedPosts = BLOG_POSTS.filter((b) =>
    (b.relatedProjects || []).includes(project.slug)
  );

  const relatedProjects = PROJECTS.filter(
    (p) => p.category === project.category && p.slug !== project.slug
  ).slice(0, 3);

  const mainHtml = `
    <div class="page-wrapper">
      <nav class="page-breadcrumb" aria-label="Breadcrumb">
        <a href="/">${icons.use("fas fa-house")} Home</a>
        <span aria-hidden="true">/</span>
        <a href="/projects/">Projects</a>
        <span aria-hidden="true">/</span>
        <span>${esc(project.title)}</span>
      </nav>

      <div class="service-detail-container">
        <div class="service-detail-left">
          <div class="service-hero-card">
            <div class="modal-header-hero">
              <div class="modal-icon-box" style="width:88px;height:88px;">
                <img
                  src="/${esc(project.optImg)}"
                  alt="${esc(project.title)}"
                  width="${dims.width}"
                  height="${dims.height}"
                  class="modal-app-icon"
                />
              </div>
              <div class="modal-title-meta">
                <div class="modal-tag-row">
                  <span class="project-badge ${badge.cls}">${icons.use(badge.icon)} ${esc(badge.label)}</span>
                  ${project.result ? `<span class="modal-result-tag">${icons.use("fas fa-bolt")} ${esc(project.result)}</span>` : ""}
                </div>
                <h1 id="service-title">${esc(project.title)}</h1>
              </div>
            </div>
            <p class="service-lead-desc">${esc(project.desc)}</p>
            ${
              hasPlay || hasWeb || hasGH
                ? `<div class="modal-action-bar" style="margin-bottom:0;">
                     ${hasPlay ? `<a href="${esc(project.playStore)}" target="_blank" rel="noopener noreferrer" class="modal-btn btn-playstore">${icons.use("fab fa-google-play")} Get on Google Play</a>` : ""}
                     ${hasWeb ? `<a href="${esc(project.webLink)}" target="_blank" rel="noopener noreferrer" class="modal-btn btn-weblink">${icons.use("fas fa-arrow-up-right-from-square")} Visit Live Site</a>` : ""}
                     ${hasGH ? `<a href="${esc(project.github)}" target="_blank" rel="noopener noreferrer" class="modal-btn btn-github">${icons.use("fab fa-github")} View Source</a>` : ""}
                   </div>`
                : ""
            }
          </div>

          <div class="detail-section">
            <h2>${icons.use("fas fa-layer-group")} Technology Stack &amp; Platform</h2>
            <div class="modal-tech-pills-wrap">
              ${(project.techStack || [])
                .map((f) => {
                  const src = techImgSrc(f);
                  const d = imgDims(src, 24, 24);
                  return `<div class="modal-tech-pill"><img src="/${esc(src)}" alt="${esc(techLabel(f))}" width="${d.width}" height="${d.height}" /><span>${esc(techLabel(f))}</span></div>`;
                })
                .join("")}
            </div>
            <div class="info-grid" style="margin-top:1.25rem;">
              <div class="info-card">
                ${icons.use("fas fa-cube")}
                <div>
                  <span class="info-label">Category</span>
                  <span class="info-value">${esc(badge.label)}</span>
                </div>
              </div>
              <div class="info-card">
                ${icons.use("fas fa-mobile-screen-button")}
                <div>
                  <span class="info-label">Platform</span>
                  <span class="info-value">${esc(project.operatingSystem || "Web")}</span>
                </div>
              </div>
            </div>
          </div>

          ${
            relatedPosts.length
              ? `<div class="detail-section">
                   <h2>${icons.use("fas fa-book-open")} Related Engineering Articles</h2>
                   <ul class="features-list-detailed">
                     ${relatedPosts
                       .map(
                         (post) =>
                           `<li><a href="/blog/${esc(post.slug)}/" style="color:var(--main-color);font-weight:600;text-decoration:none;">${esc(post.title)} &rarr;</a></li>`
                       )
                       .join("")}
                   </ul>
                 </div>`
              : ""
          }
        </div>

        <aside class="service-detail-right">
          <div class="enrollment-form-container">
            <div class="form-header">
              <h2>Want Something Similar?</h2>
              <p>Discuss your AI, mobile app, or web platform with ${SITE.name}</p>
            </div>
            <div class="direct-action-block" style="display:flex;flex-direction:column;gap:0.75rem;">
              <a href="/contact/" class="btn-primary">${icons.use("fas fa-paper-plane")} Start a Project Inquiry</a>
              <a href="${SITE.socials.linkedin}" target="_blank" rel="noopener noreferrer" class="btn-fast-linkedin">${icons.use("fab fa-linkedin-in")} Connect on LinkedIn</a>
            </div>
            <div class="form-divider">More ${esc(badge.label)}s</div>
            <ul class="learning-outcomes">
              ${relatedProjects
                .map(
                  (rp) =>
                    `<li><a href="${esc(rp.url)}" style="color:inherit;text-decoration:none;font-weight:600;">${esc(rp.title)}</a></li>`
                )
                .join("")}
            </ul>
          </div>
        </aside>
      </div>
    </div>`;

  return wrapDocument({
    title: `${project.title} — ${badge.label} by ${SITE.name}`,
    description: `${project.title}: ${project.desc}`,
    canonicalUrl: `${SITE.origin}${project.url}`,
    markdownUrl: `${SITE.origin}/projects/${project.slug}.md`,
    schema: buildProjectDetailSchema(project),
    inlineCss,
    icons,
    headerHtml,
    mainHtml,
    footerHtml: renderFooter(icons),
  });
}

export function renderServicesIndexPage(inlineCss) {
  const icons = new IconCollector();
  const headerHtml = renderHeader(icons, { isHome: false, activeNav: "services" });

  const mainHtml = `
    <div class="page-wrapper">
      <nav class="page-breadcrumb" aria-label="Breadcrumb">
        <a href="/">${icons.use("fas fa-house")} Home</a>
        <span aria-hidden="true">/</span>
        <span>Services</span>
      </nav>
      <div class="page-hero-card">
        <span class="about-eyebrow">Engineering &amp; Mentorship Services</span>
        <h1>Hire ${SITE.name} for AI Agents, RAG, Mobile &amp; Web</h1>
        <p class="page-hero-lead">
          Practical, production-ready engineering delivered end-to-end: autonomous LLM workflows, private document RAG engines, Flutter &amp; Android apps, React/Node platforms, Python automation, and 1-on-1 coaching.
        </p>
      </div>

      ${Object.entries(SERVICES_BY_CATEGORY)
        .map(
          ([cat, list]) => `
        <section class="services" style="padding:1rem 0 2.5rem;">
          <div class="section-banner" style="padding-top:1rem;"><h2>${esc(cat)} Services</h2></div>
          <div class="services-category active">
            ${list
              .map(
                (svc) => `
              <article class="service-card">
                <div>
                  <div class="service-card-top">
                    <div class="service-icon-box">${icons.use(svc.icon)}</div>
                    ${svc.highlight ? `<span class="service-highlight-badge">${esc(svc.highlight)}</span>` : ""}
                  </div>
                  <h3 class="service-title">${esc(svc.title)}</h3>
                  <p class="service-desc">${esc(svc.description)}</p>
                  <div class="service-features-list">
                    ${(svc.features || [])
                      .map((f) => `<span class="service-feature-tag">${icons.use("fas fa-check")} ${esc(f)}</span>`)
                      .join("")}
                  </div>
                </div>
                <div class="service-card-footer">
                  <a href="${esc(svc.url)}" class="service-cta-btn" aria-label="View Scope &amp; Book ${esc(svc.title)} (${esc(svc.deliveryTime || svc.duration)})">
                    <span>View Scope &amp; Book (${esc(svc.deliveryTime || svc.duration)})</span>
                    ${icons.use("fas fa-arrow-right")}
                  </a>
                </div>
              </article>`
              )
              .join("")}
          </div>
        </section>`
        )
        .join("")}

      ${renderFaqSection(icons, FAQ_ITEMS)}
    </div>`;

  return wrapDocument({
    title: `Services — AI Agents, RAG, Flutter & Web | ${SITE.name}`,
    description:
      "Freelance engineering & mentorship by Ramanand Kumar: custom AI agents, RAG engines, Flutter & Android apps, full-stack web apps, and Python automation.",
    canonicalUrl: `${SITE.origin}/services/`,
    markdownUrl: `${SITE.origin}/services.md`,
    schema: buildServicesIndexSchema(),
    inlineCss,
    icons,
    headerHtml,
    mainHtml,
    footerHtml: renderFooter(icons),
  });
}

export function renderServiceDetailPage(service, inlineCss) {
  const icons = new IconCollector();
  const headerHtml = renderHeader(icons, { isHome: false, activeNav: "services" });
  const isMentorship = service.category === "Mentorship";
  const featuresList = isMentorship
    ? service.learningOutcomes || service.features
    : service.detailedFeatures || service.features;

  const mainHtml = `
    <div class="service-page-wrapper">
      <nav class="service-breadcrumb" aria-label="Breadcrumb">
        <a href="/services/" class="back-link">${icons.use("fas fa-arrow-left")} All Services</a>
      </nav>

      <div class="service-detail-container">
        <div class="service-detail-left">
          <div class="service-hero-card">
            <span class="service-category-badge">${esc(service.category)}</span>
            <div class="service-title-row">
              <div class="service-detail-icon">${icons.use(service.icon)}</div>
              <h1 id="service-title">${esc(service.title)}</h1>
            </div>
            <p id="service-description" class="service-lead-desc">${esc(service.description)}</p>
          </div>

          <div class="detail-section">
            <h2>${icons.use("fas fa-sliders")} ${isMentorship ? "Mentorship Overview" : "Project Deliverables"}</h2>
            <div class="info-grid">
              <div class="info-card">
                ${icons.use("fas fa-calendar-check")}
                <div>
                  <span class="info-label">${isMentorship ? "Duration" : "Delivery Timeline"}</span>
                  <span class="info-value">${esc(service.deliveryTime || service.duration)}</span>
                </div>
              </div>
              <div class="info-card">
                ${icons.use(isMentorship ? "fas fa-signal" : "fas fa-cube")}
                <div>
                  <span class="info-label">${isMentorship ? "Level" : "Engagement Type"}</span>
                  <span class="info-value">${esc(service.projectType || service.level)}</span>
                </div>
              </div>
            </div>
          </div>

          <div class="detail-section">
            <h2>${icons.use("fas fa-check-circle")} ${isMentorship ? "What You'll Learn" : "What's Included"}</h2>
            <ul class="features-list-detailed">
              ${featuresList.map((f) => `<li>${esc(f)}</li>`).join("")}
            </ul>
          </div>

          ${
            !isMentorship
              ? `<div class="detail-section">
                   <h2>${icons.use("fas fa-timeline")} Development Workflow</h2>
                   <ul class="process-list">
                     <li>${icons.use("fas fa-comments")}<div><strong>1. Discovery &amp; Strategy:</strong> Understand requirements, architecture goals, and scope.</div></li>
                     <li>${icons.use("fas fa-pencil-ruler")}<div><strong>2. UI/UX &amp; Planning:</strong> Interactive mockups, clean component hierarchy, and timeline alignment.</div></li>
                     <li>${icons.use("fas fa-code")}<div><strong>3. Agile Development:</strong> Clean code with predictable state management and milestone demos.</div></li>
                     <li>${icons.use("fas fa-vial-circle-check")}<div><strong>4. QA &amp; Testing:</strong> Real-device testing, performance audits, and security checks.</div></li>
                     <li>${icons.use("fas fa-rocket")}<div><strong>5. Deployment &amp; Support:</strong> Production/Play Store release + 30 days complimentary support.</div></li>
                   </ul>
                 </div>`
              : ""
          }

          <div class="detail-section">
            <h2>${icons.use("fas fa-star")} Why Work With Me?</h2>
            <div class="why-choose-grid">
              ${(service.whyChoose || [])
                .map(
                  (w) => `
                <div class="why-choose-card">
                  ${icons.use(w.icon)}
                  <h3>${esc(w.title)}</h3>
                  <p>${esc(w.description)}</p>
                </div>`
                )
                .join("")}
            </div>
          </div>
        </div>

        <aside class="service-detail-right">
          <div class="enrollment-form-container">
            <div class="form-header">
              <h2>${isMentorship ? "Inquire About Mentorship" : "Discuss Your Project"}</h2>
              <p>Direct developer consultation with fast turnaround</p>
            </div>
            <div class="direct-action-block">
              <a href="${SITE.socials.linkedin}" target="_blank" rel="noopener noreferrer" class="btn-fast-linkedin">
                ${icons.use("fab fa-linkedin-in")} Connect on LinkedIn
              </a>
            </div>
            <div class="form-divider">Or Send An Inquiry</div>
            <form
              id="service-inquiry-form"
              class="service-inquiry-form"
              data-service-title="${esc(service.title)}"
              data-service-category="${esc(service.category)}"
              toolname="request_service_quote"
              tooldescription="Request project scope, timeline, or hiring availability for ${esc(service.title)} from Ramanand Kumar."
            >
              <div class="form-group">
                <label for="inquiry-name">${icons.use("fas fa-user")} Full Name <span class="required">*</span></label>
                <input type="text" id="inquiry-name" name="Name" placeholder="Your name" required />
              </div>
              <div class="form-group">
                <label for="inquiry-email">${icons.use("fas fa-envelope")} Email Address <span class="required">*</span></label>
                <input type="email" id="inquiry-email" name="Email" placeholder="name@example.com" required />
              </div>
              <div class="form-group">
                <label for="inquiry-phone">${icons.use("fab fa-linkedin-in")} LinkedIn Profile / Phone <span class="optional">(Optional)</span></label>
                <input type="text" id="inquiry-phone" name="Phone" placeholder="https://linkedin.com/in/... or phone" />
              </div>
              <div class="form-group">
                <label for="inquiry-message">${icons.use("fas fa-comment-dots")} Project Brief / Query <span class="required">*</span></label>
                <textarea id="inquiry-message" name="Message" rows="4" placeholder="Briefly describe your requirements..." required></textarea>
              </div>
              <button type="submit" class="submit-button">
                ${icons.use("fas fa-paper-plane")}
                <span id="submit-button-text">${isMentorship ? "Send Inquiry" : "Send Project Inquiry"}</span>
              </button>
              <p class="form-note">${icons.use("fas fa-shield-halved")} 24h Response Time · Direct Developer Reply</p>
            </form>
          </div>
        </aside>
      </div>
    </div>`;

  const extraBottomHtml = `
    <div id="toast-message" class="toast-message" role="status" aria-live="polite">
      ${icons.use("fas fa-check-circle")}
      <span id="toast-text">Message sent successfully!</span>
    </div>`;

  return wrapDocument({
    title: `${service.title} — ${SITE.name}`,
    description: service.seoDescription || service.description,
    canonicalUrl: `${SITE.origin}${service.url}`,
    markdownUrl: `${SITE.origin}/services/${service.slug}.md`,
    schema: buildServiceDetailSchema(service),
    inlineCss,
    icons,
    headerHtml,
    mainHtml,
    footerHtml: renderFooter(icons),
    extraBottomHtml,
  });
}

export function renderBlogIndexPage(inlineCss) {
  const icons = new IconCollector();
  const headerHtml = renderHeader(icons, { isHome: false, activeNav: "blog" });

  const mainHtml = `
    <div class="page-wrapper">
      <nav class="page-breadcrumb" aria-label="Breadcrumb">
        <a href="/">${icons.use("fas fa-house")} Home</a>
        <span aria-hidden="true">/</span>
        <span>Blog</span>
      </nav>
      <div class="page-hero-card">
        <span class="about-eyebrow">Technical Articles &amp; Architecture Notes</span>
        <h1>Engineering Blog by ${esc(SITE.name)}</h1>
        <p class="page-hero-lead">
          Practical guides grounded in production builds: RAG knowledge engines, tool-calling AI agents, Flutter clean architecture, privacy-first Android utilities, MediaPipe computer vision, and Technical SEO / GEO.
        </p>
      </div>
      <div class="blog-grid">
        ${[...BLOG_POSTS].reverse().map((post) => {
          const wc = wordCountOfPost(post);
          const mins = Math.max(2, Math.ceil(wc / 200));
          return `
          <article class="blog-card">
            <div class="blog-card-meta">
              <span class="blog-category-pill">${esc(post.category)}</span>
              <span>${esc(post.datePublished)} · ${mins} min read · ${wc} words</span>
            </div>
            <h2><a href="/blog/${esc(post.slug)}/">${esc(post.title)}</a></h2>
            <p>${esc(post.description)}</p>
            <a href="/blog/${esc(post.slug)}/" class="blog-read-more" aria-label="Read article: ${esc(post.title)}">
              Read article ${icons.use("fas fa-arrow-right")}
            </a>
          </article>`;
        }).join("")}
      </div>
    </div>`;

  return wrapDocument({
    title: `Engineering Blog — AI, Flutter & Web | ${SITE.name}`,
    description:
      "Technical articles by Ramanand Kumar on RAG pipelines, AI agents, Flutter clean architecture, privacy-first Android apps, MediaPipe vision & SaaS web.",
    canonicalUrl: `${SITE.origin}/blog/`,
    markdownUrl: `${SITE.origin}/blog.md`,
    schema: buildBlogIndexSchema(),
    inlineCss,
    icons,
    headerHtml,
    mainHtml,
    footerHtml: renderFooter(icons),
  });
}

export function renderBlogPostPage(post, inlineCss) {
  const icons = new IconCollector();
  const headerHtml = renderHeader(icons, { isHome: false, activeNav: "blog" });
  const wc = wordCountOfPost(post);
  const mins = Math.max(2, Math.ceil(wc / 200));

  const relatedServices = ALL_SERVICES.filter((s) =>
    (post.relatedServices || []).includes(s.slug)
  );
  const relatedProjects = PROJECTS.filter((p) =>
    (post.relatedProjects || []).includes(p.slug)
  );

  const mainHtml = `
    <div class="page-wrapper">
      <article class="article-layout">
        <nav class="page-breadcrumb" aria-label="Breadcrumb">
          <a href="/">${icons.use("fas fa-house")} Home</a>
          <span aria-hidden="true">/</span>
          <a href="/blog/">Blog</a>
          <span aria-hidden="true">/</span>
          <span>${esc(post.category)}</span>
        </nav>

        <header class="page-hero-card">
          <div class="blog-card-meta" style="margin-bottom:0.85rem;">
            <span class="blog-category-pill">${esc(post.category)}</span>
            <span>Published ${esc(post.datePublished)} · Updated ${esc(post.dateModified)} · ${mins} min read · ${wc} words</span>
          </div>
          <h1>${esc(post.title)}</h1>
          <p class="page-hero-lead">${esc(post.description)}</p>
          <div style="margin-top:1rem;display:flex;gap:0.5rem;flex-wrap:wrap;">
            ${post.tags.map((t) => `<span class="service-feature-tag">${esc(t)}</span>`).join("")}
          </div>
        </header>

        <div class="article-body">
          ${post.sections
            .map(
              (sec) => `
            <section class="article-section">
              <h2>${esc(sec.heading)}</h2>
              ${(sec.paragraphs || []).map((p) => `<p>${esc(p)}</p>`).join("")}
              ${
                sec.bullets
                  ? `<ul>${sec.bullets.map((b) => `<li>${esc(b)}</li>`).join("")}</ul>`
                  : ""
              }
            </section>`
            )
            .join("")}

          ${
            relatedProjects.length || relatedServices.length
              ? `<section class="article-section">
                   <h2>Related Projects &amp; Services</h2>
                   <ul>
                     ${relatedProjects
                       .map(
                         (p) =>
                           `<li><strong>Project:</strong> <a href="${esc(p.url)}" style="color:var(--main-color);font-weight:600;">${esc(p.title)}</a> — ${esc(p.result || p.desc)}</li>`
                       )
                       .join("")}
                     ${relatedServices
                       .map(
                         (s) =>
                           `<li><strong>Service:</strong> <a href="${esc(s.url)}" style="color:var(--main-color);font-weight:600;">${esc(s.title)}</a> — ${esc(s.deliveryTime || s.duration)}</li>`
                       )
                       .join("")}
                   </ul>
                 </section>`
              : ""
          }

          <section class="article-section">
            <h2>About the Author</h2>
            <p>
              Written by <strong>${esc(SITE.name)} (${esc(SITE.brand)})</strong> — AI Engineer, Flutter Mobile Developer, and Full-Stack Web Developer in ${esc(SITE.locationShort)}.
              Need help shipping a similar system? <a href="/contact/" style="color:var(--main-color);font-weight:700;">Start a conversation</a> or view <a href="/projects/" style="color:var(--main-color);font-weight:700;">all ${PROJECTS.length} shipped projects</a>.
            </p>
          </section>
        </div>
      </article>
    </div>`;

  return wrapDocument({
    title: post.seoTitle || `${post.title} | ${SITE.name}`,
    description: post.seoDescription || post.description,
    canonicalUrl: `${SITE.origin}/blog/${post.slug}/`,
    markdownUrl: `${SITE.origin}/blog/${post.slug}.md`,
    ogType: "article",
    schema: buildBlogPostSchema(post),
    inlineCss,
    icons,
    headerHtml,
    mainHtml,
    footerHtml: renderFooter(icons),
  });
}

export function renderContactPage(inlineCss) {
  const icons = new IconCollector();
  const headerHtml = renderHeader(icons, { isHome: false, activeNav: "contact" });

  const mainHtml = `
    <div class="page-wrapper">
      <nav class="page-breadcrumb" aria-label="Breadcrumb">
        <a href="/">${icons.use("fas fa-house")} Home</a>
        <span aria-hidden="true">/</span>
        <span>Contact</span>
      </nav>
      <div class="page-hero-card">
        <span class="about-eyebrow">Available for Remote Projects &amp; Roles</span>
        <h1>Contact ${esc(SITE.name)} (${esc(SITE.brand)})</h1>
        <p class="page-hero-lead">
          Reach out for AI agent systems, private RAG pipelines, Flutter/Android mobile apps, React/Node full-stack builds, Python automation, or 1-on-1 mentorship.
        </p>
      </div>
      ${renderContactSection(icons, { headingTag: "none" })}
      ${renderFaqSection(icons, FAQ_ITEMS)}
    </div>`;

  return wrapDocument({
    title: `Contact ${SITE.name} — Hire for AI, Flutter & Web`,
    description:
      "Contact Ramanand Kumar (RamaScript) for freelance AI engineering, RAG systems, Flutter mobile apps, and full-stack web projects. Fast 24-hour response.",
    canonicalUrl: `${SITE.origin}/contact/`,
    markdownUrl: `${SITE.origin}/contact.md`,
    schema: buildContactSchema(),
    inlineCss,
    icons,
    headerHtml,
    mainHtml,
    footerHtml: renderFooter(icons),
  });
}

export function renderHirePage(inlineCss) {
  const icons = new IconCollector();
  const headerHtml = renderHeader(icons, { isHome: false, activeNav: "services" });

  const matrix = [
    {
      need: "Custom AI Agent or WhatsApp / Web Support Chatbot",
      stack: "OpenAI GPT-4o, Anthropic Claude, Google Gemini, Tool Calling, Webhooks",
      timeline: "2–4 weeks",
      proof: "AI Agents & RAG Workflows · Multi-turn memory & CRM handoff",
      href: "/services/ai-agents-custom-chatbots/",
      cta: "AI Agent Scope",
    },
    {
      need: "Private AI Chatbot Over Company PDFs, Docs & Manuals (RAG)",
      stack: "RAG, Vector Embeddings, Pinecone, ChromaDB, pgvector, Guardrails",
      timeline: "2–4 weeks",
      proof: "Document parsing, source citations & isolated knowledge bases",
      href: "/services/rag-integration-knowledge-engines/",
      cta: "RAG Engine Scope",
    },
    {
      need: "Cross-Platform Mobile App (Android & iOS) + Play Store Release",
      stack: "Flutter, Dart, BLoC, Riverpod, Native Android, Firebase, Razorpay",
      timeline: "3–6 weeks",
      proof: "15+ Google Play apps: Student Sahayak, Fitlix, Brain Rot Meter, MirrorPop, Money Mirror",
      href: "/services/mobile-app-development/",
      cta: "Mobile App Scope",
    },
    {
      need: "Business Website, Corporate Platform or Full-Stack SaaS MVP",
      stack: "React, TypeScript, Node.js, REST APIs, Supabase, Firebase, Technical SEO",
      timeline: "2–5 weeks (10–15 day sprints)",
      proof: "USH Online Academy (15 days), S.K. Construction (10 days), Pro Route, Fleet Track",
      href: "/services/full-stack-web-engineering/",
      cta: "Web & SaaS Scope",
    },
    {
      need: "Data Cleaning, Web Scraping & Automated Excel/PDF Reports",
      stack: "Python, Pandas, NumPy, ETL Pipelines, Scheduled Cloud Cron",
      timeline: "1–3 weeks",
      proof: "Automated ETL & spreadsheet replacement workflows",
      href: "/services/data-analysis-python-automation/",
      cta: "Automation Scope",
    },
    {
      need: "1-on-1 Flutter, Full-Stack & System Design Mentorship",
      stack: "Flutter, React, Python, Clean Architecture, Play Store Release, DSA",
      timeline: "Flexible sprints",
      proof: "Direct 1-on-1 code reviews and production project shipping",
      href: "/services/1-on-1-full-stack-mobile-mentorship/",
      cta: "Mentorship Scope",
    },
  ];

  const mainHtml = `
    <div class="page-wrapper">
      <nav class="page-breadcrumb" aria-label="Breadcrumb">
        <a href="/">${icons.use("fas fa-house")} Home</a>
        <span aria-hidden="true">/</span>
        <span>Hire</span>
      </nav>

      <div class="page-hero-card">
        <span class="about-eyebrow">End-to-End Engineering · Remote Worldwide</span>
        <h1>Hire ${esc(SITE.name)} (${esc(SITE.brand)}) to Build Your Website, Mobile App, or AI Agent</h1>
        <p class="page-hero-lead">
          ${esc(SITE.name)} is an AI Engineer, Flutter Mobile Developer, and Full-Stack Web Developer in ${esc(SITE.locationShort)} with 2+ years of hands-on delivery, 15+ Google Play Store apps, and 20+ shipped client and personal projects.
        </p>
        <div class="about-cta-row" style="margin-top:1.5rem;margin-bottom:0;">
          <a href="/contact/" class="btn-primary">${icons.use("fas fa-paper-plane")} Start a Project Inquiry</a>
          <a href="${SITE.socials.linkedin}" target="_blank" rel="noopener noreferrer" class="btn-secondary">${icons.use("fab fa-linkedin-in")} Connect on LinkedIn</a>
          <a href="/projects/" class="btn-secondary">${icons.use("fas fa-folder-open")} Browse All ${PROJECTS.length} Projects</a>
        </div>
      </div>

      <section style="padding-bottom:2rem;" aria-labelledby="hire-matrix-heading">
        <div class="section-banner" style="padding-top:1rem;">
          <h2 id="hire-matrix-heading">What Can We Build Together?</h2>
          <p class="section-subtitle">Direct scope, tech stack, timelines, and verified proof across AI, mobile, and web engineering.</p>
        </div>
        <div class="hire-table-wrap">
          <table class="hire-matrix">
            <thead>
              <tr>
                <th>Project Need</th>
                <th>Tech Stack</th>
                <th>Typical Timeline</th>
                <th>Verified Proof &amp; Scope</th>
              </tr>
            </thead>
            <tbody>
              ${matrix
                .map(
                  (row) => `
                <tr>
                  <td><strong>${esc(row.need)}</strong></td>
                  <td>${esc(row.stack)}</td>
                  <td>${esc(row.timeline)}</td>
                  <td>
                    <div>${esc(row.proof)}</div>
                    <div style="margin-top:0.35rem;"><a href="${esc(row.href)}">${esc(row.cta)} &rarr;</a></div>
                  </td>
                </tr>`
                )
                .join("")}
            </tbody>
          </table>
        </div>
      </section>

      <section class="testimonials-section" style="padding-top:0;">
        <div class="section-banner" style="padding-top:1rem;">
          <h2>Verified Client Feedback</h2>
          <p class="section-subtitle">Reviews from founders and product owners who shipped web and mobile platforms with ${esc(SITE.name)}.</p>
        </div>
        <div class="blog-grid">
          ${TESTIMONIALS.map(
            (t) => `
            <article class="testimonial-card" style="flex:none;">
              <div class="testimonial-stars" role="img" aria-label="5 out of 5 stars">
                ${Array.from({ length: 5 }, () => icons.use("fas fa-star")).join("")}
              </div>
              <p class="testimonial-text">"${esc(t.text)}"</p>
              <div class="testimonial-author">
                <div class="testimonial-avatar">${icons.use(t.icon)}</div>
                <div class="testimonial-author-info">
                  <h3>${esc(t.name)}</h3>
                  <p>${esc(t.role)}</p>
                </div>
              </div>
            </article>`
          ).join("")}
        </div>
      </section>

      ${renderFaqSection(icons, FAQ_ITEMS)}
    </div>`;

  return wrapDocument({
    title: `Hire ${SITE.name} — AI Agents, Flutter & Web Developer`,
    description:
      "Hire Ramanand Kumar (RamaScript) for custom AI agents, WhatsApp RAG chatbots, Flutter & Android mobile apps (15+ on Google Play), and fast web SaaS.",
    canonicalUrl: `${SITE.origin}/hire/`,
    markdownUrl: `${SITE.origin}/hire.md`,
    schema: buildHireSchema(),
    inlineCss,
    icons,
    headerHtml,
    mainHtml,
    footerHtml: renderFooter(icons),
  });
}

export function renderLegacyServiceDetailPage(inlineCss) {
  const icons = new IconCollector();
  const headerHtml = renderHeader(icons, { isHome: false, activeNav: "services" });

  const catalog = ALL_SERVICES.map((s) => ({ title: s.title, url: s.url }));

  const mainHtml = `
    <div class="page-wrapper">
      <div class="page-hero-card">
        <span class="about-eyebrow">Service Directory</span>
        <h1>Engineering &amp; Mentorship Services</h1>
        <p class="page-hero-lead">Select any service below to view full scope, deliverables, and timelines.</p>
        <div class="section-footer-cta" style="justify-content:flex-start;margin-top:1.5rem;">
          ${ALL_SERVICES.map(
            (s) =>
              `<a href="${esc(s.url)}" class="btn-secondary">${icons.use(s.icon)} ${esc(s.title)}</a>`
          ).join("")}
        </div>
      </div>
    </div>
    <script id="services-catalog-data" type="application/json">${JSON.stringify(catalog)}</script>`;

  return wrapDocument({
    title: `Service Details — ${SITE.name} | ${SITE.brand}`,
    description:
      "Browse freelance AI engineering, RAG systems, Flutter mobile apps, full-stack web development, Python automation, and 1-on-1 mentorship services.",
    canonicalUrl: `${SITE.origin}/services/`,
    robots: "noindex, follow",
    inlineCss,
    icons,
    headerHtml,
    mainHtml,
    footerHtml: renderFooter(icons),
  });
}

export function render404Page(inlineCss) {
  const icons = new IconCollector();
  const headerHtml = renderHeader(icons, { isHome: false, activeNav: "" });

  const mainHtml = `
    <div class="page-wrapper">
      <div class="page-hero-card" style="text-align:center;max-width:720px;margin:2rem auto;">
        <span class="about-eyebrow">404 · Page Not Found</span>
        <h1>We couldn't find that page</h1>
        <p class="page-hero-lead" style="margin:0 auto 1.75rem;">
          The link may have moved to our new static portfolio routes. Explore the sections below to jump right back in.
        </p>
        <div class="section-footer-cta">
          <a href="/" class="btn-primary">${icons.use("fas fa-house")} Back to Home</a>
          <a href="/projects/" class="btn-secondary">${icons.use("fas fa-folder-open")} All Projects</a>
          <a href="/services/" class="btn-secondary">${icons.use("fas fa-briefcase")} Services</a>
          <a href="/blog/" class="btn-secondary">${icons.use("fas fa-newspaper")} Blog</a>
          <a href="/contact/" class="btn-secondary">${icons.use("fas fa-envelope")} Contact</a>
        </div>
      </div>
    </div>`;

  return wrapDocument({
    title: `404 Page Not Found — ${SITE.name} | ${SITE.brand}`,
    description:
      "The requested page was not found on ramascript.com. Explore projects, AI engineering services, Flutter apps, and contact Ramanand Kumar (RamaScript).",
    canonicalUrl: `${SITE.origin}/`,
    robots: "noindex, nofollow",
    inlineCss,
    icons,
    headerHtml,
    mainHtml,
    footerHtml: renderFooter(icons),
  });
}
