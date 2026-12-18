/* ==========================================================================
   A GARDEN MADE OF YOU — COMPLETE SCRIPT (STEPS 1, 2 & 3 MERGED)
   Recipient: Fatema | Created by: Rifat
   Features:
     - Step 1: Atmospheric Canvas (stars, dust, petals, tap hearts),
               Web Audio Ambient Piano Pad & Scene Navigation Manager
     - Step 2: Scene 02 Midnight Garden (7 blooming SVG tulips, grass blades,
               fireflies, subtle parallax, interactive tap glow & chime)
     - Step 3: Scene 03 Personal Bouquet (layered blush-paper SVG bouquet,
               7 tulips + 3 roses, baby's breath, eucalyptus, rose-gold bow,
               heart charm, pollen motes, tap pop & whisper messages)
   ========================================================================== */

(function () {
  "use strict";

  const CONFIG = {
    recipient: "Fatema",
    sender: "Rifat",
    totalScenes: 6,
    transitionMs: 420,
    defaultVolume: 0.38
  };

  const prefersReducedMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  /* ==========================================================================
     1. ATMOSPHERIC CANVAS (Stars, Dust, Falling Petals & Tap Heart Bursts)
     ========================================================================== */

  const Atmosphere = (() => {
    const canvas = $("#atmosphere-canvas");
    if (!canvas) {
      return { init() {}, burstAt() {} };
    }

    const ctx = canvas.getContext("2d");
    let width = 0;
    let height = 0;
    let dpr = 1;
    let stars = [];
    let petals = [];
    let dust = [];
    let bursts = [];
    let rafId = null;
    let lastTime = 0;

    const rand = (min, max) => min + Math.random() * (max - min);

    const PETAL_COLORS = [
      "rgba(244, 154, 191, 0.58)",
      "rgba(255, 216, 231, 0.48)",
      "rgba(201, 167, 245, 0.46)",
      "rgba(232, 166, 200, 0.52)"
    ];

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = width + "px";
      canvas.style.height = height + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
    }

    function seed() {
      const area = width * height;
      const starCount = Math.min(115, Math.max(48, Math.floor(area / 12000)));
      const petalCount = Math.min(20, Math.max(10, Math.floor(width / 82)));
      const dustCount = Math.min(28, Math.max(12, Math.floor(area / 45000)));

      stars = Array.from({ length: starCount }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: rand(0.55, 1.7),
        baseAlpha: rand(0.2, 0.78),
        twinkleSpeed: rand(0.6, 2.2),
        phase: rand(0, Math.PI * 2),
        sparkle: Math.random() < 0.14,
        tint:
          Math.random() < 0.55
            ? "255, 240, 231"
            : Math.random() < 0.5
            ? "255, 216, 231"
            : "201, 167, 245"
      }));

      petals = Array.from({ length: petalCount }, () => makePetal(true));

      dust = Array.from({ length: dustCount }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: rand(0.8, 2.2),
        vy: rand(6, 16),
        vx: rand(-5, 5),
        alpha: rand(0.08, 0.28),
        phase: rand(0, Math.PI * 2)
      }));
    }

    function makePetal(randomY) {
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : rand(-50, -12),
        rx: rand(3.5, 6.8),
        ry: rand(6.0, 10.5),
        rot: rand(0, Math.PI * 2),
        rotSpeed: rand(-0.7, 0.7),
        vy: rand(16, 34),
        vx: rand(-8, 12),
        swayAmp: rand(12, 28),
        swaySpeed: rand(0.5, 1.15),
        phase: rand(0, Math.PI * 2),
        color: PETAL_COLORS[Math.floor(Math.random() * PETAL_COLORS.length)]
      };
    }

    function drawHeart(x, y, size, alpha, color) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(size, size);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, 0.32);
      ctx.bezierCurveTo(-0.5, -0.1, -1.0, -0.55, -0.52, -0.95);
      ctx.bezierCurveTo(-0.2, -1.18, 0, -0.82, 0, -0.68);
      ctx.bezierCurveTo(0, -0.82, 0.2, -1.18, 0.52, -0.95);
      ctx.bezierCurveTo(1.0, -0.55, 0.5, -0.1, 0, 0.32);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    function burstAt(x, y, color = "#ffd8e7", count = 9) {
      if (prefersReducedMotion) return;
      const palette = [color, "#ffe6f0", "#f49abf", "#e2cbff", "#fff6ee"];
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + rand(-0.28, 0.28);
        const speed = rand(36, 96);
        bursts.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - rand(18, 42),
          life: 0,
          maxLife: rand(0.65, 1.2),
          size: i % 3 === 0 ? rand(4.5, 7.5) : rand(1.6, 3.2),
          isHeart: i % 3 === 0,
          color: palette[Math.floor(Math.random() * palette.length)]
        });
      }
      if (bursts.length > 140) {
        bursts.splice(0, bursts.length - 140);
      }
    }

    function render(now) {
      const dt = Math.min(0.05, lastTime ? (now - lastTime) / 1000 : 0.016);
      lastTime = now;
      const t = now * 0.001;

      ctx.clearRect(0, 0, width, height);

      // Stars
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const twinkle = 0.6 + 0.4 * Math.sin(t * s.twinkleSpeed + s.phase);
        const alpha = s.baseAlpha * twinkle;
        ctx.fillStyle = `rgba(${s.tint}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();

        if (s.sparkle && twinkle > 0.72) {
          const arm = s.r * 3.8 * twinkle;
          ctx.strokeStyle = `rgba(${s.tint}, ${(alpha * 0.55).toFixed(3)})`;
          ctx.lineWidth = 0.75;
          ctx.beginPath();
          ctx.moveTo(s.x - arm, s.y);
          ctx.lineTo(s.x + arm, s.y);
          ctx.moveTo(s.x, s.y - arm);
          ctx.lineTo(s.x, s.y + arm);
          ctx.stroke();
        }
      }

      // Soft ambient dust
      for (let i = 0; i < dust.length; i++) {
        const d = dust[i];
        if (!prefersReducedMotion) {
          d.y -= d.vy * dt;
          d.x += (d.vx + Math.sin(t * 0.7 + d.phase) * 4) * dt;
          if (d.y < -12) {
            d.y = height + 12;
            d.x = Math.random() * width;
          }
          if (d.x < -12) d.x = width + 12;
          if (d.x > width + 12) d.x = -12;
        }
        ctx.fillStyle = `rgba(255, 224, 236, ${d.alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Falling petals
      if (!prefersReducedMotion) {
        for (let i = 0; i < petals.length; i++) {
          const p = petals[i];
          p.y += p.vy * dt;
          p.x += (p.vx + Math.sin(t * p.swaySpeed + p.phase) * (p.swayAmp * 0.35)) * dt;
          p.rot += p.rotSpeed * dt;

          if (p.y > height + 30 || p.x < -40 || p.x > width + 40) {
            petals[i] = makePetal(false);
          }

          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.rx, p.ry, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // Interactive heart & sparkle bursts
      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i];
        b.life += dt;
        if (b.life >= b.maxLife) {
          bursts.splice(i, 1);
          continue;
        }
        b.vy += 42 * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.vx *= 0.98;
        const progress = b.life / b.maxLife;
        const alpha = (1 - progress) * 0.92;

        if (b.isHeart) {
          drawHeart(b.x, b.y, b.size * (0.8 + progress * 0.45), alpha, b.color);
        } else {
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.fillStyle = b.color;
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.size * (1 - progress * 0.35), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      if (!prefersReducedMotion) {
        rafId = window.requestAnimationFrame(render);
      }
    }

    function init() {
      resize();
      window.addEventListener("resize", resize, { passive: true });
      render(performance.now());

      document.addEventListener("pointerdown", (e) => {
        if (e.target.closest("button, input, .volume-popover, .tulip-hit-box, .bq-flower")) {
          return;
        }
        burstAt(e.clientX, e.clientY, "#f49abf", 6);
      });
    }

    return { init, burstAt };
  })();

  /* ==========================================================================
     2. AMBIENT AUDIO ENGINE (Web Audio API — Zero External Audio Files)
     ========================================================================== */

  const AudioEngine = (() => {
    const controlEl = $("#audio-control");
    const toggleBtn = $("#audio-toggle");
    const stateText = $("#audio-state-text");
    const volToggle = $("#volume-toggle");
    const volPopover = $("#volume-popover");
    const volSlider = $("#volume-slider");
    const volValue = $("#volume-value");

    let audioCtx = null;
    let masterGain = null;
    let isPlaying = false;
    let chordTimer = null;
    let chordIndex = 0;
    let volume = CONFIG.defaultVolume;

    // Gentle romantic progression: Fmaj7 -> Dm7 -> Bbmaj7 -> C6
    const CHORDS = [
      [174.61, 220.0, 261.63, 329.63],
      [146.83, 220.0, 261.63, 349.23],
      [116.54, 174.61, 220.0, 293.66],
      [130.81, 196.0, 220.0, 261.63]
    ];

    function ensureContext() {
      if (audioCtx) return true;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      audioCtx = new AC();
      masterGain = audioCtx.createGain();
      masterGain.gain.value = 0.0001;
      masterGain.connect(audioCtx.destination);
      return true;
    }

    function playPadChord() {
      if (!audioCtx || !masterGain || !isPlaying) return;
      const now = audioCtx.currentTime;
      const notes = CHORDS[chordIndex % CHORDS.length];
      chordIndex += 1;

      const filter = audioCtx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(860, now);
      filter.Q.value = 0.7;
      filter.connect(masterGain);

      notes.forEach((freq, i) => {
        const osc = audioCtx.createOscillator();
        const env = audioCtx.createGain();
        osc.type = i === 0 ? "sine" : "triangle";
        osc.frequency.setValueAtTime(freq, now);
        osc.detune.setValueAtTime((i - 1.5) * 3.5, now);

        const peak = i === 0 ? 0.16 : 0.075;
        env.gain.setValueAtTime(0.0001, now);
        env.gain.exponentialRampToValueAtTime(peak, now + 1.35 + i * 0.18);
        env.gain.exponentialRampToValueAtTime(0.0001, now + 5.6);

        osc.connect(env);
        env.connect(filter);
        osc.start(now + i * 0.08);
        osc.stop(now + 5.9);
      });

      // Soft sparkle piano note
      const lead = audioCtx.createOscillator();
      const leadEnv = audioCtx.createGain();
      const leadFreq = notes[notes.length - 1] * 2;
      lead.type = "sine";
      lead.frequency.setValueAtTime(leadFreq, now + 1.6);
      leadEnv.gain.setValueAtTime(0.0001, now + 1.6);
      leadEnv.gain.exponentialRampToValueAtTime(0.04, now + 1.78);
      leadEnv.gain.exponentialRampToValueAtTime(0.0001, now + 4.3);
      lead.connect(leadEnv);
      leadEnv.connect(filter);
      lead.start(now + 1.6);
      lead.stop(now + 4.5);
    }

    function playChime(freq = 659.25) {
      if (!isPlaying || !audioCtx || !masterGain) return;
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const env = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);
      env.gain.setValueAtTime(0.0001, now);
      env.gain.exponentialRampToValueAtTime(0.11, now + 0.025);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 1.35);
      osc.connect(env);
      env.connect(masterGain);
      osc.start(now);
      osc.stop(now + 1.4);
    }

    function syncUI() {
      if (controlEl) controlEl.classList.toggle("is-playing", isPlaying);
      if (toggleBtn) {
        toggleBtn.setAttribute("aria-pressed", String(isPlaying));
        toggleBtn.setAttribute(
          "aria-label",
          isPlaying ? "Pause ambient music" : "Play ambient music"
        );
      }
      if (stateText) stateText.textContent = isPlaying ? "ON" : "Sound";
    }

    function setVolume(val) {
      volume = Math.max(0, Math.min(1, val));
      const pct = Math.round(volume * 100);
      if (volSlider) {
        volSlider.value = String(pct);
        volSlider.style.setProperty("--vol-pct", pct + "%");
      }
      if (volValue) volValue.textContent = pct + "%";
      if (audioCtx && masterGain && isPlaying) {
        masterGain.gain.setTargetAtTime(Math.max(0.0001, volume * 0.65), audioCtx.currentTime, 0.08);
      }
    }

    async function start() {
      if (!ensureContext()) return;
      if (audioCtx.state === "suspended") {
        try {
          await audioCtx.resume();
        } catch (_) {
          // Autoplay blocked until direct gesture
        }
      }
      if (isPlaying) return;
      isPlaying = true;
      masterGain.gain.setTargetAtTime(Math.max(0.0001, volume * 0.65), audioCtx.currentTime, 0.35);
      playPadChord();
      window.clearInterval(chordTimer);
      chordTimer = window.setInterval(playPadChord, 4400);
      syncUI();
    }

    function pause() {
      isPlaying = false;
      window.clearInterval(chordTimer);
      chordTimer = null;
      if (audioCtx && masterGain) {
        masterGain.gain.setTargetAtTime(0.0001, audioCtx.currentTime, 0.18);
      }
      syncUI();
    }

    function toggle() {
      if (isPlaying) pause();
      else start();
    }

    function init() {
      setVolume(CONFIG.defaultVolume);
      syncUI();

      if (toggleBtn) {
        toggleBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          toggle();
        });
      }

      if (volToggle && volPopover) {
        volToggle.addEventListener("click", (e) => {
          e.stopPropagation();
          const expanded = volToggle.getAttribute("aria-expanded") === "true";
          volToggle.setAttribute("aria-expanded", String(!expanded));
          volPopover.hidden = expanded;
        });

        document.addEventListener("click", (e) => {
          if (!volPopover.hidden && !e.target.closest("#audio-control")) {
            volPopover.hidden = true;
            volToggle.setAttribute("aria-expanded", "false");
          }
        });
      }

      if (volSlider) {
        volSlider.addEventListener("input", () => {
          setVolume(Number(volSlider.value) / 100);
        });
      }
    }

    return {
      init,
      start,
      pause,
      toggle,
      playChime,
      isPlaying: () => isPlaying
    };
  })();

  /* ==========================================================================
     3. SCENE 02 — THE MAGICAL FLOWER GARDEN (7 Blooming SVG Tulips)
     ========================================================================== */

  const GardenScene = (() => {
    const stage = $("#garden-stage");
    const backLayer = $("#tulips-back");
    const frontLayer = $("#tulips-front");
    const bladesLayer = $("#garden-blades");
    const firefliesLayer = $("#garden-fireflies");
    const recipientEl = $("#scene-2-recipient");

    let built = false;
    let bloomTimer = null;

    const TULIPS = [
      // Back row
      {
        layer: "back",
        variant: "lavender",
        core: "g2-core-purple",
        glow: "rgba(201, 167, 245, 0.85)",
        spark: "#cfb0f6",
        label: "Lavender tulip",
        x: "13%",
        bottom: "10%",
        bottomDt: "11%",
        h: "35dvh",
        hDt: "40dvh",
        tilt: "-12deg",
        z: 1,
        swayDur: "6.4s",
        swayDelay: "-1.2s",
        swayAmp: "2.3deg",
        bloomDelay: "0.28s",
        note: 523.25
      },
      {
        layer: "back",
        variant: "plum",
        core: "g2-core-purple",
        glow: "rgba(211, 155, 230, 0.85)",
        spark: "#d39be6",
        label: "Plum tulip",
        x: "32%",
        bottom: "12%",
        bottomDt: "12%",
        h: "39dvh",
        hDt: "44dvh",
        tilt: "-5deg",
        z: 2,
        swayDur: "5.7s",
        swayDelay: "-0.4s",
        swayAmp: "1.9deg",
        bloomDelay: "0.42s",
        note: 587.33
      },
      {
        layer: "back",
        variant: "orchid",
        core: "g2-core-purple",
        glow: "rgba(216, 168, 244, 0.85)",
        spark: "#d8a8f4",
        label: "Orchid tulip",
        x: "68%",
        bottom: "12%",
        bottomDt: "12%",
        h: "39dvh",
        hDt: "44dvh",
        tilt: "5deg",
        z: 2,
        swayDur: "6.1s",
        swayDelay: "-2.1s",
        swayAmp: "2.0deg",
        bloomDelay: "0.38s",
        note: 659.25
      },
      {
        layer: "back",
        variant: "pearl",
        core: "g2-core-pink",
        glow: "rgba(251, 196, 216, 0.88)",
        spark: "#fbc4d8",
        label: "Pearl blush tulip",
        x: "87%",
        bottom: "10%",
        bottomDt: "11%",
        h: "35dvh",
        hDt: "40dvh",
        tilt: "12deg",
        z: 1,
        swayDur: "6.6s",
        swayDelay: "-1.7s",
        swayAmp: "2.4deg",
        bloomDelay: "0.52s",
        note: 698.46
      },
      // Front row
      {
        layer: "front",
        variant: "rose",
        core: "g2-core-pink",
        glow: "rgba(244, 154, 191, 0.9)",
        spark: "#f49abf",
        label: "Rose pink tulip",
        x: "23%",
        bottom: "6%",
        bottomDt: "6%",
        h: "41dvh",
        hDt: "45dvh",
        tilt: "-7deg",
        z: 4,
        swayDur: "5.3s",
        swayDelay: "-0.8s",
        swayAmp: "2.1deg",
        bloomDelay: "0.56s",
        note: 554.37
      },
      {
        layer: "front",
        variant: "blush",
        core: "g2-core-pink",
        glow: "rgba(255, 200, 222, 0.95)",
        spark: "#ffd8e7",
        label: "Blush centerpiece tulip",
        x: "50%",
        bottom: "6%",
        bottomDt: "6%",
        h: "45dvh",
        hDt: "50dvh",
        tilt: "0deg",
        z: 6,
        swayDur: "5.9s",
        swayDelay: "0s",
        swayAmp: "1.5deg",
        bloomDelay: "0.14s",
        note: 783.99
      },
      {
        layer: "front",
        variant: "berry",
        core: "g2-core-pink",
        glow: "rgba(236, 138, 181, 0.9)",
        spark: "#ec8ab5",
        label: "Berry rose tulip",
        x: "77%",
        bottom: "6%",
        bottomDt: "6%",
        h: "41dvh",
        hDt: "45dvh",
        tilt: "7deg",
        z: 4,
        swayDur: "5.5s",
        swayDelay: "-1.5s",
        swayAmp: "2.1deg",
        bloomDelay: "0.62s",
        note: 622.25
      }
    ];

    function buildTulipMarkup(t) {
      return `
        <div class="tulip-slot"
             data-note="${t.note}"
             data-spark="${t.spark}"
             style="--x:${t.x}; --bottom:${t.bottom}; --bottom-dt:${t.bottomDt}; --h:${t.h}; --h-dt:${t.hDt}; --z:${t.z}; --tilt:${t.tilt}; --sway-dur:${t.swayDur}; --sway-delay:${t.swayDelay}; --sway-amp:${t.swayAmp}; --bloom-delay:${t.bloomDelay}; --flower-glow:${t.glow};">
          <div class="tulip-tilt">
            <div class="tulip-sway">
              <div class="tulip-nod">
                <svg class="tulip-svg" viewBox="0 0 120 260" aria-hidden="false">
                  <!-- Stem -->
                  <path class="t-stem" pathLength="100"
                    d="M60 260 C62 214, 57 166, 60 100"
                    fill="none" stroke="url(#g2-stem-grad)" stroke-width="5.6" stroke-linecap="round" />
                  <path class="t-stem-hi" pathLength="100"
                    d="M58.5 256 C60.2 214, 55.6 168, 58.6 102"
                    fill="none" stroke="url(#g2-stem-hi)" stroke-width="1.6" stroke-linecap="round" />

                  <!-- Leaves -->
                  <path class="t-leaf"
                    d="M59 242 C34 226, 16 190, 22 146 C35 162, 50 186, 59 218 Z"
                    fill="url(#g2-leaf-left)" opacity="0.96" />
                  <path class="t-leaf"
                    d="M61 232 C84 214, 102 182, 98 140 C83 158, 70 184, 61 212 Z"
                    fill="url(#g2-leaf-right)" opacity="0.94" />

                  <!-- Bloom Head -->
                  <g class="t-head">
                    <circle class="t-glow" cx="60" cy="68" r="42" fill="url(#${t.core})" />

                    <!-- Back inner petal -->
                    <path d="M60 104 C38 96, 36 52, 60 24 C84 52, 82 96, 60 104 Z"
                      fill="url(#g2-${t.variant}-back)" />

                    <!-- Outer left petal -->
                    <path class="t-petal-ol"
                      d="M60 106 C32 102, 18 72, 30 34 C46 42, 57 68, 60 106 Z"
                      fill="url(#g2-${t.variant}-side)" />

                    <!-- Outer right petal -->
                    <path class="t-petal-or"
                      d="M60 106 C88 102, 102 72, 90 34 C74 42, 63 68, 60 106 Z"
                      fill="url(#g2-${t.variant}-side)" />

                    <!-- Center front petal -->
                    <path d="M60 107 C38 100, 34 62, 52 29 C56 22, 64 22, 68 29 C86 62, 82 100, 60 107 Z"
                      fill="url(#g2-${t.variant}-front)" />

                    <!-- Soft rim highlight -->
                    <path d="M51 35 C55 27, 65 27, 69 35"
                      fill="none" stroke="rgba(255, 248, 252, 0.52)" stroke-width="1.4" stroke-linecap="round" />

                    <!-- Calyx cup -->
                    <path d="M51 104 Q60 112 69 104 Q65 98 60 98 Q55 98 51 104 Z"
                      fill="url(#g2-calyx)" />
                  </g>

                  <!-- Invisible tap hitbox -->
                  <ellipse class="tulip-hit-box" cx="60" cy="68" rx="36" ry="48"
                    role="button" tabindex="0" aria-label="Tap ${t.label} to wake its glow" />
                </svg>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    function buildGrass() {
      if (!bladesLayer) return;
      const makeBlades = (count, minH, maxH, colors) => {
        let paths = "";
        for (let i = 0; i < count; i++) {
          const x = (i / (count - 1)) * 1220 - 10;
          const h = minH + Math.random() * (maxH - minH);
          const lean = (Math.random() - 0.5) * 34;
          const w = 6 + Math.random() * 8;
          const color = colors[i % colors.length];
          paths += `<path d="M${(x - w).toFixed(1)} 164 Q${(x + lean * 0.45).toFixed(1)} ${(164 - h * 0.6).toFixed(1)} ${(x + lean).toFixed(1)} ${(164 - h).toFixed(1)} Q${(x + lean * 0.55 + w * 0.4).toFixed(1)} ${(164 - h * 0.55).toFixed(1)} ${(x + w).toFixed(1)} 164 Z" fill="${color}" />`;
        }
        return paths;
      };

      const groupA = makeBlades(42, 48, 128, ["#0d261d", "#14382b", "#102d22"]);
      const groupB = makeBlades(34, 34, 96, ["#164232", "#1e513e", "#0c221a"]);

      bladesLayer.innerHTML = `
        <svg class="blades-svg" viewBox="0 0 1200 160" preserveAspectRatio="none" aria-hidden="true">
          <g class="blade-group blade-group--a">${groupA}</g>
          <g class="blade-group blade-group--b">${groupB}</g>
        </svg>
      `;
    }

    function buildFireflies() {
      if (!firefliesLayer) return;
      const colors = [
        "rgba(255, 224, 158, 0.92)",
        "rgba(255, 212, 232, 0.88)",
        "rgba(216, 186, 255, 0.85)"
      ];
      let html = "";
      for (let i = 0; i < 18; i++) {
        const fx = (6 + Math.random() * 88).toFixed(1) + "%";
        const fy = (34 + Math.random() * 54).toFixed(1) + "%";
        const fs = (3 + Math.random() * 3.4).toFixed(1) + "px";
        const fc = colors[i % colors.length];
        const fdur = (6.5 + Math.random() * 5.5).toFixed(1) + "s";
        const fpulse = (2.6 + Math.random() * 2.4).toFixed(1) + "s";
        const fdelay = (-Math.random() * 6).toFixed(1) + "s";
        const fdx = ((Math.random() - 0.5) * 34).toFixed(0) + "px";
        const fdy = (12 + Math.random() * 26).toFixed(0) + "px";
        html += `<span class="firefly" style="--fx:${fx};--fy:${fy};--fs:${fs};--fc:${fc};--fdur:${fdur};--fpulse:${fpulse};--fdelay:${fdelay};--fdx:${fdx};--fdy:${fdy};"></span>`;
      }
      firefliesLayer.innerHTML = html;
    }

    function wakeTulip(slot, evt) {
      if (!slot) return;
      slot.classList.add("is-glowing");
      slot.classList.remove("is-nodding");
      void slot.offsetWidth;
      slot.classList.add("is-nodding");

      const rect = slot.getBoundingClientRect();
      const cx = evt && typeof evt.clientX === "number" && evt.clientX > 0 ? evt.clientX : rect.left + rect.width * 0.5;
      const cy = evt && typeof evt.clientY === "number" && evt.clientY > 0 ? evt.clientY : rect.top + rect.height * 0.25;
      Atmosphere.burstAt(cx, cy, slot.dataset.spark || "#ffd8e7", 12);
      AudioEngine.playChime(Number(slot.dataset.note) || 659.25);

      window.clearTimeout(slot._nodTimer);
      slot._nodTimer = window.setTimeout(() => {
        slot.classList.remove("is-nodding");
      }, 950);
    }

    function bindParallax() {
      if (!stage || prefersReducedMotion) return;
      const layers = $$("[data-parallax]", stage);
      let tx = 0;
      let ty = 0;
      let cx = 0;
      let cy = 0;
      let ticking = false;

      function apply() {
        cx += (tx - cx) * 0.08;
        cy += (ty - cy) * 0.08;
        layers.forEach((el) => {
          const depth = Number(el.dataset.parallax) || 0;
          el.style.transform = `translate3d(${(cx * depth).toFixed(2)}px, ${(cy * depth * 0.45).toFixed(2)}px, 0)`;
        });
        if (Math.abs(tx - cx) > 0.08 || Math.abs(ty - cy) > 0.08) {
          window.requestAnimationFrame(apply);
        } else {
          ticking = false;
        }
      }

      window.addEventListener(
        "pointermove",
        (e) => {
          const scene2 = $("#scene-2");
          if (!scene2 || !scene2.classList.contains("is-active")) return;
          tx = (e.clientX / window.innerWidth - 0.5) * -22;
          ty = (e.clientY / window.innerHeight - 0.5) * -14;
          if (!ticking) {
            ticking = true;
            window.requestAnimationFrame(apply);
          }
        },
        { passive: true }
      );
    }

    function build() {
      if (built || !stage) return;
      built = true;

      if (recipientEl) recipientEl.textContent = CONFIG.recipient;

      if (backLayer) {
        backLayer.innerHTML = TULIPS.filter((t) => t.layer === "back")
          .map(buildTulipMarkup)
          .join("");
      }
      if (frontLayer) {
        frontLayer.innerHTML = TULIPS.filter((t) => t.layer === "front")
          .map(buildTulipMarkup)
          .join("");
      }

      buildGrass();
      buildFireflies();

      stage.addEventListener("click", (e) => {
        const hit = e.target.closest(".tulip-hit-box");
        if (!hit) return;
        e.stopPropagation();
        wakeTulip(hit.closest(".tulip-slot"), e);
      });

      stage.addEventListener("keydown", (e) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        const hit = e.target.closest(".tulip-hit-box");
        if (!hit) return;
        e.preventDefault();
        wakeTulip(hit.closest(".tulip-slot"), null);
      });

      bindParallax();
    }

    function enter() {
      build();
      if (!stage) return;
      window.clearTimeout(bloomTimer);
      stage.classList.remove("is-blooming");
      window.requestAnimationFrame(() => {
        bloomTimer = window.setTimeout(() => {
          stage.classList.add("is-blooming");
        }, 60);
      });
    }

    function reset() {
      if (!stage) return;
      stage.classList.remove("is-blooming");
      $$(".tulip-slot.is-glowing", stage).forEach((el) => el.classList.remove("is-glowing"));
    }

    return { build, enter, reset };
  })();

  /* ==========================================================================
     4. SCENE 03 — THE PERSONAL FLOWER BOUQUET (Layered SVG + Interactive Pop)
     ========================================================================== */

  const BouquetScene = (() => {
    const stage = $("#bouquet-stage");
    const showcase = $("#bouquet-showcase");
    const wrap = $("#bouquet-svg-wrap");
    const motesLayer = $("#bouquet-motes");
    const whisper = $("#bouquet-whisper");

    let built = false;
    let revealTimer = null;
    let swapTimer = null;
    const defaultWhisper = whisper ? whisper.textContent : "Tap any flower to wake its glow";

    function buildRoseSVG(cx, cy, scale, palette, delay, message, note, auraId) {
      return `
        <g class="bq-bloom-reveal" style="--bq-delay:${delay};" transform="translate(${cx} ${cy}) scale(${scale})">
          <g class="bq-flower" role="button" tabindex="0"
             data-message="${message}" data-spark="${palette.spark}" data-note="${note}"
             aria-label="${message}">
            <circle class="bq-bloom-aura" cx="0" cy="0" r="46" fill="url(#${auraId})" />
            <circle class="bq-tap-ring" cx="0" cy="0" r="28" />
            <g class="bq-bloom-bounce">
              <!-- Outer petals -->
              <path d="M0 -30 C-18 -34 -32 -16 -24 2 C-16 14 0 10 0 10 C0 10 16 14 24 2 C32 -16 18 -34 0 -30 Z" fill="url(#${palette.outer})" />
              <path d="M-28 -8 C-34 10 -22 28 -4 26 C8 24 12 8 12 8 C12 8 -6 -6 -28 -8 Z" fill="url(#${palette.outer})" />
              <path d="M28 -8 C34 10 22 28 4 26 C-8 24 -12 8 -12 8 C-12 8 6 -6 28 -8 Z" fill="url(#${palette.outer})" />
              <path d="M-18 16 C-8 32 10 34 20 18 C24 8 10 -2 0 -2 C-10 -2 -24 6 -18 16 Z" fill="url(#${palette.mid})" />
              <!-- Mid swirl petals -->
              <path d="M0 -22 C-14 -24 -22 -10 -15 4 C-8 14 8 14 15 4 C22 -10 14 -24 0 -22 Z" fill="url(#${palette.mid})" />
              <path d="M-15 -2 C-17 12 -4 19 8 15 C16 12 16 -2 6 -8 C-2 -12 -14 -9 -15 -2 Z" fill="url(#${palette.inner})" />
              <!-- Inner bud spiral -->
              <path d="M-7 -6 C-11 2 -6 10 2 9 C10 8 12 -1 6 -7 C1 -12 -5 -10 -7 -6 Z" fill="${palette.core}" />
              <path d="M-4 -2 C-6 2 -2 6 2 5 C6 4 6 -1 2 -4 C-1 -5 -3 -4 -4 -2 Z" fill="none" stroke="rgba(255,248,250,0.62)" stroke-width="1.3" stroke-linecap="round" />
              <path d="M-14 -13 C-6 -20 7 -20 14 -12" fill="none" stroke="rgba(255,246,248,0.42)" stroke-width="1.3" stroke-linecap="round" />
            </g>
          </g>
        </g>
      `;
    }

    function buildBouquetTulipSVG(cx, cy, rot, scale, variant, delay, message, spark, note, auraId) {
      return `
        <g class="bq-bloom-reveal" style="--bq-delay:${delay};" transform="translate(${cx} ${cy}) rotate(${rot}) scale(${scale})">
          <g class="bq-flower" role="button" tabindex="0"
             data-message="${message}" data-spark="${spark}" data-note="${note}"
             aria-label="${message}">
            <circle class="bq-bloom-aura" cx="0" cy="-6" r="44" fill="url(#${auraId})" />
            <circle class="bq-tap-ring" cx="0" cy="-6" r="24" />
            <g class="bq-bloom-bounce">
              <!-- Back petal -->
              <path d="M0 30 C-22 22 -24 -22 0 -46 C24 -22 22 22 0 30 Z" fill="url(#g2-${variant}-back)" />
              <!-- Side petals -->
              <path d="M0 32 C-28 28 -40 -2 -26 -38 C-12 -30 -3 -4 0 32 Z" fill="url(#g2-${variant}-side)" />
              <path d="M0 32 C28 28 40 -2 26 -38 C12 -30 3 -4 0 32 Z" fill="url(#g2-${variant}-side)" />
              <!-- Front cupped petal -->
              <path d="M0 33 C-22 26 -24 -12 -8 -41 C-4 -47 4 -47 8 -41 C24 -12 22 26 0 33 Z" fill="url(#g2-${variant}-front)" />
              <!-- Specular edge highlight -->
              <path d="M-8 -36 C-3 -43 3 -43 8 -36" fill="none" stroke="rgba(255,250,253,0.56)" stroke-width="1.4" stroke-linecap="round" />
              <!-- Calyx -->
              <path d="M-8 31 Q0 38 8 31 Q4 26 0 26 Q-4 26 -8 31 Z" fill="url(#bq-calyx)" />
            </g>
          </g>
        </g>
      `;
    }

    function buildBabysBreath(cx, cy, s = 1) {
      const dots = [
        [0, 0, 3.6],
        [-11, -9, 3.0],
        [10, -12, 3.3],
        [-18, -2, 2.5],
        [18, -3, 2.7],
        [-4, -20, 2.8],
        [6, 10, 2.4]
      ];
      return `
        <g transform="translate(${cx} ${cy}) scale(${s})">
          <path d="M0 24 L0 -20 M0 8 L-12 -9 M0 6 L11 -12 M-7 -1 L-18 -2 M6 -1 L18 -3"
            fill="none" stroke="rgba(130, 178, 152, 0.72)" stroke-width="1.2" stroke-linecap="round" />
          ${dots
            .map(
              ([dx, dy, r]) =>
                `<circle cx="${dx}" cy="${dy}" r="${r + 2.2}" fill="rgba(255,244,248,0.22)" />
                 <circle cx="${dx}" cy="${dy}" r="${r}" fill="url(#bq-gypso)" />`
            )
            .join("")}
        </g>
      `;
    }

    function buildEucalyptus(x1, y1, x2, y2, flips = 1) {
      const mx = (x1 + x2) / 2;
      const my = (y1 + y2) / 2;
      return `
        <g>
          <path d="M${x1} ${y1} Q${mx - 8 * flips} ${my} ${x2} ${y2}"
            fill="none" stroke="#366754" stroke-width="2.1" stroke-linecap="round" />
          <ellipse cx="${x1 + (x2 - x1) * 0.34}" cy="${y1 + (y2 - y1) * 0.34}" rx="12" ry="7.5"
            transform="rotate(${-34 * flips} ${x1 + (x2 - x1) * 0.34} ${y1 + (y2 - y1) * 0.34})"
            fill="url(#bq-euca)" opacity="0.92" />
          <ellipse cx="${x1 + (x2 - x1) * 0.56}" cy="${y1 + (y2 - y1) * 0.56}" rx="11.5" ry="7"
            transform="rotate(${28 * flips} ${x1 + (x2 - x1) * 0.56} ${y1 + (y2 - y1) * 0.56})"
            fill="url(#bq-euca-soft)" opacity="0.9" />
          <ellipse cx="${x1 + (x2 - x1) * 0.78}" cy="${y1 + (y2 - y1) * 0.78}" rx="10" ry="6.2"
            transform="rotate(${-26 * flips} ${x1 + (x2 - x1) * 0.78} ${y1 + (y2 - y1) * 0.78})"
            fill="url(#bq-euca)" opacity="0.94" />
          <ellipse cx="${x2}" cy="${y2}" rx="8.5" ry="5.6"
            transform="rotate(${-14 * flips} ${x2} ${y2})"
            fill="url(#bq-euca-soft)" />
        </g>
      `;
    }

    function buildBouquetSVG() {
      if (!wrap) return;

      wrap.innerHTML = `
        <svg class="bouquet-svg" viewBox="0 0 420 500" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="A bouquet of blush, rose, and lavender tulips with garden roses wrapped in blush paper">
          <defs>
            <!-- Wrapping paper gradients -->
            <linearGradient id="bq-paper-back" x1="0.2" y1="0" x2="0.8" y2="1">
              <stop offset="0%" stop-color="#f7dde7" />
              <stop offset="52%" stop-color="#dfa9be" />
              <stop offset="100%" stop-color="#9e6480" />
            </linearGradient>
            <linearGradient id="bq-paper-wing-l" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#fdebf2" />
              <stop offset="55%" stop-color="#e3b1c5" />
              <stop offset="100%" stop-color="#aa708c" />
            </linearGradient>
            <linearGradient id="bq-paper-wing-r" x1="1" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#f9e2eb" />
              <stop offset="58%" stop-color="#dba4ba" />
              <stop offset="100%" stop-color="#9d6380" />
            </linearGradient>
            <linearGradient id="bq-tissue" x1="0.5" y1="0" x2="0.5" y2="1">
              <stop offset="0%" stop-color="#fff8fa" stop-opacity="0.92" />
              <stop offset="100%" stop-color="#f8d8e6" stop-opacity="0.56" />
            </linearGradient>
            <linearGradient id="bq-paper-front-l" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#fae5ed" />
              <stop offset="55%" stop-color="#e2afc3" />
              <stop offset="100%" stop-color="#a56a87" />
            </linearGradient>
            <linearGradient id="bq-paper-front-r" x1="1" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#f6dce6" />
              <stop offset="60%" stop-color="#d79eb5" />
              <stop offset="100%" stop-color="#965b78" />
            </linearGradient>
            <linearGradient id="bq-paper-cuff" x1="0.5" y1="0" x2="0.5" y2="1">
              <stop offset="0%" stop-color="#c387a2" />
              <stop offset="100%" stop-color="#7c4b66" />
            </linearGradient>

            <!-- Ribbon & rose-gold charm -->
            <linearGradient id="bq-ribbon-band" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stop-color="#a96b6f" />
              <stop offset="32%" stop-color="#efc6b3" />
              <stop offset="50%" stop-color="#fff1e8" />
              <stop offset="68%" stop-color="#e6b8a2" />
              <stop offset="100%" stop-color="#9d5f66" />
            </linearGradient>
            <linearGradient id="bq-ribbon-loop" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#f8dfd1" />
              <stop offset="48%" stop-color="#e6b59f" />
              <stop offset="100%" stop-color="#b47577" />
            </linearGradient>
            <linearGradient id="bq-gold-heart" x1="0.2" y1="0" x2="0.8" y2="1">
              <stop offset="0%" stop-color="#fff5eb" />
              <stop offset="48%" stop-color="#ecc0a9" />
              <stop offset="100%" stop-color="#ba7c7e" />
            </linearGradient>

            <!-- Foliage & stems -->
            <linearGradient id="bq-euca" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#6fa58e" />
              <stop offset="65%" stop-color="#3c6f5c" />
              <stop offset="100%" stop-color="#1e4034" />
            </linearGradient>
            <linearGradient id="bq-euca-soft" x1="1" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#87b9a2" />
              <stop offset="100%" stop-color="#2e5949" />
            </linearGradient>
            <linearGradient id="bq-calyx" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#63a581" />
              <stop offset="100%" stop-color="#1f4c38" />
            </linearGradient>
            <linearGradient id="bq-stem" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stop-color="#194230" />
              <stop offset="50%" stop-color="#3b8262" />
              <stop offset="100%" stop-color="#173b2b" />
            </linearGradient>
            <radialGradient id="bq-gypso" cx="40%" cy="35%" r="60%">
              <stop offset="0%" stop-color="#ffffff" />
              <stop offset="70%" stop-color="#ffeef4" />
              <stop offset="100%" stop-color="#efc6d8" />
            </radialGradient>

            <!-- Rose palettes -->
            <linearGradient id="bq-rose-p1-o" x1="0.5" y1="0" x2="0.5" y2="1">
              <stop offset="0%" stop-color="#ffe0ec" /><stop offset="100%" stop-color="#cf5d91" />
            </linearGradient>
            <linearGradient id="bq-rose-p1-m" x1="0.5" y1="0" x2="0.5" y2="1">
              <stop offset="0%" stop-color="#f79dc2" /><stop offset="100%" stop-color="#aa376c" />
            </linearGradient>
            <linearGradient id="bq-rose-p1-i" x1="0.5" y1="0" x2="0.5" y2="1">
              <stop offset="0%" stop-color="#dc6a9d" /><stop offset="100%" stop-color="#7c1d4c" />
            </linearGradient>

            <linearGradient id="bq-rose-c-o" x1="0.5" y1="0" x2="0.5" y2="1">
              <stop offset="0%" stop-color="#fff9f5" /><stop offset="100%" stop-color="#f3c1d2" />
            </linearGradient>
            <linearGradient id="bq-rose-c-m" x1="0.5" y1="0" x2="0.5" y2="1">
              <stop offset="0%" stop-color="#ffebf2" /><stop offset="100%" stop-color="#e595b4" />
            </linearGradient>
            <linearGradient id="bq-rose-c-i" x1="0.5" y1="0" x2="0.5" y2="1">
              <stop offset="0%" stop-color="#f5b8cf" /><stop offset="100%" stop-color="#c35b87" />
            </linearGradient>

            <linearGradient id="bq-rose-d-o" x1="0.5" y1="0" x2="0.5" y2="1">
              <stop offset="0%" stop-color="#f9bfd6" /><stop offset="100%" stop-color="#a83265" />
            </linearGradient>
            <linearGradient id="bq-rose-d-m" x1="0.5" y1="0" x2="0.5" y2="1">
              <stop offset="0%" stop-color="#e67aa7" /><stop offset="100%" stop-color="#841c4a" />
            </linearGradient>
            <linearGradient id="bq-rose-d-i" x1="0.5" y1="0" x2="0.5" y2="1">
              <stop offset="0%" stop-color="#c5497e" /><stop offset="100%" stop-color="#5d1033" />
            </linearGradient>

            <!-- Tap aura glows -->
            <radialGradient id="bq-aura-pink" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stop-color="#ffeef5" stop-opacity="0.95" />
              <stop offset="52%" stop-color="#f49abf" stop-opacity="0.46" />
              <stop offset="100%" stop-color="#f49abf" stop-opacity="0" />
            </radialGradient>
            <radialGradient id="bq-aura-lav" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stop-color="#f6ebff" stop-opacity="0.92" />
              <stop offset="52%" stop-color="#c9a7f5" stop-opacity="0.46" />
              <stop offset="100%" stop-color="#c9a7f5" stop-opacity="0" />
            </radialGradient>
          </defs>

          <!-- LAYER 1: BACK WRAPPING PAPER & TISSUE -->
          <g class="bq-layer-wrap-back">
            <!-- Center back sheet -->
            <path d="M126 112 Q210 56 294 112 L254 360 L166 360 Z" fill="url(#bq-paper-back)" />
            <!-- Left outer wing -->
            <path d="M174 356 L66 154 Q112 104 166 106 L210 342 Z" fill="url(#bq-paper-wing-l)" />
            <!-- Right outer wing -->
            <path d="M246 356 L354 154 Q308 104 254 106 L210 342 Z" fill="url(#bq-paper-wing-r)" />
            <!-- Delicate cream tissue ruffled peaks -->
            <path d="M98 168 Q128 118 164 134 Q188 88 214 116 Q240 86 264 134 Q296 118 322 168 L264 316 L156 316 Z"
              fill="url(#bq-tissue)" />
            <!-- Subtle crisp paper rim lines -->
            <path d="M68 156 Q112 106 164 108" fill="none" stroke="rgba(255,248,252,0.52)" stroke-width="1.3" />
            <path d="M352 156 Q308 106 256 108" fill="none" stroke="rgba(255,248,252,0.48)" stroke-width="1.3" />
          </g>

          <!-- LAYER 2: STEMS BUNDLE -->
          <g class="bq-layer-stems">
            <path d="M192 220 C196 310, 198 395, 186 474" fill="none" stroke="url(#bq-stem)" stroke-width="7.2" stroke-linecap="round" />
            <path d="M204 210 C205 310, 206 398, 201 478" fill="none" stroke="url(#bq-stem)" stroke-width="7.6" stroke-linecap="round" />
            <path d="M216 210 C215 310, 214 398, 219 478" fill="none" stroke="url(#bq-stem)" stroke-width="7.4" stroke-linecap="round" />
            <path d="M228 220 C224 310, 222 395, 234 472" fill="none" stroke="url(#bq-stem)" stroke-width="6.8" stroke-linecap="round" />
            <path d="M199 354 L182 470" fill="none" stroke="#183f2e" stroke-width="4.2" stroke-linecap="round" />
            <path d="M222 354 L238 468" fill="none" stroke="#1c4936" stroke-width="4.0" stroke-linecap="round" />
          </g>

          <!-- LAYER 3: EUCALYPTUS & FOLIAGE -->
          <g class="bq-layer-foliage">
            ${buildEucalyptus(188, 290, 92, 178, 1)}
            ${buildEucalyptus(232, 290, 328, 178, -1)}
            ${buildEucalyptus(198, 250, 134, 128, 1)}
            ${buildEucalyptus(222, 250, 286, 128, -1)}
            <!-- Rich inner tulip leaves -->
            <path d="M180 302 C142 260, 108 214, 100 176 C132 192, 162 228, 192 288 Z" fill="url(#bq-euca)" opacity="0.88" />
            <path d="M240 302 C278 260, 312 214, 320 176 C288 192, 258 228, 228 288 Z" fill="url(#bq-euca)" opacity="0.88" />
          </g>

          <!-- LAYER 4: BABY'S BREATH FILLERS -->
          <g class="bq-layer-fillers">
            ${buildBabysBreath(136, 152, 0.96)}
            ${buildBabysBreath(284, 150, 0.98)}
            ${buildBabysBreath(114, 232, 0.92)}
            ${buildBabysBreath(306, 230, 0.9)}
            ${buildBabysBreath(176, 132, 0.85)}
            ${buildBabysBreath(246, 132, 0.86)}
            ${buildBabysBreath(210, 200, 0.9)}
          </g>

          <!-- LAYER 5: 7 TULIPS + 3 LAYERED GARDEN ROSES -->
          <g class="bq-layer-blooms">
            <!-- Back arc tulips -->
            ${buildBouquetTulipSVG(134, 196, -24, 0.9, "lavender", "0.52s", "For the quiet calm you bring to my days.", "#cfb0f6", 523.25, "bq-aura-lav")}
            ${buildBouquetTulipSVG(286, 196, 24, 0.9, "pearl", "0.56s", "For your gentle grace that never tries too hard.", "#fbc4d8", 698.46, "bq-aura-pink")}
            ${buildBouquetTulipSVG(172, 162, -12, 0.96, "plum", "0.62s", "Every little thought of you turns into something soft.", "#d39be6", 587.33, "bq-aura-lav")}
            ${buildBouquetTulipSVG(248, 162, 12, 0.96, "orchid", "0.66s", "Because you deserve flowers for no reason at all.", "#d8a8f4", 659.25, "bq-aura-lav")}
            <!-- Center hero tulip -->
            ${buildBouquetTulipSVG(210, 146, 0, 1.06, "blush", "0.72s", "If I could pick one bloom for forever, it would still be you.", "#ffd8e7", 783.99, "bq-aura-pink")}
            <!-- Side tulips -->
            ${buildBouquetTulipSVG(146, 246, -28, 0.86, "rose", "0.78s", "A small pink promise to always cheer for your smile.", "#f49abf", 554.37, "bq-aura-pink")}
            ${buildBouquetTulipSVG(274, 246, 28, 0.86, "berry", "0.82s", "Some days feel brighter simply because you exist.", "#ec8ab5", 622.25, "bq-aura-pink")}

            <!-- 3 Foreground Layered Garden Roses -->
            ${buildRoseSVG(168, 256, 0.88, { outer: "bq-rose-p1-o", mid: "bq-rose-p1-m", inner: "bq-rose-p1-i", core: "#6d1741", spark: "#f79dc2" }, "0.88s", "Every word in here was placed with you in mind, Fatema.", 659.25, "bq-aura-pink")}
            ${buildRoseSVG(252, 256, 0.88, { outer: "bq-rose-d-o", mid: "bq-rose-d-m", inner: "bq-rose-d-i", core: "#560e2e", spark: "#f9bfd6" }, "0.94s", "For the warmth you leave behind long after a moment passes.", 698.46, "bq-aura-pink")}
            ${buildRoseSVG(210, 244, 0.98, { outer: "bq-rose-c-o", mid: "bq-rose-c-m", inner: "bq-rose-c-i", core: "#ba4f7b", spark: "#fff0f4" }, "1.02s", "This whole little bouquet is simply me saying: you matter deeply.", 783.99, "bq-aura-pink")}
          </g>

          <!-- LAYER 6: FRONT FOLDED BLUSH WRAPPING PAPER -->
          <g class="bq-layer-wrap-front">
            <!-- Lower handle skirt below ribbon -->
            <path d="M174 348 L156 436 Q210 450 264 436 L246 348 Z" fill="url(#bq-paper-cuff)" />
            <path d="M174 348 L156 436 Q182 443 206 444 L210 348 Z" fill="rgba(255, 224, 236, 0.22)" />
            <!-- Left diagonal front wrap -->
            <path d="M90 250 L174 352 L226 350 L214 294 Q146 276 90 250 Z" fill="url(#bq-paper-front-l)" />
            <!-- Right overlapping front wrap -->
            <path d="M330 250 L246 352 L192 352 L212 290 Q274 276 330 250 Z" fill="url(#bq-paper-front-r)" />
            <!-- Soft rim highlights on folds -->
            <path d="M92 252 Q146 278 212 294" fill="none" stroke="rgba(255, 248, 252, 0.56)" stroke-width="1.4" stroke-linecap="round" />
            <path d="M328 252 Q272 278 212 292" fill="none" stroke="rgba(255, 248, 252, 0.44)" stroke-width="1.2" stroke-linecap="round" />
          </g>

          <!-- LAYER 7: ROSE-GOLD SATIN RIBBON BOW & HEART CHARM -->
          <g class="bq-layer-ribbon">
            <!-- Waist band -->
            <rect x="169" y="341" width="82" height="15" rx="7.5" fill="url(#bq-ribbon-band)" />
            <!-- Flowing ribbon tails -->
            <path d="M204 355 C190 382, 166 404, 148 430 L165 426 L170 436 C188 408, 202 384, 210 356 Z"
              fill="url(#bq-ribbon-loop)" />
            <path d="M216 355 C230 382, 254 404, 272 430 L255 426 L250 436 C232 408, 218 384, 210 356 Z"
              fill="url(#bq-ribbon-loop)" />
            <!-- Bow left loop -->
            <path d="M206 348 C184 326, 142 320, 142 346 C142 368, 178 366, 206 352 Z"
              fill="url(#bq-ribbon-loop)" stroke="rgba(255,244,236,0.4)" stroke-width="0.9" />
            <path d="M198 349 C180 338, 156 338, 154 348" fill="none" stroke="rgba(122,60,72,0.34)" stroke-width="1.3" stroke-linecap="round" />
            <!-- Bow right loop -->
            <path d="M214 348 C236 326, 278 320, 278 346 C278 368, 242 366, 214 352 Z"
              fill="url(#bq-ribbon-loop)" stroke="rgba(255,244,236,0.4)" stroke-width="0.9" />
            <path d="M222 349 C240 338, 264 338, 266 348" fill="none" stroke="rgba(122,60,72,0.34)" stroke-width="1.3" stroke-linecap="round" />
            <!-- Center satin knot -->
            <rect x="199" y="338" width="22" height="21" rx="7" fill="url(#bq-ribbon-band)" />

            <!-- Hanging rose-gold heart charm -->
            <g class="bq-charm-sway">
              <line x1="210" y1="359" x2="210" y2="381" stroke="#f2ceb8" stroke-width="1.4" />
              <circle cx="210" cy="381" r="2.2" fill="#fff2e8" />
              <path d="M210 399 C202 392, 198 386, 203 382 C206 380, 209 382, 210 385 C211 382, 214 380, 217 382 C222 386, 218 392, 210 399 Z"
                fill="url(#bq-gold-heart)" stroke="rgba(255,248,242,0.68)" stroke-width="0.8" />
            </g>
          </g>
        </svg>
      `;
    }

    function buildMotes() {
      if (!motesLayer) return;
      const colors = [
        "rgba(255, 224, 236, 0.88)",
        "rgba(244, 154, 191, 0.82)",
        "rgba(201, 167, 245, 0.8)"
      ];
      let html = "";
      for (let i = 0; i < 18; i++) {
        const mx = (12 + Math.random() * 76).toFixed(1) + "%";
        const my = (28 + Math.random() * 58).toFixed(1) + "%";
        const ms = (2.6 + Math.random() * 3.2).toFixed(1) + "px";
        const mc = colors[i % colors.length];
        const mdur = (6.2 + Math.random() * 5.2).toFixed(1) + "s";
        const mdelay = (-Math.random() * 6).toFixed(1) + "s";
        const mdx = ((Math.random() - 0.5) * 32).toFixed(0) + "px";
        html += `<span class="bq-mote" style="--mx:${mx};--my:${my};--ms:${ms};--mc:${mc};--mdur:${mdur};--mdelay:${mdelay};--mdx:${mdx};"></span>`;
      }
      motesLayer.innerHTML = html;
    }

    function showWhisper(msg) {
      if (!whisper || !msg) return;
      window.clearTimeout(swapTimer);
      whisper.classList.add("is-swapping");
      swapTimer = window.setTimeout(() => {
        whisper.textContent = msg;
        whisper.classList.add("is-message");
        whisper.classList.remove("is-swapping");
      }, 220);
    }

    function popFlower(el, evt) {
      if (!el) return;
      el.classList.remove("is-popping");
      void el.offsetWidth;
      el.classList.add("is-popping");

      const rect = el.getBoundingClientRect();
      const cx = evt && typeof evt.clientX === "number" && evt.clientX > 0 ? evt.clientX : rect.left + rect.width * 0.5;
      const cy = evt && typeof evt.clientY === "number" && evt.clientY > 0 ? evt.clientY : rect.top + rect.height * 0.45;
      Atmosphere.burstAt(cx, cy, el.dataset.spark || "#ffd8e7", 14);
      AudioEngine.playChime(Number(el.dataset.note) || 783.99);
      showWhisper(el.dataset.message);

      window.clearTimeout(el._popTimer);
      el._popTimer = window.setTimeout(() => {
        el.classList.remove("is-popping");
      }, 880);
    }

    function build() {
      if (built || !wrap) return;
      built = true;
      buildBouquetSVG();
      buildMotes();

      wrap.addEventListener("click", (e) => {
        const flower = e.target.closest(".bq-flower");
        if (!flower) return;
        e.stopPropagation();
        popFlower(flower, e);
      });

      wrap.addEventListener("keydown", (e) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        const flower = e.target.closest(".bq-flower");
        if (!flower) return;
        e.preventDefault();
        popFlower(flower, null);
      });
    }

    function enter() {
      build();
      if (!stage || !showcase) return;
      window.clearTimeout(revealTimer);
      stage.classList.remove("is-revealed");
      showcase.classList.remove("is-revealed");
      window.requestAnimationFrame(() => {
        revealTimer = window.setTimeout(() => {
          stage.classList.add("is-revealed");
          showcase.classList.add("is-revealed");
        }, 60);
      });
    }

    function reset() {
      if (stage) stage.classList.remove("is-revealed");
      if (showcase) showcase.classList.remove("is-revealed");
      if (whisper) {
        whisper.classList.remove("is-message", "is-swapping");
        whisper.textContent = defaultWhisper;
      }
    }

    return { build, enter, reset };
  })();

  /* ==========================================================================
     5. SCENE NAVIGATION MANAGER (Scenes 01–06)
     ========================================================================== */

  const SceneManager = (() => {
    const scenes = $$(".scene");
    const dots = $$(".progress-dot");
    const chapterNum = $("#chapter-num");
    const chapterLabel = $("#chapter-label");
    const veil = $("#transition-veil");

    let current = 1;
    let isTransitioning = false;

    function updateHUD(num) {
      const target = scenes.find((s) => Number(s.dataset.scene) === num);
      if (chapterNum) chapterNum.textContent = String(num).padStart(2, "0");
      if (chapterLabel && target) chapterLabel.textContent = target.dataset.title || "";

      dots.forEach((dot) => {
        const isAct = Number(dot.dataset.goScene) === num;
        dot.classList.toggle("is-active", isAct);
        if (isAct) dot.setAttribute("aria-current", "step");
        else dot.removeAttribute("aria-current");
      });
    }

    function runSceneHook(num) {
      if (num === 2) GardenScene.enter();
      if (num === 3) BouquetScene.enter();
    }

    function goToScene(num) {
      const targetNum = Number(num);
      if (
        isTransitioning ||
        !Number.isFinite(targetNum) ||
        targetNum < 1 ||
        targetNum > CONFIG.totalScenes ||
        targetNum === current
      ) {
        return;
      }

      const prevEl = scenes.find((s) => Number(s.dataset.scene) === current);
      const nextEl = scenes.find((s) => Number(s.dataset.scene) === targetNum);
      if (!nextEl) return;

      isTransitioning = true;
      if (veil && !prefersReducedMotion) veil.classList.add("is-flashing");

      if (prevEl) {
        prevEl.classList.remove("is-active");
        prevEl.classList.add("is-leaving");
        prevEl.setAttribute("aria-hidden", "true");
      }

      nextEl.classList.remove("is-leaving");
      nextEl.classList.add("is-active");
      nextEl.setAttribute("aria-hidden", "false");

      current = targetNum;
      updateHUD(targetNum);
      runSceneHook(targetNum);

      window.setTimeout(() => {
        if (prevEl) prevEl.classList.remove("is-leaving");
        if (veil) veil.classList.remove("is-flashing");
        isTransitioning = false;
      }, prefersReducedMotion ? 100 : CONFIG.transitionMs);
    }

    function replay() {
      GardenScene.reset();
      BouquetScene.reset();
      goToScene(1);
    }

    function init() {
      const recEl = $("#recipient-name");
      const sigEl = $("#sender-signature");
      if (recEl) recEl.textContent = CONFIG.recipient;
      if (sigEl) sigEl.textContent = `by ${CONFIG.sender}`;

      // Pre-build Scenes 2 & 3 so switching feels instant
      GardenScene.build();
      BouquetScene.build();

      const btnEnter = $("#btn-enter");
      if (btnEnter) {
        btnEnter.addEventListener("click", (e) => {
          const rect = btnEnter.getBoundingClientRect();
          Atmosphere.burstAt(rect.left + rect.width / 2, rect.top + rect.height / 2, "#ffd8e7", 14);
          if (!AudioEngine.isPlaying()) AudioEngine.start();
          goToScene(2);
          e.stopPropagation();
        });
      }

      document.addEventListener("click", (e) => {
        const goBtn = e.target.closest("[data-go-scene]");
        if (goBtn) {
          goToScene(goBtn.dataset.goScene);
          return;
        }
        const replayBtn = e.target.closest('[data-action="replay"]');
        if (replayBtn) {
          replay();
        }
      });

      window.addEventListener("keydown", (e) => {
        if (e.target.matches("input, textarea")) return;
        if (e.key === "ArrowRight") goToScene(current + 1);
        if (e.key === "ArrowLeft") goToScene(current - 1);
      });

      updateHUD(1);
    }

    return { init, goToScene, replay, getCurrent: () => current };
  })();

  /* ==========================================================================
     6. BOOT
     ========================================================================== */

  function boot() {
    Atmosphere.init();
    AudioEngine.init();
    SceneManager.init();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }

  window.GardenApp = {
    goToScene: SceneManager.goToScene,
    replay: SceneManager.replay
  };
})();