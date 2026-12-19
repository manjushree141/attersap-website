import './style.css';

(() => {
  'use strict';

  /**
   * Optional form backend URL (e.g. Formspree, Web3Forms, or Hostinger PHP endpoint).
   * Leave empty to use the built-in copy + email-app fallback panel without dropping leads.
   */
  const FORM_ENDPOINT = '';

  const RM = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const smoothstep = (p, e0, e1) => {
    const t = clamp((p - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };
  function rng(seed) {
    let s = seed >>> 0;
    return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  }

  /* ---------- Responsive navbar (single semantic nav + native popover menu) ---------- */
  const siteHeader = document.getElementById('siteHeader');
  const headerInner = document.getElementById('headerInner');
  const siteMenu = document.getElementById('site-menu');
  const menuBtn = document.getElementById('menuBtn');
  const hasNativePopover = Object.hasOwn(HTMLElement.prototype, 'popover');

  let lastHeaderWidth = 0;

  function syncNavbar() {
    if (!siteHeader || !headerInner || !siteMenu || !menuBtn) return;

    const wasWide = siteHeader.classList.contains('is-wide');
    const wasOpen = hasNativePopover
      ? siteMenu.matches(':popover-open')
      : siteMenu.classList.contains(':popover-open');

    siteHeader.classList.add('is-measuring', 'is-wide');
    siteMenu.removeAttribute('popover');

    const fitsInline = headerInner.scrollWidth <= headerInner.clientWidth + 2;

    if (fitsInline) {
      siteHeader.classList.add('is-wide');
      siteMenu.removeAttribute('popover');
      siteMenu.classList.remove(':popover-open');
      menuBtn.setAttribute('aria-expanded', 'false');
    } else {
      siteHeader.classList.remove('is-wide');
      siteMenu.setAttribute('popover', 'auto');
      if (wasOpen && !wasWide) {
        if (hasNativePopover) {
          try { siteMenu.showPopover(); } catch { /* ignore */ }
        } else {
          siteMenu.classList.add(':popover-open');
        }
      }
    }

    requestAnimationFrame(() => siteHeader.classList.remove('is-measuring'));
  }

  if (siteHeader && headerInner && siteMenu && menuBtn) {
    if (hasNativePopover) {
      siteMenu.addEventListener('toggle', (e) => {
        menuBtn.setAttribute('aria-expanded', String(e.newState === 'open'));
      });
    } else {
      menuBtn.addEventListener('click', () => {
        const open = siteMenu.classList.toggle(':popover-open');
        menuBtn.setAttribute('aria-expanded', String(open));
      });
    }

    siteMenu.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        if (hasNativePopover && siteMenu.matches(':popover-open')) {
          siteMenu.hidePopover();
        } else {
          siteMenu.classList.remove(':popover-open');
          menuBtn.setAttribute('aria-expanded', 'false');
        }
      });
    });

    new ResizeObserver((entries) => {
      const w = entries[0].contentRect.width;
      const isWide = siteHeader.classList.contains('is-wide');
      if (isWide || w > lastHeaderWidth) {
        lastHeaderWidth = w;
        syncNavbar();
      } else {
        lastHeaderWidth = w;
      }
    }).observe(headerInner);

    syncNavbar();
    document.fonts && document.fonts.ready.then(syncNavbar);
  }

  /* ---------- Split hero text (bands 2-4 only; band 1 is immediately legible) ---------- */
  document.querySelectorAll('.band').forEach((band, bi) => {
    const el = band.querySelector('.split');
    if (!el) return;
    const fx = band.dataset.fx;
    if (fx === 'none') return;

    const spread = +band.dataset.spread || 0.5;
    const r = rng(101 + bi * 37);
    const text = el.textContent.trim();
    const words = text.split(' ');
    const total = text.replace(/ /g, '').length;

    el.textContent = '';
    const sr = document.createElement('span');
    sr.className = 'vh';
    sr.textContent = text;
    el.appendChild(sr);

    const vis = document.createElement('span');
    vis.setAttribute('aria-hidden', 'true');
    el.appendChild(vis);

    let ci = 0;
    words.forEach((w, wi) => {
      const ws = document.createElement('span');
      ws.className = 'w';
      if (fx === 'rise') {
        ws.textContent = w;
        ws.style.setProperty('--th', (wi / words.length * 0.4).toFixed(3));
      } else {
        [...w].forEach((ch) => {
          const c = document.createElement('span');
          c.className = 'c';
          c.textContent = ch;
          let th;
          let jx = 0;
          let jy = 0;
          if (fx === 'snap') {
            th = (ci / total) * spread + r() * 0.05;
            jx = (r() > 0.5 ? 1 : -1) * (36 + r() * 52);
          } else {
            th = (ci / total) * spread + r() * 0.04;
            jy = (ci % 2 ? 1 : -1) * (20 + r() * 10);
          }
          c.style.cssText = `--th:${th.toFixed(3)};--jx:${jx.toFixed(1)}px;--jy:${jy.toFixed(1)}px;--jr:0deg`;
          ws.appendChild(c);
          ci++;
        });
      }
      vis.appendChild(ws);
      if (wi < words.length - 1) vis.appendChild(document.createTextNode(' '));
    });
  });

  /* ---------- Masked headline words (preserve accessible text via .vh) ---------- */
  document.querySelectorAll('h2.hm').forEach((h) => {
    const text = h.textContent.trim();
    const words = text.split(' ');
    h.innerHTML =
      `<span class="vh">${text}</span>` +
      `<span aria-hidden="true">${words
        .map((w, i) => `<span class="m"><span class="mw" style="--wi:${i}">${w}</span></span>`)
        .join(' ')}</span>`;
  });

  /* ---------- Scrub hero ---------- */
  const VARIANTS = {
    wide: { url: 'assets/hero-scrub.mp4', bytes: 9569825, poster: 'assets/hero-poster.jpg', end: 'assets/hero-ending.jpg' },
    tall: { url: 'assets/hero-scrub-m.mp4', bytes: 5288289, poster: 'assets/hero-poster-m.jpg', end: 'assets/hero-ending-p.jpg' },
  };
  const TALL_Q = '(max-width: 720px), (orientation: portrait) and (max-width: 1024px), (orientation: portrait) and (pointer: coarse)';
  const hero = document.getElementById('top');
  const stage = document.getElementById('stage');
  const video = document.getElementById('hero');
  const posterLayer = stage.querySelector('.poster');
  const posterEnd = stage.querySelector('.poster-end');
  const hudEl = stage.querySelector('.hud');
  const ring = stage.querySelector('.ring');
  const hudLabel = stage.querySelector('.hud-label');
  const bands = [...document.querySelectorAll('.band')].map((el) => ({
    el,
    a: +el.dataset.a,
    b: +el.dataset.b,
    ramp: +el.dataset.ramp || 0,
    op: -1,
    k: -1,
    on: null,
  }));
  const LAST = bands.length - 1;

  let target = 0;
  let shown = 0;
  let rafId = null;
  let lastTick = 0;
  let heroOnScreen = true;
  let failed = false;
  let endOp = -1;
  let lastLabel = '';
  let lastLabelAt = 0;
  let lastBar = -1;
  let variant = null;
  let loadGen = 0;
  let objUrl = null;

  let heroRange = 1;
  function heroProgress() {
    if (heroRange <= 0) return 0;
    return clamp(scrollY / heroRange, 0, 1);
  }

  let seekBusy = false;
  let pendingTime = null;
  let lastSeekedTime = -1;
  function requestSeek(t) {
    if (!video.duration || failed) return;
    const quantized = Math.round(t * 24) / 24;
    if (Math.abs(quantized - lastSeekedTime) < 0.03) return;
    if (seekBusy) {
      pendingTime = quantized;
      return;
    }
    seekBusy = true;
    lastSeekedTime = quantized;
    video.currentTime = quantized;
  }

  video.addEventListener('seeked', () => {
    seekBusy = false;
    if (pendingTime !== null) {
      const t = pendingTime;
      pendingTime = null;
      requestSeek(t);
    }
  });

  video.addEventListener('error', () => {
    seekBusy = false;
    pendingTime = null;
    if (video.getAttribute('src')) failVideo(loadGen);
  });

  const progressToTime = (p) => Math.min(video.duration - 0.04, Math.min(1, p / 0.92) * video.duration);

  function updateCaptions(p, now) {
    for (let i = 0; i < bands.length; i++) {
      const B = bands[i];
      const a = B.a;
      const b = B.b;
      const f = Math.min(0.025, (b - a) / 3);
      const op = (i === 0 ? 1 : smoothstep(p, a, a + f)) * (i === LAST ? 1 : 1 - smoothstep(p, b - f, b));
      const k = i === 0 ? 1 : clamp((p - a) / (B.ramp || Math.min(0.03, (b - a) * 0.35)), 0, 1);
      if (Math.abs(op - B.op) > 0.004 || ((op === 0 || op === 1) && op !== B.op)) {
        B.op = op;
        B.el.style.opacity = op.toFixed(3);
      }
      if (Math.abs(k - B.k) > 0.008 || ((k === 0 || k === 1) && k !== B.k)) {
        B.k = k;
        B.el.style.setProperty('--k', k.toFixed(3));
      }
      const on = op > 0.5;
      if (on !== B.on) {
        B.on = on;
        B.el.classList.toggle('on', on);
      }
    }

    if (failed) {
      const eo = smoothstep(p, 0.52, 0.8);
      if (Math.abs(eo - endOp) > 0.004 || ((eo === 0 || eo === 1) && eo !== endOp)) {
        endOp = eo;
        posterEnd.style.opacity = eo.toFixed(3);
      }
    }

    const t = now || performance.now();
    if (stage.classList.contains('video-ready') && t - lastLabelAt >= 100) {
      const txt = p < 0.06 ? 'Scroll to explore' : `Step ${Math.min(4, Math.floor(p * 4) + 1)} / 4`;
      if (txt !== lastLabel) {
        lastLabel = txt;
        lastLabelAt = t;
        hudLabel.textContent = txt;
      }
      const pb = Math.round(p * 200) / 200;
      if (pb !== lastBar) {
        lastBar = pb;
        hudEl.style.setProperty('--p', pb);
      }
    }
  }

  function tick(now) {
    const dt = Math.min(100, now - (lastTick || now));
    lastTick = now;
    shown += (target - shown) * (1 - Math.pow(1 - 0.34, dt / 16.667));
    if (Math.abs(target - shown) < 0.0005) {
      shown = target;
      rafId = null;
      lastTick = 0;
    } else {
      rafId = requestAnimationFrame(tick);
    }
    if (video.duration) requestSeek(progressToTime(shown));
    updateCaptions(shown, now);
    panTall(shown);
  }

  let lastPan = -1;
  function panTall(p) {
    if (variant !== 'tall') return;
    const x = Math.round(52 - 32 * smoothstep(p, 0.55, 0.92));
    if (x === lastPan) return;
    lastPan = x;
    const v = `${x}% 30%`;
    video.style.objectPosition = v;
    posterLayer.style.backgroundPosition = v;
    posterEnd.style.backgroundPosition = v;
  }

  function onScroll() {
    target = heroProgress();
    if (rafId === null && heroOnScreen) rafId = requestAnimationFrame(tick);
  }

  new IntersectionObserver((es) => {
    heroOnScreen = es[0].isIntersecting;
    if (heroOnScreen && scrubOn) onScroll();
  }).observe(hero);

  function loadVariant(name) {
    if (variant === name) return;
    variant = name;
    const V = VARIANTS[name];
    const gen = ++loadGen;
    lastPan = -1;
    video.style.objectPosition = posterLayer.style.backgroundPosition = posterEnd.style.backgroundPosition = '';
    failed = false;
    seekBusy = false;
    pendingTime = null;
    endOp = -1;
    lastLabel = '';
    lastBar = -1;
    stage.classList.remove('video-ready', 'video-failed');
    posterEnd.style.opacity = 0;
    posterEnd.style.backgroundImage = '';
    if (objUrl) {
      video.removeAttribute('src');
      video.load();
      URL.revokeObjectURL(objUrl);
      objUrl = null;
    }
    ring.style.setProperty('--ld', 126);
    hudLabel.textContent = 'Scroll to explore';
    posterLayer.style.backgroundImage = `url('${V.poster}')`;
    lastSeekedTime = -1;
    loadHeroBlob(V, gen).catch(() => failVideo(gen));
  }

  function onVideoReady(gen) {
    video.addEventListener('canplay', () => {
      if (gen !== loadGen) return;
      const land = () => {
        requestSeek(progressToTime(heroProgress()));
        stage.classList.add('video-ready');
        lastLabel = '';
        updateCaptions(shown);
        panTall(shown);
      };
      const p = video.play();
      if (p && p.then) p.then(() => { video.pause(); land(); }).catch(land);
      else land();
    }, { once: true });
  }

  async function loadHeroBlob(V, gen) {
    if (location.protocol === 'file:') {
      video.preload = 'auto';
      video.src = V.url;
      video.load();
      onVideoReady(gen);
      return;
    }
    const ctrl = new AbortController();
    let watchdog = setTimeout(() => ctrl.abort(), 20000);
    const res = await fetch(V.url, { priority: 'low', signal: ctrl.signal });
    if (!res.ok || !res.body) throw new Error('bad response');
    const total = Number(res.headers.get('Content-Length')) || V.bytes;
    const reader = res.body.getReader();
    const chunks = [];
    let got = 0;
    let lastRing = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (gen !== loadGen) {
        ctrl.abort();
        return;
      }
      clearTimeout(watchdog);
      watchdog = setTimeout(() => ctrl.abort(), 20000);
      chunks.push(value);
      got += value.length;
      const frac = Math.min(1, got / total);
      const now = performance.now();
      if (now - lastRing > 100 || frac === 1) {
        lastRing = now;
        ring.style.setProperty('--ld', Math.round(126 * (1 - frac)));
      }
    }
    clearTimeout(watchdog);
    if (gen !== loadGen) return;
    ring.style.setProperty('--ld', 0);
    objUrl = URL.createObjectURL(new Blob(chunks, { type: 'video/mp4' }));
    video.src = objUrl;
    video.load();
    onVideoReady(gen);
  }

  function failVideo(gen) {
    if (gen !== loadGen || failed) return;
    failed = true;
    stage.classList.add('video-failed');
    posterEnd.style.backgroundImage = `url('${VARIANTS[variant].end}')`;
    hudLabel.textContent = 'Scroll to explore';
    endOp = -1;
    updateCaptions(heroProgress());
  }

  const GATES = [
    '(orientation: landscape) and (pointer: coarse) and (max-height: 560px)',
    '(prefers-reduced-motion: reduce)',
  ];
  let scrubOn = false;

  function enableScrub() {
    loadVariant(matchMedia(TALL_Q).matches ? 'tall' : 'wide');
    if (scrubOn) {
      onScroll();
      return;
    }
    scrubOn = true;
    addEventListener('scroll', onScroll, { passive: true });
    bands.forEach((b) => { b.op = -1; b.k = -1; b.on = null; });
    unpinFinalStates();
    shown = target = heroProgress();
    updateCaptions(shown);
    onScroll();
  }

  function disableScrub() {
    if (!scrubOn) return;
    scrubOn = false;
    removeEventListener('scroll', onScroll);
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
      lastTick = 0;
    }
  }

  function applyHeroMode() {
    if (GATES.some((q) => matchMedia(q).matches)) disableScrub();
    else enableScrub();
  }

  [...GATES, TALL_Q].map((q) => matchMedia(q)).forEach((m) => m.addEventListener('change', applyHeroMode));

  /* ---------- Bulletproof reveals (prevents mobile stuck low-opacity sections) ---------- */
  const revealTargets = [...document.querySelectorAll('[data-reveal]')];

  function revealElement(el) {
    if (el.classList.contains('in')) return;
    el.classList.add('in');
    setTimeout(() => {
      el.classList.add('done');
      if (el.id === 'circuit') layoutWires(false);
    }, 1200);
    el.querySelectorAll('[data-count]').forEach(countUp);
  }

  function revealVisibleOrPassed() {
    const cutoff = innerHeight + 120;
    revealTargets.forEach((el) => {
      if (el.classList.contains('in')) return;
      const rect = el.getBoundingClientRect();
      if (rect.top <= cutoff) {
        revealElement(el);
      }
    });
  }

  const revealIO = new IntersectionObserver(
    (es) => {
      es.forEach((e) => {
        if (!e.isIntersecting) return;
        revealElement(e.target);
        revealIO.unobserve(e.target);
      });
    },
    { threshold: 0.01, rootMargin: '80px 0px 80px 0px' }
  );
  revealTargets.forEach((el) => revealIO.observe(el));

  addEventListener('hashchange', () => setTimeout(revealVisibleOrPassed, 60));

  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', () => {
      const id = link.getAttribute('href').slice(1);
      if (!id) return;
      const targetEl = document.getElementById(id);
      if (!targetEl) return;
      if (targetEl.hasAttribute('data-reveal')) {
        revealElement(targetEl);
        targetEl.classList.add('done');
      }
      targetEl.querySelectorAll('[data-reveal]').forEach((el) => {
        revealElement(el);
        el.classList.add('done');
      });
    });
  });

  const liveIO = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('live', e.isIntersecting)));
  document.querySelectorAll('.sec').forEach((s) => liveIO.observe(s));
  document.addEventListener('visibilitychange', () => document.body.classList.toggle('paused', document.hidden));

  function countUp(el) {
    const to = +el.dataset.count;
    const pre = el.dataset.prefix || '';
    const suf = el.dataset.suffix || '';
    const fmt = (v) => pre + v + suf;
    if (RM.matches || to === 0) {
      el.textContent = fmt(to);
      return;
    }
    if (el.dataset.counting) return;
    el.dataset.counting = '1';
    const t0 = performance.now();
    const dur = 1100;
    let last = '';
    const step = (now) => {
      const t = clamp((now - t0) / dur, 0, 1);
      const e = 1 - Math.pow(1 - t, 3);
      const s = fmt(Math.round(to * e));
      if (s !== last) {
        last = s;
        el.textContent = s;
      }
      if (t < 1) requestAnimationFrame(step);
      else delete el.dataset.counting;
    };
    requestAnimationFrame(step);
  }

  /* ---------- Page motion: cached geometry (zero layout reads during scroll) ---------- */
  const main = document.getElementById('main');
  const progressEl = document.querySelector('.progress');
  const nativeScrollTimeline = CSS.supports('animation-timeline: scroll()');
  const pars = [...document.querySelectorAll('[data-par]')].map((el) => ({
    el,
    s: +el.dataset.par,
    r: +el.dataset.rot || 0,
    base: 0,
    h: 0,
    last: '',
  }));
  const darks = [...document.querySelectorAll('.dark')].map((el) => ({ el, top: 0, last: -1 }));
  let docMax = 1;
  let cachedMainTop = 0;
  let cachedMainHeight = 1;

  function measure() {
    const sy = scrollY;
    heroRange = Math.max(1, hero.offsetHeight - innerHeight);
    docMax = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    cachedMainTop = main.getBoundingClientRect().top + sy;
    cachedMainHeight = Math.max(1, main.offsetHeight);

    pars.forEach((p) => {
      p.el.style.transform = 'none';
      const r = p.el.getBoundingClientRect();
      p.base = r.top + sy + r.height / 2;
      p.h = r.height;
      p.last = '';
    });

    darks.forEach((d) => {
      d.top = d.el.getBoundingClientRect().top + sy;
      d.last = -1;
    });

    buildTrace();
    layoutWires(false);
    pageMotion();
    revealVisibleOrPassed();
  }

  function pageMotion() {
    const vh = innerHeight;
    const sy = scrollY;
    const still = RM.matches;

    if (!nativeScrollTimeline) {
      progressEl.style.transform = `scaleX(${clamp(sy / docMax, 0, 1).toFixed(4)})`;
    }

    if (!still) {
      for (const p of pars) {
        const off = p.base - (sy + vh / 2);
        if (Math.abs(off) > vh * 1.4 + p.h) continue;
        const tf = `translate3d(0,${(-off * p.s * 0.4).toFixed(1)}px,0)` + (p.r ? ` rotate(${(sy * p.r).toFixed(1)}deg)` : '');
        if (tf !== p.last) {
          p.last = tf;
          p.el.style.transform = tf;
        }
      }
    }

    for (const d of darks) {
      const top = d.top - sy;
      const k = still ? 1 : clamp((vh - top) / (vh * 0.7), 0, 1);
      const kk = Math.round(k * 100) / 100;
      if (kk !== d.last) {
        d.last = kk;
        d.el.style.setProperty('--ds', (0.96 + 0.04 * kk).toFixed(4));
      }
    }
    drawTrace(sy, vh);
  }

  /* ---------- Method circuit ---------- */
  const circuit = document.getElementById('circuit');
  const cSteps = [...document.querySelectorAll('#mSteps .step')];
  const cMenu = [...circuit.querySelectorAll('.mi')];
  const wBus = circuit.querySelector('.bus');
  const wLive = circuit.querySelector('.live');
  const wFlow = circuit.querySelector('.flow');
  const spark = circuit.querySelector('.spark');
  let cActive = 0;
  let cTouched = false;
  let cTimer = null;
  let cVisible = false;

  function wirePath(i) {
    const C = circuit.getBoundingClientRect();
    const S = cSteps[i].getBoundingClientRect();
    const D = cMenu[i].querySelector('.dot').getBoundingClientRect();
    const M = circuit.querySelector('.menu').getBoundingClientRect();
    const sb = cSteps[0].getBoundingClientRect().bottom - C.top;
    const dx = D.left + D.width / 2 - C.left;
    const dy = D.top + D.height / 2 - C.top;
    const spine = M.left - C.left - 20;
    const bus = sb + 34;
    const cx = S.left + S.width / 2 - C.left;
    return {
      d: `M${dx.toFixed(1)} ${dy.toFixed(1)} H${spine.toFixed(1)} V${bus.toFixed(1)} H${cx.toFixed(1)} V${(sb - 9).toFixed(1)}`,
      spine,
      bus,
      sb,
    };
  }

  function layoutWires(animate) {
    if (getComputedStyle(wBus.parentNode).display === 'none') return;
    const C = circuit.getBoundingClientRect();
    const first = wirePath(0);
    const dots = cMenu.map((m) => {
      const r = m.querySelector('.dot').getBoundingClientRect();
      return [r.left - C.left, r.top + r.height / 2 - C.top];
    });
    const xs = cSteps.map((s) => {
      const r = s.getBoundingClientRect();
      return r.left + r.width / 2 - C.left;
    });
    let d = `M${xs[0].toFixed(1)} ${first.bus} H${first.spine.toFixed(1)} V${dots[0][1].toFixed(1)}`;
    xs.forEach((x) => { d += ` M${x.toFixed(1)} ${first.bus} V${first.sb - 2}`; });
    dots.forEach(([x, y]) => { d += ` M${first.spine.toFixed(1)} ${y.toFixed(1)} H${(x + 9).toFixed(1)}`; });
    wBus.setAttribute('d', d);

    const P = wirePath(cActive);
    wLive.setAttribute('d', P.d);
    wFlow.setAttribute('d', P.d);
    const len = wLive.getTotalLength();
    wLive.style.strokeDasharray = len;
    spark.style.offsetPath = `path('${P.d}')`;

    if (!animate || RM.matches) {
      wLive.classList.add('reset');
      wLive.style.strokeDashoffset = 0;
      wLive.getBoundingClientRect();
      wLive.classList.remove('reset');
      wFlow.classList.add('on');
      return;
    }

    wLive.classList.add('reset');
    wFlow.classList.add('reset');
    wFlow.classList.remove('on');
    wLive.style.strokeDashoffset = len;
    wLive.getBoundingClientRect();
    wLive.classList.remove('reset');
    wFlow.classList.remove('reset');
    wLive.style.strokeDashoffset = 0;
    wFlow.classList.add('on');
    spark.classList.remove('run');
    void spark.offsetWidth;
    spark.classList.add('run');
  }

  function setStep(i, animate = true) {
    cActive = i;
    cSteps.forEach((s, n) => s.classList.toggle('active', n === i));
    cMenu.forEach((m, n) => {
      m.classList.toggle('active', n === i);
      m.setAttribute('aria-pressed', String(n === i));
    });
    layoutWires(animate);
  }

  function autoStep() {
    clearInterval(cTimer);
    cTimer = null;
    if (cTouched || RM.matches || !cVisible) return;
    cTimer = setInterval(() => {
      if (!document.hidden) setStep((cActive + 1) % 5);
    }, 3600);
  }

  const pick = (i) => {
    cTouched = true;
    clearInterval(cTimer);
    cTimer = null;
    if (i !== cActive) setStep(i);
  };
  cMenu.forEach((m) => m.addEventListener('click', () => pick(+m.dataset.i)));
  cSteps.forEach((s, i) => s.addEventListener('click', () => pick(i)));
  new IntersectionObserver((es) => { cVisible = es[0].isIntersecting; autoStep(); }, { threshold: 0.35 }).observe(circuit);
  cSteps[0].classList.add('active');

  let pmRaf = null;
  addEventListener('scroll', () => {
    if (pmRaf === null) {
      pmRaf = requestAnimationFrame(() => {
        pmRaf = null;
        pageMotion();
      });
    }
  }, { passive: true });

  /* ---------- Signature circuit trace ---------- */
  const trace = main.querySelector('.trace');
  const ghost = trace.querySelector('.ghost');
  const livePath = trace.querySelector('.live-path');
  let nodes = [];
  let traceLen = 0;
  let traceOff = -1;
  let traceVisible = false;

  function buildTrace() {
    traceVisible = getComputedStyle(trace).display !== 'none';
    if (!traceVisible) return;
    const H = main.offsetHeight;
    trace.setAttribute('height', H);
    trace.setAttribute('viewBox', `0 0 64 ${H}`);
    trace.querySelectorAll('circle').forEach((c) => c.remove());
    let d = 'M22 0';
    nodes = [];
    main.querySelectorAll('[data-node]').forEach((s) => {
      const y = s.offsetTop + Math.min(150, s.offsetHeight * 0.2);
      d += ` V${y - 34} L38 ${y - 18} V${y + 18} L22 ${y + 34}`;
      const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      c.setAttribute('cx', 38);
      c.setAttribute('cy', y);
      c.setAttribute('r', 5);
      trace.appendChild(c);
      nodes.push({ c, y, on: null });
    });
    d += ` V${H}`;
    ghost.setAttribute('d', d);
    livePath.setAttribute('d', d);
    traceLen = livePath.getTotalLength();
    livePath.style.strokeDasharray = traceLen;
    traceOff = -1;
  }

  function drawTrace(sy, vh) {
    if (!traceVisible) return;
    const head = sy + vh * 0.62 - cachedMainTop;
    const prog = RM.matches ? 1 : clamp(head / cachedMainHeight, 0, 1);
    const off = Math.round(traceLen * (1 - prog));
    if (off !== traceOff) {
      traceOff = off;
      livePath.style.strokeDashoffset = off;
    }
    nodes.forEach((n) => {
      const on = RM.matches || head >= n.y;
      if (on !== n.on) {
        n.on = on;
        n.c.classList.toggle('on', on);
      }
    });
  }

  let rsT;
  new ResizeObserver(() => {
    clearTimeout(rsT);
    rsT = setTimeout(measure, 120);
  }).observe(document.body);
  addEventListener('load', measure);
  document.fonts && document.fonts.ready.then(measure);

  /* ---------- Marquee ---------- */
  const mqTracks = [...document.querySelectorAll('.mq-track')].map((t) => {
    const set = [...t.children].map((n) => n.cloneNode(true));
    while (t.scrollWidth < 2600 * 2) set.forEach((n) => t.appendChild(n.cloneNode(true)));
    return { t, dir: +t.dataset.dir, w: 0, x: 0, last: '' };
  });

  function mqMeasure() {
    mqTracks.forEach((m) => { m.w = m.t.scrollWidth / 2; });
  }

  let mqOn = false;
  let mqRaf = null;
  let mqPrev = 0;
  let mqLastY = scrollY;
  let mqVel = 0;

  function mqLoop(now) {
    const dt = Math.min(64, now - (mqPrev || now));
    mqPrev = now;
    const dy = scrollY - mqLastY;
    mqLastY = scrollY;
    mqVel += (dy - mqVel) * 0.12;
    for (const m of mqTracks) {
      if (!m.w) continue;
      m.x = (m.x + (dt * 0.045 + Math.abs(mqVel) * 0.9) * m.dir) % m.w;
      const x = m.dir > 0 ? -((m.x % m.w + m.w) % m.w) : -m.w + ((-m.x % m.w + m.w) % m.w);
      const tf = `translate3d(${x.toFixed(1)}px,0,0) skewX(${clamp(-mqVel * 0.25, -10, 10).toFixed(2)}deg)`;
      if (tf !== m.last) {
        m.last = tf;
        m.t.style.transform = tf;
      }
    }
    mqRaf = mqOn && !RM.matches && !document.hidden ? requestAnimationFrame(mqLoop) : null;
  }

  new IntersectionObserver((es) => {
    mqOn = es[0].isIntersecting;
    if (mqOn && mqRaf === null && !RM.matches) {
      mqMeasure();
      mqPrev = 0;
      mqLastY = scrollY;
      mqRaf = requestAnimationFrame(mqLoop);
    }
  }).observe(document.querySelector('.marquee'));

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && mqOn && mqRaf === null && !RM.matches) {
      mqPrev = 0;
      mqRaf = requestAnimationFrame(mqLoop);
    }
  });

  /* ---------- Product cards 3D tilt ---------- */
  if (matchMedia('(pointer: fine)').matches) {
    document.querySelectorAll('.card').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        if (RM.matches) return;
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        card.classList.add('tilting');
        card.style.setProperty('--ry', (x * 9).toFixed(2) + 'deg');
        card.style.setProperty('--rx', (-y * 7).toFixed(2) + 'deg');
        card.style.setProperty('--mx', (x * -14).toFixed(1) + 'px');
        card.style.setProperty('--my', (y * -10).toFixed(1) + 'px');
      });
      card.addEventListener('pointerleave', () => {
        card.classList.remove('tilting');
        ['--rx', '--ry', '--mx', '--my'].forEach((v) => card.style.removeProperty(v));
      });
    });
  }

  /* ---------- SMB-friendly Estimator ($490+ Quick Win tiers) ---------- */
  const est = document.getElementById('est');
  const SCOPES = {
    quickwin: {
      d: 5,
      c: 490,
      n: 'Single Quick Win (1 workflow or tool)',
      select: 'Single Quick Win (start from $490)',
      payback: 'Saves ~5–10 hrs/wk · Often pays back in month 1',
    },
    sync: {
      d: 10,
      c: 1190,
      n: 'Multi-Tool Sync (leads, inbox & billing)',
      select: 'Multi-Tool Sync (CRM, inbox & billing)',
      payback: 'Saves ~12–20 hrs/wk · Replaces ~$1,500+/mo in manual admin',
    },
    full: {
      d: 18,
      c: 2490,
      n: 'Full Team Pack (3+ workflows + Private Docs Q&A)',
      select: 'Multi-Tool Sync (CRM, inbox & billing)',
      payback: 'Saves ~20–35 hrs/wk across sales, admin & billing',
    },
  };
  const MODS = {
    docu: { d: 2, c: 250, n: 'Invoice / PDF auto-entry' },
    stripe: { d: 2, c: 250, n: 'QuickBooks / Xero / Stripe sync' },
    chatty: { d: 3, c: 300, n: '24/7 lead & booking bot' },
    dashboard: { d: 3, c: 350, n: 'Simple owner summary view' },
  };
  const daysEl = document.getElementById('days');
  const costEl = document.getElementById('cost');
  const paybackEl = document.getElementById('paybackNote');
  const pips = [...document.querySelectorAll('#pips i')];
  const partsLabel = document.getElementById('partsLabel');
  const parts = {};
  est.querySelectorAll('.part').forEach((p) => { parts[p.dataset.part] = p; });

  let curDays = 5;
  let curCost = 490;
  let estState = null;
  const money = (v) => '$' + Math.round(v).toLocaleString('en-US');

  function tween(from, to, set) {
    if (RM.matches || from === to) {
      set(to);
      return;
    }
    const t0 = performance.now();
    const dur = 450;
    const step = (now) => {
      const t = clamp((now - t0) / dur, 0, 1);
      const e = 1 - Math.pow(1 - t, 3);
      set(from + (to - from) * e);
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function readEst() {
    const scope = est.querySelector('input[name=scope]:checked').value;
    const mods = [...est.querySelectorAll('input[name=mod]:checked')].map((i) => i.value);
    const fast = est.querySelector('input[name=speed]:checked').value === 'fast';
    let d = SCOPES[scope].d;
    let c = SCOPES[scope].c;
    mods.forEach((m) => {
      d += MODS[m].d;
      c += MODS[m].c;
    });
    if (fast) {
      d = Math.max(3, Math.round(d * 0.7));
      c = Math.round((c * 1.2) / 10) * 10;
    }
    return { scope, mods, fast, d, c };
  }

  function renderEst() {
    const s = readEst();
    estState = s;
    const on = { core: true, head: true, fast: s.fast };
    Object.keys(MODS).forEach((m) => { on[m] = s.mods.includes(m); });
    let count = 0;
    Object.entries(parts).forEach(([k, el]) => {
      el.classList.toggle('on', !!on[k]);
      el.classList.toggle('off', !on[k]);
      if (on[k]) count++;
    });
    pips.forEach((p, i) => p.classList.toggle('on', i < count));
    partsLabel.textContent = `${count} of 7 parts`;
    if (paybackEl) paybackEl.textContent = SCOPES[s.scope].payback;

    const fd = curDays;
    const fc = curCost;
    curDays = s.d;
    curCost = s.c;
    tween(fd, s.d, (v) => { daysEl.textContent = Math.round(v) + ' days'; });
    tween(fc, s.c, (v) => { costEl.textContent = money(Math.round(v / 10) * 10); });
  }

  est.addEventListener('change', renderEst);
  est.addEventListener('submit', (e) => e.preventDefault());
  renderEst();

  document.getElementById('estCta').addEventListener('click', () => {
    const s = estState;
    const ta = document.getElementById('fb');
    const sel = document.getElementById('fi');
    const extra = s.mods.length ? ' + ' + s.mods.map((m) => MODS[m].n).join(' + ') : '';
    const summary = `Estimate selected: ${SCOPES[s.scope].n}${extra}, ${s.fast ? 'priority rush' : 'standard delivery'} (~${s.d} days, ${money(s.c)}).\n\nWhat we currently do by hand: `;
    if (!ta.value.trim() || ta.value.startsWith('Estimate selected:')) {
      ta.value = summary;
    }
    sel.value = SCOPES[s.scope].select;
    setTimeout(() => ta.focus({ preventScroll: true }), RM.matches ? 0 : 600);
  });

  document.querySelectorAll('[data-interest]').forEach((a) => {
    a.addEventListener('click', () => {
      document.getElementById('fi').value = a.dataset.interest;
    });
  });

  /* ---------- Brief Form: blur/submit validation + real POST or zero-dead-end fallback ---------- */
  const form = document.getElementById('briefForm');
  const submitBtn = document.getElementById('briefSubmit');
  const doneTitle = document.getElementById('doneTitle');
  const doneMsg = document.getElementById('doneMsg');
  const doneActions = document.getElementById('doneActions');
  const copyBriefBtn = document.getElementById('copyBriefBtn');
  const openMailBtn = document.getElementById('openMailBtn');
  const resetBriefBtn = document.getElementById('resetBriefBtn');

  const touched = new WeakSet();
  let lastPayloadText = '';

  function setFieldError(input, msg) {
    const errEl = document.getElementById(`${input.id}-err`);
    if (msg) {
      input.setAttribute('aria-invalid', 'true');
      if (errEl) errEl.textContent = msg;
    } else {
      input.removeAttribute('aria-invalid');
      if (errEl) errEl.textContent = '';
    }
  }

  function validateField(input) {
    const val = input.value.trim();
    if (input.required && !val) {
      if (input.id === 'fn') setFieldError(input, 'Please enter your name.');
      else if (input.id === 'fe') setFieldError(input, 'Please enter your email address.');
      else setFieldError(input, 'Please describe the task you want to automate.');
      return false;
    }
    if (input.type === 'email' && val && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
      setFieldError(input, 'Please enter a valid email address (like name@company.com).');
      return false;
    }
    setFieldError(input, '');
    return true;
  }

  [document.getElementById('fn'), document.getElementById('fe'), document.getElementById('fb')].forEach((input) => {
    if (!input) return;
    input.addEventListener('blur', () => {
      touched.add(input);
      validateField(input);
    });
    input.addEventListener('input', () => {
      if (touched.has(input) || input.getAttribute('aria-invalid') === 'true') {
        validateField(input);
      }
    });
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const gotcha = document.getElementById('fweb');
    if (gotcha && gotcha.value) return;

    const requiredFields = [
      document.getElementById('fn'),
      document.getElementById('fe'),
      document.getElementById('fb'),
    ];
    let firstBad = null;
    requiredFields.forEach((f) => {
      touched.add(f);
      if (!validateField(f) && !firstBad) firstBad = f;
    });
    if (firstBad) {
      firstBad.focus();
      return;
    }

    const fd = new FormData(form);
    const name = String(fd.get('name') || '').trim();
    const email = String(fd.get('email') || '').trim();
    const interest = String(fd.get('interest') || '').trim();
    const brief = String(fd.get('brief') || '').trim();
    const subject = `Automation brief from ${name}`;
    lastPayloadText = `Name: ${name}\nEmail: ${email}\nGoal: ${interest}\n\n${brief}`;
    const mailtoHref = `mailto:contact@attersap.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lastPayloadText)}`;

    if (FORM_ENDPOINT) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Sending...';
      try {
        const res = await fetch(FORM_ENDPOINT, {
          method: 'POST',
          headers: { Accept: 'application/json' },
          body: fd,
        });
        if (!res.ok) throw new Error('Request failed');
        doneTitle.textContent = 'Brief received — thank you!';
        doneMsg.textContent = `We got your message and will reply to ${email} within one business day.`;
        if (doneActions) doneActions.style.display = 'none';
        form.classList.add('sent');
        return;
      } catch {
        // Fall through to interactive copy/email fallback so no lead is ever lost
      } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = 'Send my workflow brief <span class="arr" aria-hidden="true">&rarr;</span>';
      }
    }

    doneTitle.textContent = 'Your brief is ready to send!';
    doneMsg.textContent = `Click "Open email app" below if you use a desktop mail app, or click "Copy brief text" and paste it into Gmail/Outlook to contact@attersap.com.`;
    if (openMailBtn) openMailBtn.href = mailtoHref;
    if (doneActions) doneActions.style.display = 'flex';
    form.classList.add('sent');
  });

  if (copyBriefBtn) {
    copyBriefBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(`To: contact@attersap.com\n\n${lastPayloadText}`);
        copyBriefBtn.textContent = 'Copied! Email to contact@attersap.com';
      } catch {
        copyBriefBtn.textContent = 'Copy failed — email contact@attersap.com';
      }
    });
  }

  if (resetBriefBtn) {
    resetBriefBtn.addEventListener('click', () => {
      form.classList.remove('sent');
      if (copyBriefBtn) copyBriefBtn.textContent = 'Copy brief text';
    });
  }

  /* ---------- Legal Dialogs ---------- */
  document.querySelectorAll('[data-dialog]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const dlg = document.getElementById(btn.dataset.dialog);
      if (dlg && typeof dlg.showModal === 'function') dlg.showModal();
    });
  });

  document.querySelectorAll('.legal-dialog').forEach((dlg) => {
    const closeBtn = dlg.querySelector('.dialog-close');
    if (closeBtn) closeBtn.addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) dlg.close();
    });
  });

  /* ---------- Reduced motion, live in both directions ---------- */
  function pinToFinalStates() {
    document.querySelectorAll('[data-reveal]').forEach((el) => el.classList.add('in', 'done'));
    document.querySelectorAll('[data-count]').forEach((el) => {
      el.textContent = (el.dataset.prefix || '') + el.dataset.count + (el.dataset.suffix || '');
    });
    pars.forEach((p) => { p.el.style.transform = ''; p.last = ''; });
    mqTracks.forEach((m) => { m.t.style.transform = ''; m.last = ''; });
    if (estState) {
      daysEl.textContent = curDays + ' days';
      costEl.textContent = money(curCost);
    }
    measure();
  }

  function unpinFinalStates() {
    traceOff = -1;
    nodes.forEach((n) => { n.on = null; });
    pars.forEach((p) => { p.last = ''; });
    darks.forEach((d) => { d.last = -1; });
  }

  RM.addEventListener('change', (e) => {
    if (e.matches) pinToFinalStates();
    else {
      applyHeroMode();
      measure();
      if (mqOn && mqRaf === null) {
        mqMeasure();
        mqPrev = 0;
        mqRaf = requestAnimationFrame(mqLoop);
      }
    }
  });

  if (RM.matches) pinToFinalStates();
  applyHeroMode();
  measure();
})();
