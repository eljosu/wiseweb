/* ============================================================
   components/scene-3d/scene-3d.js · wisepex
   ------------------------------------------------------------
   Self-contained, dependency-light Three.js accent — the vanilla
   replacement for a Spline/React embed. Drop it anywhere with:

     <div class="scene-3d-card__canvas" data-scene-3d></div>

   On-brand by default: a rotating wireframe "Daten-Kern" (data
   core) in wisepex blue with orbiting data nodes and an inner glow,
   so it reads as a sibling of the "Digitaler Zwilling" hero rather
   than a generic demo gem. Tunable via data-attributes:

     data-color="#320aff"   primary wire colour
     data-accent="#6b5cff"  node / glow colour
     data-detail="1"        icosphere subdivisions (0..2)

   Performance: Three.js is assumed already present (loaded once via
   CDN for the hero). The scene is created lazily when it scrolls
   near the viewport, pauses when it leaves, caps the pixel ratio,
   and falls back to a single static frame under prefers-reduced-
   motion. Pointer drag nudges the rotation for a tactile feel.
   ============================================================ */
(function () {
  "use strict";

  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function hexToInt(hex, fallback) {
    if (!hex) return fallback;
    const v = parseInt(hex.replace("#", ""), 16);
    return Number.isFinite(v) ? v : fallback;
  }

  function initScene3D(host) {
    if (host.dataset.sceneReady === "true") return;
    if (typeof THREE === "undefined") return; // no Three -> leave the CSS poster
    host.dataset.sceneReady = "true";

    const COLOR  = hexToInt(host.dataset.color,  0x320aff);
    const ACCENT = hexToInt(host.dataset.accent, 0x6b5cff);
    const DETAIL = Math.max(0, Math.min(2, parseInt(host.dataset.detail || "1", 10)));

    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    host.appendChild(canvas);

    let w = host.clientWidth || 1;
    let h = host.clientHeight || 1;

    const renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 100);
    camera.position.set(0, 0, 5.4);

    const group = new THREE.Group();
    scene.add(group);

    // --- Wireframe core ---
    const coreGeo = new THREE.IcosahedronGeometry(1.7, DETAIL);
    const wire = new THREE.LineSegments(
      new THREE.WireframeGeometry(coreGeo),
      new THREE.LineBasicMaterial({ color: COLOR, transparent: true, opacity: 0.55 })
    );
    group.add(wire);

    // --- Glow sprite at the vertices (data nodes) ---
    const sprite = makeGlow(ACCENT);
    const nodeGeo = new THREE.BufferGeometry();
    nodeGeo.setAttribute("position", coreGeo.getAttribute("position").clone());
    const nodes = new THREE.Points(nodeGeo, new THREE.PointsMaterial({
      size: 0.5, map: sprite, color: 0xffffff, transparent: true,
      opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true
    }));
    group.add(nodes);

    // --- Inner pulse ---
    const pulse = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, 24, 24),
      new THREE.MeshBasicMaterial({ color: ACCENT, transparent: true, opacity: 0.16 })
    );
    group.add(pulse);

    // --- Orbiting ring of points ---
    const ringN = 60, ringArr = new Float32Array(ringN * 3);
    for (let i = 0; i < ringN; i++) {
      const a = (i / ringN) * Math.PI * 2;
      ringArr[i * 3] = Math.cos(a) * 2.7;
      ringArr[i * 3 + 1] = Math.sin(a * 2) * 0.25;
      ringArr[i * 3 + 2] = Math.sin(a) * 2.7;
    }
    const ringGeo = new THREE.BufferGeometry();
    ringGeo.setAttribute("position", new THREE.BufferAttribute(ringArr, 3));
    const ring = new THREE.Points(ringGeo, new THREE.PointsMaterial({
      size: 0.13, map: sprite, color: COLOR, transparent: true,
      opacity: 0.8, depthWrite: false, sizeAttenuation: true
    }));
    ring.rotation.x = 0.5;
    group.add(ring);

    // --- Pointer drag (tactile nudge) ---
    let tX = 0.15, tY = 0.0, vX = 0, vY = 0;
    host.addEventListener("pointermove", function (e) {
      const r = host.getBoundingClientRect();
      tX = ((e.clientX - r.left) / r.width  - 0.5) * 1.1;
      tY = ((e.clientY - r.top)  / r.height - 0.5) * 1.1;
    }, { passive: true });
    host.addEventListener("pointerleave", function () { tX = 0.15; tY = 0.0; });

    const clock = new THREE.Clock();
    let raf = 0, running = false;

    function render() {
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      vX += ((tY * 0.6) - vX) * 0.05;
      vY += ((tX * 0.8) - vY) * 0.05;
      group.rotation.x += dt * 0.18 + vX * 0.04;
      group.rotation.y += dt * 0.26 + vY * 0.04;
      ring.rotation.y -= dt * 0.5;
      pulse.scale.setScalar(1 + Math.sin(t * 1.6) * 0.18);
      pulse.material.opacity = 0.12 + (Math.sin(t * 1.6) + 1) * 0.05;
      nodes.material.size = 0.46 + Math.sin(t * 2.2) * 0.06;
      renderer.render(scene, camera);
    }
    function loop() { if (!running) return; raf = requestAnimationFrame(loop); render(); }
    function start() { if (running || prefersReduced) return; running = true; clock.getDelta(); loop(); }
    function stop()  { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; }

    function resize() {
      w = host.clientWidth || 1; h = host.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h; camera.updateProjectionMatrix();
      render();
    }
    window.addEventListener("resize", resize);

    // pause when off-screen / tab hidden
    const vis = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { en.isIntersecting ? start() : stop(); });
    }, { rootMargin: "120px" });
    vis.observe(host);
    document.addEventListener("visibilitychange", function () {
      document.hidden ? stop() : start();
    });

    render();             // one frame immediately (and the only frame if reduced-motion)
    if (!prefersReduced) start();
  }

  function makeGlow(colorInt) {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const ctx = c.getContext("2d");
    const r = (colorInt >> 16) & 255, g = (colorInt >> 8) & 255, b = colorInt & 255;
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0.0, "rgba(255,255,255,1)");
    grad.addColorStop(0.35, "rgba(" + r + "," + g + "," + b + ",0.85)");
    grad.addColorStop(1.0, "rgba(" + r + "," + g + "," + b + ",0)");
    ctx.fillStyle = grad; ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.Texture(c); tex.needsUpdate = true; return tex;
  }

  // Lazy auto-init: only build the scene once it nears the viewport.
  function boot() {
    const hosts = document.querySelectorAll("[data-scene-3d]");
    if (!hosts.length) return;
    const lazy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { initScene3D(en.target); lazy.unobserve(en.target); }
      });
    }, { rootMargin: "200px" });
    hosts.forEach(function (el) { lazy.observe(el); });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else { boot(); }
})();
