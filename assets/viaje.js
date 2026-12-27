/* PYKETO — portada: el túnel de la espiral gira solo y, al deslizar, se viaja al centro hasta que las dos espirales escriben el logo. */
(() => {
  const box = document.querySelector('.viaje');
  if (!box) return;
  const $ = s => box.querySelector(s), tunel = $('.tunel'), viaje = $('.logo'), ini = $('.ini'), sombra = $('.sombra'), fin = $('.fin');
  const calma = matchMedia('(prefers-reduced-motion:reduce)').matches, cierre = document.querySelector('.cierre');
  // tall screens have their own videos, drawn for them: the whole logo fits across
  const alta = matchMedia('(max-aspect-ratio:3/4)'), de = (el, que) => el.dataset[alta.matches ? que + 'V' : que];
  const girar = () => { tunel.poster = de(tunel, 'poster'); tunel.src = de(tunel, 'src'); };
  girar();
  // the trip is fetched whole, once: that way it can be scrubbed on any server, and the end of the page reuses it
  const bajar = f => fetch(f).then(r => r.ok ? r.blob() : Promise.reject()).then(b => URL.createObjectURL(b)).catch(() => f);
  const traidos = {}, pedir = () => { const f = de(viaje, 'src'); return traidos[f] ||= bajar(f); }, traer = pedir();

  // end of the page: the spirals write the logo when it comes into view, it stays a while and starts over
  if (cierre) traer.then(src => {
    const DESDE = 1.4; let ala = false, espera = 0;
    cierre.preload = 'auto'; cierre.src = src;
    cierre.addEventListener('loadedmetadata', () => { cierre.currentTime = calma ? cierre.duration - .05 : DESDE; }, { once: true });
    if (calma) return;
    cierre.addEventListener('ended', () => {
      espera = setTimeout(() => { cierre.style.opacity = 0; espera = setTimeout(() => { espera = 0; cierre.currentTime = DESDE; cierre.style.opacity = 1; if (ala) cierre.play().catch(() => {}); }, 950); }, 4500);
    });
    new IntersectionObserver(([e]) => { ala = e.isIntersecting; if (!ala) cierre.pause(); else if (!espera && !cierre.ended) cierre.play().catch(() => {}); }, { threshold: .35 }).observe(cierre);
  });
  if (calma) { box.classList.add('quieto'); return; }
  const lim = n => Math.min(1, Math.max(0, n));
  const paso = 1 / 30, INI = .02, FIN = .86; // tramo del recorrido en el que avanza el video; el resto es para ver el logo quieto
  let x = 0, vivo = true, raf = 0, antes = 0;

  tunel.play().catch(() => {});
  // phones only show the frames of a video that has already played: one blink, muted and unseen, wakes it up
  const cebar = () => viaje.play().then(() => viaje.pause()).catch(() => addEventListener('touchend', cebar, { once: true, passive: true }));
  const cargar = src => { viaje.src = src; if (matchMedia('(pointer:coarse)').matches) cebar(); };
  traer.then(cargar);
  alta.addEventListener('change', () => { girar(); pedir().then(cargar); }); // the phone was turned
  const largo = () => box.offsetHeight - tunel.parentElement.offsetHeight; // the bars of a phone come and go without moving it
  const meta = () => lim((scrollY - box.offsetTop) / largo());
  x = meta();

  // the button makes the whole trip by itself, as if one were scrolling; any gesture gives the control back
  let guia = 0;
  const soltar = () => { cancelAnimationFrame(guia); guia = 0; };
  for (const g of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(g, soltar, { passive: true });
  const ir = (a, ms, curva, luego) => {
    const de = scrollY, t0 = performance.now();
    (function mover() {
      const t = lim((performance.now() - t0) / ms); scrollTo({ top: de + (a() - de) * curva(t), behavior: 'instant' });
      guia = t < 1 ? requestAnimationFrame(mover) : 0; if (t === 1 && luego) luego();
    })();
  };
  const suave = t => t * t * (3 - 2 * t), parejo = t => t < .12 ? t * t / .24 / .94 : (t - .06) / .94; // steady, with a soft start
  $('.entrar').addEventListener('click', ev => {
    if (ev.metaKey || ev.ctrlKey || ev.shiftKey) return;
    ev.preventDefault(); ev.stopPropagation(); soltar();
    ir(() => box.offsetTop + largo(), 6000, parejo, () => { // the logo stays a moment, then the line that opens the page
      const t0 = performance.now();
      guia = requestAnimationFrame(function quieto() { if (performance.now() - t0 < 1100) guia = requestAnimationFrame(quieto); else ir(() => document.getElementById('inicio').getBoundingClientRect().top + scrollY - 20, 1300, suave); });
    });
  });

  function cuadro(ahora) {
    raf = vivo ? requestAnimationFrame(cuadro) : 0;
    const q = meta(); x += (q - x) * (1 - Math.exp(-Math.min(100, ahora - antes) / 120)); antes = ahora; // same glide at any frame rate
    if (Math.abs(q - x) < .0004) x = q;
    const cruce = viaje.readyState > 1 ? lim((x - INI) / .09) : 0, texto = lim(1 - x / .085);
    viaje.style.opacity = cruce; tunel.style.opacity = 1 - cruce;
    const licuado = $('.licuado'); // licuar.js draws the tunnel there once the cursor moves
    for (const f of licuado ? [tunel, licuado] : [tunel]) f.style.transform = `scale(${1 + x * 3})`;
    if (licuado) licuado.style.opacity = 1 - cruce;
    ini.style.opacity = sombra.style.opacity = texto; ini.style.transform = `scale(${1 + x * 4})`;
    ini.style.visibility = texto ? '' : 'hidden';
    if (cruce === 1) { if (!tunel.paused) tunel.pause(); } else if (tunel.paused) tunel.play().catch(() => {});
    fin.classList.toggle('on', x > FIN + .02);
    if (viaje.duration && !viaje.seeking) {
      const s = lim((x - INI) / (FIN - INI)) * (viaje.duration - paso);
      if (Math.abs(s - viaje.currentTime) > paso / 2) viaje.currentTime = s;
    }
  }
  new IntersectionObserver(([e]) => { vivo = e.isIntersecting; if (vivo && !raf) raf = requestAnimationFrame(cuadro); if (!vivo) tunel.pause(); }).observe(box);
})();
