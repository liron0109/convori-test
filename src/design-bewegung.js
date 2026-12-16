/**
 * IMPULS · Bewegungen aus dem Mockup (design/quelle/spiel.js), unverändert übernommen:
 *   flip(els, aendern, opt)   – Platztausch: Teile gleiten von alter zu neuer Lage (FLIP).
 *   fliege(html, von, zu, opt) – ein Teil (z. B. Punkte-Chip) fliegt im Bogen von A nach B.
 *   zaehle(el, von, bis, ms)  – Zahl läuft hoch.
 *   warte(ms)                 – Pause in einer Choreografie.
 *   ruhig()                   – true bei „Animationen aus“ oder „Bewegung reduzieren“.
 * Erreichbar als window.IMPULS_BEWEGUNG. CSS für .flieger steckt im System (teile.css).
 */
(function () {
  'use strict';

  const ruhig = () =>
    document.documentElement.getAttribute('data-animations') === 'off' ||
    Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const warte = (ms) => new Promise((r) => setTimeout(r, ruhig() ? 0 : ms));

  function flip(els, aendern, opt = {}) {
    const vorher = new Map(els.map((e) => [e, e.getBoundingClientRect()]));
    aendern();
    if (ruhig()) return;
    els.forEach((e, i) => {
      const a = vorher.get(e);
      const b = e.getBoundingClientRect();
      const dx = a.left - b.left;
      const dy = a.top - b.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      e.animate(
        [{ translate: `${dx}px ${dy}px`, scale: 1 }, { scale: opt.heben || 1.03, offset: 0.4 }, { translate: '0px 0px', scale: 1 }],
        { duration: opt.dauer || 700, easing: 'cubic-bezier(.3,1.25,.5,1)', delay: (opt.stufe || 0) * i, fill: 'backwards' }
      );
    });
  }

  function fliege(inhalt, von, zu, opt = {}) {
    if (ruhig() || !von || !zu) return Promise.resolve();
    const f = document.createElement('div');
    f.className = 'flieger';
    f.innerHTML = inhalt;
    document.body.append(f);
    const a = von.getBoundingClientRect();
    const b = zu.getBoundingClientRect();
    const w = f.offsetWidth / 2;
    const h = f.offsetHeight / 2;
    const x0 = a.left + a.width / 2 - w;
    const y0 = a.top + a.height / 2 - h;
    const x1 = b.left + b.width / 2 - w;
    const y1 = b.top + b.height / 2 - h;
    return f
      .animate(
        [
          { transform: `translate(${x0}px,${y0}px) scale(1) rotate(0deg)` },
          { transform: `translate(${(x0 + x1) / 2}px,${Math.min(y0, y1) - 90}px) scale(1.35) rotate(-14deg)`, offset: 0.45 },
          { transform: `translate(${x1}px,${y1}px) scale(1) rotate(0deg)` },
        ],
        { duration: opt.dauer || 760, easing: 'cubic-bezier(.45,0,.3,1)', delay: opt.delay || 0, fill: 'both' }
      )
      .finished.then(() => f.remove(), () => f.remove());
  }

  function zaehle(el, von, bis, dauer = 600) {
    if (!el) return;
    if (von === bis || ruhig()) {
      el.textContent = bis;
      return;
    }
    const start = performance.now();
    const schritt = (t) => {
      const f = Math.min(1, (t - start) / dauer);
      el.textContent = Math.round(von + (bis - von) * f);
      if (f < 1) requestAnimationFrame(schritt);
    };
    requestAnimationFrame(schritt);
  }

  window.IMPULS_BEWEGUNG = { flip, fliege, zaehle, warte, ruhig };
})();
