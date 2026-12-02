---
title: "{{TITLE}}"
description: "{{DESCRIPTION}}"
episode: {{N}}
date: {{DATE}}
youtube_id: ""   # paste the video ID after publishing, e.g. dQw4w9WgXcQ
---

<!--
  One "## heading" = one scene. In studio mode (Shift+S) the arrow keys jump
  between scenes, so follow your video script: hook, idea, interactive, rule,
  what it means, quick check, next episode. Aim for 6 to 8 scenes for a
  7 to 8 minute video.
-->

<div class="ox-ep-hero" markdown>
<span class="ox-ep-badge">EP {{NN}} · {{TOPIC}}</span>

# {{TITLE_START}} <span class="gold">{{TITLE_END}}</span>

<p class="ox-lead">One or two sentences: the question this video answers.</p>

<ul class="ox-ep-meta">
  <li>⏱ 8 min video</li>
  <li>🧮 1 calculator</li>
  <li>❓ 2 quick checks</li>
</ul>
</div>

## 1. The scenario

A concrete Sri Lankan example with real-looking numbers.

- Point one
- Point two

## 2. The idea

Explain the concept in plain words. A table or a callout works well here.

!!! note "Simple picture"
    An everyday comparison that makes the idea stick.

## 3. Play with the numbers

<!--
  Use an existing widget and set its starting numbers with data-* attributes:
    fd-real-return   amount rate wht inflation
    inflation        amount inflation years
    compounding      monthly rate early late retire
    emergency-fund   housing food bills transport other months saved save
    monthly-investing monthly years stepup a b c
  Or add a new one in docs/javascripts/widgets.js (see README).
-->
<div class="ox-widget" data-widget="inflation" data-id="ep{{NN}}"></div>

!!! tip "Try these on screen"
    - Change X to Y and watch Z.
    - Set A to B.

## 4. The rule to remember

<div class="ox-formula">
The one-line rule
<small>A short explanation of the rule.</small>
</div>

## 5. What this means for you

- **Action one.** Why.
- **Action two.** Why.

## 6. Quick check

<div class="ox-quiz" data-answer="2">
  <p class="ox-quiz__q">Question?</p>
  <ol>
    <li>Wrong answer</li>
    <li>Right answer</li>
    <li>Wrong answer</li>
  </ol>
  <p class="ox-quiz__why">Why the right answer is right.</p>
</div>

## Next episode

[All episodes :octicons-arrow-right-24:](index.md){ .md-button .md-button--primary }

<small>Numbers are examples for learning. Not financial advice. See the [Disclaimer](../disclaimer.md).</small>
