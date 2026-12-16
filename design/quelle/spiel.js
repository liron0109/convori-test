/* ==========================================================================
   IMPULS · Mockup-Logik
   Vier Szenen, ein Auftakt. Kein Framework, kein Netz – nur das, was man
   braucht, damit sich die Teile wie Teile anfühlen.
   ========================================================================== */
(() => {
  'use strict';

  const D = window.IMPULS_DATEN;
  const Z = window.IMPULS_ZEICHEN;
  // Karten, Steine, Wortmarke: die Bausteine kommen aus dem Designsystem (teile.js).
  const { MODUS, stein, markeInnen, karte, verdeckt, lasche } = window.IMPULS_TEILE;
  const wurzel = document.documentElement;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const warte = (ms) => new Promise((r) => setTimeout(r, ms));
  const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let faecherZu = null;
  document.addEventListener('pointerdown', (ev) => { if (faecherZu && !ev.target.closest('.faecher')) faecherZu(); });
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const zwei = (n) => String(n).padStart(2, '0');

  /* ---------- Stammdaten ---------- */
  D.modi.forEach((m) => Object.assign(m, MODUS[m.id]));
  const modus = (id) => D.modi.find((m) => m.id === id);

  const FARBEN = ['zinnober', 'sonne', 'rosa', 'kobalt', 'violett', 'gruen', 'himmel', 'limette', 'orange', 'petrol'];
  const SPIELER = [
    { id: 'mara', name: 'Mara', c: 'sonne', du: true },
    { id: 'jonas', name: 'Jonas', c: 'kobalt', host: true },
    { id: 'elif', name: 'Elif', c: 'rosa' },
    { id: 'ben', name: 'Ben', c: 'gruen' },
    { id: 'karo', name: 'Karo', c: 'violett' },
    { id: 'tim', name: 'Tim', c: 'himmel' },
  ];
  const spieler = (id) => SPIELER.find((s) => s.id === id);
  const aufzaehlung = (namen) => (namen.length < 2 ? namen.join('') : `${namen.slice(0, -1).join(', ')} und ${namen[namen.length - 1]}`);

  /* ---------- Uhrwerk: alles Zeitgesteuerte einer Szene ---------- */
  let lauf = 0;
  const uhrwerk = {
    ids: [], bilder: [],
    spaeter(fn, ms) { const id = setTimeout(fn, ms); this.ids.push(id); return id; },
    bild(fn) { const o = { an: true }; const tick = (t) => { if (!o.an) return; fn(t); requestAnimationFrame(tick); }; requestAnimationFrame(tick); this.bilder.push(o); return o; },
    stopp() { this.ids.forEach(clearTimeout); this.ids = []; this.bilder.forEach((o) => { o.an = false; }); this.bilder = []; },
  };

  /* ---------- Wortmarke ---------- */
  function pulsiere(m) {
    if (!m || ruhig) return;
    m.classList.remove('puls'); void m.offsetWidth; m.classList.add('puls');
    clearTimeout(m._t); m._t = setTimeout(() => m.classList.remove('puls'), 1800);
  }

  /* ---------- Karten ---------- */
  function schalteLasche(l) {
    const offen = l.getAttribute('aria-expanded') !== 'true';
    l.setAttribute('aria-expanded', offen);
    const platz = l.closest('.kartenplatz');
    if (platz) platz.style.marginBottom = offen ? `${l.offsetHeight - 16}px` : '';
  }

  /* ---------- Bewegung ---------- */
  function flip(els, aendern, opt = {}) {
    const vorher = new Map(els.map((e) => [e, e.getBoundingClientRect()]));
    aendern();
    if (ruhig) return;
    els.forEach((e, i) => {
      const a = vorher.get(e);
      const b = e.getBoundingClientRect();
      const dx = a.left - b.left;
      const dy = a.top - b.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      e.animate(
        [{ translate: `${dx}px ${dy}px`, scale: 1 }, { scale: opt.heben || 1.03, offset: .4 }, { translate: '0px 0px', scale: 1 }],
        { duration: opt.dauer || 700, easing: 'cubic-bezier(.3,1.25,.5,1)', delay: (opt.stufe || 0) * i, fill: 'backwards' }
      );
    });
  }
  function fliege(inhalt, von, zu, opt = {}) {
    if (ruhig || !von || !zu) return Promise.resolve();
    const f = document.createElement('div');
    f.className = 'flieger'; f.innerHTML = inhalt; document.body.append(f);
    const a = von.getBoundingClientRect();
    const b = zu.getBoundingClientRect();
    const w = f.offsetWidth / 2;
    const h = f.offsetHeight / 2;
    const x0 = a.left + a.width / 2 - w, y0 = a.top + a.height / 2 - h;
    const x1 = b.left + b.width / 2 - w, y1 = b.top + b.height / 2 - h;
    return f.animate(
      [
        { transform: `translate(${x0}px,${y0}px) scale(1) rotate(0deg)` },
        { transform: `translate(${(x0 + x1) / 2}px,${Math.min(y0, y1) - 90}px) scale(1.35) rotate(-14deg)`, offset: .45 },
        { transform: `translate(${x1}px,${y1}px) scale(1) rotate(0deg)` },
      ],
      { duration: opt.dauer || 760, easing: 'cubic-bezier(.45,0,.3,1)', delay: opt.delay || 0, fill: 'both' }
    ).finished.then(() => f.remove());
  }
  function zaehle(el, von, bis, dauer = 600) {
    if (von === bis) { el.textContent = bis; return; }
    const start = performance.now();
    const schritt = (t) => {
      const f = Math.min(1, (t - start) / dauer);
      el.textContent = Math.round(von + (bis - von) * f);
      if (f < 1) requestAnimationFrame(schritt);
    };
    requestAnimationFrame(schritt);
  }
  let hinweisT;
  function hinweis(text) {
    $$('.hinweis').forEach((h) => h.remove());
    const h = document.createElement('div');
    h.className = 'hinweis'; h.textContent = text; document.body.append(h);
    clearTimeout(hinweisT); hinweisT = setTimeout(() => h.remove(), 2600);
  }

  /* ---------- Punktestand ---------- */
  class Wertung {
    constructor(el, staende, unter) {
      this.el = el;
      this.staende = staende.map((s) => ({ ...s }));
      this.unter = unter;
      this.sortiere();
      this.male();
    }
    sortiere() {
      const alt = this.staende.map((s) => s.id);
      this.staende.sort((a, b) => b.punkte - a.punkte || alt.indexOf(a.id) - alt.indexOf(b.id));
    }
    massstab() {
      const max = Math.max(...this.staende.map((s) => s.punkte), 1);
      const skala = Math.max(10, Math.ceil((max + 1) / 5) * 5);
      return { skala, tick: 100 / (skala <= 10 ? skala : skala / 5) };
    }
    male() {
      const { skala, tick } = this.massstab();
      this.el.innerHTML = `
        <div class="wertung__kopf"><h2>Punktestand</h2><span class="etikett">${esc(this.unter)}</span></div>
        <ol class="rang">${this.staende.map((s, i) => {
          const p = spieler(s.id);
          return `<li class="rang__zeile${p.du ? ' ist-du' : ''}" data-id="${s.id}" data-platz="${i + 1}" data-c="${p.c}" style="--p:${Math.max(0, s.punkte) / skala * 100}%;--tick:${tick}%">
            <span class="rang__platz">${i + 1}</span>
            <div class="rang__name">${esc(p.name)}${p.du ? '<em>Du</em>' : ''}</div>
            <div class="rang__rechts"><span class="rang__punkte">${s.punkte}</span><span class="rang__delta"></span><span class="rang__pfeil"></span></div>
            <div class="rang__bahn"><i class="rang__fuell"></i>${stein(p, '', i === 0 ? `<b class="krone">${Z.krone}</b>` : '')}</div>
          </li>`;
        }).join('')}</ol>`;
    }
    zeile(id) { return $(`.rang__zeile[data-id="${id}"]`, this.el); }
    async aktualisiere(deltas) {
      const meinLauf = lauf;
      const altePlaetze = Object.fromEntries(this.staende.map((s, i) => [s.id, i]));
      // 1) Rundenpunkte erscheinen
      this.staende.forEach((s) => {
        const d = deltas[s.id] || 0;
        s.alt = s.punkte; s.punkte += d;
        const feld = $('.rang__delta', this.zeile(s.id));
        feld.innerHTML = d ? `<span class="chip${d < 0 ? ' chip--minus' : ''}" style="animation:plopp .4s var(--feder) both">${d > 0 ? '+' : '−'}${Math.abs(d)}</span>` : '';
        $('.rang__pfeil', this.zeile(s.id)).innerHTML = '';
      });
      await warte(420); if (meinLauf !== lauf) return;
      // 2) Zahlen laufen hoch, Steine fahren
      const { skala, tick } = this.massstab();
      this.staende.forEach((s) => {
        const z = this.zeile(s.id);
        z.style.setProperty('--p', `${Math.max(0, s.punkte) / skala * 100}%`);
        z.style.setProperty('--tick', `${tick}%`);
        if (s.alt !== s.punkte) { z.classList.add('hebt'); zaehle($('.rang__punkte', z), s.alt, s.punkte, 520); }
      });
      await warte(760); if (meinLauf !== lauf) return;
      // 3) Plätze tauschen
      this.sortiere();
      const liste = $('.rang', this.el);
      const zeilen = this.staende.map((s) => this.zeile(s.id));
      flip(zeilen, () => {
        this.staende.forEach((s, i) => {
          const z = this.zeile(s.id);
          liste.append(z);
          z.dataset.platz = i + 1;
          $('.rang__platz', z).textContent = i + 1;
          const d = altePlaetze[s.id] - i;
          $('.rang__pfeil', z).className = `rang__pfeil${d > 0 ? ' hoch' : d < 0 ? ' runter' : ''}`;
          $('.rang__pfeil', z).innerHTML = d > 0 ? Z.hoch : d < 0 ? Z.runter : '';
          const krone = $('.krone', z);
          if (i === 0 && !krone) $('.stein', z).insertAdjacentHTML('beforeend', `<b class="krone">${Z.krone}</b>`);
          if (i !== 0 && krone) krone.remove();
        });
      }, { dauer: 820, heben: 1.035 });
      await warte(850);
      $$('.rang__zeile', this.el).forEach((z) => z.classList.remove('hebt'));
    }
  }

  /* ---------- Anleitung ---------- */
  const REGELN = {
    entweder_oder: {
      ziel: 'Wähle A oder B – und schätze geheim, wie viele am Tisch dieselbe Wahl treffen wie du.',
      ablauf: ['Tippe auf eine Hälfte der Karte.', 'Schätze: Wie viele wählen insgesamt deine Option, dich eingeschlossen?', 'Einloggen. Aufgedeckt wird, sobald alle drin sind oder die Zeit um ist.'],
      punkte: [['+3', 'Exakt geschätzt'], ['+1', 'Um 1 daneben (ab 5 Spielern)'], ['−1', 'Zeit um und nichts gewählt', 1]],
      kasten: ['Bei Patt', 'Steht es 50:50, kommt der Diskussions-Twist auf den Tisch. Danach zweite Abstimmung mit halber Zeit.'],
    },
    doppelgaenger: {
      ziel: 'Die Zielperson antwortet ehrlich. Alle anderen schreiben eine Fälschung, die nach ihr klingt.',
      ablauf: ['Zielperson schreibt die echte Antwort, alle anderen eine glaubwürdige Fälschung.', 'Alle Zettel liegen anonym aus. Tippe auf den, den du für echt hältst.', 'Aufdecken: Wer ist auf wen reingefallen?'],
      punkte: [['+1', 'Echte Antwort erkannt'], ['+2', 'Pro Mitspieler, der auf deine Fälschung reinfällt (max. +6)'], ['+1', 'Zielperson: pro Mitspieler, der die echte erkennt (max. +6)']],
      kasten: ['Zeit um?', 'In diesem Modus gibt es keine Minuspunkte.'],
    },
  };
  function anleitung(m, offen) {
    const r = REGELN[m.id];
    return `<aside class="anleitung" data-farbe="${m.farbe}" data-offen="${offen ? 'true' : 'false'}" aria-label="Spielregel">
      <div class="anleitung__ruecken">
        <span class="anleitung__farbe">${Z[m.z]}</span>
        <button type="button" class="knopf knopf--rund knopf--klein" data-anleitung="auf" aria-label="Anleitung aufklappen" title="Anleitung aufklappen">${Z.rechts}</button>
        <span class="etikett hochkant">Spielregel</span>
        <button type="button" class="knopf knopf--rund knopf--klein" data-anleitung="zeit" aria-label="Einstellungen" title="Timer einstellen">${Z.rad}</button>
      </div>
      <div class="anleitung__blatt">
        <header class="anleitung__kopf">
          <span class="anleitung__farbe">${Z[m.z]}</span>
          <div><p class="etikett">Spielregel</p><h2>${esc(m.label)}</h2></div>
          <button type="button" class="knopf knopf--rund knopf--klein anleitung__zu" data-anleitung="zu" aria-label="Anleitung zuklappen">${Z.links}</button>
        </header>
        <section class="regel"><h3 class="etikett">Ziel</h3><p>${r.ziel}</p></section>
        <section class="regel"><h3 class="etikett">Ablauf</h3><ol>${r.ablauf.map((a) => `<li>${a}</li>`).join('')}</ol></section>
        <section class="regel"><h3 class="etikett">Punkte</h3><ul class="regel__punkte">${r.punkte.map(([p, t, minus]) => `<li><span class="chip${minus ? ' chip--minus' : ''}">${p}</span>${t}</li>`).join('')}</ul></section>
        <section class="regel regel--kasten"><h3 class="etikett">${r.kasten[0]}</h3><p>${r.kasten[1]}</p></section>
        <div class="anleitung__fuss">
          <button type="button" class="knopf knopf--klein" data-anleitung="zeit" style="justify-self:start">${Z.rad}Timer: <span data-zeit>30</span> s</button>
          <div class="zeitwahl" role="radiogroup" aria-label="Timer-Dauer">${D.timer.map((t) => `<button type="button" class="wahl" role="radio" aria-checked="${t === 30}" data-zeitwert="${t}">${t} s</button>`).join('')}</div>
          <small>Gilt ab der nächsten Runde.</small>
        </div>
      </div>
    </aside>`;
  }
  let anleitungOffen = false;
  try { anleitungOffen = localStorage.getItem('impuls-mockup-anleitung') === 'auf'; } catch (e) { /* egal */ }
  function bedieneAnleitung(ev) {
    const k = ev.target.closest('[data-anleitung], [data-zeitwert], [data-seite-wahl]');
    if (!k) return false;
    const spiel = k.closest('.spiel');
    const a = $('.anleitung', spiel);
    if (k.dataset.seiteWahl) {
      spiel.dataset.seite = k.dataset.seiteWahl;
      $$('[data-seite-wahl]', spiel).forEach((b) => b.setAttribute('aria-pressed', b === k));
      return true;
    }
    if (k.dataset.zeitwert) {
      $$('[data-zeitwert]', a).forEach((b) => b.setAttribute('aria-checked', b === k));
      $('[data-zeit]', a).textContent = k.dataset.zeitwert;
      hinweis(`Timer: ${k.dataset.zeitwert} s – gilt ab der nächsten Runde.`);
      return true;
    }
    const was = k.dataset.anleitung;
    if (was === 'auf' || was === 'zu' || (was === 'zeit' && a.dataset.offen !== 'true')) {
      anleitungOffen = was !== 'zu';
      a.dataset.offen = anleitungOffen;
      try { localStorage.setItem('impuls-mockup-anleitung', anleitungOffen ? 'auf' : 'zu'); } catch (e) { /* egal */ }
    }
    if (was === 'zeit') $('.zeitwahl', a).classList.toggle('ist-da', true);
    return true;
  }
  function rundenleiste(karten, titel, unter) {
    return `<div class="rundenleiste">
      <div class="rundenleiste__karten" aria-hidden="true">${karten.map((k) => {
        if (k.art === 'kommt') return '<span class="rundenleiste__k kommt"></span>';
        if (k.art === 'finale') return `<span class="rundenleiste__k finale" title="Finale">${Z.pokal}</span>`;
        const m = modus(k.modus);
        return `<span class="rundenleiste__k ${k.art}" data-farbe="${m.farbe}" title="${esc(m.label)}">${Z[m.z]}</span>`;
      }).join('')}</div>
      <div class="rundenleiste__text"><strong>${titel}</strong><span class="etikett">${unter}</span></div>
    </div>`;
  }
  const spielRahmen = (m, mitte) => `
    <div class="spiel" data-seite="punkte">
      ${anleitung(m, anleitungOffen)}
      <div class="seitenreiter">
        <button type="button" class="wahl" data-seite-wahl="punkte" aria-pressed="true">Ranking</button>
        <button type="button" class="wahl" data-seite-wahl="regeln" aria-pressed="false">Regeln</button>
      </div>
      <div class="mitte">${mitte}</div>
      <aside class="wertung" aria-label="Punktestand"></aside>
    </div>`;

  /* ======================================================================
     Szene 1 · Spielen
     ====================================================================== */
  const szenen = {};

  szenen.start = {
    z: { modus: 'entweder_oder', pos: 0, stimmung: '', runden: 5 },
    liste() {
      const alle = modus(this.z.modus).karten;
      const gefiltert = this.z.stimmung ? alle.filter((k) => k.stimmung === this.z.stimmung) : alle;
      return gefiltert.length ? gefiltert : alle;
    },
    betritt(el) {
      const z = this.z;
      const hand = [['doppelgaenger', 0], ['nischen_top_3', 0], ['entweder_oder', 0], ['overrated_underrated', 0], ['advocatus_diaboli', 0]];
      el.innerHTML = `
        <div class="held">
          <div class="held__text">
            <p class="etikett held__etikett" data-lande><i></i>Spielen · ${D.modi.length} Modi · ${D.gesamt} Karten</p>
            <h1 class="held__zeile" data-lande><span>Karten auf</span><span>den Tisch<i class="held__punkt"></i></span></h1>
            <p class="held__unter" data-lande>Jeder tippt geheim am eigenen Handy. Aufgedeckt wird gemeinsam – <b>und dann wird diskutiert.</b></p>
            <div class="held__taten" data-lande>
              <button type="button" class="knopf knopf--haupt knopf--gross" data-geh="lobby">Lobby erstellen</button>
              <form class="beitritt" id="beitritt" autocomplete="off">
                <div class="beitritt__feld">
                  ${[0, 1, 2, 3, 4, 5].map((i) => `<span class="plaettchen${i ? '' : ' ist-dran'}" style="--i:${i}"></span>`).join('')}
                  <input type="text" inputmode="latin" maxlength="6" aria-label="Lobby-Code eingeben" spellcheck="false" autocapitalize="characters">
                </div>
                <button type="submit" class="knopf knopf--tinte">Beitreten</button>
              </form>
            </div>
          </div>
          <div class="faecher" aria-hidden="true">
            ${hand.map(([id, i], n) => { const m = modus(id); return `<div class="faecher__k" style="--n:${n - 2}">${karte(m, m.karten[i])}</div>`; }).join('')}
            ${stein(SPIELER[1], 'faecher__stein')}${stein(SPIELER[2], 'faecher__stein')}${stein(SPIELER[3], 'faecher__stein')}
            <span class="chip chip--gross">+3</span>
          </div>
        </div>

        <div class="probe">
          <header class="probe__kopf" data-lande>
            <h2 class="abschnitt-titel">Erst mal reinschauen</h2>
            <p>Ohne Lobby, ohne Punkte. Such dir eine Farbe aus und blätter durch.</p>
          </header>
          <div class="einsatz" role="group" aria-label="Spielmodus wählen">
            ${D.modi.map((m) => `<button type="button" class="stapel" data-lande data-farbe="${m.farbe}" data-modus="${m.id}" aria-pressed="${m.id === z.modus}">
              <span class="stapel__zahl">${m.anzahl}</span>${Z[m.z]}<span class="stapel__name">${esc(m.kurz)}</span></button>`).join('')}
          </div>
          <div class="modus-kurz" id="modus-kurz"></div>
          <div class="auslage">
            <button type="button" class="haufen" id="haufen" aria-label="Nächste Karte ziehen">
              <div class="haufen__karten">${verdeckt().repeat(3)}</div>
              <small class="etikett">Stapel · <span id="rest"></span> Karten</small>
            </button>
            <div class="auslage__mitte">
              <div class="feldmarke"><span class="etikett">Auslage</span></div>
              <div class="kartenplatz" id="platz"></div>
            </div>
            <div class="auslage__taten">
              <button type="button" class="knopf knopf--haupt" id="naechste">Nächste Karte ${Z.weiter}</button>
              <button type="button" class="knopf knopf--klein knopf--leise" id="mischen">${Z.mischen}Neu mischen</button>
              <p class="etikett zaehler"><span id="zaehler-text"></span><span class="zaehler__punkte" id="zaehler-punkte"></span></p>
            </div>
          </div>
          <div class="filter">
            <div class="filter__gruppe" data-gruppe="quelle"><span class="etikett">Karten</span>
              ${D.quellen.map((q, i) => `<button type="button" class="wahl" aria-pressed="${i === 0}">${esc(q)}</button>`).join('')}</div>
            <div class="filter__gruppe" data-gruppe="stimmung"><span class="etikett">Stimmung</span>
              ${['Alle Stimmungen', ...D.stimmungen].map((s, i) => `<button type="button" class="wahl" data-stimmung="${i ? esc(s) : ''}" aria-pressed="${(i ? s : '') === z.stimmung}">${esc(s)}</button>`).join('')}</div>
            <div class="filter__gruppe"><span class="etikett">Länge</span>
              <span class="zaehlwerk"><button type="button" data-runden="-1" aria-label="Weniger Runden">−</button><output id="runden"></output><button type="button" data-runden="1" aria-label="Mehr Runden">+</button></span></div>
            <button type="button" class="knopf knopf--klein" data-bald="Eigene Karten schreibst du in der echten App.">${Z.plus}Eigene Karte</button>
          </div>
        </div>`;
      this.maleKurz();
      this.zeigeKarte(false);
      this.richteFaecher(el);
      this.el = el;
    },
    /* Der Fächer öffnet sich am Zeiger. Welche Karte gemeint ist, bestimmt der Winkel des Zeigers
       zum Drehpunkt in der Ruhelage – nicht, welche Karte gerade unter ihm liegt. So kann nichts flackern. */
    richteFaecher(el) {
      const f = $('.faecher', el);
      const ks = $$('.faecher__k', f);
      const n = ks.length;
      const SCHRITT = 8.5;
      const aussen = (SCHRITT * (n - 1)) / 2;
      let aktiv = -1;
      const setze = (a) => {
        if (a === aktiv) return;
        aktiv = a;
        const luft = window.innerWidth < 900 ? 7 : 9.5;
        const mitte = a >= 0 && a < n - 1 ? luft / 2 : 0;
        ks.forEach((k, i) => {
          k.classList.toggle('ist-oben', i === a);
          k.style.setProperty('--schub', `${a < 0 ? 0 : (i > a ? luft : 0) - mitte}deg`);
        });
      };
      const treffer = (ev) => {
        const r = f.getBoundingClientRect();
        const k = ks[0];
        const w = k.offsetWidth;
        const h = k.offsetHeight;
        const dx = ev.clientX - (r.left + k.offsetLeft + w / 2);
        const dy = r.top + k.offsetTop + h * 2.15 - ev.clientY;
        const radius = Math.hypot(dx, dy);
        const an = aktiv >= 0;
        if (radius < h * (an ? 1.12 : 1.15) || radius > h * (an ? 2.34 : 2.16)) return -1;
        const winkel = (Math.atan2(dx, dy) * 180) / Math.PI;
        const halb = (Math.atan2(w / 2, radius) * 180) / Math.PI;
        const rand = aussen + halb + (an ? 6 : 0);
        if (Math.abs(winkel) > rand) return -1;
        if (an) {
          const von = aktiv * SCHRITT - aussen - halb - 1.5;
          const bis = aktiv === n - 1 ? rand : von + SCHRITT + 3;
          if (winkel >= von && winkel <= bis) return aktiv;
        }
        return Math.max(0, Math.min(n - 1, Math.floor((winkel + aussen + halb) / SCHRITT)));
      };
      f.addEventListener('pointermove', (ev) => { if (ev.pointerType !== 'touch') setze(treffer(ev)); });
      f.addEventListener('pointerleave', (ev) => { if (ev.pointerType !== 'touch') setze(-1); });
      f.addEventListener('pointerdown', (ev) => {
        if (ev.pointerType !== 'touch') return;
        const t = treffer(ev);
        setze(t === aktiv ? -1 : t);
      });
      faecherZu = () => setze(-1);
    },
    maleKurz() {
      const m = modus(this.z.modus);
      const k = $('#modus-kurz');
      k.dataset.farbe = m.farbe;
      k.innerHTML = `<span class="modus-kurz__farbe">${Z[m.z]}</span>
        <div><h3>${esc(m.label)}</h3><p>${esc(m.hinweis)}</p></div>
        <button type="button" class="knopf knopf--rund knopf--klein" id="regel-i" aria-label="Regeln zeigen" title="Regeln">${Z.info}</button>
        <div class="modus-kurz__regeln" id="regel-text">Die ausführlichen Regeln liegen im Spiel links als Anleitung bereit – hier bleibt die Karte frei. Auf der Karte steht nur noch, was auf eine Karte gehört: der Inhalt.</div>`;
      $('#rest').textContent = m.anzahl;
    },
    maleZaehler() {
      const z = this.z;
      const n = z.runden;
      $('#zaehler-text').textContent = `Karte ${(z.pos % n) + 1} von ${n}`;
      $('#zaehler-punkte').innerHTML = Array.from({ length: n }, (_, i) => `<i class="${i === z.pos % n ? 'an' : i < z.pos % n ? 'war' : ''}"></i>`).join('');
      $('#runden').textContent = `${n} Runden`;
    },
    zeigeKarte(flug = true) {
      const z = this.z;
      const m = modus(z.modus);
      const liste = this.liste();
      const k = liste[z.pos % liste.length];
      const platz = $('#platz');
      const alt = $('.karte', platz);
      $$('.lasche', platz).forEach((l) => l.remove());
      platz.style.marginBottom = '';
      if (alt) { alt.classList.remove('fliegt-rein'); alt.classList.add('fliegt-raus'); setTimeout(() => alt.remove(), 500); }
      platz.insertAdjacentHTML('afterbegin', karte(m, k, { klasse: flug && !ruhig ? 'ist-verdeckt' : '' }));
      const neu = $('.karte', platz);
      if (flug && !ruhig) {
        const h = $('#haufen .karte:last-child');
        if (h && h.getClientRects().length) {
          const a = h.getBoundingClientRect();
          const b = neu.getBoundingClientRect();
          neu.style.setProperty('--von-x', `${a.left + a.width / 2 - (b.left + b.width / 2)}px`);
          neu.style.setProperty('--von-y', `${a.top + a.height / 2 - (b.top + b.height / 2)}px`);
        }
        neu.classList.add('fliegt-rein');
        requestAnimationFrame(() => requestAnimationFrame(() => neu.classList.remove('ist-verdeckt')));
      }
      if (k.twist) platz.insertAdjacentHTML('beforeend', lasche(k.twist));
      this.maleZaehler();
    },
    klick(ev) {
      const z = this.z;
      const t = ev.target;
      const st = t.closest('.stapel');
      if (st) {
        if (st.dataset.modus === z.modus) { z.pos += 1; } else { z.modus = st.dataset.modus; z.pos = 0; }
        $$('.stapel', this.el).forEach((s) => s.setAttribute('aria-pressed', s === st));
        this.maleKurz(); this.zeigeKarte(true); return;
      }
      if (t.closest('#naechste') || t.closest('#haufen')) { z.pos += 1; this.zeigeKarte(true); return; }
      if (t.closest('#mischen')) {
        const h = $('.haufen__karten', this.el);
        h.animate([{ rotate: '0deg' }, { rotate: '-7deg', translate: '-8px -6px' }, { rotate: '6deg', translate: '8px -6px' }, { rotate: '0deg' }], { duration: 420, easing: 'ease-in-out' });
        z.pos = Math.floor(Math.random() * 50) + 1; this.zeigeKarte(true); return;
      }
      if (t.closest('#regel-i')) { $('#regel-text').classList.toggle('ist-da'); return; }
      const stimmung = t.closest('[data-stimmung]');
      if (stimmung) {
        z.stimmung = stimmung.dataset.stimmung; z.pos = 0;
        $$('[data-stimmung]', this.el).forEach((b) => b.setAttribute('aria-pressed', b === stimmung));
        this.zeigeKarte(true); return;
      }
      const quelle = t.closest('[data-gruppe="quelle"] .wahl');
      if (quelle) { $$('[data-gruppe="quelle"] .wahl', this.el).forEach((b) => b.setAttribute('aria-pressed', b === quelle)); return; }
      const runden = t.closest('[data-runden]');
      if (runden) { z.runden = Math.max(3, Math.min(10, z.runden + Number(runden.dataset.runden))); this.maleZaehler(); }
    },
    eingabe(ev) {
      const feld = ev.target.closest('.beitritt__feld input');
      if (!feld) return;
      feld.value = feld.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
      // Jedes Zeichen ein leiser Mini-Ton, von Plättchen zu Plättchen eine Spur höher; Löschen klingt tiefer.
      const vorher = Number(feld.dataset.laenge || 0);
      const jetzt = feld.value.length;
      if (jetzt > vorher) ton.spiele('taste', 1 + (jetzt - 1) * 0.06);
      else if (jetzt < vorher) ton.spiele('taste', 0.78);
      feld.dataset.laenge = jetzt;
      $$('.beitritt__feld .plaettchen', this.el).forEach((p, i) => {
        const c = feld.value[i] || '';
        if (p.textContent !== c) { p.textContent = c; p.classList.toggle('ist-voll', !!c); }
        p.classList.toggle('ist-dran', i === feld.value.length);
      });
    },
    abschicken(ev) {
      if (!ev.target.closest('#beitritt')) return;
      ev.preventDefault();
      const feld = $('.beitritt__feld input', this.el);
      if (feld.value.length === 6) { geh('lobby'); return; }
      const b = $('#beitritt');
      b.classList.remove('wackelt'); void b.offsetWidth; b.classList.add('wackelt');
      feld.focus(); this.eingabe({ target: feld });
      hinweis('Ein Lobby-Code hat sechs Zeichen.');
    },
  };

  /* ======================================================================
     Szene 2 · Lobby
     ====================================================================== */
  function qrSvg() {
    const n = D.qr.n;
    const z = D.qr.zeilen;
    const imAuge = (r, c) => (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);
    let p = '';
    for (let r = 0; r < n; r += 1) for (let c = 0; c < n; c += 1) {
      if (z[r][c] === '1' && !imAuge(r, c)) p += `<rect x="${c + .07}" y="${r + .07}" width=".86" height=".86" rx=".3"/>`;
    }
    const auge = (x, y) => `<rect x="${x + .5}" y="${y + .5}" width="6" height="6" rx="1.8" fill="none" stroke="#15162b" stroke-width="1"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3" rx="1" fill="#ef4a2e"/>`;
    return `<svg viewBox="-1 -1 ${n + 2} ${n + 2}" fill="#15162b" role="img" aria-label="QR-Code zur Lobby">${p}${auge(0, 0)}${auge(n - 7, 0)}${auge(0, n - 7)}</svg>`;
  }
  const codeHtml = (code) => `<div class="code" aria-label="Lobby-Code ${code}">${[...code].map((c) => `<span class="plaettchen">${c}</span>`).join('')}</div>`;

  szenen.lobby = {
    z: null,
    betritt(el) {
      const quick = D.presets[0];
      this.z = { preset: quick.id, art: 0, drin: new Set(quick.auswahl), am: 3, unterrunden: 2, timer: 45, finale: 'all_in' };
      this.el = el;
      el.innerHTML = `
        <header class="raumkopf" data-lande>
          <div class="raumkopf__name"><span class="etikett">Lobby</span><h1>Freitagsrunde</h1></div>
          ${codeHtml('K7QP3M')}
          <button type="button" class="knopf knopf--klein knopf--leise" data-geh="start">${Z.raus}Verlassen</button>
        </header>
        <div class="raum">
          <aside class="einladung" data-lande>
            <div class="karte" data-farbe="papier" id="einladung" role="button" tabindex="0" aria-label="Einladung umdrehen: Code und Link zeigen">
              <div class="karte__dreh">
                <div class="karte__blatt karte__vorn"><div class="einladung__vorn"><h3>Komm an<br>den Tisch</h3><div class="qr">${qrSvg()}</div><p>Scannen und mitspielen.</p></div></div>
                <div class="karte__blatt karte__rueck einladung__seite"><div class="einladung__hinten"><h3>Oder so</h3>${codeHtml('K7QP3M')}
                  <div class="einladung__link">…/?lobby=K7QP3M</div>
                  <span class="knopf knopf--klein knopf--tinte">Link kopieren</span></div></div>
              </div>
            </div>
            <small class="etikett">Antippen zum Umdrehen</small>
          </aside>

          <div class="aufbau">
            <section class="aufbau__block" data-lande>
              <header><h2 class="abschnitt-titel">Spielset</h2><p>Wie lang soll der Abend werden?</p></header>
              <div class="sets" role="radiogroup" aria-label="Spielset" id="sets"></div>
            </section>
            <section class="aufbau__block" data-lande>
              <header><h2 class="abschnitt-titel">Im Stapel</h2><p id="stapel-info"></p></header>
              <div class="arten" role="radiogroup" aria-label="Modus-Typ" id="arten" style="margin-bottom:16px"></div>
              <div class="einsatz" id="lobby-modi" role="group" aria-label="Modi an- und abwählen"></div>
            </section>
            <div class="feinheiten" id="feinheiten"></div>
            <div class="startzeile" data-lande>
              <button type="button" class="knopf knopf--haupt knopf--gross" data-geh="runde">Spiel starten ${Z.weiter}</button>
              <p id="start-info"></p>
            </div>
          </div>

          <aside class="tischrunde" data-lande id="tischrunde"></aside>
        </div>`;
      this.maleSets(); this.maleArten(); this.maleModi(); this.maleTisch(); this.maleInfo();
      const meinLauf = lauf;
      [1500, 3300, 5200].forEach((ms, i) => uhrwerk.spaeter(() => {
        if (meinLauf !== lauf) return;
        this.z.am = 4 + i; this.maleTisch(SPIELER[3 + i].id); this.maleInfo();
      }, ms));
    },
    preset() { return D.presets.find((p) => p.id === this.z.preset); },
    maleSets() {
      $('#sets').innerHTML = D.presets.map((p) => {
        const frei = !p.modi;
        const punkte = frei ? `<p>${esc(p.text)}</p>` : `<ul>
          <li>${p.auswahl.length > p.modi ? `${p.modi} zufällige Modi` : p.modi === D.modi.length ? `Alle ${p.modi} Modi` : `${p.modi} Modi`}</li>
          <li>${p.unterrunden} ${p.unterrunden === 1 ? 'Unterrunde' : 'Unterrunden'}</li>
          <li>${p.timer} s Timer</li><li>${esc(D.finale[p.finale])}</li></ul>`;
        return `<button type="button" class="set" role="radio" aria-checked="${p.id === this.z.preset}" data-set="${p.id}">
          <span class="set__zahl">${frei ? '?<i>×</i>?' : `${p.modi}<i>×</i>${p.unterrunden}`}</span>
          <span class="set__name">${esc(p.label)}</span>${punkte}</button>`;
      }).join('');
    },
    maleArten() {
      const arten = [['Gemischte Rotation', ''], ['Einzelner Modus', ''], ['Quick-Modus', '×9 · alle außer Advocatus Diaboli']];
      $('#arten').innerHTML = arten.map(([a, klein], i) =>
        `<button type="button" class="wahl" role="radio" aria-checked="${i === this.z.art}" data-art="${i}">${a}${klein ? ` <small>${klein}</small>` : ''}</button>`).join('');
    },
    maleModi() {
      $('#lobby-modi').innerHTML = D.modi.map((m) => `<button type="button" class="stapel${this.z.drin.has(m.id) ? '' : ' ist-raus'}" data-farbe="${m.farbe}" data-modus="${m.id}" aria-pressed="false" aria-label="${esc(m.label)}: ${this.z.drin.has(m.id) ? 'im Stapel' : 'aussortiert'}">
        <span class="stapel__zahl">${this.z.drin.has(m.id) ? m.anzahl : '–'}</span>${Z[m.z]}<span class="stapel__name">${esc(m.kurz)}</span></button>`).join('');
    },
    maleInfo() {
      const z = this.z;
      const p = this.preset();
      const n = z.drin.size;
      const zieht = p.modi && p.modi < n ? ` · daraus werden ${p.modi} gezogen` : '';
      $('#stapel-info').textContent = `${n} von ${D.modi.length} Modi${zieht}`;
      const finale = p.finale || z.finale;
      $('#start-info').innerHTML = `<b>${z.am} am Tisch</b> · Finale: ${esc(D.finale[finale])}`;
      const f = $('#feinheiten');
      const frei = !p.modi;
      f.classList.toggle('ist-da', frei);
      if (frei && !f.innerHTML) {
        f.innerHTML = `
          <div class="filter__gruppe"><span class="etikett">Unterrunden</span><span class="zaehlwerk"><button type="button" data-unter="-1" aria-label="Weniger">−</button><output id="unter">${z.unterrunden} pro Modus</output><button type="button" data-unter="1" aria-label="Mehr">+</button></span></div>
          <div class="filter__gruppe" data-gruppe="timer"><span class="etikett">Timer</span>${[30, 45, 60, 90].map((t) => `<button type="button" class="wahl" aria-pressed="${t === z.timer}">${t} s</button>`).join('')}</div>
          <div class="filter__gruppe" data-gruppe="finale"><span class="etikett">Finale</span>${Object.entries(D.finale).map(([id, l]) => `<button type="button" class="wahl" data-finale="${id}" aria-pressed="${id === z.finale}">${esc(l)}</button>`).join('')}</div>`;
      }
    },
    maleTisch(neuId) {
      const da = SPIELER.slice(0, this.z.am);
      const vergeben = new Set(da.filter((s) => !s.du).map((s) => s.c));
      $('#tischrunde').innerHTML = `
        <div class="tischrunde__kopf"><h2>Am Tisch</h2><span class="etikett">${da.length} Spieler</span></div>
        <ol class="plaetze">
          ${da.map((s) => `<li class="platz${s.id === neuId ? ' ist-neu' : ''}">${stein(s)}<span class="platz__name">${esc(s.name)}</span>
            ${s.host ? '<span class="etikett platz__rolle host">Host</span>' : s.du ? '<span class="etikett platz__rolle">Du</span>' : ''}</li>`).join('')}
          ${da.length < SPIELER.length ? `<li class="platz ist-frei"><i class="stein stein--leer"><span>+</span></i>Platz frei …</li>` : ''}
        </ol>
        <div class="farbwahl"><span class="etikett">Dein Stein</span>
          <div class="farbwahl__steine" role="radiogroup" aria-label="Farbe deines Spielsteins">
            ${FARBEN.map((f) => `<button type="button" role="radio" aria-checked="${SPIELER[0].c === f}" data-steinfarbe="${f}" ${vergeben.has(f) ? 'disabled' : ''} aria-label="${f}">
              <i class="stein" data-c="${f}"><span>${SPIELER[0].c === f ? 'M' : ''}</span></i></button>`).join('')}
          </div>
        </div>`;
    },
    klick(ev) {
      const z = this.z;
      const t = ev.target;
      if (t.closest('#einladung')) { $('#einladung').classList.toggle('ist-verdeckt'); return; }
      const set = t.closest('[data-set]');
      if (set) {
        z.preset = set.dataset.set;
        const p = this.preset();
        if (p.auswahl) { z.drin = new Set(p.auswahl); z.art = 0; }
        $$('[data-set]', this.el).forEach((s) => s.setAttribute('aria-checked', s === set));
        this.maleArten(); this.maleModi(); this.maleInfo(); return;
      }
      const art = t.closest('[data-art]');
      if (art) {
        z.art = Number(art.dataset.art);
        if (z.art === 2) z.drin = new Set(D.modi.filter((m) => m.id !== 'advocatus_diaboli').map((m) => m.id));
        if (z.art === 1) z.drin = new Set([[...z.drin][0] || 'entweder_oder']);
        this.maleArten(); this.maleModi(); this.maleInfo(); return;
      }
      const st = t.closest('#lobby-modi .stapel');
      if (st) {
        const id = st.dataset.modus;
        if (z.art === 1) z.drin = new Set([id]);
        else if (z.drin.has(id)) { if (z.drin.size > 1) z.drin.delete(id); } else z.drin.add(id);
        this.maleModi(); this.maleInfo(); return;
      }
      const farbe = t.closest('[data-steinfarbe]');
      if (farbe) { SPIELER[0].c = farbe.dataset.steinfarbe; this.maleTisch(); return; }
      const unter = t.closest('[data-unter]');
      if (unter) { z.unterrunden = Math.max(1, Math.min(5, z.unterrunden + Number(unter.dataset.unter))); $('#unter').textContent = `${z.unterrunden} pro Modus`; return; }
      const fin = t.closest('[data-finale]');
      if (fin) { z.finale = fin.dataset.finale; $$('[data-finale]', this.el).forEach((b) => b.setAttribute('aria-pressed', b === fin)); this.maleInfo(); return; }
      const timer = t.closest('[data-gruppe="timer"] .wahl');
      if (timer) $$('[data-gruppe="timer"] .wahl', this.el).forEach((b) => b.setAttribute('aria-pressed', b === timer));
    },
    taste(ev) {
      if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.id === 'einladung') { ev.preventDefault(); ev.target.classList.toggle('ist-verdeckt'); }
    },
  };

  /* ======================================================================
     Szene 3 · Runde (Entweder-oder), spielbar bis zur Auflösung
     ====================================================================== */
  szenen.runde = {
    z: null,
    betritt(el) {
      const m = modus('entweder_oder');
      const k = m.karten.find((x) => x.nr === 3) || m.karten[0];
      this.m = m; this.k = k; this.el = el;
      this.z = {
        phase: 'wahl', wahl: null, tipp: null, dauer: 30, start: performance.now(),
        bots: { jonas: ['b', 4, 3.4], karo: ['b', 5, 6.2], ben: ['a', 2, 9.5], tim: ['b', 4, 13.5], elif: ['b', 3, 18] },
        drin: new Set(),
      };
      const leiste = [{ art: 'war', modus: 'nischen_top_3' }, { art: 'jetzt', modus: 'entweder_oder' }, { art: 'kommt' }, { art: 'kommt' }, { art: 'kommt' }, { art: 'finale' }];
      el.innerHTML = spielRahmen(m, `
        <div class="mitte__kopf" data-lande>${rundenleiste(leiste, 'Runde 2 von 5', esc(m.label))}</div>
        <div class="buehne">
          <div class="buehne__karte" data-lande>
            <div class="kartenplatz" id="rundenplatz">
              ${karte(m, k, { klasse: 'ist-wahl', attr: 'id="rundenkarte"' })}
              <svg class="zeitrand" id="zeitrand" aria-hidden="true"><rect class="zr-a" pathLength="1000"/><rect class="zr-b" pathLength="1000"/><circle r="7.5"/></svg>
              <div class="uhr" id="uhr" role="timer" aria-label="Verbleibende Sekunden"><span>30</span><small>SEK</small></div>
            </div>
          </div>
          <div class="buehne__seite">
            <div class="tableau" id="tableau" data-lande aria-live="polite"></div>
            <div class="sitzreihe" data-lande>
              <p class="etikett sitzreihe__stand" id="stand"></p>
              <div class="sitze" id="sitze">${SPIELER.map((s, i) => `
                <div class="sitz${s.du ? ' ist-du' : ''}" data-id="${s.id}" style="--i:${i}">
                  <div class="sitz__slot"><div class="minikarte"><div class="minikarte__rueck"></div><div class="minikarte__vorn"></div></div></div>
                  ${stein(s)}<span class="sitz__name">${esc(s.name)}</span>
                </div>`).join('')}</div>
            </div>
          </div>
        </div>`);
      this.wertung = new Wertung($('.wertung', el), [
        { id: 'jonas', punkte: 4 }, { id: 'elif', punkte: 3 }, { id: 'mara', punkte: 3 }, { id: 'ben', punkte: 2 }, { id: 'karo', punkte: 1 }, { id: 'tim', punkte: 0 },
      ], 'nach Runde 1');
      this.maleTableau(); this.maleStand();
      const meinLauf = lauf;
      Object.entries(this.z.bots).forEach(([id, [, , s]]) => uhrwerk.spaeter(() => { if (meinLauf === lauf) this.loggeEin(id); }, s * 1000 + 700));
      uhrwerk.spaeter(() => { this.richteZeitrand(); uhrwerk.bild((t) => this.tick(t)); }, 60);
      this.z.start = performance.now() + 700;
    },
    richteZeitrand() {
      const svg = $('#zeitrand');
      const k = $('#rundenkarte');
      if (!svg || !k) return;
      const w = k.offsetWidth;
      const h = k.offsetHeight;
      svg.style.height = `${h}px`;
      svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
      const e = w * .027;
      $$('rect', svg).forEach((r) => {
        r.setAttribute('x', e); r.setAttribute('y', e); r.setAttribute('width', w - 2 * e); r.setAttribute('height', h - 2 * e); r.setAttribute('rx', w * .031);
      });
      this.zrW = w;
    },
    tick(t) {
      const z = this.z;
      if (z.phase === 'auf') return;
      const k = $('#rundenkarte');
      if (k && k.offsetWidth !== this.zrW) this.richteZeitrand();
      const rest = Math.max(0, z.dauer - Math.max(0, t - z.start) / 1000);
      const f = 1 - rest / z.dauer;
      const svg = $('#zeitrand');
      if (svg) {
        $$('rect', svg).forEach((r) => { r.style.strokeDasharray = '1000'; r.style.strokeDashoffset = `${-f * 1000}`; });
        const r = $('rect', svg);
        try { const l = r.getTotalLength(); const p = r.getPointAtLength(Math.min(l - .5, f * l)); const c = $('circle', svg); c.setAttribute('cx', p.x); c.setAttribute('cy', p.y); } catch (e) { /* egal */ }
      }
      const uhr = $('#uhr');
      const sek = Math.ceil(rest);
      if (uhr && uhr.firstElementChild.textContent !== String(sek)) { uhr.firstElementChild.textContent = sek; uhr.classList.toggle('eilt', sek <= 5); }
      if (rest <= 0 && z.phase !== 'auf') this.loeseAuf();
    },
    maleStand() {
      $('#stand').innerHTML = `<b>${this.z.drin.size}</b> von ${SPIELER.length} eingeloggt`;
    },
    maleTableau() {
      const z = this.z;
      const tb = $('#tableau');
      if (z.phase === 'wahl' && !z.wahl) {
        tb.removeAttribute('data-wahl');
        tb.innerHTML = `<span class="tableau__fahne etikett">Dein Zug</span>
          <h3>A oder B?</h3><p>Tippe auf eine Hälfte der Karte. Deine Wahl bleibt verdeckt, bis alle eingeloggt sind.</p>
          <div class="tableau__los"><button type="button" class="knopf knopf--tinte" disabled>Einloggen</button><small>−1 bei Timeout</small></div>`;
      } else if (z.phase === 'wahl') {
        tb.dataset.wahl = z.wahl;
        tb.innerHTML = `<span class="tableau__fahne etikett">Dein Zug</span>
          <h3>Wie viele wählen insgesamt <span class="nw"><b>${z.wahl.toUpperCase()}</b>,</span> dich eingeschlossen?</h3>
          <div class="zahlen" role="radiogroup" aria-label="Deine Schätzung">${SPIELER.map((_, i) => `<button type="button" class="zahl" data-tipp="${i + 1}" aria-pressed="${z.tipp === i + 1}">${i + 1}</button>`).join('')}</div>
          <div class="tableau__los"><button type="button" class="knopf knopf--tinte" id="einloggen" ${z.tipp ? '' : 'disabled'}>Einloggen</button><small>−1 bei Timeout</small></div>`;
      } else if (z.phase === 'drin') {
        tb.dataset.wahl = z.wahl;
        const offen = SPIELER.filter((s) => !z.drin.has(s.id)).map((s) => s.name);
        tb.innerHTML = `<span class="tableau__fahne etikett">Eingeloggt</span>
          <p class="tableau__gross">Liegt.</p>
          <p>${offen.length ? `Deine Karte liegt verdeckt. Noch am Grübeln: ${aufzaehlung(offen)}.` : 'Alle eingeloggt. Gleich wird aufgedeckt.'}</p>
          <div class="wartepunkte" aria-hidden="true"><i></i><i></i><i></i><i></i></div>`;
      }
    },
    loggeEin(id) {
      const z = this.z;
      if (z.phase === 'auf' || z.drin.has(id)) return;
      z.drin.add(id);
      const sitz = $(`.sitz[data-id="${id}"]`, this.el);
      if (sitz) sitz.classList.add('ist-drin');
      this.maleStand();
      if (z.phase === 'drin') this.maleTableau();
      if (z.drin.size === SPIELER.length) {
        const meinLauf = lauf;
        uhrwerk.spaeter(() => { if (meinLauf === lauf) this.loeseAuf(); }, 1500);
      }
    },
    klick(ev) {
      const z = this.z;
      const t = ev.target;
      if (bedieneAnleitung(ev)) return;
      const l = t.closest('.lasche');
      if (l) { schalteLasche(l); return; }
      if (z.phase !== 'wahl') return;
      const h = t.closest('#rundenkarte .eo__h');
      if (h) {
        z.wahl = h.dataset.opt;
        $('#rundenkarte').dataset.wahl = z.wahl;
        this.maleTableau();
        // Einspaltig liegt der Zug unter der Karte: einmal hinrollen, damit niemand suchen muss.
        if (window.matchMedia('(max-width: 899px)').matches) $('#tableau').scrollIntoView({ behavior: ruhig ? 'auto' : 'smooth', block: 'center' });
        return;
      }
      const tipp = t.closest('[data-tipp]');
      if (tipp) {
        z.tipp = Number(tipp.dataset.tipp);
        $$('[data-tipp]', this.el).forEach((b) => b.setAttribute('aria-pressed', b === tipp));
        $('#einloggen').disabled = false; return;
      }
      if (t.closest('#einloggen') && z.wahl && z.tipp) {
        z.phase = 'drin';
        $('#rundenkarte').classList.remove('ist-wahl');
        this.loggeEin('mara');
        this.maleTableau();
        // Die anderen haben es jetzt auch eilig – ist ja ein Mockup.
        const meinLauf = lauf;
        SPIELER.filter((s) => !z.drin.has(s.id)).forEach((s, i) => uhrwerk.spaeter(() => { if (meinLauf === lauf) this.loggeEin(s.id); }, 700 + i * 650));
      }
    },
    async loeseAuf() {
      const z = this.z;
      if (z.phase === 'auf') return;
      const zeitUm = z.phase !== 'drin';
      z.phase = 'auf';
      const meinLauf = lauf;
      const kartenEl = $('#rundenkarte');
      kartenEl.classList.remove('ist-wahl');
      $('#zeitrand').style.display = 'none';
      $('#uhr').style.display = 'none';

      // Wer hat was?
      const wahl = { mara: zeitUm ? null : z.wahl };
      const tipp = { mara: zeitUm ? null : z.tipp };
      Object.entries(z.bots).forEach(([id, [w, t]]) => { wahl[id] = w; tipp[id] = t; });
      const n = { a: 0, b: 0 };
      SPIELER.forEach((s) => { if (wahl[s.id]) n[wahl[s.id]] += 1; });
      const delta = {};
      SPIELER.forEach((s) => {
        if (!wahl[s.id]) { delta[s.id] = -1; return; }
        const d = Math.abs(tipp[s.id] - n[wahl[s.id]]);
        delta[s.id] = d === 0 ? 3 : d === 1 ? 1 : 0;
      });

      // 1) Alle decken gleichzeitig auf – na ja, fast.
      const tb = $('#tableau');
      tb.removeAttribute('data-wahl');
      tb.innerHTML = `<span class="tableau__fahne etikett">${zeitUm ? 'Zeit um' : 'Alle drin'}</span><p class="tableau__gross">Und …</p><p>Karten auf den Tisch.</p>`;
      SPIELER.forEach((s) => {
        const sitz = $(`.sitz[data-id="${s.id}"]`, this.el);
        sitz.classList.add('ist-drin');
        sitz.dataset.wahl = wahl[s.id] || 'x';
        $('.minikarte__vorn', sitz).innerHTML = wahl[s.id] ? `<b>${wahl[s.id].toUpperCase()}</b><small>${tipp[s.id]}×</small>` : '<b>–</b>';
      });
      $('#stand').innerHTML = zeitUm ? '<b>Zeit um.</b> Wer nichts gelegt hat, zahlt.' : '<b>Alle eingeloggt.</b>';
      await warte(ruhig ? 0 : 900); if (meinLauf !== lauf) return;
      for (const s of SPIELER) {
        $(`.sitz[data-id="${s.id}"]`, this.el).classList.add('ist-offen');
        await warte(ruhig ? 0 : 130); if (meinLauf !== lauf) return;
      }
      await warte(ruhig ? 0 : 520); if (meinLauf !== lauf) return;

      // 2) Die Karte zeigt das Verhältnis: Die Trennlinie wandert.
      const summe = Math.max(1, n.a + n.b);
      kartenEl.dataset.phase = 'auf';
      kartenEl.removeAttribute('data-wahl');
      kartenEl.style.setProperty('--teil', `${50 + (n.a / summe - .5) * 30}%`);
      $('.eo__oder span', kartenEl).textContent = 'zu';
      ['a', 'b'].forEach((x) => {
        $(`[data-zahl="${x}"]`, kartenEl).textContent = n[x];
        $(`[data-lager="${x}"]`, kartenEl).innerHTML = SPIELER.filter((s) => wahl[s.id] === x)
          .map((s, i) => stein(s).replace('class="stein ', `style="animation-delay:${350 + i * 110}ms" class="stein `)).join('');
      });

      // 3) Ergebnis im Tableau
      const exakt = SPIELER.filter((s) => !s.du && delta[s.id] === 3).map((s) => s.name);
      const meins = delta.mara;
      const satz = zeitUm
        ? 'Du hast nichts gelegt.'
        : meins === 3 ? `Du hast ${z.tipp} geschätzt. Exakt.` : meins === 1 ? `Du hast ${z.tipp} geschätzt. Knapp daneben.` : `Du hast ${z.tipp} geschätzt. Daneben.`;
      tb.innerHTML = `<span class="tableau__fahne etikett">Aufgedeckt</span>
        <p class="tableau__gross">${n.a} zu ${n.b}</p>
        <div class="tableau__zeile">${meins ? `<span class="chip chip--gross${meins < 0 ? ' chip--minus' : ''}">${meins > 0 ? '+' : '−'}${Math.abs(meins)}</span>` : ''}<span>${satz}</span></div>
        <p>${exakt.length ? `Exakt lagen ${meins === 3 ? 'auch ' : ''}${aufzaehlung(exakt)}.` : 'Sonst lag niemand exakt.'}</p>`;
      await warte(ruhig ? 0 : 900); if (meinLauf !== lauf) return;

      // 4) Punkte-Chips steigen an den Sitzen auf und fliegen zum Punktestand.
      const punkter = SPIELER.filter((s) => delta[s.id]);
      punkter.forEach((s, i) => {
        $(`.sitz[data-id="${s.id}"]`, this.el).insertAdjacentHTML('beforeend',
          `<span class="chip sitz__plus${delta[s.id] < 0 ? ' chip--minus' : ''}" style="animation-delay:${i * 80}ms">${delta[s.id] > 0 ? '+' : '−'}${Math.abs(delta[s.id])}</span>`);
      });
      await warte(ruhig ? 0 : 850); if (meinLauf !== lauf) return;
      const sichtbar = $('.wertung', this.el).getClientRects().length > 0;
      await Promise.all(punkter.map((s, i) => {
        const chip = $(`.sitz[data-id="${s.id}"] .sitz__plus`, this.el);
        const ziel = this.wertung.zeile(s.id);
        if (!sichtbar || !chip) return null;
        const p = fliege(chip.outerHTML.replace('sitz__plus', '').replace(/style="[^"]*"/, ''), chip, $('.rang__delta', ziel), { delay: i * 70 });
        setTimeout(() => chip.remove(), i * 70 + 30);
        return p;
      }));
      if (meinLauf !== lauf) return;
      $$('.sitz__plus', this.el).forEach((c) => c.remove());
      await this.wertung.aktualisiere(delta);
      if (meinLauf !== lauf) return;

      // 5) Twist und weiter
      $('#rundenplatz').insertAdjacentHTML('beforeend', lasche(this.k.twist));
      tb.insertAdjacentHTML('beforeend', `<div class="tableau__los zeigt"><button type="button" class="knopf knopf--haupt" data-geh="aufloesung">Nächste Runde ${Z.weiter}</button><small>Gleich: Der Doppelgänger</small></div>`);
    },
  };

  /* ======================================================================
     Szene 4 · Auflösung (Der Doppelgänger)
     ====================================================================== */
  szenen.aufloesung = {
    betritt(el) {
      const m = modus('doppelgaenger');
      const k = m.karten[0];
      this.el = el; this.fertig = false; this.laeuft = false;
      const jonas = spieler('jonas');
      this.zettel = [
        { id: 'elif', von: 'elif', text: 'Wie viel verdient ein Leuchtturmwärter', opfer: ['ben', 'tim'], dreh: -1.3, bnce: 20, infm: 20 },
        { id: 'echt', von: 'jonas', text: 'Können Tauben einen wiedererkennen', echt: true, erkannt: ['mara', 'karo'], dreh: .8, bnce: 8, infm: 44 },
        { id: 'tim', von: 'tim', text: 'Ist ein Hotdog ein Sandwich', opfer: [], dreh: 1.4, bnce: 26, infm: 60 },
        { id: 'mara', von: 'mara', text: 'Symptome. Immer Symptome.', opfer: ['elif'], dreh: -.6, bnce: 14, infm: 30 },
        { id: 'karo', von: 'karo', text: 'Wie wird man ohne Arbeit reich', opfer: [], dreh: 1.1, bnce: 4, infm: 70 },
        { id: 'ben', von: 'ben', text: 'Darf man im Kleingarten wohnen', opfer: [], dreh: -1.6, bnce: 30, infm: 12 },
      ];
      const leiste = [{ art: 'war', modus: 'nischen_top_3' }, { art: 'war', modus: 'entweder_oder' }, { art: 'war', modus: 'beste_antwort' }, { art: 'jetzt', modus: 'doppelgaenger' }, { art: 'kommt' }, { art: 'finale' }];
      el.innerHTML = spielRahmen(m, `
        <div class="mitte__kopf" data-lande>${rundenleiste(leiste, 'Runde 4 von 5', esc(m.label))}
          <button type="button" class="knopf knopf--klein knopf--leise" id="nochmal" hidden>${Z.mischen}Nochmal aufdecken</button></div>
        <div class="frage">
          <div data-lande>${karte(m, k, { name: jonas.name })}</div>
          <div class="frage__rechts" id="echt-platz" data-lande>
            <p class="etikett frage__titel">${stein(jonas)}Jonas hat geantwortet. Fünf haben gefälscht.</p>
            <p class="tableau__gross" style="margin:0">Welcher Zettel<br>ist echt?</p>
            <div class="startzeile"><button type="button" class="knopf knopf--haupt knopf--gross" id="aufdecken">Aufdecken</button><p>Dein Tipp liegt verdeckt.</p></div>
          </div>
        </div>
        <p class="etikett block-titel" id="titel-zettel" data-lande>Sechs Zettel, einer stimmt</p>
        <div class="faelschungen" id="zettelfeld">
          ${this.zettel.map((z) => `<div class="zettel" data-lande data-zettel="${z.id}" style="--dreh:${z.dreh}deg;--bnce:${z.bnce};--infm:${z.infm}">
            <p class="zettel__text">${esc(z.text)}</p><div class="zettel__fuss">${z.id === 'mara' ? '<span>Deine Fälschung</span>' : z.id === 'echt' ? '<span>Dein Tipp</span>' : ''}</div></div>`).join('')}
        </div>
        <p class="etikett block-titel wartet" id="titel-auswertung">Rundenauswertung</p>
        <div class="auswertung" id="auswertung"></div>
        <div class="rundenfuss wartet" id="aufloesungsfuss">
          <button type="button" class="knopf knopf--haupt knopf--gross" data-geh="start">Nächste Runde ${Z.weiter}</button>
          <button type="button" class="knopf knopf--gross" data-geh="start">${Z.raus}Verlassen</button>
        </div>`);
      this.wertung = new Wertung($('.wertung', el), [
        { id: 'jonas', punkte: 13 }, { id: 'ben', punkte: 12 }, { id: 'elif', punkte: 10 }, { id: 'mara', punkte: 8 }, { id: 'tim', punkte: 7 }, { id: 'karo', punkte: 5 },
      ], 'nach Runde 3');
      const meinLauf = lauf;
      uhrwerk.spaeter(() => { if (meinLauf === lauf) this.deckeAuf(); }, 3600);
    },
    klick(ev) {
      if (bedieneAnleitung(ev)) return;
      if (ev.target.closest('#aufdecken')) { this.deckeAuf(); return; }
      if (ev.target.closest('#nochmal')) geh('aufloesung');
    },
    async deckeAuf() {
      if (this.laeuft) return;
      this.laeuft = true;
      const meinLauf = lauf;
      const el = this.el;
      const feld = $('#zettelfeld');
      const echt = this.zettel.find((z) => z.echt);
      const echtEl = $('[data-zettel="echt"]', feld);
      const falsch = this.zettel.filter((z) => !z.echt).sort((a, b) => b.opfer.length - a.opfer.length);
      const alle = $$('.zettel', feld);
      const knopf = $('#aufdecken');
      knopf.classList.add('ist-unten');
      await warte(ruhig ? 0 : 260); if (meinLauf !== lauf) return;

      // 1) Der echte Zettel wandert nach oben, die Fälschungen sortieren sich.
      const platz = $('#echt-platz');
      flip(alle, () => {
        platz.innerHTML = `<p class="etikett frage__titel">${stein(spieler('jonas'))}Das hat Jonas wirklich geschrieben</p>`;
        platz.append(echtEl);
        echtEl.classList.add('zettel--echt');
        echtEl.style.setProperty('--dreh', '-1.2deg');
        $('.zettel__text', echtEl).innerHTML = `<mark>${esc(echt.text)}</mark>`;
        $('.zettel__fuss', echtEl).innerHTML = '';
        falsch.forEach((z) => feld.append($(`[data-zettel="${z.id}"]`, feld)));
        $('#titel-zettel').textContent = 'Die Fälschungen · wer ist auf wen reingefallen?';
      }, { dauer: 820, stufe: 45, heben: 1.06 });
      await warte(ruhig ? 0 : 780); if (meinLauf !== lauf) return;

      // 2) Stempel drauf.
      echtEl.insertAdjacentHTML('afterbegin', '<span class="stempel knallt">ECHT</span>');
      echtEl.classList.add('wackelt');
      await warte(ruhig ? 0 : 480); if (meinLauf !== lauf) return;
      $('.zettel__fuss', echtEl).innerHTML = `<span>Erkannt von</span>${echt.erkannt.map((id) => stein(spieler(id))).join('')}
        <span style="margin-left:auto">Jonas</span><span class="chip" style="animation:plopp .4s var(--feder) both">+${echt.erkannt.length}</span>`;
      await warte(ruhig ? 0 : 420); if (meinLauf !== lauf) return;

      // 3) Wer hat's geschrieben, wer ist reingefallen?
      for (const z of falsch) {
        const zEl = $(`[data-zettel="${z.id}"]`, feld);
        const autor = spieler(z.von);
        const plus = z.opfer.length * 2;
        $('.zettel__fuss', zEl).innerHTML = `${stein(autor)}<span>${esc(autor.name)}${autor.du ? ' (Du)' : ''}</span>
          ${plus ? `<span class="chip" style="animation:plopp .4s var(--feder) both">+${plus}</span>` : ''}
          ${z.opfer.length ? `<span class="zettel__opfer">reingefallen ${z.opfer.map((id) => stein(spieler(id))).join('')}</span>` : '<span class="zettel__opfer">niemand</span>'}`;
        if (plus) { zEl.classList.remove('wackelt'); void zEl.offsetWidth; zEl.classList.add('wackelt'); }
        await warte(ruhig ? 0 : plus ? 330 : 150); if (meinLauf !== lauf) return;
      }

      // 4) Rundenauswertung: wer, wofür, wie viel.
      const zeilen = [
        ['elif', [['getaeuscht', '2× getäuscht', '+4']], 4],
        ['mara', [['', 'Echt erraten', '+1'], ['getaeuscht', '1× getäuscht', '+2']], 3],
        ['jonas', [['erkannt', '2× erkannt', '+2']], 2],
        ['karo', [['', 'Echt erraten', '+1']], 1],
        ['ben', [['leer', 'Auf Elif reingefallen']], 0],
        ['tim', [['leer', 'Auf Elif reingefallen']], 0],
      ];
      $('#titel-auswertung').classList.remove('wartet');
      $('#titel-auswertung').classList.add('zeigt');
      $('#auswertung').innerHTML = zeilen.map(([id, gruende, summe], i) => {
        const s = spieler(id);
        return `<div class="auswertung__zeile zeigt" data-c="${s.c}" style="--i:${i + 1}">
          <div class="auswertung__wer">${stein(s)}${esc(s.name)}</div>
          <div class="auswertung__gruende">${gruende.map(([art, text, p]) => `<span class="pille${art ? ` pille--${art}` : ''}">${text}${p ? `<b>${p}</b>` : ''}</span>`).join('')}</div>
          <div class="auswertung__summe${summe ? '' : ' null'}">${summe ? `+${summe}` : '0'}</div></div>`;
      }).join('');
      await warte(ruhig ? 0 : 900); if (meinLauf !== lauf) return;

      // 5) Punktestand zieht nach.
      await this.wertung.aktualisiere({ elif: 4, mara: 3, jonas: 2, karo: 1 });
      if (meinLauf !== lauf) return;
      const fuss = $('#aufloesungsfuss');
      fuss.classList.remove('wartet'); fuss.classList.add('zeigt');
      $('#nochmal').hidden = false;
    },
  };

  /* ======================================================================
     Regie
     ====================================================================== */
  let aktiv = null;
  function geh(name, opt = {}) {
    uhrwerk.stopp();
    lauf += 1;
    aktiv = name;
    $$('.flieger, .hinweis').forEach((f) => f.remove());
    document.body.dataset.szene = name;
    document.body.toggleAttribute('data-im-spiel', name === 'runde' || name === 'aufloesung');
    $$('.szene').forEach((s) => { s.classList.remove('ist-da'); s.innerHTML = ''; });
    const el = $(`#szene-${name}`);
    el.style.setProperty('--start', `${opt.start || 60}ms`);
    szenen[name].betritt(el);
    $$('[data-lande]', el).forEach((e, i) => e.style.setProperty('--i', Math.min(i, 24)));
    void el.offsetWidth;
    el.classList.add('ist-da');
    window.scrollTo(0, 0);
    $$('.regie [data-szene]').forEach((b) => b.setAttribute('aria-current', b.dataset.szene === name));
  }

  function wechsleAusgabe(x, y) {
    const neu = wurzel.dataset.ausgabe === 'tag' ? 'nacht' : 'tag';
    const tu = () => {
      wurzel.dataset.ausgabe = neu;
      $('#ausgabe-text').textContent = neu === 'tag' ? 'Tag' : 'Nacht';
      try { localStorage.setItem('impuls-mockup-ausgabe', neu); } catch (e) { /* egal */ }
    };
    const knopf = $('#ausgabe');
    knopf.classList.remove('dreht'); void knopf.offsetWidth; knopf.classList.add('dreht');
    if (!document.startViewTransition || ruhig) { tu(); return; }
    const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    document.startViewTransition(tu).ready.then(() => {
      wurzel.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
        { duration: 700, easing: 'cubic-bezier(.3,.8,.2,1)', pseudoElement: '::view-transition-new(root)' }
      );
    }).catch(() => {});
  }

  /* ---------- Auftakt: Deckel ab ---------- */
  let auftaktT;
  function auftakt() {
    const d = $('#deckel');
    const s = $('#schachtel');
    clearTimeout(auftaktT);
    s.innerHTML = `${Z.deckelringe}<div class="schachtel__rahmen"></div>
      <div class="schachtel__oben">
        <p class="schachtel__claim">Karten auf den Tisch.<span>Für alle, die glauben, sich zu kennen.</span></p>
        <div class="schachtel__siegel"><div><b>${D.modi.length}</b>Spiele in<br>einer Schachtel</div></div>
      </div>
      <span class="marke" aria-hidden="true">${markeInnen()}</span>
      <div class="schachtel__unten">
        <div class="schachtel__farben">${D.modi.map((m) => `<span data-farbe="${m.farbe}">${Z[m.z]}</span>`).join('')}</div>
        <p class="schachtel__inhalt"><b>Inhalt:</b> ${D.gesamt} Karten in ${D.modi.length} Farben,<br>Spielsteine, Punktestand, Anleitung</p>
      </div>`;
    d.hidden = false;
    d.classList.remove('geht');
    s.style.animation = 'none'; void s.offsetWidth; s.style.animation = '';
    // Die Ringe gehen vom Ball aus.
    const ball = $('.marke__ball', s);
    const sr = s.getBoundingClientRect();
    const br = ball.getBoundingClientRect();
    if (sr.width) {
      const cx = ((br.left + br.width / 2 - sr.left) / sr.width) * 1000;
      const cy = ((br.top + br.height / 2 - sr.top) / sr.height) * 600;
      $$('.schachtel__ringe circle', s).forEach((c) => { c.setAttribute('cx', cx.toFixed(1)); c.setAttribute('cy', cy.toFixed(1)); });
    }
    setTimeout(() => pulsiere($('.marke', s)), 520);
    const auf = () => {
      if (d.classList.contains('geht')) return;
      clearTimeout(auftaktT);
      d.classList.add('geht');
      geh(aktiv || 'start', { start: 330 });
      setTimeout(() => { d.hidden = true; pulsiere($('#marke')); }, 1000);
    };
    d.onclick = auf;
    d.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); auf(); } };
    auftaktT = setTimeout(auf, ruhig ? 900 : 2900);
  }

  /* ---------- Verdrahtung ---------- */
  $('#marke').innerHTML = markeInnen();
  $('#muenze').innerHTML = Z.sonne + Z.mond;
  $('#ausgabe-text').textContent = wurzel.dataset.ausgabe === 'tag' ? 'Tag' : 'Nacht';
  $('#schloss').innerHTML = `${Z.schloss}<span>Gesperrt, solange die Runde läuft</span>`;
  $('#regie-schachtel').innerHTML = `${Z.schachtel}<span>Schachtel</span>`;
  $('#marke').addEventListener('pointerenter', () => { if (!$('#marke').classList.contains('puls')) pulsiere($('#marke')); });
  $('#marke').addEventListener('click', () => pulsiere($('#marke')));
  setInterval(() => { if (!document.hidden) pulsiere($('#marke')); }, 15000);

  document.addEventListener('click', (ev) => {
    const t = ev.target;
    const ziel = t.closest('[data-geh]');
    if (ziel) { geh(ziel.dataset.geh); return; }
    const reg = t.closest('.regie [data-szene]');
    if (reg) { geh(reg.dataset.szene); return; }
    if (t.closest('#regie-schachtel')) { auftakt(); return; }
    if (t.closest('#ausgabe')) { const r = $('#muenze').getBoundingClientRect(); wechsleAusgabe(r.left + r.width / 2, r.top + r.height / 2); return; }
    const reiter = t.closest('[data-reiter]');
    if (reiter && reiter.dataset.reiter === 'heute') { hinweis('„Heute“ zieht später nach – dieses Mockup zeigt den Reiter „Spielen“.'); return; }
    const bald = t.closest('[data-bald]');
    if (bald) { hinweis(bald.dataset.bald); return; }
    const l = t.closest('.lasche');
    if (l && aktiv === 'start') { schalteLasche(l); return; }
    if (aktiv && szenen[aktiv].klick) szenen[aktiv].klick(ev);
  });
  document.addEventListener('input', (ev) => { if (aktiv && szenen[aktiv].eingabe) szenen[aktiv].eingabe(ev); });
  document.addEventListener('submit', (ev) => { if (aktiv && szenen[aktiv].abschicken) szenen[aktiv].abschicken(ev); });
  document.addEventListener('keydown', (ev) => { if (aktiv && szenen[aktiv].taste) szenen[aktiv].taste(ev); });

  // Ton, Papier und die Klick-Rückmeldung kommen aus dem Designsystem (system.js).
  const ton = window.IMPULS_TON;

  const maleTon = () => { $('#ton').setAttribute('aria-pressed', String(ton.an)); $('#ton').title = ton.an ? 'Ton aus' : 'Ton an'; };
  $('#ton').innerHTML = Z.ton + Z.stumm;
  $('#ton').addEventListener('click', () => { ton.schalte(); maleTon(); ton.spiele('schalter'); });
  maleTon();

  aktiv = 'start';
  auftakt();
})();
