/* ==========================================================================
   A GARDEN MADE OF YOU — FOUNDATION ENGINE (STEP 1)
   Modular architecture prepared for Steps 2–6:
     - CONFIG               (Single place to edit names, letter, timings)
     - AtmosphereCanvas     (Stars, dust, drifting petals, surge, tap hearts)
     - AmbientAudioEngine   (Web Audio romantic pad + optional MP3 drop-in)
     - SceneManager         (6-scene state machine + lifecycle hooks + replay)
   ========================================================================== */

(function () {
  'use strict';

  /* ------------------------------------------------------------------------
     1. EDITABLE CONFIGURATION
     Personalize copy, audio, and timings here without digging through markup.
     ------------------------------------------------------------------------ */
  const CONFIG = {
    recipient: 'Fatema',
    sender: 'Rifat',
    projectTitle: 'A Garden Made of You',

    sceneTitles: {
      1: 'Prologue',
      2: 'Garden',
      3: 'Bouquet',
      4: 'Letter',
      5: 'Memories',
      6: 'Finale'
    },

    // Ready for Step 4 (3D Love Letter)
    letter: {
      salutation: 'Dear Fatema,',
      paragraphs: [
        'I wanted to create something a little different for you.',
        'Not something expensive, not something ordinary, but something made with time, thought, and a little bit of imagination.',
        'Every flower in this little garden represents a small wish for you.',
        'I hope your days are filled with happiness, your smile never loses its magic, and life always gives you reasons to feel beautiful.',
        'I may not always have the perfect words, but I hope this little surprise says something that words sometimes cannot.',
        'You deserve beautiful things.'
      ],
      closing: 'With warmth and affection,',
      signature: 'Rifat'
    },

    // Ready for Step 5 (Memory of a Feeling)
    memories: {
      flower: { title: 'A little beauty.', message: 'Like finding a quiet bloom in the middle of an ordinary day.' },
      star: { title: 'A little hope.', message: 'Soft light that stays steady even across the quietest nights.' },
      heart: { title: 'A little affection.', message: 'Gentle warmth sent without asking for anything in return.' }
    },

    audio: {
      // Optional: place an .mp3 inside assets/ and set e.g. 'assets/music.mp3'.
      // Leave blank ('') to use the built-in romantic Web Audio ambient pad.
      customSrc: '',
      defaultVolume: 0.38
    },

    atmosphere: {
      desktopStars: 135,
      mobileStars: 78,
      desktopDust: 26,
      mobileDust: 14,
      desktopPetals: 14,
      mobilePetals: 9
    },

    timings: {
      transitionMs: 920
    }
  };

  /* ------------------------------------------------------------------------
     Shared Utilities & Device Profile
     ------------------------------------------------------------------------ */
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isCompactDevice = () =>
    window.innerWidth < 600 || (typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 4);

  /* ------------------------------------------------------------------------
     2. ATMOSPHERE CANVAS ENGINE
     Single GPU-friendly canvas loop driving stars, ambient bokeh dust,
     procedural rose petals, transition flares, and delicate tap hearts.
     ------------------------------------------------------------------------ */
  const AtmosphereCanvas = {
    canvas: null,
    ctx: null,
    width: 0,
    height: 0,
    dpr: 1,
    rafId: null,
    lastTime: 0,
    isRunning: false,

    stars: [],
    dust: [],
    petals: [],
    hearts: [],

    surgeEnergy: 0, // Smooth 0..1 glow & drift intensity during transitions
    sceneMood: 1,

    init() {
      this.canvas = document.getElementById('atmosphere-canvas');
      if (!this.canvas) return;
      this.ctx = this.canvas.getContext('2d', { alpha: true });

      this.resize(true);
      this.seedParticles();

      window.addEventListener('resize', () => this.resize(false), { passive: true });
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          this.stop();
        } else if (!prefersReducedMotion) {
          this.start();
        }
      });

      // Delicate heart sparks on gentle background tap/click
      document.addEventListener('pointerdown', (e) => {
        if (e.target.closest('button, input, .volume-popover, .progress-nav')) return;
        this.burstHearts(e.clientX, e.clientY, 3);
      }, { passive: true });

      if (prefersReducedMotion) {
        this.drawStaticFrame();
      } else {
        this.start();
      }
    },

    resize(forceReseed) {
      const nextW = window.innerWidth;
      const nextH = window.innerHeight;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);

      // Ignore tiny mobile URL-bar height micro-shifts to avoid jarring flashes
      if (!forceReseed && nextW === this.width && Math.abs(nextH - this.height) < 110) {
        return;
      }

      this.width = nextW;
      this.height = nextH;
      this.canvas.width = Math.round(nextW * this.dpr);
      this.canvas.height = Math.round(nextH * this.dpr);
      this.canvas.style.width = `${nextW}px`;
      this.canvas.style.height = `${nextH}px`;
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

      if (forceReseed) {
        this.seedParticles();
      } else if (prefersReducedMotion) {
        this.drawStaticFrame();
      }
    },

    seedParticles() {
      const compact = isCompactDevice();
      const starCount = compact ? CONFIG.atmosphere.mobileStars : CONFIG.atmosphere.desktopStars;
      const dustCount = compact ? CONFIG.atmosphere.mobileDust : CONFIG.atmosphere.desktopDust;
      const petalCount = compact ? CONFIG.atmosphere.mobilePetals : CONFIG.atmosphere.desktopPetals;

      const starPalette = [
        '255, 240, 231', // warm cream
        '255, 216, 231', // blush
        '201, 167, 245', // lavender
        '244, 154, 191'  // soft pink
      ];

      this.stars = Array.from({ length: starCount }, () => ({
        nx: Math.random(),
        ny: Math.random(),
        r: Math.random() * 1.45 + 0.35,
        baseAlpha: Math.random() * 0.55 + 0.25,
        phase: Math.random() * Math.PI * 2,
        speed: Math.random() * 1.2 + 0.45,
        color: starPalette[Math.floor(Math.random() * starPalette.length)],
        sparkle: Math.random() > 0.87
      }));

      this.dust = Array.from({ length: dustCount }, () => ({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        r: Math.random() * 3.2 + 1.2,
        vx: (Math.random() - 0.5) * 8,
        vy: -(Math.random() * 9 + 4),
        alpha: Math.random() * 0.24 + 0.08,
        phase: Math.random() * Math.PI * 2,
        color: Math.random() > 0.45 ? '244, 154, 191' : '201, 167, 245'
      }));

      this.petals = Array.from({ length: petalCount }, () => this.createPetal(true));
    },

    createPetal(randomY = false) {
      const palette = [
        { fill: 'rgba(244, 154, 191, 0.56)', edge: 'rgba(255, 216, 231, 0.42)' },
        { fill: 'rgba(255, 200, 222, 0.48)', edge: 'rgba(255, 240, 231, 0.36)' },
        { fill: 'rgba(209, 160, 238, 0.44)', edge: 'rgba(244, 210, 250, 0.32)' }
      ];
      const shade = palette[Math.floor(Math.random() * palette.length)];

      return {
        x: Math.random() * (this.width + 80) - 40,
        y: randomY ? Math.random() * this.height : -24 - Math.random() * 60,
        size: Math.random() * 6.5 + 5.2,
        vy: Math.random() * 20 + 14,
        vx: (Math.random() - 0.38) * 14,
        swayAmp: Math.random() * 18 + 10,
        swaySpeed: Math.random() * 0.85 + 0.45,
        phase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.85,
        flipPhase: Math.random() * Math.PI * 2,
        flipSpeed: Math.random() * 1.4 + 0.7,
        shade
      };
    },

    setMood(sceneNumber) {
      this.sceneMood = sceneNumber;
    },

    triggerSurge(strength = 1) {
      if (prefersReducedMotion) return;
      this.surgeEnergy = Math.min(1.25, Math.max(this.surgeEnergy, strength));

      // Release a delicate wave of drifting rose petals
      const extraCount = isCompactDevice() ? 5 : 8;
      for (let i = 0; i < extraCount; i++) {
        const p = this.createPetal(false);
        p.x = this.width * (0.15 + Math.random() * 0.7);
        p.y = this.height * (0.2 + Math.random() * 0.55);
        p.vy = -(Math.random() * 18 + 6); // brief float upward before gravity settles
        p.tempBoost = 1.4;
        this.petals.push(p);
      }

      // Trim surplus temporary petals so particle count stays bounded
      const maxPetals = (isCompactDevice() ? CONFIG.atmosphere.mobilePetals : CONFIG.atmosphere.desktopPetals) + 12;
      if (this.petals.length > maxPetals) {
        this.petals.splice(0, this.petals.length - maxPetals);
      }
    },

    burstHearts(x, y, count = 4) {
      if (prefersReducedMotion) return;
      for (let i = 0; i < count; i++) {
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.35;
        const speed = Math.random() * 28 + 26;
        this.hearts.push({
          x: x + (Math.random() - 0.5) * 12,
          y: y + (Math.random() - 0.5) * 10,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: Math.random() * 4.5 + 4.5,
          alpha: 0.9,
          life: 0,
          maxLife: Math.random() * 0.75 + 1.05,
          color: Math.random() > 0.45 ? '244, 154, 191' : '255, 216, 231'
        });
      }
    },

    start() {
      if (this.isRunning) return;
      this.isRunning = true;
      this.lastTime = performance.now();
      const tick = (now) => {
        if (!this.isRunning) return;
        const dt = Math.min((now - this.lastTime) / 1000, 0.05);
        this.lastTime = now;
        this.render(now / 1000, dt);
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    },

    stop() {
      this.isRunning = false;
      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    },

    drawStaticFrame() {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.width, this.height);
      this.stars.forEach((s) => {
        const x = s.nx * this.width;
        const y = s.ny * this.height;
        ctx.fillStyle = `rgba(${s.color}, ${s.baseAlpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x, y, s.r, 0, Math.PI * 2);
        ctx.fill();
      });
    },

    render(time, dt) {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.width, this.height);

      // Decay transition starflare smoothly
      if (this.surgeEnergy > 0.001) {
        this.surgeEnergy *= Math.pow(0.24, dt);
      } else {
        this.surgeEnergy = 0;
      }

      const surge = this.surgeEnergy;

      // 1. Stars
      for (let i = 0; i < this.stars.length; i++) {
        const s = this.stars[i];
        const x = s.nx * this.width;
        const y = s.ny * this.height;
        const twinkle = 0.5 + 0.5 * Math.sin(time * s.speed + s.phase);
        const alpha = Math.min(1, s.baseAlpha * (0.55 + twinkle * 0.65) + surge * 0.48);
        const radius = s.r * (1 + surge * 0.38);

        ctx.fillStyle = `rgba(${s.color}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();

        // Soft cross-flare glint on select stars & during transitions
        if (s.sparkle && (twinkle > 0.72 || surge > 0.15)) {
          const flareLen = radius * (2.9 + surge * 2.4);
          const flareAlpha = (alpha * 0.48).toFixed(3);
          ctx.strokeStyle = `rgba(${s.color}, ${flareAlpha})`;
          ctx.lineWidth = 0.7;
          ctx.beginPath();
          ctx.moveTo(x - flareLen, y);
          ctx.lineTo(x + flareLen, y);
          ctx.moveTo(x, y - flareLen);
          ctx.lineTo(x, y + flareLen);
          ctx.stroke();
        }
      }

      // 2. Ambient Rising Dust / Bokeh
      for (let i = 0; i < this.dust.length; i++) {
        const d = this.dust[i];
        d.x += (d.vx + Math.sin(time * 0.5 + d.phase) * 5) * dt;
        d.y += d.vy * (1 + surge * 0.8) * dt;

        if (d.y < -12) {
          d.y = this.height + 12;
          d.x = Math.random() * this.width;
        }
        if (d.x < -12) d.x = this.width + 12;
        if (d.x > this.width + 12) d.x = -12;

        const glowAlpha = Math.min(0.65, d.alpha * (0.75 + 0.25 * Math.sin(time + d.phase)) + surge * 0.16);
        const grad = ctx.createRadialGradient(d.x, d.y, 0, d.x, d.y, d.r * 2.2);
        grad.addColorStop(0, `rgba(${d.color}, ${glowAlpha.toFixed(3)})`);
        grad.addColorStop(1, `rgba(${d.color}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r * 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Procedural Falling Rose Petals
      for (let i = this.petals.length - 1; i >= 0; i--) {
        const p = this.petals[i];
        const targetVy = 14 + (p.size - 5) * 2.1;

        if (p.tempBoost && p.vy < targetVy) {
          p.vy += 24 * dt; // gently curve back into falling drift
        }

        const breeze = Math.sin(time * p.swaySpeed + p.phase) * p.swayAmp;
        p.x += (p.vx + breeze) * dt;
        p.y += p.vy * (1 + surge * 0.3) * dt;
        p.rot += p.vRot * dt;

        if (p.y > this.height + 34 || p.x < -60 || p.x > this.width + 60) {
          if (this.petals.length > (isCompactDevice() ? CONFIG.atmosphere.mobilePetals : CONFIG.atmosphere.desktopPetals)) {
            this.petals.splice(i, 1);
            continue;
          }
          Object.assign(p, this.createPetal(false));
        }

        const flipScale = 0.45 + 0.55 * Math.abs(Math.cos(time * p.flipSpeed + p.flipPhase));
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.scale(1, flipScale);

        ctx.beginPath();
        ctx.moveTo(0, -p.size);
        ctx.bezierCurveTo(p.size * 0.92, -p.size * 0.55, p.size * 0.88, p.size * 0.72, 0, p.size);
        ctx.bezierCurveTo(-p.size * 0.88, p.size * 0.72, -p.size * 0.92, -p.size * 0.55, 0, -p.size);
        ctx.closePath();

        ctx.fillStyle = p.shade.fill;
        ctx.fill();
        ctx.strokeStyle = p.shade.edge;
        ctx.lineWidth = 0.6;
        ctx.stroke();
        ctx.restore();
      }

      // 4. Tap-Spawned Micro Hearts
      for (let i = this.hearts.length - 1; i >= 0; i--) {
        const h = this.hearts[i];
        h.life += dt;
        if (h.life >= h.maxLife) {
          this.hearts.splice(i, 1);
          continue;
        }
        const progress = h.life / h.maxLife;
        h.x += h.vx * dt;
        h.y += h.vy * dt;
        h.vy -= 10 * dt;
        h.vx *= 0.98;

        const alpha = (1 - progress) * h.alpha;
        const s = h.size * (0.85 + Math.sin(progress * Math.PI) * 0.35);

        ctx.save();
        ctx.translate(h.x, h.y);
        ctx.scale(s / 10, s / 10);
        ctx.beginPath();
        ctx.moveTo(0, 6);
        ctx.bezierCurveTo(-10, -2, -9, -10, -3, -10);
        ctx.bezierCurveTo(-0.5, -10, 0, -7.5, 0, -7.5);
        ctx.bezierCurveTo(0, -7.5, 0.5, -10, 3, -10);
        ctx.bezierCurveTo(9, -10, 10, -2, 0, 6);
        ctx.closePath();
        ctx.fillStyle = `rgba(${h.color}, ${alpha.toFixed(3)})`;
        ctx.fill();
        ctx.restore();
      }
    }
  };

  /* ------------------------------------------------------------------------
     3. AMBIENT AUDIO ENGINE
     Synthesizes a soft, warm romantic piano/pad progression via Web Audio API.
     Never autoplays; starts only on explicit user interaction.
     Supports seamless custom .mp3 drop-in via CONFIG.audio.customSrc.
     ------------------------------------------------------------------------ */
  const AmbientAudioEngine = {
    ctx: null,
    masterGain: null,
    filter: null,
    delaySend: null,
    customAudio: null,
    usingCustom: false,

    isPlaying: false,
    userDisabled: false,
    volume: CONFIG.audio.defaultVolume,
    chordTimer: null,
    pluckTimer: null,
    chordIndex: 0,

    // Warm romantic chord loop: Fmaj7 -> Dm9 -> Bbmaj7 -> Csus4/C
    chords: [
      [174.61, 220.0, 261.63, 329.63, 440.0],
      [146.83, 220.0, 261.63, 329.63, 349.23],
      [116.54, 174.61, 220.0, 293.66, 392.0],
      [130.81, 196.0, 293.66, 329.63, 392.0]
    ],

    ui: {},

    init() {
      this.ui = {
        control: document.getElementById('audio-control'),
        toggleBtn: document.getElementById('audio-toggle'),
        stateText: document.getElementById('audio-state-text'),
        volToggle: document.getElementById('volume-toggle'),
        popover: document.getElementById('volume-popover'),
        slider: document.getElementById('volume-slider'),
        volValue: document.getElementById('volume-value'),
        volNote: document.getElementById('volume-note')
      };

      if (CONFIG.audio.customSrc) {
        this.customAudio = new Audio(CONFIG.audio.customSrc);
        this.customAudio.loop = true;
        this.customAudio.preload = 'none';
        this.customAudio.volume = this.volume;
        this.usingCustom = true;
        if (this.ui.volNote) this.ui.volNote.textContent = 'Custom soundtrack';
      }

      this.updateSliderUI(Math.round(this.volume * 100));

      this.ui.toggleBtn?.addEventListener('click', () => {
        if (this.isPlaying) {
          this.userDisabled = true;
          this.pause();
        } else {
          this.userDisabled = false;
          this.start();
        }
      });

      this.ui.volToggle?.addEventListener('click', (e) => {
        e.stopPropagation();
        this.togglePopover();
      });

      this.ui.slider?.addEventListener('input', (e) => {
        const pct = Number(e.target.value);
        this.setVolume(pct / 100);
        this.updateSliderUI(pct);
      });

      document.addEventListener('pointerdown', (e) => {
        if (!this.ui.popover || this.ui.popover.hidden) return;
        if (!e.target.closest('#audio-control')) {
          this.closePopover();
        }
      });

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && this.ui.popover && !this.ui.popover.hidden) {
          this.closePopover();
        }
      });
    },

    togglePopover() {
      if (!this.ui.popover) return;
      const willOpen = this.ui.popover.hidden;
      this.ui.popover.hidden = !willOpen;
      this.ui.volToggle?.setAttribute('aria-expanded', String(willOpen));
    },

    closePopover() {
      if (!this.ui.popover) return;
      this.ui.popover.hidden = true;
      this.ui.volToggle?.setAttribute('aria-expanded', 'false');
    },

    updateSliderUI(pct) {
      if (this.ui.slider) {
        this.ui.slider.value = String(pct);
        this.ui.slider.style.setProperty('--vol-pct', `${pct}%`);
      }
      if (this.ui.volValue) {
        this.ui.volValue.textContent = `${pct}%`;
      }
    },

    setVolume(val) {
      this.volume = Math.max(0, Math.min(1, val));
      if (this.usingCustom && this.customAudio) {
        this.customAudio.volume = this.volume;
      }
      if (this.ctx && this.masterGain && this.isPlaying) {
        this.masterGain.gain.setTargetAtTime(this.volume * 0.24, this.ctx.currentTime, 0.08);
      }
    },

    ensureContext() {
      if (this.ctx) return true;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;

      try {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.0001;

        this.filter = this.ctx.createBiquadFilter();
        this.filter.type = 'lowpass';
        this.filter.frequency.value = 760;
        this.filter.Q.value = 0.65;

        // Soft dreamy stereo shimmer delay
        const delay = this.ctx.createDelay(1.0);
        delay.delayTime.value = 0.44;
        const feedback = this.ctx.createGain();
        feedback.gain.value = 0.26;
        const delayWet = this.ctx.createGain();
        delayWet.gain.value = 0.24;

        this.filter.connect(this.masterGain);
        this.filter.connect(delay);
        delay.connect(feedback);
        feedback.connect(delay);
        delay.connect(delayWet);
        delayWet.connect(this.masterGain);

        this.masterGain.connect(this.ctx.destination);
        this.delaySend = this.filter;
        return true;
      } catch (_err) {
        return false;
      }
    },

    playPadChord() {
      if (!this.isPlaying || !this.ctx || !this.delaySend) return;
      const notes = this.chords[this.chordIndex % this.chords.length];
      const now = this.ctx.currentTime;
      const duration = 6.2;

      notes.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const env = this.ctx.createGain();

        osc.type = idx === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, now);
        osc.detune.setValueAtTime((idx % 2 === 0 ? -1 : 1) * (1.8 + idx * 0.6), now);

        const peak = idx === 0 ? 0.16 : 0.1;
        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(peak, now + 1.65);
        env.gain.setValueAtTime(peak * 0.85, now + duration - 2.3);
        env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

        osc.connect(env);
        env.connect(this.delaySend);
        osc.start(now);
        osc.stop(now + duration + 0.08);
      });

      this.chordIndex = (this.chordIndex + 1) % this.chords.length;
    },

    playSoftPluck() {
      if (!this.isPlaying || !this.ctx || !this.delaySend) return;
      const chord = this.chords[(this.chordIndex + this.chords.length - 1) % this.chords.length];
      const pick = chord[Math.floor(Math.random() * (chord.length - 1)) + 1] * 2;
      const now = this.ctx.currentTime;

      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(pick, now);

      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.055, now + 0.06);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);

      osc.connect(env);
      env.connect(this.delaySend);
      osc.start(now);
      osc.stop(now + 2.45);
    },

    start() {
      if (this.isPlaying) return;

      if (this.usingCustom && this.customAudio) {
        this.customAudio.volume = this.volume;
        this.customAudio.play()
          .then(() => {
            this.isPlaying = true;
            this.syncUI();
          })
          .catch(() => {
            // Gracefully fall back to Web Audio if custom file is absent/blocked
            this.usingCustom = false;
            if (this.ui.volNote) this.ui.volNote.textContent = 'Ambient piano pad';
            this.startSynth();
          });
        return;
      }

      this.startSynth();
    },

    startSynth() {
      if (!this.ensureContext()) return;
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }

      this.isPlaying = true;
      this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.masterGain.gain.setTargetAtTime(this.volume * 0.24, this.ctx.currentTime, 0.35);

      this.clearTimers();
      this.playPadChord();
      this.chordTimer = window.setInterval(() => this.playPadChord(), 5400);
      this.pluckTimer = window.setInterval(() => {
        if (Math.random() > 0.28) this.playSoftPluck();
      }, 2150);

      this.syncUI();
    },

    pause() {
      this.isPlaying = false;
      this.clearTimers();

      if (this.usingCustom && this.customAudio) {
        this.customAudio.pause();
      }
      if (this.ctx && this.masterGain) {
        this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
        this.masterGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.22);
      }

      this.syncUI();
    },

    clearTimers() {
      if (this.chordTimer !== null) {
        window.clearInterval(this.chordTimer);
        this.chordTimer = null;
      }
      if (this.pluckTimer !== null) {
        window.clearInterval(this.pluckTimer);
        this.pluckTimer = null;
      }
    },

    syncUI() {
      this.ui.control?.classList.toggle('is-playing', this.isPlaying);
      this.ui.toggleBtn?.setAttribute('aria-pressed', String(this.isPlaying));
      this.ui.toggleBtn?.setAttribute('aria-label', this.isPlaying ? 'Pause ambient music' : 'Play ambient music');
      if (this.ui.stateText) {
        this.ui.stateText.textContent = this.isPlaying ? 'On' : 'Sound';
      }
    }
  };

  /* ------------------------------------------------------------------------
     4. SCENE MANAGER
     Controls transitions across Scenes 01–06 with lifecycle hooks & replay.
     ------------------------------------------------------------------------ */
  const SceneManager = {
    current: 1,
    total: 6,
    isTransitioning: false,
    scenes: new Map(),
    dots: new Map(),
    hooks: new Map(),      // { onEnter(sceneNum), onExit(sceneNum) }
    resetCallbacks: [],    // Step 2–6 controllers register state resetters here

    ui: {
      chapterNum: null,
      chapterLabel: null,
      veil: null
    },

    init() {
      this.ui.chapterNum = document.getElementById('chapter-num');
      this.ui.chapterLabel = document.getElementById('chapter-label');
      this.ui.veil = document.getElementById('transition-veil');

      document.querySelectorAll('.scene[data-scene]').forEach((el) => {
        const num = Number(el.dataset.scene);
        this.scenes.set(num, el);
        const isStart = num === 1;
        el.setAttribute('aria-hidden', String(!isStart));
        if ('inert' in el) el.inert = !isStart;
      });

      document.querySelectorAll('.progress-dot[data-go-scene]').forEach((dot) => {
        this.dots.set(Number(dot.dataset.goScene), dot);
      });

      // Primary Scene 01 entrance button
      const enterBtn = document.getElementById('btn-enter');
      enterBtn?.addEventListener('click', () => {
        // Begin gentle music on first intentional gesture unless user muted it
        if (!AmbientAudioEngine.userDisabled && !AmbientAudioEngine.isPlaying) {
          AmbientAudioEngine.start();
        }
        this.goTo(2, { dramatic: true });
      });

      // All scene navigation buttons & progress dots
      document.addEventListener('click', (e) => {
        const targetBtn = e.target.closest('[data-go-scene]');
        if (targetBtn) {
          const target = Number(targetBtn.dataset.goScene);
          this.goTo(target);
          return;
        }
        const replayBtn = e.target.closest('[data-action="replay"]');
        if (replayBtn) {
          this.replay();
        }
      });

      // Optional desktop keyboard arrows
      document.addEventListener('keydown', (e) => {
        if (e.target.matches('input, textarea, select')) return;
        if (e.key === 'ArrowRight' && this.current < this.total) {
          this.goTo(this.current + 1);
        } else if (e.key === 'ArrowLeft' && this.current > 1) {
          this.goTo(this.current - 1);
        }
      });

      this.syncHUD();
    },

    registerHook(sceneNum, handlers) {
      this.hooks.set(sceneNum, handlers);
    },

    registerReset(fn) {
      if (typeof fn === 'function') this.resetCallbacks.push(fn);
    },

    goTo(targetNum, options = {}) {
      if (this.isTransitioning) return;
      if (!this.scenes.has(targetNum) || targetNum === this.current) return;

      const prevNum = this.current;
      const prevEl = this.scenes.get(prevNum);
      const nextEl = this.scenes.get(targetNum);
      if (!prevEl || !nextEl) return;

      this.isTransitioning = true;
      const dramatic = Boolean(options.dramatic);

      // Exit lifecycle hook
      this.hooks.get(prevNum)?.onExit?.(prevNum);

      // Visual transition flare on dramatic entry or replay
      if (dramatic) {
        AtmosphereCanvas.triggerSurge(1.1);
        this.flashVeil();
      } else {
        AtmosphereCanvas.triggerSurge(0.45);
      }

      prevEl.classList.remove('is-active');
      prevEl.classList.add('is-leaving');
      prevEl.setAttribute('aria-hidden', 'true');
      if ('inert' in prevEl) prevEl.inert = true;

      // Brief breath before unveiling next scene on dramatic transition
      const revealDelay = prefersReducedMotion ? 20 : dramatic ? 220 : 90;

      window.setTimeout(() => {
        this.current = targetNum;
        nextEl.classList.remove('is-leaving');
        nextEl.classList.add('is-active');
        nextEl.setAttribute('aria-hidden', 'false');
        if ('inert' in nextEl) nextEl.inert = false;

        AtmosphereCanvas.setMood(targetNum);
        this.syncHUD();
        this.hooks.get(targetNum)?.onEnter?.(targetNum);
      }, revealDelay);

      const lockDuration = prefersReducedMotion ? 160 : CONFIG.timings.transitionMs + (dramatic ? 180 : 0);
      window.setTimeout(() => {
        prevEl.classList.remove('is-leaving');
        this.isTransitioning = false;
      }, lockDuration);
    },

    replay() {
      this.resetCallbacks.forEach((fn) => {
        try {
          fn();
        } catch (_err) {
          // Keep replay resilient even if one scene module fails
        }
      });
      this.goTo(1, { dramatic: true });
    },

    flashVeil() {
      if (!this.ui.veil || prefersReducedMotion) return;
      this.ui.veil.classList.add('is-flashing');
      window.setTimeout(() => {
        this.ui.veil.classList.remove('is-flashing');
      }, 420);
    },

    syncHUD() {
      if (this.ui.chapterNum) {
        this.ui.chapterNum.textContent = String(this.current).padStart(2, '0');
      }
      if (this.ui.chapterLabel) {
        this.ui.chapterLabel.textContent = CONFIG.sceneTitles[this.current] || '';
      }

      this.dots.forEach((dot, num) => {
        const active = num === this.current;
        dot.classList.toggle('is-active', active);
        if (active) {
          dot.setAttribute('aria-current', 'step');
        } else {
          dot.removeAttribute('aria-current');
        }
      });
    }
  };

  /* ------------------------------------------------------------------------
     5. APPLY CONFIG NAMES & BOOTSTRAP
     ------------------------------------------------------------------------ */
  function hydrateIdentity() {
    const nameEl = document.getElementById('recipient-name');
    const sigEl = document.getElementById('sender-signature');
    if (nameEl) nameEl.textContent = CONFIG.recipient;
    if (sigEl) sigEl.textContent = `by ${CONFIG.sender}`;
    document.title = `${CONFIG.projectTitle} — For ${CONFIG.recipient}`;
  }

  function boot() {
    hydrateIdentity();
    AtmosphereCanvas.init();
    AmbientAudioEngine.init();
    SceneManager.init();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  // Expose clean namespace so Steps 2–6 can register modules seamlessly
  window.GardenApp = {
    CONFIG,
    AtmosphereCanvas,
    AmbientAudioEngine,
    SceneManager
  };
})();