/* Driftwave: Klang als langsame Strömung.
   Reines WebGL2, keine Bibliothek. Das Bild hängt nur von Seed, Größe,
   Linienzahl und Zeit ab: gleicher Seed, gleiches Bild.

   Driftwave(canvas, { seed, speed, lines, sand, ink, calm }) */
(function () {
  "use strict";

  const POINTS = 58; // Stützpunkte je Linie
  const STEP = 13; // Abstand der Stützpunkte in px
  const COLS = POINTS + 2; // die letzten zwei Texel halten die Linien-Eigenschaften
  const MAX_ZONES = 24;
  const REF_AREA = 1440 * 1000; // Fläche, auf die sich "lines" bezieht

  /* Zufall mit Seed (mulberry32) */
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* Weiches Gradienten-Rauschen, Tabelle aus dem Seed gemischt */
  function makeNoise(rand) {
    const perm = new Uint8Array(512);
    const p = Array.from({ length: 256 }, (_, i) => i);
    for (let i = 255; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [p[i], p[j]] = [p[j], p[i]];
    }
    for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
    const grad = (h, x, y) => {
      const a = (h / 256) * Math.PI * 2;
      return Math.cos(a) * x + Math.sin(a) * y;
    };
    const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
    return (x, y) => {
      const xi = Math.floor(x), yi = Math.floor(y);
      const xf = x - xi, yf = y - yi;
      const X = xi & 255, Y = yi & 255;
      const u = fade(xf), v = fade(yf);
      const a = perm[X] + Y, b = perm[X + 1] + Y;
      const top = grad(perm[a], xf, yf) * (1 - u) + grad(perm[b], xf - 1, yf) * u;
      const bot = grad(perm[a + 1], xf, yf - 1) * (1 - u) + grad(perm[b + 1], xf - 1, yf - 1) * u;
      return top * (1 - v) + bot * v;
    };
  }

  /* Strömungsfeld und Linien. Das Feld ist die Rotation eines Potenzials,
     dadurch laufen Linien nie zusammen und die Dichte bleibt gleichmäßig. */
  function buildLines(seed, w, h, count) {
    const rand = rng(seed);
    const noise = makeNoise(rand);
    const scale = Math.min(1100, Math.max(560, w));
    const f1 = (1.15 + rand() * 0.8) / scale;
    const f2 = f1 * 2.3;
    const swirl = 0.3 + rand() * 0.36;
    const tilt = (rand() - 0.5) * 0.5;
    const ox = rand() * 200, oy = rand() * 200;
    const psi = (x, y) =>
      y * Math.cos(tilt) - x * Math.sin(tilt) +
      (swirl / f1) * noise(x * f1 + ox, y * f1 * 1.5 + oy) +
      ((swirl * 0.16) / f1) * noise(x * f2 + oy, y * f2 + ox);

    // Richtungen auf einem Raster vorberechnen
    const cell = 20, pad = 460;
    const gw = Math.ceil((w + pad * 2) / cell) + 2;
    const gh = Math.ceil((h + pad * 2) / cell) + 2;
    const vx = new Float32Array(gw * gh), vy = new Float32Array(gw * gh);
    for (let j = 0; j < gh; j++)
      for (let i = 0; i < gw; i++) {
        const x = i * cell - pad, y = j * cell - pad;
        vx[j * gw + i] = (psi(x, y + 2) - psi(x, y - 2)) / 4;
        vy[j * gw + i] = -(psi(x + 2, y) - psi(x - 2, y)) / 4;
      }
    const dir = [0, 0];
    const sample = (x, y) => {
      const gx = Math.min(gw - 1.001, Math.max(0, (x + pad) / cell));
      const gy = Math.min(gh - 1.001, Math.max(0, (y + pad) / cell));
      const i = gx | 0, j = gy | 0, u = gx - i, v = gy - j, k = j * gw + i;
      const mix = (a) =>
        (a[k] * (1 - u) + a[k + 1] * u) * (1 - v) + (a[k + gw] * (1 - u) + a[k + gw + 1] * u) * v;
      const dx = mix(vx), dy = mix(vy), l = Math.hypot(dx, dy) || 1;
      dir[0] = dx / l;
      dir[1] = dy / l;
    };

    const data = new Float32Array(COLS * count * 4);
    const inkFrom = Math.floor(count * 0.8); // 20 % fast schwarze Linien, zuletzt gezeichnet
    const mid = POINTS >> 1;
    const u0 = rand(), v0 = rand();
    for (let n = 0; n < count; n++) {
      const row = n * COLS * 4;
      // R2-Folge plus etwas Streuung: gleichmäßig, aber nicht gerastert
      const sx = ((u0 + n * 0.7548776662) % 1) * (w + 300) - 150 + (rand() - 0.5) * 14;
      const sy = ((v0 + n * 0.5698402909) % 1) * (h + 120) - 60 + (rand() - 0.5) * 14;
      for (const way of [1, -1]) {
        let x = sx, y = sy;
        for (let i = mid; i >= 0 && i < POINTS; i += way) {
          sample(x, y);
          const o = row + i * 4;
          data[o] = x;
          data[o + 1] = y;
          data[o + 2] = dir[0];
          data[o + 3] = dir[1];
          x += dir[0] * STEP * way;
          y += dir[1] * STEP * way;
        }
      }
      const ink = n >= inkFrom;
      const a = row + POINTS * 4;
      data[a] = rand(); // Startphase
      data[a + 1] = 0.6 + rand() * 0.8; // Tempo
      data[a + 2] = ink ? 0.7 + rand() * 0.5 : 0.8 + rand() * 0.7; // Breite in px
      data[a + 3] = ink ? 1 : 0;
      data[a + 4] = ink ? 0.25 + rand() * 0.45 : 0.55 + rand() * 0.45; // Deckkraft
      data[a + 5] = 0.45 + rand() * 0.45; // sichtbarer Anteil der Linie
    }
    const wave = [rand() * 6.283, rand() * 6.283, rand() * 6.283, 0.8 + rand() * 0.5];
    return { data, wave };
  }

  const VERT = `#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D lines;
uniform vec2 size;
uniform float dpr, time, push;
uniform vec2 mouse;
uniform vec4 wave;
uniform vec4 zones[${MAX_ZONES}];
uniform float floors[${MAX_ZONES}];
uniform int zoneCount;
uniform vec3 sand, ink;
out float edge, halfW;
out vec4 tint;

// Langsame Dünung: drei wandernde Wellen, wie sehr tiefer Klang
vec2 drift(vec2 p) {
  float a = sin(p.x * .0052 + p.y * .0016 - time * .42 + wave.x);
  float b = sin(p.x * .0091 - p.y * .0034 - time * .31 + wave.y);
  float c = sin(p.x * .0021 + p.y * .0060 + time * .23 + wave.z);
  p.y += wave.w * (13. * a + 6. * b);
  p.x += wave.w * 9. * c;
  // Der Mauszeiger drückt die Linien weich zur Seite
  vec2 d = p - mouse;
  return p + d * push * exp(-dot(d, d) / 32400.);
}

void main() {
  int i = gl_VertexID >> 1;
  float side = float(gl_VertexID & 1) * 2. - 1.;
  vec4 pt = texelFetch(lines, ivec2(i, gl_InstanceID), 0);
  vec4 A = texelFetch(lines, ivec2(${POINTS}, gl_InstanceID), 0);
  vec4 B = texelFetch(lines, ivec2(${POINTS + 1}, gl_InstanceID), 0);
  vec2 p = drift(pt.xy);
  vec2 t = normalize(drift(pt.xy + pt.zw * 4.) - p);

  // Ein sichtbares Fenster wandert die Linie entlang
  float s = float(i) / ${(POINTS - 1).toFixed(1)};
  float len = B.y;
  float head = fract(A.x + time * .028 * A.y) * (1. + len);
  float q = (head - s) / len;
  float alpha = smoothstep(0., .22, q) * (1. - smoothstep(.45, 1., q)) * B.x;
  alpha *= .7 + .3 * sin(p.x * .0040 - time * .35 + wave.z); // Lautstärke

  // Ruhezonen hinter Text
  for (int k = 0; k < zoneCount; k++) {
    vec4 z = zones[k];
    vec2 o = max(abs(p - z.xy) - z.zw, 0.);
    alpha *= mix(floors[k], 1., smoothstep(0., 1., length(o) / 70.));
  }
  // Oben und unten weich auslaufen
  alpha *= smoothstep(62., 170., p.y) * (1. - smoothstep(size.y - 170., size.y - 10., p.y));

  halfW = A.z * .5 * dpr;
  edge = side * (halfW + 1.);
  p += vec2(-t.y, t.x) * edge / dpr;
  tint = vec4(mix(sand, ink, A.w), alpha);
  gl_Position = vec4(p / size * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
}`;

  const FRAG = `#version 300 es
precision highp float;
in float edge, halfW;
in vec4 tint;
out vec4 color;
void main() {
  float a = tint.a * clamp(halfW + .5 - abs(edge), 0., 1.) * min(1., halfW * 2.);
  color = vec4(tint.rgb * a, a);
}`;

  const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);

  function Driftwave(canvas, options) {
    const host = canvas.parentElement;
    const opt = Object.assign(
      { seed: 1, speed: 1, lines: 2800, sand: "#bdbab0", ink: "#111113", calm: [] },
      options
    );
    const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, powerPreference: "low-power" });
    if (!gl) return null; // ohne WebGL2 bleibt der Hero einfach ruhig

    let prog, U, tex, w = 0, h = 0, dpr = 1, count = 0, wave = [0, 0, 0, 1];
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    let time = 0, last = 0, raf = 0, inView = true;
    const mouse = { x: 0, y: 0, tx: 0, ty: 0, push: 0, on: false };

    function setup() {
      const make = (type, src) => {
        const s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        return s;
      };
      prog = gl.createProgram();
      gl.attachShader(prog, make(gl.VERTEX_SHADER, VERT));
      gl.attachShader(prog, make(gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        const shaders = gl.getAttachedShaders(prog).map((s) => gl.getShaderInfoLog(s)).join("\n");
        console.warn("Driftwave:", gl.getProgramInfoLog(prog), shaders);
        return false;
      }
      gl.useProgram(prog);
      U = {};
      for (const n of ["size", "dpr", "time", "push", "mouse", "wave", "zones", "floors", "zoneCount", "sand", "ink"])
        U[n] = gl.getUniformLocation(prog, n);
      tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST],
        [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]])
        gl.texParameteri(gl.TEXTURE_2D, k, v);
      gl.bindVertexArray(gl.createVertexArray());
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      return true;
    }

    function rebuild() {
      const limit = Math.min(8000, gl.getParameter(gl.MAX_TEXTURE_SIZE));
      count = Math.max(1, Math.min(limit, Math.round(opt.lines * Math.min(1.4, (w * h) / REF_AREA))));
      const built = buildLines(opt.seed, w, h, count);
      wave = built.wave;
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, COLS, count, 0, gl.RGBA, gl.FLOAT, built.data);
    }

    /* Textzeilen ausmessen, damit die Linien dahinter leiser werden */
    function measure() {
      const base = host.getBoundingClientRect();
      const rects = [], floors = [];
      for (const { selector, floor } of opt.calm)
        for (const el of host.querySelectorAll(selector)) {
          const range = document.createRange();
          range.selectNodeContents(el);
          const rows = [];
          for (const r of range.getClientRects()) {
            if (!r.width) continue;
            const row = rows.find((o) => Math.abs(o.top - r.top) < r.height / 2);
            if (row) {
              row.left = Math.min(row.left, r.left);
              row.right = Math.max(row.right, r.right);
              row.bottom = Math.max(row.bottom, r.bottom);
            } else rows.push({ left: r.left, right: r.right, top: r.top, bottom: r.bottom });
          }
          // Zeilen eines Elements zu einem Block zusammenfassen
          if (!rows.length || floors.length >= MAX_ZONES) continue;
          const l = Math.min(...rows.map((r) => r.left)), r = Math.max(...rows.map((r) => r.right));
          const t = Math.min(...rows.map((r) => r.top)), b = Math.max(...rows.map((r) => r.bottom));
          rects.push((l + r) / 2 - base.left, (t + b) / 2 - base.top, (r - l) / 2 + 6, (b - t) / 2 + 4);
          floors.push(floor * Math.min(1, 2800 / opt.lines)); // mehr Linien, stärker gedämpft
        }
      gl.uniform1i(U.zoneCount, floors.length);
      if (floors.length) {
        gl.uniform4fv(U.zones, rects);
        gl.uniform1fv(U.floors, floors);
      }
    }

    function resize() {
      const nw = host.clientWidth, nh = host.clientHeight;
      if (!nw || !nh) return;
      const nd = Math.min(2, window.devicePixelRatio || 1);
      if (nw !== w || nh !== h || nd !== dpr) {
        w = nw; h = nh; dpr = nd;
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        gl.viewport(0, 0, canvas.width, canvas.height);
        rebuild();
      }
      measure();
      draw();
    }

    function draw() {
      if (gl.isContextLost()) return;
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(U.size, w, h);
      gl.uniform1f(U.dpr, dpr);
      gl.uniform1f(U.time, time);
      gl.uniform2f(U.mouse, mouse.x, mouse.y);
      gl.uniform1f(U.push, mouse.push);
      gl.uniform4fv(U.wave, wave);
      gl.uniform3fv(U.sand, hex(opt.sand));
      gl.uniform3fv(U.ink, hex(opt.ink));
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, POINTS * 2, count);
    }

    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000 || 0);
      last = now;
      time += dt * opt.speed;
      const k = 1 - Math.exp(-dt * 5);
      mouse.x += (mouse.tx - mouse.x) * k;
      mouse.y += (mouse.ty - mouse.y) * k;
      mouse.push += ((mouse.on ? 1.05 : 0) - mouse.push) * (1 - Math.exp(-dt * 3));
      draw();
      raf = requestAnimationFrame(frame);
    }

    function sync() {
      const run = inView && !document.hidden && !calm.matches;
      if (run && !raf) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      } else if (!run && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    }

    if (!setup()) return null;
    resize();

    let timer = 0;
    const later = () => { clearTimeout(timer); timer = setTimeout(resize, 120); };
    new ResizeObserver(later).observe(host);
    new IntersectionObserver(([e]) => { inView = e.isIntersecting; sync(); }).observe(host);
    document.addEventListener("visibilitychange", sync);
    calm.addEventListener("change", () => { mouse.push = 0; sync(); draw(); });
    if (document.fonts) document.fonts.ready.then(later);
    window.addEventListener("load", () => setTimeout(resize, 1500)); // nach dem Einblenden des Texts
    host.addEventListener("transitionend", later); // Text ist eingeblendet: neu ausmessen
    host.addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch") return;
      const b = host.getBoundingClientRect();
      mouse.tx = e.clientX - b.left;
      mouse.ty = e.clientY - b.top;
      if (!mouse.on && mouse.push < 0.05) { mouse.x = mouse.tx; mouse.y = mouse.ty; }
      mouse.on = true;
    });
    host.addEventListener("pointerleave", () => (mouse.on = false));
    canvas.addEventListener("webglcontextlost", (e) => e.preventDefault());
    canvas.addEventListener("webglcontextrestored", () => { if (setup()) { w = 0; resize(); } });
    sync();

    return {
      set(next) {
        const old = { ...opt };
        Object.assign(opt, next);
        if (old.seed !== opt.seed) time = 0; // jeder Seed beginnt immer mit demselben Bild
        if (old.seed !== opt.seed || old.lines !== opt.lines) { rebuild(); measure(); }
        draw();
      },
      still(t) { cancelAnimationFrame(raf); raf = 0; time = t; draw(); }, // Standbild, z. B. für Tests
      get running() { return !!raf; },
      get drawn() { return count; },
    };
  }

  window.Driftwave = Driftwave;
})();
