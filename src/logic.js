/**
 * Reine Anwendungslogik für den Hauptreiter „Heute“.
 * Enthält Datumsverknüpfung, Level-System (3 Über-Level × 5 Unter-Stufen),
 * Tageskontext-Steuerung, Favoriten, Tages-Radar und Skill-Übungsstatus.
 */
(function (root) {
  'use strict';

  const App = (root.KonversationApp = root.KonversationApp || {});

  /**
   * Liefert lokale Kalenderdaten (Tag, Monat, ISO-Datum).
   * @param {Date|string} [dateInput]
   * @returns {{ isoDate: string, day: number, month: number, formattedDate: string }}
   */
  function getDateParts(dateInput) {
    let dateObj;
    if (typeof dateInput === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateInput)) {
      const [y, m, d] = dateInput.split('-').map(Number);
      dateObj = new Date(y, m - 1, d);
    } else if (dateInput instanceof Date && !Number.isNaN(dateInput.getTime())) {
      dateObj = dateInput;
    } else {
      dateObj = new Date();
    }

    const year = dateObj.getFullYear();
    const month = dateObj.getMonth() + 1;
    const day = dateObj.getDate();
    const paddedMonth = String(month).padStart(2, '0');
    const paddedDay = String(day).padStart(2, '0');

    return {
      isoDate: `${year}-${paddedMonth}-${paddedDay}`,
      day,
      month,
      formattedDate: `${paddedDay}.${paddedMonth}.`,
    };
  }

  /**
   * Erzeugt den initialen Standardzustand für den Reiter „Heute“.
   * @param {string} [isoDate]
   * @returns {import('./types').TodayTabState}
   */
  function createInitialState(isoDate) {
    const Data = App.Data;
    const activeDateIso = isoDate || getDateParts().isoDate;

    return {
      activeDateIso,
      selectedDayContext: Data.DAY_CONTEXT_OPTIONS[0].id,
      expandedFollowUps: {},
      favorites: {},
      starterNotesById: {},
      dailyTop3NotesById: {},
      completedRadarByDate: {},
      levelState: {
        overLevel: 1,
        subLevel: 1,
        progressInSubLevel: 0,
        stepsPerSubLevel: Data.LEVEL_CONFIG.stepsPerSubLevel,
        totalProgress: 0,
        courageBadges: 0,
        streak: 0,
      },
      checkInByDate: {},
      focusSkill: {
        activeSkill: { ...Data.DEFAULT_FOCUS_SKILL_PLACEHOLDER },
        completedExerciseIds: {},
      },
    };
  }

  /**
   * Berechnet das nächste Level-Objekt bei +1 Level-Fortschritt.
   * 3 Über-Level mit je 5 Unter-Stufen.
   * @param {import('./types').LevelProgressState} levelState
   * @returns {import('./types').LevelProgressState}
   */
  function advanceLevelProgress(levelState) {
    const { maxOverLevel, subLevelsPerOverLevel } = App.Data.LEVEL_CONFIG;
    const stepsPerSub = levelState.stepsPerSubLevel;

    const isAtMaxLevel =
      levelState.overLevel >= maxOverLevel &&
      levelState.subLevel >= subLevelsPerOverLevel;

    let nextOver = levelState.overLevel;
    let nextSub = levelState.subLevel;
    let nextProgress = levelState.progressInSubLevel + 1;

    if (isAtMaxLevel) {
      nextProgress = Math.min(nextProgress, stepsPerSub);
    } else if (nextProgress >= stepsPerSub) {
      nextProgress = 0;
      if (nextSub < subLevelsPerOverLevel) {
        nextSub = /** @type {import('./types').SubLevelNumber} */ (nextSub + 1);
      } else if (nextOver < maxOverLevel) {
        nextOver = /** @type {import('./types').OverLevelNumber} */ (
          nextOver + 1
        );
        nextSub = 1;
      }
    }

    return {
      ...levelState,
      overLevel: nextOver,
      subLevel: nextSub,
      progressInSubLevel: nextProgress,
      totalProgress: levelState.totalProgress + 1,
    };
  }

  /**
   * Wechselt den ausgewählten Tageskontext.
   * @param {import('./types').TodayTabState} state
   * @param {import('./types').DayContextId} dayContextId
   * @returns {import('./types').TodayTabState}
   */
  function setDayContext(state, dayContextId) {
    const isValid = App.Data.DAY_CONTEXT_OPTIONS.some(
      (opt) => opt.id === dayContextId
    );
    if (!isValid || state.selectedDayContext === dayContextId) {
      return state;
    }
    return {
      ...state,
      selectedDayContext: dayContextId,
    };
  }

  /**
   * Liefert die aktive Daily Challenge passend zu Level & Tageskontext.
   * @param {import('./types').TodayTabState} state
   * @returns {import('./types').DailyChallengeItem}
   */
  function getActiveDailyChallenge(state) {
    const { overLevel, subLevel } = state.levelState;
    const key = `${overLevel}:${subLevel}:${state.selectedDayContext}`;
    return (
      App.Data.DAILY_CHALLENGE_CATALOG[key] ||
      App.Data.DAILY_CHALLENGE_CATALOG[`1:1:${state.selectedDayContext}`]
    );
  }

  /**
   * Klappt den Anschlussfragen-Bereich einer Karte auf oder zu.
   * @param {import('./types').TodayTabState} state
   * @param {string} starterId
   * @returns {import('./types').TodayTabState}
   */
  function toggleFollowUpExpanded(state, starterId) {
    const isCurrentlyExpanded = Boolean(state.expandedFollowUps[starterId]);
    return {
      ...state,
      expandedFollowUps: isCurrentlyExpanded ? {} : { [starterId]: true },
    };
  }

  /**
   * Normalisiert ein Top-3-Antwort-Tupel auf genau 3 Strings.
   * @param {unknown} tuple
   * @returns {[string, string, string]}
   */
  function normalizeTop3Tuple(tuple) {
    if (!Array.isArray(tuple)) return ['', '', ''];
    return [
      typeof tuple[0] === 'string' ? tuple[0] : '',
      typeof tuple[1] === 'string' ? tuple[1] : '',
      typeof tuple[2] === 'string' ? tuple[2] : '',
    ];
  }

  /**
   * Speichert oder entfernt ein Element als Favorit.
   * Übernimmt bei Top-3-Karten automatisch vorhandene Notizen.
   * @param {import('./types').TodayTabState} state
   * @param {string} itemId
   * @param {'conversation_starter' | 'on_this_day' | 'daily_top3' | 'play_top3'} sourceType
   * @param {{ title?: string, top3Answers?: [string, string, string], comment?: string }} [extra]
   * @returns {import('./types').TodayTabState}
   */
  function toggleFavorite(state, itemId, sourceType, extra) {
    const nextFavorites = { ...state.favorites };
    if (nextFavorites[itemId]) {
      delete nextFavorites[itemId];
    } else {
      /** @type {import('./types').FavoriteRecord} */
      const record = {
        id: itemId,
        sourceType,
        savedAtIsoDate: state.activeDateIso,
      };
      if (extra && typeof extra.title === 'string' && extra.title) {
        record.title = extra.title;
      }
      if (sourceType === 'daily_top3' || sourceType === 'play_top3') {
        const existingNotes =
          sourceType === 'daily_top3' && state.dailyTop3NotesById
            ? state.dailyTop3NotesById[itemId]
            : null;
        record.top3Answers = normalizeTop3Tuple(
          (extra && extra.top3Answers) || existingNotes
        );
        record.comment =
          extra && typeof extra.comment === 'string' ? extra.comment : '';
      }
      nextFavorites[itemId] = record;
    }
    return {
      ...state,
      favorites: nextFavorites,
    };
  }

  /**
   * Aktualisiert eine der 3 Vorbereitungs-Zeilen der täglichen Top 3.
   * Ist die Karte bereits als Favorit gespeichert, bleibt der Favorit synchron.
   * @param {import('./types').TodayTabState} state
   * @param {string} itemId
   * @param {number} rankIndex 0 | 1 | 2
   * @param {string} value
   * @returns {import('./types').TodayTabState}
   */
  function setDailyTop3Note(state, itemId, rankIndex, value) {
    if (!itemId || rankIndex < 0 || rankIndex > 2) return state;
    const current = normalizeTop3Tuple(
      state.dailyTop3NotesById && state.dailyTop3NotesById[itemId]
    );
    const nextTuple = /** @type {[string, string, string]} */ ([...current]);
    nextTuple[rankIndex] = String(value);

    const nextNotesById = {
      ...(state.dailyTop3NotesById || {}),
      [itemId]: nextTuple,
    };

    let nextFavorites = state.favorites;
    if (state.favorites && state.favorites[itemId]) {
      nextFavorites = {
        ...state.favorites,
        [itemId]: {
          ...state.favorites[itemId],
          top3Answers: nextTuple,
        },
      };
    }

    return {
      ...state,
      dailyTop3NotesById: nextNotesById,
      favorites: nextFavorites,
    };
  }

  /**
   * Aktualisiert eine der 3 gespeicherten Top-3-Zeilen eines Favoriten
   * (z. B. für gespeicherte Spiel-Top-3-Karten).
   * @param {import('./types').TodayTabState} state
   * @param {string} itemId
   * @param {number} rankIndex 0 | 1 | 2
   * @param {string} value
   * @returns {import('./types').TodayTabState}
   */
  function setFavoriteTop3Answer(state, itemId, rankIndex, value) {
    if (!itemId || rankIndex < 0 || rankIndex > 2) return state;
    const existing = state.favorites && state.favorites[itemId];
    if (!existing) return state;

    const current = normalizeTop3Tuple(existing.top3Answers);
    const nextTuple = /** @type {[string, string, string]} */ ([...current]);
    nextTuple[rankIndex] = String(value);

    const nextState = {
      ...state,
      favorites: {
        ...state.favorites,
        [itemId]: {
          ...existing,
          top3Answers: nextTuple,
        },
      },
    };

    if (existing.sourceType === 'daily_top3') {
      nextState.dailyTop3NotesById = {
        ...(state.dailyTop3NotesById || {}),
        [itemId]: nextTuple,
      };
    }

    return nextState;
  }

  /**
   * Speichert den optionalen offenen Kommentar zu einem gespeicherten Favoriten.
   * @param {import('./types').TodayTabState} state
   * @param {string} itemId
   * @param {string} comment
   * @returns {import('./types').TodayTabState}
   */
  function setFavoriteComment(state, itemId, comment) {
    const existing = state.favorites && state.favorites[itemId];
    if (!existing) return state;
    return {
      ...state,
      favorites: {
        ...state.favorites,
        [itemId]: {
          ...existing,
          comment: String(comment),
        },
      },
    };
  }

  /**
   * Hakt das Tages-Radar optional ab (ohne Streak-Zwang).
   * @param {import('./types').TodayTabState} state
   * @returns {import('./types').TodayTabState}
   */
  function toggleDailyRadarCompleted(state) {
    const isoDate = state.activeDateIso;
    return {
      ...state,
      completedRadarByDate: {
        ...state.completedRadarByDate,
        [isoDate]: !state.completedRadarByDate[isoDate],
      },
    };
  }

  /**
   * Führt einen der genau 3 Daily-Challenge-Check-ins aus:
   * - 'completed': +1 Level-Fortschritt, Serie +1
   * - 'completed_uncomfortable': +1 Level-Fortschritt, +1 Mut-Badge, Serie +1
   * - 'no_opportunity': neutraler Pausentag, erhält die Serie ohne Fortschritt
   *
   * @param {import('./types').TodayTabState} state
   * @param {import('./types').ChallengeCheckInOutcome} outcome
   * @returns {import('./types').TodayTabState}
   */
  function applyChallengeCheckIn(state, outcome) {
    const dateKey = state.activeDateIso;
    if (state.checkInByDate[dateKey]) {
      return state;
    }

    let nextLevelState = { ...state.levelState };

    if (outcome === 'completed') {
      nextLevelState = advanceLevelProgress(nextLevelState);
      nextLevelState.streak += 1;
    } else if (outcome === 'completed_uncomfortable') {
      nextLevelState = advanceLevelProgress(nextLevelState);
      nextLevelState.courageBadges += 1;
      nextLevelState.streak += 1;
    } else if (outcome === 'no_opportunity') {
      // Neutraler Pausentag: Serie bleibt unverändert erhalten
      nextLevelState.streak = state.levelState.streak;
    } else {
      return state;
    }

    return {
      ...state,
      levelState: nextLevelState,
      checkInByDate: {
        ...state.checkInByDate,
        [dateKey]: outcome,
      },
    };
  }

  /**
   * Speichert oder löscht eine persönliche Notiz auf der Rückseite einer Gesprächseinstiegs-Karte.
   * @param {import('./types').TodayTabState} state
   * @param {string} starterId
   * @param {string} value
   * @returns {import('./types').TodayTabState}
   */
  function setStarterNote(state, starterId, value) {
    if (!starterId) return state;
    const text = String(value || '');
    const nextNotes = { ...(state.starterNotesById || {}) };
    if (text.trim().length > 0) {
      nextNotes[starterId] = text;
    } else {
      delete nextNotes[starterId];
    }
    return {
      ...state,
      starterNotesById: nextNotes,
    };
  }

  /**
   * Hakt die aktive Fokus-Skill-Übung ab (ohne Zeitdruck oder Rückschritt).
   * @param {import('./types').TodayTabState} state
   * @returns {import('./types').TodayTabState}
   */
  function toggleFocusSkillCompleted(state) {
    const skillId = state.focusSkill.activeSkill.id;
    return {
      ...state,
      focusSkill: {
        ...state.focusSkill,
        completedExerciseIds: {
          ...state.focusSkill.completedExerciseIds,
          [skillId]: !state.focusSkill.completedExerciseIds[skillId],
        },
      },
    };
  }

  /**
   * Stellt alle Inhalte des Reiters „Heute“ für das aktive Datum zusammen.
   * @param {import('./types').TodayTabState} state
   */
  function getTodayViewModel(state) {
    const dateParts = getDateParts(state.activeDateIso);
    const starters = App.Data.createConversationStarterPlaceholders(
      dateParts.isoDate
    );
    const radar = App.Data.createDailyRadarPlaceholder(dateParts.isoDate);
    const onThisDay = App.Data.createOnThisDayPlaceholder(dateParts);
    const dailyTop3 = App.Data.createDailyTop3Item(dateParts.isoDate);
    const dailyTop3Notes = normalizeTop3Tuple(
      state.dailyTop3NotesById && state.dailyTop3NotesById[dailyTop3.id]
    );
    const dailyChallenge = getActiveDailyChallenge(state);

    return {
      dateParts,
      dayContextOptions: App.Data.DAY_CONTEXT_OPTIONS,
      selectedDayContext: state.selectedDayContext,
      starters,
      radar,
      radarCompleted: Boolean(state.completedRadarByDate[dateParts.isoDate]),
      onThisDay,
      dailyTop3,
      dailyTop3Notes,
      dailyChallenge,
      levelState: state.levelState,
      todayCheckIn: state.checkInByDate[dateParts.isoDate] || null,
      checkInOptions: App.Data.CHALLENGE_CHECKIN_OPTIONS,
      focusSkill: state.focusSkill.activeSkill,
      focusSkillCompleted: Boolean(
        state.focusSkill.completedExerciseIds[state.focusSkill.activeSkill.id]
      ),
      favorites: state.favorites,
      starterNotesById: state.starterNotesById || {},
      expandedFollowUps: state.expandedFollowUps,
    };
  }

  App.Logic = {
    getDateParts,
    createInitialState,
    advanceLevelProgress,
    setDayContext,
    getActiveDailyChallenge,
    toggleFollowUpExpanded,
    normalizeTop3Tuple,
    toggleFavorite,
    setStarterNote,
    setDailyTop3Note,
    setFavoriteTop3Answer,
    setFavoriteComment,
    toggleDailyRadarCompleted,
    applyChallengeCheckIn,
    toggleFocusSkillCompleted,
    getTodayViewModel,
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
