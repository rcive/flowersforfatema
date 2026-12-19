(function () {
  "use strict";

  function patchSvgDimensions() {
    const needsVhFallback = !window.CSS || !CSS.supports("height", "1dvh");
    const svgs = document.querySelectorAll(".tulip-svg:not([data-gf-sized])");

    svgs.forEach((svg) => {
      const vb = svg.getAttribute("viewBox");
      if (vb && (!svg.getAttribute("width") || !svg.getAttribute("height"))) {
        const parts = vb.trim().split(/[\s,]+/).map(Number);
        if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
          svg.setAttribute("width", String(parts[2]));
          svg.setAttribute("height", String(parts[3]));
        }
      }
      svg.setAttribute("data-gf-sized", "1");
    });

    if (needsVhFallback) {
      document.querySelectorAll(".tulip-slot:not([data-gf-vh])").forEach((slot) => {
        const st = slot.getAttribute("style");
        if (st && st.indexOf("dvh") !== -1) {
          slot.setAttribute("style", st.replace(/dvh/g, "vh"));
        }
        slot.setAttribute("data-gf-vh", "1");
      });
    }
  }

  function watchGarden() {
    const scene2 = document.getElementById("scene-2");
    if (!scene2) return;

    const back = document.getElementById("tulips-back");
    const front = document.getElementById("tulips-front");
    const mountTargets = [back, front].filter(Boolean);

    let scheduled = false;
    const schedulePatch = () => {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(() => {
        scheduled = false;
        patchSvgDimensions();
      });
    };

    if (mountTargets.length) {
      const domObs = new MutationObserver(schedulePatch);
      mountTargets.forEach((el) => domObs.observe(el, { childList: true }));
    }

    let fallbackTimer = 0;
    const syncSceneState = () => {
      schedulePatch();
      clearTimeout(fallbackTimer);
      if (scene2.classList.contains("is-active")) {
        fallbackTimer = setTimeout(() => {
          scene2.classList.add("gf-force-visible");
        }, 1200);
      } else {
        scene2.classList.remove("gf-force-visible");
      }
    };

    const sceneObs = new MutationObserver(syncSceneState);
    sceneObs.observe(scene2, { attributes: true, attributeFilter: ["class"] });
    syncSceneState();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", watchGarden);
  } else {
    watchGarden();
  }
})();
