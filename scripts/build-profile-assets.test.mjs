import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  escapeXml,
  outlineText,
  renderBanner,
  renderSectionHeader,
  renderLinkButton,
  renderStackCard,
  renderAfterHoursCard,
  renderDivider,
  renderContribPlaceholder,
  updateReadmeHashes,
  buildAllAssets,
} from "./build-profile-assets.mjs";
import {
  attachReposToWeeks,
  buildDateChunks,
  extractDailyRepoCommitsFromGraphQL,
  getLocalContributionWindow,
  normalizeLanguages,
  parseGraphQLSnapshot,
  parsePublicContributionsHtml,
  renderContrib3DCard,
  summarizeCalendar,
  toLocalDateString,
  renderSnapshotCard,
  writeSnapshotAssets,
} from "./update-github-snapshot.mjs";
import { hasTechIcon } from "./tech-icons.mjs";
import { decodeCamoTargetUrl, extractOutputCamoUrls } from "./purge-camo.mjs";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("escapeXml escapes all XML special characters", () => {
  assert.equal(
    escapeXml(`A & B <tag attr="x"> 'ok'`),
    "A &amp; B &lt;tag attr=&quot;x&quot;&gt; &#39;ok&#39;"
  );
});

test("outlineText converts display text with spaces into SVG path outlines without webfont requests", () => {
  const svgSnippet = outlineText("NHAT TRUONG", 40, 260, 88, "#EDF2F7");
  assert.match(svgSnippet, /<path\b[^>]*d="M[^"]+"[^>]*\/>/);
  assert.match(svgSnippet, /aria-label="NHAT TRUONG"/);
  assert.doesNotMatch(svgSnippet, /<text\b/);
  assert.doesNotMatch(svgSnippet, /@font-face|https?:\/\//);
});

test("renderBanner produces desktop (1200x460) and mobile (720x580) in both dark and light themes", () => {
  const darkDesktop = renderBanner({ mobile: false, theme: "dark" });
  const lightDesktop = renderBanner({ mobile: false, theme: "light" });
  const darkMobile = renderBanner({ mobile: true, theme: "dark" });
  const lightMobile = renderBanner({ mobile: true, theme: "light" });

  assert.match(darkDesktop, /viewBox="0 0 1200 460"/);
  assert.match(lightDesktop, /viewBox="0 0 1200 460"/);
  assert.match(darkMobile, /viewBox="0 0 720 580"/);
  assert.match(lightMobile, /viewBox="0 0 720 580"/);

  assert.match(darkDesktop, /#0B1117/i);
  assert.match(darkDesktop, /#38BDF8/i);
  assert.match(lightDesktop, /#F8FAFC/i);
  assert.match(lightDesktop, /#0284C7/i);

  for (const svg of [darkDesktop, lightDesktop, darkMobile, lightMobile]) {
    assert.ok(svg.startsWith("<svg ") && svg.trimEnd().endsWith("</svg>"));
    assert.match(svg, /NGUYEN NHAT TRUONG/);
    assert.match(svg, /BACKEND \.NET DEVELOPER/);
    assert.match(svg, /OPEN TO WORK/);
    assert.match(svg, /@keyframes status-pulse/);
    assert.match(svg, /prefers-reduced-motion: reduce/);
    assert.match(svg, /aria-labelledby="title desc"/);
    assert.match(svg, /aria-label="NHAT TRUONG"/);
  }

  for (const layer of ["API", "APPLICATION", "DOMAIN", "INFRASTRUCTURE"]) {
    assert.match(darkDesktop, new RegExp(layer));
    assert.match(lightDesktop, new RegExp(layer));
  }
});

test("renderSectionHeader includes numbered badge, outlined title, unified 1200px viewBox, and both themes", () => {
  const dark = renderSectionHeader("01", "OVERVIEW", "CANDIDATE SUMMARY", "dark");
  const light = renderSectionHeader("01", "OVERVIEW", "CANDIDATE SUMMARY", "light");

  for (const svg of [dark, light]) {
    assert.ok(svg.startsWith("<svg ") && svg.trimEnd().endsWith("</svg>"));
    assert.match(svg, /viewBox="0 0 1200 64"/);
    assert.match(svg, /@media\(max-width:500px\)\{\.detail\{display:none\}\}/);
    assert.match(svg, />01</);
    assert.match(svg, /aria-label="OVERVIEW"/);
    assert.match(svg, /CANDIDATE SUMMARY/);
  }
  assert.match(dark, /#0B1117/i);
  assert.match(light, /#F8FAFC/i);
});

test("renderLinkButton and renderDivider render valid accessible dark and light SVGs", () => {
  const samples = [
    renderLinkButton("EMAIL", 86, "mail", "dark"),
    renderLinkButton("EMAIL", 86, "mail", "light"),
    renderLinkButton("PROJECTS", 108, "repo", "dark"),
    renderLinkButton("FACEBOOK", 108, "external", "light"),
    renderDivider("dark"),
    renderDivider("light"),
  ];

  for (const svg of samples) {
    assert.ok(svg.startsWith("<svg ") && svg.trimEnd().endsWith("</svg>"));
    assert.match(svg, /role="img"/);
  }
});

test("updateReadmeHashes adds and updates cache-busting hashes idempotently for any asset", () => {
  const initial = [
    `<source srcset="./assets/profile-header-mobile.svg" />`,
    `<img src="./assets/profile-header.svg?v=000000000000" />`,
    `<img src="./assets/section-overview-light.svg" />`,
  ].join("\n");

  const hashes = {
    "profile-header.svg": "abcdef123456",
    "profile-header-mobile.svg": "987654fedcba",
    "section-overview-light.svg": "112233445566",
  };

  const once = updateReadmeHashes(initial, hashes);
  assert.match(once, /profile-header-mobile\.svg\?v=987654fedcba/);
  assert.match(once, /profile-header\.svg\?v=abcdef123456/);
  assert.match(once, /section-overview-light\.svg\?v=112233445566/);
  assert.doesNotMatch(once, /\?v=.*\?v=/);

  const twice = updateReadmeHashes(once, hashes);
  assert.equal(twice, once);
});

test("renderStackCard renders unified 1200x324 dark and light Tech Stack matrices with large vector logos", () => {
  const dark = renderStackCard("dark");
  const light = renderStackCard("light");

  const expectedTechs = [
    "C#",
    "ASP.NET Core",
    "EF Core",
    "REST APIs",
    "Clean Architecture",
    "SQL Server",
    "PostgreSQL",
    "JWT",
    "Docker",
    "xUnit",
    "Unit Testing",
    "Git",
    "GitHub Actions",
    "React Native (Basic)",
    "WinForms",
  ];

  const removedTechs = [".NET 8", "Java", "HTML5", "CSS3", "Bootstrap"];

  for (const tech of expectedTechs) {
    assert.ok(hasTechIcon(tech), `Missing dedicated vector icon for ${tech}`);
  }

  for (const svg of [dark, light]) {
    assert.ok(svg.startsWith("<svg ") && svg.trimEnd().endsWith("</svg>"));
    assert.match(svg, /viewBox="0 0 1200 324"/);
    assert.match(svg, /font-size="16"/);
    assert.match(svg, /scale\(1\.0833\)/);
    assert.match(svg, /aria-labelledby="stack-title stack-desc"/);
    for (const label of [
      "BACKEND",
      "DATA &amp; AUTH",
      "DEVOPS &amp; TESTING",
      "MOBILE &amp; DESKTOP",
      ...expectedTechs,
    ]) {
      assert.ok(svg.includes(label), `Missing stack label: ${label}`);
    }
    for (const removed of removedTechs) {
      assert.ok(!svg.includes(removed), `Removed tech should not appear in stack card: ${removed}`);
    }
  }

  assert.match(dark, /#0B1117/i);
  assert.match(light, /#F8FAFC/i);
});

test("renderAfterHoursCard renders unified 1200x236 dark and light off-the-clock interest cards", () => {
  const dark = renderAfterHoursCard("dark");
  const light = renderAfterHoursCard("light");

  for (const svg of [dark, light]) {
    assert.ok(svg.startsWith("<svg ") && svg.trimEnd().endsWith("</svg>"));
    assert.match(svg, /viewBox="0 0 1200 236"/);
    assert.match(svg, /aria-labelledby="ah-title ah-desc"/);
    for (const label of ["MUSIC", "BOTS &amp; SIDE TOOLS", "READING", "RPG GAMING"]) {
      assert.ok(svg.includes(label), `Missing after-hours label: ${label}`);
    }
    assert.doesNotMatch(svg, /hours past|steamcommunity/i);
  }
  assert.match(dark, /#0B1117/i);
  assert.match(light, /#F8FAFC/i);
});

test("buildAllAssets writes all 28 static dark/light SVG assets without creating dynamic 3D charts on main", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "trngnguyn-profile-"));
  try {
    fs.writeFileSync(
      path.join(tmpDir, "README.md"),
      `<img src="./assets/profile-header.svg" />\n<source srcset="./assets/section-overview-light.svg" />\n<img src="./assets/stack-card.svg" />\n<img src="./assets/after-hours-card.svg" />\n`,
      "utf8"
    );

    const hashes = buildAllAssets(tmpDir);
    const bases = [
      "profile-header",
      "profile-header-mobile",
      "section-overview",
      "section-projects",
      "section-stack",
      "section-activity",
      "section-after-hours",
      "stack-card",
      "after-hours-card",
      "link-email",
      "link-projects",
      "link-facebook",
      "link-instagram",
      "section-divider",
    ];

    for (const base of bases) {
      for (const suffix of ["", "-light"]) {
        const rel = `assets/${base}${suffix}.svg`;
        const full = path.join(tmpDir, rel);
        assert.ok(fs.existsSync(full), `Expected ${rel} to exist`);
        const text = fs.readFileSync(full, "utf8");
        assert.ok(text.startsWith("<svg ") && text.trimEnd().endsWith("</svg>"), `Invalid SVG in ${rel}`);
        assert.match(hashes[`${base}${suffix}.svg`], /^[0-9a-f]{12}$/);
      }
    }

    assert.equal(fs.existsSync(path.join(tmpDir, "profile-3d-contrib/profile-compact.svg")), false);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("parseGraphQLSnapshot deduplicates org/owned/pinned repos and renders valid dark & light snapshot cards", () => {
  const mockGraphQL = {
    data: {
      user: {
        login: "trngnguyn",
        contributionsCollection: {
          totalCommitContributions: 250,
          totalPullRequestContributions: 34,
          restrictedContributionsCount: 40,
          contributionCalendar: { totalContributions: 390 },
        },
        repositories: {
          nodes: [
            {
              nameWithOwner: "trngnguyn/trngnguyn",
              languages: { edges: [{ size: 10000, node: { name: "JavaScript" } }] },
            },
          ],
        },
        repositoriesContributedTo: {
          nodes: [
            {
              nameWithOwner: "OboxSTEAM/OboxSTEAM.API",
              languages: { edges: [{ size: 600000, node: { name: "C#" } }] },
            },
          ],
        },
        pinnedItems: {
          nodes: [
            {
              nameWithOwner: "OboxSTEAM/OboxSTEAM.API",
              languages: { edges: [{ size: 600000, node: { name: "C#" } }] },
            },
            {
              nameWithOwner: "OboxSTEAM/OboxSTEAM.FE",
              languages: { edges: [{ size: 390000, node: { name: "TypeScript" } }] },
            },
          ],
        },
      },
    },
  };

  const snap = parseGraphQLSnapshot(mockGraphQL, "trngnguyn", "2026-12-15");
  assert.equal(snap.metrics[0].value, "390");
  assert.equal(snap.metrics[1].value, "290");
  assert.equal(snap.metrics[2].value, "34");
  assert.equal(snap.metrics[3].value, "3"); // deduplicated!
  assert.equal(snap.languages[0].name, "C#");
  assert.equal(snap.languages[0].pct, 60);
  assert.equal(snap.languages[1].name, "TypeScript");
  assert.equal(snap.languages[1].pct, 39);

  const dark = renderSnapshotCard(snap, "dark");
  const light = renderSnapshotCard(snap, "light");
  for (const svg of [dark, light]) {
    assert.ok(svg.startsWith("<svg ") && svg.trimEnd().endsWith("</svg>"));
    assert.match(svg, /viewBox="0 0 1200 280"/);
    assert.match(svg, /390/);
    assert.match(svg, /C#/);
    assert.match(svg, /TypeScript/);
  }
  assert.match(dark, /#0B1117/i);
  assert.match(light, /#F8FAFC/i);

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "trngnguyn-snap-"));
  try {
    const readmeBefore = [
      `<img src="https://raw.githubusercontent.com/trngnguyn/trngnguyn/output/assets/github-snapshot.svg" />`,
      `<source srcset="https://raw.githubusercontent.com/trngnguyn/trngnguyn/output/assets/github-snapshot-light.svg" />`,
      `<img src="https://raw.githubusercontent.com/trngnguyn/trngnguyn/output/profile-3d-contrib/profile-compact.svg" />`,
    ].join("\n") + "\n";
    fs.writeFileSync(path.join(tmpDir, "README.md"), readmeBefore, "utf8");
    const hashes = writeSnapshotAssets(snap, tmpDir);
    assert.match(hashes["github-snapshot.svg"], /^[0-9a-f]{12}$/);
    assert.match(hashes["github-snapshot-light.svg"], /^[0-9a-f]{12}$/);
    assert.ok(fs.existsSync(path.join(tmpDir, "assets/github-snapshot.svg")));
    assert.ok(fs.existsSync(path.join(tmpDir, "assets/github-snapshot-light.svg")));
    // Snapshot updates must never modify README.md so main never conflicts with Actions
    assert.equal(fs.readFileSync(path.join(tmpDir, "README.md"), "utf8"), readmeBefore);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("parsePublicContributionsHtml and summarizeCalendar compute streaks and peak day accurately", () => {
  const sampleHtml = `
    <td id="day-0" data-date="2026-08-27" data-level="2"></td>
    <td id="day-1" data-date="2026-08-28" data-level="4"></td>
    <td id="day-2" data-date="2026-08-29" data-level="0"></td>
    <tool-tip for="day-0">4 contributions on August 27th.</tool-tip>
    <tool-tip for="day-1">15 contributions on August 28th.</tool-tip>
    <tool-tip for="day-2">No contributions on August 29th.</tool-tip>
  `;
  const weeks = parsePublicContributionsHtml(sampleHtml);
  const summary = summarizeCalendar(weeks);
  assert.equal(summary.totalContributions, 19);
  assert.equal(summary.activeDays, 2);
  assert.equal(summary.bestStreak, 2);
  assert.deepEqual(summary.peakDay, { date: "2026-08-28", count: 15 });
});

test("interactive 3D explorer page, repo filter, axis labels, and concise featured work are aligned", () => {
  const readme = fs.readFileSync(path.join(REPO_ROOT, "README.md"), "utf8");
  assert.match(readme, /https:\/\/trngnguyn\.github\.io\/trngnguyn\//);
  assert.match(readme, /<strong>Scope:<\/strong>/);
  assert.doesNotMatch(readme, /<details>/);

  const explorerHtml = fs.readFileSync(path.join(REPO_ROOT, "docs/index.html"), "utf8");
  assert.match(explorerHtml, /OrbitControls/);
  assert.match(explorerHtml, /https:\/\/raw\.githubusercontent\.com\/trngnguyn\/trngnguyn\/output\/contributions\.json/);
  assert.match(explorerHtml, /\.\/contributions\.json/);
  assert.match(explorerHtml, /id="tt-repo-list"/);
  assert.match(explorerHtml, /COMMITS BY REPO/);
  assert.match(explorerHtml, /id="repo-filter-bar"/);
  assert.match(explorerHtml, /id="repo-filter-chips"/);
  assert.match(explorerHtml, /computeMonthMarkers/);
  assert.match(explorerHtml, /rebuildAxisLabels/);
  assert.match(explorerHtml, /hint-mobile/);
  assert.doesNotMatch(explorerHtml, /\.innerHTML\s*=/);

  assert.equal(fs.existsSync(path.join(REPO_ROOT, "assets/github-snapshot.svg")), false);
  assert.equal(fs.existsSync(path.join(REPO_ROOT, "assets/github-snapshot-light.svg")), false);
  assert.equal(fs.existsSync(path.join(REPO_ROOT, "profile-3d-contrib/profile-compact.svg")), false);

  const calendar = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "docs/contributions.json"), "utf8"));
  assert.ok(Array.isArray(calendar.weeks) && calendar.weeks.length >= 50);
});

test("parseGraphQLSnapshot attaches sorted per-day repo commit breakdowns and masks private repo names", () => {
  const mockGraphQL = {
    data: {
      user: {
        login: "trngnguyn",
        contributionsCollection: {
          totalCommitContributions: 20,
          totalPullRequestContributions: 2,
          restrictedContributionsCount: 3,
          contributionCalendar: {
            totalContributions: 25,
            weeks: [
              {
                contributionDays: [
                  { date: "2026-08-27", contributionCount: 0, contributionLevel: "NONE" },
                  { date: "2026-08-28", contributionCount: 15, contributionLevel: "FOURTH_QUARTILE" },
                ],
              },
            ],
          },
          commitContributionsByRepository: [
            {
              repository: { nameWithOwner: "trngnguyn/trngnguyn", isPrivate: false },
              contributions: {
                nodes: [{ occurredAt: "2026-08-28T07:00:00Z", commitCount: 3, isRestricted: false }],
              },
            },
            {
              repository: { nameWithOwner: "OboxSTEAM/OboxSTEAM.API", isPrivate: false },
              contributions: {
                nodes: [{ occurredAt: "2026-08-28T11:30:00Z", commitCount: 9, isRestricted: false }],
              },
            },
            {
              repository: { nameWithOwner: "secret-org/secret-repo", isPrivate: true },
              contributions: {
                nodes: [{ occurredAt: "2026-08-28T14:00:00Z", commitCount: 2, isRestricted: false }],
              },
            },
          ],
        },
        repositories: { nodes: [] },
        repositoriesContributedTo: { nodes: [] },
        pinnedItems: { nodes: [] },
      },
    },
  };

  const snap = parseGraphQLSnapshot(mockGraphQL, "trngnguyn", "2026-12-17");
  const [quietDay, busyDay] = snap.calendar.weeks[0];
  assert.equal("repos" in quietDay, false);
  assert.deepEqual(busyDay.repos, [
    { name: "OboxSTEAM/OboxSTEAM.API", commits: 9 },
    { name: "trngnguyn/trngnguyn", commits: 3 },
    { name: "Private repository", commits: 2, private: true },
  ]);
  assert.ok(!JSON.stringify(snap.calendar).includes("secret-org/secret-repo"));
});

test("buildDateChunks splits a 1-year date range into <= 90-day non-overlapping UTC windows", () => {
  const chunks = buildDateChunks("2025-12-14", "2026-12-17", 90);
  assert.equal(chunks.length, 5);
  assert.equal(chunks[0].from, "2025-12-14T00:00:00Z");
  assert.equal(chunks[chunks.length - 1].to, "2026-12-17T23:59:59Z");
  for (let i = 1; i < chunks.length; i += 1) {
    const prevEnd = new Date(chunks[i - 1].to).getTime();
    const currStart = new Date(chunks[i].from).getTime();
    assert.equal(currStart - prevEnd, 1000);
  }
});

test("extractDailyRepoCommitsFromGraphQL and attachReposToWeeks aggregate duplicate day entries safely", () => {
  const dailyMap = extractDailyRepoCommitsFromGraphQL([
    {
      repository: { nameWithOwner: "OboxSTEAM/OboxSTEAM.FE", isPrivate: false },
      contributions: {
        nodes: [
          { occurredAt: "2026-09-01T01:00:00Z", commitCount: 2, isRestricted: false },
          { occurredAt: "2026-09-01T15:00:00Z", commitCount: 4, isRestricted: false },
        ],
      },
    },
  ]);
  const weeks = attachReposToWeeks([[{ date: "2026-09-01", count: 6, level: 3 }]], dailyMap);
  assert.deepEqual(weeks[0][0].repos, [{ name: "OboxSTEAM/OboxSTEAM.FE", commits: 6 }]);
});

test("getLocalContributionWindow and toLocalDateString map late-night UTC+7 commits to the exact Vietnam calendar date", () => {
  // 2026-12-24 18:37:48 UTC == 2026-12-25 01:37:48 Asia/Ho_Chi_Minh (UTC+7)
  const win = getLocalContributionWindow(new Date("2026-12-24T18:37:48Z"), 7);
  assert.equal(win.endDate, "2026-12-25");
  assert.equal(win.startDate, "2025-12-26");
  assert.equal(win.from, "2025-12-26T00:00:00+07:00");
  assert.equal(win.to, "2026-12-25T23:59:59+07:00");
  assert.equal(win.tzLabel, "UTC+7");

  assert.equal(toLocalDateString("2026-12-24T18:10:06Z", 7), "2026-12-25");
  assert.equal(toLocalDateString("2026-12-24T16:59:59Z", 7), "2026-12-24");

  const dailyMap = extractDailyRepoCommitsFromGraphQL(
    [
      {
        repository: { nameWithOwner: "trngnguyn/trngnguyn", isPrivate: false },
        contributions: {
          nodes: [{ occurredAt: "2026-12-24T18:10:06Z", commitCount: 2, isRestricted: false }],
        },
      },
    ],
    7
  );
  const weeks = attachReposToWeeks([[{ date: "2026-12-25", count: 2, level: 1 }]], dailyMap);
  assert.deepEqual(weeks[0][0].repos, [{ name: "trngnguyn/trngnguyn", commits: 2 }]);
});

test("renderContrib3DCard renders unified 1200x440 dark and light isometric 3D SVGs from UTC+7 calendar data", () => {
  const calendar = {
    username: "trngnguyn",
    updatedAt: "2026-12-25",
    timezone: "UTC+7",
    totalContributions: 372,
    activeDays: 89,
    bestStreak: 14,
    peakDay: { date: "2026-08-28", count: 15 },
    weeks: [
      [
        { date: "2025-12-26", count: 0, level: 0 },
        { date: "2025-12-27", count: 4, level: 2 },
      ],
      [
        { date: "2026-12-24", count: 0, level: 0 },
        { date: "2026-12-25", count: 3, level: 1 },
      ],
    ],
  };

  const dark = renderContrib3DCard(calendar, "dark");
  const light = renderContrib3DCard(calendar, "light");

  for (const svg of [dark, light]) {
    assert.ok(svg.startsWith("<svg ") && svg.trimEnd().endsWith("</svg>"));
    assert.match(svg, /viewBox="0 0 1200 440"/);
    assert.match(svg, /3D CONTRIBUTION CALENDAR \/\/ @trngnguyn/);
    assert.match(svg, /2025-12-26 → 2026-12-25 · UTC\+7/);
    assert.match(svg, />372</);
    assert.match(svg, /ACTIVE 89d · STREAK 14d/);
    assert.match(svg, /PEAK 15 \(2026-08-28\)/);
    assert.match(svg, /<polygon points="/);
  }
  assert.match(dark, /#0B1117/i);
  assert.match(light, /#F8FAFC/i);

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "trngnguyn-c3d-"));
  try {
    const hashes = writeSnapshotAssets(
      {
        username: "trngnguyn",
        updatedAt: "2026-12-25",
        timezone: "UTC+7",
        metrics: [
          { label: "CONTRIBUTIONS (1Y)", value: "372", sub: "Public & org activity" },
          { label: "COMMITS (1Y)", value: "290", sub: "Authored across repos" },
          { label: "PULL REQUESTS", value: "78", sub: "Opened & reviewed" },
          { label: "ACTIVE REPOS", value: "7", sub: "Owned & contributed" },
        ],
        languages: [{ name: "C#", pct: 100 }],
        calendar,
      },
      tmpDir
    );
    assert.match(hashes["profile-3d-contrib/profile-compact.svg"], /^[0-9a-f]{12}$/);
    assert.match(hashes["profile-3d-contrib/profile-compact-light.svg"], /^[0-9a-f]{12}$/);
    assert.ok(fs.existsSync(path.join(tmpDir, "profile-3d-contrib/profile-compact.svg")));
    assert.ok(fs.existsSync(path.join(tmpDir, "profile-3d-contrib/profile-compact-light.svg")));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("normalizeLanguages falls back gracefully on empty map", () => {
  assert.deepEqual(normalizeLanguages({}), [{ name: "C#", pct: 100 }]);
});

test("renderContribPlaceholder renders a valid blueprint placeholder SVG", () => {
  const placeholder = renderContribPlaceholder();
  assert.ok(placeholder.startsWith("<svg ") && placeholder.trimEnd().endsWith("</svg>"));
  assert.match(placeholder, /#0B1117/i);
  assert.match(placeholder, /#38BDF8/i);
});

test("README references only existing local assets, matching SHA-256 hashes on all assets, light/dark sources, and zero legacy widgets", () => {
  const readme = fs.readFileSync(path.join(REPO_ROOT, "README.md"), "utf8");

  for (const banned of [
    "github-readme-stats",
    "github-readme-streak-stats",
    "readme-typing-svg",
    "capsule-render",
  ]) {
    assert.ok(!readme.includes(banned), `README must not contain legacy widget: ${banned}`);
  }

  const localRefs = [...readme.matchAll(/(?:src|srcset)="\.\/([^"?]+)(?:\?v=([0-9a-f]+))?"/g)];
  assert.ok(localRefs.length >= 24, "Expected README to reference dark and light SVG assets");

  for (const [, relPath, versionHash] of localRefs) {
    const absPath = path.join(REPO_ROOT, relPath);
    assert.ok(fs.existsSync(absPath), `Referenced asset missing on disk: ./${relPath}`);
    if (relPath.startsWith("assets/") && relPath.endsWith(".svg")) {
      if (!relPath.startsWith("assets/github-snapshot")) {
        const actualHash = crypto.createHash("sha256").update(fs.readFileSync(absPath)).digest("hex").slice(0, 12);
        assert.equal(versionHash, actualHash, `Cache-busting hash mismatch for ./${relPath}`);
      } else if (versionHash) {
        const actualHash = crypto.createHash("sha256").update(fs.readFileSync(absPath)).digest("hex").slice(0, 12);
        assert.equal(versionHash, actualHash, `Cache-busting hash mismatch for ./${relPath}`);
      }
    }
  }

  assert.match(readme, /prefers-color-scheme: light/);
  assert.match(readme, /prefers-color-scheme: dark/);
  assert.match(readme, /https:\/\/raw\.githubusercontent\.com\/trngnguyn\/trngnguyn\/output\/assets\/github-snapshot\.svg/);
  assert.match(readme, /https:\/\/raw\.githubusercontent\.com\/trngnguyn\/trngnguyn\/output\/assets\/github-snapshot-light\.svg/);
  assert.match(readme, /https:\/\/raw\.githubusercontent\.com\/trngnguyn\/trngnguyn\/output\/profile-3d-contrib\/profile-compact\.svg/);
  assert.match(readme, /https:\/\/raw\.githubusercontent\.com\/trngnguyn\/trngnguyn\/output\/profile-3d-contrib\/profile-compact-light\.svg/);
  assert.match(readme, /stack-card\.svg/);
  assert.match(readme, /stack-card-light\.svg/);
  assert.match(readme, /section-after-hours\.svg/);
  assert.match(readme, /after-hours-card\.svg/);
  assert.match(readme, /after-hours-card-light\.svg/);
  assert.doesNotMatch(readme, /img\.shields\.io/);
  assert.match(readme, /OboxSTEAM\/OboxSTEAM\.API/);
  assert.match(readme, /OboxSTEAM\/OboxSTEAM\.FE/);
  assert.match(readme, /Nguyen Nhat Truong|Nhat Truong/);
  assert.doesNotMatch(readme, /<h2><img/);
  assert.doesNotMatch(readme, /logo=dotnet/);
});

test("purge-camo decodes Camo hex URLs and selects only matching output branch assets", () => {
  const outputUrl = "https://raw.githubusercontent.com/trngnguyn/trngnguyn/output/assets/github-snapshot.svg";
  const otherUrl = "https://example.com/unrelated.svg";
  const outputCamo = `https://camo.githubusercontent.com/deadbeef1234/${Buffer.from(outputUrl, "utf8").toString("hex")}`;
  const otherCamo = `https://camo.githubusercontent.com/abcdef567890/${Buffer.from(otherUrl, "utf8").toString("hex")}`;

  assert.equal(decodeCamoTargetUrl(outputCamo), outputUrl);
  assert.equal(decodeCamoTargetUrl("https://example.com/not-camo"), null);

  const html = `<img src="${outputCamo}" /><img src="${otherCamo}" /><img src="${outputCamo}" />`;
  const matched = extractOutputCamoUrls(html, "https://raw.githubusercontent.com/trngnguyn/trngnguyn/output/");
  assert.deepEqual(matched, [outputCamo]);
});

test("GitHub Actions workflows are valid and aligned with built-in UTC+7 3D SVG generation", () => {
  const workflow = fs.readFileSync(path.join(REPO_ROOT, ".github/workflows/profile-3d.yml"), "utf8");
  assert.match(workflow, /contents:\s*write/);
  assert.doesNotMatch(workflow, /yoshi389111\/github-profile-3d-contrib/);
  assert.match(workflow, /node scripts\/update-github-snapshot\.mjs/);
  assert.match(workflow, /cron:\s*"5 17 \* \* \*"/);
  assert.match(workflow, /CONTRIB_TZ_OFFSET_HOURS:\s*"7"/);
  assert.match(workflow, /profile-compact-light\.svg/);
  assert.match(workflow, /git checkout --orphan output/);
  assert.match(workflow, /git push --force origin output/);
  assert.match(workflow, /node scripts\/purge-camo\.mjs/);
  assert.doesNotMatch(workflow, /git add[^\n]*README\.md/);

  const ciWorkflow = fs.readFileSync(path.join(REPO_ROOT, ".github/workflows/verify.yml"), "utf8");
  assert.match(ciWorkflow, /npm ci/);
  assert.match(ciWorkflow, /npm test/);
});

test("no git merge conflict markers exist in README, assets, docs, or scripts", () => {
  const dirs = ["assets", "docs", "scripts"];
  const files = [path.join(REPO_ROOT, "README.md")];
  for (const dir of dirs) {
    for (const entry of fs.readdirSync(path.join(REPO_ROOT, dir), { withFileTypes: true })) {
      if (entry.isFile() && /\.(svg|md|html|json|mjs)$/.test(entry.name)) {
        files.push(path.join(REPO_ROOT, dir, entry.name));
      }
    }
  }
  for (const file of files) {
    const content = fs.readFileSync(file, "utf8");
    assert.doesNotMatch(content, /^(<<<<<<<|=======|>>>>>>>)/m, `Merge conflict marker found in ${file}`);
  }
});
