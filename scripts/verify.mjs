import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const DIST = path.join(ROOT, "dist");
const ORIGIN = "https://ramascript.com";

function read(base, rel) {
  const p = path.join(base, rel);
  assert.ok(fs.existsSync(p), `Missing required file: ${path.relative(ROOT, p)}`);
  return fs.readFileSync(p, "utf8");
}

function collectHtmlFiles(baseDir) {
  const results = [];
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (["res", "assets", "dist", "node_modules", ".git", "src", "scripts"].includes(entry.name)) continue;
        walk(full);
      } else if (entry.name.endsWith(".html")) {
        results.push(path.relative(baseDir, full));
      }
    }
  }
  walk(baseDir);
  return results.sort();
}

function testBuildBase(base, label) {
  console.log(`\nChecking ${label} (${base})...`);

  // 1. CNAME & .nojekyll
  const cname = read(base, "CNAME").trim();
  assert.equal(cname, "ramascript.com", `${label}: CNAME must be ramascript.com`);
  assert.ok(fs.existsSync(path.join(base, ".nojekyll")), `${label}: .nojekyll missing`);

  // 2. robots.txt, manifest.webmanifest, llms.txt, llms-full.txt, ai-catalog.json, sitemap.xml
  const robots = read(base, "robots.txt");
  assert.match(robots, /Sitemap:\s*https:\/\/ramascript\.com\/sitemap\.xml/);

  const manifest = JSON.parse(read(base, "manifest.webmanifest"));
  assert.equal(manifest.start_url, "/");
  assert.ok(manifest.icons.length >= 2);
  for (const ic of manifest.icons) {
    assert.ok(fs.existsSync(path.join(base, ic.src.replace(/^\//, ""))), `Missing manifest icon ${ic.src}`);
  }

  const llms = read(base, "llms.txt");
  assert.ok(llms.startsWith("# "), "llms.txt must start with H1");
  assert.match(llms, /\[[^\]]+\]\(https:\/\/ramascript\.com\/[^)]+\)/, "llms.txt must contain markdown links");
  assert.ok(!llms.includes("www.ramascript.com"), "llms.txt must not reference www.");

  const llmsFull = read(base, "llms-full.txt");
  assert.ok(llmsFull.length > 5000, "llms-full.txt should be comprehensive");

  const aiCatalog = JSON.parse(read(base, "ai-catalog.json"));
  assert.equal(aiCatalog.canonicalOrigin, ORIGIN);
  assert.equal(aiCatalog.projects.length, 35);
  assert.equal(aiCatalog.services.length, 6);
  assert.equal(aiCatalog.blog.length, 12);
  assert.ok(aiCatalog.faq.length >= 10);
  assert.ok(Array.isArray(aiCatalog.idealEngagements) && aiCatalog.idealEngagements.length >= 5);

  const ardManifest = JSON.parse(read(base, ".well-known/ard.json"));
  assert.ok(Array.isArray(ardManifest.entries) && ardManifest.entries.length >= 3, "ard.json missing entries");
  for (const entry of ardManifest.entries) {
    assert.match(entry.identifier, /^urn:air:ramascript\.com:/, `Invalid ARD URN ${entry.identifier}`);
    assert.ok(
      Array.isArray(entry.representativeQueries) &&
        entry.representativeQueries.length >= 2 &&
        entry.representativeQueries.length <= 5,
      `ARD entry ${entry.identifier} must have 2-5 representativeQueries`
    );
  }

  const rss = read(base, "rss.xml");
  assert.match(rss, /<rss version="2\.0"/);
  assert.match(rss, /https:\/\/ramascript\.com\/blog\/hire-ai-agent-chatbot-developer-guide\//);

  // 3. 404.html (noindex) & legacy service-detail.html (noindex)
  const html404 = read(base, "404.html");
  assert.match(html404, /<meta\s+name="robots"\s+content="noindex/i, "404.html must be noindex");
  assert.ok(!/<link\s+rel="canonical"/i.test(html404), "404.html must not emit canonical alongside noindex");
  const legacySvc = read(base, "service-detail.html");
  assert.match(legacySvc, /<meta\s+name="robots"\s+content="noindex/i, "service-detail.html must be noindex");
  assert.ok(!/<link\s+rel="canonical"/i.test(legacySvc), "service-detail.html must not emit canonical alongside noindex");

  // 4. sitemap.xml validation
  const sitemap = read(base, "sitemap.xml");
  const locs = Array.from(sitemap.matchAll(/<loc>(.*?)<\/loc>/g), (m) => m[1]);
  assert.ok(locs.length >= 60, `Expected >=60 sitemap URLs, got ${locs.length}`);
  assert.equal(new Set(locs).size, locs.length, "Duplicate URLs in sitemap.xml");
  for (const loc of locs) {
    assert.ok(loc.startsWith(`${ORIGIN}/`), `Invalid sitemap origin: ${loc}`);
    assert.ok(!loc.includes("404"), `404 URL found in sitemap: ${loc}`);
    assert.ok(!loc.includes("service-detail"), `noindex legacy URL in sitemap: ${loc}`);
    assert.ok(loc.endsWith("/"), `Directory canonical URL must end with /: ${loc}`);
    const relHtml = loc === `${ORIGIN}/` ? "index.html" : `${loc.slice(ORIGIN.length + 1)}index.html`;
    assert.ok(fs.existsSync(path.join(base, relHtml)), `Sitemap URL missing HTML file: ${relHtml}`);
  }

  // 5. All indexable HTML pages check
  const htmlFiles = collectHtmlFiles(base);
  const canonicals = new Set();

  for (const rel of htmlFiles) {
    const html = read(base, rel);
    assert.match(html, /<meta\s+charset="UTF-8"\s*\/?>/i, `${rel}: missing charset`);
    assert.match(html, /<main\b[^>]*>/i, `${rel}: missing <main> landmark`);
    assert.match(html, /<h1\b[^>]*>[\s\S]+?<\/h1>/i, `${rel}: missing non-empty <h1>`);
    assert.match(html, /<title>[^<]+<\/title>/i, `${rel}: missing <title>`);
    assert.match(html, /<meta\s+name="description"\s+content="[^"]+"/i, `${rel}: missing meta description`);
    assert.match(html, /<meta\s+property="og:image"\s+content="https:\/\/ramascript\.com\/res\/images\/og-image\.jpg"/, `${rel}: missing 1200x630 og:image`);

    const decodeEntities = (v) =>
      v
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"');
    const titleText = decodeEntities(html.match(/<title>([^<]+)<\/title>/i)[1].trim());
    const descText = decodeEntities(
      html.match(/<meta\s+name="description"\s+content="([^"]+)"/i)[1].trim()
    );
    assert.ok(
      titleText.length >= 25 && titleText.length <= 65,
      `${rel}: title length ${titleText.length} outside [25, 65]: "${titleText}"`
    );
    assert.ok(
      descText.length >= 120 && descText.length <= 160,
      `${rel}: meta description length ${descText.length} outside Bing/SEO [120, 160]: "${descText}"`
    );

    if (rel === "404.html" || rel === "service-detail.html") continue;

    // Canonical URL checks
    const canMatch = html.match(/<link\s+rel="canonical"\s+href="([^"]+)"/i);
    assert.ok(canMatch, `${rel}: missing canonical`);
    const canonical = canMatch[1];
    assert.ok(canonical.startsWith(`${ORIGIN}/`), `${rel}: wrong canonical origin ${canonical}`);
    assert.ok(!canonical.includes("www."), `${rel}: canonical contains www.`);
    assert.ok(canonical.endsWith("/"), `${rel}: canonical missing trailing slash ${canonical}`);
    assert.ok(!canonicals.has(canonical), `Duplicate canonical ${canonical}`);
    canonicals.add(canonical);

    // Markdown alternate link check
    const mdMatch = html.match(/<link\s+rel="alternate"\s+type="text\/markdown"\s+href="([^"]+)"/i);
    assert.ok(mdMatch, `${rel}: missing alternate markdown link`);
    const mdRel = mdMatch[1].slice(ORIGIN.length + 1);
    assert.ok(fs.existsSync(path.join(base, mdRel)), `${rel}: missing markdown mirror ${mdRel}`);

    // JSON-LD check
    const ldMatch = html.match(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/i);
    assert.ok(ldMatch, `${rel}: missing JSON-LD`);
    const parsedLd = JSON.parse(ldMatch[1]);
    assert.ok(Array.isArray(parsedLd["@graph"]) && parsedLd["@graph"].length >= 2, `${rel}: JSON-LD @graph missing`);

    // Sequential heading order check (never jump h1 -> h3 etc.)
    const headings = Array.from(html.matchAll(/<(h[1-6])\b[^>]*>/gi), (m) =>
      Number(m[1].slice(1))
    );
    assert.ok(headings.length > 0 && headings[0] === 1, `${rel}: first heading must be h1`);
    for (let i = 1; i < headings.length; i++) {
      assert.ok(
        headings[i] <= headings[i - 1] + 1,
        `${rel}: skipped heading level h${headings[i - 1]} -> h${headings[i]}`
      );
    }

    // Ensure every local img src exists and has width + height
    const imgTags = html.match(/<img\b[^>]*>/gi) || [];
    for (const tag of imgTags) {
      const srcM = tag.match(/\bsrc="([^"]+)"/i);
      assert.ok(srcM, `${rel}: img missing src`);
      const src = srcM[1];
      if (src.startsWith("/")) {
        assert.ok(fs.existsSync(path.join(base, src.slice(1))), `${rel}: missing image file ${src}`);
      }
      assert.match(tag, /\bwidth="\d+"/i, `${rel}: img ${src} missing width`);
      assert.match(tag, /\bheight="\d+"/i, `${rel}: img ${src} missing height`);
    }
  }

  console.log(`  Verified ${htmlFiles.length} HTML files, ${locs.length} sitemap URLs, CNAME, .nojekyll, llms.txt, llms-full.txt, ai-catalog.json, manifest.webmanifest.`);
}

testBuildBase(DIST, "dist/");
testBuildBase(ROOT, "root/");
console.log("\nALL AUTOMATED SEO/SCHEMA/ASSET CHECKS PASSED.");
