import fs from "node:fs";
import path from "node:path";
import * as esbuild from "esbuild";
import { SITE } from "../src/data/profile.mjs";
import { PROJECTS } from "../src/data/projects.mjs";
import { ALL_SERVICES } from "../src/data/services.mjs";
import { BLOG_POSTS } from "../src/data/blog.mjs";
import {
  generateLlmsTxt,
  generateLlmsFullTxt,
  generateAiCatalogJson,
  generateArdManifestJson,
  generateRouteMarkdown,
} from "../src/lib/markdown.mjs";
import {
  buildProjectsCatalogJson,
  renderHomePage,
  renderAboutPage,
  renderProjectsIndexPage,
  renderProjectDetailPage,
  renderServicesIndexPage,
  renderServiceDetailPage,
  renderBlogIndexPage,
  renderBlogPostPage,
  renderContactPage,
  renderHirePage,
  renderLegacyServiceDetailPage,
  render404Page,
} from "../src/lib/templates.mjs";

const ROOT = process.cwd();
const DIST = path.join(ROOT, "dist");
const BUILD_DATE = "2026-12-11";

function minifyHtml(html) {
  const preserved = [];
  const safe = html.replace(/<(script|style|textarea|pre)\b[^>]*>[\s\S]*?<\/\1>/gi, (m) => {
    preserved.push(m);
    return `__PRESERVE_${preserved.length - 1}__`;
  });
  const collapsed = safe
    .replace(/>\s+</g, "> <")
    .replace(/\n\s+/g, " ")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
  return collapsed.replace(/__PRESERVE_(\d+)__/g, (_, i) => preserved[Number(i)]);
}

function writeOut(relPath, content) {
  const out = relPath.endsWith(".html") ? minifyHtml(content) : content;
  for (const base of [DIST, ROOT]) {
    const dest = path.join(base, relPath);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, out, "utf8");
  }
}

function copyDirRecursive(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    if (entry.name === ".DS_Store") continue;
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(s, d);
    } else {
      fs.copyFileSync(s, d);
    }
  }
}

function buildRobotsTxt() {
  return `User-agent: *
Allow: /
Disallow: /res/docs/

User-agent: GPTBot
Allow: /

User-agent: OAI-SearchBot
Allow: /

User-agent: ClaudeBot
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: Google-Extended
Allow: /

Sitemap: ${SITE.origin}/sitemap.xml

# LLMs.txt — for AI crawlers and language model indexing
# ${SITE.origin}/llms.txt
# ${SITE.origin}/llms-full.txt
`;
}

function buildManifest() {
  return JSON.stringify(
    {
      name: `${SITE.name} — AI Engineer & Flutter Developer`,
      short_name: SITE.brand,
      description:
        "Portfolio of Ramanand Kumar (RamaScript): AI agents, RAG pipelines, Flutter mobile apps, and full-stack web engineering.",
      start_url: "/",
      scope: "/",
      display: "standalone",
      background_color: SITE.themeColor,
      theme_color: SITE.themeColor,
      icons: [
        { src: "/res/images/icon-192.png", sizes: "192x192", type: "image/png" },
        { src: "/res/images/icon-512.png", sizes: "512x512", type: "image/png" },
      ],
    },
    null,
    2
  );
}

function buildRssXml() {
  const escXml = (s) =>
    String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  const items = [...BLOG_POSTS]
    .reverse()
    .map((post) => {
      const url = `${SITE.origin}/blog/${post.slug}/`;
      return `    <item>
      <title>${escXml(post.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <pubDate>${new Date(post.datePublished).toUTCString()}</pubDate>
      <category>${escXml(post.category)}</category>
      <description>${escXml(post.description)}</description>
    </item>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escXml(SITE.brand)} — ${escXml(SITE.name)} Engineering Blog</title>
    <link>${SITE.origin}/blog/</link>
    <description>Engineering articles and solution guides on AI Agents, RAG pipelines, Flutter apps, Android utilities, and Full-Stack Web development.</description>
    <language>en-us</language>
    <lastBuildDate>${new Date(BUILD_DATE).toUTCString()}</lastBuildDate>
    <atom:link href="${SITE.origin}/rss.xml" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`;
}

function buildSitemapXml(urls) {
  const rows = urls
    .map(
      (u) => `  <url>
    <loc>${SITE.origin}${u.loc}</loc>
    <lastmod>${u.lastmod || BUILD_DATE}</lastmod>
    <changefreq>${u.changefreq || "monthly"}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${rows}
</urlset>
`;
}

async function run() {
  // Clean dist/ and generated route folders at root before writing
  fs.rmSync(DIST, { recursive: true, force: true });
  fs.mkdirSync(DIST, { recursive: true });
  for (const dir of ["about", "projects", "services", "blog", "contact", "hire", "assets", ".well-known"]) {
    fs.rmSync(path.join(ROOT, dir), { recursive: true, force: true });
  }

  // 1. Bundle & minify CSS and JS via esbuild
  const criticalCssRes = await esbuild.build({
    entryPoints: [path.join(ROOT, "src/styles/critical.css")],
    bundle: false,
    minify: true,
    write: false,
  });
  const inlineCss = criticalCssRes.outputFiles[0].text.trim();

  const belowCssRes = await esbuild.build({
    entryPoints: [path.join(ROOT, "src/styles/below.css")],
    bundle: false,
    minify: true,
    write: false,
  });
  const belowCss = belowCssRes.outputFiles[0].text.trim();
  writeOut("assets/below.min.css", belowCss);

  const jsResult = await esbuild.build({
    entryPoints: [path.join(ROOT, "src/client/app.js")],
    bundle: true,
    minify: true,
    target: ["es2020"],
    write: false,
  });
  const appJs = jsResult.outputFiles[0].text.trim();
  writeOut("assets/app.min.js", appJs);
  writeOut("assets/projects-catalog.json", buildProjectsCatalogJson());

  // 2. Render all HTML pages
  const sitemapUrls = [];

  writeOut("index.html", renderHomePage(inlineCss));
  sitemapUrls.push({ loc: "/", changefreq: "weekly", priority: "1.0" });

  writeOut("about/index.html", renderAboutPage(inlineCss));
  sitemapUrls.push({ loc: "/about/", changefreq: "monthly", priority: "0.85" });

  writeOut("projects/index.html", renderProjectsIndexPage(inlineCss));
  sitemapUrls.push({ loc: "/projects/", changefreq: "weekly", priority: "0.95" });

  for (const project of PROJECTS) {
    writeOut(`projects/${project.slug}/index.html`, renderProjectDetailPage(project, inlineCss));
    sitemapUrls.push({
      loc: project.url,
      changefreq: "monthly",
      priority: project.category === "client" || project.category === "personal" ? "0.85" : "0.75",
    });
  }

  writeOut("services/index.html", renderServicesIndexPage(inlineCss));
  sitemapUrls.push({ loc: "/services/", changefreq: "monthly", priority: "0.95" });

  for (const service of ALL_SERVICES) {
    writeOut(`services/${service.slug}/index.html`, renderServiceDetailPage(service, inlineCss));
    sitemapUrls.push({
      loc: service.url,
      changefreq: "monthly",
      priority: "0.85",
    });
  }

  writeOut("blog/index.html", renderBlogIndexPage(inlineCss));
  sitemapUrls.push({ loc: "/blog/", changefreq: "weekly", priority: "0.90" });

  for (const post of BLOG_POSTS) {
    writeOut(`blog/${post.slug}/index.html`, renderBlogPostPage(post, inlineCss));
    sitemapUrls.push({
      loc: `/blog/${post.slug}/`,
      lastmod: post.dateModified,
      changefreq: "monthly",
      priority: "0.80",
    });
  }

  writeOut("contact/index.html", renderContactPage(inlineCss));
  sitemapUrls.push({ loc: "/contact/", changefreq: "monthly", priority: "0.85" });

  writeOut("hire/index.html", renderHirePage(inlineCss));
  sitemapUrls.push({ loc: "/hire/", changefreq: "weekly", priority: "0.95" });

  // Non-indexed utility / legacy / 404 pages (NOT added to sitemap.xml)
  writeOut("service-detail.html", renderLegacyServiceDetailPage(inlineCss));
  writeOut("404.html", render404Page(inlineCss));

  // 3. AI / GEO & SEO artifacts
  writeOut("llms.txt", generateLlmsTxt());
  writeOut("llms-full.txt", generateLlmsFullTxt());
  writeOut("ai-catalog.json", generateAiCatalogJson());
  writeOut(".well-known/ard.json", generateArdManifestJson(BUILD_DATE));
  writeOut("rss.xml", buildRssXml());

  for (const [mdPath, mdContent] of generateRouteMarkdown().entries()) {
    writeOut(mdPath, mdContent);
  }

  writeOut("robots.txt", buildRobotsTxt());
  writeOut("manifest.webmanifest", buildManifest());
  writeOut("sitemap.xml", buildSitemapXml(sitemapUrls));

  // 4. Preserve CNAME & .nojekyll in both root and dist/
  const cnameContent = fs.readFileSync(path.join(ROOT, "CNAME"), "utf8");
  fs.writeFileSync(path.join(DIST, "CNAME"), cnameContent, "utf8");
  writeOut(".nojekyll", "");

  // 5. Copy res/ into dist/res/
  copyDirRecursive(path.join(ROOT, "res"), path.join(DIST, "res"));

  console.log(
    `Build complete: ${sitemapUrls.length} indexable routes, CSS=${(inlineCss.length / 1024).toFixed(1)}KB, JS=${(appJs.length / 1024).toFixed(1)}KB`
  );
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
