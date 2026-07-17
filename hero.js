/* ============================================================
   hero.js · wisepex — "Digitaler Zwilling" (shared engine)
   ------------------------------------------------------------
   A single procedural Three.js scene reused across the whole
   site. Each page picks its behaviour through the stage tag:

       <div class="hero-stage" data-variant="twin|calm|phases|cloud">

   - twin   (home)          : self-constructs + scanning sweep + data.
   - calm   (kontakt)       : the twin at rest — faint and slow.
   - phases (projektphasen) : comes alive (brightens) with scroll.
   - cloud  (über uns)      : a point cloud that converges into shape.

   Performance contract (unchanged):
     · the blueprint SVG poster is the LCP and the universal fallback.
     · WebGL canvas is deferred to idle and cross-fades over the poster.
     · desktop + fine pointer  -> WebGL
       mobile / save-data       -> looping video
       reduced-motion / no-GL   -> static poster
     · rAF pauses off-hero and when the tab is hidden.

   This rewrite keeps the exact DOM contract and variant system but
   elevates the cinematography: a "drone arrival" camera intro, a
   slow architectural breathing, additive bloom-like data glow and a
   re-timed reveal so the structure feels assembled rather than shown.
   ============================================================ */
   (function () {
    "use strict";
  
    const stage = document.getElementById("hero-stage");
    if (!stage) return;
    const canvas = document.getElementById("hero-canvas");
    const poster = document.getElementById("hero-poster");
    const video  = document.getElementById("hero-video");
    const scroller = document.querySelector(".scroll-wrapper");
    const variant = stage.getAttribute("data-variant") || "twin";
  
    const mq = (q) => window.matchMedia(q).matches;
    const reduceMotion = mq("(prefers-reduced-motion: reduce)");
    const coarse = mq("(pointer: coarse)");
    const isMobile = coarse || window.innerWidth < 768;
    const saveData = navigator.connection && navigator.connection.saveData;
  
    const BUILD_CLIP_START = "inset(100% 0 0 0)";
    const BUILD_CLIP_END = "inset(0% 0 0 0)";
    const BUILD_DURATION = 2.1;
  
    function setBuildClip(el, value) {
      if (!el) return;
      el.style.clipPath = value;
      el.style.webkitClipPath = value;
    }
  
    function revealBuildUp(el, duration) {
      if (!el) return;
      if (reduceMotion) {
        setBuildClip(el, BUILD_CLIP_END);
        return;
      }
      setBuildClip(el, BUILD_CLIP_START);
      el.classList.remove("hero-build-reveal");
      const dur = duration || BUILD_DURATION;
      const G = typeof gsap !== "undefined" ? gsap : null;
      if (G) {
        G.killTweensOf(el);
        G.fromTo(el,
          { clipPath: BUILD_CLIP_START, webkitClipPath: BUILD_CLIP_START },
          { clipPath: BUILD_CLIP_END, webkitClipPath: BUILD_CLIP_END, duration: dur, ease: "power2.out" }
        );
      } else {
        el.style.animationDuration = dur + "s";
        el.classList.add("hero-build-reveal");
      }
    }
  
    function posterOnly() {
      if (canvas) canvas.style.display = "none";
      if (video)  video.style.display  = "none";
      if (poster) {
        poster.style.opacity = "1";
        poster.style.visibility = "visible";
        revealBuildUp(poster, BUILD_DURATION);
      }
    }
    function useVideo() {
      if (!video || !video.querySelector("source")) { posterOnly(); return; }
      if (canvas) canvas.style.display = "none";
      if (poster) {
        poster.style.opacity = "1";
        poster.style.visibility = "visible";
      }
      video.style.display = "block";
      video.addEventListener("error", posterOnly, { once: true });
      video.addEventListener("canplay", function () {
        if (poster) poster.style.visibility = "hidden";
        revealBuildUp(video, BUILD_DURATION);
        video.play().catch(function () { /* autoplay blocked: poster stays */ });
      }, { once: true });
      video.preload = "auto";
      video.load();
    }
  
    const hasWebGL = (function () {
      try {
        const c = document.createElement("canvas");
        return !!(window.WebGLRenderingContext &&
          (c.getContext("webgl") || c.getContext("experimental-webgl")));
      } catch (e) { return false; }
    })();
  
    if (reduceMotion || !hasWebGL)  { posterOnly(); return; }
    if (isMobile || saveData)       { useVideo();   return; }
    if (typeof THREE === "undefined") { posterOnly(); return; }
  
    const idle = window.requestIdleCallback || function (fn) { return setTimeout(fn, 1); };
    idle(function () { try { initScene(); } catch (e) { posterOnly(); } }, { timeout: 1400 });
  
    // ============================================================
    function initScene() {
      const BLUE   = 0x320aff;
      const PURPLE = 0x6b5cff;
      const FOG    = 0xe9f0fd;
      const G = (typeof gsap !== "undefined") ? gsap : null;
  
      const renderer = new THREE.WebGLRenderer({
        canvas: canvas, antialias: true, alpha: true, powerPreference: "high-performance"
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setClearColor(0x000000, 0);
  
      const scene = new THREE.Scene();
      scene.fog = new THREE.Fog(FOG, 34, 96);
  
      const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 320);
      const camBase = new THREE.Vector3(26, 20, 30);
      // Cinematic "arrival": start higher, wider and rolled-back, then settle.
      const camStart = new THREE.Vector3(46, 40, 60);
      camera.position.copy(camStart);
  
      const root = new THREE.Group();
      root.position.y = -6;
      scene.add(root);
  
      // breathing wrapper (very slow vertical float of the whole twin)
      const breathe = new THREE.Group();
      root.add(breathe);
  
      // ---------- Blueprint floor (two grids for depth) ----------
      const grid = new THREE.GridHelper(86, 43, BLUE, BLUE);
      grid.material.transparent = true;
      grid.material.opacity = 0.0;
      grid.material.depthWrite = false;
      breathe.add(grid);
  
      const gridFine = new THREE.GridHelper(86, 86, PURPLE, PURPLE);
      gridFine.material.transparent = true;
      gridFine.material.opacity = 0.0;
      gridFine.material.depthWrite = false;
      gridFine.position.y = 0.02;
      breathe.add(gridFine);
  
      // ---------- Building masses [x0,z0,x1,z1,h,floors,color] ----------
      const masses = [
        [-3, -3,  3,  3, 16, 9, BLUE],
        [ 3, -2,  9,  3, 10, 6, BLUE],
        [-9, -2, -3,  3,  8, 5, BLUE],
        [-2,  3,  4,  7,  6, 4, PURPLE]
      ];
      const massMeshes = [];
      const nodePositions = [];
      const edgeSegments = []; // [Vector3 a, Vector3 b] for cloud sampling
  
      function buildMass(x0, z0, x1, z1, h, floors, color) {
        const verts = [];
        const cs = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
        for (let i = 0; i < 4; i++) {
          const a = new THREE.Vector3(cs[i][0], 0, cs[i][1]);
          const b = new THREE.Vector3(cs[i][0], h, cs[i][1]);
          verts.push(a.x, a.y, a.z, b.x, b.y, b.z);
          edgeSegments.push([a, b]);
          nodePositions.push(b.clone());
        }
        for (let f = 0; f <= floors; f++) {
          const y = (h * f) / floors;
          for (let k = 0; k < 4; k++) {
            const a = new THREE.Vector3(cs[k][0], y, cs[k][1]);
            const b = new THREE.Vector3(cs[(k + 1) % 4][0], y, cs[(k + 1) % 4][1]);
            verts.push(a.x, a.y, a.z, b.x, b.y, b.z);
            edgeSegments.push([a, b]);
          }
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
        const m = new THREE.LineBasicMaterial({ color: color, transparent: true, opacity: 0.0, fog: true });
        const mesh = new THREE.LineSegments(g, m);
        mesh.scale.y = (variant === "phases" || variant === "cloud") ? 1 : 0.001;
        mesh.userData.color = color;
        breathe.add(mesh);
        massMeshes.push(mesh);
      }
      masses.forEach(function (p) { buildMass.apply(null, p); });
  
      // ---------- Shared glow sprite ----------
      const sprite = makeGlowTexture();
  
      // ---------- Data nodes ----------
      const nodeArr = [];
      nodePositions.forEach(function (v) { nodeArr.push(v.x, v.y, v.z); });
      for (let f = 0; f < 9; f++) { const y = (16 * f) / 8; nodeArr.push(3, y, 3, -3, y, -3); }
      const nodeGeo = new THREE.BufferGeometry();
      nodeGeo.setAttribute("position", new THREE.Float32BufferAttribute(nodeArr, 3));
      const nodeMat = new THREE.PointsMaterial({
        size: 0.85, map: sprite, color: 0x4a2bff, transparent: true,
        opacity: 0.0, depthWrite: false, sizeAttenuation: true
      });
      const nodes = new THREE.Points(nodeGeo, nodeMat);
      breathe.add(nodes);
  
      // ---------- Data travelers (rising packets) ----------
      const travCount = (variant === "calm" || variant === "cloud") ? 0 : 6;
      let travelers = null, travGeo = null, travMat = null;
      const travState = [];
      if (travCount) {
        travGeo = new THREE.BufferGeometry();
        const travPos = new Float32Array(travCount * 3);
        const edges = [[3, 3], [-3, -3], [3, -3], [-3, 3], [0, 0], [9, 3]];
        for (let i = 0; i < travCount; i++) {
          const e = edges[i % edges.length];
          travState.push({ x: e[0], z: e[1], y: Math.random() * 16, spd: 2.2 + Math.random() * 2.2 });
          travPos[i * 3] = e[0]; travPos[i * 3 + 1] = travState[i].y; travPos[i * 3 + 2] = e[1];
        }
        travGeo.setAttribute("position", new THREE.BufferAttribute(travPos, 3));
        travMat = new THREE.PointsMaterial({
          size: 1.6, map: sprite, color: 0xffffff, transparent: true,
          opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true
        });
        travelers = new THREE.Points(travGeo, travMat);
        breathe.add(travelers);
      }
  
      // ---------- Scanning sweep (twin only) ----------
      let sweep = null, sweepMat = null;
      if (variant === "twin") {
        const sweepGeo = new THREE.BufferGeometry();
        sweepGeo.setAttribute("position", new THREE.Float32BufferAttribute(
          [-3.4, 0, -3.4, 3.4, 0, -3.4, 3.4, 0, 3.4, -3.4, 0, 3.4, -3.4, 0, -3.4], 3));
        sweepMat = new THREE.LineBasicMaterial({ color: PURPLE, transparent: true, opacity: 0 });
        sweep = new THREE.Line(sweepGeo, sweepMat);
        breathe.add(sweep);
      }
  
      // ---------- Convergence cloud (cloud only) ----------
      let cloud = null, cloudGeo = null, cloudMat = null, cloudStart = null, cloudTarget = null, cloudT = 0;
      if (variant === "cloud") {
        const COUNT = 620;
        cloudTarget = new Float32Array(COUNT * 3);
        cloudStart  = new Float32Array(COUNT * 3);
        const segN = edgeSegments.length;
        for (let i = 0; i < COUNT; i++) {
          const seg = edgeSegments[Math.floor(Math.random() * segN)];
          const t = Math.random();
          cloudTarget[i * 3]     = seg[0].x + (seg[1].x - seg[0].x) * t;
          cloudTarget[i * 3 + 1] = seg[0].y + (seg[1].y - seg[0].y) * t;
          cloudTarget[i * 3 + 2] = seg[0].z + (seg[1].z - seg[0].z) * t;
          const r = 28 + Math.random() * 20, a = Math.random() * Math.PI * 2, b = Math.acos(2 * Math.random() - 1);
          cloudStart[i * 3]     = r * Math.sin(b) * Math.cos(a);
          cloudStart[i * 3 + 1] = 4 + r * Math.cos(b) * 0.45;
          cloudStart[i * 3 + 2] = r * Math.sin(b) * Math.sin(a);
        }
        const pos = new Float32Array(cloudStart);
        cloudGeo = new THREE.BufferGeometry();
        cloudGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
        cloudMat = new THREE.PointsMaterial({
          size: 0.66, map: sprite, color: 0x4a2bff, transparent: true,
          opacity: 0.0, depthWrite: false, sizeAttenuation: true
        });
        cloud = new THREE.Points(cloudGeo, cloudMat);
        breathe.add(cloud);
      }
  
      // ---------- Per-variant config ----------
      const cfg = ({
        twin:   { rot: 0.060, lineOp: 0.62, nodeOp: 0.90, gridOp: 0.20, fadeMin: 0.0 },
        calm:   { rot: 0.024, lineOp: 0.50, nodeOp: 0.62, gridOp: 0.20, fadeMin: 0.0 },
        phases: { rot: 0.040, lineOp: 0.50, nodeOp: 0.62, gridOp: 0.20, fadeMin: 0.0 },
        cloud:  { rot: 0.045, lineOp: 0.34, nodeOp: 0.00, gridOp: 0.22, fadeMin: 0.0 }
      })[variant] || { rot: 0.05, lineOp: 0.6, nodeOp: 0.9, gridOp: 0.20, fadeMin: 0.0 };
  
      // ---------- Reveal (the cinematic moment) ----------
      function reveal() {
        const buildDur = variant === "calm" ? 2.4 : BUILD_DURATION;
  
        if (poster) poster.style.visibility = "hidden";
        canvas.style.opacity = "1";
        revealBuildUp(canvas, buildDur);
  
        // Camera drone-arrival on every variant (settles to base).
        if (G) {
          G.to(camera.position, {
            x: camBase.x, y: camBase.y, z: camBase.z,
            duration: variant === "calm" ? 3.0 : 2.4,
            ease: "expo.out"
          });
          G.to([grid.material, gridFine.material], {
            opacity: cfg.gridOp, duration: 1.6, delay: 0.2,
            stagger: 0.0
          });
          gridFine.material.opacity = 0; // keep fine grid subtler
          G.to(gridFine.material, { opacity: cfg.gridOp * 0.6, duration: 1.6, delay: 0.2 });
        } else {
          camera.position.copy(camBase);
          grid.material.opacity = cfg.gridOp;
          gridFine.material.opacity = cfg.gridOp * 0.6;
        }
  
        if (variant === "twin" || variant === "calm") {
          const cap = cfg.lineOp;
          if (G) {
            G.to(massMeshes.map(function (m) { return m.scale; }), {
              y: 1, duration: variant === "calm" ? 2.2 : 1.6, ease: "expo.out", stagger: 0.16
            });
            massMeshes.forEach(function (m, i) {
              G.to(m.material, {
                opacity: m.userData.color === PURPLE ? cap * 0.85 : cap,
                duration: 1.3, delay: 0.12 + i * 0.16
              });
            });
            G.to(nodeMat, { opacity: cfg.nodeOp, duration: 1.3, delay: 1.05 });
            if (travMat) G.to(travMat, { opacity: 0.95, duration: 1.0, delay: 1.35 });
            if (sweep) {
              G.fromTo(sweep.position, { y: 0 }, { y: 16, duration: 1.7, delay: 1.15, ease: "power1.inOut" });
              G.fromTo(sweepMat, { opacity: 0 }, {
                opacity: 0.55, duration: 0.4, delay: 1.15,
                onComplete: function () { G.to(sweepMat, { opacity: 0, duration: 1.2 }); }
              });
            }
          } else {
            massMeshes.forEach(function (m) {
              m.scale.y = 1; m.material.opacity = m.userData.color === PURPLE ? cap * 0.85 : cap;
            });
            nodeMat.opacity = cfg.nodeOp; if (travMat) travMat.opacity = 0.95;
          }
        } else if (variant === "phases") {
          massMeshes.forEach(function (m) { m.material.opacity = cfg.lineOp; });
          applyPhasesScroll();
        } else if (variant === "cloud") {
          const cap = cfg.lineOp;
          if (G) {
            massMeshes.forEach(function (m) { G.to(m.material, { opacity: cap, duration: 2.2, delay: 0.9 }); });
            G.to(cloudMat, { opacity: 0.9, duration: 1.1 });
          } else {
            massMeshes.forEach(function (m) { m.material.opacity = cap; });
            cloudMat.opacity = 0.9;
          }
        }
      }
  
      // ---------- Scroll reactivity for 'phases' ----------
      function phasesProgress() {
        const top = scroller ? scroller.scrollTop : window.scrollY;
        return Math.min(Math.max(top / (window.innerHeight * 1.1), 0), 1);
      }
      function applyPhasesScroll() {
        const rp = phasesProgress();
        const cap = cfg.lineOp + rp * 0.45;
        massMeshes.forEach(function (m) {
          m.material.opacity = (m.userData.color === PURPLE ? cap * 0.85 : cap);
        });
        nodeMat.opacity = cfg.nodeOp + rp * (0.9 - cfg.nodeOp);
      }
  
      // ---------- Loop ----------
      let mouseX = 0, mouseY = 0, tX = 0, tY = 0;
      window.addEventListener("pointermove", function (e) {
        tX = (e.clientX / window.innerWidth - 0.5);
        tY = (e.clientY / window.innerHeight - 0.5);
      }, { passive: true });
  
      const clock = new THREE.Clock();
      let running = true, firstFrame = false;
      const heroSection = stage.closest(".hero");
      let heroVisible = true;
  
      function updateRunning() {
        const run = heroVisible && !document.hidden;
        if (run && !running) { running = true; clock.getDelta(); frame(); }
        else if (!run) running = false;
      }
  
      if (heroSection && "IntersectionObserver" in window) {
        const io = new IntersectionObserver(function (entries) {
          heroVisible = entries[0].isIntersecting;
          updateRunning();
        }, { threshold: 0, root: scroller || null, rootMargin: "1px 0px" });
        io.observe(heroSection);
      }
  
      function resize() {
        const w = stage.clientWidth || window.innerWidth;
        const h = stage.clientHeight || window.innerHeight;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      }
      window.addEventListener("resize", resize);
      resize();
  
      function frame() {
        if (!running) return;
        requestAnimationFrame(frame);
        const dt = Math.min(clock.getDelta(), 0.05);
        const t = clock.elapsedTime;
  
        breathe.rotation.y += dt * (cfg.rot || 0.05);
        // slow architectural breathing — float + micro-scale
        breathe.position.y = Math.sin(t * 0.6) * 0.35;
        const bs = 1 + Math.sin(t * 0.45) * 0.006;
        breathe.scale.set(bs, bs, bs);
  
        mouseX += (tX - mouseX) * 0.045;
        mouseY += (tY - mouseY) * 0.045;
        camera.position.x += (mouseX * 8 - (camera.position.x - camBase.x)) * 0.02;
        camera.position.y += (-mouseY * 6 - (camera.position.y - camBase.y)) * 0.02;
        camera.lookAt(0, 2, 0);
  
        if (variant !== "cloud") nodeMat.size = 0.78 + Math.sin(t * 2.0) * 0.12;
  
        if (travelers) {
          const arr = travGeo.attributes.position.array;
          for (let i = 0; i < travCount; i++) {
            const s = travState[i]; s.y += s.spd * dt; if (s.y > 16.5) s.y = 0;
            arr[i * 3 + 1] = s.y;
          }
          travGeo.attributes.position.needsUpdate = true;
          if (travMat.opacity > 0) travMat.size = 1.5 + Math.sin(t * 3.0) * 0.35;
        }
  
        if (variant === "cloud" && cloudT < 1) {
          cloudT = Math.min(1, cloudT + dt * 0.40);
          const e = 1 - Math.pow(1 - cloudT, 3); // easeOutCubic
          const arr = cloudGeo.attributes.position.array;
          for (let i = 0; i < arr.length; i++) {
            arr[i] = cloudStart[i] + (cloudTarget[i] - cloudStart[i]) * e;
          }
          cloudGeo.attributes.position.needsUpdate = true;
        }
  
        renderer.render(scene, camera);
        if (!firstFrame) { firstFrame = true; reveal(); }
      }
      frame();
  
      // ---------- Scroll: phases line intensity only ----------
      function onScroll() {
        if (variant === "phases") applyPhasesScroll();
      }
      if (variant === "phases") {
        (scroller || window).addEventListener("scroll", onScroll, { passive: true });
      }
      document.addEventListener("visibilitychange", updateRunning);
    }
  
    function makeGlowTexture() {
      const s = 64;
      const c = document.createElement("canvas");
      c.width = c.height = s;
      const ctx = c.getContext("2d");
      const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
      g.addColorStop(0.0, "rgba(255,255,255,1)");
      g.addColorStop(0.3, "rgba(120,90,255,0.9)");
      g.addColorStop(1.0, "rgba(50,10,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, s, s);
      const tex = new THREE.Texture(c);
      tex.needsUpdate = true;
      return tex;
    }
  })();