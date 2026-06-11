/* ============================================================
   Leon Truzqy Zainun — Portfolio interactions
   GSAP + ScrollTrigger + Lenis
   ============================================================ */
(() => {
  'use strict';

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  gsap.registerPlugin(ScrollTrigger);

  /* ---------- Live Jakarta clock ---------- */
  const clockEls = [$('#clock'), $('#clock2')].filter(Boolean);
  const fmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
  });
  const tick = () => {
    const t = fmt.format(new Date());
    clockEls.forEach((el) => { el.textContent = t; });
  };
  tick();
  setInterval(tick, 1000);

  /* ---------- Text splitting (chars / words, with masks) ---------- */
  function splitText(el, mode) {
    const text = el.textContent;
    el.setAttribute('aria-label', text.trim());
    const frag = document.createDocumentFragment();
    const wrap = (content, cls) => {
      const mask = document.createElement('span');
      mask.className = 'split-mask';
      mask.setAttribute('aria-hidden', 'true');
      const inner = document.createElement('span');
      inner.className = cls;
      inner.textContent = content;
      mask.appendChild(inner);
      return mask;
    };
    // walk original nodes so inline elements (e.g. accent dot) survive
    [...el.childNodes].forEach((node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const words = node.textContent.split(/(\s+)/);
        words.forEach((w) => {
          if (!w) return;
          if (/^\s+$/.test(w)) { frag.appendChild(document.createTextNode(' ')); return; }
          if (mode === 'words') {
            frag.appendChild(wrap(w, 'split-word'));
          } else {
            [...w].forEach((ch) => frag.appendChild(wrap(ch, 'split-char')));
          }
        });
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        const m = wrap(node.textContent, mode === 'words' ? 'split-word' : 'split-char');
        m.firstChild.className += ' ' + (node.className || '');
        frag.appendChild(m);
      }
    });
    el.textContent = '';
    el.appendChild(frag);
    return $$('.' + (mode === 'words' ? 'split-word' : 'split-char'), el);
  }

  if (prefersReduced) {
    // Static experience: no smooth scroll, no preloader, content visible via CSS.
    $('#preloader')?.remove();
    $('#siteHead')?.classList.add('is-ready');
    initMenu(null);
    return;
  }

  /* ---------- Smooth scroll (Lenis) ---------- */
  const lenis = new Lenis({ duration: 1.15, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);

  // Anchor navigation through Lenis
  $$('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      if (id.length < 2) return;
      const target = $(id);
      if (!target) return;
      e.preventDefault();
      lenis.scrollTo(target, { offset: 0, duration: 1.4 });
    });
  });

  /* ---------- Header scrolled state ---------- */
  const head = $('#siteHead');
  ScrollTrigger.create({
    start: 80,
    onUpdate: (self) => head.classList.toggle('is-scrolled', self.scroll() > 80),
    onToggle: (self) => head.classList.toggle('is-scrolled', self.isActive),
  });

  /* ---------- Splits ---------- */
  const heroChars = $$('[data-split-chars]', $('.hero')).flatMap((el) => splitText(el, 'chars'));
  const contactLines = $$('.contact__line').map((el) => splitText(el, 'chars'));
  const ledeWords = $('.about__lede') ? splitText($('.about__lede'), 'words') : [];

  gsap.set(heroChars, { yPercent: 112, rotate: 5 });

  /* ---------- Preloader → intro ---------- */
  const preloader = $('#preloader');
  const counter = { v: 0 };
  const countEl = $('#loadCount');
  lenis.stop();

  const intro = gsap.timeline({ paused: true });
  intro
    .to('.hero__scene', { opacity: 1, duration: 1.6, ease: 'power2.out' }, 0)
    .to(heroChars, {
      yPercent: 0, rotate: 0, duration: 1.25, ease: 'power4.out',
      stagger: { each: 0.045, from: 'start' },
    }, 0.1)
    .to('[data-intro]', {
      opacity: 1, duration: 0.9, ease: 'power2.out', stagger: 0.12,
    }, 0.65)
    .add(() => head.classList.add('is-ready'), 0.8);

  const boot = gsap.timeline({
    onComplete: () => {
      preloader.remove();
      lenis.start();
      intro.play();
    },
  });
  boot
    .to(counter, {
      v: 100, duration: 1.5, ease: 'power2.inOut',
      onUpdate: () => { countEl.textContent = String(Math.round(counter.v)).padStart(2, '0'); },
    })
    .to('.preloader__inner', { yPercent: -30, opacity: 0, duration: 0.5, ease: 'power2.in' }, '+=0.15')
    .to(preloader, { yPercent: -100, duration: 0.85, ease: 'power4.inOut' }, '<0.1');

  // Safety: never trap the user behind the preloader
  setTimeout(() => {
    if (document.body.contains(preloader)) {
      preloader.remove();
      lenis.start();
      intro.progress(1);
    }
  }, 7000);

  /* ---------- Hero parallax out ---------- */
  gsap.to('.hero__inner', {
    yPercent: -14, opacity: 0.25, ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
  });

  /* ---------- Section rules ---------- */
  $$('.section__rule').forEach((rule) => {
    gsap.to(rule, {
      scaleX: 1, duration: 1.3, ease: 'power3.inOut',
      scrollTrigger: { trigger: rule, start: 'top 88%', once: true },
    });
  });

  /* ---------- Generic reveals ---------- */
  $$('[data-reveal]').forEach((el) => {
    gsap.to(el, {
      opacity: 1, y: 0, duration: 1.1, ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 88%', once: true },
    });
  });

  /* ---------- About lede word scrub ---------- */
  if (ledeWords.length) {
    gsap.to(ledeWords, {
      opacity: 1, ease: 'none', stagger: 0.06,
      scrollTrigger: {
        trigger: '.about__lede', start: 'top 82%', end: 'bottom 45%', scrub: 0.4,
      },
    });
  }

  /* ---------- Stats count-up ---------- */
  $$('.stat__count').forEach((el) => {
    const target = parseInt(el.dataset.count, 10);
    const obj = { v: 0 };
    gsap.to(obj, {
      v: target, duration: 1.6, ease: 'power2.out',
      onUpdate: () => { el.textContent = Math.round(obj.v); },
      scrollTrigger: { trigger: el, start: 'top 88%', once: true },
    });
  });

  /* ---------- Contact title reveal ---------- */
  contactLines.forEach((chars) => {
    gsap.set(chars, { yPercent: 110 });
    gsap.to(chars, {
      yPercent: 0, duration: 1.1, ease: 'power4.out', stagger: 0.035,
      scrollTrigger: { trigger: '.contact__title', start: 'top 80%', once: true },
    });
  });

  /* ---------- Card spotlight + tilt ---------- */
  $$('[data-tilt]').forEach((card) => {
    if (!finePointer) return;
    const qx = gsap.quickTo(card, 'rotationX', { duration: 0.5, ease: 'power3.out' });
    const qy = gsap.quickTo(card, 'rotationY', { duration: 0.5, ease: 'power3.out' });
    gsap.set(card, { transformPerspective: 900 });
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      card.style.setProperty('--mx', `${px * 100}%`);
      card.style.setProperty('--my', `${py * 100}%`);
      qx((0.5 - py) * 7);
      qy((px - 0.5) * 7);
    });
    card.addEventListener('pointerleave', () => { qx(0); qy(0); });
  });

  /* ---------- Magnetic elements ---------- */
  $$('[data-magnetic]').forEach((el) => {
    if (!finePointer) return;
    const xTo = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'power3.out' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'power3.out' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - (r.left + r.width / 2)) * 0.3);
      yTo((e.clientY - (r.top + r.height / 2)) * 0.3);
    });
    el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
  });

  /* ---------- Custom cursor ---------- */
  if (finePointer) {
    const cursor = $('.cursor');
    const dot = $('.cursor__dot');
    const ring = $('.cursor__ring');
    const dotX = gsap.quickTo(dot, 'x', { duration: 0.08, ease: 'power2.out' });
    const dotY = gsap.quickTo(dot, 'y', { duration: 0.08, ease: 'power2.out' });
    const ringX = gsap.quickTo(ring, 'x', { duration: 0.45, ease: 'power3.out' });
    const ringY = gsap.quickTo(ring, 'y', { duration: 0.45, ease: 'power3.out' });
    cursor.classList.add('cursor--hidden');
    window.addEventListener('pointermove', (e) => {
      cursor.classList.remove('cursor--hidden');
      dotX(e.clientX); dotY(e.clientY);
      ringX(e.clientX); ringY(e.clientY);
    }, { passive: true });
    document.addEventListener('pointerleave', () => cursor.classList.add('cursor--hidden'));
    const hoverables = 'a, button, [data-hover], .role, .card';
    document.addEventListener('pointerover', (e) => {
      if (e.target.closest(hoverables)) cursor.classList.add('cursor--active');
    });
    document.addEventListener('pointerout', (e) => {
      if (e.target.closest(hoverables)) cursor.classList.remove('cursor--active');
    });
  }

  /* ---------- Experience rows: tap toggle on touch ---------- */
  if (!finePointer) {
    $$('.role').forEach((role) => {
      role.addEventListener('click', () => role.classList.toggle('is-open'));
    });
  }

  initMenu(lenis);

  /* ---------- Fullscreen menu ---------- */
  function initMenu(lenisRef) {
    const btn = $('#menuBtn');
    const menu = $('#menuOverlay');
    if (!btn || !menu) return;
    let open = false;
    let anim = null;

    const setOpen = (next) => {
      open = next;
      btn.setAttribute('aria-expanded', String(open));
      menu.setAttribute('aria-hidden', String(!open));
      anim?.kill();
      if (open) {
        lenisRef?.stop();
        gsap.set(menu, { visibility: 'visible' });
        anim = gsap.timeline()
          .to(menu, { clipPath: 'inset(0% 0 0% 0)', duration: 0.7, ease: 'power4.inOut' })
          .fromTo('.menu__link', { yPercent: 60, opacity: 0 },
            { yPercent: 0, opacity: 1, duration: 0.6, ease: 'power3.out', stagger: 0.06 }, '-=0.25')
          .fromTo('.menu__foot', { opacity: 0 }, { opacity: 1, duration: 0.4 }, '-=0.3');
      } else {
        lenisRef?.start();
        anim = gsap.timeline()
          .to(menu, { clipPath: 'inset(0 0 100% 0)', duration: 0.6, ease: 'power4.inOut' })
          .set(menu, { visibility: 'hidden' });
      }
    };

    btn.addEventListener('click', () => setOpen(!open));
    $$('.menu__link', menu).forEach((a) => a.addEventListener('click', () => setOpen(false)));
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) setOpen(false); });
  }
})();
