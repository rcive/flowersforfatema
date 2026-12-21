/* ==========================================================================
   A GARDEN MADE OF YOU — 3D LIVING GARDEN (garden3d.js) v5
   Three.js r128 · Always-On 360° Garden Drag + Explore Orbit + Fling Inertia
   Camera-Relative Joystick Movement · Character Stands Still During Camera Drag
   Full backward compatibility with character3d.js, interactions3d.js, bouquet3d.js
   ========================================================================== */
(function () {
  "use strict";

  var THREE = window.THREE;
  var sceneEl = document.getElementById("scene-2");
  var stageEl = document.getElementById("garden-stage");
  if (!sceneEl || !stageEl) return;

  /* ------------------------------------------------------------------------
     World Layout Constants (shared with character3d.js & interactions3d.js)
     ------------------------------------------------------------------------ */
  var WORLD_LIMIT = 47.4;
  var FENCE_POS = 49.4;
  var PLAYER_RADIUS = 0.46;
  var WALK_SPEED = 4.6;
  var RUN_SPEED = 7.9;
  var EYE_HEIGHT = 1.68;

  var LAYOUT = {
    pond: { x: 0, z: 0, waterRadius: 8.85, rimRadius: 9.7, collideRadius: 10.15 },
    arch: { x: 0, z: 32, postHalfSpan: 2.75 },
    gazebo: {
      x: 0,
      z: -26,
      floorY: 0.42,
      radius: 4.65,
      pillarRadius: 4.45,
      stepsZStart: -19.1,
      stepsZEnd: -21.7,
      stepsHalfW: 1.72,
      table: { x: 0, z: -26, radius: 0.88, topY: 1.26 }
    },
    spawn: { x: 0, z: 35.8, yaw: 0 },
    benches: [
      { x: -8.3, z: 8.8, rotY: 2.38 },
      { x: 8.3, z: 8.8, rotY: -2.38 },
      { x: -8.3, z: -8.8, rotY: 0.78 },
      { x: 8.3, z: -8.8, rotY: -0.78 }
    ],
    lanes: [
      { id: "tulip",     nameBn: "টিউলিপ",        nameEn: "Tulips",            xMin: -22.2, xMax: -8.8,  zMin: 15.6,  zMax: 25.4, colors: [0xf6b0c8, 0xfce0d4, 0xdcaee8, 0xf083a8] },
      { id: "rose",      nameBn: "গোলাপ",         nameEn: "Roses",             xMin: 8.8,   xMax: 22.2,  zMin: 15.6,  zMax: 25.4, colors: [0xc44b6c, 0xe88ca2, 0xf8e6dd, 0x9e324f] },
      { id: "sunflower", nameBn: "সূর্যমুখী",      nameEn: "Sunflowers",        xMin: -28.0, xMax: -16.2, zMin: -5.4,  zMax: 7.4,  colors: [0xf2be3e, 0xe59d28, 0xf8d465] },
      { id: "lily",      nameBn: "লিলি",          nameEn: "Lilies",            xMin: 16.2,  xMax: 28.0,  zMin: -5.4,  zMax: 7.4,  colors: [0xfff6ee, 0xfce0e8, 0xf6e6c8, 0xf8c9d7] },
      { id: "lavender",  nameBn: "ল্যাভেন্ডার",    nameEn: "Lavender",          xMin: -24.2, xMax: -10.8, zMin: -25.4, zMax: -14.6, colors: [0xa990d6, 0x8d74c4, 0xc3b0e4] },
      { id: "daisy",     nameBn: "ডেইজি ও গাঁদা", nameEn: "Daisy & Marigold",  xMin: 10.8,  xMax: 24.2,  zMin: -25.4, zMax: -14.6, colors: [0xfffaf2, 0xf4ae32, 0xf7cf6e, 0xe98224] }
    ]
  };

  var SPOTS = [
    { id: "pond",      label: "পদ্ম পুকুর",      x: 0,     z: 12.4,  yaw: 0 },
    { id: "tulip",     label: "টিউলিপ",         x: -15.5, z: 12.8,  yaw: 0.04 },
    { id: "rose",      label: "গোলাপ",          x: 15.5,  z: 12.8,  yaw: -0.04 },
    { id: "sunflower", label: "সূর্যমুখী",       x: -13.6, z: 1.0,   yaw: Math.PI / 2 },
    { id: "lily",      label: "লিলি",           x: 13.6,  z: 1.0,   yaw: -Math.PI / 2 },
    { id: "lavender",  label: "ল্যাভেন্ডার",     x: -17.5, z: -11.6, yaw: 0 },
    { id: "daisy",     label: "ডেইজি ও গাঁদা",  x: 17.5,  z: -11.6, yaw: 0 },
    { id: "gazebo",    label: "গ্যাজেবো",        x: 0,     z: -15.4, yaw: 0 }
  ];

  var MOODS = {
    midnight: {
      skyTop: 0x090b1d,
      skyHorizon: 0x261d3e,
      skyGlow: 0x623b68,
      sunDir: [-0.42, 0.34, -0.84],
      sunColor: 0xd8e0ff,
      sunSize: 0.0,
      moonDir: [0.36, 0.44, -0.82],
      starStrength: 1.0,
      cloudStrength: 0.14,
      fogColor: 0x161228,
      fogDensity: 0.011,
      hemiSky: 0x7686c2,
      hemiGround: 0x261f2b,
      hemiInt: 0.78,
      dirColor: 0xcfd7ff,
      dirInt: 0.94,
      fillColor: 0xf4a8c4,
      fillInt: 0.36,
      exposure: 1.06,
      flowerGlow: 0.28,
      lanternGlow: 1.05,
      fireflyAlpha: 1.0,
      rainAlpha: 0.0,
      windStrength: 0.85,
      waterDeep: 0x0b162a,
      waterShallow: 0x1b2b4a,
      waterRim: 0x4b5c86,
      waterReflect: 0xaabcf2,
      grassTint: 0x5c7c68
    },
    rain: {
      skyTop: 0x151e2c,
      skyHorizon: 0x354354,
      skyGlow: 0x526174,
      sunDir: [0.2, 0.55, -0.8],
      sunColor: 0xc4d4e8,
      sunSize: 0.0,
      moonDir: [-0.3, 0.6, -0.75],
      starStrength: 0.1,
      cloudStrength: 0.88,
      fogColor: 0x2a3544,
      fogDensity: 0.015,
      hemiSky: 0x9ab0c8,
      hemiGround: 0x2a3034,
      hemiInt: 0.94,
      dirColor: 0xbdd0e6,
      dirInt: 0.76,
      fillColor: 0x8ea4be,
      fillInt: 0.38,
      exposure: 1.02,
      flowerGlow: 0.16,
      lanternGlow: 1.18,
      fireflyAlpha: 0.28,
      rainAlpha: 0.9,
      windStrength: 1.6,
      waterDeep: 0x13202e,
      waterShallow: 0x2a3d4f,
      waterRim: 0x61758a,
      waterReflect: 0xc0d2e4,
      grassTint: 0x557564
    },
    golden: {
      skyTop: 0x2b325c,
      skyHorizon: 0xe39a6d,
      skyGlow: 0xf7cf92,
      sunDir: [-0.52, 0.22, -0.82],
      sunColor: 0xffd79e,
      sunSize: 1.0,
      moonDir: [0.4, 0.6, 0.6],
      starStrength: 0.12,
      cloudStrength: 0.32,
      fogColor: 0x9b6e68,
      fogDensity: 0.0085,
      hemiSky: 0xffcfa0,
      hemiGround: 0x5b3b34,
      hemiInt: 0.88,
      dirColor: 0xffca8b,
      dirInt: 1.5,
      fillColor: 0xf4a8c0,
      fillInt: 0.44,
      exposure: 1.0,
      flowerGlow: 0.12,
      lanternGlow: 0.62,
      fireflyAlpha: 0.65,
      rainAlpha: 0.0,
      windStrength: 0.7,
      waterDeep: 0x28344c,
      waterShallow: 0x68545c,
      waterRim: 0xdca88a,
      waterReflect: 0xffdfb0,
      grassTint: 0x869a60
    }
  };

  /* ------------------------------------------------------------------------
     Utility Helpers
     ------------------------------------------------------------------------ */
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function wrapAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }
  function createRng(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }
  function isMobileDevice() {
    return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || "") || window.innerWidth < 760;
  }
  function getActiveMoodKey() {
    var k =
      document.documentElement.getAttribute("data-v2-mood") ||
      (document.body && document.body.getAttribute("data-v2-mood")) ||
      "midnight";
    return MOODS[k] ? k : "midnight";
  }

  /* ------------------------------------------------------------------------
     Mutable Runtime State
     ------------------------------------------------------------------------ */
  var initialized = false;
  var failedInit = false;
  var contextLost = false;
  var sceneActive = false;
  var exploring = false;
  var autoWalk = false;
  var runToggle = false;
  var rafId = 0;
  var lastTime = 0;
  var elapsed = 0;
  var windTime = 0;
  var dressMode = "white";
  var flowerCount = 0;
  var totalFlowers = 21;
  var noteCount = 0;
  var totalNotes = 8;

  // Player state (yaw=0 looks North toward -Z)
  var player = {
    x: LAYOUT.spawn.x,
    y: 0,
    z: LAYOUT.spawn.z,
    yaw: LAYOUT.spawn.yaw,
    vx: 0,
    vz: 0,
    speed: 0,
    isMoving: false,
    isRunning: false,
    isGrounded: true
  };

  // Unwrapped Spherical 360° Orbit Camera State (intro preview + explore mode)
  var cam = {
    yaw: 0,
    targetYaw: 0,
    pitch: 0.2,
    targetPitch: 0.2,
    dist: 4.35,
    targetDist: 4.35,
    actualDist: 4.35,
    velYaw: 0,
    velPitch: 0,
    lastDragTime: 0,
    lookAtY: 1.24,
    focusX: LAYOUT.spawn.x,
    focusY: 1.24,
    focusZ: LAYOUT.spawn.z,
    introYaw: 0,
    introTargetYaw: 0,
    introPitch: 0.16,
    introTargetPitch: 0.16,
    introDist: 35.0,
    introTargetDist: 35.0,
    introVelYaw: 0,
    introVelPitch: 0,
    introUserControlled: false,
    shownOrbitHint: false
  };

  var glide = null; // { fromX, fromZ, fromYaw, fromPitch, toX, toZ, toYaw, toPitch, t, dur }
  var joy = { x: 0, y: 0, active: false, pointerId: null };
  var keys = Object.create(null);
  var activePointers = new Map();
  var lastPinchDist = 0;
  var tapCandidate = null;
  var activeSpotId = "";
  var rainRippleTimer = 0;
  var toastTimer = 0;
  var rippleCursor = 0;

  // External bridges (registered by character3d.js & interactions3d.js)
  var externalChar = null;
  var interactionHandler = null;
  var updatables = [];
  var onDressToggleCb = null;
  var onBouquetClickCb = null;
  var onInteractClickCb = null;

  // Three.js handles
  var renderer, scene, camera, canvas;
  var hemiLight, dirLight, fillLight;
  var lanternLights = [];
  var candleLights = [];
  var skyUniforms, waterUniforms;
  var flowerMaterials = [];
  var grassMaterial, groundMat, lanternHaloMat, fairyBulbMat, fireflyUniforms, rainMat, envelopeGroup;
  var rainLines, rainPositions;
  var petalMesh, petalData = [];
  var butterflyData = [];
  var butterflyLeftWingMesh, butterflyRightWingMesh;
  var birdData = [];
  var birdMesh;
  var wishLanterns = [];
  var wishPadGeo, wishPadMat, wishGlowGeo, wishGlowMat;
  var disposables = [];
  var collidersCircle = [];
  var collidersSegment = [];
  var cameraObstacles = [];
  var moodCur = null;
  var moodTargetKey = getActiveMoodKey();
  var moodObserver = null;
  var sceneObserver = null;
  var raycaster = null;
  var tempMat = null;
  var tempVec = null;
  var tempQuat = null;
  var tempEuler = null;
  var tempColor = null;

  // UI refs
  var uiRoot, enterWrap, enterBtn, exitBtn, dressBtn, dressDot, bouquetBtn, bouquetBadge, statsEl;
  var spotWrap, spotButtons = [];
  var dpadEl, dpadCore, dpadArrows = {}, joyHintEl;
  var interactWrap, interactBtn, interactIconEl, interactLabelEl, interactKeyEl;
  var runBtn, autoBtn, toastEl, loaderEl, loaderFillEl, loaderSubEl;

  /* ------------------------------------------------------------------------
     Terrain Height & Collision Solver (Player + Camera Ray Occlusion)
     ------------------------------------------------------------------------ */
  function getGroundY(x, z) {
    var g = LAYOUT.gazebo;
    var dx = x - g.x;
    var dz = z - g.z;
    var dist = Math.hypot(dx, dz);
    if (dist <= g.radius - 0.12) return g.floorY;
    if (Math.abs(x - g.x) <= g.stepsHalfW + 0.18 && z >= g.stepsZEnd && z <= g.stepsZStart) {
      var t = clamp((g.stepsZStart - z) / (g.stepsZStart - g.stepsZEnd), 0, 1);
      return t * g.floorY;
    }
    return 0;
  }

  function buildCollisionMap() {
    collidersCircle = [];
    collidersSegment = [];
    cameraObstacles = [];

    collidersCircle.push({ x: LAYOUT.pond.x, z: LAYOUT.pond.z, r: LAYOUT.pond.collideRadius });

    var archL = { x: LAYOUT.arch.x - LAYOUT.arch.postHalfSpan, z: LAYOUT.arch.z, r: 0.48 };
    var archR = { x: LAYOUT.arch.x + LAYOUT.arch.postHalfSpan, z: LAYOUT.arch.z, r: 0.48 };
    collidersCircle.push(archL, archR);
    cameraObstacles.push(
      { x: archL.x, z: archL.z, r: 0.56, maxY: 5.8 },
      { x: archR.x, z: archR.z, r: 0.56, maxY: 5.8 }
    );

    var g = LAYOUT.gazebo;
    var pillars = [];
    for (var i = 0; i < 8; i++) {
      var ang = (i + 0.5) * (Math.PI / 4);
      var px = g.x + Math.sin(ang) * g.pillarRadius;
      var pz = g.z + Math.cos(ang) * g.pillarRadius;
      pillars.push({ x: px, z: pz });
      collidersCircle.push({ x: px, z: pz, r: 0.3 });
      cameraObstacles.push({ x: px, z: pz, r: 0.48, maxY: g.floorY + 3.9 });
    }
    for (var j = 0; j < 7; j++) {
      collidersSegment.push({
        ax: pillars[j].x, az: pillars[j].z,
        bx: pillars[j + 1].x, bz: pillars[j + 1].z,
        r: 0.18
      });
    }

    collidersCircle.push({ x: g.table.x, z: g.table.z, r: g.table.radius });

    LAYOUT.benches.forEach(function (b) {
      var sx = Math.cos(b.rotY) * 0.62;
      var sz = -Math.sin(b.rotY) * 0.62;
      collidersCircle.push({ x: b.x - sx, z: b.z - sz, r: 0.55 });
      collidersCircle.push({ x: b.x + sx, z: b.z + sz, r: 0.55 });
      collidersCircle.push({ x: b.x, z: b.z, r: 0.52 });
    });
  }

  function resolveCollisions(x, z, radius) {
    var r = radius || PLAYER_RADIUS;
    for (var pass = 0; pass < 2; pass++) {
      for (var i = 0; i < collidersCircle.length; i++) {
        var c = collidersCircle[i];
        var dx = x - c.x;
        var dz = z - c.z;
        var minD = c.r + r;
        var d2 = dx * dx + dz * dz;
        if (d2 < minD * minD) {
          var d = Math.sqrt(d2) || 0.0001;
          var push = minD - d;
          x += (dx / d) * push;
          z += (dz / d) * push;
        }
      }
      for (var s = 0; s < collidersSegment.length; s++) {
        var seg = collidersSegment[s];
        var abx = seg.bx - seg.ax;
        var abz = seg.bz - seg.az;
        var abLen2 = abx * abx + abz * abz || 1;
        var t = clamp(((x - seg.ax) * abx + (z - seg.az) * abz) / abLen2, 0, 1);
        var cx = seg.ax + abx * t;
        var cz = seg.az + abz * t;
        var sx = x - cx;
        var sz = z - cz;
        var minS = seg.r + r;
        var sd2 = sx * sx + sz * sz;
        if (sd2 < minS * minS) {
          var sd = Math.sqrt(sd2) || 0.0001;
          x += (sx / sd) * (minS - sd);
          z += (sz / sd) * (minS - sd);
        }
      }
      x = clamp(x, -WORLD_LIMIT, WORLD_LIMIT);
      z = clamp(z, -WORLD_LIMIT, WORLD_LIMIT);
    }
    return { x: x, z: z };
  }

  function solveCameraDistance(fx, fy, fz, dirX, dirY, dirZ, maxDist) {
    var safeDist = maxDist;
    var bound = FENCE_POS - 0.85;

    if (dirX > 0.0001) safeDist = Math.min(safeDist, (bound - fx) / dirX);
    else if (dirX < -0.0001) safeDist = Math.min(safeDist, (-bound - fx) / dirX);
    if (dirZ > 0.0001) safeDist = Math.min(safeDist, (bound - fz) / dirZ);
    else if (dirZ < -0.0001) safeDist = Math.min(safeDist, (-bound - fz) / dirZ);

    var a = dirX * dirX + dirZ * dirZ;
    if (a > 0.0001) {
      for (var i = 0; i < cameraObstacles.length; i++) {
        var obs = cameraObstacles[i];
        var ox = fx - obs.x;
        var oz = fz - obs.z;
        var b = 2 * (ox * dirX + oz * dirZ);
        var c = ox * ox + oz * oz - obs.r * obs.r;
        var disc = b * b - 4 * a * c;
        if (disc <= 0) continue;
        var tHit = (-b - Math.sqrt(disc)) / (2 * a);
        if (tHit > 0.15 && tHit < safeDist) {
          var hitY = fy + dirY * tHit;
          if (hitY <= obs.maxY) {
            safeDist = Math.min(safeDist, Math.max(1.25, tHit - 0.16));
          }
        }
      }
    }

    return clamp(safeDist, 1.35, maxDist);
  }

  /* ------------------------------------------------------------------------
     Procedural Canvas Textures (0 KB Network Download)
     ------------------------------------------------------------------------ */
  function track(obj) {
    if (obj) disposables.push(obj);
    return obj;
  }

  function makeBokehTexture() {
    var c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    var ctx = c.getContext("2d");
    var g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
    g.addColorStop(0.0, "rgba(255,252,244,1.0)");
    g.addColorStop(0.18, "rgba(255,244,220,0.88)");
    g.addColorStop(0.45, "rgba(255,222,190,0.34)");
    g.addColorStop(0.75, "rgba(248,200,170,0.08)");
    g.addColorStop(1.0, "rgba(255,200,170,0.0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return track(new THREE.CanvasTexture(c));
  }

  function makePetalTexture() {
    var c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    var ctx = c.getContext("2d");
    ctx.clearRect(0, 0, 128, 128);
    ctx.save();
    ctx.translate(64, 64);
    ctx.beginPath();
    ctx.moveTo(0, -52);
    ctx.bezierCurveTo(42, -46, 52, 8, 22, 42);
    ctx.quadraticCurveTo(0, 58, -22, 42);
    ctx.bezierCurveTo(-52, 8, -42, -46, 0, -52);
    ctx.closePath();
    var g = ctx.createLinearGradient(0, -52, 0, 52);
    g.addColorStop(0.0, "rgba(255,255,255,0.96)");
    g.addColorStop(0.72, "rgba(255,244,248,0.88)");
    g.addColorStop(1.0, "rgba(255,228,238,0.45)");
    ctx.fillStyle = g;
    ctx.fill();
    ctx.restore();
    var tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return track(tex);
  }

  function makeGrassTexture() {
    var c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    var ctx = c.getContext("2d");
    ctx.fillStyle = "#5c7a62";
    ctx.fillRect(0, 0, 512, 512);
    var rng = createRng(9041);
    for (var i = 0; i < 6200; i++) {
      var x = rng() * 512;
      var y = rng() * 512;
      var r = 2 + rng() * 9;
      var l = rng();
      ctx.fillStyle = l > 0.6
        ? "rgba(134, 168, 122, 0.14)"
        : l > 0.28
          ? "rgba(62, 92, 68, 0.18)"
          : "rgba(38, 60, 44, 0.15)";
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(16, 16);
    tex.encoding = THREE.sRGBEncoding;
    return track(tex);
  }

  function makeSignTexture(line1, line2) {
    var c = document.createElement("canvas");
    c.width = 512;
    c.height = 200;
    var ctx = c.getContext("2d");
    ctx.fillStyle = "#2b1c22";
    ctx.fillRect(0, 0, 512, 200);
    ctx.strokeStyle = "rgba(242, 213, 186, 0.65)";
    ctx.lineWidth = 6;
    ctx.strokeRect(12, 12, 488, 176);
    ctx.fillStyle = "#fdf4eb";
    ctx.textAlign = "center";
    ctx.font = "600 44px Georgia, serif";
    ctx.fillText(line1, 256, 92);
    ctx.fillStyle = "#f2d5ba";
    ctx.font = "400 28px 'Hind Siliguri', sans-serif";
    ctx.fillText(line2, 256, 146);
    var tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return track(tex);
  }

  /* ------------------------------------------------------------------------
     SVG Icon Library (Minimal Luxury Hairline Strokes)
     ------------------------------------------------------------------------ */
  var ICONS = {
    walk: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="13" cy="5" r="2"/><path d="M9 21l2.2-6 3.3 2.5V21M7 13l3.5-4 3 2 3.5-1"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
    bouquet: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"/><path d="M7.5 11.5a2.5 2.5 0 1 0-1-4.8"/><path d="M16.5 11.5a2.5 2.5 0 1 1 1-4.8"/><path d="M8 13l4 8 4-8"/><path d="M9.5 17h5"/></svg>',
    run: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L4 14h6l-1 8 9-12h-6l1-8z"/></svg>',
    auto: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="6 4 20 12 6 20 6 4"/></svg>',
    pause: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="8" y1="5" x2="8" y2="19"/><line x1="16" y1="5" x2="16" y2="19"/></svg>',
    arrowUp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 15l-6-6-6 6"/></svg>',
    arrowDown: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>',
    arrowLeft: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
    arrowRight: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>',
    letter: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>',
    sparkle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.3L19 10l-5.1 1.7L12 17l-1.9-5.3L5 10l5.1-1.7z"/></svg>',
    water: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3s6 6.2 6 10.5a6 6 0 1 1-12 0C6 9.2 12 3 12 3z"/></svg>',
    flower: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="2.6"/><path d="M12 4a3 3 0 0 1 2.2 5A3 3 0 0 1 19 12a3 3 0 0 1-4.8 2.4A3 3 0 0 1 12 20a3 3 0 0 1-2.2-5A3 3 0 0 1 5 12a3 3 0 0 1 4.8-2.4A3 3 0 0 1 12 4z"/></svg>'
  };

  /* ------------------------------------------------------------------------
     Build HUD DOM
     ------------------------------------------------------------------------ */
  function buildUI() {
    if (uiRoot) return;

    uiRoot = document.createElement("div");
    uiRoot.className = "g3d-ui";

    enterWrap = document.createElement("div");
    enterWrap.className = "g3d-enter-wrap";
    enterBtn = document.createElement("button");
    enterBtn.type = "button";
    enterBtn.className = "g3d-enter-btn";
    enterBtn.innerHTML = ICONS.walk + '<span>হাঁটো · Enter 3D Garden</span>';
    enterWrap.appendChild(enterBtn);
    uiRoot.appendChild(enterWrap);

    var hud = document.createElement("div");
    hud.className = "g3d-hud";

    var topbar = document.createElement("div");
    topbar.className = "g3d-topbar";

    var topLeft = document.createElement("div");
    topLeft.className = "g3d-topbar-left";

    exitBtn = document.createElement("button");
    exitBtn.type = "button";
    exitBtn.className = "g3d-pill-btn";
    exitBtn.innerHTML = ICONS.back + '<span>Exit</span>';
    topLeft.appendChild(exitBtn);

    dressBtn = document.createElement("button");
    dressBtn.type = "button";
    dressBtn.className = "g3d-pill-btn";
    dressBtn.title = "Switch Dress Color";
    dressBtn.innerHTML = '<span class="g3d-swatch-dot"></span><span class="g3d-hide-xs">Dress</span>';
    dressDot = dressBtn.querySelector(".g3d-swatch-dot");
    dressBtn.style.display = "none";
    topLeft.appendChild(dressBtn);

    var topRight = document.createElement("div");
    topRight.className = "g3d-topbar-right";

    bouquetBtn = document.createElement("button");
    bouquetBtn.type = "button";
    bouquetBtn.className = "g3d-pill-btn g3d-pill-btn--next";
    bouquetBtn.innerHTML = ICONS.bouquet + '<span>Bouquet</span><span class="g3d-badge-count">0</span>';
    bouquetBadge = bouquetBtn.querySelector(".g3d-badge-count");
    topRight.appendChild(bouquetBtn);

    topbar.appendChild(topLeft);
    topbar.appendChild(topRight);
    hud.appendChild(topbar);

    spotWrap = document.createElement("div");
    spotWrap.className = "g3d-spots";
    spotButtons = SPOTS.map(function (s) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "g3d-spot-chip";
      btn.dataset.spot = s.id;
      btn.textContent = s.label;
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        teleportToSpot(s);
      });
      spotWrap.appendChild(btn);
      return btn;
    });
    hud.appendChild(spotWrap);

    statsEl = document.createElement("div");
    statsEl.className = "g3d-stats";
    statsEl.style.display = "none";
    hud.appendChild(statsEl);

    dpadEl = document.createElement("div");
    dpadEl.className = "g3d-dpad";
    dpadEl.setAttribute("aria-label", "Move around garden");
    dpadEl.innerHTML =
      '<div class="g3d-dpad-ring"></div>' +
      '<div class="g3d-dpad-arrow g3d-dpad-arrow--up">' + ICONS.arrowUp + '</div>' +
      '<div class="g3d-dpad-arrow g3d-dpad-arrow--down">' + ICONS.arrowDown + '</div>' +
      '<div class="g3d-dpad-arrow g3d-dpad-arrow--left">' + ICONS.arrowLeft + '</div>' +
      '<div class="g3d-dpad-arrow g3d-dpad-arrow--right">' + ICONS.arrowRight + '</div>' +
      '<div class="g3d-dpad-core"></div>' +
      '<div class="g3d-joy-hint">হাঁটতে টানো</div>';
    dpadCore = dpadEl.querySelector(".g3d-dpad-core");
    joyHintEl = dpadEl.querySelector(".g3d-joy-hint");
    dpadArrows.up = dpadEl.querySelector(".g3d-dpad-arrow--up");
    dpadArrows.down = dpadEl.querySelector(".g3d-dpad-arrow--down");
    dpadArrows.left = dpadEl.querySelector(".g3d-dpad-arrow--left");
    dpadArrows.right = dpadEl.querySelector(".g3d-dpad-arrow--right");
    hud.appendChild(dpadEl);

    interactWrap = document.createElement("div");
    interactWrap.className = "g3d-interact-wrap";
    interactBtn = document.createElement("button");
    interactBtn.type = "button";
    interactBtn.className = "g3d-interact-btn";
    interactBtn.innerHTML =
      '<span class="g3d-interact-icon">' + ICONS.sparkle + '</span>' +
      '<span class="g3d-interact-label">Interact</span>' +
      '<span class="g3d-interact-key">E</span>';
    interactIconEl = interactBtn.querySelector(".g3d-interact-icon");
    interactLabelEl = interactBtn.querySelector(".g3d-interact-label");
    interactKeyEl = interactBtn.querySelector(".g3d-interact-key");
    interactWrap.appendChild(interactBtn);
    hud.appendChild(interactWrap);

    var side = document.createElement("div");
    side.className = "g3d-side-actions";
    var sideRow = document.createElement("div");
    sideRow.className = "g3d-side-row";

    runBtn = document.createElement("button");
    runBtn.type = "button";
    runBtn.className = "g3d-run-btn";
    runBtn.innerHTML = ICONS.run + '<span>Run</span>';
    sideRow.appendChild(runBtn);

    autoBtn = document.createElement("button");
    autoBtn.type = "button";
    autoBtn.className = "g3d-auto-btn";
    autoBtn.innerHTML = ICONS.auto + '<span>Auto</span>';
    sideRow.appendChild(autoBtn);

    side.appendChild(sideRow);

    var kbHint = document.createElement("div");
    kbHint.className = "g3d-kb-hint";
    kbHint.textContent = "Drag 360° Rotate · WASD / Joystick Walk · Scroll Zoom · E Interact";
    side.appendChild(kbHint);
    hud.appendChild(side);

    uiRoot.appendChild(hud);
    sceneEl.appendChild(uiRoot);

    toastEl = document.createElement("div");
    toastEl.className = "g3d-toast";
    document.body.appendChild(toastEl);

    loaderEl = document.createElement("div");
    loaderEl.className = "g3d-loader";
    loaderEl.innerHTML =
      '<div class="g3d-loader-card">' +
      '<h3 class="g3d-loader-title">Entering the Garden</h3>' +
      '<p class="g3d-loader-sub">বাগান সাজানো হচ্ছে…</p>' +
      '<div class="g3d-loader-track"><div class="g3d-loader-fill"></div></div>' +
      '</div>';
    loaderFillEl = loaderEl.querySelector(".g3d-loader-fill");
    loaderSubEl = loaderEl.querySelector(".g3d-loader-sub");
    sceneEl.appendChild(loaderEl);

    [enterWrap, topbar, spotWrap, interactWrap, side].forEach(isolateElementEvents);

    enterBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      setExploring(true);
    });
    exitBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      setExploring(false);
    });
    dressBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      var next = dressMode === "white" ? "pink" : "white";
      setDressSwatch(next);
      if (externalChar && typeof externalChar.setDressColor === "function") {
        externalChar.setDressColor(next);
      }
      if (onDressToggleCb) onDressToggleCb(next);
      showToast(next === "pink" ? "প্যাস্টেল পিংক ড্রেস 🌸" : "আইভরি হোয়াইট ড্রেস 🤍", 1800);
    });
    bouquetBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      if (onBouquetClickCb) {
        onBouquetClickCb();
      } else {
        goScene(3);
      }
    });
    interactBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      triggerInteract();
    });
    runBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      runToggle = !runToggle;
      runBtn.classList.toggle("is-active", runToggle);
    });
    autoBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      setAutoWalk(!autoWalk);
    });

    bindJoystick();
  }

  function isolateElementEvents(el) {
    ["touchstart", "touchmove", "touchend", "pointerdown", "pointermove", "pointerup"].forEach(function (ev) {
      el.addEventListener(ev, function (e) { e.stopPropagation(); }, { passive: true });
    });
  }

  function bindJoystick() {
    var maxR = 36;

    function resetJoy() {
      joy.x = 0;
      joy.y = 0;
      joy.active = false;
      joy.pointerId = null;
      dpadEl.classList.remove("is-active");
      dpadCore.style.transform = "translate3d(0,0,0)";
      dpadArrows.up.classList.remove("is-lit");
      dpadArrows.down.classList.remove("is-lit");
      dpadArrows.left.classList.remove("is-lit");
      dpadArrows.right.classList.remove("is-lit");
    }

    function updateFromClient(clientX, clientY) {
      var rect = dpadEl.getBoundingClientRect();
      var cx = rect.left + rect.width * 0.5;
      var cy = rect.top + rect.height * 0.5;
      var dx = clientX - cx;
      var dy = clientY - cy;
      var r = Math.min(maxR, rect.width * 0.34);
      var d = Math.hypot(dx, dy);
      if (d > r) {
        dx = (dx / d) * r;
        dy = (dy / d) * r;
      }
      joy.x = dx / r;
      joy.y = dy / r;
      dpadCore.style.transform = "translate3d(" + dx.toFixed(1) + "px," + dy.toFixed(1) + "px,0)";
      dpadArrows.up.classList.toggle("is-lit", joy.y < -0.25);
      dpadArrows.down.classList.toggle("is-lit", joy.y > 0.25);
      dpadArrows.left.classList.toggle("is-lit", joy.x < -0.25);
      dpadArrows.right.classList.toggle("is-lit", joy.x > 0.25);
      if (Math.hypot(joy.x, joy.y) > 0.16 && autoWalk) setAutoWalk(false);
    }

    dpadEl.addEventListener("pointerdown", function (e) {
      e.stopPropagation();
      e.preventDefault();
      joy.active = true;
      joy.pointerId = e.pointerId;
      dpadEl.classList.add("is-active");
      if (joyHintEl) joyHintEl.style.opacity = "0";
      try { dpadEl.setPointerCapture(e.pointerId); } catch (_) {}
      updateFromClient(e.clientX, e.clientY);
    }, { passive: false });

    dpadEl.addEventListener("pointermove", function (e) {
      if (!joy.active || e.pointerId !== joy.pointerId) return;
      e.stopPropagation();
      e.preventDefault();
      updateFromClient(e.clientX, e.clientY);
    }, { passive: false });

    ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (ev) {
      dpadEl.addEventListener(ev, function (e) {
        if (joy.pointerId !== null && e.pointerId !== undefined && e.pointerId !== joy.pointerId) return;
        e.stopPropagation();
        resetJoy();
      }, { passive: true });
    });

    ["touchstart", "touchmove"].forEach(function (ev) {
      dpadEl.addEventListener(ev, function (e) {
        e.stopPropagation();
        if (e.cancelable) e.preventDefault();
      }, { passive: false });
    });

    window.addEventListener("blur", resetJoy);
  }

  /* ------------------------------------------------------------------------
     Smooth 360° Orbit Drag / Pinch / Tap / Keyboard Controls
     Works immediately on Scene 2 preview AND inside Explore mode.
     Character always stays completely still while dragging the screen.
     ------------------------------------------------------------------------ */
  function bindInputs() {
    canvas.addEventListener("contextmenu", function (e) {
      if (sceneActive) e.preventDefault();
    });

    canvas.addEventListener("pointerdown", function (e) {
      if (!sceneActive) return;
      e.stopPropagation();

      if (!exploring) {
        cam.introUserControlled = true;
        cam.introTargetYaw = cam.introYaw;
        cam.introTargetPitch = cam.introPitch;
        cam.introVelYaw = 0;
        cam.introVelPitch = 0;
      } else {
        glide = null;
        cam.velYaw = 0;
        cam.velPitch = 0;
      }

      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY, t: performance.now() });
      canvas.classList.add("is-dragging");
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}

      if (activePointers.size === 1) {
        tapCandidate = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId };
      } else {
        tapCandidate = null;
        if (activePointers.size === 2) {
          var pts = Array.from(activePointers.values());
          lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        }
      }
    }, { passive: false });

    canvas.addEventListener("pointermove", function (e) {
      if (!sceneActive || !activePointers.has(e.pointerId)) return;
      if (e.pointerType === "mouse" && e.buttons === 0) {
        onPointerEnd(e);
        return;
      }

      e.stopPropagation();
      e.preventDefault();

      var now = performance.now();
      var prev = activePointers.get(e.pointerId);
      var dx = e.clientX - prev.x;
      var dy = e.clientY - prev.y;
      var moveDt = Math.max(0.008, (now - prev.t) * 0.001);
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY, t: now });

      if (activePointers.size === 1) {
        if (tapCandidate && Math.hypot(e.clientX - tapCandidate.x, e.clientY - tapCandidate.y) > 8) {
          tapCandidate = null;
        }
        var sens = isMobileDevice() ? 0.0086 : 0.0072;
        var dYaw = -dx * sens;

        if (!exploring) {
          var dIntroPitch = dy * sens * 0.65;
          cam.introTargetYaw += dYaw;
          cam.introTargetPitch = clamp(cam.introTargetPitch + dIntroPitch, 0.08, 0.95);
          cam.introVelYaw = lerp(cam.introVelYaw, clamp(dYaw / moveDt, -6.5, 6.5), 0.55);
          cam.introVelPitch = lerp(cam.introVelPitch, clamp(dIntroPitch / moveDt, -3.5, 3.5), 0.55);
          cam.lastDragTime = now;
        } else {
          var dPitch = externalChar ? (dy * sens * 0.72) : (-dy * sens * 0.72);
          cam.targetYaw += dYaw;
          if (externalChar) {
            cam.targetPitch = clamp(cam.targetPitch + dPitch, -0.18, 1.18);
          } else {
            cam.targetPitch = clamp(cam.targetPitch + dPitch, -0.42, 0.58);
          }
          cam.velYaw = lerp(cam.velYaw, clamp(dYaw / moveDt, -7.2, 7.2), 0.55);
          cam.velPitch = lerp(cam.velPitch, clamp(dPitch / moveDt, -4.0, 4.0), 0.55);
          cam.lastDragTime = now;
          glide = null;
        }
      } else if (activePointers.size === 2) {
        var pts = Array.from(activePointers.values());
        var pd = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (lastPinchDist > 0) {
          if (!exploring) {
            cam.introTargetDist = clamp(cam.introTargetDist - (pd - lastPinchDist) * 0.048, 14.0, 48.0);
          } else if (externalChar) {
            cam.targetDist = clamp(cam.targetDist - (pd - lastPinchDist) * 0.017, 1.9, 9.8);
          }
        }
        lastPinchDist = pd;
      }
    }, { passive: false });

    function onPointerEnd(e) {
      if (!activePointers.has(e.pointerId)) return;
      if (sceneActive) e.stopPropagation();
      activePointers.delete(e.pointerId);
      if (activePointers.size < 2) lastPinchDist = 0;
      if (activePointers.size === 0) {
        canvas.classList.remove("is-dragging");
        if (performance.now() - cam.lastDragTime > 95) {
          cam.velYaw = 0;
          cam.velPitch = 0;
          cam.introVelYaw = 0;
          cam.introVelPitch = 0;
        }
      }

      if (tapCandidate && tapCandidate.id === e.pointerId && sceneActive) {
        var dtTap = performance.now() - tapCandidate.t;
        if (dtTap < 330) handleWorldTap(e.clientX, e.clientY);
        tapCandidate = null;
      }
    }

    ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (ev) {
      canvas.addEventListener(ev, onPointerEnd, { passive: true });
    });

    ["touchstart", "touchmove"].forEach(function (ev) {
      canvas.addEventListener(ev, function (e) {
        if (!sceneActive) return;
        e.stopPropagation();
        if (e.cancelable) e.preventDefault();
      }, { passive: false });
    });

    canvas.addEventListener("wheel", function (e) {
      if (!sceneActive) return;
      e.preventDefault();
      if (!exploring) {
        cam.introUserControlled = true;
        cam.introTargetDist = clamp(cam.introTargetDist + e.deltaY * 0.018, 14.0, 48.0);
      } else if (externalChar) {
        cam.targetDist = clamp(cam.targetDist + e.deltaY * 0.0046, 1.9, 9.8);
      } else {
        camera.fov = clamp(camera.fov + e.deltaY * 0.02, 42, 70);
        camera.updateProjectionMatrix();
      }
    }, { passive: false });

    window.addEventListener("keydown", function (e) {
      if (!exploring || !sceneActive) return;
      var tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : "";
      if (tag === "input" || tag === "textarea") return;

      var k = e.key.toLowerCase();
      if (k === "w" || k === "a" || k === "s" || k === "d" || k.indexOf("arrow") === 0) {
        keys[k] = true;
        if (autoWalk) setAutoWalk(false);
        glide = null;
      } else if (k === "shift") {
        keys.shift = true;
      } else if (k === "e" || k === " ") {
        if (interactWrap && interactWrap.classList.contains("is-visible")) {
          e.preventDefault();
          triggerInteract();
        }
      } else if (k === "escape") {
        var openModal = document.querySelector(".g3d-note-modal.is-open");
        if (!openModal) setExploring(false);
      }
    });

    window.addEventListener("keyup", function (e) {
      var k = e.key.toLowerCase();
      keys[k] = false;
      if (k === "shift") keys.shift = false;
    });

    window.addEventListener("blur", function () {
      Object.keys(keys).forEach(function (k) { keys[k] = false; });
      activePointers.clear();
      lastPinchDist = 0;
      tapCandidate = null;
      if (canvas) canvas.classList.remove("is-dragging");
      cam.velYaw = 0;
      cam.velPitch = 0;
      cam.introVelYaw = 0;
      cam.introVelPitch = 0;
    });

    window.addEventListener("resize", handleResize);
  }

  function handleWorldTap(clientX, clientY) {
    if (!raycaster || !camera) return;
    var rect = canvas.getBoundingClientRect();
    var ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
    var ndcY = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);

    if (exploring && interactionHandler && typeof interactionHandler.onTapWorld === "function") {
      if (interactionHandler.onTapWorld(raycaster)) return;
    }

    var plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.06);
    var hit = new THREE.Vector3();
    if (raycaster.ray.intersectPlane(plane, hit)) {
      if (Math.hypot(hit.x - LAYOUT.pond.x, hit.z - LAYOUT.pond.z) <= LAYOUT.pond.waterRadius - 0.15) {
        spawnRipple(hit.x, hit.z, 1.0);
        if (Math.random() < 0.35) spawnWishLantern(hit.x, hit.z);
      }
    }
  }

  function triggerInteract() {
    if (onInteractClickCb) {
      onInteractClickCb();
    } else if (interactionHandler && typeof interactionHandler.onInteract === "function") {
      interactionHandler.onInteract();
    }
  }

  /* ------------------------------------------------------------------------
     Build 3D Scene Geometry, Soft Shadows & Shaders
     ------------------------------------------------------------------------ */
  function initThree() {
    if (initialized || failedInit) return;
    if (!window.THREE) {
      failedInit = true;
      return;
    }
    THREE = window.THREE;

    try {
      canvas = document.createElement("canvas");
      canvas.id = "g3d-canvas";
      canvas.setAttribute("aria-label", "Interactive 3D romantic garden");
      canvas.style.pointerEvents = "auto";
      canvas.style.touchAction = "none";
      stageEl.appendChild(canvas);

      renderer = new THREE.WebGLRenderer({
        canvas: canvas,
        antialias: !isMobileDevice(),
        alpha: false,
        powerPreference: "high-performance"
      });
      renderer.outputEncoding = THREE.sRGBEncoding;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = MOODS[moodTargetKey].exposure;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobileDevice() ? 1.45 : 1.75));
      renderer.setSize(stageEl.clientWidth || window.innerWidth, stageEl.clientHeight || window.innerHeight, false);

      canvas.addEventListener("webglcontextlost", function (e) {
        e.preventDefault();
        contextLost = true;
        cancelAnimationFrame(rafId);
        showToast("3D view paused — restoring…", 2500);
      });
      canvas.addEventListener("webglcontextrestored", function () {
        contextLost = false;
        lastTime = performance.now();
        if (sceneActive) loop(lastTime);
      });

      scene = new THREE.Scene();
      moodCur = cloneMoodState(moodTargetKey);
      scene.fog = new THREE.FogExp2(moodCur.fogColor.getHex(), moodCur.fogDensity);
      scene.background = moodCur.fogColor.clone();

      camera = new THREE.PerspectiveCamera(
        isMobileDevice() ? 60 : 54,
        (stageEl.clientWidth || window.innerWidth) / Math.max(1, stageEl.clientHeight || window.innerHeight),
        0.15,
        240
      );

      raycaster = new THREE.Raycaster();
      tempMat = new THREE.Matrix4();
      tempVec = new THREE.Vector3();
      tempQuat = new THREE.Quaternion();
      tempEuler = new THREE.Euler(0, 0, 0, "YXZ");
      tempColor = new THREE.Color();

      var bokehTex = makeBokehTexture();
      var petalTex = makePetalTexture();

      buildCollisionMap();
      buildLighting();
      buildSkyDome();
      buildGroundAndPaths();
      buildPond();
      buildArch(bokehTex);
      buildGazebo(bokehTex);
      buildFlowerBeds();
      buildGrassField();
      buildBenches();
      buildLanterns(bokehTex);
      buildTrees();
      buildFence();
      buildSignpost();
      buildButterflies();
      buildBirds();
      buildFireflies(bokehTex);
      buildFallingPetals(petalTex);
      buildRain();

      wishPadGeo = track(new THREE.CylinderGeometry(0.16, 0.14, 0.04, 8));
      wishPadMat = track(new THREE.MeshBasicMaterial({ color: 0xf0d2be }));
      wishGlowGeo = track(new THREE.CylinderGeometry(0.08, 0.09, 0.18, 8));
      wishGlowMat = track(new THREE.MeshBasicMaterial({ color: 0xffd280 }));

      bindInputs();
      stageEl.classList.add("g3d-ready");
      sceneEl.classList.add("g3d-active");
      applyMoodImmediate(moodTargetKey);

      initialized = true;
      lastTime = performance.now();
      if (sceneActive) loop(lastTime);

      document.dispatchEvent(new CustomEvent("garden3d:ready", { detail: window.Garden3D }));
    } catch (err) {
      failedInit = true;
      if (canvas && canvas.parentNode) canvas.parentNode.removeChild(canvas);
      console.warn("[Garden3D] WebGL fallback to 2D SVG:", err);
    }
  }

  function cloneMoodState(key) {
    var m = MOODS[key] || MOODS.midnight;
    return {
      skyTop: new THREE.Color(m.skyTop),
      skyHorizon: new THREE.Color(m.skyHorizon),
      skyGlow: new THREE.Color(m.skyGlow),
      sunDir: new THREE.Vector3(m.sunDir[0], m.sunDir[1], m.sunDir[2]).normalize(),
      sunColor: new THREE.Color(m.sunColor),
      sunSize: m.sunSize,
      moonDir: new THREE.Vector3(m.moonDir[0], m.moonDir[1], m.moonDir[2]).normalize(),
      starStrength: m.starStrength,
      cloudStrength: m.cloudStrength,
      fogColor: new THREE.Color(m.fogColor),
      fogDensity: m.fogDensity,
      hemiSky: new THREE.Color(m.hemiSky),
      hemiGround: new THREE.Color(m.hemiGround),
      hemiInt: m.hemiInt,
      dirColor: new THREE.Color(m.dirColor),
      dirInt: m.dirInt,
      fillColor: new THREE.Color(m.fillColor),
      fillInt: m.fillInt,
      exposure: m.exposure,
      flowerGlow: m.flowerGlow,
      lanternGlow: m.lanternGlow,
      fireflyAlpha: m.fireflyAlpha,
      rainAlpha: m.rainAlpha,
      windStrength: m.windStrength,
      waterDeep: new THREE.Color(m.waterDeep),
      waterShallow: new THREE.Color(m.waterShallow),
      waterRim: new THREE.Color(m.waterRim),
      waterReflect: new THREE.Color(m.waterReflect),
      grassTint: new THREE.Color(m.grassTint)
    };
  }

  function buildLighting() {
    hemiLight = new THREE.HemisphereLight(moodCur.hemiSky, moodCur.hemiGround, moodCur.hemiInt);
    scene.add(hemiLight);

    dirLight = new THREE.DirectionalLight(moodCur.dirColor, moodCur.dirInt);
    dirLight.position.set(-22, 34, 18);
    dirLight.castShadow = true;
    var sSize = isMobileDevice() ? 1024 : 2048;
    dirLight.shadow.mapSize.set(sSize, sSize);
    dirLight.shadow.camera.left = -40;
    dirLight.shadow.camera.right = 40;
    dirLight.shadow.camera.top = 40;
    dirLight.shadow.camera.bottom = -40;
    dirLight.shadow.camera.near = 4;
    dirLight.shadow.camera.far = 115;
    dirLight.shadow.bias = -0.0005;
    dirLight.shadow.normalBias = 0.03;
    scene.add(dirLight);

    fillLight = new THREE.DirectionalLight(moodCur.fillColor, moodCur.fillInt);
    fillLight.position.set(18, 12, -16);
    scene.add(fillLight);
  }

  function buildSkyDome() {
    skyUniforms = {
      uTopColor: { value: moodCur.skyTop.clone() },
      uHorizonColor: { value: moodCur.skyHorizon.clone() },
      uGlowColor: { value: moodCur.skyGlow.clone() },
      uSunDir: { value: moodCur.sunDir.clone() },
      uSunColor: { value: moodCur.sunColor.clone() },
      uSunSize: { value: moodCur.sunSize },
      uMoonDir: { value: moodCur.moonDir.clone() },
      uStarStrength: { value: moodCur.starStrength },
      uCloudStrength: { value: moodCur.cloudStrength },
      uTime: { value: 0 }
    };

    var skyGeo = track(new THREE.SphereGeometry(165, 32, 20));
    var skyMat = track(new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: skyUniforms,
      vertexShader: [
        "varying vec3 vDir;",
        "void main() {",
        "  vDir = normalize(position);",
        "  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);",
        "}"
      ].join("\n"),
      fragmentShader: [
        "uniform vec3 uTopColor, uHorizonColor, uGlowColor, uSunDir, uSunColor, uMoonDir;",
        "uniform float uSunSize, uStarStrength, uCloudStrength, uTime;",
        "varying vec3 vDir;",
        "float hash21(vec2 p) {",
        "  p = fract(p * vec2(123.34, 456.21));",
        "  p += dot(p, p + 45.32);",
        "  return fract(p.x * p.y);",
        "}",
        "float vnoise(vec2 p) {",
        "  vec2 i = floor(p); vec2 f = fract(p);",
        "  f = f * f * (3.0 - 2.0 * f);",
        "  return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),",
        "             mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x), f.y);",
        "}",
        "void main() {",
        "  vec3 d = normalize(vDir);",
        "  float h = clamp(d.y, 0.0, 1.0);",
        "  vec3 col = mix(uHorizonColor, uTopColor, pow(max(h, 0.0001), 0.52));",
        "  float band = exp(-abs(d.y - 0.02) * 5.2);",
        "  col = mix(col, uGlowColor, band * 0.42);",
        "  if (uStarStrength > 0.02 && d.y > 0.06) {",
        "    vec2 suv = d.xz / (d.y + 0.14) * 28.0;",
        "    vec2 cell = floor(suv);",
        "    vec2 f = fract(suv) - 0.5;",
        "    float rnd = hash21(cell);",
        "    if (rnd > 0.965) {",
        "      float twinkle = 0.55 + 0.45 * sin(uTime * (1.8 + rnd * 3.0) + rnd * 50.0);",
        "      float star = smoothstep(0.18, 0.02, length(f)) * twinkle;",
        "      col += vec3(0.95, 0.93, 1.0) * star * uStarStrength * smoothstep(0.06, 0.35, d.y);",
        "    }",
        "  }",
        "  float md = max(dot(d, normalize(uMoonDir)), 0.0);",
        "  float moonDisk = smoothstep(0.9965, 0.9985, md);",
        "  float moonHalo = pow(max(md, 0.0001), 14.0) * 0.24 + pow(max(md, 0.0001), 90.0) * 0.4;",
        "  col += vec3(0.84, 0.88, 1.0) * (moonDisk + moonHalo) * uStarStrength;",
        "  if (uSunSize > 0.01) {",
        "    float sd = max(dot(d, normalize(uSunDir)), 0.0);",
        "    float sunDisk = smoothstep(0.996, 0.9985, sd);",
        "    float sunHalo = pow(max(sd, 0.0001), 7.0) * 0.38 + pow(max(sd, 0.0001), 64.0) * 0.55;",
        "    col += uSunColor * (sunDisk + sunHalo) * uSunSize;",
        "  }",
        "  if (uCloudStrength > 0.02 && d.y > 0.02) {",
        "    vec2 cuv = d.xz / (d.y + 0.25) * 2.2 + vec2(uTime * 0.012, uTime * 0.005);",
        "    float n = vnoise(cuv) * 0.6 + vnoise(cuv * 2.1) * 0.4;",
        "    float cloud = smoothstep(0.46, 0.82, n) * smoothstep(0.02, 0.28, d.y) * uCloudStrength;",
        "    col = mix(col, mix(uHorizonColor, vec3(0.75, 0.78, 0.86), 0.3), cloud * 0.55);",
        "  }",
        "  gl_FragColor = vec4(col, 1.0);",
        "}"
      ].join("\n")
    }));
    scene.add(new THREE.Mesh(skyGeo, skyMat));
  }

  function buildGroundAndPaths() {
    var grassTex = makeGrassTexture();
    groundMat = track(new THREE.MeshStandardMaterial({
      color: moodCur.grassTint.clone(),
      map: grassTex,
      roughness: 0.96,
      metalness: 0.0
    }));
    var ground = new THREE.Mesh(track(new THREE.CircleGeometry(108, 48)), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.02;
    ground.receiveShadow = true;
    scene.add(ground);

    var stonePos = [];
    for (var z = 42; z >= 10.6; z -= 1.35) {
      stonePos.push([0, z, 1.65, 1.05, 0]);
      stonePos.push([-1.2, z + 0.5, 0.92, 0.76, 0.2]);
      stonePos.push([1.2, z + 0.5, 0.92, 0.76, -0.2]);
    }
    for (var zg = -10.8; zg >= -19.2; zg -= 1.35) {
      stonePos.push([0, zg, 1.7, 1.05, 0]);
      stonePos.push([-1.25, zg + 0.45, 0.88, 0.74, -0.15]);
      stonePos.push([1.25, zg + 0.45, 0.88, 0.74, 0.15]);
    }
    for (var a = 0; a < 36; a++) {
      var ang = (a / 36) * Math.PI * 2;
      stonePos.push([Math.cos(ang) * 11.4, Math.sin(ang) * 11.4, 1.35, 1.05, ang]);
    }
    for (var xw = 13.0; xw <= 20.5; xw += 1.45) {
      stonePos.push([-xw, 1.0, 1.15, 0.95, 0.1]);
      stonePos.push([xw, 1.0, 1.15, 0.95, -0.1]);
    }
    LAYOUT.lanes.forEach(function (l) {
      var mx = (l.xMin + l.xMax) * 0.5;
      if (l.id === "tulip" || l.id === "rose") {
        for (var lz = 13.0; lz <= 15.2; lz += 1.2) stonePos.push([mx, lz, 1.1, 0.86, 0]);
      } else if (l.id === "lavender" || l.id === "daisy") {
        for (var lz2 = -11.4; lz2 >= -14.2; lz2 -= 1.2) stonePos.push([mx, lz2, 1.1, 0.86, 0]);
      }
    });

    var stoneGeo = track(new THREE.CylinderGeometry(0.5, 0.54, 0.08, 7));
    var stoneMat = track(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.9,
      metalness: 0.02
    }));
    var stones = new THREE.InstancedMesh(stoneGeo, stoneMat, stonePos.length);
    stones.receiveShadow = true;
    var rng = createRng(3312);
    stonePos.forEach(function (s, idx) {
      tempVec.set(s[0] + (rng() - 0.5) * 0.14, 0.015, s[1] + (rng() - 0.5) * 0.14);
      tempEuler.set(0, s[4] + (rng() - 0.5) * 0.35, 0);
      tempQuat.setFromEuler(tempEuler);
      var sc = 0.88 + rng() * 0.24;
      tempMat.compose(tempVec, tempQuat, new THREE.Vector3(s[2] * sc, 1.0, s[3] * sc));
      stones.setMatrixAt(idx, tempMat);
      var shade = 0.72 + rng() * 0.2;
      tempColor.setRGB(shade * 1.02, shade * 0.96, shade * 0.9);
      stones.setColorAt(idx, tempColor);
    });
    stones.instanceMatrix.needsUpdate = true;
    if (stones.instanceColor) stones.instanceColor.needsUpdate = true;
    stones.frustumCulled = false;
    scene.add(stones);

    var curbMat = track(new THREE.MeshStandardMaterial({
      color: 0x4b342b,
      roughness: 0.92,
      metalness: 0.02
    }));
    LAYOUT.lanes.forEach(function (l) {
      var w = l.xMax - l.xMin;
      var d = l.zMax - l.zMin;
      var cx = (l.xMin + l.xMax) * 0.5;
      var cz = (l.zMin + l.zMax) * 0.5;
      var bed = new THREE.Mesh(
        track(new THREE.PlaneGeometry(w, d)),
        track(new THREE.MeshStandardMaterial({ color: 0x2b201c, roughness: 0.98 }))
      );
      bed.rotation.x = -Math.PI / 2;
      bed.position.set(cx, 0.004, cz);
      bed.receiveShadow = true;
      scene.add(bed);

      var h = 0.12, t = 0.18;
      var north = new THREE.Mesh(track(new THREE.BoxGeometry(w + t, h, t)), curbMat);
      north.position.set(cx, h * 0.5, l.zMin);
      north.receiveShadow = true;
      var south = north.clone();
      south.position.z = l.zMax;
      var west = new THREE.Mesh(track(new THREE.BoxGeometry(t, h, d + t)), curbMat);
      west.position.set(l.xMin, h * 0.5, cz);
      west.receiveShadow = true;
      var east = west.clone();
      east.position.x = l.xMax;
      scene.add(north, south, west, east);
    });
  }

  function buildPond() {
    var p = LAYOUT.pond;
    var basin = new THREE.Mesh(
      track(new THREE.CircleGeometry(p.waterRadius + 0.1, 48)),
      track(new THREE.MeshStandardMaterial({ color: 0x0a111c, roughness: 1.0 }))
    );
    basin.rotation.x = -Math.PI / 2;
    basin.position.set(p.x, -0.25, p.z);
    scene.add(basin);

    var rippleArr = [];
    for (var i = 0; i < 6; i++) rippleArr.push(new THREE.Vector4(999, 999, -20, 0));

    waterUniforms = {
      uTime: { value: 0 },
      uDeepColor: { value: moodCur.waterDeep.clone() },
      uShallowColor: { value: moodCur.waterShallow.clone() },
      uRimColor: { value: moodCur.waterRim.clone() },
      uReflectColor: { value: moodCur.waterReflect.clone() },
      uSunDir: { value: moodCur.sunDir.clone() },
      uSunColor: { value: moodCur.sunColor.clone() },
      uRainStrength: { value: moodCur.rainAlpha },
      uFogColor: { value: moodCur.fogColor.clone() },
      uFogDensity: { value: moodCur.fogDensity },
      uRipples: { value: rippleArr }
    };

    var waterGeo = track(new THREE.CircleGeometry(p.waterRadius, 56));
    var waterMat = track(new THREE.ShaderMaterial({
      transparent: true,
      uniforms: waterUniforms,
      vertexShader: [
        "varying vec3 vWorldPos;",
        "void main() {",
        "  vec4 wp = modelMatrix * vec4(position, 1.0);",
        "  vWorldPos = wp.xyz;",
        "  gl_Position = projectionMatrix * viewMatrix * wp;",
        "}"
      ].join("\n"),
      fragmentShader: [
        "uniform float uTime, uRainStrength, uFogDensity;",
        "uniform vec3 uDeepColor, uShallowColor, uRimColor, uReflectColor, uSunDir, uSunColor, uFogColor;",
        "uniform vec4 uRipples[6];",
        "varying vec3 vWorldPos;",
        "void main() {",
        "  vec2 p = vWorldPos.xz;",
        "  float dist = length(p);",
        "  float edge = smoothstep(5.4, 8.85, dist);",
        "  float w1 = sin(p.x * 1.4 + uTime * 1.1) * cos(p.y * 1.2 - uTime * 0.85);",
        "  float w2 = sin(length(p - vec2(1.2, -1.0)) * 2.1 - uTime * 1.6);",
        "  vec2 grad = vec2(cos(p.x * 1.4 + uTime * 1.1), -sin(p.y * 1.2 - uTime * 0.85)) * 0.04 + vec2(w2) * 0.018;",
        "  float ripSum = 0.0;",
        "  for (int i = 0; i < 6; i++) {",
        "    vec4 rp = uRipples[i];",
        "    float age = uTime - rp.z;",
        "    if (age > 0.0 && age < 3.6 && rp.w > 0.01) {",
        "      float rd = length(p - rp.xy);",
        "      float ring = sin((rd - age * 2.2) * 9.5) * exp(-abs(rd - age * 2.2) * 1.8) * exp(-age * 0.72) * rp.w;",
        "      ripSum += ring;",
        "      grad += normalize(p - rp.xy + 0.001) * ring * 0.14;",
        "    }",
        "  }",
        "  vec3 n = normalize(vec3(grad.x, 1.0, grad.y));",
        "  vec3 viewDir = normalize(cameraPosition - vWorldPos);",
        "  float fres = pow(max(1.0 - max(dot(n, viewDir), 0.0), 0.0001), 3.0);",
        "  vec3 base = mix(uDeepColor, uShallowColor, clamp(0.28 + w1 * 0.12 + edge * 0.45, 0.0, 1.0));",
        "  base = mix(base, uReflectColor, clamp(fres * 0.58 + edge * 0.16, 0.0, 0.85));",
        "  vec3 halfV = normalize(normalize(uSunDir) + viewDir);",
        "  float spec = pow(max(dot(n, halfV), 0.0001), 56.0);",
        "  base += uSunColor * spec * 0.85;",
        "  base += vec3(0.95, 0.86, 0.92) * max(ripSum, 0.0) * 0.34;",
        "  base = mix(base, uRimColor, smoothstep(8.2, 8.85, dist) * 0.35);",
        "  float fd = length(cameraPosition - vWorldPos);",
        "  float fogF = 1.0 - exp(-uFogDensity * uFogDensity * fd * fd);",
        "  base = mix(base, uFogColor, clamp(fogF, 0.0, 1.0));",
        "  gl_FragColor = vec4(base, 0.93);",
        "}"
      ].join("\n")
    }));
    var water = new THREE.Mesh(waterGeo, waterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.set(p.x, 0.05, p.z);
    scene.add(water);

    var pebbleCount = 72;
    var pebbleGeo = track(new THREE.DodecahedronGeometry(0.46, 1));
    var pebbleMat = track(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82 }));
    var pebbles = new THREE.InstancedMesh(pebbleGeo, pebbleMat, pebbleCount);
    pebbles.receiveShadow = true;
    var rng = createRng(771);
    for (var pb = 0; pb < pebbleCount; pb++) {
      var ang = (pb / pebbleCount) * Math.PI * 2 + (rng() - 0.5) * 0.05;
      var rad = p.rimRadius - 0.55 + (rng() - 0.5) * 0.6;
      tempVec.set(Math.cos(ang) * rad, 0.08 + rng() * 0.08, Math.sin(ang) * rad);
      tempEuler.set(rng() * 0.4, rng() * Math.PI * 2, rng() * 0.4);
      tempQuat.setFromEuler(tempEuler);
      tempMat.compose(tempVec, tempQuat, new THREE.Vector3(1.1 + rng() * 0.9, 0.42 + rng() * 0.32, 0.9 + rng() * 0.7));
      pebbles.setMatrixAt(pb, tempMat);
      var sh = 0.42 + rng() * 0.25;
      tempColor.setRGB(sh * 0.98, sh * 0.95, sh * 0.93);
      pebbles.setColorAt(pb, tempColor);
    }
    pebbles.instanceMatrix.needsUpdate = true;
    if (pebbles.instanceColor) pebbles.instanceColor.needsUpdate = true;
    scene.add(pebbles);

    var padGeo = track(new THREE.CircleGeometry(0.46, 18, 0.25, Math.PI * 2 - 0.5));
    padGeo.rotateX(-Math.PI / 2);
    var padMat = track(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65, side: THREE.DoubleSide }));
    var padCount = 42;
    var pads = new THREE.InstancedMesh(padGeo, padMat, padCount);
    var lotusCenters = [];
    for (var li = 0; li < padCount; li++) {
      var la = rng() * Math.PI * 2;
      var lr = 1.6 + Math.sqrt(rng()) * 6.4;
      var lx = Math.cos(la) * lr;
      var lz = Math.sin(la) * lr;
      var sc = 0.75 + rng() * 0.62;
      tempVec.set(lx, 0.075 + (li % 3) * 0.004, lz);
      tempEuler.set(0, rng() * Math.PI * 2, 0);
      tempQuat.setFromEuler(tempEuler);
      tempMat.compose(tempVec, tempQuat, new THREE.Vector3(sc, 1, sc));
      pads.setMatrixAt(li, tempMat);
      tempColor.setRGB(0.18 + rng() * 0.12, 0.36 + rng() * 0.18, 0.24 + rng() * 0.1);
      pads.setColorAt(li, tempColor);
      if (li < 24) lotusCenters.push({ x: lx, z: lz, sc: 0.8 + rng() * 0.42, pink: rng() > 0.35 });
    }
    pads.instanceMatrix.needsUpdate = true;
    if (pads.instanceColor) pads.instanceColor.needsUpdate = true;
    scene.add(pads);

    var lotusPetalGeo = track(new THREE.ConeGeometry(0.14, 0.34, 5));
    lotusPetalGeo.translate(0, 0.15, 0);
    var lotusPetalMat = track(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.42,
      emissive: 0x3b1828,
      emissiveIntensity: 0.35
    }));
    var petalsPerLotus = 10;
    var lotusPetals = new THREE.InstancedMesh(lotusPetalGeo, lotusPetalMat, lotusCenters.length * petalsPerLotus);
    var coreGeo = track(new THREE.CylinderGeometry(0.08, 0.06, 0.09, 8));
    var coreMat = track(new THREE.MeshStandardMaterial({ color: 0xf4c856, roughness: 0.6, emissive: 0x6b4512, emissiveIntensity: 0.3 }));
    var lotusCores = new THREE.InstancedMesh(coreGeo, coreMat, lotusCenters.length);

    var pIdx = 0;
    lotusCenters.forEach(function (lc, idx) {
      tempVec.set(lc.x, 0.14, lc.z);
      tempQuat.identity();
      tempMat.compose(tempVec, tempQuat, new THREE.Vector3(lc.sc, lc.sc, lc.sc));
      lotusCores.setMatrixAt(idx, tempMat);

      for (var k = 0; k < petalsPerLotus; k++) {
        var outer = k < 6;
        var pa = outer ? (k / 6) * Math.PI * 2 : ((k - 6) / 4) * Math.PI * 2 + 0.4;
        var tilt = outer ? 0.92 : 0.48;
        tempVec.set(lc.x + Math.sin(pa) * 0.06 * lc.sc, 0.1, lc.z + Math.cos(pa) * 0.06 * lc.sc);
        tempEuler.set(tilt, pa, 0, "YXZ");
        tempQuat.setFromEuler(tempEuler);
        var psc = outer ? lc.sc : lc.sc * 0.8;
        tempMat.compose(tempVec, tempQuat, new THREE.Vector3(psc, psc, psc));
        lotusPetals.setMatrixAt(pIdx, tempMat);
        tempColor.setHex(lc.pink ? (outer ? 0xf6a6c2 : 0xfce0eb) : (outer ? 0xfdf2ea : 0xfffaf6));
        lotusPetals.setColorAt(pIdx, tempColor);
        pIdx++;
      }
    });
    lotusPetals.instanceMatrix.needsUpdate = true;
    if (lotusPetals.instanceColor) lotusPetals.instanceColor.needsUpdate = true;
    lotusCores.instanceMatrix.needsUpdate = true;
    scene.add(lotusPetals, lotusCores);
  }

  function buildArch(bokehTex) {
    var a = LAYOUT.arch;
    var woodMat = track(new THREE.MeshStandardMaterial({ color: 0xf4ece4, roughness: 0.56 }));
    var postGeo = track(new THREE.CylinderGeometry(0.14, 0.17, 3.6, 10));
    var leftP = new THREE.Mesh(postGeo, woodMat);
    leftP.position.set(a.x - a.postHalfSpan, 1.8, a.z);
    leftP.castShadow = true; leftP.receiveShadow = true;
    var rightP = new THREE.Mesh(postGeo, woodMat);
    rightP.position.set(a.x + a.postHalfSpan, 1.8, a.z);
    rightP.castShadow = true; rightP.receiveShadow = true;
    scene.add(leftP, rightP);

    var archCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(a.x - a.postHalfSpan, 3.4, a.z),
      new THREE.Vector3(a.x - 1.9, 4.95, a.z),
      new THREE.Vector3(a.x, 5.45, a.z),
      new THREE.Vector3(a.x + 1.9, 4.95, a.z),
      new THREE.Vector3(a.x + a.postHalfSpan, 3.4, a.z)
    ]);
    var archBeam1 = new THREE.Mesh(track(new THREE.TubeGeometry(archCurve, 28, 0.11, 8, false)), woodMat);
    archBeam1.castShadow = true;
    var archBeam2 = archBeam1.clone(); archBeam2.position.z = 0.55;
    var archBeam3 = archBeam1.clone(); archBeam3.position.z = -0.55;
    scene.add(archBeam1, archBeam2, archBeam3);

    var bloomGeo = track(new THREE.IcosahedronGeometry(0.22, 0));
    var bloomMat = track(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.58,
      emissive: 0x3b1828,
      emissiveIntensity: 0.25
    }));
    var bloomCount = 84;
    var blooms = new THREE.InstancedMesh(bloomGeo, bloomMat, bloomCount);
    var rng = createRng(5101);
    var palette = [0xf5acc4, 0xfdf0e8, 0xd8a8d8, 0xe8789a, 0x3c6b4e, 0x4b7d5b];
    for (var i = 0; i < bloomCount; i++) {
      var t = rng();
      var pt = archCurve.getPoint(t);
      tempVec.set(pt.x + (rng() - 0.5) * 0.48, pt.y + (rng() - 0.5) * 0.34, pt.z + (rng() - 0.5) * 1.25);
      tempEuler.set(rng() * 3, rng() * 3, rng() * 3);
      tempQuat.setFromEuler(tempEuler);
      var sc = 0.6 + rng() * 0.85;
      tempMat.compose(tempVec, tempQuat, new THREE.Vector3(sc, sc * 0.85, sc));
      blooms.setMatrixAt(i, tempMat);
      tempColor.setHex(palette[Math.floor(rng() * palette.length)]);
      blooms.setColorAt(i, tempColor);
    }
    blooms.instanceMatrix.needsUpdate = true;
    if (blooms.instanceColor) blooms.instanceColor.needsUpdate = true;
    scene.add(blooms);

    fairyBulbMat = track(new THREE.MeshBasicMaterial({ color: 0xffe4b8 }));
    var bulbGeo = track(new THREE.SphereGeometry(0.055, 8, 8));
    var bulbPts = [];
    for (var b = 0; b <= 18; b++) {
      var bp = archCurve.getPoint(b / 18);
      bulbPts.push(new THREE.Vector3(bp.x, bp.y - 0.14 - Math.sin((b / 18) * Math.PI) * 0.12, bp.z + 0.56));
    }
    var archBulbs = new THREE.InstancedMesh(bulbGeo, fairyBulbMat, bulbPts.length);
    bulbPts.forEach(function (v, idx) {
      tempMat.makeTranslation(v.x, v.y, v.z);
      archBulbs.setMatrixAt(idx, tempMat);
    });
    archBulbs.instanceMatrix.needsUpdate = true;
    scene.add(archBulbs);

    var archLight = new THREE.PointLight(0xffd7a4, 0.9, 14, 1.8);
    archLight.position.set(a.x, 4.4, a.z);
    scene.add(archLight);
    lanternLights.push(archLight);

    var sp = new THREE.Sprite(track(new THREE.SpriteMaterial({
      map: bokehTex, color: 0xffd2a0, transparent: true, opacity: 0.36, blending: THREE.AdditiveBlending, depthWrite: false
    })));
    sp.scale.set(5.2, 3.2, 1);
    sp.position.set(a.x, 4.6, a.z);
    scene.add(sp);
  }

  function buildGazebo(bokehTex) {
    var g = LAYOUT.gazebo;
    var ivoryMat = track(new THREE.MeshStandardMaterial({ color: 0xf4ece4, roughness: 0.52 }));
    var floorMat = track(new THREE.MeshStandardMaterial({ color: 0xded2c8, roughness: 0.78 }));
    var roofMat = track(new THREE.MeshStandardMaterial({ color: 0x2f2538, roughness: 0.62, metalness: 0.12 }));

    var deck = new THREE.Mesh(track(new THREE.CylinderGeometry(g.radius, g.radius + 0.18, g.floorY, 8)), floorMat);
    deck.position.set(g.x, g.floorY * 0.5, g.z);
    deck.rotation.y = Math.PI / 8;
    deck.castShadow = true; deck.receiveShadow = true;
    scene.add(deck);

    var gShadow = new THREE.Mesh(
      track(new THREE.CircleGeometry(g.radius + 1.4, 32)),
      track(new THREE.MeshBasicMaterial({ color: 0x05020a, transparent: true, opacity: 0.34, depthWrite: false }))
    );
    gShadow.rotation.x = -Math.PI / 2;
    gShadow.position.set(g.x, 0.008, g.z);
    scene.add(gShadow);

    for (var st = 0; st < 3; st++) {
      var stepH = (3 - st) * (g.floorY / 3);
      var step = new THREE.Mesh(track(new THREE.BoxGeometry(g.stepsHalfW * 2, stepH, 0.85)), floorMat);
      step.position.set(g.x, stepH * 0.5, g.stepsZEnd + 0.45 + st * 0.8);
      step.castShadow = true; step.receiveShadow = true;
      scene.add(step);
    }

    var pillars = [];
    var pillarGeo = track(new THREE.CylinderGeometry(0.14, 0.16, 3.65, 10));
    var railPostGeo = track(new THREE.CylinderGeometry(0.032, 0.032, 0.88, 6));
    for (var i = 0; i < 8; i++) {
      var ang = (i + 0.5) * (Math.PI / 4);
      var px = g.x + Math.sin(ang) * g.pillarRadius;
      var pz = g.z + Math.cos(ang) * g.pillarRadius;
      pillars.push(new THREE.Vector3(px, g.floorY + 3.45, pz));
      var pil = new THREE.Mesh(pillarGeo, ivoryMat);
      pil.position.set(px, g.floorY + 1.825, pz);
      pil.castShadow = true; pil.receiveShadow = true;
      scene.add(pil);
    }

    for (var r = 0; r < 7; r++) {
      var p1 = pillars[r];
      var p2 = pillars[r + 1];
      var len = Math.hypot(p2.x - p1.x, p2.z - p1.z);
      var midX = (p1.x + p2.x) * 0.5;
      var midZ = (p1.z + p2.z) * 0.5;
      var ry = Math.atan2(p2.x - p1.x, p2.z - p1.z);
      var rail = new THREE.Mesh(track(new THREE.BoxGeometry(0.11, 0.09, len)), ivoryMat);
      rail.position.set(midX, g.floorY + 0.9, midZ);
      rail.rotation.y = ry;
      rail.castShadow = true;
      scene.add(rail);

      var railBot = rail.clone();
      railBot.position.y = g.floorY + 0.18;
      scene.add(railBot);

      for (var bal = 1; bal <= 5; bal++) {
        var f = bal / 6;
        var bMesh = new THREE.Mesh(railPostGeo, ivoryMat);
        bMesh.position.set(lerp(p1.x, p2.x, f), g.floorY + 0.54, lerp(p1.z, p2.z, f));
        scene.add(bMesh);
      }
    }

    var lowerRoof = new THREE.Mesh(track(new THREE.ConeGeometry(g.radius + 0.85, 2.2, 8)), roofMat);
    lowerRoof.position.set(g.x, g.floorY + 4.72, g.z);
    lowerRoof.rotation.y = Math.PI / 8;
    lowerRoof.castShadow = true;
    scene.add(lowerRoof);

    var eaveTrim = new THREE.Mesh(track(new THREE.TorusGeometry(g.radius + 0.45, 0.08, 6, 8)), ivoryMat);
    eaveTrim.rotation.x = Math.PI / 2;
    eaveTrim.rotation.z = Math.PI / 8;
    eaveTrim.position.set(g.x, g.floorY + 3.66, g.z);
    scene.add(eaveTrim);

    var finial = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.2, 12, 10)),
      track(new THREE.MeshStandardMaterial({ color: 0xf2d5ba, metalness: 0.65, roughness: 0.25, emissive: 0x705030, emissiveIntensity: 0.3 }))
    );
    finial.position.set(g.x, g.floorY + 5.9, g.z);
    scene.add(finial);

    var cableMat = track(new THREE.MeshBasicMaterial({ color: 0x3b2d2a }));
    var bulbPts = [];
    for (var b = 0; b < 8; b++) {
      var a1 = pillars[b];
      var a2 = pillars[(b + 1) % 8];
      var mid = a1.clone().lerp(a2, 0.5);
      mid.y -= 0.46;
      var curve = new THREE.CatmullRomCurve3([a1, mid, a2]);
      scene.add(new THREE.Mesh(track(new THREE.TubeGeometry(curve, 12, 0.012, 4, false)), cableMat));
      for (var k = 1; k <= 6; k++) bulbPts.push(curve.getPoint(k / 7));
    }
    var gzBulbs = new THREE.InstancedMesh(track(new THREE.SphereGeometry(0.052, 8, 8)), fairyBulbMat, bulbPts.length);
    bulbPts.forEach(function (v, idx) {
      tempMat.makeTranslation(v.x, v.y, v.z);
      gzBulbs.setMatrixAt(idx, tempMat);
    });
    gzBulbs.instanceMatrix.needsUpdate = true;
    scene.add(gzBulbs);

    var tb = g.table;
    var ped = new THREE.Mesh(track(new THREE.CylinderGeometry(0.28, 0.36, 0.78, 12)), ivoryMat);
    ped.position.set(tb.x, g.floorY + 0.39, tb.z);
    ped.castShadow = true;
    var tableTop = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.72, 0.66, 0.09, 18)),
      track(new THREE.MeshStandardMaterial({ color: 0xf9eee6, roughness: 0.7 }))
    );
    tableTop.position.set(tb.x, g.floorY + 0.8, tb.z);
    tableTop.castShadow = true; tableTop.receiveShadow = true;
    scene.add(ped, tableTop);

    var vase = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.08, 0.12, 0.24, 12)),
      track(new THREE.MeshStandardMaterial({ color: 0xf3e8e2, roughness: 0.25, metalness: 0.1 }))
    );
    vase.position.set(tb.x - 0.22, g.floorY + 0.96, tb.z - 0.14);
    scene.add(vase);
    for (var rb = 0; rb < 4; rb++) {
      var roseTop = new THREE.Mesh(
        track(new THREE.DodecahedronGeometry(0.065, 1)),
        track(new THREE.MeshStandardMaterial({ color: rb % 2 ? 0xe87b9a : 0xfad2df, roughness: 0.55 }))
      );
      roseTop.position.set(tb.x - 0.22 + Math.cos(rb * 1.6) * 0.06, g.floorY + 1.12 + (rb % 2) * 0.03, tb.z - 0.14 + Math.sin(rb * 1.6) * 0.06);
      scene.add(roseTop);
    }

    var candleOffsets = [[0.24, 0.14, 0.2], [0.36, -0.06, 0.14], [0.16, -0.22, 0.17]];
    var waxMat = track(new THREE.MeshStandardMaterial({ color: 0xfff3e0, roughness: 0.6, emissive: 0x6b3a12, emissiveIntensity: 0.2 }));
    candleOffsets.forEach(function (co) {
      var wax = new THREE.Mesh(track(new THREE.CylinderGeometry(0.042, 0.045, co[2], 8)), waxMat);
      wax.position.set(tb.x + co[0], g.floorY + 0.84 + co[2] * 0.5, tb.z + co[1]);
      scene.add(wax);
      var flame = new THREE.Sprite(track(new THREE.SpriteMaterial({
        map: bokehTex, color: 0xffcf78, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false
      })));
      flame.scale.set(0.24, 0.34, 1);
      flame.position.set(tb.x + co[0], g.floorY + 0.89 + co[2], tb.z + co[1]);
      scene.add(flame);
      candleLights.push(flame);
    });

    envelopeGroup = new THREE.Group();
    var envBody = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.36, 0.24, 0.025)),
      track(new THREE.MeshStandardMaterial({ color: 0xfdf2e6, roughness: 0.45, emissive: 0x5c3428, emissiveIntensity: 0.28 }))
    );
    var waxSeal = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.045, 0.045, 0.032, 12)),
      track(new THREE.MeshStandardMaterial({ color: 0xb93757, roughness: 0.4, emissive: 0x621528, emissiveIntensity: 0.3 }))
    );
    waxSeal.rotation.x = Math.PI / 2;
    waxSeal.position.z = 0.012;
    var envHalo = new THREE.Sprite(track(new THREE.SpriteMaterial({
      map: bokehTex, color: 0xf8d2b4, transparent: true, opacity: 0.52, blending: THREE.AdditiveBlending, depthWrite: false
    })));
    envHalo.scale.set(0.95, 0.95, 1);
    envelopeGroup.add(envBody, waxSeal, envHalo);
    envelopeGroup.position.set(tb.x, g.floorY + 1.48, tb.z);
    scene.add(envelopeGroup);

    var gzLight = new THREE.PointLight(0xffcb8c, 1.85, 18, 1.6);
    gzLight.position.set(g.x, g.floorY + 2.55, g.z);
    scene.add(gzLight);
    lanternLights.push(gzLight);
  }

  function makeFlowerShaderMaterial(glowBoost) {
    var mat = track(new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uWindStrength: { value: moodCur.windStrength },
        uLightDir: { value: moodCur.sunDir.clone() },
        uLightColor: { value: moodCur.dirColor.clone() },
        uAmbientColor: { value: moodCur.hemiSky.clone() },
        uFogColor: { value: moodCur.fogColor.clone() },
        uFogDensity: { value: moodCur.fogDensity },
        uGlowStrength: { value: moodCur.flowerGlow * (glowBoost || 1.0) }
      },
      vertexShader: [
        "attribute vec3 aColor;",
        "uniform float uTime, uWindStrength;",
        "varying vec3 vColor;",
        "varying vec3 vNormalW;",
        "varying vec3 vWorldPos;",
        "void main() {",
        "  vColor = aColor;",
        "  vec3 basePos = (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;",
        "  float phase = basePos.x * 0.35 + basePos.z * 0.29;",
        "  float h = clamp(position.y, 0.0, 2.0);",
        "  float sway = sin(uTime * 1.45 + phase) * 0.09 * uWindStrength * h;",
        "  float swayZ = cos(uTime * 1.1 + phase * 1.3) * 0.06 * uWindStrength * h;",
        "  vec3 pos = position + vec3(sway, 0.0, swayZ);",
        "  vec4 wp = modelMatrix * instanceMatrix * vec4(pos, 1.0);",
        "  vWorldPos = wp.xyz;",
        "  vNormalW = normalize(mat3(instanceMatrix) * normal);",
        "  gl_Position = projectionMatrix * viewMatrix * wp;",
        "}"
      ].join("\n"),
      fragmentShader: [
        "uniform vec3 uLightDir, uLightColor, uAmbientColor, uFogColor;",
        "uniform float uFogDensity, uGlowStrength;",
        "varying vec3 vColor, vNormalW, vWorldPos;",
        "void main() {",
        "  vec3 n = normalize(gl_FrontFacing ? vNormalW : -vNormalW);",
        "  vec3 l = normalize(uLightDir);",
        "  float ndl = max(dot(n, l) * 0.65 + 0.35, 0.0);",
        "  vec3 lit = vColor * (uAmbientColor * 0.58 + uLightColor * ndl * 0.66 + vec3(uGlowStrength));",
        "  float fd = length(cameraPosition - vWorldPos);",
        "  float fogF = 1.0 - exp(-uFogDensity * uFogDensity * fd * fd);",
        "  lit = mix(lit, uFogColor, clamp(fogF, 0.0, 1.0));",
        "  gl_FragColor = vec4(lit, 1.0);",
        "}"
      ].join("\n")
    }));
    flowerMaterials.push(mat);
    return mat;
  }

  function buildFlowerBeds() {
    var stemMat = track(new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uWindStrength: { value: moodCur.windStrength },
        uFogColor: { value: moodCur.fogColor.clone() },
        uFogDensity: { value: moodCur.fogDensity }
      },
      vertexShader: [
        "uniform float uTime, uWindStrength;",
        "varying float vH;",
        "varying vec3 vWorldPos;",
        "void main() {",
        "  vec3 basePos = (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;",
        "  float phase = basePos.x * 0.35 + basePos.z * 0.29;",
        "  float h = clamp(position.y, 0.0, 2.0);",
        "  vH = h;",
        "  vec3 pos = position + vec3(sin(uTime * 1.45 + phase) * 0.09 * uWindStrength * h, 0.0, cos(uTime * 1.1 + phase * 1.3) * 0.06 * uWindStrength * h);",
        "  vec4 wp = modelMatrix * instanceMatrix * vec4(pos, 1.0);",
        "  vWorldPos = wp.xyz;",
        "  gl_Position = projectionMatrix * viewMatrix * wp;",
        "}"
      ].join("\n"),
      fragmentShader: [
        "uniform vec3 uFogColor;",
        "uniform float uFogDensity;",
        "varying float vH;",
        "varying vec3 vWorldPos;",
        "void main() {",
        "  vec3 col = mix(vec3(0.08, 0.2, 0.11), vec3(0.18, 0.42, 0.24), clamp(vH * 0.9, 0.0, 1.0));",
        "  float fd = length(cameraPosition - vWorldPos);",
        "  col = mix(col, uFogColor, clamp(1.0 - exp(-uFogDensity * uFogDensity * fd * fd), 0.0, 1.0));",
        "  gl_FragColor = vec4(col, 1.0);",
        "}"
      ].join("\n")
    }));
    flowerMaterials.push(stemMat);

    var stemGeo = track(new THREE.CylinderGeometry(0.016, 0.024, 1.0, 5));
    stemGeo.translate(0, 0.5, 0);

    var headGeos = {
      tulip:     track(new THREE.SphereGeometry(0.11, 7, 6, 0, Math.PI * 2, 0.35, 1.9)),
      rose:      track(new THREE.DodecahedronGeometry(0.135, 1)),
      sunflower: track(new THREE.CylinderGeometry(0.24, 0.18, 0.08, 11)),
      lily:      track(new THREE.ConeGeometry(0.16, 0.28, 6, 1, true)),
      lavender:  track(new THREE.ConeGeometry(0.065, 0.42, 5)),
      daisy:     track(new THREE.CylinderGeometry(0.13, 0.09, 0.06, 9))
    };
    headGeos.tulip.translate(0, 0.04, 0);
    headGeos.lily.rotateX(Math.PI);
    headGeos.sunflower.rotateX(Math.PI * 0.36);

    var rng = createRng(202612);
    var headMat = makeFlowerShaderMaterial(1.0);
    var counts = { tulip: 620, rose: 620, sunflower: 320, lily: 460, lavender: 920, daisy: 760 };
    var totalStems = 0;
    var stemTransforms = [];

    LAYOUT.lanes.forEach(function (lane) {
      var n = counts[lane.id] || 420;
      if (isMobileDevice()) n = Math.floor(n * 0.78);
      var hGeo = headGeos[lane.id];
      var headColors = new Float32Array(n * 3);
      var instMesh = new THREE.InstancedMesh(hGeo, headMat, n);

      for (var i = 0; i < n; i++) {
        var fx = lerp(lane.xMin + 0.55, lane.xMax - 0.55, rng());
        var fz = lerp(lane.zMin + 0.55, lane.zMax - 0.55, rng());
        var hBase = lane.id === "sunflower" ? 1.18 + rng() * 0.55
          : lane.id === "lavender" ? 0.58 + rng() * 0.28
          : lane.id === "lily" ? 0.74 + rng() * 0.3
          : lane.id === "rose" ? 0.56 + rng() * 0.34
          : 0.52 + rng() * 0.24;

        var sc = (lane.id === "sunflower" ? 0.95 : 0.85) + rng() * 0.45;
        tempVec.set(fx, hBase, fz);
        tempEuler.set(
          lane.id === "sunflower" ? 0.1 : (rng() - 0.5) * 0.22,
          rng() * Math.PI * 2,
          (rng() - 0.5) * 0.22
        );
        tempQuat.setFromEuler(tempEuler);
        tempMat.compose(tempVec, tempQuat, new THREE.Vector3(sc, sc, sc));
        instMesh.setMatrixAt(i, tempMat);

        var hex = lane.colors[Math.floor(rng() * lane.colors.length)];
        tempColor.setHex(hex);
        headColors[i * 3] = tempColor.r;
        headColors[i * 3 + 1] = tempColor.g;
        headColors[i * 3 + 2] = tempColor.b;

        stemTransforms.push([fx, fz, hBase]);
        totalStems++;
      }

      hGeo.setAttribute("aColor", new THREE.InstancedBufferAttribute(headColors, 3));
      instMesh.instanceMatrix.needsUpdate = true;
      instMesh.frustumCulled = false;
      scene.add(instMesh);
    });

    var allStems = new THREE.InstancedMesh(stemGeo, stemMat, totalStems);
    stemTransforms.forEach(function (st, idx) {
      tempVec.set(st[0], 0, st[1]);
      tempQuat.identity();
      tempMat.compose(tempVec, tempQuat, new THREE.Vector3(1, st[2], 1));
      allStems.setMatrixAt(idx, tempMat);
    });
    allStems.instanceMatrix.needsUpdate = true;
    allStems.frustumCulled = false;
    scene.add(allStems);
  }

  function buildGrassField() {
    var count = isMobileDevice() ? 1100 : 1850;
    var bladeGeo = track(new THREE.ConeGeometry(0.055, 0.36, 3));
    bladeGeo.translate(0, 0.18, 0);

    var colors = new Float32Array(count * 3);
    grassMaterial = track(new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uWindStrength: { value: moodCur.windStrength },
        uFogColor: { value: moodCur.fogColor.clone() },
        uFogDensity: { value: moodCur.fogDensity },
        uTint: { value: moodCur.grassTint.clone() }
      },
      vertexShader: [
        "attribute vec3 aColor;",
        "uniform float uTime, uWindStrength;",
        "varying vec3 vColor;",
        "varying float vH;",
        "varying vec3 vWorldPos;",
        "void main() {",
        "  vColor = aColor;",
        "  vH = clamp(position.y / 0.36, 0.0, 1.0);",
        "  vec3 bp = (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;",
        "  float sw = sin(uTime * 1.9 + bp.x * 0.4 + bp.z * 0.3) * 0.08 * uWindStrength * vH;",
        "  vec4 wp = modelMatrix * instanceMatrix * vec4(position + vec3(sw, 0.0, sw * 0.5), 1.0);",
        "  vWorldPos = wp.xyz;",
        "  gl_Position = projectionMatrix * viewMatrix * wp;",
        "}"
      ].join("\n"),
      fragmentShader: [
        "uniform vec3 uFogColor, uTint;",
        "uniform float uFogDensity;",
        "varying vec3 vColor;",
        "varying float vH;",
        "varying vec3 vWorldPos;",
        "void main() {",
        "  vec3 col = vColor * uTint * mix(0.55, 1.35, vH);",
        "  float fd = length(cameraPosition - vWorldPos);",
        "  col = mix(col, uFogColor, clamp(1.0 - exp(-uFogDensity * uFogDensity * fd * fd), 0.0, 1.0));",
        "  gl_FragColor = vec4(col, 1.0);",
        "}"
      ].join("\n")
    }));

    var grass = new THREE.InstancedMesh(bladeGeo, grassMaterial, count);
    var rng = createRng(8842);
    var placed = 0;
    while (placed < count) {
      var x = (rng() - 0.5) * 86;
      var z = (rng() - 0.5) * 86;
      if (Math.hypot(x, z) < 10.6) continue;
      if (Math.hypot(x, z + 26) < 6.0) continue;
      if (Math.abs(x) < 2.8 && z > -22 && z < 44) continue;
      tempVec.set(x, 0, z);
      tempEuler.set(0, rng() * Math.PI * 2, (rng() - 0.5) * 0.16);
      tempQuat.setFromEuler(tempEuler);
      var sc = 0.72 + rng() * 0.85;
      tempMat.compose(tempVec, tempQuat, new THREE.Vector3(sc, sc * (0.75 + rng() * 0.7), sc));
      grass.setMatrixAt(placed, tempMat);
      var s = 0.75 + rng() * 0.45;
      colors[placed * 3] = 0.72 * s;
      colors[placed * 3 + 1] = 1.0 * s;
      colors[placed * 3 + 2] = 0.74 * s;
      placed++;
    }
    bladeGeo.setAttribute("aColor", new THREE.InstancedBufferAttribute(colors, 3));
    grass.instanceMatrix.needsUpdate = true;
    grass.frustumCulled = false;
    scene.add(grass);
  }

  function buildBenches() {
    var woodMat = track(new THREE.MeshStandardMaterial({ color: 0x624334, roughness: 0.82 }));
    var ironMat = track(new THREE.MeshStandardMaterial({ color: 0x221f26, roughness: 0.5, metalness: 0.55 }));
    var seatGeo = track(new THREE.BoxGeometry(1.75, 0.08, 0.56));
    var backGeo = track(new THREE.BoxGeometry(1.75, 0.48, 0.07));
    var legGeo = track(new THREE.BoxGeometry(0.08, 0.5, 0.46));

    LAYOUT.benches.forEach(function (b) {
      var grp = new THREE.Group();
      var seat = new THREE.Mesh(seatGeo, woodMat);
      seat.position.y = 0.48; seat.castShadow = true; seat.receiveShadow = true;
      var back = new THREE.Mesh(backGeo, woodMat);
      back.position.set(0, 0.78, -0.25); back.rotation.x = -0.15; back.castShadow = true;
      var legL = new THREE.Mesh(legGeo, ironMat);
      legL.position.set(-0.7, 0.25, 0); legL.castShadow = true;
      var legR = legL.clone();
      legR.position.x = 0.7;
      grp.add(seat, back, legL, legR);
      grp.position.set(b.x, 0, b.z);
      grp.rotation.y = b.rotY;
      scene.add(grp);
    });
  }

  function buildLanterns(bokehTex) {
    var pts = [
      [-3.0, 29.0], [3.0, 29.0], [-2.8, 19.5], [2.8, 19.5],
      [-2.8, 12.6], [2.8, 12.6], [-2.8, -12.6], [2.8, -12.6],
      [-3.1, -18.5], [3.1, -18.5], [-12.2, 1.0], [12.2, 1.0],
      [-15.5, 11.8], [15.5, 11.8]
    ];
    var ironMat = track(new THREE.MeshStandardMaterial({ color: 0x222029, roughness: 0.45, metalness: 0.6 }));
    var glassMat = track(new THREE.MeshBasicMaterial({ color: 0xffe2b0 }));
    lanternHaloMat = track(new THREE.SpriteMaterial({
      map: bokehTex, color: 0xffd296, transparent: true, opacity: 0.56, blending: THREE.AdditiveBlending, depthWrite: false
    }));

    var poleGeo = track(new THREE.CylinderGeometry(0.05, 0.085, 2.75, 7));
    var capGeo = track(new THREE.ConeGeometry(0.24, 0.22, 6));
    var globeGeo = track(new THREE.CylinderGeometry(0.14, 0.11, 0.3, 6));

    pts.forEach(function (pt, idx) {
      var pole = new THREE.Mesh(poleGeo, ironMat);
      pole.position.set(pt[0], 1.375, pt[1]);
      pole.castShadow = true;
      var globe = new THREE.Mesh(globeGeo, glassMat);
      globe.position.set(pt[0], 2.86, pt[1]);
      var cap = new THREE.Mesh(capGeo, ironMat);
      cap.position.set(pt[0], 3.1, pt[1]);
      var halo = new THREE.Sprite(lanternHaloMat);
      halo.scale.set(1.65, 1.65, 1);
      halo.position.set(pt[0], 2.86, pt[1]);
      scene.add(pole, globe, cap, halo);

      if (idx === 0 || idx === 4 || idx === 7 || idx === 9) {
        var pl = new THREE.PointLight(0xffcb8c, 0.95, 13, 1.8);
        pl.position.set(pt[0], 2.85, pt[1]);
        scene.add(pl);
        lanternLights.push(pl);
      }
    });
  }

  function buildTrees() {
    var count = isMobileDevice() ? 48 : 64;
    var trunkGeo = track(new THREE.CylinderGeometry(0.22, 0.38, 4.4, 7));
    trunkGeo.translate(0, 2.2, 0);
    var trunkMat = track(new THREE.MeshStandardMaterial({ color: 0x3b2a26, roughness: 0.94 }));
    var trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, count);
    trunks.castShadow = true;

    var crownGeo = track(new THREE.IcosahedronGeometry(1.9, 1));
    var crownMat = track(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }));
    var crowns = new THREE.InstancedMesh(crownGeo, crownMat, count * 2);

    var rng = createRng(9931);
    var palette = [0x244636, 0x2f543e, 0x3a6144, 0xd8a8bd, 0x456b4d];
    var ci = 0;

    for (var i = 0; i < count; i++) {
      var ang = (i / count) * Math.PI * 2 + (rng() - 0.5) * 0.08;
      var rad = 36 + rng() * 24;
      var x = Math.cos(ang) * rad;
      var z = Math.sin(ang) * rad;
      if (z > 24 && Math.abs(x) < 7.5) x += x >= 0 ? 9 : -9;

      var sc = 0.82 + rng() * 0.72;
      tempVec.set(x, 0, z);
      tempEuler.set(0, rng() * Math.PI * 2, 0);
      tempQuat.setFromEuler(tempEuler);
      tempMat.compose(tempVec, tempQuat, new THREE.Vector3(sc, sc * (0.85 + rng() * 0.4), sc));
      trunks.setMatrixAt(i, tempMat);

      var tint = palette[Math.floor(rng() * palette.length)];
      tempVec.set(x, 4.4 * sc, z);
      tempMat.compose(tempVec, tempQuat, new THREE.Vector3(1.18 * sc, 0.96 * sc, 1.18 * sc));
      crowns.setMatrixAt(ci, tempMat);
      tempColor.setHex(tint);
      crowns.setColorAt(ci++, tempColor);

      tempVec.set(x + (rng() - 0.5) * 1.4, 5.5 * sc, z + (rng() - 0.5) * 1.4);
      tempMat.compose(tempVec, tempQuat, new THREE.Vector3(0.84 * sc, 0.8 * sc, 0.84 * sc));
      crowns.setMatrixAt(ci, tempMat);
      tempColor.setHex(tint).offsetHSL(0.01, 0, 0.05);
      crowns.setColorAt(ci++, tempColor);
    }
    trunks.instanceMatrix.needsUpdate = true;
    crowns.instanceMatrix.needsUpdate = true;
    if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;
    scene.add(trunks, crowns);
  }

  function buildFence() {
    var spacing = 3.2;
    var posts = [];
    for (var s = -FENCE_POS; s <= FENCE_POS; s += spacing) {
      posts.push([s, -FENCE_POS]);
      posts.push([s, FENCE_POS]);
      posts.push([-FENCE_POS, s]);
      posts.push([FENCE_POS, s]);
    }
    var postGeo = track(new THREE.BoxGeometry(0.18, 1.35, 0.18));
    var railGeo = track(new THREE.BoxGeometry(FENCE_POS * 2, 0.12, 0.08));
    var mat = track(new THREE.MeshStandardMaterial({ color: 0xe8dfd7, roughness: 0.72 }));

    var postMesh = new THREE.InstancedMesh(postGeo, mat, posts.length);
    posts.forEach(function (p, i) {
      tempMat.makeTranslation(p[0], 0.675, p[1]);
      postMesh.setMatrixAt(i, tempMat);
    });
    postMesh.instanceMatrix.needsUpdate = true;
    scene.add(postMesh);

    [0.52, 1.02].forEach(function (ry) {
      var n = new THREE.Mesh(railGeo, mat); n.position.set(0, ry, -FENCE_POS);
      var s = new THREE.Mesh(railGeo, mat); s.position.set(0, ry, FENCE_POS);
      var w = new THREE.Mesh(railGeo, mat); w.position.set(-FENCE_POS, ry, 0); w.rotation.y = Math.PI / 2;
      var e = new THREE.Mesh(railGeo, mat); e.position.set(FENCE_POS, ry, 0); e.rotation.y = Math.PI / 2;
      scene.add(n, s, w, e);
    });
  }

  function buildSignpost() {
    var pole = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.06, 0.08, 2.0, 8)),
      track(new THREE.MeshStandardMaterial({ color: 0x4b342b, roughness: 0.85 }))
    );
    pole.position.set(3.2, 1.0, 30.0);
    pole.castShadow = true;
    var board = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.72, 0.68, 0.08)),
      track(new THREE.MeshStandardMaterial({ map: makeSignTexture("A Garden Made of You", "ফাতেমার জন্য"), roughness: 0.65 }))
    );
    board.position.set(3.2, 1.66, 30.0);
    board.rotation.y = -0.35;
    board.castShadow = true;
    scene.add(pole, board);
  }

  function buildButterflies() {
    var count = isMobileDevice() ? 24 : 36;
    var wingGeo = track(new THREE.PlaneGeometry(0.16, 0.14));
    wingGeo.translate(0.08, 0, 0);
    var wingMat = track(new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }));
    butterflyLeftWingMesh = new THREE.InstancedMesh(wingGeo, wingMat, count);
    butterflyRightWingMesh = new THREE.InstancedMesh(wingGeo, wingMat, count);

    var rng = createRng(6212);
    var colors = [0xf7c2d6, 0xf6dc9c, 0xcab6f2, 0xfdeee6, 0xf092b4];
    for (var i = 0; i < count; i++) {
      var a = rng() * Math.PI * 2;
      var rad = 3.5 + rng() * 20;
      butterflyData.push({
        baseX: Math.cos(a) * rad,
        baseZ: Math.sin(a) * rad,
        baseY: 1.05 + rng() * 2.1,
        phase: rng() * Math.PI * 2,
        speed: 0.6 + rng() * 0.7,
        radius: 1.1 + rng() * 2.4,
        flapSpeed: 10 + rng() * 6,
        x: 0, y: 1.5, z: 0,
        scatterBoost: 0
      });
      tempColor.setHex(colors[Math.floor(rng() * colors.length)]);
      butterflyLeftWingMesh.setColorAt(i, tempColor);
      butterflyRightWingMesh.setColorAt(i, tempColor);
    }
    if (butterflyLeftWingMesh.instanceColor) butterflyLeftWingMesh.instanceColor.needsUpdate = true;
    if (butterflyRightWingMesh.instanceColor) butterflyRightWingMesh.instanceColor.needsUpdate = true;
    butterflyLeftWingMesh.frustumCulled = false;
    butterflyRightWingMesh.frustumCulled = false;
    scene.add(butterflyLeftWingMesh, butterflyRightWingMesh);
  }

  function buildBirds() {
    var count = isMobileDevice() ? 12 : 20;
    var geo = track(new THREE.PlaneGeometry(0.6, 0.14));
    var mat = track(new THREE.MeshBasicMaterial({ color: 0x161224, side: THREE.DoubleSide }));
    birdMesh = new THREE.InstancedMesh(geo, mat, count);
    var rng = createRng(4419);
    for (var i = 0; i < count; i++) {
      birdData.push({
        r: 22 + rng() * 34,
        h: 18 + rng() * 14,
        speed: 0.08 + rng() * 0.09,
        ang: rng() * Math.PI * 2,
        bob: rng() * Math.PI * 2
      });
    }
    birdMesh.frustumCulled = false;
    scene.add(birdMesh);
  }

  function buildFireflies(bokehTex) {
    var count = isMobileDevice() ? 150 : 240;
    var pos = new Float32Array(count * 3);
    var phases = new Float32Array(count);
    var rng = createRng(3094);
    for (var i = 0; i < count; i++) {
      var a = rng() * Math.PI * 2;
      var r = Math.sqrt(rng()) * 36;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = 0.65 + rng() * 3.8;
      pos[i * 3 + 2] = Math.sin(a) * r;
      phases[i] = rng() * Math.PI * 2;
    }
    var geo = track(new THREE.BufferGeometry());
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));

    fireflyUniforms = {
      uTime: { value: 0 },
      uAlpha: { value: moodCur.fireflyAlpha },
      uMap: { value: bokehTex },
      uPixelRatio: { value: renderer.getPixelRatio() }
    };
    var mat = track(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: fireflyUniforms,
      vertexShader: [
        "attribute float aPhase;",
        "uniform float uTime, uPixelRatio;",
        "varying float vTwinkle;",
        "void main() {",
        "  vec3 p = position;",
        "  p.x += sin(uTime * 0.45 + aPhase) * 0.65;",
        "  p.y += cos(uTime * 0.62 + aPhase * 1.4) * 0.42;",
        "  p.z += sin(uTime * 0.38 + aPhase * 0.9) * 0.65;",
        "  vTwinkle = 0.25 + 0.75 * pow(max(0.5 + 0.5 * sin(uTime * 1.8 + aPhase * 3.1), 0.0001), 2.2);",
        "  vec4 mv = modelViewMatrix * vec4(p, 1.0);",
        "  gl_PointSize = clamp((19.0 * uPixelRatio) / max(-mv.z, 1.0), 4.0, 26.0);",
        "  gl_Position = projectionMatrix * mv;",
        "}"
      ].join("\n"),
      fragmentShader: [
        "uniform sampler2D uMap;",
        "uniform float uAlpha;",
        "varying float vTwinkle;",
        "void main() {",
        "  vec4 tex = texture2D(uMap, gl_PointCoord);",
        "  gl_FragColor = vec4(vec3(1.0, 0.89, 0.62), tex.a * vTwinkle * uAlpha * 0.92);",
        "}"
      ].join("\n")
    }));
    scene.add(new THREE.Points(geo, mat));
  }

  function buildFallingPetals(petalTex) {
    var count = isMobileDevice() ? 84 : 140;
    var geo = track(new THREE.PlaneGeometry(0.14, 0.14));
    var mat = track(new THREE.MeshBasicMaterial({
      map: petalTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false
    }));
    petalMesh = new THREE.InstancedMesh(geo, mat, count);
    var rng = createRng(1729);
    var colors = [0xfac6d8, 0xfdf2ea, 0xf2a6c0, 0xe8d0f2];
    for (var i = 0; i < count; i++) {
      petalData.push({
        x: (rng() - 0.5) * 60,
        y: 0.4 + rng() * 14,
        z: (rng() - 0.5) * 60,
        vy: 0.45 + rng() * 0.55,
        drift: 0.35 + rng() * 0.5,
        phase: rng() * Math.PI * 2,
        rotSpeed: 0.8 + rng() * 1.4
      });
      tempColor.setHex(colors[Math.floor(rng() * colors.length)]);
      petalMesh.setColorAt(i, tempColor);
    }
    if (petalMesh.instanceColor) petalMesh.instanceColor.needsUpdate = true;
    petalMesh.frustumCulled = false;
    scene.add(petalMesh);
  }

  function buildRain() {
    var count = isMobileDevice() ? 420 : 720;
    rainPositions = new Float32Array(count * 6);
    var rng = createRng(5502);
    for (var i = 0; i < count; i++) {
      var x = (rng() - 0.5) * 52;
      var y = rng() * 20;
      var z = (rng() - 0.5) * 52;
      rainPositions[i * 6] = x;
      rainPositions[i * 6 + 1] = y;
      rainPositions[i * 6 + 2] = z;
      rainPositions[i * 6 + 3] = x + 0.08;
      rainPositions[i * 6 + 4] = y - 0.72;
      rainPositions[i * 6 + 5] = z;
    }
    var geo = track(new THREE.BufferGeometry());
    geo.setAttribute("position", new THREE.BufferAttribute(rainPositions, 3));
    rainMat = track(new THREE.LineBasicMaterial({
      color: 0xc8daf0, transparent: true, opacity: moodCur.rainAlpha * 0.45, depthWrite: false
    }));
    rainLines = new THREE.LineSegments(geo, rainMat);
    rainLines.visible = moodCur.rainAlpha > 0.03;
    rainLines.frustumCulled = false;
    scene.add(rainLines);
  }

  /* ------------------------------------------------------------------------
     Dynamic FX Helpers (Ripples, Floating Wish Lanterns, Petal Bursts)
     ------------------------------------------------------------------------ */
  function spawnRipple(x, z, intensity) {
    if (!waterUniforms) return;
    waterUniforms.uRipples.value[rippleCursor].set(x, z, elapsed, intensity || 1.0);
    rippleCursor = (rippleCursor + 1) % 6;
  }

  function spawnWishLantern(x, z) {
    if (!scene || !wishPadGeo) return;
    if (wishLanterns.length > 8) {
      var oldest = wishLanterns.shift();
      scene.remove(oldest.mesh);
    }
    var grp = new THREE.Group();
    var pad = new THREE.Mesh(wishPadGeo, wishPadMat);
    var glow = new THREE.Mesh(wishGlowGeo, wishGlowMat);
    glow.position.y = 0.1;
    grp.add(pad, glow);
    grp.position.set(x, 0.08, z);
    scene.add(grp);
    wishLanterns.push({ mesh: grp, age: 0, dx: (Math.random() - 0.5) * 0.25, dz: (Math.random() - 0.5) * 0.25 });
    spawnRipple(x, z, 1.1);
  }

  function scatterButterflies(x, z) {
    for (var i = 0; i < butterflyData.length; i++) {
      var b = butterflyData[i];
      if (Math.hypot(b.x - x, b.z - z) < 5.5) b.scatterBoost = 1.0;
    }
  }

  function spawnPetalBurst(x, y, z, count) {
    if (!petalData.length) return;
    var n = Math.min(count || 16, petalData.length);
    for (var i = 0; i < n; i++) {
      var p = petalData[Math.floor(Math.random() * petalData.length)];
      p.x = x + (Math.random() - 0.5) * 0.9;
      p.y = y + 0.4 + Math.random() * 0.8;
      p.z = z + (Math.random() - 0.5) * 0.9;
      p.vy = 0.3 + Math.random() * 0.45;
    }
  }

  /* ------------------------------------------------------------------------
     Mood Transition & Sync
     ------------------------------------------------------------------------ */
  function applyMoodImmediate(key) {
    moodTargetKey = MOODS[key] ? key : "midnight";
    var tgt = MOODS[moodTargetKey];
    if (!scene) return;
    moodCur = cloneMoodState(moodTargetKey);
    syncUniformsToMood();
    renderer.toneMappingExposure = tgt.exposure;
  }

  function updateMoodTransition(dt) {
    var tgt = MOODS[moodTargetKey];
    if (!tgt || !moodCur) return;
    var k = Math.min(1, dt * 1.45);
    moodCur.skyTop.lerp(new THREE.Color(tgt.skyTop), k);
    moodCur.skyHorizon.lerp(new THREE.Color(tgt.skyHorizon), k);
    moodCur.skyGlow.lerp(new THREE.Color(tgt.skyGlow), k);
    moodCur.sunDir.lerp(new THREE.Vector3(tgt.sunDir[0], tgt.sunDir[1], tgt.sunDir[2]).normalize(), k).normalize();
    moodCur.sunColor.lerp(new THREE.Color(tgt.sunColor), k);
    moodCur.sunSize = lerp(moodCur.sunSize, tgt.sunSize, k);
    moodCur.moonDir.lerp(new THREE.Vector3(tgt.moonDir[0], tgt.moonDir[1], tgt.moonDir[2]).normalize(), k).normalize();
    moodCur.starStrength = lerp(moodCur.starStrength, tgt.starStrength, k);
    moodCur.cloudStrength = lerp(moodCur.cloudStrength, tgt.cloudStrength, k);
    moodCur.fogColor.lerp(new THREE.Color(tgt.fogColor), k);
    moodCur.fogDensity = lerp(moodCur.fogDensity, tgt.fogDensity, k);
    moodCur.hemiSky.lerp(new THREE.Color(tgt.hemiSky), k);
    moodCur.hemiGround.lerp(new THREE.Color(tgt.hemiGround), k);
    moodCur.hemiInt = lerp(moodCur.hemiInt, tgt.hemiInt, k);
    moodCur.dirColor.lerp(new THREE.Color(tgt.dirColor), k);
    moodCur.dirInt = lerp(moodCur.dirInt, tgt.dirInt, k);
    moodCur.fillColor.lerp(new THREE.Color(tgt.fillColor), k);
    moodCur.fillInt = lerp(moodCur.fillInt, tgt.fillInt, k);
    moodCur.exposure = lerp(moodCur.exposure, tgt.exposure, k);
    moodCur.flowerGlow = lerp(moodCur.flowerGlow, tgt.flowerGlow, k);
    moodCur.lanternGlow = lerp(moodCur.lanternGlow, tgt.lanternGlow, k);
    moodCur.fireflyAlpha = lerp(moodCur.fireflyAlpha, tgt.fireflyAlpha, k);
    moodCur.rainAlpha = lerp(moodCur.rainAlpha, tgt.rainAlpha, k);
    moodCur.windStrength = lerp(moodCur.windStrength, tgt.windStrength, k);
    moodCur.waterDeep.lerp(new THREE.Color(tgt.waterDeep), k);
    moodCur.waterShallow.lerp(new THREE.Color(tgt.waterShallow), k);
    moodCur.waterRim.lerp(new THREE.Color(tgt.waterRim), k);
    moodCur.waterReflect.lerp(new THREE.Color(tgt.waterReflect), k);
    moodCur.grassTint.lerp(new THREE.Color(tgt.grassTint), k);
    syncUniformsToMood();
  }

  function syncUniformsToMood() {
    scene.fog.color.copy(moodCur.fogColor);
    scene.fog.density = moodCur.fogDensity;
    scene.background.copy(moodCur.fogColor);
    renderer.toneMappingExposure = moodCur.exposure;

    hemiLight.color.copy(moodCur.hemiSky);
    hemiLight.groundColor.copy(moodCur.hemiGround);
    hemiLight.intensity = moodCur.hemiInt;
    dirLight.color.copy(moodCur.dirColor);
    dirLight.intensity = moodCur.dirInt;
    fillLight.color.copy(moodCur.fillColor);
    fillLight.intensity = moodCur.fillInt;
    if (groundMat) groundMat.color.copy(moodCur.grassTint);
    if (grassMaterial) {
      grassMaterial.uniforms.uWindStrength.value = moodCur.windStrength;
      grassMaterial.uniforms.uFogColor.value.copy(moodCur.fogColor);
      grassMaterial.uniforms.uFogDensity.value = moodCur.fogDensity;
      grassMaterial.uniforms.uTint.value.copy(moodCur.grassTint);
    }

    if (skyUniforms) {
      skyUniforms.uTopColor.value.copy(moodCur.skyTop);
      skyUniforms.uHorizonColor.value.copy(moodCur.skyHorizon);
      skyUniforms.uGlowColor.value.copy(moodCur.skyGlow);
      skyUniforms.uSunDir.value.copy(moodCur.sunDir);
      skyUniforms.uSunColor.value.copy(moodCur.sunColor);
      skyUniforms.uSunSize.value = moodCur.sunSize;
      skyUniforms.uMoonDir.value.copy(moodCur.moonDir);
      skyUniforms.uStarStrength.value = moodCur.starStrength;
      skyUniforms.uCloudStrength.value = moodCur.cloudStrength;
    }

    if (waterUniforms) {
      waterUniforms.uDeepColor.value.copy(moodCur.waterDeep);
      waterUniforms.uShallowColor.value.copy(moodCur.waterShallow);
      waterUniforms.uRimColor.value.copy(moodCur.waterRim);
      waterUniforms.uReflectColor.value.copy(moodCur.waterReflect);
      waterUniforms.uSunDir.value.copy(moodCur.sunDir);
      waterUniforms.uSunColor.value.copy(moodCur.sunColor);
      waterUniforms.uRainStrength.value = moodCur.rainAlpha;
      waterUniforms.uFogColor.value.copy(moodCur.fogColor);
      waterUniforms.uFogDensity.value = moodCur.fogDensity;
    }

    flowerMaterials.forEach(function (m) {
      if (m.uniforms.uWindStrength) m.uniforms.uWindStrength.value = moodCur.windStrength;
      if (m.uniforms.uFogColor) m.uniforms.uFogColor.value.copy(moodCur.fogColor);
      if (m.uniforms.uFogDensity) m.uniforms.uFogDensity.value = moodCur.fogDensity;
      if (m.uniforms.uLightDir) m.uniforms.uLightDir.value.copy(moodCur.sunDir);
      if (m.uniforms.uLightColor) m.uniforms.uLightColor.value.copy(moodCur.dirColor);
      if (m.uniforms.uAmbientColor) m.uniforms.uAmbientColor.value.copy(moodCur.hemiSky);
      if (m.uniforms.uGlowStrength) m.uniforms.uGlowStrength.value = moodCur.flowerGlow;
    });

    lanternLights.forEach(function (l, i) {
      l.intensity = (i === 1 ? 1.85 : 0.95) * moodCur.lanternGlow;
    });
    if (lanternHaloMat) lanternHaloMat.opacity = 0.56 * clamp(moodCur.lanternGlow, 0.25, 1.2);
    if (fireflyUniforms) fireflyUniforms.uAlpha.value = moodCur.fireflyAlpha;
    if (rainMat) {
      rainMat.opacity = moodCur.rainAlpha * 0.44;
      rainLines.visible = moodCur.rainAlpha > 0.03;
    }
  }

  /* ------------------------------------------------------------------------
     State Transitions & Navigation
     ------------------------------------------------------------------------ */
  function setExploring(on) {
    if (on && !initialized) initThree();
    if (!initialized) return;
    exploring = !!on;
    sceneEl.classList.toggle("g3d-exploring", exploring);
    document.body.classList.toggle("g3d-is-exploring", exploring);

    if (exploring) {
      cam.velYaw = 0;
      cam.velPitch = 0;
      cam.introVelYaw = 0;
      cam.introVelPitch = 0;
      cam.focusX = player.x;
      cam.focusY = player.y + cam.lookAtY;
      cam.focusZ = player.z;
      cam.actualDist = cam.dist;

      glide = {
        fromX: player.x, fromZ: player.z,
        fromYaw: cam.yaw, fromPitch: cam.pitch,
        toX: player.x, toZ: player.z,
        toYaw: cam.yaw + wrapAngle(player.yaw - cam.yaw),
        toPitch: externalChar ? 0.2 : 0.0,
        t: 0, dur: 0.68
      };
      if (externalChar && externalChar.setVisible) externalChar.setVisible(true);

      if (!cam.shownOrbitHint) {
        cam.shownOrbitHint = true;
        setTimeout(function () {
          if (exploring) {
            showToast("স্ক্রিন ড্র্যাগ করে ৩৬০° ঘোরাও · জয়স্টিক টানলে ক্যারেক্টার হাঁটবে", 3400);
          }
        }, 850);
      }
    } else {
      setAutoWalk(false);
      glide = null;
      joy.x = 0; joy.y = 0; joy.active = false;
      activePointers.clear();
      cam.velYaw = 0;
      cam.velPitch = 0;
      cam.introVelYaw = 0;
      cam.introVelPitch = 0;
      cam.introTargetYaw = cam.introYaw;
      cam.introTargetPitch = cam.introPitch;
      cam.introUserControlled = false;
      Object.keys(keys).forEach(function (k) { keys[k] = false; });
      setInteractPrompt({ visible: false });
      cam.yaw = cam.yaw + wrapAngle(0 - cam.yaw);
      cam.targetYaw = cam.yaw;
    }
  }

  function setAutoWalk(on) {
    autoWalk = !!on;
    if (autoBtn) {
      autoBtn.classList.toggle("is-active", autoWalk);
      autoBtn.innerHTML = (autoWalk ? ICONS.pause : ICONS.auto) + "<span>" + (autoWalk ? "Pause" : "Auto") + "</span>";
    }
  }

  function teleportToSpot(spot) {
    if (!spot) return;
    setAutoWalk(false);
    setActiveSpot(spot.id);
    cam.velYaw = 0;
    cam.velPitch = 0;
    glide = {
      fromX: player.x, fromZ: player.z,
      fromYaw: cam.yaw, fromPitch: cam.pitch,
      toX: spot.x, toZ: spot.z,
      toYaw: cam.yaw + wrapAngle(spot.yaw - cam.yaw),
      toPitch: externalChar ? 0.2 : 0.02,
      t: 0, dur: 0.85
    };
  }

  function setActiveSpot(id) {
    activeSpotId = id;
    spotButtons.forEach(function (btn) {
      btn.classList.toggle("is-active", btn.dataset.spot === id);
    });
  }

  function goScene(sceneNum) {
    if (exploring) setExploring(false);
    var sm = window.SceneManager;
    if (sm) {
      if (typeof sm.goTo === "function") { sm.goTo(sceneNum); return; }
      if (typeof sm.go === "function") { sm.go(sceneNum); return; }
      if (typeof sm.setScene === "function") { sm.setScene(sceneNum); return; }
      if (sceneNum === 3 && typeof sm.next === "function") { sm.next(); return; }
    }
    var targetBtn =
      document.querySelector('[data-scene-target="' + sceneNum + '"], [data-goto="' + sceneNum + '"]') ||
      (sceneNum === 3 ? sceneEl.querySelector(".garden-footer-nav .btn-next, .garden-footer-nav button:last-of-type") : null);
    if (targetBtn) targetBtn.click();
  }

  /* ------------------------------------------------------------------------
     Main Animation Loop (Camera-Relative Movement + Spherical Orbit)
     ------------------------------------------------------------------------ */
  function updateMovement(dt) {
    if (!exploring) return;

    if (glide) {
      glide.t += dt / glide.dur;
      var u = clamp(glide.t, 0, 1);
      var ease = 1 - Math.pow(1 - u, 3);
      player.x = lerp(glide.fromX, glide.toX, ease);
      player.z = lerp(glide.fromZ, glide.toZ, ease);
      var gYaw = lerp(glide.fromYaw, glide.toYaw, ease);
      var gPitch = lerp(glide.fromPitch, glide.toPitch, ease);
      cam.yaw = cam.targetYaw = gYaw;
      cam.pitch = cam.targetPitch = gPitch;
      player.yaw = gYaw;
      player.y = getGroundY(player.x, player.z);
      player.speed = 0;
      player.isMoving = false;
      player.isRunning = false;
      if (u >= 1) glide = null;
      return;
    }

    var fwd = 0, strafe = 0;
    if (keys.w || keys.arrowup) fwd += 1;
    if (keys.s || keys.arrowdown) fwd -= 1;
    if (keys.d || keys.arrowright) strafe += 1;
    if (keys.a || keys.arrowleft) strafe -= 1;

    if (joy.active) {
      fwd = -joy.y;
      strafe = joy.x;
    } else if (autoWalk) {
      fwd = 0.72;
    }

    var mag = Math.hypot(fwd, strafe);
    var running = (keys.shift || runToggle) && mag > 0.25 && !autoWalk;
    var maxSpeed = running ? RUN_SPEED : WALK_SPEED;

    if (mag > 0.08) {
      if (mag > 1) { fwd /= mag; strafe /= mag; mag = 1; }
      // Camera-relative ground basis: drag joystick UP to walk into view, DOWN toward camera
      var fx = -Math.sin(cam.yaw);
      var fz = -Math.cos(cam.yaw);
      var rx = Math.cos(cam.yaw);
      var rz = -Math.sin(cam.yaw);
      var mx = fx * fwd + rx * strafe;
      var mz = fz * fwd + rz * strafe;
      var mLen = Math.hypot(mx, mz) || 1;
      mx /= mLen; mz /= mLen;

      var targetVx = mx * maxSpeed * mag;
      var targetVz = mz * maxSpeed * mag;
      player.vx = lerp(player.vx, targetVx, Math.min(1, dt * 10));
      player.vz = lerp(player.vz, targetVz, Math.min(1, dt * 10));

      var desiredYaw = Math.atan2(-mx, -mz);
      player.yaw += wrapAngle(desiredYaw - player.yaw) * Math.min(1, dt * 11);

      if (activeSpotId) setActiveSpot("");
    } else {
      player.vx = lerp(player.vx, 0, Math.min(1, dt * 12));
      player.vz = lerp(player.vz, 0, Math.min(1, dt * 12));
    }

    var nx = player.x + player.vx * dt;
    var nz = player.z + player.vz * dt;
    var resolved = resolveCollisions(nx, nz, PLAYER_RADIUS);
    player.x = resolved.x;
    player.z = resolved.z;
    player.y = lerp(player.y, getGroundY(player.x, player.z), Math.min(1, dt * 14));
    player.speed = Math.hypot(player.vx, player.vz);
    player.isMoving = player.speed > 0.25;
    player.isRunning = player.isMoving && player.speed > WALK_SPEED + 0.9;
  }

  function updateCamera(dt) {
    if (!exploring) {
      if (!cam.introUserControlled) {
        cam.introTargetYaw += dt * 0.06;
      } else if (activePointers.size === 0) {
        if (Math.abs(cam.introVelYaw) > 0.005 || Math.abs(cam.introVelPitch) > 0.005) {
          cam.introTargetYaw += cam.introVelYaw * dt;
          cam.introTargetPitch = clamp(cam.introTargetPitch + cam.introVelPitch * dt, 0.08, 0.95);
          var iDecay = Math.exp(-5.0 * dt);
          cam.introVelYaw *= iDecay;
          cam.introVelPitch *= iDecay;
        } else {
          cam.introVelYaw = 0;
          cam.introVelPitch = 0;
        }
      }

      var kIntro = 1 - Math.exp(-12 * dt);
      cam.introYaw = lerp(cam.introYaw, cam.introTargetYaw, kIntro);
      cam.introPitch = lerp(cam.introPitch, cam.introTargetPitch, kIntro);
      cam.introDist = lerp(cam.introDist, cam.introTargetDist, kIntro);

      var cp = Math.cos(cam.introPitch);
      var ix = Math.sin(cam.introYaw) * cp * cam.introDist;
      var iy = 1.5 + Math.sin(cam.introPitch) * cam.introDist;
      var iz = -2.0 + Math.cos(cam.introYaw) * cp * cam.introDist;
      camera.position.set(ix, Math.max(1.2, iy), iz);
      camera.lookAt(0, 1.5, -2.0);
      return;
    }

    if (activePointers.size === 0 && !glide) {
      if (Math.abs(cam.velYaw) > 0.005 || Math.abs(cam.velPitch) > 0.005) {
        cam.targetYaw += cam.velYaw * dt;
        cam.targetPitch = clamp(
          cam.targetPitch + cam.velPitch * dt,
          externalChar ? -0.18 : -0.42,
          externalChar ? 1.18 : 0.58
        );
        var decay = Math.exp(-5.0 * dt);
        cam.velYaw *= decay;
        cam.velPitch *= decay;
      } else {
        cam.velYaw = 0;
        cam.velPitch = 0;
      }
    }

    if (externalChar) {
      var kOrb = 1 - Math.exp(-14 * dt);
      var kDist = 1 - Math.exp(-10 * dt);
      var kFoc = 1 - Math.exp(-12 * dt);

      cam.yaw = lerp(cam.yaw, cam.targetYaw, kOrb);
      cam.pitch = lerp(cam.pitch, cam.targetPitch, kOrb);
      cam.dist = lerp(cam.dist, cam.targetDist, kDist);

      cam.focusX = lerp(cam.focusX, player.x, kFoc);
      cam.focusY = lerp(cam.focusY, player.y + cam.lookAtY, kFoc);
      cam.focusZ = lerp(cam.focusZ, player.z, kFoc);

      var cosP = Math.cos(cam.pitch);
      var dirX = Math.sin(cam.yaw) * cosP;
      var dirY = Math.sin(cam.pitch);
      var dirZ = Math.cos(cam.yaw) * cosP;

      var safeDist = solveCameraDistance(cam.focusX, cam.focusY, cam.focusZ, dirX, dirY, dirZ, cam.dist);
      var kCol = safeDist < cam.actualDist ? (1 - Math.exp(-22 * dt)) : (1 - Math.exp(-7 * dt));
      cam.actualDist = lerp(cam.actualDist, safeDist, kCol);

      var finalX = cam.focusX + dirX * cam.actualDist;
      var finalZ = cam.focusZ + dirZ * cam.actualDist;
      var finalY = cam.focusY + dirY * cam.actualDist;

      var minCamY = getGroundY(finalX, finalZ) + 0.42;
      if (finalY < minCamY) finalY = minCamY;

      if (Math.hypot(cam.focusX - LAYOUT.gazebo.x, cam.focusZ - LAYOUT.gazebo.z) < LAYOUT.gazebo.radius - 0.3 &&
          Math.hypot(finalX - LAYOUT.gazebo.x, finalZ - LAYOUT.gazebo.z) < LAYOUT.gazebo.radius + 0.8) {
        finalY = Math.min(finalY, LAYOUT.gazebo.floorY + 3.25);
      }

      camera.position.set(finalX, finalY, finalZ);
      camera.lookAt(cam.focusX, cam.focusY + 0.08, cam.focusZ);
    } else {
      var kFp = 1 - Math.exp(-14 * dt);
      cam.yaw = lerp(cam.yaw, cam.targetYaw, kFp);
      cam.pitch = lerp(cam.pitch, cam.targetPitch, kFp);
      camera.position.set(player.x, player.y + EYE_HEIGHT, player.z);
      var fx = -Math.sin(cam.yaw) * Math.cos(cam.pitch);
      var fy = Math.sin(cam.pitch);
      var fz = -Math.cos(cam.yaw) * Math.cos(cam.pitch);
      camera.lookAt(player.x + fx * 10, player.y + EYE_HEIGHT + fy * 10, player.z + fz * 10);
    }
  }

  function updateAmbient(dt) {
    if (skyUniforms) skyUniforms.uTime.value = elapsed;
    if (waterUniforms) waterUniforms.uTime.value = elapsed;
    if (fireflyUniforms) fireflyUniforms.uTime.value = elapsed;
    if (grassMaterial) grassMaterial.uniforms.uTime.value = windTime;
    flowerMaterials.forEach(function (m) {
      if (m.uniforms.uTime) m.uniforms.uTime.value = windTime;
    });

    candleLights.forEach(function (fl, idx) {
      var flick = 0.88 + Math.sin(elapsed * 9.5 + idx * 2.3) * 0.14 + Math.cos(elapsed * 15.1 + idx) * 0.06;
      fl.scale.set(0.24 * flick, 0.34 * flick, 1);
    });
    if (envelopeGroup) {
      envelopeGroup.position.y = LAYOUT.gazebo.floorY + 1.48 + Math.sin(elapsed * 1.9) * 0.065;
      envelopeGroup.rotation.y = Math.sin(elapsed * 0.7) * 0.32;
    }

    if (moodCur.rainAlpha > 0.25) {
      rainRippleTimer -= dt;
      if (rainRippleTimer <= 0) {
        rainRippleTimer = 0.24 + Math.random() * 0.22;
        var ra = Math.random() * Math.PI * 2;
        var rr = Math.sqrt(Math.random()) * 7.8;
        spawnRipple(Math.cos(ra) * rr, Math.sin(ra) * rr, 0.55);
      }
    }
    if (rainLines && rainLines.visible && moodCur.rainAlpha > 0.03) {
      for (var r = 0; r < rainPositions.length; r += 6) {
        rainPositions[r + 1] -= dt * 21.0;
        rainPositions[r + 4] = rainPositions[r + 1] - 0.75;
        if (rainPositions[r + 1] < 0) {
          rainPositions[r + 1] = 18 + Math.random() * 4;
          rainPositions[r + 4] = rainPositions[r + 1] - 0.75;
        }
      }
      rainLines.geometry.attributes.position.needsUpdate = true;
    }

    if (butterflyLeftWingMesh && butterflyRightWingMesh) {
      for (var i = 0; i < butterflyData.length; i++) {
        var b = butterflyData[i];
        var boost = 1 + b.scatterBoost * 2.2;
        b.scatterBoost = Math.max(0, b.scatterBoost - dt * 0.9);
        var t = elapsed * b.speed * boost + b.phase;
        b.x = b.baseX + Math.sin(t) * b.radius;
        b.z = b.baseZ + Math.sin(t * 0.65) * Math.cos(t * 0.5) * b.radius;
        b.y = b.baseY + Math.sin(t * 1.8) * 0.32 + b.scatterBoost * 1.1;

        var flap = Math.sin(elapsed * b.flapSpeed * boost + b.phase) * 1.05;
        var heading = Math.atan2(Math.cos(t) * b.radius, -Math.sin(t * 0.5) * b.radius);

        tempVec.set(b.x, b.y, b.z);
        tempEuler.set(0.2, heading, flap, "YXZ");
        tempQuat.setFromEuler(tempEuler);
        tempMat.compose(tempVec, tempQuat, new THREE.Vector3(1, 1, 1));
        butterflyLeftWingMesh.setMatrixAt(i, tempMat);

        tempEuler.set(0.2, heading, Math.PI - flap, "YXZ");
        tempQuat.setFromEuler(tempEuler);
        tempMat.compose(tempVec, tempQuat, new THREE.Vector3(1, 1, 1));
        butterflyRightWingMesh.setMatrixAt(i, tempMat);
      }
      butterflyLeftWingMesh.instanceMatrix.needsUpdate = true;
      butterflyRightWingMesh.instanceMatrix.needsUpdate = true;
    }

    if (birdMesh) {
      for (var bd = 0; bd < birdData.length; bd++) {
        var bird = birdData[bd];
        bird.ang += dt * bird.speed;
        var bx = Math.cos(bird.ang) * bird.r;
        var bz = Math.sin(bird.ang) * bird.r;
        var by = bird.h + Math.sin(elapsed * 1.2 + bird.bob) * 0.8;
        tempVec.set(bx, by, bz);
        tempEuler.set(Math.sin(elapsed * 6 + bird.bob) * 0.25, -bird.ang, 0);
        tempQuat.setFromEuler(tempEuler);
        tempMat.compose(tempVec, tempQuat, new THREE.Vector3(1, 1, 1));
        birdMesh.setMatrixAt(bd, tempMat);
      }
      birdMesh.instanceMatrix.needsUpdate = true;
    }

    if (petalMesh) {
      var ws = moodCur.windStrength;
      for (var p = 0; p < petalData.length; p++) {
        var pt = petalData[p];
        pt.y -= pt.vy * dt;
        pt.x += Math.sin(elapsed * 0.9 + pt.phase) * pt.drift * ws * dt;
        pt.z += Math.cos(elapsed * 0.7 + pt.phase) * pt.drift * ws * dt;
        if (pt.y < 0.05) {
          pt.y = 11 + Math.random() * 4;
          pt.x = (Math.random() - 0.5) * 56;
          pt.z = (Math.random() - 0.5) * 56;
        }
        tempVec.set(pt.x, pt.y, pt.z);
        tempEuler.set(elapsed * pt.rotSpeed, pt.phase + elapsed * 0.6, elapsed * pt.rotSpeed * 0.7);
        tempQuat.setFromEuler(tempEuler);
        tempMat.compose(tempVec, tempQuat, new THREE.Vector3(1, 1, 1));
        petalMesh.setMatrixAt(p, tempMat);
      }
      petalMesh.instanceMatrix.needsUpdate = true;
    }

    for (var w = wishLanterns.length - 1; w >= 0; w--) {
      var wl = wishLanterns[w];
      wl.age += dt;
      wl.mesh.position.x += wl.dx * dt;
      wl.mesh.position.z += wl.dz * dt;
      wl.mesh.position.y = 0.08 + Math.sin(elapsed * 2 + w) * 0.025 + Math.max(0, wl.age - 8) * 0.14;
      if (wl.age > 24) {
        scene.remove(wl.mesh);
        wishLanterns.splice(w, 1);
      }
    }
  }

  function loop(now) {
    if (!sceneActive || contextLost || !initialized) return;
    rafId = requestAnimationFrame(loop);

    var dt = Math.min(0.05, Math.max(0.001, (now - lastTime) * 0.001));
    lastTime = now;
    elapsed += dt;
    windTime += dt * (moodCur ? moodCur.windStrength : 1);

    updateMoodTransition(dt);
    updateMovement(dt);
    updateAmbient(dt);

    if (externalChar && typeof externalChar.update === "function") {
      externalChar.update(dt, player, windTime);
    }
    if (interactionHandler && typeof interactionHandler.update === "function") {
      interactionHandler.update(dt, player, elapsed);
    }
    for (var i = 0; i < updatables.length; i++) updatables[i](dt, player, elapsed);

    updateCamera(dt);
    renderer.render(scene, camera);
  }

  function handleResize() {
    if (!initialized || !renderer || !camera) return;
    var w = stageEl.clientWidth || window.innerWidth;
    var h = Math.max(1, stageEl.clientHeight || window.innerHeight);
    camera.aspect = w / h;
    camera.fov = w < 760 ? 60 : 54;
    camera.updateProjectionMatrix();
    var dpr = Math.min(window.devicePixelRatio || 1, isMobileDevice() ? 1.45 : 1.75);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    if (fireflyUniforms) fireflyUniforms.uPixelRatio.value = dpr;
  }

  /* ------------------------------------------------------------------------
     HUD Helpers exposed on window.Garden3D
     ------------------------------------------------------------------------ */
  function showToast(msg, duration) {
    if (!toastEl || !msg) return;
    toastEl.textContent = msg;
    toastEl.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.remove("is-visible");
    }, duration || 2400);
  }

  function setStats(opts) {
    if (!statsEl || !opts) return;
    if (typeof opts.flowers === "number") flowerCount = opts.flowers;
    if (typeof opts.totalFlowers === "number") totalFlowers = opts.totalFlowers;
    if (typeof opts.notes === "number") noteCount = opts.notes;
    if (typeof opts.totalNotes === "number") totalNotes = opts.totalNotes;
    if (bouquetBadge) bouquetBadge.textContent = String(flowerCount);
    statsEl.style.display = "inline-flex";
    statsEl.innerHTML =
      "<span>ফুল <b>" + flowerCount + "/" + totalFlowers + "</b></span>" +
      '<span class="g3d-stats-sep"></span>' +
      "<span>চিঠি <b>" + noteCount + "/" + totalNotes + "</b></span>";
  }

  function setInteractPrompt(opts) {
    if (!interactWrap) return;
    if (!opts || !opts.visible) {
      interactWrap.classList.remove("is-visible");
      return;
    }
    interactBtn.className = "g3d-interact-btn" + (opts.variant ? " g3d-interact-btn--" + opts.variant : "");
    interactIconEl.innerHTML = ICONS[opts.icon] || ICONS.sparkle;
    interactLabelEl.textContent = opts.label || "Interact";
    interactKeyEl.textContent = opts.key || "E";
    interactWrap.classList.add("is-visible");
  }

  function setDressSwatch(mode) {
    dressMode = mode === "pink" ? "pink" : "white";
    if (dressDot) dressDot.classList.toggle("g3d-swatch-dot--pink", dressMode === "pink");
  }

  function setLoaderProgress(pct, subText, visible) {
    if (!loaderEl) return;
    if (typeof pct === "number") loaderFillEl.style.width = clamp(pct, 0, 100) + "%";
    if (subText) loaderSubEl.textContent = subText;
    loaderEl.classList.toggle("is-visible", !!visible);
  }

  /* ------------------------------------------------------------------------
     Scene Lifecycle & Mood Observers (Lazy Init)
     ------------------------------------------------------------------------ */
  function syncSceneVisibility() {
    var active = sceneEl.classList.contains("is-active");
    if (active === sceneActive && initialized) return;
    sceneActive = active;

    if (active) {
      buildUI();
      if (!initialized && !failedInit) initThree();
      handleResize();
      lastTime = performance.now();
      cancelAnimationFrame(rafId);
      if (initialized && !contextLost) loop(lastTime);
    } else {
      cancelAnimationFrame(rafId);
      if (exploring) setExploring(false);
    }
    if (interactionHandler && typeof interactionHandler.onSceneChange === "function") {
      interactionHandler.onSceneChange(active);
    }
  }

  function watchObservers() {
    sceneObserver = new MutationObserver(syncSceneVisibility);
    sceneObserver.observe(sceneEl, { attributes: true, attributeFilter: ["class"] });

    moodObserver = new MutationObserver(function () {
      var next = getActiveMoodKey();
      if (next !== moodTargetKey) moodTargetKey = next;
    });
    moodObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-v2-mood"] });
    if (document.body) {
      moodObserver.observe(document.body, { attributes: true, attributeFilter: ["data-v2-mood"] });
    }
  }

  /* ------------------------------------------------------------------------
     Public API Bridge (character3d.js, interactions3d.js, bouquet3d.js)
     ------------------------------------------------------------------------ */
  window.Garden3D = {
    isReady: function () { return initialized; },
    isExploring: function () { return exploring; },
    getScene: function () { return scene; },
    getCamera: function () { return camera; },
    getRenderer: function () { return renderer; },
    getCanvas: function () { return canvas; },
    getLayout: function () { return LAYOUT; },
    getSpots: function () { return SPOTS; },
    getMood: function () { return moodTargetKey; },
    getWindTime: function () { return windTime; },
    getElapsed: function () { return elapsed; },
    getGroundY: getGroundY,
    getPlayerState: function () { return player; },
    getButterflies: function () { return butterflyData; },
    setExploring: setExploring,
    teleportTo: function (x, z, yaw) {
      player.x = x; player.z = z;
      player.y = getGroundY(x, z);
      cam.focusX = x; cam.focusY = player.y + cam.lookAtY; cam.focusZ = z;
      if (typeof yaw === "number") {
        player.yaw = yaw;
        cam.yaw = cam.targetYaw = yaw;
      }
      cam.velYaw = 0; cam.velPitch = 0;
      glide = null;
    },
    setExternalCharacter: function (charApi) {
      externalChar = charApi;
      if (dressBtn) dressBtn.style.display = "inline-flex";
      cam.focusX = player.x;
      cam.focusY = player.y + cam.lookAtY;
      cam.focusZ = player.z;
      cam.targetYaw = cam.yaw;
      cam.targetPitch = cam.pitch;
      cam.actualDist = cam.dist;
      cam.velYaw = 0;
      cam.velPitch = 0;
    },
    setInteractionHandler: function (handler) {
      interactionHandler = handler;
      if (handler && typeof handler.init === "function" && initialized) {
        handler.init(window.Garden3D);
      }
    },
    addUpdatable: function (fn) { if (typeof fn === "function") updatables.push(fn); },
    setStats: setStats,
    setInteractPrompt: setInteractPrompt,
    showToast: showToast,
    setDressSwatch: setDressSwatch,
    setLoaderProgress: setLoaderProgress,
    setOnDressToggle: function (cb) { onDressToggleCb = cb; },
    setOnBouquetClick: function (cb) { onBouquetClickCb = cb; },
    setOnInteractClick: function (cb) { onInteractClickCb = cb; },
    spawnRipple: spawnRipple,
    spawnWishLantern: spawnWishLantern,
    spawnPetalBurst: spawnPetalBurst,
    scatterButterflies: scatterButterflies,
    goScene: goScene
  };

  buildUI();
  watchObservers();
  syncSceneVisibility();
})();