# Oxelan YouTube study pages

Interactive study pages for Oxelan YouTube videos. Each video has one page with calculators, charts, and quick checks. The same page is used on screen while recording and shared with viewers in the video description.

Live site (after the first deploy): https://kusal-tharindu.github.io/oxelan-youtube/

Built with [MkDocs Material](https://squidfunk.github.io/mkdocs-material/) and plain JavaScript, published with GitHub Pages.

- **[PLAYBOOK.md](PLAYBOOK.md)**: daily workflow, episode tracker, and recording tips.
- **[IDEA.md](IDEA.md)**: the original plan.

## Run locally

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
mkdocs serve
```

Open http://127.0.0.1:8000. Click **▶ Present** for one section per screen, or press **Shift+S** for studio mode (see PLAYBOOK.md).

## Add an episode

```bash
python3 scripts/new_episode.py 6 "Credit Cards: The Real Cost" --topic "Debt"
```

This creates the page from `templates/episode.md` and adds it to the menu, the episode list, and the tracker in `PLAYBOOK.md`.

## Project layout

| Path | What it is |
| :-- | :-- |
| `docs/episodes/` | One Markdown page per episode |
| `docs/javascripts/widgets.js` | Calculators and the quick-check quiz |
| `docs/javascripts/studio.js` | Present mode and Studio mode for recording |
| `docs/stylesheets/episode.css` | Styles for episodes, widgets, and studio mode |
| `docs/stylesheets/extra.css` | Site theme (shared with ETF Guide LK) |
| `overrides/main.html` | Adds the YouTube player (under the title) when `youtube_id` is set |
| `templates/episode.md` | Starting point for new episodes |
| `scripts/new_episode.py` | Creates and registers a new episode |

## Using widgets in a page

```html
<div class="ox-widget" data-widget="fd-real-return" data-id="fd"
     data-amount="1000000" data-rate="10" data-wht="10" data-inflation="8"></div>
```

- `data-widget` picks the calculator.
- Other `data-*` attributes set the starting values, so they match the script.
- `data-id` is a short name used in the URL. Slider changes are saved in the address (for example `?fd.rate=12`), so a scenario can be bookmarked or shared.

| Widget | Starting values |
| :-- | :-- |
| `fd-real-return` | `amount rate wht inflation` |
| `inflation` | `amount inflation years` |
| `compounding` | `monthly rate early late retire` |
| `emergency-fund` | `housing food bills transport other months saved save` |
| `monthly-investing` | `monthly years stepup a b c` |

Quick check:

```html
<div class="ox-quiz" data-answer="2">
  <p class="ox-quiz__q">Question?</p>
  <ol><li>Option A</li><li>Option B (right)</li><li>Option C</li></ol>
  <p class="ox-quiz__why">Shown after the right answer is picked.</p>
</div>
```

### Adding a new calculator

In `docs/javascripts/widgets.js`, add an entry to `WIDGETS`:

```js
WIDGETS["my-widget"] = {
  title: "Shown in the widget header",
  controls: [
    { key: "amount", label: "Amount", unit: "rs", min: 0, max: 1000000, step: 1000, value: 100000 },
    { key: "rate", label: "Rate", unit: "%", min: 0, max: 20, step: 0.5, value: 8,
      chips: [{ label: "Low", value: 4 }, { label: "High", value: 12 }] },
  ],
  setup(out) {
    const s = stat("Result", { big: true }), v = verdict();
    out.append(el("div", { class: "ox-stats" }, s.node), v.node);
    return ({ amount, rate }) => {          // runs on every change
      s.set(amount * rate / 100, rs, "good");
      v.set("good", "Headline.", "One sentence of explanation.");
    };
  },
};
```

Building blocks available inside the file: `stat`, `verdict`, `bars`, `lineChart`, `simulate`, and the formatters `rs`, `signedRs`, `pct`, `compact`.

## First-time GitHub setup

1. Create the `oxelan-youtube` repository on GitHub and push this folder to `main`.
2. In the repo, go to **Settings → Pages** and set **Source** to **GitHub Actions**.

## Disclaimer

For educational purposes only. Not financial, investment, tax, or legal advice. Company, fund, and index names are trademarks of their respective owners and are used for identification only.

## License

© 2026 Kusal Tharindu (Oxelan). All rights reserved. See [LICENSE](LICENSE).
