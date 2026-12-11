import { SITE } from "../data/profile.mjs";
import { PROJECTS } from "../data/projects.mjs";
import { ALL_SERVICES } from "../data/services.mjs";
import { TESTIMONIALS } from "../data/testimonials.mjs";
import { FAQ_ITEMS } from "../data/faq.mjs";
import { BLOG_POSTS } from "../data/blog.mjs";

const PERSON_ID = `${SITE.origin}/#person`;
const WEBSITE_ID = `${SITE.origin}/#website`;

export function personNode() {
  return {
    "@type": "Person",
    "@id": PERSON_ID,
    name: SITE.name,
    givenName: "Ramanand",
    familyName: "Kumar",
    alternateName: ["Ramanand", SITE.brand, "Rama Script", "ramanand.in7"],
    url: `${SITE.origin}/`,
    mainEntityOfPage: `${SITE.origin}/`,
    brand: {
      "@type": "Brand",
      name: SITE.brand,
      url: `${SITE.origin}/`,
    },
    image: {
      "@type": "ImageObject",
      url: `${SITE.origin}/res/images/opt/hero-580.webp`,
      width: 580,
      height: 634,
    },
    email: `mailto:${SITE.email}`,
    jobTitle: SITE.jobTitles,
    description:
      "Ramanand Kumar (RamaScript) is an AI Engineer, Flutter Developer, and Full-Stack Web Developer building LLM-powered agents, RAG systems, high-performance mobile apps, and modern web platforms.",
    address: {
      "@type": "PostalAddress",
      addressLocality: "Buxar",
      addressRegion: "Bihar",
      addressCountry: SITE.country,
    },
    workLocation: {
      "@type": "Place",
      name: "Bihar, India (Remote Worldwide)",
    },
    alumniOf: SITE.education.map((edu) => ({
      "@type": "EducationalOrganization",
      name: edu.institution,
      url: edu.url,
    })),
    knowsAbout: SITE.knowsAbout,
    hasOccupation: [
      {
        "@type": "Occupation",
        name: "AI Engineer & LLM Systems Architect",
        skills: "OpenAI API, Anthropic Claude, Google Gemini, RAG, AI Agents, Pinecone, ChromaDB, pgvector, Python",
      },
      {
        "@type": "Occupation",
        name: "Flutter & Android Mobile App Developer",
        skills: "Flutter, Dart, BLoC, Riverpod, Native Android, Firebase, Google Play Console",
      },
      {
        "@type": "Occupation",
        name: "Full-Stack Web Developer",
        skills: "React, TypeScript, Node.js, REST APIs, Supabase, MySQL, Technical SEO",
      },
    ],
    makesOffer: ALL_SERVICES.map((svc) => ({
      "@type": "Offer",
      areaServed: "Worldwide",
      itemOffered: {
        "@type": "Service",
        name: svc.title,
        description: svc.description,
        url: `${SITE.origin}${svc.url}`,
      },
    })),
    sameAs: SITE.sameAs,
  };
}

export function websiteNode() {
  return {
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    name: `${SITE.brand} — ${SITE.name}`,
    alternateName: SITE.brand,
    url: `${SITE.origin}/`,
    description:
      "Official portfolio of Ramanand Kumar (RamaScript) — AI Engineer, LLM & RAG Systems Architect, Flutter Mobile Developer, and Full-Stack Engineer.",
    inLanguage: "en-US",
    publisher: { "@id": PERSON_ID },
    author: { "@id": PERSON_ID },
  };
}

export function breadcrumbNode(items) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: item.url.startsWith("http") ? item.url : `${SITE.origin}${item.url}`,
    })),
  };
}

export function faqNode(faqs = FAQ_ITEMS) {
  return {
    "@type": "FAQPage",
    mainEntity: faqs.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
}

export function projectToSchema(project) {
  const base = {
    "@type": project.schemaType || "CreativeWork",
    name: project.title,
    description: project.desc,
    url: `${SITE.origin}${project.url}`,
    image: `${SITE.origin}/${project.optImg}`,
    author: { "@id": PERSON_ID },
    creator: { "@id": PERSON_ID },
  };
  if (
    project.schemaType === "SoftwareApplication" ||
    project.schemaType === "WebApplication"
  ) {
    base.applicationCategory = project.applicationCategory || "SoftwareApplication";
    base.operatingSystem = project.operatingSystem || "Web";
    if (project.playStore && project.playStore !== "N/A") {
      base.installUrl = project.playStore;
    }
    if (project.webLink && project.webLink !== "N/A") {
      base.sameAs = project.webLink;
    }
  } else {
    if (project.webLink && project.webLink !== "N/A") {
      base.sameAs = project.webLink;
    }
  }
  return base;
}

export function serviceToSchema(service) {
  return {
    "@type": "Service",
    name: service.title,
    serviceType: service.projectType || service.category,
    description: service.description,
    url: `${SITE.origin}${service.url}`,
    provider: { "@id": PERSON_ID },
    areaServed: "Worldwide",
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: `${service.title} Deliverables`,
      itemListElement: (service.features || []).map((f) => ({
        "@type": "Offer",
        itemOffered: {
          "@type": "Service",
          name: f,
        },
      })),
    },
  };
}

export function wordCountOfPost(post) {
  const textParts = [post.title, post.description];
  for (const sec of post.sections) {
    textParts.push(sec.heading, ...(sec.paragraphs || []), ...(sec.bullets || []));
  }
  return textParts
    .join(" ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

export function buildHomeSchema() {
  const featured = PROJECTS.filter((p) => p.category === "client" || p.category === "personal").slice(0, 12);
  return {
    "@context": "https://schema.org",
    "@graph": [
      personNode(),
      websiteNode(),
      {
        "@type": "ProfilePage",
        "@id": `${SITE.origin}/#profile`,
        url: `${SITE.origin}/`,
        name: SITE.fullTitle,
        isPartOf: { "@id": WEBSITE_ID },
        mainEntity: { "@id": PERSON_ID },
        about: { "@id": PERSON_ID },
      },
      {
        "@type": "ItemList",
        name: "Featured Projects & Apps by Ramanand Kumar",
        itemListElement: featured.map((p, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          url: `${SITE.origin}${p.url}`,
          name: p.title,
        })),
      },
      {
        "@type": "OfferCatalog",
        name: "AI Engineering, Mobile App & Full-Stack Services",
        itemListElement: ALL_SERVICES.map((svc, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          item: serviceToSchema(svc),
        })),
      },
      faqNode(),
    ],
  };
}

export function buildAboutSchema() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      personNode(),
      websiteNode(),
      {
        "@type": "ProfilePage",
        url: `${SITE.origin}/about/`,
        name: `About ${SITE.name} (${SITE.brand})`,
        isPartOf: { "@id": WEBSITE_ID },
        mainEntity: { "@id": PERSON_ID },
      },
      breadcrumbNode([
        { name: "Home", url: "/" },
        { name: "About", url: "/about/" },
      ]),
    ],
  };
}

export function buildProjectsIndexSchema() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      personNode(),
      websiteNode(),
      {
        "@type": "CollectionPage",
        url: `${SITE.origin}/projects/`,
        name: `Projects & Apps — ${SITE.name}`,
        isPartOf: { "@id": WEBSITE_ID },
        about: { "@id": PERSON_ID },
        mainEntity: {
          "@type": "ItemList",
          numberOfItems: PROJECTS.length,
          itemListElement: PROJECTS.map((p, idx) => ({
            "@type": "ListItem",
            position: idx + 1,
            item: projectToSchema(p),
          })),
        },
      },
      breadcrumbNode([
        { name: "Home", url: "/" },
        { name: "Projects", url: "/projects/" },
      ]),
    ],
  };
}

export function buildProjectDetailSchema(project) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      personNode(),
      websiteNode(),
      {
        "@type": "WebPage",
        url: `${SITE.origin}${project.url}`,
        name: `${project.title} — ${SITE.name}`,
        isPartOf: { "@id": WEBSITE_ID },
        mainEntity: projectToSchema(project),
      },
      breadcrumbNode([
        { name: "Home", url: "/" },
        { name: "Projects", url: "/projects/" },
        { name: project.title, url: project.url },
      ]),
    ],
  };
}

export function buildServicesIndexSchema() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      personNode(),
      websiteNode(),
      {
        "@type": "CollectionPage",
        url: `${SITE.origin}/services/`,
        name: `Services — ${SITE.name} (${SITE.brand})`,
        isPartOf: { "@id": WEBSITE_ID },
        mainEntity: {
          "@type": "ItemList",
          itemListElement: ALL_SERVICES.map((svc, idx) => ({
            "@type": "ListItem",
            position: idx + 1,
            item: serviceToSchema(svc),
          })),
        },
      },
      faqNode(),
      breadcrumbNode([
        { name: "Home", url: "/" },
        { name: "Services", url: "/services/" },
      ]),
    ],
  };
}

export function buildServiceDetailSchema(service) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      personNode(),
      websiteNode(),
      serviceToSchema(service),
      breadcrumbNode([
        { name: "Home", url: "/" },
        { name: "Services", url: "/services/" },
        { name: service.title, url: service.url },
      ]),
    ],
  };
}

export function buildBlogIndexSchema() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      personNode(),
      websiteNode(),
      {
        "@type": "Blog",
        url: `${SITE.origin}/blog/`,
        name: `Engineering Blog — ${SITE.name} (${SITE.brand})`,
        description:
          "Technical engineering articles on AI agents, RAG pipelines, Flutter architecture, privacy-first Android engineering, MediaPipe computer vision, and full-stack development.",
        publisher: { "@id": PERSON_ID },
        isPartOf: { "@id": WEBSITE_ID },
        blogPost: BLOG_POSTS.map((post) => ({
          "@type": "BlogPosting",
          headline: post.title,
          url: `${SITE.origin}/blog/${post.slug}/`,
          datePublished: post.datePublished,
          dateModified: post.dateModified,
          author: { "@id": PERSON_ID },
        })),
      },
      breadcrumbNode([
        { name: "Home", url: "/" },
        { name: "Blog", url: "/blog/" },
      ]),
    ],
  };
}

export function buildBlogPostSchema(post) {
  const wc = wordCountOfPost(post);
  const url = `${SITE.origin}/blog/${post.slug}/`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      personNode(),
      websiteNode(),
      {
        "@type": "BlogPosting",
        mainEntityOfPage: {
          "@type": "WebPage",
          "@id": url,
        },
        headline: post.title,
        description: post.description,
        image: SITE.ogImage,
        datePublished: post.datePublished,
        dateModified: post.dateModified,
        author: { "@id": PERSON_ID },
        publisher: { "@id": PERSON_ID },
        isPartOf: { "@id": WEBSITE_ID },
        keywords: post.tags.join(", "),
        articleSection: post.category,
        wordCount: wc,
        speakable: {
          "@type": "SpeakableSpecification",
          cssSelector: ["h1", ".page-hero-lead", ".article-section h2", ".article-section p"],
        },
      },
      breadcrumbNode([
        { name: "Home", url: "/" },
        { name: "Blog", url: "/blog/" },
        { name: post.title, url: `/blog/${post.slug}/` },
      ]),
    ],
  };
}

export function buildContactSchema() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      personNode(),
      websiteNode(),
      {
        "@type": "ContactPage",
        url: `${SITE.origin}/contact/`,
        name: `Contact ${SITE.name} — Hire for AI, Mobile & Web Engineering`,
        isPartOf: { "@id": WEBSITE_ID },
        mainEntity: { "@id": PERSON_ID },
      },
      faqNode(),
      breadcrumbNode([
        { name: "Home", url: "/" },
        { name: "Contact", url: "/contact/" },
      ]),
    ],
  };
}

export function buildHireSchema() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      personNode(),
      websiteNode(),
      {
        "@type": "WebPage",
        url: `${SITE.origin}/hire/`,
        name: `Hire ${SITE.name} (${SITE.brand}) — AI Agents, Flutter Apps & Websites`,
        description:
          "Hire Ramanand Kumar (RamaScript) for custom AI agents, private RAG chatbots, cross-platform Flutter & Android apps, full-stack React/Node websites, and Python automation.",
        isPartOf: { "@id": WEBSITE_ID },
        mainEntity: { "@id": PERSON_ID },
      },
      {
        "@type": "OfferCatalog",
        name: `Freelance Engineering & Mentorship by ${SITE.name}`,
        itemListElement: ALL_SERVICES.map((svc, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          item: serviceToSchema(svc),
        })),
      },
      faqNode(),
      breadcrumbNode([
        { name: "Home", url: "/" },
        { name: "Hire", url: "/hire/" },
      ]),
    ],
  };
}
