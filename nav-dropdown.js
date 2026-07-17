/**
 * wisepex — navbar mega-menu + mobile nav controller
 * Self-contained. No dependencies. Does not touch main.js.
 *
 * Desktop (>=901px): hover / focus reveals the mega panel; the parent
 *   label stays a real link to the silo hub. Caret button toggles too.
 * Mobile (<=900px): hamburger opens a glass panel; caret buttons drive
 *   accordion sub-menus; the parent label still links to the hub.
 *
 * The reveal animation itself lives in CSS — this only manages open
 * state, ARIA, hover-intent, viewport clamping and the pointer glow.
 */
(function () {
    'use strict';

    const navbar = document.querySelector('.navbar');
    if (!navbar) return;

    const toggle = document.getElementById('nav-toggle');
    const navMenu = document.getElementById('nav-menu');
    const items = Array.from(navbar.querySelectorAll('.nav-item--has-menu'));
    if (!items.length) return;

    const mqDesktop = window.matchMedia('(min-width: 901px)');
    const isDesktop = () => mqDesktop.matches;

    let openItem = null;
    let closeTimer = null;

    /* ---------- positioning (desktop): center under trigger, clamp ---------- */
    function positionMega(item) {
        const mega = item.querySelector('.nav-mega');
        const inner = mega && mega.querySelector('.nav-mega-inner');
        const group = item.querySelector('.nav-link-group');
        if (!mega || !inner || !group) return;

        mega.style.left = '0px';
        const navRect = navbar.getBoundingClientRect();
        const trigRect = group.getBoundingClientRect();
        const width = inner.offsetWidth;
        const margin = 16;

        let left = (trigRect.left + trigRect.width / 2) - navRect.left - width / 2;
        const minLeft = margin - navRect.left;
        const maxLeft = (window.innerWidth - margin - width) - navRect.left;
        if (maxLeft >= minLeft) {
            left = Math.min(Math.max(left, minLeft), maxLeft);
        }
        mega.style.left = left + 'px';
    }

    /* ---------- open / close helpers ---------- */
    function setItemOpen(item, open) {
        const caret = item.querySelector('.nav-caret');
        item.classList.toggle('is-open', open);
        if (caret) caret.setAttribute('aria-expanded', open ? 'true' : 'false');
        if (open && isDesktop()) positionMega(item);
    }

    function openOnly(item) {
        items.forEach((i) => { if (i !== item) setItemOpen(i, false); });
        setItemOpen(item, true);
        openItem = item;
    }

    function closeAll() {
        items.forEach((i) => setItemOpen(i, false));
        openItem = null;
    }

    /* ---------- per-item wiring ---------- */
    items.forEach((item) => {
        const caret = item.querySelector('.nav-caret');
        const inner = item.querySelector('.nav-mega-inner');

        /* desktop hover intent */
        item.addEventListener('mouseenter', () => {
            if (!isDesktop()) return;
            clearTimeout(closeTimer);
            openOnly(item);
        });

        item.addEventListener('mouseleave', () => {
            if (!isDesktop()) return;
            clearTimeout(closeTimer);
            closeTimer = setTimeout(() => {
                setItemOpen(item, false);
                if (openItem === item) openItem = null;
            }, 130);
        });

        /* keyboard: open while focus is anywhere inside the item */
        item.addEventListener('focusin', () => {
            if (!isDesktop()) return;
            clearTimeout(closeTimer);
            openOnly(item);
        });

        item.addEventListener('focusout', (e) => {
            if (!isDesktop()) return;
            if (!item.contains(e.relatedTarget)) {
                setItemOpen(item, false);
                if (openItem === item) openItem = null;
            }
        });

        /* caret = explicit toggle (works on touch + desktop) */
        if (caret) {
            caret.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                if (item.classList.contains('is-open')) {
                    setItemOpen(item, false);
                    if (openItem === item) openItem = null;
                } else {
                    openOnly(item);
                }
            });
        }

        /* pointer-tracking glow (desktop only, cheap) */
        if (inner) {
            item.addEventListener('mousemove', (e) => {
                if (!isDesktop()) return;
                const r = inner.getBoundingClientRect();
                inner.style.setProperty('--mx', (e.clientX - r.left) + 'px');
                inner.style.setProperty('--my', (e.clientY - r.top) + 'px');
            });
        }
    });

    /* ---------- close a mega when one of its links is used ---------- */
    navMenu.addEventListener('click', (e) => {
        const link = e.target.closest('a.nav-mega-item, a.nav-mega-hub');
        if (!link) return;
        closeAll();
        if (!isDesktop()) closeMobile();
    });

    /* ---------- mobile hamburger ---------- */
    function openMobile() {
        navbar.classList.add('is-open');
        if (toggle) {
            toggle.setAttribute('aria-expanded', 'true');
            toggle.setAttribute('aria-label', 'Menü schließen');
        }
    }

    function closeMobile() {
        navbar.classList.remove('is-open');
        if (toggle) {
            toggle.setAttribute('aria-expanded', 'false');
            toggle.setAttribute('aria-label', 'Menü öffnen');
        }
        closeAll();
    }

    if (toggle) {
        toggle.addEventListener('click', () => {
            if (navbar.classList.contains('is-open')) closeMobile();
            else openMobile();
        });
    }

    /* on mobile, tapping the hub label link navigates — collapse the panel */
    navMenu.addEventListener('click', (e) => {
        if (isDesktop()) return;
        const label = e.target.closest('a.nav-link');
        if (label) closeMobile();
    });

    /* ---------- global: outside click + Escape ---------- */
    document.addEventListener('click', (e) => {
        if (navbar.contains(e.target)) return;
        if (navbar.classList.contains('is-open')) closeMobile();
        else closeAll();
    });

    document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') return;
        if (openItem) {
            const caret = openItem.querySelector('.nav-caret');
            closeAll();
            if (caret) caret.focus();
        } else if (navbar.classList.contains('is-open')) {
            closeMobile();
            if (toggle) toggle.focus();
        }
    });

    /* ---------- resize / breakpoint changes ---------- */
    let resizeRaf = null;
    window.addEventListener('resize', () => {
        if (resizeRaf) cancelAnimationFrame(resizeRaf);
        resizeRaf = requestAnimationFrame(() => {
            if (isDesktop()) {
                navbar.classList.remove('is-open');
                if (toggle) {
                    toggle.setAttribute('aria-expanded', 'false');
                    toggle.setAttribute('aria-label', 'Menü öffnen');
                }
                if (openItem) positionMega(openItem);
            } else {
                closeAll();
            }
        });
    }, { passive: true });

    if (mqDesktop.addEventListener) {
        mqDesktop.addEventListener('change', () => {
            closeAll();
            navbar.classList.remove('is-open');
            if (toggle) {
                toggle.setAttribute('aria-expanded', 'false');
                toggle.setAttribute('aria-label', 'Menü öffnen');
            }
        });
    }
})();

/* ============================================================
   ACTIVE NAV LINKS  (silo-aware top level + exact-match submenu)
   Marks links active (blue, via aria-current="page") from the current path:
     Top-level labels (silo-aware — folder and all descendants):
       · "Leistungen"     → active on /leistungen/  and any /leistungen/* page
       · "Projektphasen"  → active on /projektphasen/ and any /projektphasen/* page
       · "Über uns"       → active only on its own page
     Mega-panel links (exact page match):
       · each submenu entry → active only on its own detail page
       · the hub link       → active only on the silo hub itself
   Derived from each link's own href, so it is base-path agnostic (works on
   localhost, staging subfolders and production alike) and needs no per-page
   markup. Purely cosmetic: it only toggles aria-current, never content — SEO
   and the shared main.js are untouched. It also clears any stale hardcoded
   aria-current so the highlight is always correct for the page being viewed.
   ============================================================ */
(function () {
    'use strict';

    function normalizePath(path) {
        // drop trailing "/index.html", then any ".html", then trailing slashes
        path = path.replace(/\/index\.html?$/i, '/').replace(/\.html?$/i, '');
        if (path.length > 1) path = path.replace(/\/+$/, '');
        return path || '/';
    }

    function applyActiveNav() {
        const menu = document.getElementById('nav-menu');
        if (!menu) return;

        const current = normalizePath(window.location.pathname);

        // ---- Top-level label links (silo-aware: folder + descendants) ----
        const links = menu.querySelectorAll(
            '.nav-item > a, .nav-item > .nav-link-group > a'
        );

        links.forEach((link) => {
            let base;
            try {
                base = normalizePath(new URL(link.href).pathname);
            } catch (err) {
                return;
            }
            // Ignore a hypothetical home/root label so it doesn't match everything.
            if (base === '/') {
                link.removeAttribute('aria-current');
                return;
            }

            // Exact page, or any page inside that folder/silo.
            const isActive = current === base || current.startsWith(base + '/');
            if (isActive) link.setAttribute('aria-current', 'page');
            else link.removeAttribute('aria-current');
        });

        // ---- Mega-panel links (exact page match only) ----
        // A submenu entry — and the "hub" overview link — is highlighted only on
        // its own URL, never on sibling or descendant pages. So on a detail page
        // the matching submenu entry goes blue, while the hub link does not.
        const megaLinks = menu.querySelectorAll('.nav-mega-item, .nav-mega-hub');

        megaLinks.forEach((link) => {
            let base;
            try {
                base = normalizePath(new URL(link.href).pathname);
            } catch (err) {
                return;
            }
            if (current === base) link.setAttribute('aria-current', 'page');
            else link.removeAttribute('aria-current');
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', applyActiveNav);
    } else {
        applyActiveNav();
    }
})();
