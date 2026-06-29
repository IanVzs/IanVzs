#!/usr/bin/env node

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const username = process.env.GITHUB_USERNAME || process.argv[2] || "IanVzs";
const token = process.env.GITHUB_TOKEN || "";
const outFile = process.env.TROPHIES_OUT || "assets/trophies.svg";

const headers = {
  Accept: "application/vnd.github+json",
  "User-Agent": "IanVzs-profile-trophies",
  "X-GitHub-Api-Version": "2022-11-28",
};

if (token) {
  headers.Authorization = `Bearer ${token}`;
}

async function requestJson(url) {
  const response = await fetch(url, { headers });
  if (!response.ok) {
    throw new Error(`${url} returned ${response.status}`);
  }
  return response.json();
}

async function fetchAllRepos() {
  const repos = [];
  for (let page = 1; page <= 10; page += 1) {
    const batch = await requestJson(
      `https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=100&page=${page}&sort=updated`
    );
    repos.push(...batch);
    if (batch.length < 100) break;
  }
  return repos;
}

function compactNumber(value) {
  return new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(value);
}

function escapeXml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function monthsSince(dateString) {
  const createdAt = new Date(dateString);
  const now = new Date();
  return Math.max(1, Math.round((now - createdAt) / (1000 * 60 * 60 * 24 * 30.4375)));
}

function buildTrophies(user, repos) {
  const sourceRepos = repos.filter((repo) => !repo.fork);
  const totalStars = repos.reduce((sum, repo) => sum + repo.stargazers_count, 0);
  const totalForks = repos.reduce((sum, repo) => sum + repo.forks_count, 0);
  const languages = new Set(repos.map((repo) => repo.language).filter(Boolean));
  const recentCutoff = Date.now() - 1000 * 60 * 60 * 24 * 365;
  const activeRepos = repos.filter((repo) => new Date(repo.pushed_at).getTime() >= recentCutoff).length;
  const accountMonths = monthsSince(user.created_at);
  const reposPerYear = Math.round((sourceRepos.length / accountMonths) * 12);

  return [
    {
      rank: "S",
      title: "Code Shipper",
      value: compactNumber(sourceRepos.length),
      subtitle: "source repos",
    },
    {
      rank: totalStars >= 100 ? "A" : "B",
      title: "Star Collector",
      value: compactNumber(totalStars),
      subtitle: "stars earned",
    },
    {
      rank: totalForks >= 50 ? "A" : "B",
      title: "Fork Friendly",
      value: compactNumber(totalForks),
      subtitle: "repo forks",
    },
    {
      rank: languages.size >= 8 ? "S" : "A",
      title: "Polyglot",
      value: compactNumber(languages.size),
      subtitle: "languages used",
    },
    {
      rank: activeRepos >= 10 ? "A" : "B",
      title: "Still Building",
      value: compactNumber(activeRepos),
      subtitle: "active this year",
    },
    {
      rank: user.followers >= 100 ? "A" : "B",
      title: "Open Source",
      value: compactNumber(user.followers),
      subtitle: "followers",
    },
    {
      rank: reposPerYear >= 12 ? "A" : "B",
      title: "Momentum",
      value: compactNumber(reposPerYear),
      subtitle: "repos / year",
    },
    {
      rank: "S",
      title: "Automation",
      value: "∞",
      subtitle: "build, test, ship",
    },
  ];
}

function renderSvg(trophies, generatedAt) {
  const width = 1200;
  const cardWidth = 136;
  const gap = 12;
  const startX = 20;
  const cardY = 42;
  const trophyCards = trophies
    .map((item, index) => {
      const x = startX + index * (cardWidth + gap);
      return `
  <g transform="translate(${x} ${cardY})">
    <rect width="${cardWidth}" height="126" rx="18" fill="url(#card)" stroke="#30363d"/>
    <circle cx="68" cy="31" r="22" fill="url(#medal)" opacity="0.95"/>
    <text x="68" y="37" text-anchor="middle" class="rank">${escapeXml(item.rank)}</text>
    <text x="68" y="72" text-anchor="middle" class="title">${escapeXml(item.title)}</text>
    <text x="68" y="99" text-anchor="middle" class="value">${escapeXml(item.value)}</text>
    <text x="68" y="116" text-anchor="middle" class="subtitle">${escapeXml(item.subtitle)}</text>
  </g>`;
    })
    .join("");

  return `<svg width="${width}" height="200" viewBox="0 0 ${width} 200" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="title desc">
  <title id="title">IanVzs GitHub trophies</title>
  <desc id="desc">Generated GitHub profile trophy cards for ${escapeXml(username)}.</desc>
  <defs>
    <linearGradient id="background" x1="0" x2="1200" y1="0" y2="200" gradientUnits="userSpaceOnUse">
      <stop stop-color="#0d1117"/>
      <stop offset="0.5" stop-color="#161b22"/>
      <stop offset="1" stop-color="#0d1117"/>
    </linearGradient>
    <linearGradient id="card" x1="0" x2="136" y1="0" y2="126" gradientUnits="userSpaceOnUse">
      <stop stop-color="#161b22"/>
      <stop offset="1" stop-color="#0d1117"/>
    </linearGradient>
    <linearGradient id="medal" x1="46" x2="90" y1="9" y2="53" gradientUnits="userSpaceOnUse">
      <stop stop-color="#f0b72f"/>
      <stop offset="1" stop-color="#d29922"/>
    </linearGradient>
    <filter id="glow" x="-20%" y="-80%" width="140%" height="260%">
      <feGaussianBlur stdDeviation="18" result="blur"/>
      <feColorMatrix in="blur" type="matrix" values="0 0 0 0 0.121 0 0 0 0 0.463 0 0 0 0 1 0 0 0 0.45 0"/>
      <feBlend in2="SourceGraphic"/>
    </filter>
    <style>
      .heading { font: 700 18px 'JetBrains Mono', 'Fira Code', Consolas, monospace; fill: #58a6ff; letter-spacing: 1px; }
      .updated { font: 500 11px 'JetBrains Mono', 'Fira Code', Consolas, monospace; fill: #8b949e; }
      .rank { font: 800 18px 'JetBrains Mono', 'Fira Code', Consolas, monospace; fill: #0d1117; }
      .title { font: 700 13px 'JetBrains Mono', 'Fira Code', Consolas, monospace; fill: #c9d1d9; }
      .value { font: 800 22px 'JetBrains Mono', 'Fira Code', Consolas, monospace; fill: #58a6ff; }
      .subtitle { font: 500 10px 'JetBrains Mono', 'Fira Code', Consolas, monospace; fill: #8b949e; }
    </style>
  </defs>
  <rect width="${width}" height="200" rx="18" fill="url(#background)"/>
  <ellipse cx="600" cy="8" rx="420" ry="58" fill="#1f6feb" opacity="0.22" filter="url(#glow)"/>
  <text x="22" y="27" class="heading">PROFILE TROPHIES</text>
  <text x="1178" y="27" text-anchor="end" class="updated">updated ${escapeXml(generatedAt)}</text>${trophyCards}
</svg>
`;
}

async function main() {
  const [user, repos] = await Promise.all([
    requestJson(`https://api.github.com/users/${encodeURIComponent(username)}`),
    fetchAllRepos(),
  ]);
  const generatedAt = new Date().toISOString().slice(0, 10);
  const svg = renderSvg(buildTrophies(user, repos), generatedAt);
  await mkdir(path.dirname(outFile), { recursive: true });
  await writeFile(outFile, svg, "utf8");
  console.log(`Generated ${outFile} for ${username}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
