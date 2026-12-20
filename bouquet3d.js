/* ==========================================================================
   A GARDEN MADE OF YOU — 3D INTERACTIVE BOUQUET (bouquet3d.js) v1
   Three.js r128 · Species-Accurate 3D Blooms · Live Progress Sync
   360° Orbit & Zoom · 3 Wrap Themes · Dedication Card · PNG Snapshot
   ========================================================================== */
(function () {
  "use strict";

  var THREE = window.THREE;
  if (!THREE) return;

  var STORAGE_KEY = "garden_made_of_you_progress_v1";

  /* ------------------------------------------------------------------------
     Catalog Mirror (Matches interactions3d.js IDs 1:1 for standalone loading)
     ------------------------------------------------------------------------ */
  var FLOWER_CATALOG = {
    "tulip-1": { species: "tulip",     labelBn: "গোলাপি টিউলিপ",     color: 0xf6b0c8 },
    "tulip-2": { species: "tulip",     labelBn: "ক্রিম টিউলিপ",      color: 0xfce0d4 },
    "tulip-3": { species: "tulip",     labelBn: "ল্যাভেন্ডার টিউলিপ", color: 0xdcaee8 },
    "tulip-4": { species: "tulip",     labelBn: "রোজ টিউলিপ",       color: 0xf083a8 },
    "rose-1":  { species: "rose",      labelBn: "লাল গোলাপ",         color: 0xc44b6c },
    "rose-2":  { species: "rose",      labelBn: "গোলাপি গোলাপ",      color: 0xe88ca2 },
    "rose-3":  { species: "rose",      labelBn: "সাদা গোলাপ",        color: 0xf8e6dd },
    "rose-4":  { species: "rose",      labelBn: "রুবি গোলাপ",        color: 0x9e324f },
    "sun-1":   { species: "sunflower", labelBn: "সোনালি সূর্যমুখী",    color: 0xf2be3e },
    "sun-2":   { species: "sunflower", labelBn: "সূর্যমুখী",          color: 0xe59d28 },
    "sun-3":   { species: "sunflower", labelBn: "উজ্জ্বল সূর্যমুখী",    color: 0xf8d465 },
    "lily-1":  { species: "lily",      labelBn: "সাদা লিলি",         color: 0xfff6ee },
    "lily-2":  { species: "lily",      labelBn: "গোলাপি লিলি",       color: 0xfce0e8 },
    "lily-3":  { species: "lily",      labelBn: "লিলি",              color: 0xf6e6c8 },
    "lav-1":   { species: "lavender",  labelBn: "ল্যাভেন্ডার",       color: 0xa990d6 },
    "lav-2":   { species: "lavender",  labelBn: "বেগুনি ল্যাভেন্ডার", color: 0x8d74c4 },
    "lav-3":   { species: "lavender",  labelBn: "হালকা ল্যাভেন্ডার",  color: 0xc3b0e4 },
    "dm-1":    { species: "daisy",     labelBn: "সাদা ডেইজি",        color: 0xfffaf2 },
    "dm-2":    { species: "marigold",  labelBn: "সোনালি গাঁদা",       color: 0xf4ae32 },
    "dm-3":    { species: "daisy",     labelBn: "হলুদ ডেইজি",        color: 0xf7cf6e },
    "dm-4":    { species: "marigold",  labelBn: "গাঁদা ফুল",         color: 0xe98224 }
  };

  var SAMPLE_PREVIEW = [
    FLOWER_CATALOG["rose-1"],
    FLOWER_CATALOG["tulip-1"],
    FLOWER_CATALOG["sun-1"],
    FLOWER_CATALOG["lily-1"],
    FLOWER_CATALOG["lav-1"],
    FLOWER_CATALOG["dm-1"],
    FLOWER_CATALOG["dm-2"]
  ];

  var WRAP_THEMES = {
    ivory: {
      label: "Ivory",
      outer: 0xf3e8dc,
      inner: 0xfffaf4,
      ribbon: 0xc97b92,
      emissive: 0x261d18,
      bgTop: "#241928",
      bgBottom: "#110c16"
    },
    blush: {
      label: "Blush",
      outer: 0xeec4d1,
      inner: 0xfdf1f5,
      ribbon: 0xf0d6bc,
      emissive: 0x2e1a22,
      bgTop: "#2b1826",
      bgBottom: "#120a14"
    },
    velvet: {
      label: "Velvet",
      outer: 0x2b2036,
      inner: 0xf2e6de,
      ribbon: 0xe6c39a,
      emissive: 0x160f1d,
      bgTop: "#1f182c",
      bgBottom: "#0a0812"
    }
  };

  /* ------------------------------------------------------------------------
     Runtime State
     ------------------------------------------------------------------------ */
  var modalEl, stageEl, canvasEl, cardEl, cardStatsEl, cardTagEl, titleSubEl;
  var autoBtnEl, cardBtnEl, scene3TriggerEl;
  var wrapButtons = [];
  var isOpen = false;
  var wrapKey = "ivory";
  var autoSpin = true;
  var showCard = false;

  // WebGL handles (created on open, disposed cleanly on close)
  var renderer, scene, camera, bouquetGroup, sparklePts;
  var outerWrapMat, innerWrapMat, ribbonMat;
  var rafId = 0;
  var lastTime = 0;
  var elapsed = 0;

  // Orbit state
  var orbit = {
    yaw: 0.35,
    pitch: 0.24,
    dist: 4.05,
    targetYaw: 0.35,
    targetPitch: 0.24,
    targetDist: 4.05,
    dragging: false
  };
  var pointers = new Map();
  var lastPinch = 0;
  var drawerObserver = null;
  var scene3Observer = null;

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }

  /* ------------------------------------------------------------------------
     Progress Reader
     ------------------------------------------------------------------------ */
  function readProgress() {
    if (window.GardenProgress && Array.isArray(window.GardenProgress.flowers)) {
      var list = window.GardenProgress.flowers.map(function (id) {
        return FLOWER_CATALOG[id];
      }).filter(Boolean);
      return {
        flowers: list,
        count: window.GardenProgress.flowers.length,
        totalFlowers: window.GardenProgress.totalFlowers || 21,
        notes: (window.GardenProgress.notes || []).length,
        totalNotes: window.GardenProgress.totalNotes || 8,
        wishes: window.GardenProgress.wishes || 0
      };
    }

    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        var ids = Array.isArray(parsed.flowers) ? parsed.flowers : [];
        return {
          flowers: ids.map(function (id) { return FLOWER_CATALOG[id]; }).filter(Boolean),
          count: ids.length,
          totalFlowers: 21,
          notes: Array.isArray(parsed.notes) ? parsed.notes.length : 0,
          totalNotes: 8,
          wishes: typeof parsed.wishes === "number" ? parsed.wishes : 0
        };
      }
    } catch (_) {}

    return { flowers: [], count: 0, totalFlowers: 21, notes: 0, totalNotes: 8, wishes: 0 };
  }

  /* ------------------------------------------------------------------------
     Inject Luxury Smoked-Glass Styles
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (document.getElementById("bq3d-style")) return;
    var style = document.createElement("style");
    style.id = "bq3d-style";
    style.textContent = [
      ".bq3d-modal{position:fixed;inset:0;z-index:970;display:flex;flex-direction:column;background:radial-gradient(circle at 50% 38%,#241928 0%,#110c16 72%);opacity:0;visibility:hidden;pointer-events:none;transition:opacity .34s ease,visibility .34s ease;}",
      ".bq3d-modal.is-open{opacity:1;visibility:visible;pointer-events:auto;}",
      ".bq3d-topbar{position:relative;z-index:4;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:calc(14px + env(safe-area-inset-top,0px)) 16px 8px;}",
      ".bq3d-title-wrap{min-width:0;}",
      ".bq3d-title{margin:0;font-family:Georgia,'Cormorant Garamond',serif;font-size:1.26rem;font-weight:600;color:#fdf4eb;letter-spacing:.02em;line-height:1.15;}",
      ".bq3d-sub{margin:2px 0 0;font-family:'Hind Siliguri',sans-serif;font-size:.76rem;color:rgba(242,213,186,.86);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}",
      ".bq3d-close{flex-shrink:0;appearance:none;display:inline-flex;align-items:center;gap:6px;padding:7px 14px;border-radius:999px;border:1px solid rgba(246,226,214,.28);background:rgba(16,10,22,.62);color:#fdf4eb;font-family:'Hind Siliguri',sans-serif;font-size:.78rem;cursor:pointer;backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);transition:background .2s,border-color .2s;}",
      ".bq3d-close:hover{background:rgba(44,28,48,.82);border-color:rgba(246,226,214,.55);}",
      ".bq3d-stage{position:relative;flex:1;min-height:0;width:100%;touch-action:none;cursor:grab;}",
      ".bq3d-stage:active{cursor:grabbing;}",
      ".bq3d-stage canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;}",
      ".bq3d-hint{position:absolute;top:8px;left:50%;transform:translateX(-50%);z-index:3;padding:4px 12px;border-radius:999px;border:1px solid rgba(246,226,214,.16);background:rgba(14,9,20,.46);color:rgba(252,242,236,.74);font-family:'Hind Siliguri',sans-serif;font-size:.69rem;white-space:nowrap;pointer-events:none;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);}",

      ".bq3d-card{position:absolute;left:50%;bottom:16px;z-index:5;width:min(350px,88vw);padding:18px 20px;border-radius:18px;border:1px solid rgba(242,213,186,.38);background:linear-gradient(160deg,rgba(252,244,236,.95),rgba(242,226,214,.94));color:#2b1c22;text-align:center;box-shadow:0 20px 48px rgba(4,2,10,.52);transform:translate3d(-50%,16px,0) scale(.96);opacity:0;pointer-events:none;transition:opacity .3s ease,transform .32s cubic-bezier(.22,1,.36,1);}",
      ".bq3d-card.is-visible{opacity:1;pointer-events:auto;transform:translate3d(-50%,0,0) scale(1);}",
      ".bq3d-card-tag{font-size:.65rem;letter-spacing:.16em;text-transform:uppercase;color:#8a4f62;font-weight:700;margin:0 0 6px;}",
      ".bq3d-card-msg{margin:0 0 8px;font-family:Georgia,serif;font-size:.98rem;line-height:1.5;color:#2d1924;}",
      ".bq3d-card-bn{margin:0 0 10px;font-family:'Hind Siliguri',sans-serif;font-size:.84rem;line-height:1.6;color:#4a2b36;}",
      ".bq3d-card-stats{margin:0;padding-top:8px;border-top:1px solid rgba(138,79,98,.2);font-family:'Hind Siliguri',sans-serif;font-size:.74rem;color:#6c3d4c;}",

      ".bq3d-controls{position:relative;z-index:4;display:flex;flex-direction:column;align-items:center;gap:10px;padding:10px 14px calc(16px + env(safe-area-inset-bottom,0px));}",
      ".bq3d-row{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:8px;}",
      ".bq3d-chip{appearance:none;display:inline-flex;align-items:center;gap:6px;min-height:34px;padding:6px 13px;border-radius:999px;border:1px solid rgba(246,226,214,.22);background:rgba(16,10,22,.62);color:#fdf4eb;font-family:'Hind Siliguri',sans-serif;font-size:.76rem;cursor:pointer;backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);transition:all .2s ease;}",
      ".bq3d-chip:hover{border-color:rgba(246,226,214,.5);background:rgba(36,24,42,.82);}",
      ".bq3d-chip.is-active{background:linear-gradient(135deg,rgba(242,213,186,.94),rgba(240,174,196,.9));border-color:rgba(255,248,242,.78);color:#1f1119;font-weight:600;}",
      ".bq3d-swatch{width:10px;height:10px;border-radius:50%;border:1px solid rgba(255,255,255,.55);}",

      ".bq3d-scene-trigger{position:fixed;left:50%;bottom:calc(78px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:915;appearance:none;display:none;align-items:center;gap:8px;padding:10px 20px;border-radius:999px;border:1px solid rgba(246,226,214,.46);background:rgba(22,13,30,.82);color:#fdf4eb;font-family:'Hind Siliguri',sans-serif;font-size:.82rem;font-weight:500;white-space:nowrap;cursor:pointer;backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);box-shadow:0 12px 28px rgba(4,2,10,.46);transition:transform .2s,border-color .2s;}",
      ".bq3d-scene-trigger.is-visible{display:inline-flex;}",
      ".bq3d-scene-trigger:hover{transform:translateX(-50%) translateY(-1px);border-color:rgba(250,226,204,.82);}",
      "@media (max-width:480px){.bq3d-title{font-size:1.1rem;}.bq3d-chip{padding:5px 11px;font-size:.72rem;}}"
    ].join("\n");
    document.head.appendChild(style);
  }

  function isolate(el) {
    ["touchstart", "touchmove", "touchend", "pointerdown", "pointermove", "pointerup"].forEach(function (ev) {
      el.addEventListener(ev, function (e) { e.stopPropagation(); }, { passive: true });
    });
  }

  /* ------------------------------------------------------------------------
     Build Modal DOM & Triggers
     ------------------------------------------------------------------------ */
  function buildDOM() {
    if (modalEl) return;

    modalEl = document.createElement("div");
    modalEl.className = "bq3d-modal";
    modalEl.setAttribute("role", "dialog");
    modalEl.setAttribute("aria-modal", "true");
    modalEl.innerHTML =
      '<div class="bq3d-topbar">' +
      '  <div class="bq3d-title-wrap">' +
      '    <h3 class="bq3d-title">A Bouquet Made for You</h3>' +
      '    <p class="bq3d-sub"></p>' +
      '  </div>' +
      '  <button type="button" class="bq3d-close">✕ Close</button>' +
      '</div>' +
      '<div class="bq3d-stage">' +
      '  <div class="bq3d-hint">ঘোরাতে টানো · Drag to Spin · Zoom</div>' +
      '  <div class="bq3d-card">' +
      '    <p class="bq3d-card-tag">For Fatema</p>' +
      '    <p class="bq3d-card-msg">Every bloom inside this wrap was kept softly just for you.</p>' +
      '    <p class="bq3d-card-bn">এই বাগানের প্রতিটি ফুল, নরম আলো আর শান্ত মুহূর্ত শুধু তোমার জন্য সাজিয়ে রাখা।</p>' +
      '    <p class="bq3d-card-stats"></p>' +
      '  </div>' +
      '</div>' +
      '<div class="bq3d-controls">' +
      '  <div class="bq3d-row bq3d-wraps"></div>' +
      '  <div class="bq3d-row">' +
      '    <button type="button" class="bq3d-chip is-active" data-bq-spin>↻ Auto-Spin</button>' +
      '    <button type="button" class="bq3d-chip" data-bq-card>💌 Card</button>' +
      '    <button type="button" class="bq3d-chip" data-bq-save>↓ Save PNG</button>' +
      '  </div>' +
      '</div>';

    stageEl = modalEl.querySelector(".bq3d-stage");
    titleSubEl = modalEl.querySelector(".bq3d-sub");
    cardEl = modalEl.querySelector(".bq3d-card");
    cardStatsEl = modalEl.querySelector(".bq3d-card-stats");
    cardTagEl = modalEl.querySelector(".bq3d-card-tag");
    autoBtnEl = modalEl.querySelector("[data-bq-spin]");
    cardBtnEl = modalEl.querySelector("[data-bq-card]");

    var wrapsRow = modalEl.querySelector(".bq3d-wraps");
    Object.keys(WRAP_THEMES).forEach(function (k) {
      var theme = WRAP_THEMES[k];
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "bq3d-chip" + (k === wrapKey ? " is-active" : "");
      btn.dataset.wrap = k;
      btn.innerHTML =
        '<span class="bq3d-swatch" style="background:' + hexCss(theme.outer) + '"></span>' +
        '<span>' + theme.label + '</span>';
      btn.addEventListener("click", function () { setWrap(k); });
      wrapsRow.appendChild(btn);
      wrapButtons.push(btn);
    });

    modalEl.querySelector(".bq3d-close").addEventListener("click", close);
    autoBtnEl.addEventListener("click", function () {
      autoSpin = !autoSpin;
      autoBtnEl.classList.toggle("is-active", autoSpin);
    });
    cardBtnEl.addEventListener("click", function () {
      showCard = !showCard;
      cardEl.classList.toggle("is-visible", showCard);
      cardBtnEl.classList.toggle("is-active", showCard);
    });
    modalEl.querySelector("[data-bq-save]").addEventListener("click", saveSnapshot);

    isolate(modalEl);
    document.body.appendChild(modalEl);

    // Floating trigger for Scene 03 (does not touch Scene 03 internals)
    scene3TriggerEl = document.createElement("button");
    scene3TriggerEl.type = "button";
    scene3TriggerEl.className = "bq3d-scene-trigger";
    scene3TriggerEl.innerHTML = "<span>💐</span><span>3D তোড়া ঘুরিয়ে দেখো</span>";
    isolate(scene3TriggerEl);
    scene3TriggerEl.addEventListener("click", function (e) {
      e.stopPropagation();
      open();
    });
    document.body.appendChild(scene3TriggerEl);

    window.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && isOpen) {
        e.stopPropagation();
        close();
      }
    }, true);

    window.addEventListener("resize", handleResize);
  }

  function hexCss(num) {
    return "#" + ("000000" + num.toString(16)).slice(-6);
  }

  /* ------------------------------------------------------------------------
     Procedural 3D Flower Species Builders
     ------------------------------------------------------------------------ */
  function makeCurvedPetalGeo(width, length, cupX, curlZ) {
    var sh = new THREE.Shape();
    sh.moveTo(0, 0);
    sh.bezierCurveTo(width * 0.9, length * 0.25, width * 0.85, length * 0.85, 0, length);
    sh.bezierCurveTo(-width * 0.85, length * 0.85, -width * 0.9, length * 0.25, 0, 0);
    var geo = new THREE.ShapeGeometry(sh, 7);
    var pos = geo.attributes.position;
    for (var i = 0; i < pos.count; i++) {
      var x = pos.getX(i);
      var y = pos.getY(i);
      var yn = y / Math.max(0.01, length);
      var z = -(x * x) * (cupX || 4.0) + Math.pow(yn, 2.2) * (curlZ || 0.04);
      pos.setZ(i, z);
    }
    geo.computeVertexNormals();
    return geo;
  }

  function buildFlowerHead(species, colorHex) {
    var head = new THREE.Group();
    var petalMat = new THREE.MeshStandardMaterial({
      color: colorHex,
      roughness: 0.44,
      metalness: 0.02,
      emissive: colorHex,
      emissiveIntensity: 0.16,
      side: THREE.DoubleSide
    });

    if (species === "rose") {
      var pInner = makeCurvedPetalGeo(0.075, 0.14, 14, -0.02);
      var pOuter = makeCurvedPetalGeo(0.115, 0.19, 10, 0.035);
      for (var i = 0; i < 5; i++) {
        var a1 = (i / 5) * Math.PI * 2;
        var m1 = new THREE.Mesh(pInner, petalMat);
        m1.rotation.set(-0.35, a1, 0, "YXZ");
        head.add(m1);
      }
      for (var j = 0; j < 7; j++) {
        var a2 = (j / 7) * Math.PI * 2 + 0.3;
        var m2 = new THREE.Mesh(pOuter, petalMat);
        m2.rotation.set(-0.78, a2, 0, "YXZ");
        m2.position.y = -0.015;
        head.add(m2);
      }
      var core = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), petalMat);
      core.position.y = 0.05;
      head.add(core);
    } else if (species === "tulip") {
      var tGeo = makeCurvedPetalGeo(0.095, 0.24, 13, -0.05);
      for (var t = 0; t < 6; t++) {
        var ta = (t / 6) * Math.PI * 2;
        var tm = new THREE.Mesh(tGeo, petalMat);
        tm.position.set(Math.sin(ta) * 0.025, 0, Math.cos(ta) * 0.025);
        tm.rotation.set(-0.28 + (t % 2) * 0.08, ta, 0, "YXZ");
        head.add(tm);
      }
    } else if (species === "sunflower") {
      var center = new THREE.Mesh(
        new THREE.CylinderGeometry(0.125, 0.11, 0.045, 16),
        new THREE.MeshStandardMaterial({ color: 0x3b2112, roughness: 0.9 })
      );
      head.add(center);
      var sGeo = makeCurvedPetalGeo(0.045, 0.19, 3.0, 0.025);
      for (var sf = 0; sf < 16; sf++) {
        var sa = (sf / 16) * Math.PI * 2;
        var sm = new THREE.Mesh(sGeo, petalMat);
        sm.position.set(Math.sin(sa) * 0.095, 0.005, Math.cos(sa) * 0.095);
        sm.rotation.set(Math.PI / 2 - 0.14, sa, 0, "YXZ");
        head.add(sm);
      }
      head.rotation.x = 0.35;
    } else if (species === "lily") {
      var lGeo = makeCurvedPetalGeo(0.082, 0.27, 6.5, 0.085);
      for (var li = 0; li < 6; li++) {
        var la = (li / 6) * Math.PI * 2;
        var lm = new THREE.Mesh(lGeo, petalMat);
        lm.rotation.set(-0.98 + (li % 2) * 0.12, la, 0, "YXZ");
        head.add(lm);
      }
      var stMat = new THREE.MeshStandardMaterial({ color: 0xf4c254, roughness: 0.4 });
      for (var st = 0; st < 5; st++) {
        var sta = (st / 5) * Math.PI * 2;
        var fil = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.16, 4), stMat);
        fil.position.set(Math.sin(sta) * 0.032, 0.08, Math.cos(sta) * 0.032);
        fil.rotation.set(0.28 * Math.cos(sta), 0, -0.28 * Math.sin(sta));
        head.add(fil);
      }
    } else if (species === "lavender") {
      var budGeo = new THREE.SphereGeometry(0.034, 6, 5);
      for (var lv = 0; lv < 14; lv++) {
        var ly = lv * 0.034;
        var ang = lv * 2.3;
        var bud = new THREE.Mesh(budGeo, petalMat);
        bud.position.set(Math.cos(ang) * 0.032 * (1 - lv / 22), ly, Math.sin(ang) * 0.032 * (1 - lv / 22));
        bud.scale.set(0.9, 1.35, 0.9);
        head.add(bud);
      }
    } else if (species === "daisy") {
      var dCore = new THREE.Mesh(
        new THREE.SphereGeometry(0.068, 10, 8),
        new THREE.MeshStandardMaterial({ color: 0xf2b92a, roughness: 0.65 })
      );
      dCore.scale.y = 0.55;
      head.add(dCore);
      var dGeo = makeCurvedPetalGeo(0.038, 0.15, 2.5, 0.018);
      for (var d = 0; d < 12; d++) {
        var da = (d / 12) * Math.PI * 2;
        var dm = new THREE.Mesh(dGeo, petalMat);
        dm.position.set(Math.sin(da) * 0.048, 0, Math.cos(da) * 0.048);
        dm.rotation.set(Math.PI / 2 - 0.12, da, 0, "YXZ");
        head.add(dm);
      }
    } else {
      // Marigold ruffled pom-pom
      var mGeo = new THREE.DodecahedronGeometry(0.058, 0);
      for (var mg = 0; mg < 11; mg++) {
        var ma = mg * 2.399;
        var rad = mg === 0 ? 0 : 0.072;
        var mm = new THREE.Mesh(mGeo, petalMat);
        mm.position.set(Math.cos(ma) * rad, (mg < 4 ? 0.04 : 0.0) + (mg % 2) * 0.018, Math.sin(ma) * rad);
        mm.rotation.set(mg, ma, mg * 0.5);
        head.add(mm);
      }
    }

    return head;
  }

  /* ------------------------------------------------------------------------
     Build Complete Wrapped 3D Bouquet
     ------------------------------------------------------------------------ */
  function buildBouquetScene(prog) {
    var theme = WRAP_THEMES[wrapKey] || WRAP_THEMES.ivory;
    bouquetGroup = new THREE.Group();

    var stemMat = new THREE.MeshStandardMaterial({ color: 0x2f5f3c, roughness: 0.78 });
    var leafMat = new THREE.MeshStandardMaterial({ color: 0x45705a, roughness: 0.72, side: THREE.DoubleSide });
    var breathMat = new THREE.MeshStandardMaterial({ color: 0xfffaf6, roughness: 0.5, emissive: 0x443b3a, emissiveIntensity: 0.25 });

    outerWrapMat = new THREE.MeshStandardMaterial({
      color: theme.outer, roughness: 0.74, metalness: 0.04, emissive: theme.emissive, emissiveIntensity: 0.25, side: THREE.DoubleSide
    });
    innerWrapMat = new THREE.MeshStandardMaterial({
      color: theme.inner, roughness: 0.85, side: THREE.DoubleSide
    });
    ribbonMat = new THREE.MeshStandardMaterial({
      color: theme.ribbon, roughness: 0.36, metalness: 0.16, emissive: theme.ribbon, emissiveIntensity: 0.14
    });

    // Outer pleated wrap cone (slightly ruffled top rim)
    var outerGeo = new THREE.CylinderGeometry(0.92, 0.22, 1.85, 36, 4, true);
    var oPos = outerGeo.attributes.position;
    for (var oi = 0; oi < oPos.count; oi++) {
      var oy = oPos.getY(oi);
      var ox = oPos.getX(oi);
      var oz = oPos.getZ(oi);
      var tTop = clamp((oy + 0.925) / 1.85, 0, 1);
      var oa = Math.atan2(ox, oz);
      var ruffle = 1.0 + Math.sin(oa * 7.0) * 0.075 * tTop + (Math.cos(oa * 2.0 + 1.0) * 0.04 * tTop);
      oPos.setX(oi, ox * ruffle);
      oPos.setZ(oi, oz * ruffle);
      oPos.setY(oi, oy + Math.cos(oa) * -0.14 * tTop); // higher back collar framing flowers!
    }
    outerGeo.computeVertexNormals();
    var outerCone = new THREE.Mesh(outerGeo, outerWrapMat);
    outerCone.position.y = -0.32;
    bouquetGroup.add(outerCone);

    // Tissue paper liner peek inside top edge
    var innerGeo = new THREE.CylinderGeometry(0.84, 0.2, 1.65, 28, 1, true);
    var innerCone = new THREE.Mesh(innerGeo, innerWrapMat);
    innerCone.position.y = -0.18;
    bouquetGroup.add(innerCone);

    // Lower flared stem skirt handle below ribbon waist
    var handleSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.32, 0.62, 22, 1, true), outerWrapMat);
    handleSkirt.position.y = -1.24;
    bouquetGroup.add(handleSkirt);

    // Stems visible at very bottom
    var sGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.68, 6);
    for (var st = 0; st < 7; st++) {
      var sta = (st / 7) * Math.PI * 2;
      var stem = new THREE.Mesh(sGeo, stemMat);
      stem.position.set(Math.cos(sta) * 0.06, -1.36, Math.sin(sta) * 0.06);
      stem.rotation.set(Math.sin(sta) * 0.14, 0, -Math.cos(sta) * 0.14);
      bouquetGroup.add(stem);
    }

    // Satin ribbon collar + double-loop bow + curved trailing tails
    var band = new THREE.Mesh(new THREE.TorusGeometry(0.225, 0.052, 12, 28), ribbonMat);
    band.rotation.x = Math.PI / 2;
    band.position.y = -0.94;
    bouquetGroup.add(band);

    var bowGrp = new THREE.Group();
    bowGrp.position.set(0, -0.94, 0.255);
    var knot = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), ribbonMat);
    knot.scale.set(1.15, 0.85, 0.85);
    bowGrp.add(knot);
    [-1, 1].forEach(function (side) {
      var loop = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.036, 8, 18), ribbonMat);
      loop.scale.set(1.25, 0.72, 0.48);
      loop.position.set(side * 0.165, 0.02, -0.02);
      loop.rotation.z = side * -0.25;
      loop.rotation.y = side * 0.2;
      bowGrp.add(loop);

      var curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.03, -0.02, 0.02),
        new THREE.Vector3(side * 0.12, -0.24, 0.07),
        new THREE.Vector3(side * 0.22, -0.48, 0.02)
      ]);
      var tail = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.026, 6, false), ribbonMat);
      tail.scale.z = 0.35;
      bowGrp.add(tail);
    });
    bouquetGroup.add(bowGrp);

    // Arrange collected blooms (or sample preview if 0 collected yet)
    var items = prog.flowers.length ? prog.flowers : SAMPLE_PREVIEW;
    var goldenAngle = 2.3999632;
    var leafGeo = new THREE.CircleGeometry(0.13, 10);
    leafGeo.scale(0.65, 1.35, 1);

    items.forEach(function (fl, idx) {
      var n = items.length;
      var frac = n === 1 ? 0 : Math.sqrt((idx + 0.35) / n);
      var theta = idx * goldenAngle;
      var rad = frac * 0.62;
      var fx = Math.cos(theta) * rad;
      var fz = Math.sin(theta) * rad;
      var fy = 0.74 + (1 - frac) * 0.32 + (fl.species === "lavender" ? 0.06 : 0);

      var stemLen = fy + 0.62;
      var fStem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, stemLen, 5), stemMat);
      fStem.position.set(fx * 0.55, fy - stemLen * 0.5, fz * 0.55);
      fStem.rotation.set(fz * 0.38, 0, -fx * 0.38);
      bouquetGroup.add(fStem);

      var head = buildFlowerHead(fl.species, fl.color);
      head.position.set(fx, fy, fz);
      head.rotation.x += fz * 0.65;
      head.rotation.z -= fx * 0.65;
      head.rotation.y += theta;
      var sc = n > 14 ? 0.88 : n > 8 ? 0.98 : 1.08;
      head.scale.setScalar(sc);
      bouquetGroup.add(head);
    });

    // Eucalyptus sprigs & delicate baby's breath filler around rim
    var bbGeo = new THREE.SphereGeometry(0.024, 6, 5);
    for (var e = 0; e < 14; e++) {
      var ea = (e / 14) * Math.PI * 2 + 0.15;
      var leaf = new THREE.Mesh(leafGeo, leafMat);
      leaf.position.set(Math.cos(ea) * 0.68, 0.52 + (e % 3) * 0.08, Math.sin(ea) * 0.68);
      leaf.rotation.set(-0.55, -ea + Math.PI / 2, (e % 2 ? 0.3 : -0.3));
      bouquetGroup.add(leaf);

      var bb = new THREE.Mesh(bbGeo, breathMat);
      bb.position.set(Math.cos(ea + 0.2) * 0.58, 0.72 + (e % 2) * 0.12, Math.sin(ea + 0.2) * 0.58);
      bouquetGroup.add(bb);
    }

    bouquetGroup.position.y = 0.06;
    scene.add(bouquetGroup);

    // Ambient floating champagne dust sparkles
    var spCount = 52;
    var spPos = new Float32Array(spCount * 3);
    for (var sp = 0; sp < spCount; sp++) {
      var sa = Math.random() * Math.PI * 2;
      var sr = 1.05 + Math.random() * 1.45;
      spPos[sp * 3] = Math.cos(sa) * sr;
      spPos[sp * 3 + 1] = -0.8 + Math.random() * 2.2;
      spPos[sp * 3 + 2] = Math.sin(sa) * sr;
    }
    var spGeo = new THREE.BufferGeometry();
    spGeo.setAttribute("position", new THREE.BufferAttribute(spPos, 3));
    sparklePts = new THREE.Points(spGeo, new THREE.PointsMaterial({
      color: 0xf6dfc6, size: 0.036, transparent: true, opacity: 0.72
    }));
    scene.add(sparklePts);
  }

  /* ------------------------------------------------------------------------
     WebGL Lifecycle (Lazy Init on Open · Clean Dispose on Close)
     ------------------------------------------------------------------------ */
  function startViewer() {
    var prog = readProgress();
    titleSubEl.textContent = prog.count > 0
      ? prog.count + "/" + prog.totalFlowers + "টি ফুল · " + prog.notes + "/" + prog.totalNotes + "টি চিঠি"
      : "প্রিভিউ তোড়া (বাগান থেকে ফুল তুললে এখানে যোগ হবে)";
    cardTagEl.textContent = prog.count === prog.totalFlowers ? "Complete · 21/21 Blooms" : "For Fatema";
    cardStatsEl.textContent = "ফুল " + prog.count + "/" + prog.totalFlowers +
      " · চিঠি " + prog.notes + "/" + prog.totalNotes +
      (prog.wishes ? " · ইচ্ছে " + prog.wishes : "");

    applyWrapThemeBg();

    canvasEl = document.createElement("canvas");
    stageEl.insertBefore(canvasEl, stageEl.firstChild);

    renderer = new THREE.WebGLRenderer({
      canvas: canvasEl,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance"
    });
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(stageEl.clientWidth || window.innerWidth, Math.max(1, stageEl.clientHeight || 420), false);

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(
      40,
      (stageEl.clientWidth || window.innerWidth) / Math.max(1, stageEl.clientHeight || 420),
      0.1,
      30
    );

    scene.add(new THREE.HemisphereLight(0xfff1e6, 0x3b2a3e, 0.85));
    var key = new THREE.DirectionalLight(0xfff0dd, 1.25);
    key.position.set(3.2, 4.6, 3.8);
    scene.add(key);
    var rim = new THREE.DirectionalLight(0xf6b6cb, 0.65);
    rim.position.set(-3.4, 2.5, -2.8);
    scene.add(rim);

    buildBouquetScene(prog);
    bindStageInputs();

    orbit.yaw = 0.35;
    orbit.targetYaw = 0.35;
    orbit.pitch = 0.3;
    orbit.targetPitch = 0.3;
    orbit.dist = 4.15;
    orbit.targetDist = 4.15;

    lastTime = performance.now();
    loop(lastTime);
  }

  function stopViewer() {
    cancelAnimationFrame(rafId);
    pointers.clear();
    if (scene) {
      scene.traverse(function (obj) {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach(function (m) { m.dispose(); });
          else obj.material.dispose();
        }
      });
    }
    if (renderer) {
      renderer.dispose();
      if (typeof renderer.forceContextLoss === "function") {
        try { renderer.forceContextLoss(); } catch (_) {}
      }
    }
    if (canvasEl && canvasEl.parentNode) canvasEl.parentNode.removeChild(canvasEl);
    renderer = scene = camera = bouquetGroup = sparklePts = canvasEl = null;
    outerWrapMat = innerWrapMat = ribbonMat = null;
  }

  function applyWrapThemeBg() {
    var t = WRAP_THEMES[wrapKey] || WRAP_THEMES.ivory;
    if (modalEl) {
      modalEl.style.background = "radial-gradient(circle at 50% 38%, " + t.bgTop + " 0%, " + t.bgBottom + " 72%)";
    }
    if (outerWrapMat) {
      outerWrapMat.color.setHex(t.outer);
      outerWrapMat.emissive.setHex(t.emissive);
    }
    if (innerWrapMat) innerWrapMat.color.setHex(t.inner);
    if (ribbonMat) {
      ribbonMat.color.setHex(t.ribbon);
      ribbonMat.emissive.setHex(t.ribbon);
    }
  }

  function setWrap(key) {
    if (!WRAP_THEMES[key]) return;
    wrapKey = key;
    wrapButtons.forEach(function (b) {
      b.classList.toggle("is-active", b.dataset.wrap === key);
    });
    applyWrapThemeBg();
  }

  function bindStageInputs() {
    canvasEl.addEventListener("pointerdown", function (e) {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      orbit.dragging = true;
      try { canvasEl.setPointerCapture(e.pointerId); } catch (_) {}
      if (pointers.size === 2) {
        var pts = Array.from(pointers.values());
        lastPinch = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      }
    });

    canvasEl.addEventListener("pointermove", function (e) {
      if (!pointers.has(e.pointerId)) return;
      var prev = pointers.get(e.pointerId);
      var dx = e.clientX - prev.x;
      var dy = e.clientY - prev.y;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (pointers.size === 1) {
        orbit.targetYaw -= dx * 0.0085;
        orbit.targetPitch = clamp(orbit.targetPitch + dy * 0.006, -0.18, 0.92);
      } else if (pointers.size === 2) {
        var pts = Array.from(pointers.values());
        var pd = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (lastPinch > 0) {
          orbit.targetDist = clamp(orbit.targetDist - (pd - lastPinch) * 0.012, 2.35, 6.2);
        }
        lastPinch = pd;
      }
    });

    ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (ev) {
      canvasEl.addEventListener(ev, function (e) {
        pointers.delete(e.pointerId);
        if (pointers.size < 2) lastPinch = 0;
        if (pointers.size === 0) orbit.dragging = false;
      });
    });

    canvasEl.addEventListener("wheel", function (e) {
      e.preventDefault();
      orbit.targetDist = clamp(orbit.targetDist + e.deltaY * 0.0032, 2.35, 6.2);
    }, { passive: false });
  }

  function loop(now) {
    if (!isOpen || !renderer) return;
    rafId = requestAnimationFrame(loop);

    var dt = Math.min(0.05, Math.max(0.001, (now - lastTime) * 0.001));
    lastTime = now;
    elapsed += dt;

    if (autoSpin && !orbit.dragging) orbit.targetYaw += dt * 0.42;

    orbit.yaw = lerp(orbit.yaw, orbit.targetYaw, Math.min(1, dt * 8));
    orbit.pitch = lerp(orbit.pitch, orbit.targetPitch, Math.min(1, dt * 8));
    orbit.dist = lerp(orbit.dist, orbit.targetDist, Math.min(1, dt * 8));

    var cx = Math.sin(orbit.yaw) * Math.cos(orbit.pitch) * orbit.dist;
    var cz = Math.cos(orbit.yaw) * Math.cos(orbit.pitch) * orbit.dist;
    var cy = Math.sin(orbit.pitch) * orbit.dist + 0.08;
    camera.position.set(cx, cy, cz);
    camera.lookAt(0, -0.05, 0);

    if (bouquetGroup) bouquetGroup.position.y = 0.06 + Math.sin(elapsed * 1.4) * 0.032;
    if (sparklePts) sparklePts.rotation.y = elapsed * 0.08;

    renderer.render(scene, camera);
  }

  function handleResize() {
    if (!isOpen || !renderer || !camera || !stageEl) return;
    var w = stageEl.clientWidth || window.innerWidth;
    var h = Math.max(1, stageEl.clientHeight || 420);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }

  function saveSnapshot() {
    if (!renderer || !scene || !camera || !canvasEl) return;
    try {
      renderer.render(scene, camera);
      var url = canvasEl.toDataURL("image/png");
      var a = document.createElement("a");
      a.href = url;
      a.download = "garden-bouquet.png";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      if (window.Garden3D && window.Garden3D.showToast) {
        window.Garden3D.showToast("তোড়ার ছবি সেভ হয়েছে 📸", 2000);
      }
    } catch (_) {}
  }

  function open() {
    if (isOpen) return;
    buildDOM();
    isOpen = true;
    modalEl.classList.add("is-open");
    startViewer();
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    modalEl.classList.remove("is-open");
    stopViewer();
  }

  /* ------------------------------------------------------------------------
     Auto-Connect to interactions3d.js Drawer & Scene 03 (Zero HTML Edits!)
     ------------------------------------------------------------------------ */
  function attachDrawerButton() {
    var drawer = document.querySelector(".g3d-bq-drawer");
    if (!drawer || drawerObserver) return;

    drawerObserver = new MutationObserver(function () {
      if (!drawer.classList.contains("is-open")) return;
      var actions = drawer.querySelector(".g3d-bq-actions");
      if (!actions || actions.querySelector("[data-bq3d-open]")) return;
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "g3d-bq-secondary";
      btn.setAttribute("data-bq3d-open", "1");
      btn.textContent = "💐 3D তোড়া দেখো";
      btn.addEventListener("click", function () {
        drawer.classList.remove("is-open");
        open();
      });
      actions.insertBefore(btn, actions.firstChild);
    });
    drawerObserver.observe(drawer, { attributes: true, attributeFilter: ["class"] });
  }

  function watchScene3() {
    var s3 = document.getElementById("scene-3");
    if (!s3 || !scene3TriggerEl || scene3Observer) return;

    function sync() {
      scene3TriggerEl.classList.toggle("is-visible", s3.classList.contains("is-active"));
    }
    scene3Observer = new MutationObserver(sync);
    scene3Observer.observe(s3, { attributes: true, attributeFilter: ["class"] });
    sync();
  }

  injectStyles();
  buildDOM();
  attachDrawerButton();
  watchScene3();

  // Retry attaching to drawer if interactions3d.js mounted slightly after us
  document.addEventListener("garden3d:ready", function () {
    setTimeout(attachDrawerButton, 250);
  });

  window.Bouquet3D = {
    open: open,
    close: close,
    setWrap: setWrap,
    isOpen: function () { return isOpen; }
  };
})();