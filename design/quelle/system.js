/* ==========================================================================
   IMPULS · System-Laufzeit
   Das Wenige, was das Designsystem an Skript braucht – unabhängig von jeder Szene:
     1. Papier: backt die Tischtextur einmal zu einem Bild (--papier-tag / --papier-nacht).
     2. Ton: sieben Klänge für Spielteile, vor Ort gebaut. window.IMPULS_TON.spiele('tick').
     3. Rückmeldung: Jedes klickbare Teil klingt beim Drücken – welcher Klang, entscheidet tonart().
        Ein Teil kann seinen Klang mit data-ton="stein" selbst festlegen.
   ========================================================================== */
(() => {
  'use strict';
  const wurzel = document.documentElement;

  /* Das Papier einmal backen: SVG-Rauschen → Bild. Browser rechnen den Rauschfilter je nach Ebene sichtbar
     verschieden aus (fest stehend heller und feiner als mitscrollend); als Bild sieht es überall gleich aus. */
  (async () => {
    const cs = getComputedStyle(wurzel);
    for (const [name, staerke] of [['tag', 0.44], ['nacht', 0.5]]) {
      try {
        const bild = new Image();
        bild.src = cs.getPropertyValue(`--papier-${name}-roh`).trim().replace(/^url\((['"]?)(.*)\1\)$/, '$2');
        await bild.decode();
        const c = document.createElement('canvas');
        c.width = c.height = 640;
        const g = c.getContext('2d');
        g.globalAlpha = staerke;
        g.drawImage(bild, 0, 0, 640, 640);
        const blob = await new Promise((fertig) => c.toBlob(fertig));
        wurzel.style.setProperty(`--papier-${name}`, `url("${URL.createObjectURL(blob)}")`);
      } catch (e) { /* dann bleibt der Tisch einfarbig */ }
    }
  })();


  /* Der Ton: kein Sample, sondern vor Ort gebaut – und zwar so, wie Spielteile wirklich klingen.
     Ein Stein auf Holz, eine Karte, ein Chip: das sind keine Töne, die rutschen, sondern ein Anschlag
     und ein paar feste, unharmonische Eigenschwingungen, die verschieden schnell ausklingen. Genau das
     wird hier gebaut: „schwing“ ist eine solche Eigenschwingung (Sinus, sofort da, klingt aus),
     „rausch“ ist Anschlag, Papier und Reibung. Jedes Teil hat seinen eigenen Klang; jeder Klick ist
     ein paar Prozent anders gestimmt und anders laut, damit nichts maschinell klingt. */
  const ton = (() => {
    let ctx;
    let aus;
    const kanal = {};
    let an = true;
    try { an = localStorage.getItem('impuls-ton') !== 'aus'; } catch (e) { /* egal */ }

    // Eine Eigenschwingung. „fall“ lässt sie im ersten Moment etwas höher ansetzen – so klingt ein Schlag
    // auf etwas Nachgiebiges (Pappe, Tischplatte); bei 0 bleibt sie starr wie Holz oder Keramik.
    const schwing = (c, ziel, t, f, dauer, pegel, fall = 0) => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.frequency.setValueAtTime(f * (1 + fall), t);
      if (fall) o.frequency.exponentialRampToValueAtTime(f, t + 0.014);
      g.gain.value = 0; // vor dem Einsatz stumm – sonst rutscht bei krummen Zeiten ein Sample mit vollem Pegel durch
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(pegel, t + 0.0007);
      g.gain.setTargetAtTime(0, t + 0.0007, dauer / 6);
      o.connect(g).connect(ziel);
      o.start(t); o.stop(t + dauer * 1.5 + 0.02);
    };

    const rauschen = new WeakMap();
    const rausch = (c, ziel, t, o) => {
      let puffer = rauschen.get(c);
      if (!puffer) {
        puffer = c.createBuffer(1, Math.ceil(c.sampleRate * 0.6), c.sampleRate);
        const d = puffer.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        rauschen.set(c, puffer);
      }
      const q = c.createBufferSource();
      const f = c.createBiquadFilter();
      const g = c.createGain();
      const anlauf = o.anlauf || 0;
      q.buffer = puffer;
      f.type = o.art || 'bandpass';
      f.Q.value = o.q || 0.8;
      f.frequency.setValueAtTime(o.f, t);
      if (o.bis) f.frequency.exponentialRampToValueAtTime(o.bis, t + o.dauer);
      g.gain.value = 0;
      if (anlauf) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.pegel, t + anlauf); } else g.gain.setValueAtTime(o.pegel, t);
      g.gain.setTargetAtTime(0, t + anlauf, (o.dauer - anlauf) / 5);
      q.connect(f).connect(g).connect(ziel);
      q.start(t, Math.random() * 0.25); q.stop(t + o.dauer * 1.4 + 0.02);
    };

    const ARTEN = {
      // Auswählen: ein kleiner Holzstein, der aufs Brett gesetzt wird. Hell, trocken, knapp.
      tick(c, z, t, v) {
        rausch(c, z, t, { art: 'highpass', f: 4200, q: 0.7, dauer: 0.005, pegel: 0.1 });
        schwing(c, z, t, 1180 * v, 0.05, 0.12);
        schwing(c, z, t, 2470 * v, 0.03, 0.06);
        schwing(c, z, t, 3890 * v, 0.016, 0.03);
        schwing(c, z, t, 236 * v, 0.06, 0.08, 0.25);
      },
      // Große Knöpfe: ein gestanztes Teil, das satt einrastet. Mehr Bauch, weicher Anschlag.
      tock(c, z, t, v) {
        rausch(c, z, t, { f: 2100, q: 0.8, dauer: 0.008, pegel: 0.1 });
        schwing(c, z, t, 168 * v, 0.1, 0.24, 0.35);
        schwing(c, z, t, 405 * v, 0.05, 0.11);
        schwing(c, z, t, 930 * v, 0.028, 0.06);
        schwing(c, z, t, 1760 * v, 0.015, 0.03);
      },
      // Antworten, Zahlen, runde Knöpfe: ein Spielchip, der auf einen anderen fällt – und einmal nachklackert.
      stein(c, z, t, v) {
        [[0, 1, 1], [0.043, 0.34, 1.035], [0.069, 0.13, 1.06]].forEach(([spaeter, laut, hoeher]) => {
          const w = v * hoeher;
          rausch(c, z, t + spaeter, { art: 'highpass', f: 5600, q: 0.7, dauer: 0.004, pegel: 0.085 * laut });
          schwing(c, z, t + spaeter, 1210 * w, 0.032, 0.05 * laut);
          schwing(c, z, t + spaeter, 2950 * w, 0.036, 0.1 * laut);
          schwing(c, z, t + spaeter, 4420 * w, 0.026, 0.06 * laut);
          schwing(c, z, t + spaeter, 6480 * w, 0.015, 0.03 * laut);
        });
      },
      // Code eintippen: ein Plättchen, das einrastet. Winzig und leise.
      taste(c, z, t, v) {
        rausch(c, z, t, { art: 'highpass', f: 5200, q: 0.7, dauer: 0.003, pegel: 0.05 });
        schwing(c, z, t, 1560 * v, 0.03, 0.09);
        schwing(c, z, t, 3240 * v, 0.014, 0.035);
        schwing(c, z, t, 390 * v, 0.03, 0.04, 0.2);
      },
      // Karten: erst streicht das Papier, dann schnappt die Karte auf den Tisch.
      karte(c, z, t, v) {
        rausch(c, z, t, { f: 1700 * v, bis: 5200 * v, q: 0.9, anlauf: 0.014, dauer: 0.05, pegel: 0.11 });
        const auf = t + 0.04;
        rausch(c, z, auf, { art: 'highpass', f: 3000, q: 0.7, dauer: 0.006, pegel: 0.13 });
        schwing(c, z, auf, 620 * v, 0.034, 0.08);
        schwing(c, z, auf, 1450 * v, 0.024, 0.045);
        schwing(c, z, auf, 205 * v, 0.045, 0.07, 0.3);
      },
      // Stapel: ein ganzer Packen Karten, auf den man tippt. Dumpf, mit etwas Papier obendrauf.
      stapel(c, z, t, v) {
        rausch(c, z, t, { f: 1500 * v, q: 0.7, dauer: 0.02, pegel: 0.12 });
        schwing(c, z, t, 138 * v, 0.09, 0.22, 0.3);
        schwing(c, z, t, 322 * v, 0.045, 0.1);
        schwing(c, z, t, 760 * v, 0.022, 0.045);
      },
      // Umschalter (Ton, Tag/Nacht, Version): ein Kippschalter – runter und wieder hoch.
      schalter(c, z, t, v) {
        rausch(c, z, t, { art: 'highpass', f: 4800, q: 0.7, dauer: 0.004, pegel: 0.09 });
        schwing(c, z, t, 1850 * v, 0.016, 0.08);
        schwing(c, z, t, 310 * v, 0.03, 0.06, 0.2);
        const hoch = t + 0.058;
        rausch(c, z, hoch, { art: 'highpass', f: 5600, q: 0.7, dauer: 0.003, pegel: 0.055 });
        schwing(c, z, hoch, 2480 * v, 0.013, 0.055);
      },
      // Der Schachteldeckel: Pappe reibt an Pappe, dann lässt der Unterdruck los.
      deckel(c, z, t, v) {
        rausch(c, z, t, { f: 480 * v, bis: 1500 * v, q: 0.6, anlauf: 0.07, dauer: 0.27, pegel: 0.1 });
        const los = t + 0.21;
        rausch(c, z, los, { f: 700, q: 0.5, dauer: 0.035, pegel: 0.09 });
        schwing(c, z, los, 96 * v, 0.15, 0.24, 0.5);
        schwing(c, z, los, 212 * v, 0.07, 0.09);
      },
    };
    // Abgleich, ausgemessen am lautesten 20-ms-Stück: helle Teile landen bei rund −30 dB, die mit Bauch
    // bei rund −23 dB (tiefe Anteile wirken leiser, als sie messen). Spitzen bleiben unter −11 dBFS.
    const PEGEL = { tick: 0.62, tock: 0.6, stein: 0.85, karte: 0.85, stapel: 0.6, schalter: 1.15, deckel: 0.55, taste: 0.55 };
    return {
      ARTEN,
      PEGEL,
      get an() { return an; },
      schalte() {
        an = !an;
        try { localStorage.setItem('impuls-ton', an ? 'an' : 'aus'); } catch (e) { /* egal */ }
        return an;
      },
      spiele(art, stimmung = 1) {
        if (!an) return;
        const K = window.AudioContext || window.webkitAudioContext;
        if (!K) return;
        if (!ctx) {
          ctx = new K({ latencyHint: 'interactive' });
          aus = ctx.createGain();
          aus.gain.value = 1;
          aus.connect(ctx.destination);
          // Ein Hauch Tischplatte: zwei sehr frühe, dumpfe Rückwürfe. Kein Hall – nur, dass der Klang
          // nicht im luftleeren Raum steht.
          [[0.013, 0.13], [0.029, 0.07]].forEach(([spaeter, laut]) => {
            const d = ctx.createDelay(0.05);
            const f = ctx.createBiquadFilter();
            const g = ctx.createGain();
            d.delayTime.value = spaeter;
            f.type = 'lowpass'; f.frequency.value = 2600;
            g.gain.value = laut;
            aus.connect(d).connect(f).connect(g).connect(ctx.destination);
          });
        }
        if (ctx.state === 'suspended') ctx.resume();
        if (!kanal[art]) { kanal[art] = ctx.createGain(); kanal[art].connect(aus); }
        kanal[art].gain.value = PEGEL[art] * (0.93 + Math.random() * 0.14);
        ARTEN[art](ctx, kanal[art], ctx.currentTime + 0.003, stimmung * (0.96 + Math.random() * 0.08));
      },
    };
  })();
  window.IMPULS_TON = ton;

  const tonart = (el) => (el.dataset.ton ? el.dataset.ton
    : el.matches('.deckel') ? 'deckel'
    : el.matches('.karte, .haufen, .lasche') ? 'karte'
    : el.matches('.stapel') ? 'stapel'
    : el.matches('.ausgabe, .tonknopf, [role="switch"]') ? 'schalter'
    : el.matches('.knopf--haupt, .knopf--tinte, .knopf--gross') ? 'tock'
    : el.matches('.wahl, .zahl, .set, .knopf--rund') ? 'stein' : 'tick');

  /* ---------- Rückmeldung ----------
     Es gibt bewusst keine Klick-Animation: Das Teil drückt sich ein (CSS), dazu der Ton. Mehr nicht. */
  const TEILE = 'button, [role="button"], [role="switch"], .karte, .lasche, .deckel';
  // Maus: sofort beim Drücken. Finger und Tastatur: erst beim Klick, damit Wischen nicht tickt.
  let gedrueckt = null;
  document.addEventListener('pointerdown', (ev) => {
    if (ev.pointerType === 'touch' || ev.button !== 0) return;
    const el = ev.target.closest(TEILE);
    if (!el) return;
    gedrueckt = el;
    ton.spiele(tonart(el));
  });
  document.addEventListener('click', (ev) => {
    const el = ev.target.closest(TEILE);
    if (!el) return;
    if (el === gedrueckt) { gedrueckt = null; return; }
    gedrueckt = null;
    ton.spiele(tonart(el));
  }, true);
})();
