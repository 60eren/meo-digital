/* Meoform · gemeinsames Verhalten für alle Seiten */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Weiches Scrollen (Lenis, lokal). Ohne Lenis scrollt der Browser normal. ---------- */
  let lenis = null;
  if (window.Lenis && !reduce && matchMedia("(pointer: fine)").matches) {
    lenis = new window.Lenis({ smoothWheel: true });
    const raf = (t) => {
      lenis.raf(t);
      requestAnimationFrame(raf);
    };
    requestAnimationFrame(raf);
  }
  const HEAD = 80;
  const scrollToY = (top) => {
    if (lenis) lenis.scrollTo(top);
    else window.scrollTo({ top, behavior: reduce ? "auto" : "smooth" });
  };
  window.meo = { reduce, scrollToY };

  const lock = (on) => {
    root.classList.toggle("is-locked", on);
    if (lenis) on ? lenis.stop() : lenis.start();
  };

  /* Klick auf den Rand oder Escape schließt, der Browser hält den Fokus im Fenster */
  const wire = (dlg, onClose) => {
    dlg.addEventListener("close", () => {
      lock(false);
      onClose?.();
    });
    $$("[data-close]", dlg).forEach((b) =>
      b.addEventListener("click", () => dlg.close()),
    );
  };

  /* ---------- Menü ---------- */
  const menu = $("#menu");
  const menuBtn = $("#menu-open");
  if (menu && menuBtn) {
    wire(menu, () => menuBtn.setAttribute("aria-expanded", "false"));
    menuBtn.addEventListener("click", () => {
      menu.showModal();
      menuBtn.setAttribute("aria-expanded", "true");
      lock(true);
    });
  }

  /* ---------- Anfrage-Fenster: leiht sich das Formular aus dem Kontaktbereich ---------- */
  const ask = $("#anfrage");
  const form = $(".contact-form");
  let openAsk = null;
  if (ask && form && typeof ask.showModal === "function") {
    const home = form.parentElement;
    const slot = $("[data-slot]", ask);
    const msg = form.elements.nachricht;
    let filled = "";
    wire(ask, () => {
      home.append(form);
      home.style.minHeight = "";
    });
    ask.addEventListener("click", (e) => {
      if (e.target === ask) ask.close();
    });
    openAsk = (topic) => {
      home.style.minHeight = `${home.offsetHeight}px`;
      slot.append(form);
      // Thema vorschlagen, aber nie eigenen Text überschreiben
      if (msg.value === filled) {
        filled = topic ? `Ich interessiere mich für: ${topic}\n` : "";
        msg.value = filled;
      }
      ask.showModal();
      lock(true);
      form.elements.name.focus({ preventScroll: true });
    };
  }

  /* ---------- Klicks auf Sprungmarken ---------- */
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[href^='#']");
    if (!a || a.classList.contains("skip-link") || e.ctrlKey || e.metaKey) return;
    if (a.dataset.ask !== undefined && openAsk) {
      e.preventDefault();
      if (menu?.open) menu.close();
      openAsk(a.dataset.ask);
      return;
    }
    const target = document.getElementById(a.getAttribute("href").slice(1));
    if (!target) return;
    e.preventDefault();
    if (menu?.open) {
      menu.close();
      lock(false); // das close-Ereignis käme erst nach dem Sprung
    }
    if (target.tagName === "DETAILS") target.open = true;
    history.pushState(null, "", a.getAttribute("href"));
    const top = target.id === "top" ? 0 : target.getBoundingClientRect().top + scrollY - (target.matches(".kontakt") ? 0 : HEAD - 16);
    scrollToY(Math.max(0, top));
    target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: true });
  });

  // Direkter Link auf eine Leistung: Zeile gleich aufklappen
  const openFromHash = () => {
    const t = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
    if (t && t.tagName === "DETAILS" && !t.open) {
      t.open = true;
      requestAnimationFrame(() => t.scrollIntoView({ behavior: "instant" }));
    }
  };
  openFromHash();
  addEventListener("hashchange", openFromHash);

  /* ---------- Kopfzeile ---------- */
  const header = $(".site-header");
  if (header && !header.classList.contains("is-solid")) {
    const s = document.createElement("div");
    s.style.cssText = "position:absolute;top:0;height:24px;width:1px";
    document.body.prepend(s);
    new IntersectionObserver(([e]) =>
      header.classList.toggle("is-scrolled", !e.isIntersecting),
    ).observe(s);
  }
  const links = $$(".head-nav a[href^='#']");
  if (links.length) {
    const map = new Map(
      links.map((a) => [document.getElementById(a.getAttribute("href").slice(1)), a]),
    );
    const seen = new Set();
    const spy = new IntersectionObserver(
      (es) => {
        es.forEach((e) => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)));
        // Liegt die Grenze zweier Abschnitte im Streifen, zählt nur der untere
        const now = [...map.keys()].filter((sec) => seen.has(sec)).pop();
        map.forEach((a, sec) => (sec === now ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    map.forEach((_, sec) => sec && spy.observe(sec));
  }

  /* ---------- Einblenden, einmalig ---------- */
  const rv = $$(".rv");
  const io = new IntersectionObserver(
    (es) =>
      es.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add("in");
        io.unobserve(e.target);
      }),
    { threshold: 0.08 },
  );
  rv.forEach((el) => (reduce ? el.classList.add("in") : io.observe(el)));

  /* Überschriften Zeile für Zeile */
  if (!reduce) {
    const lines = new IntersectionObserver(
      (es) =>
        es.forEach(async (e) => {
          if (!e.isIntersecting) return;
          const el = e.target;
          lines.unobserve(el);
          await document.fonts.ready;
          const original = el.innerHTML;
          const words = [];
          const walk = (n) =>
            [...n.childNodes].forEach((c) => {
              if (c.nodeType === 3) {
                const f = document.createDocumentFragment();
                c.textContent.split(/(\s+)/).forEach((w) => {
                  if (!w.trim()) return f.append(w);
                  const s = document.createElement("span");
                  s.textContent = w;
                  words.push(s);
                  f.append(s);
                });
                c.replaceWith(f);
              } else walk(c);
            });
          walk(el);
          const rows = [];
          let top = null;
          words.forEach((w) => {
            if (top === null || Math.abs(w.offsetTop - top) > 6) {
              rows.push([]);
              top = w.offsetTop;
            }
            rows.at(-1).push(w.textContent);
          });
          const base = parseInt(el.dataset.lines, 10) || 0;
          el.replaceChildren(
            ...rows.map((r, i) => {
              const o = document.createElement("span");
              const s = document.createElement("span");
              o.className = "ln";
              o.style.setProperty("--ld", `${base + i * 100}ms`);
              s.textContent = `${r.join(" ")} `;
              o.append(s);
              return o;
            }),
          );
          el.classList.add("is-split");
          // danach wieder normaler Text, damit er beim Drehen des Handys neu umbricht
          setTimeout(() => (el.innerHTML = original), base + rows.length * 100 + 1000);
        }),
      { threshold: 0.2 },
    );
    $$("[data-lines]").forEach((el) => lines.observe(el));
  }

  /* ---------- Formular: Prüfung beim Absenden, Fehler am Feld ---------- */
  if (form) {
    form.noValidate = true;
    const btn = $("[type=submit]", form);
    const label = $("[data-label]", btn);
    const idle = label.textContent;
    const msgs = {
      name: "Bitte geben Sie Ihren Namen ein.",
      email: "Bitte geben Sie eine gültige E-Mail-Adresse ein, z. B. name@firma.de.",
      nachricht: "Bitte schreiben Sie kurz, worum es geht.",
    };
    const check = (f) => {
      const ok = f.checkValidity() && f.value.trim() !== "";
      const err = document.getElementById(`${f.id}-err`);
      if (ok) f.removeAttribute("aria-invalid");
      else f.setAttribute("aria-invalid", "true");
      if (err) err.textContent = ok ? "" : msgs[f.id] || "";
      return ok;
    };
    const req = $$("[required]", form);
    req.forEach((f) =>
      f.addEventListener("blur", () => f.value && check(f)),
    );
    form.addEventListener("submit", (e) => {
      const bad = req.filter((f) => !check(f));
      if (bad.length) {
        e.preventDefault();
        bad[0].focus();
        return;
      }
      btn.setAttribute("aria-busy", "true");
      label.textContent = "Wird gesendet …";
    });
    // Zurück-Taste nach dem Absenden: Knopf wieder benutzbar
    addEventListener("pageshow", (e) => {
      if (!e.persisted) return;
      btn.removeAttribute("aria-busy");
      label.textContent = idle;
    });
    // kontakt.php schickt bei Problemen auf ?fehler=1 zurück
    if (new URLSearchParams(location.search).get("fehler")) {
      const alert = $("#form-alert");
      if (alert) alert.hidden = false;
    }
  }

  const year = $("#year");
  if (year) year.textContent = new Date().getFullYear();
})();
