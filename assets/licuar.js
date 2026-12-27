/* PYKETO — el cursor empuja el fondo de la portada como el "licuar" de Photoshop y la imagen vuelve sola a su lugar.
   Una malla guarda cuánto se corrió cada punto; la placa de video dibuja el túnel con esos corrimientos. */
(() => {
  const hero = document.querySelector('.viaje .hero'), video = hero && hero.querySelector('.tunel');
  if (!video || !matchMedia('(hover:hover) and (pointer:fine)').matches || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const lienzo = document.createElement('canvas'); lienzo.className = 'licuado'; lienzo.setAttribute('aria-hidden', 'true');
  const gl = lienzo.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl) return;
  const NX = 128, NY = 72, W = NX + 1, H = NY + 1, N = W * H;
  const RADIO = .4, TOPE = .2, VUELVE = 3.2; // in heights of the screen; seconds that the picture takes to settle
  const SIGUE = .16, CEDE = .26; // seconds: how far behind the cursor the brush goes, and how slowly the picture gives way
  const d = new Float32Array(N * 2), vis = new Float32Array(N * 2), tmp = new Float32Array(N * 2);

  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
  const p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, `#version 300 es
in vec2 a; in vec2 d; uniform vec2 k; uniform float r; out vec2 u;
void main(){ vec2 q = a - d / vec2(r, 1.); u = (q - .5) * k + .5; gl_Position = vec4(a.x * 2. - 1., 1. - a.y * 2., 0., 1.); }`));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, `#version 300 es
precision mediump float; in vec2 u; uniform sampler2D t; out vec4 c; void main(){ c = vec4(texture(t, u).rgb, 1.); }`));
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return;
  gl.useProgram(p);
  const a = new Float32Array(N * 2), ix = new Uint16Array(NX * NY * 6);
  for (let j = 0, i = 0; j < H; j++) for (let k = 0; k < W; k++) { a[i++] = k / NX; a[i++] = j / NY; }
  for (let j = 0, i = 0; j < NY; j++) for (let k = 0; k < NX; k++) { const v = j * W + k; ix.set([v, v + 1, v + W, v + 1, v + W + 1, v + W], i); i += 6; }
  const cargar = (n, datos, uso) => { const b = gl.createBuffer(), l = gl.getAttribLocation(p, n); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, datos, uso); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); };
  cargar('a', a, gl.STATIC_DRAW); cargar('d', d, gl.DYNAMIC_DRAW); // 'd' stays bound: it is rewritten on every frame
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT], [gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const uk = gl.getUniformLocation(p, 'k'), ur = gl.getUniformLocation(p, 'r');

  let prop = 1; // width / height
  const medir = () => {
    const w = hero.clientWidth, h = hero.clientHeight, z = Math.min(devicePixelRatio || 1, 1.5); prop = w / h;
    lienzo.width = Math.round(w * z); lienzo.height = Math.round(h * z); gl.viewport(0, 0, lienzo.width, lienzo.height);
    const v = video.videoWidth / video.videoHeight || 16 / 9; // same crop as object-fit: cover
    gl.uniform2f(uk, Math.min(1, prop / v), Math.min(1, v / prop)); gl.uniform1f(ur, prop);
  };

  // forward warp: what is under the brush goes along with the cursor
  const empujar = (x, y, mx, my) => {
    const l = Math.hypot(mx, my), pasos = Math.min(24, Math.ceil(l / (RADIO * .25))); mx /= pasos; my /= pasos;
    for (let s = 1; s <= pasos; s++) {
      const cx = x + mx * s, cy = y + my * s;
      const k0 = Math.max(0, Math.floor((cx - RADIO) / prop * NX)), k1 = Math.min(NX, Math.ceil((cx + RADIO) / prop * NX)), j0 = Math.max(0, Math.floor((cy - RADIO) * NY)), j1 = Math.min(NY, Math.ceil((cy + RADIO) * NY));
      for (let j = j0; j <= j1; j++) for (let k = k0; k <= k1; k++) {
        const q = ((k / NX * prop - cx) ** 2 + (j / NY - cy) ** 2) / (RADIO * RADIO); if (q >= 1) continue;
        const f = (1 - q) ** 3 * 1.25, i = (j * W + k) * 2, u = d[i], v = d[i + 1];
        const g = u * mx + v * my > 0 ? f * Math.max(0, 1 - (u * u + v * v) / (TOPE * TOPE)) : f; // it gets harder to stretch near the limit
        d[i] = u + mx * g; d[i + 1] = v + my * g;
      }
    }
    quieta = false;
  };
  // it spreads a little, like something thick, and goes back
  const calmar = dt => {
    const v = Math.exp(-dt * 3 / VUELVE), z = 1 - Math.exp(-dt / CEDE), e = Math.min(.2, dt * 5); let max = 0; tmp.set(d);
    for (let j = 0; j < H; j++) for (let k = 0; k < W; k++) {
      const i = (j * W + k) * 2, l = k ? i - 2 : i, r = k < NX ? i + 2 : i, t = j ? i - W * 2 : i, b = j < NY ? i + W * 2 : i;
      for (let c = 0; c < 2; c++) { const o = tmp[i + c], n = (o + ((tmp[l + c] + tmp[r + c] + tmp[t + c] + tmp[b + c]) / 4 - o) * e) * v; d[i + c] = n; vis[i + c] += (n - vis[i + c]) * z; max = Math.max(max, Math.abs(n), Math.abs(vis[i + c])); }
    }
    if (max < 2e-4) { d.fill(0); vis.fill(0); quieta = true; }
  };

  let quieta = true, ala = true, raf = 0, antes = 0, visto = -1, ux = null, uy = 0, px = 0, py = 0; // u: the brush; p: the cursor it goes after
  const cuadro = ahora => {
    raf = ala ? requestAnimationFrame(cuadro) : 0;
    const dt = Math.min(.05, (ahora - antes) / 1000); antes = ahora;
    if (video.style.opacity === '0' || video.readyState < 2) return; // the trip already covers it
    if (ux !== null) {
      const s = 1 - Math.exp(-dt / SIGUE), mx = (px - ux) * s, my = (py - uy) * s;
      if (Math.hypot(mx, my) > 1e-5) { empujar(ux, uy, mx, my); ux += mx; uy += my; }
    }
    const nuevo = video.currentTime !== visto; if (!nuevo && quieta) return;
    if (nuevo) { visto = video.currentTime; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, video); }
    if (!quieta) calmar(dt);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, vis); gl.drawElements(gl.TRIANGLES, ix.length, gl.UNSIGNED_SHORT, 0);
    if (!lienzo.isConnected) video.after(lienzo);
  };
  const arrancar = () => { if (!raf && ala) { antes = performance.now(); raf = requestAnimationFrame(cuadro); } };
  let listo = false, fuera = false;
  // everything is ready and already drawing before the cursor moves: the first movement costs nothing
  const preparar = () => { if (listo) return; listo = true; medir(); addEventListener('resize', () => { medir(); visto = -1; }); video.addEventListener('loadedmetadata', medir); arrancar(); };
  if (video.readyState > 1) preparar(); else video.addEventListener('loadeddata', preparar, { once: true });
  hero.addEventListener('pointermove', ev => {
    if (ev.pointerType === 'touch') return;
    if (!listo) preparar();
    const b = (lienzo.isConnected ? lienzo : video).getBoundingClientRect(), x = (ev.clientX - b.left) / b.width * prop, y = (ev.clientY - b.top) / b.height;
    if (ux === null || fuera) { ux = x; uy = y; fuera = false; }
    px = x; py = y;
  }, { passive: true });
  hero.addEventListener('pointerleave', () => { fuera = true; });
  lienzo.addEventListener('webglcontextlost', () => { ala = false; lienzo.remove(); });
  new IntersectionObserver(([e]) => { ala = e.isIntersecting; if (ala && listo) arrancar(); }).observe(hero);
})();
