import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import opentype from "opentype.js";

import {
  THEMES,
  computeShortHash,
  cornerTicks,
  escapeXml,
  getTheme,
  monoText,
  ntMonogram,
  updateReadmeHashes,
} from "./theme.mjs";
import { renderTechIcon } from "./tech-icons.mjs";

export { escapeXml, updateReadmeHashes };

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_ROOT = path.resolve(__dirname, "..");
const FONT_PATH = path.join(DEFAULT_ROOT, "assets", "fonts", "SpaceGrotesk-Bold.ttf");

let cachedFont = null;
function getFont() {
  if (!cachedFont) {
    cachedFont = opentype.loadSync(FONT_PATH);
  }
  return cachedFont;
}

export function outlineText(text, x, y, fontSize, fill = THEMES.dark.text, letterSpacing = -0.02) {
  const font = getFont();
  const svgPath = font.getPath(text, x, y, fontSize, { kerning: true, letterSpacing });
  const d = svgPath.toPathData(2);
  return `<path aria-label="${escapeXml(text)}" fill="${fill}" d="${d}"/>`;
}

function renderDesktopArchDiagram(t) {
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
      const border = layer.highlight ? t.accent : t.line;
      const bg = layer.highlight ? t.accentBg : t.panelAlt;
      const numBg = layer.highlight ? t.accent : t.numBg;
      const numFill = layer.highlight ? t.onAccent : t.accent;
      const arrowY = ly + 56;
      let connector = "";
      if (idx === 0 || idx === 1) {
        connector = `<path class="arch-arrow arch-arrow-${idx + 1}" d="M${x + 214} ${arrowY}V${arrowY + 14}M${x + 210} ${arrowY + 10}L${x + 214} ${arrowY + 15}L${x + 218} ${arrowY + 10}" stroke="${t.accent}" stroke-width="1.6" fill="none"/>`;
      } else if (idx === 2) {
        connector = `<path class="arch-arrow arch-arrow-3" d="M${x + 214} ${arrowY + 15}V${arrowY + 1}M${x + 210} ${arrowY + 5}L${x + 214} ${arrowY}L${x + 218} ${arrowY + 5}" stroke="${t.accent}" stroke-width="1.6" fill="none"/>`;
      }
      return `<g>
  <rect x="${x + 20}" y="${ly}" width="${w - 40}" height="56" rx="3" fill="${bg}" stroke="${border}" stroke-width="${layer.highlight ? "1.5" : "1"}"/>
  <rect x="${x + 30}" y="${ly + 14}" width="28" height="28" rx="2" fill="${numBg}"/>
  ${monoText(layer.num, x + 44, ly + 32, 11, numFill, 'text-anchor="middle"')}
  ${monoText(layer.name, x + 70, ly + 25, 13, layer.highlight ? t.accent : t.text, 'letter-spacing="1.1"')}
  ${monoText(layer.detail, x + 70, ly + 43, 10.5, t.muted)}
  ${connector}
</g>`;
    })
    .join("\n");

  const headerPath = `M${x + 4} ${y}H${x + w - 4}Q${x + w} ${y} ${x + w} ${y + 4}V${y + 38}H${x}V${y + 4}Q${x} ${y} ${x + 4} ${y}Z`;

  return `<g>
  <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${t.panel}" stroke="${t.line}"/>
  <path d="${headerPath}" fill="${t.panelHeader}"/>
  <line x1="${x}" y1="${y + 38}" x2="${x + w}" y2="${y + 38}" stroke="${t.line}"/>
  <circle cx="${x + 18}" cy="${y + 19}" r="3.5" fill="${t.accent}"/>
  ${monoText("CLEAN ARCHITECTURE // .NET", x + 32, y + 23, 11, t.muted, 'letter-spacing="1.1"')}
  <rect x="${x + w - 76}" y="${y + 10}" width="60" height="18" rx="2" fill="${t.accentBg}" stroke="${t.accentDim}"/>
  ${monoText(".NET 8", x + w - 46, y + 23, 10, t.accent, 'text-anchor="middle"')}
  ${rows}
  <line x1="${x + 20}" y1="${y + h - 32}" x2="${x + w - 20}" y2="${y + h - 32}" stroke="${t.line}"/>
  ${monoText("LAYERS: 04", x + 22, y + h - 13, 10, t.subtle)}
  ${monoText("DEPENDENCY -> DOMAIN", x + w / 2, y + h - 13, 10, t.subtle, 'text-anchor="middle"')}
  ${monoText("DOCKER READY", x + w - 22, y + h - 13, 10, t.accent, 'text-anchor="end"')}
</g>`;
}

function renderMobileArchStrip(t) {
  const y = 352;
  const nodes = [
    { num: "01", name: "API", sub: "REST / JWT", highlight: false },
    { num: "02", name: "APPLICATION", sub: "Use Cases", highlight: false },
    { num: "03", name: "DOMAIN", sub: "Core Rules", highlight: true },
    { num: "04", name: "INFRA", sub: "EF / Docker", highlight: false },
  ];
  const cardW = 142;
  const gap = 16;
  const innerStartX = 52;

  return `<g>
  <rect x="36" y="${y}" width="648" height="122" rx="4" fill="${t.panel}" stroke="${t.line}"/>
  ${monoText("CLEAN ARCHITECTURE // .NET 8 SYSTEM LAYERS", 52, y + 24, 11, t.muted, 'letter-spacing="1"')}
  ${nodes
    .map((node, i) => {
      const nx = innerStartX + i * (cardW + gap);
      const border = node.highlight ? t.accent : t.line;
      const fill = node.highlight ? t.accentBg : t.panelAlt;
      return `<g>
    <rect x="${nx}" y="${y + 40}" width="${cardW}" height="66" rx="3" fill="${fill}" stroke="${border}"/>
    ${monoText(node.num, nx + 12, y + 59, 10, t.accent)}
    ${monoText(node.name, nx + 12, y + 77, 12.5, node.highlight ? t.accent : t.text)}
    ${monoText(node.sub, nx + 12, y + 95, 10, t.muted)}
  </g>`;
    })
    .join("\n")}
</g>`;
}

export function renderBanner({ mobile = false, theme = "dark" } = {}) {
  const t = getTheme(theme);
  const w = mobile ? 720 : 1200;
  const h = mobile ? 580 : 460;

  const commonDefs = `<style>
  @keyframes status-pulse {
    0%, 100% { opacity: 0.22; transform: scale(1); }
    50% { opacity: 0.55; transform: scale(1.45); }
  }
  @keyframes flow-blink {
    0%, 100% { opacity: 0.35; }
    50% { opacity: 1; }
  }
  .status-ring {
    transform-box: fill-box;
    transform-origin: center;
    animation: status-pulse 2.6s ease-in-out infinite;
  }
  .arch-arrow { animation: flow-blink 2.4s ease-in-out infinite; }
  .arch-arrow-2 { animation-delay: 0.6s; }
  .arch-arrow-3 { animation-delay: 1.2s; }
  @media (prefers-reduced-motion: reduce) {
    .status-ring, .arch-arrow { animation: none; }
  }
</style>
<defs>
  <pattern id="bp-grid" width="40" height="40" patternUnits="userSpaceOnUse">
    <path d="M40 0H0V40" fill="none" stroke="${t.grid}" stroke-width="1"/>
  </pattern>
  <radialGradient id="bp-glow" cx="${mobile ? "80%" : "82%"}" cy="24%" r="55%">
    <stop offset="0%" stop-color="${t.accent}" stop-opacity="${t.glowOpacity}"/>
    <stop offset="100%" stop-color="${t.bg}" stop-opacity="0"/>
  </radialGradient>
</defs>`;

  if (!mobile) {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="title desc">
<title id="title">Nguyen Nhat Truong — Backend .NET Developer</title>
<desc id="desc">Systems Blueprint profile banner for Nguyen Nhat Truong (trngnguyn), Backend .NET Fresher and FPT University graduate in Ho Chi Minh City, Vietnam.</desc>
${commonDefs}
<rect width="${w}" height="${h}" fill="${t.bg}"/>
<rect width="${w}" height="${h}" fill="url(#bp-grid)"/>
<rect width="${w}" height="${h}" fill="url(#bp-glow)"/>
<rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" fill="none" stroke="${t.line}"/>
${cornerTicks(w, h, t.accent)}
<rect x="48" y="44" width="64" height="64" rx="4" fill="${t.accent}"/>
${ntMonogram(48, 44, 64, t.onAccent)}
${monoText("NGUYEN NHAT TRUONG", 130, 66, 17, t.text, 'letter-spacing="1.4"')}
${monoText("FPT UNIVERSITY GRADUATE · HO CHI MINH CITY, VN", 130, 87, 11.5, t.muted, 'letter-spacing="0.7"')}
${monoText("GITHUB // @trngnguyn", 130, 105, 11, t.accent, 'letter-spacing="1"')}
${outlineText("NHAT TRUONG", 44, 234, 94, t.text, -0.02)}
${monoText("BACKEND .NET DEVELOPER", 48, 278, 21, t.accent, 'letter-spacing="2.2"')}
${monoText("ASP.NET CORE · CLEAN ARCHITECTURE · REST APIs · DOCKER", 48, 310, 13, t.muted, 'letter-spacing="0.8"')}
<line x1="48" y1="362" x2="684" y2="362" stroke="${t.line}" stroke-width="1"/>
<line x1="48" y1="362" x2="178" y2="362" stroke="${t.accent}" stroke-width="2.5"/>
<circle class="status-ring" cx="56" cy="400" r="9" fill="${t.status}" fill-opacity="0.22"/>
<circle cx="56" cy="400" r="4.5" fill="${t.status}"/>
${monoText("OPEN TO WORK — BACKEND .NET FRESHER", 74, 405, 13, t.text, 'letter-spacing="1.1"')}
${renderDesktopArchDiagram(t)}
</svg>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="title desc">
<title id="title">Nguyen Nhat Truong — Backend .NET Developer</title>
<desc id="desc">Mobile Systems Blueprint profile banner for Nguyen Nhat Truong (trngnguyn), Backend .NET Fresher in Ho Chi Minh City, Vietnam.</desc>
${commonDefs}
<rect width="${w}" height="${h}" fill="${t.bg}"/>
<rect width="${w}" height="${h}" fill="url(#bp-grid)"/>
<rect width="${w}" height="${h}" fill="url(#bp-glow)"/>
<rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" fill="none" stroke="${t.line}"/>
${cornerTicks(w, h, t.accent)}
<rect x="36" y="36" width="60" height="60" rx="4" fill="${t.accent}"/>
${ntMonogram(36, 36, 60, t.onAccent)}
${monoText("NGUYEN NHAT TRUONG", 112, 57, 16, t.text, 'letter-spacing="1.2"')}
${monoText("FPT UNIVERSITY · HO CHI MINH CITY, VN", 112, 77, 11.5, t.muted, 'letter-spacing="0.6"')}
${monoText("GITHUB // @trngnguyn", 112, 95, 11, t.accent, 'letter-spacing="0.9"')}
${outlineText("NHAT TRUONG", 34, 218, 86, t.text, -0.02)}
${monoText("BACKEND .NET DEVELOPER", 36, 260, 20, t.accent, 'letter-spacing="2"')}
${monoText("ASP.NET CORE · CLEAN ARCHITECTURE · DOCKER", 36, 294, 13, t.muted, 'letter-spacing="0.7"')}
${renderMobileArchStrip(t)}
<line x1="36" y1="504" x2="684" y2="504" stroke="${t.line}" stroke-width="1"/>
<line x1="36" y1="504" x2="176" y2="504" stroke="${t.accent}" stroke-width="2.5"/>
<circle class="status-ring" cx="46" cy="540" r="9" fill="${t.status}" fill-opacity="0.22"/>
<circle cx="46" cy="540" r="4.5" fill="${t.status}"/>
${monoText("OPEN TO WORK — BACKEND .NET FRESHER", 64, 545, 13, t.text, 'letter-spacing="1"')}
</svg>`;
}

export function renderSectionHeader(number, title, subtitle, theme = "dark") {
  const t = getTheme(theme);
  const font = getFont();
  const titlePath = font.getPath(title, 82, 43, 32, { kerning: true, letterSpacing: -0.015 });
  const titleEnd = Math.ceil(titlePath.getBoundingBox().x2);
  const lineStart = Math.min(Math.max(300, titleEnd + 32), 900);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="64" viewBox="0 0 1200 64" role="img" aria-label="${escapeXml(`${number}. ${title}`)}">
<style>@media(max-width:500px){.detail{display:none}}</style>
<rect width="1200" height="64" rx="4" fill="${t.bg}"/>
<rect x="0.5" y="0.5" width="1199" height="63" rx="4" fill="none" stroke="${t.line}"/>
<rect x="1" y="10" width="4" height="44" rx="1" fill="${t.accent}"/>
<rect x="20" y="11" width="42" height="42" rx="3" fill="${t.accent}"/>
${monoText(number, 41, 39, 19, t.onAccent, 'text-anchor="middle"')}
<path aria-label="${escapeXml(title)}" fill="${t.text}" d="${titlePath.toPathData(2)}"/>
<g class="detail">
  <line x1="${lineStart}" y1="32" x2="932" y2="32" stroke="${t.line}" stroke-width="1"/>
  <rect x="942" y="29" width="6" height="6" fill="${t.accent}"/>
  ${monoText(subtitle, 1176, 37, 13.5, t.muted, 'text-anchor="end" letter-spacing="1.4"')}
</g>
</svg>`;
}

export function renderLinkButton(label, width, iconType = "external", theme = "dark") {
  const t = getTheme(theme);
  const ix = width - 20;
  let icon = `<path d="M${ix + 2} 18L${ix + 10} 10M${ix + 4} 10H${ix + 10}V16"/>`;
  if (iconType === "mail") {
    icon = `<rect x="${ix}" y="10" width="12" height="9" rx="1"/><path d="M${ix} 11L${ix + 6} 15.5L${ix + 12} 11"/>`;
  } else if (iconType === "repo") {
    icon = `<path d="M${ix + 2} 10H${ix + 11}V19H${ix + 2}Z M${ix + 5} 13H${ix + 8} M${ix + 5} 16H${ix + 8}"/>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="28" viewBox="0 0 ${width} 28" role="img" aria-label="${escapeXml(label)}">
<rect x="0.5" y="0.5" width="${width - 1}" height="27" rx="3" fill="${t.bg}" stroke="${t.line}"/>
<rect x="1" y="6" width="3" height="16" rx="1" fill="${t.accent}"/>
${monoText(label, 12, 18, 10.5, t.text, 'letter-spacing="1"')}
<g fill="none" stroke="${t.accent}" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">${icon}</g>
</svg>`;
}

export function renderStackCard(theme = "dark") {
  const t = getTheme(theme);
  const w = 1200;
  const rows = [
    {
      category: "BACKEND",
      items: [
        { name: "C#", primary: true },
        { name: "ASP.NET Core", primary: true },
        { name: "EF Core", primary: true },
        { name: "REST APIs", primary: true },
        { name: "Clean Architecture", primary: true },
      ],
    },
    {
      category: "DATA & AUTH",
      items: [
        { name: "SQL Server", primary: true },
        { name: "PostgreSQL", primary: true },
        { name: "JWT", primary: true },
      ],
    },
    {
      category: "DEVOPS & TESTING",
      items: [
        { name: "Docker", primary: true },
        { name: "xUnit", primary: true },
        { name: "Unit Testing", primary: true },
        { name: "Git", primary: false },
        { name: "GitHub Actions", primary: false },
      ],
    },
    {
      category: "MOBILE & DESKTOP",
      items: [
        { name: "React Native (Basic)", primary: false },
        { name: "WinForms", primary: false },
      ],
    },
  ];

  const startX = 254;
  const maxX = w - 24;
  const pillH = 48;
  const iconBox = 34;
  const iconSize = 26;
  const gapX = 10;
  const gapY = 10;
  const rowPadY = 12;
  const padY = 18;

  // Pre-lay out pills per category with clean automatic line wrapping
  const laidOutRows = rows.map((row) => {
    const lines = [];
    let currentLine = [];
    let cursorX = startX;

    for (const item of row.items) {
      const pillW = Math.round(item.name.length * 9.8 + 66);
      if (currentLine.length > 0 && cursorX + pillW > maxX) {
        lines.push(currentLine);
        currentLine = [];
        cursorX = startX;
      }
      currentLine.push({ ...item, x: cursorX, width: pillW });
      cursorX += pillW + gapX;
    }
    if (currentLine.length > 0) lines.push(currentLine);

    const height = rowPadY * 2 + lines.length * pillH + (lines.length - 1) * gapY;
    return { category: row.category, lines, height };
  });

  const h = padY * 2 + laidOutRows.reduce((sum, r) => sum + r.height, 0);
  const secondaryIconColor = theme === "light" ? "#334155" : "#CBD5E1";

  let cursorY = padY;
  const renderedRows = laidOutRows
    .map((row, idx) => {
      const ry = cursorY;
      cursorY += row.height;
      const midY = ry + row.height / 2;
      const divider =
        idx < laidOutRows.length - 1
          ? `<line x1="20" y1="${ry + row.height}" x2="${w - 20}" y2="${ry + row.height}" stroke="${t.line}" stroke-width="1"/>`
          : "";

      const pills = row.lines
        .map((line, lineIdx) => {
          const pillY = ry + rowPadY + lineIdx * (pillH + gapY);
          return line
            .map((item) => {
              const fill = item.primary ? t.accentBg : t.panelAlt;
              const stroke = item.primary ? t.accentDim : t.line;
              const iconBoxFill = item.primary ? t.accent : t.line;
              const iconBoxOpacity = item.primary ? (theme === "light" ? "0.14" : "0.16") : (theme === "light" ? "0.45" : "0.55");
              const iconColor = item.primary ? t.accent : secondaryIconColor;
              const textFill = item.primary ? t.text : t.muted;
              const boxX = item.x + 7;
              const boxY = pillY + (pillH - iconBox) / 2;
              const iconX = boxX + (iconBox - iconSize) / 2;
              const iconY = boxY + (iconBox - iconSize) / 2;
              return `<g>
    <rect x="${item.x}" y="${pillY}" width="${item.width}" height="${pillH}" rx="5" fill="${fill}" stroke="${stroke}" stroke-width="1.2"/>
    <rect x="${boxX}" y="${boxY}" width="${iconBox}" height="${iconBox}" rx="4" fill="${iconBoxFill}" fill-opacity="${iconBoxOpacity}"/>
    ${renderTechIcon(item.name, iconX, iconY, iconSize, iconColor)}
    ${monoText(item.name, item.x + 50, pillY + 29.5, 16, textFill)}
  </g>`;
            })
            .join("\n");
        })
        .join("\n");

      return `<g>
  <rect x="24" y="${midY - 12}" width="4" height="24" rx="1" fill="${t.accent}"/>
  ${monoText(row.category, 38, midY + 6, 16, t.text, 'letter-spacing="1"')}
  ${pills}
  ${divider}
</g>`;
    })
    .join("\n");

  const desc = rows.map((r) => `${r.category}: ${r.items.map((i) => i.name).join(", ")}`).join("; ");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="stack-title stack-desc">
<title id="stack-title">Tech Stack — Nguyen Nhat Truong</title>
<desc id="stack-desc">${escapeXml(desc)}</desc>
<rect width="${w}" height="${h}" rx="4" fill="${t.bg}"/>
<rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="4" fill="none" stroke="${t.line}"/>
<line x1="232" y1="16" x2="232" y2="${h - 16}" stroke="${t.line}" stroke-width="1"/>
${renderedRows}
</svg>`;
}

const AFTER_HOURS_ICONS = {
  music: (c) =>
    `<path d="M4 13V12A8 8 0 0 1 20 12V13" fill="none" stroke="${c}" stroke-width="1.95" stroke-linecap="round"/>` +
    `<rect x="3" y="13" width="4" height="6.8" rx="1.8" fill="none" stroke="${c}" stroke-width="1.9"/>` +
    `<rect x="17" y="13" width="4" height="6.8" rx="1.8" fill="none" stroke="${c}" stroke-width="1.9"/>` +
    `<path d="M10 15.2V18.2M12 13.2V19.2M14 15.2V18.2" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/>`,
  bots: (c) =>
    `<path d="M12 3.5V6.5M2.4 11.5V14.5M21.6 11.5V14.5" fill="none" stroke="${c}" stroke-width="1.9" stroke-linecap="round"/>` +
    `<circle cx="12" cy="2.6" r="1.2" fill="${c}"/>` +
    `<rect x="4.2" y="6.5" width="15.6" height="12.5" rx="3" fill="none" stroke="${c}" stroke-width="1.95"/>` +
    `<circle cx="9.2" cy="12" r="1.4" fill="${c}"/>` +
    `<circle cx="14.8" cy="12" r="1.4" fill="${c}"/>` +
    `<path d="M9.2 15.8H14.8" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/>`,
  reading: (c) =>
    `<path d="M12 6.5C10 5 7 4.5 3.5 5V18.5C7 18 10 18.5 12 20C14 18.5 17 18 20.5 18.5V5C17 4.5 14 5 12 6.5Z" fill="none" stroke="${c}" stroke-width="1.9" stroke-linejoin="round"/>` +
    `<path d="M12 6.5V20M6.2 9.5H9.5M6.2 12.8H9.5M14.5 9.5H17.8M14.5 12.8H17.8" fill="none" stroke="${c}" stroke-width="1.7" stroke-linecap="round"/>`,
  rpg: (c) =>
    `<path d="M12 2.8L19.4 6V11.8C19.4 16.5 16.2 19.8 12 21.3C7.8 19.8 4.6 16.5 4.6 11.8V6Z" fill="none" stroke="${c}" stroke-width="1.95" stroke-linejoin="round"/>` +
    `<path d="M12 7.2V16.6M9.3 13.6H14.7M10.1 9.6L12 7.2L13.9 9.6" fill="none" stroke="${c}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`,
};

export function renderAfterHoursCard(theme = "dark") {
  const t = getTheme(theme);
  const w = 1200;
  const h = 236;
  const items = [
    {
      num: "01",
      icon: "music",
      title: "MUSIC",
      detail: "Playlists & soundtracks to stay in flow and unwind.",
    },
    {
      num: "02",
      icon: "bots",
      title: "BOTS & SIDE TOOLS",
      detail: "Building small bots and utility scripts for fun.",
    },
    {
      num: "03",
      icon: "reading",
      title: "READING",
      detail: "Stepping away from the screen with a good book.",
    },
    {
      num: "04",
      icon: "rpg",
      title: "RPG GAMING",
      detail: "Grind-heavy RPGs — builds, loot & long-term mastery.",
    },
  ];

  const tileW = 568;
  const tileH = 90;
  const iconBox = 46;
  const iconSize = 28;
  const iconScale = (iconSize / 24).toFixed(4);
  const iconBoxOpacity = theme === "light" ? "0.14" : "0.16";

  const tiles = items
    .map((item, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const tx = 24 + col * (tileW + 16);
      const ty = 20 + row * (tileH + 16);
      const boxX = tx + 18;
      const boxY = ty + (tileH - iconBox) / 2;
      const iconX = boxX + (iconBox - iconSize) / 2;
      const iconY = boxY + (iconBox - iconSize) / 2;
      const iconBody = AFTER_HOURS_ICONS[item.icon](t.accent);

      return `<g>
  <rect x="${tx}" y="${ty}" width="${tileW}" height="${tileH}" rx="4" fill="${t.panelAlt}" stroke="${t.line}" stroke-width="1"/>
  <rect x="${tx + 1}" y="${ty + 15}" width="4" height="60" rx="1" fill="${t.accent}"/>
  <rect x="${boxX}" y="${boxY}" width="${iconBox}" height="${iconBox}" rx="5" fill="${t.accent}" fill-opacity="${iconBoxOpacity}"/>
  <g transform="translate(${iconX} ${iconY}) scale(${iconScale})">${iconBody}</g>
  ${monoText(item.title, tx + 80, ty + 38, 16, t.text, 'letter-spacing="1"')}
  ${monoText(item.num, tx + tileW - 18, ty + 36, 12, t.subtle, 'text-anchor="end" letter-spacing="0.8"')}
  ${monoText(item.detail, tx + 80, ty + 64, 13.5, t.muted)}
</g>`;
    })
    .join("\n");

  const desc = items.map((i) => `${i.title}: ${i.detail}`).join(" ");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="ah-title ah-desc">
<title id="ah-title">After Hours — Nguyen Nhat Truong</title>
<desc id="ah-desc">${escapeXml(desc)}</desc>
<rect width="${w}" height="${h}" rx="4" fill="${t.bg}"/>
<rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="4" fill="none" stroke="${t.line}"/>
${tiles}
</svg>`;
}

export function renderDivider(theme = "dark") {
  const t = getTheme(theme);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="28" viewBox="0 0 1200 28" role="img" aria-label="Section divider">
<line x1="0" y1="14" x2="1156" y2="14" stroke="${t.line}" stroke-width="1"/>
<line x1="0" y1="14" x2="140" y2="14" stroke="${t.accent}" stroke-width="3"/>
<rect x="148" y="11" width="6" height="6" fill="${t.accent}"/>
${ntMonogram(1168, 2, 24, t.accent)}
</svg>`;
}

export function renderContribPlaceholder(theme = "dark") {
  const t = getTheme(theme);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="840" height="180" viewBox="0 0 840 180" role="img" aria-label="3D GitHub contribution graph placeholder">
<rect width="840" height="180" rx="4" fill="${t.bg}"/>
<rect x="0.5" y="0.5" width="839" height="179" rx="4" fill="none" stroke="${t.line}"/>
${ntMonogram(392, 26, 56, t.accent)}
${monoText("3D CONTRIBUTION GRAPH", 420, 108, 15, t.text, 'text-anchor="middle" letter-spacing="1.6"')}
${monoText("AUTO-UPDATED DAILY VIA GITHUB ACTIONS (.github/workflows/profile-3d.yml)", 420, 134, 11, t.muted, 'text-anchor="middle" letter-spacing="0.6"')}
</svg>`;
}

export function collectAssetHashes(assetsDir) {
  const hashes = {};
  for (const entry of fs.readdirSync(assetsDir, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith(".svg")) continue;
    // Exclude Actions-updated snapshot SVGs so automated runs never touch README.md
    if (entry.name.startsWith("github-snapshot")) continue;
    const bytes = fs.readFileSync(path.join(assetsDir, entry.name));
    hashes[entry.name] = computeShortHash(bytes);
  }
  return hashes;
}

export function buildAllAssets(rootDir = DEFAULT_ROOT) {
  const assetsDir = path.join(rootDir, "assets");
  fs.mkdirSync(assetsDir, { recursive: true });

  const outputs = {};
  for (const theme of ["dark", "light"]) {
    const suffix = theme === "light" ? "-light" : "";
    outputs[`profile-header${suffix}.svg`] = renderBanner({ mobile: false, theme });
    outputs[`profile-header-mobile${suffix}.svg`] = renderBanner({ mobile: true, theme });
    outputs[`section-overview${suffix}.svg`] = renderSectionHeader("01", "OVERVIEW", "CANDIDATE SUMMARY", theme);
    outputs[`section-projects${suffix}.svg`] = renderSectionHeader("02", "FEATURED WORK", "SHIPPED SYSTEMS", theme);
    outputs[`section-stack${suffix}.svg`] = renderSectionHeader("03", "TECH STACK", "CORE CAPABILITIES", theme);
    outputs[`section-activity${suffix}.svg`] = renderSectionHeader("04", "ACTIVITY LOG", "TELEMETRY & 3D GRAPH", theme);
    outputs[`section-after-hours${suffix}.svg`] = renderSectionHeader("05", "AFTER HOURS", "OFF THE CLOCK", theme);
    outputs[`stack-card${suffix}.svg`] = renderStackCard(theme);
    outputs[`after-hours-card${suffix}.svg`] = renderAfterHoursCard(theme);
    outputs[`link-email${suffix}.svg`] = renderLinkButton("EMAIL", 86, "mail", theme);
    outputs[`link-projects${suffix}.svg`] = renderLinkButton("PROJECTS", 108, "repo", theme);
    outputs[`link-facebook${suffix}.svg`] = renderLinkButton("FACEBOOK", 108, "external", theme);
    outputs[`link-instagram${suffix}.svg`] = renderLinkButton("INSTAGRAM", 116, "external", theme);
    outputs[`section-divider${suffix}.svg`] = renderDivider(theme);
  }

  for (const [name, content] of Object.entries(outputs)) {
    fs.writeFileSync(path.join(assetsDir, name), `${content}\n`, "utf8");
  }

  const hashes = collectAssetHashes(assetsDir);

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

const isMain =
  process.argv[1] &&
  path.resolve(process.argv[1]).toLowerCase() === __filename.toLowerCase();
if (isMain) {
  const hashes = buildAllAssets(DEFAULT_ROOT);
  console.log(`Built ${Object.keys(hashes).length} SVG assets and synced README hashes.`);
}
