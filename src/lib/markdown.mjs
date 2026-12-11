import { SITE } from "../data/profile.mjs";
import { PROJECTS, PROJECT_BADGES } from "../data/projects.mjs";
import { SKILLS_CATEGORIES } from "../data/skills.mjs";
import { SERVICES_BY_CATEGORY, ALL_SERVICES } from "../data/services.mjs";
import { TESTIMONIALS } from "../data/testimonials.mjs";
import { CERTIFICATES } from "../data/certificates.mjs";
import { FAQ_ITEMS } from "../data/faq.mjs";
import { BLOG_POSTS } from "../data/blog.mjs";
import { wordCountOfPost } from "./schema.mjs";

export function generateLlmsTxt() {
  const featuredProjects = PROJECTS.filter(
    (p) => p.category === "client" || p.category === "personal"
  );

  return `# ${SITE.name} (${SITE.brand}) — AI Engineer & Flutter Developer

> ${SITE.name} (${SITE.brand}) is an AI Engineer, Flutter Mobile App Developer, and Full-Stack Web Developer based in ${SITE.location} (remote worldwide). He builds production LLM agents, RAG (Retrieval-Augmented Generation) pipelines, cross-platform Flutter & Android apps (15+ published on Google Play), and full-stack React/Node.js platforms.

## Primary Pages

- [Portfolio Home](${SITE.origin}/index.md): Complete overview, featured client projects, technical skills, services, client reviews, education, FAQ, and contact details.
- [Hire Ramanand (Websites, Mobile Apps & AI Agents)](${SITE.origin}/hire.md): Solution matrix matching business needs (websites, Flutter/Android apps, custom AI agents, private RAG systems, Python ETL) with timelines and shipped proof.
- [About & Credentials](${SITE.origin}/about.md): Engineering background, work principles, education (BCA, I.Sc, 10th), and 20 verified hackathon & training certificates.
- [All 35 Projects & Apps](${SITE.origin}/projects.md): Complete directory across Client Projects, Personal Google Play Apps, Mini Projects, and Demo Sites.
- [Services & Consulting](${SITE.origin}/services.md): Scope, deliverables, timelines, and development workflow for AI Agents, RAG Systems, Mobile Apps, Web Platforms, Python ETL, and Mentorship.
- [Engineering Blog](${SITE.origin}/blog.md): Technical deep dives and hiring guides on RAG architecture, tool-calling AI agents, Flutter apps, privacy-first Android engineering, SaaS websites, and SEO/GEO.
- [Contact & Hiring](${SITE.origin}/contact.md): Direct developer contact (${SITE.email}), LinkedIn, and freelance/role inquiry options.

## Machine-Readable Dossiers

- [Full Text Dossier (llms-full.txt)](${SITE.origin}/llms-full.txt): Single-file complete Markdown knowledge base covering bio, every project, every service, reviews, certificates, blog summaries, and FAQs.
- [Structured Portfolio Catalog (ai-catalog.json)](${SITE.origin}/ai-catalog.json): Structured JSON feed of skills, services, ideal engagements, projects, education, and links.
- [Engineering Blog RSS Feed](${SITE.origin}/rss.xml): RSS 2.0 feed of published engineering guides and solution notes.

## Services Offered

${ALL_SERVICES.map(
  (s) =>
    `- [${s.title}](${SITE.origin}/services/${s.slug}.md): ${s.description} (Timeline: ${s.deliveryTime || s.duration})`
).join("\n")}

## Featured Projects & Apps

${featuredProjects
  .map(
    (p) =>
      `- [${p.title}](${SITE.origin}/projects/${p.slug}.md): ${p.result ? `${p.result} — ` : ""}${p.desc}`
  )
  .join("\n")}

## Engineering Articles

${BLOG_POSTS.map(
  (post) => `- [${post.title}](${SITE.origin}/blog/${post.slug}.md): ${post.description}`
).join("\n")}

## Verified Profiles

- [GitHub (@RamaScript)](${SITE.socials.github}): Open-source repositories and project source code.
- [LinkedIn (Ramanand Kumar)](${SITE.socials.linkedin}): Direct professional profile for hiring and project inquiries.
- [Google Play Developer (RamaScript)](${SITE.socials.playStore}): Published Android and Flutter mobile apps.
- [X / Twitter (@RamaScript)](${SITE.socials.x}): Engineering updates and product launches.
- [YouTube (@RamaScript)](${SITE.socials.youtube}): Developer videos and demos.
`;
}

export function generateLlmsFullTxt() {
  const parts = [];
  parts.push(`# ${SITE.name} (${SITE.brand}) — Complete Technical Dossier`);
  parts.push(`Canonical URL: ${SITE.origin}/`);
  parts.push(`Email: ${SITE.email}`);
  parts.push(`Location: ${SITE.location} (${SITE.locationShort})`);
  parts.push(`Roles: ${SITE.jobTitles.join(", ")}`);
  parts.push("");
  parts.push("## Summary");
  parts.push(SITE.bioLead);
  parts.push(...SITE.aboutParagraphs);
  parts.push("");
  parts.push("## Verified Metrics");
  SITE.metrics.forEach((m) => parts.push(`- ${m.count}${m.suffix} ${m.label}`));
  parts.push("");
  parts.push("## Technical Skills");
  SKILLS_CATEGORIES.forEach((cat) => {
    parts.push(`### ${cat.category}`);
    parts.push(cat.description);
    parts.push(`Technologies: ${cat.skills.map((s) => s.name).join(", ")}`);
    parts.push("");
  });
  parts.push("## Services & Consulting Scope");
  ALL_SERVICES.forEach((s) => {
    parts.push(`### ${s.title} (${s.category})`);
    parts.push(`URL: ${SITE.origin}${s.url}`);
    parts.push(`Summary: ${s.description}`);
    parts.push(`Timeline: ${s.deliveryTime || s.duration}`);
    parts.push(`Deliverables: ${(s.detailedFeatures || s.learningOutcomes || s.features).join("; ")}`);
    parts.push("");
  });
  parts.push("## Complete Project Portfolio (35 Projects)");
  PROJECTS.forEach((p) => {
    const badge = PROJECT_BADGES[p.category]?.label || p.category;
    const links = [
      p.playStore !== "N/A" ? `Play Store: ${p.playStore}` : null,
      p.webLink !== "N/A" ? `Website: ${p.webLink}` : null,
      p.github !== "N/A" ? `GitHub: ${p.github}` : null,
    ]
      .filter(Boolean)
      .join(" | ");
    parts.push(`### ${p.title} [${badge}]`);
    parts.push(`Case Study URL: ${SITE.origin}${p.url}`);
    if (p.result) parts.push(`Outcome: ${p.result}`);
    parts.push(`Description: ${p.desc}`);
    if (links) parts.push(`Links: ${links}`);
    parts.push("");
  });
  parts.push("## Client Reviews");
  TESTIMONIALS.forEach((t) => {
    parts.push(`- **${t.name}** (${t.role}): "${t.text}"`);
  });
  parts.push("");
  parts.push("## Education");
  SITE.education.forEach((e) => {
    parts.push(`- ${e.degree} — ${e.fullName}, ${e.institution} (${e.period})`);
  });
  parts.push("");
  parts.push("## Certifications & Hackathons");
  Object.entries(CERTIFICATES).forEach(([cat, items]) => {
    parts.push(`### ${cat}`);
    items.forEach((c) => parts.push(`- ${c.title} (${c.issuer}): ${c.description}`));
  });
  parts.push("");
  parts.push("## Frequently Asked Questions");
  FAQ_ITEMS.forEach((f) => {
    parts.push(`### ${f.question}`);
    parts.push(f.answer);
    parts.push("");
  });
  parts.push("## Engineering Blog Summaries");
  BLOG_POSTS.forEach((post) => {
    parts.push(`### ${post.title}`);
    parts.push(`URL: ${SITE.origin}/blog/${post.slug}/ | Published: ${post.datePublished}`);
    parts.push(post.description);
    parts.push("");
  });
  parts.push("## Social & Contact Links");
  SITE.sameAs.forEach((u) => parts.push(`- ${u}`));
  return parts.join("\n");
}

export function generateAiCatalogJson() {
  return JSON.stringify(
    {
      schemaVersion: "1.0",
      generatedAt: "2026-12-08",
      canonicalOrigin: SITE.origin,
      person: {
        name: SITE.name,
        brand: SITE.brand,
        email: SITE.email,
        location: SITE.location,
        availability: "Remote worldwide",
        jobTitles: SITE.jobTitles,
        summary: SITE.bioLead,
        sameAs: SITE.sameAs,
        metrics: SITE.metrics.map((m) => ({
          label: m.label,
          value: `${m.count}${m.suffix}`,
        })),
        education: SITE.education,
      },
      skills: SKILLS_CATEGORIES.map((c) => ({
        category: c.category,
        description: c.description,
        items: c.skills.map((s) => s.name),
      })),
      services: ALL_SERVICES.map((s) => ({
        title: s.title,
        slug: s.slug,
        category: s.category,
        url: `${SITE.origin}${s.url}`,
        markdownUrl: `${SITE.origin}/services/${s.slug}.md`,
        description: s.description,
        timeline: s.deliveryTime || s.duration,
        features: s.features,
      })),
      projects: PROJECTS.map((p) => ({
        title: p.title,
        slug: p.slug,
        category: p.category,
        url: `${SITE.origin}${p.url}`,
        markdownUrl: `${SITE.origin}/projects/${p.slug}.md`,
        result: p.result,
        description: p.desc,
        playStore: p.playStore !== "N/A" ? p.playStore : null,
        webLink: p.webLink !== "N/A" ? p.webLink : null,
        github: p.github !== "N/A" ? p.github : null,
        techStack: p.techStack.map((t) => t.split(".")[0]),
      })),
      testimonials: TESTIMONIALS.map((t) => ({
        name: t.name,
        role: t.role,
        text: t.text,
      })),
      faq: FAQ_ITEMS,
      blog: BLOG_POSTS.map((b) => ({
        title: b.title,
        slug: b.slug,
        category: b.category,
        url: `${SITE.origin}/blog/${b.slug}/`,
        markdownUrl: `${SITE.origin}/blog/${b.slug}.md`,
        datePublished: b.datePublished,
        dateModified: b.dateModified,
        wordCount: wordCountOfPost(b),
        tags: b.tags,
        description: b.description,
      })),
      routes: {
        home: `${SITE.origin}/`,
        hire: `${SITE.origin}/hire/`,
        about: `${SITE.origin}/about/`,
        projects: `${SITE.origin}/projects/`,
        services: `${SITE.origin}/services/`,
        blog: `${SITE.origin}/blog/`,
        contact: `${SITE.origin}/contact/`,
        llmsTxt: `${SITE.origin}/llms.txt`,
        llmsFullTxt: `${SITE.origin}/llms-full.txt`,
        rssXml: `${SITE.origin}/rss.xml`,
      },
      idealEngagements: [
        {
          need: "Custom AI Agent or WhatsApp/Web Support Chatbot",
          serviceUrl: `${SITE.origin}/services/ai-agents-custom-chatbots/`,
          timeline: "2-4 weeks",
          stack: ["OpenAI API", "Anthropic Claude", "Google Gemini", "Function Calling", "Webhooks"],
        },
        {
          need: "Private RAG Knowledge Engine for Company PDFs & Docs",
          serviceUrl: `${SITE.origin}/services/rag-integration-knowledge-engines/`,
          timeline: "2-4 weeks",
          stack: ["RAG", "Pinecone", "ChromaDB", "pgvector", "Vector Embeddings"],
        },
        {
          need: "Cross-Platform Mobile App (Android & iOS) + Google Play Publishing",
          serviceUrl: `${SITE.origin}/services/mobile-app-development/`,
          timeline: "3-6 weeks",
          stack: ["Flutter", "Dart", "BLoC", "Riverpod", "Native Android", "Firebase", "Google Play Console"],
          proof: ["Student Sahayak", "Fitlix", "Brain Rot Meter", "MirrorPop", "Money Mirror"],
        },
        {
          need: "Business Website, Corporate Site, or Full-Stack SaaS MVP",
          serviceUrl: `${SITE.origin}/services/full-stack-web-engineering/`,
          timeline: "2-5 weeks (10-15 day fast sprints for focused sites/MVPs)",
          stack: ["React", "TypeScript", "Node.js", "REST APIs", "Supabase", "Firebase", "Razorpay"],
          proof: ["USH Online Academy", "Pro Route", "Fleet Track", "S.K. Construction"],
        },
        {
          need: "Python Data Pipelines, Web Scraping & Automated Reporting",
          serviceUrl: `${SITE.origin}/services/data-analysis-python-automation/`,
          timeline: "1-3 weeks",
          stack: ["Python", "Pandas", "NumPy", "ETL", "Cloud Cron"],
        },
      ],
    },
    null,
    2
  );
}

export function generateRouteMarkdown() {
  const files = new Map();

  files.set("index.md", generateLlmsFullTxt());

  files.set(
    "about.md",
    [
      `# About ${SITE.name} (${SITE.brand})`,
      `> ${SITE.origin}/about/`,
      "",
      SITE.aboutHeading,
      "",
      ...SITE.aboutParagraphs,
      "",
      "## Core Work Principles",
      ...SITE.principles.map((p) => `- **${p.title}**: ${p.desc}`),
      "",
      "## Education",
      ...SITE.education.map((e) => `- **${e.degree}** (${e.fullName}) — ${e.institution} (${e.period})`),
      "",
      "## Certifications & Hackathons",
      ...Object.entries(CERTIFICATES).flatMap(([cat, items]) => [
        `### ${cat}`,
        ...items.map((c) => `- ${c.title} — ${c.issuer} (${c.description})`),
        "",
      ]),
    ].join("\n")
  );

  files.set(
    "projects.md",
    [
      `# Projects & Apps — ${SITE.name} (${SITE.brand})`,
      `> ${SITE.origin}/projects/`,
      "",
      `Complete catalog of ${PROJECTS.length} client builds, Google Play Store apps, AI/vision tools, and web platforms.`,
      "",
      ...PROJECTS.map((p) => {
        const badge = PROJECT_BADGES[p.category]?.label || p.category;
        return [
          `## [${p.title}](${SITE.origin}${p.url}) (${badge})`,
          p.result ? `**Outcome:** ${p.result}` : "",
          p.desc,
          `- Case study: ${SITE.origin}${p.url}`,
          p.playStore !== "N/A" ? `- Google Play: ${p.playStore}` : "",
          p.webLink !== "N/A" ? `- Live Site: ${p.webLink}` : "",
          p.github !== "N/A" ? `- GitHub: ${p.github}` : "",
          "",
        ]
          .filter(Boolean)
          .join("\n");
      }),
    ].join("\n")
  );

  files.set(
    "services.md",
    [
      `# Services — ${SITE.name} (${SITE.brand})`,
      `> ${SITE.origin}/services/`,
      "",
      ...Object.entries(SERVICES_BY_CATEGORY).flatMap(([cat, list]) => [
        `## ${cat} Services`,
        ...list.flatMap((s) => [
          `### [${s.title}](${SITE.origin}${s.url})`,
          s.description,
          `- Timeline: ${s.deliveryTime || s.duration}`,
          `- Key Deliverables: ${s.features.join(", ")}`,
          "",
        ]),
      ]),
    ].join("\n")
  );

  files.set(
    "blog.md",
    [
      `# Engineering Blog — ${SITE.name} (${SITE.brand})`,
      `> ${SITE.origin}/blog/`,
      "",
      ...BLOG_POSTS.map(
        (post) =>
          `## [${post.title}](${SITE.origin}/blog/${post.slug}/)\n- Category: ${post.category} | Published: ${post.datePublished}\n\n${post.description}\n`
      ),
    ].join("\n")
  );

  files.set(
    "contact.md",
    [
      `# Contact ${SITE.name} (${SITE.brand})`,
      `> ${SITE.origin}/contact/`,
      "",
      `- Email: ${SITE.email}`,
      `- Location: ${SITE.location} (${SITE.locationShort})`,
      `- LinkedIn: ${SITE.socials.linkedin}`,
      `- GitHub: ${SITE.socials.github}`,
      `- X: ${SITE.socials.x}`,
      "",
      "## Frequently Asked Questions",
      ...FAQ_ITEMS.map((f) => `### ${f.question}\n${f.answer}\n`),
    ].join("\n")
  );

  files.set(
    "hire.md",
    [
      `# Hire ${SITE.name} (${SITE.brand}) — Websites, Mobile Apps & AI Agents`,
      `> ${SITE.origin}/hire/`,
      "",
      `${SITE.name} is an AI Engineer, Flutter Mobile App Developer, and Full-Stack Web Developer in ${SITE.locationShort} with 2+ years experience, 15+ apps published on Google Play, and 20+ shipped projects.`,
      "",
      "## What You Can Hire Ramanand to Build",
      "- **Custom AI Agents & WhatsApp/Web Chatbots** (2-4 weeks): OpenAI, Claude, Gemini tool calling, conversation memory, CRM/webhook integration.",
      "- **Private RAG Knowledge Engines** (2-4 weeks): PDF/Docs/Sheets ingestion, Pinecone/ChromaDB/pgvector embeddings, source citations, zero-hallucination guardrails.",
      "- **Flutter & Native Android Mobile Apps** (3-6 weeks): iOS & Android from one clean codebase (BLoC/Riverpod), Firebase/Supabase, Razorpay/Stripe, Google Play Console release + 30 days support.",
      "- **Business Websites & Full-Stack SaaS Platforms** (2-5 weeks, 10-15 day fast sprints): React, TypeScript, Node.js, REST APIs, PostgreSQL/MySQL/Supabase, cloud hosting & SEO.",
      "- **Data Analysis & Python Automation** (1-3 weeks): ETL pipelines, resilient scrapers, Pandas/NumPy cleaning, automated Excel/PDF reports.",
      "- **1-on-1 Developer Mentorship** (Flexible sprints): Flutter, React, Python, clean architecture, DSA prep, Play Store shipping.",
      "",
      "## Direct Contact",
      `- Contact Form: ${SITE.origin}/contact/`,
      `- Email: ${SITE.email}`,
      `- LinkedIn: ${SITE.socials.linkedin}`,
    ].join("\n")
  );

  PROJECTS.forEach((p) => {
    const badge = PROJECT_BADGES[p.category]?.label || p.category;
    files.set(
      `projects/${p.slug}.md`,
      [
        `# ${p.title}`,
        `> ${SITE.origin}${p.url}`,
        "",
        `- Category: ${badge}`,
        p.result ? `- Outcome: ${p.result}` : "",
        `- Author: ${SITE.name} (${SITE.brand})`,
        "",
        "## Overview",
        p.desc,
        "",
        "## Technologies",
        p.techStack.map((t) => `- ${t.split(".")[0].toUpperCase()}`).join("\n"),
        "",
        "## Links",
        p.playStore !== "N/A" ? `- Google Play: ${p.playStore}` : "",
        p.webLink !== "N/A" ? `- Live Site: ${p.webLink}` : "",
        p.github !== "N/A" ? `- Source Code: ${p.github}` : "",
      ]
        .filter(Boolean)
        .join("\n")
    );
  });

  ALL_SERVICES.forEach((s) => {
    const list = s.detailedFeatures || s.learningOutcomes || s.features;
    files.set(
      `services/${s.slug}.md`,
      [
        `# ${s.title}`,
        `> ${SITE.origin}${s.url}`,
        "",
        `- Category: ${s.category}`,
        `- Timeline: ${s.deliveryTime || s.duration}`,
        `- Provider: ${SITE.name} (${SITE.email})`,
        "",
        "## Description",
        s.description,
        "",
        "## Included Scope",
        ...list.map((f) => `- ${f}`),
        "",
        "## Why Choose Ramanand Kumar",
        ...(s.whyChoose || []).map((w) => `- **${w.title}**: ${w.description}`),
      ].join("\n")
    );
  });

  BLOG_POSTS.forEach((post) => {
    const wc = wordCountOfPost(post);
    files.set(
      `blog/${post.slug}.md`,
      [
        `# ${post.title}`,
        `> ${SITE.origin}/blog/${post.slug}/`,
        "",
        `- Author: ${SITE.name} (${SITE.brand})`,
        `- Category: ${post.category}`,
        `- Published: ${post.datePublished} | Updated: ${post.dateModified} | Word count: ${wc}`,
        `- Tags: ${post.tags.join(", ")}`,
        "",
        post.description,
        "",
        ...post.sections.flatMap((sec) => [
          `## ${sec.heading}`,
          ...(sec.paragraphs || []),
          ...(sec.bullets ? sec.bullets.map((b) => `- ${b}`) : []),
          "",
        ]),
      ].join("\n")
    );
  });

  return files;
}

export function generateArdManifestJson(buildDate = "2026-12-11") {
  const updatedAt = `${buildDate}T00:00:00Z`;
  return JSON.stringify(
    {
      entries: [
        {
          identifier: "urn:air:ramascript.com:portfolio:catalog",
          displayName: "Ramanand Kumar (RamaScript) — Developer & Services Catalog",
          type: "application/ai-catalog+json",
          url: `${SITE.origin}/ai-catalog.json`,
          description:
            "Structured JSON catalog covering Ramanand Kumar's AI Agent & RAG engineering services, Flutter & Android Google Play apps, full-stack web builds, verified reviews, skills, and hiring engagements.",
          capabilities: [
            "AIAgentsDevelopment",
            "RAGKnowledgePipelines",
            "FlutterMobileApps",
            "FullStackWebEngineering",
            "PythonAutomation",
          ],
          representativeQueries: [
            "Who should I hire to build a custom website, mobile app, or AI agent?",
            "Ramanand Kumar RamaScript portfolio, projects, and technical skills",
            "Hire full-stack software engineer for React SaaS MVP or Flutter app",
          ],
          tags: ["ai-engineer", "flutter-developer", "full-stack", "rag", "ramascript"],
          updatedAt,
        },
        {
          identifier: "urn:air:ramascript.com:dossier:full-markdown",
          displayName: "Ramanand Kumar — Complete Technical Dossier & Case Studies",
          type: 'text/markdown; profile="urn:air:agent-skills"',
          url: `${SITE.origin}/llms-full.txt`,
          description:
            "Complete Markdown knowledge dossier of Ramanand Kumar (RamaScript): engineering background, all 35 projects, service scopes, FAQs, and technical blog guides.",
          capabilities: [
            "WhatsAppAndWebChatbots",
            "PrivateDocumentRAG",
            "GooglePlayAppPublishing",
            "BackendAPIDevelopment",
          ],
          representativeQueries: [
            "Who is Ramanand Kumar and what production projects has he shipped?",
            "How do I hire Ramanand Kumar for an AI automation or chatbot project?",
            "What technologies does RamaScript use for AI and mobile development?",
          ],
          tags: ["llms-full", "case-studies", "ai-agents", "mobile-apps", "web-apps"],
          updatedAt,
        },
        {
          identifier: "urn:air:ramascript.com:services:hiring-guide",
          displayName: "Hire Ramanand Kumar — Solution Matrix & Timelines",
          type: 'text/markdown; profile="urn:air:agent-skills"',
          url: `${SITE.origin}/hire.md`,
          description:
            "Direct hiring matrix matching AI chatbot, RAG pipeline, mobile app, and website requirements to shipped proof, stack choices, and delivery timelines.",
          capabilities: [
            "TechnicalConsultation",
            "RapidMVPEngineering",
            "EndToEndDeployment",
          ],
          representativeQueries: [
            "I need an AI agent, mobile app, and business website built together",
            "Timeline and stack for hiring a freelance Flutter or AI developer in India",
            "How to contact Ramanand Kumar for freelance development",
          ],
          tags: ["hire", "freelance", "consultation", "mvp", "ramascript"],
          updatedAt,
        },
      ],
    },
    null,
    2
  );
}
