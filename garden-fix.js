(function () {
  "use strict";

  function patchSvgDimensions() {
    const needsVhFallback = !window.CSS || !CSS.supports("height", "1dvh");
    const svgs = document.querySelectorAll(".tulip-svg");

    svgs.forEach((svg) => {
      const vb = svg.getAttribute("viewBox");
      if (vb && (!svg.getAttribute("width") || !svg.getAttribute("height"))) {
        const parts = vb.trim().split(/[\s,]+/).map(Number);
        if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
          svg.setAttribute("width", String(parts[2]));
          svg.setAttribute("height", String(parts[3]));
        }
      }
    });

    if (needsVhFallback) {
      document.querySelectorAll(".tulip-slot").forEach((slot) => {
        const st = slot.getAttribute("style");
        if (st && st.indexOf("dvh") !== -1) {
          slot.setAttribute("style", st.replace(/dvh/g, "vh"));
        }
      });
    }
  }

  function watchGarden() {
    const scene2 = document.getElementById("scene-2");
    if (!scene2) return;

    const back = document.getElementById("tulips-back");
    const front = document.getElementById("tulips-front");
    const mountTargets = [back, front].filter(Boolean);

    if (mountTargets.length) {
      const domObs = new MutationObserver(() => patchSvgDimensions());
      mountTargets.forEach((el) => domObs.observe(el, { childList: true, subtree: true }));
    }

    let fallbackTimer = 0;
    const syncSceneState = () => {
      patchSvgDimensions();
      window.clearTimeout(fallbackTimer);
      if (scene2.classList.contains("is-active")) {
        fallbackTimer = window.setTimeout(() => {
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