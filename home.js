/* Meoform · Startseite. Gemeinsames (Menü, Formular, Einblenden) steht in meo.js. */
const reduceMotion = window.meo.reduce;

/* ---------- Hero: 3D-Modell ----------
   1. Film: Zollstock klappt zum Haus auf, die Farbe läuft durch das Rohmodell. Das Video enthält oben das Bild
      auf der Hero-Farbe, unten die Transparenz. Ein kleiner Shader setzt beides zusammen (läuft auch in Safari).
   2. Danach mit der Maus: 17 gerenderte Blickwinkel, dazu dieselben als Rohmodell. Die Maus dreht und legt frei.
   Ohne WebGL, mit reduzierter Bewegung oder Datensparen bleibt das fertige Standbild. */
(() => {
  const box = document.getElementById("modell");
  if (!box || reduceMotion) return;
  const canvas = box.querySelector("canvas");
  const again = document.getElementById("film-noch");
  const slow = navigator.connection && (navigator.connection.saveData || /2g/.test(navigator.connection.effectiveType || ""));
  const mouse = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const DIR = "img/hero/";
  const FRAMES = 17;
  const MID = (FRAMES - 1) / 2;
  let film = null;
  let over = false;
  let dead = false; // WebGL verloren: nur noch Standbild

  const still = () => {
    over = true;
    if (film) film.pause();
    box.classList.add("is-blend", "is-done");
    box.classList.remove("is-film", "is-live");
  };
  const gl =
    !slow && canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "low-power" });
  if (!gl) return still();
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    dead = true;
    again.hidden = true;
    still();
  });

  const VERT = "attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}";
  const FILM = `precision highp float;varying vec2 v;uniform sampler2D a;uniform vec3 bg;
    void main(){float y=clamp(v.y,.002,.998)*.5;float t=smoothstep(.012,.99,texture2D(a,vec2(v.x,y+.5)).r);
    vec3 c=texture2D(a,vec2(v.x,y)).rgb;gl_FragColor=vec4(clamp(c-bg*(1.-t),0.,1.)*step(.001,t),t);}`;
  const DREH = `precision highp float;varying vec2 v;uniform sampler2D a,b,c,d,m;uniform float t;
    float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    void main(){vec4 x=mix(texture2D(a,v),texture2D(b,v),t);float k=texture2D(m,v).a;
    if(k>.02){k=smoothstep(.44,.56,k+(n(v*9.)*.65+n(v*23.)*.35-.5)*.34);x=mix(x,mix(texture2D(c,v),texture2D(d,v),t),k);}gl_FragColor=x;}`;
  const build = (frag) => {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(p, s);
    }
    gl.bindAttribLocation(p, 0, "p");
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
    gl.useProgram(p);
    ["a", "b", "c", "d", "m"].forEach((name, i) => gl.uniform1i(gl.getUniformLocation(p, name), i));
    return p;
  };
  const pFilm = build(FILM);
  if (!pFilm) return still();
  gl.uniform3f(gl.getUniformLocation(pFilm, "bg"), 207 / 255, 207 / 255, 205 / 255);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const texture = () => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
    return t;
  };
  const load = (tex, unit, src) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  };
  const draw = () => {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const size = () => {
    const w = Math.min(Math.round(box.clientWidth * Math.min(devicePixelRatio || 1, 2)), 1200);
    if (w && canvas.width !== w) {
      canvas.width = w;
      canvas.height = Math.round(w * 1.1);
    }
  };

  /* --- 1. Film --- */
  const vTex = texture();
  const frame = () => {
    if (film.readyState < 2) return;
    gl.useProgram(pFilm);
    load(vTex, 0, film);
    draw();
  };
  let drin = true; // weitergescrollt: Film läuft zu Ende, wird aber nicht mehr gezeichnet
  new IntersectionObserver(([e]) => (drin = e.isIntersecting)).observe(box);
  const loop = () => {
    if (over) return;
    try {
      if (drin || film.ended) frame();
    } catch {
      return still(); // z. B. als lokale Datei geöffnet
    }
    if (film.currentTime > 0) box.classList.add("is-film");
    if (film.ended) {
      over = true;
      box.classList.add("is-done");
      box.classList.remove("is-film");
      again.hidden = false;
      if (mouse && (navigator.deviceMemory || 8) >= 4) prepare();
      return;
    }
    requestAnimationFrame(loop);
  };
  const play = () => {
    size();
    over = false;
    film.play().then(() => requestAnimationFrame(loop), still);
  };
  film = document.createElement("video");
  film.muted = true;
  film.playsInline = true;
  film.preload = "auto";
  film.src = DIR + (film.canPlayType('video/webm; codecs="vp9"') === "probably" && !/^((?!chrome|android).)*safari/i.test(navigator.userAgent) ? "film.webm" : "film.mp4");
  const ready = new Promise((ok, no) => {
    film.addEventListener("canplaythrough", ok, { once: true });
    film.addEventListener("error", no, { once: true });
    setTimeout(no, 7000);
  });
  const seen = new Promise((ok) => {
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        setTimeout(ok, document.documentElement.classList.contains("intro") ? 1300 : 450);
      },
      { threshold: mouse ? 0 : 0.45 },
    );
    io.observe(box);
  });
  film.load();
  Promise.all([ready, seen]).then(play, still);
  again.addEventListener("click", () => {
    leave();
    film.currentTime = 0;
    box.classList.remove("is-blend", "is-done", "is-live");
    play();
  });

  /* --- 2. Drehen und freilegen --- */
  const color = [];
  const draft = [];
  let pDreh = null;
  let running = false;
  let lo = MID;
  let hi = MID;
  let pos = MID;
  let vel = 0;
  let goal = MID;
  const held = [-1, -1]; // welcher Winkel in welchem Texturpaar liegt
  let tex = null;
  let uT = null;
  let last = 0;
  let lastBrush = 0;
  let brush = [];
  let from = null;
  const mask = document.createElement("canvas");
  const mctx = mask.getContext("2d");
  mask.width = 240;
  mask.height = 264;
  const R = 52;

  function leave() {
    running = false;
    pos = goal = MID;
    vel = 0;
    brush = [];
    from = null;
    mctx.clearRect(0, 0, mask.width, mask.height);
  }
  let start = () => {};
  const moved = new Promise((ok) => (start = ok));
  function prepare() {
    if (pDreh || typeof createImageBitmap !== "function") return;
    pDreh = build(DREH);
    if (!pDreh) return;
    uT = gl.getUniformLocation(pDreh, "t");
    tex = [texture(), texture(), texture(), texture(), texture()];
    const get = (name) => fetch(DIR + "winkel/" + name + ".webp").then((r) => (r.ok ? r.blob() : Promise.reject())).then((b) => createImageBitmap(b, { premultiplyAlpha: "premultiply" }));
    // Von der Mitte nach außen: Der Drehbereich wächst mit jedem geladenen Bild.
    // Die mittleren drei Winkel sofort, der Rest erst, wenn sich die Maus im Hero bewegt.
    const step = async (d) => {
      if (d > MID) return;
      if (d === 2) await moved;
      const pair = d ? [MID - d, MID + d] : [MID];
      await Promise.all(pair.flatMap((i) => [get("f-" + i).then((b) => (color[i] = b)), get("r-" + i).then((b) => (draft[i] = b))]));
      lo = MID - d;
      hi = MID + d;
      if (d === 1) document.documentElement.classList.add("has-mouse");
      return step(d + 1);
    };
    (window.requestIdleCallback || setTimeout)(() => step(0).catch(() => {}));
    const hero = document.getElementById("top");
    hero.addEventListener("pointermove", move, { passive: true });
    hero.addEventListener("pointerleave", () => {
      goal = MID;
      from = null;
      wake();
    });
  }
  function move(e) {
    if (e.pointerType !== "mouse" || !over) return;
    start();
    const r = box.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    goal = Math.round(MID - Math.max(-1, Math.min(1, (x - 0.5) * 1.5)) * MID);
    if (x > -0.05 && x < 1.05 && y > 0 && y < 1) {
      const to = [x * mask.width, y * mask.height];
      const a = from || to;
      const n = Math.max(1, Math.min(24, Math.ceil(Math.hypot(to[0] - a[0], to[1] - a[1]) / 10)));
      for (let i = 1; i <= n; i++) brush.push([a[0] + ((to[0] - a[0]) * i) / n, a[1] + ((to[1] - a[1]) * i) / n]);
      from = to;
    } else from = null;
    wake();
  }
  function wake() {
    if (running || dead || !over || hi === MID) return;
    running = true;
    last = lastBrush = performance.now();
    size();
    requestAnimationFrame(turn);
  }
  function turn(now) {
    if (!running || dead) return;
    const dt = Math.min(now - last, 40) / 1000;
    last = now;
    // gedämpfte Feder ohne Überschwingen, unabhängig von der Bildrate
    const to = Math.max(lo, Math.min(hi, goal));
    const w = 7;
    vel += (w * w * (to - pos) - 2 * w * vel) * dt;
    pos = Math.max(lo, Math.min(hi, pos + vel * dt));
    if (Math.abs(to - pos) < 0.012 && Math.abs(vel) < 0.03) {
      pos = to;
      vel = 0;
    }
    if (brush.length) lastBrush = now;
    const idle = now - lastBrush;
    const fade = brush.length ? 0.55 : idle < 350 ? 0 : 2.4;
    if (fade) {
      mctx.globalCompositeOperation = "destination-out";
      mctx.fillStyle = `rgba(0,0,0,${Math.max(0.012, 1 - Math.exp(-fade * dt))})`;
      mctx.fillRect(0, 0, mask.width, mask.height);
    }
    mctx.globalCompositeOperation = "source-over";
    for (const [x, y] of brush) {
      const g = mctx.createRadialGradient(x, y, 0, x, y, R);
      g.addColorStop(0, "rgba(0,0,0,.95)");
      g.addColorStop(0.45, "rgba(0,0,0,.7)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      mctx.fillStyle = g;
      mctx.fillRect(x - R, y - R, R * 2, R * 2);
    }
    brush = [];
    const i = Math.min(Math.floor(pos), hi - 1);
    gl.useProgram(pDreh);
    // Gerade Winkel liegen im einen Paar, ungerade im anderen: Pro Schritt wird nur der neue Winkel geladen
    for (const k of [i, i + 1]) {
      const s = k % 2;
      const unit = k - i;
      if (held[s] !== k) {
        held[s] = k;
        load(tex[s], unit, color[k]);
        load(tex[2 + s], 2 + unit, draft[k]);
      }
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tex[s]);
      gl.activeTexture(gl.TEXTURE2 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tex[2 + s]);
    }
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    load(tex[4], 4, mask);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.uniform1f(uT, pos - i);
    draw();
    box.classList.add("is-live");
    if (pos === to && !vel && idle > 2600) {
      running = false;
      // In Ruhe und von vorn: zurück zum scharfen Standbild
      if (pos === MID) box.classList.remove("is-live");
      return;
    }
    requestAnimationFrame(turn);
  }
})();

/* ---------- Logo-Balken zeichnen ---------- */
const bars = document.querySelector(".bars");
if (bars && !reduceMotion) {
  const bio = new IntersectionObserver(
    ([e]) => {
      if (!e.isIntersecting) return;
      bio.disconnect();
      bars.classList.add("in");
    },
    { threshold: 0.5 },
  );
  bio.observe(bars);
}

/* ---------- Tagline: Wörter werden beim Scrollen hell (an die Scrollposition gekoppelt) ---------- */
const tagline = document.querySelector("[data-tagline]");
if (tagline && !reduceMotion) {
  const words = [];
  const walk = (node) => {
    [...node.childNodes].forEach((child) => {
      if (child.nodeType === 3) {
        const frag = document.createDocumentFragment();
        child.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) {
            frag.append(part);
          } else {
            const w = document.createElement("span");
            w.className = "tw";
            w.textContent = part;
            words.push(w);
            frag.append(w);
          }
        });
        child.replaceWith(frag);
      } else if (child.nodeType === 1 && child.tagName !== "BR") walk(child);
    });
  };
  walk(tagline);
  tagline.classList.add("is-split");

  let lit = -1;
  let queued = false;
  const update = () => {
    queued = false;
    const r = tagline.getBoundingClientRect();
    const vh = window.innerHeight;
    // 0 = Text taucht unten auf (85 % Höhe), 1 = Text hat 30 % Höhe erreicht
    const start = vh * 0.85;
    const end = vh * 0.3;
    const p = Math.min(1, Math.max(0, (start - r.top) / (start - end)));
    const n = Math.round(p * words.length);
    if (n === lit) return;
    lit = n;
    words.forEach((w, i) => w.classList.toggle("is-on", i < n));
  };
  const onScroll = () => {
    if (!queued) {
      queued = true;
      requestAnimationFrame(update);
    }
  };
  // Nur rechnen, solange die Tagline in der Nähe ist
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          window.addEventListener("scroll", onScroll, { passive: true });
          update();
        } else {
          window.removeEventListener("scroll", onScroll);
          update();
        }
      },
      { rootMargin: "20% 0px 20% 0px" },
    ).observe(tagline);
  } else {
    window.addEventListener("scroll", onScroll, { passive: true });
  }
  window.addEventListener("resize", onScroll, { passive: true });
  update();
}

/* ---------- KI-Demo: Mailprogramm im Laptop (Beispieldaten, ohne innerHTML) ----------
   Jede Szene setzt zuerst ihren fertigen Zustand. Die Bewegung läuft danach vom alten Zustand dorthin
   (Web Animations, nur Transform, Deckkraft und Zuschnitt). Abbrechen heißt deshalb immer: fertiges Bild.
   Anhalten friert alle laufenden Bewegungen ein. Mit reduzierter Bewegung wechseln nur die Zustände.
   Auf kleinen Bildschirmen fährt eine Kamera heran: „ganz“ zeigt den Laptop, „liste“, „mail“ und „ki“ je eine Spalte. */
(() => {
  const tel = document.getElementById("tel");
  if (!tel || !tel.animate) return;
  const $id = (id) => document.getElementById(id);
  const make = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const SVG = "http://www.w3.org/2000/svg";
  const haken = () => {
    const s = document.createElementNS(SVG, "svg");
    s.setAttribute("viewBox", "0 0 24 24");
    s.setAttribute("aria-hidden", "true");
    const p = document.createElementNS(SVG, "path");
    p.setAttribute("d", "m7 12.5 3.3 3.3L17 9");
    p.setAttribute("pathLength", "1");
    p.style.strokeDasharray = "1";
    s.append(p);
    return s;
  };

  /* Angaben: Beschriftung, Wert, Stelle im Text, volle Breite */
  const mails = [
    {
      von: "Sabine Becker", zeit: "08:12", betreff: "Angebot für Wohnzimmer und Flur", art: "Angebotsanfrage", ton: "gelb",
      text: "Guten Tag,\nwir möchten unser Wohnzimmer (ca. 35 m²) und den Flur neu streichen lassen. Geht das noch vor dem 20. Dezember? Wir wohnen in der Lindenstraße 12 in Hamm und sind unter 0151 2345678 erreichbar.\nViele Grüße\nSabine Becker",
      daten: [
        ["Kundin", "Sabine Becker", "Sabine Becker"],
        ["Telefon", "0151 2345678", "0151 2345678"],
        ["Fläche", "35 m² und Flur", "Wohnzimmer (ca. 35 m²) und den Flur"],
        ["Termin", "vor dem 20.12.", "vor dem 20. Dezember"],
        ["Adresse", "Lindenstraße 12, Hamm", "Lindenstraße 12 in Hamm", 1],
      ],
      entwurf: "Guten Tag Frau Becker,\ngern streichen wir Ihr Wohnzimmer und den Flur. Für das Angebot sehe ich mir die Räume kurz an. Passt Ihnen Donnerstag um 16 Uhr?\nViele Grüße\nMalerbetrieb Schneider",
      fertig: ["Sabine Becker als Kundin angelegt", "Besichtigung vorgemerkt: Donnerstag, 16 Uhr", "Angebotsvorlage „Innenanstrich“ vorbereitet"],
    },
    {
      von: "Farbenhandel Krüger", zeit: "09:47", betreff: "Ihre Lieferung kommt morgen", art: "Lieferung", ton: "grau",
      text: "Guten Tag,\nIhre Bestellung ist unterwegs: Wandfarbe und Abdeckvlies. Wir liefern morgen zwischen 7 und 9 Uhr an Ihr Lager.\nMit freundlichen Grüßen\nFarbenhandel Krüger",
      daten: [
        ["Lieferung", "morgen, 7 bis 9 Uhr", "morgen zwischen 7 und 9 Uhr"],
        ["Wohin", "Ihr Lager", "Ihr Lager"],
        ["Ware", "Wandfarbe, Abdeckvlies", "Wandfarbe und Abdeckvlies", 1],
        ["Absender", "Farbenhandel Krüger", "Farbenhandel Krüger", 1],
      ],
      fertig: ["Lieferung im Kalender eingetragen", "Erinnerung für morgen früh gestellt"],
    },
    {
      von: "Thomas Wagner", zeit: "10:31", betreff: "Farbe blättert ab, bitte melden", art: "Dringend", ton: "rot",
      text: "Hallo,\nim Treppenhaus, das Sie vor drei Wochen gestrichen haben, blättert an zwei Stellen die Farbe ab. Bitte melden Sie sich, ich bin heute ab 14 Uhr erreichbar: 0176 9876543.\nThomas Wagner",
      daten: [
        ["Kunde", "Thomas Wagner", "Thomas Wagner"],
        ["Telefon", "0176 9876543", "0176 9876543"],
        ["Auftrag", "Treppenhaus", "Treppenhaus"],
        ["Rückruf", "heute ab 14 Uhr", "heute ab 14 Uhr"],
        ["Anliegen", "Farbe blättert ab", "blättert an zwei Stellen die Farbe ab", 1],
      ],
      entwurf: "Hallo Herr Wagner,\ndas tut mir leid, danke für die Nachricht. Wir sehen uns das an und bessern nach. Ich rufe Sie heute um 14 Uhr an.\nViele Grüße\nMalerbetrieb Schneider",
      fertig: ["Rückruf für heute, 14 Uhr eingetragen", "Mit dem Auftrag „Treppenhaus“ verknüpft"],
    },
    {
      von: "Super-Leads GmbH", zeit: "11:05", betreff: "1000 neue Kunden in 30 Tagen!", art: "Werbung", ton: "grau",
      text: "Hallo Unternehmer,\nmit unserem Paket bekommen Sie garantiert 1000 neue Kunden. Nur heute 70 % Rabatt! Jetzt klicken und durchstarten.",
      daten: [
        ["Art", "Werbung", "garantiert 1000 neue Kunden"],
        ["Anliegen", "keins", "Jetzt klicken"],
      ],
      fertig: ["In den Ordner „Werbung“ verschoben", "Keine Benachrichtigung ausgelöst"],
    },
  ];

  const buehne = $id("szene-w"), szeneEl = $id("szene"), ganz = $id("demo-ganz");
  const liste = $id("tv-liste"), brief = $id("tv-mail"), leer = $id("leer"), ki = $id("ki-a"), kiLeer = $id("ki-leer"), kiChip = $id("bl-chip");
  const entwurf = $id("bl-e"), fertig = $id("bl-f"), blase = $id("bl-t"), fertigH = $id("bl-fh");
  const insel = $id("insel"), inselT = $id("insel-t"), licht = $id("tv-licht"), flug = $id("tel-flug"), dim = $id("tel-dim");
  const zeiger = $id("zeiger"), zeigerY = zeiger.firstElementChild, ring = zeigerY.querySelector("i"), pfeil = zeigerY.querySelector("svg");
  const status = $id("demo-status"), knopf = $id("demo-play"), schritte = [...$id("demo-steps").children];
  const quer = matchMedia("(min-width: 87em)");
  const still = reduceMotion;

  /* Zeilen und Freigabe bedienbar machen (ohne JavaScript sind es keine Knöpfe) */
  const zeilen = {};
  tel.querySelectorAll("[data-i]").forEach((li) => {
    const i = Number(li.dataset.i), alt = li.firstElementChild, btn = make("button", alt.className);
    btn.type = "button";
    btn.append(...alt.childNodes);
    alt.replaceWith(btn);
    btn.addEventListener("click", () => oeffnen(i));
    zeilen[i] = { li, btn, chip: li.querySelector(".chip"), vor: li.querySelector(".tm-v") };
  });
  const werbung = tel.querySelector(".tm-x");
  const go = make("button", "bl-go"), label = make("span", "", "Freigeben und senden"), ok = haken();
  go.type = "button";
  go.id = "bl-go";
  ok.classList.add("bl-ok");
  go.append(label, ok);
  $id("bl-platz").replaceWith(go);

  /* ---- Bewegung ---- */
  const u = () => tel.clientWidth / 800;
  const feder = (() => {
    const kann = window.CSS && CSS.supports("animation-timing-function", "linear(0, 1)");
    return (b) => {
      if (!kann) return "cubic-bezier(0.2, 0.9, 0.25, 1)";
      const z = 1 - b, w = 7 / z, d = w * Math.sqrt(1 - z * z), p = [];
      for (let k = 0; k <= 36; k++) {
        const t = k / 36, e = Math.exp(-z * w * t);
        p.push((k === 36 ? 1 : 1 - e * (d ? Math.cos(d * t) + ((z * w) / d) * Math.sin(d * t) : 1 + w * t)).toFixed(4));
      }
      return `linear(${p.join(",")})`;
    };
  })();
  const WEICH = feder(0), FEDER = feder(0.2), HUEPF = feder(0.42);
  const FAHRT = "cubic-bezier(0.6, 0, 0.16, 1)"; // Kamera: langsam los, lange ausrollen
  const live = new Set();
  const an = (el, kf, at, dur, ease = WEICH, mehr) => {
    const a = el.animate(kf, { delay: at, duration: dur, easing: ease, fill: "backwards", ...mehr });
    live.add(a);
    a.finished.then(() => live.delete(a), () => live.delete(a));
    return a;
  };
  const NICHTS = [{ order: 0 }, { order: 0 }]; // reine Zeitmarke, lässt sich mit anhalten
  const spaeter = (ms, fn) => an(status, NICHTS, 0, ms, "linear").finished.then(fn, () => {});
  const rein = (el, at, y = 10, dur = 520) =>
    an(el, [{ opacity: 0, transform: `translateY(${y * u()}px)` }, { opacity: 1, transform: "none" }], at, dur);
  const pop = (el, at) => an(el, [{ opacity: 0, transform: "scale(0.5)" }, { opacity: 1, transform: "none" }], at, 560, HUEPF);

  let lauf = 0; // jede neue Handlung macht laufende Szenen ungültig
  let modus = ""; // "auto" | "hand" | ""
  let gespielt = false;
  let haelt = false; // vom Besucher angehalten
  let weg = false; // außerhalb des Bildschirms
  const frieren = () => live.forEach((a) => (haelt || weg ? a.pause() : a.playState === "paused" && a.play()));
  const stopp = () => {
    lauf++;
    [...live].forEach((a) => a.cancel());
    live.clear();
    flug.replaceChildren();
    haelt = false;
  };
  /* Szene spielen: true, wenn sie bis zum Ende lief */
  const szene = async (ms) => {
    const ich = lauf;
    const marke = an(status, NICHTS, 0, ms, "linear");
    if (weg || haelt) frieren();
    try {
      await marke.finished;
    } catch (e) {
      return false;
    }
    return ich === lauf;
  };

  /* ---- Kamera ---- */
  let blick = "ganz";
  const kannNah = () => szeneEl.offsetWidth > buehne.clientWidth * 1.04;
  // Lage der Szene für einen Ausschnitt, in Pixeln der Bühne
  const lage = (name) => {
    const W = buehne.clientWidth, H = buehne.clientHeight, w = szeneEl.offsetWidth, h = szeneEl.offsetHeight;
    const s = name === "ganz" ? W / w : 1;
    const mx = name === "ganz" ? w / 2 : tel.offsetLeft + { liste: 165, mail: 374, ki: 648 }[name] * u();
    // „ganz“: Laptop in der Mitte, aber der Deckel wird oben nie abgeschnitten
    const oben = name === "ganz" ? Math.min(h * 0.462 * s - H / 2, h * 0.165 * s) : tel.offsetTop + tel.offsetHeight / 2 + 4 - H / 2;
    const eng = (v, min) => Math.min(0, Math.max(min, v));
    return { x: eng(W / 2 - mx * s, W - w * s), y: eng(-oben, H - h * s), s };
  };
  const tf = (l) => `translate(${l.x.toFixed(1)}px,${l.y.toFixed(1)}px) scale(${l.s.toFixed(4)})`;
  const setBlick = (name) => {
    blick = name;
    szeneEl.style.transform = quer.matches ? "" : tf(lage(kannNah() ? name : "ganz"));
    ganz.hidden = !kannNah() || name === "ganz" || modus === "auto";
  };
  // wege = [[Zeit, Ausschnitt, Dauer], …]; Endstand wird sofort gesetzt
  const fahren = (wege) => {
    const start = blick;
    if (!kannNah()) return setBlick(wege[wege.length - 1][1]);
    const ende = wege[wege.length - 1], ges = ende[0] + ende[2], kf = [{ offset: 0, transform: tf(lage(start)) }];
    let jetzt = start;
    wege.forEach(([t, name, d]) => {
      kf.push({ offset: t / ges, transform: tf(lage(jetzt)), easing: FAHRT }, { offset: (t + d) / ges, transform: tf(lage(name)) });
      jetzt = name;
    });
    setBlick(jetzt);
    an(szeneEl, kf, 0, ges, "linear");
  };

  /* Ort eines Elements im Bildschirm, unabhängig vom Kamerastand */
  const ort = (el) => {
    const t = tel.getBoundingClientRect(), f = tel.clientWidth / t.width, r = el.getClientRects()[0];
    return { x: (r.left - t.left) * f, y: (r.top - t.top) * f, w: r.width * f, h: r.height * f };
  };

  /* Mauszeiger fährt im Bogen zum Ziel und klickt nach KLICK ms */
  const KLICK = 860;
  let maus = [430, 330]; // in u
  const klick = (el, at, dx = 0.6, dy = 0.55, zeile) => {
    const r = ort(el), e = u(), ziel = [(r.x + r.w * dx) / e, (r.y + r.h * dy) / e];
    const tx = (p) => `translateX(${p * e}px)`, ty = (p) => `translateY(${p * e}px)`;
    if (!zeiger.classList.contains("is-on")) an(zeiger, [{ opacity: 0 }, { opacity: 1 }], at, 260, "ease-out");
    an(zeiger, [{ transform: tx(maus[0]) }, { transform: tx(ziel[0]) }], at, KLICK - 120, "cubic-bezier(0.5, 0, 0.12, 1)");
    an(zeigerY, [{ transform: ty(maus[1]) }, { transform: ty(ziel[1]) }], at, KLICK - 120, "cubic-bezier(0.25, 0.1, 0.1, 1)");
    zeiger.classList.add("is-on");
    zeiger.style.transform = tx(ziel[0]);
    zeigerY.style.transform = ty(ziel[1]);
    maus = ziel;
    an(pfeil, [{ transform: "none" }, { transform: "scale(.8)", offset: 0.35 }, { transform: "none" }], at + KLICK - 90, 300, "ease-out");
    an(ring, [{ opacity: 0.9, transform: "scale(.25)" }, { opacity: 0, transform: "scale(1.25)" }], at + KLICK, 520, "ease-out", { fill: "none" });
    if (zeile) {
      spaeter(at + KLICK - 330, () => {
        zeile.classList.add("schwebt");
        spaeter(390, () => zeile.classList.remove("schwebt"));
      });
    }
    an(el, [{ transform: "none" }, { transform: "scale(0.972)", offset: 0.35 }, { transform: "none" }], at + KLICK - 70, 380, "ease-out");
  };
  const mausWeg = () => {
    zeiger.classList.remove("is-on");
    maus = [430, 330];
  };

  /* Meldung der KI: texte = [Text, von, bis, arbeitet] */
  const melden = (texte, inListe) => {
    insel.classList.toggle("in-liste", Boolean(inListe));
    const e = u(), von = texte[0][1], bis = texte[texte.length - 1][2], ges = bis - von + 420, b = insel.offsetWidth - 28 * e;
    const klein = `inset(0px ${b}px 0px 0px round ${14 * e}px)`, gross = `inset(0px 0px 0px 0px round ${14 * e}px)`;
    an(insel, [
      { opacity: 0, transform: "scale(.6)", clipPath: klein, easing: "ease-out" },
      { opacity: 1, transform: "none", clipPath: klein, offset: 180 / ges, easing: WEICH },
      { opacity: 1, transform: "none", clipPath: gross, offset: 720 / ges, easing: "linear" },
      { opacity: 1, transform: "none", clipPath: gross, offset: 1 - 420 / ges, easing: WEICH },
      { opacity: 1, transform: "none", clipPath: klein, offset: 1 - 120 / ges, easing: "ease-in" },
      { opacity: 0, transform: "scale(.6)", clipPath: klein },
    ], von, ges, "linear");
    const zeigen = (el, a, z) => {
      const d = z - a;
      an(el, [
        { opacity: 0, transform: `translateY(${6 * e}px)`, easing: "ease-out" },
        { opacity: 1, transform: "none", offset: Math.min(0.4, 260 / d) },
        { opacity: 1, transform: "none", offset: 1 - Math.min(0.4, 200 / d), easing: "ease-in" },
        { opacity: 0, transform: `translateY(${-6 * e}px)` },
      ], a, d, "linear");
    };
    inselT.replaceChildren(...texte.map(([t]) => make("span", "", t)));
    texte.forEach(([, a, z, arbeitet], k) => {
      zeigen(inselT.children[k], a + (k ? 60 : 240), z + 60);
      if (!arbeitet) return;
      zeigen(insel.lastElementChild, a + 300, z + 60);
      [...insel.lastElementChild.children].forEach((bar, j) =>
        an(bar, [{ transform: "scaleY(.25)" }, { transform: `scaleY(${[0.7, 1, 0.85, 0.6][j]})` }], a + j * 110, 380, "ease-in-out", { iterations: Math.ceil((z - a) / 380), direction: "alternate" }));
    });
  };

  /* ---- Zustände ---- */
  let offen = -1;
  const setTeil = (teil) => {
    entwurf.classList.toggle("is-on", teil === "entwurf");
    fertig.classList.toggle("is-on", teil === "fertig");
  };
  const setLeer = () => {
    offen = -1;
    setTeil("");
    [brief, ki].forEach((el) => el.classList.remove("is-on"));
    [leer, kiLeer].forEach((el) => el.classList.add("is-on"));
    kiChip.hidden = true;
    Object.values(zeilen).forEach((z) => {
      z.li.classList.remove("ist-da", "schwebt");
      z.btn.removeAttribute("aria-current");
    });
  };
  let marken = [], werte = [], woerter = [];
  const setMail = (i) => {
    const m = mails[i];
    offen = i;
    [leer, kiLeer].forEach((el) => el.classList.remove("is-on"));
    [brief, ki].forEach((el) => el.classList.add("is-on"));
    Object.entries(zeilen).forEach(([k, z]) => {
      z.li.classList.toggle("ist-da", Number(k) === i);
      if (Number(k) === i) z.btn.setAttribute("aria-current", "true");
      else z.btn.removeAttribute("aria-current");
    });
    $id("tv-s").textContent = m.betreff;
    $id("tv-von").textContent = m.von;
    $id("tv-zeit").textContent = `heute, ${m.zeit}`;
    const stellen = m.daten.map(([, , s], k) => ({ k, a: m.text.lastIndexOf(s), s })).filter((x) => x.a > -1).sort((x, y) => x.a - y.a);
    const teile = [];
    let pos = 0;
    marken = stellen.map(({ k, a, s }) => {
      const el = make("span", "hl", s);
      teile.push(m.text.slice(pos, a), el);
      pos = a + s.length;
      return { k, el };
    });
    $id("tv-text").replaceChildren(...teile, m.text.slice(pos));
    kiChip.hidden = false;
    kiChip.className = `chip ${m.ton}`;
    kiChip.textContent = m.art;
    werte = [];
    $id("bl-d").replaceChildren(...m.daten.map(([l, w, , breit]) => {
      const div = make("div"), dd = make("dd"), span = make("span", "", w);
      if (breit) div.style.gridColumn = "1 / -1";
      dd.append(span);
      div.append(make("dt", "", l), dd);
      werte.push(span);
      return div;
    }));
    woerter = [];
    blase.replaceChildren(...(m.entwurf || "").split("\n").flatMap((z, n) => [
      ...(n ? [document.createElement("br")] : []),
      ...z.split(" ").flatMap((w) => {
        const s = make("span", "", w);
        woerter.push(s);
        return [s, " "];
      }),
    ]));
    fertigH.textContent = m.entwurf ? "Freigegeben und erledigt" : "Keine Antwort nötig, schon erledigt";
    $id("bl-l").replaceChildren(...m.fertig.map((t) => {
      const li = make("li");
      li.append(haken(), make("span", "", t));
      return li;
    }));
    setTeil("");
  };
  const setChip = (i, neu) => {
    const c = zeilen[i].chip;
    if (!c) return;
    c.className = `chip ${neu ? "blau" : mails[i].ton}`;
    c.textContent = neu || mails[i].art;
  };

  /* ---- Szenen ---- */
  // 1. Nachrichten kommen an, die KI sortiert
  const ankommen = () => {
    const h = 80 * u(), GES = 6500, D = 640, T = [900, 1600, 2300, 3000], SORT = 4750;
    const spur = (el, ziel, beginn, wege) => {
      const y = (n) => `translateY(${(n - ziel) * h}px)`;
      const kf = [{ offset: 0, opacity: 0, transform: `${y(-0.35)} scale(.92)` }, { offset: beginn / GES, opacity: 0, transform: `${y(-0.35)} scale(.92)`, easing: FEDER }];
      let n = 0;
      kf.push({ offset: (beginn + D) / GES, opacity: 1, transform: `${y(0)} scale(1)` });
      wege.forEach(([t, m]) => {
        if (m === n) return;
        kf.push({ offset: t / GES, opacity: 1, transform: `${y(n)} scale(1)`, easing: FEDER }, { offset: (t + D) / GES, opacity: 1, transform: `${y(m)} scale(1)` });
        n = m;
      });
      kf.push({ offset: 1, opacity: 1, transform: `${y(ziel)} scale(1)` });
      an(el, kf, 0, GES, "linear");
    };
    spur(zeilen[0].li, 1, T[0], [[T[1], 1], [T[2], 2], [T[3], 3], [SORT, 1]]);
    spur(zeilen[1].li, 2, T[1], [[T[2], 1], [T[3], 2]]);
    spur(zeilen[2].li, 0, T[2], [[T[3], 1], [SORT, 0]]);
    // Ältere Nachrichten rutschen mit nach unten
    const alt = [-291, -211, -131, -51, 29], kfAlt = [{ offset: 0, transform: `translateY(${alt[0] * u()}px)` }];
    [...T, SORT + 150].forEach((t, k) => kfAlt.push(
      { offset: t / GES, transform: `translateY(${alt[k] * u()}px)`, easing: FEDER },
      { offset: (t + D) / GES, transform: `translateY(${(k < 4 ? alt[k + 1] : 0) * u()}px)` },
    ));
    an($id("tm-alt"), [...kfAlt, { offset: 1, transform: "none" }], 0, GES, "linear");
    // Werbung hebt ab, die anderen rücken darunter nach, dann fällt sie in den Ordner
    const da = { visibility: "visible" }, w = (t, o, y, s, ease) => ({ ...da, offset: t / GES, opacity: o, transform: `translateY(${y * h}px) scale(${s})`, ...(ease && { easing: ease }) });
    an(werbung, [
      w(0, 0, -0.35, 0.92), w(T[3], 0, -0.35, 0.92, FEDER), w(T[3] + D, 1, 0, 1), w(SORT - 120, 1, 0, 1, "cubic-bezier(0.3, 0, 0.3, 1)"),
      w(SORT + 260, 1, 0.12, 0.93, "cubic-bezier(0.5, 0, 0.35, 1)"), w(SORT + 780, 1, 2.8, 0.76, "ease-out"), w(SORT + 920, 0, 2.84, 0.68),
      { visibility: "hidden", offset: 1, opacity: 0, transform: "none" },
    ], 0, GES, "linear");
    an(zeilen[3].li, [{ opacity: 0, transform: `translateY(${0.3 * h}px) scale(.94)` }, { opacity: 1, transform: "none" }], SORT + 220, 600, FEDER);
    an(zeilen[3].btn, [{ transform: "none" }, { transform: "scale(1.04)", offset: 0.35 }, { transform: "none" }], SORT + 790, 520, "ease-out");
    // Einordnen: Vorschautext wird zum Schild
    [[werbung.querySelector(".tm-v"), werbung.querySelector(".chip")], ...[2, 1, 0].map((i) => [zeilen[i].vor, zeilen[i].chip])].forEach(([v, c], k) => {
      const t = 4050 + k * 130;
      an(v, [{ opacity: 1 }, { opacity: 0 }], t, 240, "ease-out");
      an(c, [{ opacity: 0, transform: "scale(.5)" }, { opacity: 1, transform: "none" }], t + 90, 560, HUEPF);
    });
    an(dim, [{ opacity: 1 }, { opacity: 0 }], 150, 700, "ease-out"); // Bildschirm geht an
    melden([["KI sortiert", 3750, 5100, 1], ["1 dringend", 5100, 6300]], true);
    fahren([[700, "liste", 1500]]);
    return GES;
  };

  // 2. Nachricht öffnen, lesen, Angaben herausziehen
  const lesen = (i, mitMaus) => {
    const start = mitMaus ? KLICK : 0, vorher = offen;
    if (mitMaus) klick(zeilen[i].btn, 0, 0.62, 0.5, zeilen[i].li);
    setMail(i);
    const e = u(), t0 = start + 560, LESEN = 1550, nah = kannNah();
    // erst messen, dann bewegen
    const wege = marken.map(({ k, el }) => ({ el, nach: werte[k], a: ort(el), b: ort(werte[k]) }));
    const wrap = $id("tv-text").parentElement, hoch = wrap.offsetHeight, y0 = ort(wrap).y;
    if (start) {
      zeilen[i].li.classList.remove("ist-da");
      spaeter(start, () => zeilen[i].li.classList.add("ist-da"));
    }
    if (vorher < 0) [leer, kiLeer].forEach((el) => an(el, [{ visibility: "visible", opacity: 1 }, { visibility: "visible", opacity: 0 }], start, 260, "ease-out"));
    [...brief.children].forEach((el, k) => rein(el, start + 90 + k * 70, 12, 560));
    an(licht, [
      { opacity: 0, transform: `translateY(${-74 * e}px)` },
      { opacity: 1, transform: `translateY(${-50 * e}px)`, offset: 0.08 },
      { opacity: 1, transform: `translateY(${hoch - 74 * e}px)`, offset: 0.93 },
      { opacity: 0, transform: `translateY(${hoch - 70 * e}px)` },
    ], t0, LESEN + 250, "linear");
    pop(kiChip, t0 + 500);
    [...$id("bl-d").children].forEach((d, k) => rein(d.firstElementChild, t0 + 380 + k * 60, 6));
    let frei = nah ? t0 + LESEN - 150 : t0 + 500, ende = 0;
    const los = frei;
    wege.forEach(({ el, nach, a, b }) => {
      const t = t0 + LESEN * Math.min(1, (a.y - y0 + a.h) / hoch);
      an(el, [{ backgroundSize: "0% 100%" }, { backgroundSize: "100% 100%" }], t, 420, "ease-out");
      const ab = Math.max(nah ? 0 : t + 200, frei);
      frei = ab + 200;
      ende = Math.max(ende, fliegen(nach, a, b, ab));
    });
    const n = wege.length;
    melden([["KI liest mit", t0 - 150, ende - 150, 1], [n === 1 ? "1 Angabe erkannt" : `${n} Angaben erkannt`, ende - 150, ende + 950]]);
    fahren([[Math.max(0, start - 60), "mail", 950], [Math.max(los + 60, start + 900), "ki", 1350]]);
    return ende + 750;
  };
  // Eine Angabe fliegt im Bogen aus dem Text in ihr Feld
  const fliegen = (nach, a, b, ab) => {
    const e = u(), DAU = 860;
    const x = make("span"), y = make("b", "", nach.textContent);
    x.append(y);
    flug.append(x);
    const px = 9 * e, py = 3 * e;
    an(x, [{ transform: `translateX(${a.x - px}px)` }, { transform: `translateX(${b.x - px}px)` }], ab + 130, DAU - 200, "cubic-bezier(0.5, 0, 0.18, 1)");
    an(y, [
      { opacity: 0, transform: `translateY(${a.y - py}px) scale(.8)`, easing: "ease-out" },
      { opacity: 1, transform: `translateY(${a.y - py - 10 * e}px) scale(1.07)`, offset: 0.2, easing: "cubic-bezier(0.45, 0, 0.25, 1)" },
      { opacity: 1, transform: `translateY(${b.y - py}px) scale(1)`, offset: 0.88, easing: "ease-out" },
      { opacity: 0, transform: `translateY(${b.y - py}px) scale(1)` },
    ], ab, DAU, "linear").finished.then(() => x.remove(), () => x.remove());
    an(nach, [{ opacity: 0 }, { opacity: 1 }], ab + DAU * 0.86, 120, "linear");
    return ab + DAU;
  };

  // 3. Antwort schreiben (oder gleich Erledigtes zeigen)
  const schreiben = () => {
    if (!mails[offen].entwurf) {
      setTeil("fertig");
      melden([["Keine Antwort nötig", 100, 1700]]);
      return abhaken(150) + 300;
    }
    setTeil("entwurf");
    rein(entwurf.firstElementChild, 0, 12);
    rein(blase, 80, 20, 620);
    let t = 420;
    woerter.forEach((w, k) => {
      an(w, [{ opacity: 0, color: "#2f5bea", transform: `translateY(${5 * u()}px)` }, { opacity: 1, color: "#2f5bea", transform: "none", offset: 0.45 }, { opacity: 1, color: "#0a0a0a", transform: "none" }], t, 620, "ease-out");
      t += 48 + (k % 5 === 3 ? 70 : 0) + (/[.,?]$/.test(w.textContent) ? 90 : 0); // ungleichmäßig, wie echtes Schreiben
    });
    melden([["KI schreibt", 100, t + 100, 1], ["Entwurf ist bereit", t + 100, t + 1250]]);
    an(go, [{ opacity: 0, transform: `translateY(${14 * u()}px) scale(.94)` }, { opacity: 1, transform: "none" }], t + 80, 640, HUEPF);
    return t + 1350;
  };
  const abhaken = (t) => {
    rein(fertigH, t, 12);
    const punkte = [...$id("bl-l").children];
    punkte.forEach((li, k) => {
      const a = t + 160 + k * 330, [icon, txt] = li.children;
      an(icon, [{ opacity: 0, transform: "scale(.2)" }, { opacity: 1, transform: "none" }], a, 560, HUEPF);
      an(icon.firstElementChild, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], a + 170, 320, "ease-out");
      an(txt, [{ opacity: 0, transform: `translateX(${-10 * u()}px)` }, { opacity: 1, transform: "none" }], a + 60, 520);
    });
    return t + 700 + punkte.length * 330;
  };

  // 4. Freigeben: Knopf wird zum Haken, der Entwurf fliegt ab, das Erledigte erscheint
  const freigeben = (mitMaus) => {
    const t = mitMaus ? KLICK : 0, e = u(), i = offen;
    if (mitMaus) klick(go, 0, 0.72, 0.62);
    setTeil("fertig");
    const da = { visibility: "visible" };
    an(entwurf, [da, da], 0, t + 1040, "linear");
    const b = go.offsetWidth / 2 - go.offsetHeight / 2;
    const rund = (r, x) => `inset(0px ${x}px round ${r * e}px)`;
    an(go, [
      { clipPath: rund(12, 0), opacity: 1, easing: WEICH },
      { clipPath: rund(21, b), opacity: 1, offset: 0.42 },
      { clipPath: rund(21, b), opacity: 1, offset: 0.8, easing: "ease-in" },
      { clipPath: rund(21, b), opacity: 0 },
    ], t, 1050, "linear");
    an(label, [{ opacity: 1 }, { opacity: 0, offset: 0.12 }, { opacity: 0 }], t, 1250, "linear");
    an(ok, [{ opacity: 1 }, { opacity: 1 }], t + 260, 990, "linear", { fill: "none" });
    an(ok.firstElementChild, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], t + 300, 320, "ease-out");
    an(blase, [
      { transform: "none", easing: "ease-out" },
      { transform: `translateY(${9 * e}px) scale(.96)`, offset: 0.24, easing: "cubic-bezier(0.55, 0, 0.85, 0.45)" },
      { transform: `translateY(${-390 * e}px) scale(.7)` }, // unter der Fensterleiste hindurch aus dem Bild
    ], t + 360, 700, "linear", { fill: "both" });
    an(entwurf.firstElementChild, [{ opacity: 1 }, { opacity: 0 }], t + 360, 260, "ease-out", { fill: "both" });
    melden([["Freigegeben", t + 420, t + 2100]]);
    const neu = () => {
      setChip(i, "Beantwortet");
      if (!still) pop(zeilen[i].chip, 0);
    };
    if (still) neu();
    else spaeter(t + 900, neu);
    return abhaken(t + 940) + 700;
  };

  // 5. Auf kleinen Bildschirmen: Kamera fährt zurück, der ganze Laptop ist wieder zu sehen
  const zurueck = () => {
    an(zeiger, [{ opacity: 1 }, { opacity: 0 }], 0, 400, "ease-out");
    mausWeg();
    fahren([[0, "ganz", 1700]]);
    return kannNah() ? 1800 : 500;
  };

  /* ---- Schritte neben oder unter dem Bild ---- */
  const schritt = (n, ms) => {
    schritte.forEach((li, i) => {
      li.classList.toggle("is-active", i === n);
      li.style.setProperty("--p", i <= n ? 1 : 0);
    });
    if (!ms) return;
    const s = quer.matches ? "scaleY" : "scaleX";
    try {
      an(schritte[n], [{ transform: `${s}(0)` }, { transform: `${s}(1)` }], 0, ms, "linear", { pseudoElement: "::after" });
    } catch (e) {
      /* ältere Browser: Balken steht gleich voll da */
    }
  };

  /* ---- Ablauf ---- */
  const beschriften = () => {
    knopf.textContent = modus ? (haelt ? "Weiter abspielen" : "Anhalten") : gespielt ? "Noch einmal abspielen" : "Ablauf abspielen";
    ganz.hidden = !kannNah() || blick === "ganz" || modus === "auto";
  };
  const wecken = () => tel.classList.remove("ist-aus");
  async function abspielen() {
    stopp();
    modus = "auto";
    wecken();
    mausWeg();
    [0, 1, 2].forEach((i) => setChip(i));
    setLeer();
    setBlick("ganz");
    beschriften();
    const ich = lauf;
    let ms = ankommen();
    schritt(0, 3750);
    spaeter(3750, () => ich === lauf && schritt(1, ms - 3750));
    if (!(await szene(ms))) return;
    const folge = [[2, () => lesen(0, true)], [3, schreiben], [4, () => freigeben(true)]];
    for (const [n, f] of folge) {
      const dauer = f();
      schritt(n, dauer);
      if (!(await szene(dauer))) return;
    }
    if (!(await szene(zurueck()))) return;
    modus = "";
    gespielt = true;
    beschriften();
  }
  // Der Besucher übernimmt: laufende Szene springt ans Ende
  const uebernehmen = () => {
    if (modus) stopp();
    if (modus === "auto") gespielt = true;
    modus = "";
    mausWeg();
    wecken();
    tel.querySelectorAll(".schwebt").forEach((el) => el.classList.remove("schwebt"));
    if (offen > -1) zeilen[offen].li.classList.add("ist-da");
    beschriften();
  };
  const hand = async (...folge) => {
    modus = "hand";
    beschriften();
    for (const f of folge) {
      const ms = f();
      if (!still && !(await szene(ms))) return;
    }
    if (still) [...live].forEach((a) => a.cancel()); // nur Endzustände
    modus = "";
    beschriften();
  };
  function oeffnen(i) {
    uebernehmen();
    const m = mails[i], n = m.daten.length;
    status.textContent = `Nachricht von ${m.von} geöffnet. Die KI hat ${n} Angaben erkannt${m.entwurf ? " und eine Antwort vorbereitet" : ", eine Antwort ist nicht nötig"}.`;
    $id("tv-s").focus({ preventScroll: true });
    hand(() => (schritt(2), lesen(i, false)), () => (schritt(3), schreiben()));
  }
  go.addEventListener("click", () => {
    uebernehmen();
    if (offen < 0 || !entwurf.classList.contains("is-on")) return;
    status.textContent = "Freigegeben. In dieser Demo wird nichts verschickt.";
    hand(() => (schritt(4), freigeben(false)));
    fertigH.focus({ preventScroll: true });
  });
  knopf.addEventListener("click", () => {
    if (!modus) return abspielen();
    haelt = !haelt;
    frieren();
    beschriften();
  });

  /* ---- Kamera von Hand: antippen fährt heran, wischen wechselt die Spalte ---- */
  const FOLGE = ["liste", "mail", "ki"];
  const hin = (name, dauer = 750) => {
    if (name === blick) return;
    if (still) return setBlick(name);
    fahren([[0, name, dauer]]);
    beschriften();
  };
  const spalte = (el) => (el.closest(".sp-r") ? "ki" : el.closest(".sp-m") ? "mail" : "liste");
  ganz.addEventListener("click", () => {
    uebernehmen();
    hin("ganz", 1100);
    knopf.hidden || knopf.focus({ preventScroll: true });
  });
  // Tastatur: der Ablauf springt ans Ende seiner Szene (nichts Unsichtbares im Fokus), der Ausschnitt folgt dem Fokus
  tel.addEventListener("focusin", (e) => {
    if (modus === "hand" || !e.target.matches(":focus-visible")) return;
    if (modus || !gespielt) uebernehmen();
    gespielt = true;
    beschriften();
    if (kannNah()) hin(spalte(e.target));
  });
  tel.addEventListener("click", (e) => {
    if (kannNah() && blick === "ganz" && !modus && !e.target.closest("button")) hin(spalte(e.target));
  });
  let wisch = null;
  buehne.addEventListener("pointerdown", (e) => {
    if (kannNah() && blick !== "ganz" && !modus && e.isPrimary) wisch = { x: e.clientX, y: e.clientY, l: lage(blick), dx: 0 };
  });
  buehne.addEventListener("pointermove", (e) => {
    if (!wisch) return;
    wisch.dx = e.clientX - wisch.x;
    if (Math.abs(wisch.dx) < 8) return;
    const min = buehne.clientWidth - szeneEl.offsetWidth;
    szeneEl.style.transform = tf({ ...wisch.l, x: Math.min(0, Math.max(min, wisch.l.x + wisch.dx)) });
  });
  const los = () => {
    if (!wisch) return;
    const { dx, l } = wisch;
    wisch = null;
    if (Math.abs(dx) < 8) return;
    const n = FOLGE[Math.min(2, Math.max(0, FOLGE.indexOf(blick) + (dx < -45 ? 1 : dx > 45 ? -1 : 0)))];
    setBlick(n);
    if (!still) an(szeneEl, [{ transform: tf({ ...l, x: l.x + dx }) }, { transform: tf(lage(n)) }], 0, 520, WEICH);
    beschriften();
  };
  buehne.addEventListener("pointerup", los);
  buehne.addEventListener("pointercancel", los);
  // Nach einem Wisch zählt das Loslassen nicht als Klick
  let zuletzt = 0;
  buehne.addEventListener("pointerup", (e) => (zuletzt = e.clientX), true);
  buehne.addEventListener("click", (e) => {
    if (e.detail && Math.abs(szug - zuletzt) > 8) {
      e.stopPropagation();
      e.preventDefault();
    }
  }, true);
  let szug = 0;
  buehne.addEventListener("pointerdown", (e) => (szug = zuletzt = e.clientX), true);

  /* ---- Start ---- */
  const aufbauen = () => {
    szeneEl.classList.toggle("nah", !quer.matches);
    setBlick(blick);
  };
  aufbauen();
  window.addEventListener("resize", aufbauen, { passive: true });
  schritt(0);
  if (still) {
    setMail(0);
    setTeil("entwurf");
    return;
  }
  setLeer();
  knopf.hidden = false;
  beschriften();
  if (!("IntersectionObserver" in window)) return;

  /* Spielt einmal von selbst, wenn der Laptop im Bild ist. Außerhalb des Bildschirms steht alles. */
  tel.classList.add("ist-aus");
  let nah = false;
  new IntersectionObserver(([e]) => {
    weg = !e.isIntersecting;
    if (modus) frieren();
    else if (e.intersectionRatio >= 0.55 && !gespielt && offen < 0) abspielen();
    if (nah !== e.isIntersecting) {
      nah = e.isIntersecting;
      szeneEl.classList.toggle("wach", nah && kannNah());
      window[nah ? "addEventListener" : "removeEventListener"]("scroll", spiegeln, { passive: true });
      if (nah) spiegeln();
    }
  }, { threshold: [0, 0.55] }).observe(buehne);

  /* Lichtreflex wandert beim Scrollen über das Glas */
  const glas = tel.querySelector(".glas");
  let bild = 0;
  function spiegeln() {
    bild = bild || requestAnimationFrame(() => {
      bild = 0;
      const r = buehne.getBoundingClientRect();
      const p = (r.top + r.height / 2) / innerHeight - 0.5;
      glas.style.setProperty("--gl", `${(-p * 30).toFixed(2)}%`);
    });
  }
})();

/* ---------- Illustrationen nur abspielen, wenn sichtbar ---------- */
const anims = document.querySelectorAll(".anim");
if (anims.length && !reduceMotion && "IntersectionObserver" in window) {
  const aio = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) =>
        e.target.classList.toggle("is-playing", e.isIntersecting),
      ),
    { threshold: 0.25 },
  );
  anims.forEach((el) => aio.observe(el));
}

/* ---------- Illustrationen: erneut abspielen bei Hover/Tippen ---------- */
document.querySelectorAll(".leist").forEach((card) => {
  const ill = card.querySelector(".anim");
  if (!ill || reduceMotion) return;
  let last = 0;
  const replay = () => {
    if (Date.now() - last < 5000) return; // nicht während eines Durchlaufs
    last = Date.now();
    ill.classList.remove("is-playing");
    ill.querySelectorAll("*").forEach((el) => {
      el.style.animation = "none";
      void el.getBoundingClientRect();
      el.style.animation = "";
    });
    ill.classList.add("is-playing");
  };
  card.addEventListener("pointerenter", replay);
  ill.addEventListener("click", replay);
});

/* ---------- Ablauf: Zollstock einmal ausklappen ---------- */
const stepsEl = document.getElementById("steps");
if (stepsEl) {
  if (!reduceMotion && "IntersectionObserver" in window) {
    const sio = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          stepsEl.classList.add("is-run");
          sio.disconnect();
        }
      },
      { threshold: 0.3 },
    );
    sio.observe(stepsEl);
  } else stepsEl.classList.add("is-run");
}

/* ---------- Leistungen: auf dem Handy startet die Liste zugeklappt ---------- */
if (matchMedia("(max-width: 47.9375em)").matches && !location.hash) {
  document.getElementById("websites")?.removeAttribute("open");
}
