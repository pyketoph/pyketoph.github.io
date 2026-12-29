/* PYKETO — menú, índice con filtros y vista previa, galería con visor, videos que cargan al tocar play. */
{
  document.documentElement.classList.add('js');
  const hd = document.querySelector('.hd');
  const viaje = document.querySelector('.viaje'), solid = () => hd.classList.toggle('solid', scrollY > (viaje ? viaje.offsetHeight - viaje.firstElementChild.offsetHeight + 40 : 40) || !document.querySelector('.hero,.ap'));
  addEventListener('scroll', solid, { passive: true }); solid();

  // the logo draws itself when it comes into view, and again when pointed at in the header
  const seen = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add('go'); seen.unobserve(x.target); } }), { threshold: .35 });
  document.querySelectorAll('.lg.ver').forEach(l => {
    const t = l.closest('.ttl'); // on the cover it waits for the title
    if (!t || t.classList.contains('on')) return seen.observe(l);
    const m = new MutationObserver(() => { if (t.classList.contains('on')) { m.disconnect(); seen.observe(l); } });
    m.observe(t, { attributes: true, attributeFilter: ['class'] });
  });
  const mark = hd.querySelector('.mark .lg');
  mark.parentElement.addEventListener('mouseenter', () => { if (mark.getAnimations({ subtree: true }).some(a => a.playState === 'running')) return; mark.classList.remove('go'); void mark.getBoundingClientRect(); mark.classList.add('go'); });

  const menu = hd.querySelector('.menu');
  menu.addEventListener('click', () => {
    const open = hd.classList.toggle('open');
    menu.setAttribute('aria-expanded', open); menu.textContent = open ? 'Cerrar' : 'Menú';
    document.body.style.overflow = open ? 'hidden' : '';
  });

  // home: the menu slides to each part of the page, and marks the one on screen
  const parts = [...document.querySelectorAll('[data-nav]')];
  if (parts.length) {
    const calm = matchMedia('(prefers-reduced-motion:reduce)');
    document.addEventListener('click', ev => {
      const a = ev.target.closest('a[href^="#"]:not(.skip)');
      const to = a && !ev.metaKey && !ev.ctrlKey && !ev.shiftKey && document.getElementById(a.hash.slice(1));
      if (!to) return;
      ev.preventDefault();
      if (hd.classList.contains('open')) menu.click();
      const top = to.id === 'main';
      history.replaceState(null, '', top ? location.pathname : a.hash);
      top ? scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' }) : to.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' });
    });
    const links = [...hd.querySelectorAll('nav a')];
    const mark = () => {
      const end = scrollY + innerHeight > document.documentElement.scrollHeight - 4;
      const on = end ? parts[parts.length - 1] : parts.filter(p => p.getBoundingClientRect().top < innerHeight * .45).pop();
      links.forEach(l => { on && l.hash === '#' + on.dataset.nav ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current'); });
    };
    addEventListener('scroll', mark, { passive: true }); addEventListener('resize', mark); addEventListener('load', () => setTimeout(mark, 60)); mark();
  }

  // project opening: the background film starts by itself, rests when it is off screen, and never moves for those who asked for calm
  const film = document.querySelector('.ap video,.f1 video');
  if (film && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
    film.muted = true;
    film.addEventListener('playing', () => film.parentElement.classList.add('on'), { once: true });
    new IntersectionObserver(([en]) => { en.isIntersecting ? film.play().catch(() => {}) : film.pause(); }).observe(film);
  }

  // how the logo is built: it starts from the empty grid when it comes into view; if the phone refuses to play it, the finished logo
  const obra = document.querySelector('.obra');
  if (obra) {
    const fija = () => { obra.poster = obra.dataset.poster; };
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) fija();
    else {
      let ve = false;
      const andar = () => { if (ve && obra.paused) obra.play().catch(x => { if (x.name === 'NotAllowedError') fija(); }); };
      new IntersectionObserver(([en]) => { ve = en.isIntersecting; ve ? andar() : obra.pause(); }, { threshold: .3 }).observe(obra);
      addEventListener('touchend', andar, { passive: true }); // saving battery, iPhones only play after a touch
    }
  }

  // fade images in once loaded
  document.querySelectorAll('img[data-l]').forEach(i => {
    const done = () => i.removeAttribute('data-l');
    i.complete ? done() : i.addEventListener('load', done, { once: true });
  });

  // light protection: no right-click / drag on photos
  document.addEventListener('contextmenu', e => { if (e.target.tagName === 'IMG') e.preventDefault(); });
  document.addEventListener('dragstart', e => { if (e.target.tagName === 'IMG') e.preventDefault(); });

  // index: every division one under the other, or a single one
  document.querySelectorAll('.idx').forEach(ix => {
    const bs = [...ix.querySelectorAll('.flt button')], dv = ix.querySelectorAll('.dv');
    bs.forEach(b => b.addEventListener('click', () => {
      bs.forEach(x => x.setAttribute('aria-pressed', x === b));
      dv.forEach(d => { d.hidden = !!b.dataset.c && d.dataset.c !== b.dataset.c; });
    }));
  });

  // lightbox
  const gal = document.querySelector('.gal');
  if (gal) {
    const items = [...gal.querySelectorAll('button')];
    const lb = document.createElement('div');
    lb.className = 'lb'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', 'Visor de fotos');
    lb.innerHTML = '<img alt=""><button class="x" aria-label="Cerrar">✕</button><button class="pv2" aria-label="Anterior">←</button><button class="nx" aria-label="Siguiente">→</button><div class="n"></div>';
    document.body.appendChild(lb);
    const im = lb.querySelector('img'), n = lb.querySelector('.n');
    let i = 0, last = null;
    const show = k => {
      i = (k + items.length) % items.length;
      im.src = items[i].dataset.full; im.alt = items[i].querySelector('img').alt;
      n.textContent = `${String(i + 1).padStart(2, '0')} / ${String(items.length).padStart(2, '0')}`;
      [i + 1, i - 1].forEach(j => { new Image().src = items[(j + items.length) % items.length].dataset.full; });
    };
    const open = k => { last = document.activeElement; show(k); lb.classList.add('on'); document.body.style.overflow = 'hidden'; lb.querySelector('.x').focus(); };
    const close = () => { lb.classList.remove('on'); document.body.style.overflow = ''; last && last.focus(); };
    items.forEach((b, k) => b.addEventListener('click', () => open(k)));
    lb.querySelector('.x').onclick = close;
    lb.querySelector('.pv2').onclick = () => show(i - 1);
    lb.querySelector('.nx').onclick = () => show(i + 1);
    lb.addEventListener('click', e => { if (e.target === lb) close(); });
    addEventListener('keydown', e => {
      if (!lb.classList.contains('on')) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') show(i + 1);
      if (e.key === 'ArrowLeft') show(i - 1);
    });
    let sx = null;
    lb.addEventListener('pointerdown', e => sx = e.clientX);
    lb.addEventListener('pointerup', e => { if (sx !== null && Math.abs(e.clientX - sx) > 50) show(i + (e.clientX < sx ? 1 : -1)); sx = null; });
  }

  // video facades: load the player only when someone presses play; picking another video stops the current one
  const stop = fig => { fig.classList.remove('paused'); fig.querySelector('.igm')?.remove(); const bar = fig.querySelector('.igp i'); if (bar) bar.style.transform = ''; const m = fig.querySelector('video,iframe'); if (m && fig._btn) { if (m.pause) m.pause(); m.replaceWith(fig._btn); } };
  // a reel plays the way Instagram does it: click pauses, it loops, sound button and thin progress line
  const reel = (fig, v) => {
    const bar = fig.querySelector('.igp i'), flip = () => { v.paused ? v.play() : v.pause(); };
    v.controls = false; v.loop = true; v.tabIndex = 0;
    v.addEventListener('click', flip);
    v.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); flip(); } });
    v.addEventListener('pause', () => { if (v.isConnected) fig.classList.add('paused'); });
    v.addEventListener('play', () => fig.classList.remove('paused'));
    v.addEventListener('timeupdate', () => { if (v.isConnected && v.duration) bar.style.transform = `scaleX(${v.currentTime / v.duration})`; });
    const m = document.createElement('button');
    m.type = 'button'; m.className = 'igm'; m.setAttribute('aria-label', 'Silenciar'); m.setAttribute('aria-pressed', 'false');
    m.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l6 5V4L7 9z"/><path class="w" d="M16.500 8.500a5 5 0 0 1 0 7M19 5.500a9 9 0 0 1 0 13"/><path class="x" d="m17 9 5 6m0-6-5 6"/></svg>';
    v.muted = !!fig._mute; m.setAttribute('aria-pressed', v.muted);
    m.addEventListener('click', () => { fig._mute = v.muted = !v.muted; m.setAttribute('aria-pressed', v.muted); });
    fig.querySelector('.fr').append(m);
  };
  // an Instagram post with several videos: arrows or swipe, one clip at a time, and it goes on to the next by itself
  document.querySelectorAll('.post').forEach(fig => {
    const tr = fig.querySelector('.tr'), sl = [...tr.children], dots = fig.querySelectorAll('.dots i'), [pv, nx] = fig.querySelectorAll('.ar'), pn = fig.querySelector('.pn');
    const show = k => {
      fig._k = k; tr.style.transform = `translateX(${-100 * k}%)`; pv.hidden = !k; nx.hidden = k === sl.length - 1; pn.textContent = `${k + 1}/${sl.length}`;
      dots.forEach((d, j) => d.classList.toggle('on', j === k)); sl.forEach((s, j) => { s.inert = j !== k; const im = s.querySelector('img'); if (im && k && Math.abs(j - k) < 2) im.loading = 'eager'; });
    };
    fig._go = (k, play) => {
      if (k < 0 || k >= sl.length) return;
      stop(fig); show(k);
      if (play) sl[k].querySelector('.play').click();
    };
    const step = d => fig._go(fig._k + d, !!fig.querySelector('video'));
    pv.addEventListener('click', () => step(-1)); nx.addEventListener('click', () => step(1));
    fig.addEventListener('keydown', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); step(e.key === 'ArrowLeft' ? -1 : 1); } });
    let x0 = null, moved = false; // swipe by hand; the click that ends a swipe does not play or pause
    tr.addEventListener('pointerdown', e => { x0 = e.clientX; moved = false; });
    addEventListener('pointerup', e => { if (x0 === null) return; const d = e.clientX - x0; x0 = null; if (Math.abs(d) > 40) { moved = true; step(d < 0 ? 1 : -1); setTimeout(() => { moved = false; }, 60); } });
    addEventListener('pointercancel', () => { x0 = null; });
    tr.addEventListener('click', e => { if (moved && e.isTrusted) { e.stopPropagation(); e.preventDefault(); } }, true);
    show(0);
  });
  document.querySelectorAll('.play').forEach(b => b.addEventListener('click', () => {
    const fig = b.closest('.vid'); fig._btn = b;
    document.querySelectorAll('.vid').forEach(x => { if (x !== fig) stop(x); });
    if (b.dataset.video) {
      const v = document.createElement('video');
      v.src = b.dataset.video; v.controls = v.autoplay = v.playsInline = true;
      v.setAttribute('aria-label', b.getAttribute('aria-label') || 'Video');
      if (fig.classList.contains('ig')) reel(fig, v);
      if (fig._go) { v.loop = false; v.addEventListener('ended', () => { fig._k < fig.querySelectorAll('.sl').length - 1 ? fig._go(fig._k + 1, true) : stop(fig); }); }
      b.replaceWith(v); v.focus({ preventScroll: true }); return;
    }
    const f = document.createElement('iframe');
    f.src = b.dataset.src; f.title = b.getAttribute('aria-label') || 'Video';
    f.allow = 'autoplay; fullscreen; picture-in-picture; encrypted-media';
    f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin';
    b.replaceWith(f);
  }));
  const pick = (id, play) => {
    const st = document.querySelector(`.st .vid[data-id="${id}"]`).closest('.st');
    st.querySelectorAll('.vid').forEach(f => { const on = f.dataset.id === id; if (!on) stop(f); f.classList.toggle('cur', on); });
    st.querySelectorAll('.pl button').forEach(b => b.dataset.v === id ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
    if (play) st.querySelector('.vid.cur .play')?.click();
  };
  document.querySelectorAll('.st').forEach(st => {
    pick(st.querySelector('.vid').dataset.id, false);
    st.querySelectorAll('.pl button').forEach(b => b.addEventListener('click', () => { pick(b.dataset.v, true); if (tabs.length && getComputedStyle(st.querySelector('.scr')).position !== 'sticky') lift(); }));
  });

  // playlists: an endless carousel; the one in the middle is the one on the screen and in the list beside it
  document.querySelectorAll('.pls').forEach(ps => {
    const pt = ps.querySelector('.pt'), pp = [...ps.querySelectorAll('.plp')];
    const own = [...pt.children], n = own.length, one = pp.length === 1, li = ps.querySelector('.pl'), sets = Math.max(3, Math.ceil(7 / n));
    for (let c = 1; c < sets; c++) own.forEach(b => pt.append(b.cloneNode(true)));
    const ts = [...pt.children], M = ts.length;
    ps.classList.toggle('uno', one);
    let k = 0;
    const place = first => {
      const cur = ((k % n) + n) % n;
      ts.forEach((t, i) => {
        const d = ((i - k + M / 2) % M + M) % M - M / 2, far = Math.abs(d) > 1.5, x = Math.round(d);
        t.classList.toggle('jump', first || Math.abs(x - (t._d ?? x)) > n); // it goes round the back, out of sight
        t._d = x; t.style.setProperty('--d', x); t.classList.toggle('on', x === 0);
        t.tabIndex = far ? -1 : 0; far ? t.setAttribute('aria-hidden', 'true') : t.removeAttribute('aria-hidden');
        x === 0 ? t.setAttribute('aria-current', 'true') : t.removeAttribute('aria-current');
      });
      if (!one) return pp.forEach((p, i) => { p.hidden = i !== cur; });
      pick(own[cur].dataset.v, false); // a single list: the carousel moves its videos
      const b = li.querySelector('[aria-current]'), y = b.getBoundingClientRect(), box = li.getBoundingClientRect();
      if (y.top < box.top || y.bottom > box.bottom) li.scrollTop += y.top - box.top - 10;
    };
    const go = d => { if (!d) return; k += d; ps.querySelectorAll('.vid').forEach(stop); place(); };
    let x0 = null, moved = false, calm = 0;
    ts.forEach(t => t.addEventListener('click', () => { if (!moved) go(t._d); }));
    ps.querySelectorAll('.pa').forEach(b => b.addEventListener('click', () => go(+b.dataset.d)));
    pt.addEventListener('pointerdown', e => { x0 = e.clientX; moved = false; });
    addEventListener('pointerup', e => { if (x0 === null) return; const d = e.clientX - x0; x0 = null; if (Math.abs(d) > 40) { moved = true; go(d < 0 ? 1 : -1); setTimeout(() => { moved = false; }, 60); } });
    addEventListener('pointercancel', () => { x0 = null; });
    pt.addEventListener('wheel', e => { if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault(); const t = performance.now(); if (t - calm > 450 && Math.abs(e.deltaX) > 12) { calm = t; go(e.deltaX > 0 ? 1 : -1); } }, { passive: false });
    ps.querySelector('.pbar').addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); go(d); } });
    if (one) li.querySelectorAll('button').forEach((b, i) => b.addEventListener('click', () => { const d = (((i - k) % n) + n) % n; k += d > n / 2 ? d - n : d; place(); }));
    place(true);
  });

  // Instagram embeds say how tall they are; the one that was clicked is reloaded when its tab closes
  const igs = [...document.querySelectorAll('.igs iframe')];
  if (igs.length) {
    addEventListener('message', ev => {
      if (ev.origin !== 'https://www.instagram.com') return;
      const f = igs.find(x => x.contentWindow === ev.source); let d;
      try { d = typeof ev.data === 'string' ? JSON.parse(ev.data) : ev.data; } catch { return; }
      const h = d && d.type === 'MEASURE' && d.details && +d.details.height;
      if (f && h > (f.className.includes('igs-p') ? 380 : 480) && h < 1600) f.style.height = `${Math.ceil(h)}px`;
    });
    igs.forEach(f => f.addEventListener('load', () => f.classList.add('ok')));
    addEventListener('blur', () => setTimeout(() => { const f = document.activeElement; if (igs.includes(f)) f.dataset.on = 1; }));
  }

  // project tabs: one section at a time (without JS they simply stack)
  const tabs = [...document.querySelectorAll('.tabs a')];
  let tab = () => {};
  // bring the section right under the tabs, so it fits the screen whole
  const lift = () => { const s = document.querySelector('.sec:not([hidden])'); scrollBy({ top: s.getBoundingClientRect().top - tabs[0].parentElement.offsetHeight - parseFloat(getComputedStyle(tabs[0].parentElement).top), behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); };
  if (tabs.length) {
    const secs = tabs.map(t => document.querySelector(t.hash));
    tab = (id, move) => {
      if (!secs.some(s => s.id === id)) id = secs[0].id;
      secs.forEach((s, k) => {
        s.hidden = s.id !== id;
        s.hidden ? tabs[k].removeAttribute('aria-current') : tabs[k].setAttribute('aria-current', 'true');
        if (s.hidden) s.querySelectorAll('.vid').forEach(stop);
        else s.querySelectorAll('.sl:nth-child(-n+2) img,.igs iframe').forEach(x => { x.loading = 'eager'; }); // do not wait for a scroll
        if (s.hidden) s.querySelectorAll('.igs iframe[data-on]').forEach(f => { delete f.dataset.on; f.src = f.src; }); // a reel left playing
      });
      const t = tabs[secs.findIndex(s => s.id === id)], fila = t.parentElement; fila.scrollTo({ left: t.offsetLeft - (fila.clientWidth - t.offsetWidth) / 2, behavior: move ? 'smooth' : 'instant' });
      if (move) lift();
      if (id === 'gira') dispatchEvent(new Event('gira'));
    };
    tabs.forEach(t => t.addEventListener('click', e => { e.preventDefault(); history.replaceState(null, '', t.hash); tab(t.hash.slice(1), true); }));
    addEventListener('hashchange', () => tab(location.hash.slice(1), true));
  }

  // tour map: drag to move; wheel or buttons to zoom
  const map = document.querySelector('.map');
  if (map) {
    const cv = map.querySelector('canvas'), out = map.querySelector('output'), pins = [...map.querySelectorAll('.pin')], ls = document.querySelector('.ls');
    const pts = pins.map(p => ({ p, x: +p.dataset.x, y: +p.dataset.y, k: p.dataset.p }));
    const geo = [...map.querySelectorAll('.geo')].map(p => ({ p, x: +p.dataset.x, y: +p.dataset.y, a: +p.dataset.a, b: +p.dataset.b }));
    const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
    let v = null, anim = 0, seen = false, d = null, goal = null;               // v = {x, y: centre, w: visible width in map units}
    const pad = () => getComputedStyle(ls).position === 'absolute' ? ls.offsetWidth : 0;   // the list covers the right side
    const ratio = () => map.clientHeight / (map.clientWidth - pad());
    // frame a box in the free area: centre and width there -> centre and width of the whole map
    const free = o => { const W = map.clientWidth, q = W / (W - pad()); return { x: o.x + o.w * (q - 1) / 2, y: o.y, w: o.w * q }; };
    const worldW = () => Math.min(1500, 560 * map.clientWidth / map.clientHeight);
    const clamp = o => { o.w = Math.min(worldW(), Math.max(26, o.w)); const h = o.w * map.clientHeight / map.clientWidth; o.y = Math.min(700 - h / 2, Math.max(140 + h / 2, o.y)); return o; };
    const draw = () => {
      const W = map.clientWidth, H = map.clientHeight, s = W / v.w, side = pad();
      stale = true; map.classList.toggle('far', v.w > 560);
      pts.forEach(q => { q.sx = (q.x - v.x) * s + W / 2; q.sy = (q.y - v.y) * s + H / 2; q.p.style.transform = `translate(${q.sx}px,${q.sy}px)`; q.p.style.visibility = q.sx > W - side - 6 ? 'hidden' : ''; });
      geo.forEach(g => { g.p.style.transform = `translate(${(g.x - v.x) * s + W / 2}px,${(g.y - v.y) * s + H / 2}px) translate(-50%,-50%)`; g.p.classList.toggle('in', v.w >= g.a && v.w <= g.b); });
    };
    // --- the glyph field: a fixed grid of characters that reads the map underneath, same language as the home cover
    const RAMP = " .'`,:;-~=+*ixeoaO#%&@", N = RAMP.length, PHI = (1 + Math.sqrt(5)) / 2, ctx = cv.getContext('2d');
    const TINT = ['#4d6170', '#8a8272', '#6fa3c4', '#86c5ee', '#c3e4f8', '#ffffff'];   // sea grid, other land, edited, visited: plain, hill, summit
    const maps = [], atlas = document.createElement('canvas');
    let cw, ch, cols = 0, rows = 0, cell = new Uint8Array(0), tint = cell, born = null, front = null, stale = false, gly, frame, px, t0 = 0, ptr = null, on = false;
    const src = (url, x0, y0, s) => new Promise(ok => { const i = new Image(); i.onload = () => {
      const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight;
      const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0);
      const d = g.getImageData(0, 0, c.width, c.height).data, a = new Uint8Array(c.width * c.height);
      for (let k = 0; k < a.length; k++) a[k] = d[k * 4];
      ok({ a, w: c.width, h: c.height, x0, y0, s }); }; i.src = url; });
    const size = () => {
      const D = Math.min(devicePixelRatio || 1, 2), W = map.clientWidth, H = map.clientHeight, fs = W < 1500 ? 7.5 : 8.5;
      cv.width = W * D; cv.height = H * D; ctx.setTransform(D, 0, 0, D, 0, 0);
      cw = Math.round(fs * .62 * D) / D; ch = Math.round(fs * 1.1 * D) / D; cols = Math.ceil(W / cw); rows = Math.ceil(H / ch);
      cell = new Uint8Array(cols * rows); tint = new Uint8Array(cols * rows);
      const gw = Math.round(cw * D), gh = Math.round(ch * D), a = atlas.getContext('2d', { willReadFrequently: true });
      atlas.width = gw * N; atlas.height = gh * TINT.length; atlas.gw = gw; atlas.gh = gh;
      a.fillStyle = '#0a0a0a'; a.fillRect(0, 0, atlas.width, atlas.height);
      a.textBaseline = 'middle'; a.textAlign = 'center'; a.font = `600 ${fs * D}px ui-monospace, "Cascadia Mono", Menlo, Consolas, monospace`;
      TINT.forEach((c, j) => { a.fillStyle = c; for (let i = 0; i < N; i++) a.fillText(RAMP[i], i * gw + gw / 2, j * gh + gh / 2 + D * .5); });
      gly = new Uint32Array(a.getImageData(0, 0, atlas.width, atlas.height).data.buffer);
      frame = ctx.createImageData(cv.width, cv.height); px = new Uint32Array(frame.data.buffer);
    };
    const lonOf = x => x * .36 - 180, latOf = y => Math.atan(Math.sinh((500 - y) * Math.PI / 500)) * 180 / Math.PI;
    const sample = () => {
      if (!maps.length) return;
      const u = v.w / map.clientWidth, x0 = v.x - v.w / 2, y0 = v.y - map.clientHeight * u / 2, step = v.w > 420 ? 30 : v.w > 130 ? 10 : 5;
      const col = i => Math.floor(lonOf(x0 + i * cw * u) / step), row = j => Math.floor(latOf(y0 + j * ch * u) / step);
      const C = Array.from({ length: cols + 1 }, (_, i) => col(i)), R = Array.from({ length: rows + 1 }, (_, j) => row(j));
      const n = new Uint8Array(12);
      // where each sample column / row falls in every data image (-1: outside), sharpest image first
      const ax = (m, len, d, o, lim, wrap) => Int32Array.from({ length: len }, (_, i) => { let p = o + (d === 2 ? (i >> 1) + (i % 2 ? .75 : .25) : (i / 3 | 0) + (i % 3 * 2 + 1) / 6) * (d === 2 ? cw : ch) * u; if (wrap) p = (p % 1000 + 1000) % 1000; const q = Math.floor((p - (d === 2 ? m.x0 : m.y0)) * m.s); return q >= 0 && q < lim ? q : -1; });
      const M = maps.map(m => ({ a: m.a, w: m.w, X: ax(m, cols * 2, 2, x0, m.w, m.s === 2), Y: ax(m, rows * 3, 3, y0, m.h) })).filter(m => m.X.some(q => q >= 0) && m.Y.some(q => q >= 0));
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        let l = 0, land = 0, best = 0, k = j * cols + i; n.fill(0);
        for (let q = 0; q < 6; q++) {                    // six samples per character: soft coasts, no shimmering
          let a = 0; const sx = i * 2 + q % 2, sy = j * 3 + (q >> 1);
          for (let e = 0; e < M.length; e++) { const m = M[e], X = m.X[sx], Y = m.Y[sy]; if (X >= 0 && Y >= 0) { a = m.a[Y * m.w + X]; break; } }
          const c = a >> 4;
          if (c) { land++; l += a & 15; if (++n[c] > n[best] || !best) best = c; }
        }
        if (land < 3) { cell[k] = C[i] !== C[i + 1] && R[j] !== R[j + 1] ? 10 : C[i] !== C[i + 1] ? (j % 4 ? 0 : 1) : R[j] !== R[j + 1] ? (i % 7 ? 0 : 1) : 0; tint[k] = 0; continue; }
        l /= land;
        if (best === 1) { cell[k] = Math.min(10, 3 + l * .75 | 0); tint[k] = 1; }
        else if (best > 6) { cell[k] = Math.min(N - 1, 9 + l * .8 | 0); tint[k] = 2; }
        else { cell[k] = Math.min(N - 1, 11 + l * .9 | 0); tint[k] = l < 6.5 ? 3 : l < 10 ? 4 : 5; }
      }
    };
    const put = (k, g) => {
      const { gw, gh, width } = atlas, X = k % cols * gw, Y = (k / cols | 0) * gh, w = Math.min(gw, cv.width - X), h = Math.min(gh, cv.height - Y);
      for (let y = 0; y < h; y++) for (let x = 0, p = (Y + y) * cv.width + X, q = (tint[k] * gh + y) * width + g * gw; x < w; x++) px[p + x] = gly[q + x];
    };
    const paint = now => {
      if (!on) return;
      requestAnimationFrame(paint);
      if (!maps.length || !v || !cols) return;
      const W = map.clientWidth, H = map.clientHeight, t = calm ? 99 : (now - t0) / 1000, ba = pts[0], diag = Math.hypot(W, H);
      if (now - (paint.last || 0) < (t < 3 || anim || d ? 15 : 80)) return;   // resting, it only breathes
      paint.last = now;
      if (stale) { stale = false; sample(); }
      px.fill(0xff0a0a0a);
      for (let k = 0; k < cell.length; k++) {
        let g = cell[k]; if (!g) continue;
        const x = (k % cols + .5) * cw, y = ((k / cols | 0) + .5) * ch;
        if (t < 3) {                                     // it is written outwards from Buenos Aires
          const a = t - Math.hypot(x - ba.sx, y - ba.sy) / diag * 1.9 - born[k % 997] * .3;
          if (a < -.25) continue; if (a < 0) g = 1 + Math.random() * (N - 1) | 0;
        } else if (!calm && tint[k] && (Math.random() < .006 || ptr && Math.random() < .3 && Math.hypot(x - ptr[0], y - ptr[1]) < 62)) g = Math.max(1, Math.min(N - 1, g + (Math.random() * 5 | 0) - 2));
        put(k, g);
      }
      ctx.putImageData(frame, 0, 0);
      if (front && t > 1.2) {                            // borders: a dark cut through the characters and a clear line inside it
        const u = W / v.w, D = cv.width / W, far = v.w > 800, mid = v.w > 260;
        ctx.save(); ctx.globalAlpha = Math.min(1, (t - 1.2) / .8); ctx.lineJoin = ctx.lineCap = 'round';
        const line = (path, color, px) => { ctx.strokeStyle = color; ctx.lineWidth = px / u; ctx.stroke(path); };
        ctx.setTransform(D * u, 0, 0, D * u, D * (W / 2 - v.x * u), D * (H / 2 - v.y * u));
        if (!far) line(front.r, '#0a0a0a', 4); line(front.r, far ? 'rgba(160,152,136,.35)' : 'rgba(176,168,150,.7)', far ? .7 : 1);
        line(front.f, '#0a0a0a', far ? 3 : mid ? 5 : 8); line(front.f, '#f2faff', far ? 1 : mid ? 1.5 : 1.8);
        ctx.restore();
      }
      const s = pts.find(q => q.p.classList.contains('sel')), w = W - pad();
      ctx.strokeStyle = s ? 'rgba(255,43,37,.6)' : 'rgba(255,43,37,.2)'; ctx.lineWidth = 1; ctx.beginPath();
      const gx = Math.round(s ? s.sx : w / PHI / PHI) + .5, gy = Math.round(s ? s.sy : H / PHI) + .5;
      ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
    };
    const deg = (a, p, n) => `${Math.abs(a).toFixed(2).padStart(6)}° ${a < 0 ? n : p}`;
    const read = () => {
      const s = pts.find(q => q.p.classList.contains('sel')), u = v.w / map.clientWidth;
      const x = ptr ? v.x + (ptr[0] - map.clientWidth / 2) * u : s ? s.x : null, y = ptr ? v.y + (ptr[1] - map.clientHeight / 2) * u : s ? s.y : null;
      out.textContent = x === null ? '' : `${deg(latOf(y), 'N', 'S')} ${deg((lonOf(x) + 540) % 360 - 180, 'E', 'O')}`;
    };
    map.addEventListener('pointermove', e => { const b = map.getBoundingClientRect(); ptr = [e.clientX - b.left, e.clientY - b.top]; if (v) read(); });
    map.addEventListener('pointerleave', () => { ptr = null; if (v) read(); });
    const wake = async () => {
      born = Float32Array.from({ length: 997 }, Math.random); size();
      maps.push(...await Promise.all([src(map.dataset.eur, 465, 330, 10), src(map.dataset.sud, 250, 440, 6), src(map.dataset.mundo, 0, 140, 2)]));
      t0 = performance.now(); stale = true;
      const b = await (await fetch(map.dataset.front)).json(), path = l => { const p = new Path2D(); l.forEach(a => { for (let i = 0; i < a.length; i += 2) i ? p.lineTo(a[i], a[i + 1]) : p.moveTo(a[0], a[1]); }); return p; };
      front = { f: path(b.f), r: path(b.r) };
    };
    new IntersectionObserver(([en]) => { const was = on; on = en.isIntersecting; if (on && !was) requestAnimationFrame(paint); }).observe(map);

    const labels = () => {                               // show the names that fit; the rest appear on hover
      const W = map.clientWidth - pad(), used = pts.map(q => [q.sx - 5, q.sy - 5, q.sx + 5, q.sy + 5]);
      const hit = (a, own) => used.some((b, i) => i !== own && a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]);
      pts.forEach((q, i) => {
        const w = q.p.lastChild.offsetWidth, R = [q.sx + 11, q.sy - 7, q.sx + 13 + w, q.sy + 7], L = [q.sx - 13 - w, q.sy - 7, q.sx - 11, q.sy + 7];
        const B = [q.sx - w / 2, q.sy + 9, q.sx + w / 2, q.sy + 27];
        const r = R[2] < W && !hit(R, i), l = !r && L[0] > 0 && !hit(L, i), b = !r && !l && !hit(B, i);
        q.p.classList.toggle('lft', l || (!r && R[2] > W)); q.p.classList.toggle('dwn', b); q.p.classList.toggle('off', !r && !l && !b);
        if (r || l || b) used.push(r ? R : l ? L : B);
      });
    };
    const fly = to => {
      cancelAnimationFrame(anim); anim = 0; goal = null; hide(); clamp(to);
      if (!v || calm) { v = to; draw(); labels(); return; }
      const a = { ...v }, t0 = performance.now(), T = 1100;
      const step = t => {
        const p = Math.min(1, Math.max(0, (t - t0) / T)), e = p < .5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2;
        const w = a.w * (to.w / a.w) ** e, m = Math.abs(to.w - a.w) < 1e-6 ? e : (w - a.w) / (to.w - a.w);
        v = { x: a.x + (to.x - a.x) * m, y: a.y + (to.y - a.y) * m, w }; draw();
        if (p < 1) anim = requestAnimationFrame(step); else { anim = 0; labels(); const s = pts.find(q => q.p.classList.contains('sel')); if (s) show(s); }
      };
      anim = requestAnimationFrame(step);
    };
    const fit = (qs, min) => {
      const xs = qs.map(q => q.x), ys = qs.map(q => q.y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      return free({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: Math.max(min, (x1 - x0) * 1.7, (y1 - y0) * 1.5 / ratio()) });
    };
    // whole tour: from the Caribbean down to Tierra del Fuego and the Malvinas
    const whole = () => { const y0 = 456, y1 = 698; return free({ x: 312, y: (y0 + y1) / 2, w: Math.max(150, (y1 - y0) / ratio()) }); };
    const world = () => ({ ...free({ x: 440, y: 420, w: 0 }), x: 440 + worldW() * pad() / map.clientWidth / 2, w: worldW() });
    // the card with what each city has: on hover, on focus, and once the map lands on it
    const tip = map.querySelector('.tip'); let tipQ = null, tipT = 0;
    const place = () => {
      if (!tipQ) return;
      const W = map.clientWidth - pad(), H = map.clientHeight, w = tip.offsetWidth, h = tip.offsetHeight, gap = tipQ.p.classList.contains('dwn') ? 42 : 19;
      const x = Math.max(4, Math.min(W - w - 6, tipQ.sx - 14)), y = tipQ.sy + gap + h > H - 46 ? tipQ.sy - h - 19 : tipQ.sy + gap;
      tip.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`;
    };
    const hide = () => { clearTimeout(tipT); tip.hidden = true; tipQ = null; };
    const show = q => {
      clearTimeout(tipT); if (d || anim) return;
      if (!q.p.dataset.v) { hide(); return; }
      if (tipQ !== q) {
        tipQ = q;
        tip.replaceChildren(...q.p.dataset.v.split('|').map(s => {
          const k = s.indexOf('='), id = s.slice(0, k), b = document.createElement('button'), i = new Image(), n = document.createElement('b');
          i.src = map.dataset.mundo.replace('mapa-mundo', `v/${id}-m`); i.alt = ''; n.textContent = s.slice(k + 1);
          b.type = 'button'; b.setAttribute('aria-label', `${q.p.dataset.c}: ver ${n.textContent}`); b.append(i, n); b.addEventListener('click', () => watch(id)); return b;
        }));
      }
      tip.hidden = false; place();
    };
    const later = () => { clearTimeout(tipT); tipT = setTimeout(hide, 220); };
    const watch = id => { hide(); const sec = document.querySelector(`.vid[data-id="${id}"]`).closest('.sec').id; history.replaceState(null, '', '#' + sec); tab(sec, true); pick(id, true); };
    pts.forEach(q => { q.p.addEventListener('pointerenter', () => show(q)); q.p.addEventListener('pointerleave', later); q.p.addEventListener('focus', () => show(q)); });
    tip.addEventListener('pointerenter', () => clearTimeout(tipT)); tip.addEventListener('pointerleave', later);
    const mark = c => {
      document.querySelectorAll('.pin,.ls .ct').forEach(b => b.classList.toggle('sel', b.dataset.c === c)); read();
    };
    const city = c => { const q = pts.find(q => q.p.dataset.c === c); mark(c); fly(free({ x: q.x, y: q.y, w: q.p.classList.contains('ed') ? 44 : 34 })); };
    pins.forEach(p => p.addEventListener('click', () => city(p.dataset.c)));
    const volver = () => { const t = map.getBoundingClientRect().top; if (innerWidth <= 860 && t < 0) scrollBy({ top: t - 120, behavior: calm ? 'auto' : 'smooth' }); }; // the list goes below the map
    ls.querySelectorAll('.ct').forEach(b => b.addEventListener('click', () => { volver(); city(b.dataset.c); }));
    ls.querySelectorAll('.ps').forEach(b => b.addEventListener('click', () => { volver(); mark(null); fly(fit(pts.filter(q => q.k === b.dataset.p), 30)); }));
    ls.querySelectorAll('.go').forEach(b => b.addEventListener('click', () => watch(b.dataset.go)));
    map.querySelectorAll('.zm button').forEach(b => b.addEventListener('click', () => {
      const z = b.dataset.z;
      if (z === 'w') { mark(null); fly(world()); } else if (z === 't') { mark(null); fly(whole()); }
      else {
        const s = map.clientWidth, c = v.x - v.w * pad() / s / 2, w = Math.min(worldW(), Math.max(26, v.w * (z === '+' ? .5 : 2)));   // keep the visible centre
        fly({ x: c + w * pad() / s / 2, y: v.y, w });
      }
    }));
    map.addEventListener('pointerdown', e => { if (e.target.closest('button,.tip')) return; hide(); cancelAnimationFrame(anim); anim = 0; goal = null; d = [e.clientX, e.clientY, v.x, v.y]; map.setPointerCapture(e.pointerId); map.classList.add('drag'); });
    map.addEventListener('pointermove', e => {
      if (!d) return;
      const s = v.w / map.clientWidth;
      v.x = Math.min(1000, Math.max(0, d[2] - (e.clientX - d[0]) * s)); v.y = d[3] - (e.clientY - d[1]) * s; clamp(v); draw();
    });
    // two fingers: zoom around the point between them
    const dedos = new Map(); let pz = null;
    const medio = () => { const [a, c] = [...dedos.values()], b = map.getBoundingClientRect(); return { l: Math.hypot(a[0] - c[0], a[1] - c[1]) || 1, qx: (a[0] + c[0]) / 2 - b.left - map.clientWidth / 2, qy: (a[1] + c[1]) / 2 - b.top - map.clientHeight / 2 }; };
    map.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'touch') return;
      dedos.set(e.pointerId, [e.clientX, e.clientY]); if (dedos.size !== 2 || !v) return;
      hide(); d = null; cancelAnimationFrame(anim); anim = 0; goal = null;
      const m = medio(), s = v.w / map.clientWidth; pz = { l: m.l, w: v.w, x: v.x + m.qx * s, y: v.y + m.qy * s };
    });
    map.addEventListener('pointermove', e => {
      if (!dedos.has(e.pointerId)) return;
      dedos.set(e.pointerId, [e.clientX, e.clientY]); if (!pz || dedos.size !== 2) return;
      const m = medio(), w = Math.min(worldW(), Math.max(26, pz.w * pz.l / m.l)), s = w / map.clientWidth;
      v = clamp({ x: Math.min(1000, Math.max(0, pz.x - m.qx * s)), y: pz.y - m.qy * s, w }); draw(); read();
    });
    const alzar = e => { dedos.delete(e.pointerId); if (pz && dedos.size < 2) { pz = null; labels(); } };
    addEventListener('pointerup', alzar); addEventListener('pointercancel', alzar);
    map.addEventListener('mousedown', e => { if (e.button === 1) e.preventDefault(); });   // middle button drags too, instead of the browser's autoscroll
    // wheel: zoom towards the pointer; fully zoomed out, a new turn of the wheel scrolls the page again
    let turned = 0;
    map.addEventListener('wheel', e => {
      if (!v || e.ctrlKey) return;
      const now = performance.now(), dy = Math.max(-240, Math.min(240, e.deltaY * (e.deltaMode ? 33 : 1)));
      if (dy > 0 && !goal && v.w >= worldW() - .5 && now - turned > 350) return;
      e.preventDefault(); turned = now; if (d) return;
      const b = map.getBoundingClientRect(), W = map.clientWidth, H = map.clientHeight, qx = e.clientX - b.left - W / 2, qy = e.clientY - b.top - H / 2;
      if (!goal) { cancelAnimationFrame(anim); hide(); }
      goal = { w: Math.min(worldW(), Math.max(26, (goal ? goal.w : v.w) * Math.exp(dy * .0022))), qx, qy, x: v.x + qx * v.w / W, y: v.y + qy * v.w / W };
      const step = () => {
        const far = Math.abs(Math.log(goal.w / v.w)) > .004 && !calm, w = far ? v.w * (goal.w / v.w) ** .24 : goal.w;
        v = clamp({ x: Math.min(1000, Math.max(0, goal.x - goal.qx * w / W)), y: goal.y - goal.qy * w / W, w }); draw(); read();
        if (far) anim = requestAnimationFrame(step); else { anim = 0; goal = null; labels(); }
      };
      cancelAnimationFrame(anim); anim = requestAnimationFrame(step);
    }, { passive: false });
    const end = () => { if (d) { d = null; map.classList.remove('drag'); labels(); } };
    map.addEventListener('pointerup', end); map.addEventListener('pointercancel', end);
    addEventListener('gira', () => { if (!seen) { seen = true; v = whole(); clamp(v); wake(); draw(); labels(); } });
    addEventListener('resize', () => { if (seen && map.clientWidth) { size(); clamp(v); draw(); labels(); } });
  }
  if (tabs.length) tab(location.hash.slice(1), false);
}
