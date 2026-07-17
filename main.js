/* Early scroll reset — runs synchronously when this file loads (before DOMContentLoaded). */
(function () {
    'use strict';
    if ('scrollRestoration' in history) {
        history.scrollRestoration = 'manual';
    }
    if (!window.location.hash) {
        window.scrollTo(0, 0);
    }
})();

/**
 * wisepex homepage — Three.js hero background, GSAP animations, interactions
 */

(function () {
    'use strict';

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ========== SCROLL RESTORATION (GSAP + browser) ========== */
    function initScrollRestoration() {
        if ('scrollRestoration' in history) {
            history.scrollRestoration = 'manual';
        }
        if (typeof ScrollTrigger !== 'undefined') {
            ScrollTrigger.clearScrollMemory('manual');
        }
    }

    function ensureTopUnlessHash() {
        if (window.location.hash) return;
        if ((window.scrollY || window.pageYOffset || 0) !== 0) {
            window.scrollTo(0, 0);
        }
    }

    function refreshScrollTriggers() {
        if (typeof ScrollTrigger === 'undefined') return;
        ScrollTrigger.refresh();
        requestAnimationFrame(() => {
            requestAnimationFrame(ensureTopUnlessHash);
        });
    }

    function scheduleScrollAnchorChecks() {
        ensureTopUnlessHash();
        requestAnimationFrame(ensureTopUnlessHash);
        setTimeout(ensureTopUnlessHash, 100);
        setTimeout(ensureTopUnlessHash, 450);
    }

    window.__wisepexScroll = {
        initScrollRestoration,
        ensureTopUnlessHash,
        refreshScrollTriggers,
    };

    /* ========== UTILITY: Split text into animated spans (SplitText alternative) ========== */
    function splitTextIntoChars(element) {
        const text = element.textContent.trim();
        element.textContent = '';
        element.setAttribute('aria-label', text);

        const words = text.split(/\s+/);
        words.forEach((word, wordIndex) => {
            const wordSpan = document.createElement('span');
            wordSpan.className = 'word';
            wordSpan.setAttribute('aria-hidden', 'true');

            word.split('').forEach((char) => {
                const charSpan = document.createElement('span');
                charSpan.className = 'char';
                charSpan.textContent = char;
                wordSpan.appendChild(charSpan);
            });

            element.appendChild(wordSpan);

            if (wordIndex < words.length - 1) {
                const space = document.createElement('span');
                space.className = 'char char--space';
                space.innerHTML = '&nbsp;';
                element.appendChild(space);
            }
        });

        return element.querySelectorAll('.char:not(.char--space)');
    }

    /* ========== NAVBAR SCROLL STATE ========== */
    function initNavbar() {
        const navbar = document.querySelector('.navbar');
        if (!navbar) return;

        const onScroll = () => {
            navbar.classList.toggle('navbar--scrolled', window.scrollY > 40);
        };

        window.addEventListener('scroll', onScroll, { passive: true });
        onScroll();
    }

    /* ========== MAGNETIC BUTTON ========== */
    function initMagneticButtons() {
        if (prefersReducedMotion || typeof gsap === 'undefined') return;

        document.querySelectorAll('.magnetic-btn').forEach((btn) => {
            const strength = 0.35;

            btn.addEventListener('mousemove', (e) => {
                const rect = btn.getBoundingClientRect();
                const x = e.clientX - rect.left - rect.width / 2;
                const y = e.clientY - rect.top - rect.height / 2;
                gsap.to(btn, {
                    x: x * strength,
                    y: y * strength,
                    duration: 0.4,
                    ease: 'power2.out',
                });
            });

            btn.addEventListener('mouseleave', () => {
                gsap.to(btn, {
                    x: 0,
                    y: 0,
                    duration: 0.7,
                    ease: 'elastic.out(1, 0.5)',
                });
            });
        });
    }

    /* ========== SERVICES CAROUSEL (GSAP transform + hover wheel) ========== */
    function initServicesCarousel() {
        if (typeof gsap === 'undefined') return;

        const carousel = document.querySelector('.services-carousel');
        const track = document.querySelector('.services-track');
        const prevBtn = document.querySelector('.services-arrow--prev');
        const nextBtn = document.querySelector('.services-arrow--next');

        if (!carousel || !track) return;

        let currentX = 0;
        let isHovering = false;

        const isDesktop = () => window.innerWidth >= 768;

        function getMaxScroll() {
            if (!isDesktop()) return 0;
            return Math.max(0, track.scrollWidth - carousel.clientWidth);
        }

        function clampX(x) {
            return gsap.utils.clamp(-getMaxScroll(), 0, x);
        }

        const quickX = gsap.quickTo(track, 'x', { duration: 0.45, ease: 'power2.out' });

        function applyX(x, immediate) {
            currentX = clampX(x);
            if (immediate) {
                gsap.set(track, { x: currentX });
            } else {
                quickX(currentX);
            }
            updateArrowState();
        }

        function getScrollStep() {
            const card = track.querySelector('.service-card');
            if (!card) return 0;
            const gap = parseFloat(getComputedStyle(track).gap) || 32;
            return card.offsetWidth + gap;
        }

        function updateArrowState() {
            if (!prevBtn || !nextBtn || !isDesktop()) return;

            const maxScroll = getMaxScroll();
            prevBtn.disabled = currentX >= -1;
            nextBtn.disabled = currentX <= -maxScroll + 1;
        }

        function scrollByCard(direction) {
            const step = getScrollStep();
            if (!step) return;
            applyX(currentX - direction * step);
        }

        if (prevBtn) {
            prevBtn.addEventListener('click', () => scrollByCard(-1));
        }

        if (nextBtn) {
            nextBtn.addEventListener('click', () => scrollByCard(1));
        }

        carousel.addEventListener('mouseenter', () => {
            isHovering = true;
        });

        carousel.addEventListener('mouseleave', () => {
            isHovering = false;
        });

        carousel.addEventListener('wheel', (e) => {
            if (!isDesktop() || !isHovering) return;

            const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
            if (delta === 0) return;

            const maxScroll = getMaxScroll();
            const atStart = currentX >= 0;
            const atEnd = currentX <= -maxScroll + 1;
            const scrollingForward = delta > 0;
            const scrollingBack = delta < 0;

            if ((atStart && scrollingBack) || (atEnd && scrollingForward)) {
                return;
            }

            e.preventDefault();
            applyX(currentX - delta);
        }, { passive: false });

        window.addEventListener('resize', () => {
            if (!isDesktop()) {
                gsap.set(track, { x: 0 });
                currentX = 0;
            } else {
                applyX(currentX, true);
            }
            updateArrowState();
        }, { passive: true });

        applyX(0, true);

        /* Keyboard navigation for the carousel track */
        const carouselTrack = document.querySelector('.services-track');
        if (carouselTrack) {
            carouselTrack.addEventListener('keydown', (e) => {
                if (e.key === 'ArrowRight') { e.preventDefault(); scrollByCard(1); }
                if (e.key === 'ArrowLeft')  { e.preventDefault(); scrollByCard(-1); }
            });
        }
    }

    /* ========== FAQ ACCORDION ========== */
    function initFaq() {
        const items = document.querySelectorAll('.faq-item');

        items.forEach((item) => {
            const button = item.querySelector('.faq-question');
            const answer = item.querySelector('.faq-answer');
            const inner = item.querySelector('.faq-answer-inner');

            if (!button || !answer || !inner) return;

            button.setAttribute('aria-expanded', 'false');

            button.addEventListener('click', () => {
                const isActive = item.classList.contains('active');

                items.forEach((other) => {
                    if (other === item) return;
                    other.classList.remove('active');
                    const otherBtn = other.querySelector('.faq-question');
                    const otherAnswer = other.querySelector('.faq-answer');
                    if (otherBtn) otherBtn.setAttribute('aria-expanded', 'false');
                    if (otherAnswer) otherAnswer.style.maxHeight = '0';
                });

                if (isActive) {
                    item.classList.remove('active');
                    button.setAttribute('aria-expanded', 'false');
                    answer.style.maxHeight = '0';
                } else {
                    item.classList.add('active');
                    button.setAttribute('aria-expanded', 'true');
                    answer.style.maxHeight = inner.scrollHeight + 'px';
                }
            });
        });

        /* Recalculate open FAQ height on resize */
        let faqResizeTimer;
        window.addEventListener('resize', () => {
            clearTimeout(faqResizeTimer);
            faqResizeTimer = setTimeout(() => {
                items.forEach((item) => {
                    if (!item.classList.contains('active')) return;
                    const ans = item.querySelector('.faq-answer');
                    const inn = item.querySelector('.faq-answer-inner');
                    if (ans && inn) ans.style.maxHeight = inn.scrollHeight + 'px';
                });
            }, 150);
        }, { passive: true });
    }

    /* ========== GSAP ANIMATIONS ========== */
    function initGSAP() {
        /* Remove anti-FOUC guard as soon as GSAP takes ownership */
        document.documentElement.classList.remove('js-loading');

        if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;

        initScrollRestoration();
        gsap.registerPlugin(ScrollTrigger);

        gsap.set('.hero-subheadline', { opacity: 0, y: 20 });
        gsap.set('.hero-cta-wrap', { opacity: 0, y: 24 });
        gsap.set('.hero-scroll-indicator', { opacity: 0 });
        gsap.set('.hero-eyebrow, .hero-breadcrumb', { opacity: 0, y: 16 });

        const headline = document.querySelector('.hero-headline');
        if (headline) {
            const chars = splitTextIntoChars(headline);

            if (!prefersReducedMotion) {
                gsap.set(chars, { y: '110%', opacity: 0 });

                gsap.to(chars, {
                    y: '0%',
                    opacity: 1,
                    duration: 0.9,
                    stagger: 0.025,
                    ease: 'power3.out',
                    delay: 0.3,
                });
            } else {
                gsap.set(chars, { y: '0%', opacity: 1 });
            }
        }

        gsap.to('.hero-eyebrow, .hero-breadcrumb', {
            opacity: 1,
            y: 0,
            duration: 0.8,
            stagger: 0.08,
            ease: 'power2.out',
            delay: prefersReducedMotion ? 0 : 0.35,
        });

        gsap.fromTo('.hero-subheadline',
            { opacity: 0, y: 20 },
            {
                opacity: 1,
                y: 0,
                duration: 1,
                delay: prefersReducedMotion ? 0 : 1.2,
                ease: 'power2.out',
            }
        );

        gsap.fromTo('.hero-cta-wrap',
            { opacity: 0, y: 24 },
            {
                opacity: 1,
                y: 0,
                duration: 0.8,
                delay: prefersReducedMotion ? 0.2 : 1.6,
                ease: 'power2.out',
            }
        );

        gsap.to('.hero-scroll-indicator', {
            opacity: 1,
            duration: 1,
            delay: prefersReducedMotion ? 0.3 : 2,
        });

        initUsManifestoGSAP();

        /* Homepage-only section reveals */
        if (document.querySelector('.services-section')) {
            gsap.from('.services-header', {
                scrollTrigger: {
                    trigger: '.services-section',
                    start: 'top 80%',
                    toggleActions: 'play none none reverse',
                },
                opacity: 0,
                y: 50,
                duration: 0.9,
                ease: 'power3.out',
            });

            gsap.utils.toArray('.service-card').forEach((card, i) => {
                gsap.from(card, {
                    scrollTrigger: {
                        trigger: card,
                        start: 'top 88%',
                        toggleActions: 'play none none reverse',
                    },
                    opacity: 0,
                    y: 60,
                    rotateX: 8,
                    duration: 0.8,
                    delay: i * 0.05,
                    ease: 'power3.out',
                });
            });
        }

        if (document.querySelector('.why-grid')) {
            gsap.to('.why-card', {
                scrollTrigger: {
                    trigger: '.why-grid',
                    start: 'top 75%',
                    toggleActions: 'play none none reverse',
                },
                opacity: 1,
                y: 0,
                duration: 0.7,
                stagger: 0.15,
                ease: 'power3.out',
            });

            gsap.from('.why-header', {
                scrollTrigger: {
                    trigger: '.why-section',
                    start: 'top 80%',
                    toggleActions: 'play none none reverse',
                },
                opacity: 0,
                y: 40,
                duration: 0.8,
                ease: 'power3.out',
            });
        }

        if (document.querySelector('.faq-section')) {
            gsap.from('.faq-header', {
                scrollTrigger: {
                    trigger: '.faq-section',
                    start: 'top 80%',
                    toggleActions: 'play none none reverse',
                },
                opacity: 0,
                y: 40,
                duration: 0.8,
                ease: 'power3.out',
            });

            gsap.from('.faq-section .faq-item', {
                scrollTrigger: {
                    trigger: '.faq-section .faq-list',
                    start: 'top 80%',
                    toggleActions: 'play none none reverse',
                },
                opacity: 0,
                y: 30,
                duration: 0.6,
                stagger: 0.1,
                ease: 'power2.out',
            });
        }

        if (document.querySelector('.cta-section')) {
            gsap.from('.cta-box', {
                scrollTrigger: {
                    trigger: '.cta-section',
                    start: 'top 80%',
                    toggleActions: 'play none none reverse',
                },
                opacity: 0,
                scale: 0.95,
                y: 40,
                duration: 0.9,
                ease: 'power3.out',
            });
        }

        /* Hide scroll indicator on scroll */
        const scrollIndicator = document.querySelector('.hero-scroll-indicator');
        if (scrollIndicator) {
            ScrollTrigger.create({
                trigger: scrollIndicator,
                start: 'top top-=80',
                end: 99999,
                onEnter:      () => gsap.to(scrollIndicator, { opacity: 0, duration: 0.3 }),
                onLeaveBack:  () => gsap.to(scrollIndicator, { opacity: 1, duration: 0.3 }),
            });
        }

        /* Hero scroll: stage + content + fondo se desplazan unidos */
        const heroSection = document.querySelector('.hero');
        if (heroSection && !prefersReducedMotion) {
            const heroParallaxEls = [
                document.getElementById('hero-stage'),
                heroSection.querySelector('.hero-content'),
                heroSection.querySelector('.hero-gradient'),
                heroSection.querySelector('.hero-vignette'),
            ].filter(Boolean);

            ScrollTrigger.create({
                trigger: heroSection,
                start: 'top top',
                end: 'bottom top',
                scrub: true,
                onUpdate: (self) => {
                    const y = self.progress * 60;
                    heroParallaxEls.forEach((el) => {
                        gsap.set(el, { y });
                    });
                },
            });
        }

        initKontaktGSAP();
        initUberUnsGSAP();
        initPhasenGSAP();
        initLeistungenHubGSAP();
    }

    /* ========== HOME — USP MANIFESTO REVEAL (blueprint spine + word ignition) ========== */
    function initUsManifestoGSAP() {
        const section = document.querySelector('.us-section');
        const inner = section && section.querySelector('.us-inner');
        if (!section || !inner || typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;

        const statement = inner.querySelector('.us-statement');
        const negations = inner.querySelectorAll('.us-negation');
        const closing = inner.querySelector('.us-closing');
        const spineDraw = inner.querySelector('.us-spine-draw');
        const endCap = inner.querySelector('.us-spine-cap--end');
        const isHorizontalLayout = window.matchMedia('(min-width: 768px)').matches;

        /* Envuelve cada palabra del statement en un <span> conservando el texto
           exacto. El texto ya está en el HTML (SEO / sin-JS); esto solo lo
           tokeniza en tiempo de ejecución, con aria-label en el párrafo. */
        const words = [];
        if (statement) {
            const full = statement.textContent;
            statement.setAttribute('aria-label', full.trim());
            statement.textContent = '';
            const accent = ['branchentiefe', 'umsetzungskompetenz'];
            full.split(/(\s+)/).forEach((token) => {
                if (/^\s+$/.test(token)) { statement.appendChild(document.createTextNode(token)); return; }
                const span = document.createElement('span');
                span.className = 'us-word';
                const clean = token.replace(/[.,;:!?»«"'()]/g, '').toLowerCase();
                if (accent.indexOf(clean) !== -1) span.classList.add('us-word--accent');
                span.setAttribute('aria-hidden', 'true');
                span.textContent = token;
                statement.appendChild(span);
                words.push(span);
            });
        }

        /* Reduced motion → todo visible, sin animación */
        if (prefersReducedMotion) {
            gsap.set(words, { opacity: 1 });
            if (isHorizontalLayout) {
                gsap.set(spineDraw, { scaleX: 1 });
            } else {
                gsap.set(spineDraw, { scaleY: 1 });
            }
            gsap.set(negations, { opacity: 1, x: 0, y: 0 });
            gsap.set(closing, { opacity: 1, x: 0, y: 0 });
            return;
        }

        /* Estado inicial (lo fija JS; sin JS el CSS lo muestra todo) */
        gsap.set(words, { opacity: 0.22 });
        if (isHorizontalLayout) {
            gsap.set(spineDraw, { scaleX: 0, transformOrigin: 'left center' });
            gsap.set(negations, { opacity: 0, x: -14, y: 0 });
            gsap.set(closing, { opacity: 0, x: 14, y: 0 });
        } else {
            gsap.set(spineDraw, { scaleY: 0, transformOrigin: 'top center' });
            gsap.set(negations, { opacity: 0, y: 16, x: 0 });
            gsap.set(closing, { opacity: 0, y: 16, x: 0 });
        }
        gsap.set(endCap, { scale: 0, transformOrigin: 'center center' });

        /* Timeline ligada al scroll (scrub) → se anima según se hace scroll.
           Sin pin: cero layout shift, cero interferencia con el hero. */
        const tl = gsap.timeline({
            scrollTrigger: {
                trigger: section,
                start: 'top 80%',
                end: 'bottom 60%',
                scrub: 0.6,
            },
        });

        if (isHorizontalLayout) {
            tl.to(spineDraw, { scaleX: 1, ease: 'none', duration: 1 }, 0)
              .to(words, { opacity: 1, ease: 'none', stagger: { each: 0.09, ease: 'none' }, duration: 0.45 }, 0.04)
              .to(negations[0], { opacity: 1, x: 0, ease: 'power2.out', duration: 0.25 }, 0.5)
              .to(negations[1], { opacity: 1, x: 0, ease: 'power2.out', duration: 0.25 }, 0.64)
              .to(closing, { opacity: 1, x: 0, ease: 'power2.out', duration: 0.28 }, 0.78)
              .to(endCap, { scale: 1, ease: 'back.out(2.2)', duration: 0.3 }, 0.86);
        } else {
            tl.to(spineDraw, { scaleY: 1, ease: 'none', duration: 1 }, 0)
              .to(words, { opacity: 1, ease: 'none', stagger: { each: 0.09, ease: 'none' }, duration: 0.45 }, 0.04)
              .to(negations[0], { opacity: 1, y: 0, ease: 'power2.out', duration: 0.25 }, 0.5)
              .to(negations[1], { opacity: 1, y: 0, ease: 'power2.out', duration: 0.25 }, 0.64)
              .to(closing, { opacity: 1, y: 0, ease: 'power2.out', duration: 0.28 }, 0.78)
              .to(endCap, { scale: 1, ease: 'back.out(2.2)', duration: 0.3 }, 0.86);
        }

        /* Pulso único del nodo terminal ("laufendes System") al completarse */
        ScrollTrigger.create({
            trigger: section, start: 'bottom 60%', once: true,
            onEnter: () => {
                gsap.fromTo(endCap,
                    { boxShadow: '0 0 0 4px rgba(129,55,255,.16),0 0 18px rgba(129,55,255,.5)' },
                    { boxShadow: '0 0 0 10px rgba(129,55,255,0),0 0 26px rgba(129,55,255,.8)',
                      duration: 1.1, repeat: 1, yoyo: true, ease: 'sine.inOut' });
            },
        });
    }

    /* ========== LEISTUNGEN HUB — SERVICE CARD REVEALS ========== */
    function initLeistungenHubGSAP() {
        const hubGrid = document.querySelector('.services-hub-grid');
        if (!hubGrid || typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;

        const cards = document.querySelectorAll('.service-hub-card');
        if (!cards.length) return;

        if (prefersReducedMotion) {
            cards.forEach((card) => card.classList.add('is-visible'));
            return;
        }

        gsap.to(cards, {
            scrollTrigger: {
                trigger: hubGrid,
                start: 'top 82%',
                toggleActions: 'play none none reverse',
            },
            opacity: 1,
            y: 0,
            duration: 0.75,
            stagger: 0.1,
            ease: 'power3.out',
            onStart: () => {
                cards.forEach((card) => card.classList.add('is-visible'));
            },
        });
    }

    /* ========== KONTAKT PAGE — SCROLL REVEALS ========== */
    const KONTAKT_REVEAL_SELECTOR = '.kontakt-contact-header, .contact-card, .kontakt-legal-header, .legal-col-card, .datenschutz-header';

    function revealKontaktElement(el) {
        if (!el || typeof gsap === 'undefined') return;
        gsap.set(el, { opacity: 1, y: 0, clearProps: 'transform' });
    }

    /* Force visible any kontakt reveal targets at or above a hash anchor */
    function revealKontaktUpToAnchor(target) {
        if (!target) return;
        document.querySelectorAll(KONTAKT_REVEAL_SELECTOR).forEach((el) => {
            const position = target.compareDocumentPosition(el);
            const isBeforeOrSelf = el === target || (position & Node.DOCUMENT_POSITION_PRECEDING);
            if (isBeforeOrSelf) revealKontaktElement(el);
        });
        if (target.matches && target.matches(KONTAKT_REVEAL_SELECTOR)) {
            revealKontaktElement(target);
        }
    }

    /* Catch elements already in viewport when ScrollTrigger initialises */
    function revealKontaktInViewport() {
        const threshold = window.innerHeight * 0.92;
        document.querySelectorAll(KONTAKT_REVEAL_SELECTOR).forEach((el) => {
            if (el.getBoundingClientRect().top < threshold) {
                revealKontaktElement(el);
            }
        });
    }

    function initKontaktGSAP() {
        const contactSection = document.querySelector('.kontakt-contact-section');
        if (!contactSection || typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;

        if (prefersReducedMotion) {
            gsap.set(KONTAKT_REVEAL_SELECTOR, { opacity: 1, y: 0, clearProps: 'transform' });
            return;
        }

        const revealTo = {
            opacity: 1,
            y: 0,
            duration: 0.8,
            ease: 'power3.out',
        };

        const scrollOnce = { once: true, toggleActions: 'play none none none' };

        gsap.to('.kontakt-contact-header', {
            scrollTrigger: {
                trigger: '.kontakt-contact-section',
                start: 'top 80%',
                ...scrollOnce,
            },
            ...revealTo,
        });

        gsap.to('.contact-card', {
            scrollTrigger: {
                trigger: '.contact-grid',
                start: 'top 82%',
                ...scrollOnce,
            },
            ...revealTo,
            stagger: 0.12,
        });

        gsap.to('.kontakt-legal-header', {
            scrollTrigger: {
                trigger: '.kontakt-legal-section',
                start: 'top 80%',
                ...scrollOnce,
            },
            ...revealTo,
        });

        gsap.to('.legal-col-card', {
            scrollTrigger: {
                trigger: '.legal-grid-4',
                start: 'top 82%',
                ...scrollOnce,
            },
            ...revealTo,
            stagger: 0.1,
        });

        gsap.to('.datenschutz-header', {
            scrollTrigger: {
                trigger: '.datenschutz-header',
                start: 'top 85%',
                ...scrollOnce,
            },
            ...revealTo,
        });

        revealKontaktInViewport();
    }

    /* ========== PROJEKTPHASEN PAGE — PHASE CARDS + TIMELINE ========== */
    function initPhasenGSAP() {
        const phasenSection = document.querySelector('.phasen-section');
        if (!phasenSection || typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;

        const cards = phasenSection.querySelectorAll('.phase-card');
        const timelineProgress = phasenSection.querySelector('.phasen-timeline-progress');

        if (!cards.length) return;

        if (prefersReducedMotion) {
            gsap.set(cards, { opacity: 1, y: 0, clearProps: 'transform' });
            if (timelineProgress) {
                timelineProgress.style.strokeDashoffset = '0';
            }
            return;
        }

        gsap.from('.phasen-header', {
            scrollTrigger: {
                trigger: '.phasen-section',
                start: 'top 80%',
                toggleActions: 'play none none reverse',
            },
            opacity: 0,
            y: 40,
            duration: 0.8,
            ease: 'power3.out',
        });

        gsap.to(cards, {
            scrollTrigger: {
                trigger: '.phasen-grid',
                start: 'top 82%',
                toggleActions: 'play none none reverse',
            },
            opacity: 1,
            y: 0,
            duration: 0.8,
            stagger: 0.12,
            ease: 'power3.out',
        });

        if (timelineProgress) {
            const length = timelineProgress.getTotalLength();
            timelineProgress.style.strokeDasharray = String(length);
            timelineProgress.style.strokeDashoffset = String(length);

            gsap.to(timelineProgress, {
                strokeDashoffset: 0,
                ease: 'none',
                scrollTrigger: {
                    trigger: '.phasen-timeline-wrap',
                    start: 'top 75%',
                    end: 'bottom 85%',
                    scrub: 0.6,
                },
            });
        }
    }

    /* ========== ÜBER UNS PAGE — TEAM CARD REVEALS ========== */
    function initUberUnsGSAP() {
        const teamContainer = document.querySelector('.team-container');
        if (!teamContainer || typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;

        const cards = teamContainer.querySelectorAll('.team-card-reveal');
        if (!cards.length) return;

        if (prefersReducedMotion) {
            gsap.set(cards, { opacity: 1, y: 0, clearProps: 'transform' });
            return;
        }

        gsap.to(cards, {
            scrollTrigger: {
                trigger: teamContainer,
                start: 'top 82%',
                toggleActions: 'play none none reverse',
            },
            opacity: 1,
            y: 0,
            duration: 0.8,
            stagger: 0.08,
            ease: 'power3.out',
        });
    }

    /* ========== HASH ANCHOR SCROLL (Impressum / Datenschutz) ========== */
    const KONTAKT_ANCHOR_IDS = new Set(['impressum', 'datenschutz']);

    function isKontaktPage() {
        return /kontakt/i.test(window.location.pathname);
    }

    function getHashTarget(hash) {
        if (!hash || hash === '#') return null;
        const id = decodeURIComponent(hash.replace(/^#/, ''));
        return document.getElementById(id);
    }

    function getScrollElementForHash(hash) {
        const anchor = getHashTarget(hash);
        if (!anchor) return null;

        if (!isKontaktPage()) return anchor;

        const id = decodeURIComponent(hash.replace(/^#/, ''));
        if (id === 'impressum') {
            return document.querySelector('.kontakt-legal-header') || anchor;
        }
        if (id === 'datenschutz') {
            return document.querySelector('.datenschutz-header') || anchor;
        }

        return anchor;
    }

    function getNavScrollOffset(element) {
        const margin = element ? parseFloat(getComputedStyle(element).scrollMarginTop) : NaN;
        if (!Number.isNaN(margin) && margin > 0) return margin;

        const probe = document.createElement('div');
        probe.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;scroll-margin-top:var(--nav-scroll-offset,120px)';
        document.body.appendChild(probe);
        const resolved = parseFloat(getComputedStyle(probe).scrollMarginTop) || 120;
        probe.remove();
        return resolved;
    }

    function revealAllKontaktContent() {
        if (!isKontaktPage()) return;

        if (typeof gsap !== 'undefined') {
            gsap.set(KONTAKT_REVEAL_SELECTOR, { opacity: 1, y: 0, clearProps: 'transform' });
            return;
        }

        document.querySelectorAll(KONTAKT_REVEAL_SELECTOR).forEach((el) => {
            el.style.opacity = '1';
            el.style.transform = 'none';
        });
    }

    function revealKontaktSectionForHash(hash) {
        if (!getHashTarget(hash) || !isKontaktPage()) return;
        revealAllKontaktContent();
    }

    function scrollToHash(hash, behavior) {
        const anchor = getHashTarget(hash);
        if (!anchor) return false;

        revealKontaktSectionForHash(hash);

        const scrollTarget = getScrollElementForHash(hash) || anchor;
        const scrollBehavior = behavior || 'smooth';

        const performScroll = () => {
            const offset = getNavScrollOffset(scrollTarget);
            const top = Math.max(0, scrollTarget.getBoundingClientRect().top + window.scrollY - offset);
            window.scrollTo({ top, behavior: scrollBehavior });
        };

        requestAnimationFrame(() => {
            requestAnimationFrame(performScroll);
        });

        if (typeof ScrollTrigger !== 'undefined') {
            const refreshDelay = scrollBehavior === 'auto' ? 100 : 500;
            setTimeout(refreshScrollTriggers, refreshDelay);
        }

        return true;
    }

    function initHashScroll() {
        document.addEventListener('click', (e) => {
            const anchor = e.target.closest('a[href^="#"]');
            if (!anchor) return;

            const hash = anchor.getAttribute('href');
            if (!hash || hash === '#') return;
            if (!getHashTarget(hash)) return;

            e.preventDefault();
            const nextUrl = `${window.location.pathname}${window.location.search}${hash}`;
            history.pushState(null, '', nextUrl);
            scrollToHash(hash, 'smooth');
        });

        window.addEventListener('hashchange', () => {
            if (window.location.hash) {
                scrollToHash(window.location.hash, 'smooth');
            }
        });
    }

    let initialHashHandled = false;

    function handleInitialHashScroll() {
        if (!window.location.hash || initialHashHandled) return;

        const hash = window.location.hash;
        const run = () => {
            if (scrollToHash(hash, 'auto')) {
                initialHashHandled = true;
            }
        };

        run();
        requestAnimationFrame(run);
        setTimeout(run, 150);
        window.addEventListener('load', run, { once: true });
    }

    /* ========== INIT ========== */
    function init() {
        initScrollRestoration();
        ensureTopUnlessHash();

        initNavbar();
        initMagneticButtons();
        initFaq();
        initServicesCarousel();
        initHashScroll();

        /* Hash scroll must run immediately — never wait for fonts/GSAP */
        handleInitialHashScroll();

        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(() => {
                initScrollRestoration();
                initGSAP();
                refreshScrollTriggers();
                handleInitialHashScroll();
                scheduleScrollAnchorChecks();
            });
        } else {
            initGSAP();
            handleInitialHashScroll();
            scheduleScrollAnchorChecks();
        }

        window.addEventListener('pageshow', (e) => {
            initScrollRestoration();
            if (window.location.hash) {
                if (e.persisted) handleInitialHashScroll();
                return;
            }
            window.scrollTo(0, 0);
            scheduleScrollAnchorChecks();
        });

        window.addEventListener('load', () => {
            initScrollRestoration();
            if (!window.location.hash) {
                scheduleScrollAnchorChecks();
            }
        }, { once: true });

        let resizeTimer;
        window.addEventListener('resize', () => {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(refreshScrollTriggers, 200);
        }, { passive: true });

    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
