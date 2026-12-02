# Oxelan YouTube Playbook

The daily routine for one 7 to 8 minute video with its own interactive page, and the tracker for what is done and what is next. This file lives in the repo only; it is not published on the site.

## Episode tracker

Status: ⬜ not started · 🟨 in progress · ✅ done

| EP | Title | Planned date | Script | Page | Recorded | Published | YouTube URL | Views (7 days) | Page visits (7 days) | Notes |
| :-- | :-- | :-- | :-: | :-: | :-: | :-: | :-- | --: | --: | :-- |
| 01 | FD Reality Check: Nominal vs Real Return | 2026-12-03 | ⬜ | ✅ | ⬜ | ⬜ | | | | |
| 02 | Inflation, the Silent Thief | 2026-12-04 | ⬜ | ✅ | ⬜ | ⬜ | | | | |
| 03 | Start at 25 vs 35: The Power of Compounding | 2026-12-05 | ⬜ | ✅ | ⬜ | ⬜ | | | | |
| 04 | Your Emergency Fund: How Much Do You Need? | 2026-12-06 | ⬜ | ✅ | ⬜ | ⬜ | | | | |
| 05 | Rs. 10,000 a Month: What Can It Become? | 2026-12-07 | ⬜ | ✅ | ⬜ | ⬜ | | | | |
<!-- tracker-end -->

### Topic backlog

Ideas for Season 2. Move one into the tracker with `scripts/new_episode.py` when you are ready.

- Credit cards: what the minimum payment really costs
- Personal loan vs leasing: the true interest rate
- Treasury bills and bonds explained
- Gold: savings or investment?
- EPF and ETF (Employees' Trust Fund): what you already have
- Budgeting with the 50/30/20 rule
- Unit trusts in Sri Lanka
- Investing abroad from Sri Lanka (link to ETF Guide LK)

## Daily workflow (about 2 to 3 hours)

### 1. Script (30 to 45 min)

- Pick the next episode from the tracker.
- Write the Sinhala script around **6 to 8 scenes**: hook, scenario, idea, interactive demo, rule, what it means, quick check, next episode.
- For each scene, note which numbers you will show and which slider you will move.

### 2. Page (45 to 60 min)

```bash
source .venv/bin/activate
python3 scripts/new_episode.py 6 "Credit Cards: The Real Cost" --topic "Debt" --date 2026-12-10
mkdocs serve
```

- Open http://127.0.0.1:8000 and fill in the new page. One `## heading` per scene.
- Set the calculator's starting numbers with `data-*` attributes so they match the script.
- Need a new calculator? Copy one of the widgets in `docs/javascripts/widgets.js` (see README).
- Press **Shift+S** and walk through every scene once with the arrow keys.

### 3. Record (30 to 45 min)

- Browser full screen (**F11**), then **Shift+S** for studio mode.
- Turn on the pointer ring with **L** so viewers can follow your mouse.
- Use **+ / −** to zoom until the numbers are easy to read on a phone. 125 to 150% works well.
- Move with **→** to go to the next scene. Spotlight (**F**) dims everything except the current scene.
- Before recording, set up special scenarios in the calculator and bookmark the URL. The address keeps the slider values, so you can jump straight to them.
- Set the screen recorder to 1920×1080.

### 4. Publish (15 min)

```bash
git add -A && git commit -m "EP06: credit cards" && git push
```

- GitHub Actions builds and deploys the site in about a minute.
- Upload the video. In the description, put the page link first:

  ```
  🧮 Try the calculator yourself: https://kusal-tharindu.github.io/oxelan-youtube/episodes/ep06-credit-cards/?utm_source=youtube&utm_medium=video&utm_campaign=ep06
  ```

- Pin a comment with the same link.
- Paste the video ID into the page's `youtube_id:` front matter so the video appears on the page, and change the card on `docs/episodes/index.md` from "Coming soon" to `data-s="live"` and "Watch now". Commit and push.
- Update the tracker row above.

### 5. Review (weekly, 15 min)

- Fill in **Views (7 days)** from YouTube Studio and **Page visits (7 days)** from analytics.
- Note which scenes viewers re-watched (YouTube retention graph) and use that to plan the next script.

## Traffic tracking

The site has no analytics yet. To count page visits from your videos:

1. Create a Google Analytics 4 property and copy its ID (`G-...`).
2. In `mkdocs.yml`, uncomment the `analytics` block under `extra` and paste the ID.
3. Update `docs/privacy.md`, which currently says the site has no analytics.

The `utm_` tags in the YouTube description links then show how many visitors came from each episode.

## Present mode (one section per screen)

Click **▶ Present** (bottom right), **▶ Present this page** (under the title), or the **⛶** button next to any section heading. That section opens full screen with nothing else on screen.

| Key | Action |
| :-- | :-- |
| → PageDown J | Next section |
| ← PageUp K | Previous section |
| Home / End | First / last section |
| L | Pointer ring on or off |
| + − 0 | Zoom in, zoom out, reset |
| Esc | Back to the page, at the same section |

Moving the mouse to the bottom of the screen shows a bar with ‹ › and ✕ buttons. Sliders and quizzes keep working while presenting.

## Studio mode keys

| Key | Action |
| :-- | :-- |
| Shift+S | Enter or leave studio mode |
| → ↓ J PageDown | Next scene |
| ← ↑ K PageUp | Previous scene |
| Home / End | First / last scene |
| F | Spotlight on or off |
| L | Pointer ring on or off |
| + − 0 | Zoom in, zoom out, reset |
| H | Hide or show the scene counter |
| Esc | Leave studio mode |

Add `?studio` to any page URL to open it straight in studio mode.
