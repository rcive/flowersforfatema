/* ==========================================================================
   3D MULTI-COLOR BOUQUET — bouquet3d.js
   Interactive Three.js r128 bouquet for Scene 03 (Fatema's Surprise)
   - Multi-color Roses, Tulips, Lilies, Peonies, Lavender & Eucalyptus
   - Kraft/Blush/Gold-trim wrapping cone + satin ribbon bow
   - Drag to orbit, pinch/scroll to zoom, tap a flower to inspect,
     Auto-spin toggle, Bloom/Pulse, Palette switch (Romantic / Sunset / Royal),
     and Reset view.
   ========================================================================== */

(function () {
  "use strict";

  if (typeof window.THREE === "undefined") return;
  const THREE = window.THREE;

  const PALETTES = {
    romantic: {
      name: "Romantic Blush",
      roses: [0xf48fb1, 0xec407a, 0xffcdd2, 0xe86f9c],
      tulips: [0xce93d8, 0xf48fb1, 0xffab91, 0xf8bbd0],
      lilies: [0xfff5f8, 0xfce4ec, 0xf3e5f5],
      peonies: [0xffb6c9, 0xe1bee7, 0xffd6e0],
      wrap: 0xf7e6e1,
      wrapTrim: 0xe6be8a,
      ribbon: 0xd46a92
    },
    sunset: {
      name: "Golden Sunset",
      roses: [0xff8a65, 0xff7043, 0xffcc80, 0xf06292],
      tulips: [0xffb74d, 0xffa726, 0xff8a80, 0xffe082],
      lilies: [0xfff8e1, 0xffecb3, 0xffe0b2],
      peonies: [0xffab91, 0xffccbc, 0xffd180],
      wrap: 0xf3e2cf,
      wrapTrim: 0xf0c26b,
      ribbon: 0xc95b48
    },
    royal: {
      name: "Midnight Orchid",
      roses: [0xba68c8, 0x9c27b0, 0xe1bee7, 0xec407a],
      tulips: [0x9575cd, 0x7986cb, 0xce93d8, 0xf48fb1],
      lilies: [0xf3e5f5, 0xe8eaf6, 0xffffff],
      peonies: [0xd1c4e9, 0xf8bbd0, 0xb39ddb],
      wrap: 0xeae2f6,
      wrapTrim: 0xd8b4fe,
      ribbon: 0x8e44ad
    }
  };

  const FLOWER_CAPTIONS = {
    rose: "গোলাপ — তোমার হাসির মতো নরম",
    tulip: "টিউলিপ — নিঃশব্দ ভালোবাসার প্রতীক",
    lily: "লিলি — পবিত্রতা আর শান্তির ছোঁয়া",
    peony: "পিওনি — পূর্ণতা আর কোমলতা",
    lavender: "ল্যাভেন্ডার — রাতের মিষ্টি সুবাস"
  };

  let canvas = null;
  let renderer = null;
  let scene = null;
  let camera = null;
  let bouquetGroup = null;
  let petalsGroup = null;
  let uiRoot = null;
  let toastEl = null;
  let hintEl = null;

  let isInitialized = false;
  let isActive = false;
  let rafId = null;
  let lastTime = 0;
  let toastTimer = null;

  // Orbit / Zoom state
  let targetRotY = 0.25;
  let targetRotX = 0.14;
  let currentRotY = 0.25;
  let currentRotX = 0.14;
  let targetDist = 8.4;
  let currentDist = 8.4;
  let autoSpin = true;
  let paletteKey = "romantic";
  let bloomBoost = 0;

  // Pointer drag + tap detection
  let isDragging = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let lastPointerX = 0;
  let lastPointerY = 0;
  let activePointers = new Map();
  let lastPinchDist = 0;

  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2();
  const inspectables = [];
  const floatingPetals = [];

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toastEl.classList.remove("is-visible");
    }, 2400);
  }

  function makePetalTexture(colorHex) {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext("2d");
    const col = new THREE.Color(colorHex);
    const r = Math.round(col.r * 255);
    const g = Math.round(col.g * 255);
    const b = Math.round(col.b * 255);

    const grad = ctx.createRadialGradient(64, 42, 6, 64, 68, 66);
    grad.addColorStop(0, `rgba(${Math.min(255, r + 48)}, ${Math.min(255, g + 44)}, ${Math.min(255, b + 44)}, 0.98)`);
    grad.addColorStop(0.65, `rgba(${r}, ${g}, ${b}, 0.95)`);
    grad.addColorStop(1, `rgba(${Math.max(0, r - 48)}, ${Math.max(0, g - 45)}, ${Math.max(0, b - 35)}, 0.92)`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);

    ctx.strokeStyle = "rgba(255,255,255,0.14)";
    ctx.lineWidth = 1.2;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(64, 118);
      ctx.quadraticCurveTo(64 + i * 12, 64, 64 + i * 20, 14);
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function makeWrapTexture(baseHex, trimHex) {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext("2d");
    const base = new THREE.Color(baseHex);
    const trim = new THREE.Color(trimHex);

    ctx.fillStyle = `#${base.getHexString()}`;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle paper grain
    for (let i = 0; i < 2400; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const a = Math.random() * 0.045;
      ctx.fillStyle = Math.random() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(60,30,45,${a})`;
      ctx.fillRect(x, y, 2, 2);
    }

    // Gold border along top rim (UV v=1 corresponds to y=0 in canvas)
    ctx.fillStyle = `#${trim.getHexString()}`;
    ctx.fillRect(0, 0, 512, 18);
    ctx.fillStyle = "rgba(255, 250, 235, 0.45)";
    ctx.fillRect(0, 4, 512, 4);

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createRose(colorHex, scale) {
    const group = new THREE.Group();
    const tex = makePetalTexture(colorHex);
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.46,
      metalness: 0.02,
      side: THREE.DoubleSide
    });

    const layers = [
      { count: 5, radius: 0.14, height: 0.24, tilt: 0.22, y: 0.08 },
      { count: 7, radius: 0.25, height: 0.28, tilt: 0.56, y: 0.03 },
      { count: 9, radius: 0.37, height: 0.26, tilt: 0.92, y: -0.02 }
    ];

    layers.forEach((layer, li) => {
      for (let i = 0; i < layer.count; i++) {
        const angle = (i / layer.count) * Math.PI * 2 + li * 0.45;
        const geo = new THREE.SphereGeometry(layer.radius, 14, 10, 0, Math.PI * 0.85, 0, Math.PI * 0.55);
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(
          Math.cos(angle) * layer.radius * 0.52,
          layer.y,
          Math.sin(angle) * layer.radius * 0.52
        );
        mesh.rotation.y = -angle + Math.PI * 0.5;
        mesh.rotation.x = layer.tilt;
        mesh.scale.set(1.05, 0.95, 0.65);
        mesh.castShadow = true;
        mesh.userData.flowerType = "rose";
        group.add(mesh);
        inspectables.push(mesh);
      }
    });

    group.scale.setScalar(scale);
    return group;
  }

  function createTulip(colorHex, scale) {
    const group = new THREE.Group();
    const tex = makePetalTexture(colorHex);
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.4,
      metalness: 0.02,
      side: THREE.DoubleSide
    });

    const count = 6;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (i % 2) * 0.12;
      const geo = new THREE.SphereGeometry(0.26, 12, 10, 0, Math.PI * 0.68, 0.15, Math.PI * 0.65);
      const mesh = new THREE.Mesh(geo, mat);
      const isOuter = i % 2 === 0;
      mesh.position.set(Math.cos(angle) * 0.12, isOuter ? 0.06 : 0.14, Math.sin(angle) * 0.12);
      mesh.rotation.y = -angle;
      mesh.rotation.z = isOuter ? -0.34 : -0.18;
      mesh.scale.set(0.88, 1.48, 0.72);
      mesh.castShadow = true;
      mesh.userData.flowerType = "tulip";
      group.add(mesh);
      inspectables.push(mesh);
    }

    group.scale.setScalar(scale);
    return group;
  }

  function createLily(colorHex, scale) {
    const group = new THREE.Group();
    const tex = makePetalTexture(colorHex);
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.38,
      side: THREE.DoubleSide
    });

    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const geo = new THREE.ConeGeometry(0.19, 0.68, 8, 1, true);
      geo.translate(0, 0.32, 0);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.y = angle;
      mesh.rotation.x = 0.92;
      mesh.scale.set(1.15, 1, 0.35);
      mesh.userData.flowerType = "lily";
      group.add(mesh);
      inspectables.push(mesh);
    }

    const stamenMat = new THREE.MeshStandardMaterial({ color: 0xf5b041, roughness: 0.6 });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.36, 6), stamenMat);
      st.position.set(Math.cos(a) * 0.07, 0.16, Math.sin(a) * 0.07);
      st.rotation.z = -Math.cos(a) * 0.35;
      st.rotation.x = Math.sin(a) * 0.35;
      group.add(st);
    }

    group.scale.setScalar(scale);
    return group;
  }

  function createPeony(colorHex, scale) {
    const group = new THREE.Group();
    const tex = makePetalTexture(colorHex);
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.5,
      side: THREE.DoubleSide
    });

    for (let i = 0; i < 16; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / 18);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const geo = new THREE.SphereGeometry(0.24, 10, 8, 0, Math.PI * 0.75, 0, Math.PI * 0.55);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(
        Math.sin(phi) * Math.cos(theta) * 0.22,
        Math.cos(phi) * 0.16 + 0.06,
        Math.sin(phi) * Math.sin(theta) * 0.22
      );
      mesh.lookAt(mesh.position.clone().multiplyScalar(2.4));
      mesh.userData.flowerType = "peony";
      group.add(mesh);
      inspectables.push(mesh);
    }

    group.scale.setScalar(scale);
    return group;
  }

  function createLavenderSprig(scale) {
    const group = new THREE.Group();
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x4d7c63, roughness: 0.75 });
    const budMat = new THREE.MeshStandardMaterial({ color: 0x9b72cf, roughness: 0.65 });

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.026, 1.45, 6), stemMat);
    stem.position.y = 0.7;
    group.add(stem);

    for (let i = 0; i < 7; i++) {
      const y = 0.85 + i * 0.11;
      const r = 0.085 - i * 0.008;
      const bud = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), budMat);
      bud.scale.set(1.2, 0.8, 1.2);
      bud.position.set((i % 2 === 0 ? 1 : -1) * 0.04, y, 0);
      bud.userData.flowerType = "lavender";
      group.add(bud);
      inspectables.push(bud);
    }

    group.scale.setScalar(scale);
    return group;
  }

  function makeWrapSheet(radiusTop, radiusBottom, height, arcAngle, mat) {
    const radialSegs = 28;
    const heightSegs = 6;
    const positions = [];
    const uvs = [];
    const indices = [];

    for (let iy = 0; iy <= heightSegs; iy++) {
      const v = iy / heightSegs;
      const y = (v - 0.5) * height;
      const r = THREE.MathUtils.lerp(radiusBottom, radiusTop, v);
      for (let ix = 0; ix <= radialSegs; ix++) {
        const u = ix / radialSegs;
        const theta = -arcAngle * 0.5 + u * arcAngle;
        positions.push(Math.sin(theta) * r, y, Math.cos(theta) * r);
        // UV fix: v directly maps bottom->top so gold border stays on the top edge
        uvs.push(u, v);
      }
    }

    for (let iy = 0; iy < heightSegs; iy++) {
      for (let ix = 0; ix < radialSegs; ix++) {
        const a = iy * (radialSegs + 1) + ix;
        const b = a + 1;
        const c = (iy + 1) * (radialSegs + 1) + ix;
        const d = c + 1;
        indices.push(a, b, d, a, d, c);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    return new THREE.Mesh(geo, mat);
  }

  function buildBouquet() {
    if (!bouquetGroup) return;
    while (bouquetGroup.children.length > 0) {
      bouquetGroup.remove(bouquetGroup.children[0]);
    }
    inspectables.length = 0;

    const pal = PALETTES[paletteKey] || PALETTES.romantic;

    // 1. Wrapping cone & bow
    const wrapMat = new THREE.MeshStandardMaterial({
      map: makeWrapTexture(pal.wrap, pal.wrapTrim),
      roughness: 0.78,
      metalness: 0.04,
      side: THREE.DoubleSide
    });

    const outerCone = makeWrapSheet(1.78, 0.24, 2.35, Math.PI * 1.48, wrapMat);
    outerCone.position.set(0, -1.35, 0.12);
    outerCone.rotation.x = 0.14;
    bouquetGroup.add(outerCone);

    const innerCone = makeWrapSheet(1.64, 0.2, 2.15, Math.PI * 1.32, wrapMat);
    innerCone.position.set(0, -1.24, -0.05);
    innerCone.rotation.x = -0.12;
    bouquetGroup.add(innerCone);

    // Ribbon & bow
    const ribbonMat = new THREE.MeshStandardMaterial({
      color: pal.ribbon,
      roughness: 0.36,
      metalness: 0.08
    });
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 0.22, 24, 1, true), ribbonMat);
    band.position.set(0, -1.48, 0.04);
    bouquetGroup.add(band);

    [-1, 1].forEach((dir) => {
      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.065, 10, 20), ribbonMat);
      loop.position.set(dir * 0.24, -1.48, 0.44);
      loop.scale.set(1.15, 0.72, 0.65);
      loop.rotation.y = dir * 0.35;
      bouquetGroup.add(loop);

      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.72, 0.02), ribbonMat);
      tail.position.set(dir * 0.2, -1.88, 0.46);
      tail.rotation.z = dir * 0.26;
      bouquetGroup.add(tail);
    });

    // 2. Stems & Eucalyptus leaves
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x2d5a43, roughness: 0.7 });
    const leafMat = new THREE.MeshStandardMaterial({
      color: 0x4f866b,
      roughness: 0.58,
      side: THREE.DoubleSide
    });

    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.CircleGeometry(0.32, 8), leafMat);
      leaf.scale.set(0.68, 1.35, 1);
      leaf.position.set(Math.cos(a) * 1.18, -0.05 + (i % 3) * 0.14, Math.sin(a) * 1.18);
      leaf.lookAt(Math.cos(a) * 2.5, 0.4, Math.sin(a) * 2.5);
      bouquetGroup.add(leaf);
    }

    // 3. Arranged blooms
    const placements = [
      // Center hero roses & peonies
      { kind: "peony", pos: [0, 0.92, 0.12], rot: [0.1, 0, 0], scale: 1.25 },
      { kind: "rose", pos: [-0.56, 0.78, 0.36], rot: [0.35, 0.4, 0.25], scale: 1.12 },
      { kind: "rose", pos: [0.58, 0.76, 0.32], rot: [0.32, -0.5, -0.25], scale: 1.12 },
      { kind: "rose", pos: [0.05, 0.62, 0.72], rot: [0.58, 0, 0], scale: 1.08 },
      { kind: "peony", pos: [-0.95, 0.46, 0.12], rot: [0.4, 0.8, 0.5], scale: 1.0 },
      { kind: "peony", pos: [0.96, 0.44, 0.08], rot: [0.4, -0.8, -0.5], scale: 1.0 },

      // Tulips
      { kind: "tulip", pos: [-0.38, 1.08, -0.28], rot: [-0.25, 0.5, 0.25], scale: 1.08 },
      { kind: "tulip", pos: [0.42, 1.06, -0.22], rot: [-0.22, -0.4, -0.22], scale: 1.08 },
      { kind: "tulip", pos: [-0.82, 0.72, -0.45], rot: [-0.35, 0.9, 0.42], scale: 0.96 },
      { kind: "tulip", pos: [0.84, 0.7, -0.42], rot: [-0.35, -0.9, -0.42], scale: 0.96 },

      // Lilies
      { kind: "lily", pos: [-0.72, 0.95, 0.62], rot: [0.55, 0.6, 0.35], scale: 0.92 },
      { kind: "lily", pos: [0.74, 0.92, 0.58], rot: [0.52, -0.6, -0.35], scale: 0.92 },
      { kind: "lily", pos: [0, 1.18, -0.62], rot: [-0.45, 0, 0], scale: 0.95 },

      // Lavender sprigs
      { kind: "lavender", pos: [-1.18, 0.28, 0.32], rot: [0.25, 0.5, 0.68], scale: 0.95 },
      { kind: "lavender", pos: [1.18, 0.28, 0.32], rot: [0.25, -0.5, -0.68], scale: 0.95 },
      { kind: "lavender", pos: [-0.55, 0.98, -0.78], rot: [-0.32, 0.4, 0.32], scale: 0.9 },
      { kind: "lavender", pos: [0.55, 0.98, -0.78], rot: [-0.32, -0.4, -0.32], scale: 0.9 }
    ];

    placements.forEach((p, idx) => {
      let flower = null;
      if (p.kind === "rose") {
        flower = createRose(pal.roses[idx % pal.roses.length], p.scale);
      } else if (p.kind === "tulip") {
        flower = createTulip(pal.tulips[idx % pal.tulips.length], p.scale);
      } else if (p.kind === "lily") {
        flower = createLily(pal.lilies[idx % pal.lilies.length], p.scale);
      } else if (p.kind === "peony") {
        flower = createPeony(pal.peonies[idx % pal.peonies.length], p.scale);
      } else {
        flower = createLavenderSprig(p.scale);
      }

      flower.position.set(p.pos[0], p.pos[1], p.pos[2]);
      flower.rotation.set(p.rot[0], p.rot[1], p.rot[2]);
      flower.userData.baseScale = p.scale;
      flower.userData.phase = idx * 0.65;
      bouquetGroup.add(flower);

      // Stem connecting to base
      const stemLen = Math.hypot(p.pos[0], p.pos[1] + 1.5, p.pos[2]);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, stemLen, 6), stemMat);
      stem.position.set(p.pos[0] * 0.5, (p.pos[1] - 1.5) * 0.5, p.pos[2] * 0.5);
      stem.lookAt(p.pos[0], p.pos[1], p.pos[2]);
      stem.rotateX(Math.PI * 0.5);
      bouquetGroup.add(stem);
    });
  }

  function buildFloatingPetals() {
    if (!petalsGroup) return;
    while (petalsGroup.children.length > 0) {
      petalsGroup.remove(petalsGroup.children[0]);
    }
    floatingPetals.length = 0;

    const pal = PALETTES[paletteKey] || PALETTES.romantic;
    const geo = new THREE.PlaneGeometry(0.18, 0.24);

    for (let i = 0; i < 28; i++) {
      const col = pal.roses[i % pal.roses.length];
      const mat = new THREE.MeshBasicMaterial({
        color: col,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.72
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(
        (Math.random() - 0.5) * 6.5,
        -2.5 + Math.random() * 6.2,
        (Math.random() - 0.5) * 4.5
      );
      mesh.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      petalsGroup.add(mesh);
      floatingPetals.push({
        mesh,
        vy: 0.28 + Math.random() * 0.35,
        vr: (Math.random() - 0.5) * 1.4,
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  function buildUI() {
    if (uiRoot) return;
    uiRoot = document.createElement("div");
    uiRoot.className = "b3d-ui";
    uiRoot.innerHTML = `
      <div class="b3d-toast" id="b3d-toast" role="status" aria-live="polite"></div>
      <div class="b3d-hint" id="b3d-hint">Drag to rotate · Pinch/scroll to zoom · Tap a bloom</div>
      <div class="b3d-pill" role="group" aria-label="3D Bouquet controls">
        <button type="button" class="b3d-btn is-on" id="b3d-spin">Auto-Spin</button>
        <span class="b3d-sep" aria-hidden="true"></span>
        <button type="button" class="b3d-btn" id="b3d-palette">Palette</button>
        <span class="b3d-sep" aria-hidden="true"></span>
        <button type="button" class="b3d-btn" id="b3d-bloom">Bloom</button>
        <span class="b3d-sep" aria-hidden="true"></span>
        <button type="button" class="b3d-btn" id="b3d-reset">Reset</button>
      </div>
    `;
    document.body.appendChild(uiRoot);

    toastEl = document.getElementById("b3d-toast");
    hintEl = document.getElementById("b3d-hint");

    const spinBtn = document.getElementById("b3d-spin");
    const palBtn = document.getElementById("b3d-palette");
    const bloomBtn = document.getElementById("b3d-bloom");
    const resetBtn = document.getElementById("b3d-reset");

    spinBtn.addEventListener("click", () => {
      autoSpin = !autoSpin;
      spinBtn.classList.toggle("is-on", autoSpin);
      showToast(autoSpin ? "Auto-spin ON" : "Auto-spin PAUSED");
    });

    const keys = Object.keys(PALETTES);
    palBtn.addEventListener("click", () => {
      const idx = (keys.indexOf(paletteKey) + 1) % keys.length;
      paletteKey = keys[idx];
      buildBouquet();
      buildFloatingPetals();
      showToast(`Palette: ${PALETTES[paletteKey].name}`);
    });

    bloomBtn.addEventListener("click", () => {
      bloomBoost = 1;
      showToast("ফুলগুলো আরও উজ্জ্বল হয়ে উঠল");
    });

    resetBtn.addEventListener("click", () => {
      targetRotY = 0.25;
      targetRotX = 0.14;
      targetDist = 8.4;
      autoSpin = true;
      spinBtn.classList.add("is-on");
      showToast("View reset");
    });
  }

  function resize() {
    if (!renderer || !camera) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }

  function inspectAt(clientX, clientY) {
    if (!camera || !inspectables.length) return;
    const rect = canvas.getBoundingClientRect();
    pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNDC, camera);
    const hits = raycaster.intersectObjects(inspectables, false);
    if (hits.length > 0) {
      const type = hits[0].object.userData.flowerType;
      if (type && FLOWER_CAPTIONS[type]) {
        showToast(FLOWER_CAPTIONS[type]);
      }
    }
  }

  function bindEvents() {
    if (!canvas) return;

    canvas.addEventListener("pointerdown", (e) => {
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      canvas.setPointerCapture(e.pointerId);
      if (hintEl) hintEl.classList.add("is-faded");

      if (activePointers.size === 1) {
        isDragging = true;
        dragStartX = lastPointerX = e.clientX;
        dragStartY = lastPointerY = e.clientY;
        canvas.classList.add("is-dragging");
      } else if (activePointers.size === 2) {
        isDragging = false;
        const pts = Array.from(activePointers.values());
        lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      }
    });

    canvas.addEventListener("pointermove", (e) => {
      if (!activePointers.has(e.pointerId)) return;
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (activePointers.size === 2) {
        const pts = Array.from(activePointers.values());
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (lastPinchDist > 0) {
          targetDist = THREE.MathUtils.clamp(targetDist - (dist - lastPinchDist) * 0.014, 4.6, 13.0);
        }
        lastPinchDist = dist;
        return;
      }

      if (!isDragging) return;
      const dx = e.clientX - lastPointerX;
      const dy = e.clientY - lastPointerY;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;

      targetRotY += dx * 0.0085;
      targetRotX = THREE.MathUtils.clamp(targetRotX + dy * 0.0065, -0.55, 0.72);
    });

    const onPointerUp = (e) => {
      const wasTap =
        isDragging &&
        Math.hypot(e.clientX - dragStartX, e.clientY - dragStartY) < 7;
      activePointers.delete(e.pointerId);
      if (activePointers.size < 2) lastPinchDist = 0;
      if (activePointers.size === 0) {
        isDragging = false;
        canvas.classList.remove("is-dragging");
      }
      if (wasTap) inspectAt(e.clientX, e.clientY);
    };

    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointercancel", onPointerUp);

    canvas.addEventListener(
      "wheel",
      (e) => {
        if (!isActive) return;
        e.preventDefault();
        targetDist = THREE.MathUtils.clamp(targetDist + e.deltaY * 0.005, 4.6, 13.0);
      },
      { passive: false }
    );

    window.addEventListener("resize", resize, { passive: true });
  }

  function init() {
    if (isInitialized) return;
    canvas = document.createElement("canvas");
    canvas.id = "b3d-canvas";
    document.body.insertBefore(canvas, document.body.firstChild);

    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance"
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 60);

    // Lighting
    const hemi = new THREE.HemisphereLight(0xffe8f2, 0x241236, 1.05);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1e6, 1.35);
    keyLight.position.set(4.5, 7.5, 6.0);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xd8b4fe, 0.72);
    rimLight.position.set(-5.0, 2.5, -4.5);
    scene.add(rimLight);

    bouquetGroup = new THREE.Group();
    bouquetGroup.position.set(0, 0.18, 0);
    scene.add(bouquetGroup);

    petalsGroup = new THREE.Group();
    scene.add(petalsGroup);

    buildBouquet();
    buildFloatingPetals();
    buildUI();
    bindEvents();
    resize();

    isInitialized = true;
  }

  function animate(now) {
    if (!isActive) {
      rafId = null;
      return;
    }
    const dt = Math.min(0.05, lastTime ? (now - lastTime) / 1000 : 0.016);
    lastTime = now;
    const t = now * 0.001;

    if (autoSpin && !isDragging) {
      targetRotY += dt * 0.34;
    }

    currentRotY += (targetRotY - currentRotY) * 0.09;
    currentRotX += (targetRotX - currentRotX) * 0.09;
    currentDist += (targetDist - currentDist) * 0.09;

    if (bloomBoost > 0) {
      bloomBoost = Math.max(0, bloomBoost - dt * 0.75);
    }

    if (bouquetGroup) {
      bouquetGroup.rotation.y = currentRotY;
      bouquetGroup.rotation.x = currentRotX;
      const pulse = 1 + Math.sin(t * 6.5) * 0.055 * bloomBoost;
      bouquetGroup.scale.setScalar(pulse);
      bouquetGroup.position.y = 0.18 + Math.sin(t * 1.4) * 0.07;
    }

    for (let i = 0; i < floatingPetals.length; i++) {
      const fp = floatingPetals[i];
      fp.mesh.position.y -= fp.vy * dt;
      fp.mesh.position.x += Math.sin(t * 1.2 + fp.phase) * 0.22 * dt;
      fp.mesh.rotation.x += fp.vr * dt;
      fp.mesh.rotation.y += fp.vr * 0.7 * dt;
      if (fp.mesh.position.y < -3.2) {
        fp.mesh.position.y = 3.4;
        fp.mesh.position.x = (Math.random() - 0.5) * 6.2;
      }
    }

    camera.position.set(0, 0.35, currentDist);
    camera.lookAt(0, 0.1, 0);

    renderer.render(scene, camera);
    rafId = window.requestAnimationFrame(animate);
  }

  function setSceneActive(sceneNum) {
    const shouldBeActive = Number(sceneNum) === 3;
    if (shouldBeActive && !isActive) {
      init();
      isActive = true;
      document.body.classList.add("b3d-active");
      resize();
      lastTime = performance.now();
      if (!rafId) rafId = window.requestAnimationFrame(animate);
    } else if (!shouldBeActive && isActive) {
      isActive = false;
      document.body.classList.remove("b3d-active");
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    }
  }

  function hookSceneChanges() {
    const syncFromDom = () => {
      const activeSection = document.querySelector(".scene.is-active");
      if (activeSection) {
        setSceneActive(activeSection.dataset.scene);
      }
    };

    document.addEventListener("click", (e) => {
      const goBtn = e.target.closest("[data-go-scene]");
      if (goBtn) {
        setSceneActive(goBtn.dataset.goScene);
        window.setTimeout(syncFromDom, 60);
      }
    });

    const stage = document.getElementById("stage");
    if (stage && typeof MutationObserver !== "undefined") {
      const obs = new MutationObserver(syncFromDom);
      obs.observe(stage, { attributes: true, subtree: true, attributeFilter: ["class"] });
    }

    syncFromDom();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", hookSceneChanges);
  } else {
    hookSceneChanges();
  }
})();