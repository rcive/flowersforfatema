/* ==========================================================================
   A GARDEN MADE OF YOU — 3D CHARACTER SYSTEM (character3d.js) v1
   Three.js r128 · Stylized Flowing-Dress Avatar · Hair & Skirt Breeze Physics
   White / Pastel-Pink Dress Toggle · Held Bouquet · Optional GLB + Draco Hook
   ========================================================================== */
(function () {
  "use strict";

  var THREE = window.THREE;
  if (!THREE) return;

  /* ------------------------------------------------------------------------
     Dress Palettes & Shared Config
     ------------------------------------------------------------------------ */
  var DRESS_PALETTES = {
    white: {
      fabric: 0xfbf4ec,
      trim: 0xf2e4d8,
      sash: 0xe6a8be,
      shoe: 0xf4e4dc,
      emissive: 0x3b2c32
    },
    pink: {
      fabric: 0xf6c2d3,
      trim: 0xfce0ea,
      sash: 0xf4dfd0,
      shoe: 0xeec2d0,
      emissive: 0x3f2230
    }
  };

  var SKIN_HEX = 0xf0cbb2;
  var BLUSH_HEX = 0xe89ca6;
  var LIP_HEX = 0xc96c7b;
  var HAIR_HEX = 0x151118;
  var HAIR_SHEEN_HEX = 0x261d2e;
  var EYE_HEX = 0x18121b;

  var MOOD_EMISSIVE = {
    midnight: 0.34,
    rain: 0.24,
    golden: 0.14
  };

  /* ------------------------------------------------------------------------
     Runtime State
     ------------------------------------------------------------------------ */
  var g3d = null;
  var root = null;
  var rigGroup = null;
  var shadowMesh = null;
  var mode = "procedural"; // "procedural" | "glb"
  var dressMode = "white";
  var visible = true;

  // Procedural rig refs
  var parts = {};
  var skirtGeo = null;
  var skirtBasePos = null;
  var skirtVertMeta = null; // [{ drop, ang }]
  var heldBouquetGroup = null;
  var heldFlowers = [];
  var dressMats = [];
  var sashMats = [];
  var trimMats = [];
  var shoeMats = [];
  var skinMat = null;
  var hairMat = null;

  // GLB loader refs (used only when a real GLB URL is supplied)
  var glbRoot = null;
  var mixer = null;
  var actions = {};
  var activeActionName = "";

  // Animation state
  var anim = {
    cycle: 0,
    breath: 0,
    prevYaw: 0,
    turnVel: 0,
    moveBlend: 0,
    runBlend: 0,
    actionName: "",
    actionTimer: 0,
    actionDur: 0.85,
    actionStrength: 0,
    smoothSpeed: 0,
    leanZ: 0,
    leanX: 0
  };

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function wrapAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  /* ------------------------------------------------------------------------
     Contact Shadow Texture (Soft Radial Darkening Under Feet)
     ------------------------------------------------------------------------ */
  function makeShadowTexture() {
    var c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    var ctx = c.getContext("2d");
    var g = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
    g.addColorStop(0.0, "rgba(6, 3, 12, 0.56)");
    g.addColorStop(0.48, "rgba(6, 3, 12, 0.28)");
    g.addColorStop(1.0, "rgba(6, 3, 12, 0.0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }

  /* ------------------------------------------------------------------------
     Build Stylized 3D Female Character (Local Forward = +Z)
     Height: ~1.68m (matches Garden3D EYE_HEIGHT & camera framing)
     ------------------------------------------------------------------------ */
  function buildProceduralRig() {
    rigGroup = new THREE.Group();
    var pal = DRESS_PALETTES[dressMode];

    skinMat = new THREE.MeshStandardMaterial({
      color: SKIN_HEX,
      roughness: 0.62,
      metalness: 0.0,
      emissive: 0x2a1814,
      emissiveIntensity: 0.14
    });
    hairMat = new THREE.MeshStandardMaterial({
      color: HAIR_HEX,
      roughness: 0.42,
      metalness: 0.18,
      emissive: HAIR_SHEEN_HEX,
      emissiveIntensity: 0.22,
      side: THREE.DoubleSide
    });
    var dressMat = new THREE.MeshStandardMaterial({
      color: pal.fabric,
      roughness: 0.56,
      metalness: 0.04,
      emissive: pal.emissive,
      emissiveIntensity: 0.34,
      side: THREE.DoubleSide
    });
    var trimMat = new THREE.MeshStandardMaterial({
      color: pal.trim,
      roughness: 0.48,
      metalness: 0.05,
      emissive: pal.emissive,
      emissiveIntensity: 0.3,
      side: THREE.DoubleSide
    });
    var sashMat = new THREE.MeshStandardMaterial({
      color: pal.sash,
      roughness: 0.44,
      metalness: 0.08,
      emissive: pal.sash,
      emissiveIntensity: 0.12
    });
    var shoeMat = new THREE.MeshStandardMaterial({
      color: pal.shoe,
      roughness: 0.48,
      metalness: 0.06
    });
    dressMats.push(dressMat);
    trimMats.push(trimMat);
    sashMats.push(sashMat);
    shoeMats.push(shoeMat);

    // ---- Pelvis / Hips Pivot (y = 0.89) ----
    var hips = new THREE.Group();
    hips.position.set(0, 0.89, 0);
    rigGroup.add(hips);
    parts.hips = hips;

    // ---- Legs (tucked smoothly under flowing skirt) ----
    function buildLeg(side) {
      var hipPivot = new THREE.Group();
      hipPivot.position.set(side * 0.092, 0.0, 0);

      var thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.052, 0.4, 10), skinMat);
      thigh.position.y = -0.2;
      hipPivot.add(thigh);

      var kneePivot = new THREE.Group();
      kneePivot.position.set(0, -0.4, 0);
      var kneeBall = new THREE.Mesh(new THREE.SphereGeometry(0.051, 8, 8), skinMat);
      kneePivot.add(kneeBall);

      var calf = new THREE.Mesh(new THREE.CylinderGeometry(0.049, 0.036, 0.42, 10), skinMat);
      calf.position.y = -0.21;
      kneePivot.add(calf);

      // Delicate ballet flat shoe (sole rests flush at y = 0.0)
      var shoe = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), shoeMat);
      shoe.scale.set(0.95, 0.56, 1.85);
      shoe.position.set(0, -0.46, 0.046);
      kneePivot.add(shoe);

      var ankleStrap = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.008, 6, 12), sashMat);
      ankleStrap.rotation.x = Math.PI / 2;
      ankleStrap.position.set(0, -0.42, 0.002);
      kneePivot.add(ankleStrap);

      hipPivot.add(kneePivot);
      hips.add(hipPivot);
      return { hip: hipPivot, knee: kneePivot };
    }
    parts.leftLeg = buildLeg(-1);
    parts.rightLeg = buildLeg(1);

    // ---- Torso / Waist & Fitted Bodice ----
    var torso = new THREE.Group();
    torso.position.set(0, 0.08, 0); // World y = 0.97
    hips.add(torso);
    parts.torso = torso;

    // Flowing pleated satin skirt (LatheGeometry with vertex breeze animation!)
    var skirtPoints = [
      new THREE.Vector2(0.138, 0.02),
      new THREE.Vector2(0.185, -0.07),
      new THREE.Vector2(0.285, -0.24),
      new THREE.Vector2(0.395, -0.45),
      new THREE.Vector2(0.495, -0.66),
      new THREE.Vector2(0.565, -0.82)
    ];
    skirtGeo = new THREE.LatheGeometry(skirtPoints, 32);
    var pAttr = skirtGeo.attributes.position;
    skirtVertMeta = [];
    for (var vi = 0; vi < pAttr.count; vi++) {
      var bx = pAttr.getX(vi);
      var by = pAttr.getY(vi);
      var bz = pAttr.getZ(vi);
      var drop = clamp((0.02 - by) / 0.84, 0, 1);
      var ang = Math.atan2(bx, bz);
      // Soft draped vertical pleats + gentle A-line oval
      var pleat = 1.0 + Math.sin(ang * 10.0) * 0.055 * Math.pow(drop, 1.15)
                      + Math.cos(ang * 5.0 + 0.4) * 0.025 * drop;
      pAttr.setX(vi, bx * pleat * 1.03);
      pAttr.setZ(vi, bz * pleat * 0.94);
      skirtVertMeta.push({ drop: drop, ang: ang });
    }
    skirtGeo.computeVertexNormals();
    skirtBasePos = new Float32Array(pAttr.array.length);
    skirtBasePos.set(pAttr.array);

    var skirtMesh = new THREE.Mesh(skirtGeo, dressMat);
    skirtMesh.position.y = 0.02;
    torso.add(skirtMesh);
    parts.skirt = skirtMesh;

    // Soft layered upper ruffle peplum flounce
    var flounceGeo = new THREE.CylinderGeometry(0.145, 0.305, 0.28, 24, 1, true);
    var flounce = new THREE.Mesh(flounceGeo, trimMat);
    flounce.position.y = -0.11;
    flounce.scale.set(1.03, 1.0, 0.93);
    torso.add(flounce);

    // Waist satin ribbon sash + dainty bow on back
    var sash = new THREE.Mesh(new THREE.TorusGeometry(0.142, 0.022, 8, 22), sashMat);
    sash.rotation.x = Math.PI / 2;
    sash.position.y = 0.025;
    sash.scale.set(1.04, 0.9, 1.0);
    torso.add(sash);

    var bowGroup = new THREE.Group();
    bowGroup.position.set(0, 0.015, -0.142);
    var bowL = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 6), sashMat);
    bowL.scale.set(1.3, 0.65, 0.45);
    bowL.position.set(-0.042, 0.015, 0);
    bowL.rotation.z = 0.25;
    var bowR = bowL.clone();
    bowR.position.x = 0.042;
    bowR.rotation.z = -0.25;
    var tailGeo = new THREE.BoxGeometry(0.028, 0.22, 0.012);
    var tailL = new THREE.Mesh(tailGeo, sashMat);
    tailL.position.set(-0.022, -0.1, -0.012);
    tailL.rotation.set(-0.18, 0, -0.18);
    var tailR = tailL.clone();
    tailR.position.x = 0.022;
    tailR.rotation.z = 0.18;
    bowGroup.add(bowL, bowR, tailL, tailR);
    torso.add(bowGroup);
    parts.bow = bowGroup;

    // Fitted bodice + subtle waist taper
    var bodiceLower = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.132, 0.19, 16), dressMat);
    bodiceLower.scale.set(1.04, 1.0, 0.84);
    bodiceLower.position.y = 0.12;
    torso.add(bodiceLower);

    var chest = new THREE.Mesh(new THREE.SphereGeometry(0.146, 16, 12), dressMat);
    chest.scale.set(1.08, 0.94, 0.88);
    chest.position.set(0, 0.255, 0.012);
    torso.add(chest);

    // Delicate sweetheart neckline collar revealing collarbone
    var collar = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.122, 0.075, 14), skinMat);
    collar.scale.set(1.12, 1.0, 0.86);
    collar.position.set(0, 0.345, 0.008);
    torso.add(collar);

    // Shoulders & subtle puff petal sleeves
    function buildArm(side) {
      var shoulderPivot = new THREE.Group();
      shoulderPivot.position.set(side * 0.175, 0.315, 0);

      var puff = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), trimMat);
      puff.scale.set(0.95, 1.02, 1.0);
      puff.position.set(side * 0.015, -0.015, 0);
      shoulderPivot.add(puff);

      var upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.033, 0.25, 9), skinMat);
      upperArm.position.set(side * 0.015, -0.14, 0);
      shoulderPivot.add(upperArm);

      var elbowPivot = new THREE.Group();
      elbowPivot.position.set(side * 0.015, -0.26, 0);
      var elbowBall = new THREE.Mesh(new THREE.SphereGeometry(0.033, 8, 8), skinMat);
      elbowPivot.add(elbowBall);

      var forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.024, 0.24, 9), skinMat);
      forearm.position.y = -0.12;
      elbowPivot.add(forearm);

      var hand = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), skinMat);
      hand.scale.set(0.85, 1.25, 0.72);
      hand.position.set(0, -0.25, 0.012);
      elbowPivot.add(hand);

      shoulderPivot.add(elbowPivot);
      torso.add(shoulderPivot);
      return { shoulder: shoulderPivot, elbow: elbowPivot, hand: hand };
    }
    parts.leftArm = buildArm(-1);
    parts.rightArm = buildArm(1);

    // Mini held bouquet socket attached to right hand (populated by Step 4!)
    heldBouquetGroup = new THREE.Group();
    heldBouquetGroup.position.set(0, -0.25, 0.045);
    heldBouquetGroup.rotation.set(0.55, 0, 0.2);
    parts.rightArm.elbow.add(heldBouquetGroup);

    // ---- Neck & Head ----
    var neck = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.052, 0.12, 10), skinMat);
    neck.position.set(0, 0.41, 0.005);
    torso.add(neck);

    var headGroup = new THREE.Group();
    headGroup.position.set(0, 0.555, 0.01); // World y ≈ 1.525
    torso.add(headGroup);
    parts.head = headGroup;

    // Soft sculpted head oval
    var headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.124, 20, 16), skinMat);
    headMesh.scale.set(0.94, 1.04, 0.98);
    headGroup.add(headMesh);

    // Delicate facial features (+Z front)
    var eyeMat = new THREE.MeshBasicMaterial({ color: EYE_HEX });
    var shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    var blushMat = new THREE.MeshBasicMaterial({ color: BLUSH_HEX, transparent: true, opacity: 0.34 });
    var lipMat = new THREE.MeshBasicMaterial({ color: LIP_HEX });

    [-1, 1].forEach(function (side) {
      var eye = new THREE.Mesh(new THREE.SphereGeometry(0.0155, 8, 8), eyeMat);
      eye.scale.set(1.0, 0.85, 0.55);
      eye.position.set(side * 0.042, 0.008, 0.112);
      headGroup.add(eye);

      var shine = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 6, 6), shineMat);
      shine.position.set(side * 0.046, 0.013, 0.121);
      headGroup.add(shine);

      var brow = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.005, 0.006), hairMat);
      brow.position.set(side * 0.042, 0.032, 0.112);
      brow.rotation.z = side * -0.1;
      headGroup.add(brow);

      var cheek = new THREE.Mesh(new THREE.CircleGeometry(0.021, 12), blushMat);
      cheek.position.set(side * 0.062, -0.02, 0.105);
      cheek.rotation.y = side * 0.42;
      headGroup.add(cheek);
    });

    var nose = new THREE.Mesh(new THREE.SphereGeometry(0.009, 6, 6), skinMat);
    nose.position.set(0, -0.012, 0.123);
    headGroup.add(nose);

    var lips = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 6), lipMat);
    lips.scale.set(1.25, 0.45, 0.55);
    lips.position.set(0, -0.046, 0.112);
    headGroup.add(lips);

    // ---- Long Flowing Layered Black Hair ----
    var hairCrown = new THREE.Mesh(
      new THREE.SphereGeometry(0.132, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.62),
      hairMat
    );
    hairCrown.scale.set(0.98, 1.05, 1.02);
    hairCrown.position.set(0, 0.012, -0.006);
    headGroup.add(hairCrown);

    // Soft side-swept front bangs framing cheeks
    var bangL = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 10), hairMat);
    bangL.scale.set(1.05, 0.72, 0.58);
    bangL.position.set(-0.056, 0.072, 0.088);
    bangL.rotation.set(0.28, -0.35, 0.42);
    var bangR = new THREE.Mesh(new THREE.SphereGeometry(0.074, 12, 10), hairMat);
    bangR.scale.set(1.12, 0.68, 0.58);
    bangR.position.set(0.052, 0.076, 0.088);
    bangR.rotation.set(0.25, 0.32, -0.36);
    headGroup.add(bangL, bangR);

    // Two delicate face-framing side tendrils
    [-1, 1].forEach(function (side) {
      var tendril = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.01, 0.34, 7), hairMat);
      tendril.position.set(side * 0.105, -0.08, 0.045);
      tendril.rotation.set(0.08, 0, side * -0.1);
      headGroup.add(tendril);
    });

    // Small pearl/blossom hair pin on right side
    var pin = new THREE.Mesh(
      new THREE.SphereGeometry(0.018, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xfbe8ee, roughness: 0.25, metalness: 0.1, emissive: 0x623846, emissiveIntensity: 0.35 })
    );
    pin.position.set(0.112, 0.036, 0.042);
    headGroup.add(pin);

    // Articulated 3-tier back hair curtain (flows gently in breeze + sprint!)
    var hairBackTop = new THREE.Group();
    hairBackTop.position.set(0, 0.04, -0.068);
    headGroup.add(hairBackTop);
    parts.hairTop = hairBackTop;

    var tier1 = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.165, 0.26, 16, 1, false, Math.PI * 0.52, Math.PI * 0.96), hairMat);
    tier1.scale.set(1.02, 1.0, 0.65);
    tier1.position.set(0, -0.12, -0.015);
    hairBackTop.add(tier1);

    var hairBackMid = new THREE.Group();
    hairBackMid.position.set(0, -0.23, -0.02);
    hairBackTop.add(hairBackMid);
    parts.hairMid = hairBackMid;

    var tier2 = new THREE.Mesh(new THREE.CylinderGeometry(0.162, 0.21, 0.28, 16, 1, false, Math.PI * 0.48, Math.PI * 1.04), hairMat);
    tier2.scale.set(1.06, 1.0, 0.58);
    tier2.position.set(0, -0.13, -0.015);
    hairBackMid.add(tier2);

    var hairBackLow = new THREE.Group();
    hairBackLow.position.set(0, -0.24, -0.02);
    hairBackMid.add(hairBackLow);
    parts.hairLow = hairBackLow;

    var tier3 = new THREE.Mesh(new THREE.ConeGeometry(0.215, 0.26, 14, 1, true), hairMat);
    tier3.scale.set(1.05, 1.0, 0.34);
    tier3.rotation.x = Math.PI;
    tier3.position.set(0, -0.12, -0.01);
    hairBackLow.add(tier3);

    // Extra soft center volume strand for rich silhouette from behind
    var centerLock = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), hairMat);
    centerLock.scale.set(1.12, 1.65, 0.5);
    centerLock.position.set(0, -0.1, -0.045);
    hairBackTop.add(centerLock);

    root.add(rigGroup);
  }

  /* ------------------------------------------------------------------------
     Dress Color Swap & Mood Lighting Balance
     ------------------------------------------------------------------------ */
  function setDressColor(nextMode) {
    dressMode = nextMode === "pink" ? "pink" : "white";
    var pal = DRESS_PALETTES[dressMode];

    dressMats.forEach(function (m) {
      m.color.setHex(pal.fabric);
      m.emissive.setHex(pal.emissive);
    });
    trimMats.forEach(function (m) {
      m.color.setHex(pal.trim);
      m.emissive.setHex(pal.emissive);
    });
    sashMats.forEach(function (m) {
      m.color.setHex(pal.sash);
      m.emissive.setHex(pal.sash);
    });
    shoeMats.forEach(function (m) {
      m.color.setHex(pal.shoe);
    });

    if (glbRoot) {
      glbRoot.traverse(function (obj) {
        if (obj.isMesh && obj.material && /dress|skirt|gown|fabric/i.test(obj.name + " " + (obj.material.name || ""))) {
          obj.material.color.setHex(pal.fabric);
        }
      });
    }
    if (g3d && g3d.setDressSwatch) g3d.setDressSwatch(dressMode);
  }

  function syncMoodEmissive() {
    if (!g3d) return;
    var e = MOOD_EMISSIVE[g3d.getMood()] || 0.28;
    dressMats.forEach(function (m) { m.emissiveIntensity = e; });
    trimMats.forEach(function (m) { m.emissiveIntensity = e * 0.88; });
    if (skinMat) skinMat.emissiveIntensity = e * 0.42;
    if (hairMat) hairMat.emissiveIntensity = e * 0.6;
  }

  /* ------------------------------------------------------------------------
     Held Mini Bouquet Slot (Grows as user picks flowers in Step 4!)
     ------------------------------------------------------------------------ */
  function setHeldFlowers(colorList) {
    if (!heldBouquetGroup) return;
    while (heldBouquetGroup.children.length) {
      var old = heldBouquetGroup.children.pop();
      if (old.geometry) old.geometry.dispose();
    }
    heldFlowers = Array.isArray(colorList) ? colorList.slice(-7) : [];
    if (!heldFlowers.length) return;

    var wrapMat = new THREE.MeshStandardMaterial({ color: 0xf6ece4, roughness: 0.72, side: THREE.DoubleSide });
    var cone = new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.17, 10, 1, true), wrapMat);
    cone.rotation.x = Math.PI;
    cone.position.y = 0.04;
    heldBouquetGroup.add(cone);

    var ribbon = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.008, 6, 12), sashMats[0]);
    ribbon.rotation.x = Math.PI / 2;
    ribbon.position.y = 0.02;
    heldBouquetGroup.add(ribbon);

    var headGeo = new THREE.DodecahedronGeometry(0.026, 0);
    heldFlowers.forEach(function (hex, i) {
      var ang = (i / Math.max(1, heldFlowers.length)) * Math.PI * 2;
      var rad = i === 0 ? 0.0 : 0.032;
      var mat = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.45, emissive: hex, emissiveIntensity: 0.18 });
      var bloom = new THREE.Mesh(headGeo, mat);
      bloom.position.set(Math.cos(ang) * rad, 0.13 + (i === 0 ? 0.02 : 0), Math.sin(ang) * rad);
      heldBouquetGroup.add(bloom);
    });
  }

  /* ------------------------------------------------------------------------
     Trigger One-Shot Interaction Animations (Pick / Interact / Joy)
     ------------------------------------------------------------------------ */
  function triggerAction(name, duration) {
    anim.actionName = name || "interact";
    anim.actionDur = duration || (name === "pick" ? 0.92 : name === "joy" ? 1.15 : 0.75);
    anim.actionTimer = anim.actionDur;

    if (mode === "glb" && actions[name]) {
      playGlbAction(name, false);
    }
  }

  /* ------------------------------------------------------------------------
     Per-Frame Update (Locomotion, Breeze Physics, Skirt Vertex Wave)
     ------------------------------------------------------------------------ */
  function update(dt, player, windTime) {
    if (!root || !visible || !player) return;

    // Position & smooth rotation (character front = +Z, garden forward yaw=0 = -Z)
    root.position.set(player.x, player.y, player.z);
    var targetYaw = player.yaw + Math.PI;
    var yawDelta = wrapAngle(targetYaw - anim.prevYaw);
    anim.prevYaw = targetYaw;
    anim.turnVel = lerp(anim.turnVel, yawDelta / Math.max(0.008, dt), Math.min(1, dt * 10));
    root.rotation.y = targetYaw;

    // Grounded contact shadow always hugs floor
    if (shadowMesh) {
      var groundY = g3d ? g3d.getGroundY(player.x, player.z) : player.y;
      shadowMesh.position.y = Math.max(0.012, groundY - player.y + 0.016);
    }

    syncMoodEmissive();

    var speed = player.speed || 0;
    anim.smoothSpeed = lerp(anim.smoothSpeed, speed, Math.min(1, dt * 10));
    var targetMove = clamp(anim.smoothSpeed / 4.2, 0, 1);
    var targetRun = clamp((anim.smoothSpeed - 4.4) / 3.2, 0, 1);
    anim.moveBlend = lerp(anim.moveBlend, targetMove, Math.min(1, dt * 9));
    anim.runBlend = lerp(anim.runBlend, targetRun, Math.min(1, dt * 8));

    anim.breath += dt * 1.9;
    if (anim.moveBlend > 0.02) {
      anim.cycle += dt * lerp(6.8, 12.2, anim.runBlend) * (0.45 + 0.55 * anim.moveBlend);
    }

    // Active one-shot interaction envelope
    if (anim.actionTimer > 0) {
      anim.actionTimer = Math.max(0, anim.actionTimer - dt);
      var p = 1 - anim.actionTimer / anim.actionDur;
      anim.actionStrength = Math.sin(p * Math.PI);
    } else {
      anim.actionStrength = 0;
      anim.actionName = "";
    }

    if (mode === "glb" && mixer) {
      mixer.update(dt);
      updateGlbLocomotion();
      return;
    }

    updateProceduralPose(dt, windTime || 0);
  }

  function updateProceduralPose(dt, windTime) {
    var m = anim.moveBlend;
    var r = anim.runBlend;
    var c = anim.cycle;
    var w = windTime;
    var act = anim.actionStrength;
    var actType = anim.actionName;

    var stride = Math.sin(c) * lerp(0.42, 0.72, r) * m;
    var bob = Math.abs(Math.sin(c)) * lerp(0.036, 0.072, r) * m;
    var breathLift = Math.sin(anim.breath) * 0.012 * (1 - m * 0.6);

    // Subtle feminine hip & body tilt
    var crouch = actType === "pick" ? act * 0.24 : 0;
    var joySpin = actType === "joy" ? (1 - anim.actionTimer / Math.max(0.01, anim.actionDur)) * Math.PI * 2 : 0;
    parts.hips.position.y = 0.89 + bob - crouch;
    parts.hips.rotation.y = Math.sin(c) * 0.075 * m + joySpin;
    parts.hips.rotation.z = Math.cos(c) * 0.045 * m;

    // Gentle forward lean during walk/run + banking on turns
    var leanTargetX = lerp(0.0, 0.09, m) + r * 0.09 + (actType === "pick" ? act * 0.36 : 0);
    var leanTargetZ = clamp(-anim.turnVel * 0.032, -0.14, 0.14);
    anim.leanX = lerp(anim.leanX, leanTargetX, Math.min(1, dt * 8));
    anim.leanZ = lerp(anim.leanZ, leanTargetZ, Math.min(1, dt * 7));
    parts.torso.rotation.x = anim.leanX + breathLift * 1.4;
    parts.torso.rotation.z = anim.leanZ;
    parts.torso.position.y = 0.08 + breathLift;

    // Legs
    parts.leftLeg.hip.rotation.x = stride;
    parts.rightLeg.hip.rotation.x = -stride;
    parts.leftLeg.knee.rotation.x = Math.max(0, -stride * lerp(0.7, 1.15, r)) + crouch * 1.1;
    parts.rightLeg.knee.rotation.x = Math.max(0, stride * lerp(0.7, 1.15, r)) + crouch * 1.1;

    // Arms (natural swing + holding mini bouquet nicely when collected!)
    var holdLift = heldFlowers.length > 0 ? 0.55 : 0;
    var lArmX = -stride * lerp(0.58, 0.9, r) + Math.sin(anim.breath * 0.85) * 0.04;
    var rArmX = stride * lerp(0.58, 0.9, r) * (1 - holdLift * 0.7) - holdLift * 0.52;
    var rElbowX = -0.16 - m * lerp(0.16, 0.58, r) - holdLift * 0.62;
    var lElbowX = -0.16 - m * lerp(0.16, 0.45, r);

    if (actType === "pick" && act > 0) {
      rArmX = lerp(rArmX, -0.95, act);
      rElbowX = lerp(rElbowX, -0.25, act);
    } else if (actType === "interact" && act > 0) {
      rArmX = lerp(rArmX, -0.78, act);
      rElbowX = lerp(rElbowX, -0.45, act);
    } else if (actType === "joy" && act > 0) {
      lArmX = lerp(lArmX, -0.42, act);
      rArmX = lerp(rArmX, -0.42, act);
      parts.leftArm.shoulder.rotation.z = lerp(0.08, 0.52, act);
      parts.rightArm.shoulder.rotation.z = lerp(-0.08, -0.52, act);
    } else {
      parts.leftArm.shoulder.rotation.z = 0.08 + m * 0.05 + r * 0.08;
      parts.rightArm.shoulder.rotation.z = -0.08 - m * 0.05 - r * 0.08;
    }

    parts.leftArm.shoulder.rotation.x = lArmX;
    parts.rightArm.shoulder.rotation.x = rArmX;
    parts.leftArm.elbow.rotation.x = lElbowX;
    parts.rightArm.elbow.rotation.x = rElbowX;

    // Gentle head glance
    parts.head.rotation.y = Math.sin(w * 0.38) * 0.09 * (1 - m * 0.5);
    parts.head.rotation.x = (actType === "pick" ? act * 0.22 : -0.04 + Math.sin(anim.breath * 0.6) * 0.03);
    parts.head.rotation.z = Math.sin(w * 0.5) * 0.025;

    // Flowing 3-tier black hair breeze & movement trail
    var hairTrail = lerp(0.08, 0.42, m) + r * 0.28 + Math.sin(c * 2) * 0.05 * m;
    var hairWindX = Math.sin(w * 1.45) * 0.06 + Math.cos(w * 0.85) * 0.03;
    var hairWindZ = Math.sin(w * 1.15 + 0.6) * 0.075 + clamp(anim.turnVel * 0.06, -0.22, 0.22);

    parts.hairTop.rotation.x = hairTrail * 0.55 + hairWindX;
    parts.hairTop.rotation.z = hairWindZ * 0.45;
    parts.hairMid.rotation.x = hairTrail * 0.5 + Math.sin(w * 1.9 - 0.8) * 0.08;
    parts.hairMid.rotation.z = hairWindZ * 0.72;
    parts.hairLow.rotation.x = hairTrail * 0.45 + Math.sin(w * 2.2 - 1.4) * 0.11;
    parts.hairLow.rotation.z = hairWindZ * 0.95;

    // Live vertex-animated satin dress skirt ripple & stride flare
    if (skirtGeo && skirtBasePos) {
      var arr = skirtGeo.attributes.position.array;
      var flare = 1.0 + m * 0.065 + r * 0.09 + (actType === "joy" ? act * 0.2 : 0);
      var trailZ = -lerp(0.0, 0.14, m) - r * 0.11;
      var sideSwing = clamp(anim.turnVel * 0.035, -0.14, 0.14);

      for (var i = 0; i < skirtVertMeta.length; i++) {
        var meta = skirtVertMeta[i];
        var d = meta.drop;
        var d2 = d * d;
        var idx = i * 3;
        var bx = skirtBasePos[idx];
        var by = skirtBasePos[idx + 1];
        var bz = skirtBasePos[idx + 2];

        var wave = Math.sin(w * 1.85 + meta.ang * 3.0 - d * 3.4) * 0.032 * d2;
        var strideKick = Math.sin(c) * Math.sin(meta.ang) * 0.025 * m * d;
        var radialScale = 1.0 + (flare - 1.0) * d2;

        arr[idx] = bx * radialScale + (wave * 0.85 + sideSwing * d2 + strideKick);
        arr[idx + 1] = by + Math.abs(wave) * 0.12;
        arr[idx + 2] = bz * radialScale + trailZ * d2 + Math.cos(w * 1.45 + meta.ang * 2.0) * 0.028 * d2;
      }
      skirtGeo.attributes.position.needsUpdate = true;
    }
  }

  /* ------------------------------------------------------------------------
     Optional GLB Character Loader (ready for assets/fatema.glb + Draco)
     ------------------------------------------------------------------------ */
  function playGlbAction(name, loopFlag) {
    if (!actions[name] || activeActionName === name) return;
    var next = actions[name];
    next.reset();
    next.setLoop(loopFlag ? THREE.LoopRepeat : THREE.LoopOnce, loopFlag ? Infinity : 1);
    next.clampWhenFinished = !loopFlag;
    if (activeActionName && actions[activeActionName]) {
      actions[activeActionName].crossFadeTo(next, 0.24, false);
    }
    next.play();
    activeActionName = name;
  }

  function updateGlbLocomotion() {
    if (anim.actionTimer > 0) return;
    var desired = anim.runBlend > 0.4 && actions.run
      ? "run"
      : anim.moveBlend > 0.15 && actions.walk
        ? "walk"
        : "idle";
    playGlbAction(desired, true);
  }

  function loadGLB(url) {
    if (!url || !THREE.GLTFLoader) {
      console.warn("[Character3D] GLTFLoader not loaded; staying on stylized avatar.");
      return Promise.resolve(false);
    }
    if (g3d) g3d.setLoaderProgress(12, "চরিত্র লোড হচ্ছে…", true);

    return new Promise(function (resolve) {
      var loader = new THREE.GLTFLoader();
      if (THREE.DRACOLoader) {
        var draco = new THREE.DRACOLoader();
        draco.setDecoderPath("https://www.gstatic.com/draco/versioned/decoders/1.5.6/");
        loader.setDRACOLoader(draco);
      }

      loader.load(
        url,
        function (gltf) {
          if (glbRoot) root.remove(glbRoot);
          glbRoot = gltf.scene;
          // Auto-scale model to graceful ~1.68m height
          var box = new THREE.Box3().setFromObject(glbRoot);
          var sz = new THREE.Vector3();
          box.getSize(sz);
          var sc = sz.y > 0.01 ? 1.68 / sz.y : 1;
          glbRoot.scale.setScalar(sc);
          glbRoot.position.y = -box.min.y * sc;
          root.add(glbRoot);

          if (rigGroup) rigGroup.visible = false;
          mode = "glb";

          if (gltf.animations && gltf.animations.length) {
            mixer = new THREE.AnimationMixer(glbRoot);
            gltf.animations.forEach(function (clip) {
              var n = clip.name.toLowerCase();
              if (n.indexOf("idle") !== -1) actions.idle = mixer.clipAction(clip);
              else if (n.indexOf("run") !== -1 || n.indexOf("jog") !== -1) actions.run = mixer.clipAction(clip);
              else if (n.indexOf("walk") !== -1) actions.walk = mixer.clipAction(clip);
              else if (n.indexOf("pick") !== -1) actions.pick = mixer.clipAction(clip);
              else if (n.indexOf("interact") !== -1) actions.interact = mixer.clipAction(clip);
            });
            playGlbAction("idle", true);
          }

          setDressColor(dressMode);
          if (g3d) {
            g3d.setLoaderProgress(100, "প্রস্তুত!", true);
            setTimeout(function () { g3d.setLoaderProgress(100, "", false); }, 320);
          }
          resolve(true);
        },
        function (xhr) {
          if (g3d && xhr.total) {
            g3d.setLoaderProgress(Math.round((xhr.loaded / xhr.total) * 100), "চরিত্র লোড হচ্ছে…", true);
          }
        },
        function () {
          if (g3d) g3d.setLoaderProgress(0, "", false);
          mode = "procedural";
          if (rigGroup) rigGroup.visible = true;
          resolve(false);
        }
      );
    });
  }

  /* ------------------------------------------------------------------------
     Mount Into Garden3D Scene
     ------------------------------------------------------------------------ */
  function attach(api) {
    if (g3d || !api || !api.getScene()) return;
    g3d = api;

    root = new THREE.Group();
    root.name = "fatema-character";
    root.rotation.order = "YXZ";

    var shadowGeo = new THREE.PlaneGeometry(0.95, 0.95);
    var shadowMat = new THREE.MeshBasicMaterial({
      map: makeShadowTexture(),
      transparent: true,
      opacity: 0.9,
      depthWrite: false
    });
    shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.y = 0.016;
    root.add(shadowMesh);

    buildProceduralRig();
    g3d.getScene().add(root);

    var p = g3d.getPlayerState();
    root.position.set(p.x, p.y, p.z);
    anim.prevYaw = p.yaw + Math.PI;
    root.rotation.y = anim.prevYaw;

    var charApi = {
      update: update,
      setDressColor: setDressColor,
      setVisible: function (on) {
        visible = !!on;
        if (root) root.visible = visible;
      },
      triggerAction: triggerAction,
      setHeldFlowers: setHeldFlowers,
      getPosition: function () { return root ? root.position : null; },
      getGroup: function () { return root; },
      getMode: function () { return mode; },
      loadGLB: loadGLB
    };

    window.Character3D = charApi;
    g3d.setExternalCharacter(charApi);

    // Optional external GLB hook (only runs if explicitly set — zero 404 console spam)
    if (window.GARDEN_CHARACTER_GLB) {
      loadGLB(window.GARDEN_CHARACTER_GLB);
    }
  }

  if (window.Garden3D && window.Garden3D.isReady && window.Garden3D.isReady()) {
    attach(window.Garden3D);
  } else {
    document.addEventListener("garden3d:ready", function (e) {
      attach(e.detail || window.Garden3D);
    });
  }
})();