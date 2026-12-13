import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

import {
  escapeXml,
  outlineText,
  renderBanner,
  renderSectionHeader,
  renderLinkButton,
  renderDivider,
  renderContribPlaceholder,
  updateReadmeHashes,
  buildAllAssets,
} from "./build-profile-assets.mjs";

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

test("renderBanner produces desktop (1200x460) and mobile (720x580) Systems Blueprint SVGs", () => {
  const desktop = renderBanner({ mobile: false });
  const mobile = renderBanner({ mobile: true });

  assert.match(desktop, /viewBox="0 0 1200 460"/);
  assert.match(mobile, /viewBox="0 0 720 580"/);

  for (const svg of [desktop, mobile]) {
    assert.ok(svg.startsWith("<svg ") && svg.trimEnd().endsWith("</svg>"));
    assert.match(svg, /#0B1117/i);
    assert.match(svg, /#38BDF8/i);
    assert.match(svg, /#34D399/i);
    assert.match(svg, /NGUYEN NHAT TRUONG/);
    assert.match(svg, /BACKEND \.NET DEVELOPER/);
    assert.match(svg, /OPEN TO WORK/);
    assert.match(svg, /aria-labelledby="title desc"/);
    assert.match(svg, /aria-label="NHAT TRUONG"/);
  }

  for (const layer of ["API", "APPLICATION", "DOMAIN", "INFRASTRUCTURE"]) {
    assert.match(desktop, new RegExp(layer));
  }
});

test("renderSectionHeader includes numbered badge, outlined title, unified 1200px viewBox, and responsive detail hiding", () => {
  const svg = renderSectionHeader("01", "OVERVIEW", "CANDIDATE SUMMARY");
  assert.ok(svg.startsWith("<svg ") && svg.trimEnd().endsWith("</svg>"));
  assert.match(svg, /viewBox="0 0 1200 64"/);
  assert.match(svg, /@media\(max-width:500px\)\{\.detail\{display:none\}\}/);
  assert.match(svg, />01</);
  assert.match(svg, /aria-label="OVERVIEW"/);
  assert.match(svg, /CANDIDATE SUMMARY/);
});

test("renderLinkButton and renderDivider render valid accessible SVG", () => {
  const mail = renderLinkButton("EMAIL", 86, "mail");
  const repo = renderLinkButton("PROJECTS", 108, "repo");
  const fb = renderLinkButton("FACEBOOK", 108, "external");
  const divider = renderDivider();

  for (const svg of [mail, repo, fb, divider]) {
    assert.ok(svg.startsWith("<svg ") && svg.trimEnd().endsWith("</svg>"));
    assert.match(svg, /role="img"/);
  }
  assert.match(mail, /EMAIL/);
  assert.match(repo, /PROJECTS/);
  assert.match(fb, /FACEBOOK/);
});

test("updateReadmeHashes adds and updates banner cache-busting hashes idempotently", () => {
  const initial = [
    `<source media="(max-width: 600px)" srcset="./assets/profile-header-mobile.svg" />`,
    `<img src="./assets/profile-header.svg?v=000000000000" />`,
  ].join("\n");

  const hashes = {
    "profile-header.svg": "abcdef123456",
    "profile-header-mobile.svg": "987654fedcba",
  };

  const once = updateReadmeHashes(initial, hashes);
  assert.match(once, /profile-header-mobile\.svg\?v=987654fedcba/);
  assert.match(once, /profile-header\.svg\?v=abcdef123456/);
  assert.doesNotMatch(once, /\?v=.*\?v=/);

  const twice = updateReadmeHashes(once, hashes);
  assert.equal(twice, once);
});

test("buildAllAssets writes all assets and preserves an existing real 3D contribution chart", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "trngnguyn-profile-"));
  try {
    fs.writeFileSync(
      path.join(tmpDir, "README.md"),
      `<img src="./assets/profile-header.svg" />\n<source srcset="./assets/profile-header-mobile.svg" />\n`,
      "utf8"
    );

    const hashes = buildAllAssets(tmpDir);
    const expectedFiles = [
      "assets/profile-header.svg",
      "assets/profile-header-mobile.svg",
      "assets/section-overview.svg",
      "assets/section-projects.svg",
      "assets/section-stack.svg",
      "assets/section-activity.svg",
      "assets/link-email.svg",
      "assets/link-projects.svg",
      "assets/link-facebook.svg",
      "assets/link-instagram.svg",
      "assets/section-divider.svg",
      "profile-3d-contrib/profile-compact.svg",
    ];

    for (const rel of expectedFiles) {
      const full = path.join(tmpDir, rel);
      assert.ok(fs.existsSync(full), `Expected ${rel} to exist`);
      const text = fs.readFileSync(full, "utf8");
      assert.ok(text.startsWith("<svg ") && text.trimEnd().endsWith("</svg>"), `Invalid SVG in ${rel}`);
    }

    assert.match(hashes["profile-header.svg"], /^[0-9a-f]{12}$/);
    assert.match(hashes["profile-header-mobile.svg"], /^[0-9a-f]{12}$/);

    // Simulate GitHub Actions replacing the placeholder with a live chart
    const chartPath = path.join(tmpDir, "profile-3d-contrib/profile-compact.svg");
    const sentinel = `<svg xmlns="http://www.w3.org/2000/svg"><!-- live actions chart --></svg>\n`;
    fs.writeFileSync(chartPath, sentinel, "utf8");

    buildAllAssets(tmpDir);
    assert.equal(fs.readFileSync(chartPath, "utf8"), sentinel);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("renderContribPlaceholder renders a valid blueprint placeholder SVG", () => {
  const placeholder = renderContribPlaceholder();
  assert.ok(placeholder.startsWith("<svg ") && placeholder.trimEnd().endsWith("</svg>"));
  assert.match(placeholder, /#0B1117/i);
  assert.match(placeholder, /#38BDF8/i);
});

test("README references only existing local assets, matching banner hashes, and zero legacy third-party stat widgets", () => {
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
  assert.ok(localRefs.length >= 10, "Expected README to reference generated local SVG assets");

  for (const [, relPath, versionHash] of localRefs) {
    const absPath = path.join(REPO_ROOT, relPath);
    assert.ok(fs.existsSync(absPath), `Referenced asset missing on disk: ./${relPath}`);
    if (relPath === "assets/profile-header.svg" || relPath === "assets/profile-header-mobile.svg") {
      const actualHash = crypto.createHash("sha256").update(fs.readFileSync(absPath)).digest("hex").slice(0, 12);
      assert.equal(versionHash, actualHash, `Cache-busting hash mismatch for ./${relPath}`);
    }
  }

  assert.match(readme, /OboxSTEAM\/OboxSTEAM\.API/);
  assert.match(readme, /OboxSTEAM\/OboxSTEAM\.FE/);
  assert.match(readme, /Nguyen Nhat Truong|Nhat Truong/);
  assert.doesNotMatch(readme, /<h2><img src="\.\/assets\/section-/);
  assert.doesNotMatch(readme, /logo=dotnet/);
});

test("3D contribution config and GitHub Actions workflow are valid and aligned", () => {
  const conf = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "conf/profile-3d-contrib.json"), "utf8"));
  assert.equal(conf.fileName, "profile-compact.svg");
  assert.equal(conf.contribColors.length, 5);
  assert.equal(conf.darkMode.backgroundColor, "#0b1117");
  assert.equal(conf.darkMode.contribColors.length, 5);

  const workflow = fs.readFileSync(path.join(REPO_ROOT, ".github/workflows/profile-3d.yml"), "utf8");
  assert.match(workflow, /contents:\s*write/);
  assert.match(workflow, /yoshi389111\/github-profile-3d-contrib@v\d+\.\d+\.\d+/);
  assert.doesNotMatch(workflow, /github-profile-3d-contrib@latest/);
  assert.match(workflow, /SETTING_JSON:\s*conf\/profile-3d-contrib\.json/);
  assert.match(workflow, /profile-3d-contrib\/profile-compact\.svg/);
});
