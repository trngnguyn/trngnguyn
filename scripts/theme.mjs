import crypto from "node:crypto";

export const MONO_FONT = "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";

export const THEMES = {
  dark: {
    bg: "#0B1117",
    panel: "#111A24",
    panelHeader: "#0E1620",
    panelAlt: "#0F1722",
    line: "#1F2D3D",
    grid: "#141E2B",
    text: "#EDF2F7",
    muted: "#8B9BB0",
    subtle: "#64748B",
    accent: "#38BDF8",
    accentBg: "#0D2234",
    accentDim: "#0C4A6E",
    numBg: "#182636",
    onAccent: "#0B1117",
    status: "#34D399",
    glowOpacity: "0.14",
    langPalette: ["#38BDF8", "#818CF8", "#34D399", "#F59E0B", "#94A3B8"],
  },
  light: {
    bg: "#F8FAFC",
    panel: "#FFFFFF",
    panelHeader: "#F1F5F9",
    panelAlt: "#F8FAFC",
    line: "#CBD5E1",
    grid: "#E2E8F0",
    text: "#0F172A",
    muted: "#475569",
    subtle: "#64748B",
    accent: "#0284C7",
    accentBg: "#E0F2FE",
    accentDim: "#7DD3FC",
    numBg: "#E0F2FE",
    onAccent: "#FFFFFF",
    status: "#059669",
    glowOpacity: "0.10",
    langPalette: ["#0284C7", "#4F46E5", "#059669", "#D97706", "#64748B"],
  },
};

export function getTheme(name = "dark") {
  if (!Object.hasOwn(THEMES, name)) {
    throw new Error(`Unknown theme: ${name}`);
  }
  return THEMES[name];
}

export function escapeXml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function monoText(text, x, y, size = 13, fill = THEMES.dark.text, extra = "") {
  const attrs = extra ? ` ${extra}` : "";
  return `<text x="${x}" y="${y}" font-family="${MONO_FONT}" font-weight="600" font-size="${size}" fill="${fill}"${attrs}>${escapeXml(text)}</text>`;
}

export function ntMonogram(x, y, size, fill = THEMES.dark.onAccent) {
  const scale = (size / 100).toFixed(4);
  return `<g transform="translate(${x} ${y}) scale(${scale})" fill="${fill}">
  <path d="M11 78V22H22L42 57V22H53V78H42L22 43V78Z"/>
  <path d="M57 22H89V33H78.5V78H67.5V33H57Z"/>
</g>`;
}

export function cornerTicks(w, h, accent, len = 14) {
  return `<g stroke="${accent}" stroke-width="2" fill="none">
  <path d="M1 ${len}V1H${len}"/>
  <path d="M${w - len} 1H${w - 1}V${len}"/>
  <path d="M1 ${h - len}V${h - 1}H${len}"/>
  <path d="M${w - len} ${h - 1}H${w - 1}V${h - len}"/>
</g>`;
}

export function computeShortHash(bufferOrString) {
  return crypto.createHash("sha256").update(bufferOrString).digest("hex").slice(0, 12);
}

export function updateReadmeHashes(readmeContent, hashes) {
  let updated = readmeContent;
  for (const [name, hash] of Object.entries(hashes)) {
    const relPath = name.includes("/") ? name : `assets/${name}`;
    const escaped = relPath.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const pattern = new RegExp(`\\./${escaped}(?:\\?v=[0-9a-f]+)?`, "g");
    updated = updated.replace(pattern, `./${relPath}?v=${hash}`);
  }
  return updated;
}
