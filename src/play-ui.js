/**
 * Hauptreiter „Spielen“: Startseite mit Solo-Vorschau (Held mit Fächer, zehn Stapel,
 * Auslage mit dem Kartenbild des Systems, Filterzeile, Beitritt) nach der Mockup-Szene
 * „start“, dazu der Dialog „Eigene Karte“ und die Hülle der Lobby-Ansicht.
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

  /* ===== Designsystem (design/system/impuls.js): Zeichen und Kartenmaße ===== */

  function zeichen(name) {
    const Z = root.IMPULS_ZEICHEN;
    return (Z && Z[name]) || '';
  }

  /** Zeichen (Kartenfarbe) eines Modus, wie im System unter IMPULS_TEILE.MODUS. */
  function modusZeichen(formatId) {
    const Teile = root.IMPULS_TEILE;
    const modus = Teile && Teile.MODUS[formatId];
    return (modus && zeichen(modus.z)) || '';
  }

  /** Anzahl der App-Karten je Modus (ohne Argument: alle). */
  let appKartenZahl = null;
  function countAppCards(formatId) {
    if (!appKartenZahl) {
      appKartenZahl = { alle: 0 };
      (App.PlayData.APP_CARD_PLACEHOLDERS || []).forEach((c) => {
        appKartenZahl[c.format] = (appKartenZahl[c.format] || 0) + 1;
        appKartenZahl.alle += 1;
      });
    }
    return appKartenZahl[formatId || 'alle'] || 0;
  }

  /* Lobby-Code als Plättchen: Das Eingabefeld liegt unsichtbar über sechs Plättchen,
     die zeigen, was getippt ist (nur Darstellung und Ton; den Wert liest die Lobby). */
  if (root.document && typeof root.document.addEventListener === 'function') {
    root.document.addEventListener('input', (event) => {
      const feld = event.target;
      if (!feld || typeof feld.matches !== 'function' || !feld.matches('.beitritt__feld input')) return;
      const code = String(feld.value || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
      // Das Feld der Startseite trägt nur den Code selbst (wie eingabe im Mockup).
      if (feld.hasAttribute('data-start-code') && feld.value !== code) feld.value = code;
      const vorher = Number(feld.dataset.laenge || 0);
      const ton = root.IMPULS_TON;
      if (ton && code.length > vorher) ton.spiele('taste', 1 + (code.length - 1) * 0.06);
      else if (ton && code.length < vorher) ton.spiele('taste', 0.78);
      feld.dataset.laenge = String(code.length);
      const reihe = feld.closest('.beitritt__feld');
      if (!reihe) return;
      reihe.querySelectorAll('.plaettchen').forEach((p, i) => {
        const zeichenText = code[i] || '';
        if (p.textContent !== zeichenText) {
          p.textContent = zeichenText;
          p.classList.toggle('ist-voll', Boolean(zeichenText));
        }
        p.classList.toggle('ist-dran', i === code.length);
      });
    });
  }

  /* Zeichen, die das System (noch) nicht führt: Stern zum Merken, Start/Pause/Zurück der Uhr. */
  const PLAY_ICONS = {
    play:
      '<svg class="z" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M7.4 4.6v14.8L19.4 12z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
    pause:
      '<svg class="z" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="5.6" y="4.6" width="4.6" height="14.8" rx="1.6"/><rect x="13.8" y="4.6" width="4.6" height="14.8" rx="1.6"/></svg>',
    reset:
      '<svg class="z" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5.2 12a6.8 6.8 0 1 0 2-4.8" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M4.2 3.8v4.8H9" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    starOutline:
      '<svg class="z" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 3.2l2.6 5.5 6 .7-4.45 4.1 1.2 5.95L12 16.5l-5.35 2.95 1.2-5.95L3.4 9.4l6-.7z" stroke="currentColor" stroke-width="2" stroke-linejoin="round" fill="none"/></svg>',
    starFilled:
      '<svg class="z" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 3.2l2.6 5.5 6 .7-4.45 4.1 1.2 5.95L12 16.5l-5.35 2.95 1.2-5.95L3.4 9.4l6-.7z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  };

  const MAIN_FIELD_META = {
    nischen_top_3: {
      label: 'Nischenthema',
      placeholder: 'z. B. Platzhalter für ein spezifisches Nischenthema …',
    },
    bida: {
      label: 'Szenario (Ich-Perspektive)',
      placeholder: 'z. B. Platzhalter für ein alltagsnahes Szenario …',
    },
    grenze_ziehen: {
      label: 'Schwellenwert-Frage',
      placeholder: 'z. B. Platzhalter für eine Frage nach einer Zahl oder Grenze …',
    },
    advocatus_diaboli: {
      label: 'Unpopuläre These',
      placeholder: 'z. B. Platzhalter für eine kontroverse These …',
    },
    overrated_underrated: {
      label: 'Begriff',
      placeholder: 'z. B. Platzhalter für einen einzelnen Begriff …',
    },
    doppelgaenger: {
      label: 'Frage über Zielperson (mit [Name])',
      placeholder: 'z. B. Was wäre der erste Satz von [Name], wenn er oder sie im Lotto gewinnt?',
    },
    match_me: {
      label: 'Auswahl-Frage',
      placeholder: 'z. B. Welche klassische Eissorte landet am ehesten in der Waffel?',
    },
    beste_antwort: {
      label: 'Prompt / Situation',
      placeholder: 'z. B. Der schlechteste Satz beim ersten Date …',
    },
    skalen_ranking: {
      label: 'Skalen-Thema (1–10)',
      placeholder: 'z. B. Geschenk zum 1. Jahrestag',
    },
  };

  /**
   * Erzeugt einen eigenständigen Controller für den Reiter „Spielen“.
   * @param {{
   *   getContainer: () => HTMLElement | null;
   *   isTabActive: () => boolean;
   *   getSettings?: () => import('./types').AppSettings;
   *   onOpenSettings?: () => void;
   *   onPlayedCardsChanged?: () => void;
   *   onNavigationStateChange?: () => void;
   * }} hooks
   */
  function createPlayController(hooks) {
    let playState = App.PlayStorage.loadPlayState();
    let playedCardIds = App.PlayStorage.loadPlayedCardIds();

    const lobbyController = App.LobbyUI
      ? App.LobbyUI.createLobbyController({
          onRenderRequest: () => {
            if (hooks.isTabActive()) {
              render();
            }
          },
          onToast: (msg) => showToast(msg),
          getCustomCards: () => playState.customCards || [],
          getActiveFormatId: () => playState.selectedFormat,
          getTimerDuration: () => getTimerDuration(),
        })
      : null;

    function getSettings() {
      if (hooks && typeof hooks.getSettings === 'function') {
        return hooks.getSettings();
      }
      return {
        hidePlayedCards: false,
        advocatusTimerSeconds: 60,
        startTab: 'last',
        animationsEnabled: true,
      };
    }

    function areAnimationsEnabled() {
      if (getSettings().animationsEnabled === false) return false;
      if (
        root.matchMedia &&
        root.matchMedia('(prefers-reduced-motion: reduce)').matches
      ) {
        return false;
      }
      return true;
    }

    let isGuessVariantActive = false;
    let startBaseMode = 'ffa';
    let startCoopModeId = 'duo_wer_eher';
    let startTeamRuleId = 'bieten_liefern';
    let isTeamRulesOpen = false;

    function getDeckOptions() {
      return {
        hidePlayedCards: Boolean(getSettings().hidePlayedCards),
        playedCardIds,
        top3Deck: isGuessVariantActive ? 'persoenlich_raten' : 'gruppen_top_3',
      };
    }

    function getTimerDuration() {
      const configured = Number(getSettings().advocatusTimerSeconds);
      return Number.isFinite(configured) && configured > 0 ? configured : 60;
    }

    let deck = App.PlayLogic.buildShuffledDeck(playState, getDeckOptions());
    let currentIndex = 0;
    let currentRound = 1;
    let isRoundComplete = false;
    let expandedCommentCardId = null;
    let isCreateModalOpen = false;
    let isRulesOpen = false;
    let toastMessage = '';
    let toastTimerId = null;
    // Zuletzt geschriebenes Markup bzw. Signatur je Region (Lobby-Shell und Startseite)
    const lobbyRegionHtml = new WeakMap();
    const lobbyRegionSignatures = new WeakMap();

    /* --- Countdown-Timer für Advocatus Diaboli (Uhr und Zeitrand des Systems an der Karte) --- */
    let timerRemaining = getTimerDuration();
    let timerRunning = false;
    let timerIntervalId = null;
    let timerEndetUm = 0;
    let zeitrandBreite = 0;

    /* --- Swipe / Pointer-Drag-Zustand --- */
    let dragState = null;

    function stopTimerInterval() {
      if (timerIntervalId !== null) {
        root.clearInterval(timerIntervalId);
        timerIntervalId = null;
      }
      timerRunning = false;
    }

    function resetTimer() {
      stopTimerInterval();
      timerRemaining = getTimerDuration();
    }

    // Wie richteZeitrand im Mockup: Die Linie läuft im Abstand des Kartenrahmens um die Karte.
    function richteZeitrand(svg, karte) {
      const w = karte.offsetWidth;
      const h = karte.offsetHeight;
      svg.style.height = `${h}px`;
      svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
      const e = w * 0.027;
      svg.querySelectorAll('rect').forEach((r) => {
        r.setAttribute('x', e);
        r.setAttribute('y', e);
        r.setAttribute('width', w - 2 * e);
        r.setAttribute('height', h - 2 * e);
        r.setAttribute('rx', w * 0.031);
      });
      zeitrandBreite = w;
    }

    function zeichneZeitrand() {
      const container = hooks.getContainer();
      const svg = container && container.querySelector('[data-start-zeitrand]');
      if (!svg || svg.hasAttribute('hidden')) return;
      const karte = svg.parentElement.querySelector('.karte:not(.fliegt-raus)');
      if (!karte) return;
      if (karte.offsetWidth !== zeitrandBreite || !svg.hasAttribute('viewBox')) richteZeitrand(svg, karte);
      const dauer = getTimerDuration();
      const rest = timerRunning
        ? Math.max(0, (timerEndetUm - Date.now()) / 1000)
        : timerRemaining;
      const f = Math.max(0, Math.min(1, 1 - rest / dauer));
      svg.querySelectorAll('rect').forEach((r) => {
        r.style.strokeDasharray = '1000';
        r.style.strokeDashoffset = `${-f * 1000}`;
      });
      const r = svg.querySelector('rect');
      const c = svg.querySelector('circle');
      try {
        const l = r.getTotalLength();
        const p = r.getPointAtLength(Math.min(l - 0.5, f * l));
        c.setAttribute('cx', p.x);
        c.setAttribute('cy', p.y);
      } catch (_err) {
        // Karte gerade nicht sichtbar
      }
    }

    function laufeZeitrand() {
      zeichneZeitrand();
      if (timerRunning && hooks.isTabActive()) root.requestAnimationFrame(laufeZeitrand);
    }

    function updateTimerDomOnly() {
      const container = hooks.getContainer();
      if (!container) return;
      const uhr = container.querySelector('[data-start-uhr]');
      const rand = container.querySelector('[data-start-zeitrand]');
      const toggleBtn = container.querySelector('[data-play-action="timer-toggle"]');
      const laeuft = timerRunning || timerRemaining < getTimerDuration();

      if (uhr) {
        uhr.toggleAttribute('hidden', !laeuft);
        uhr.firstElementChild.textContent = String(timerRemaining);
        uhr.classList.toggle('eilt', laeuft && timerRemaining <= 5);
      }
      if (rand) {
        rand.toggleAttribute('hidden', !laeuft);
        zeichneZeitrand();
      }
      if (toggleBtn) {
        toggleBtn.innerHTML = timerKnopfInhalt();
      }
    }

    function toggleTimer() {
      if (timerRunning) {
        stopTimerInterval();
        updateTimerDomOnly();
        return;
      }

      if (timerRemaining <= 0) {
        timerRemaining = getTimerDuration();
      }

      timerRunning = true;
      timerEndetUm = Date.now() + timerRemaining * 1000;
      updateTimerDomOnly();
      root.requestAnimationFrame(laufeZeitrand);

      timerIntervalId = root.setInterval(() => {
        if (!hooks.isTabActive()) {
          stopTimerInterval();
          return;
        }
        timerRemaining = Math.max(0, Math.ceil((timerEndetUm - Date.now()) / 1000));
        if (timerRemaining === 0) {
          stopTimerInterval();
        }
        updateTimerDomOnly();
      }, 250);
    }

    function showToast(message) {
      toastMessage = message;
      if (toastTimerId !== null) {
        root.clearTimeout(toastTimerId);
      }
      toastTimerId = root.setTimeout(() => {
        toastMessage = '';
        toastTimerId = null;
        const container = hooks.getContainer();
        if (container) {
          const overlayEl = container.querySelector('[data-lobby-shell] > [data-lobby-region="overlay"]');
          if (overlayEl && lobbyController) {
            replaceRegionHtml(overlayEl, lobbyController.renderModal());
            return;
          }
          const view = startView();
          if (view) maleOverlay(view);
        }
      }, 2600);
    }

    /** Kurzer Hinweis (Toast), sofort sichtbar. */
    function showNotice(message) {
      showToast(message);
      if (hooks.isTabActive()) {
        render();
      }
    }

    function rebuildDeck(preserveFirstCardId) {
      resetTimer();
      deck = App.PlayLogic.buildShuffledDeck(playState, getDeckOptions());
      currentIndex = 0;
      currentRound = 1;
      isRoundComplete = false;
      kartenZug += 1;

      if (preserveFirstCardId && deck.length > 1) {
        const idx = deck.findIndex((c) => c.id === preserveFirstCardId);
        if (idx > 0) {
          const picked = deck.splice(idx, 1)[0];
          deck.unshift(picked);
        }
      }
    }

    function persistAndRefresh(nextState, options) {
      playState = nextState;
      App.PlayStorage.savePlayState(playState);
      rebuildDeck(options && options.frontCardId);
      render();
    }

    function markCardPlayed(cardId) {
      if (!cardId) return;
      if (!playedCardIds[cardId]) {
        playedCardIds = { ...playedCardIds, [cardId]: true };
        App.PlayStorage.savePlayedCardIds(playedCardIds);
        if (hooks && typeof hooks.onPlayedCardsChanged === 'function') {
          hooks.onPlayedCardsChanged();
        }
      }
    }

    /* Nächste Karte: Die alte wird abgelegt, die neue fliegt vom Stapel (zeigeKarte). */
    function advanceCard() {
      if (deck.length === 0 || isRoundComplete) return;
      const finishedCard = getCurrentCard();
      if (finishedCard) {
        markCardPlayed(finishedCard.id);
      }

      resetTimer();

      const totalRounds = playState.roundCount || 5;
      if (currentRound >= totalRounds) {
        isRoundComplete = true;
        render();
        return;
      }

      currentRound += 1;
      kartenZug += 1;

      if (getSettings().hidePlayedCards) {
        deck.splice(currentIndex, 1);
        if (currentIndex >= deck.length) {
          currentIndex = 0;
        }
      } else if (currentIndex + 1 < deck.length) {
        currentIndex += 1;
      } else {
        deck = App.PlayLogic.buildShuffledDeck(playState, getDeckOptions());
        currentIndex = 0;
      }
      render();
    }

    /* Neu mischen: Der Stapel wackelt (wie im Mockup), dann kommt eine neue Karte. */
    function reshuffleDeck() {
      const view = startView();
      const haufen = view && view.querySelector('.haufen__karten');
      if (haufen && areAnimationsEnabled() && typeof haufen.animate === 'function') {
        haufen.animate(
          [
            { rotate: '0deg' },
            { rotate: '-7deg', translate: '-8px -6px' },
            { rotate: '6deg', translate: '8px -6px' },
            { rotate: '0deg' },
          ],
          { duration: 420, easing: 'ease-in-out' }
        );
      }
      rebuildDeck();
      render();
    }

    function getCurrentCard() {
      if (!deck.length) return null;
      return deck[currentIndex] || deck[0];
    }

    /* ===== Render-Bausteine der Startseite =====
     * Aufbau, Klassen und Bewegung folgen der Mockup-Szene „start“
     * (design/quelle/spiel.js). Die Seite wird einmal gebaut; danach werden nur
     * die Teile angefasst, die sich ändern (wie maleKurz/zeigeKarte im Mockup). */

    let startGelandet = false;
    // Zählt jede neu gezogene Karte; die Auslage fliegt nur dann eine Karte ein, wenn sich das ändert.
    let kartenZug = 0;
    let gezeigterZug = '';
    let faecherZu = null;

    if (root.document && typeof root.document.addEventListener === 'function') {
      root.document.addEventListener('pointerdown', (ev) => {
        if (faecherZu && ev.target instanceof Element && !ev.target.closest('.faecher')) faecherZu();
      });
    }

    /** Modus, wie ihn IMPULS_TEILE.karte braucht: id, Kurzname, Druckfarbe, Zeichen. */
    function systemModus(formatId) {
      const Teile = root.IMPULS_TEILE;
      const modus = (Teile && Teile.MODUS[formatId]) || { farbe: 'zinnober', z: 'eo' };
      const fmt = App.PlayData.getFormatById(formatId);
      return { id: formatId, kurz: fmt.shortLabel, farbe: modus.farbe, z: modus.z };
    }

    /** App-Karte → Karteninhalt des Systems (nr, text, a, b und die Angaben für den Kartenfuß). */
    function kartenInhalt(card, formatId, nr) {
      const k = {
        nr,
        text: String(card.main_text || '').replace(/\[name\]/gi, '[Name]'),
        a: String(card.option_a || ''),
        b: String(card.option_b || ''),
      };
      if (formatId === 'grenze_ziehen') {
        const scale = App.PlayLogic.normalizeGrenzeScale(card);
        k.min = Number(scale.min).toLocaleString('de-DE');
        k.max = Number(scale.max).toLocaleString('de-DE');
        k.unit = scale.unit;
      } else if (formatId === 'match_me') {
        k.difficulty = card.difficulty === 2 || card.difficulty === 3 ? card.difficulty : 1;
        k.options = Array.isArray(card.options) ? card.options : [];
      } else if (formatId === 'skalen_ranking') {
        const labels = App.PlayLogic.normalizeSkalenRankingLabels({
          lowLabel: card.lowLabel,
          highLabel: card.highLabel,
        });
        k.lowLabel = labels.lowLabel;
        k.highLabel = labels.highLabel;
      }
      return k;
    }

    /** Das Kartenbild des Systems für eine App-Karte (alle zehn Modi mit ihrem Kartenfuß). */
    function kartenHtml(card, formatId, nr, opt) {
      const Teile = root.IMPULS_TEILE;
      if (!Teile || !card) return '';
      const k = kartenInhalt(card, formatId, nr);
      let html = Teile.karte(systemModus(formatId), k, opt || {});
      if (formatId === 'match_me' && k.options.length <= 5) {
        // Der Pool zeigt fünf Beispiele und „+Rest“; ohne Rest entfällt das letzte Plättchen.
        html = html.replace(`<span>+${k.options.length - 5}</span>`, '');
      }
      if (formatId === 'advocatus_diaboli' && getTimerDuration() !== 60) {
        html = html.replace('60 Sekunden Plädoyer', `${getTimerDuration()} Sekunden Plädoyer`);
      }
      return html;
    }

    function renderHeld() {
      const beitritt = lobbyController
        ? `
            <div class="held__taten" data-lande>
              <button type="button" class="knopf knopf--haupt knopf--gross" data-lobby-action="open-create" data-ton="tock">Lobby erstellen</button>
              <form class="beitritt" data-start-beitritt autocomplete="off">
                <div class="beitritt__feld">
                  ${[0, 1, 2, 3, 4, 5]
                    .map((i) => `<span class="plaettchen${i ? '' : ' ist-dran'}" style="--i:${i}"></span>`)
                    .join('')}
                  <input type="text" inputmode="latin" maxlength="7" aria-label="Lobby-Code eingeben" spellcheck="false" autocapitalize="characters" data-start-code>
                </div>
                <button type="submit" class="knopf knopf--tinte">Beitreten</button>
              </form>
            </div>`
        : '';
      return `
        <div class="held">
          <div class="held__text">
            <p class="etikett held__etikett" data-lande><i></i>Spielen · ${App.PlayData.PLAY_FORMATS.length} Modi · ${countAppCards()} Karten</p>
            <h1 class="held__zeile" data-lande><span>Karten auf</span><span>den Tisch<i class="held__punkt"></i></span></h1>
            <p class="held__unter" data-lande>Jeder tippt geheim am eigenen Handy. Aufgedeckt wird gemeinsam – <b>und dann wird diskutiert.</b></p>
            ${beitritt}
          </div>
          ${renderHeroFan()}
        </div>
      `;
    }

    // Die Hand: fünf echte Karten aus dem App-Vorrat, gefächert, dazu drei Steine und ein Chip.
    function renderHeroFan() {
      const Teile = root.IMPULS_TEILE;
      if (!Teile) return '';
      const hand = ['doppelgaenger', 'nischen_top_3', 'entweder_oder', 'overrated_underrated', 'advocatus_diaboli'];
      const karten = hand
        .map((formatId, n) => {
          const card = (App.PlayData.APP_CARD_PLACEHOLDERS || []).find((c) => c.format === formatId);
          if (!card) return '';
          return `<div class="faecher__k" style="--n:${n - 2}">${kartenHtml(card, formatId, 1)}</div>`;
        })
        .join('');
      const steine = [
        ['Jonas', 'kobalt'],
        ['Elif', 'rosa'],
        ['Ben', 'gruen'],
      ]
        .map(([name, c]) => Teile.stein({ name, c }, 'faecher__stein'))
        .join('');
      return `<div class="faecher" aria-hidden="true">${karten}${steine}<span class="chip chip--gross">+3</span></div>`;
    }

    /* Der Fächer öffnet sich am Zeiger. Welche Karte gemeint ist, bestimmt der Winkel des Zeigers
       zum Drehpunkt in der Ruhelage – nicht, welche Karte gerade unter ihm liegt (wie im Mockup). */
    function richteFaecher(view) {
      const f = view.querySelector('.faecher');
      if (!f) return;
      const ks = Array.from(f.querySelectorAll('.faecher__k'));
      const n = ks.length;
      if (!n) return;
      const SCHRITT = 8.5;
      const aussen = (SCHRITT * (n - 1)) / 2;
      let aktiv = -1;
      const setze = (a) => {
        if (a === aktiv) return;
        aktiv = a;
        const luft = root.innerWidth < 900 ? 7 : 9.5;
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
      f.addEventListener('pointermove', (ev) => {
        if (ev.pointerType !== 'touch') setze(treffer(ev));
      });
      f.addEventListener('pointerleave', (ev) => {
        if (ev.pointerType !== 'touch') setze(-1);
      });
      f.addEventListener('pointerdown', (ev) => {
        if (ev.pointerType !== 'touch') return;
        const t = treffer(ev);
        setze(t === aktiv ? -1 : t);
      });
      faecherZu = () => setze(-1);
    }

    /* --- Der Schachteleinsatz mit den zehn Stapeln --- */

    function einsatzHtml() {
      return App.PlayData.PLAY_FORMATS.map((fmt) => {
        const customCount = App.PlayLogic.countCustomCardsForFormat(playState, fmt.id);
        return `<button type="button" class="stapel" data-lande data-mode="${fmt.id}" data-play-action="select-format" data-format-id="${fmt.id}" aria-pressed="${fmt.id === playState.selectedFormat}">
              <span class="stapel__zahl">${countAppCards(fmt.id)}</span>${modusZeichen(fmt.id)}<span class="stapel__name">${escapeHtml(fmt.shortLabel)}</span>${
                customCount > 0
                  ? `<span class="stapel__eigene" title="${customCount} eigene Karte(n)">+${customCount}</span>`
                  : ''
              }</button>`;
      }).join('');
    }

    function maleEinsatz(view) {
      const el = view.querySelector('.einsatz');
      if (!el) return;
      const signatur = App.PlayData.PLAY_FORMATS.map((fmt) =>
        App.PlayLogic.countCustomCardsForFormat(playState, fmt.id)
      ).join(',');
      if (el.dataset.eigene !== signatur) {
        el.dataset.eigene = signatur;
        el.innerHTML = einsatzHtml();
        return;
      }
      el.querySelectorAll('.stapel').forEach((s) => {
        s.setAttribute('aria-pressed', String(s.getAttribute('data-format-id') === playState.selectedFormat));
      });
    }

    /* --- Kurz erklärt: Farbe, Name, ein Satz, Info-Knopf; die Regeln klappen darunter auf --- */

    function maleKurz(view) {
      const el = view.querySelector('.modus-kurz');
      if (!el) return;
      const fmt = App.PlayData.getFormatById(playState.selectedFormat);
      el.setAttribute('data-mode', fmt.id);
      const regeln = App.Rules
        ? App.Rules.renderRulesHtml(App.Rules.getRules(fmt.id), { headingLevel: 3, compact: true })
        : '';
      replaceRegionHtml(
        el,
        `<span class="modus-kurz__farbe">${modusZeichen(fmt.id)}</span>
        <div><h3>${escapeHtml(fmt.label)}</h3><p>${escapeHtml(fmt.mechanicHint)}</p></div>
        <button type="button" class="knopf knopf--rund knopf--klein" data-play-action="open-rules" aria-expanded="${isRulesOpen}" aria-controls="start-regeln" aria-label="Regeln zu ${escapeHtml(fmt.label)} zeigen" title="Regeln">${zeichen('info')}</button>
        <div class="modus-kurz__regeln${isRulesOpen ? ' ist-da' : ''}" id="start-regeln">${regeln}</div>`
      );
    }

    /* --- Die Auslage: Stapel · Karte · Taten --- */

    function auslageArt() {
      if (isRoundComplete) return 'fertig';
      if (getCurrentCard()) return 'karte';
      if (getSettings().hidePlayedCards) {
        const ohneFilter = App.PlayLogic.getEligibleCards(playState, { hidePlayedCards: false }).length;
        if (ohneFilter > 0) return 'gespielt';
      }
      return 'leer';
    }

    function zaehlwerkHtml() {
      const n = playState.roundCount || 5;
      return `<span class="zaehlwerk"><button type="button" data-play-action="select-rounds" data-rounds="${n - 1}" aria-label="Weniger Runden"${n <= 1 ? ' disabled' : ''}>−</button><output>${n} ${n === 1 ? 'Runde' : 'Runden'}</output><button type="button" data-play-action="select-rounds" data-rounds="${n + 1}" aria-label="Mehr Runden"${n >= 10 ? ' disabled' : ''}>+</button></span>`;
    }

    // Leerer Stapel und fertige Runde: ein Stanzteil in der Mitte der Auslage.
    function auslageLeerHtml(art) {
      const fmt = App.PlayData.getFormatById(playState.selectedFormat);
      const totalRounds = playState.roundCount || 5;
      const nurEigene = App.PlayLogic.getActiveSource(playState) === 'custom';
      const kopf = `<span class="play-card-format-badge"><span class="play-empty-zeichen" aria-hidden="true">${modusZeichen(fmt.id)}</span><span class="etikett">${escapeHtml(fmt.label)}</span></span>`;
      let titel;
      let text;
      let taten;
      if (art === 'fertig') {
        titel = `${totalRounds} ${totalRounds === 1 ? 'Runde' : 'Runden'} abgeschlossen!`;
        text = 'Euer Durchgang ist fertig. Startet direkt eine neue Runde, passt die Länge an oder wechselt den Stapel.';
        taten = `<button type="button" class="knopf knopf--haupt" data-play-action="restart-round">${zeichen('mischen')}Neue Runde starten</button>${zaehlwerkHtml()}`;
      } else if (art === 'gespielt') {
        titel = 'Alle Karten in dieser Auswahl gespielt';
        text = 'In den Einstellungen ist aktiviert, dass bereits gespielte Karten ausgeblendet werden. Setze den Verlauf für diesen Stapel zurück oder ändere die Einstellung.';
        taten = `<button type="button" class="knopf knopf--haupt" data-play-action="reset-played-format">${zeichen('mischen')}Gespielte Karten zurücksetzen</button>
          <button type="button" class="knopf" data-play-action="open-settings">Einstellungen öffnen</button>`;
      } else {
        titel = nurEigene ? 'Noch keine eigenen Karten in diesem Stapel' : 'Keine Karten für diese Auswahl';
        text = nurEigene
          ? 'Schreib direkt eine eigene Karte für die Runde – sie wird lokal gespeichert und erscheint auch in deiner Sammlung.'
          : 'Setze die Stimmung zurück oder schreib eine eigene Karte.';
        taten = `<button type="button" class="knopf knopf--haupt" data-play-action="open-create-modal">${zeichen('plus')}Eigene Karte</button>${
          playState.selectedVibe !== 'all'
            ? '<button type="button" class="knopf" data-play-action="select-vibe" data-vibe-id="all">Alle Stimmungen zeigen</button>'
            : ''
        }`;
      }
      return `
        <article class="play-empty-card${art === 'fertig' ? ' play-complete-card' : ''}" data-mode="${fmt.id}">
          ${kopf}
          <h2 class="play-empty-title">${titel}</h2>
          <p class="play-empty-desc">${text}</p>
          <div class="play-empty-actions">${taten}</div>
        </article>
      `;
    }

    function auslageGeruestHtml() {
      const Teile = root.IMPULS_TEILE;
      return `
        <button type="button" class="haufen" data-play-action="next-card" aria-label="Nächste Karte ziehen">
          <div class="haufen__karten">${Teile ? Teile.verdeckt().repeat(3) : ''}</div>
          <small class="etikett">Stapel · <span data-start-rest></span></small>
        </button>
        <div class="auslage__mitte">
          <div class="feldmarke"><span class="etikett">Auslage</span></div>
          <div class="kartenplatz" data-start-platz></div>
        </div>
        <div class="auslage__taten" data-start-taten></div>
      `;
    }

    function timerKnopfInhalt() {
      const dauer = getTimerDuration();
      if (timerRunning) return `${PLAY_ICONS.pause}Pause`;
      return `${PLAY_ICONS.play}${timerRemaining === 0 ? 'Neu starten' : timerRemaining < dauer ? 'Weiter' : 'Plädoyer starten'}`;
    }

    // Gemerkte Top-3-Karte: ein Zettel zum Ausfüllen (was Menschen schreiben, ist handgeschrieben).
    function top3ZettelHtml(card, savedFav) {
      const answers = Array.isArray(savedFav.top3Answers) ? savedFav.top3Answers : ['', '', ''];
      const comment = typeof savedFav.comment === 'string' ? savedFav.comment : '';
      const offen = expandedCommentCardId === card.id;
      const regionId = `play-top3-comment-${card.id.replace(/[^a-zA-Z0-9_-]/g, '_')}`;
      const farben = ['gold', 'silber', 'bronze'];
      return `
        <div class="zettel start-top3" style="--dreh:-1.2deg">
          <span class="etikett">Gemerkt · Deine Top 3</span>
          <ol class="start-top3__liste">
            ${[0, 1, 2]
              .map(
                (i) => `<li><span class="medaille" style="--m:var(--${farben[i]})" aria-hidden="true">${i + 1}</span>
                  <input type="text" class="zettel__text" data-play-top3-item="${escapeHtml(card.id)}" data-play-top3-rank="${i}" value="${escapeHtml(answers[i] || '')}" placeholder="Platz ${i + 1} …" aria-label="Gespeicherter Platz ${i + 1}" maxlength="120"></li>`
              )
              .join('')}
          </ol>
          <button type="button" class="start-top3__mehr etikett" data-play-action="toggle-play-top3-comment" aria-expanded="${offen}" aria-controls="${escapeHtml(regionId)}">${comment.trim() ? 'Kommentar' : 'Kommentar ergänzen'} ${zeichen('unten')}</button>
          <div id="${escapeHtml(regionId)}" ${offen ? '' : 'hidden'}>
            <textarea class="zettel__text" data-play-top3-comment-item="${escapeHtml(card.id)}" rows="2" maxlength="400" placeholder="Lustige Antworten aus der Runde …" aria-label="Kommentar zur gespeicherten Top-3-Karte">${escapeHtml(comment)}</textarea>
          </div>
        </div>
      `;
    }

    function auslageTatenHtml(card) {
      const fmt = App.PlayData.getFormatById(playState.selectedFormat);
      const totalRounds = playState.roundCount || 5;
      const letzte = currentRound >= totalRounds;
      const punkte = Array.from(
        { length: totalRounds },
        (_, i) => `<i class="${i + 1 === currentRound ? 'an' : i + 1 < currentRound ? 'war' : ''}"></i>`
      ).join('');
      let extra = '';
      if (fmt.id === 'advocatus_diaboli') {
        extra += `
          <div class="start-zusatz" role="group" aria-label="Plädoyer-Uhr">
            <button type="button" class="knopf knopf--klein" data-play-action="timer-toggle">${timerKnopfInhalt()}</button>
            <button type="button" class="knopf knopf--klein knopf--rund knopf--leise" data-play-action="timer-reset" aria-label="Uhr zurücksetzen" title="Uhr zurücksetzen">${PLAY_ICONS.reset}</button>
          </div>`;
      }
      if (fmt.id === 'nischen_top_3') {
        const savedFav = hooks && typeof hooks.getFavorite === 'function' ? hooks.getFavorite(card.id) : null;
        extra += `
          <button type="button" class="knopf knopf--klein" data-play-action="toggle-save-top3" data-ton="stein" aria-pressed="${Boolean(savedFav)}" title="${
            savedFav ? 'Gemerkt (drücken zum Entfernen)' : 'Karte mit deinen Top 3 merken'
          }">${savedFav ? PLAY_ICONS.starFilled : PLAY_ICONS.starOutline}${savedFav ? 'Gemerkt' : 'Merken'}</button>
          ${savedFav ? top3ZettelHtml(card, savedFav) : ''}`;
      }
      if (card.isCustom) {
        extra += '<p class="etikett start-eigene">Eigene Karte</p>';
      }
      return `
        <button type="button" class="knopf knopf--haupt" data-play-action="next-card">${letzte ? 'Runde beenden' : 'Nächste Karte'} ${letzte ? zeichen('haken') : zeichen('weiter')}</button>
        <button type="button" class="knopf knopf--klein knopf--leise" data-play-action="reshuffle">${zeichen('mischen')}Neu mischen</button>
        <p class="etikett zaehler"><span>Karte ${currentRound} von ${totalRounds}</span><span class="zaehler__punkte" aria-hidden="true">${punkte}</span></p>
        ${extra}
      `;
    }

    function maleAuslage(view, flug) {
      const el = view.querySelector('.auslage');
      if (!el) return;
      const art = auslageArt();
      if (art !== 'karte') {
        const html = auslageLeerHtml(art);
        if (el.dataset.art === 'karte') lobbyRegionHtml.delete(el);
        el.dataset.art = art;
        el.classList.add('auslage--leer');
        replaceRegionHtml(el, html);
        gezeigterZug = '';
        return;
      }
      if (el.dataset.art !== 'karte') {
        el.dataset.art = 'karte';
        el.classList.remove('auslage--leer');
        el.innerHTML = auslageGeruestHtml();
        lobbyRegionHtml.delete(el);
        gezeigterZug = '';
      }
      const card = getCurrentCard();
      const rest = el.querySelector('[data-start-rest]');
      if (rest) rest.textContent = `${deck.length} ${deck.length === 1 ? 'Karte' : 'Karten'}`;
      replaceRegionHtml(el.querySelector('[data-start-taten]'), auslageTatenHtml(card));
      const zug = `${kartenZug}|${card.id}|${playState.selectedFormat}|${getTimerDuration()}`;
      if (zug !== gezeigterZug) {
        zeigeKarte(view, card, flug && gezeigterZug !== '');
        gezeigterZug = zug;
      }
      updateTimerDomOnly();
    }

    /* Wie zeigeKarte im Mockup: Die alte Karte wird abgelegt, die neue fliegt verdeckt vom Stapel
       in die Auslage und dreht sich dabei um. Darunter hängt die Lasche „Diskussions-Twist“. */
    function zeigeKarte(view, card, flug) {
      const Teile = root.IMPULS_TEILE;
      const platz = view.querySelector('[data-start-platz]');
      if (!platz || !Teile) return;
      const formatId = playState.selectedFormat;
      const alt = platz.querySelector('.karte:not(.fliegt-raus)');
      platz.querySelectorAll('.lasche, .zeitrand, .uhr').forEach((l) => l.remove());
      platz.style.marginBottom = '';
      if (alt) {
        if (flug) {
          alt.classList.remove('fliegt-rein');
          alt.classList.add('fliegt-raus');
          alt.removeAttribute('data-play-card');
          root.setTimeout(() => alt.remove(), 500);
        } else {
          alt.remove();
        }
      }
      platz.insertAdjacentHTML(
        'afterbegin',
        kartenHtml(card, formatId, currentRound, {
          klasse: flug ? 'ist-verdeckt' : '',
          attr: `data-play-card data-format="${formatId}"`,
        })
      );
      const neu = platz.querySelector('.karte');
      if (!neu) return;
      if (flug) {
        const h = view.querySelector('.haufen .karte:last-child');
        if (h && h.getClientRects().length) {
          const a = h.getBoundingClientRect();
          const b = neu.getBoundingClientRect();
          neu.style.setProperty('--von-x', `${a.left + a.width / 2 - (b.left + b.width / 2)}px`);
          neu.style.setProperty('--von-y', `${a.top + a.height / 2 - (b.top + b.height / 2)}px`);
        }
        neu.classList.add('fliegt-rein');
        root.requestAnimationFrame(() =>
          root.requestAnimationFrame(() => neu.classList.remove('ist-verdeckt'))
        );
      }
      if (card.twist) platz.insertAdjacentHTML('beforeend', Teile.lasche(card.twist));
      if (formatId === 'advocatus_diaboli') {
        // Uhr und Zeitrand des Systems; sie erscheinen, sobald das Plädoyer läuft.
        platz.insertAdjacentHTML(
          'beforeend',
          `<svg class="zeitrand" data-start-zeitrand aria-hidden="true" hidden><rect class="zr-a" pathLength="1000"/><rect class="zr-b" pathLength="1000"/><circle r="7.5"/></svg><div class="uhr" data-start-uhr role="timer" aria-label="Verbleibende Sekunden" hidden><span>${timerRemaining}</span><small>SEK</small></div>`
        );
      }
      bindCardSwipe(neu);
    }

    function schalteLasche(l) {
      const offen = l.getAttribute('aria-expanded') !== 'true';
      l.setAttribute('aria-expanded', String(offen));
      const platz = l.closest('.kartenplatz');
      if (platz) platz.style.marginBottom = offen ? `${l.offsetHeight - 16}px` : '';
    }

    /* --- Filterzeile: Karten · Stimmung · (Kartenset) · Länge · Eigene Karte --- */

    function maleFilter(view) {
      const el = view.querySelector('.filter');
      if (!el) return;
      const fmt = App.PlayData.getFormatById(playState.selectedFormat);
      const activeSource = App.PlayLogic.getActiveSource(playState);
      const customCount = App.PlayLogic.countCustomCardsForFormat(playState, fmt.id);
      const wahl = (label, aktiv, attr) =>
        `<button type="button" class="wahl" ${attr} aria-pressed="${aktiv}">${escapeHtml(label)}</button>`;

      const quellen = App.PlayData.PLAY_SOURCES.map((src) =>
        wahl(
          src.label + (src.id === 'custom' && customCount > 0 ? ` (${customCount})` : ''),
          src.id === activeSource,
          `data-play-action="select-source" data-source-id="${src.id}"`
        )
      ).join('');
      const stimmungen = [{ id: 'all', label: 'Alle Stimmungen' }, ...App.PlayData.PLAY_VIBES]
        .map((v) => wahl(v.label, playState.selectedVibe === v.id, `data-play-action="select-vibe" data-vibe-id="${v.id}"`))
        .join('');
      // Kartenset für Nischen-Top-3 (Gruppen-Top-3 oder persönliche Rate-Top-3)
      const kartenset =
        fmt.id === 'nischen_top_3'
          ? `<div class="filter__gruppe" data-gruppe="kartenset" role="group" aria-label="Kartenset für Kulturgut"><span class="etikett">Kartenset</span>
              ${App.PlayData.PLAY_TOP3_DECKS.map((d) =>
                wahl(
                  d.label,
                  d.id === (isGuessVariantActive ? 'persoenlich_raten' : 'gruppen_top_3'),
                  `data-play-action="select-top3-deck" data-top3-deck="${d.id}" title="${escapeHtml(d.hint)}"`
                )
              ).join('')}</div>`
          : '';

      replaceRegionHtml(
        el,
        `<div class="filter__gruppe" data-gruppe="quelle" role="group" aria-label="Kartenquelle"><span class="etikett">Karten</span>
              ${quellen}</div>
            <div class="filter__gruppe" data-gruppe="stimmung" role="group" aria-label="Stimmung"><span class="etikett">Stimmung</span>
              ${stimmungen}</div>
            ${kartenset}
            <div class="filter__gruppe"><span class="etikett">Länge</span>
              ${zaehlwerkHtml()}</div>
            <button type="button" class="knopf knopf--klein" data-play-action="open-create-modal" aria-label="Neue eigene Karte für ${escapeHtml(fmt.label)} schreiben">${zeichen('plus')}Eigene Karte</button>`
      );
    }

    /* --- Hinweis und Dialoge --- */

    function maleOverlay(view) {
      const el = view.querySelector('[data-start-region="overlay"]');
      if (!el) return;
      replaceRegionHtml(
        el,
        `${
          toastMessage
            ? `<div class="play-toast hinweis" role="status" aria-live="polite">${escapeHtml(toastMessage)}</div>`
            : ''
        }${renderCreateModal()}${lobbyController ? lobbyController.renderModal() : ''}`
      );
    }

    function renderCreateModal() {
      if (!isCreateModalOpen) return '';
      const formatConfig = App.PlayData.getFormatById(playState.selectedFormat);
      const isDual = formatConfig.hasDualOptions;
      const fieldMeta = MAIN_FIELD_META[formatConfig.id] || {
        label: 'Haupttext',
        placeholder: 'Platzhalter-Text …',
      };
      const defaultVibe =
        playState.selectedVibe !== 'all'
          ? playState.selectedVibe
          : App.PlayData.PLAY_VIBES[0].id;

      const vibeOptionsHtml = App.PlayData.PLAY_VIBES.map(
        (v) => `
          <option value="${v.id}" ${v.id === defaultVibe ? 'selected' : ''}>
            ${escapeHtml(v.label)}
          </option>
        `
      ).join('');

      return `
        <div
          class="play-modal-backdrop"
          data-play-action="close-create-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="play-create-modal-title"
        >
          <div class="play-modal play-modal--create" data-accent="${formatConfig.accentKey}" data-mode="${formatConfig.id}">
            <div class="play-modal-header">
              <span class="play-modal-zeichen" aria-hidden="true">${modusZeichen(formatConfig.id)}</span>
              <div>
                <span class="play-modal-eyebrow etikett">Schnell erstellen · ${escapeHtml(formatConfig.label)}</span>
                <h2 id="play-create-modal-title" class="play-modal-title">Neue eigene Karte</h2>
              </div>
              <button
                type="button"
                class="play-modal-close knopf knopf--rund knopf--klein knopf--leise"
                data-play-action="close-create-modal"
                aria-label="Dialog schließen"
              >
                ${zeichen('kreuz')}
              </button>
            </div>

            <form class="play-create-form" data-play-create-form>
              ${
                isDual
                  ? `
                    <label class="play-form-field">
                      <span class="play-form-label">Option A *</span>
                      <textarea
                        name="option_a"
                        rows="2"
                        required
                        placeholder="Erste Alltags-Option …"
                      ></textarea>
                    </label>
                    <label class="play-form-field">
                      <span class="play-form-label">Option B *</span>
                      <textarea
                        name="option_b"
                        rows="2"
                        required
                        placeholder="Zweite, gleichwertige oder unbequeme Option …"
                      ></textarea>
                    </label>
                  `
                  : `
                    <label class="play-form-field">
                      <span class="play-form-label">${escapeHtml(fieldMeta.label)} *</span>
                      ${
                        formatConfig.id === 'overrated_underrated'
                          ? `<input type="text" name="main_text" required placeholder="${escapeHtml(fieldMeta.placeholder)}" />`
                          : `<textarea name="main_text" rows="3" required placeholder="${escapeHtml(fieldMeta.placeholder)}"></textarea>`
                      }
                      ${
                        formatConfig.id === 'doppelgaenger'
                          ? `<span class="play-form-sublabel">Tipp: Verwende [Name] als Platzhalter – er wird in der Lobby live durch den Spielernamen ersetzt.</span>`
                          : ''
                      }
                    </label>
                  `
              }

              ${
                formatConfig.id === 'match_me'
                  ? `
                    <div class="play-scale-form-section">
                      <label class="play-form-field">
                        <span class="play-form-label">Schwierigkeitsstufe *</span>
                        <select name="difficulty">
                          <option value="1">Stufe 1 · Leicht (kleiner Pool, +1 Pkt.)</option>
                          <option value="2">Stufe 2 · Mittel (mittlerer Pool, +2 Pkt.)</option>
                          <option value="3">Stufe 3 · Schwer (großer Pool, +3 Pkt.)</option>
                        </select>
                      </label>
                      <label class="play-form-field">
                        <span class="play-form-label">Antwort-Pool (mind. 3 Optionen, pro Zeile oder mit Komma) *</span>
                        <textarea
                          name="options_raw"
                          rows="4"
                          required
                          placeholder="Option 1&#10;Option 2&#10;Option 3&#10;Option 4 ..."
                        ></textarea>
                      </label>
                    </div>
                  `
                  : ''
              }

              ${
                formatConfig.id === 'nischen_top_3' && App.PlayData.PLAY_TOP3_DECKS
                  ? (() => {
                      const defaultDeck = isGuessVariantActive
                        ? 'persoenlich_raten'
                        : 'gruppen_top_3';
                      const deckSelectOptions = App.PlayData.PLAY_TOP3_DECKS.map(
                        (d) => `
                          <option value="${d.id}" ${d.id === defaultDeck ? 'selected' : ''}>
                            ${escapeHtml(d.label)}
                          </option>
                        `
                      ).join('');
                      return `
                        <label class="play-form-field">
                          <span class="play-form-label">Top-3-Modus / Stapel</span>
                          <select name="top3Deck">
                            ${deckSelectOptions}
                          </select>
                        </label>
                      `;
                    })()
                  : ''
              }

              ${
                formatConfig.id === 'skalen_ranking'
                  ? `
                    <div class="play-scale-form-section">
                      <span class="play-form-label">Skalen-Pole (1 bis 10) *</span>
                      <div class="play-scale-form-grid">
                        <label class="play-form-field">
                          <span class="play-form-sublabel">Pol 1 (Niedrig) *</span>
                          <input
                            type="text"
                            name="low_label"
                            required
                            maxlength="60"
                            placeholder="z. B. Sofort Schluss"
                          />
                        </label>
                        <label class="play-form-field">
                          <span class="play-form-sublabel">Pol 10 (Hoch) *</span>
                          <input
                            type="text"
                            name="high_label"
                            required
                            maxlength="60"
                            placeholder="z. B. Heiratsantrag"
                          />
                        </label>
                      </div>
                    </div>
                  `
                  : ''
              }

              ${
                formatConfig.id === 'grenze_ziehen'
                  ? `
                    <div class="play-scale-form-section">
                      <span class="play-form-label">Skala &amp; Einheit (für numerische Auswertung) *</span>
                      <div class="play-scale-form-grid">
                        <label class="play-form-field">
                          <span class="play-form-sublabel">Einheit *</span>
                          <input
                            type="text"
                            name="unit"
                            list="play-grenze-unit-presets"
                            required
                            maxlength="24"
                            value="Minuten"
                            placeholder="z. B. Minuten, €, km, %"
                          />
                          <datalist id="play-grenze-unit-presets">
                            ${(
                              (App.PlayData.GRENZE_CONFIG &&
                                App.PlayData.GRENZE_CONFIG.unitPresets) ||
                              ['Minuten', '€', 'km', 'Tage', 'Stunden', '%']
                            )
                              .map((u) => `<option value="${escapeHtml(u)}"></option>`)
                              .join('')}
                          </datalist>
                        </label>
                        <label class="play-form-field">
                          <span class="play-form-sublabel">Min *</span>
                          <input
                            type="number"
                            name="min"
                            step="any"
                            required
                            value="0"
                            placeholder="0"
                          />
                        </label>
                        <label class="play-form-field">
                          <span class="play-form-sublabel">Max *</span>
                          <input
                            type="number"
                            name="max"
                            step="any"
                            required
                            value="120"
                            placeholder="120"
                          />
                        </label>
                        <label class="play-form-field">
                          <span class="play-form-sublabel">Schritt (opt.)</span>
                          <input
                            type="number"
                            name="step"
                            step="any"
                            min="0.01"
                            placeholder="z. B. 1 oder 5"
                          />
                        </label>
                      </div>
                    </div>
                  `
                  : ''
              }

              <label class="play-form-field">
                <span class="play-form-label">Diskussions-Twist (optional)</span>
                <input
                  type="text"
                  name="twist"
                  placeholder="Kurze, provokante Zusatzfrage für die Rückseite …"
                />
              </label>

              <label class="play-form-field">
                <span class="play-form-label">Stimmung</span>
                <select name="vibe">
                  ${vibeOptionsHtml}
                </select>
              </label>

              <div class="play-modal-footer">
                <button
                  type="button"
                  class="play-btn-secondary knopf"
                  data-play-action="close-create-modal"
                >
                  Abbrechen
                </button>
                <button type="submit" class="play-btn-primary knopf knopf--haupt">
                  Karte speichern
                </button>
              </div>
            </form>
          </div>
        </div>
      `;
    }

    function syncAmbientAudio() {
      if (!App.AmbientAudio || typeof App.AmbientAudio.setPhase !== 'function') return;
      if (!hooks || !hooks.isTabActive()) return;
      const lobbyInfo =
        lobbyController && typeof lobbyController.getAudioContextState === 'function'
          ? lobbyController.getAudioContextState()
          : { inLobby: Boolean(lobbyController && lobbyController.isInLobby()), status: 'waiting', modeId: 'neutral' };

      if (!lobbyInfo.inLobby) {
        App.AmbientAudio.setPhase('spielen');
      } else if (lobbyInfo.status === 'playing') {
        App.AmbientAudio.setPhase('spiel', { modeId: lobbyInfo.modeId });
      } else {
        App.AmbientAudio.setPhase('lobby');
      }
    }

    function render() {
      const container = hooks.getContainer();
      if (!container || !hooks.isTabActive()) return;

      syncAmbientAudio();

      if (lobbyController && lobbyController.isInLobby()) {
        renderLobbyShell(container);
        if (typeof lobbyController.afterRender === 'function') {
          lobbyController.afterRender(container);
        }
        notifyNavigationStateChange();
        return;
      }

      renderStart(container);
      notifyNavigationStateChange();
    }

    function startView() {
      const container = hooks.getContainer();
      const view = container && container.firstElementChild;
      return view && view.classList.contains('spielen-start') ? view : null;
    }

    function renderStart(container) {
      const activeFormat = App.PlayData.getFormatById(playState.selectedFormat);
      let view = startView();
      const neu = !view;
      if (neu) {
        // Die Startseite landet einmal (beim ersten Zeichnen), nicht bei jedem Klick.
        const landet = !startGelandet && areAnimationsEnabled();
        startGelandet = true;
        container.innerHTML = `
          <div class="play-view spielen-start${landet ? ' ist-da' : ''}">
            ${renderHeld()}
            <div class="probe">
              <header class="probe__kopf" data-lande>
                <h2 class="abschnitt-titel">Erst mal reinschauen</h2>
                <p>Ohne Lobby, ohne Punkte. Wähle einen Grundmodus oder blätter direkt durch.</p>
              </header>
              <div class="probe--grundmodus">
                <div class="probe--grundmodus__pills" role="group" aria-label="Grundmodus wählen">
                  <button type="button" class="lobby-pill-option" data-play-action="start-base-mode" data-base-mode="ffa" aria-pressed="true">Free for All (10 Modi)</button>
                  <button type="button" class="lobby-pill-option" data-play-action="start-base-mode" data-base-mode="coop" aria-pressed="false">Coop-Modus (4 Duo-Spiele)</button>
                  <button type="button" class="lobby-pill-option" data-play-action="start-base-mode" data-base-mode="team" aria-pressed="false">Team-Modus (3 Spiele)</button>
                </div>
              </div>
              <div class="einsatz" role="group" aria-label="Spielmodus wählen"></div>
              <div class="modus-kurz"></div>
              <div class="auslage"></div>
              <div class="filter"></div>
              <div class="team-start-preview" data-start-region="team-preview" hidden></div>
            </div>
            <div data-start-region="overlay"></div>
          </div>
        `;
        view = container.firstElementChild;
        gezeigterZug = '';
        richteFaecher(view);
        if (landet) {
          // Danach landet nichts mehr neu, was später ausgetauscht wird.
          const gelandet = view;
          root.setTimeout(() => gelandet.classList.remove('ist-da'), 2400);
        }
      }
      view.setAttribute('data-active-accent', activeFormat.accentKey);
      view.setAttribute(
        'data-mode',
        startBaseMode === 'team' ? startTeamRuleId : startBaseMode === 'coop' ? startCoopModeId : activeFormat.id
      );
      view.querySelectorAll('[data-play-action="start-base-mode"]').forEach((btn) => {
        const bm = btn.getAttribute('data-base-mode');
        const active = bm === startBaseMode;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', String(active));
      });
      const teamPreviewEl = view.querySelector('[data-start-region="team-preview"]');
      const ffaRegions = ['.einsatz', '.modus-kurz', '.auslage', '.filter'].map((sel) => view.querySelector(sel));
      if (startBaseMode === 'team' && teamPreviewEl && App.TeamUI && typeof App.TeamUI.renderStartPageTeamCards === 'function') {
        ffaRegions.forEach((el) => {
          if (el) el.hidden = true;
        });
        teamPreviewEl.hidden = false;
        teamPreviewEl.innerHTML = App.TeamUI.renderStartPageTeamCards(escapeHtml, startTeamRuleId, isTeamRulesOpen);
      } else if (startBaseMode === 'coop' && teamPreviewEl && App.CoopUI && typeof App.CoopUI.renderStartPageCoopCards === 'function') {
        ffaRegions.forEach((el) => {
          if (el) el.hidden = true;
        });
        teamPreviewEl.hidden = false;
        teamPreviewEl.innerHTML = App.CoopUI.renderStartPageCoopCards(escapeHtml, startCoopModeId, isTeamRulesOpen);
      } else {
        ffaRegions.forEach((el) => {
          if (el) el.hidden = false;
        });
        if (teamPreviewEl) teamPreviewEl.hidden = true;
        maleEinsatz(view);
        maleKurz(view);
        maleAuslage(view, !neu && areAnimationsEnabled());
        maleFilter(view);
      }
      maleOverlay(view);
    }

    /* ===== Lobby-Shell: einmal erzeugen, danach nur Regionen aktualisieren ===== */

    function notifyNavigationStateChange() {
      if (hooks && typeof hooks.onNavigationStateChange === 'function') {
        hooks.onNavigationStateChange();
      }
    }

    function isNavigationLocked() {
      return Boolean(
        lobbyController && lobbyController.isInLobby() && lobbyController.isRoundRunning()
      );
    }

    function renderLobbyShell(container) {
      let shell = container.firstElementChild;
      if (!shell || !shell.hasAttribute('data-lobby-shell')) {
        container.innerHTML = lobbyController.renderShell();
        shell = container.firstElementChild;
      }
      const region = (name) => shell.querySelector(`[data-lobby-region="${name}"]`);

      lobbyController.updateShellChrome(shell);

      const rulesEl = region('rules');
      const rulesSignature = lobbyController.getRulesSignature();
      if (lobbyRegionSignatures.get(rulesEl) !== rulesSignature) {
        replaceRegionHtml(rulesEl, lobbyController.renderRulesRegion());
        lobbyRegionSignatures.set(rulesEl, rulesSignature);
      }

      replaceRegionHtml(region('main'), lobbyController.renderActiveView(), { keepWindowScroll: true });
      lobbyController.updateRankingRegion(region('ranking'));
      replaceRegionHtml(
        region('overlay'),
        `${
          toastMessage
            ? `<div class="play-toast hinweis" role="status" aria-live="polite">${escapeHtml(toastMessage)}</div>`
            : ''
        }${lobbyController.renderModal()}`
      );
    }

    /**
     * Ersetzt den Inhalt einer Region nur bei geändertem Markup und stellt
     * Fokus, Cursor/Auswahl und Scrollposition wieder her.
     */
    function replaceRegionHtml(el, html, options) {
      if (!el || lobbyRegionHtml.get(el) === html) return;
      // Anleitung: Ändert sich nur „offen“, bleibt der Knoten stehen und klappt mit Bewegung um.
      const anleitung = el.firstElementChild;
      const alt = lobbyRegionHtml.get(el);
      if (anleitung && anleitung.classList.contains('anleitung') && typeof alt === 'string') {
        const ohneOffen = (t) => t.replace(/ data-offen="(?:true|false)"/, '');
        const neuOffen = / data-offen="(true|false)"/.exec(html);
        if (neuOffen && ohneOffen(alt) === ohneOffen(html)) {
          anleitung.setAttribute('data-offen', neuOffen[1]);
          lobbyRegionHtml.set(el, html);
          return;
        }
      }
      const focus = captureFocus(el);
      const scrollTop = el.scrollTop;
      const winX = root.scrollX;
      const winY = root.scrollY;
      el.innerHTML = html;
      lobbyRegionHtml.set(el, html);
      if (scrollTop) el.scrollTop = scrollTop;
      if (options && options.keepWindowScroll && (root.scrollX !== winX || root.scrollY !== winY)) {
        root.scrollTo(winX, winY);
      }
      if (focus) restoreFocus(el, focus);
    }

    // Felder, mit denen ein fokussiertes Element nach dem Neuzeichnen wiedergefunden wird
    function buildFocusSelectors(el) {
      const tag = el.tagName.toLowerCase();
      const quote = (v) => `"${String(v).replace(/["\\]/g, '\\$&')}"`;
      const attrs = Array.from(el.attributes).filter(
        (a) => a.name === 'id' || a.name === 'name' || a.name.startsWith('data-')
      );
      const full = tag + attrs.map((a) => `[${a.name}=${quote(a.value)}]`).join('');
      const keyAttr = attrs.find((a) =>
        ['id', 'name', 'data-lobby-action'].includes(a.name)
      );
      const reduced = keyAttr ? `${tag}[${keyAttr.name}=${quote(keyAttr.value)}]` : null;
      return reduced && reduced !== full ? [full, reduced] : [full];
    }

    function captureFocus(regionEl) {
      const active = document.activeElement;
      if (!active || active === document.body || !regionEl.contains(active)) return null;
      const selectors = buildFocusSelectors(active);
      const info = {
        selectors,
        index: Array.from(regionEl.querySelectorAll(selectors[0])).indexOf(active),
        selection: null,
        scrollTop: active.scrollTop,
      };
      try {
        if (typeof active.selectionStart === 'number') {
          info.selection = [active.selectionStart, active.selectionEnd, active.selectionDirection];
        }
      } catch (_err) {
        // Feldtyp ohne Auswahl (z. B. range)
      }
      return info;
    }

    function restoreFocus(regionEl, info) {
      let target = null;
      for (let i = 0; i < info.selectors.length && !target; i += 1) {
        const matches = regionEl.querySelectorAll(info.selectors[i]);
        target = (i === 0 && matches[info.index]) || matches[0] || null;
      }
      if (!target || typeof target.focus !== 'function' || target.disabled) return;
      target.focus({ preventScroll: true });
      if (info.selection) {
        try {
          target.setSelectionRange(info.selection[0], info.selection[1], info.selection[2]);
        } catch (_err) {
          // Feldtyp ohne Auswahl
        }
      }
      if (info.scrollTop) target.scrollTop = info.scrollTop;
    }

    /* ===== Wisch-Mechanik (Pointer / Touch Drag) ===== */

    function bindCardSwipe(cardEl) {
      if (!cardEl) return;

      const SWIPE_THRESHOLD = 85;

      cardEl.addEventListener('pointerdown', (event) => {
        if (event.button !== 0 && event.pointerType === 'mouse') return;
        if (!cardEl.hasAttribute('data-play-card')) return;
        dragState = {
          pointerId: event.pointerId,
          startX: event.clientX,
          startY: event.clientY,
          dx: 0,
          lockedAxis: null,
        };
        try {
          cardEl.setPointerCapture(event.pointerId);
        } catch (_err) {
          // Zeiger nicht (mehr) aktiv
        }
        cardEl.classList.add('is-dragging');
      });

      cardEl.addEventListener('pointermove', (event) => {
        if (!dragState || event.pointerId !== dragState.pointerId) return;
        const dx = event.clientX - dragState.startX;
        const dy = event.clientY - dragState.startY;

        if (!dragState.lockedAxis) {
          if (Math.abs(dx) > 8 || Math.abs(dy) > 8) {
            dragState.lockedAxis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
          } else {
            return;
          }
        }

        if (dragState.lockedAxis !== 'x') return;

        dragState.dx = dx;
        const rotation = Math.max(-12, Math.min(12, dx * 0.045));
        cardEl.style.transform = `translate3d(${dx}px, 0, 0) rotate(${rotation}deg)`;
      });

      function finishDrag(event) {
        if (!dragState || event.pointerId !== dragState.pointerId) return;
        const finalDx = dragState.dx;
        const wasHorizontal = dragState.lockedAxis === 'x';
        dragState = null;

        cardEl.classList.remove('is-dragging');

        if (wasHorizontal && Math.abs(finalDx) >= SWIPE_THRESHOLD) {
          // Die Karte wird in Wischrichtung abgelegt (fliegt-raus), die nächste kommt vom Stapel.
          cardEl.setAttribute('data-wurf', finalDx > 0 ? 'rechts' : 'links');
          advanceCard();
        } else {
          cardEl.style.transform = '';
        }
      }

      cardEl.addEventListener('pointerup', finishDrag);
      cardEl.addEventListener('pointercancel', finishDrag);
    }

    /* ===== Event-Handler für Delegierung aus app.js ===== */

    function handleClick(event) {
      if (!(event.target instanceof Element)) return;

      if (lobbyController && lobbyController.handleClick(event)) {
        return true;
      }

      if (
        event.target.matches('[data-play-action="close-create-modal-backdrop"]')
      ) {
        isCreateModalOpen = false;
        render();
        return true;
      }

      // Lasche „Diskussions-Twist“ unter der Karte der Auslage
      const lascheEl = event.target.closest('.spielen-start .lasche');
      if (lascheEl) {
        schalteLasche(lascheEl);
        return true;
      }

      const target = event.target.closest('[data-play-action]');
      if (!target) return false;

      const action = target.getAttribute('data-play-action');

      switch (action) {
        case 'start-base-mode': {
          const bm = target.getAttribute('data-base-mode');
          if (bm === 'ffa' || bm === 'coop' || bm === 'team') {
            startBaseMode = bm;
            isTeamRulesOpen = false;
            render();
          }
          return true;
        }
        case 'select-coop-mode': {
          const mid = target.getAttribute('data-mode-id');
          if (mid) {
            startCoopModeId = mid;
            isTeamRulesOpen = false;
            const ton = root.IMPULS_TON;
            if (ton && typeof ton.spiele === 'function') ton.spiele('karte');
            render();
          }
          return true;
        }
        case 'select-team-mode': {
          const mid = target.getAttribute('data-mode-id');
          if (mid) {
            startTeamRuleId = mid;
            isTeamRulesOpen = false;
            const ton = root.IMPULS_TON;
            if (ton && typeof ton.spiele === 'function') ton.spiele('karte');
            render();
          }
          return true;
        }
        case 'start-team-rules': {
          const mid = target.getAttribute('data-mode-id');
          if (mid) {
            if (isTeamRulesOpen && startTeamRuleId === mid) {
              isTeamRulesOpen = false;
            } else {
              startTeamRuleId = mid;
              isTeamRulesOpen = true;
            }
            render();
          }
          return true;
        }
        case 'start-coop-rules': {
          const mid = target.getAttribute('data-mode-id');
          if (mid) {
            if (isTeamRulesOpen && startCoopModeId === mid) {
              isTeamRulesOpen = false;
            } else {
              startCoopModeId = mid;
              isTeamRulesOpen = true;
            }
            render();
          }
          return true;
        }
        case 'select-format': {
          const formatId = target.getAttribute('data-format-id');
          const next = App.PlayLogic.setSelectedFormat(playState, formatId);
          if (next !== playState) {
            isGuessVariantActive = false;
            isRulesOpen = false;
            persistAndRefresh(next);
          } else {
            // Noch ein Druck auf denselben Stapel zieht die nächste Karte (wie im Mockup).
            advanceCard();
          }
          return true;
        }
        case 'select-source': {
          const sourceId = target.getAttribute('data-source-id');
          const next = App.PlayLogic.setSourceForActiveFormat(
            playState,
            sourceId
          );
          if (next !== playState) {
            persistAndRefresh(next);
          }
          return true;
        }
        case 'select-vibe': {
          const vibeId = target.getAttribute('data-vibe-id');
          const next = App.PlayLogic.setSelectedVibe(playState, vibeId);
          if (next !== playState) {
            persistAndRefresh(next);
          }
          return true;
        }
        case 'select-rounds': {
          const rounds = Math.max(1, Math.min(10, Number(target.getAttribute('data-rounds')) || 5));
          const next = App.PlayLogic.setRoundCount(playState, rounds);
          if (next !== playState) {
            playState = next;
            App.PlayStorage.savePlayState(playState);
          }
          // Die Länge ändert nur den Zähler; neu gegeben wird erst, wenn die Runde schon darüber hinaus ist.
          if (isRoundComplete || currentRound > (playState.roundCount || 5)) {
            rebuildDeck();
          }
          render();
          return true;
        }
        case 'restart-round': {
          rebuildDeck();
          render();
          return true;
        }
        case 'select-top3-deck': {
          const nextGuess = target.getAttribute('data-top3-deck') === 'persoenlich_raten';
          if (nextGuess === isGuessVariantActive) return true;
          isGuessVariantActive = nextGuess;
          rebuildDeck();
          render();
          return true;
        }
        case 'toggle-save-top3': {
          const card = getCurrentCard();
          if (card && hooks && typeof hooks.togglePlayTop3Favorite === 'function') {
            const saved = hooks.togglePlayTop3Favorite(card);
            if (!saved && expandedCommentCardId === card.id) {
              expandedCommentCardId = null;
            }
            showToast(
              saved
                ? 'Top-3-Karte gespeichert – du kannst deine Top 3 direkt ergänzen'
                : 'Top-3-Karte aus Gespeichert entfernt'
            );
            render();
          }
          return true;
        }
        case 'toggle-play-top3-comment': {
          const card = getCurrentCard();
          if (card) {
            expandedCommentCardId =
              expandedCommentCardId === card.id ? null : card.id;
            render();
          }
          return true;
        }
        case 'next-card': {
          advanceCard();
          return true;
        }
        case 'reshuffle': {
          reshuffleDeck();
          return true;
        }
        case 'timer-toggle': {
          toggleTimer();
          return true;
        }
        case 'timer-reset': {
          resetTimer();
          updateTimerDomOnly();
          return true;
        }
        case 'open-create-modal': {
          stopTimerInterval();
          isCreateModalOpen = true;
          render();
          const container = hooks.getContainer();
          const firstField =
            container &&
            container.querySelector('.play-create-form textarea, .play-create-form input[type="text"]');
          if (firstField) firstField.focus();
          return true;
        }
        case 'close-create-modal': {
          isCreateModalOpen = false;
          render();
          return true;
        }
        case 'open-rules': {
          // Die Regeln klappen unter der Kurzbeschreibung auf (.modus-kurz__regeln, wie im Mockup).
          isRulesOpen = !isRulesOpen;
          const view = startView();
          if (view) maleKurz(view);
          return true;
        }
        case 'reset-played-format': {
          playedCardIds = App.PlayLogic.clearPlayedCardsForFormat(
            playedCardIds,
            playState.selectedFormat,
            playState.customCards
          );
          App.PlayStorage.savePlayedCardIds(playedCardIds);
          if (hooks && typeof hooks.onPlayedCardsChanged === 'function') {
            hooks.onPlayedCardsChanged();
          }
          rebuildDeck();
          showToast('Gespielte Karten für dieses Format zurückgesetzt');
          render();
          return true;
        }
        case 'open-settings': {
          if (hooks && typeof hooks.onOpenSettings === 'function') {
            hooks.onOpenSettings();
          }
          return true;
        }
        default:
          return false;
      }
    }

    function handleInput(event) {
      if (!(event.target instanceof Element)) return false;

      if (lobbyController && lobbyController.handleInput(event)) {
        return true;
      }

      const noteInput = event.target.closest('[data-play-top3-item]');
      if (noteInput instanceof HTMLInputElement) {
        const itemId = noteInput.getAttribute('data-play-top3-item');
        const rankIndex = Number(noteInput.getAttribute('data-play-top3-rank'));
        if (hooks && typeof hooks.setFavoriteTop3Answer === 'function') {
          hooks.setFavoriteTop3Answer(itemId, rankIndex, noteInput.value);
        }
        return true;
      }

      const commentField = event.target.closest('[data-play-top3-comment-item]');
      if (commentField instanceof HTMLTextAreaElement) {
        const itemId = commentField.getAttribute('data-play-top3-comment-item');
        if (hooks && typeof hooks.setFavoriteComment === 'function') {
          hooks.setFavoriteComment(itemId, commentField.value);
        }
        return true;
      }

      return false;
    }

    function handleChange(event) {
      if (!(event.target instanceof Element)) return false;
      if (lobbyController && typeof lobbyController.handleChange === 'function') {
        if (lobbyController.handleChange(event)) {
          return true;
        }
      }
      return false;
    }

    function selectFormat(formatId) {
      const next = App.PlayLogic.setSelectedFormat(playState, formatId);
      if (next !== playState) {
        isGuessVariantActive = false;
        expandedCommentCardId = null;
        isRulesOpen = false;
        playState = next;
        App.PlayStorage.savePlayState(playState);
        rebuildDeck();
      }
    }

    function handleSubmit(event) {
      if (!(event.target instanceof HTMLFormElement)) return false;

      // Beitritt auf der Startseite: sechs Plättchen. Stimmt die Länge, geht es mit dem Code in den
      // Beitritts-Dialog (Name und Farbe); sonst wackelt die Leiste (wie abschicken im Mockup).
      if (event.target.matches('[data-start-beitritt]')) {
        event.preventDefault();
        const feld = event.target.querySelector('input');
        const code = String((feld && feld.value) || '')
          .toUpperCase()
          .replace(/[^A-Z0-9]/g, '')
          .slice(0, 6);
        if (code.length === 6 && lobbyController) {
          lobbyController.openJoinModal(code);
          return true;
        }
        event.target.classList.remove('wackelt');
        void event.target.offsetWidth;
        event.target.classList.add('wackelt');
        if (feld) feld.focus();
        showNotice('Ein Lobby-Code hat sechs Zeichen.');
        return true;
      }

      if (lobbyController && lobbyController.handleSubmit(event)) {
        return true;
      }
      if (!event.target.matches('[data-play-create-form]')) return false;

      event.preventDefault();
      const formData = new FormData(event.target);
      const formatConfig = App.PlayData.getFormatById(playState.selectedFormat);

      const cardInput = {
        format: formatConfig.id,
        main_text: formData.get('main_text') || '',
        option_a: formData.get('option_a') || '',
        option_b: formData.get('option_b') || '',
        twist: formData.get('twist') || '',
        vibe: formData.get('vibe') || 'locker_lustig',
      };

      if (formatConfig.id === 'nischen_top_3') {
        cardInput.top3Deck = String(formData.get('top3Deck') || 'gruppen_top_3');
      } else if (formatConfig.id === 'grenze_ziehen') {
        const rawUnit = String(formData.get('unit') || '').trim();
        const rawMin = Number(String(formData.get('min') || '').replace(',', '.'));
        const rawMax = Number(String(formData.get('max') || '').replace(',', '.'));
        const rawStepStr = String(formData.get('step') || '').trim();
        const rawStep = rawStepStr ? Number(rawStepStr.replace(',', '.')) : undefined;

        if (!rawUnit) {
          showToast('Bitte gib eine Einheit an (z. B. Minuten, €, km).');
          return true;
        }
        if (!Number.isFinite(rawMin) || !Number.isFinite(rawMax) || rawMax <= rawMin) {
          showToast('Der Maximalwert muss größer als der Minimalwert sein.');
          return true;
        }
        if (rawStep !== undefined && (!Number.isFinite(rawStep) || rawStep <= 0)) {
          showToast('Die optionale Schrittweite muss eine positive Zahl sein.');
          return true;
        }
        cardInput.unit = rawUnit;
        cardInput.min = rawMin;
        cardInput.max = rawMax;
        if (rawStep !== undefined) {
          cardInput.step = rawStep;
        }
      } else if (formatConfig.id === 'match_me') {
        const parsedDiff = Number(formData.get('difficulty'));
        const parsedOptions = App.PlayLogic.normalizeMatchMeOptionsPool(
          String(formData.get('options_raw') || '')
        );
        if (parsedOptions.length < 3) {
          showToast('Bitte gib mindestens 3 unterschiedliche Optionen für den Pool ein.');
          return true;
        }
        cardInput.difficulty = parsedDiff === 2 || parsedDiff === 3 ? parsedDiff : 1;
        cardInput.options = parsedOptions;
      } else if (formatConfig.id === 'skalen_ranking') {
        const lowLabel = String(formData.get('low_label') || '').trim();
        const highLabel = String(formData.get('high_label') || '').trim();
        if (!lowLabel || !highLabel) {
          showToast('Bitte gib beide Skalen-Pole (1 und 10) ein.');
          return true;
        }
        const normalizedLabels = App.PlayLogic.normalizeSkalenRankingLabels({
          lowLabel,
          highLabel,
        });
        cardInput.lowLabel = normalizedLabels.lowLabel;
        cardInput.highLabel = normalizedLabels.highLabel;
      }

      const newCard = App.PlayLogic.createCustomCard(cardInput);

      if (formatConfig.hasDualOptions) {
        if (!newCard.option_a || !newCard.option_b) return true;
      } else if (!newCard.main_text) {
        return true;
      }

      isCreateModalOpen = false;
      const nextState = App.PlayLogic.addCustomCard(playState, newCard);
      const activeSource = App.PlayLogic.getActiveSource(nextState);
      showToast(
        activeSource === 'mixed'
          ? 'Eigene Karte gespeichert & unter den Stapel gemischt'
          : 'Eigene Karte gespeichert'
      );
      persistAndRefresh(nextState, {
        frontCardId: activeSource === 'custom' ? newCard.id : undefined,
      });
      return true;
    }

    function handleKeyDown(event) {
      if (!hooks.isTabActive()) return;
      if (lobbyController && lobbyController.handleKeyDown(event)) {
        return;
      }
      if (lobbyController && lobbyController.isInLobby()) {
        return;
      }
      if (isCreateModalOpen) {
        if (event.key === 'Escape') {
          isCreateModalOpen = false;
          render();
        }
        return;
      }
      if (
        event.target instanceof Element &&
        event.target.closest('input, textarea, select')
      ) {
        return;
      }
      if (event.key === 'ArrowRight') {
        advanceCard();
      }
    }

    function onDeactivate() {
      stopTimerInterval();
      isCreateModalOpen = false;
    }

    function onSettingsChanged(prevSettings, nextSettings) {
      const hideChanged =
        Boolean(prevSettings && prevSettings.hidePlayedCards) !==
        Boolean(nextSettings && nextSettings.hidePlayedCards);
      const timerChanged =
        (prevSettings && prevSettings.advocatusTimerSeconds) !==
        (nextSettings && nextSettings.advocatusTimerSeconds);

      if (hideChanged) {
        const currentCard = getCurrentCard();
        rebuildDeck(currentCard ? currentCard.id : undefined);
      } else if (timerChanged && !timerRunning) {
        timerRemaining = getTimerDuration();
      }

      if (hooks.isTabActive()) {
        render();
      }
    }

    function resetAllPlayedCards() {
      playedCardIds = App.PlayStorage.clearPlayedCardIds();
      const currentCard = getCurrentCard();
      rebuildDeck(currentCard ? currentCard.id : undefined);
      if (hooks.isTabActive()) {
        showToast('Alle gespielten Karten zurückgesetzt');
        render();
      }
    }

    function getPlayedCardCount() {
      return Object.keys(playedCardIds).length;
    }

    function openLobbyJoin(code) {
      if (lobbyController) {
        lobbyController.openJoinModal(code);
      }
    }

    return {
      render,
      handleClick,
      handleInput,
      handleChange,
      handleSubmit,
      handleKeyDown,
      selectFormat,
      openLobbyJoin,
      onDeactivate,
      onSettingsChanged,
      isNavigationLocked,
      showNotice,
      resetAllPlayedCards,
      getPlayedCardCount,
      getState: () => playState,
    };
  }

  App.PlayUI = {
    createPlayController,
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
