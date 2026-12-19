/* ==========================================================================
   A GARDEN MADE OF YOU — V4 VISUAL "NEXT-LEVEL" UPGRADE (v4.js)
   - Volumetric Light Rays + Subtle Cinema Grain + Golden Lens Flare
   - Top Hairline Chapter Progress Bar + Luminous Scene Transition Sweep
   - Silk Touch Ripples & Mood-Aware Tap Spark/Petal Bursts
   - Depth-of-Field Edge Petals (Scenes 02, 03, 06) + Rare Shooting Stars
   - Cinematic Full-Screen Petal Shower on "Shower Petals" Button
   - Desktop Soft Cursor Aura Light (60fps GPU-composited)
   Zero modifications to script.js, v2.js, or v3.js
   ========================================================================== */

(function () {
  "use strict";

  const TOTAL_SCENES = 6;
  const prefersReducedMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isFinePointer =
    window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  const PALETTES = {
    midnight: {
      petals: ["#ffd8e7", "#f49abf", "#e2bef8", "#ffeef4", "#d2aef7"],
      sparks: ["#fff5ee", "#f49abf", "#d8beff", "#ffe2a8"],
      ripple: "rgba(244, 154, 191, 0.58)",
      star: "#fff4ec"
    },
    rain: {
      petals: ["#d6ecff", "#a9d3f8", "#c8ccff", "#f0f7ff", "#98c4ee"],
      sparks: ["#f2f9ff", "#9fd0f7", "#c4c6ff", "#dff1ff"],
      ripple: "rgba(159, 208, 247, 0.65)",
      star: "#e8f5ff"
    },
    golden: {
      petals: ["#ffe6b8", "#ffd08d", "#f7a29b", "#fff5de", "#f9b998"],
      sparks: ["#fff8e6", "#ffd08d", "#f7a29b", "#ffe9b0"],
      ripple: "rgba(255, 208, 141, 0.62)",
      star: "#fff2cf"
    }
  };

  let currentMood = document.body.dataset.v2Mood || "midnight";
  let currentScene = 1;

  function palette() {
    return PALETTES[currentMood] || PALETTES.midnight;
  }

  function pick(arr) {
    return arr[(Math.random() * arr.length) | 0];
  }

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function getActiveSceneNum() {
    const active = document.querySelector(".scene.is-active");
    if (!active) return 1;
    const n = Number(active.getAttribute("data-scene"));
    return n >= 1 && n <= TOTAL_SCENES ? n : 1;
  }

  /* ------------------------------------------------------------------------
     1. Build Non-Blocking Visual Overlays
     ------------------------------------------------------------------------ */
  function createEl(tag, className, html) {
    const el = document.createElement(tag);
    el.className = className;
    el.setAttribute("aria-hidden", "true");
    if (html) el.innerHTML = html;
    return el;
  }

  let progressFill = null;
  let sweepEl = null;
  let auraEl = null;
  let canvas = null;
  let ctx = null;

  function buildLayers() {
    if (document.querySelector(".v4-progress-rail")) return false;

    const godrays = createEl(
      "div",
      "v4-godrays",
      '<span class="v4-ray v4-ray--1"></span><span class="v4-ray v4-ray--2"></span><span class="v4-ray v4-ray--3"></span>'
    );
    const flare = createEl("div", "v4-lens-flare");
    const grain = createEl("div", "v4-grain");
    sweepEl = createEl("div", "v4-sweep", '<span class="v4-sweep-beam"></span>');

    const rail = createEl("div", "v4-progress-rail", '<div class="v4-progress-fill"></div>');
    progressFill = rail.querySelector(".v4-progress-fill");

    canvas = createEl("canvas", "v4-fx-canvas");
    ctx = canvas.getContext("2d", { alpha: true });

    document.body.appendChild(godrays);
    document.body.appendChild(flare);
    document.body.appendChild(grain);
    document.body.appendChild(canvas);
    document.body.appendChild(sweepEl);
    document.body.appendChild(rail);

    if (isFinePointer && !prefersReducedMotion) {
      auraEl = createEl("div", "v4-aura");
      document.body.appendChild(auraEl);
    }

    return true;
  }

  /* ------------------------------------------------------------------------
     2. Desktop Soft Cursor Aura (Smooth GPU Lerp)
     ------------------------------------------------------------------------ */
  function initCursorAura() {
    if (!auraEl) return;
    let targetX = window.innerWidth * 0.5;
    let targetY = window.innerHeight * 0.45;
    let curX = targetX;
    let curY = targetY;
    let active = false;
    let rafId = null;

    function tick() {
      curX += (targetX - curX) * 0.11;
      curY += (targetY - curY) * 0.11;
      auraEl.style.transform = `translate3d(${curX.toFixed(1)}px, ${curY.toFixed(1)}px, 0)`;

      if (Math.abs(targetX - curX) > 0.4 || Math.abs(targetY - curY) > 0.4) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    }

    window.addEventListener(
      "pointermove",
      (e) => {
        if (e.pointerType !== "mouse") return;
        targetX = e.clientX;
        targetY = e.clientY;
        if (!active) {
          active = true;
          auraEl.classList.add("is-active");
        }
        if (!rafId) rafId = window.requestAnimationFrame(tick);
      },
      { passive: true }
    );

    document.addEventListener("pointerleave", () => {
      active = false;
      auraEl.classList.remove("is-active");
    });
  }

  /* ------------------------------------------------------------------------
     3. 60fps Canvas Particle Engine
     ------------------------------------------------------------------------ */
  const FX = (() => {
    let w = 0;
    let h = 0;
    let dpr = 1;
    let rafId = null;
    let lastTs = 0;
    let ambientTimer = 0;
    let starTimer = rand(4.5, 8.5);

    const ripples = [];
    const sparks = [];
    const petals = [];
    const edgePetals = [];
    const stars = [];

    function resize() {
      if (!canvas || !ctx) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function drawPetal(x, y, rx, ry, rot, color, alpha) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, -ry);
      ctx.bezierCurveTo(rx * 1.15, -ry * 0.45, rx, ry * 0.72, 0, ry);
      ctx.bezierCurveTo(-rx, ry * 0.72, -rx * 1.15, -ry * 0.45, 0, -ry);
      ctx.fill();
      ctx.restore();
    }

    function spawnTapBurst(x, y, count, goldBoost) {
      if (prefersReducedMotion || !ctx) return;
      const pal = palette();
      const isRain = currentMood === "rain";

      if (ripples.length < 14) {
        ripples.push({
          x,
          y,
          r: 4,
          maxR: goldBoost ? 78 : isRain ? 58 : 48,
          alpha: 0.78,
          speed: goldBoost ? 118 : 96,
          lw: goldBoost ? 1.8 : 1.3,
          color: goldBoost ? "#ffe2b0" : pal.ripple
        });
        if (isRain || goldBoost) {
          ripples.push({
            x,
            y,
            r: 2,
            maxR: goldBoost ? 112 : 84,
            alpha: 0.42,
            speed: goldBoost ? 86 : 68,
            lw: 1,
            color: goldBoost ? "#f9c5d8" : pal.ripple
          });
        }
      }

      const n = Math.min(count, 26);
      for (let i = 0; i < n && sparks.length < 95; i++) {
        const ang = (Math.PI * 2 * i) / n + rand(-0.28, 0.28);
        const spd = rand(38, goldBoost ? 175 : 112);
        const isPetal = !isRain && i % 3 === 0;
        sparks.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - rand(14, 42),
          life: 0,
          maxLife: rand(0.58, goldBoost ? 1.45 : 1.05),
          size: isPetal ? rand(3.8, 6.4) : rand(1.4, 2.8),
          rot: rand(0, Math.PI * 2),
          vr: rand(-3.5, 3.5),
          isPetal,
          color: goldBoost ? pick(["#fff4d8", "#ffd498", "#f7a8c8"]) : pick(isPetal ? pal.petals : pal.sparks)
        });
      }

      start();
    }

    function spawnSceneSweepBurst() {
      if (prefersReducedMotion || !ctx) return;
      const pal = palette();
      for (let i = 0; i < 16 && sparks.length < 95; i++) {
        const isPetal = i % 2 === 0;
        sparks.push({
          x: rand(w * 0.16, w * 0.84),
          y: rand(h * 0.55, h * 0.96),
          vx: rand(-26, 26),
          vy: rand(-95, -38),
          life: 0,
          maxLife: rand(1.2, 2.1),
          size: isPetal ? rand(4, 7) : rand(1.5, 3),
          rot: rand(0, Math.PI * 2),
          vr: rand(-2.4, 2.4),
          isPetal,
          color: pick(isPetal ? pal.petals : pal.sparks)
        });
      }
      start();
    }

    function spawnShowerPetals() {
      if (prefersReducedMotion || !ctx) return;
      const pal = palette();
      const total = Math.min(72, Math.max(42, Math.floor(w / 18)));
      for (let i = 0; i < total && petals.length < 130; i++) {
        petals.push({
          x: rand(-20, w + 20),
          y: rand(-h * 0.45, -12),
          vx: rand(-28, 34),
          vy: rand(56, 138),
          swayPhase: rand(0, Math.PI * 2),
          swayAmp: rand(16, 46),
          rx: rand(3.6, 6.8),
          ry: rand(6.2, 11.4),
          rot: rand(0, Math.PI * 2),
          vr: rand(-2.2, 2.2),
          alpha: rand(0.55, 0.94),
          color: pick(pal.petals)
        });
      }
      start();
    }

    function spawnEdgePetal() {
      if (edgePetals.length >= 9 || prefersReducedMotion) return;
      const pal = palette();
      const leftSide = Math.random() < 0.5;
      edgePetals.push({
        x: leftSide ? rand(8, w * 0.18) : rand(w * 0.82, w - 8),
        y: -26,
        vx: leftSide ? rand(6, 20) : rand(-20, -6),
        vy: rand(18, 36),
        swayPhase: rand(0, Math.PI * 2),
        swayAmp: rand(10, 22),
        rx: rand(6.5, 11),
        ry: rand(11, 18),
        rot: rand(0, Math.PI * 2),
        vr: rand(-0.65, 0.65),
        alpha: rand(0.11, 0.24),
        color: pick(pal.petals)
      });
    }

    function spawnShootingStar() {
      if (stars.length >= 2 || prefersReducedMotion) return;
      if (currentScene === 4 || currentMood === "rain") return;
      const startX = rand(w * 0.18, w * 0.92);
      const startY = rand(h * 0.04, h * 0.34);
      const speed = rand(360, 560);
      const ang = rand(2.38, 2.66); // down-left cinematic angle
      stars.push({
        x: startX,
        y: startY,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed,
        len: rand(78, 138),
        life: 0,
        maxLife: rand(0.62, 1.05),
        color: palette().star
      });
    }

    function step(ts) {
      if (document.hidden) {
        rafId = null;
        return;
      }

      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;

      ctx.clearRect(0, 0, w, h);

      // Ambient Edge Petals (Scenes 02, 03, 06)
      if (currentScene === 2 || currentScene === 3 || currentScene === 6) {
        ambientTimer -= dt;
        if (ambientTimer <= 0) {
          spawnEdgePetal();
          ambientTimer = rand(1.4, 2.8);
        }
      }

      // Rare Shooting Stars (Scenes 01, 02, 05, 06)
      starTimer -= dt;
      if (starTimer <= 0) {
        spawnShootingStar();
        starTimer = rand(7.5, 13.5);
      }

      // 1. Edge bokeh petals (behind sparks)
      for (let i = edgePetals.length - 1; i >= 0; i--) {
        const p = edgePetals[i];
        p.swayPhase += dt * 1.1;
        p.x += (p.vx + Math.sin(p.swayPhase) * p.swayAmp) * dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
        const fadeOut = p.y > h - 110 ? Math.max(0, (h - p.y) / 110) : 1;
        drawPetal(p.x, p.y, p.rx, p.ry, p.rot, p.color, p.alpha * fadeOut);
        if (p.y > h + 30) edgePetals.splice(i, 1);
      }

      // 2. Shooting stars
      for (let i = stars.length - 1; i >= 0; i--) {
        const s = stars[i];
        s.life += dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        const t = s.life / s.maxLife;
        const alpha = t < 0.25 ? t / 0.25 : Math.max(0, 1 - (t - 0.25) / 0.75);

        const mag = Math.hypot(s.vx, s.vy) || 1;
        const tx = s.x - (s.vx / mag) * s.len;
        const ty = s.y - (s.vy / mag) * s.len;
        const grad = ctx.createLinearGradient(s.x, s.y, tx, ty);
        grad.addColorStop(0, s.color);
        grad.addColorStop(1, "rgba(255,255,255,0)");

        ctx.save();
        ctx.globalAlpha = alpha * 0.85;
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.8;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(tx, ty);
        ctx.stroke();

        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(s.x, s.y, 1.9, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        if (s.life >= s.maxLife || s.x < -160 || s.y > h + 160) {
          stars.splice(i, 1);
        }
      }

      // 3. Silk Ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        r.r += r.speed * dt;
        const frac = r.r / r.maxR;
        const alpha = r.alpha * Math.max(0, 1 - frac);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = r.color;
        ctx.lineWidth = r.lw;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        if (r.r >= r.maxR) ripples.splice(i, 1);
      }

      // 4. Tap & Sweep Sparks / Mini Petals
      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.life += dt;
        const t = sp.life / sp.maxLife;
        sp.vx *= 0.96;
        sp.vy += (sp.isPetal ? 38 : 18) * dt;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.rot += sp.vr * dt;
        const alpha = Math.max(0, 1 - t * t);

        if (sp.isPetal) {
          drawPetal(sp.x, sp.y, sp.size * 0.62, sp.size, sp.rot, sp.color, alpha * 0.9);
        } else {
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.fillStyle = sp.color;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, sp.size * (1 - t * 0.35), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        if (sp.life >= sp.maxLife) sparks.splice(i, 1);
      }

      // 5. Full Shower Petals (Scene 06)
      for (let i = petals.length - 1; i >= 0; i--) {
        const p = petals[i];
        p.swayPhase += dt * 2.1;
        p.x += (p.vx + Math.sin(p.swayPhase) * p.swayAmp) * dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
        const fadeOut = p.y > h - 90 ? Math.max(0, (h - p.y) / 90) : 1;
        drawPetal(p.x, p.y, p.rx, p.ry, p.rot, p.color, p.alpha * fadeOut);
        if (p.y > h + 32) petals.splice(i, 1);
      }

      rafId = window.requestAnimationFrame(step);
    }

    function start() {
      if (prefersReducedMotion || !ctx || rafId) return;
      lastTs = 0;
      rafId = window.requestAnimationFrame(step);
    }

    function init() {
      resize();
      window.addEventListener("resize", resize, { passive: true });
      document.addEventListener("visibilitychange", () => {
        if (!document.hidden && !prefersReducedMotion) start();
      });
      if (!prefersReducedMotion) start();
    }

    return { init, spawnTapBurst, spawnSceneSweepBurst, spawnShowerPetals };
  })();

  /* ------------------------------------------------------------------------
     4. Scene Progress Rail + Luminous Sweep Trigger
     ------------------------------------------------------------------------ */
  function updateProgress(sceneNum) {
    if (!progressFill) return;
    const pct = (Math.max(1, Math.min(TOTAL_SCENES, sceneNum)) / TOTAL_SCENES) * 100;
    progressFill.style.width = `${pct.toFixed(2)}%`;
  }

  function playSweep() {
    if (!sweepEl || prefersReducedMotion) return;
    sweepEl.classList.remove("is-playing");
    void sweepEl.offsetWidth; // restart keyframe cleanly
    sweepEl.classList.add("is-playing");
    window.setTimeout(() => {
      if (sweepEl) sweepEl.classList.remove("is-playing");
    }, 960);
  }

  function initObservers() {
    currentScene = getActiveSceneNum();
    updateProgress(currentScene);

    const scenes = document.querySelectorAll("section.scene[data-scene]");
    if (scenes.length) {
      const sceneObs = new MutationObserver(() => {
        const next = getActiveSceneNum();
        if (next === currentScene) return;
        currentScene = next;
        updateProgress(currentScene);
        playSweep();
        FX.spawnSceneSweepBurst();
      });

      scenes.forEach((s) => {
        sceneObs.observe(s, { attributes: true, attributeFilter: ["class"] });
      });
    }

    const moodObs = new MutationObserver(() => {
      currentMood = document.body.dataset.v2Mood || "midnight";
    });
    moodObs.observe(document.body, { attributes: true, attributeFilter: ["data-v2-mood"] });
  }

  /* ------------------------------------------------------------------------
     5. Passive Interactive Burst Hooks (Never blocks clicks)
     ------------------------------------------------------------------------ */
  function initTapHooks() {
    if (prefersReducedMotion) return;

    document.addEventListener(
      "pointerdown",
      (e) => {
        const target = e.target;
        if (target && target.closest("input, textarea, select")) return;
        const isWax = target && target.closest("#wax-seal-btn");
        const isHeroBtn = target && target.closest("#btn-enter, .btn-primary, .finale-wish-btn");
        if (isWax) {
          FX.spawnTapBurst(e.clientX, e.clientY, 22, true);
        } else if (isHeroBtn) {
          FX.spawnTapBurst(e.clientX, e.clientY, 14, true);
        } else {
          FX.spawnTapBurst(e.clientX, e.clientY, 6, false);
        }
      },
      { passive: true }
    );

    const bloomBtn = document.getElementById("btn-finale-bloom");
    if (bloomBtn) {
      bloomBtn.addEventListener(
        "click",
        () => {
          FX.spawnShowerPetals();
        },
        { passive: true }
      );
    }
  }

  /* ------------------------------------------------------------------------
     6. Boot
     ------------------------------------------------------------------------ */
  function boot() {
    if (!buildLayers()) return;
    initObservers();
    initCursorAura();
    FX.init();
    initTapHooks();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();