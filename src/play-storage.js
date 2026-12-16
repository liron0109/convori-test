/**
 * Lokale Persistenz für den Hauptreiter „Spielen“ sowie selbst erstellte Karten
 * (gemeinsame Datenbasis für „Spielen“ und den künftigen Reiter „Sammlung“).
 */
(function (root) {
  'use strict';

  const App = (root.KonversationApp = root.KonversationApp || {});

  const PLAY_SETTINGS_KEY = 'konversations_app_spielen_settings_v1';
  const CUSTOM_CARDS_KEY = 'konversations_app_custom_cards_v1';
  const PLAYED_CARDS_KEY = 'konversations_app_played_cards_v1';
  const ACTIVE_TAB_KEY = 'konversations_app_active_tab_v1';

  let settingsFallback = null;
  let customCardsFallback = null;
  let playedCardsFallback = null;
  let activeTabFallback = 'heute';

  function readStorage(key, fallback) {
    try {
      if (root.localStorage) {
        const val = root.localStorage.getItem(key);
        return val !== null ? val : fallback;
      }
    } catch (_err) {
      // Fallback nutzen
    }
    return fallback;
  }

  function writeStorage(key, value) {
    try {
      if (root.localStorage) {
        root.localStorage.setItem(key, value);
      }
    } catch (_err) {
      // Ignorieren, falls localStorage deaktiviert ist
    }
  }

  /**
   * Lädt alle selbst erstellten Spielkarten (für „Spielen“ & „Sammlung“).
   * @returns {import('./types').PlayCard[]}
   */
  function loadCustomCards() {
    const raw = readStorage(CUSTOM_CARDS_KEY, customCardsFallback);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter((card) => card && typeof card === 'object' && card.format)
        .map((card) => {
          const base = {
            id: String(card.id || ''),
            format: card.format,
            main_text: typeof card.main_text === 'string' ? card.main_text : '',
            option_a: typeof card.option_a === 'string' ? card.option_a : '',
            option_b: typeof card.option_b === 'string' ? card.option_b : '',
            twist: typeof card.twist === 'string' ? card.twist : '',
            vibe: card.vibe || 'locker_lustig',
            isCustom: true,
            createdAt: card.createdAt || undefined,
          };
          if (card.format === 'grenze_ziehen') {
            const scale =
              App.PlayLogic && typeof App.PlayLogic.normalizeGrenzeScale === 'function'
                ? App.PlayLogic.normalizeGrenzeScale(card)
                : {
                    unit: typeof card.unit === 'string' && card.unit.trim() ? card.unit.trim() : 'Minuten',
                    min: Number.isFinite(Number(card.min)) ? Number(card.min) : 0,
                    max: Number.isFinite(Number(card.max)) ? Number(card.max) : 100,
                    step: Number.isFinite(Number(card.step)) && Number(card.step) > 0 ? Number(card.step) : 1,
                  };
            base.unit = scale.unit;
            base.min = scale.min;
            base.max = scale.max;
            base.step = scale.step;
          } else if (card.format === 'match_me') {
            const diff = Number(card.difficulty);
            base.difficulty = diff === 2 || diff === 3 ? diff : 1;
            base.options = Array.isArray(card.options)
              ? card.options.map((opt) => String(opt || '').trim()).filter(Boolean)
              : [];
          } else if (card.format === 'nischen_top_3') {
            const validDecks = (App.PlayData && App.PlayData.PLAY_TOP3_DECKS) || [];
            base.top3Deck = validDecks.some((d) => d.id === card.top3Deck)
              ? card.top3Deck
              : 'gruppen_top_3';
          } else if (card.format === 'skalen_ranking') {
            base.lowLabel =
              typeof card.lowLabel === 'string' && card.lowLabel.trim()
                ? card.lowLabel.trim()
                : 'Extrem niedrig';
            base.highLabel =
              typeof card.highLabel === 'string' && card.highLabel.trim()
                ? card.highLabel.trim()
                : 'Extrem hoch';
          }
          return base;
        });
    } catch (_err) {
      return [];
    }
  }

  /**
   * Speichert alle selbst erstellten Spielkarten persistent.
   * @param {import('./types').PlayCard[]} cards
   */
  function saveCustomCards(cards) {
    const normalized = Array.isArray(cards) ? cards : [];
    const serialized = JSON.stringify(normalized);
    customCardsFallback = serialized;
    writeStorage(CUSTOM_CARDS_KEY, serialized);
  }

  /**
   * Lädt den kompletten Zustand für den Reiter „Spielen“.
   * @returns {import('./types').PlayTabState}
   */
  function loadPlayState() {
    const base = App.PlayLogic.createInitialPlayState();
    const customCards = loadCustomCards();
    const raw = readStorage(PLAY_SETTINGS_KEY, settingsFallback);

    if (!raw) {
      return {
        ...base,
        customCards,
      };
    }

    try {
      const parsed = JSON.parse(raw);
      const validFormatIds = App.PlayData.PLAY_FORMATS.map((f) => f.id);
      const validSources = ['app', 'custom', 'mixed'];
      const validVibes = ['all', ...App.PlayData.PLAY_VIBES.map((v) => v.id)];

      const selectedFormat = validFormatIds.includes(parsed.selectedFormat)
        ? parsed.selectedFormat
        : base.selectedFormat;

      const sourceByFormat = { ...base.sourceByFormat };
      if (parsed.sourceByFormat && typeof parsed.sourceByFormat === 'object') {
        validFormatIds.forEach((fid) => {
          const savedSource = parsed.sourceByFormat[fid];
          if (validSources.includes(savedSource)) {
            sourceByFormat[fid] = savedSource;
          }
        });
      }

      const selectedVibe = validVibes.includes(parsed.selectedVibe)
        ? parsed.selectedVibe
        : 'all';

      const parsedRounds = Math.floor(Number(parsed.roundCount));
      const roundCount =
        Number.isFinite(parsedRounds) && parsedRounds >= 1 && parsedRounds <= 10
          ? parsedRounds
          : base.roundCount;

      return {
        selectedFormat,
        sourceByFormat,
        selectedVibe,
        roundCount,
        customCards,
      };
    } catch (_err) {
      return {
        ...base,
        customCards,
      };
    }
  }

  /**
   * Speichert Filter-Einstellungen und eigene Karten des Reiters „Spielen“.
   * @param {import('./types').PlayTabState} playState
   */
  function savePlayState(playState) {
    const settingsPayload = {
      selectedFormat: playState.selectedFormat,
      sourceByFormat: playState.sourceByFormat,
      selectedVibe: playState.selectedVibe,
      roundCount: playState.roundCount,
    };
    const serializedSettings = JSON.stringify(settingsPayload);
    settingsFallback = serializedSettings;
    writeStorage(PLAY_SETTINGS_KEY, serializedSettings);
    saveCustomCards(playState.customCards || []);
  }

  /**
   * Lädt den zuletzt geöffneten Hauptreiter ('heute' | 'spielen').
   * @returns {'heute' | 'spielen'}
   */
  function loadActiveTab() {
    const saved = readStorage(ACTIVE_TAB_KEY, activeTabFallback);
    if (saved === 'spielen' || saved === 'heute') {
      activeTabFallback = saved;
      return saved;
    }
    return 'heute';
  }

  /**
   * Speichert den aktiven Hauptreiter.
   * @param {'heute' | 'spielen'} tabId
   */
  function saveActiveTab(tabId) {
    if (tabId !== 'heute' && tabId !== 'spielen') return;
    activeTabFallback = tabId;
    writeStorage(ACTIVE_TAB_KEY, tabId);
  }

  /**
   * Lädt die Map bereits gespielter Karten-IDs.
   * @returns {Record<string, boolean>}
   */
  function loadPlayedCardIds() {
    const raw = readStorage(PLAYED_CARDS_KEY, playedCardsFallback);
    if (!raw) return {};
    try {
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return {};
      }
      const normalized = {};
      Object.keys(parsed).forEach((id) => {
        if (parsed[id]) {
          normalized[String(id)] = true;
        }
      });
      return normalized;
    } catch (_err) {
      return {};
    }
  }

  /**
   * Speichert die Map bereits gespielter Karten-IDs persistent.
   * @param {Record<string, boolean>} playedMap
   */
  function savePlayedCardIds(playedMap) {
    const normalized = {};
    if (playedMap && typeof playedMap === 'object') {
      Object.keys(playedMap).forEach((id) => {
        if (playedMap[id]) {
          normalized[String(id)] = true;
        }
      });
    }
    const serialized = JSON.stringify(normalized);
    playedCardsFallback = serialized;
    writeStorage(PLAYED_CARDS_KEY, serialized);
  }

  /**
   * Setzt den Verlauf bereits gespielter Karten vollständig zurück.
   * @returns {Record<string, boolean>}
   */
  function clearPlayedCardIds() {
    playedCardsFallback = null;
    try {
      if (root.localStorage) {
        root.localStorage.removeItem(PLAYED_CARDS_KEY);
      }
    } catch (_err) {
      // Ignorieren
    }
    return {};
  }

  App.PlayStorage = {
    PLAY_SETTINGS_KEY,
    CUSTOM_CARDS_KEY,
    PLAYED_CARDS_KEY,
    ACTIVE_TAB_KEY,
    loadCustomCards,
    saveCustomCards,
    loadPlayedCardIds,
    savePlayedCardIds,
    clearPlayedCardIds,
    loadPlayState,
    savePlayState,
    loadActiveTab,
    saveActiveTab,
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
