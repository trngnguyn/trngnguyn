/**
 * Crisp 24x24 geometric SVG icons rendered at 16x16 inside stack-card SVGs.
 * Self-contained (zero external icon CDNs) and theme-aware via stroke/fill color.
 */

const ICON_PATHS = {
  "C#": (c) =>
    `<path d="M12 2.5L20.2 7.25V16.75L12 21.5L3.8 16.75V7.25Z" fill="none" stroke="${c}" stroke-width="1.8" stroke-linejoin="round"/>` +
    `<path d="M11.2 9.2A3.4 3.4 0 1 0 11.2 14.8M14.3 9.5L13.5 14.5M16.7 9.5L15.9 14.5M12.8 11H17.3M12.5 13H17" fill="none" stroke="${c}" stroke-width="1.6" stroke-linecap="round"/>`,

  ".NET 8": (c) =>
    `<circle cx="5.5" cy="15.5" r="1.6" fill="${c}"/>` +
    `<path d="M9.5 16V8L15 16V8M18.2 8H21M18.2 12H20.6M18.2 16H21M18.2 8V16" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`,

  "ASP.NET Core": (c) =>
    `<circle cx="12" cy="12" r="8.5" fill="none" stroke="${c}" stroke-width="1.7"/>` +
    `<ellipse cx="12" cy="12" rx="4" ry="8.5" fill="none" stroke="${c}" stroke-width="1.4"/>` +
    `<path d="M4 9.5H20M4 14.5H20" fill="none" stroke="${c}" stroke-width="1.4"/>`,

  "EF Core": (c) =>
    `<ellipse cx="9" cy="6.5" rx="5.5" ry="2.5" fill="none" stroke="${c}" stroke-width="1.7"/>` +
    `<path d="M3.5 6.5V16.5C3.5 17.9 6 19 9 19C12 19 14.5 17.9 14.5 16.5V6.5M3.5 11.5C3.5 12.9 6 14 9 14C12 14 14.5 12.9 14.5 11.5" fill="none" stroke="${c}" stroke-width="1.7"/>` +
    `<rect x="15.5" y="13.5" width="5.5" height="5.5" rx="1" fill="none" stroke="${c}" stroke-width="1.6"/>` +
    `<path d="M14.5 16H15.5" stroke="${c}" stroke-width="1.6"/>`,

  "REST APIs": (c) =>
    `<path d="M7 7L3.5 12L7 17M17 7L20.5 12L17 17" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="M9.5 10H14.5M13 8.5L14.5 10L13 11.5M14.5 14H9.5M11 12.5L9.5 14L11 15.5" fill="none" stroke="${c}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`,

  "Clean Architecture": (c) =>
    `<circle cx="12" cy="12" r="9" fill="none" stroke="${c}" stroke-width="1.5"/>` +
    `<circle cx="12" cy="12" r="5.8" fill="none" stroke="${c}" stroke-width="1.5"/>` +
    `<circle cx="12" cy="12" r="2.4" fill="${c}"/>`,

  Java: (c) =>
    `<path d="M6 11H16V15.5A4 4 0 0 1 12 19.5H10A4 4 0 0 1 6 15.5Z" fill="none" stroke="${c}" stroke-width="1.7" stroke-linejoin="round"/>` +
    `<path d="M16 12H18A2 2 0 0 1 18 16H16M9 8.2C9 6.8 10.5 6.8 10.5 5.2M13 8.2C13 6.8 14.5 6.8 14.5 5.2" fill="none" stroke="${c}" stroke-width="1.6" stroke-linecap="round"/>`,

  "SQL Server": (c) =>
    `<ellipse cx="12" cy="5.8" rx="7" ry="2.8" fill="none" stroke="${c}" stroke-width="1.7"/>` +
    `<path d="M5 5.8V18.2C5 19.7 8.1 21 12 21C15.9 21 19 19.7 19 18.2V5.8M5 10.2C5 11.7 8.1 13 12 13C15.9 13 19 11.7 19 10.2M5 14.4C5 15.9 8.1 17.2 12 17.2C15.9 17.2 19 15.9 19 14.4" fill="none" stroke="${c}" stroke-width="1.6"/>`,

  PostgreSQL: (c) =>
    `<path d="M7.5 8.5C5.2 8.5 4 10.5 4.5 13C5 15.4 6.8 16.5 8.5 16.2M16.5 8.5C18.8 8.5 20 10.5 19.5 13C19 15.4 17.2 16.5 15.5 16.2" fill="none" stroke="${c}" stroke-width="1.6" stroke-linecap="round"/>` +
    `<path d="M8 10.5C8 7 9.8 5 12 5C14.2 5 16 7 16 10.5V15.5C16 18 14.8 19.5 13.5 19.5C12.5 19.5 12.2 18.5 12.2 17.2V14.5" fill="none" stroke="${c}" stroke-width="1.7" stroke-linecap="round"/>` +
    `<circle cx="10.4" cy="10.2" r="1" fill="${c}"/><circle cx="13.6" cy="10.2" r="1" fill="${c}"/>`,

  JWT: (c) =>
    `<path d="M12 3V9M12 15V21M4.2 7.5L9.4 10.5M14.6 13.5L19.8 16.5M19.8 7.5L14.6 10.5M9.4 13.5L4.2 16.5" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round"/>`,

  Docker: (c) =>
    `<rect x="6.5" y="9" width="2.8" height="2.4" rx="0.4" fill="${c}"/><rect x="10" y="9" width="2.8" height="2.4" rx="0.4" fill="${c}"/><rect x="13.5" y="9" width="2.8" height="2.4" rx="0.4" fill="${c}"/><rect x="10" y="5.8" width="2.8" height="2.4" rx="0.4" fill="${c}"/>` +
    `<path d="M3.5 13H19C19.8 11.8 20.8 11.4 21.5 11.8C21.2 13.2 20.5 14 19.6 14.3C18.8 17.6 15.8 19.2 11.6 19.2C6.8 19.2 3.8 17.1 3.5 13Z" fill="none" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/>`,

  Git: (c) =>
    `<circle cx="7" cy="6" r="2.2" fill="none" stroke="${c}" stroke-width="1.8"/>` +
    `<circle cx="7" cy="18" r="2.2" fill="none" stroke="${c}" stroke-width="1.8"/>` +
    `<circle cx="17" cy="10" r="2.2" fill="none" stroke="${c}" stroke-width="1.8"/>` +
    `<path d="M7 8.2V15.8M17 12.2C17 15 14 16 9.2 17.3" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/>`,

  "GitHub Actions": (c) =>
    `<circle cx="12" cy="12" r="8.5" fill="none" stroke="${c}" stroke-width="1.7"/>` +
    `<path d="M10 8.5L16 12L10 15.5Z" fill="${c}"/>`,

  HTML5: (c) =>
    `<path d="M4.5 4H19.5L18.1 18.2L12 20L5.9 18.2Z" fill="none" stroke="${c}" stroke-width="1.7" stroke-linejoin="round"/>` +
    `<path d="M15.4 8.5H8.8L9.1 11.8H15L14.5 15.4L12 16.2L9.5 15.4L9.3 13.8" fill="none" stroke="${c}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,

  CSS3: (c) =>
    `<path d="M4.5 4H19.5L18.1 18.2L12 20L5.9 18.2Z" fill="none" stroke="${c}" stroke-width="1.7" stroke-linejoin="round"/>` +
    `<path d="M8.6 8.5H15.4L14.8 15.2L12 16.2L9.2 15.2M9.2 11.8H15" fill="none" stroke="${c}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,

  Bootstrap: (c) =>
    `<rect x="4" y="4" width="16" height="16" rx="3.5" fill="none" stroke="${c}" stroke-width="1.7"/>` +
    `<path d="M9.5 8V16M9.5 8H13A2 2 0 0 1 13 12H9.5M9.5 12H13.4A2 2 0 0 1 13.4 16H9.5" fill="none" stroke="${c}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>`,

  "React Native (Basic)": (c) =>
    `<circle cx="12" cy="12" r="1.8" fill="${c}"/>` +
    `<ellipse cx="12" cy="12" rx="9" ry="3.6" fill="none" stroke="${c}" stroke-width="1.4"/>` +
    `<ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(60 12 12)" fill="none" stroke="${c}" stroke-width="1.4"/>` +
    `<ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(120 12 12)" fill="none" stroke="${c}" stroke-width="1.4"/>`,

  WinForms: (c) =>
    `<rect x="4" y="4.5" width="7" height="6.5" rx="1" fill="none" stroke="${c}" stroke-width="1.6"/>` +
    `<rect x="13" y="4.5" width="7" height="6.5" rx="1" fill="none" stroke="${c}" stroke-width="1.6"/>` +
    `<rect x="4" y="13" width="7" height="6.5" rx="1" fill="none" stroke="${c}" stroke-width="1.6"/>` +
    `<rect x="13" y="13" width="7" height="6.5" rx="1" fill="none" stroke="${c}" stroke-width="1.6"/>`,
};

export function renderTechIcon(name, x, y, size = 18, color = "#38BDF8") {
  const renderer = ICON_PATHS[name];
  const scale = (size / 24).toFixed(4);
  const body = renderer
    ? renderer(color)
    : `<rect x="6" y="6" width="12" height="12" rx="2" fill="${color}"/>`;
  return `<g transform="translate(${x} ${y}) scale(${scale})">${body}</g>`;
}

export function hasTechIcon(name) {
  return Object.hasOwn(ICON_PATHS, name);
}
