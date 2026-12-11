import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const ROOT = process.cwd();
const OPT_DIR = path.join(ROOT, "res/images/opt");
const GEN_DIR = path.join(ROOT, "src/generated");

fs.mkdirSync(path.join(OPT_DIR, "projects"), { recursive: true });
fs.mkdirSync(path.join(OPT_DIR, "logos"), { recursive: true });
fs.mkdirSync(path.join(OPT_DIR, "certificates"), { recursive: true });
fs.mkdirSync(GEN_DIR, { recursive: true });

const imageMeta = {};

async function saveWebp(srcPath, destRel, opts = {}) {
  const destPath = path.join(ROOT, destRel);
  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  let pipeline = sharp(srcPath).rotate();
  if (opts.resize) {
    pipeline = pipeline.resize(opts.resize);
  }
  const info = await pipeline
    .webp({ quality: opts.quality ?? 82, effort: 5 })
    .toFile(destPath);
  imageMeta[destRel] = {
    width: info.width,
    height: info.height,
    bytes: info.size,
  };
  return info;
}

async function run() {
  // 1. Hero portrait (Ramanand_kumar.png -> 280w & 580w webp)
  const heroSrc = path.join(ROOT, "res/images/Ramanand_kumar.png");
  await saveWebp(heroSrc, "res/images/opt/hero-280.webp", {
    resize: { width: 280, withoutEnlargement: true },
    quality: 84,
  });
  await saveWebp(heroSrc, "res/images/opt/hero-580.webp", {
    resize: { width: 580, withoutEnlargement: true },
    quality: 84,
  });

  // 2. Navbar tiny avatar (Ramanand_Kumar_3.jpeg -> 72x72 top-center cover webp)
  const avatarSrc = path.join(ROOT, "res/images/Ramanand_Kumar_3.jpeg");
  await saveWebp(avatarSrc, "res/images/opt/avatar-72.webp", {
    resize: { width: 72, height: 72, fit: "cover", position: "top" },
    quality: 82,
  });

  // 3. About portrait (Ramanand_kumar_2.jpeg -> 420x552 & 640x840 cover top)
  const aboutSrc = path.join(ROOT, "res/images/Ramanand_kumar_2.jpeg");
  await saveWebp(aboutSrc, "res/images/opt/about-420.webp", {
    resize: { width: 420, height: 552, fit: "cover", position: "top" },
    quality: 82,
  });
  await saveWebp(aboutSrc, "res/images/opt/about-640.webp", {
    resize: { width: 640, height: 840, fit: "cover", position: "top" },
    quality: 82,
  });

  // 4. Project logos / thumbnails -> 160w & 280w webp (displayed at max 124px height / 280px width)
  const projDir = path.join(ROOT, "res/images/projects");
  for (const file of fs.readdirSync(projDir).sort()) {
    if (file === ".DS_Store") continue;
    const full = path.join(projDir, file);
    if (file.endsWith(".svg")) {
      const svgTxt = fs.readFileSync(full, "utf8");
      const m = svgTxt.match(/viewBox="0 0 (\d+(?:\.\d+)?) (\d+(?:\.\d+)?)"/);
      imageMeta[`res/images/projects/${file}`] = {
        width: m ? Math.round(Number(m[1])) : 124,
        height: m ? Math.round(Number(m[2])) : 124,
        bytes: fs.statSync(full).size,
      };
      continue;
    }
    if (!/\.(png|jpe?g|webp)$/i.test(file)) continue;
    const base = file.replace(/\.[^.]+$/, "");
    await saveWebp(full, `res/images/opt/projects/${base}-160.webp`, {
      resize: { width: 160, height: 160, fit: "inside", withoutEnlargement: true },
      quality: 84,
    });
    await saveWebp(full, `res/images/opt/projects/${base}.webp`, {
      resize: { width: 280, height: 280, fit: "inside", withoutEnlargement: true },
      quality: 84,
    });
  }

  // 5. Skill & tech logos -> max 64x64 webp (SVGs tracked by viewBox or 24x24)
  const logoDir = path.join(ROOT, "res/images/logo");
  for (const file of fs.readdirSync(logoDir).sort()) {
    if (file === ".DS_Store") continue;
    const full = path.join(logoDir, file);
    if (file.endsWith(".svg")) {
      imageMeta[`res/images/logo/${file}`] = {
        width: 24,
        height: 24,
        bytes: fs.statSync(full).size,
      };
      continue;
    }
    if (!/\.(png|jpe?g|webp)$/i.test(file)) continue;
    if (file === "mediapipe.png") continue; // HTML document on disk; use mediapipe.svg
    const base = file.replace(/\.[^.]+$/, "");
    try {
      await saveWebp(full, `res/images/opt/logos/${base}.webp`, {
        resize: { width: 64, height: 64, fit: "inside", withoutEnlargement: true },
        quality: 86,
      });
    } catch (e) {
      console.warn(`Skipping invalid image ${file}: ${e.message}`);
    }
  }

  // 6. Certificates -> max 1200w webp
  const certRoot = path.join(ROOT, "res/images/certficates");
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === ".DS_Store") continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (/\.(png|jpe?g|webp)$/i.test(entry.name)) {
        const rel = path.relative(certRoot, full);
        const outRel = `res/images/opt/certificates/${rel.replace(/\.[^.]+$/, ".webp")}`
          .replace(/\s+/g, "-");
        pendingCerts.push(
          saveWebp(full, outRel, {
            resize: { width: 1200, withoutEnlargement: true },
            quality: 80,
          }).then(() => ({ orig: `res/images/certficates/${rel}`, opt: outRel }))
        );
      }
    }
  }
  const pendingCerts = [];
  walk(certRoot);
  const certMapArr = await Promise.all(pendingCerts);
  const certMap = Object.fromEntries(certMapArr.map((x) => [x.orig, x.opt]));

  // 7. PWA, Apple Touch & lightweight 64x64 favicon from favicon.png
  const favSrc = path.join(ROOT, "res/images/favicon.png");
  await sharp(favSrc)
    .resize(64, 64, { fit: "contain", background: { r: 250, g: 248, b: 245, alpha: 0 } })
    .png({ compressionLevel: 9, palette: true, quality: 85 })
    .toFile(path.join(OPT_DIR, "favicon-64.png"));
  await sharp(favSrc)
    .resize(192, 192, { fit: "contain", background: { r: 250, g: 248, b: 245, alpha: 1 } })
    .png({ compressionLevel: 9, palette: true, quality: 90 })
    .toFile(path.join(ROOT, "res/images/icon-192.png"));
  await sharp(favSrc)
    .resize(512, 512, { fit: "contain", background: { r: 250, g: 248, b: 245, alpha: 1 } })
    .png({ compressionLevel: 9, palette: true, quality: 90 })
    .toFile(path.join(ROOT, "res/images/icon-512.png"));
  await sharp(favSrc)
    .resize(180, 180, { fit: "contain", background: { r: 250, g: 248, b: 245, alpha: 1 } })
    .png({ compressionLevel: 9, palette: true, quality: 90 })
    .toFile(path.join(ROOT, "res/images/apple-touch-icon.png"));

  // 8. Generate crisp 1200x630 Open Graph / Twitter Card image (og-image.jpg)
  const portraitCircle = await sharp(avatarSrc)
    .resize(360, 440, { fit: "cover", position: "top" })
    .composite([
      {
        input: Buffer.from(
          `<svg width="360" height="440"><rect x="0" y="0" width="360" height="440" rx="28" ry="28" fill="#fff"/></svg>`
        ),
        blend: "dest-in",
      },
    ])
    .png()
    .toBuffer();

  const ogSvgBg = Buffer.from(`
    <svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#faf8f5"/>
          <stop offset="100%" stop-color="#fff7ed"/>
        </linearGradient>
        <radialGradient id="halo" cx="80%" cy="45%" r="45%">
          <stop offset="0%" stop-color="#f97316" stop-opacity="0.22"/>
          <stop offset="100%" stop-color="#f97316" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="1200" height="630" fill="url(#bg)"/>
      <rect width="1200" height="630" fill="url(#halo)"/>
      <rect x="44" y="44" width="1112" height="542" rx="28" fill="#ffffff" stroke="#e7e2d7" stroke-width="2"/>
      <rect x="88" y="94" width="232" height="40" rx="20" fill="#fff7ed" stroke="#fed7aa" stroke-width="1.5"/>
      <circle cx="114" cy="114" r="6" fill="#16a34a"/>
      <text x="130" y="120" font-family="Inter, -apple-system, BlinkMacSystemFont, sans-serif" font-size="18" font-weight="700" fill="#c2410c">RAMASCRIPT.COM</text>
      <text x="88" y="218" font-family="Plus Jakarta Sans, Inter, -apple-system, sans-serif" font-size="60" font-weight="800" fill="#1c1917">Ramanand Kumar</text>
      <text x="88" y="276" font-family="Plus Jakarta Sans, Inter, -apple-system, sans-serif" font-size="31" font-weight="700" fill="#c2410c">AI Engineer &amp; Flutter Developer</text>
      <text x="88" y="338" font-family="Inter, -apple-system, sans-serif" font-size="24" font-weight="500" fill="#57534e">LLM Agents · RAG Pipelines · Mobile Apps · Full-Stack Web</text>
      <rect x="88" y="394" width="196" height="48" rx="24" fill="#fff7ed" stroke="#fed7aa"/>
      <text x="186" y="424" text-anchor="middle" font-family="Inter, sans-serif" font-size="18" font-weight="700" fill="#c2410c">15+ Play Store Apps</text>
      <rect x="298" y="394" width="206" height="48" rx="24" fill="#fff7ed" stroke="#fed7aa"/>
      <text x="401" y="424" text-anchor="middle" font-family="Inter, sans-serif" font-size="18" font-weight="700" fill="#c2410c">20+ Shipped Projects</text>
      <rect x="518" y="394" width="212" height="48" rx="24" fill="#c2410c"/>
      <text x="624" y="424" text-anchor="middle" font-family="Inter, sans-serif" font-size="18" font-weight="700" fill="#ffffff">Bihar, India · Remote</text>
      <text x="88" y="528" font-family="Inter, sans-serif" font-size="20" font-weight="600" fill="#57534e">github.com/RamaScript  ·  linkedin.com/in/ramanand-kumar</text>
    </svg>
  `);

  await sharp(ogSvgBg)
    .composite([
      { input: portraitCircle, top: 95, left: 760 },
    ])
    .jpeg({ quality: 88, mozjpeg: true })
    .toFile(path.join(ROOT, "res/images/og-image.jpg"));

  // Also save portrait frame border on og-image? Looks super clean already!
  imageMeta["res/images/og-image.jpg"] = {
    width: 1200,
    height: 630,
    bytes: fs.statSync(path.join(ROOT, "res/images/og-image.jpg")).size,
  };

  fs.writeFileSync(
    path.join(GEN_DIR, "image-meta.json"),
    JSON.stringify({ images: imageMeta, certificates: certMap }, null, 2)
  );

  const optCount = Object.keys(imageMeta).length;
  console.log(`Optimized ${optCount} image entries; generated og-image.jpg & PWA icons.`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
