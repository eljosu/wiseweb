/* ============================================================
   components/scene-3d/spotlight.js · wisepex
   ------------------------------------------------------------
   Vanilla replacement for the Framer-Motion "Spotlight": a
   cursor-following glow plus an optional 3D tilt, both driven by
   CSS custom properties (no per-frame layout, no dependencies).

   Opt in from markup:
     <article class="feature-card" data-spotlight>...</article>     -> glow
     <article class="feature-card" data-spotlight data-tilt>...</>   -> glow + tilt
     <a class="btn btn-primary" data-magnetic>...</a>                -> magnetic CTA

   Respect: disabled entirely for coarse pointers (touch) and for
   users who prefer reduced motion. Pointer tracking is throttled to
   one rAF per frame; everything reads/writes only CSS variables and
   transforms, so it stays off the layout/paint hot path.
   ============================================================ */
(function () {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer  = window.matchMedia("(pointer: fine)").matches;
  if (reduceMotion || !finePointer) return; // graceful no-op on touch / reduced-motion

  /* ---------- Spotlight (+ optional tilt) ---------- */
  function initSpotlight(el) {
    if (el.dataset.spotReady === "true") return;
    el.dataset.spotReady = "true";
    el.classList.add("has-spotlight");

    const tilt = el.hasAttribute("data-tilt");
    const maxTilt = parseFloat(el.dataset.tilt) || 6; // degrees
    let raf = 0, px = 0, py = 0, inside = false;

    function apply() {
      raf = 0;
      const r = el.getBoundingClientRect();
      const x = px - r.left;
      const y = py - r.top;
      el.style.setProperty("--spot-x", x + "px");
      el.style.setProperty("--spot-y", y + "px");
      if (tilt) {
        const nx = (x / r.width)  - 0.5;   // -0.5 .. 0.5
        const ny = (y / r.height) - 0.5;
        el.style.setProperty("--rx", (-ny * maxTilt).toFixed(2) + "deg");
        el.style.setProperty("--ry", ( nx * maxTilt).toFixed(2) + "deg");
      }
    }

    el.addEventListener("pointermove", function (e) {
      px = e.clientX; py = e.clientY;
      if (!raf) raf = requestAnimationFrame(apply);
    }, { passive: true });

    el.addEventListener("pointerenter", function () {
      inside = true;
      el.style.setProperty("--spot-opacity", "1");
      if (tilt) el.classList.add("is-tilting");
    });

    el.addEventListener("pointerleave", function () {
      inside = false;
      el.style.setProperty("--spot-opacity", "0");
      if (tilt) {
        el.classList.remove("is-tilting");
        el.style.setProperty("--rx", "0deg");
        el.style.setProperty("--ry", "0deg");
      }
    });

    void inside; // (kept for readability; state lives in CSS vars)
  }

  /* ---------- Magnetic CTA ---------- */
  function initMagnetic(el) {
    if (el.dataset.magReady === "true") return;
    el.dataset.magReady = "true";
    const strength = parseFloat(el.dataset.magnetic) || 0.32;
    let raf = 0, px = 0, py = 0;

    function apply() {
      raf = 0;
      const r = el.getBoundingClientRect();
      const x = (px - (r.left + r.width / 2)) * strength;
      const y = (py - (r.top + r.height / 2)) * strength;
      el.style.setProperty("--mag-x", x.toFixed(1) + "px");
      el.style.setProperty("--mag-y", y.toFixed(1) + "px");
    }

    el.addEventListener("pointermove", function (e) {
      px = e.clientX; py = e.clientY;
      if (!raf) raf = requestAnimationFrame(apply);
    }, { passive: true });

    el.addEventListener("pointerleave", function () {
      el.style.setProperty("--mag-x", "0px");
      el.style.setProperty("--mag-y", "0px");
    });
  }

  function boot() {
    document.querySelectorAll("[data-spotlight]").forEach(initSpotlight);
    document.querySelectorAll("[data-magnetic]").forEach(initMagnetic);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
