/* ==========================================================================
   A GARDEN MADE OF YOU — WALKABLE 3D FLOWER GARDEN (garden3d.js) v2
   3,600+ dense GPU-swaying 3D flowers · 68+ trees · 36 butterflies · 20 birds
   Lotus pond + floral ring · Gazebo · Tactile Glass Arrow D-Pad
   Complete Touch + Pointer Swipe Isolation (never jumps back/next by mistake!)
   ========================================================================== */
(function () {
  'use strict';

  var sceneEl = document.getElementById('scene-2');
  var stageEl = document.getElementById('garden-stage');
  if (!sceneEl || !stageEl || typeof window.THREE === 'undefined') return;

  var THREE = window.THREE;

  /* Quick WebGL check — fallback silently to 2D tulips if unsupported */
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
  var rng = seededRandom(20261220);
  function rr(min, max) { return min + (max - min) * rng(); }

  /* Clean BufferGeometry merger (r128 core, zero extra CDN dependency) */
  function mergeGeoms(geoms) {
    var list = [];
    var total = 0;
    for (var i = 0; i < geoms.length; i++) {
      var src = geoms[i];
      var g = src.index ? src.toNonIndexed() : src.clone();
      if (!g.attributes.normal) g.computeVertexNormals();
      total += g.attributes.position.count;
      list.push(g);
      src.dispose();
    }
    var pos = new Float32Array(total * 3);
    var nrm = new Float32Array(total * 3);
    var off = 0;
    for (var j = 0; j < list.length; j++) {
      var p = list[j].attributes.position.array;
      var n = list[j].attributes.normal.array;
      pos.set(p, off);
      nrm.set(n, off);
      off += p.length;
      list[j].dispose();
    }
    var out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    return out;
  }

  /* ----------------------------------------------------------------------
     Shared GPU Wind Sway Uniforms (zero CPU overhead for 3,600+ flowers!)
     ---------------------------------------------------------------------- */
  var windTimeUniform = { value: 0 };
  var windAmpUniform = { value: 0.042 };

  function makeWindMaterial(colorHex, isDouble) {
    var mat = new THREE.MeshLambertMaterial({
      color: colorHex,
      side: isDouble ? THREE.DoubleSide : THREE.FrontSide
    });
    mat.customProgramCacheKey = function () { return 'g3d-wind-v2'; };
    mat.onBeforeCompile = function (shader) {
      shader.uniforms.uWindTime = windTimeUniform;
      shader.uniforms.uWindAmp = windAmpUniform;
      shader.vertexShader =
        'uniform float uWindTime;\nuniform float uWindAmp;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\n' +
          '#ifdef USE_INSTANCING\n' +
          '  float g3dPh = instanceMatrix[3].x * 0.28 + instanceMatrix[3].z * 0.23;\n' +
          '  float g3dH = max(transformed.y, 0.0);\n' +
          '  float g3dBend = g3dH * g3dH;\n' +
          '  transformed.x += sin(uWindTime * 1.6 + g3dPh) * uWindAmp * g3dBend;\n' +
          '  transformed.z += cos(uWindTime * 1.25 + g3dPh * 1.13) * uWindAmp * 0.45 * g3dBend;\n' +
          '#endif\n'
        );
    };
    return mat;
  }

  /* ----------------------------------------------------------------------
     Canvas Textures (Grass, Stone Path, Signs, Butterfly Wings)
     ---------------------------------------------------------------------- */
  function makeGrassTexture() {
    var c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#3f6c3a';
    ctx.fillRect(0, 0, 256, 256);
    var shades = ['#345c30', '#487942', '#528647', '#2f532c', '#5b8f4e'];
    for (var i = 0; i < 2400; i++) {
      ctx.fillStyle = shades[Math.floor(rng() * shades.length)];
      ctx.globalAlpha = 0.25 + rng() * 0.35;
      ctx.fillRect(rng() * 256, rng() * 256, 2 + rng() * 3, 2 + rng() * 6);
    }
    ctx.globalAlpha = 1;
    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(22, 22);
    return tex;
  }

  function makeStoneTexture() {
    var c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#8b8072';
    ctx.fillRect(0, 0, 256, 256);
    var tones = ['#b8ab9a', '#c9bdb0', '#9f9384', '#d7cbbd', '#a99c8c'];
    for (var r = 0; r < 8; r++) {
      for (var col = 0; col < 8; col++) {
        var ox = (r % 2) * 16;
        ctx.fillStyle = tones[Math.floor(rng() * tones.length)];
        ctx.fillRect((col * 32 + ox) % 256 + 2, r * 32 + 2, 28, 28);
      }
    }
    for (var i = 0; i < 500; i++) {
      ctx.fillStyle = rng() > 0.5 ? '#ffffff' : '#4a433c';
      ctx.globalAlpha = 0.08;
      ctx.fillRect(rng() * 256, rng() * 256, 3, 3);
    }
    ctx.globalAlpha = 1;
    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 16);
    return tex;
  }

  function makeWoodTexture() {
    var c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#5c3c27';
    ctx.fillRect(0, 0, 128, 128);
    for (var i = 0; i < 40; i++) {
      ctx.fillStyle = rng() > 0.5 ? '#4c301d' : '#6f4b32';
      ctx.fillRect(0, i * 3.2, 128, 2);
    }
    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  var signDrawers = [];
  function makeSignTexture(enText, bnText, accentColor) {
    var c = document.createElement('canvas');
    c.width = 512;
    c.height = 200;
    var ctx = c.getContext('2d');
    var tex = new THREE.CanvasTexture(c);
    function draw() {
      ctx.clearRect(0, 0, 512, 200);
      ctx.fillStyle = '#f8efe6';
      ctx.fillRect(8, 8, 496, 184);
      ctx.strokeStyle = '#6c4832';
      ctx.lineWidth = 10;
      ctx.strokeRect(8, 8, 496, 184);
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 4;
      ctx.strokeRect(24, 24, 464, 152);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#331c26';
      ctx.font = '600 44px "Cormorant Garamond", Georgia, serif';
      ctx.fillText(enText, 256, 76);
      ctx.fillStyle = accentColor;
      ctx.font = '600 40px "Hind Siliguri", "Noto Serif Bengali", sans-serif';
      ctx.fillText(bnText, 256, 134);
      tex.needsUpdate = true;
    }
    draw();
    signDrawers.push(draw);
    return tex;
  }

  function makeButterflyWingTexture(mainHex, rimHex, spotHex) {
    var c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    var ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 128, 128);
    ctx.fillStyle = mainHex;
    ctx.beginPath();
    ctx.moveTo(4, 66);
    ctx.bezierCurveTo(28, 8, 118, 4, 116, 46);
    ctx.bezierCurveTo(114, 72, 62, 76, 4, 66);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(6, 70);
    ctx.bezierCurveTo(60, 68, 102, 86, 86, 114);
    ctx.bezierCurveTo(68, 132, 18, 110, 6, 70);
    ctx.fill();
    ctx.strokeStyle = rimHex;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(4, 66);
    ctx.bezierCurveTo(28, 8, 118, 4, 116, 46);
    ctx.bezierCurveTo(114, 72, 62, 76, 4, 66);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(6, 70);
    ctx.bezierCurveTo(60, 68, 102, 86, 86, 114);
    ctx.bezierCurveTo(68, 132, 18, 110, 6, 70);
    ctx.stroke();
    ctx.fillStyle = spotHex;
    ctx.beginPath(); ctx.arc(82, 34, 8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(98, 44, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(62, 96, 6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(76, 102, 3.5, 0, Math.PI * 2); ctx.fill();
    return new THREE.CanvasTexture(c);
  }

  /* ----------------------------------------------------------------------
     Mount Canvas & Build Renderer / Scene / Camera
     ---------------------------------------------------------------------- */
  var canvas = document.createElement('canvas');
  canvas.id = 'g3d-canvas';
  canvas.setAttribute('aria-label', 'Interactive 3D flower garden for Fatema');
  stageEl.appendChild(canvas);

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

  var scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x1e1432, 0.0115);

  var camera = new THREE.PerspectiveCamera(58, 16 / 9, 0.15, 260);
  camera.rotation.order = 'YXZ';

  stageEl.classList.add('g3d-ready');
  sceneEl.classList.add('g3d-active');

  var whisperEl = sceneEl.querySelector('.garden-whisper');
  if (whisperEl) {
    whisperEl.textContent = 'ড্র্যাগ করে চারদিকে দেখো · হাঁটতে Explore চাপো';
  }

  /* ----------------------------------------------------------------------
     Sky Dome Shader + Moon/Sun + Stars
     ---------------------------------------------------------------------- */
  var skyUniforms = {
    uTopColor: { value: new THREE.Color(0x0c0a24) },
    uMidColor: { value: new THREE.Color(0x21143d) },
    uHorizonColor: { value: new THREE.Color(0x4b294f) },
    uSunDir: { value: new THREE.Vector3(0.22, 0.28, -0.93).normalize() },
    uSunColor: { value: new THREE.Color(0xffe9d4) },
    uSunPower: { value: 180.0 }
  };

  var skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: skyUniforms,
    vertexShader:
      'varying vec3 vDir;' +
      'void main() {' +
      '  vec4 wp = modelMatrix * vec4(position, 1.0);' +
      '  vDir = normalize(position);' +
      '  gl_Position = projectionMatrix * viewMatrix * wp;' +
      '}',
    fragmentShader:
      'uniform vec3 uTopColor;' +
      'uniform vec3 uMidColor;' +
      'uniform vec3 uHorizonColor;' +
      'uniform vec3 uSunDir;' +
      'uniform vec3 uSunColor;' +
      'uniform float uSunPower;' +
      'varying vec3 vDir;' +
      'void main() {' +
      '  float h = clamp(vDir.y, 0.0, 1.0);' +
      '  vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.34, h));' +
      '  col = mix(col, uTopColor, smoothstep(0.28, 0.92, h));' +
      '  float sd = max(dot(normalize(vDir), normalize(uSunDir)), 0.0);' +
      '  col += uSunColor * pow(sd, uSunPower) * 1.15;' +
      '  col += uSunColor * pow(sd, 10.0) * 0.16;' +
      '  gl_FragColor = vec4(col, 1.0);' +
      '}'
  });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(145, 28, 18), skyMat));

  var orbMat = new THREE.MeshBasicMaterial({ color: 0xfff0dc, fog: false });
  var skyOrb = new THREE.Mesh(new THREE.SphereGeometry(4.6, 20, 16), orbMat);
  skyOrb.position.set(24, 34, -108);
  scene.add(skyOrb);

  var starCount = 380;
  var starPos = new Float32Array(starCount * 3);
  for (var si = 0; si < starCount; si++) {
    var theta = rng() * Math.PI * 2;
    var phi = 0.09 + rng() * 0.42;
    var rad = 128;
    starPos[si * 3] = Math.cos(theta) * Math.cos(phi * Math.PI) * rad;
    starPos[si * 3 + 1] = Math.sin(phi * Math.PI) * rad + 12;
    starPos[si * 3 + 2] = Math.sin(theta) * Math.cos(phi * Math.PI) * rad;
  }
  var starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  var starMat = new THREE.PointsMaterial({ color: 0xfff4ea, size: 1.15, transparent: true, opacity: 0.85, fog: false, depthWrite: false });
  var stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  /* ----------------------------------------------------------------------
     Lighting (Dynamic per mood)
     ---------------------------------------------------------------------- */
  var hemiLight = new THREE.HemisphereLight(0xaeb8f2, 0x263829, 0.92);
  scene.add(hemiLight);

  var dirLight = new THREE.DirectionalLight(0xffe6d2, 0.92);
  dirLight.position.set(28, 42, 24);
  scene.add(dirLight);

  var fillLight = new THREE.DirectionalLight(0xf49abf, 0.36);
  fillLight.position.set(-28, 18, -32);
  scene.add(fillLight);

  /* ----------------------------------------------------------------------
     Ground, Rolling Hills & Walkways
     ---------------------------------------------------------------------- */
  var grassTex = makeGrassTexture();
  var stoneTex = makeStoneTexture();
  var woodTex = makeWoodTexture();

  var groundMat = new THREE.MeshLambertMaterial({ map: grassTex, color: 0xffffff });
  var ground = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), groundMat);
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  var hillMat = new THREE.MeshLambertMaterial({ color: 0x2b4b32 });
  for (var hi = 0; hi < 18; hi++) {
    var ha = (hi / 18) * Math.PI * 2;
    var hDist = 82 + rng() * 20;
    var hRad = 18 + rng() * 14;
    var hGeo = new THREE.SphereGeometry(hRad, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5);
    hGeo.scale(1.5, 0.42 + rng() * 0.25, 1.0);
    var hill = new THREE.Mesh(hGeo, hillMat);
    hill.position.set(Math.cos(ha) * hDist, -0.5, Math.sin(ha) * hDist);
    hill.rotation.y = ha;
    scene.add(hill);
  }

  var stoneMat = new THREE.MeshLambertMaterial({ map: stoneTex, color: 0xffffff });
  var stonePlainMat = new THREE.MeshLambertMaterial({ color: 0xc2b5a5 });

  var mainPath = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.05, 92), stoneMat);
  mainPath.position.set(0, 0.025, -4);
  scene.add(mainPath);

  var crossZ = [20.2, 1.8, -34.5];
  for (var cz = 0; cz < crossZ.length; cz++) {
    var cp = new THREE.Mesh(new THREE.BoxGeometry(74, 0.045, 3.0), stonePlainMat);
    cp.position.set(0, 0.022, crossZ[cz]);
    scene.add(cp);
  }
  var sideX = [-35.5, 35.5];
  for (var sx = 0; sx < sideX.length; sx++) {
    var sp = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.045, 58), stonePlainMat);
    sp.position.set(sideX[sx], 0.022, -7.5);
    scene.add(sp);
  }

  var pondCenterZ = -18;
  var pondPlaza = new THREE.Mesh(new THREE.CylinderGeometry(12.2, 12.6, 0.055, 48), stonePlainMat);
  pondPlaza.position.set(0, 0.027, pondCenterZ);
  scene.add(pondPlaza);

  /* ----------------------------------------------------------------------
     Central Lotus Pond + Ripples
     ---------------------------------------------------------------------- */
  var pondBed = new THREE.Mesh(new THREE.CircleGeometry(8.9, 44), new THREE.MeshBasicMaterial({ color: 0x0e2a3c }));
  pondBed.rotation.x = -Math.PI / 2;
  pondBed.position.set(0, 0.06, pondCenterZ);
  scene.add(pondBed);

  var waterMat = new THREE.MeshStandardMaterial({ color: 0x2c6f8c, roughness: 0.14, metalness: 0.55, transparent: true, opacity: 0.84 });
  var waterMesh = new THREE.Mesh(new THREE.CircleGeometry(8.9, 48), waterMat);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.set(0, 0.09, pondCenterZ);
  scene.add(waterMesh);

  var pondRim = new THREE.Mesh(new THREE.TorusGeometry(9.05, 0.34, 10, 56), new THREE.MeshLambertMaterial({ color: 0xd8cec2 }));
  pondRim.rotation.x = Math.PI / 2;
  pondRim.position.set(0, 0.15, pondCenterZ);
  scene.add(pondRim);

  var ripples = [];
  for (var ri = 0; ri < 4; ri++) {
    var rMat = new THREE.MeshBasicMaterial({ color: 0xd9f4ff, transparent: true, opacity: 0.32, depthWrite: false });
    var rMesh = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.52, 32), rMat);
    rMesh.rotation.x = -Math.PI / 2;
    rMesh.position.set(rr(-4.5, 4.5), 0.105, pondCenterZ + rr(-4.5, 4.5));
    scene.add(rMesh);
    ripples.push({ mesh: rMesh, phase: ri * 0.25 });
  }

  /* ----------------------------------------------------------------------
     Garden Architecture: Arch, Gazebo, Benches, Lanterns, Perimeter Fence
     ---------------------------------------------------------------------- */
  var woodMat = new THREE.MeshLambertMaterial({ map: woodTex, color: 0xffffff });
  var whiteWoodMat = new THREE.MeshLambertMaterial({ color: 0xf4eee6 });
  var metalMat = new THREE.MeshLambertMaterial({ color: 0x26202c });

  var arch = new THREE.Group();
  arch.position.set(0, 0, 25);
  var postCoords = [[-3.7, -0.9], [-3.7, 0.9], [3.7, -0.9], [3.7, 0.9]];
  for (var pc = 0; pc < postCoords.length; pc++) {
    var p = new THREE.Mesh(new THREE.BoxGeometry(0.32, 4.4, 0.32), whiteWoodMat);
    p.position.set(postCoords[pc][0], 2.2, postCoords[pc][1]);
    arch.add(p);
  }
  for (var beam = -1.2; beam <= 1.2; beam += 0.6) {
    var topB = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.22, 0.22), whiteWoodMat);
    topB.position.set(0, 4.45, beam);
    arch.add(topB);
  }
  var crossL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 2.8), whiteWoodMat);
  crossL.position.set(-3.7, 4.25, 0);
  var crossR = crossL.clone();
  crossR.position.x = 3.7;
  arch.add(crossL, crossR);
  var archVineLeafMat = new THREE.MeshLambertMaterial({ color: 0x2d6e41 });
  var archBloomColors = [0xf49abf, 0xffd2e2, 0xd8a8f5, 0xe86b96, 0xffb3c8];
  for (var ab = 0; ab < 82; ab++) {
    var isLeaf = ab < 38;
    var am = new THREE.Mesh(
      new THREE.DodecahedronGeometry(isLeaf ? rr(0.32, 0.5) : rr(0.18, 0.3), 0),
      isLeaf
        ? archVineLeafMat
        : new THREE.MeshLambertMaterial({ color: archBloomColors[ab % archBloomColors.length] })
    );
    var sidePost = ab % 4 === 0 && ab > 18;
    if (sidePost) {
      am.position.set(ab % 2 === 0 ? -3.65 : 3.65, rr(1.0, 4.2), rr(-1.05, 1.05));
    } else {
      am.position.set(rr(-4.2, 4.2), rr(4.3, 5.0), rr(-1.3, 1.3));
    }
    arch.add(am);
  }
  scene.add(arch);

  var gazebo = new THREE.Group();
  gazebo.position.set(0, 0, -39.5);
  var gazFloor = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 5.1, 0.34, 8), stonePlainMat);
  gazFloor.position.y = 0.17;
  gazebo.add(gazFloor);
  var gazSteps = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.2, 1.2), stonePlainMat);
  gazSteps.position.set(0, 0.1, 4.7);
  gazebo.add(gazSteps);
  for (var gp = 0; gp < 8; gp++) {
    var ga = (gp / 8) * Math.PI * 2 + Math.PI / 8;
    var gx = Math.cos(ga) * 4.1;
    var gz = Math.sin(ga) * 4.1;
    var col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 3.8, 10), whiteWoodMat);
    col.position.set(gx, 2.1, gz);
    gazebo.add(col);
    if (gp !== 1 && gp !== 2) {
      var railA = ga + Math.PI / 8;
      var rail = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.08, 0.1), whiteWoodMat);
      rail.position.set(Math.cos(railA) * 3.8, 1.05, Math.sin(railA) * 3.8);
      rail.rotation.y = -railA + Math.PI / 2;
      gazebo.add(rail);
    }
  }
  var gazRing = new THREE.Mesh(new THREE.TorusGeometry(4.15, 0.18, 8, 8), whiteWoodMat);
  gazRing.rotation.x = Math.PI / 2;
  gazRing.position.y = 4.02;
  gazebo.add(gazRing);
  var gazRoof = new THREE.Mesh(new THREE.ConeGeometry(5.15, 2.55, 8), new THREE.MeshLambertMaterial({ color: 0xe6d4dc }));
  gazRoof.position.y = 5.3;
  gazebo.add(gazRoof);
  var gazFinial = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 12), new THREE.MeshStandardMaterial({ color: 0xffd58a, metalness: 0.7, roughness: 0.25 }));
  gazFinial.position.y = 6.72;
  gazebo.add(gazFinial);
  var gazLamp = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 12), new THREE.MeshBasicMaterial({ color: 0xffe6b3 }));
  gazLamp.position.y = 3.6;
  gazebo.add(gazLamp);
  var gazPointLight = new THREE.PointLight(0xffd29a, 1.25, 18);
  gazPointLight.position.set(0, 3.5, 0);
  gazebo.add(gazPointLight);
  scene.add(gazebo);

  function createBench(x, z, rotY) {
    var b = new THREE.Group();
    b.position.set(x, 0, z);
    b.rotation.y = rotY;
    var seat = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.1, 0.56), woodMat);
    seat.position.y = 0.52;
    var back = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.5, 0.08), woodMat);
    back.position.set(0, 0.9, -0.25);
    back.rotation.x = -0.15;
    var leg1 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.54, 0.52), metalMat);
    leg1.position.set(-0.88, 0.27, 0);
    var leg2 = leg1.clone();
    leg2.position.x = 0.88;
    b.add(seat, back, leg1, leg2);
    scene.add(b);
  }
  [Math.PI * 0.26, Math.PI * 0.74, -Math.PI * 0.26, -Math.PI * 0.74].forEach(function (ang) {
    createBench(Math.cos(ang) * 10.9, pondCenterZ + Math.sin(ang) * 10.9, -ang - Math.PI / 2);
  });

  var lanternBulbMat = new THREE.MeshBasicMaterial({ color: 0xffdf9e });
  var lanternLights = [];
  function createLantern(x, z, addPoint) {
    var l = new THREE.Group();
    l.position.set(x, 0, z);
    var pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.09, 2.75, 8), metalMat);
    pole.position.y = 1.375;
    var cap = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.2, 6), metalMat);
    cap.position.y = 3.0;
    var bulb = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), lanternBulbMat);
    bulb.position.y = 2.82;
    l.add(pole, cap, bulb);
    if (addPoint) {
      var pl = new THREE.PointLight(0xffcf88, 0.9, 13);
      pl.position.y = 2.8;
      l.add(pl);
      lanternLights.push(pl);
    }
    scene.add(l);
  }
  [32, 21.5, 10, -2, -31].forEach(function (z, li) {
    createLantern(-3.9, z, li % 2 === 0);
    createLantern(3.9, z, li % 2 === 1);
  });

  /* White Perimeter Fence */
  var fencePostGeo = new THREE.BoxGeometry(0.22, 1.35, 0.22);
  var fenceRailGeo = new THREE.BoxGeometry(6.2, 0.11, 0.11);
  var fEdge = 54;
  var fpDummy = new THREE.Object3D();
  var fencePostMats = [];
  var fenceRailMats = [];
  for (var fx = -fEdge; fx <= fEdge; fx += 6) {
    [-fEdge, fEdge].forEach(function (fz) {
      fpDummy.position.set(fx, 0.675, fz);
      fpDummy.rotation.set(0, 0, 0);
      fpDummy.updateMatrix();
      fencePostMats.push(fpDummy.matrix.clone());
      if (fx < fEdge) {
        [0.45, 0.98].forEach(function (ry) {
          fpDummy.position.set(fx + 3, ry, fz);
          fpDummy.rotation.set(0, 0, 0);
          fpDummy.updateMatrix();
          fenceRailMats.push(fpDummy.matrix.clone());
        });
      }
    });
  }
  for (var fz2 = -fEdge + 6; fz2 < fEdge; fz2 += 6) {
    [-fEdge, fEdge].forEach(function (fx2) {
      fpDummy.position.set(fx2, 0.675, fz2);
      fpDummy.rotation.set(0, 0, 0);
      fpDummy.updateMatrix();
      fencePostMats.push(fpDummy.matrix.clone());
    });
  }
  for (var fz3 = -fEdge; fz3 < fEdge; fz3 += 6) {
    [-fEdge, fEdge].forEach(function (fx3) {
      [0.45, 0.98].forEach(function (ry) {
        fpDummy.position.set(fx3, ry, fz3 + 3);
        fpDummy.rotation.set(0, Math.PI / 2, 0);
        fpDummy.updateMatrix();
        fenceRailMats.push(fpDummy.matrix.clone());
      });
    });
  }
  var fpMesh = new THREE.InstancedMesh(fencePostGeo, whiteWoodMat, fencePostMats.length);
  fencePostMats.forEach(function (m, i) { fpMesh.setMatrixAt(i, m); });
  fpMesh.frustumCulled = false;
  scene.add(fpMesh);
  var frMesh = new THREE.InstancedMesh(fenceRailGeo, whiteWoodMat, fenceRailMats.length);
  fenceRailMats.forEach(function (m, i) { frMesh.setMatrixAt(i, m); });
  frMesh.frustumCulled = false;
  scene.add(frMesh);

  /* Row Signposts (cleanly outside beds on walkway edges) */
  function createSign(x, z, rotY, en, bn, hex) {
    var g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    var post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 1.38, 8), woodMat);
    post.position.y = 0.69;
    var board = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.62, 0.08), woodMat);
    board.position.set(0, 1.32, 0);
    var tex = makeSignTexture(en, bn, hex);
    var faceMat = new THREE.MeshBasicMaterial({ map: tex });
    var faceF = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.56), faceMat);
    faceF.position.set(0, 1.32, 0.045);
    var faceB = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.56), faceMat);
    faceB.position.set(0, 1.32, -0.045);
    faceB.rotation.y = Math.PI;
    g.add(post, board, faceF, faceB);
    scene.add(g);
  }
  createSign(-5.6, 19.3, Math.PI * 0.25, 'Tulip Lane', 'টিউলিপ বাগান', '#c45282');
  createSign(5.6, 19.3, -Math.PI * 0.25, 'Rose Lane', 'গোলাপ বাগান', '#b02e4b');
  createSign(-12.6, 0.8, Math.PI * 0.25, 'Sunflowers', 'সূর্যমুখী বাগান', '#b87a14');
  createSign(12.6, 0.8, -Math.PI * 0.25, 'Lily Lane', 'লিলি বাগান', '#a85a82');
  createSign(-12.8, -20.5, Math.PI * 0.22, 'Lavender', 'ল্যাভেন্ডার বাগান', '#6a46a8');
  createSign(12.8, -20.5, -Math.PI * 0.22, 'Daisy & Marigold', 'ডেইজি ও গাঁদা', '#c86a18');
  createSign(4.5, -8.0, -Math.PI * 0.16, 'Lotus Pond', 'পদ্ম পুকুর', '#357898');

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () {
      for (var d = 0; d < signDrawers.length; d++) signDrawers[d]();
    });
  }

  /* ----------------------------------------------------------------------
     Optimized Lush 3D Flower Species Geometries (Crisp + 60fps at 3,600+)
     ---------------------------------------------------------------------- */
  function buildStemBase(height, radius, leafScale) {
    var parts = [];
    var stem = new THREE.CylinderGeometry(radius * 0.72, radius, height, 5);
    stem.translate(0, height * 0.5, 0);
    parts.push(stem);
    if (leafScale > 0) {
      for (var i = 0; i < 2; i++) {
        var leaf = new THREE.ConeGeometry(0.115 * leafScale, 0.44 * leafScale, 4);
        leaf.scale(1.0, 1.0, 0.28);
        leaf.rotateZ(i === 0 ? 0.85 : -0.85);
        leaf.rotateY(i * 2.4 + 0.3);
        leaf.translate(i === 0 ? -0.1 * leafScale : 0.1 * leafScale, height * 0.35 + i * 0.05, 0);
        parts.push(leaf);
      }
    }
    return mergeGeoms(parts);
  }

  function makeTulipParts() {
    var stem = buildStemBase(0.78, 0.025, 1.2);
    var petals = [];
    for (var i = 0; i < 6; i++) {
      var a = (i / 6) * Math.PI * 2;
      var p = new THREE.SphereGeometry(0.145, 5, 4);
      p.scale(0.72, 1.52, 0.3);
      p.rotateX(i % 2 === 0 ? 0.22 : 0.31);
      p.translate(0, 0.145, 0.09);
      p.rotateY(a);
      p.translate(0, 0.76, 0);
      petals.push(p);
    }
    return { stem: stem, petals: mergeGeoms(petals), center: null };
  }

  function makeRoseParts() {
    var partsS = [];
    var stem = new THREE.CylinderGeometry(0.023, 0.032, 0.85, 5);
    stem.translate(0, 0.425, 0);
    partsS.push(stem);
    var bush = new THREE.DodecahedronGeometry(0.26, 0);
    bush.scale(1.15, 0.74, 1.15);
    bush.translate(0, 0.32, 0);
    partsS.push(bush);
    var petals = [];
    for (var i = 0; i < 3; i++) {
      var p = new THREE.SphereGeometry(0.11, 4, 3);
      p.scale(0.88, 1.08, 0.34);
      p.rotateX(0.32);
      p.translate(0, 0.06, 0.055);
      p.rotateY((i / 3) * Math.PI * 2);
      p.translate(0, 0.86, 0);
      petals.push(p);
    }
    for (var j = 0; j < 6; j++) {
      var po = new THREE.SphereGeometry(0.148, 4, 3);
      po.scale(0.98, 1.04, 0.3);
      po.rotateX(0.72);
      po.translate(0, 0.04, 0.13);
      po.rotateY((j / 6) * Math.PI * 2 + 0.3);
      po.translate(0, 0.84, 0);
      petals.push(po);
    }
    return { stem: mergeGeoms(partsS), petals: mergeGeoms(petals), center: null };
  }

  function makeSunflowerParts() {
    var stem = buildStemBase(1.75, 0.048, 1.9);
    var petals = [];
    for (var i = 0; i < 12; i++) {
      var p = new THREE.SphereGeometry(0.155, 4, 3);
      p.scale(0.45, 1.62, 0.18);
      p.translate(0, 0.34, 0);
      p.rotateZ((i / 12) * Math.PI * 2);
      petals.push(p);
    }
    var pGeo = mergeGeoms(petals);
    pGeo.rotateY(Math.PI / 2);
    pGeo.rotateZ(-0.18);
    pGeo.translate(0.06, 1.78, 0);
    var cGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.09, 10);
    cGeo.rotateZ(Math.PI / 2 - 0.18);
    cGeo.translate(0.075, 1.78, 0);
    return { stem: stem, petals: pGeo, center: cGeo };
  }

  function makeLilyParts() {
    var stem = buildStemBase(0.98, 0.022, 1.3);
    var petals = [];
    for (var i = 0; i < 6; i++) {
      var p = new THREE.ConeGeometry(0.12, 0.46, 4);
      p.scale(1.0, 1.0, 0.25);
      p.rotateX(1.02);
      p.translate(0, 0.06, 0.19);
      p.rotateY((i / 6) * Math.PI * 2);
      p.translate(0, 0.96, 0);
      petals.push(p);
    }
    var cGeo = new THREE.SphereGeometry(0.06, 5, 4);
    cGeo.translate(0, 1.02, 0);
    return { stem: stem, petals: mergeGeoms(petals), center: cGeo };
  }

  function makeLavenderParts() {
    var stem = buildStemBase(0.68, 0.017, 0.72);
    var spikes = [];
    for (var i = 0; i < 5; i++) {
      var b = new THREE.OctahedronGeometry(0.095 - i * 0.011, 0);
      b.scale(1.05, 1.4, 1.05);
      b.translate(0, 0.54 + i * 0.105, 0);
      spikes.push(b);
    }
    return { stem: stem, petals: mergeGeoms(spikes), center: null };
  }

  function makeDaisyParts() {
    var stem = buildStemBase(0.56, 0.018, 0.78);
    var petals = [];
    for (var i = 0; i < 9; i++) {
      var p = new THREE.SphereGeometry(0.088, 4, 3);
      p.scale(0.5, 1.52, 0.18);
      p.rotateX(Math.PI / 2 - 0.1);
      p.translate(0, 0, 0.15);
      p.rotateY((i / 9) * Math.PI * 2);
      p.translate(0, 0.57, 0);
      petals.push(p);
    }
    var cGeo = new THREE.SphereGeometry(0.085, 6, 4);
    cGeo.scale(1.0, 0.55, 1.0);
    cGeo.translate(0, 0.58, 0);
    return { stem: stem, petals: mergeGeoms(petals), center: cGeo };
  }

  function makeMarigoldParts() {
    var stem = buildStemBase(0.58, 0.022, 0.95);
    var petals = [];
    for (var i = 0; i < 3; i++) {
      var d = new THREE.DodecahedronGeometry(0.165 - i * 0.02, 0);
      d.scale(1.2, 0.68, 1.2);
      d.translate(rr(-0.02, 0.02), 0.56 + i * 0.052, rr(-0.02, 0.02));
      petals.push(d);
    }
    return { stem: stem, petals: mergeGeoms(petals), center: null };
  }

  /* ----------------------------------------------------------------------
     Flower Beds & MASSIVE Dense Population (~3,600+ 3D Flowers!)
     ---------------------------------------------------------------------- */
  var soilMat = new THREE.MeshLambertMaterial({ color: 0x3b2619 });
  var stemMat = makeWindMaterial(0x2f6d3b, false);
  var centerDarkMat = makeWindMaterial(0x3a2010, false);
  var centerGoldMat = makeWindMaterial(0xffd24d, false);
  var petalBaseMat = makeWindMaterial(0xffffff, false);

  function createBedBox(xMin, xMax, zMin, zMax) {
    var cx = (xMin + xMax) * 0.5;
    var cz = (zMin + zMax) * 0.5;
    var w = Math.abs(xMax - xMin) + 1.1;
    var d = Math.abs(zMax - zMin) + 1.1;
    var soil = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, d), soilMat);
    soil.position.set(cx, 0.08, cz);
    scene.add(soil);
    var rF = new THREE.Mesh(new THREE.BoxGeometry(w + 0.24, 0.22, 0.16), woodMat);
    rF.position.set(cx, 0.11, cz + d * 0.5);
    var rB = rF.clone(); rB.position.z = cz - d * 0.5;
    var rL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, d + 0.24), woodMat);
    rL.position.set(cx - w * 0.5, 0.11, cz);
    var rR = rL.clone(); rR.position.x = cx + w * 0.5;
    scene.add(rF, rB, rL, rR);
  }

  function addFlowerSpecies(parts, centerMat, placements) {
    var n = placements.length;
    if (!n) return;
    var stemIM = new THREE.InstancedMesh(parts.stem, stemMat, n);
    var petalIM = new THREE.InstancedMesh(parts.petals, petalBaseMat, n);
    var centerIM = parts.center ? new THREE.InstancedMesh(parts.center, centerMat || centerGoldMat, n) : null;
    stemIM.frustumCulled = false;
    petalIM.frustumCulled = false;
    if (centerIM) centerIM.frustumCulled = false;

    var dummy = new THREE.Object3D();
    var tmpColor = new THREE.Color();
    for (var i = 0; i < n; i++) {
      var p = placements[i];
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(0, p.yaw, 0);
      dummy.scale.set(p.s, p.s * (p.sy || 1), p.s);
      dummy.updateMatrix();
      stemIM.setMatrixAt(i, dummy.matrix);
      petalIM.setMatrixAt(i, dummy.matrix);
      if (centerIM) centerIM.setMatrixAt(i, dummy.matrix);
      tmpColor.setHex(p.color);
      petalIM.setColorAt(i, tmpColor);
    }
    stemIM.instanceMatrix.needsUpdate = true;
    petalIM.instanceMatrix.needsUpdate = true;
    if (petalIM.instanceColor) petalIM.instanceColor.needsUpdate = true;
    if (centerIM) centerIM.instanceMatrix.needsUpdate = true;

    scene.add(stemIM);
    scene.add(petalIM);
    if (centerIM) scene.add(centerIM);
  }

  function populateRowBed(list, xMin, xMax, zMin, zMax, rows, cols, palette, yBase, scaleMin, scaleMax, yawMode, rowColors) {
    createBedBox(xMin, xMax, zMin, zMax);
    for (var r = 0; r < rows; r++) {
      var z = rows === 1 ? (zMin + zMax) * 0.5 : lerp(zMin, zMax, r / (rows - 1));
      for (var c = 0; c < cols; c++) {
        var x = cols === 1 ? (xMin + xMax) * 0.5 : lerp(xMin, xMax, c / (cols - 1));
        var colHex = rowColors ? palette[r % palette.length] : palette[Math.floor(rng() * palette.length)];
        var yaw = yawMode === 'right' ? 0 : (yawMode === 'left' ? Math.PI : rng() * Math.PI * 2);
        list.push({
          x: x + rr(-0.11, 0.11),
          y: yBase,
          z: z + rr(-0.11, 0.11),
          yaw: yaw + rr(-0.22, 0.22),
          s: rr(scaleMin, scaleMax),
          sy: rr(0.92, 1.14),
          color: colHex
        });
      }
    }
  }

  var tulipList = [], roseList = [], sunList = [], lilyList = [], lavList = [], daisyList = [], mariList = [];

  /* 1. Front Left: TULIP LANE — 10 lush rows × 32 cols = 320 tulips! */
  populateRowBed(tulipList, -28.5, -5.8, 3.8, 18.2, 10, 32, [0xffb4cf, 0xf25b91, 0xcba6f7, 0xff8f7a, 0xfff0f4, 0xbd6fe0], 0.15, 1.04, 1.28, 'rand', true);

  /* 2. Front Right: ROSE LANE — 10 lush rows × 30 cols = 300 roses! */
  populateRowBed(roseList, 5.8, 28.5, 3.8, 18.2, 10, 30, [0xc92647, 0xf0658f, 0xffcfd8, 0xe84a68, 0xffb199, 0xfff2ee], 0.15, 1.06, 1.32, 'rand', true);

  /* 3. Mid Left: SUNFLOWER LANE — 8 giant rows × 20 cols = 160 sunflowers! */
  populateRowBed(sunList, -33.2, -14.2, -15.0, -0.2, 8, 20, [0xffcf33, 0xffbe1a, 0xffe066], 0.15, 1.02, 1.26, 'right', false);

  /* 4. Mid Right: LILY LANE — 9 star-lily rows × 24 cols = 216 lilies! */
  populateRowBed(lilyList, 14.2, 33.2, -15.0, -0.2, 9, 24, [0xfff8f4, 0xffbad2, 0xf5d6ff, 0xffe1cf, 0xfff4f8, 0xf49abf], 0.15, 1.06, 1.28, 'rand', true);

  /* 5. Rear Left: LAVENDER LANE — 12 dense purple rows × 36 cols = 432 lavender! */
  populateRowBed(lavList, -33.2, -14.2, -32.6, -20.2, 12, 36, [0x8b5cf6, 0x9f74f8, 0xb18cfe, 0x7a4ee0], 0.15, 1.05, 1.36, 'rand', false);

  /* 6. Rear Right: DAISY & MARIGOLD — 10 alternating rows × 28 cols = 280! */
  createBedBox(14.2, 33.2, -32.6, -20.2);
  for (var dr = 0; dr < 10; dr++) {
    var dz = lerp(-32.6, -20.2, dr / 9);
    var isMari = dr % 2 === 1;
    for (var dc = 0; dc < 28; dc++) {
      var dx = lerp(14.2, 33.2, dc / 27);
      (isMari ? mariList : daisyList).push({
        x: dx + rr(-0.1, 0.1), y: 0.15, z: dz + rr(-0.1, 0.1),
        yaw: rng() * Math.PI * 2, s: rr(1.08, 1.36), sy: rr(0.92, 1.14),
        color: isMari ? (rng() > 0.35 ? 0xff9f1a : 0xff7014) : 0xfffaf4
      });
    }
  }

  /* 7. Entrance Avenue Inner Borders (z = 22.6..35.8) */
  populateRowBed(tulipList, -9.8, -4.8, 22.6, 35.8, 14, 7, [0xf49abf, 0xffd0e0, 0xc9a7f5, 0xf25b91], 0.15, 1.04, 1.28, 'rand', false);
  populateRowBed(roseList, 4.8, 9.8, 22.6, 35.8, 14, 7, [0xe8486d, 0xffb3c8, 0xfff0f2, 0xc92647], 0.15, 1.06, 1.28, 'rand', false);

  /* 8. NEW Entrance Outer Showcase Beds (framing approach left & right!) */
  populateRowBed(sunList, -20.5, -12.5, 22.8, 34.8, 8, 10, [0xffcf33, 0xffbe1a, 0xffe066], 0.15, 1.0, 1.24, 'right', false);
  createBedBox(12.5, 20.5, 22.8, 34.8);
  for (var er = 0; er < 10; er++) {
    var ez = lerp(22.8, 34.8, er / 9);
    var eMari = er % 2 === 1;
    for (var ec = 0; ec < 16; ec++) {
      var ex = lerp(12.5, 20.5, ec / 15);
      (eMari ? mariList : daisyList).push({
        x: ex + rr(-0.1, 0.1), y: 0.15, z: ez + rr(-0.1, 0.1),
        yaw: rng() * Math.PI * 2, s: rr(1.06, 1.32), sy: rr(0.92, 1.12),
        color: eMari ? (rng() > 0.4 ? 0xff9f1a : 0xff7014) : 0xfffaf4
      });
    }
  }

  /* 9. NEW Pond Ring Flower Garland (outside stone plaza behind the benches!) */
  for (var pr = 0; pr < 160; pr++) {
    var pAng = (pr / 160) * Math.PI * 2;
    var px = Math.cos(pAng) * rr(12.6, 13.3);
    var pz = pondCenterZ + Math.sin(pAng) * rr(12.6, 13.3);
    if (Math.abs(px) < 4.2) continue; /* leave front/rear walkways open */
    var pPick = pr % 3;
    var pTarget = pPick === 0 ? tulipList : (pPick === 1 ? lilyList : daisyList);
    var pCol = pPick === 0 ? (pr % 2 === 0 ? 0xffa8ca : 0xcba6f7) : (pPick === 1 ? 0xfff4f8 : 0xfffaf4);
    pTarget.push({ x: px, y: 0, z: pz, yaw: rng() * Math.PI * 2, s: rr(0.96, 1.24), sy: 1, color: pCol });
  }

  /* 10. Rear Gazebo Framing Beds (bigger & denser!) */
  populateRowBed(sunList, -29.5, -9.5, -48.0, -37.2, 7, 18, [0xffd038, 0xffbf1f, 0xffe066], 0.15, 1.0, 1.24, 'right', false);
  populateRowBed(lavList, 9.5, 29.5, -48.0, -37.2, 10, 28, [0x9060f4, 0xb896ff, 0x7a4ee0], 0.15, 1.05, 1.34, 'rand', false);

  /* 11. NEW Blooming Rose & Tulip Arc behind the Gazebo */
  for (var ga2 = 0; ga2 < 140; ga2++) {
    var arcAng = lerp(-Math.PI + 0.18, -0.18, ga2 / 139);
    var arcRad = ga2 % 2 === 0 ? rr(6.2, 7.2) : rr(7.6, 8.8);
    var ax = Math.cos(arcAng) * arcRad;
    var az = -39.5 + Math.sin(arcAng) * arcRad;
    var isR = ga2 % 2 === 0;
    (isR ? roseList : tulipList).push({
      x: ax, y: 0, z: az, yaw: rng() * Math.PI * 2, s: rr(1.06, 1.32), sy: rr(0.95, 1.15),
      color: isR ? (ga2 % 4 === 0 ? 0xe8486d : 0xffb3c8) : (ga2 % 4 === 1 ? 0xcba6f7 : 0xffa4ca)
    });
  }

  /* 12. Lush Outer Meadow Wildflower Carpet (~560 blooms around trees & perimeter!) */
  for (var wf = 0; wf < 560; wf++) {
    var wx = rr(-50.5, 50.5);
    var wz = rr(-50.5, 50.5);
    if (Math.abs(wx) < 4.4 && wz > -46 && wz < 42) continue;
    if (Math.hypot(wx, wz - pondCenterZ) < 13.4) continue;
    if (Math.abs(wx) < 34.2 && wz > -33.5 && wz < 19.2) continue;
    if (wz > 22 && wz < 35.8 && Math.abs(wx) < 21.4) continue;
    if (wz < -36.5 && wz > -48.8 && Math.abs(wx) < 30.5) continue;
    var bucket = wf % 6;
    var wList = bucket === 0 ? tulipList : (bucket === 1 ? daisyList : (bucket === 2 ? mariList : (bucket === 3 ? roseList : (bucket === 4 ? lilyList : lavList))));
    var wCol = bucket === 0 ? (wf % 12 === 0 ? 0xcba6f7 : 0xf7a4c4)
      : (bucket === 1 ? 0xfffaf4
      : (bucket === 2 ? (wf % 12 === 2 ? 0xff7014 : 0xffaa2b)
      : (bucket === 3 ? (wf % 12 === 3 ? 0xc92647 : 0xf0658f)
      : (bucket === 4 ? 0xffeef4 : 0x9f74f8))));
    wList.push({ x: wx, y: 0, z: wz, yaw: rng() * Math.PI * 2, s: rr(0.95, 1.32), sy: rr(0.92, 1.12), color: wCol });
  }

  /* 13. Build all 7 Instanced flower meshes (GPU wind-animated!) */
  addFlowerSpecies(makeTulipParts(), null, tulipList);
  addFlowerSpecies(makeRoseParts(), null, roseList);
  addFlowerSpecies(makeSunflowerParts(), centerDarkMat, sunList);
  addFlowerSpecies(makeLilyParts(), centerGoldMat, lilyList);
  addFlowerSpecies(makeLavenderParts(), null, lavList);
  addFlowerSpecies(makeDaisyParts(), centerGoldMat, daisyList);
  addFlowerSpecies(makeMarigoldParts(), null, mariList);

  /* Floating Lily Pads (52) & Lotus Flowers (40) on Central Pond */
  var padMat = new THREE.MeshLambertMaterial({ color: 0x2e7d47, side: THREE.DoubleSide });
  var lotusColors = [0xffb4ce, 0xffeef4, 0xf27da8, 0xffd1e2];
  var lotusObjs = [];
  var lotusPetalsBase = [];
  for (var lp = 0; lp < 8; lp++) {
    var pt = new THREE.ConeGeometry(0.12, 0.36, 4);
    pt.scale(0.95, 1, 0.26);
    pt.rotateX(0.95);
    pt.translate(0, 0.08, 0.14);
    pt.rotateY((lp / 8) * Math.PI * 2);
    lotusPetalsBase.push(pt);
  }
  for (var li2 = 0; li2 < 4; li2++) {
    var ptI = new THREE.ConeGeometry(0.09, 0.26, 4);
    ptI.scale(0.9, 1, 0.26);
    ptI.rotateX(0.48);
    ptI.translate(0, 0.11, 0.08);
    ptI.rotateY((li2 / 4) * Math.PI * 2 + 0.35);
    lotusPetalsBase.push(ptI);
  }
  var lotusGeo = mergeGeoms(lotusPetalsBase);
  var lotusGoldMat = new THREE.MeshLambertMaterial({ color: 0xffd24d });
  var padGeo = new THREE.CircleGeometry(0.5, 14, 0.35, Math.PI * 1.85);
  padGeo.rotateX(-Math.PI / 2);

  for (var ln = 0; ln < 52; ln++) {
    var lAng = rng() * Math.PI * 2;
    var lRad = 1.2 + rng() * 6.8;
    var lx = Math.cos(lAng) * lRad;
    var lz = pondCenterZ + Math.sin(lAng) * lRad;
    var pad = new THREE.Mesh(padGeo, padMat);
    var ps = rr(0.75, 1.35);
    pad.scale.set(ps, 1, ps);
    pad.rotation.y = rng() * Math.PI * 2;
    pad.position.set(lx, 0.105, lz);
    scene.add(pad);
    if (ln < 40) {
      var lot = new THREE.Group();
      lot.position.set(lx + rr(-0.1, 0.1), 0.115, lz + rr(-0.1, 0.1));
      var fl = new THREE.Mesh(lotusGeo, new THREE.MeshLambertMaterial({ color: lotusColors[ln % lotusColors.length], side: THREE.DoubleSide }));
      var st = new THREE.Mesh(new THREE.SphereGeometry(0.065, 6, 5), lotusGoldMat);
      st.position.y = 0.1;
      lot.add(fl, st);
      lot.scale.setScalar(rr(0.92, 1.3));
      scene.add(lot);
      lotusObjs.push({ g: lot, phase: rng() * Math.PI * 2 });
    }
  }

  /* Lush Grass Blade Tufts across open lawns (GPU wind-animated!) */
  var gParts = [];
  for (var gb = 0; gb < 3; gb++) {
    var bl = new THREE.ConeGeometry(0.036, rr(0.3, 0.48), 4);
    bl.translate((gb - 1) * 0.06, 0.19, (gb % 2 === 0 ? 0.04 : -0.04));
    bl.rotateZ((gb - 1) * 0.25);
    gParts.push(bl);
  }
  var grassTuftGeo = mergeGeoms(gParts);
  var grassTuftMat = makeWindMaterial(0x478042, false);
  var grassPositions = [];
  for (var gt = 0; gt < 720; gt++) {
    var tx = rr(-51, 51);
    var tz = rr(-51, 51);
    if (Math.abs(tx) < 4.5 && tz > -44 && tz < 42) continue;
    if (Math.hypot(tx, tz - pondCenterZ) < 13.6) continue;
    if (tz > 1.5 && tz < 20.5 && Math.abs(tx) > 5.0 && Math.abs(tx) < 29.5) continue;
    if (tz > -15.8 && tz < 1.5 && Math.abs(tx) > 13.2 && Math.abs(tx) < 34.4) continue;
    if (tz > -34 && tz < -19.2 && Math.abs(tx) > 13.2 && Math.abs(tx) < 34.4) continue;
    if (tz > 22 && tz < 36.2 && Math.abs(tx) < 21.6) continue;
    if (tz < -36 && tz > -49.2 && Math.abs(tx) < 30.8) continue;
    grassPositions.push({ x: tx, z: tz, s: rr(0.85, 1.5), yaw: rng() * Math.PI * 2 });
  }
  var grassIM = new THREE.InstancedMesh(grassTuftGeo, grassTuftMat, grassPositions.length);
  var gdummy = new THREE.Object3D();
  for (var gi = 0; gi < grassPositions.length; gi++) {
    gdummy.position.set(grassPositions[gi].x, 0, grassPositions[gi].z);
    gdummy.rotation.set(0, grassPositions[gi].yaw, 0);
    gdummy.scale.setScalar(grassPositions[gi].s);
    gdummy.updateMatrix();
    grassIM.setMatrixAt(gi, gdummy.matrix);
  }
  grassIM.frustumCulled = false;
  scene.add(grassIM);

  /* ----------------------------------------------------------------------
     Trees (~68 lush garden trees: Sakura Blossom, Shade Canopy, Cypress)
     ---------------------------------------------------------------------- */
  var trunkMat = new THREE.MeshLambertMaterial({ color: 0x563928 });
  var canopyGreenMats = [
    new THREE.MeshLambertMaterial({ color: 0x2e6839 }),
    new THREE.MeshLambertMaterial({ color: 0x3b7c42 }),
    new THREE.MeshLambertMaterial({ color: 0x245531 })
  ];
  var sakuraMats = [
    new THREE.MeshLambertMaterial({ color: 0xffc0d6 }),
    new THREE.MeshLambertMaterial({ color: 0xf799be }),
    new THREE.MeshLambertMaterial({ color: 0xffe0ec })
  ];

  function addTree(x, z, type, scale) {
    var t = new THREE.Group();
    t.position.set(x, 0, z);
    t.scale.setScalar(scale);
    if (type === 'cypress') {
      var trC = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 1.6, 7), trunkMat);
      trC.position.y = 0.8;
      var fol1 = new THREE.Mesh(new THREE.ConeGeometry(1.15, 5.2, 8), canopyGreenMats[2]);
      fol1.position.y = 3.9;
      var fol2 = new THREE.Mesh(new THREE.ConeGeometry(0.85, 3.6, 8), canopyGreenMats[0]);
      fol2.position.y = 5.4;
      t.add(trC, fol1, fol2);
    } else if (type === 'sakura') {
      var trS = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.42, 3.6, 8), trunkMat);
      trS.position.y = 1.8;
      trS.rotation.z = rr(-0.08, 0.08);
      t.add(trS);
      [[0, 4.4, 0, 2.0], [-1.5, 3.9, 0.6, 1.45], [1.45, 4.1, -0.5, 1.55], [0.2, 4.1, 1.45, 1.35], [-0.4, 4.2, -1.4, 1.4], [0.6, 5.2, 0.2, 1.2]].forEach(function (o, pk) {
        var pm = new THREE.Mesh(new THREE.DodecahedronGeometry(o[3], 1), sakuraMats[(pk + Math.floor(rng() * 3)) % sakuraMats.length]);
        pm.scale.set(1.1, 0.72, 1.1);
        pm.position.set(o[0], o[1], o[2]);
        t.add(pm);
      });
    } else {
      var trG = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.48, 3.8, 8), trunkMat);
      trG.position.y = 1.9;
      t.add(trG);
      [[0, 4.8, 0, 2.35], [-1.5, 4.2, 0.8, 1.6], [1.55, 4.3, -0.6, 1.7], [0.4, 4.2, 1.5, 1.55], [-0.5, 4.5, -1.35, 1.6], [0, 5.9, 0.1, 1.4]].forEach(function (go, gk) {
        var gm = new THREE.Mesh(new THREE.DodecahedronGeometry(go[3], 1), canopyGreenMats[gk % canopyGreenMats.length]);
        gm.scale.set(1.05, 0.82, 1.05);
        gm.position.set(go[0], go[1], go[2]);
        t.add(gm);
      });
    }
    scene.add(t);
  }

  [30, 38].forEach(function (z) {
    addTree(-11.2, z, 'cypress', rr(0.95, 1.25));
    addTree(11.2, z, 'cypress', rr(0.95, 1.25));
  });
  [
    [-23.2, 23.0], [23.2, 23.0],
    [-39.0, 12.0], [39.0, 12.0],
    [-39.0, -8.0], [39.0, -8.0],
    [-39.0, -28.0], [39.0, -28.0],
    [-12.5, -35.8], [12.5, -35.8],
    [-33.5, -43.5], [33.5, -43.5],
    [-24.0, 33.0], [24.0, 33.0]
  ].forEach(function (pt, idx) {
    addTree(pt[0], pt[1], idx % 2 === 0 ? 'sakura' : 'shade', rr(1.05, 1.42));
  });
  for (var ot = 0; ot < 52; ot++) {
    var oa = (ot / 52) * Math.PI * 2 + rr(-0.04, 0.04);
    var od = 46 + rr(0, 16);
    var ox = Math.cos(oa) * od;
    var oz = Math.sin(oa) * od - 3;
    if (Math.abs(ox) < 7 && oz > 25) continue;
    addTree(ox, oz, ot % 3 === 0 ? 'sakura' : (ot % 3 === 1 ? 'shade' : 'cypress'), rr(1.0, 1.65));
  }

  /* ----------------------------------------------------------------------
     36 Animated 3D Butterflies & 20 Soaring Birds
     ---------------------------------------------------------------------- */
  var bPalettes = [
    ['#ff9ac2', '#642442', '#fff0f6'],
    ['#5fc4ff', '#1c3a6e', '#e2f5ff'],
    ['#ff942e', '#2a1812', '#fff5d4'],
    ['#c59eff', '#442670', '#f5ecff'],
    ['#ffe05c', '#5e4214', '#fffce0']
  ];
  var bWingMats = bPalettes.map(function (p) {
    return new THREE.MeshBasicMaterial({ map: makeButterflyWingTexture(p[0], p[1], p[2]), transparent: true, alphaTest: 0.35, side: THREE.DoubleSide });
  });
  var bBodyMat = new THREE.MeshBasicMaterial({ color: 0x2a1c28 });
  var bWingGeo = new THREE.PlaneGeometry(0.34, 0.3);
  bWingGeo.translate(0.17, 0, 0);
  var bBodyGeo = new THREE.CylinderGeometry(0.016, 0.012, 0.22, 5);
  bBodyGeo.rotateX(Math.PI / 2);

  var butterflies = [];
  for (var bfi = 0; bfi < 36; bfi++) {
    var bf = new THREE.Group();
    var wMat = bWingMats[bfi % bWingMats.length];
    var wR = new THREE.Mesh(bWingGeo, wMat);
    wR.rotation.x = -Math.PI / 2;
    var wL = new THREE.Mesh(bWingGeo, wMat);
    wL.rotation.x = -Math.PI / 2;
    wL.scale.x = -1;
    bf.add(new THREE.Mesh(bBodyGeo, bBodyMat), wR, wL);
    bf.scale.setScalar(rr(0.9, 1.42));
    var cx0 = rr(-31, 31), cz0 = rr(-38, 28);
    scene.add(bf);
    butterflies.push({
      g: bf, wL: wL, wR: wR,
      cx: cx0, cz: cz0, rx: rr(3.0, 7.8), rz: rr(3.0, 7.8),
      baseY: rr(1.05, 2.85), speed: rr(0.38, 0.85), flapFreq: rr(13, 21),
      phase: rng() * Math.PI * 2, prevX: cx0, prevZ: cz0
    });
  }

  var birdMat = new THREE.MeshBasicMaterial({ color: 0xf4ece8, side: THREE.DoubleSide });
  var birdWingGeo = new THREE.BufferGeometry();
  birdWingGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0.28, 0.95, 0.06, -0.08, 0, 0, -0.26]), 3));
  birdWingGeo.computeVertexNormals();
  var birdBodyGeo = new THREE.ConeGeometry(0.11, 0.72, 5);
  birdBodyGeo.rotateX(Math.PI / 2);

  var birds = [];
  for (var br = 0; br < 20; br++) {
    var bg = new THREE.Group();
    var brR = new THREE.Mesh(birdWingGeo, birdMat);
    var brL = new THREE.Mesh(birdWingGeo, birdMat);
    brL.scale.x = -1;
    bg.add(new THREE.Mesh(birdBodyGeo, birdMat), brR, brL);
    bg.scale.setScalar(rr(0.95, 1.52));
    scene.add(bg);
    birds.push({
      g: bg, wL: brL, wR: brR,
      cx: rr(-14, 14), cz: rr(-22, 8), radius: rr(20, 48), height: rr(17, 34),
      speed: rr(0.11, 0.22) * (br % 2 === 0 ? 1 : -1), flapFreq: rr(5.5, 8.2), phase: rng() * Math.PI * 2
    });
  }

  /* ----------------------------------------------------------------------
     Fireflies / Falling Blossom Petals / 3D Rain
     ---------------------------------------------------------------------- */
  var ffCount = 150;
  var ffPos = new Float32Array(ffCount * 3);
  var ffBase = [];
  for (var fi = 0; fi < ffCount; fi++) {
    var ffx = rr(-38, 38), ffy = rr(0.6, 4.4), ffz = rr(-42, 32);
    ffPos[fi * 3] = ffx; ffPos[fi * 3 + 1] = ffy; ffPos[fi * 3 + 2] = ffz;
    ffBase.push({ x: ffx, y: ffy, z: ffz, ph: rng() * Math.PI * 2, sp: rr(0.5, 1.4) });
  }
  var ffGeo = new THREE.BufferGeometry();
  ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
  var ffMat = new THREE.PointsMaterial({ color: 0xffe89e, size: 0.28, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending });
  scene.add(new THREE.Points(ffGeo, ffMat));

  var ptCount = 110;
  var ptPos = new Float32Array(ptCount * 3);
  var ptSpeeds = new Float32Array(ptCount);
  for (var pti = 0; pti < ptCount; pti++) {
    ptPos[pti * 3] = rr(-36, 36);
    ptPos[pti * 3 + 1] = rr(0.5, 11);
    ptPos[pti * 3 + 2] = rr(-42, 30);
    ptSpeeds[pti] = rr(0.4, 1.1);
  }
  var ptGeo = new THREE.BufferGeometry();
  ptGeo.setAttribute('position', new THREE.BufferAttribute(ptPos, 3));
  scene.add(new THREE.Points(ptGeo, new THREE.PointsMaterial({ color: 0xffbfd4, size: 0.23, transparent: true, opacity: 0.84, depthWrite: false })));

  var rnCount = 260;
  var rnPos = new Float32Array(rnCount * 6);
  var rnSeeds = [];
  for (var rni = 0; rni < rnCount; rni++) {
    rnSeeds.push({ x: rr(-24, 24), y: rr(0, 18), z: rr(-24, 24), sp: rr(14, 21) });
  }
  var rnGeo = new THREE.BufferGeometry();
  rnGeo.setAttribute('position', new THREE.BufferAttribute(rnPos, 3));
  var rainLines = new THREE.LineSegments(rnGeo, new THREE.LineBasicMaterial({ color: 0xbfe0ff, transparent: true, opacity: 0.36 }));
  rainLines.visible = false;
  scene.add(rainLines);

  /* ----------------------------------------------------------------------
     Mood Lighting Sync (midnight | rain | golden)
     ---------------------------------------------------------------------- */
  var MOODS = {
    midnight: {
      top: 0x0b0920, mid: 0x1e133b, horizon: 0x4c2b52,
      fog: 0x1e1432, fogD: 0.011,
      orbColor: 0xfff0dc, orbPos: [26, 36, -108], sunPow: 190,
      hemiSky: 0x9ab0f2, hemiGnd: 0x243429, hemiI: 0.9,
      dirColor: 0xffdfcc, dirI: 0.86, dirPos: [26, 40, 26],
      fillColor: 0xf49abf, fillI: 0.44,
      water: 0x21577a, grassTint: 0xbfd4c8,
      lantern: 1.15, ffOpacity: 0.9, ffColor: 0xffe89e,
      stars: 0.9, bird: 0xf4ece8, rain: false, wind: 0.042
    },
    rain: {
      top: 0x121f36, mid: 0x253b5a, horizon: 0x4a6380,
      fog: 0x304560, fogD: 0.0155,
      orbColor: 0xd0e2f7, orbPos: [-28, 38, -108], sunPow: 45,
      hemiSky: 0xa6c4e2, hemiGnd: 0x263834, hemiI: 1.05,
      dirColor: 0xc2d8f0, dirI: 0.72, dirPos: [-20, 36, 18],
      fillColor: 0x8bb8e8, fillI: 0.36,
      water: 0x2a546d, grassTint: 0xa8c2be,
      lantern: 1.45, ffOpacity: 0.35, ffColor: 0xaad8ff,
      stars: 0.25, bird: 0xdbe6f2, rain: true, wind: 0.072
    },
    golden: {
      top: 0x3b63a3, mid: 0xd88c7b, horizon: 0xffd08e,
      fog: 0xdfaa8a, fogD: 0.0084,
      orbColor: 0xffebb8, orbPos: [-32, 18, -108], sunPow: 85,
      hemiSky: 0xffe2be, hemiGnd: 0x56643a, hemiI: 1.16,
      dirColor: 0xffd292, dirI: 1.4, dirPos: [-36, 24, -40],
      fillColor: 0xffb388, fillI: 0.45,
      water: 0x3c7e92, grassTint: 0xfff0d4,
      lantern: 0.22, ffOpacity: 0.62, ffColor: 0xfff0b2,
      stars: 0.0, bird: 0x3a2824, rain: false, wind: 0.046
    }
  };

  var currentMoodKey = 'midnight';
  function applyMood(moodKey, instant) {
    var m = MOODS[moodKey] || MOODS.midnight;
    currentMoodKey = moodKey in MOODS ? moodKey : 'midnight';
    if (instant) {
      skyUniforms.uTopColor.value.setHex(m.top);
      skyUniforms.uMidColor.value.setHex(m.mid);
      skyUniforms.uHorizonColor.value.setHex(m.horizon);
      skyUniforms.uSunColor.value.setHex(m.orbColor);
      skyUniforms.uSunPower.value = m.sunPow;
      skyOrb.position.set(m.orbPos[0], m.orbPos[1], m.orbPos[2]);
      skyUniforms.uSunDir.value.copy(skyOrb.position).normalize();
      orbMat.color.setHex(m.orbColor);
      scene.fog.color.setHex(m.fog);
      scene.fog.density = m.fogD;
      hemiLight.color.setHex(m.hemiSky);
      hemiLight.groundColor.setHex(m.hemiGnd);
      hemiLight.intensity = m.hemiI;
      dirLight.color.setHex(m.dirColor);
      dirLight.intensity = m.dirI;
      dirLight.position.set(m.dirPos[0], m.dirPos[1], m.dirPos[2]);
      fillLight.color.setHex(m.fillColor);
      fillLight.intensity = m.fillI;
      waterMat.color.setHex(m.water);
      groundMat.color.setHex(m.grassTint);
      lanternLights.forEach(function (pl) { pl.intensity = m.lantern; });
      gazPointLight.intensity = m.lantern * 1.1;
      ffMat.opacity = m.ffOpacity;
      ffMat.color.setHex(m.ffColor);
      starMat.opacity = m.stars;
      stars.visible = m.stars > 0.01;
      birdMat.color.setHex(m.bird);
      rainLines.visible = m.rain;
      windAmpUniform.value = m.wind;
    }
  }
  applyMood(document.body.getAttribute('data-v2-mood') || 'midnight', true);

  new MutationObserver(function () {
    applyMood(document.body.getAttribute('data-v2-mood') || 'midnight', false);
  }).observe(document.body, { attributes: true, attributeFilter: ['data-v2-mood'] });

  /* ----------------------------------------------------------------------
     Build Interactive UI Overlay (New Glass Arrow D-Pad + Quick Spots)
     ---------------------------------------------------------------------- */
  var SPOTS = [
    { label: 'ফটক', x: 0, z: 29.5, lx: 0, lz: -18 },
    { label: 'টিউলিপ', x: -5.0, z: 12.0, lx: -17, lz: 10.8 },
    { label: 'গোলাপ', x: 5.0, z: 12.0, lx: 17, lz: 10.8 },
    { label: 'সূর্যমুখী', x: -11.2, z: -5.5, lx: -24, lz: -7.5 },
    { label: 'লিলি', x: 11.2, z: -5.5, lx: 24, lz: -7.5 },
    { label: 'ল্যাভেন্ডার', x: -11.5, z: -26.5, lx: -24, lz: -26.5 },
    { label: 'ডেইজি ও গাঁদা', x: 11.5, z: -26.5, lx: 24, lz: -26.5 },
    { label: 'পদ্ম পুকুর', x: 0, z: -6.2, lx: 0, lz: -18 },
    { label: 'গ্যাজেবো', x: 0, z: -38.8, lx: 0, lz: -14 }
  ];

  var ui = document.createElement('div');
  ui.className = 'g3d-ui';
  ui.innerHTML =
    '<div class="g3d-enter-wrap">' +
      '<button type="button" class="g3d-enter-btn" id="g3d-btn-explore">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
          '<circle cx="12" cy="12" r="9"/><polygon points="10 14 14 10 16 16 10 14" fill="currentColor" stroke="none"/>' +
        '</svg>' +
        '<span>হাঁটো · Explore 3D Garden</span>' +
      '</button>' +
    '</div>' +
    '<div class="g3d-hud" aria-label="3D garden walking controls">' +
      '<div class="g3d-topbar">' +
        '<button type="button" class="g3d-pill-btn" id="g3d-btn-exit">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12"/></svg>' +
          '<span>ফিরে যাও</span>' +
        '</button>' +
        '<button type="button" class="g3d-pill-btn g3d-pill-btn--next" id="g3d-btn-next">' +
          '<span>ফুলের তোড়া</span>' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14m-6-6l6 6-6 6"/></svg>' +
        '</button>' +
      '</div>' +
      '<div class="g3d-spots" id="g3d-spots" role="group" aria-label="Jump to flower rows"></div>' +
      '<div class="g3d-dpad" id="g3d-dpad" role="group" aria-label="Walk direction pad">' +
        '<span class="g3d-dpad-ring" aria-hidden="true"></span>' +
        '<span class="g3d-dpad-arrow g3d-dpad-arrow--up" data-dir="up" aria-hidden="true">' +
          '<svg viewBox="0 0 24 24"><path d="M12 6l-7 8h14z" fill="currentColor"/></svg>' +
        '</span>' +
        '<span class="g3d-dpad-arrow g3d-dpad-arrow--down" data-dir="down" aria-hidden="true">' +
          '<svg viewBox="0 0 24 24"><path d="M12 18l-7-8h14z" fill="currentColor"/></svg>' +
        '</span>' +
        '<span class="g3d-dpad-arrow g3d-dpad-arrow--left" data-dir="left" aria-hidden="true">' +
          '<svg viewBox="0 0 24 24"><path d="M6 12l8-7v14z" fill="currentColor"/></svg>' +
        '</span>' +
        '<span class="g3d-dpad-arrow g3d-dpad-arrow--right" data-dir="right" aria-hidden="true">' +
          '<svg viewBox="0 0 24 24"><path d="M18 12l-8-7v14z" fill="currentColor"/></svg>' +
        '</span>' +
        '<span class="g3d-dpad-core" id="g3d-dpad-core" aria-hidden="true"></span>' +
        '<span class="g3d-joy-hint">হাঁটো</span>' +
      '</div>' +
      '<div class="g3d-side-actions">' +
        '<button type="button" class="g3d-auto-btn" id="g3d-btn-auto" aria-pressed="false">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4" fill="currentColor"/></svg>' +
          '<span>Auto Walk</span>' +
        '</button>' +
        '<span class="g3d-kb-hint">WASD / Arrows · Drag to look</span>' +
      '</div>' +
    '</div>';
  sceneEl.appendChild(ui);

  var spotsEl = ui.querySelector('#g3d-spots');
  var spotBtns = [];
  SPOTS.forEach(function (sp, idx) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'g3d-spot-chip' + (idx === 0 ? ' is-active' : '');
    b.textContent = sp.label;
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      startGlide(sp.x, sp.z, sp.lx, sp.lz);
      spotBtns.forEach(function (el, k) { el.classList.toggle('is-active', k === idx); });
    });
    spotsEl.appendChild(b);
    spotBtns.push(b);
  });

  /* ----------------------------------------------------------------------
     Bulletproof Swipe Isolation Helpers (Blocks Back/Next accidental jumps!)
     ---------------------------------------------------------------------- */
  function blockAllTouchAndPointer(el, preventDefaultTouch) {
    var touchOpts = preventDefaultTouch ? { passive: false } : { passive: true };
    ['touchstart', 'touchmove', 'touchend', 'touchcancel'].forEach(function (evName) {
      el.addEventListener(evName, function (e) {
        if (preventDefaultTouch) e.preventDefault();
        e.stopPropagation();
      }, touchOpts);
    });
    ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'].forEach(function (evName) {
      el.addEventListener(evName, function (e) {
        e.stopPropagation();
      });
    });
  }

  /* Stop ALL bubble touch/pointer events on Scene 02 while walking (clicks on buttons still work!) */
  ['touchstart', 'touchmove', 'touchend', 'touchcancel', 'pointerdown', 'pointermove', 'pointerup', 'pointercancel'].forEach(function (evName) {
    sceneEl.addEventListener(evName, function (e) {
      if (isExploring) e.stopPropagation();
    }, { passive: true });
  });

  /* Also stop horizontal chip scroll from ever triggering a page swipe */
  blockAllTouchAndPointer(spotsEl, false);

  /* ----------------------------------------------------------------------
     Player Camera, Movement, Glide, Auto-Walk & New Glass Arrow D-Pad
     ---------------------------------------------------------------------- */
  var player = { x: 0, y: 2.35, z: 32.4, yaw: 0, pitch: -0.06, bobPhase: 0 };
  var isExploring = false;
  var autoWalk = false;
  var autoT = 0;
  var glide = null;

  var btnExplore = ui.querySelector('#g3d-btn-explore');
  var btnExit = ui.querySelector('#g3d-btn-exit');
  var btnNext = ui.querySelector('#g3d-btn-next');
  var btnAuto = ui.querySelector('#g3d-btn-auto');

  var dpadEl = ui.querySelector('#g3d-dpad');
  var dpadCore = ui.querySelector('#g3d-dpad-core');
  var arrowUp = dpadEl.querySelector('[data-dir="up"]');
  var arrowDown = dpadEl.querySelector('[data-dir="down"]');
  var arrowLeft = dpadEl.querySelector('[data-dir="left"]');
  var arrowRight = dpadEl.querySelector('[data-dir="right"]');

  var dpadPointerId = null;
  var joyX = 0, joyY = 0;
  var keys = {};

  function resetInputs() {
    dpadPointerId = null;
    joyX = 0;
    joyY = 0;
    keys = {};
    dpadEl.classList.remove('is-active');
    dpadCore.style.transform = 'translate3d(0,0,0)';
    arrowUp.classList.remove('is-lit');
    arrowDown.classList.remove('is-lit');
    arrowLeft.classList.remove('is-lit');
    arrowRight.classList.remove('is-lit');
  }

  function setExploring(on) {
    isExploring = !!on;
    sceneEl.classList.toggle('g3d-exploring', isExploring);
    document.body.classList.toggle('g3d-is-exploring', isExploring);
    if (!isExploring) {
      setAutoWalk(false);
      resetInputs();
      glide = { sx: player.x, sz: player.z, sy: player.y, syaw: player.yaw, spitch: player.pitch, tx: 0, tz: 32.4, ty: 2.35, tyaw: 0, tpitch: -0.06, t: 0, dur: 0.75 };
    } else if (player.y > 1.85) {
      glide = { sx: player.x, sz: player.z, sy: player.y, syaw: player.yaw, spitch: player.pitch, tx: player.x, tz: Math.min(player.z, 30.2), ty: 1.68, tyaw: 0, tpitch: -0.02, t: 0, dur: 0.55 };
    }
  }

  function setAutoWalk(on) {
    autoWalk = !!on;
    btnAuto.classList.toggle('is-active', autoWalk);
    btnAuto.setAttribute('aria-pressed', autoWalk ? 'true' : 'false');
    if (autoWalk) glide = null;
  }

  function startGlide(tx, tz, lx, lz) {
    setAutoWalk(false);
    var targetYaw = Math.atan2(-(lx - tx), -(lz - tz));
    var dyaw = targetYaw - player.yaw;
    while (dyaw > Math.PI) dyaw -= Math.PI * 2;
    while (dyaw < -Math.PI) dyaw += Math.PI * 2;
    glide = {
      sx: player.x, sz: player.z, sy: player.y, syaw: player.yaw, spitch: player.pitch,
      tx: tx, tz: tz, ty: 1.68, tyaw: player.yaw + dyaw, tpitch: -0.05,
      t: 0, dur: 0.9
    };
  }

  btnExplore.addEventListener('click', function (e) { e.stopPropagation(); setExploring(true); });
  btnExit.addEventListener('click', function (e) { e.stopPropagation(); setExploring(false); });
  btnAuto.addEventListener('click', function (e) { e.stopPropagation(); setAutoWalk(!autoWalk); });
  btnNext.addEventListener('click', function (e) {
    e.stopPropagation();
    setExploring(false);
    var realNext = sceneEl.querySelector('.garden-btn-next');
    if (realNext) realNext.click();
  });

  /* Canvas Multi-Touch Look (always isolated from page swipe!) */
  var lookPointerId = null;
  var lastPX = 0, lastPY = 0;

  canvas.addEventListener('touchstart', function (e) { e.stopPropagation(); }, { passive: true });
  canvas.addEventListener('touchmove', function (e) { e.preventDefault(); e.stopPropagation(); }, { passive: false });
  canvas.addEventListener('touchend', function (e) { e.stopPropagation(); }, { passive: true });
  canvas.addEventListener('touchcancel', function (e) { e.stopPropagation(); }, { passive: true });

  canvas.addEventListener('pointerdown', function (e) {
    e.stopPropagation();
    if (lookPointerId !== null) return;
    lookPointerId = e.pointerId;
    lastPX = e.clientX;
    lastPY = e.clientY;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
  });

  canvas.addEventListener('pointermove', function (e) {
    e.stopPropagation();
    if (e.pointerId !== lookPointerId) return;
    var dx = e.clientX - lastPX;
    var dy = e.clientY - lastPY;
    lastPX = e.clientX;
    lastPY = e.clientY;
    if (Math.abs(dx) + Math.abs(dy) > 0.5) {
      glide = null;
      setAutoWalk(false);
    }
    var sens = 0.0046;
    player.yaw += dx * sens;
    player.pitch = clamp(player.pitch + dy * sens, -0.34, 0.62);
  });

  function endLook(e) {
    e.stopPropagation();
    if (e.pointerId !== lookPointerId) return;
    try { canvas.releasePointerCapture(e.pointerId); } catch (err) {}
    lookPointerId = null;
  }
  canvas.addEventListener('pointerup', endLook);
  canvas.addEventListener('pointercancel', endLook);

  canvas.addEventListener('wheel', function (e) {
    if (!sceneEl.classList.contains('is-active')) return;
    camera.fov = clamp(camera.fov + e.deltaY * 0.025, 44, 70);
    camera.updateProjectionMatrix();
  }, { passive: true });

  /* New Glass Arrow D-Pad: Click any arrow OR slide thumb 360° smoothly */
  function updateDpad(clientX, clientY) {
    var rect = dpadEl.getBoundingClientRect();
    var cx = rect.left + rect.width * 0.5;
    var cy = rect.top + rect.height * 0.5;
    var dx = clientX - cx;
    var dy = clientY - cy;
    var maxR = rect.width * 0.42;
    var dist = Math.hypot(dx, dy);

    if (dist < 7) {
      joyX = 0; joyY = 0;
      dpadCore.style.transform = 'translate3d(0,0,0)';
    } else {
      var nx = dx / dist;
      var ny = dy / dist;
      var strength = clamp(dist / maxR, 0.55, 1.0);
      joyX = nx * strength;
      joyY = ny * strength;
      var coreShift = Math.min(dist, 16);
      dpadCore.style.transform = 'translate3d(' + (nx * coreShift).toFixed(1) + 'px,' + (ny * coreShift).toFixed(1) + 'px,0)';
    }

    arrowUp.classList.toggle('is-lit', joyY < -0.28);
    arrowDown.classList.toggle('is-lit', joyY > 0.28);
    arrowLeft.classList.toggle('is-lit', joyX < -0.28);
    arrowRight.classList.toggle('is-lit', joyX > 0.28);
  }

  /* 100% hard-block touch events on D-Pad so swipe handlers NEVER fire */
  ['touchstart', 'touchmove', 'touchend', 'touchcancel'].forEach(function (evName) {
    dpadEl.addEventListener(evName, function (e) {
      e.preventDefault();
      e.stopPropagation();
    }, { passive: false });
  });

  dpadEl.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    e.stopPropagation();
    if (dpadPointerId !== null) return;
    dpadPointerId = e.pointerId;
    dpadEl.classList.add('is-active');
    try { dpadEl.setPointerCapture(e.pointerId); } catch (err) {}
    glide = null;
    setAutoWalk(false);
    updateDpad(e.clientX, e.clientY);
  });

  dpadEl.addEventListener('pointermove', function (e) {
    e.stopPropagation();
    if (e.pointerId !== dpadPointerId) return;
    e.preventDefault();
    updateDpad(e.clientX, e.clientY);
  });

  function endDpad(e) {
    e.stopPropagation();
    if (e.pointerId !== dpadPointerId) return;
    try { dpadEl.releasePointerCapture(e.pointerId); } catch (err) {}
    resetInputs();
  }
  dpadEl.addEventListener('pointerup', endDpad);
  dpadEl.addEventListener('pointercancel', endDpad);
  window.addEventListener('blur', resetInputs);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) resetInputs();
  });

  /* Keyboard Controls */
  window.addEventListener('keydown', function (e) {
    if (!sceneEl.classList.contains('is-active')) return;
    var k = e.key;
    var isMoveKey = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'W', 'a', 'A', 's', 'S', 'd', 'D', 'Shift'].indexOf(k) !== -1;
    if (k === 'Escape' && isExploring) {
      e.stopPropagation();
      setExploring(false);
      return;
    }
    if (isMoveKey && isExploring) {
      e.stopPropagation();
      if (k.indexOf('Arrow') === 0) e.preventDefault();
      keys[k.toLowerCase()] = true;
      glide = null;
      setAutoWalk(false);
    } else if (isMoveKey && !isExploring && ['w', 'W', 'ArrowUp'].indexOf(k) !== -1) {
      e.stopPropagation();
      e.preventDefault();
      setExploring(true);
      keys[k.toLowerCase()] = true;
    }
  }, true);

  window.addEventListener('keyup', function (e) {
    keys[e.key.toLowerCase()] = false;
  });

  /* ----------------------------------------------------------------------
     Resize & Render Loop (Sleeps completely on Scenes 01, 03–06)
     ---------------------------------------------------------------------- */
  function resize() {
    var w = stageEl.clientWidth || window.innerWidth;
    var h = stageEl.clientHeight || window.innerHeight;
    if (w < 10 || h < 10) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); stopLoop(); }, false);

  var rafId = null;
  var lastTime = performance.now();
  var elapsed = 0;
  var tmpTargetC = new THREE.Color();
  var tmpVec3 = new THREE.Vector3();

  function stepMoodLerp(dt) {
    var m = MOODS[currentMoodKey];
    var f = Math.min(dt * 2.2, 1);
    skyUniforms.uTopColor.value.lerp(tmpTargetC.setHex(m.top), f);
    skyUniforms.uMidColor.value.lerp(tmpTargetC.setHex(m.mid), f);
    skyUniforms.uHorizonColor.value.lerp(tmpTargetC.setHex(m.horizon), f);
    skyUniforms.uSunColor.value.lerp(tmpTargetC.setHex(m.orbColor), f);
    skyUniforms.uSunPower.value = lerp(skyUniforms.uSunPower.value, m.sunPow, f);
    skyOrb.position.lerp(tmpVec3.set(m.orbPos[0], m.orbPos[1], m.orbPos[2]), f);
    skyUniforms.uSunDir.value.copy(skyOrb.position).normalize();
    orbMat.color.lerp(tmpTargetC.setHex(m.orbColor), f);
    scene.fog.color.lerp(tmpTargetC.setHex(m.fog), f);
    scene.fog.density = lerp(scene.fog.density, m.fogD, f);
    hemiLight.color.lerp(tmpTargetC.setHex(m.hemiSky), f);
    hemiLight.groundColor.lerp(tmpTargetC.setHex(m.hemiGnd), f);
    hemiLight.intensity = lerp(hemiLight.intensity, m.hemiI, f);
    dirLight.color.lerp(tmpTargetC.setHex(m.dirColor), f);
    dirLight.intensity = lerp(dirLight.intensity, m.dirI, f);
    dirLight.position.lerp(tmpVec3.set(m.dirPos[0], m.dirPos[1], m.dirPos[2]), f);
    fillLight.color.lerp(tmpTargetC.setHex(m.fillColor), f);
    fillLight.intensity = lerp(fillLight.intensity, m.fillI, f);
    waterMat.color.lerp(tmpTargetC.setHex(m.water), f);
    groundMat.color.lerp(tmpTargetC.setHex(m.grassTint), f);
    for (var i = 0; i < lanternLights.length; i++) {
      lanternLights[i].intensity = lerp(lanternLights[i].intensity, m.lantern, f);
    }
    gazPointLight.intensity = lerp(gazPointLight.intensity, m.lantern * 1.1, f);
    ffMat.opacity = lerp(ffMat.opacity, m.ffOpacity, f);
    ffMat.color.lerp(tmpTargetC.setHex(m.ffColor), f);
    starMat.opacity = lerp(starMat.opacity, m.stars, f);
    stars.visible = starMat.opacity > 0.02;
    birdMat.color.lerp(tmpTargetC.setHex(m.bird), f);
    rainLines.visible = m.rain;
    windAmpUniform.value = lerp(windAmpUniform.value, m.wind, f);
  }

  function sampleAutoWalk(t) {
    var a = t * 0.14;
    var x = Math.sin(a) * 14.5;
    var z = -6 + Math.cos(a) * 26.5;
    var pd = Math.hypot(x, z - pondCenterZ);
    if (pd < 11.2) {
      x = (x / (pd || 1)) * 11.2;
      z = pondCenterZ + ((z - pondCenterZ) / (pd || 1)) * 11.2;
    }
    return { x: x, z: z };
  }

  function animate(now) {
    if (!sceneEl.classList.contains('is-active')) { stopLoop(); return; }
    rafId = requestAnimationFrame(animate);

    var dt = Math.min((now - lastTime) * 0.001, 0.05);
    lastTime = now;
    elapsed += dt;
    windTimeUniform.value = elapsed;

    stepMoodLerp(dt);

    var bobY = 0;
    if (glide) {
      glide.t += dt;
      var k = clamp(glide.t / glide.dur, 0, 1);
      var ek = 1 - Math.pow(1 - k, 3);
      player.x = lerp(glide.sx, glide.tx, ek);
      player.z = lerp(glide.sz, glide.tz, ek);
      player.y = lerp(glide.sy, glide.ty, ek);
      player.yaw = lerp(glide.syaw, glide.tyaw, ek);
      player.pitch = lerp(glide.spitch, glide.tpitch, ek);
      if (k >= 1) glide = null;
    } else if (autoWalk && isExploring) {
      autoT += dt;
      var pNow = sampleAutoWalk(autoT);
      var pAhead = sampleAutoWalk(autoT + 0.12);
      player.x = lerp(player.x, pNow.x, dt * 1.8);
      player.z = lerp(player.z, pNow.z, dt * 1.8);
      player.y = lerp(player.y, 1.72, dt * 3);
      var tyaw = Math.atan2(-(pAhead.x - pNow.x), -(pAhead.z - pNow.z));
      var dyy = tyaw - player.yaw;
      while (dyy > Math.PI) dyy -= Math.PI * 2;
      while (dyy < -Math.PI) dyy += Math.PI * 2;
      player.yaw += dyy * dt * 1.6;
      player.pitch = lerp(player.pitch, -0.04 + Math.sin(elapsed * 0.4) * 0.04, dt * 2);
      player.bobPhase += dt * 5.2;
      bobY = Math.sin(player.bobPhase) * 0.035;
    } else if (isExploring) {
      var fwd = 0, str = 0;
      if (keys.w || keys.arrowup) fwd += 1;
      if (keys.s || keys.arrowdown) fwd -= 1;
      if (keys.d || keys.arrowright) str += 1;
      if (keys.a || keys.arrowleft) str -= 1;
      fwd += -joyY;
      str += joyX;
      var mag = Math.hypot(fwd, str);
      if (mag > 0.05) {
        if (mag > 1) { fwd /= mag; str /= mag; }
        var speed = keys.shift ? 9.8 : 6.4;
        var fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw);
        var rx = Math.cos(player.yaw), rz = -Math.sin(player.yaw);
        player.x += (fx * fwd + rx * str) * speed * dt;
        player.z += (fz * fwd + rz * str) * speed * dt;
        player.bobPhase += dt * (keys.shift ? 11 : 8.2);
        bobY = Math.sin(player.bobPhase) * 0.045;
      }
      player.x = clamp(player.x, -51.5, 51.5);
      player.z = clamp(player.z, -51.5, 51.5);
      var pDist = Math.hypot(player.x, player.z - pondCenterZ);
      if (pDist < 10.1) {
        player.x = (player.x / (pDist || 1)) * 10.1;
        player.z = pondCenterZ + ((player.z - pondCenterZ) / (pDist || 1)) * 10.1;
      }
    } else {
      bobY = Math.sin(elapsed * 0.55) * 0.09;
      if (lookPointerId === null) {
        player.yaw = lerp(player.yaw, Math.sin(elapsed * 0.22) * 0.08, dt * 0.6);
      }
    }

    camera.position.set(player.x, player.y + bobY, player.z);
    camera.rotation.y = player.yaw;
    camera.rotation.x = player.pitch;

    /* Gentle bobbing Lotus blooms */
    for (var lbi = 0; lbi < lotusObjs.length; lbi++) {
      var lo = lotusObjs[lbi];
      lo.g.position.y = 0.115 + Math.sin(elapsed * 1.3 + lo.phase) * 0.025;
      lo.g.rotation.y = Math.sin(elapsed * 0.4 + lo.phase) * 0.12;
    }

    /* Expanding Pond Ripples */
    for (var rpi = 0; rpi < ripples.length; rpi++) {
      var rp = ripples[rpi];
      var rt = (elapsed * 0.28 + rp.phase) % 1;
      var rs = 0.5 + rt * 5.2;
      rp.mesh.scale.set(rs, rs, 1);
      rp.mesh.material.opacity = (1 - rt) * 0.28;
    }

    /* Fluttering Butterflies */
    for (var b = 0; b < butterflies.length; b++) {
      var bobj = butterflies[b];
      var bt = elapsed * bobj.speed + bobj.phase;
      var nxB = bobj.cx + Math.sin(bt) * bobj.rx;
      var nzB = bobj.cz + Math.sin(bt * 2) * bobj.rz * 0.5;
      var nyB = bobj.baseY + Math.sin(bt * 2.7) * 0.55;
      bobj.g.position.set(nxB, nyB, nzB);
      bobj.g.rotation.y = Math.atan2(nxB - bobj.prevX, nzB - bobj.prevZ);
      bobj.prevX = nxB;
      bobj.prevZ = nzB;
      var flap = Math.sin(elapsed * bobj.flapFreq + bobj.phase) * 1.05;
      bobj.wR.rotation.y = flap;
      bobj.wL.rotation.y = -flap;
    }

    /* Soaring Birds */
    for (var bd = 0; bd < birds.length; bd++) {
      var bdo = birds[bd];
      var bdt = elapsed * bdo.speed + bdo.phase;
      var bx = bdo.cx + Math.cos(bdt) * bdo.radius;
      var bz = bdo.cz + Math.sin(bdt) * bdo.radius * 0.78;
      var by = bdo.height + Math.sin(elapsed * 0.7 + bdo.phase) * 1.8;
      var bx2 = bdo.cx + Math.cos(bdt + 0.04 * (bdo.speed > 0 ? 1 : -1)) * bdo.radius;
      var bz2 = bdo.cz + Math.sin(bdt + 0.04 * (bdo.speed > 0 ? 1 : -1)) * bdo.radius * 0.78;
      bdo.g.position.set(bx, by, bz);
      bdo.g.lookAt(bx2, by, bz2);
      var bFlap = Math.sin(elapsed * bdo.flapFreq + bdo.phase) * 0.55;
      bdo.wR.rotation.z = bFlap;
      bdo.wL.rotation.z = -bFlap;
    }

    /* Drifting Fireflies / Pollen */
    var ffArr = ffGeo.attributes.position.array;
    for (var f2 = 0; f2 < ffCount; f2++) {
      var fb = ffBase[f2];
      ffArr[f2 * 3] = fb.x + Math.sin(elapsed * 0.5 * fb.sp + fb.ph) * 0.9;
      ffArr[f2 * 3 + 1] = fb.y + Math.sin(elapsed * 0.85 * fb.sp + fb.ph) * 0.55;
      ffArr[f2 * 3 + 2] = fb.z + Math.cos(elapsed * 0.45 * fb.sp + fb.ph) * 0.9;
    }
    ffGeo.attributes.position.needsUpdate = true;

    /* Falling Sakura Petals */
    var ptArr = ptGeo.attributes.position.array;
    for (var p2 = 0; p2 < ptCount; p2++) {
      ptArr[p2 * 3 + 1] -= ptSpeeds[p2] * dt;
      ptArr[p2 * 3] += Math.sin(elapsed * 0.9 + p2) * 0.45 * dt;
      if (ptArr[p2 * 3 + 1] < 0.15) {
        ptArr[p2 * 3 + 1] = 10.5;
        ptArr[p2 * 3] = rr(-36, 36);
        ptArr[p2 * 3 + 2] = rr(-42, 30);
      }
    }
    ptGeo.attributes.position.needsUpdate = true;

    /* 3D Rain streaks around player */
    if (rainLines.visible) {
      var rnArr = rnGeo.attributes.position.array;
      for (var r2 = 0; r2 < rnCount; r2++) {
        var rsObj = rnSeeds[r2];
        rsObj.y -= rsObj.sp * dt;
        if (rsObj.y < 0) rsObj.y = 18;
        var base = r2 * 6;
        var rxp = player.x + rsObj.x;
        var rzp = player.z + rsObj.z;
        rnArr[base] = rxp; rnArr[base + 1] = rsObj.y; rnArr[base + 2] = rzp;
        rnArr[base + 3] = rxp + 0.08; rnArr[base + 4] = rsObj.y + 0.72; rnArr[base + 5] = rzp;
      }
      rnGeo.attributes.position.needsUpdate = true;
    }

    renderer.render(scene, camera);
  }

  function startLoop() {
    if (rafId !== null) return;
    resize();
    lastTime = performance.now();
    rafId = requestAnimationFrame(animate);
  }

  function stopLoop() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    resetInputs();
  }

  new MutationObserver(function () {
    if (sceneEl.classList.contains('is-active')) {
      startLoop();
    } else {
      if (isExploring) setExploring(false);
      stopLoop();
    }
  }).observe(sceneEl, { attributes: true, attributeFilter: ['class'] });

  if (sceneEl.classList.contains('is-active')) {
    startLoop();
  }
})();