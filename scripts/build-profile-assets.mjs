import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import opentype from "opentype.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_ROOT = path.resolve(__dirname, "..");
const FONT_PATH = path.join(DEFAULT_ROOT, "assets", "fonts", "SpaceGrotesk-Bold.ttf");

const COLORS = {
  bg: "#0B1117",
  panel: "#111A24",
  panelAlt: "#0F1722",
  line: "#1F2D3D",
  grid: "#141E2B",
  text: "#EDF2F7",
  muted: "#8B9BB0",
  subtle: "#5B6E84",
  accent: "#38BDF8",
  accentDim: "#0C4A6E",
  status: "#34D399",
};

const MONO_FONT = "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";

let cachedFont = null;
function getFont() {
  if (!cachedFont) {
    cachedFont = opentype.loadSync(FONT_PATH);
  }
  return cachedFont;
}

export function escapeXml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function outlineText(text, x, y, fontSize, fill = COLORS.text, letterSpacing = -0.02) {
  const font = getFont();
  const svgPath = font.getPath(text, x, y, fontSize, { kerning: true, letterSpacing });
  const d = svgPath.toPathData(2);
  return `<path aria-label="${escapeXml(text)}" fill="${fill}" d="${d}"/>`;
}

function monoText(text, x, y, size = 13, fill = COLORS.text, extra = "") {
  const attrs = extra ? ` ${extra}` : "";
  return `<text x="${x}" y="${y}" font-family="${MONO_FONT}" font-weight="600" font-size="${size}" fill="${fill}"${attrs}>${escapeXml(text)}</text>`;
}

function ntMonogram(x, y, size, fill = COLORS.bg) {
  const scale = (size / 100).toFixed(4);
  return `<g transform="translate(${x} ${y}) scale(${scale})" fill="${fill}">
  <path d="M11 78V22H22L42 57V22H53V78H42L22 43V78Z"/>
  <path d="M57 22H89V33H78.5V78H67.5V33H57Z"/>
</g>`;
}

function cornerTicks(w, h, len = 14) {
  return `<g stroke="${COLORS.accent}" stroke-width="2" fill="none">
  <path d="M1 ${len}V1H${len}"/>
  <path d="M${w - len} 1H${w - 1}V${len}"/>
  <path d="M1 ${h - len}V${h - 1}H${len}"/>
  <path d="M${w - len} ${h - 1}H${w - 1}V${h - len}"/>
</g>`;
}

function renderDesktopArchDiagram() {
  const x = 724;
  const y = 40;
  const w = 428;
  const h = 380;
  const layers = [
    { num: "01", name: "API", detail: "Controllers · JWT · SignalR · Swagger", highlight: false },
    { num: "02", name: "APPLICATION", detail: "Services · Use Cases · DTOs · Validation", highlight: false },
    { num: "03", name: "DOMAIN", detail: "Entities · Business Rules · Interfaces", highlight: true },
    { num: "04", name: "INFRASTRUCTURE", detail: "EF Core · SQL Server · PostgreSQL · Docker", highlight: false },
  ];

  const rows = layers
    .map((layer, idx) => {
      const ly = y + 58 + idx * 72;
      const border = layer.highlight ? COLORS.accent : COLORS.line;
      const bg = layer.highlight ? "#0D2234" : COLORS.panelAlt;
      const numBg = layer.highlight ? COLORS.accent : "#182636";
      const numFill = layer.highlight ? COLORS.bg : COLORS.accent;
      const arrowY = ly + 56;
      let connector = "";
      if (idx === 0 || idx === 1) {
        connector = `<path d="M${x + 214} ${arrowY}V${arrowY + 14}M${x + 210} ${arrowY + 10}L${x + 214} ${arrowY + 15}L${x + 218} ${arrowY + 10}" stroke="${COLORS.accent}" stroke-width="1.4" fill="none"/>`;
      } else if (idx === 2) {
        connector = `<path d="M${x + 214} ${arrowY + 15}V${arrowY + 1}M${x + 210} ${arrowY + 5}L${x + 214} ${arrowY}L${x + 218} ${arrowY + 5}" stroke="${COLORS.accent}" stroke-width="1.4" fill="none"/>`;
      }
      return `<g>
  <rect x="${x + 20}" y="${ly}" width="${w - 40}" height="56" rx="3" fill="${bg}" stroke="${border}" stroke-width="${layer.highlight ? "1.5" : "1"}"/>
  <rect x="${x + 30}" y="${ly + 14}" width="28" height="28" rx="2" fill="${numBg}"/>
  ${monoText(layer.num, x + 44, ly + 32, 11, numFill, 'text-anchor="middle"')}
  ${monoText(layer.name, x + 70, ly + 25, 13, layer.highlight ? COLORS.accent : COLORS.text, 'letter-spacing="1.1"')}
  ${monoText(layer.detail, x + 70, ly + 43, 10.5, COLORS.muted)}
  ${connector}
</g>`;
    })
    .join("\n");

  return `<g>
  <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${COLORS.panel}" stroke="${COLORS.line}"/>
  <rect x="${x}" y="${y}" width="${w}" height="38" rx="4" fill="#0E1620"/>
  <line x1="${x}" y1="${y + 38}" x2="${x + w}" y2="${y + 38}" stroke="${COLORS.line}"/>
  <circle cx="${x + 18}" cy="${y + 19}" r="3.5" fill="${COLORS.accent}"/>
  ${monoText("CLEAN ARCHITECTURE // .NET", x + 32, y + 23, 11, COLORS.muted, 'letter-spacing="1.1"')}
  <rect x="${x + w - 76}" y="${y + 10}" width="60" height="18" rx="2" fill="#0D2234" stroke="${COLORS.accentDim}"/>
  ${monoText(".NET 8", x + w - 46, y + 23, 10, COLORS.accent, 'text-anchor="middle"')}
  ${rows}
  <line x1="${x + 20}" y1="${y + h - 32}" x2="${x + w - 20}" y2="${y + h - 32}" stroke="${COLORS.line}"/>
  ${monoText("LAYERS: 04", x + 22, y + h - 13, 10, COLORS.subtle)}
  ${monoText("DEPENDENCY -> DOMAIN", x + w / 2, y + h - 13, 10, COLORS.subtle, 'text-anchor="middle"')}
  ${monoText("DOCKER READY", x + w - 22, y + h - 13, 10, COLORS.accent, 'text-anchor="end"')}
</g>`;
}

function renderMobileArchStrip() {
  const y = 352;
  const nodes = [
    { num: "01", name: "API", sub: "REST / JWT", highlight: false },
    { num: "02", name: "APPLICATION", sub: "Use Cases", highlight: false },
    { num: "03", name: "DOMAIN", sub: "Core Rules", highlight: true },
    { num: "04", name: "INFRA", sub: "EF / Docker", highlight: false },
  ];
  const cardW = 148;
  const gap = 18;
  const startX = 36;

  return `<g>
  <rect x="36" y="${y}" width="648" height="122" rx="4" fill="${COLORS.panel}" stroke="${COLORS.line}"/>
  ${monoText("CLEAN ARCHITECTURE // .NET 8 SYSTEM LAYERS", 52, y + 24, 11, COLORS.muted, 'letter-spacing="1"')}
  ${nodes
    .map((node, i) => {
      const nx = startX + 16 + i * (cardW + gap - 8);
      const nw = 142;
      const border = node.highlight ? COLORS.accent : COLORS.line;
      const fill = node.highlight ? "#0D2234" : COLORS.panelAlt;
      return `<g>
    <rect x="${nx}" y="${y + 40}" width="${nw}" height="66" rx="3" fill="${fill}" stroke="${border}"/>
    ${monoText(node.num, nx + 12, y + 59, 10, COLORS.accent)}
    ${monoText(node.name, nx + 12, y + 77, 12.5, node.highlight ? COLORS.accent : COLORS.text)}
    ${monoText(node.sub, nx + 12, y + 95, 10, COLORS.muted)}
  </g>`;
    })
    .join("\n")}
</g>`;
}

export function renderBanner({ mobile = false } = {}) {
  const w = mobile ? 720 : 1200;
  const h = mobile ? 580 : 460;

  const commonDefs = `<defs>
  <pattern id="bp-grid" width="40" height="40" patternUnits="userSpaceOnUse">
    <path d="M40 0H0V40" fill="none" stroke="${COLORS.grid}" stroke-width="1"/>
  </pattern>
  <radialGradient id="bp-glow" cx="${mobile ? "80%" : "82%"}" cy="24%" r="55%">
    <stop offset="0%" stop-color="${COLORS.accent}" stop-opacity="0.14"/>
    <stop offset="100%" stop-color="${COLORS.bg}" stop-opacity="0"/>
  </radialGradient>
</defs>`;

  if (!mobile) {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="title desc">
<title id="title">Nguyen Nhat Truong — Backend .NET Developer</title>
<desc id="desc">Systems Blueprint profile banner for Nguyen Nhat Truong (trngnguyn), Backend .NET Fresher and FPT University graduate in Ho Chi Minh City, Vietnam.</desc>
${commonDefs}
<rect width="${w}" height="${h}" fill="${COLORS.bg}"/>
<rect width="${w}" height="${h}" fill="url(#bp-grid)"/>
<rect width="${w}" height="${h}" fill="url(#bp-glow)"/>
<rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" fill="none" stroke="${COLORS.line}"/>
${cornerTicks(w, h)}
<rect x="48" y="44" width="64" height="64" rx="4" fill="${COLORS.accent}"/>
${ntMonogram(48, 44, 64, COLORS.bg)}
${monoText("NGUYEN NHAT TRUONG", 130, 66, 17, COLORS.text, 'letter-spacing="1.4"')}
${monoText("FPT UNIVERSITY GRADUATE · HO CHI MINH CITY, VN", 130, 87, 11.5, COLORS.muted, 'letter-spacing="0.7"')}
${monoText("GITHUB // @trngnguyn", 130, 105, 11, COLORS.accent, 'letter-spacing="1"')}
${outlineText("NHAT TRUONG", 44, 234, 94, COLORS.text, -0.02)}
${monoText("BACKEND .NET DEVELOPER", 48, 278, 21, COLORS.accent, 'letter-spacing="2.2"')}
${monoText("ASP.NET CORE · CLEAN ARCHITECTURE · REST APIs · DOCKER", 48, 310, 13, COLORS.muted, 'letter-spacing="0.8"')}
<line x1="48" y1="362" x2="684" y2="362" stroke="${COLORS.line}" stroke-width="1"/>
<line x1="48" y1="362" x2="178" y2="362" stroke="${COLORS.accent}" stroke-width="2.5"/>
<circle cx="56" cy="400" r="9" fill="${COLORS.status}" fill-opacity="0.22"/>
<circle cx="56" cy="400" r="4.5" fill="${COLORS.status}"/>
${monoText("OPEN TO WORK — BACKEND .NET FRESHER", 74, 405, 13, COLORS.text, 'letter-spacing="1.1"')}
${renderDesktopArchDiagram()}
</svg>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="title desc">
<title id="title">Nguyen Nhat Truong — Backend .NET Developer</title>
<desc id="desc">Mobile Systems Blueprint profile banner for Nguyen Nhat Truong (trngnguyn), Backend .NET Fresher in Ho Chi Minh City, Vietnam.</desc>
${commonDefs}
<rect width="${w}" height="${h}" fill="${COLORS.bg}"/>
<rect width="${w}" height="${h}" fill="url(#bp-grid)"/>
<rect width="${w}" height="${h}" fill="url(#bp-glow)"/>
<rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" fill="none" stroke="${COLORS.line}"/>
${cornerTicks(w, h)}
<rect x="36" y="36" width="60" height="60" rx="4" fill="${COLORS.accent}"/>
${ntMonogram(36, 36, 60, COLORS.bg)}
${monoText("NGUYEN NHAT TRUONG", 112, 57, 16, COLORS.text, 'letter-spacing="1.2"')}
${monoText("FPT UNIVERSITY · HO CHI MINH CITY, VN", 112, 77, 11.5, COLORS.muted, 'letter-spacing="0.6"')}
${monoText("GITHUB // @trngnguyn", 112, 95, 11, COLORS.accent, 'letter-spacing="0.9"')}
${outlineText("NHAT TRUONG", 34, 218, 86, COLORS.text, -0.02)}
${monoText("BACKEND .NET DEVELOPER", 36, 260, 20, COLORS.accent, 'letter-spacing="2"')}
${monoText("ASP.NET CORE · CLEAN ARCHITECTURE · DOCKER", 36, 294, 13, COLORS.muted, 'letter-spacing="0.7"')}
${renderMobileArchStrip()}
<line x1="36" y1="504" x2="684" y2="504" stroke="${COLORS.line}" stroke-width="1"/>
<line x1="36" y1="504" x2="176" y2="504" stroke="${COLORS.accent}" stroke-width="2.5"/>
<circle cx="46" cy="540" r="9" fill="${COLORS.status}" fill-opacity="0.22"/>
<circle cx="46" cy="540" r="4.5" fill="${COLORS.status}"/>
${monoText("OPEN TO WORK — BACKEND .NET FRESHER", 64, 545, 13, COLORS.text, 'letter-spacing="1"')}
</svg>`;
}

export function renderSectionHeader(number, title, subtitle) {
  const font = getFont();
  const titlePath = font.getPath(title, 82, 43, 32, { kerning: true, letterSpacing: -0.015 });
  const titleEnd = Math.ceil(titlePath.getBoundingBox().x2);
  const lineStart = Math.min(Math.max(300, titleEnd + 32), 900);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="64" viewBox="0 0 1200 64" role="img" aria-label="${escapeXml(`${number}. ${title}`)}">
<style>@media(max-width:500px){.detail{display:none}}</style>
<rect width="1200" height="64" rx="4" fill="${COLORS.bg}"/>
<rect x="0.5" y="0.5" width="1199" height="63" rx="4" fill="none" stroke="${COLORS.line}"/>
<rect x="1" y="10" width="4" height="44" rx="1" fill="${COLORS.accent}"/>
<rect x="20" y="11" width="42" height="42" rx="3" fill="${COLORS.accent}"/>
${monoText(number, 41, 39, 19, COLORS.bg, 'text-anchor="middle"')}
<path aria-label="${escapeXml(title)}" fill="${COLORS.text}" d="${titlePath.toPathData(2)}"/>
<g class="detail">
  <line x1="${lineStart}" y1="32" x2="932" y2="32" stroke="${COLORS.line}" stroke-width="1"/>
  <rect x="942" y="29" width="6" height="6" fill="${COLORS.accent}"/>
  ${monoText(subtitle, 1176, 37, 13.5, COLORS.muted, 'text-anchor="end" letter-spacing="1.4"')}
</g>
</svg>`;
}

export function renderLinkButton(label, width, iconType = "external") {
  const ix = width - 20;
  let icon = `<path d="M${ix + 2} 18L${ix + 10} 10M${ix + 4} 10H${ix + 10}V16"/>`;
  if (iconType === "mail") {
    icon = `<rect x="${ix}" y="10" width="12" height="9" rx="1"/><path d="M${ix} 11L${ix + 6} 15.5L${ix + 12} 11"/>`;
  } else if (iconType === "repo") {
    icon = `<path d="M${ix + 2} 10H${ix + 11}V19H${ix + 2}Z M${ix + 5} 13H${ix + 8} M${ix + 5} 16H${ix + 8}"/>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="28" viewBox="0 0 ${width} 28" role="img" aria-label="${escapeXml(label)}">
<rect x="0.5" y="0.5" width="${width - 1}" height="27" rx="3" fill="${COLORS.bg}" stroke="${COLORS.line}"/>
<rect x="1" y="6" width="3" height="16" rx="1" fill="${COLORS.accent}"/>
${monoText(label, 12, 18, 10.5, COLORS.text, 'letter-spacing="1"')}
<g fill="none" stroke="${COLORS.accent}" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">${icon}</g>
</svg>`;
}

export function renderDivider() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="28" viewBox="0 0 1200 28" role="img" aria-label="Section divider">
<line x1="0" y1="14" x2="1156" y2="14" stroke="${COLORS.line}" stroke-width="1"/>
<line x1="0" y1="14" x2="140" y2="14" stroke="${COLORS.accent}" stroke-width="3"/>
<rect x="148" y="11" width="6" height="6" fill="${COLORS.accent}"/>
${ntMonogram(1168, 2, 24, COLORS.accent)}
</svg>`;
}

export function renderContribPlaceholder() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="840" height="180" viewBox="0 0 840 180" role="img" aria-label="3D GitHub contribution graph placeholder">
<rect width="840" height="180" rx="4" fill="${COLORS.bg}"/>
<rect x="0.5" y="0.5" width="839" height="179" rx="4" fill="none" stroke="${COLORS.line}"/>
${ntMonogram(392, 26, 56, COLORS.accent)}
${monoText("3D CONTRIBUTION GRAPH", 420, 108, 15, COLORS.text, 'text-anchor="middle" letter-spacing="1.6"')}
${monoText("AUTO-UPDATED DAILY VIA GITHUB ACTIONS (.github/workflows/profile-3d.yml)", 420, 134, 11, COLORS.muted, 'text-anchor="middle" letter-spacing="0.6"')}
</svg>`;
}

export function updateReadmeHashes(readmeContent, hashes) {
  let updated = readmeContent;
  for (const [name, hash] of Object.entries(hashes)) {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const pattern = new RegExp(`\\./assets/${escaped}(?:\\?v=[0-9a-f]+)?`, "g");
    updated = updated.replace(pattern, `./assets/${name}?v=${hash}`);
  }
  return updated;
}

export function buildAllAssets(rootDir = DEFAULT_ROOT) {
  const assetsDir = path.join(rootDir, "assets");
  const contribDir = path.join(rootDir, "profile-3d-contrib");
  fs.mkdirSync(assetsDir, { recursive: true });
  fs.mkdirSync(contribDir, { recursive: true });

  const outputs = {
    "profile-header.svg": renderBanner({ mobile: false }),
    "profile-header-mobile.svg": renderBanner({ mobile: true }),
    "section-overview.svg": renderSectionHeader("01", "OVERVIEW", "CANDIDATE SUMMARY"),
    "section-projects.svg": renderSectionHeader("02", "FEATURED WORK", "SHIPPED SYSTEMS"),
    "section-stack.svg": renderSectionHeader("03", "TECH STACK", "CORE CAPABILITIES"),
    "section-activity.svg": renderSectionHeader("04", "ACTIVITY LOG", "3D CONTRIBUTIONS"),
    "link-email.svg": renderLinkButton("EMAIL", 86, "mail"),
    "link-projects.svg": renderLinkButton("PROJECTS", 108, "repo"),
    "link-facebook.svg": renderLinkButton("FACEBOOK", 108, "external"),
    "link-instagram.svg": renderLinkButton("INSTAGRAM", 116, "external"),
    "section-divider.svg": renderDivider(),
  };

  for (const [name, content] of Object.entries(outputs)) {
    fs.writeFileSync(path.join(assetsDir, name), `${content}\n`, "utf8");
  }

  const contribPath = path.join(contribDir, "profile-compact.svg");
  if (!fs.existsSync(contribPath)) {
    fs.writeFileSync(contribPath, `${renderContribPlaceholder()}\n`, "utf8");
  }

  const hashes = {};
  for (const bannerName of ["profile-header.svg", "profile-header-mobile.svg"]) {
    const bytes = fs.readFileSync(path.join(assetsDir, bannerName));
    hashes[bannerName] = crypto.createHash("sha256").update(bytes).digest("hex").slice(0, 12);
  }

  const readmePath = path.join(rootDir, "README.md");
  if (fs.existsSync(readmePath)) {
    const current = fs.readFileSync(readmePath, "utf8");
    const next = updateReadmeHashes(current, hashes);
    if (next !== current) {
      fs.writeFileSync(readmePath, next, "utf8");
    }
  }

  return hashes;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
  const hashes = buildAllAssets(DEFAULT_ROOT);
  console.log("Built profile assets:", Object.entries(hashes).map(([k, v]) => `${k}?v=${v}`).join(", "));
}
