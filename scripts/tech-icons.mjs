/**
 * Crisp 24x24 geometric SVG icons rendered at 26x26 inside stack-card SVGs.
 * Self-contained (zero external icon CDNs) and theme-aware via stroke/fill color.
 */

const ICON_PATHS = {
  "C#": (c) =>
    `<path d="M12 2L20.6 7V17L12 22L3.4 17V7Z" fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round"/>` +
    `<path d="M10.8 9A3.4 3.4 0 1 0 10.8 15M14.2 9.2L13.3 14.8M16.8 9.2L15.9 14.8M12.5 10.9H17.5M12.2 13.1H17.2" fill="none" stroke="${c}" stroke-width="1.85" stroke-linecap="round"/>`,

  ".NET 8": (c) =>
    `<circle cx="3.2" cy="15.2" r="1.4" fill="${c}"/>` +
    `<path d="M6.2 16V8L10.2 16V8M15.8 8H12.6V16H15.8M12.6 12H15.2M17.6 8H21.8M19.7 8V16" fill="none" stroke="${c}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`,

  "ASP.NET Core": (c) =>
    `<circle cx="12" cy="12" r="8.8" fill="none" stroke="${c}" stroke-width="2"/>` +
    `<ellipse cx="12" cy="12" rx="4.1" ry="8.8" fill="none" stroke="${c}" stroke-width="1.7"/>` +
    `<path d="M3.6 9.3H20.4M3.6 14.7H20.4" fill="none" stroke="${c}" stroke-width="1.7"/>`,

  "EF Core": (c) =>
    `<ellipse cx="9" cy="6.2" rx="5.8" ry="2.6" fill="none" stroke="${c}" stroke-width="1.9"/>` +
    `<path d="M3.2 6.2V16.8C3.2 18.3 5.8 19.5 9 19.5C12.2 19.5 14.8 18.3 14.8 16.8V6.2M3.2 11.5C3.2 13 5.8 14.2 9 14.2C12.2 14.2 14.8 13 14.8 11.5" fill="none" stroke="${c}" stroke-width="1.9"/>` +
    `<rect x="15.8" y="13.2" width="5.8" height="5.8" rx="1.2" fill="none" stroke="${c}" stroke-width="1.9"/>` +
    `<path d="M14.8 16H15.8" stroke="${c}" stroke-width="1.9"/>`,

  "REST APIs": (c) =>
    `<path d="M6.8 6.5L3 12L6.8 17.5M17.2 6.5L21 12L17.2 17.5" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="M9.2 9.8H14.8M13.1 8.1L14.8 9.8L13.1 11.5M14.8 14.2H9.2M10.9 12.5L9.2 14.2L10.9 15.9" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`,

  "Clean Architecture": (c) =>
    `<circle cx="12" cy="12" r="9.2" fill="none" stroke="${c}" stroke-width="1.85"/>` +
    `<circle cx="12" cy="12" r="5.8" fill="none" stroke="${c}" stroke-width="1.85"/>` +
    `<circle cx="12" cy="12" r="2.7" fill="${c}"/>`,

  Java: (c) =>
    `<path d="M5.5 10.8H16V15.5A4.2 4.2 0 0 1 11.8 19.7H9.7A4.2 4.2 0 0 1 5.5 15.5Z" fill="none" stroke="${c}" stroke-width="1.95" stroke-linejoin="round"/>` +
    `<path d="M16 11.8H18.2A2.2 2.2 0 0 1 18.2 16.2H16M8.8 7.8C8.8 6.3 10.4 6.3 10.4 4.6M13 7.8C13 6.3 14.6 6.3 14.6 4.6" fill="none" stroke="${c}" stroke-width="1.85" stroke-linecap="round"/>`,

  "SQL Server": (c) =>
    `<ellipse cx="12" cy="5.6" rx="7.3" ry="2.9" fill="none" stroke="${c}" stroke-width="1.95"/>` +
    `<path d="M4.7 5.6V18.4C4.7 20 8 21.3 12 21.3C16 21.3 19.3 20 19.3 18.4V5.6M4.7 10.1C4.7 11.7 8 13 12 13C16 13 19.3 11.7 19.3 10.1M4.7 14.4C4.7 16 8 17.3 12 17.3C16 17.3 19.3 16 19.3 14.4" fill="none" stroke="${c}" stroke-width="1.85"/>`,

  PostgreSQL: (c) =>
    `<path d="M7.3 8.2C4.8 8.2 3.5 10.4 4.1 13.1C4.6 15.7 6.5 16.8 8.3 16.5M16.7 8.2C19.2 8.2 20.5 10.4 19.9 13.1C19.4 15.7 17.5 16.8 15.7 16.5" fill="none" stroke="${c}" stroke-width="1.9" stroke-linecap="round"/>` +
    `<path d="M7.8 10.5C7.8 6.7 9.7 4.6 12 4.6C14.3 4.6 16.2 6.7 16.2 10.5V15.8C16.2 18.4 14.9 20 13.5 20C12.4 20 12.1 18.9 12.1 17.5V14.6" fill="none" stroke="${c}" stroke-width="1.95" stroke-linecap="round"/>` +
    `<circle cx="10.3" cy="10.2" r="1.2" fill="${c}"/><circle cx="13.7" cy="10.2" r="1.2" fill="${c}"/>`,

  JWT: (c) =>
    `<path d="M12 2.5V8.8M12 15.2V21.5M3.8 7.2L9.2 10.4M14.8 13.6L20.2 16.8M20.2 7.2L14.8 10.4M9.2 13.6L3.8 16.8" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round"/>`,

  Docker: (c) =>
    `<rect x="6" y="8.8" width="3" height="2.6" rx="0.5" fill="${c}"/><rect x="9.8" y="8.8" width="3" height="2.6" rx="0.5" fill="${c}"/><rect x="13.6" y="8.8" width="3" height="2.6" rx="0.5" fill="${c}"/><rect x="9.8" y="5.4" width="3" height="2.6" rx="0.5" fill="${c}"/>` +
    `<path d="M3 13H19.2C20 11.7 21 11.3 21.8 11.7C21.5 13.2 20.8 14.1 19.8 14.4C19 17.9 15.9 19.6 11.5 19.6C6.4 19.6 3.3 17.4 3 13Z" fill="none" stroke="${c}" stroke-width="1.9" stroke-linejoin="round"/>`,

  Git: (c) =>
    `<circle cx="6.8" cy="5.8" r="2.4" fill="none" stroke="${c}" stroke-width="2"/>` +
    `<circle cx="6.8" cy="18.2" r="2.4" fill="none" stroke="${c}" stroke-width="2"/>` +
    `<circle cx="17.2" cy="10" r="2.4" fill="none" stroke="${c}" stroke-width="2"/>` +
    `<path d="M6.8 8.2V15.8M17.2 12.4C17.2 15.3 14.1 16.3 9.2 17.6" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round"/>`,

  "GitHub Actions": (c) =>
    `<circle cx="12" cy="12" r="8.8" fill="none" stroke="${c}" stroke-width="2"/>` +
    `<path d="M9.8 8.2L16.4 12L9.8 15.8Z" fill="${c}"/>`,

  xUnit: (c) =>
    `<rect x="3.5" y="3.5" width="17" height="17" rx="3.5" fill="none" stroke="${c}" stroke-width="1.95"/>` +
    `<path d="M8 8.5L13 15.5M13 8.5L8 15.5" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round"/>` +
    `<path d="M14.5 13.4L16.2 15.2L19 11.4" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,

  "Unit Testing": (c) =>
    `<path d="M12 2.8L19.6 6V11.8C19.6 16.5 16.4 19.9 12 21.4C7.6 19.9 4.4 16.5 4.4 11.8V6Z" fill="none" stroke="${c}" stroke-width="1.95" stroke-linejoin="round"/>` +
    `<path d="M8.5 12.2L11 14.7L15.8 9.6" fill="none" stroke="${c}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>`,

  HTML5: (c) =>
    `<path d="M4.2 3.6H19.8L18.3 18.5L12 20.4L5.7 18.5Z" fill="none" stroke="${c}" stroke-width="1.95" stroke-linejoin="round"/>` +
    `<path d="M15.6 8.3H8.6L8.9 11.8H15.2L14.7 15.6L12 16.4L9.3 15.6L9.1 13.9" fill="none" stroke="${c}" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"/>`,

  CSS3: (c) =>
    `<path d="M4.2 3.6H19.8L18.3 18.5L12 20.4L5.7 18.5Z" fill="none" stroke="${c}" stroke-width="1.95" stroke-linejoin="round"/>` +
    `<path d="M8.4 8.3H15.6L15 15.4L12 16.4L9 15.4M9 11.8H15.2" fill="none" stroke="${c}" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"/>`,

  Bootstrap: (c) =>
    `<rect x="3.6" y="3.6" width="16.8" height="16.8" rx="3.8" fill="none" stroke="${c}" stroke-width="1.95"/>` +
    `<path d="M9.3 7.8V16.2M9.3 7.8H13.2A2.1 2.1 0 0 1 13.2 12H9.3M9.3 12H13.6A2.1 2.1 0 0 1 13.6 16.2H9.3" fill="none" stroke="${c}" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round"/>`,

  "React Native (Basic)": (c) =>
    `<circle cx="12" cy="12" r="2.1" fill="${c}"/>` +
    `<ellipse cx="12" cy="12" rx="9.4" ry="3.8" fill="none" stroke="${c}" stroke-width="1.7"/>` +
    `<ellipse cx="12" cy="12" rx="9.4" ry="3.8" transform="rotate(60 12 12)" fill="none" stroke="${c}" stroke-width="1.7"/>` +
    `<ellipse cx="12" cy="12" rx="9.4" ry="3.8" transform="rotate(120 12 12)" fill="none" stroke="${c}" stroke-width="1.7"/>`,

  WinForms: (c) =>
    `<rect x="3.6" y="4" width="7.3" height="6.8" rx="1.2" fill="none" stroke="${c}" stroke-width="1.9"/>` +
    `<rect x="13.1" y="4" width="7.3" height="6.8" rx="1.2" fill="none" stroke="${c}" stroke-width="1.9"/>` +
    `<rect x="3.6" y="13.2" width="7.3" height="6.8" rx="1.2" fill="none" stroke="${c}" stroke-width="1.9"/>` +
    `<rect x="13.1" y="13.2" width="7.3" height="6.8" rx="1.2" fill="none" stroke="${c}" stroke-width="1.9"/>`,
};

export function renderTechIcon(name, x, y, size = 26, color = "#38BDF8") {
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
