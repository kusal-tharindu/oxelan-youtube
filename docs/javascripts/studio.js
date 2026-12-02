/* ==========================================================
   Studio mode: a clean, slide-like view for screen recording.

   Shift+S or the Studio button  enter / leave studio mode
   →  ↓  J  PageDown          next scene (each "## heading" is a scene)
   ←  ↑  K  PageUp            previous scene
   Home                       back to the top
   F                          spotlight on/off (dims other scenes)
   L                          pointer ring on/off (follows the mouse)
   +  -  0                    zoom in / out / reset
   H                          hide or show the scene counter
   Esc                        leave studio mode

   Add ?studio to a page URL to open it straight in studio mode.

   Present mode: one section at a time, full screen, nothing else.
   ⛶ button on a heading     present from that section
   ▶ Present button          present from the start
   → / ←                     next / previous section
   Esc                       back to the page, at the same section
   ========================================================== */
(function () {
  "use strict";

  const KEY = "ox-studio", ZOOM = "ox-zoom", SPOT = "ox-spot", HUD = "ox-hud";
  const store = {
    get: (k, d) => { try { return localStorage.getItem(k) ?? d; } catch (e) { return d; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } },
  };
  let scenes = [], current = 0, hud, pointer, bar, booted = false;

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }

  // Group the article into <section class="ox-scene"> blocks, one per h2.
  function buildScenes() {
    const article = document.querySelector(".md-content__inner");
    if (!article) return [];
    const video = article.querySelector(".ox-video"), hero = article.querySelector(".ox-ep-hero");
    if (video && hero && hero.parentElement === article) hero.after(video);
    if (article.dataset.scenes) return [...article.querySelectorAll(":scope > .ox-scene")];
    article.dataset.scenes = "1";
    const kids = [...article.children];
    const out = [];
    let sec = null;
    for (const k of kids) {
      if (k.classList.contains("md-content__button") || k.classList.contains("ox-video")) continue;
      if (!sec || k.tagName === "H2") {
        sec = el("section", "ox-scene");
        k.before(sec);
        out.push(sec);
      }
      sec.append(k);
    }
    return out;
  }

  const sceneTitle = (s, i) => {
    const h = s.querySelector("h2, h1");
    if (!h) return "Scene " + (i + 1);
    const c = h.cloneNode(true);
    c.querySelectorAll(".headerlink, .ox-present-btn").forEach((x) => x.remove());
    return c.textContent.trim();
  };

  function setCurrent(i) {
    current = Math.max(0, Math.min(scenes.length - 1, i));
    scenes.forEach((s, j) => s.classList.toggle("is-current", j === current));
    if (hud && scenes.length) {
      hud.querySelector(".ox-hud__n").textContent = current + 1 + " / " + scenes.length;
      hud.querySelector(".ox-hud__t").textContent = sceneTitle(scenes[current], current);
    }
    if (bar && scenes.length) {
      bar.querySelector(".ox-pbar__n").textContent = current + 1 + " / " + scenes.length;
      bar.querySelector(".ox-pbar__t").textContent = sceneTitle(scenes[current], current);
      bar.querySelector(".ox-pbar__prev").disabled = current === 0;
      bar.querySelector(".ox-pbar__next").disabled = current === scenes.length - 1;
      bar.querySelector(".ox-pbar__fill").style.width = ((current + 1) / scenes.length) * 100 + "%";
    }
  }

  function go(i) {
    if (!scenes.length) return;
    if (isPresenting()) {
      const before = current;
      setCurrent(i);
      if (current !== before) {
        const s = scenes[current];
        s.classList.remove("ox-enter"); void s.offsetWidth; s.classList.add("ox-enter");
      }
      window.scrollTo(0, 0);
      return;
    }
    setCurrent(i);
    lockUntil = performance.now() + 900;
    const top = scenes[current].getBoundingClientRect().top + window.scrollY - 28;
    window.scrollTo({ top: current === 0 ? 0 : top, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }

  // Follow manual scrolling too, so the spotlight never gets out of sync.
  let ticking = false, lockUntil = 0;
  function onScroll() {
    if (!isOn() || ticking || performance.now() < lockUntil) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      const line = Math.min(window.innerHeight * 0.35, 320);
      let idx = 0;
      scenes.forEach((s, j) => { if (s.getBoundingClientRect().top <= line) idx = j; });
      if (idx !== current) setCurrent(idx);
    });
  }

  const isOn = () => document.body.classList.contains("ox-studio");
  const isPresenting = () => document.body.classList.contains("ox-present");

  /* ---------- present mode ---------- */
  let wasStudio = false;
  function present(i) {
    if (!scenes.length) return;
    wasStudio = isOn();
    if (wasStudio) setStudio(false);
    document.body.classList.add("ox-present");
    applyZoom(+store.get(ZOOM, 1.25));
    const root = document.documentElement;
    if (!document.fullscreenElement && root.requestFullscreen) root.requestFullscreen().catch(() => {});
    current = -1;
    go(i);
    showBar();
  }
  function stopPresent() {
    if (!isPresenting()) return;
    document.body.classList.remove("ox-present");
    scenes.forEach((s) => s.classList.remove("ox-enter"));
    if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
    const s = scenes[current];
    if (wasStudio) setStudio(true);
    if (s) window.scrollTo(0, current === 0 ? 0 : s.getBoundingClientRect().top + window.scrollY - 70);
  }
  let barTimer = 0;
  function showBar() {
    if (!bar) return;
    bar.classList.add("is-visible");
    clearTimeout(barTimer);
    barTimer = setTimeout(() => bar.classList.remove("is-visible"), 2500);
  }

  function addPresentButtons() {
    scenes.forEach((s, i) => {
      if (s.querySelector(".ox-present-btn")) return;
      const b = el("button", "ox-present-btn");
      b.type = "button";
      b.title = "Present this section full screen";
      b.setAttribute("aria-label", "Present this section full screen");
      b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      b.addEventListener("click", (e) => { e.preventDefault(); present(i); });
      const h = s.querySelector(":scope > h2");
      if (h) { h.append(b); return; }
      const meta = s.querySelector(".ox-ep-meta");
      if (meta) {
        const start = el("button", "ox-present-start", "▶ Present this page");
        start.type = "button";
        start.title = "Show one section at a time, full screen (Esc to leave)";
        start.addEventListener("click", () => present(0));
        meta.after(start);
      }
    });
  }

  function applyZoom(z) {
    z = Math.max(0.8, Math.min(2, Math.round(z * 100) / 100));
    document.documentElement.style.setProperty("--ox-zoom", z);
    store.set(ZOOM, z);
  }

  function setStudio(on) {
    document.body.classList.toggle("ox-studio", on);
    try { sessionStorage.setItem(KEY, on ? "1" : "0"); } catch (e) { /* private mode */ }
    if (on) {
      applyZoom(+store.get(ZOOM, 1.25));
      document.body.classList.toggle("ox-spot", store.get(SPOT, "1") === "1");
      document.body.classList.toggle("ox-hud-off", store.get(HUD, "1") === "0");
      onScroll();
      setCurrent(current);
    } else {
      document.body.classList.remove("ox-pointer-on");
    }
  }

  function toggle(cls, k) {
    const on = document.body.classList.toggle(cls);
    if (k) store.set(k, on ? (k === HUD ? "0" : "1") : (k === HUD ? "1" : "0"));
  }

  function isTyping(t) {
    return t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
  }

  function onKey(ev) {
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (isPresenting()) {
      if (isTyping(ev.target)) {
        if (ev.key === "Escape") ev.target.blur();
        return;
      }
      const k = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key;
      const acts = {
        ArrowRight: () => go(current + 1), PageDown: () => go(current + 1), j: () => go(current + 1),
        ArrowLeft: () => go(current - 1), PageUp: () => go(current - 1), k: () => go(current - 1),
        Home: () => go(0), End: () => go(scenes.length - 1),
        l: () => toggle("ox-pointer-on"),
        "+": () => applyZoom(+store.get(ZOOM, 1.25) + 0.05), "=": () => applyZoom(+store.get(ZOOM, 1.25) + 0.05),
        "-": () => applyZoom(+store.get(ZOOM, 1.25) - 0.05), 0: () => applyZoom(1.25),
        Escape: () => stopPresent(),
      };
      if (acts[k]) { ev.preventDefault(); ev.stopImmediatePropagation(); acts[k](); showBar(); }
      return;
    }
    if (ev.key === "S" && ev.shiftKey && !isTyping(ev.target)) {
      ev.preventDefault(); ev.stopImmediatePropagation();
      setStudio(!isOn());
      return;
    }
    if (!isOn()) return;
    if (isTyping(ev.target)) {
      if (ev.key === "Escape") ev.target.blur();
      return;
    }
    const k = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key;
    const actions = {
      ArrowRight: () => go(current + 1), ArrowDown: () => go(current + 1), PageDown: () => go(current + 1), j: () => go(current + 1),
      ArrowLeft: () => go(current - 1), ArrowUp: () => go(current - 1), PageUp: () => go(current - 1), k: () => go(current - 1),
      Home: () => go(0), End: () => go(scenes.length - 1),
      f: () => toggle("ox-spot", SPOT),
      l: () => toggle("ox-pointer-on"),
      h: () => toggle("ox-hud-off", HUD),
      "+": () => applyZoom(+store.get(ZOOM, 1.25) + 0.05), "=": () => applyZoom(+store.get(ZOOM, 1.25) + 0.05),
      "-": () => applyZoom(+store.get(ZOOM, 1.25) - 0.05), 0: () => applyZoom(1.25),
      Escape: () => setStudio(false),
    };
    if (actions[k]) {
      ev.preventDefault(); ev.stopImmediatePropagation();
      actions[k]();
    }
  }

  function boot() {
    scenes = buildScenes();
    if (!booted) {
      booted = true;
      const btn = el("button", "ox-studio-btn", "Studio");
      btn.type = "button";
      btn.title = "Studio mode for recording (Shift+S)";
      btn.addEventListener("click", () => setStudio(!isOn()));

      hud = el("div", "ox-hud");
      hud.append(el("span", "ox-hud__n"), el("span", "ox-hud__t"),
        el("span", "ox-hud__keys", "← → scenes · F spotlight · L pointer · +/− zoom · Esc exit"));
      pointer = el("div", "ox-pointer");
      const pbtn = el("button", "ox-studio-btn ox-studio-btn--present", "▶ Present");
      pbtn.type = "button";
      pbtn.title = "One section at a time, full screen (Esc to leave)";
      pbtn.addEventListener("click", () => present(0));
      const dock = el("div", "ox-dock");
      dock.append(pbtn, btn);

      bar = el("div", "ox-pbar");
      const mk = (cls, txt, title, fn) => { const b = el("button", cls, txt); b.type = "button"; b.title = title; b.addEventListener("click", fn); return b; };
      bar.append(
        mk("ox-pbar__prev", "‹", "Previous (←)", () => { go(current - 1); showBar(); }),
        el("span", "ox-pbar__n"), el("span", "ox-pbar__t"),
        mk("ox-pbar__next", "›", "Next (→)", () => { go(current + 1); showBar(); }),
        mk("ox-pbar__x", "✕", "Leave (Esc)", () => stopPresent()));
      const track = el("div", "ox-pbar__track"); track.append(el("span", "ox-pbar__fill"));
      bar.append(track);
      bar.addEventListener("pointerenter", () => { clearTimeout(barTimer); bar.classList.add("is-visible"); });
      bar.addEventListener("pointerleave", showBar);

      document.body.append(dock, hud, pointer, bar);
      document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement) stopPresent(); });
      window.addEventListener("pointermove", (e) => {
        if (isPresenting() && e.clientY > window.innerHeight - 120) showBar();
      }, { passive: true });

      window.addEventListener("keydown", onKey, true);
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("pointermove", (e) => {
        pointer.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
      }, { passive: true });
      window.addEventListener("pointerdown", () => {
        pointer.classList.remove("click"); void pointer.offsetWidth; pointer.classList.add("click");
      });
    }
    addPresentButtons();
    const q = new URLSearchParams(location.search);
    const on = q.has("studio") ? q.get("studio") !== "0" : (() => { try { return sessionStorage.getItem(KEY) === "1"; } catch (e) { return false; } })();
    current = 0;
    setStudio(on);
  }

  if (window.document$ && typeof window.document$.subscribe === "function") window.document$.subscribe(boot);
  else if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
