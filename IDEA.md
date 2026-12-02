This idea plays directly to your competitive advantage. Most finance YouTubers struggle with clunky PowerPoint slides or expensive editing software. Using your DevOps background to turn every video into an automated, interactive, static web page solves three problems at once: **workflow speed**, **long-term content reuse**, and **audience retention**.

---

### Why This Strategy Works

* **Zero Content Loss & Compounding Asset:** A PowerPoint file sits forgotten in a local folder after recording. A static page hosted on GitHub Pages (or Cloudflare Pages at zero cost) becomes an indexable web post. Every video you record automatically builds an archive and a reference library for your audience.
* **Interactive Explanations Beat Static Slides:** Finance concepts click when viewers see numbers change in real time. Instead of showing a static bullet point about inflation, a web page can contain a live slider: *"Slide the inflation rate to 10% and watch your real return drop from +1% to -1%."* That is significantly more engaging to screen-record than standard slides.
* **Streamlined Automation in Your IDE:** Because you work with Markdown and code daily in your IDE, converting a script into an MDX or Markdown file with predefined frontmatter takes 30 seconds. Your CI/CD pipeline (a basic GitHub Action) builds and deploys it automatically on `git push`.
* **High Viewer Utility (Description Link):** Under your YouTube video, you don't just say *"Thanks for watching."* You drop a link: *"Use the interactive calculator and read the full breakdown here: [link]."* That drives traffic to your site, builds credibility, and keeps viewers connected to your ecosystem.

---

### The Recommended Setup

Avoid building a complex custom frontend from scratch every time. Use a modern, ultra-clean documentation or content engine that renders Markdown into polished visual presentations out of the box:

```
[Sinhala Script & Core Math]
             │
             ▼
[Markdown / MDX Post in IDE]
             │  (git push)
             ▼
[GitHub Repo + GitHub Action]
             │
             ▼
[GitHub Pages / Cloudflare Pages] ───► Clean URL on Screen & in Description

```

#### Best Tools for This Workflow

1. **Astro (Starlight template) or VitePress / Docusaurus:**
* Generates clean, fast, documentation-style web pages from plain Markdown.
* Supports standard HTML/CSS callouts, warning boxes, and comparison tables.
* Allows embedding small interactive React or vanilla JavaScript components (like an FD return slider) directly inside the Markdown text.


2. **Slidev (Presentation-as-Code):**
* If you prefer a pure presentation feel (with keyboard arrow navigation, smooth slide transitions, and syntax highlighting) rather than a scrolling blog post, **Slidev** converts a single Markdown file (`slides.md`) into a web-based slide deck.
* It builds directly to static HTML and deploys to GitHub Pages in one command.



---

### How to Execute This for Video 1

Here is an example of what your Markdown file for the Fixed Deposit video looks like inside your workspace. Your IDE generates this directly from your script outline:

```markdown
---
title: "FD Reality Check: Nominal vs Real Return"
episode: 1
date: 2026-12-03
---

# Is Your FD Actually Making You Money?

## 1. The Scenario
* Starting Capital: **Rs. 1,000,000**
* Stated Bank Rate: **10.0%**
* Apparent Return: **+Rs. 100,000** (Nominal Gain)

---

## 2. The Deductions

| Factor | Rate | Impact on Rs. 1,000,000 |
| :--- | :--- | :--- |
| **Gross Interest** | 10% | +Rs. 100,000 |
| **Withholding Tax (WHT)** | 10% of Interest | -Rs. 10,000 |
| **Net Bank Payout** | **9.0%** | **+Rs. 90,000** |
| **Inflation Drag** | 8.0% | -Rs. 80,000 (Purchasing Power) |
| **Real Economic Gain** | **+1.0%** | **+Rs. 10,000** |

---

## 3. The Core Formula
$$ \text{Real Return} = \text{Nominal Rate} - \text{Tax} - \text{Inflation} $$

> **Key Rule:** If inflation is higher than your net bank payout, your purchasing power declines even as the nominal rupee balance rises.

```

---

### Screen-Recording Delivery Tips

* **Use Browser Presentation Mode (F11):** Hide the browser bookmarks bar and address bar to give the viewer a clean, app-like visual.
* **Zoom to 125%–150%:** Default web text looks tiny on mobile screens. Increase your browser zoom so phone viewers can read numbers effortlessly.
* **Scroll Intentionally:** Treat each section heading or callout box as a "slide." Scroll down smoothly only when you finish speaking about that specific point.