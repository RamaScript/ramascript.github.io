import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";

const DIST = path.resolve("dist");
const CHROME =
  process.env.CHROME_PATH ||
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const SHOT_DIR = process.env.VERIFY_SHOT_DIR || "";
const TMP_PROFILE = "/tmp/ramascript-chrome-profile";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".webmanifest": "application/manifest+json",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
};

function startServer(port) {
  const srv = http.createServer((req, res) => {
    const cleanPath = (req.url || "/").split("?")[0];
    let filePath = path.join(DIST, cleanPath);
    if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
      filePath = path.join(filePath, "index.html");
    }
    if (!fs.existsSync(filePath)) {
      res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
      res.end(fs.readFileSync(path.join(DIST, "404.html")));
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
    fs.createReadStream(filePath).pipe(res);
  });
  return new Promise((resolve) => srv.listen(port, "127.0.0.1", () => resolve(srv)));
}

async function connectCDP(wsUrl) {
  const ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => {
    ws.addEventListener("open", res);
    ws.addEventListener("error", rej);
  });
  let seq = 1;
  const pending = new Map();
  const listeners = new Map();

  ws.addEventListener("message", (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { res, rej } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) rej(new Error(msg.error.message));
      else res(msg.result);
    } else if (msg.method && listeners.has(msg.method)) {
      listeners.get(msg.method).forEach((fn) => fn(msg.params));
    }
  });

  const send = (method, params = {}) =>
    new Promise((res, rej) => {
      const id = seq++;
      pending.set(id, { res, rej });
      ws.send(JSON.stringify({ id, method, params }));
    });
  const on = (method, fn) => {
    if (!listeners.has(method)) listeners.set(method, []);
    listeners.get(method).push(fn);
  };
  return { ws, send, on };
}

async function run() {
  if (!fs.existsSync(CHROME)) {
    console.log("Chrome binary not found; skipping headless runtime check.");
    return;
  }
  if (SHOT_DIR) fs.mkdirSync(SHOT_DIR, { recursive: true });
  const PORT = 8769;
  const DBG_PORT = 9229;
  const srv = await startServer(PORT);
  const userDataDir = TMP_PROFILE;
  fs.rmSync(userDataDir, { recursive: true, force: true });

  const chrome = spawn(CHROME, [
    `--remote-debugging-port=${DBG_PORT}`,
    `--user-data-dir=${userDataDir}`,
    "--headless=new",
    "--no-sandbox",
    "--disable-gpu",
    "about:blank",
  ]);

  let targets = [];
  for (let i = 0; i < 30; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${DBG_PORT}/json/list`);
      targets = await r.json();
      if (targets.some((t) => t.type === "page")) break;
    } catch {}
    await new Promise((r) => setTimeout(r, 200));
  }
  const pageTarget = targets.find((t) => t.type === "page");
  const { ws, send, on } = await connectCDP(pageTarget.webSocketDebuggerUrl);

  await send("Page.enable");
  await send("Runtime.enable");
  await send("Network.enable");
  await send("Log.enable");

  const errors = [];
  const failedUrls = [];

  on("Runtime.exceptionThrown", (p) => {
    errors.push(`Exception: ${p.exceptionDetails.text} ${p.exceptionDetails.exception?.description || ""}`);
  });
  on("Runtime.consoleAPICalled", (p) => {
    if (p.type === "error") {
      errors.push(`Console.error: ${p.args.map((a) => a.value || a.description).join(" ")}`);
    }
  });
  on("Log.entryAdded", (p) => {
    if (p.entry.level === "error") errors.push(`Log error: ${p.entry.text} (${p.entry.url || ""})`);
  });
  on("Network.responseReceived", (p) => {
    const st = p.response.status;
    if (st >= 400 && !p.response.url.includes("/does-not-exist-404")) {
      failedUrls.push(`${st} ${p.response.url}`);
    }
  });

  const routes = [
    "/",
    "/hire/",
    "/about/",
    "/projects/",
    "/projects/brain-rot-meter/",
    "/projects/ush-online-academy/",
    "/services/",
    "/services/ai-agents-custom-chatbots/",
    "/blog/",
    "/blog/production-rag-architecture-pinecone-chromadb-pgvector/",
    "/blog/hire-ai-agent-chatbot-developer-guide/",
    "/contact/",
    "/service-detail.html",
  ];

  await send("Emulation.setDeviceMetricsOverride", {
    width: 1440,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });

  for (const r of routes) {
    await send("Page.navigate", { url: `http://127.0.0.1:${PORT}${r}` });
    await new Promise((res) => setTimeout(res, 500));
    const res = await send("Runtime.evaluate", {
      expression: `({
        title: document.title,
        h1: document.querySelector("h1")?.innerText?.trim(),
        brokenImgs: Array.from(document.images).filter(i => i.complete && i.naturalWidth === 0).map(i => i.src)
      })`,
      returnByValue: true,
    });
    const val = res.result.value;
    assert.ok(val.h1 && val.h1.length > 0, `Empty H1 on ${r}`);
    if (val.brokenImgs.length > 0) {
      errors.push(`Broken images on ${r}: ${val.brokenImgs.join(", ")}`);
    }
    console.log(`CHECKED ${r}: h1="${val.h1}" brokenImgs=${val.brokenImgs.length}`);
  }

  // Test interactive flows on /
  await send("Page.navigate", { url: `http://127.0.0.1:${PORT}/` });
  await new Promise((res) => setTimeout(res, 600));

  if (SHOT_DIR) {
    const deskShot = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(path.join(SHOT_DIR, "home-desktop.png"), Buffer.from(deskShot.data, "base64"));
  }

  // Click My Apps tab (lazy-loads projects-catalog.json and reveals 14 apps)
  await send("Runtime.evaluate", {
    expression: `document.querySelector('.filter-tab[data-filter="personal"]').click()`,
  });
  await new Promise((res) => setTimeout(res, 500));
  const personalCount = await send("Runtime.evaluate", {
    expression: `document.querySelectorAll('#projects-container .project-card:not(.is-hidden)').length`,
    returnByValue: true,
  });
  assert.equal(personalCount.result.value, 14, "Expected 14 personal apps visible after clicking My Apps tab");
  console.log("Interactive filter personal visible cards:", personalCount.result.value);

  // Open Quick View modal
  await send("Runtime.evaluate", {
    expression: `document.querySelector('#projects-container .project-card:not(.is-hidden) .details-btn').click()`,
  });
  await new Promise((res) => setTimeout(res, 300));
  const modalTitle = await send("Runtime.evaluate", {
    expression: `document.getElementById('modal-dialog-title')?.innerText || ''`,
    returnByValue: true,
  });
  assert.equal(modalTitle.result.value, "Brain Rot Meter");
  console.log("Interactive modal opened title:", modalTitle.result.value);
  await send("Runtime.evaluate", { expression: `document.getElementById('modal-close-btn')?.click()` });

  // Toggle Certifications
  await send("Runtime.evaluate", { expression: `document.getElementById('toggle-certs-btn')?.click()` });
  const certsExpanded = await send("Runtime.evaluate", {
    expression: `document.getElementById('certs-collapsible')?.classList.contains('expanded')`,
    returnByValue: true,
  });
  assert.equal(certsExpanded.result.value, true, "Certificates collapsible should expand");

  // Switch Services tab
  await send("Runtime.evaluate", {
    expression: `document.querySelector('.service-tab[data-category="Mentorship"]').click()`,
  });
  const mentorshipActive = await send("Runtime.evaluate", {
    expression: `document.querySelector('.services-category[data-category="Mentorship"]')?.classList.contains('active')`,
    returnByValue: true,
  });
  assert.equal(mentorshipActive.result.value, true, "Mentorship service tab should activate");

  // Mobile screenshot
  await send("Emulation.setDeviceMetricsOverride", {
    width: 390,
    height: 844,
    deviceScaleFactor: 2,
    mobile: true,
  });
  await new Promise((res) => setTimeout(res, 300));
  if (SHOT_DIR) {
    const mobShot = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(path.join(SHOT_DIR, "home-mobile.png"), Buffer.from(mobShot.data, "base64"));
  }

  ws.close();
  chrome.kill();
  srv.close();

  assert.equal(errors.length, 0, `Runtime errors found: ${errors.join("; ")}`);
  assert.equal(failedUrls.length, 0, `Failed network URLs: ${failedUrls.join("; ")}`);
  console.log("ALL HEADLESS CHROME RUNTIME CHECKS PASSED (0 console/network errors).");
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
