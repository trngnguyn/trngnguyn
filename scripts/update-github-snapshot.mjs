import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  computeShortHash,
  escapeXml,
  getTheme,
  monoText,
} from "./theme.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_ROOT = path.resolve(__dirname, "..");

const DEFAULT_USERNAME = process.env.GITHUB_USERNAME || "trngnguyn";
const DEFAULT_TZ_OFFSET_HOURS = Number.isFinite(Number(process.env.CONTRIB_TZ_OFFSET_HOURS))
  ? Number(process.env.CONTRIB_TZ_OFFSET_HOURS)
  : 7;
const FEATURED_REPOS = ["OboxSTEAM/OboxSTEAM.API", "OboxSTEAM/OboxSTEAM.FE"];

export function formatTzOffset(offsetHours = DEFAULT_TZ_OFFSET_HOURS) {
  if (offsetHours === 0) return "Z";
  const sign = offsetHours > 0 ? "+" : "-";
  const abs = String(Math.abs(offsetHours)).padStart(2, "0");
  return `${sign}${abs}:00`;
}

export function formatTzLabel(offsetHours = DEFAULT_TZ_OFFSET_HOURS) {
  if (offsetHours === 0) return "UTC";
  return `UTC${offsetHours > 0 ? "+" : ""}${offsetHours}`;
}

export function toLocalDateString(isoTimestamp, offsetHours = DEFAULT_TZ_OFFSET_HOURS) {
  if (!isoTimestamp) return null;
  const raw = String(isoTimestamp).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return null;
  return new Date(d.getTime() + offsetHours * 3600_000).toISOString().slice(0, 10);
}

export function getLocalContributionWindow(now = new Date(), offsetHours = DEFAULT_TZ_OFFSET_HOURS) {
  const localNow = new Date(now.getTime() + offsetHours * 3600_000);
  const endDate = localNow.toISOString().slice(0, 10);
  const startLocal = new Date(
    Date.UTC(localNow.getUTCFullYear(), localNow.getUTCMonth(), localNow.getUTCDate() - 364)
  );
  const startDate = startLocal.toISOString().slice(0, 10);
  const tzSuffix = formatTzOffset(offsetHours);
  return {
    startDate,
    endDate,
    offsetHours,
    tzSuffix,
    tzLabel: formatTzLabel(offsetHours),
    from: `${startDate}T00:00:00${tzSuffix}`,
    to: `${endDate}T23:59:59${tzSuffix}`,
  };
}

const GRAPHQL_QUERY = `
query($login: String!, $from: DateTime!, $to: DateTime!) {
  user(login: $login) {
    login
    contributionsCollection(from: $from, to: $to) {
      totalCommitContributions
      totalPullRequestContributions
      totalIssueContributions
      restrictedContributionsCount
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            contributionCount
            contributionLevel
          }
        }
      }
      commitContributionsByRepository(maxRepositories: 100) {
        repository {
          nameWithOwner
          isPrivate
        }
        contributions(first: 100) {
          pageInfo {
            hasNextPage
          }
          nodes {
            occurredAt
            commitCount
            isRestricted
          }
        }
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

const LEVEL_MAP = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
};

export function summarizeCalendar(weeks) {
  const flat = weeks.flat();
  let totalContributions = 0;
  let activeDays = 0;
  let currentStreak = 0;
  let bestStreak = 0;
  let peakDay = { date: "", count: 0 };

  for (const day of flat) {
    const count = Number(day.count) || 0;
    totalContributions += count;
    if (count > 0) {
      activeDays += 1;
      currentStreak += 1;
      if (currentStreak > bestStreak) bestStreak = currentStreak;
      if (count > peakDay.count) peakDay = { date: day.date, count };
    } else {
      currentStreak = 0;
    }
  }

  return { totalContributions, activeDays, bestStreak, peakDay };
}

function addDailyRepoCommit(dailyMap, date, repoName, commits, isPrivate = false) {
  const count = Number(commits) || 0;
  if (count <= 0 || !date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
  const label = isPrivate || !repoName ? "Private repository" : repoName;

  let byRepo = dailyMap.get(date);
  if (!byRepo) {
    byRepo = new Map();
    dailyMap.set(date, byRepo);
  }
  const existing = byRepo.get(label) || {
    name: label,
    commits: 0,
    isPrivate: Boolean(isPrivate || !repoName),
  };
  existing.commits += count;
  byRepo.set(label, existing);
}

export function extractDailyRepoCommitsFromGraphQL(repoEntries = [], offsetHours = DEFAULT_TZ_OFFSET_HOURS) {
  const dailyMap = new Map();
  for (const entry of repoEntries || []) {
    const isPrivateRepo = Boolean(entry?.repository?.isPrivate);
    const publicName = entry?.repository?.nameWithOwner;
    for (const node of entry?.contributions?.nodes || []) {
      const commits = Number(node?.commitCount) || 0;
      const occurredAt = node?.occurredAt;
      if (commits <= 0 || !occurredAt) continue;
      const date = toLocalDateString(occurredAt, offsetHours);
      if (!date) continue;
      const isPrivate = isPrivateRepo || Boolean(node?.isRestricted) || !publicName;
      addDailyRepoCommit(dailyMap, date, publicName, commits, isPrivate);
    }
  }
  return dailyMap;
}

export function attachReposToWeeks(weeks, dailyRepoMap) {
  if (!dailyRepoMap || dailyRepoMap.size === 0) return weeks;
  return weeks.map((week) =>
    week.map((day) => {
      const byRepo = dailyRepoMap.get(day.date);
      if (!byRepo || byRepo.size === 0) return day;
      const repos = [...byRepo.values()]
        .filter((r) => r.commits > 0)
        .sort((a, b) => {
          if (Boolean(a.isPrivate) !== Boolean(b.isPrivate)) {
            return a.isPrivate ? 1 : -1;
          }
          if (b.commits !== a.commits) return b.commits - a.commits;
          return a.name.localeCompare(b.name);
        })
        .map(({ name, commits, isPrivate }) =>
          isPrivate ? { name, commits, private: true } : { name, commits }
        );
      return repos.length > 0 ? { ...day, repos } : day;
    })
  );
}

export function buildDateChunks(firstDate, lastDate, chunkDays = 90, tzSuffix = "Z") {
  const start = new Date(`${firstDate}T00:00:00Z`);
  const end = new Date(`${lastDate}T00:00:00Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start > end) {
    return [];
  }
  const chunks = [];
  const cursor = new Date(start.getTime());
  while (cursor <= end) {
    const chunkStart = cursor.toISOString().slice(0, 10);
    const next = new Date(cursor.getTime());
    next.setUTCDate(next.getUTCDate() + chunkDays - 1);
    const chunkEnd = (next > end ? end : next).toISOString().slice(0, 10);
    chunks.push({ from: `${chunkStart}T00:00:00${tzSuffix}`, to: `${chunkEnd}T23:59:59${tzSuffix}` });
    cursor.setUTCDate(cursor.getUTCDate() + chunkDays);
  }
  return chunks;
}

export function parsePublicContributionsHtml(html) {
  const tooltipCounts = new Map();
  for (const m of html.matchAll(/<tool-tip[^>]*for="([^"]+)"[^>]*>([\s\S]*?)<\/tool-tip>/gi)) {
    const id = m[1];
    const text = m[2].replace(/\s+/g, " ").trim();
    const numMatch = text.match(/^([\d,]+)\s+contribution/i);
    tooltipCounts.set(id, numMatch ? Number(numMatch[1].replaceAll(",", "")) : 0);
  }

  const days = [];
  for (const m of html.matchAll(/<td\b[^>]*data-date="(\d{4}-\d{2}-\d{2})"[^>]*>/gi)) {
    const tag = m[0];
    const date = m[1];
    const idMatch = tag.match(/\bid="([^"]+)"/i);
    const levelMatch = tag.match(/\bdata-level="(\d)"/i);
    const level = levelMatch ? Number(levelMatch[1]) : 0;
    const count = idMatch && tooltipCounts.has(idMatch[1]) ? tooltipCounts.get(idMatch[1]) : level;
    days.push({ date, count, level });
  }

  days.sort((a, b) => a.date.localeCompare(b.date));
  const weeks = [];
  for (let i = 0; i < days.length; i += 7) {
    weeks.push(days.slice(i, i + 7));
  }
  return weeks;
}

export function parseGraphQLSnapshot(
  payload,
  username = DEFAULT_USERNAME,
  updatedAt = getLocalContributionWindow().endDate,
  offsetHours = DEFAULT_TZ_OFFSET_HOURS
) {
  const user = payload?.data?.user;
  if (!user) {
    throw new Error(`GitHub GraphQL response missing user data for ${username}`);
  }

  const cc = user.contributionsCollection || {};
  const totalContributions = cc.contributionCalendar?.totalContributions ?? 0;
  const commits = (cc.totalCommitContributions ?? 0) + (cc.restrictedContributionsCount ?? 0);
  const pullRequests = cc.totalPullRequestContributions ?? 0;

  const rawWeeks = (cc.contributionCalendar?.weeks || []).map((week) =>
    (week.contributionDays || []).map((day) => ({
      date: day.date,
      count: Number(day.contributionCount) || 0,
      level: LEVEL_MAP[day.contributionLevel] ?? 0,
    }))
  );
  const dailyRepoMap = extractDailyRepoCommitsFromGraphQL(cc.commitContributionsByRepository || [], offsetHours);
  const weeks = attachReposToWeeks(rawWeeks, dailyRepoMap);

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

  const languages = normalizeLanguages(langBytes, 4);
  const summary = summarizeCalendar(weeks);
  const timezone = formatTzLabel(offsetHours);

  return {
    username: user.login || username,
    updatedAt,
    timezone,
    metrics: [
      { label: "CONTRIBUTIONS (1Y)", value: formatCount(totalContributions), sub: "Public & org activity" },
      { label: "COMMITS (1Y)", value: formatCount(commits), sub: "Authored across repos" },
      { label: "PULL REQUESTS", value: formatCount(pullRequests), sub: "Opened & reviewed" },
      { label: "ACTIVE REPOS", value: formatCount(repoMap.size), sub: "Owned & contributed" },
    ],
    languages,
    calendar: {
      username: user.login || username,
      updatedAt,
      timezone,
      totalContributions: totalContributions || summary.totalContributions,
      activeDays: summary.activeDays,
      bestStreak: summary.bestStreak,
      peakDay: summary.peakDay,
      languages,
      weeks,
    },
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

  const updatedText = `${snapshot.sourceLabel || "GITHUB TELEMETRY"} · UPDATED ${snapshot.updatedAt} ${snapshot.timezone || "UTC+7"}`;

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

async function postGraphQL(query, variables, token) {
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      "User-Agent": "trngnguyn-profile-snapshot",
      Authorization: `bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query, variables }),
  });
  if (!res.ok) {
    throw new Error(`GraphQL HTTP ${res.status}`);
  }
  const payload = await res.json();
  if (payload.errors?.length) {
    throw new Error(`GraphQL error: ${payload.errors.map((e) => e.message).join("; ")}`);
  }
  return payload;
}

async function fetchViaGraphQL(username, token, offsetHours = DEFAULT_TZ_OFFSET_HOURS) {
  const win = getLocalContributionWindow(new Date(), offsetHours);
  const payload = await postGraphQL(
    GRAPHQL_QUERY,
    { login: username, from: win.from, to: win.to },
    token
  );
  const cc = payload?.data?.user?.contributionsCollection;
  const repoEntries = cc?.commitContributionsByRepository || [];
  const hasTruncated = repoEntries.some((entry) => entry?.contributions?.pageInfo?.hasNextPage);

  if (hasTruncated) {
    const allDays = (cc?.contributionCalendar?.weeks || [])
      .flatMap((w) => w.contributionDays || [])
      .map((d) => d.date)
      .filter(Boolean)
      .sort();
    const chunks = allDays.length
      ? buildDateChunks(allDays[0], allDays[allDays.length - 1], 90, win.tzSuffix)
      : [];
    if (chunks.length > 0) {
      const chunkFields = chunks
        .map(
          (chunk, idx) => `
      c${idx}: contributionsCollection(from: "${chunk.from}", to: "${chunk.to}") {
        commitContributionsByRepository(maxRepositories: 100) {
          repository { nameWithOwner isPrivate }
          contributions(first: 100) {
            nodes { occurredAt commitCount isRestricted }
          }
        }
      }`
        )
        .join("\n");
      const chunkedQuery = `query($login: String!) { user(login: $login) { ${chunkFields} } }`;
      const chunkedPayload = await postGraphQL(chunkedQuery, { login: username }, token);
      const mergedEntries = chunks.flatMap(
        (_, idx) => chunkedPayload?.data?.user?.[`c${idx}`]?.commitContributionsByRepository || []
      );
      cc.commitContributionsByRepository = mergedEntries;
    }
  }

  return parseGraphQLSnapshot(payload, username, win.endDate, offsetHours);
}

async function fetchViaPublicRest(username) {
  const { data: user } = await fetchJson(`https://api.github.com/users/${username}`);
  const { data: ownedRepos } = await fetchJson(`https://api.github.com/users/${username}/repos?per_page=100`);

  const repoNames = new Set(FEATURED_REPOS);
  for (const r of Array.isArray(ownedRepos) ? ownedRepos : []) {
    if (!r.fork && r.full_name) repoNames.add(r.full_name);
  }

  let weeks = [];
  try {
    const htmlRes = await fetch(`https://github.com/users/${username}/contributions`, {
      headers: { "User-Agent": "trngnguyn-profile-snapshot" },
    });
    if (htmlRes.ok) {
      weeks = parsePublicContributionsHtml(await htmlRes.text());
    }
  } catch {
    // Keep empty weeks if contributions fragment cannot be fetched
  }

  const allDates = weeks.flat().map((d) => d.date).filter(Boolean).sort();
  const minDate = allDates[0] || new Date(Date.now() - 366 * 86400_000).toISOString().slice(0, 10);
  const maxDate = allDates[allDates.length - 1] || new Date().toISOString().slice(0, 10);
  const sinceIso = `${minDate}T00:00:00Z`;

  const langBytes = {};
  const dailyRepoMap = new Map();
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
      const { data: firstPage } = await fetchJson(
        `https://api.github.com/repos/${fullName}/commits?author=${username}&per_page=100&page=1`
      );
      const commitsList = Array.isArray(firstPage) ? firstPage : [];

      const recordCommitDates = (items) => {
        for (const item of items) {
          const rawDate = item?.commit?.author?.date || item?.commit?.committer?.date;
          if (!rawDate) continue;
          const day = toLocalDateString(rawDate, DEFAULT_TZ_OFFSET_HOURS);
          if (day && day >= minDate && day <= maxDate) {
            addDailyRepoCommit(dailyRepoMap, day, fullName, 1, false);
          }
        }
      };

      recordCommitDates(commitsList);

      if (commitsList.length < 100) {
        totalAuthoredCommits += commitsList.length;
      } else {
        try {
          const { data: countCommits, headers } = await fetchJson(
            `https://api.github.com/repos/${fullName}/commits?author=${username}&per_page=1`
          );
          const lastPage = parseLastPageFromLink(headers.get("link"));
          totalAuthoredCommits += lastPage ?? (Array.isArray(countCommits) ? countCommits.length : commitsList.length);
        } catch {
          totalAuthoredCommits += commitsList.length;
        }

        for (let page = 2; page <= 5; page += 1) {
          const lastItem = commitsList[commitsList.length - 1];
          const lastRaw = lastItem?.commit?.author?.date || lastItem?.commit?.committer?.date || "";
          if (lastRaw && String(lastRaw).slice(0, 10) < minDate) break;

          const { data: nextPage } = await fetchJson(
            `https://api.github.com/repos/${fullName}/commits?author=${username}&since=${encodeURIComponent(sinceIso)}&per_page=100&page=${page}`
          );
          if (!Array.isArray(nextPage) || nextPage.length === 0) break;
          recordCommitDates(nextPage);
          if (nextPage.length < 100) break;
        }
      }
    } catch {
      // Skip empty or inaccessible repos
    }
  }

  weeks = attachReposToWeeks(weeks, dailyRepoMap);

  const win = getLocalContributionWindow(new Date(), DEFAULT_TZ_OFFSET_HOURS);
  const updatedAt = win.endDate;
  const timezone = win.tzLabel;
  const languages = normalizeLanguages(langBytes, 4);
  const summary = summarizeCalendar(weeks);

  return {
    username: user.login || username,
    updatedAt,
    timezone,
    metrics: [
      { label: "COMMITS (PUBLIC)", value: formatCount(totalAuthoredCommits), sub: "Across tracked repos" },
      { label: "ACTIVE REPOS", value: formatCount(repoNames.size), sub: "Owned & OboxSTEAM" },
      { label: "PUBLIC REPOS", value: formatCount(user.public_repos ?? 0), sub: "Personal account" },
      { label: "PRIMARY TRACK", value: ".NET 8", sub: "Backend C# & APIs" },
    ],
    languages,
    calendar: {
      username: user.login || username,
      updatedAt,
      timezone,
      totalContributions: summary.totalContributions,
      activeDays: summary.activeDays,
      bestStreak: summary.bestStreak,
      peakDay: summary.peakDay,
      languages,
      weeks,
    },
    sourceLabel: "PUBLIC REST · SYNCED ON ACTIONS",
  };
}

const CONTRIB_3D_SHADES = {
  dark: [
    ["#1B2736", "#141E2B", "#0F1722"],
    ["#0E5A8A", "#0A4469", "#07314D"],
    ["#0284C7", "#0369A1", "#075985"],
    ["#38BDF8", "#0EA5E9", "#0284C7"],
    ["#BAE6FD", "#7DD3FC", "#38BDF8"],
  ],
  light: [
    ["#E2E8F0", "#CBD5E1", "#B6C4D4"],
    ["#BAE6FD", "#7DD3FC", "#38BDF8"],
    ["#38BDF8", "#0EA5E9", "#0284C7"],
    ["#0284C7", "#0369A1", "#075985"],
    ["#075985", "#0C4A6E", "#082F49"],
  ],
};

const MONTH_NAMES = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

function fmtCoord(n) {
  return Number(n.toFixed(1));
}

export function renderContrib3DCard(calendar, theme = "dark") {
  const t = getTheme(theme);
  const shades = CONTRIB_3D_SHADES[theme] || CONTRIB_3D_SHADES.dark;
  const w = 1200;
  const h = 440;
  const headerH = 46;
  const footerY = 396;
  const headerPath = `M4 0H${w - 4}Q${w} 0 ${w} 4V${headerH}H0V4Q0 0 4 0Z`;

  const weeks = Array.isArray(calendar?.weeks) ? calendar.weeks : [];
  const numWeeks = Math.max(weeks.length, 1);
  const flat = weeks.flat();
  const maxCount = Math.max(1, ...flat.map((d) => Number(d?.count) || 0));
  const firstDate = flat.find((d) => d?.date)?.date || "";
  const lastDate = [...flat].reverse().find((d) => d?.date)?.date || "";
  const rangeLabel = firstDate && lastDate ? `${firstDate} → ${lastDate}` : calendar?.updatedAt || "";
  const tzLabel = calendar?.timezone || "UTC+7";

  // Isometric projection vectors tuned so a 53x7 grid centers cleanly inside 1200x440
  const dxW = 18.0;
  const dyW = 3.5;
  const dxD = -15.8;
  const dyD = 9.0;
  const gridSpanX = (numWeeks - 1) * dxW - 6 * dxD;
  const originX = (w - gridSpanX) / 2 - 6 * dxD;
  const originY = 130;

  const project = (wi, di) => ({
    x: originX + wi * dxW + di * dxD,
    y: originY + wi * dyW + di * dyD,
  });

  // Base isometric blueprint plinth underneath all bars
  const pBack = project(-0.65, -0.65);
  const pRight = project(numWeeks - 0.35, -0.65);
  const pFront = project(numWeeks - 0.35, 6.65);
  const pLeft = project(-0.65, 6.65);
  const plateThick = 11;
  const plateTopFill = theme === "light" ? "#F1F5F9" : "#111A24";
  const plateLeftFill = theme === "light" ? "#CBD5E1" : "#0E1620";
  const plateRightFill = theme === "light" ? "#94A3B8" : "#091018";
  const plateStroke = t.line;

  const plateSvg = `<g>
  <polygon points="${fmtCoord(pLeft.x)},${fmtCoord(pLeft.y)} ${fmtCoord(pFront.x)},${fmtCoord(pFront.y)} ${fmtCoord(pFront.x)},${fmtCoord(pFront.y + plateThick)} ${fmtCoord(pLeft.x)},${fmtCoord(pLeft.y + plateThick)}" fill="${plateLeftFill}" stroke="${plateStroke}" stroke-width="0.9"/>
  <polygon points="${fmtCoord(pFront.x)},${fmtCoord(pFront.y)} ${fmtCoord(pRight.x)},${fmtCoord(pRight.y)} ${fmtCoord(pRight.x)},${fmtCoord(pRight.y + plateThick)} ${fmtCoord(pFront.x)},${fmtCoord(pFront.y + plateThick)}" fill="${plateRightFill}" stroke="${plateStroke}" stroke-width="0.9"/>
  <polygon points="${fmtCoord(pBack.x)},${fmtCoord(pBack.y)} ${fmtCoord(pRight.x)},${fmtCoord(pRight.y)} ${fmtCoord(pFront.x)},${fmtCoord(pFront.y)} ${fmtCoord(pLeft.x)},${fmtCoord(pLeft.y)}" fill="${plateTopFill}" stroke="${plateStroke}" stroke-width="1"/>
</g>`;

  // Painter's order (wi ascending, di ascending) draws strictly back-to-front
  const f = 0.8;
  const ux = (dxW * f) / 2;
  const uy = (dyW * f) / 2;
  const vx = (dxD * f) / 2;
  const vy = (dyD * f) / 2;

  const barParts = [];
  weeks.forEach((week, wi) => {
    week.forEach((day, di) => {
      const count = Number(day?.count) || 0;
      const level = Math.min(4, Math.max(0, Number(day?.level) || 0));
      const bh = count === 0 ? 3.5 : 8 + Math.pow(count / maxCount, 0.72) * 72;
      const { x: cx, y: cy } = project(wi, di);

      const bx0 = cx - ux - vx;
      const by0 = cy - uy - vy;
      const bx1 = cx + ux - vx;
      const by1 = cy + uy - vy;
      const bx2 = cx + ux + vx;
      const by2 = cy + uy + vy;
      const bx3 = cx - ux + vx;
      const by3 = cy - uy + vy;

      const [topColor, leftColor, rightColor] = shades[level];
      barParts.push(
        `<polygon points="${fmtCoord(bx3)},${fmtCoord(by3 - bh)} ${fmtCoord(bx2)},${fmtCoord(by2 - bh)} ${fmtCoord(bx2)},${fmtCoord(by2)} ${fmtCoord(bx3)},${fmtCoord(by3)}" fill="${leftColor}"/>` +
        `<polygon points="${fmtCoord(bx2)},${fmtCoord(by2 - bh)} ${fmtCoord(bx1)},${fmtCoord(by1 - bh)} ${fmtCoord(bx1)},${fmtCoord(by1)} ${fmtCoord(bx2)},${fmtCoord(by2)}" fill="${rightColor}"/>` +
        `<polygon points="${fmtCoord(bx0)},${fmtCoord(by0 - bh)} ${fmtCoord(bx1)},${fmtCoord(by1 - bh)} ${fmtCoord(bx2)},${fmtCoord(by2 - bh)} ${fmtCoord(bx3)},${fmtCoord(by3 - bh)}" fill="${topColor}"/>`
      );
    });
  });

  // Month labels along front-left edge of the isometric slab
  const monthLabels = [];
  let lastLabelWeek = -4;
  let lastMonthKey = "";
  weeks.forEach((week, wi) => {
    const firstValid = week.find((d) => d?.date && /^\d{4}-\d{2}-\d{2}$/.test(d.date));
    if (!firstValid) return;
    const dayOne = week.find((d) => d?.date && d.date.endsWith("-01"));
    const target = dayOne || (wi === 0 ? firstValid : null);
    if (!target) return;
    const monthKey = target.date.slice(0, 7);
    const monthIdx = Number(target.date.slice(5, 7)) - 1;
    if (monthIdx < 0 || monthIdx > 11 || monthKey === lastMonthKey) return;
    if (wi - lastLabelWeek < 3) return;
    const pos = project(wi, 7.6);
    monthLabels.push(
      monoText(MONTH_NAMES[monthIdx], fmtCoord(pos.x), fmtCoord(pos.y + 6), 10.5, t.subtle, 'text-anchor="middle" letter-spacing="0.8"')
    );
    lastLabelWeek = wi;
    lastMonthKey = monthKey;
  });

  // Intensity legend swatches in footer
  const legendSwatches = shades
    .map(([topColor], i) => `<rect x="${1054 + i * 16}" y="${footerY + 15}" width="11" height="11" rx="2" fill="${topColor}" stroke="${t.line}" stroke-width="0.6"/>`)
    .join("");

  const totalText = formatCount(calendar?.totalContributions ?? 0);
  const activeText = `${calendar?.activeDays ?? 0}d`;
  const streakText = `${calendar?.bestStreak ?? 0}d`;
  const peakCount = calendar?.peakDay?.count ?? 0;
  const peakDate = calendar?.peakDay?.date || "—";

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="c3d-title c3d-desc">
<title id="c3d-title">3D Contribution Calendar — @${escapeXml(calendar?.username || DEFAULT_USERNAME)}</title>
<desc id="c3d-desc">Isometric 3D contribution graph showing ${escapeXml(totalText)} contributions (${escapeXml(rangeLabel)} ${escapeXml(tzLabel)}).</desc>
<defs>
  <pattern id="c3d-grid" width="40" height="40" patternUnits="userSpaceOnUse">
    <path d="M40 0H0V40" fill="none" stroke="${t.grid}" stroke-width="1"/>
  </pattern>
</defs>
<rect width="${w}" height="${h}" rx="4" fill="${t.bg}"/>
<rect x="1" y="${headerH}" width="${w - 2}" height="${footerY - headerH}" fill="url(#c3d-grid)"/>
<path d="${headerPath}" fill="${t.panelHeader}"/>
<rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="4" fill="none" stroke="${t.line}"/>
<line x1="0" y1="${headerH}" x2="${w}" y2="${headerH}" stroke="${t.line}"/>
<circle cx="24" cy="23" r="4.5" fill="${t.accent}"/>
${monoText(`3D CONTRIBUTION CALENDAR // @${calendar?.username || DEFAULT_USERNAME}`, 40, 28, 14, t.text, 'letter-spacing="1.1"')}
${monoText(`${rangeLabel} · ${tzLabel}`, w - 24, 28, 12.5, t.muted, 'text-anchor="end" letter-spacing="0.6"')}
<g>
  <rect x="862" y="64" width="314" height="86" rx="4" fill="${t.panel}" stroke="${t.line}"/>
  <rect x="863" y="76" width="4" height="62" rx="1" fill="${t.accent}"/>
  ${monoText("TOTAL CONTRIBUTIONS (1Y)", 880, 86, 11.5, t.muted, 'letter-spacing="0.9"')}
  ${monoText(totalText, 880, 120, 30, t.accent, 'letter-spacing="0.4"')}
  ${monoText(`ACTIVE ${activeText} · STREAK ${streakText}`, 1162, 108, 11.5, t.text, 'text-anchor="end"')}
  ${monoText(`PEAK ${peakCount} (${peakDate})`, 1162, 128, 11, t.subtle, 'text-anchor="end"')}
</g>
${plateSvg}
<g>
${barParts.join("\n")}
</g>
${monthLabels.join("\n")}
<line x1="0" y1="${footerY}" x2="${w}" y2="${footerY}" stroke="${t.line}"/>
${monoText("↗ CLICK TO LAUNCH INTERACTIVE 3D EXPLORER · ROTATE 360° · FILTER BY REPO", 24, footerY + 26, 12, t.accent, 'letter-spacing="0.6"')}
${monoText("LESS", 1044, footerY + 25, 11, t.subtle, 'text-anchor="end" letter-spacing="0.7"')}
${legendSwatches}
${monoText("MORE", 1142, footerY + 25, 11, t.subtle, 'letter-spacing="0.7"')}
</svg>`;
}

export function writeSnapshotAssets(snapshot, rootDir = DEFAULT_ROOT) {
  const assetsDir = path.join(rootDir, "assets");
  const docsDir = path.join(rootDir, "docs");
  const contribDir = path.join(rootDir, "profile-3d-contrib");
  fs.mkdirSync(assetsDir, { recursive: true });
  fs.mkdirSync(docsDir, { recursive: true });
  fs.mkdirSync(contribDir, { recursive: true });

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

  if (snapshot.calendar && Array.isArray(snapshot.calendar.weeks) && snapshot.calendar.weeks.length > 0) {
    fs.writeFileSync(
      path.join(docsDir, "contributions.json"),
      `${JSON.stringify(snapshot.calendar, null, 2)}\n`,
      "utf8"
    );

    const contribOutputs = {
      "profile-compact.svg": renderContrib3DCard(snapshot.calendar, "dark"),
      "profile-compact-light.svg": renderContrib3DCard(snapshot.calendar, "light"),
    };
    for (const [name, content] of Object.entries(contribOutputs)) {
      const filePath = path.join(contribDir, name);
      fs.writeFileSync(filePath, `${content}\n`, "utf8");
      hashes[`profile-3d-contrib/${name}`] = computeShortHash(fs.readFileSync(filePath));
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
