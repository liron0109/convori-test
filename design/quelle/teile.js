/* ==========================================================================
   IMPULS · Bausteine
   Kleine Funktionen, die das Markup der Spielteile bauen – damit eine Karte
   überall dieselbe Karte ist. Sie liefern HTML als Text und wissen nichts
   von Szenen. Das CSS dazu steht in teile.css und fundament.css.
     window.IMPULS_TEILE = { MODUS, stein, markeInnen, karte, verdeckt, lasche }
   ========================================================================== */
window.IMPULS_TEILE = (() => {
  'use strict';
  const Z = window.IMPULS_ZEICHEN;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const zwei = (n) => String(n).padStart(2, '0');

  /* Die zehn Modi: jeder hat eine Druckfarbe und ein Zeichen. Mehr braucht eine Karte nicht,
     um zu wissen, wie sie aussieht. */
  const MODUS = {
    entweder_oder: { farbe: 'zinnober', z: 'eo' },
    nischen_top_3: { farbe: 'sonne', z: 'top3' },
    bida: { farbe: 'rosa', z: 'bida' },
    grenze_ziehen: { farbe: 'kobalt', z: 'grenze' },
    advocatus_diaboli: { farbe: 'violett', z: 'advocatus' },
    overrated_underrated: { farbe: 'gruen', z: 'overunder' },
    doppelgaenger: { farbe: 'himmel', z: 'doppel' },
    match_me: { farbe: 'limette', z: 'match' },
    beste_antwort: { farbe: 'orange', z: 'beste' },
    skalen_ranking: { farbe: 'petrol', z: 'skala' },
    duo_wer_eher: { farbe: 'zinnober', z: 'taeterprofil' },
    duo_partner_quiz: { farbe: 'kobalt', z: 'personalakte' },
    duo_gedankenlesen: { farbe: 'violett', z: 'zufallstreffer' },
    duo_arbeitsteilung: { farbe: 'gruen', z: 'zustaendigkeit' },
    bieten_liefern: { farbe: 'zinnober', z: 'versteigerung' },
    funkkontakt: { farbe: 'kobalt', z: 'halbwissen' },
    chip_ranking: { farbe: 'sonne', z: 'wettbuero' },
  };

  /* Ein Spielstein: stein({ name: 'Mara', c: 'sonne' }). Farbe aus den zehn Druckfarben. */
  const stein = (s, klasse = '', innen = '') =>
    `<i class="stein ${klasse}" data-c="${s.c}" title="${esc(s.name)}"><span>${esc(s.name[0])}</span>${innen}</i>`;

  /* Die Wortmarke: in ein Element mit class="marke" setzen. */
  const markeInnen = () =>
    [...'convor'].map((b, i) => `<b style="--n:${6 - i}">${b}</b>`).join('') +
    `<b class="marke__i" style="--n:0">ı<i class="marke__ball"></i></b>`;

  /* ---------- Karten ----------
     karte(m, k): m = Modus (id, kurz, farbe, z), k = Karteninhalt (nr, text, …). */
  function textKlasse(t) {
    const n = t.length;
    const lang = Math.max(...t.split(/[\s-]+/).map((w) => w.length));
    let k = n <= 22 ? 0 : n <= 58 ? 1 : n <= 105 ? 2 : n <= 175 ? 3 : 4;
    if (lang > 10 && k < 1) k = 1;
    if (lang > 17 && k < 2) k = 2;
    return ['t-xl', 't-l', 't-m', 't-s', 't-xs'][k];
  }
  const eoGroesse = (k) => { const n = Math.max(k.a.length, k.b.length); return n <= 34 ? 8.6 : n <= 58 ? 7.2 : n <= 86 ? 6.2 : 5.3; };

  const FUSS = {
    nischen_top_3: () => `<ol class="medaillen">
      <li><span class="medaille" style="--m:var(--gold)">1</span></li>
      <li><span class="medaille" style="--m:var(--silber)">2</span></li>
      <li><span class="medaille" style="--m:var(--bronze)">3</span></li></ol>`,
    bida: () => `<div class="urteile"><span class="urteil" style="--u:#d8361c">Verwerflich</span><span class="urteil" style="--u:#0e8b59">Moralisch</span></div>`,
    grenze_ziehen: (k) => `<div class="skala"><div class="skala__linie"></div><i class="skala__kreis"></i><i class="skala__raute"></i>
      <div class="skala__enden"><span>${k.min}</span><span>${esc(k.unit)}</span><span>${k.max}</span></div></div>`,
    advocatus_diaboli: () => `<div class="kf__fuss"><span class="kf__klein">60 Sekunden Plädoyer</span>
      <div class="noten"><span>0</span><span>1</span><span>2</span><span><i>3</i></span></div></div>`,
    overrated_underrated: () => `<ul class="lager3"><li>${Z.hoch}Underrated</li><li>${Z.quadrat}Properly Rated</li><li>${Z.runter}Overrated</li></ul>`,
    doppelgaenger: () => `<span class="kf__klein">Eine Antwort ist echt.<br>Der Rest ist gelogen.</span>`,
    match_me: (k) => `<div class="kf__fuss"><span class="kf__klein">Stufe ${k.difficulty} · ${k.options.length} Optionen</span>
      <div class="pool">${k.options.slice(0, 5).map((o) => `<span>${esc(o)}</span>`).join('')}<span>+${k.options.length - 5}</span></div></div>`,
    beste_antwort: () => `<div class="schreiblinie"></div>`,
    skalen_ranking: (k) => `<div class="kf__fuss"><div class="zehner">${Array.from({ length: 10 }, (_, i) => `<span><i>${i + 1}</i></span>`).join('')}</div>
      <div class="zehner__enden"><span>${esc(k.lowLabel)}</span><span>${esc(k.highLabel)}</span></div></div>`,
  };

  function vorderseite(m, k, opt = {}) {
    const index = (unten) => `<div class="karte__index${unten ? ' karte__index--unten' : ''}"><span>${zwei(k.nr)}</span>${Z[m.z]}</div>`;
    let innen;
    if (m.id === 'entweder_oder') {
      const g = eoGroesse(k);
      const haelfte = (x, text) => `
        <div class="eo__h eo__${x}" data-opt="${x}">
          <div class="eo__kopf"><span class="eo__marke"><span>${x.toUpperCase()}</span></span><span class="eo__zahl" data-zahl="${x}"></span></div>
          <p class="eo__text" style="font-size:${g}cqw">${esc(text)}</p>
          <div class="eo__lager" data-lager="${x}"></div>
        </div>`;
      innen = `<div class="eo"><div class="eo__grund"></div>${haelfte('a', k.a)}<div class="eo__oder"><span>oder</span></div>${haelfte('b', k.b)}</div>`;
    } else {
      const text = esc(k.text).replace(/\[Name\]/g, `<span class="luecke">${esc(opt.name || 'Name')}</span>`);
      innen = `<div class="kf"><p class="kf__text ${textKlasse(k.text)}">${text}</p>${FUSS[m.id] ? FUSS[m.id](k) : ''}</div>`;
    }
    return `<div class="karte__blatt karte__vorn">${index(false)}<div class="karte__titel">${esc(m.kurz)}</div>${innen}${index(true)}</div>`;
  }
  const rueck = `<div class="karte__blatt karte__rueck">${Z.rueckseite}</div>`;
  const karte = (m, k, opt = {}) =>
    `<div class="karte ${opt.klasse || ''}" data-farbe="${m.farbe}" data-modus="${m.id}" ${opt.attr || ''}><div class="karte__dreh">${vorderseite(m, k, opt)}${rueck}</div></div>`;
  const verdeckt = () => `<div class="karte ist-verdeckt"><div class="karte__dreh">${rueck}</div></div>`;
  const lasche = (twist) =>
    `<button type="button" class="lasche" aria-expanded="false"><p class="lasche__text">${esc(twist)}</p><span class="lasche__griff etikett">Diskussions-Twist ${Z.unten}</span></button>`;


  return { MODUS, stein, markeInnen, karte, verdeckt, lasche, vorderseite, esc };
})();
