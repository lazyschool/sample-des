/* Adil Rasheed: sample portfolio. Fictional demonstration created by Tavzuran. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const small = matchMedia('(max-width: 760px)');

  /* ── visibility: runs work only for what is on screen ── */
  const live = new Set();
  const watch = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? live.add(e.target) : live.delete(e.target)), { rootMargin: '10% 0px' });
  const jobs = [];
  const whenLive = (el, fn) => { if (el) { watch.observe(el); jobs.push([el, fn]); } };

  /* ── pages: #work and #about are pages; any other hash is a spot inside one ── */
  const pages = $$('.page'), wipe = $('.wipe'), nav = $('.nav');
  const wait = ms => new Promise(r => setTimeout(r, ms));
  let current = null, busy = false;

  const target = () => {
    let el = null;
    try { el = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch { /* malformed hash */ }
    const page = el && el.closest('.page');
    return page ? { page, el } : { page: pages[0], el: pages[0] };
  };
  const place = ({ page, el }, focus) => {
    const top = el === page ? 0 : el.getBoundingClientRect().top + scrollY - (el.tagName === 'SECTION' ? 0 : 70);
    scrollTo({ top, behavior: 'instant' });
    if (focus) (el === page ? $('h1', page) : $('h1,h2', el))?.focus({ preventScroll: true });
  };
  const show = page => {
    pages.forEach(p => { p.hidden = p !== page; });
    $$('[data-nav]').forEach(a => a.dataset.nav === page.id ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    document.title = `${page.dataset.title}: Adil Rasheed, creative designer (sample website)`;
    current = page;
    nav.classList.remove('up');
    fitAll();
  };
  async function route() {
    const t = target();
    if (t.page === current) {
      if (t.el === t.page) scrollTo({ top: 0, behavior: calm ? 'instant' : 'smooth' });
      return;
    }
    if (busy) return;
    busy = true;
    if (current && !calm) {
      wipe.classList.add('a');
      await wait(640);
      const now = target(); show(now.page); place(now, true);
      await wait(60);
      wipe.classList.replace('a', 'b');
      await wait(640);
      const p = wipe.firstElementChild; p.style.transition = 'none';
      wipe.classList.remove('b'); p.getBoundingClientRect(); p.style.transition = '';
    } else { const first = !current; show(t.page); place(t, !first); }
    busy = false;
    if (target().page !== current) route();
  }
  addEventListener('hashchange', route);
  // clicking the link of the page you are already on goes back to the top
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (a && a.getAttribute('href') === location.hash) route();
  });

  /* ── justified variable type: letters share one line and squash each other ── */
  const fits = [];
  function setupFit(host, parts) {
    const letters = parts.flatMap(p => {
      const text = p.textContent; p.textContent = '';
      return [...text].map(ch => {
        const i = document.createElement('i'); i.textContent = ch === ' ' ? '\u00a0' : ch; p.append(i); return { el: i, a: 0, b: 0, w: .4, cx: 0 };
      });
    });
    const f = { host, letters, ok: false };
    f.measure = () => {
      const size = (k, wt) => letters.forEach(l => { l.el.style.setProperty('--wd', k); l.el.style.setProperty('--wt', wt); });
      size(50, 760); letters.forEach(l => { l.a = l.el.getBoundingClientRect().width; });
      size(150, 900); letters.forEach(l => { l.b = l.el.getBoundingClientRect().width - l.a; });
      f.W = host.clientWidth; f.min = letters.reduce((s, l) => s + l.a, 0); f.ok = f.W > 0 && letters[0].a > 0;
      const ls = parseFloat(getComputedStyle(letters[0].el).letterSpacing) || 0; f.W -= ls * 0;
      f.paint(0, true);
    };
    f.paint = (t, now) => {
      if (!f.ok) return;
      const n = letters.length, r = host.getBoundingClientRect(), near = pointer.on && pointer.y > r.top - 160 && pointer.y < r.bottom + 160;
      let x = 0;
      letters.forEach((l, i) => {
        const idle = .42 + .4 * Math.sin(t / 1500 - i * .62) * (calm ? 0 : 1) + (calm ? .25 * Math.sin(i * 1.7) : 0);
        const d = near ? Math.exp(-(((pointer.x - r.left - l.cx) / (f.W * .13)) ** 2)) * 1.5 + .06 : idle;
        l.w = now ? d : lerp(l.w, d, .09);
      });
      let k = (f.W - f.min) / letters.reduce((s, l) => s + l.b * l.w, 0);
      const vals = letters.map(l => clamp(l.w * k));
      for (let pass = 0; pass < 3; pass++) { // hand back whatever the clamping took
        const miss = f.W - f.min - letters.reduce((s, l, i) => s + l.b * vals[i], 0);
        const room = letters.reduce((s, l, i) => s + l.b * (miss > 0 ? 1 - vals[i] : vals[i]), 0);
        if (Math.abs(miss) < .5 || room < 1) break;
        letters.forEach((l, i) => { vals[i] = clamp(vals[i] + (miss > 0 ? 1 - vals[i] : vals[i]) * miss / room); });
      }
      letters.forEach((l, i) => {
        l.el.style.setProperty('--wd', (50 + vals[i] * 100).toFixed(1)); l.el.style.setProperty('--wt', (760 + vals[i] * 140).toFixed(0));
        const w = l.a + l.b * vals[i]; l.cx = x + w / 2; x += w;
      });
    };
    fits.push(f); whenLive(host, t => f.paint(t));
  }
  const pointer = { x: 0, y: 0, on: false };
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { pointer.x = e.clientX; pointer.y = e.clientY; pointer.on = true; } }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { pointer.on = false; });

  const bigLines = $$('.h-big .fit');
  let bigMode = null;
  function buildBig() { // one line on wide screens, two justified lines on phones
    if (bigMode === small.matches) return; bigMode = small.matches;
    for (let i = fits.length - 1; i >= 0; i--) if (fits[i].big) { const j = jobs.findIndex(x => x[0] === fits[i].host); if (j > -1) jobs.splice(j, 1); fits.splice(i, 1); }
    const start = fits.length;
    if (bigMode) bigLines.forEach(l => setupFit(l, [l])); else setupFit($('.h-big'), bigLines);
    fits.slice(start).forEach(f => { f.big = true; });
  }
  $$('.fit.solo').forEach(l => setupFit(l, [l]));
  const fitAll = () => { buildBig(); fits.forEach(f => f.host.offsetParent !== null && f.measure()); };

  /* ── hand-drawn line: resample a path and let it wander ── */
  function wobble(path, amp) {
    const L = path.getTotalLength(), n = Math.max(5, Math.round(L / 15)), pts = [];
    const p1 = Math.random() * 9, p2 = Math.random() * 9, f1 = .012 + Math.random() * .012, f2 = .05 + Math.random() * .03;
    for (let i = 0; i <= n; i++) {
      const s = L * i / n, p = path.getPointAtLength(s);
      pts.push([p.x + amp * (Math.sin(s * f1 + p1) + .4 * Math.sin(s * f2 + p2)), p.y + amp * (Math.cos(s * f1 * 1.2 + p2) + .4 * Math.sin(s * f2 + p1))]);
    }
    let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
    for (let i = 1; i < pts.length - 1; i++) { const [x, y] = pts[i], [a, b] = pts[i + 1]; d += `Q${x.toFixed(1)} ${y.toFixed(1)} ${((x + a) / 2).toFixed(1)} ${((y + b) / 2).toFixed(1)}`; }
    const e = pts[pts.length - 1]; return d + `L${e[0].toFixed(1)} ${e[1].toFixed(1)}`;
  }
  const portrait = $('.portrait'), inkPaths = $$('#ink path');
  const source = inkPaths.map(p => { const c = document.createElementNS('http://www.w3.org/2000/svg', 'path'); c.setAttribute('d', p.getAttribute('d')); return c; });
  $('#peekink').innerHTML = $('#ink').innerHTML;
  const peekPaths = $$('#peekink path');
  let frames = [];
  inkPaths.forEach((p, i) => { p.setAttribute('pathLength', 1); p.style.setProperty('--i', i); });
  function redraw(amp) {
    // same wander, three slightly different passes: the line stays alive once drawn
    frames = source.map(s => { const base = wobble(s, amp); const tmp = s.cloneNode(); tmp.setAttribute('d', base); return calm ? [base] : [base, wobble(tmp, .9), wobble(tmp, .9)]; });
    inkPaths.forEach((p, i) => p.setAttribute('d', frames[i][0])); peekPaths.forEach((p, i) => p.setAttribute('d', frames[i][0]));
  }
  redraw(1.7);
  $('#redraw').addEventListener('click', () => {
    portrait.classList.remove('go'); redraw(2 + Math.random() * 3.5); portrait.getBoundingClientRect(); requestAnimationFrame(() => portrait.classList.add('go'));
  });
  let boilAt = 0, frame = 0;
  const boil = paths => t => { if (calm || t - boilAt < 210) return; boilAt = t; frame = (frame + 1) % 3; paths.forEach((p, i) => p.setAttribute('d', frames[i][frame])); };
  whenLive(portrait, boil(inkPaths)); whenLive($('.peek'), boil(peekPaths));

  /* ── eyes follow the pointer, or drift with the scroll on touch ── */
  $$('.pupils').forEach(g => {
    const svg = g.closest('svg'), r = +g.dataset.r || 9; let x = 0, y = 0;
    whenLive(svg, t => {
      const b = g.getBoundingClientRect(); let dx, dy;
      if (pointer.on) { dx = pointer.x - (b.left + b.width / 2); dy = pointer.y - (b.top + b.height / 2); }
      else { dx = Math.sin(t / 1700) * 300; dy = Math.cos(t / 2300) * 120; }
      const d = Math.hypot(dx, dy) || 1, m = Math.min(1, d / 260) * r;
      x = lerp(x, dx / d * m, .14); y = lerp(y, dy / d * m * .7, .14);
      if (!calm) g.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)})`);
    });
  });

  /* ── arrivals ── */
  const arrive = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add(e.target === portrait ? 'go' : 'in'); arrive.unobserve(e.target); } }), { threshold: .25 });
  $$('.scrib').forEach(s => { $$('path', s).forEach((p, i) => p.style.setProperty('--i', s.classList.contains('drawers') ? i * .55 : i)); arrive.observe(s); });
  [portrait, $('.peek'), $('.p-title'), $('.w-title')].forEach(el => arrive.observe(el));
  arrive.observe($('.a-hero')); // the peeking head starts off-screen, so its section triggers it
  new MutationObserver(() => $('.a-hero').classList.contains('in') && $('.peek').classList.add('in')).observe($('.a-hero'), { attributes: true });

  /* ── scroll-linked things ── */
  const plx = $$('[data-plx]').map(el => ({ el, k: +el.dataset.plx }));
  const bus = $('#bus'), track = $('#owltrack'), pin = $('.o-pin'), low = $('.o-low'), wash = $('.wash'), line = $('#line'), garments = $$('.gar');
  const dest = $('#dest'), stops = ['N9 HOME', 'N9 NEARLY', 'N9 YOUR BED'];
  let lastY = scrollY, vel = 0, spin = 0;
  const through = el => { const r = el.getBoundingClientRect(); return clamp((innerHeight - r.top) / (innerHeight + r.height)); };

  if (!calm) {
    plx.forEach(({ el, k }) => whenLive(el, () => {
      if (el.offsetParent === null && !(el instanceof SVGElement)) return;
      const host = el.closest('section').getBoundingClientRect();
      const inHero = el.closest('.hero');
      const p = inHero ? clamp(-host.top / host.height) : (host.top + host.height / 2 - innerHeight / 2) / innerHeight * -.5;
      el.style.translate = `0 ${(p * k * (small.matches ? .4 : 1.6)).toFixed(1)}px`;
    }));
    whenLive(track, () => {
      const r = track.getBoundingClientRect(), p = clamp(-r.top / (r.height - innerHeight));
      const e = 1 - (1 - p) ** 2;
      pin.style.setProperty('--s', lerp(.3, 1, e).toFixed(4)); pin.style.setProperty('--b', lerp(.95, .45, p).toFixed(3));
      const s = stops[Math.min(2, Math.floor(p * 3))]; if (dest.textContent !== s) dest.textContent = s;
    });
    whenLive(low, () => low.style.setProperty('--d', clamp(through(low) * 1.5 - .12).toFixed(4)));
  } else low.style.setProperty('--d', 1);

  /* washing: garments swing with scroll speed, drum follows it */
  const swing = garments.map((_, i) => ({ a: 0, v: 0, m: .8 + (i * 37 % 10) / 20 }));
  whenLive(line, t => {
    line.style.setProperty('--pan', clamp(through(line) * 1.25 - .1).toFixed(3));
    if (calm) return;
    garments.forEach((g, i) => {
      const s = swing[i]; const wind = Math.sin(t / 1300 + i * .9) * .035;
      s.v += (-s.a * .035 + clamp(vel, -60, 60) * .009 * s.m + wind); s.v *= .94; s.a = clamp(s.a + s.v, -26, 26);
      g.style.setProperty('--sw', s.a.toFixed(2) + 'deg');
    });
  });
  const tumble = $('#tumble'), water = $('#water'), bubs = $$('.bub');
  const paintWater = t => { let d = 'M120 700V520'; for (let x = 120; x <= 680; x += 20) d += `L${x} ${(478 + Math.sin(x / 60 + t / 380) * 13 + Math.sin(x / 31 - t / 520) * 6).toFixed(1)}`; water.setAttribute('d', d + 'V700Z'); };
  paintWater(0);
  whenLive($('.drum'), t => {
    if (calm) return;
    spin += .55 + clamp(Math.abs(vel), 0, 60) * .16; tumble.style.transform = `rotate(${spin.toFixed(1)}deg)`; paintWater(t);
    bubs.forEach((b, i) => { const p = (t / (2600 + i * 500) + i * .23) % 1; b.style.transform = `translate(${(Math.sin(t / 400 + i) * 10).toFixed(1)}px,${(-p * 150 + 60).toFixed(1)}px)`; b.style.opacity = 1 - p; });
  });

  /* ── salt tins: a flat label wrapped round a real cylinder, column by column ── */
  const LW = 1600, F = 'Anybody, "Arial Black", sans-serif';
  const type = (c, txt, x, y, size, wdth, wght, col, align = 'left') => {
    // canvas has no variation settings, so width comes from font-stretch where supported and from scaling to fit
    c.save(); c.font = `${wght} ${size}px ${F}`; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillStyle = col;
    const w = c.measureText(txt).width, sx = wdth / w; c.translate(align === 'center' ? x - wdth / 2 : x, y); c.scale(sx, 1); c.fillText(txt, 0, 0); c.restore();
  };
  const labels = {
    a(c, H) {
      c.fillStyle = '#F4EDDC'; c.fillRect(0, 0, LW, H);
      c.fillStyle = '#10261C'; c.fillRect(0, 0, LW, H * .045);
      for (let k = 0; k < 2; k++) {
        const x = k * LW / 2; type(c, 'PINCH', x + 30, H * .47, H * .52, LW / 2 - 60, 900, '#10261C');
        c.fillStyle = '#FF5A36'; c.beginPath(); c.arc(x + 220, H * .75, H * .145, Math.PI, 0); c.fill();
        c.save(); c.translate(x + 470, H * .62); type(c, 'Fine sea salt', 0, 34, 52, 260, 800, '#10261C'); type(c, 'for ordinary Tuesdays', 0, 78, 34, 290, 500, '#10261C'); c.restore();
      }
      c.strokeStyle = '#2B3FD6'; c.lineWidth = H * .026; c.lineCap = 'round';
      for (let r = 0; r < 4; r++) { c.beginPath(); for (let x = 0; x <= LW; x += 8) c.lineTo(x, H * (.79 + r * .058) + Math.sin(x / LW * Math.PI * 32 + r * 1.2) * H * .014); c.stroke(); }
    },
    b(c, H) {
      c.fillStyle = '#C9F73A'; c.fillRect(0, 0, LW, H);
      c.fillStyle = '#10261C'; for (let i = 0; i < 16; i++) c.fillRect(i * 100, H * .66, 50, H);
      c.fillRect(0, H * .62, LW, H * .04);
      for (let k = 0; k < 2; k++) type(c, 'PINCH', k * 800 + 40, H * .53, H * .5, 720, 900, '#10261C');
    },
    c(c, H) {
      c.fillStyle = '#1B4A32'; c.fillRect(0, 0, LW, H);
      c.fillStyle = '#F4EDDC'; for (let y = 0; y < 5; y++) for (let x = 0; x < 20; x++) { c.beginPath(); c.arc(x * 80 + (y % 2) * 40, H * (.6 + y * .085), 13 - y * 1.5, 0, 7); c.fill(); }
      for (let k = 0; k < 2; k++) type(c, 'PINCH', k * 800 + 40, H * .47, H * .42, 720, 900, '#F4EDDC');
    }
  };
  const tins = $$('.tin').map((cv, i) => ({ cv, kind: cv.dataset.tin, x: cv.getContext('2d'), a: [.35, 2.2, 1][i], v: 0, last: null, dirty: true }));
  function sizeTin(t) {
    const w = t.cv.offsetWidth, h = t.cv.offsetHeight; if (!w) return;
    const dpr = Math.min(devicePixelRatio || 1, 2); t.cv.width = Math.round(w * dpr); t.cv.height = Math.round(h * dpr);
    const H = Math.round(LW / (Math.PI * w) * h); t.tex = document.createElement('canvas'); t.tex.width = LW; t.tex.height = H; labels[t.kind](t.tex.getContext('2d'), H); t.last = null;
  }
  function paintTin(t) {
    if (!t.tex || t.last !== null && Math.abs(t.last - t.a) < .0008) return; t.last = t.a;
    const c = t.x, W = t.cv.width, Hc = t.cv.height, r = W / 2, b = r * .25, h = Hc - 2 * b, H = t.tex.height;
    c.clearRect(0, 0, W, Hc);
    for (let x = 0; x < W; x++) {
      const q = (x + .5 - r) / r, drop = b * Math.sqrt(1 - q * q);
      let u = ((Math.asin(q) + t.a) / (2 * Math.PI)) % 1; if (u < 0) u++;
      c.drawImage(t.tex, Math.min(LW - 2, u * LW), 0, 2, H, x, b + drop, 1.6, h);
    }
    // light from the upper left
    c.globalCompositeOperation = 'source-atop';
    const g = c.createLinearGradient(0, 0, W, 0);
    [[0, 'rgba(40,14,6,.38)'], [.1, 'rgba(40,14,6,.08)'], [.24, 'rgba(255,255,255,.34)'], [.34, 'rgba(255,255,255,.06)'], [.55, 'rgba(40,14,6,.06)'], [.8, 'rgba(40,14,6,.42)'], [.95, 'rgba(40,14,6,.66)'], [1, 'rgba(120,40,16,.55)']].forEach(s => g.addColorStop(...s));
    c.fillStyle = g; c.fillRect(0, 0, W, Hc);
    c.globalCompositeOperation = 'source-over';
    const rim = (y, lw, col) => { c.beginPath(); c.ellipse(r, y, r - lw / 2, b - lw / 2, 0, 0, Math.PI); c.strokeStyle = col; c.lineWidth = lw; c.stroke(); };
    const metal = c.createLinearGradient(0, 0, W, 0); [[0, '#8C8272'], [.22, '#FFFDF6'], [.45, '#C9BFAB'], [.8, '#6F6557'], [1, '#A89B86']].forEach(s => metal.addColorStop(...s));
    rim(b + h - r * .02, r * .07, metal);
    // lid
    c.beginPath(); c.ellipse(r, b, r, b, 0, 0, 7); c.fillStyle = metal; c.fill();
    c.beginPath(); c.ellipse(r, b, r * .93, b * .9, 0, 0, 7); c.fillStyle = '#7E7464'; c.fill();
    const lid = c.createLinearGradient(0, 0, W, b * 2); lid.addColorStop(0, '#FFFDF6'); lid.addColorStop(.6, '#D8CEB8'); lid.addColorStop(1, '#A89B86');
    c.beginPath(); c.ellipse(r, b + r * .02, r * .9, b * .86, 0, 0, 7); c.fillStyle = lid; c.fill();
    c.beginPath(); c.ellipse(r + (t.kind === 'c' ? 0 : r * .3), b * (t.kind === 'c' ? 1 : .95), r * .24, b * .24, 0, 0, 7); c.fillStyle = '#10261C'; c.fill();
  }
  tins.forEach(t => {
    let px = null;
    t.cv.addEventListener('pointerdown', e => { px = t.kind === 'c' ? -e.clientY : e.clientX; t.cv.setPointerCapture(e.pointerId); });
    t.cv.addEventListener('pointermove', e => { if (px === null) return; const n = t.kind === 'c' ? -e.clientY : e.clientX; t.v = -(n - px) / (t.cv.offsetWidth / 2); t.a += t.v; px = n; t.held = true; });
    const drop = () => { px = null; t.held = false; }; ['pointerup', 'pointercancel'].forEach(n => t.cv.addEventListener(n, drop));
  });
  const gr = $('#grains'), gx = gr.getContext('2d'); let salt = [];
  function sizeSalt() { gr.width = Math.min(1600, gr.offsetWidth); gr.height = gr.width * .625; }
  whenLive($('#saltscene'), () => {
    tins.forEach((t, i) => { if (!calm && !t.held) { t.v = lerp(t.v, .0035 * (i === 1 ? -1.4 : 1), .05); t.a += t.v + vel * .0016 * (i === 1 ? -1 : 1); } paintTin(t); });
    if (!gr.width || calm) return;
    const k = gr.width / 1600; gx.clearRect(0, 0, gr.width, gr.height); gx.fillStyle = '#FFF9EC';
    for (let i = 0; i < 5; i++) salt.push({ x: 1158 + Math.random() * 10, y: 548 + Math.random() * 14, vx: 0, vy: 0, slide: 1, s: 2.5 + Math.random() * 4, hit: false });
    salt = salt.filter(p => {
      if (p.slide) { p.x += 3.4; p.y += 5; if (p.y > 636) { p.slide = 0; p.vx = .2 + Math.random() * .7; p.vy = 4; } gx.fillRect(p.x * k, p.y * k, p.s * k, p.s * k); return true; }
      p.vy += .34; p.x += p.vx; p.y += p.vy;
      if (!p.hit && p.y > 786 + Math.abs(p.x - 1236) * .3) { p.hit = true; if (Math.random() < .55) return false; p.vy = -1.5 - Math.random() * 3; p.vx = (Math.random() - .5) * 7; }
      gx.fillRect(p.x * k, p.y * k, p.s * k, p.s * k); return p.y < 930;
    });
  });

  /* ── magazine: send the top copy to the back ── */
  const covers = $$('.cover'); let order = covers.slice();
  const deal = () => order.forEach((c, i) => { c.dataset.p = i; }); deal();
  $('#stack').addEventListener('click', () => {
    const top = order.shift(); order.push(top); top.classList.remove('fly'); top.getBoundingClientRect(); top.classList.add('fly'); deal();
    $('#issue').textContent = order[0].dataset.n; setTimeout(() => top.classList.remove('fly'), 760);
  });

  /* ── services: hover with a mouse, the line nearest the middle on touch ── */
  const rows = $$('#servlist li'), hover = matchMedia('(hover: hover)').matches;
  if (hover) rows.forEach(r => { r.addEventListener('pointerenter', () => rows.forEach(o => o.classList.toggle('on', o === r))); });
  if (hover) rows[0].classList.add('on');
  else whenLive($('#servlist'), () => {
    let best = null, bd = 1e9; rows.forEach(r => { const b = r.getBoundingClientRect(), d = Math.abs(b.top + b.height / 2 - innerHeight * .5); if (d < bd) { bd = d; best = r; } });
    rows.forEach(r => r.classList.toggle('on', r === best));
  });

  /* ── stickers ── */
  $$('#stickers li').forEach(s => {
    let x = 0, y = 0, sx = 0, sy = 0, down = false;
    s.addEventListener('pointerdown', e => { down = true; sx = e.clientX - x; sy = e.clientY - y; s.setPointerCapture(e.pointerId); s.classList.add('drag'); });
    s.addEventListener('pointermove', e => { if (!down) return; x = e.clientX - sx; y = e.clientY - sy; s.style.setProperty('--dx', x + 'px'); s.style.setProperty('--dy', y + 'px'); });
    ['pointerup', 'pointercancel'].forEach(n => s.addEventListener(n, () => { down = false; s.classList.remove('drag'); }));
  });

  /* ── about: the headline prints itself twice ── */
  const twice = $('.twice');
  whenLive(twice, t => {
    if (calm) return;
    const x = pointer.on ? (pointer.x / innerWidth - .5) * .22 : Math.sin(t / 1400) * .08, y = pointer.on ? (pointer.y / innerHeight - .5) * .2 : Math.cos(t / 1700) * .07;
    twice.style.setProperty('--tx', x.toFixed(3) + 'em'); twice.style.setProperty('--ty', y.toFixed(3) + 'em');
  });

  /* ── about: the mug ── */
  //        top  bottom height handle handleY tilt  steam fill
  const M = [[230, 214, 270, 105, .5, 0, 1, 0], [230, 214, 270, 105, .5, 0, 0, 0], [410, 190, 200, 205, .34, -7, 0, 0], [270, 226, 210, 118, .5, 0, 1, 1]];
  const mug = $('#mug'), steps = $$('.st'), q = s => $(s, mug);
  let mp = -1;
  function paintMug(p) {
    if (Math.abs(p - mp) < .001) return; mp = p;
    const i = Math.min(2, Math.floor(p)), f = p - i, e = f * f * (3 - 2 * f), [tw, bw, h, hd, hy, tilt, steam, fill] = M[i].map((v, j) => lerp(v, M[i + 1][j], e));
    const cx = 325, by = 470, ty = by - h, l = cx - tw / 2, r = cx + tw / 2, bl = cx - bw / 2, br = cx + bw / 2, ry = tw * .1, c = 26 + fill * 40;
    const k = c / h, body = `M${l} ${ty}L${lerp(bl, l, k)} ${by - c}Q${bl} ${by} ${bl + c} ${by}H${br - c}Q${br} ${by} ${lerp(br, r, k)} ${by - c}L${r} ${ty}`;
    q('#mugbody').setAttribute('d', body); q('#mugfill').setAttribute('d', body + `A${tw / 2} ${ry} 0 0 1 ${l} ${ty}Z`);
    q('#mugrim').setAttribute('d', `M${l} ${ty}A${tw / 2} ${ry} 0 1 1 ${r} ${ty}A${tw / 2} ${ry} 0 1 1 ${l} ${ty}`);
    const at = k => lerp(r, br, k), y1 = ty + h * .16, y2 = ty + h * .74, my = hd * hy;
    q('#mughandle').setAttribute('d', `M${at(.16)} ${y1}C${at(.16) + hd * 1.3} ${y1 - my} ${at(.74) + hd * 1.35} ${y2 + my * .6} ${at(.74)} ${y2}M${at(.27)} ${y1 + h * .13}C${at(.3) + hd * .85} ${y1 + h * .08 - my * .5} ${at(.62) + hd * .85} ${y2 - h * .06 + my * .2} ${at(.62)} ${y2 - h * .13}`);
    const s = (x, o) => `M${x} ${ty - 40}C${x - 26} ${ty - 72} ${x + 26} ${ty - 96} ${x} ${ty - 130 - o}`;
    q('#mugsteam').setAttribute('d', s(cx - 46, 0) + s(cx, 22) + s(cx + 46, 0)); q('#mugsteam').style.opacity = steam;
    q('#mugfill').style.opacity = fill; q('#mugask').style.opacity = clamp(1 - Math.abs(p - 1) * 2.4);
    ['#mugfill', '#mugbody', '#mugrim', '#mughandle'].forEach(n => q(n).setAttribute('transform', `${n === '#mugfill' ? 'translate(-13 11) ' : ''}rotate(${tilt.toFixed(2)} ${cx} ${by})`));
  }
  paintMug(0);
  whenLive($('.way'), () => {
    const line = innerHeight * (small.matches ? .68 : .5), at = steps.map(s => { const b = s.getBoundingClientRect(); return b.top + b.height * (small.matches ? .4 : .5) - line; });
    let p = 0; for (let i = 0; i < 3; i++) if (at[i] <= 0) p = i + clamp((-at[i] / (at[i + 1] - at[i]) - .3) / .4);
    if (at[3] <= 0) p = 3; paintMug(calm ? Math.round(p) : p);
  });

  /* ── one loop ── */
  function tick(t) {
    const y = scrollY, dy = y - lastY; vel = lerp(vel, dy, .2); if (Math.abs(vel) < .01) vel = 0;
    if (dy > 4 && y > 300) nav.classList.add('up'); else if (dy < -4 || y < 80) nav.classList.remove('up');
    lastY = y; jobs.forEach(([el, fn]) => live.has(el) && fn(t)); requestAnimationFrame(tick);
  }
  const measureAll = () => { fitAll(); tins.forEach(t => { sizeTin(t); paintTin(t); }); sizeSalt(); };
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(measureAll, 120); });
  // tins start on a hidden page if someone lands on About; size them when Work appears
  new ResizeObserver(es => es.forEach(() => { tins.forEach(sizeTin); sizeSalt(); })).observe($('.p-stage'));

  history.scrollRestoration = 'manual';
  if (target().el === target().page) addEventListener('load', () => requestAnimationFrame(() => scrollTo({ top: 0, behavior: 'instant' })), { once: true });
  route(); requestAnimationFrame(tick);
  const ready = document.fonts ? Promise.all([document.fonts.load('900 40px Anybody'), document.fonts.ready]) : Promise.resolve();
  ready.then(measureAll, measureAll);
})();
