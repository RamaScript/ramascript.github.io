import fs from "node:fs";
import path from "node:path";

const SVGS_DIR = path.join(
  process.cwd(),
  "node_modules/@fortawesome/fontawesome-free/svgs"
);

const ALIASES = {
  "mobile-alt": "mobile-screen-button",
  "shield-alt": "shield-halved",
  "map-marker-alt": "location-dot",
  "external-link-alt": "arrow-up-right-from-square",
  tools: "screwdriver-wrench",
  "pencil-ruler": "pen-ruler",
  "check-circle": "circle-check",
  "info-circle": "circle-info",
  "exclamation-circle": "circle-exclamation",
  "rupee-sign": "indian-rupee-sign",
};

const rawSvgCache = new Map();

export function resolveIconKey(cls) {
  if (!cls) return "code";
  if (cls === "flutter-svg") return "flutter-svg";
  const parts = cls.trim().split(/\s+/);
  let prefix = "solid";
  let iconName = "";
  for (const p of parts) {
    if (p === "fab" || p === "fa-brands") prefix = "brands";
    else if (p === "far" || p === "fa-regular") prefix = "regular";
    else if (p === "fas" || p === "fa-solid") prefix = "solid";
    else if (p.startsWith("fa-")) iconName = p.slice(3);
  }
  const canonical = ALIASES[iconName] || iconName || "code";
  return `${prefix}:${canonical}`;
}

export function getSymbolData(key) {
  if (rawSvgCache.has(key)) return rawSvgCache.get(key);

  if (key === "flutter-svg") {
    const data = {
      id: "ic-flutter-svg",
      viewBox: "0 0 300 371.43",
      inner:
        '<path d="M185.72 0L0 185.72l57.15 57.15L300 0z"/><path d="M300 171.43l-100 100 100 100h-114.28l-42.86-42.86L85.71 271.42l100-100z"/>',
    };
    rawSvgCache.set(key, data);
    return data;
  }

  const [folder, name] = key.split(":");
  const filePath = path.join(SVGS_DIR, folder, `${name}.svg`);
  const fallbackPath = path.join(SVGS_DIR, "solid", `${name}.svg`);
  const target = fs.existsSync(filePath) ? filePath : fallbackPath;
  if (!fs.existsSync(target)) {
    throw new Error(`Missing FontAwesome SVG for key "${key}" at ${target}`);
  }
  const svg = fs.readFileSync(target, "utf8");
  const vbMatch = svg.match(/viewBox="([^"]+)"/);
  const innerMatch = svg.match(/<svg[^>]*>([\s\S]*?)<\/svg>/);
  const id = `ic-${folder}-${name}`;
  const data = {
    id,
    viewBox: vbMatch ? vbMatch[1] : "0 0 512 512",
    inner: (innerMatch ? innerMatch[1] : "").replace(/<!--[\s\S]*?-->/g, "").trim(),
  };
  rawSvgCache.set(key, data);
  return data;
}

export class IconCollector {
  constructor() {
    this.usedKeys = new Set();
  }

  use(cls, extraClass = "") {
    const key = resolveIconKey(cls);
    this.usedKeys.add(key);
    const { id, viewBox } = getSymbolData(key);
    const clsAttr = extraClass ? `fa-svg ${extraClass}` : "fa-svg";
    return `<svg class="${clsAttr}" viewBox="${viewBox}" width="16" height="16" aria-hidden="true" focusable="false"><use href="#${id}"></use></svg>`;
  }

  renderSprite() {
    if (this.usedKeys.size === 0) return "";
    const symbols = Array.from(this.usedKeys)
      .sort()
      .map((key) => {
        const { id, viewBox, inner } = getSymbolData(key);
        return `<symbol id="${id}" viewBox="${viewBox}">${inner}</symbol>`;
      })
      .join("");
    return `<svg xmlns="http://www.w3.org/2000/svg" style="display:none" aria-hidden="true">${symbols}</svg>`;
  }
}

export function getClientIconRegistry(keys) {
  const out = {};
  for (const cls of keys) {
    const key = resolveIconKey(cls);
    const { viewBox, inner } = getSymbolData(key);
    out[cls] = { viewBox, inner };
  }
  return out;
}
