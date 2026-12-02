#!/usr/bin/env python3
"""Create a new episode page and register it everywhere it needs to appear.

Usage:
    python3 scripts/new_episode.py 6 "Credit Cards: The Real Cost" --topic "Debt"

What it does:
    1. docs/episodes/epNN-<slug>.md   new page from templates/episode.md
    2. mkdocs.yml                     adds the page to the Episodes menu
    3. docs/episodes/index.md         adds a "Coming soon" card
    4. PLAYBOOK.md                    adds a row to the episode tracker
"""
import argparse
import datetime as dt
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def slugify(text: str) -> str:
    text = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return "-".join(text.split("-")[:5]) or "episode"


def insert_before(path: Path, marker: str, block: str) -> None:
    text = path.read_text(encoding="utf-8")
    if marker not in text:
        sys.exit(f"Marker {marker!r} not found in {path.relative_to(ROOT)}")
    path.write_text(text.replace(marker, block + marker, 1), encoding="utf-8")


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("number", type=int, help="episode number, e.g. 6")
    ap.add_argument("title", help="episode title")
    ap.add_argument("--slug", help="URL name (default: from the title)")
    ap.add_argument("--topic", default="Money basics", help="short badge label")
    ap.add_argument("--description", default="", help="one-line summary for search and sharing")
    ap.add_argument("--date", default=dt.date.today().isoformat(), help="planned publish date (YYYY-MM-DD)")
    a = ap.parse_args()

    nn = f"{a.number:02d}"
    slug = a.slug or slugify(a.title)
    filename = f"ep{nn}-{slug}.md"
    page = ROOT / "docs" / "episodes" / filename
    if list(page.parent.glob(f"ep{nn}-*.md")):
        sys.exit(f"An EP{nn} page already exists in docs/episodes/")

    words = a.title.split()
    half = max(1, len(words) // 2)
    desc = a.description or a.title
    body = (ROOT / "templates" / "episode.md").read_text(encoding="utf-8")
    for key, val in {
        "{{TITLE}}": a.title.replace('"', "'"), "{{DESCRIPTION}}": desc.replace('"', "'"),
        "{{N}}": str(a.number), "{{NN}}": nn, "{{DATE}}": a.date, "{{TOPIC}}": a.topic,
        "{{TITLE_START}}": " ".join(words[:half]), "{{TITLE_END}}": " ".join(words[half:]),
    }.items():
        body = body.replace(key, val)
    page.write_text(body, encoding="utf-8")

    short = a.title.split(":")[0].strip()
    insert_before(ROOT / "mkdocs.yml", "  # new-episode-nav\n",
                  f'      - "EP{nn} · {short}": episodes/{filename}\n')
    insert_before(ROOT / "docs" / "episodes" / "index.md", "<!-- new-episode -->",
                  f'<a class="ox-ep" href="{filename[:-3]}/">\n'
                  f'  <span class="ox-ep__n">{nn}</span>\n'
                  f'  <span><span class="ox-ep__t">{a.title}</span>\n'
                  f'  <span class="ox-ep__d">{desc}</span></span>\n'
                  f'  <span class="ox-ep__s" data-s="soon">Coming soon</span>\n'
                  f'</a>\n\n')
    insert_before(ROOT / "PLAYBOOK.md", "<!-- tracker-end -->",
                  f"| {nn} | {a.title} | {a.date} | ⬜ | ⬜ | ⬜ | ⬜ | | | | |\n")

    print(f"Created docs/episodes/{filename}")
    print("Updated mkdocs.yml, docs/episodes/index.md, PLAYBOOK.md")
    print("Next: write the page, run `mkdocs serve`, and preview with Shift+S.")


if __name__ == "__main__":
    main()
