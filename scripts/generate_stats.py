#!/usr/bin/env python3
"""Generate the light-theme GitHub stats card for theez.top."""

import datetime
import html
import json
import os
import urllib.request

USER = os.environ.get("GITHUB_USER", "dariondong")
TOKEN = os.environ.get("GITHUB_TOKEN", "").strip()
API = "https://api.github.com"
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets", "stats.svg")

FONT = "-apple-system,BlinkMacSystemFont,'SF Pro Display','Segoe UI','Noto Sans SC','PingFang SC','Microsoft YaHei',sans-serif"

INK = "#111827"
INK2 = "#4b5563"
MUTED = "#6b7280"
FAINT = "#9ca3af"
LINE = "#e5e7eb"
TILE = "#f5f5f7"
ACCENT = "#0a84ff"
ACCENT2 = "#16c79a"

LANG_COLORS = {
    "Dart": "#0a84ff", "Kotlin": "#8b5cf6", "Python": "#f59e0b", "C": "#94a3b8",
    "C#": "#6366f1", "C++": "#fb7185", "Rust": "#f97316", "JavaScript": "#eab308",
    "HTML": "#fb7185", "CSS": "#38bdf8", "Shell": "#22c55e", "Swift": "#f43f5e",
    "Java": "#f97316", "TypeScript": "#3b82f6", "Go": "#06b6d4", "CMake": "#ef4444",
    "Batchfile": "#84cc16", "Makefile": "#65a30d", "Dockerfile": "#0ea5e9",
}
PALETTE = ["#0a84ff", "#16c79a", "#f59e0b", "#8b5cf6", "#fb7185", "#38bdf8", "#84cc16"]


def api(path):
    headers = {"Accept": "application/vnd.github+json", "User-Agent": "theez-stats"}
    if TOKEN:
        headers["Authorization"] = "Bearer " + TOKEN
    req = urllib.request.Request(API + path, headers=headers)
    with urllib.request.urlopen(req, timeout=30) as resp:
        return json.load(resp)


def esc(value):
    return html.escape(str(value), quote=True)


def fmt(value):
    return f"{value:,}"


def truncate(text, limit):
    return text if len(text) <= limit else text[: limit - 1] + "…"


def main():
    user = api(f"/users/{USER}")
    repos = []
    page = 1
    while True:
        chunk = api(f"/users/{USER}/repos?per_page=100&sort=pushed&type=owner&page={page}")
        if not chunk:
            break
        repos.extend(chunk)
        if len(chunk) < 100:
            break
        page += 1
    repos = [repo for repo in repos if not repo.get("fork")]

    lang_bytes = {}
    for repo in repos:
        try:
            data = api(f"/repos/{USER}/{repo['name']}/languages")
        except Exception:
            data = {}
        for name, value in data.items():
            lang_bytes[name] = lang_bytes.get(name, 0) + value

    stars = sum(repo.get("stargazers_count", 0) for repo in repos)
    forks = sum(repo.get("forks_count", 0) for repo in repos)
    repo_count = user.get("public_repos", len(repos))
    followers = user.get("followers", 0)
    today = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d")

    langs = sorted(lang_bytes.items(), key=lambda kv: -kv[1])[:6]
    total_bytes = sum(lang_bytes.values()) or 1
    max_share = (langs[0][1] / total_bytes) if langs else 1
    recent = sorted(repos, key=lambda repo: repo.get("pushed_at") or "", reverse=True)[:5]

    s = []
    add = s.append
    add('<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="480" viewBox="0 0 1280 480" role="img" aria-label="GitHub 统计">')
    add(f'<rect width="1280" height="480" rx="28" fill="#ffffff"/>')

    add(f'<g font-family="{FONT}">')
    add(f'<rect x="56" y="34" width="12" height="12" rx="4" fill="{ACCENT}"/>')
    add(f'<text x="80" y="54" fill="{INK}" font-size="28" font-weight="700">{esc(USER)}</text>')
    add(f'<text x="1224" y="52" text-anchor="end" fill="{FAINT}" font-size="12">更新于 {today}</text>')
    add("</g>")

    tiles = [
        ("公开仓库", fmt(repo_count)),
        ("累计 Stars", fmt(stars)),
        ("Followers", fmt(followers)),
        ("累计 Forks", fmt(forks)),
    ]
    for i, (label, value) in enumerate(tiles):
        x = 52 + i * 298
        add(f'<rect x="{x}" y="98" width="282" height="104" rx="22" fill="{TILE}"/>')
        add(f'<text x="{x + 24}" y="136" font-family="{FONT}" fill="{MUTED}" font-size="13">{esc(label)}</text>')
        add(f'<text x="{x + 24}" y="180" font-family="{FONT}" fill="{ACCENT}" font-size="38" font-weight="700">{esc(value)}</text>')

    # languages
    add(f'<rect x="52" y="222" width="580" height="220" rx="24" fill="{TILE}"/>')
    add(f'<text x="78" y="260" font-family="{FONT}" fill="{INK}" font-size="15" font-weight="600">语言分布</text>')
    for i, (name, value) in enumerate(langs):
        share = value / total_bytes
        width = max(3.0, 340.0 * share / max_share)
        y = 284 + i * 22
        color = LANG_COLORS.get(name, PALETTE[i % len(PALETTE)])
        add(f'<text x="78" y="{y + 12}" font-family="{FONT}" fill="{INK2}" font-size="12">{esc(truncate(name, 10))}</text>')
        add(f'<rect x="192" y="{y + 2}" width="340" height="8" rx="4" fill="{LINE}"/>')
        add(f'<rect x="192" y="{y + 2}" width="{width:.1f}" height="8" rx="4" fill="{color}"/>')
        add(f'<text x="600" y="{y + 12}" text-anchor="end" font-family="{FONT}" fill="{MUTED}" font-size="11">{share * 100:.1f}%</text>')

    # recent updates
    add(f'<rect x="648" y="222" width="580" height="220" rx="24" fill="{TILE}"/>')
    add(f'<text x="674" y="260" font-family="{FONT}" fill="{INK}" font-size="15" font-weight="600">最近更新</text>')
    for i, repo in enumerate(recent):
        y = 296 + i * 28
        pushed = (repo.get("pushed_at") or "")[:10]
        lang = repo.get("language") or ""
        add(f'<circle cx="680" cy="{y - 4}" r="3" fill="{LANG_COLORS.get(lang, ACCENT)}"/>')
        add(f'<text x="694" y="{y}" font-family="{FONT}" fill="{INK2}" font-size="13">{esc(truncate(repo.get("name", ""), 30))}</text>')
        add(f'<text x="1200" y="{y}" text-anchor="end" font-family="{FONT}" fill="{FAINT}" font-size="11">{esc(pushed)}</text>')
    add("</svg>")

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as fh:
        fh.write("\n".join(s) + "\n")
    print(f"wrote {OUT} ({repo_count} repos, {stars} stars, {followers} followers, {forks} forks)")


if __name__ == "__main__":
    main()
