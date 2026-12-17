import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);

const DEFAULT_USERNAME = process.env.GITHUB_USERNAME || "trngnguyn";
const DEFAULT_REPO = process.env.GITHUB_REPOSITORY || `${DEFAULT_USERNAME}/${DEFAULT_USERNAME}`;
const DEFAULT_BRANCH = process.env.OUTPUT_BRANCH || "output";

export function decodeCamoTargetUrl(camoUrl) {
  const match = String(camoUrl).match(/^https:\/\/camo\.githubusercontent\.com\/[0-9a-fA-F]+\/([0-9a-fA-F]+)$/);
  if (!match) return null;
  const hex = match[1];
  if (hex.length % 2 !== 0) return null;
  try {
    return Buffer.from(hex, "hex").toString("utf8");
  } catch {
    return null;
  }
}

export function extractOutputCamoUrls(html, targetPrefix) {
  const matches = String(html).match(/https:\/\/camo\.githubusercontent\.com\/[0-9a-fA-F]+\/[0-9a-fA-F]+/g) || [];
  const unique = new Set();
  for (const url of matches) {
    const decoded = decodeCamoTargetUrl(url);
    if (decoded && decoded.startsWith(targetPrefix)) {
      unique.add(url);
    }
  }
  return [...unique];
}

export async function purgeProfileCamoCache({
  username = DEFAULT_USERNAME,
  repo = DEFAULT_REPO,
  branch = DEFAULT_BRANCH,
} = {}) {
  const profileUrl = `https://github.com/${username}`;
  const targetPrefix = `https://raw.githubusercontent.com/${repo}/${branch}/`;

  const res = await fetch(profileUrl, {
    headers: { "User-Agent": "trngnguyn-profile-snapshot" },
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} fetching ${profileUrl}`);
  }

  const html = await res.text();
  const camoUrls = extractOutputCamoUrls(html, targetPrefix);
  if (camoUrls.length === 0) {
    console.log(`No Camo URLs matched ${targetPrefix} on ${profileUrl}`);
    return [];
  }

  const results = [];
  for (const url of camoUrls) {
    const decoded = decodeCamoTargetUrl(url);
    try {
      const purgeRes = await fetch(url, {
        method: "PURGE",
        headers: { "User-Agent": "trngnguyn-profile-snapshot" },
      });
      results.push({ url, target: decoded, status: purgeRes.status });
      console.log(`PURGE ${purgeRes.status} ${decoded}`);
    } catch (err) {
      results.push({ url, target: decoded, status: 0, error: String(err) });
      console.warn(`PURGE failed for ${decoded}:`, err);
    }
  }
  return results;
}

const isMain =
  process.argv[1] &&
  path.resolve(process.argv[1]).toLowerCase() === __filename.toLowerCase();

if (isMain) {
  await purgeProfileCamoCache();
}
