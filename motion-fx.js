/* ============================================================
   motion-fx.js · wisepex — premium scroll/interaction layer
   GSAP-powered (single animation engine across the whole site).
   Replaces the previous Motion (motion.dev) build so Leistungen
   detail pages no longer load TWO animation libraries.

   Requires (loaded BEFORE this file, with defer):
     · gsap.min.js   · ScrollTrigger.min.js

   Same public contract — no HTML/CSS markup changes:
     [data-reveal] · [data-reveal-group] · [data-parallax] · .hero-copy
     .feature-card / .lebenszyklus-card get ".show" (legacy hover hook)

   Progressive enhancement preserved: content is only hidden while
   <html> carries `.js-motion`. If GSAP is missing, we drop that
   class so plain CSS shows everything. Scroller = window/body.
   ============================================================ */
(function () {
  "use strict";

  if ("scrollRestoration" in history) {
    history.scrollRestoration = "manual";
  }
  if (!window.location.hash) {
    window.scrollTo(0, 0);
  }

  var html = document.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function revealAllStatic() {
    document.querySelectorAll("[data-reveal]").forEach(function (el) {
      el.style.opacity = "1";
      el.style.transform = "none";
      el.style.filter = "none";
    });
    document.querySelectorAll(".feature-card, .lebenszyklus-card")
      .forEach(function (el) { el.classList.add("show"); });
  }

  function ready(fn) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", fn);
    } else { fn(); }
  }

  // Reduced motion → static, no engine.
  if (reduce) { revealAllStatic(); return; }

  // GSAP missing → never trap content hidden; let CSS show everything.
  if (typeof gsap === "undefined" || typeof ScrollTrigger === "undefined") {
    html.classList.remove("js-motion");
    revealAllStatic();
    return;
  }

  ready(boot);

  function boot() {
    if (window.__wisepexScroll) {
      window.__wisepexScroll.initScrollRestoration();
    } else {
      if ("scrollRestoration" in history) history.scrollRestoration = "manual";
      if (typeof ScrollTrigger !== "undefined") ScrollTrigger.clearScrollMemory("manual");
    }

    gsap.registerPlugin(ScrollTrigger);

    var EASE = "power3.out";      // ≈ cubic-bezier(0.19,0.8,0.22,1)
    var BLUR_FROM = "blur(7px)";
    var BLUR_TO = "blur(0px)";

    // After a reveal: hand styling back to CSS (clear the inline props GSAP
    // set, otherwise the class-based 3D tilt/hover can't take over) and lock
    // visibility via .is-revealed (the CSS keeps it shown).
    function settle(el) {
      gsap.set(el, { clearProps: "transform,filter,opacity,willChange" });
      el.classList.add("is-revealed", "show");
    }

    /* ---------- 1. Scroll reveals ---------- */
    var grouped = new Set();

    // Grouped staggers first, so their children aren't double-bound below.
    document.querySelectorAll("[data-reveal-group]").forEach(function (group) {
      var items = group.querySelectorAll(":scope [data-reveal]");
      if (!items.length) return;
      items.forEach(function (i) { grouped.add(i); });

      gsap.set(items, { opacity: 0, y: 28, filter: BLUR_FROM,
        willChange: "transform,filter,opacity" });

      ScrollTrigger.create({
        trigger: group, start: "top 92%", once: true,
        onEnter: function () {
          gsap.to(items, {
            opacity: 1, y: 0, filter: BLUR_TO,
            duration: 0.85, ease: EASE, stagger: 0.12,
            onComplete: function () { items.forEach(settle); }
          });
        }
      });
    });

    // Standalone reveals (batched for performance).
    var singles = Array.prototype.filter.call(
      document.querySelectorAll("[data-reveal]"),
      function (el) { return !grouped.has(el); }
    );

    if (singles.length) {
      singles.forEach(function (el) {
        var dist = parseFloat(el.dataset.reveal) || 30;
        gsap.set(el, { opacity: 0, y: dist, filter: BLUR_FROM,
          willChange: "transform,filter,opacity" });
      });

      ScrollTrigger.batch(singles, {
        start: "top 94%", once: true,
        onEnter: function (batch) {
          gsap.to(batch, {
            opacity: 1, y: 0, filter: BLUR_TO,
            duration: 0.9, ease: EASE, stagger: 0.06,
            onComplete: function () { batch.forEach(settle); }
          });
        }
      });
    }

    /* ---------- 2. Parallax on card imagery ---------- */
    document.querySelectorAll("[data-parallax]").forEach(function (img) {
      var amt = parseFloat(img.dataset.parallax) || 26;
      gsap.fromTo(img, { y: amt }, {
        y: -amt, ease: "none",
        scrollTrigger: { trigger: img, start: "top bottom",
          end: "bottom top", scrub: true }
      });
    });

    /* ---------- 3. Hero copy: gentle parallax on scroll ----------
       Keep ONLY if main.js does not already parallax .hero-copy on
       this page (see acceptance check #5). */
    var heroCopy = document.querySelector(".hero-copy");
    if (heroCopy) {
      gsap.to(heroCopy, {
        y: -40, opacity: 0.85, ease: "none",
        scrollTrigger: { trigger: heroCopy, start: "top top",
          end: "bottom top", scrub: true }
      });
    }

    if (window.__wisepexScroll) {
      window.__wisepexScroll.refreshScrollTriggers();
    } else {
      ScrollTrigger.refresh();
      if (!window.location.hash) window.scrollTo(0, 0);
    }
  }
})();
