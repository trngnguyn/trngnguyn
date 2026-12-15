import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  computeShortHash,
  escapeXml,
  getTheme,
  monoText,
  updateReadmeHashes,
} from "./theme.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_ROOT = path.resolve(__dirname, "..");

const DEFAULT_USERNAME = process.env.GITHUB_USERNAME || "trngnguyn";
const FEATURED_REPOS = ["OboxSTEAM/OboxSTEAM.API", "OboxSTEAM/OboxSTEAM.FE"];

const GRAPHQL_QUERY = `
query($login: String!) {
  user(login: $login) {
    login
    contributionsCollection {
      totalCommitContributions
      totalPullRequestContributions
      totalIssueContributions
      restrictedContributionsCount
      contributionCalendar {
        totalContributions
      }
    }
    repositories(first: 100, ownerAffiliations: [OWNER, COLLABORATOR], isFork: false) {
      nodes {
        nameWithOwner
        languages(first: 8, orderBy: { field: SIZE, direction: DESC }) {
          edges {
            size
            node { name }
          }
        }
      }
    }
    repositoriesContributedTo(first: 50, includeUserRepositories: false, contributionTypes: [COMMIT, PULL_REQUEST]) {
      nodes {
        nameWithOwner
        languages(first: 8, orderBy: { field: SIZE, direction: DESC }) {
          edges {
            size
            node { name }
          }
        }
      }
    }
    pinnedItems(first: 6, types: REPOSITORY) {
      nodes {
        ... on Repository {
          nameWithOwner
          languages(first: 8, orderBy: { field: SIZE, direction: DESC }) {
            edges {
              size
              node { name }
            }
          }
        }
      }
    }
  }
}
`;

export function formatCount(value) {
  if (typeof value === "string") return value;
  const num = Number(value) || 0;
  return num.toLocaleString("en-US");
}

export function normalizeLanguages(langBytesMap, limit = 4) {
  const entries = Object.entries(langBytesMap)
    .filter(([, bytes]) => Number(bytes) > 0)
    .sort((a, b) => b[1] - a[1]);

  const total = entries.reduce((sum, [, bytes]) => sum + bytes, 0);
  if (total === 0) {
    return [{ name: "C#", pct: 100 }];
  }

  const top = entries.slice(0, limit).map(([name, bytes]) => ({
    name,
    pct: Number(((bytes / total) * 100).toFixed(1)),
  }));

  return top;
}

export function parseGraphQLSnapshot(payload, username = DEFAULT_USERNAME, updatedAt = new Date().toISOString().slice(0, 10)) {
  const user = payload?.data?.user;
  if (!user) {
    throw new Error(`GitHub GraphQL response missing user data for ${username}`);
  }

  const cc = user.contributionsCollection || {};
  const totalContributions = cc.contributionCalendar?.totalContributions ?? 0;
  const commits = (cc.totalCommitContributions ?? 0) + (cc.restrictedContributionsCount ?? 0);
  const pullRequests = cc.totalPullRequestContributions ?? 0;

  const repoMap = new Map();
  const sources = [
    ...(user.repositories?.nodes || []),
    ...(user.repositoriesContributedTo?.nodes || []),
    ...(user.pinnedItems?.nodes || []),
  ];

  for (const repo of sources) {
    if (!repo?.nameWithOwner) continue;
    if (!repoMap.has(repo.nameWithOwner)) {
      repoMap.set(repo.nameWithOwner, repo);
    }
  }

  const langBytes = {};
  for (const repo of repoMap.values()) {
    for (const edge of repo.languages?.edges || []) {
      const name = edge?.node?.name;
      const size = edge?.size || 0;
      if (!name || size <= 0) continue;
      langBytes[name] = (langBytes[name] || 0) + size;
    }
  }

  return {
    username: user.login || username,
    updatedAt,
    metrics: [
      { label: "CONTRIBUTIONS (1Y)", value: formatCount(totalContributions), sub: "Public & org activity" },
      { label: "COMMITS (1Y)", value: formatCount(commits), sub: "Authored across repos" },
      { label: "PULL REQUESTS", value: formatCount(pullRequests), sub: "Opened & reviewed" },
      { label: "ACTIVE REPOS", value: formatCount(repoMap.size), sub: "Owned & contributed" },
    ],
    languages: normalizeLanguages(langBytes, 4),
    sourceLabel: "GITHUB GRAPHQL · 12M WINDOW",
  };
}

export function renderSnapshotCard(snapshot, theme = "dark") {
  const t = getTheme(theme);
  const w = 1200;
  const h = 280;
  const headerH = 46;
  const headerPath = `M4 0H${w - 4}Q${w} 0 ${w} 4V${headerH}H0V4Q0 0 4 0Z`;

  const metrics = snapshot.metrics.slice(0, 4);
  const tiles = metrics
    .map((m, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const tx = 28 + col * 296;
      const ty = 64 + row * 102;
      const isPrimary = idx === 0;
      return `<g>
  <rect x="${tx}" y="${ty}" width="282" height="90" rx="4" fill="${isPrimary ? t.accentBg : t.panelAlt}" stroke="${isPrimary ? t.accent : t.line}" stroke-width="${isPrimary ? "1.3" : "1"}"/>
  <rect x="${tx + 1}" y="${ty + 14}" width="4" height="62" rx="1" fill="${t.accent}"/>
  ${monoText(m.label, tx + 18, ty + 24, 13, t.muted, 'letter-spacing="0.9"')}
  ${monoText(String(m.value), tx + 18, ty + 58, 30, isPrimary ? t.accent : t.text, 'letter-spacing="0.4"')}
  ${monoText(m.sub, tx + 18, ty + 78, 12.5, t.subtle)}
</g>`;
    })
    .join("\n");

  const langs = snapshot.languages.slice(0, 4);
  const pctSum = langs.reduce((s, l) => s + l.pct, 0) || 100;
  const barX = 656;
  const barY = 118;
  const barW = 492;
  const barH = 16;

  let cursor = barX;
  const barSegments = langs
    .map((lang, idx) => {
      const segW =
        idx === langs.length - 1
          ? Math.max(0, barX + barW - cursor)
          : Math.max(4, Math.round((lang.pct / pctSum) * barW));
      const color = t.langPalette[idx % t.langPalette.length];
      const rect = `<rect x="${cursor}" y="${barY}" width="${segW}" height="${barH}" fill="${color}"/>`;
      cursor += segW;
      return rect;
    })
    .join("\n    ");

  const legend = langs
    .map((lang, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const lx = 656 + col * 252;
      const ly = 176 + row * 40;
      const color = t.langPalette[idx % t.langPalette.length];
      return `<g>
  <rect x="${lx}" y="${ly - 13}" width="12" height="12" rx="2" fill="${color}"/>
  ${monoText(lang.name, lx + 20, ly, 16, t.text)}
  ${monoText(`${lang.pct.toFixed(1)}%`, lx + 236, ly, 16, t.muted, 'text-anchor="end"')}
</g>`;
    })
    .join("\n");

  const updatedText = `${snapshot.sourceLabel || "GITHUB TELEMETRY"} · UPDATED ${snapshot.updatedAt} UTC`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="snap-title snap-desc">
<title id="snap-title">GitHub Snapshot — @${escapeXml(snapshot.username)}</title>
<desc id="snap-desc">Auto-updated GitHub activity metrics and primary language distribution for ${escapeXml(snapshot.username)}.</desc>
<defs>
  <clipPath id="lang-bar-clip"><rect x="${barX}" y="${barY}" width="${barW}" height="${barH}" rx="3"/></clipPath>
</defs>
<rect width="${w}" height="${h}" rx="4" fill="${t.bg}"/>
<path d="${headerPath}" fill="${t.panelHeader}"/>
<rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="4" fill="none" stroke="${t.line}"/>
<line x1="0" y1="${headerH}" x2="${w}" y2="${headerH}" stroke="${t.line}"/>
<circle cx="24" cy="23" r="4.5" fill="${t.accent}"/>
${monoText(`GITHUB SNAPSHOT // @${snapshot.username}`, 40, 28, 14, t.text, 'letter-spacing="1.1"')}
${monoText(updatedText, w - 24, 28, 12.5, t.muted, 'text-anchor="end" letter-spacing="0.6"')}
${tiles}
<rect x="634" y="64" width="538" height="192" rx="4" fill="${t.panel}" stroke="${t.line}"/>
${monoText("PRIMARY LANGUAGES", 656, 96, 14.5, t.text, 'letter-spacing="1.1"')}
${monoText("OWNED & CONTRIBUTED REPOS", 1148, 96, 12, t.subtle, 'text-anchor="end" letter-spacing="0.6"')}
<rect x="${barX}" y="${barY}" width="${barW}" height="${barH}" rx="3" fill="${t.panelAlt}"/>
<g clip-path="url(#lang-bar-clip)">
    ${barSegments}
</g>
${legend}
</svg>`;
}

async function fetchJson(url, headers = {}) {
  const res = await fetch(url, {
    headers: {
      "User-Agent": "trngnguyn-profile-snapshot",
      Accept: "application/vnd.github+json",
      ...headers,
    },
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} fetching ${url}`);
  }
  return { data: await res.json(), headers: res.headers };
}

function parseLastPageFromLink(linkHeader) {
  if (!linkHeader) return null;
  const m = linkHeader.match(/[?&]page=(\d+)>;\s*rel="last"/);
  return m ? Number(m[1]) : null;
}

async function fetchViaGraphQL(username, token) {
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      "User-Agent": "trngnguyn-profile-snapshot",
      Authorization: `bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query: GRAPHQL_QUERY, variables: { login: username } }),
  });
  if (!res.ok) {
    throw new Error(`GraphQL HTTP ${res.status}`);
  }
  const payload = await res.json();
  if (payload.errors?.length) {
    throw new Error(`GraphQL error: ${payload.errors.map((e) => e.message).join("; ")}`);
  }
  return parseGraphQLSnapshot(payload, username);
}

async function fetchViaPublicRest(username) {
  const { data: user } = await fetchJson(`https://api.github.com/users/${username}`);
  const { data: ownedRepos } = await fetchJson(`https://api.github.com/users/${username}/repos?per_page=100`);

  const repoNames = new Set(FEATURED_REPOS);
  for (const r of Array.isArray(ownedRepos) ? ownedRepos : []) {
    if (!r.fork && r.full_name) repoNames.add(r.full_name);
  }

  const langBytes = {};
  let totalAuthoredCommits = 0;

  for (const fullName of repoNames) {
    try {
      const { data: langs } = await fetchJson(`https://api.github.com/repos/${fullName}/languages`);
      for (const [lang, bytes] of Object.entries(langs || {})) {
        langBytes[lang] = (langBytes[lang] || 0) + Number(bytes || 0);
      }
    } catch {
      // Skip inaccessible language endpoints in public mode
    }

    try {
      const { data: commits, headers } = await fetchJson(
        `https://api.github.com/repos/${fullName}/commits?author=${username}&per_page=1`
      );
      const lastPage = parseLastPageFromLink(headers.get("link"));
      totalAuthoredCommits += lastPage ?? (Array.isArray(commits) ? commits.length : 0);
    } catch {
      // Skip empty or inaccessible repos
    }
  }

  const updatedAt = new Date().toISOString().slice(0, 10);
  return {
    username: user.login || username,
    updatedAt,
    metrics: [
      { label: "COMMITS (PUBLIC)", value: formatCount(totalAuthoredCommits), sub: "Across tracked repos" },
      { label: "ACTIVE REPOS", value: formatCount(repoNames.size), sub: "Owned & OboxSTEAM" },
      { label: "PUBLIC REPOS", value: formatCount(user.public_repos ?? 0), sub: "Personal account" },
      { label: "PRIMARY TRACK", value: ".NET 8", sub: "Backend C# & APIs" },
    ],
    languages: normalizeLanguages(langBytes, 4),
    sourceLabel: "PUBLIC REST · SYNCED ON ACTIONS",
  };
}

export function writeSnapshotAssets(snapshot, rootDir = DEFAULT_ROOT) {
  const assetsDir = path.join(rootDir, "assets");
  fs.mkdirSync(assetsDir, { recursive: true });

  const outputs = {
    "github-snapshot.svg": renderSnapshotCard(snapshot, "dark"),
    "github-snapshot-light.svg": renderSnapshotCard(snapshot, "light"),
  };

  const hashes = {};
  for (const [name, content] of Object.entries(outputs)) {
    const filePath = path.join(assetsDir, name);
    fs.writeFileSync(filePath, `${content}\n`, "utf8");
    hashes[name] = computeShortHash(fs.readFileSync(filePath));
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

const isMain =
  process.argv[1] &&
  path.resolve(process.argv[1]).toLowerCase() === __filename.toLowerCase();

if (isMain) {
  const token = process.env.GITHUB_TOKEN;
  const username = DEFAULT_USERNAME;
  const snapshot = token
    ? await fetchViaGraphQL(username, token)
    : await fetchViaPublicRest(username);
  const hashes = writeSnapshotAssets(snapshot, DEFAULT_ROOT);
  console.log(
    "Updated GitHub snapshot:",
    Object.entries(hashes)
      .map(([k, v]) => `${k}?v=${v}`)
      .join(", ")
  );
}
