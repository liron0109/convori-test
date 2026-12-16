/**
 * UI-Steuerung und Rendering für den Hauptreiter „Heute“ (Karten des Tages aus den Teilen des Designsystems).
 */
(function (root) {
  'use strict';

  const App = (root.KonversationApp = root.KonversationApp || {});

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /* ===== Schlichte UI-Icons ===== */

  const ICONS = {
    unterwegs_pendeln:
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>',
    uni_arbeit:
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="20" height="14" x="2" y="7" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>',
    mit_freunden:
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    zuhause_ruhig:
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>',
    starOutline:
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
    starFilled:
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
    chevronDown:
      '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
    check:
      '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>',
    circle:
      '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/></svg>',
    flame:
      '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>',
    shield:
      '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
    spark:
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/></svg>',
    sun:
      '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>',
    moon:
      '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>',
    close:
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>',
    reset:
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>',
    comment:
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
    arrowRight:
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>',
  };

  function formatReadableDate(isoDate) {
    const parts = isoDate.split('-').map(Number);
    if (parts.length !== 3) return isoDate;
    const dateObj = new Date(parts[0], parts[1] - 1, parts[2]);
    try {
      return new Intl.DateTimeFormat('de-DE', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
      }).format(dateObj);
    } catch (_err) {
      return isoDate;
    }
  }

  /* ===== Designsystem (design/system/impuls.js): Zeichen ===== */

  function zeichen(name) {
    const Z = root.IMPULS_ZEICHEN;
    return (Z && Z[name]) || '';
  }

  // Stern für „Gespeichert“ im Stil der Systemzeichen (flächig, runde Ecken).
  const STERN_PFAD =
    '<path d="M12 3.2l2.6 5.5 6 .7-4.45 4.1 1.2 5.95L12 16.5l-5.35 2.95 1.2-5.95L3.4 9.4l6-.7z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"';
  const STERN_LEER = `<svg class="z" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${STERN_PFAD} fill="none"/></svg>`;
  const STERN_VOLL = `<svg class="z" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${STERN_PFAD}/></svg>`;
  // Leerer Kreis für „noch nicht abgehakt“.
  const KREIS_LEER =
    '<svg class="z" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="7.6" fill="none" stroke="currentColor" stroke-width="2.6"/></svg>';

  /* ===== Karten des Tages =====
     „Heute“ ist eine Auslage wie am Spieltisch: Jeder Impuls ist eine Karte des Systems
     (design/quelle/teile.js: Index, Titel, kf__text, Kartenfuß), rechts daneben liegt das
     Tableau. Was man sagen oder aufschreiben kann, steht handgeschrieben auf einem Zettel. */

  const zwei = (n) => String(n).padStart(2, '0');

  // Textgröße auf der Karte – dieselbe Staffel wie textKlasse() in teile.js.
  function textKlasse(t) {
    const n = t.length;
    const lang = Math.max(...t.split(/[\s-]+/).map((w) => w.length));
    let k = n <= 22 ? 0 : n <= 58 ? 1 : n <= 105 ? 2 : n <= 175 ? 3 : 4;
    if (lang > 10 && k < 1) k = 1;
    if (lang > 17 && k < 2) k = 2;
    return ['t-xl', 't-l', 't-m', 't-s', 't-xs'][k];
  }

  // Eigene Kartenzeichen für „Heute“, flächig wie die Systemzeichen.
  const eigenesZeichen = (innen) =>
    `<svg class="z" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${innen}</svg>`;
  const HEUTE_ZEICHEN = {
    // Augen wie auf einem Würfel: je näher die Runde, desto mehr.
    unbekannte: eigenesZeichen('<circle cx="12" cy="12" r="5.4"/>'),
    bekannte: eigenesZeichen('<circle cx="7.5" cy="7.5" r="4.5"/><circle cx="16.5" cy="16.5" r="4.5"/>'),
    beste_freunde: eigenesZeichen(
      '<circle cx="12" cy="6.3" r="4.2"/><circle cx="6.2" cy="16.9" r="4.2"/><circle cx="17.8" cy="16.9" r="4.2"/>'
    ),
    radar: eigenesZeichen(
      '<path fill-rule="evenodd" d="M1.6 12C4.2 7.3 7.8 4.9 12 4.9s7.8 2.4 10.4 7.1c-2.6 4.7-6.2 7.1-10.4 7.1S4.2 16.7 1.6 12zM12 8.1a3.9 3.9 0 1 0 0 7.8 3.9 3.9 0 0 0 0-7.8z"/>'
    ),
    skill: eigenesZeichen(
      '<path fill-rule="evenodd" d="M12 1.8a10.2 10.2 0 1 0 0 20.4 10.2 10.2 0 0 0 0-20.4zm0 4.3a5.9 5.9 0 1 1 0 11.8 5.9 5.9 0 0 1 0-11.8z"/><circle cx="12" cy="12" r="3"/>'
    ),
    damals: eigenesZeichen(
      '<path fill-rule="evenodd" d="M5.6 3.4h12.8A2.6 2.6 0 0 1 21 6v12.6a2.6 2.6 0 0 1-2.6 2.6H5.6A2.6 2.6 0 0 1 3 18.6V6a2.6 2.6 0 0 1 2.6-2.6zM6 9.5v8.6h12V9.5z"/><rect x="8.3" y="11.7" width="3.8" height="3.8" rx="1"/>'
    ),
  };

  // Druckfarben und Nummern der acht Karten, in der Reihenfolge der Seite.
  const HEUTE_FARBE = {
    unbekannte: 'himmel',
    bekannte: 'limette',
    beste_freunde: 'rosa',
    top3: 'sonne',
    challenge: 'zinnober',
    radar: 'petrol',
    skill: 'violett',
    damals: 'kobalt',
  };

  /** Eine Karte des Systems mit eigenem Inhalt. o: nr, farbe, zeichen, titel, text | innen, fuss, stempel, rueck, attrs */
  function heuteKarte(o) {
    const index = (unten) =>
      `<div class="karte__index${unten ? ' karte__index--unten' : ''}"><span>${zwei(o.nr)}</span>${o.zeichen}</div>`;
    const innen =
      o.innen || `<p class="kf__text ${textKlasse(o.text)}">${escapeHtml(o.text)}</p>`;
    return `<div class="karte ${o.klasse || ''}" data-farbe="${o.farbe}" ${o.attrs || ''}><div class="karte__dreh"><div class="karte__blatt karte__vorn">${index(false)}<div class="karte__titel">${escapeHtml(o.titel)}</div><div class="kf">${innen}${o.fuss || ''}</div>${index(true)}${o.stempel || ''}</div>${o.rueck || ''}</div></div>`;
  }

  const heuteStempel = (wort, knallt) =>
    `<span class="stempel heute-stempel${knallt ? ' knallt' : ''}">${escapeHtml(wort)}</span>`;

  /** Merker: der Stern sitzt als rundes Stanzteil an der Kartenecke (wie die Uhr im Spiel). */
  function renderFavoriteButton(item, sourceType, isFavorite, isJustFavorited, extra) {
    const opts = extra || {};
    return `
      <button
        type="button"
        class="merker knopf knopf--rund ${isFavorite ? 'ist-an' : ''} ${
          isJustFavorited ? 'ist-neu' : ''
        }"
        data-action="toggle-favorite"
        data-item-id="${escapeHtml(item.id)}"
        data-source-type="${sourceType}"
        ${opts.itemTitle ? `data-item-title="${escapeHtml(opts.itemTitle)}"` : ''}
        data-ton="stein"
        aria-pressed="${isFavorite ? 'true' : 'false'}"
        aria-label="${escapeHtml(isFavorite ? opts.labelOn || 'Aus Favoriten entfernen' : opts.labelOff || 'Als Favorit speichern')}"
        title="${escapeHtml(isFavorite ? opts.titleOn || 'Als Favorit gespeichert' : opts.titleOff || 'Als Favorit speichern')}"
      >
        ${isFavorite ? STERN_VOLL : STERN_LEER}
      </button>
    `;
  }

  const abschnittKopf = (id, titel, unter) => `
    <header class="probe__kopf" data-lande>
      <h2 id="${id}" class="abschnitt-titel">${escapeHtml(titel)}</h2>
      <p>${escapeHtml(unter)}</p>
    </header>`;

  function datumTeile(isoDate) {
    const parts = isoDate.split('-').map(Number);
    const dateObj = new Date(parts[0], parts[1] - 1, parts[2]);
    const f = (opt) => {
      try {
        return new Intl.DateTimeFormat('de-DE', opt).format(dateObj);
      } catch (_err) {
        return '';
      }
    };
    return { tag: f({ weekday: 'long' }), zahl: parts[2], monat: f({ month: 'long' }), jahr: parts[0] };
  }

  /* ===== Sektions-Renderer ===== */

  function renderMasthead(vm) {
    const d = datumTeile(vm.dateParts.isoDate);
    const aufgaben = [
      Boolean(vm.todayCheckIn),
      Boolean(vm.focusSkillCompleted),
    ];
    const erledigt = aufgaben.filter(Boolean).length;
    const mini = (schluessel, ziel, name, zeichenHtml, fertig) =>
      `<button type="button" class="rundenleiste__k${fertig ? ' war' : ''}" data-farbe="${HEUTE_FARBE[schluessel]}" data-action="heute-sprung" data-ziel="${ziel}" aria-label="${escapeHtml(name)}${fertig ? ' (abgehakt)' : ''}" title="${escapeHtml(name)}">${fertig ? zeichen('haken') : zeichenHtml}</button>`;

    return `
      <section class="held heute-held" aria-label="Kopfbereich">
        <div class="heute-held__text">
          <p class="etikett held__etikett" data-lande><i></i>${escapeHtml(formatReadableDate(vm.dateParts.isoDate))} · 6 Karten</p>
          <h1 class="held__zeile" data-lande><span>Heute<i class="held__punkt"></i></span></h1>
          <p class="held__unter" data-lande>Ein paar Impulse für den Tag – <b>zum Fragen, Beobachten und Ausprobieren.</b></p>
          <nav class="rundenleiste heute-leiste" data-lande aria-label="Die Karten von heute">
            <div class="rundenleiste__karten">
              ${mini('unbekannte', 'heute-einstiege', 'Gesprächseinstiege: Unbekannte', HEUTE_ZEICHEN.unbekannte, false)}
              ${mini('bekannte', 'heute-einstiege', 'Gesprächseinstiege: Bekannte', HEUTE_ZEICHEN.bekannte, false)}
              ${mini('beste_freunde', 'heute-einstiege', 'Gesprächseinstiege: Beste Freunde', HEUTE_ZEICHEN.beste_freunde, false)}
              ${mini('challenge', 'heute-challenge', 'Daily Challenge', zeichen('leiter'), aufgaben[0])}
              ${mini('damals', 'heute-damals', 'Heute vor … Jahren', HEUTE_ZEICHEN.damals, false)}
              ${mini('skill', 'heute-skill', 'Fokus-Skill', HEUTE_ZEICHEN.skill, aufgaben[1])}
            </div>
            <div class="rundenleiste__text">
              <strong>${erledigt === 2 ? 'Alles abgehakt' : 'Deine Hand für heute'}</strong>
              <span class="etikett">${erledigt} von 2 Aufgaben abgehakt</span>
            </div>
          </nav>
        </div>
        <div class="kalender" data-lande style="--i:3;--wurf:9deg" aria-hidden="true">
          <span class="kalender__tag etikett">${escapeHtml(d.tag)}</span>
          <b class="kalender__zahl">${d.zahl}</b>
          <span class="kalender__monat etikett">${escapeHtml(d.monat)} ${d.jahr}</span>
        </div>
      </section>
    `;
  }

  function renderConversationStartersSection(
    vm,
    activeMobileSocialLevel,
    recentAnim,
    flippedStarterIds
  ) {
    const mobileTabsHtml = vm.starters
      .map((item) => {
        const isActive = item.socialLevel === activeMobileSocialLevel;
        return `
          <button
            type="button"
            class="wahl"
            data-action="select-mobile-level"
            data-social-level="${escapeHtml(item.socialLevel)}"
            aria-pressed="${isActive ? 'true' : 'false'}"
          >
            ${HEUTE_ZEICHEN[item.socialLevel] || ''}${escapeHtml(item.socialLevelLabel)}
          </button>
        `;
      })
      .join('');

    const cardsHtml = vm.starters
      .map((item, idx) => {
        const isExpanded = Boolean(vm.expandedFollowUps[item.id]);
        const isFavorite = Boolean(vm.favorites[item.id]);
        const isFlipped = Boolean(flippedStarterIds && flippedStarterIds[item.id]);
        const noteText =
          (vm.starterNotesById && vm.starterNotesById[item.id]) || '';
        const hasNote = noteText.trim().length > 0;
        const isJustFavorited =
          isFavorite &&
          recentAnim &&
          recentAnim.target === 'favorite' &&
          recentAnim.itemId === item.id;
        const isMobileHidden = item.socialLevel !== activeMobileSocialLevel;

        const frontFooterHtml = `
          <div class="kf__fuss heute-notiz-fuss">
            <button
              type="button"
              class="notiz-dreh-btn ${hasNote ? 'hat-notiz' : ''}"
              data-action="flip-starter-note"
              data-starter-id="${escapeHtml(item.id)}"
              data-ton="tock"
              aria-pressed="${isFlipped ? 'true' : 'false'}"
              aria-label="${escapeHtml(hasNote ? 'Notiz auf der Rückseite ansehen' : 'Karte umdrehen und Notiz hinzufügen')}"
            >
              <span class="notiz-dreh-btn__icon" aria-hidden="true">✎</span>
              <span class="notiz-dreh-btn__text">${hasNote ? 'Notiz ansehen' : 'Notiz'}</span>
            </button>
          </div>
        `;

        const backHtml = `
          <div class="karte__blatt karte__rueck karte__notizseite">
            <div class="notiz-kopf">
              <span class="notiz-kopf__nr">${zwei(idx + 1)}</span>
              <span class="notiz-kopf__label etikett">Notiz · ${escapeHtml(item.socialLevelLabel)}</span>
            </div>
            <textarea
              class="notiz-feld"
              data-starter-note-id="${escapeHtml(item.id)}"
              maxlength="600"
              placeholder="Eigene Notiz, Antwort oder Idee hier aufschreiben …"
              aria-label="Persönliche Notiz zu ${escapeHtml(item.socialLevelLabel)}"
            >${escapeHtml(noteText)}</textarea>
            <div class="notiz-fuss">
              <span class="notiz-status etikett" data-starter-note-status="${escapeHtml(item.id)}">${hasNote ? 'Gespeichert' : 'Rückseite'}</span>
              <button
                type="button"
                class="notiz-zurueck-btn"
                data-action="flip-starter-note"
                data-starter-id="${escapeHtml(item.id)}"
                data-ton="tock"
              >
                <span aria-hidden="true">↺</span>
                <span>Umdrehen</span>
              </button>
            </div>
          </div>
        `;

        return `
          <div class="einstieg ${isMobileHidden ? 'ist-mobil-weg' : ''}" data-lande style="--i:${idx + 1};--wurf:${[-5, 3, 6][idx] || 0}deg">
            <div class="kartenplatz">
              ${heuteKarte({
                nr: idx + 1,
                farbe: HEUTE_FARBE[item.socialLevel] || 'papier',
                zeichen: HEUTE_ZEICHEN[item.socialLevel] || '',
                titel: item.socialLevelLabel,
                text: item.mainQuestionPlaceholder,
                fuss: frontFooterHtml,
                rueck: backHtml,
                klasse: isFlipped ? 'ist-verdeckt' : '',
                attrs: `data-starter-card="${escapeHtml(item.id)}"`,
              })}
              ${renderFavoriteButton(item, 'conversation_starter', isFavorite, isJustFavorited)}
              <button
                type="button"
                class="lasche"
                data-action="toggle-followup"
                data-starter-id="${escapeHtml(item.id)}"
                aria-expanded="${isExpanded ? 'true' : 'false'}"
              >
                <p class="lasche__text">${escapeHtml(item.followUpQuestionPlaceholder)}</p>
                <span class="lasche__griff etikett">Anschlussfrage ${zeichen('unten')}</span>
              </button>
            </div>
          </div>
        `;
      })
      .join('');

    return `
      <section class="heute-block" id="heute-einstiege" aria-labelledby="section-starters-heading">
        ${abschnittKopf('section-starters-heading', 'Gesprächseinstiege', 'Eine Frage für jede Runde. Zieh an der Lasche für die Anschlussfrage oder dreh die Karte für eigene Notizen um.')}

        <div class="heute-ebenen" role="group" aria-label="Soziale Ebene wählen">
          ${mobileTabsHtml}
        </div>

        <div class="einstiege">
          ${cardsHtml}
        </div>
      </section>
    `;
  }

  function renderDailyRadarSection(vm, recentAnim) {
    const isCompleted = vm.radarCompleted;
    const isJustChecked =
      isCompleted && recentAnim && recentAnim.target === 'radar';

    return `
      <section class="heute-block heute-halb" id="heute-radar" aria-labelledby="section-radar-heading">
        ${abschnittKopf('section-radar-heading', 'Tages-Radar', 'Eine Sache, auf die du heute achtest.')}

        <div class="buehne heute-buehne heute-buehne--klein ${isCompleted ? 'ist-fertig' : ''}">
          <div class="buehne__karte kartenplatz" data-lande style="--wurf:-4deg">
            ${heuteKarte({
              nr: 6,
              farbe: HEUTE_FARBE.radar,
              zeichen: HEUTE_ZEICHEN.radar,
              titel: 'Tages-Radar',
              text: vm.radar.titlePlaceholder,
              fuss: '<span class="kf__klein">Hinschauen.<br>Dann ansprechen.</span>',
              stempel: isCompleted ? heuteStempel('Gesehen', isJustChecked) : '',
            })}
          </div>
          <div class="buehne__seite" data-lande style="--i:1">
            <div class="tableau">
              <span class="tableau__fahne etikett">${isCompleted ? 'Abgehakt' : 'Schau hin'}</span>
              <p class="heute-aufgabe">${escapeHtml(vm.radar.observationFocusPlaceholder)}</p>
              <div class="zettel heute-zettel" style="--dreh:-1.2deg">
                <p class="zettel__text">${escapeHtml(vm.radar.conversationHookPlaceholder)}</p>
                <span class="zettel__fuss">So könntest du es sagen</span>
              </div>
              <div class="tableau__los">
                <button
                  type="button"
                  class="knopf ${isCompleted ? 'knopf--gruen' : 'knopf--tinte'} ${isJustChecked ? 'ist-neu' : ''}"
                  data-action="toggle-radar"
                  aria-pressed="${isCompleted ? 'true' : 'false'}"
                >
                  ${isCompleted ? zeichen('haken') : KREIS_LEER}
                  <span>${isCompleted ? 'Abgehakt' : 'Abhaken'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  function renderOnThisDaySection(vm, recentAnim) {
    const item = vm.onThisDay;
    const isFavorite = Boolean(vm.favorites[item.id]);
    const isJustFavorited =
      isFavorite &&
      recentAnim &&
      recentAnim.target === 'favorite' &&
      recentAnim.itemId === item.id;

    // „1911 · Roald Amundsen erreicht den Südpol“: Jahr groß, Ereignis darunter.
    const treffer = /^(\d{1,4})\s*[·:–-]\s*(.+)$/.exec(item.yearPlaceholder || '');
    const heuteJahr = Number(vm.dateParts.isoDate.slice(0, 4));
    const jahre = treffer ? heuteJahr - Number(treffer[1]) : 0;
    const innen = treffer
      ? `<p class="kf__text t-xl">${escapeHtml(treffer[1])}</p><p class="kf__text ${textKlasse(treffer[2]) === 't-xl' ? 't-l' : textKlasse(treffer[2]) === 't-l' ? 't-m' : 't-s'}">${escapeHtml(treffer[2])}</p>`
      : '';

    return `
      <section class="heute-block" id="heute-damals" aria-labelledby="section-onthisday-heading">
        ${abschnittKopf('section-onthisday-heading', 'Heute vor … Jahren', 'Was an diesem Tag passiert ist, und eine Frage dazu.')}

        <div class="buehne heute-buehne">
          <div class="buehne__karte kartenplatz" data-lande style="--wurf:5deg">
            ${heuteKarte({
              nr: 5,
              farbe: HEUTE_FARBE.damals,
              zeichen: HEUTE_ZEICHEN.damals,
              titel: jahre > 0 ? `Heute vor ${jahre} Jahren` : 'Heute vor … Jahren',
              text: item.yearPlaceholder,
              innen,
              fuss: `<span class="kf__klein">${escapeHtml(item.formattedDate)}</span>`,
            })}
            ${renderFavoriteButton(item, 'on_this_day', isFavorite, isJustFavorited)}
          </div>
          <div class="buehne__seite" data-lande style="--i:1">
            <div class="tableau">
              <span class="tableau__fahne etikett">Damals</span>
              <p class="heute-aufgabe">${escapeHtml(item.eventPlaceholder)}</p>
              <div class="zettel heute-zettel" style="--dreh:1.4deg">
                <p class="zettel__text">${escapeHtml(item.questionPlaceholder)}</p>
                <span class="zettel__fuss">Frag das heute jemanden</span>
              </div>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  function renderDailyTop3Section(vm, recentAnim, isCommentOpen) {
    const item = vm.dailyTop3;
    const notes = vm.dailyTop3Notes || ['', '', ''];
    const favoriteRecord = vm.favorites[item.id] || null;
    const isFavorite = Boolean(favoriteRecord);
    const savedComment =
      (favoriteRecord && typeof favoriteRecord.comment === 'string'
        ? favoriteRecord.comment
        : '') || '';
    const isJustFavorited =
      isFavorite &&
      recentAnim &&
      recentAnim.target === 'favorite' &&
      recentAnim.itemId === item.id;
    const commentRegionId = `top3-comment-${item.id.replace(/[^a-zA-Z0-9_-]/g, '_')}`;
    const farben = ['gold', 'silber', 'bronze'];

    const noteInputsHtml = [0, 1, 2]
      .map((rankIndex) => {
        const rankNum = rankIndex + 1;
        return `
          <label class="top3-zeile">
            <span class="medaille" style="--m:var(--${farben[rankIndex]})" aria-hidden="true">${rankNum}</span>
            <input
              type="text"
              class="top3-eingabe"
              data-top3-note-item="${escapeHtml(item.id)}"
              data-top3-rank="${rankIndex}"
              value="${escapeHtml(notes[rankIndex] || '')}"
              placeholder="Platz ${rankNum} …"
              aria-label="Platz ${rankNum} für die tägliche Top 3"
              maxlength="120"
              autocomplete="off"
            />
          </label>
        `;
      })
      .join('');

    const medaillenFuss = `<ol class="medaillen">${farben
      .map((f, i) => `<li><span class="medaille" style="--m:var(--${f})">${i + 1}</span></li>`)
      .join('')}</ol>`;

    return `
      <section class="heute-block" id="heute-top3" aria-labelledby="section-daily-top3-heading">
        ${abschnittKopf('section-daily-top3-heading', 'Tägliche Top 3', 'Ein Thema, drei Plätze. Leg dich fest, bevor du die anderen fragst.')}

        <div class="buehne heute-buehne">
          <div class="buehne__karte kartenplatz" data-lande style="--wurf:-5deg">
            ${heuteKarte({
              nr: 4,
              farbe: HEUTE_FARBE.top3,
              zeichen: zeichen('top3'),
              titel: 'Kulturgut',
              text: item.topic,
              fuss: medaillenFuss,
            })}
            ${renderFavoriteButton(item, 'daily_top3', isFavorite, isJustFavorited, {
              itemTitle: item.topic,
              labelOn: 'Aus Gespeichert entfernen',
              labelOff: 'Top 3 speichern',
              titleOn: 'Gespeichert (inkl. deiner Top 3)',
              titleOff: 'Top 3 speichern',
            })}
          </div>
          <div class="buehne__seite" data-lande style="--i:1">
            <div class="tableau">
              <span class="tableau__fahne etikett">Dein Zug</span>
              <h3>Was steht bei dir auf dem Treppchen?</h3>
              <p>${escapeHtml(item.hint)}</p>

              <div class="zettel heute-zettel top3-zettel" aria-label="Deine Vorbereitung">
                ${noteInputsHtml}
              </div>

              ${
                isFavorite
                  ? `
                    <div class="top3-kommentar">
                      <button
                        type="button"
                        class="knopf knopf--klein knopf--leise top3-kommentar__zug"
                        data-action="toggle-daily-top3-comment"
                        aria-expanded="${isCommentOpen ? 'true' : 'false'}"
                        aria-controls="${escapeHtml(commentRegionId)}"
                      >
                        <span>${savedComment.trim() ? 'Kommentar anzeigen' : 'Kommentar ergänzen'}</span>
                        ${zeichen('unten')}
                      </button>
                      <div
                        id="${escapeHtml(commentRegionId)}"
                        class="zettel heute-zettel top3-kommentar__zettel"
                        style="--dreh:.8deg"
                        ${isCommentOpen ? '' : 'hidden'}
                      >
                        <textarea
                          class="top3-eingabe top3-eingabe--lang"
                          data-top3-comment-item="${escapeHtml(item.id)}"
                          rows="2"
                          maxlength="400"
                          placeholder="Lustige Antworten oder Kommentare aus der Runde …"
                          aria-label="Kommentar zur gespeicherten Top 3"
                        >${escapeHtml(savedComment)}</textarea>
                      </div>
                    </div>
                  `
                  : ''
              }

              <div class="tableau__los">
                <button
                  type="button"
                  class="knopf knopf--tinte"
                  data-action="open-play-top3"
                >
                  <span>Mehr im Spiel</span>
                  ${zeichen('weiter')}
                </button>
                <small>${isFavorite ? 'Gespeichert, samt deiner Top 3.' : 'Der Stern speichert Thema und Plätze.'}</small>
              </div>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  // Kurzes Wort für den Stempel und die große Zeile nach dem Check-in.
  const CHECKIN_WORT = {
    completed: 'Gemacht',
    completed_uncomfortable: 'Mutig',
  };

  function renderDailyChallengeSection(vm, recentAnim) {
    const { levelState, dailyChallenge, todayCheckIn, checkInOptions } = vm;
    const isJustChecked =
      Boolean(todayCheckIn) && recentAnim && recentAnim.target === 'challenge';
    const neuGegeben = recentAnim && recentAnim.target === 'context';
    const maxOver = App.Data.LEVEL_CONFIG.maxOverLevel;
    const maxSub = App.Data.LEVEL_CONFIG.subLevelsPerOverLevel;
    const steps = levelState.stepsPerSubLevel;

    const contextButtonsHtml = vm.dayContextOptions
      .map((option) => {
        const isSelected = option.id === vm.selectedDayContext;
        return `
          <button
            type="button"
            class="wahl"
            data-action="select-context"
            data-context-id="${escapeHtml(option.id)}"
            aria-pressed="${isSelected ? 'true' : 'false'}"
          >
            ${escapeHtml(option.label)}
          </button>
        `;
      })
      .join('');

    // Stufen als kleine Karten (Rundenleiste): geschaffte offen, kommende verdeckt.
    const stufenHtml = Array.from({ length: maxSub }, (_, index) => {
      const stufe = index + 1;
      if (stufe < levelState.subLevel) {
        return `<span class="rundenleiste__k war" data-farbe="${HEUTE_FARBE.challenge}">${zeichen('haken')}</span>`;
      }
      if (stufe === levelState.subLevel) {
        return `<span class="rundenleiste__k jetzt" data-farbe="${HEUTE_FARBE.challenge}"><b>${stufe}</b></span>`;
      }
      return '<span class="rundenleiste__k kommt"></span>';
    }).join('');

    // Der Stein fährt über alle Schritte des Levels (wie auf der Bahn im Punktestand).
    const schritteGesamt = maxSub * steps;
    const schritt = (levelState.subLevel - 1) * steps + levelState.progressInSubLevel;
    const bahnP = Math.max(0, Math.min(100, Math.round((schritt / schritteGesamt) * 1000) / 10));

    const chosenOptionObj = checkInOptions.find(
      (opt) => opt.outcome === todayCheckIn
    );
    const wort = todayCheckIn ? CHECKIN_WORT[todayCheckIn] || 'Pause' : '';

    const checkInButtonsHtml = checkInOptions
      .map((option) => {
        const art =
          option.outcome === 'completed'
            ? 'knopf--gruen'
            : option.outcome === 'completed_uncomfortable'
              ? 'checkin--mut'
              : 'knopf--leise';
        return `
          <button
            type="button"
            class="knopf checkin ${art}"
            data-action="challenge-checkin"
            data-outcome="${escapeHtml(option.outcome)}"
            data-ton="tock"
          >
            <span class="checkin__titel">${escapeHtml(option.label)}</span>
            <small class="checkin__hinweis">${escapeHtml(option.hint)}</small>
          </button>
        `;
      })
      .join('');

    const radarFocusText =
      dailyChallenge.radarFocusPlaceholder ||
      (vm.radar && vm.radar.observationFocusPlaceholder) ||
      '';
    const radarHookText =
      dailyChallenge.radarHookPlaceholder ||
      (vm.radar && vm.radar.conversationHookPlaceholder) ||
      '';

    const tableauHtml = chosenOptionObj
      ? `
        <div class="tableau">
          <span class="tableau__fahne etikett">Eingeloggt</span>
          <p class="tableau__gross">${escapeHtml(wort)}.</p>
          <div class="tableau__zeile">${escapeHtml(chosenOptionObj.label)} · ${escapeHtml(chosenOptionObj.hint)}</div>
          <p>Morgen liegt hier die nächste Karte.</p>
        </div>`
      : `
        <div class="tableau">
          <span class="tableau__fahne etikett">Dein Zug</span>
          <p class="heute-aufgabe">${escapeHtml(dailyChallenge.descriptionPlaceholder)}</p>
          ${
            radarFocusText || radarHookText
              ? `
                <div class="zettel heute-zettel heute-radar-zettel" style="--dreh:-1deg">
                  ${radarFocusText ? `<p class="heute-radar-fokus">${escapeHtml(radarFocusText)}</p>` : ''}
                  ${radarHookText ? `<p class="zettel__text">${escapeHtml(radarHookText)}</p>` : ''}
                  <span class="zettel__fuss">Tages-Radar · Worauf du heute achtest</span>
                </div>
              `
              : ''
          }
          <div class="regel regel--kasten heute-mindset">
            <span class="etikett">Mindset</span>
            <p>${escapeHtml(dailyChallenge.mindsetTipPlaceholder)}</p>
          </div>
          <h3 class="heute-frage">Wie lief’s?</h3>
          <div class="checkins">
            ${checkInButtonsHtml}
          </div>
        </div>`;

    return `
      <section class="heute-block" id="heute-challenge" aria-labelledby="section-challenge-heading">
        ${abschnittKopf('section-challenge-heading', 'Daily Challenge', 'Deine Tagesaufgabe samt Beobachtungsfokus – sag, wo du heute bist, dann passt die Karte.')}

        <div class="filter heute-kontext" data-lande>
          <div class="filter__gruppe" role="group" aria-label="Tageskontext wählen">
            <span class="etikett">Heute bin ich</span>
            ${contextButtonsHtml}
          </div>
        </div>

        <div class="buehne heute-buehne ${todayCheckIn ? 'ist-fertig' : ''}">
          <div class="buehne__karte kartenplatz" data-lande style="--wurf:4deg">
            ${heuteKarte({
              nr: 4,
              farbe: HEUTE_FARBE.challenge,
              zeichen: zeichen('leiter'),
              titel: 'Daily Challenge',
              text: dailyChallenge.titlePlaceholder,
              fuss: `<span class="kf__klein">Level ${levelState.overLevel} · Stufe ${levelState.subLevel}</span>`,
              stempel: todayCheckIn ? heuteStempel(wort, isJustChecked) : '',
              klasse: neuGegeben ? 'heute-gegeben' : '',
            })}
          </div>
          <div class="buehne__seite" data-lande style="--i:1">
            ${tableauHtml}
          </div>
        </div>

        <div class="heute-stand" data-lande aria-label="Dein Stand">
          <span class="tableau__fahne etikett">Dein Stand</span>
          <div class="rundenleiste">
            <div class="rundenleiste__karten" aria-hidden="true">${stufenHtml}</div>
            <div class="rundenleiste__text">
              <strong>Level ${levelState.overLevel} von ${maxOver}</strong>
              <span class="etikett">Stufe ${levelState.subLevel} von ${maxSub}</span>
            </div>
          </div>
          <div class="heute-bahn">
            <div
              class="rang__bahn"
              data-bahn
              data-c="${HEUTE_FARBE.challenge}"
              style="--tick:${(100 / schritteGesamt).toFixed(3)}%;--p:${bahnP}%"
              role="progressbar"
              aria-label="Fortschritt in Level ${levelState.overLevel}"
              aria-valuemin="0"
              aria-valuemax="${schritteGesamt}"
              aria-valuenow="${schritt}"
            >
              <i class="rang__fuell"></i>
              <i class="stein" data-c="${HEUTE_FARBE.challenge}"><span>${levelState.overLevel}</span></i>
            </div>
            <span class="etikett">Schritt ${levelState.progressInSubLevel} von ${steps} · Gesamt ${levelState.totalProgress}</span>
          </div>
          <div class="heute-pillen" aria-label="Serie und Mut-Badges">
            <span class="pille pille--erkannt" title="Aktuelle Serie">${levelState.streak === 1 ? 'Tag Serie' : 'Tage Serie'}<b>${levelState.streak}</b></span>
            <span class="pille pille--getaeuscht" title="Mut-Badges">Mut<b>${levelState.courageBadges}</b></span>
          </div>
        </div>
      </section>
    `;
  }

  function renderFocusSkillSection(vm, recentAnim) {
    const skill = vm.focusSkill;
    const isCompleted = vm.focusSkillCompleted;
    const isJustChecked =
      isCompleted && recentAnim && recentAnim.target === 'skill';

    return `
      <section class="heute-block" id="heute-skill" aria-labelledby="section-skill-heading">
        ${abschnittKopf('section-skill-heading', 'Fokus-Skill', 'Eine Übung, die du im Hinterkopf behältst und nebenbei trainierst.')}

        <div class="buehne heute-buehne heute-buehne--kompakt ${isCompleted ? 'ist-fertig' : ''}">
          <div class="buehne__karte kartenplatz" data-lande style="--wurf:-3deg">
            ${heuteKarte({
              nr: 6,
              farbe: HEUTE_FARBE.skill,
              zeichen: HEUTE_ZEICHEN.skill,
              titel: skill.skillNamePlaceholder,
              text: skill.exerciseTitlePlaceholder,
              fuss: `<span class="kf__klein">Stufe ${escapeHtml(skill.skillStage)}</span>`,
              stempel: isCompleted ? heuteStempel('Geübt', isJustChecked) : '',
            })}
          </div>
          <div class="buehne__seite" data-lande style="--i:1">
            <div class="tableau">
              <span class="tableau__fahne etikett">${isCompleted ? 'Abgehakt' : 'Deine Übung'}</span>
              <p class="heute-aufgabe">${escapeHtml(skill.exerciseDescriptionPlaceholder)}</p>
              <div class="tableau__los">
                <button
                  type="button"
                  class="knopf ${isCompleted ? 'knopf--gruen' : 'knopf--tinte'} ${isJustChecked ? 'ist-neu' : ''}"
                  data-action="toggle-skill"
                  aria-pressed="${isCompleted ? 'true' : 'false'}"
                >
                  ${isCompleted ? zeichen('haken') : KREIS_LEER}
                  <span>${isCompleted ? 'Abgehakt' : 'Übung abhaken'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  function renderDevControls(state) {
    return `
      <details class="dev-controls">
        <summary class="etikett">Test-Steuerung</summary>
        <div class="dev-controls-body">
          <button type="button" class="btn knopf knopf--klein knopf--leise" data-action="dev-prev-day">
            ${zeichen('links')}<span>Vortag</span>
          </button>
          <button type="button" class="btn knopf knopf--klein knopf--leise" data-action="dev-today">
            Heute
          </button>
          <button type="button" class="btn knopf knopf--klein knopf--leise" data-action="dev-next-day">
            <span>Nächster Tag</span>${zeichen('rechts')}
          </button>
          <button type="button" class="btn knopf knopf--klein knopf--leise" data-action="dev-clear-today-checkin">
            Heutigen Check-in freigeben
          </button>
          <button type="button" class="btn knopf knopf--klein knopf--leise" data-action="dev-reset-all">
            Zustand zurücksetzen
          </button>
          <span class="section-meta etikett">
            Favoriten: ${Object.keys(state.favorites).length}
          </span>
        </div>
      </details>
    `;
  }

  /* ===== Theme-Steuerung & Bootstrap ===== */

  function renderThemeButton(themeToggleBtn, theme) {
    if (!themeToggleBtn) return;
    const isDark = theme === 'dark';
    // Münze aus dem Designsystem: Sonne und Mond liegen beide drin, das CSS zeigt die passende Seite.
    const Z = root.IMPULS_ZEICHEN || {};
    themeToggleBtn.innerHTML = `<span class="ausgabe__muenze">${Z.sonne || ICONS.sun}${Z.mond || ICONS.moon}</span><span class="ausgabe__text">${isDark ? 'Nacht' : 'Tag'}</span>`;
    themeToggleBtn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
    themeToggleBtn.setAttribute(
      'aria-label',
      isDark ? 'In helles Design wechseln' : 'In dunkles Design wechseln'
    );
  }

  function renderSettingsModal(settings, currentTheme, playedCount) {
    const timerOptions = [30, 60, 90];
    const startTabOptions = [
      { id: 'last', label: 'Zuletzt' },
      { id: 'heute', label: 'Heute' },
      { id: 'spielen', label: 'Spielen' },
    ];

    const timerSegmentsHtml = timerOptions
      .map((sec) => {
        const isActive = settings.advocatusTimerSeconds === sec;
        return `
          <button
            type="button"
            class="settings-seg-btn wahl ${isActive ? 'is-active' : ''}"
            data-settings-action="set-timer-seconds"
            data-value="${sec}"
            aria-pressed="${isActive ? 'true' : 'false'}"
          >
            ${sec} s
          </button>
        `;
      })
      .join('');

    const startTabSegmentsHtml = startTabOptions
      .map((opt) => {
        const isActive = settings.startTab === opt.id;
        return `
          <button
            type="button"
            class="settings-seg-btn wahl ${isActive ? 'is-active' : ''}"
            data-settings-action="set-start-tab"
            data-value="${opt.id}"
            aria-pressed="${isActive ? 'true' : 'false'}"
          >
            ${escapeHtml(opt.label)}
          </button>
        `;
      })
      .join('');

    const playedCountLabel =
      playedCount === 1
        ? '1 gespielte Karte gespeichert'
        : `${playedCount} gespielte Karten gespeichert`;

    return `
      <div
        class="settings-backdrop"
        data-settings-action="close-backdrop"
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-modal-title"
      >
        <div class="settings-dialog">
          <div class="settings-dialog-header">
            <span class="settings-zeichen" aria-hidden="true">${zeichen('rad')}</span>
            <div>
              <span class="settings-eyebrow etikett">Anwendung</span>
              <h2 id="settings-modal-title" class="settings-title">Einstellungen</h2>
            </div>
            <button
              type="button"
              class="settings-close-btn knopf knopf--rund knopf--klein knopf--leise"
              data-settings-action="close"
              aria-label="Einstellungen schließen"
            >
              ${zeichen('kreuz')}
            </button>
          </div>

          <div class="settings-body">
            <section class="settings-group" aria-labelledby="settings-group-play">
              <h3 id="settings-group-play" class="settings-group-title etikett">Spielen</h3>

              <div class="settings-row">
                <div class="settings-row-info">
                  <span class="settings-row-label" id="setting-hide-played-label">
                    Bereits gespielte Karten ausblenden
                  </span>
                  <p class="settings-row-desc">
                    Gespielte Karten werden gemerkt und in künftigen Runden nicht erneut angezeigt.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked="${settings.hidePlayedCards ? 'true' : 'false'}"
                  aria-labelledby="setting-hide-played-label"
                  class="settings-switch ${settings.hidePlayedCards ? 'is-on' : ''}"
                  data-settings-action="toggle-hide-played"
                >
                  <span class="settings-switch-thumb" aria-hidden="true"></span>
                </button>
              </div>

              <div class="settings-row">
                <div class="settings-row-info">
                  <span class="settings-row-label">Gespielte Karten-Verlauf</span>
                  <p class="settings-row-desc">${escapeHtml(playedCountLabel)}</p>
                </div>
                <button
                  type="button"
                  class="settings-action-btn knopf knopf--klein knopf--leise"
                  data-settings-action="reset-played-cards"
                  ${playedCount === 0 ? 'disabled' : ''}
                >
                  ${zeichen('mischen')}
                  <span>Zurücksetzen</span>
                </button>
              </div>

              <div class="settings-row settings-row--stacked">
                <div class="settings-row-info">
                  <span class="settings-row-label">Timer-Dauer (Pflichtverteidiger)</span>
                  <p class="settings-row-desc">
                    Countdown-Länge für spontane Plädoyers.
                  </p>
                </div>
                <div class="settings-segmented" role="group" aria-label="Timer-Dauer wählen">
                  ${timerSegmentsHtml}
                </div>
              </div>
            </section>

            <section class="settings-group" aria-labelledby="settings-group-appearance">
              <h3 id="settings-group-appearance" class="settings-group-title etikett">Darstellung</h3>

              <div class="settings-row settings-row--stacked">
                <div class="settings-row-info">
                  <span class="settings-row-label">Tag oder Nacht</span>
                  <p class="settings-row-desc">
                    Nachts wird der Raum dunkel – die Karten bleiben Karten.
                  </p>
                </div>
                <div class="settings-segmented" role="group" aria-label="Farbschema wählen">
                  <button
                    type="button"
                    class="settings-seg-btn wahl ${currentTheme === 'light' ? 'is-active' : ''}"
                    data-settings-action="set-theme"
                    data-value="light"
                    aria-pressed="${currentTheme === 'light' ? 'true' : 'false'}"
                  >
                    ${zeichen('sonne')}
                    <span>Tag</span>
                  </button>
                  <button
                    type="button"
                    class="settings-seg-btn wahl ${currentTheme === 'dark' ? 'is-active' : ''}"
                    data-settings-action="set-theme"
                    data-value="dark"
                    aria-pressed="${currentTheme === 'dark' ? 'true' : 'false'}"
                  >
                    ${zeichen('mond')}
                    <span>Nacht</span>
                  </button>
                </div>
              </div>

              <div class="settings-row">
                <div class="settings-row-info">
                  <span class="settings-row-label" id="setting-animations-label">
                    Animationen
                  </span>
                  <p class="settings-row-desc">
                    Karten landen, federn und drehen sich um. Aus: alles steht sofort still.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked="${settings.animationsEnabled ? 'true' : 'false'}"
                  aria-labelledby="setting-animations-label"
                  class="settings-switch ${settings.animationsEnabled ? 'is-on' : ''}"
                  data-settings-action="toggle-animations"
                >
                  <span class="settings-switch-thumb" aria-hidden="true"></span>
                </button>
              </div>
            </section>

            <section class="settings-group" aria-labelledby="settings-group-audio">
              <h3 id="settings-group-audio" class="settings-group-title etikett">Audio</h3>

              <div class="settings-row">
                <div class="settings-row-info">
                  <span class="settings-row-label" id="setting-music-label">
                    Hintergrundmusik
                  </span>
                  <p class="settings-row-desc">
                    Auf „Heute“ immer still. Auf „Spielen“ sanftes Stöbern, in der Lobby Vorfreude und im Spiel tiefer Fokus.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked="${settings.musicEnabled ? 'true' : 'false'}"
                  aria-labelledby="setting-music-label"
                  class="settings-switch ${settings.musicEnabled ? 'is-on' : ''}"
                  data-settings-action="toggle-music"
                >
                  <span class="settings-switch-thumb" aria-hidden="true"></span>
                </button>
              </div>

              <div class="settings-row settings-row--stacked">
                <div class="settings-row-info">
                  <span class="settings-row-label">
                    Musik-Lautstärke (<span data-music-volume-value>${settings.musicVolume}</span> %)
                  </span>
                  <p class="settings-row-desc">
                    Regelt die Hintergrundmusik unabhängig von Klick- und Auflösungs-Effekten.
                  </p>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value="${settings.musicVolume}"
                  aria-label="Musik-Lautstärke"
                  data-settings-input="music-volume"
                  ${settings.musicEnabled ? '' : 'disabled'}
                  style="width:100%;accent-color:var(--kobalt);cursor:pointer;"
                />
              </div>
            </section>

            <section class="settings-group" aria-labelledby="settings-group-general">
              <h3 id="settings-group-general" class="settings-group-title etikett">Allgemein</h3>

              <div class="settings-row settings-row--stacked">
                <div class="settings-row-info">
                  <span class="settings-row-label">Startansicht</span>
                  <p class="settings-row-desc">
                    Welcher Bereich beim Öffnen der App zuerst gezeigt wird.
                  </p>
                </div>
                <div class="settings-segmented" role="group" aria-label="Startansicht wählen">
                  ${startTabSegmentsHtml}
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    `;
  }

  function bootstrap() {
    const container = document.getElementById('app');
    const headerEl = document.querySelector('.app-header');
    const themeToggleBtn = document.getElementById('theme-toggle');
    const settingsToggleBtn = document.getElementById('settings-toggle');
    const settingsModalRoot = document.getElementById('settings-modal-root');
    if (!container) return;

    let state = App.Storage.loadState();
    let activeMobileSocialLevel = App.Data.SOCIAL_LEVELS[0].id;
    let flippedStarterIds = {};
    // „Heute“ landet einmal je Besuch des Reiters, nicht bei jedem Klick.
    let heuteLandet = true;
    // Letzter Stand der Bahn, damit der Stein beim Check-in losfährt statt zu springen.
    let letzteBahn = null;
    let expandedDailyTop3CommentId = null;
    let currentTheme = App.Storage.loadTheme();
    let appSettings = App.Storage.loadSettings();
    let isSettingsOpen = false;
    let recentAnimation = null;

    function syncAnimationsAttr() {
      document.documentElement.setAttribute(
        'data-animations',
        appSettings.animationsEnabled ? 'on' : 'off'
      );
    }

    function syncAmbientSettings() {
      if (!App.AmbientAudio) return;
      if (typeof App.AmbientAudio.setEnabled === 'function') {
        App.AmbientAudio.setEnabled(appSettings.musicEnabled);
      }
      if (typeof App.AmbientAudio.setVolume === 'function') {
        App.AmbientAudio.setVolume(appSettings.musicVolume);
      }
    }

    syncAnimationsAttr();
    syncAmbientSettings();

    const initialTab =
      appSettings.startTab === 'heute' || appSettings.startTab === 'spielen'
        ? appSettings.startTab
        : App.PlayStorage
          ? App.PlayStorage.loadActiveTab()
          : 'heute';
    let activeTab = initialTab;

    if (headerEl) {
      const syncHeaderScroll = () => {
        if (activeTab === 'spielen') {
          headerEl.classList.add('is-scrolled');
        } else {
          headerEl.classList.toggle('is-scrolled', root.scrollY > 72);
        }
      };
      root.addEventListener('scroll', syncHeaderScroll, { passive: true });
      syncHeaderScroll();
    }

    function applyTheme(nextTheme, origin) {
      if (nextTheme !== 'light' && nextTheme !== 'dark') return;
      const switchTheme = () => {
        currentTheme = nextTheme;
        document.documentElement.setAttribute('data-theme', currentTheme);
        App.Storage.saveTheme(currentTheme);
        renderThemeButton(themeToggleBtn, currentTheme);
        if (isSettingsOpen) {
          renderSettings();
        }
      };
      // Übergang (Kreis von der Münze aus) liefert das Design in src/design-rahmen.js.
      if (typeof window.IMPULS_WECHSLE_AUSGABE === 'function') {
        window.IMPULS_WECHSLE_AUSGABE(switchTheme, origin);
      } else {
        switchTheme();
      }
    }

    function renderSettings() {
      if (!settingsModalRoot) return;
      if (settingsToggleBtn) {
        settingsToggleBtn.setAttribute(
          'aria-expanded',
          isSettingsOpen ? 'true' : 'false'
        );
        settingsToggleBtn.classList.toggle('is-active', isSettingsOpen);
      }

      if (!isSettingsOpen) {
        settingsModalRoot.innerHTML = '';
        return;
      }

      const playedCount = playController
        ? playController.getPlayedCardCount()
        : Object.keys(
            App.PlayStorage ? App.PlayStorage.loadPlayedCardIds() : {}
          ).length;

      settingsModalRoot.innerHTML = renderSettingsModal(
        appSettings,
        currentTheme,
        playedCount
      );
    }

    function openSettings() {
      if (isSettingsOpen) return;
      isSettingsOpen = true;
      renderSettings();
      if (settingsModalRoot) {
        const closeBtn = settingsModalRoot.querySelector('.settings-close-btn');
        if (closeBtn) closeBtn.focus();
      }
    }

    function closeSettings() {
      if (!isSettingsOpen) return;
      isSettingsOpen = false;
      renderSettings();
      if (settingsToggleBtn) {
        settingsToggleBtn.focus();
      }
    }

    function updateAppSettings(patch) {
      const prevSettings = appSettings;
      appSettings = App.Storage.saveSettings({
        ...appSettings,
        ...patch,
      });
      syncAnimationsAttr();
      syncAmbientSettings();
      if (playController) {
        playController.onSettingsChanged(prevSettings, appSettings);
      }
      if (isSettingsOpen) {
        renderSettings();
      }
    }

    const playController = App.PlayUI
      ? App.PlayUI.createPlayController({
          getContainer: () => container,
          isTabActive: () => activeTab === 'spielen',
          getSettings: () => appSettings,
          onOpenSettings: openSettings,
          onNavigationStateChange: () => syncNavigationLock(),
          onPlayedCardsChanged: () => {
            if (isSettingsOpen) {
              renderSettings();
            }
          },
          getFavorite: (itemId) => (state.favorites && state.favorites[itemId]) || null,
          togglePlayTop3Favorite: (card) => {
            if (!card || !card.id) return null;
            state = App.Logic.toggleFavorite(state, card.id, 'play_top3', {
              title: card.main_text || '',
            });
            App.Storage.saveState(state);
            return state.favorites[card.id] || null;
          },
          setFavoriteTop3Answer: (itemId, rankIndex, value) => {
            state = App.Logic.setFavoriteTop3Answer(
              state,
              itemId,
              rankIndex,
              value
            );
            App.Storage.saveState(state);
          },
          setFavoriteComment: (itemId, comment) => {
            state = App.Logic.setFavoriteComment(state, itemId, comment);
            App.Storage.saveState(state);
          },
        })
      : null;

    document.documentElement.setAttribute('data-theme', currentTheme);
    renderThemeButton(themeToggleBtn, currentTheme);

    if (themeToggleBtn) {
      themeToggleBtn.addEventListener('click', () => {
        applyTheme(currentTheme === 'dark' ? 'light' : 'dark', themeToggleBtn);
      });
    }

    if (settingsToggleBtn) {
      settingsToggleBtn.addEventListener('click', () => {
        if (isSettingsOpen) {
          closeSettings();
        } else {
          openSettings();
        }
      });
    }

    if (settingsModalRoot) {
      settingsModalRoot.addEventListener('click', (event) => {
        if (!(event.target instanceof Element)) return;

        if (event.target.matches('[data-settings-action="close-backdrop"]')) {
          closeSettings();
          return;
        }

        const target = event.target.closest('[data-settings-action]');
        if (!target) return;

        const action = target.getAttribute('data-settings-action');

        switch (action) {
          case 'close':
            closeSettings();
            break;
          case 'toggle-hide-played':
            updateAppSettings({
              hidePlayedCards: !appSettings.hidePlayedCards,
            });
            break;
          case 'toggle-animations':
            updateAppSettings({
              animationsEnabled: !appSettings.animationsEnabled,
            });
            break;
          case 'toggle-music':
            updateAppSettings({
              musicEnabled: !appSettings.musicEnabled,
            });
            break;
          case 'reset-played-cards':
            if (playController) {
              playController.resetAllPlayedCards();
            } else if (App.PlayStorage) {
              App.PlayStorage.clearPlayedCardIds();
            }
            renderSettings();
            break;
          case 'set-timer-seconds': {
            const val = Number(target.getAttribute('data-value'));
            if ([30, 60, 90].includes(val)) {
              updateAppSettings({ advocatusTimerSeconds: val });
            }
            break;
          }
          case 'set-theme': {
            const val = target.getAttribute('data-value');
            if (val === 'light' || val === 'dark') {
              applyTheme(val, target);
            }
            break;
          }
          case 'set-start-tab': {
            const val = target.getAttribute('data-value');
            if (val === 'last' || val === 'heute' || val === 'spielen') {
              updateAppSettings({ startTab: val });
            }
            break;
          }
          default:
            break;
        }
      });

      settingsModalRoot.addEventListener('input', (event) => {
        if (!(event.target instanceof HTMLInputElement)) return;
        if (event.target.getAttribute('data-settings-input') === 'music-volume') {
          const val = Math.max(0, Math.min(100, Math.round(Number(event.target.value) || 0)));
          const labelEl = settingsModalRoot.querySelector('[data-music-volume-value]');
          if (labelEl) labelEl.textContent = String(val);
          appSettings = App.Storage.saveSettings({
            ...appSettings,
            musicVolume: val,
          });
          syncAmbientSettings();
        }
      });
    }

    function syncNavigationUI() {
      const navButtons = document.querySelectorAll('[data-nav-tab]');
      navButtons.forEach((btn) => {
        const tabId = btn.getAttribute('data-nav-tab');
        const isActive = tabId === activeTab;
        btn.classList.toggle('is-active', isActive);
        if (isActive) {
          btn.setAttribute('aria-current', 'page');
        } else {
          btn.removeAttribute('aria-current');
        }
      });

      syncNavigationLock();

      document.body.setAttribute('data-active-tab', activeTab);
      document.title =
        activeTab === 'spielen' ? 'Convori – Spielen' : 'Convori – Heute';

      if (headerEl) {
        if (activeTab === 'spielen') {
          headerEl.classList.add('is-scrolled');
        } else {
          headerEl.classList.toggle('is-scrolled', root.scrollY > 72);
        }
      }
    }

    // Navigationssperre: Während einer laufenden Lobby-Runde bleibt „Spielen“ aktiv.
    function isNavigationLocked() {
      return activeTab === 'spielen' && Boolean(playController && playController.isNavigationLocked());
    }

    // Gesperrte Reiter bleiben fokussierbar (aria-disabled statt disabled),
    // damit ein Klick den Hinweis-Toast auslösen kann.
    function syncNavigationLock() {
      const locked = isNavigationLocked();
      document.querySelectorAll('[data-nav-tab]').forEach((btn) => {
        const isLocked = locked && btn.getAttribute('data-nav-tab') !== activeTab;
        btn.classList.toggle('is-locked', isLocked);
        if (isLocked) {
          btn.setAttribute('aria-disabled', 'true');
          btn.setAttribute('title', 'Gesperrt, solange die Runde läuft');
        } else {
          btn.removeAttribute('aria-disabled');
          btn.removeAttribute('title');
        }
      });
    }

    function setActiveTab(nextTab) {
      if (nextTab !== 'heute' && nextTab !== 'spielen') return;
      if (nextTab === activeTab) return;
      if (isNavigationLocked()) {
        playController.showNotice('Die Runde läuft noch – „Heute“ ist danach wieder erreichbar.');
        return;
      }
      if (activeTab === 'spielen' && playController) {
        playController.onDeactivate();
      }
      activeTab = nextTab;
      if (App.PlayStorage) {
        App.PlayStorage.saveActiveTab(activeTab);
      }
      window.scrollTo({ top: 0, behavior: 'instant' });
      heuteLandet = true;
      render();
    }

    document.querySelectorAll('[data-nav-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tabId = btn.getAttribute('data-nav-tab');
        setActiveTab(tabId);
      });
    });

    /** Offene Laschen brauchen Platz unter der Karte (wie im Mockup: Höhe der Lasche minus Überstand). */
    function syncLaschen() {
      container.querySelectorAll('.kartenplatz > .lasche').forEach((lasche) => {
        const platz = lasche.parentElement;
        const offen = lasche.getAttribute('aria-expanded') === 'true';
        platz.style.marginBottom = offen ? `${lasche.offsetHeight - 16}px` : '';
      });
    }

    function render() {
      syncNavigationUI();

      if (activeTab === 'spielen' && playController) {
        container.className = 'play-container';
        playController.render();
        return;
      }

      if (App.AmbientAudio && typeof App.AmbientAudio.setPhase === 'function') {
        App.AmbientAudio.setPhase('heute');
      }

      const landet = heuteLandet && appSettings.animationsEnabled;
      heuteLandet = false;
      container.className = `today-container${landet ? ' ist-da' : ''}`;
      const vm = App.Logic.getTodayViewModel(state);
      const anim = appSettings.animationsEnabled ? recentAnimation : null;
      recentAnimation = null;
      const isDailyTop3CommentOpen =
        expandedDailyTop3CommentId === vm.dailyTop3.id;

      container.innerHTML = [
        renderMasthead(vm),
        renderConversationStartersSection(
          vm,
          activeMobileSocialLevel,
          anim,
          flippedStarterIds
        ),
        renderDailyChallengeSection(vm, anim),
        renderOnThisDaySection(vm, anim),
        renderFocusSkillSection(vm, anim),
        renderDevControls(state),
      ].join('');

      syncLaschen();

      // Der Stein auf der Bahn fährt vom alten Stand zum neuen.
      const bahn = container.querySelector('[data-bahn]');
      if (bahn) {
        const neu = bahn.style.getPropertyValue('--p');
        if (anim && letzteBahn !== null && letzteBahn !== neu) {
          bahn.style.setProperty('--p', letzteBahn);
          void bahn.offsetWidth;
          bahn.style.setProperty('--p', neu);
        }
        letzteBahn = neu;
      }

      if (landet) {
        // Danach landet nichts mehr neu, was später ausgetauscht wird.
        root.setTimeout(() => {
          if (activeTab === 'heute') container.classList.remove('ist-da');
        }, 2400);
      }
    }

    function updateState(nextState) {
      if (nextState === state) return;
      state = nextState;
      App.Storage.saveState(state);
      render();
    }

    container.addEventListener('click', (event) => {
      if (activeTab === 'spielen' && playController) {
        if (playController.handleClick(event)) return;
      }

      if (!(event.target instanceof Element)) return;
      const target = event.target.closest('button[data-action]');
      if (!target) return;

      const action = target.getAttribute('data-action');

      switch (action) {
        case 'select-context': {
          const contextId = target.getAttribute('data-context-id');
          if (contextId !== state.selectedDayContext) {
            // Die neue Challenge-Karte wird gegeben.
            recentAnimation = { target: 'context' };
          }
          updateState(App.Logic.setDayContext(state, contextId));
          break;
        }
        case 'select-mobile-level': {
          const socialLevel = target.getAttribute('data-social-level');
          if (socialLevel && socialLevel !== activeMobileSocialLevel) {
            activeMobileSocialLevel = socialLevel;
            render();
          }
          break;
        }
        case 'toggle-followup': {
          // Ohne Neuzeichnen: Nur so fährt die Lasche mit ihrer Bewegung heraus.
          const starterId = target.getAttribute('data-starter-id');
          state = App.Logic.toggleFollowUpExpanded(state, starterId);
          App.Storage.saveState(state);
          // Es ist immer nur eine Lasche gezogen.
          container.querySelectorAll('.lasche[data-starter-id]').forEach((lasche) => {
            const id = lasche.getAttribute('data-starter-id');
            lasche.setAttribute(
              'aria-expanded',
              state.expandedFollowUps[id] ? 'true' : 'false'
            );
          });
          syncLaschen();
          break;
        }
        case 'flip-starter-note': {
          // Ohne Neuzeichnen: Nur so dreht die Karte flüssig um 180° in 3D.
          const starterId = target.getAttribute('data-starter-id');
          if (!starterId) break;
          const nextFlipped = !flippedStarterIds[starterId];
          flippedStarterIds[starterId] = nextFlipped;
          const cardEl = container.querySelector(
            `.karte[data-starter-card="${CSS.escape(starterId)}"]`
          );
          if (cardEl) {
            cardEl.classList.toggle('ist-verdeckt', nextFlipped);
            const frontBtn = cardEl.querySelector(
              '.notiz-dreh-btn[data-starter-id]'
            );
            if (frontBtn) {
              frontBtn.setAttribute(
                'aria-pressed',
                nextFlipped ? 'true' : 'false'
              );
            }
            if (nextFlipped) {
              const field = cardEl.querySelector('textarea.notiz-feld');
              if (field instanceof HTMLTextAreaElement) {
                root.setTimeout(() => field.focus(), 220);
              }
            }
          }
          break;
        }
        case 'heute-sprung': {
          const ziel = document.getElementById(target.getAttribute('data-ziel') || '');
          if (ziel) {
            ziel.scrollIntoView({
              behavior: appSettings.animationsEnabled ? 'smooth' : 'auto',
              block: 'start',
            });
          }
          break;
        }
        case 'toggle-favorite': {
          const itemId = target.getAttribute('data-item-id');
          const sourceType = target.getAttribute('data-source-type');
          const itemTitle = target.getAttribute('data-item-title') || '';
          const wasFavorite = Boolean(itemId && state.favorites[itemId]);
          if (itemId && !wasFavorite) {
            recentAnimation = { target: 'favorite', itemId };
          }
          if (wasFavorite && expandedDailyTop3CommentId === itemId) {
            expandedDailyTop3CommentId = null;
          }
          updateState(
            App.Logic.toggleFavorite(
              state,
              itemId,
              sourceType,
              itemTitle ? { title: itemTitle } : undefined
            )
          );
          break;
        }
        case 'toggle-daily-top3-comment': {
          const vm = App.Logic.getTodayViewModel(state);
          const id = vm.dailyTop3.id;
          expandedDailyTop3CommentId =
            expandedDailyTop3CommentId === id ? null : id;
          render();
          break;
        }
        case 'open-play-top3': {
          if (playController && typeof playController.selectFormat === 'function') {
            playController.selectFormat('nischen_top_3');
          }
          setActiveTab('spielen');
          break;
        }
        case 'toggle-radar': {
          if (!state.completedRadarByDate[state.activeDateIso]) {
            recentAnimation = { target: 'radar' };
          }
          updateState(App.Logic.toggleDailyRadarCompleted(state));
          break;
        }
        case 'challenge-checkin': {
          const outcome = target.getAttribute('data-outcome');
          if (!state.checkInByDate[state.activeDateIso]) {
            recentAnimation = { target: 'challenge' };
          }
          updateState(App.Logic.applyChallengeCheckIn(state, outcome));
          break;
        }
        case 'toggle-skill': {
          const skillId = state.focusSkill.activeSkill.id;
          if (!state.focusSkill.completedExerciseIds[skillId]) {
            recentAnimation = { target: 'skill' };
          }
          updateState(App.Logic.toggleFocusSkillCompleted(state));
          break;
        }
        case 'dev-prev-day':
        case 'dev-next-day': {
          const delta = action === 'dev-next-day' ? 1 : -1;
          const [y, m, d] = state.activeDateIso.split('-').map(Number);
          const shifted = new Date(y, m - 1, d + delta);
          const nextIso = App.Logic.getDateParts(shifted).isoDate;
          flippedStarterIds = {};
          updateState({
            ...state,
            activeDateIso: nextIso,
            expandedFollowUps: {},
          });
          break;
        }
        case 'dev-today': {
          flippedStarterIds = {};
          updateState({
            ...state,
            activeDateIso: App.Logic.getDateParts().isoDate,
            expandedFollowUps: {},
          });
          break;
        }
        case 'dev-clear-today-checkin': {
          const nextCheckIns = { ...state.checkInByDate };
          delete nextCheckIns[state.activeDateIso];
          updateState({
            ...state,
            checkInByDate: nextCheckIns,
          });
          break;
        }
        case 'dev-reset-all': {
          flippedStarterIds = {};
          state = App.Storage.resetState();
          render();
          break;
        }
        default:
          break;
      }
    });

    container.addEventListener('input', (event) => {
      if (activeTab === 'spielen' && playController) {
        if (typeof playController.handleInput === 'function') {
          playController.handleInput(event);
        }
        return;
      }

      if (!(event.target instanceof Element)) return;

      const starterNoteField = event.target.closest('[data-starter-note-id]');
      if (starterNoteField instanceof HTMLTextAreaElement) {
        const starterId = starterNoteField.getAttribute('data-starter-note-id');
        state = App.Logic.setStarterNote(
          state,
          starterId,
          starterNoteField.value
        );
        App.Storage.saveState(state);
        const hasNote = starterNoteField.value.trim().length > 0;
        const cardEl = starterNoteField.closest('.karte');
        if (cardEl) {
          const statusEl = cardEl.querySelector('[data-starter-note-status]');
          if (statusEl) {
            statusEl.textContent = hasNote ? 'Gespeichert' : 'Rückseite';
          }
          const frontBtn = cardEl.querySelector('.notiz-dreh-btn');
          if (frontBtn) {
            frontBtn.classList.toggle('hat-notiz', hasNote);
            frontBtn.setAttribute(
              'aria-label',
              hasNote
                ? 'Notiz auf der Rückseite ansehen'
                : 'Karte umdrehen und Notiz hinzufügen'
            );
            const labelSpan = frontBtn.querySelector('.notiz-dreh-btn__text');
            if (labelSpan) {
              labelSpan.textContent = hasNote ? 'Notiz ansehen' : 'Notiz';
            }
          }
        }
        return;
      }

      const noteInput = event.target.closest('[data-top3-note-item]');
      if (noteInput instanceof HTMLInputElement) {
        const itemId = noteInput.getAttribute('data-top3-note-item');
        const rankIndex = Number(noteInput.getAttribute('data-top3-rank'));
        state = App.Logic.setDailyTop3Note(
          state,
          itemId,
          rankIndex,
          noteInput.value
        );
        App.Storage.saveState(state);
        return;
      }

      const commentField = event.target.closest('[data-top3-comment-item]');
      if (commentField instanceof HTMLTextAreaElement) {
        const itemId = commentField.getAttribute('data-top3-comment-item');
        state = App.Logic.setFavoriteComment(state, itemId, commentField.value);
        App.Storage.saveState(state);
      }
    });

    container.addEventListener('change', (event) => {
      if (activeTab === 'spielen' && playController) {
        if (typeof playController.handleChange === 'function') {
          playController.handleChange(event);
        }
      }
    });

    container.addEventListener('submit', (event) => {
      if (activeTab === 'spielen' && playController) {
        playController.handleSubmit(event);
      }
    });

    document.addEventListener('keydown', (event) => {
      if (isSettingsOpen) {
        if (event.key === 'Escape') {
          closeSettings();
        }
        return;
      }
      if (activeTab === 'spielen' && playController) {
        playController.handleKeyDown(event);
      }
    });

    try {
      const params = new URLSearchParams(root.location.search);
      const lobbyParam = params.get('lobby');
      if (lobbyParam && lobbyParam.trim() && playController) {
        activeTab = 'spielen';
        if (App.PlayStorage) {
          App.PlayStorage.saveActiveTab('spielen');
        }
        if (typeof playController.openLobbyJoin === 'function') {
          playController.openLobbyJoin(lobbyParam.trim());
        }
      }
    } catch (_err) {
      // Ignorieren
    }

    render();
  }

  document.addEventListener('DOMContentLoaded', bootstrap);
})(typeof globalThis !== 'undefined' ? globalThis : window);
