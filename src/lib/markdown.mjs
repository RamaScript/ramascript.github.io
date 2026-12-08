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
- [About & Credentials](${SITE.origin}/about.md): Engineering background, work principles, education (BCA, I.Sc, 10th), and 20 verified hackathon & training certificates.
- [All 35 Projects & Apps](${SITE.origin}/projects.md): Complete directory across Client Projects, Personal Google Play Apps, Mini Projects, and Demo Sites.
- [Services & Consulting](${SITE.origin}/services.md): Scope, deliverables, timelines, and development workflow for AI Agents, RAG Systems, Mobile Apps, Web Platforms, Python ETL, and Mentorship.
- [Engineering Blog](${SITE.origin}/blog.md): Technical deep dives on RAG architecture, tool-calling AI agents, Flutter clean architecture, privacy-first Android apps, MediaPipe vision, and SEO/GEO.
- [Contact & Hiring](${SITE.origin}/contact.md): Direct developer contact (${SITE.email}), LinkedIn, and freelance/role inquiry options.

## Machine-Readable Dossiers

- [Full Text Dossier (llms-full.txt)](${SITE.origin}/llms-full.txt): Single-file complete Markdown knowledge base covering bio, every project, every service, reviews, certificates, blog summaries, and FAQs.
- [Structured Portfolio Catalog (ai-catalog.json)](${SITE.origin}/ai-catalog.json): Structured JSON feed of skills, services, projects, education, and links.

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
        about: `${SITE.origin}/about/`,
        projects: `${SITE.origin}/projects/`,
        services: `${SITE.origin}/services/`,
        blog: `${SITE.origin}/blog/`,
        contact: `${SITE.origin}/contact/`,
        llmsTxt: `${SITE.origin}/llms.txt`,
        llmsFullTxt: `${SITE.origin}/llms-full.txt`,
      },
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
