/**
 * Lokale Persistenz für den Hauptreiter „Heute“ via localStorage
 * mit sicherem In-Memory-Fallback.
 */
(function (root) {
  'use strict';

  const App = (root.KonversationApp = root.KonversationApp || {});

  const STORAGE_KEY = 'konversations_app_heute_state_v1';
  const THEME_STORAGE_KEY = 'konversations_app_theme_v1';
  const SETTINGS_STORAGE_KEY = 'konversations_app_settings_v1';

  const DEFAULT_SETTINGS = {
    hidePlayedCards: false,
    advocatusTimerSeconds: 60,
    startTab: 'last',
    animationsEnabled: true,
    musicEnabled: true,
    musicVolume: 20,
  };

  let memoryFallback = null;
  let themeFallback = 'light';
  let settingsFallback = null;

  /**
   * Lädt den gespeicherten Zustand und synchronisiert auf das aktuelle Datum,
   * sofern kein explizites Testdatum beibehalten werden soll.
   * @returns {import('./types').TodayTabState}
   */
  function loadState() {
    const todayIso = App.Logic.getDateParts().isoDate;
    const baseState = App.Logic.createInitialState(todayIso);

    let raw = null;
    try {
      raw = root.localStorage ? root.localStorage.getItem(STORAGE_KEY) : memoryFallback;
    } catch (_err) {
      raw = memoryFallback;
    }

    if (!raw) {
      return baseState;
    }

    try {
      const parsed = JSON.parse(raw);
      const savedSkill = parsed.focusSkill && parsed.focusSkill.activeSkill;
      const useSavedSkill =
        savedSkill &&
        savedSkill.id &&
        savedSkill.id !== 'skill:placeholder:stage-1:exercise-1';

      return {
        ...baseState,
        ...parsed,
        activeDateIso: todayIso,
        levelState: {
          ...baseState.levelState,
          ...(parsed.levelState || {}),
        },
        focusSkill: {
          activeSkill: useSavedSkill
            ? {
                ...baseState.focusSkill.activeSkill,
                ...savedSkill,
              }
            : { ...baseState.focusSkill.activeSkill },
          completedExerciseIds: {
            ...((parsed.focusSkill && parsed.focusSkill.completedExerciseIds) ||
              {}),
          },
        },
        expandedFollowUps: parsed.expandedFollowUps || {},
        favorites: parsed.favorites || {},
        starterNotesById: parsed.starterNotesById || {},
        dailyTop3NotesById: parsed.dailyTop3NotesById || {},
        completedRadarByDate: parsed.completedRadarByDate || {},
        checkInByDate: parsed.checkInByDate || {},
      };
    } catch (_err) {
      return baseState;
    }
  }

  /**
   * Speichert den Zustand persistent.
   * @param {import('./types').TodayTabState} state
   */
  function saveState(state) {
    const serialized = JSON.stringify(state);
    memoryFallback = serialized;
    try {
      if (root.localStorage) {
        root.localStorage.setItem(STORAGE_KEY, serialized);
      }
    } catch (_err) {
      // Ignorieren, falls localStorage deaktiviert ist
    }
  }

  /**
   * Setzt den gespeicherten Zustand vollständig zurück.
   * @returns {import('./types').TodayTabState}
   */
  function resetState() {
    memoryFallback = null;
    try {
      if (root.localStorage) {
        root.localStorage.removeItem(STORAGE_KEY);
      }
    } catch (_err) {
      // Ignorieren
    }
    const fresh = App.Logic.createInitialState();
    saveState(fresh);
    return fresh;
  }

  /**
   * Lädt das bevorzugte Farbschema ('light' | 'dark').
   * @returns {'light' | 'dark'}
   */
  function loadTheme() {
    try {
      const saved = root.localStorage
        ? root.localStorage.getItem(THEME_STORAGE_KEY)
        : null;
      if (saved === 'light' || saved === 'dark') {
        themeFallback = saved;
        return saved;
      }
    } catch (_err) {
      // Fallback nutzen
    }
    if (
      root.matchMedia &&
      root.matchMedia('(prefers-color-scheme: dark)').matches
    ) {
      return 'dark';
    }
    return themeFallback;
  }

  /**
   * Speichert das gewählte Farbschema.
   * @param {'light' | 'dark'} theme
   */
  function saveTheme(theme) {
    if (theme !== 'light' && theme !== 'dark') return;
    themeFallback = theme;
    try {
      if (root.localStorage) {
        root.localStorage.setItem(THEME_STORAGE_KEY, theme);
      }
    } catch (_err) {
      // Ignorieren
    }
  }

  /**
   * Normalisiert und validiert ein Einstellungs-Objekt.
   * @param {Partial<import('./types').AppSettings> | null | undefined} input
   * @returns {import('./types').AppSettings}
   */
  function normalizeSettings(input) {
    const src = input && typeof input === 'object' ? input : {};
    const validTimers = [30, 60, 90];
    const validStartTabs = ['last', 'heute', 'spielen'];

    return {
      hidePlayedCards:
        typeof src.hidePlayedCards === 'boolean'
          ? src.hidePlayedCards
          : DEFAULT_SETTINGS.hidePlayedCards,
      advocatusTimerSeconds: validTimers.includes(src.advocatusTimerSeconds)
        ? src.advocatusTimerSeconds
        : DEFAULT_SETTINGS.advocatusTimerSeconds,
      startTab: validStartTabs.includes(src.startTab)
        ? src.startTab
        : DEFAULT_SETTINGS.startTab,
      animationsEnabled:
        typeof src.animationsEnabled === 'boolean'
          ? src.animationsEnabled
          : DEFAULT_SETTINGS.animationsEnabled,
      musicEnabled:
        typeof src.musicEnabled === 'boolean'
          ? src.musicEnabled
          : DEFAULT_SETTINGS.musicEnabled,
      musicVolume:
        typeof src.musicVolume === 'number' && Number.isFinite(src.musicVolume)
          ? Math.max(0, Math.min(100, Math.round(src.musicVolume)))
          : DEFAULT_SETTINGS.musicVolume,
    };
  }

  /**
   * Lädt die allgemeinen App-Einstellungen.
   * @returns {import('./types').AppSettings}
   */
  function loadSettings() {
    let raw = null;
    try {
      raw = root.localStorage
        ? root.localStorage.getItem(SETTINGS_STORAGE_KEY)
        : settingsFallback;
    } catch (_err) {
      raw = settingsFallback;
    }

    if (!raw) {
      return { ...DEFAULT_SETTINGS };
    }

    try {
      return normalizeSettings(JSON.parse(raw));
    } catch (_err) {
      return { ...DEFAULT_SETTINGS };
    }
  }

  /**
   * Speichert die allgemeinen App-Einstellungen persistent.
   * @param {import('./types').AppSettings} settings
   * @returns {import('./types').AppSettings}
   */
  function saveSettings(settings) {
    const normalized = normalizeSettings(settings);
    const serialized = JSON.stringify(normalized);
    settingsFallback = serialized;
    try {
      if (root.localStorage) {
        root.localStorage.setItem(SETTINGS_STORAGE_KEY, serialized);
      }
    } catch (_err) {
      // Ignorieren, falls localStorage deaktiviert ist
    }
    return normalized;
  }

  App.Storage = {
    STORAGE_KEY,
    THEME_STORAGE_KEY,
    SETTINGS_STORAGE_KEY,
    DEFAULT_SETTINGS,
    loadState,
    saveState,
    resetState,
    loadTheme,
    saveTheme,
    loadSettings,
    saveSettings,
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
