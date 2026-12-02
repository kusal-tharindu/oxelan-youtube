/* ==========================================================
   Oxelan interactive widgets (no dependencies)

   Use in any Markdown page:
     <div class="ox-widget" data-widget="fd-real-return" data-rate="10"></div>

   - data-widget  which calculator to show (see WIDGETS below)
   - data-<key>   default value for a control, so each episode can start
                  with the numbers used in its script
   - data-id      optional short name used in the page URL

   Every change is written to the URL (e.g. ?fd.rate=12), so a scenario
   can be bookmarked before recording or shared with viewers.
   ========================================================== */
(function () {
  "use strict";

  /* ---------- formatting ---------- */
  const nf0 = new Intl.NumberFormat("en-LK", { maximumFractionDigits: 0 });
  const MINUS = "\u2212";
  const rs = (n) => (Math.round(n) < 0 ? MINUS : "") + "Rs. " + nf0.format(Math.abs(Math.round(n)));
  const signedRs = (n) => (Math.round(n) > 0 ? "+" : "") + rs(n);
  const pct = (n, d = 1) => (n < 0 ? MINUS : "") + Math.abs(n).toFixed(d) + "%";
  const signedPct = (n, d = 1) => (n > 0 ? "+" : "") + pct(n, d);
  const trim = (s) => s.replace(/\.0$/, "");
  function compact(n) {
    const a = Math.abs(n), s = n < 0 ? MINUS : "";
    if (a >= 1e9) return s + trim((a / 1e9).toFixed(a >= 1e10 ? 0 : 1)) + "B";
    if (a >= 1e6) return s + trim((a / 1e6).toFixed(a >= 1e7 ? 0 : 1)) + "M";
    if (a >= 1e3) return s + trim((a / 1e3).toFixed(a >= 1e4 ? 0 : 1)) + "K";
    return s + Math.round(a);
  }
  function duration(months) {
    if (!isFinite(months)) return "Never at this rate";
    if (months <= 0) return "Done";
    const y = Math.floor(months / 12), m = Math.ceil(months % 12);
    if (y === 0) return m + (m === 1 ? " month" : " months");
    return y + (y === 1 ? " year" : " years") + (m ? " " + m + " mo" : "");
  }

  /* ---------- DOM helpers ---------- */
  function el(tag, props, ...kids) {
    const n = document.createElement(tag);
    if (props) {
      for (const [k, v] of Object.entries(props)) {
        if (v === false || v == null) continue;
        if (k === "class") n.className = v;
        else if (k === "text") n.textContent = v;
        else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
        else n.setAttribute(k, v === true ? "" : v);
      }
    }
    for (const k of kids.flat()) if (k != null) n.append(k);
    return n;
  }
  const SVG = "http://www.w3.org/2000/svg";
  function svg(tag, attrs) {
    const n = document.createElementNS(SVG, tag);
    for (const [k, v] of Object.entries(attrs || {})) n.setAttribute(k, v);
    return n;
  }
  const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- URL state ---------- */
  function urlValue(id, key) {
    const q = new URLSearchParams(location.search).get(id + "." + key);
    return q !== null && q !== "" && !isNaN(+q) ? +q : undefined;
  }
  function syncUrl(id, values, defaults) {
    const p = new URLSearchParams(location.search);
    for (const [k, v] of Object.entries(values)) {
      if (v === defaults[k]) p.delete(id + "." + k);
      else p.set(id + "." + k, v);
    }
    const qs = p.toString();
    history.replaceState(history.state, "", location.pathname + (qs ? "?" + qs : "") + location.hash);
  }

  /* ---------- building blocks ---------- */

  // Slider + number box, kept in sync. The number box accepts values above
  // the slider's max, for viewers who want to try bigger amounts.
  function control(spec, value, onChange) {
    const { key, label, min, max, step } = spec;
    const unit = spec.unit || "";
    const range = el("input", { type: "range", min, max, step, value: Math.min(max, Math.max(min, value)), "aria-label": label });
    const num = el("input", { type: "number", min, step, value, class: "ox-num", "aria-label": label, inputmode: "decimal" });
    const fill = () => range.style.setProperty("--p", ((+range.value - min) / (max - min)) * 100 + "%");
    const box = el("span", { class: "ox-ctl__box" },
      unit === "rs" ? el("span", { class: "ox-ctl__unit", text: "Rs." }) : null,
      num,
      unit && unit !== "rs" ? el("span", { class: "ox-ctl__unit", text: unit }) : null);
    const node = el("div", { class: "ox-ctl", "data-key": key },
      el("div", { class: "ox-ctl__top" }, el("label", { class: "ox-ctl__label", text: label }), box),
      range);
    if (spec.hint) node.append(el("div", { class: "ox-ctl__hint", text: spec.hint }));
    if (spec.chips) {
      const chips = el("div", { class: "ox-chips" });
      for (const c of spec.chips) {
        chips.append(el("button", {
          type: "button", class: "ox-chip", text: c.label,
          onclick: () => { set(c.value); onChange(); },
        }));
      }
      node.append(chips);
    }
    function set(v) { num.value = v; range.value = Math.min(max, Math.max(min, v)); fill(); }
    function get() {
      const x = parseFloat(num.value);
      return isNaN(x) ? +range.value : Math.max(min, x);
    }
    range.addEventListener("input", () => { num.value = range.value; fill(); onChange(); });
    num.addEventListener("input", () => {
      const x = parseFloat(num.value);
      if (isNaN(x)) return;
      range.value = Math.min(max, Math.max(min, x));
      fill(); onChange();
    });
    fill();
    return { node, get, set };
  }

  // Big number card. Values count up/down smoothly, which reads well on video.
  function stat(label, opts = {}) {
    const v = el("div", { class: "ox-stat__v", text: "–" });
    const s = el("div", { class: "ox-stat__s" });
    const node = el("div", { class: "ox-stat" + (opts.big ? " ox-stat--big" : "") },
      el("div", { class: "ox-stat__l", text: label }), v, s);
    let cur = null, raf = 0;
    return {
      node,
      label(t) { node.firstChild.textContent = t; },
      set(n, fmt, tone, sub) {
        node.dataset.tone = tone || "";
        s.textContent = sub || "";
        cancelAnimationFrame(raf);
        if (cur === null || reducedMotion() || !isFinite(n) || !isFinite(cur)) {
          cur = n; v.textContent = fmt(n); return;
        }
        const from = cur, t0 = performance.now(), dur = 380;
        cur = n;
        const tick = (t) => {
          const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
          v.textContent = fmt(from + (n - from) * e);
          if (k < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      },
      text(t, tone) { cancelAnimationFrame(raf); cur = null; node.dataset.tone = tone || ""; v.textContent = t; s.textContent = ""; },
    };
  }

  function verdict() {
    const node = el("div", { class: "ox-verdict", role: "status", "aria-live": "polite" });
    return {
      node,
      set(tone, title, body) {
        node.dataset.tone = tone;
        node.replaceChildren(el("strong", { text: title }), body ? el("span", { text: " " + body }) : null);
      },
    };
  }

  // Horizontal bars; negative values are drawn in red.
  function bars() {
    const node = el("div", { class: "ox-bars" });
    return {
      node,
      update(rows) {
        const maxAbs = Math.max(1, ...rows.map((r) => Math.abs(r.value)));
        node.replaceChildren(...rows.map((r) => el("div", { class: "ox-bar" + (r.total ? " ox-bar--total" : "") },
          el("span", { class: "ox-bar__l", text: r.label }),
          el("span", { class: "ox-bar__track" },
            el("span", {
              class: "ox-bar__fill", "data-tone": r.tone || (r.value < 0 ? "bad" : "good"),
              style: "width:" + ((Math.abs(r.value) / maxAbs) * 100).toFixed(2) + "%",
            })),
          el("span", { class: "ox-bar__v", text: r.fmt ? r.fmt(r.value) : signedRs(r.value) }))));
      },
    };
  }

  function niceStep(raw) {
    const e = Math.pow(10, Math.floor(Math.log10(raw)));
    const f = raw / e;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * e;
  }

  // Responsive SVG line chart with a hover/touch read-out.
  function lineChart(opts) {
    const W = 640, H = 290, P = { l: 54, r: 18, t: 14, b: 36 };
    const xFmt = opts.xFmt || String, yFmt = opts.yFmt || compact, tipFmt = opts.tipFmt || rs;
    const root = svg("svg", { viewBox: `0 0 ${W} ${H}`, class: "ox-chart__svg", role: "img", "aria-label": opts.label || "Chart" });
    const tip = el("div", { class: "ox-chart__tip", hidden: true });
    const legend = el("div", { class: "ox-chart__legend" });
    const node = el("div", { class: "ox-chart" }, legend, el("div", { class: "ox-chart__plot" }, root, tip));
    let state = null;

    function update(series) {
      const xs = series[0].points.map((p) => p[0]);
      const xmin = xs[0], xmax = xs[xs.length - 1] === xmin ? xmin + 1 : xs[xs.length - 1];
      const ymaxRaw = Math.max(1, ...series.flatMap((s) => s.points.map((p) => p[1])));
      const step = niceStep(ymaxRaw / 4), ymax = Math.ceil(ymaxRaw / step) * step;
      const X = (x) => P.l + ((x - xmin) / (xmax - xmin)) * (W - P.l - P.r);
      const Y = (y) => H - P.b - (y / ymax) * (H - P.t - P.b);
      root.replaceChildren();

      const grid = svg("g", { class: "ox-chart__grid" });
      for (let y = 0; y <= ymax + step / 2; y += step) {
        grid.append(svg("line", { x1: P.l, x2: W - P.r, y1: Y(y), y2: Y(y) }));
        const t = svg("text", { x: P.l - 8, y: Y(y) + 4, "text-anchor": "end" });
        t.textContent = yFmt(y);
        grid.append(t);
      }
      const xStep = Math.max(1, Math.ceil((xmax - xmin) / 8));
      for (let x = xmin; x <= xmax; x += xStep) {
        const t = svg("text", { x: X(x), y: H - P.b + 20, "text-anchor": "middle" });
        t.textContent = xFmt(x);
        grid.append(t);
      }
      if (opts.xLabel) {
        const t = svg("text", { x: W - P.r, y: H - 4, "text-anchor": "end", class: "ox-chart__axis" });
        t.textContent = opts.xLabel;
        grid.append(t);
      }
      root.append(grid);

      series.forEach((s, i) => {
        const d = s.points.map((p, j) => (j ? "L" : "M") + X(p[0]).toFixed(1) + " " + Y(p[1]).toFixed(1)).join(" ");
        if (s.area) {
          const a = d + ` L${X(s.points[s.points.length - 1][0]).toFixed(1)} ${Y(0)} L${X(s.points[0][0]).toFixed(1)} ${Y(0)} Z`;
          root.append(svg("path", { d: a, class: `ox-area s${s.color ?? i}` }));
        }
        root.append(svg("path", { d, class: `ox-line s${s.color ?? i}` + (s.dashed ? " ox-line--dashed" : "") }));
        const last = s.points[s.points.length - 1];
        root.append(svg("circle", { cx: X(last[0]), cy: Y(last[1]), r: 4, class: `ox-dot s${s.color ?? i}` }));
      });

      const cursor = svg("line", { class: "ox-chart__cursor", y1: P.t, y2: H - P.b, x1: -10, x2: -10 });
      const hit = svg("rect", { x: P.l, y: P.t, width: W - P.l - P.r, height: H - P.t - P.b, fill: "transparent" });
      root.append(cursor, hit);

      legend.replaceChildren(...series.map((s, i) => el("span", { class: "ox-legend" },
        el("i", { class: `s${s.color ?? i}` + (s.dashed ? " dashed" : "") }), s.name)));
      state = { series, xs, X, Y, cursor, hit };
      hit.addEventListener("pointermove", move);
      hit.addEventListener("pointerdown", move);
      hit.addEventListener("pointerleave", () => { tip.hidden = true; cursor.setAttribute("x1", -10); cursor.setAttribute("x2", -10); });
    }

    function move(ev) {
      const { series, xs, X, cursor } = state;
      const box = root.getBoundingClientRect();
      const px = ((ev.clientX - box.left) / box.width) * W;
      let best = 0;
      xs.forEach((x, j) => { if (Math.abs(X(x) - px) < Math.abs(X(xs[best]) - px)) best = j; });
      const cx = X(xs[best]);
      cursor.setAttribute("x1", cx); cursor.setAttribute("x2", cx);
      tip.replaceChildren(el("div", { class: "ox-chart__tip-h", text: xFmt(xs[best], true) }),
        ...series.map((s, i) => el("div", null, el("i", { class: `s${s.color ?? i}` }), s.name + ": ", el("b", { text: tipFmt(s.points[best][1]) }))));
      tip.hidden = false;
      const left = (cx / W) * box.width;
      tip.style.left = Math.min(Math.max(left, 90), box.width - 90) + "px";
    }

    return { node, update };
  }

  // Month-by-month savings simulation. Contributions go in at month end;
  // `stepUp` raises the monthly amount once a year by that percentage.
  function simulate(monthly, annualRate, months, stepUp = 0) {
    const r = annualRate / 100 / 12;
    let bal = 0, paid = 0, c = monthly;
    const yearly = [{ bal: 0, paid: 0 }];
    for (let m = 1; m <= months; m++) {
      bal = bal * (1 + r) + c;
      paid += c;
      if (m % 12 === 0) { yearly.push({ bal, paid }); c *= 1 + stepUp / 100; }
    }
    return { bal, paid, yearly };
  }

  /* ==========================================================
     Widgets
     ========================================================== */
  const WIDGETS = {};

  /* EP01: FD nominal vs real return */
  WIDGETS["fd-real-return"] = {
    title: "FD reality calculator",
    controls: [
      { key: "amount", label: "Deposit amount", unit: "rs", min: 100000, max: 10000000, step: 50000, value: 1000000 },
      { key: "rate", label: "FD interest rate (per year)", unit: "%", min: 0, max: 25, step: 0.25, value: 10 },
      { key: "wht", label: "Withholding tax on interest", unit: "%", min: 0, max: 20, step: 0.5, value: 10,
        hint: "Tax the bank deducts from your interest before paying it." },
      { key: "inflation", label: "Inflation (per year)", unit: "%", min: 0, max: 30, step: 0.25, value: 8,
        chips: [{ label: "2%", value: 2 }, { label: "5%", value: 5 }, { label: "8%", value: 8 }, { label: "15%", value: 15 }] },
    ],
    setup(out) {
      const sNet = stat("Bank pays you (after tax)"), sDrag = stat("Lost to rising prices"),
        sReal = stat("Real gain in buying power", { big: true }), sNeed = stat("FD rate needed to break even");
      const b = bars(), v = verdict();
      out.append(el("div", { class: "ox-stats" }, sNet.node, sDrag.node, sReal.node, sNeed.node), b.node, v.node);
      return ({ amount, rate, wht, inflation }) => {
        const gross = amount * rate / 100, tax = gross * wht / 100, net = gross - tax;
        const netRate = rate * (1 - wht / 100), drag = amount * inflation / 100, real = net - drag;
        const exact = ((1 + netRate / 100) / (1 + inflation / 100) - 1) * 100;
        const breakEven = wht >= 100 ? Infinity : inflation / (1 - wht / 100);
        const tone = Math.abs(real) < amount * 0.0005 ? "warn" : real > 0 ? "good" : "bad";
        sNet.set(net, signedRs, "good", pct(netRate, 2) + " net rate");
        sDrag.set(-drag, signedRs, drag > 0 ? "bad" : "", pct(inflation, 2) + " inflation");
        sReal.set(real, signedRs, tone, "≈ " + signedPct(netRate - inflation, 2) + " · exact " + signedPct(exact, 2));
        sNeed.set(breakEven, (x) => pct(x, 2), rate >= breakEven ? "good" : "bad", "before tax, just to stand still");
        b.update([
          { label: "Gross interest", value: gross },
          { label: "Withholding tax", value: -tax },
          { label: "Net bank payout", value: net, tone: "gold", total: true },
          { label: "Inflation drag", value: -drag },
          { label: "Real gain", value: real, tone: real >= 0 ? "good" : "bad", total: true },
        ]);
        if (tone === "good") v.set("good", "Your money is growing faster than prices.", `After tax and inflation you are about ${rs(real)} richer in real terms.`);
        else if (tone === "bad") v.set("bad", "The balance goes up, but you are getting poorer.", `The bank adds ${rs(net)}, yet the money buys ${rs(-real)} less than a year ago.`);
        else v.set("warn", "You are just standing still.", "The interest only covers rising prices.");
      };
    },
  };

  /* EP02: inflation and purchasing power */
  WIDGETS["inflation"] = {
    title: "Purchasing power over time",
    controls: [
      { key: "amount", label: "Money you have today", unit: "rs", min: 1000, max: 5000000, step: 1000, value: 100000 },
      { key: "inflation", label: "Average inflation (per year)", unit: "%", min: 0, max: 60, step: 0.5, value: 6,
        chips: [{ label: "Low · 2%", value: 2 }, { label: "Moderate · 6%", value: 6 }, { label: "High · 12%", value: 12 }, { label: "Crisis · 50%", value: 50 }] },
      { key: "years", label: "Years from now", unit: "yrs", min: 1, max: 40, step: 1, value: 10 },
    ],
    setup(out) {
      const sCost = stat("The same things will cost"), sWorth = stat("Your money will feel like", { big: true }),
        sLost = stat("Buying power lost"), sDouble = stat("Prices double every");
      const chart = lineChart({ xFmt: (x, long) => (long ? "Year " + x : String(x)), xLabel: "years from now", label: "Cost of living vs value of your money" });
      const v = verdict();
      out.append(el("div", { class: "ox-stats" }, sCost.node, sWorth.node, sLost.node, sDouble.node), chart.node, v.node);
      return ({ amount, inflation, years }) => {
        const f = Math.pow(1 + inflation / 100, years);
        const cost = amount * f, worth = amount / f, lost = (1 - 1 / f) * 100;
        const dbl = inflation > 0 ? Math.log(2) / Math.log(1 + inflation / 100) : Infinity;
        sCost.set(cost, rs, "bad", `for what ${rs(amount)} buys today`);
        sWorth.set(worth, rs, "bad", `if it sits in a drawer for ${years} ${years === 1 ? "year" : "years"}`);
        sLost.set(lost, (x) => pct(x, 0), lost > 50 ? "bad" : "warn");
        if (isFinite(dbl)) sDouble.set(dbl, (x) => x.toFixed(1) + " yrs", "", "rule of 72 ≈ " + (72 / inflation).toFixed(1) + " yrs");
        else sDouble.text("Never", "good");
        const pts = [...Array(Math.round(years) + 1).keys()];
        chart.update([
          { name: "Cost of the same basket", color: 3, points: pts.map((y) => [y, amount * Math.pow(1 + inflation / 100, y)]) },
          { name: `Value of ${rs(amount)} in cash`, color: 0, area: true, points: pts.map((y) => [y, amount / Math.pow(1 + inflation / 100, y)]) },
        ]);
        v.set(lost > 50 ? "bad" : "warn", `Cash quietly loses ${pct(lost, 0)} of its value.`,
          `To keep the same buying power in ${years} ${years === 1 ? "year" : "years"}, ${rs(amount)} needs to grow to ${rs(cost)}.`);
      };
    },
  };

  /* EP03: compounding, start early vs late */
  WIDGETS["compounding"] = {
    title: "Amal vs Nimal: who ends up richer?",
    controls: [
      { key: "monthly", label: "Each invests every month", unit: "rs", min: 1000, max: 200000, step: 1000, value: 10000 },
      { key: "rate", label: "Yearly return (assumed)", unit: "%", min: 0, max: 20, step: 0.5, value: 10 },
      { key: "early", label: "Amal starts at age", unit: "yrs", min: 18, max: 55, step: 1, value: 25 },
      { key: "late", label: "Nimal starts at age", unit: "yrs", min: 18, max: 59, step: 1, value: 35 },
      { key: "retire", label: "Both stop at age", unit: "yrs", min: 40, max: 70, step: 1, value: 60 },
    ],
    setup(out) {
      const sA = stat("Amal at the end", { big: true }), sB = stat("Nimal at the end", { big: true }),
        sGap = stat("Difference"), s72 = stat("Money doubles about every");
      const chart = lineChart({ xFmt: (x, long) => (long ? "Age " + x : String(x)), xLabel: "age", label: "Investment value by age" });
      const v = verdict();
      out.append(el("div", { class: "ox-stats" }, sA.node, sB.node, sGap.node, s72.node), chart.node, v.node);
      return ({ monthly, rate, early, late, retire }) => {
        const A = simulate(monthly, rate, Math.max(0, retire - early) * 12);
        const B = simulate(monthly, rate, Math.max(0, retire - late) * 12);
        sA.label(`Amal (starts at ${early})`); sB.label(`Nimal (starts at ${late})`);
        sA.set(A.bal, rs, "good", `put in ${rs(A.paid)}`);
        sB.set(B.bal, rs, "", `put in ${rs(B.paid)}`);
        const gap = A.bal - B.bal;
        sGap.set(gap, signedRs, gap > 0 ? "good" : gap < 0 ? "bad" : "", "Amal vs Nimal");
        if (rate > 0) s72.set(72 / rate, (x) => x.toFixed(1) + " yrs", "", `rule of 72 at ${pct(rate, 1)}`);
        else s72.text("Never", "bad");
        const from = Math.min(early, late, retire), ages = [];
        for (let a = from; a <= retire; a++) ages.push(a);
        const at = (sim, start, a) => (a < start ? 0 : (sim.yearly[a - start] || sim.yearly[sim.yearly.length - 1]).bal);
        if (ages.length < 2) ages.push(from + 1);
        chart.update([
          { name: `Amal (from ${early})`, color: 0, area: true, points: ages.map((a) => [a, at(A, early, a)]) },
          { name: `Nimal (from ${late})`, color: 1, points: ages.map((a) => [a, at(B, late, a)]) },
        ]);
        const extraPaid = A.paid - B.paid;
        if (early < late && retire > early) {
          v.set("good", `Starting ${late - early} years earlier is worth ${rs(gap)} more.`,
            `Amal only put in ${rs(extraPaid)} more than Nimal. The rest is compounding.`);
        } else {
          v.set("warn", "Set Amal's start age below Nimal's to compare.", "");
        }
      };
    },
  };

  /* EP04: emergency fund */
  WIDGETS["emergency-fund"] = {
    title: "Emergency fund planner",
    controls: [
      { key: "housing", label: "Rent / housing loan", unit: "rs", min: 0, max: 300000, step: 1000, value: 35000 },
      { key: "food", label: "Food & groceries", unit: "rs", min: 0, max: 200000, step: 1000, value: 40000 },
      { key: "bills", label: "Electricity, water, phone", unit: "rs", min: 0, max: 100000, step: 500, value: 15000 },
      { key: "transport", label: "Transport & fuel", unit: "rs", min: 0, max: 150000, step: 1000, value: 15000 },
      { key: "other", label: "Other must-pays (loans, school, insurance)", unit: "rs", min: 0, max: 300000, step: 1000, value: 20000 },
      { key: "months", label: "Months of cover", unit: "mo", min: 1, max: 12, step: 1, value: 6,
        chips: [{ label: "3 · stable job", value: 3 }, { label: "6 · typical", value: 6 }, { label: "12 · self-employed", value: 12 }] },
      { key: "saved", label: "Already saved for emergencies", unit: "rs", min: 0, max: 3000000, step: 5000, value: 100000 },
      { key: "save", label: "I can set aside every month", unit: "rs", min: 0, max: 200000, step: 1000, value: 20000 },
    ],
    setup(out) {
      const sMonth = stat("Essential costs per month"), sTarget = stat("Your target fund", { big: true }),
        sGap = stat("Still to save"), sTime = stat("Time to reach the target");
      const mix = el("div", { class: "ox-mix" });
      const progress = el("div", { class: "ox-progress" }, el("span", { class: "ox-progress__fill" }), el("span", { class: "ox-progress__label" }));
      const v = verdict();
      out.append(el("div", { class: "ox-stats" }, sMonth.node, sTarget.node, sGap.node, sTime.node),
        el("p", { class: "ox-sub", text: "Where the monthly essentials go" }), mix,
        el("p", { class: "ox-sub", text: "Progress to target" }), progress, v.node);
      const parts = [["housing", "Housing"], ["food", "Food"], ["bills", "Bills"], ["transport", "Transport"], ["other", "Other"]];
      return (x) => {
        const monthly = parts.reduce((t, [k]) => t + x[k], 0);
        const target = monthly * x.months, gap = Math.max(0, target - x.saved);
        const months = gap === 0 ? 0 : x.save > 0 ? gap / x.save : Infinity;
        const done = target > 0 ? Math.min(100, (x.saved / target) * 100) : 100;
        sMonth.set(monthly, rs, "");
        sTarget.set(target, rs, "gold", `${x.months} × ${rs(monthly)}`);
        sGap.set(gap, rs, gap === 0 ? "good" : "warn");
        sTime.text(duration(months), months === 0 ? "good" : isFinite(months) ? "" : "bad");
        mix.replaceChildren(...parts.filter(([k]) => x[k] > 0).map(([k, name], i) => el("span", {
          class: "ox-mix__seg s" + i, style: `flex-grow:${x[k]}`, title: `${name}: ${rs(x[k])}`,
        }, el("span", { text: name + " " + Math.round((x[k] / Math.max(1, monthly)) * 100) + "%" }))));
        progress.firstChild.style.width = done.toFixed(1) + "%";
        progress.lastChild.textContent = Math.round(done) + "% there";
        if (gap === 0) v.set("good", "You are fully covered.", "Keep this money safe and easy to reach, and top it up when your costs rise.");
        else if (!isFinite(months)) v.set("bad", "Start with any amount you can.", `You need ${rs(gap)} more. Even Rs. 5,000 a month gets you there in ${duration(gap / 5000)}.`);
        else v.set("warn", `Saving ${rs(x.save)} a month, you are covered in ${duration(months)}.`, `That protects ${x.months} months of essentials if your income stops.`);
      };
    },
  };

  /* EP05: monthly investing at different returns */
  WIDGETS["monthly-investing"] = {
    title: "What a monthly habit becomes",
    controls: [
      { key: "monthly", label: "Invest every month", unit: "rs", min: 1000, max: 200000, step: 1000, value: 10000 },
      { key: "years", label: "For how many years", unit: "yrs", min: 1, max: 40, step: 1, value: 15 },
      { key: "stepup", label: "Raise the monthly amount each year by", unit: "%", min: 0, max: 20, step: 1, value: 0,
        hint: "For example, raise it by 10% every time you get a salary increase." },
      { key: "a", label: "Return A: savings account", unit: "%", min: 0, max: 20, step: 0.25, value: 4 },
      { key: "b", label: "Return B: fixed deposit (after tax)", unit: "%", min: 0, max: 20, step: 0.25, value: 8 },
      { key: "c", label: "Return C: equity index fund (assumed, not guaranteed)", unit: "%", min: 0, max: 25, step: 0.25, value: 12 },
    ],
    setup(out) {
      const sPaid = stat("You put in"), sA = stat("At return A"), sB = stat("At return B"), sC = stat("At return C", { big: true });
      const chart = lineChart({ xFmt: (x, long) => (long ? "Year " + x : String(x)), xLabel: "years", label: "Portfolio value by year" });
      const v = verdict();
      out.append(el("div", { class: "ox-stats" }, sPaid.node, sA.node, sB.node, sC.node), chart.node, v.node);
      return ({ monthly, years, stepup, a, b, c }) => {
        const n = Math.round(years) * 12;
        const [A, B, C] = [a, b, c].map((r) => simulate(monthly, r, n, stepup));
        const growth = (s) => `${pct(s === A ? a : s === B ? b : c, 2)} · growth ${rs(s.bal - s.paid)}`;
        sPaid.set(A.paid, rs, "", `${rs(monthly)} a month${stepup ? `, +${stepup}% a year` : ""}`);
        sA.set(A.bal, rs, "", growth(A));
        sB.set(B.bal, rs, "", growth(B));
        sC.set(C.bal, rs, "good", growth(C));
        const idx = A.yearly.map((_, i) => i);
        chart.update([
          { name: "Money you put in", color: 2, dashed: true, points: idx.map((i) => [i, A.yearly[i].paid]) },
          { name: `A · ${pct(a, 1)}`, color: 1, points: idx.map((i) => [i, A.yearly[i].bal]) },
          { name: `B · ${pct(b, 1)}`, color: 4, points: idx.map((i) => [i, B.yearly[i].bal]) },
          { name: `C · ${pct(c, 1)}`, color: 0, area: true, points: idx.map((i) => [i, C.yearly[i].bal]) },
        ]);
        const mult = A.paid > 0 ? C.bal / A.paid : 0;
        v.set("good", `At ${pct(c, 1)} your money grows to ${mult.toFixed(1)}× what you put in.`,
          "Higher returns come with ups and downs along the way. The smooth line is an average, not a promise.");
      };
    },
  };

  /* ---------- mounting ---------- */
  function mount(root) {
    const def = WIDGETS[root.dataset.widget];
    root.dataset.ready = "1";
    if (!def) { root.textContent = "Unknown widget: " + root.dataset.widget; return; }
    const id = root.dataset.id || root.dataset.widget;
    const defaults = {}, ctrls = {};
    const values = () => Object.fromEntries(Object.entries(ctrls).map(([k, c]) => [k, c.get()]));
    let update = () => {};
    const changed = () => { const v = values(); update(v); syncUrl(id, v, defaults); };

    const grid = el("div", { class: "ox-w__controls" });
    for (const spec of def.controls) {
      const d = root.dataset[spec.key];
      defaults[spec.key] = d !== undefined && d !== "" && !isNaN(+d) ? +d : spec.value;
      const start = urlValue(id, spec.key) ?? defaults[spec.key];
      ctrls[spec.key] = control(spec, start, changed);
      grid.append(ctrls[spec.key].node);
    }
    const reset = el("button", {
      type: "button", class: "ox-w__reset", text: "↺ Reset", title: "Back to the numbers from the video",
      onclick: () => { for (const k in ctrls) ctrls[k].set(defaults[k]); changed(); },
    });
    const head = el("div", { class: "ox-w__head" },
      el("span", { class: "ox-w__badge", text: "Try it" }),
      el("span", { class: "ox-w__title", text: root.dataset.title || def.title }), reset);
    const out = el("div", { class: "ox-w__out" });
    root.replaceChildren(head, grid, out);
    update = def.setup(out, root);
    update(values());
  }

  /* Quick quiz:
     <div class="ox-quiz" data-answer="2">
       <p class="ox-quiz__q">Question?</p>
       <ol><li>Option A</li><li>Option B</li></ol>
       <p class="ox-quiz__why">Explanation shown after the right answer.</p>
     </div>                                                              */
  function mountQuiz(q) {
    q.dataset.ready = "1";
    const answer = +q.dataset.answer;
    const list = q.querySelector("ol, ul");
    if (!list) return;
    const why = q.querySelector(".ox-quiz__why");
    const opts = el("div", { class: "ox-quiz__opts" });
    [...list.children].forEach((li, i) => {
      const b = el("button", { type: "button", class: "ox-quiz__opt" },
        el("span", { class: "ox-quiz__key", text: String.fromCharCode(65 + i) }),
        el("span", null, ...li.childNodes));
      b.addEventListener("click", () => {
        if (q.dataset.done) return;
        if (i + 1 === answer) {
          b.dataset.state = "right";
          q.dataset.done = "1";
          opts.querySelectorAll("button").forEach((x) => { x.disabled = true; });
        } else {
          b.dataset.state = "wrong";
          b.disabled = true;
        }
      });
      opts.append(b);
    });
    list.replaceWith(opts);
    if (why) opts.after(why);
    q.prepend(el("span", { class: "ox-quiz__tag", text: "Quick check" }));
  }

  function initAll() {
    document.querySelectorAll(".ox-widget[data-widget]:not([data-ready])").forEach(mount);
    document.querySelectorAll(".ox-quiz:not([data-ready])").forEach(mountQuiz);
  }
  if (window.document$ && typeof window.document$.subscribe === "function") window.document$.subscribe(initAll);
  else if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initAll);
  else initAll();
})();
