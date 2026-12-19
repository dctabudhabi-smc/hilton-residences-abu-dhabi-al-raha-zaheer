/* Residence 408 - interactions */
(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var narrow = function () { return window.innerWidth < 900; };
  var touch = window.matchMedia('(pointer: coarse)').matches;
  var hasGsap = typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined';

  /* ---------- lazy videos: load and play only when on screen ---------- */
  var vids = $$('video[data-src]');
  if (window.innerWidth < 900) vids.forEach(function (v) { if (v.dataset.srcM) { v.dataset.src = v.dataset.srcM; v.poster = v.dataset.posterM; } });
  if ('IntersectionObserver' in window) {
    /* videos load and start playing well before their section reaches the screen, so there is never a frozen frame.
       Measured on the parent section, because a video inside the sideways gallery or the card stack is clipped until it slides in. */
    var vsec = vids.map(function (v) { return v.closest('section') || v; });
    var vtick = false;
    var vcheck = function () {
      vtick = false;
      var H = window.innerHeight;
      vids.forEach(function (v, i) {
        var r = vsec[i].getBoundingClientRect();
        var near = r.top < H * 2.2 && r.bottom > -H * 1.2;
        if (near) {
          if (!v.getAttribute('src')) { v.preload = 'auto'; v.src = v.dataset.src; }
          if (v.paused) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
        } else if (!v.paused) { v.pause(); }
      });
    };
    window.addEventListener('scroll', function () { if (!vtick) { vtick = true; requestAnimationFrame(vcheck); } }, { passive: true });
    window.addEventListener('resize', vcheck);
    vcheck();
    var mio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { var f = e.target; if (!f.src) f.src = f.dataset.src; mio.unobserve(f); } });
    }, { rootMargin: '1200px 0px' });
    $$('iframe[data-src]').forEach(function (f) { mio.observe(f); });
  } else {
    vids.forEach(function (v) { v.src = v.dataset.src; v.play(); });
    $$('iframe[data-src]').forEach(function (f) { f.src = f.dataset.src; });
  }

  /* ---------- custom map (English labels only) ---------- */
  var mapEl = $('#map');
  function initMap() {
    if (!window.maplibregl || mapEl.dataset.ready) return;
    mapEl.dataset.ready = '1';
    var home = [54.5971316, 24.4490966];
    var pts = [
      { c: home, t: 'Hilton Residences Al Raha', s: 'The residence', cls: 'mk--home' },
      { c: [54.6377, 24.4409], t: 'Zayed International Airport', s: '10 min', cls: 'mk--air' },
      { c: [54.6070, 24.4836], t: 'Ferrari World', s: 'Yas Island' },
      { c: [54.6004, 24.4920], t: 'Warner Bros. World', s: 'Yas Island', cls: 'mk--l' },
      { c: [54.5995, 24.4879], t: 'Yas Waterworld', s: 'Yas Island', cls: 'mk--l' },
      { c: [54.6185, 24.4857], t: 'SeaWorld Yas Island', s: 'Yas Island' },
      { c: [54.6059, 24.4723], t: 'Yas Marina Circuit', s: 'Yas Island' },
      { c: [54.6042, 24.4604], t: 'Etihad Arena', s: 'Yas Island' }
    ];
    var small = narrow();
    if (small) {
      var n = 0;
      pts.forEach(function (p) { if (p.s === 'Yas Island') { p.dot = true; p.n = ++n; } });
      pts[1].t = 'Airport';
    }
    var map = new maplibregl.Map({ container: mapEl, style: 'https://tiles.openfreemap.org/styles/dark', center: [54.61, 24.468], zoom: 11.2,
      attributionControl: { compact: true }, cooperativeGestures: true, pitchWithRotate: false, dragRotate: false });
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
    map.on('load', function () {
      map.getStyle().layers.forEach(function (l) {
        if (l.type === 'symbol' && l.layout && l.layout['text-field']) {
          map.setLayoutProperty(l.id, 'text-field', ['coalesce', ['get', 'name:en'], ['get', 'name_en'], ['get', 'name:latin'], '']);
        }
        if (l.type === 'fill' && /water/.test(l.id)) map.setPaintProperty(l.id, 'fill-color', '#15312b');
        if (l.type === 'background') map.setPaintProperty(l.id, 'background-color', '#0e1110');
      });
      pts.forEach(function (p) {
        var el = document.createElement('div');
        el.className = 'mk ' + (p.cls || '') + (p.dot ? ' mk--dot' : '');
        el.innerHTML = '<i>' + (p.n || '') + '</i><span>' + p.t + (p.s === 'Yas Island' ? '' : '<small>' + p.s + '</small>') + '</span>';
        if (p.dot) el.addEventListener('click', function () { $$('.mk--dot.is-open').forEach(function (o) { if (o !== el) o.classList.remove('is-open'); }); el.classList.toggle('is-open'); });
        new maplibregl.Marker({ element: el, anchor: (p.cls || '').indexOf('mk--l') > -1 ? 'right' : 'left', offset: (p.cls || '').indexOf('mk--l') > -1 ? [6, 0] : [-6, 0] }).setLngLat(p.c).addTo(map);
      });
      var b = new maplibregl.LngLatBounds(); pts.forEach(function (p) { b.extend(p.c); });
      map.fitBounds(b, { padding: small ? { top: 40, bottom: 90, left: 40, right: 110 } : { top: 70, bottom: 80, left: 60, right: 200 }, duration: reduce ? 0 : 2200, maxZoom: 13.2 });
    });
  }
  if (mapEl) {
    if ('IntersectionObserver' in window) {
      var mo = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { mo.disconnect(); var go = function () { window.maplibregl ? initMap() : setTimeout(go, 200); }; go(); } }, { rootMargin: '300px 0px' });
      mo.observe(mapEl);
    } else { window.addEventListener('load', initMap); }
  }

  /* ---------- menu ---------- */
  var menu = $('#menu');
  function openMenu() { menu.classList.add('is-open'); if (lenis) lenis.stop(); }
  function closeMenu() { menu.classList.remove('is-open'); if (lenis) lenis.start(); }
  $('#menuBtn').addEventListener('click', openMenu);
  $('#menuX').addEventListener('click', closeMenu);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeMenu(); closeFilm(); } });

  /* ---------- film modal ---------- */
  var modal = $('#modal'), fv = $('#filmVid');
  $('#filmOpen').addEventListener('click', function () {
    var s = fv.querySelector('source');
    if (!s.getAttribute('src')) { s.src = s.dataset.src; fv.load(); }
    modal.classList.add('is-open'); if (lenis) lenis.stop();
    var p = fv.play(); if (p && p.catch) p.catch(function () {});
  });
  function closeFilm() { if (!modal.classList.contains('is-open')) return; fv.pause(); modal.classList.remove('is-open'); if (lenis) lenis.start(); }
  $('#filmX').addEventListener('click', closeFilm);
  modal.addEventListener('click', function (e) { if (e.target === modal) closeFilm(); });

  /* ---------- floor plan rooms ---------- */
  function setRoom(n) {
    $$('.hot, .rooms button').forEach(function (b) { b.classList.toggle('is-on', b.dataset.room === String(n)); });
  }
  $$('.hot, .rooms button').forEach(function (b) {
    b.addEventListener('click', function () { setRoom(b.dataset.room); });
    b.addEventListener('mouseenter', function () { if (!touch) setRoom(b.dataset.room); });
  });
  setRoom(12);

  /* ---------- payment timeline fill height (to the last paid instalment) ---------- */
  function sizeTl() {
    var tl = $('#tl'), paid = $$('.ms.paid', tl), fill = $('#tlFill');
    if (!paid.length) return;
    var last = paid[paid.length - 1];
    fill.style.height = (last.offsetTop + 27 - 10) + 'px';
  }
  sizeTl(); window.addEventListener('resize', sizeTl);

  var lenis = null;
  if (!hasGsap) { var l = $('#loader'); if (l) l.remove(); return; }

  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });

  if (!reduce && !touch && typeof Lenis !== 'undefined') {
    lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 1 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
  }

  /* anchor links */
  $$('[data-go]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href'); if (!id || id.charAt(0) !== '#') return;
      var el = $(id); if (!el) return;
      e.preventDefault(); closeMenu();
      if (lenis) lenis.scrollTo(el, { duration: 1.6 }); else el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    });
  });

  /* ---------- nav and sticky bar ---------- */
  var nav = $('#nav'), bar = $('#bar'), lastY = 0;
  ScrollTrigger.create({
    start: 0, end: 'max',
    onUpdate: function (self) {
      var y = self.scroll();
      nav.classList.toggle('is-solid', y > 60);
      nav.classList.toggle('is-hidden', y > 300 && y > lastY && !menu.classList.contains('is-open'));
      lastY = y;
    }
  });
  /* sticky price bar: on after the hero, off once the contact section or footer comes up */
  (function () {
    var heroOut = false, ends = new Set();
    var upd = function () { bar.classList.toggle('is-on', heroOut && ends.size === 0); };
    new IntersectionObserver(function (es) { heroOut = !es[0].isIntersecting; upd(); }, { rootMargin: '0px 0px -70% 0px' }).observe($('#hero'));
    var eio = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) ends.add(e.target); else ends.delete(e.target); }); upd(); }, { rootMargin: '0px 0px -12% 0px' });
    ['#contact', 'footer'].forEach(function (s) { var el = $(s); if (el) eio.observe(el); });
  })();

  /* ---------- images: load well before they scroll into view ---------- */
  (function () {
    var lazy = $$('img[loading="lazy"]');
    var go = function (im) { im.loading = 'eager'; };
    if ('IntersectionObserver' in window) {
      var lio = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { go(e.target); lio.unobserve(e.target); } }); }, { rootMargin: '2000px 2000px 2000px 2000px' });
      lazy.forEach(function (im) { lio.observe(im); });
    }
    /* after the first screen is ready, warm up the rest in page order, a few at a time */
    var warm = function () {
      var rest = lazy.filter(function (im) { return im.loading === 'lazy'; }), i = 0;
      var next = function () { var batch = rest.slice(i, i + 4); i += 4; if (!batch.length) return;
        var n = batch.length, done = function () { if (--n === 0) setTimeout(next, 120); };
        batch.forEach(function (im) { if (im.complete && im.naturalWidth) return done(); im.addEventListener('load', done, { once: true }); im.addEventListener('error', done, { once: true }); go(im); }); };
      next();
    };
    if (document.readyState === 'complete') setTimeout(warm, 1500); else window.addEventListener('load', function () { setTimeout(warm, 1500); });
  })();

  /* ---------- charts draw in ---------- */
  if ('IntersectionObserver' in window) {
    var cio = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('on'); cio.unobserve(e.target); } }); }, { rootMargin: '0px 0px -6% 0px' });
    $$('.ch, .pg').forEach(function (el) { cio.observe(el); });
  } else { $$('.ch, .pg').forEach(function (el) { el.classList.add('on'); }); }

  /* ---------- count up ---------- */
  function fmt(v, dec) { return v.toLocaleString('en-GB', { minimumFractionDigits: dec, maximumFractionDigits: dec }); }
  $$('[data-count]').forEach(function (el) {
    if (el.closest('.mu')) return;
    var to = parseFloat(el.dataset.count), dec = parseInt(el.dataset.dec || '0', 10), o = { v: 0 };
    if (reduce) return;
    el.textContent = fmt(0, dec);
    var run = function () { gsap.to(o, { v: to, duration: to > 1000 ? 1.2 : 1, ease: 'power3.out', onUpdate: function () { el.textContent = fmt(o.v, dec); } }); };
    if ('IntersectionObserver' in window) {
      var nio = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { nio.disconnect(); run(); } }, { rootMargin: '0px 0px -4% 0px' });
      nio.observe(el);
    } else run();
  });

  if (reduce) {
    $('#loader').remove();
    $$('.view__cap').forEach(function (c, i) { c.style.opacity = i === 0 ? 1 : 0; });
    return;
  }

  /* ---------- loader and hero intro ---------- */
  var hv = $('#hero video'), ldn = $('#ldn'), ldb = $('#ldb'), ready = false, o = { p: 0 };
  if (hv) { hv.addEventListener('canplay', function () { ready = true; }, { once: true }); if (hv.readyState > 2) ready = true; }
  gsap.set('.hero__title .line > span', { yPercent: 110 });
  gsap.set('.hero-in', { opacity: 0, y: 24 });
  var t0 = Date.now();
  var ld = gsap.to(o, { p: 100, duration: 1.5, ease: 'power2.inOut',
    onUpdate: function () { var v = Math.round(o.p); ldn.textContent = ('00' + v).slice(-3); ldb.style.width = v + '%'; },
    onComplete: function wait() {
      if (!ready && Date.now() - t0 < 3500) { gsap.delayedCall(0.1, wait); return; }
      var tl = gsap.timeline();
      tl.to('#loader', { yPercent: -100, duration: 1.1, ease: 'expo.inOut' })
        .from('#heroMedia', { scale: 1.18, duration: 2.2, ease: 'expo.out' }, '-=.6')
        .to('.hero__title .line > span', { yPercent: 0, duration: 1.4, ease: 'expo.out', stagger: 0.1 }, '-=2')
        .to('.hero-in', { opacity: 1, y: 0, duration: 1.2, ease: 'expo.out', stagger: 0.1 }, '-=1.2')
        .add(function () { $('#loader').remove(); });
    } });

  gsap.set('#heroMedia', { clipPath: 'inset(0% 0% 0% 0% round 0px)' });
  gsap.to('#heroMedia', { clipPath: narrow() ? 'inset(5% 4% 5% 4% round 22px)' : 'inset(7% 5% 7% 5% round 28px)', ease: 'none',
    scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.hero__content', { y: -120, opacity: 0, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: '60% top', scrub: true } });

  /* ---------- reveals ---------- */
  var rio = new IntersectionObserver(function (es) {
    var shown = es.filter(function (e) { return e.isIntersecting || e.boundingClientRect.top < 0; }).map(function (e) { rio.unobserve(e.target); return e.target; });
    if (shown.length) gsap.to(shown, { opacity: 1, y: 0, duration: 0.9, ease: 'expo.out', stagger: 0.06, overwrite: true });
  }, { rootMargin: '0px 0px -3% 0px' });
  $$('.rv').forEach(function (el) { rio.observe(el); });
  $$('.rv-img').forEach(function (el) {
    gsap.to(el, { clipPath: 'inset(0% 0 0 0)', duration: 1.6, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 85%', once: true } });
  });

  /* ---------- story: words light up as you scroll ---------- */
  var st = $('#storyTxt');
  st.innerHTML = st.textContent.split(' ').map(function (w) { return '<span class="w">' + w + '</span>'; }).join(' ');
  gsap.to('#storyTxt .w', { opacity: 1, stagger: 0.1, ease: 'none',
    scrollTrigger: { trigger: st, start: 'top 82%', end: 'bottom 50%', scrub: true } });

  /* ---------- the view: window opens to the sea ---------- */
  var caps = $$('.view__cap');
  /* phones: the window opens to full screen in a short flick of the thumb; desktop keeps the slower reveal */
  var vm = narrow(), vk = vm ? .35 : 0;
  var vt = gsap.timeline({ scrollTrigger: { trigger: '#view', start: 'top top', end: vm ? '+=215%' : '+=260%', pin: true, scrub: vm ? .5 : 1, anticipatePin: 1 } });
  vt.to('#viewMedia', { clipPath: 'inset(0% 0% 0% 0% round 0px)', duration: vm ? .65 : 1, ease: vm ? 'power2.out' : 'power2.inOut' }, 0)
    .to('#viewMedia video', { scale: 1, duration: vm ? .65 : 1, ease: vm ? 'power2.out' : 'power2.inOut' }, 0)
    .fromTo(caps[0], { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: .4 }, .55 - (vm ? .15 : 0))
    .to(caps[0], { opacity: 0, y: -40, duration: .3 }, 1.25 - vk)
    .fromTo(caps[1], { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: .4 }, 1.45 - vk)
    .to(caps[1], { opacity: 0, y: -40, duration: .3 }, 2.15 - vk)
    .fromTo(caps[2], { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: .4 }, 2.35 - vk)
    .to({}, { duration: vm ? .3 : .5 }, 2.75 - vk);

  /* ---------- the building: horizontal gallery ---------- */
  var track = $('#hTrack');
  var dist = function () { return Math.max(0, track.scrollWidth - window.innerWidth); };
  var hWrap = $('#hWrap');
  if (narrow()) {
    /* phones: native sticky (no JS pin) and direct scrub, so the gallery tracks the finger without lag */
    var setH = function () { hWrap.style.setProperty('--hd', dist() + 'px'); hWrap.style.setProperty('--hh', Math.round(dist() * 1.45) + 'px'); };
    setH(); ScrollTrigger.addEventListener('refreshInit', setH);
    if (window.CSS && CSS.supports('animation-timeline: view()')) {
      hWrap.classList.add('hs-css');
      window.addEventListener('resize', setH);
    } else {
      gsap.to(track, { x: function () { return -dist(); }, ease: 'none', force3D: true,
        scrollTrigger: { trigger: hWrap, start: 'top top', end: 'bottom bottom', scrub: true, invalidateOnRefresh: true } });
    }
  } else {
  var hz = gsap.to(track, { x: function () { return -dist(); }, ease: 'none',
    scrollTrigger: { trigger: '#hPin', start: 'top top', end: function () { return '+=' + dist(); }, pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1 } });
  $$('.panel__img > img, .panel__img > video').forEach(function (el) {
    gsap.fromTo(el, { xPercent: -6 }, { xPercent: 6, ease: 'none',
      scrollTrigger: { trigger: el.closest('.panel'), containerAnimation: hz, start: 'left right', end: 'right left', scrub: true } });
  });
  }

  /* ---------- floor 4 plan: draw, light up 408, zoom in ---------- */
  var svg = $('#fp');
  if (svg) {
    var full = [-10, -90, 1620, 720];
    var lines = $$('.fp-ln, .fp-site, .fp-cl', svg);
    lines.forEach(function (p) { var L = p.getTotalLength ? p.getTotalLength() : 1000; p.style.strokeDasharray = L + (p.classList.contains('fp-site') ? '' : ''); p.dataset.len = L; p.style.strokeDashoffset = L; });
    $('.fp-site', svg).style.strokeDasharray = '7 7';
    $('.fp-site', svg).style.strokeDashoffset = 0;
    gsap.set('.fp-ug', { opacity: 0 });
    gsap.set('.fp-cor', { opacity: 0 });
    gsap.set('.fp-me', { opacity: 0, scale: 0.4, transformOrigin: '50% 50%' });
    gsap.set('.fp-call rect, .fp-call text', { opacity: 0 });
    var zoom = function () { return narrow() ? [762, -88, 380, 530] : [430, -88, 1040, 560]; };
    var vb = { x: full[0], y: full[1], w: full[2], h: full[3] };
    var setVb = function () { svg.setAttribute('viewBox', vb.x + ' ' + vb.y + ' ' + vb.w + ' ' + vb.h); };
    var ft = gsap.timeline({ scrollTrigger: { trigger: '#floorPin', start: 'top top', end: '+=230%', pin: true, scrub: 1, anticipatePin: 1, invalidateOnRefresh: true } });
    ft.to('.fp-cor', { opacity: 1, duration: .4 }, .2)
      .to('.fp-ln', { strokeDashoffset: 0, duration: 1, ease: 'none', stagger: .01 }, .2)
      .to('.fp-ug', { opacity: 1, duration: .3, stagger: .04 }, .5)
      .to('.fp-me', { opacity: 1, scale: 1, duration: .5, ease: 'back.out(2)' }, 1.4)
      .to(vb, { x: function () { return zoom()[0]; }, y: function () { return zoom()[1]; }, w: function () { return zoom()[2]; }, h: function () { return zoom()[3]; }, duration: 1.2, ease: 'power2.inOut', onUpdate: setVb }, 1.9)
      .to('.fp-cl', { strokeDashoffset: 0, duration: .4, ease: 'none' }, 2.6)
      .to('.fp-call rect, .fp-call text', { opacity: 1, duration: .4, stagger: .05 }, 2.8)
      .to({}, { duration: .5 }, 3.3);
    $$('.fp-pulse').forEach(function (c, i) {
      gsap.fromTo(c, { attr: { r: 26 }, opacity: .9 }, { attr: { r: 95 }, opacity: 0, duration: 2.4, ease: 'power1.out', repeat: -1, delay: i * 1.2 });
    });
  }

  /* ---------- layout hotspots ---------- */
  gsap.from('.hot', { scale: 0, duration: .7, ease: 'back.out(2)', stagger: .05, scrollTrigger: { trigger: '#plan', start: 'top 70%', once: true } });

  /* ---------- interiors stack ---------- */
  var cards = $$('.card');
  cards.forEach(function (c, i) {
    var next = cards[i + 1]; if (!next) return;
    gsap.to(c, { scale: .9, ease: 'none', scrollTrigger: { trigger: next, start: 'top bottom', end: 'top 15%', scrub: true } });
    gsap.to(c.querySelector('.card__dim'), { opacity: .6, ease: 'none', scrollTrigger: { trigger: next, start: 'top bottom', end: 'top 15%', scrub: true } });
  });
  cards.forEach(function (c) {
    var m = c.querySelector('img, video');
    gsap.fromTo(m, { scale: 1.15 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: c, start: 'top bottom', end: 'top 20%', scrub: true } });
  });

  /* ---------- hilton background drift ---------- */
  gsap.fromTo('.hilton__bg img', { scale: 1.25, xPercent: -4 }, { scale: 1.05, xPercent: 4, ease: 'none', scrollTrigger: { trigger: '#hilton', start: 'top bottom', end: 'bottom top', scrub: true } });

  /* ---------- location radar ---------- */
  var rs = $('#radar');
  if (rs) {
    $$('.rd-ray', rs).forEach(function (l) { var L = l.getTotalLength(); l.style.strokeDasharray = L; l.style.strokeDashoffset = L; });
    gsap.set('.rd-ring', { scale: 0, transformOrigin: '300px 300px' });
    gsap.set('.rd-rt, .rd-min, .rd-d .rd-lbl', { opacity: 0 });
    gsap.set('.rd-dot', { scale: 0, transformOrigin: 'center', transformBox: 'fill-box' });
    var rt = gsap.timeline({ scrollTrigger: { trigger: '#radarWrap', start: 'top 72%', once: true } });
    rt.to('.rd-ring', { scale: 1, duration: 1.4, ease: 'expo.out', stagger: .08 })
      .to('.rd-rt', { opacity: 1, duration: .6, stagger: .05 }, .4)
      .to('.rd-ray', { strokeDashoffset: 0, duration: .9, ease: 'power2.out', stagger: .12 }, .6)
      .to('.rd-dot', { scale: 1, duration: .5, ease: 'back.out(3)', stagger: .12 }, 1.2)
      .to('.rd-min, .rd-d .rd-lbl', { opacity: 1, duration: .6, stagger: .06 }, 1.3);
    gsap.fromTo('.rd-p1', { attr: { r: 22 }, opacity: .9 }, { attr: { r: 70 }, opacity: 0, duration: 2.2, repeat: -1, ease: 'power1.out' });
  }

  /* ---------- drive-time bars ---------- */
  ScrollTrigger.batch('.bar-r', { start: 'top 88%', once: true, onEnter: function (b) { b.forEach(function (el, i) { setTimeout(function () { el.classList.add('is-on'); }, i * 140); }); } });

  /* ---------- upside timeline ---------- */
  gsap.to('#upFill', { scaleX: narrow() ? 1 : 1, scaleY: 1, ease: 'none', scrollTrigger: { trigger: '#up', start: 'top 80%', end: 'bottom 55%', scrub: true } });

  /* ---------- payment ---------- */
  gsap.from('#progFill', { scaleX: 0, duration: 1.8, ease: 'expo.out', scrollTrigger: { trigger: '.prog__bar', start: 'top 88%', once: true } });
  gsap.to('#tlFill', { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '#tl', start: 'top 75%', end: 'center 60%', scrub: true } });
  gsap.from('.ms', { opacity: 0, x: 24, duration: .9, ease: 'expo.out', stagger: .06, scrollTrigger: { trigger: '#tl', start: 'top 80%', once: true } });

  /* ---------- contact background ---------- */
  gsap.fromTo('.contact__bg img', { scale: 1.2 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '#contact', start: 'top bottom', end: 'bottom bottom', scrub: true } });

  ScrollTrigger.sort();
  window.addEventListener('load', function () { sizeTl(); ScrollTrigger.sort(); ScrollTrigger.refresh(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
})();
