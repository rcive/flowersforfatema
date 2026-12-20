/* ==========================================================================
   A GARDEN MADE OF YOU — 3D MULTI-COLOR BOUQUET (bouquet3d.js) v1
   Built on Three.js r128 (already loaded by garden3d)
   11 vibrant flower types · Parametric cupped silky petals · Pleated wrap
   360° touch spin · Pinch zoom · Wrap color switch · Swipe-isolated
   ========================================================================== */
(function () {
  'use strict';

  /* Find bouquet scene safely (defaults to #scene-3) */
  var sceneEl = document.getElementById('scene-3');
  if (!sceneEl) {
    sceneEl = document.querySelector('.scene[id*="bouquet"], [data-scene="bouquet"]');
  }
  if (!sceneEl || typeof window.THREE === 'undefined') return;

  var THREE = window.THREE;

  function hasWebGL() {
    try {
      var c = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl')));
    } catch (e) {
      return false;
    }
  }
  if (!hasWebGL()) return;

  /* ----------------------------------------------------------------------
     Utility Helpers
     ---------------------------------------------------------------------- */
  function clamp(v, min, max) { return v < min ? min : (v > max ? max : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function seededRandom(seed) {
    var s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return function () {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }
  var rng = seededRandom(20261221);
  function rr(min, max) { return min + (max - min) * rng(); }

  /* ----------------------------------------------------------------------
     Mount Canvas & Safely Lift Existing UI Above It
     ---------------------------------------------------------------------- */
  var canvas = document.createElement('canvas');
  canvas.id = 'b3d-canvas';
  canvas.setAttribute('aria-label', 'Interactive 3D multi-color flower bouquet for Fatema');
  sceneEl.appendChild(canvas);

  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  } catch (e) {
    canvas.remove();
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  sceneEl.classList.add('b3d-active');

  /* Hide ONLY large old static bouquet SVGs / illustrations, never UI controls */
  (function hideOldArtwork() {
    var svgs = sceneEl.querySelectorAll('svg');
    for (var i = 0; i < svgs.length; i++) {
      var svg = svgs[i];
      if (svg.closest('button, a, nav, header, .hud-top, [class*="btn"], [class*="nav"], [class*="pill"], .b3d-ui')) continue;
      var vb = (svg.getAttribute('viewBox') || '').split(/[\s,]+/);
      var vbW = vb.length === 4 ? parseFloat(vb[2]) : 0;
      var rect = svg.getBoundingClientRect();
      if (vbW >= 120 || rect.width >= 120 || rect.height >= 120 || svg.matches('[id*="bouquet"], [class*="bouquet"]')) {
        svg.classList.add('b3d-old-art');
      }
    }
    var stageEls = sceneEl.querySelectorAll('#bouquet-stage, .bouquet-stage, .bouquet-art, #bouquet-wrap, .bouquet-wrap, .bouquet-svg');
    for (var j = 0; j < stageEls.length; j++) {
      var el = stageEls[j];
      if (el.querySelector('button, a, h1, h2, h3, nav')) continue;
      el.classList.add('b3d-old-art');
    }
    /* Lift direct children (header/footer copy & buttons) safely above canvas */
    var kids = sceneEl.children;
    for (var k = 0; k < kids.length; k++) {
      var child = kids[k];
      if (child === canvas || child.classList.contains('b3d-ui') || child.classList.contains('b3d-old-art')) continue;
      var cs = window.getComputedStyle(child);
      if (cs.position === 'static') {
        child.style.position = 'relative';
      }
      child.style.zIndex = '15';
    }
  })();

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(45, 16 / 9, 0.2, 80);

  /* ----------------------------------------------------------------------
     Velvety Gradient Backdrop Dome (Syncs with body[data-v2-mood])
     ---------------------------------------------------------------------- */
  var bgUniforms = {
    uTop: { value: new THREE.Color(0x160a26) },
    uMid: { value: new THREE.Color(0x311644) },
    uBottom: { value: new THREE.Color(0x0c0618) },
    uGlow: { value: new THREE.Color(0xf49abf) }
  };

  var bgMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: bgUniforms,
    vertexShader:
      'varying vec3 vDir;' +
      'void main() {' +
      '  vDir = normalize(position);' +
      '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);' +
      '}',
    fragmentShader:
      'uniform vec3 uTop;' +
      'uniform vec3 uMid;' +
      'uniform vec3 uBottom;' +
      'uniform vec3 uGlow;' +
      'varying vec3 vDir;' +
      'void main() {' +
      '  float h = clamp(vDir.y * 0.5 + 0.5, 0.0, 1.0);' +
      '  vec3 col = mix(uBottom, uMid, smoothstep(0.08, 0.52, h));' +
      '  col = mix(col, uTop, smoothstep(0.48, 0.96, h));' +
      '  float radial = pow(max(0.0, dot(normalize(vDir), normalize(vec3(0.0, 0.06, -1.0)))), 3.6);' +
      '  col += uGlow * radial * 0.22;' +
      '  gl_FragColor = vec4(col, 1.0);' +
      '}'
  });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(42, 24, 16), bgMat));

  /* ----------------------------------------------------------------------
     Studio + Romantic Lighting Rig
     ---------------------------------------------------------------------- */
  var hemiLight = new THREE.HemisphereLight(0xffeef8, 0x3b2c48, 0.98);
  scene.add(hemiLight);

  var keyLight = new THREE.DirectionalLight(0xfff1e2, 1.18);
  keyLight.position.set(5, 7, 8);
  scene.add(keyLight);

  var rimLight = new THREE.DirectionalLight(0xf6a6cc, 0.62);
  rimLight.position.set(-6, 5, -6);
  scene.add(rimLight);

  var fillLight = new THREE.DirectionalLight(0xb2c8ff, 0.44);
  fillLight.position.set(-5, -2, 6);
  scene.add(fillLight);

  var frontGlow = new THREE.PointLight(0xffe6d4, 0.58, 16);
  frontGlow.position.set(0, 1.6, 5.2);
  scene.add(frontGlow);

  /* ----------------------------------------------------------------------
     Procedural Canvas Textures (Petal Veins, Sunflower Seeds, Wrap, Bokeh)
     ---------------------------------------------------------------------- */
  function makePetalTex(innerHex, mainHex, tipHex, speckleHex, veinAlpha) {
    var c = document.createElement('canvas');
    c.width = 160;
    c.height = 160;
    var ctx = c.getContext('2d');
    var g = ctx.createLinearGradient(0, 160, 0, 0);
    g.addColorStop(0.0, innerHex);
    g.addColorStop(0.36, mainHex);
    g.addColorStop(0.84, mainHex);
    g.addColorStop(1.0, tipHex);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 160, 160);

    /* Delicate organic petal veins */
    ctx.strokeStyle = tipHex;
    ctx.globalAlpha = veinAlpha || 0.14;
    ctx.lineWidth = 1.4;
    for (var i = -5; i <= 5; i++) {
      ctx.beginPath();
      ctx.moveTo(80 + i * 5, 160);
      ctx.quadraticCurveTo(80 + i * 13, 85, 80 + i * 15, 6);
      ctx.stroke();
    }

    /* Optional lily speckles near throat */
    if (speckleHex) {
      ctx.fillStyle = speckleHex;
      ctx.globalAlpha = 0.65;
      for (var s = 0; s < 38; s++) {
        var sx = 44 + rng() * 72;
        var sy = 68 + rng() * 72;
        ctx.beginPath();
        ctx.arc(sx, sy, 1.1 + rng() * 1.9, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    return new THREE.CanvasTexture(c);
  }

  function makeSunflowerSeedTex() {
    var c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    var ctx = c.getContext('2d');
    var g = ctx.createRadialGradient(128, 128, 8, 128, 128, 124);
    g.addColorStop(0.0, '#2a1508');
    g.addColorStop(0.56, '#3e210e');
    g.addColorStop(0.84, '#6e3c14');
    g.addColorStop(1.0, '#c88c22');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);

    var golden = 2.3999632297;
    for (var i = 0; i < 320; i++) {
      var r = Math.sqrt(i / 320) * 112;
      var a = i * golden;
      var x = 128 + Math.cos(a) * r;
      var y = 128 + Math.sin(a) * r;
      ctx.fillStyle = i > 240 ? '#e8b638' : (i % 3 === 0 ? '#5c3114' : '#241106');
      ctx.beginPath();
      ctx.arc(x, y, i > 240 ? 3.2 : 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
    return new THREE.CanvasTexture(c);
  }

  function makeBokehTex() {
    var c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    var ctx = c.getContext('2d');
    var g = ctx.createRadialGradient(32, 32, 1, 32, 32, 30);
    g.addColorStop(0.0, 'rgba(255,252,240,1.0)');
    g.addColorStop(0.35, 'rgba(255,236,204,0.68)');
    g.addColorStop(1.0, 'rgba(255,220,180,0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }

  /* Dynamic Wrapping Paper Canvas Texture (supports live theme switching!) */
  var wrapCanvas = document.createElement('canvas');
  wrapCanvas.width = 256;
  wrapCanvas.height = 256;
  var wrapCtx = wrapCanvas.getContext('2d');
  var wrapTex = new THREE.CanvasTexture(wrapCanvas);

  var WRAP_THEMES = {
    blush:    { top: '#f7d6e2', bot: '#dca0b6', rim: '#f0ce90', inner: '#fff6f0', ribbon: 0xcf5682 },
    ivory:    { top: '#f6eee4', bot: '#d7c4ad', rim: '#ddb872', inner: '#fffdf8', ribbon: 0xc68a68 },
    lavender: { top: '#e2d7fa', bot: '#b29fe0', rim: '#ead094', inner: '#faf6ff', ribbon: 0x7b5ac4 }
  };

  function drawWrapTexture(themeKey) {
    var t = WRAP_THEMES[themeKey] || WRAP_THEMES.blush;
    var g = wrapCtx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0.0, t.top);
    g.addColorStop(0.75, t.top);
    g.addColorStop(1.0, t.bot);
    wrapCtx.fillStyle = g;
    wrapCtx.fillRect(0, 0, 256, 256);

    /* Subtle linen/frosted paper texture */
    wrapCtx.fillStyle = 'rgba(255,255,255,0.14)';
    for (var i = 0; i < 42; i++) {
      wrapCtx.fillRect(0, i * 6.2, 256, 1.5);
    }
    wrapCtx.fillStyle = 'rgba(120,80,100,0.04)';
    for (var j = 0; j < 26; j++) {
      wrapCtx.fillRect(j * 10, 0, 2, 256);
    }

    /* Metallic champagne-gold edge trim along top & sides */
    wrapCtx.fillStyle = t.rim;
    wrapCtx.fillRect(0, 0, 256, 10);
    wrapCtx.fillRect(0, 0, 6, 256);
    wrapCtx.fillRect(250, 0, 6, 256);
    wrapCtx.fillStyle = 'rgba(255,255,255,0.45)';
    wrapCtx.fillRect(0, 10, 256, 3);
    wrapTex.needsUpdate = true;
  }
  drawWrapTexture('blush');

  /* ----------------------------------------------------------------------
     Parametric Silky Cupped Petal BufferGeometry Builder
     ---------------------------------------------------------------------- */
  function makePetalGeo(width, length, cupDepth, curlOut, profile, segU, segV, ruffleAmp) {
    var cols = segU + 1;
    var rows = segV + 1;
    var positions = [];
    var uvs = [];
    var indices = [];

    for (var r = 0; r < rows; r++) {
      var v = r / segV;
      var wp = 0.5;
      if (profile === 'rose') {
        wp = Math.max(0.05, Math.pow(Math.max(0, Math.sin(Math.pow(v, 0.66) * Math.PI)), 0.72) * (0.34 + 0.66 * Math.pow(v, 0.25)));
      } else if (profile === 'tulip') {
        wp = Math.max(0.04, Math.sin(Math.pow(v, 0.76) * Math.PI * 0.98));
      } else if (profile === 'lily') {
        wp = Math.max(0.02, Math.sin(Math.pow(v, 0.58) * Math.PI) * (1.0 - 0.14 * v));
      } else if (profile === 'ray') {
        wp = Math.max(0.03, Math.pow(Math.max(0, Math.sin(v * Math.PI)), 0.7));
      } else if (profile === 'peony') {
        wp = Math.max(0.06, Math.pow(Math.max(0, Math.sin(Math.pow(v, 0.62) * Math.PI)), 0.62));
      } else if (profile === 'leaf') {
        wp = Math.max(0.02, Math.sin(Math.pow(v, 0.72) * Math.PI) * (1.0 - 0.16 * v));
      }

      var sinV = Math.sin(v * Math.PI);
      var curl = Math.pow(v, 2.0) * curlOut;
      var y = v * length - Math.max(0, curlOut) * Math.pow(v, 2.4) * 0.28;

      for (var c = 0; c < cols; c++) {
        var u = c / segU;
        var s = u * 2 - 1;
        var x = s * (width * 0.5) * wp;
        var cup = (1 - s * s) * cupDepth * sinV;
        var ruffle = ruffleAmp ? ruffleAmp * Math.pow(v, 2.0) * Math.sin(s * Math.PI * 2.5) : 0;
        positions.push(x, y, cup + curl + ruffle);
        uvs.push(u, v);
      }
    }

    for (var rrIdx = 0; rrIdx < segV; rrIdx++) {
      for (var ccIdx = 0; ccIdx < segU; ccIdx++) {
        var a = rrIdx * cols + ccIdx;
        var b = a + 1;
        var d = a + cols;
        var e = d + 1;
        indices.push(a, b, d, b, e, d);
      }
    }

    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  /* Shared Geometries */
  var geoRoseIn = makePetalGeo(0.28, 0.34, 0.085, -0.04, 'rose', 5, 4, 0.014);
  var geoRoseMid = makePetalGeo(0.42, 0.42, 0.095, 0.03, 'rose', 6, 4, 0.02);
  var geoRoseOut = makePetalGeo(0.5, 0.46, 0.08, 0.11, 'rose', 6, 4, 0.026);
  var geoTulip = makePetalGeo(0.36, 0.62, 0.13, -0.05, 'tulip', 5, 5, 0.0);
  var geoSunflowerRay = makePetalGeo(0.145, 0.48, 0.025, 0.09, 'ray', 3, 4, 0.0);
  var geoLilyPetal = makePetalGeo(0.32, 0.72, 0.075, 0.24, 'lily', 5, 6, 0.015);
  var geoLotusIn = makePetalGeo(0.24, 0.46, 0.07, -0.02, 'lily', 4, 4, 0.0);
  var geoLotusOut = makePetalGeo(0.3, 0.54, 0.065, 0.1, 'lily', 4, 5, 0.0);
  var geoPeonyPetal = makePetalGeo(0.36, 0.36, 0.085, 0.04, 'peony', 5, 4, 0.032);
  var geoMarigoldPetal = makePetalGeo(0.26, 0.24, 0.05, 0.04, 'peony', 4, 3, 0.035);
  var geoDaisyRay = makePetalGeo(0.11, 0.31, 0.015, 0.03, 'ray', 3, 3, 0.0);
  var geoMiniFloret = makePetalGeo(0.14, 0.14, 0.022, 0.02, 'tulip', 3, 2, 0.0);
  var geoLeaf = makePetalGeo(0.34, 0.72, 0.04, 0.16, 'leaf', 4, 4, 0.0);
  var geoSmallLeaf = makePetalGeo(0.18, 0.42, 0.02, 0.08, 'leaf', 3, 3, 0.0);

  /* Shared Materials */
  var matLeaf = new THREE.MeshLambertMaterial({ color: 0x2b6e3e, side: THREE.DoubleSide });
  var matLeafDark = new THREE.MeshLambertMaterial({ color: 0x1f5630, side: THREE.DoubleSide });
  var matEuc = new THREE.MeshLambertMaterial({ color: 0x6f9d8c, side: THREE.DoubleSide });
  var matStem = new THREE.MeshLambertMaterial({ color: 0x2e643a });
  var matGoldCenter = new THREE.MeshLambertMaterial({ color: 0xffc83b });
  var matPearl = new THREE.MeshLambertMaterial({ color: 0xfffaf6 });
  var matAnther = new THREE.MeshLambertMaterial({ color: 0xe6681c });
  var matSunflowerSeed = new THREE.MeshLambertMaterial({ map: makeSunflowerSeedTex() });

  function petalMat(innerHex, mainHex, tipHex, speckleHex, veinAlpha) {
    return new THREE.MeshLambertMaterial({
      map: makePetalTex(innerHex, mainHex, tipHex, speckleHex, veinAlpha),
      side: THREE.DoubleSide
    });
  }

  /* Rich Multi-Color Material Palette */
  var MATS = {
    roseRed:      petalMat('#6d081e', '#c81d40', '#ff6482', null, 0.16),
    rosePink:     petalMat('#8f1a4c', '#e84c86', '#ffb4d0', null, 0.15),
    roseBlush:    petalMat('#d97a98', '#ffbad0', '#fff0f5', null, 0.14),
    roseCoral:    petalMat('#b83c2a', '#ff7d5e', '#ffd0ba', null, 0.15),
    roseCream:    petalMat('#d9bca6', '#fff2e4', '#ffffff', null, 0.12),

    tulipPink:    petalMat('#bd4072', '#ff9ac2', '#ffe6f0', null, 0.16),
    tulipMagenta: petalMat('#7c1042', '#e03678', '#ff8fb8', null, 0.18),
    tulipPurple:  petalMat('#4c248f', '#9c68f0', '#e4d4ff', null, 0.16),
    tulipOrange:  petalMat('#c94e10', '#ff9e2b', '#ffe08a', null, 0.16),

    sunflower:    petalMat('#d97a08', '#ffcf24', '#fff078', null, 0.2),
    lilyWhite:    petalMat('#b4cf88', '#fff8f5', '#ffffff', '#e0a0b4', 0.14),
    lilyPink:     petalMat('#9a1c52', '#f26a9c', '#fff4f8', '#781038', 0.18),

    lotusPink:    petalMat('#e66498', '#ffaccb', '#fff5f8', null, 0.15),
    lotusIvory:   petalMat('#d8a8be', '#ffeef4', '#ffffff', null, 0.12),

    peonyCoral:   petalMat('#a62642', '#ff6b86', '#ffd2dc', null, 0.16),
    peonyYellow:  petalMat('#d49a1e', '#ffe26a', '#fff9c4', null, 0.14),
    peonyPlum:    petalMat('#6a184c', '#c44b8f', '#ffc2e4', null, 0.16),

    marigoldOrg:  petalMat('#b83e00', '#ff8614', '#ffcc4a', null, 0.16),
    marigoldDeep: petalMat('#9e2800', '#ff5a0e', '#ffab38', null, 0.16),

    daisyWhite:   petalMat('#e2ead8', '#fffbf6', '#ffffff', null, 0.12),
    hydraBlue:    petalMat('#347cc9', '#78bfff', '#e4f4ff', null, 0.16),
    hydraLav:     petalMat('#6e48b8', '#b492ff', '#f0e8ff', null, 0.16),
    hydraMint:    petalMat('#3a9688', '#8ee3d6', '#e8fffa', null, 0.14),

    lavender:     new THREE.MeshLambertMaterial({ color: 0x8b5cf6 }),
    lavenderTip:  new THREE.MeshLambertMaterial({ color: 0xbba0ff }),
    forgetBlue:   new THREE.MeshLambertMaterial({ color: 0x52a8ff, side: THREE.DoubleSide })
  };

  /* ----------------------------------------------------------------------
     Flower Species Factory Functions (Each faces +Y from stem origin 0,0,0)
     ---------------------------------------------------------------------- */
  var GOLDEN_ANGLE = 2.3999632297;

  function makeRose(mat, scale) {
    var g = new THREE.Group();
    /* Green calyx base */
    var calyx = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.24, 6), matLeafDark);
    calyx.rotation.x = Math.PI;
    calyx.position.y = -0.02;
    g.add(calyx);
    for (var sl = 0; sl < 5; sl++) {
      var sep = new THREE.Mesh(geoSmallLeaf, matLeaf);
      sep.rotation.order = 'YXZ';
      sep.rotation.y = (sl / 5) * Math.PI * 2;
      sep.rotation.x = 1.28;
      sep.position.y = 0.02;
      g.add(sep);
    }
    /* Golden-angle layered velvet rose spiral (17 cupped petals!) */
    for (var i = 0; i < 17; i++) {
      var pGeo = i < 5 ? geoRoseIn : (i < 11 ? geoRoseMid : geoRoseOut);
      var m = new THREE.Mesh(pGeo, mat);
      var ang = i * GOLDEN_ANGLE;
      var rad = i < 5 ? 0.055 + i * 0.014 : (i < 11 ? 0.13 + (i - 5) * 0.012 : 0.2 + (i - 11) * 0.012);
      var tilt = i < 5 ? 0.16 + i * 0.055 : (i < 11 ? 0.56 + (i - 5) * 0.05 : 0.94 + (i - 11) * 0.052);
      var piv = new THREE.Group();
      piv.rotation.y = ang;
      m.position.set(0, 0.03 + (i < 5 ? 0.04 : 0), rad);
      m.rotation.x = tilt;
      piv.add(m);
      g.add(piv);
    }
    g.scale.setScalar(scale || 1);
    return g;
  }

  function makeTulip(mat, scale) {
    var g = new THREE.Group();
    for (var i = 0; i < 6; i++) {
      var isOut = i >= 3;
      var piv = new THREE.Group();
      piv.rotation.y = (i % 3) * ((Math.PI * 2) / 3) + (isOut ? Math.PI / 3 : 0);
      var m = new THREE.Mesh(geoTulip, mat);
      m.position.set(0, 0.0, isOut ? 0.12 : 0.085);
      m.rotation.x = isOut ? 0.32 : 0.2;
      piv.add(m);
      g.add(piv);
    }
    var base = new THREE.Mesh(new THREE.SphereGeometry(0.11, 7, 6), matLeafDark);
    base.scale.set(1, 0.65, 1);
    base.position.y = 0.01;
    g.add(base);
    g.scale.setScalar(scale || 1);
    return g;
  }

  function makeSunflower(scale) {
    var g = new THREE.Group();
    var disc = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.11, 18), matSunflowerSeed);
    disc.position.y = 0.04;
    g.add(disc);
    var ringCount = 14;
    for (var r = 0; r < 2; r++) {
      for (var i = 0; i < ringCount; i++) {
        var piv = new THREE.Group();
        piv.rotation.y = (i / ringCount) * Math.PI * 2 + (r * Math.PI) / ringCount;
        var ray = new THREE.Mesh(geoSunflowerRay, MATS.sunflower);
        ray.position.set(0, 0.02 - r * 0.02, 0.25);
        ray.rotation.x = r === 0 ? 1.38 : 1.54;
        piv.add(ray);
        g.add(piv);
      }
    }
    g.scale.setScalar(scale || 1);
    return g;
  }

  function makeLily(mat, scale) {
    var g = new THREE.Group();
    for (var i = 0; i < 6; i++) {
      var isOut = i >= 3;
      var piv = new THREE.Group();
      piv.rotation.y = (i % 3) * ((Math.PI * 2) / 3) + (isOut ? Math.PI / 3 : 0);
      var m = new THREE.Mesh(geoLilyPetal, mat);
      m.position.set(0, 0.01, 0.055);
      m.rotation.x = isOut ? 1.18 : 0.96;
      piv.add(m);
      g.add(piv);
    }
    /* 6 slender stamen filaments with bright orange anthers */
    for (var s = 0; s < 6; s++) {
      var sp = new THREE.Group();
      sp.rotation.y = (s / 6) * Math.PI * 2;
      var fil = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.42, 4), matPearl);
      fil.position.set(0, 0.22, 0.05);
      fil.rotation.x = 0.26;
      var ant = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 4), matAnther);
      ant.scale.set(1.6, 0.65, 0.65);
      ant.position.set(0, 0.42, 0.11);
      sp.add(fil, ant);
      g.add(sp);
    }
    var pis = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.48, 5), matLeaf);
    pis.position.y = 0.24;
    g.add(pis);
    g.scale.setScalar(scale || 1);
    return g;
  }

  function makeLotus(mat, scale) {
    var g = new THREE.Group();
    var pod = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.08, 0.14, 12), matGoldCenter);
    pod.position.y = 0.08;
    g.add(pod);
    var tiers = [
      { n: 6, r: 0.09, tilt: 0.44, geo: geoLotusIn },
      { n: 6, r: 0.14, tilt: 0.84, geo: geoLotusIn },
      { n: 8, r: 0.19, tilt: 1.2, geo: geoLotusOut }
    ];
    tiers.forEach(function (tr, ti) {
      for (var i = 0; i < tr.n; i++) {
        var piv = new THREE.Group();
        piv.rotation.y = (i / tr.n) * Math.PI * 2 + ti * 0.35;
        var m = new THREE.Mesh(tr.geo, mat);
        m.position.set(0, 0.02, tr.r);
        m.rotation.x = tr.tilt;
        piv.add(m);
        g.add(piv);
      }
    });
    g.scale.setScalar(scale || 1);
    return g;
  }

  function makePeony(mat, scale) {
    var g = new THREE.Group();
    for (var i = 0; i < 22; i++) {
      var piv = new THREE.Group();
      piv.rotation.y = i * GOLDEN_ANGLE;
      var frac = i / 21;
      var m = new THREE.Mesh(geoPeonyPetal, mat);
      m.position.set(0, 0.05 - frac * 0.03, 0.06 + frac * 0.18);
      m.rotation.x = 0.25 + frac * 0.92;
      m.scale.setScalar(0.75 + frac * 0.45);
      piv.add(m);
      g.add(piv);
    }
    g.scale.setScalar(scale || 1);
    return g;
  }

  function makeMarigold(mat, scale) {
    var g = new THREE.Group();
    for (var i = 0; i < 18; i++) {
      var piv = new THREE.Group();
      piv.rotation.y = i * GOLDEN_ANGLE;
      var frac = i / 17;
      var m = new THREE.Mesh(geoMarigoldPetal, mat);
      m.position.set(0, 0.09 - frac * 0.07, 0.05 + frac * 0.15);
      m.rotation.x = 0.22 + frac * 1.1;
      m.scale.setScalar(0.75 + frac * 0.45);
      piv.add(m);
      g.add(piv);
    }
    g.scale.setScalar(scale || 1);
    return g;
  }

  function makeDaisy(scale) {
    var g = new THREE.Group();
    var c = new THREE.Mesh(new THREE.SphereGeometry(0.135, 10, 7), matGoldCenter);
    c.scale.set(1, 0.56, 1);
    c.position.y = 0.04;
    g.add(c);
    for (var i = 0; i < 16; i++) {
      var piv = new THREE.Group();
      piv.rotation.y = (i / 16) * Math.PI * 2;
      var m = new THREE.Mesh(geoDaisyRay, MATS.daisyWhite);
      m.position.set(0, 0.02, 0.1);
      m.rotation.x = 1.48;
      piv.add(m);
      g.add(piv);
    }
    g.scale.setScalar(scale || 1);
    return g;
  }

  function makeHydrangea(mat, scale) {
    var g = new THREE.Group();
    var count = 20;
    for (var i = 0; i < count; i++) {
      var t = (i + 0.5) / count;
      var phi = Math.acos(1 - t * 0.72);
      var theta = i * GOLDEN_ANGLE;
      var r = 0.34;
      var pos = new THREE.Vector3(
        Math.sin(phi) * Math.sin(theta) * r,
        Math.cos(phi) * r - 0.1,
        Math.sin(phi) * Math.cos(theta) * r
      );
      var floret = new THREE.Group();
      for (var p = 0; p < 4; p++) {
        var fp = new THREE.Group();
        fp.rotation.y = (p / 4) * Math.PI * 2;
        var pm = new THREE.Mesh(geoMiniFloret, mat);
        pm.rotation.x = 1.42;
        pm.position.z = 0.015;
        fp.add(pm);
        floret.add(fp);
      }
      var eye = new THREE.Mesh(new THREE.SphereGeometry(0.025, 5, 4), matPearl);
      eye.position.y = 0.018;
      floret.add(eye);
      floret.position.copy(pos);
      floret.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), pos.clone().normalize());
      g.add(floret);
    }
    g.scale.setScalar(scale || 1);
    return g;
  }

  function makeLavenderSpike(scale) {
    var g = new THREE.Group();
    var stem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.022, 1.35, 5), matEuc);
    stem.position.y = 0.65;
    g.add(stem);
    for (var i = 0; i < 16; i++) {
      var a = i * GOLDEN_ANGLE;
      var h = 0.68 + i * 0.044;
      var rad = 0.055 * (1 - i / 22);
      var puff = new THREE.Mesh(new THREE.DodecahedronGeometry(0.046 * (1 - i / 30), 0), i > 11 ? MATS.lavenderTip : MATS.lavender);
      puff.scale.set(0.9, 1.45, 0.9);
      puff.position.set(Math.cos(a) * rad, h, Math.sin(a) * rad);
      g.add(puff);
    }
    g.scale.setScalar(scale || 1);
    return g;
  }

  function makeForgetMeNotCluster(scale) {
    var g = new THREE.Group();
    for (var i = 0; i < 7; i++) {
      var ang = i * GOLDEN_ANGLE;
      var d = 0.06 + (i / 7) * 0.22;
      var fx = Math.cos(ang) * d;
      var fz = Math.sin(ang) * d;
      var fy = 0.16 - (i / 7) * 0.1;
      var fl = new THREE.Group();
      fl.position.set(fx, fy, fz);
      for (var p = 0; p < 5; p++) {
        var fp = new THREE.Group();
        fp.rotation.y = (p / 5) * Math.PI * 2;
        var pm = new THREE.Mesh(geoMiniFloret, MATS.forgetBlue);
        pm.scale.setScalar(0.68);
        pm.rotation.x = 1.48;
        fp.add(pm);
        fl.add(fp);
      }
      var eye = new THREE.Mesh(new THREE.SphereGeometry(0.02, 5, 4), matGoldCenter);
      eye.position.y = 0.014;
      fl.add(eye);
      g.add(fl);
    }
    g.scale.setScalar(scale || 1);
    return g;
  }

  function makeBabysBreath(scale) {
    var g = new THREE.Group();
    for (var i = 0; i < 12; i++) {
      var ang = i * GOLDEN_ANGLE;
      var d = 0.04 + rng() * 0.28;
      var h = 0.08 + rng() * 0.34;
      var x = Math.cos(ang) * d;
      var z = Math.sin(ang) * d;
      var curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, -0.1, 0), new THREE.Vector3(x * 0.5, h * 0.5, z * 0.5), new THREE.Vector3(x, h, z)]);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 3, 0.008, 3, false), matEuc));
      var bud = new THREE.Mesh(new THREE.IcosahedronGeometry(rr(0.036, 0.055), 0), matPearl);
      bud.position.set(x, h, z);
      g.add(bud);
    }
    g.scale.setScalar(scale || 1);
    return g;
  }

  function makeEucalyptusSprig(scale) {
    var g = new THREE.Group();
    var stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, 1.35, 5), matEuc);
    stem.position.y = 0.65;
    g.add(stem);
    var leafGeo = new THREE.CircleGeometry(0.125, 10);
    for (var i = 0; i < 6; i++) {
      var h = 0.28 + i * 0.18;
      var sz = 1.05 - i * 0.1;
      [-1, 1].forEach(function (side) {
        var lf = new THREE.Mesh(leafGeo, matEuc);
        lf.position.set(side * 0.11, h, 0.02);
        lf.rotation.y = side * 0.45;
        lf.rotation.x = -0.35;
        lf.scale.setScalar(sz);
        g.add(lf);
      });
    }
    g.scale.setScalar(scale || 1);
    return g;
  }

  /* ----------------------------------------------------------------------
     Build the Entire 3D Bouquet Assembly
     ---------------------------------------------------------------------- */
  var bouquetGroup = new THREE.Group();
  bouquetGroup.rotation.x = 0.22; /* gentle forward presentation tilt */
  scene.add(bouquetGroup);

  var domeCenter = new THREE.Vector3(0, 0.34, 0);
  var waistPoint = new THREE.Vector3(0, -1.08, 0);
  var upVec = new THREE.Vector3(0, 1, 0);

  function dirFromAngles(phi, theta) {
    return new THREE.Vector3(
      Math.sin(phi) * Math.sin(theta),
      Math.cos(phi),
      Math.sin(phi) * Math.cos(theta)
    ).normalize();
  }

  function placeBloom(obj, phi, thetaDeg, radius, stemAttach) {
    var theta = (thetaDeg * Math.PI) / 180;
    var dir = dirFromAngles(phi, theta);
    var pos = domeCenter.clone().addScaledVector(dir, radius);
    obj.position.copy(pos);
    obj.quaternion.setFromUnitVectors(upVec, dir);
    bouquetGroup.add(obj);

    if (stemAttach !== false) {
      var mid = waistPoint.clone().lerp(pos, 0.5);
      mid.x *= 0.72;
      mid.z *= 0.72;
      var curve = new THREE.CatmullRomCurve3([waistPoint.clone(), mid, pos.clone()]);
      bouquetGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 5, 0.022, 4, false), matStem));
    }
  }

  /* --- Tier 0: Hero Crown (Directly Facing Top-Front!) --- */
  placeBloom(makeRose(MATS.roseRed, 1.18), 0.14, 0, 1.68);
  placeBloom(makeSunflower(1.06), 0.36, -62, 1.64);
  placeBloom(makeLily(MATS.lilyPink, 1.04), 0.34, 60, 1.66);
  placeBloom(makeHydrangea(MATS.hydraBlue, 1.12), 0.36, 178, 1.56);
  placeBloom(makeLotus(MATS.lotusPink, 1.04), 0.44, 18, 1.62);

  /* --- Tier 1: Rich Inner Rainbow Ring (~10 lush blooms) --- */
  placeBloom(makePeony(MATS.peonyYellow, 1.1), 0.62, -26, 1.64);
  placeBloom(makeTulip(MATS.tulipPurple, 1.08), 0.58, 92, 1.68);
  placeBloom(makeRose(MATS.roseCoral, 1.08), 0.62, 134, 1.62);
  placeBloom(makeHydrangea(MATS.hydraLav, 1.08), 0.6, -112, 1.58);
  placeBloom(makeMarigold(MATS.marigoldOrg, 1.04), 0.64, -150, 1.6);
  placeBloom(makeLily(MATS.lilyWhite, 0.98), 0.66, 48, 1.68);
  placeBloom(makeTulip(MATS.tulipPink, 1.08), 0.68, -76, 1.66);
  placeBloom(makeRose(MATS.rosePink, 1.1), 0.72, 12, 1.66);
  placeBloom(makeRose(MATS.roseCream, 1.04), 0.68, -48, 1.64);
  placeBloom(makePeony(MATS.peonyPlum, 1.04), 0.66, 208, 1.62);

  /* --- Tier 2: Abundant Mid Ring (~14 vibrant blooms wrapping 360°) --- */
  placeBloom(makeSunflower(0.95), 0.9, -12, 1.64);
  placeBloom(makePeony(MATS.peonyCoral, 1.06), 0.9, 34, 1.66);
  placeBloom(makeHydrangea(MATS.hydraMint, 1.05), 0.88, -48, 1.58);
  placeBloom(makeTulip(MATS.tulipOrange, 1.06), 0.9, 74, 1.68);
  placeBloom(makeRose(MATS.roseRed, 1.06), 0.9, -86, 1.64);
  placeBloom(makeSunflower(0.94), 0.9, 118, 1.64);
  placeBloom(makeRose(MATS.roseBlush, 1.08), 0.9, -128, 1.64);
  placeBloom(makeLotus(MATS.lotusIvory, 0.98), 0.92, 158, 1.62);
  placeBloom(makeTulip(MATS.tulipMagenta, 1.04), 0.9, -166, 1.66);
  placeBloom(makeMarigold(MATS.marigoldDeep, 1.02), 0.92, 198, 1.6);
  placeBloom(makeLily(MATS.lilyWhite, 0.96), 0.94, -22, 1.64);
  placeBloom(makeDaisy(1.06), 0.92, 56, 1.64);
  placeBloom(makeDaisy(1.05), 0.94, -68, 1.64);
  placeBloom(makeRose(MATS.rosePink, 1.02), 0.94, 96, 1.64);

  /* --- Tier 3: Overflowing Outer Collar (~16 cheerful accents!) --- */
  var collarRing = [
    { fn: function () { return makeTulip(MATS.tulipPurple, 0.96); }, deg: 0 },
    { fn: function () { return makeDaisy(1.08); }, deg: 22 },
    { fn: function () { return makeForgetMeNotCluster(1.08); }, deg: 44 },
    { fn: function () { return makeMarigold(MATS.marigoldOrg, 0.96); }, deg: 66 },
    { fn: function () { return makeRose(MATS.roseBlush, 0.94); }, deg: 88 },
    { fn: function () { return makeDaisy(1.05); }, deg: 110 },
    { fn: function () { return makeTulip(MATS.tulipPink, 0.95); }, deg: 132 },
    { fn: function () { return makeForgetMeNotCluster(1.06); }, deg: 156 },
    { fn: function () { return makeRose(MATS.roseCoral, 0.94); }, deg: 180 },
    { fn: function () { return makeDaisy(1.05); }, deg: 204 },
    { fn: function () { return makeMarigold(MATS.marigoldDeep, 0.95); }, deg: 226 },
    { fn: function () { return makeTulip(MATS.tulipMagenta, 0.95); }, deg: 248 },
    { fn: function () { return makeForgetMeNotCluster(1.08); }, deg: 272 },
    { fn: function () { return makeDaisy(1.06); }, deg: 294 },
    { fn: function () { return makeRose(MATS.roseCream, 0.95); }, deg: 316 },
    { fn: function () { return makeMarigold(MATS.marigoldOrg, 0.94); }, deg: 338 }
  ];
  collarRing.forEach(function (item, idx) {
    placeBloom(item.fn(), 1.12 + (idx % 2) * 0.08, item.deg, 1.68);
  });

  /* --- Tall Airy Lavender Spikes Peeking Out Around Halo --- */
  [18, 52, 86, 124, 158, 196, 232, 268, 304, 338].forEach(function (deg, i) {
    placeBloom(makeLavenderSpike(rr(0.95, 1.18)), i % 2 === 0 ? 0.56 : 0.86, deg, 1.38, false);
  });

  /* --- Airy Baby's Breath Sprays Weaving Between Every Section --- */
  for (var bb = 0; bb < 14; bb++) {
    placeBloom(makeBabysBreath(rr(0.92, 1.12)), rr(0.32, 1.08), bb * (360 / 14) + 12, 1.56, false);
  }

  /* --- Silvery Eucalyptus Sprigs & Lush Glossy Collar Leaves --- */
  [40, 108, 152, 208, 258, 316].forEach(function (deg) {
    placeBloom(makeEucalyptusSprig(rr(0.98, 1.15)), 0.96, deg, 1.44, false);
  });
  for (var lf = 0; lf < 18; lf++) {
    var lAng = (lf / 18) * Math.PI * 2;
    var leaf = new THREE.Mesh(geoLeaf, lf % 2 === 0 ? matLeaf : matLeafDark);
    leaf.scale.setScalar(rr(1.15, 1.42));
    var lDir = dirFromAngles(1.26, lAng);
    leaf.position.copy(domeCenter).addScaledVector(lDir, 1.62);
    leaf.quaternion.setFromUnitVectors(upVec, lDir);
    leaf.rotateX(0.45);
    bouquetGroup.add(leaf);
  }

  /* ----------------------------------------------------------------------
     Luxury Multi-Layer Pleated Florist Wrap, Tissue Liner, Stems & Satin Bow
     ---------------------------------------------------------------------- */
  var wrapMat = new THREE.MeshLambertMaterial({ map: wrapTex, side: THREE.DoubleSide });
  var innerPaperMat = new THREE.MeshLambertMaterial({ color: WRAP_THEMES.blush.inner, side: THREE.DoubleSide });
  var ribbonMat = new THREE.MeshStandardMaterial({ color: WRAP_THEMES.blush.ribbon, roughness: 0.28, metalness: 0.16, side: THREE.DoubleSide });

  function makeWrapSheet(thetaCenterDeg, arcWidthDeg, yBot, rBot, yTopMid, rTop, archLift, pleats) {
    var segU = 16, segV = 8;
    var cols = segU + 1;
    var positions = [], uvs = [], indices = [];
    var tc = (thetaCenterDeg * Math.PI) / 180;
    var aw = (arcWidthDeg * Math.PI) / 180;
    for (var r = 0; r <= segV; r++) {
      var v = r / segV;
      var yBase = lerp(yBot, yTopMid, v);
      var radBase = lerp(rBot, rTop, Math.pow(v, 0.88));
      for (var c = 0; c <= segU; c++) {
        var u = c / segU;
        var ang = tc + (u - 0.5) * aw;
        var pleat = pleats ? Math.sin(u * Math.PI * pleats) * 0.065 * v : 0;
        var y = yBase + Math.sin(u * Math.PI) * archLift * v;
        var rad = radBase + pleat;
        /* theta=0 faces +Z, theta=PI faces -Z (back halo!) */
        positions.push(Math.sin(ang) * rad, y, Math.cos(ang) * rad);
        uvs.push(u, 1 - v); /* canvas top (gold rim) aligns with v=1! */
      }
    }
    for (var rrIdx = 0; rrIdx < segV; rrIdx++) {
      for (var ccIdx = 0; ccIdx < segU; ccIdx++) {
        var a = rrIdx * cols + ccIdx;
        indices.push(a, a + 1, a + cols, a + 1, a + cols + 1, a + cols);
      }
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
  }

  /* Overlapping Luxury Rear & Side Halo Sheets (tall in back, framing low in front!) */
  [
    { c: 180, w: 96, yT: 1.98, rT: 2.52, arch: 0.42, p: 4 },
    { c: 128, w: 84, yT: 1.72, rT: 2.42, arch: 0.34, p: 3 },
    { c: 232, w: 84, yT: 1.72, rT: 2.42, arch: 0.34, p: 3 },
    { c: 82,  w: 74, yT: 1.18, rT: 2.28, arch: 0.28, p: 3 },
    { c: 278, w: 74, yT: 1.18, rT: 2.28, arch: 0.28, p: 3 },
    { c: 38,  w: 68, yT: 0.56, rT: 2.18, arch: 0.22, p: 3 },
    { c: 322, w: 68, yT: 0.56, rT: 2.18, arch: 0.22, p: 3 },
    { c: 0,   w: 72, yT: 0.24, rT: 2.12, arch: 0.14, p: 3 }
  ].forEach(function (sh) {
    bouquetGroup.add(new THREE.Mesh(makeWrapSheet(sh.c, sh.w, -1.1, 0.5, sh.yT, sh.rT, sh.arch, sh.p), wrapMat));
  });

  /* Soft Cream Crinkle Tissue Inner Collar */
  for (var tk = 0; tk < 6; tk++) {
    bouquetGroup.add(new THREE.Mesh(makeWrapSheet(tk * 60 + 20, 74, -0.95, 0.48, tk === 2 || tk === 3 ? 1.5 : 0.72, 2.02, 0.22, 5), innerPaperMat));
  }

  /* Tailored Flared Lower Paper Skirt */
  var skirtGeo = new THREE.CylinderGeometry(0.49, 0.96, 1.38, 28, 1, true);
  var skirt = new THREE.Mesh(skirtGeo, wrapMat);
  skirt.position.y = -1.78;
  bouquetGroup.add(skirt);

  /* Fresh Cut Green Stem Bundle Peeking Out the Bottom */
  for (var st = 0; st < 16; st++) {
    var sa = (st / 16) * Math.PI * 2;
    var sr = 0.08 + (st % 3) * 0.11;
    var sLen = rr(1.65, 1.95);
    var stem = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.044, sLen, 6), st % 2 === 0 ? matStem : matLeafDark);
    stem.position.set(Math.cos(sa) * sr, -1.96, Math.sin(sa) * sr);
    stem.rotation.z = -Math.cos(sa) * 0.14;
    stem.rotation.x = Math.sin(sa) * 0.14;
    bouquetGroup.add(stem);
  }

  /* Satin Ribbon Waistband + Sculpted Double-Loop Bow + Flowing Tails */
  var band = new THREE.Mesh(new THREE.TorusGeometry(0.51, 0.085, 12, 32), ribbonMat);
  band.rotation.x = Math.PI / 2;
  band.position.y = -1.08;
  bouquetGroup.add(band);

  var knot = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), ribbonMat);
  knot.scale.set(1.25, 0.95, 0.85);
  knot.position.set(0, -1.08, 0.59);
  bouquetGroup.add(knot);

  function addBowLoop(pts) {
    var c = new THREE.CatmullRomCurve3(pts, true);
    bouquetGroup.add(new THREE.Mesh(new THREE.TubeGeometry(c, 22, 0.068, 8, true), ribbonMat));
  }
  addBowLoop([
    new THREE.Vector3(-0.06, -1.04, 0.58),
    new THREE.Vector3(-0.46, -0.78, 0.72),
    new THREE.Vector3(-0.74, -1.02, 0.74),
    new THREE.Vector3(-0.42, -1.24, 0.66)
  ]);
  addBowLoop([
    new THREE.Vector3(0.06, -1.04, 0.58),
    new THREE.Vector3(0.46, -0.78, 0.72),
    new THREE.Vector3(0.74, -1.02, 0.74),
    new THREE.Vector3(0.42, -1.24, 0.66)
  ]);

  /* Draping Silk Ribbon Tails (gently sway in animation loop!) */
  var tailGroup = new THREE.Group();
  tailGroup.position.set(0, -1.14, 0.6);
  bouquetGroup.add(tailGroup);

  var tailCurveL = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.05, 0, 0),
    new THREE.Vector3(-0.34, -0.45, 0.14),
    new THREE.Vector3(-0.22, -1.05, 0.24),
    new THREE.Vector3(-0.46, -1.62, 0.2)
  ]);
  var tailCurveR = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.05, 0, 0),
    new THREE.Vector3(0.32, -0.48, 0.12),
    new THREE.Vector3(0.24, -1.08, 0.26),
    new THREE.Vector3(0.48, -1.68, 0.18)
  ]);
  var tailGeoL = new THREE.TubeGeometry(tailCurveL, 20, 0.058, 6, false);
  tailGeoL.scale(1.0, 1.0, 0.35);
  var tailGeoR = new THREE.TubeGeometry(tailCurveR, 20, 0.058, 6, false);
  tailGeoR.scale(1.0, 1.0, 0.35);
  tailGroup.add(new THREE.Mesh(tailGeoL, ribbonMat), new THREE.Mesh(tailGeoR, ribbonMat));

  /* ----------------------------------------------------------------------
     Atmospheric Floating Multi-Color Petals & Golden Fairy Bokeh Dust
     ---------------------------------------------------------------------- */
  var dustCount = 72;
  var dustPos = new Float32Array(dustCount * 3);
  var dustSeeds = [];
  for (var di = 0; di < dustCount; di++) {
    var da = rng() * Math.PI * 2;
    var dr = 2.0 + rng() * 3.8;
    var dy = rr(-2.6, 3.2);
    dustPos[di * 3] = Math.cos(da) * dr;
    dustPos[di * 3 + 1] = dy;
    dustPos[di * 3 + 2] = Math.sin(da) * dr;
    dustSeeds.push({ a: da, r: dr, y: dy, sp: rr(0.18, 0.45), ph: rng() * Math.PI * 2 });
  }
  var dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  var dustMat = new THREE.PointsMaterial({
    map: makeBokehTex(),
    color: 0xffe8b2,
    size: 0.24,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  scene.add(new THREE.Points(dustGeo, dustMat));

  var fpColors = [0xffa4c8, 0xffd06a, 0xcba6f7, 0xff8c6b, 0x8ad0ff, 0xfff0f5];
  var fpGeo = makePetalGeo(0.18, 0.22, 0.03, 0.04, 'rose', 2, 2, 0.0);
  var floatingPetals = [];
  for (var fp = 0; fp < 28; fp++) {
    var pm = new THREE.Mesh(fpGeo, new THREE.MeshBasicMaterial({ color: fpColors[fp % fpColors.length], transparent: true, opacity: 0.78, side: THREE.DoubleSide }));
    var fx0 = rr(-4.8, 4.8), fy0 = rr(-3.2, 4.0), fz0 = rr(-3.6, 3.4);
    pm.position.set(fx0, fy0, fz0);
    scene.add(pm);
    floatingPetals.push({ m: pm, x0: fx0, y: fy0, z0: fz0, fall: rr(0.28, 0.62), drift: rr(0.4, 0.9), ph: rng() * Math.PI * 2 });
  }

  /* ----------------------------------------------------------------------
     Mood Sync (Reads body[data-v2-mood]: midnight | rain | golden)
     ---------------------------------------------------------------------- */
  var MOODS = {
    midnight: { top: 0x140a26, mid: 0x301644, bot: 0x0b0616, glow: 0xf49abf, keyC: 0xfff0e0, keyI: 1.18, rimC: 0xf6a6cc, dust: 0xffe8b2 },
    rain:     { top: 0x132238, mid: 0x2a4464, bot: 0x0e1828, glow: 0x8ac4ff, keyC: 0xdcecff, keyI: 1.05, rimC: 0x8cc8ff, dust: 0xc2e6ff },
    golden:   { top: 0x42243c, mid: 0x94545c, bot: 0x2e1726, glow: 0xffd088, keyC: 0xffe2ae, keyI: 1.32, rimC: 0xffbe86, dust: 0xfff0b2 }
  };
  var currentMood = document.body.getAttribute('data-v2-mood') || 'midnight';
  function applyMoodInstant(k) {
    var m = MOODS[k] || MOODS.midnight;
    currentMood = k in MOODS ? k : 'midnight';
    bgUniforms.uTop.value.setHex(m.top);
    bgUniforms.uMid.value.setHex(m.mid);
    bgUniforms.uBottom.value.setHex(m.bot);
    bgUniforms.uGlow.value.setHex(m.glow);
    keyLight.color.setHex(m.keyC);
    keyLight.intensity = m.keyI;
    rimLight.color.setHex(m.rimC);
    dustMat.color.setHex(m.dust);
  }
  applyMoodInstant(currentMood);
  new MutationObserver(function () {
    var mKey = document.body.getAttribute('data-v2-mood') || 'midnight';
    currentMood = mKey in MOODS ? mKey : 'midnight';
  }).observe(document.body, { attributes: true, attributeFilter: ['data-v2-mood'] });

  /* ----------------------------------------------------------------------
     Compact Interactive UI Bar (Views, Paper Swatches, Flower Meanings)
     ---------------------------------------------------------------------- */
  var LEGEND_ITEMS = [
    { name: 'গোলাপ', note: 'ভালোবাসা ও কোমলতা', color: '#e84c86' },
    { name: 'টিউলিপ', note: 'নিখাদ মুগ্ধতা ও যত্ন', color: '#a56ef0' },
    { name: 'সূর্যমুখী', note: 'উজ্জ্বল হাসি ও আলো', color: '#ffcf24' },
    { name: 'লিলি', note: 'স্নিগ্ধতা ও পবিত্রতা', color: '#fff2f6' },
    { name: 'পদ্ম', note: 'শান্ত, অনন্য সৌন্দর্য', color: '#ff9ac2' },
    { name: 'হাইড্রেনজিয়া', note: 'গভীর কৃতজ্ঞতা', color: '#78bfff' },
    { name: 'পিওনি', note: 'আনন্দ ও শুভকামনা', color: '#ff6b86' },
    { name: 'ল্যাভেন্ডার', note: 'প্রশান্তি ও মিষ্টি স্মৃতি', color: '#9f74f8' },
    { name: 'গাঁদা ও ডেইজি', note: 'উষ্ণতা ও সরলতা', color: '#ff8a18' },
    { name: 'বেবিস ব্রেথ ও নীলকুঁড়ি', note: 'চিরস্থায়ী মায়া', color: '#52a8ff' }
  ];

  var ui = document.createElement('div');
  ui.className = 'b3d-ui';
  var legendHtml = LEGEND_ITEMS.map(function (it) {
    return '<div class="b3d-legend-item">' +
      '<span class="b3d-dot" style="background:' + it.color + ';color:' + it.color + '"></span>' +
      '<div><span class="b3d-legend-name">' + it.name + '</span><span class="b3d-legend-note">' + it.note + '</span></div>' +
    '</div>';
  }).join('');

  ui.innerHTML =
    '<div class="b3d-bar-wrap">' +
      '<div class="b3d-legend" id="b3d-legend" role="dialog" aria-label="Bouquet flower guide">' +
        '<div class="b3d-legend-head">' +
          '<span>এই তোড়ার রঙিন ফুলগুলো</span>' +
          '<button type="button" class="b3d-legend-close" id="b3d-legend-close" aria-label="Close">&times;</button>' +
        '</div>' +
        '<div class="b3d-legend-grid">' + legendHtml + '</div>' +
      '</div>' +
      '<div class="b3d-bar" id="b3d-bar" role="toolbar" aria-label="Bouquet controls">' +
        '<button type="button" class="b3d-chip is-active" data-view="front">সামনে</button>' +
        '<button type="button" class="b3d-chip" data-view="top">ওপর</button>' +
        '<button type="button" class="b3d-chip" data-view="close">কাছে</button>' +
        '<button type="button" class="b3d-chip is-active" id="b3d-spin" aria-pressed="true">ঘোরো</button>' +
        '<span class="b3d-divider" aria-hidden="true"></span>' +
        '<div class="b3d-swatches" role="group" aria-label="Wrapping paper color">' +
          '<button type="button" class="b3d-swatch b3d-swatch--blush is-active" data-wrap="blush" aria-label="Blush rose paper"></button>' +
          '<button type="button" class="b3d-swatch b3d-swatch--ivory" data-wrap="ivory" aria-label="Ivory cream paper"></button>' +
          '<button type="button" class="b3d-swatch b3d-swatch--lavender" data-wrap="lavender" aria-label="Lavender paper"></button>' +
        '</div>' +
        '<span class="b3d-divider" aria-hidden="true"></span>' +
        '<button type="button" class="b3d-chip" id="b3d-legend-btn" aria-expanded="false">ফুলের নাম</button>' +
      '</div>' +
      '<span class="b3d-hint">আঙুল দিয়ে ৩৬০° ঘোরিয়ে দেখো · পিঞ্চ করে জুম</span>' +
    '</div>';
  sceneEl.appendChild(ui);

  /* Swipe Isolation on Control Bar & Legend */
  var barEl = ui.querySelector('#b3d-bar');
  var legendEl = ui.querySelector('#b3d-legend');
  [barEl, legendEl].forEach(function (el) {
    ['touchstart', 'touchmove', 'touchend', 'touchcancel', 'pointerdown', 'pointermove', 'pointerup', 'pointercancel'].forEach(function (ev) {
      el.addEventListener(ev, function (e) { e.stopPropagation(); }, { passive: true });
    });
  });

  /* View State & Camera Orbit Controls */
  var defaultDist = 11.5;
  var yaw = 0, pitch = 0.08, dist = defaultDist;
  var targetYaw = 0, targetPitch = 0.08, targetDist = defaultDist;
  var autoSpin = true;

  function calcHeroDist() {
    var w = sceneEl.clientWidth || window.innerWidth;
    var h = sceneEl.clientHeight || window.innerHeight;
    var aspect = Math.max(w / Math.max(h, 1), 0.42);
    var distV = 9.9;
    var distH = 6.9 / aspect;
    return clamp(Math.max(distV, distH), 9.4, 16.5);
  }

  function applyViewPreset(mode) {
    defaultDist = calcHeroDist();
    if (mode === 'front') {
      targetYaw = 0; targetPitch = 0.08; targetDist = defaultDist;
    } else if (mode === 'top') {
      targetPitch = 1.02; targetDist = defaultDist * 0.86;
    } else if (mode === 'close') {
      targetPitch = 0.34; targetDist = defaultDist * 0.56;
    }
  }

  var viewBtns = ui.querySelectorAll('[data-view]');
  for (var vb = 0; vb < viewBtns.length; vb++) {
    (function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        var vMode = btn.getAttribute('data-view');
        for (var k = 0; k < viewBtns.length; k++) viewBtns[k].classList.toggle('is-active', viewBtns[k] === btn);
        applyViewPreset(vMode);
      });
    })(viewBtns[vb]);
  }

  var spinBtn = ui.querySelector('#b3d-spin');
  spinBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    autoSpin = !autoSpin;
    spinBtn.classList.toggle('is-active', autoSpin);
    spinBtn.setAttribute('aria-pressed', autoSpin ? 'true' : 'false');
  });

  var swatchBtns = ui.querySelectorAll('[data-wrap]');
  for (var sw = 0; sw < swatchBtns.length; sw++) {
    (function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        var key = btn.getAttribute('data-wrap');
        drawWrapTexture(key);
        var th = WRAP_THEMES[key] || WRAP_THEMES.blush;
        innerPaperMat.color.set(th.inner);
        ribbonMat.color.setHex(th.ribbon);
        for (var k = 0; k < swatchBtns.length; k++) swatchBtns[k].classList.toggle('is-active', swatchBtns[k] === btn);
      });
    })(swatchBtns[sw]);
  }

  var legendBtn = ui.querySelector('#b3d-legend-btn');
  var legendClose = ui.querySelector('#b3d-legend-close');
  function toggleLegend(open) {
    var next = typeof open === 'boolean' ? open : !legendEl.classList.contains('is-open');
    legendEl.classList.toggle('is-open', next);
    legendBtn.classList.toggle('is-active', next);
    legendBtn.setAttribute('aria-expanded', next ? 'true' : 'false');
  }
  legendBtn.addEventListener('click', function (e) { e.stopPropagation(); toggleLegend(); });
  legendClose.addEventListener('click', function (e) { e.stopPropagation(); toggleLegend(false); });

  /* 360° Touch Spin + Pinch Zoom (100% isolated from Back/Next page swipe!) */
  var activePointers = {};
  var pointerCount = 0;
  var prevPinchDist = null;
  var lastTapTime = 0;

  ['touchstart', 'touchmove', 'touchend', 'touchcancel'].forEach(function (evName) {
    canvas.addEventListener(evName, function (e) {
      if (evName === 'touchmove') e.preventDefault();
      e.stopPropagation();
    }, { passive: evName !== 'touchmove' });
  });

  canvas.addEventListener('pointerdown', function (e) {
    e.stopPropagation();
    activePointers[e.pointerId] = { x: e.clientX, y: e.clientY };
    pointerCount = Object.keys(activePointers).length;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    if (pointerCount === 1) {
      var now = performance.now();
      if (now - lastTapTime < 300) {
        applyViewPreset('front');
        for (var k = 0; k < viewBtns.length; k++) {
          viewBtns[k].classList.toggle('is-active', viewBtns[k].getAttribute('data-view') === 'front');
        }
      }
      lastTapTime = now;
    } else if (pointerCount === 2) {
      var ids = Object.keys(activePointers);
      var a = activePointers[ids[0]], b = activePointers[ids[1]];
      prevPinchDist = Math.hypot(a.x - b.x, a.y - b.y);
    }
  });

  canvas.addEventListener('pointermove', function (e) {
    e.stopPropagation();
    var p = activePointers[e.pointerId];
    if (!p) return;
    var dx = e.clientX - p.x;
    var dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    var ids = Object.keys(activePointers);
    if (ids.length === 1) {
      if (Math.abs(dx) > 0.6 || Math.abs(dy) > 0.6) {
        autoSpin = false;
        spinBtn.classList.remove('is-active');
        spinBtn.setAttribute('aria-pressed', 'false');
      }
      targetYaw += dx * 0.0086;
      targetPitch = clamp(targetPitch + dy * 0.0062, -0.34, 1.08);
    } else if (ids.length === 2) {
      var a = activePointers[ids[0]], b = activePointers[ids[1]];
      var curD = Math.hypot(a.x - b.x, a.y - b.y);
      if (prevPinchDist && prevPinchDist > 10) {
        targetDist = clamp(targetDist * (prevPinchDist / curD), defaultDist * 0.44, defaultDist * 1.42);
      }
      prevPinchDist = curD;
    }
  });

  function endCanvasPtr(e) {
    e.stopPropagation();
    delete activePointers[e.pointerId];
    pointerCount = Object.keys(activePointers).length;
    if (pointerCount < 2) prevPinchDist = null;
    try { canvas.releasePointerCapture(e.pointerId); } catch (err) {}
  }
  canvas.addEventListener('pointerup', endCanvasPtr);
  canvas.addEventListener('pointercancel', endCanvasPtr);

  canvas.addEventListener('wheel', function (e) {
    if (!sceneEl.classList.contains('is-active')) return;
    e.preventDefault();
    e.stopPropagation();
    targetDist = clamp(targetDist + e.deltaY * 0.008, defaultDist * 0.44, defaultDist * 1.42);
  }, { passive: false });

  /* ----------------------------------------------------------------------
     Resize & Render Loop (Sleeps cleanly when Scene 03 is inactive!)
     ---------------------------------------------------------------------- */
  function resize() {
    var w = sceneEl.clientWidth || window.innerWidth;
    var h = sceneEl.clientHeight || window.innerHeight;
    if (w < 10 || h < 10) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    defaultDist = calcHeroDist();
    targetDist = clamp(targetDist, defaultDist * 0.44, defaultDist * 1.42);
  }
  window.addEventListener('resize', resize);
  canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); stopLoop(); }, false);

  var rafId = null;
  var lastTime = performance.now();
  var elapsed = 0;
  var tmpC = new THREE.Color();

  function animate(now) {
    if (!sceneEl.classList.contains('is-active')) { stopLoop(); return; }
    rafId = requestAnimationFrame(animate);

    var dt = Math.min((now - lastTime) * 0.001, 0.05);
    lastTime = now;
    elapsed += dt;

    /* Smooth mood gradient transition */
    var m = MOODS[currentMood];
    var mf = Math.min(dt * 2.2, 1);
    bgUniforms.uTop.value.lerp(tmpC.setHex(m.top), mf);
    bgUniforms.uMid.value.lerp(tmpC.setHex(m.mid), mf);
    bgUniforms.uBottom.value.lerp(tmpC.setHex(m.bot), mf);
    bgUniforms.uGlow.value.lerp(tmpC.setHex(m.glow), mf);
    keyLight.color.lerp(tmpC.setHex(m.keyC), mf);
    keyLight.intensity = lerp(keyLight.intensity, m.keyI, mf);
    rimLight.color.lerp(tmpC.setHex(m.rimC), mf);
    dustMat.color.lerp(tmpC.setHex(m.dust), mf);

    if (autoSpin && pointerCount === 0) {
      targetYaw += dt * 0.28;
    }

    yaw = lerp(yaw, targetYaw, Math.min(dt * 7.5, 1));
    pitch = lerp(pitch, targetPitch, Math.min(dt * 7.5, 1));
    dist = lerp(dist, targetDist, Math.min(dt * 7.5, 1));

    bouquetGroup.rotation.y = yaw;
    bouquetGroup.rotation.x = 0.22 + pitch * 0.85;
    bouquetGroup.position.y = -0.18 + Math.sin(elapsed * 0.9) * 0.08;

    tailGroup.rotation.z = Math.sin(elapsed * 1.45) * 0.045;
    tailGroup.rotation.x = Math.cos(elapsed * 1.1) * 0.035;

    camera.position.set(0, 0.25, dist);
    camera.lookAt(0, -0.12, 0);

    /* Orbiting bokeh fairy dust */
    var dArr = dustGeo.attributes.position.array;
    for (var i = 0; i < dustCount; i++) {
      var ds = dustSeeds[i];
      var a = ds.a + elapsed * ds.sp * 0.25;
      dArr[i * 3] = Math.cos(a) * ds.r;
      dArr[i * 3 + 1] = ds.y + Math.sin(elapsed * 0.7 + ds.ph) * 0.32;
      dArr[i * 3 + 2] = Math.sin(a) * ds.r;
    }
    dustGeo.attributes.position.needsUpdate = true;

    /* Drifting colorful petals */
    for (var p = 0; p < floatingPetals.length; p++) {
      var fp = floatingPetals[p];
      fp.y -= fp.fall * dt;
      if (fp.y < -3.6) fp.y = 4.2;
      fp.m.position.set(fp.x0 + Math.sin(elapsed * fp.drift + fp.ph) * 0.65, fp.y, fp.z0);
      fp.m.rotation.x += dt * 0.9;
      fp.m.rotation.y += dt * 1.1;
    }

    renderer.render(scene, camera);
  }

  function startLoop() {
    if (rafId !== null) return;
    resize();
    defaultDist = calcHeroDist();
    targetDist = dist = defaultDist;
    lastTime = performance.now();
    rafId = requestAnimationFrame(animate);
  }

  function stopLoop() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    toggleLegend(false);
  }

  new MutationObserver(function () {
    if (sceneEl.classList.contains('is-active')) {
      startLoop();
    } else {
      stopLoop();
    }
  }).observe(sceneEl, { attributes: true, attributeFilter: ['class'] });

  if (sceneEl.classList.contains('is-active')) {
    startLoop();
  }
})();