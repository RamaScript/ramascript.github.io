# Technical SEO, AI/GEO (llms.txt), and 100/100 Core Web Vitals on GitHub Pages
> https://ramascript.com/blog/technical-seo-and-geo-for-developer-portfolios/

- Author: Ramanand Kumar (RamaScript)
- Category: Web Performance & SEO
- Published: 2026-11-12 | Updated: 2026-12-08 | Word count: 221
- Tags: Technical SEO, GEO, llms.txt, JSON-LD, Core Web Vitals, GitHub Pages

How ramascript.com pairs static HTML prerendering, @graph JSON-LD structured data, WebP optimization, inline SVG icons, and llms.txt / Markdown mirrors to excel in Google Search and AI answer engines.

## Why Client-Only JavaScript Portfolios Lose Search & AI Visibility
Many developer portfolios render projects, skills, and services exclusively inside client-side JavaScript after page load. When search crawlers, curl, or AI retrieval bots inspect the initial HTML, they receive empty container divs—missing project case studies, service deliverables, and structured metadata.

## Static Prerendering + Rich @graph JSON-LD
Generating static HTML per route (/about/, /projects/, /services/, /blog/, /contact/, plus individual project, service, and article pages) ensures every crawler sees complete semantic headings, internal links, Open Graph previews, and validated Schema.org @graph entities (Person, WebSite, ProfilePage, CollectionPage, SoftwareApplication, Service, BlogPosting, BreadcrumbList, FAQPage).

## Making Sites Machine-Readable for ChatGPT, Perplexity, Claude, and Gemini (GEO)
Answer engines increasingly consume structured summaries alongside HTML:
- Serve /llms.txt following the official specification with structured Markdown links to core dossiers, projects, services, and articles.
- Publish /llms-full.txt and /ai-catalog.json alongside clean .md mirrors linked via <link rel="alternate" type="text/markdown">.
- Optimize Core Web Vitals aggressively: convert multi-megabyte logos to sized .webp, inline only used SVG icons instead of megabyte icon fonts, self-host variable WOFF2 fonts, eliminate forced reflows, and enforce WCAG AA contrast everywhere.
