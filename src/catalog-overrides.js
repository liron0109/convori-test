/**
 * Gemeinsame Persistenz- & Override-Schicht für alle Fragen, Formate und Karten.
 *
 * Ermöglicht das Bearbeiten, Löschen und Hinzufügen eigener Karten in der
 * Karten-Zentrale (karten-zentrale.html) und wendet diese Änderungen automatisch
 * auch in der Haupt-App (index.html) an.
 */
(function (root) {
  'use strict';

  const App = (root.KonversationApp = root.KonversationApp || {});

  const OVERRIDES_KEY = 'konversations_app_catalog_overrides_v1';
  const CUSTOM_PLAY_CARDS_KEY = 'konversations_app_custom_cards_v1';

  const PLAY_FORMAT_IDS = [
    'entweder_oder',
    'nischen_top_3',
    'bida',
    'grenze_ziehen',
    'advocatus_diaboli',
    'overrated_underrated',
    'doppelgaenger',
    'match_me',
    'beste_antwort',
    'skalen_ranking',
  ];

  const HEUTE_CATEGORY_IDS = [
    'unbekannte',
    'bekannte',
    'beste_freunde',
    'tages_radar',
    'facts',
    'gruebel_top3',
  ];

  let memoryFallback = null;
  let baseSnapshot = null;

  function deepClone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function createEmptyOverrides() {
    return {
      version: 1,
      edits: {},
      deleted: {},
      customHeute: {},
    };
  }

  function readRawStorage(key) {
    try {
      if (root.localStorage) {
        return root.localStorage.getItem(key);
      }
    } catch (_err) {
      // Fallback
    }
    return null;
  }

  function writeRawStorage(key, value) {
    try {
      if (root.localStorage) {
        root.localStorage.setItem(key, value);
      }
    } catch (_err) {
      // Ignorieren
    }
  }

  /**
   * Erfasst einmalig den unveränderten Basis-Katalog aus den geladenen JS-Dateien,
   * bevor etwaige Overrides angewendet werden.
   */
  function captureBaseSnapshot() {
    if (baseSnapshot) return baseSnapshot;

    const catalog = App.QuestionsCatalog || {};
    const starters = catalog.starters || {};
    const data = App.Data || {};
    const playData = App.PlayData || {};

    baseSnapshot = {
      unbekannte: deepClone(starters.unbekannte || []),
      bekannte: deepClone(starters.bekannte || []),
      beste_freunde: deepClone(starters.beste_freunde || []),
      tages_radar: deepClone(catalog.dailyRadar || []),
      facts: deepClone(catalog.onThisDayList || []),
      gruebel_top3: deepClone(data.DAILY_TOP3_POOL || []),
      playAppCards: deepClone(playData.APP_CARD_PLACEHOLDERS || []),
    };

    return baseSnapshot;
  }

  function getBaseSnapshot() {
    return deepClone(captureBaseSnapshot());
  }

  function normalizeOverrides(rawObj) {
    const base = createEmptyOverrides();
    if (!rawObj || typeof rawObj !== 'object') return base;

    if (rawObj.edits && typeof rawObj.edits === 'object') {
      base.edits = { ...rawObj.edits };
    }
    if (rawObj.deleted && typeof rawObj.deleted === 'object') {
      Object.keys(rawObj.deleted).forEach((id) => {
        if (rawObj.deleted[id]) {
          base.deleted[id] = true;
        }
      });
    }
    if (rawObj.customHeute && typeof rawObj.customHeute === 'object') {
      HEUTE_CATEGORY_IDS.forEach((catId) => {
        const list = rawObj.customHeute[catId];
        if (Array.isArray(list)) {
          base.customHeute[catId] = list.filter(
            (item) => item && typeof item === 'object' && item.id
          );
        }
      });
    }
    return base;
  }

  function loadOverrides() {
    const raw = readRawStorage(OVERRIDES_KEY) || memoryFallback;
    if (!raw) return createEmptyOverrides();
    try {
      return normalizeOverrides(JSON.parse(raw));
    } catch (_err) {
      return createEmptyOverrides();
    }
  }

  function saveOverrides(overrides) {
    const normalized = normalizeOverrides(overrides);
    const serialized = JSON.stringify(normalized);
    memoryFallback = serialized;
    writeRawStorage(OVERRIDES_KEY, serialized);
  }

  function resetOverrides() {
    const empty = createEmptyOverrides();
    saveOverrides(empty);
    return empty;
  }

  function loadCustomPlayCards() {
    const raw = readRawStorage(CUSTOM_PLAY_CARDS_KEY);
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
            const rawMin = Number(card.min);
            const rawMax = Number(card.max);
            const rawStep = Number(card.step);
            base.unit =
              typeof card.unit === 'string' && card.unit.trim()
                ? card.unit.trim()
                : 'Minuten';
            base.min = Number.isFinite(rawMin) ? rawMin : 0;
            base.max = Number.isFinite(rawMax) && rawMax > base.min ? rawMax : base.min + 100;
            if (Number.isFinite(rawStep) && rawStep > 0) {
              base.step = rawStep;
            }
          } else if (card.format === 'match_me') {
            const diff = Number(card.difficulty);
            base.difficulty = diff === 2 || diff === 3 ? diff : 1;
            base.options = Array.isArray(card.options)
              ? card.options.map((opt) => String(opt || '').trim()).filter(Boolean)
              : [];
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

  function saveCustomPlayCards(cards) {
    const normalized = Array.isArray(cards) ? cards : [];
    writeRawStorage(CUSTOM_PLAY_CARDS_KEY, JSON.stringify(normalized));
  }

  function getFactItemId(entry) {
    return entry.id || `fact-${entry.key}`;
  }

  function mergeList(baseList, customList, overrides, idGetter) {
    const result = [];
    baseList.forEach((item) => {
      const id = idGetter ? idGetter(item) : item.id;
      if (overrides.deleted[id]) return;
      const edit = overrides.edits[id];
      result.push(edit ? { ...item, ...edit } : { ...item });
    });

    (customList || []).forEach((item) => {
      if (overrides.deleted[item.id]) return;
      const edit = overrides.edits[item.id];
      result.push(edit ? { ...item, ...edit, isCustom: true } : { ...item, isCustom: true });
    });

    return result;
  }

  function replaceArrayContents(targetArr, nextItems) {
    if (!Array.isArray(targetArr)) return;
    targetArr.splice(0, targetArr.length, ...nextItems);
  }

  /**
   * Wendet gespeicherte Bearbeitungen, Löschungen und eigene Heute-Karten
   * direkt auf die geladenen Katalog-Arrays an (für index.html).
   */
  function applyOverridesToRuntime() {
    const snap = captureBaseSnapshot();
    const overrides = loadOverrides();

    if (App.QuestionsCatalog && App.QuestionsCatalog.starters) {
      ['unbekannte', 'bekannte', 'beste_freunde'].forEach((levelId) => {
        const merged = mergeList(
          snap[levelId],
          overrides.customHeute[levelId],
          overrides
        );
        if (merged.length > 0) {
          replaceArrayContents(App.QuestionsCatalog.starters[levelId], merged);
        }
      });

      const mergedRadar = mergeList(
        snap.tages_radar,
        overrides.customHeute.tages_radar,
        overrides
      );
      if (mergedRadar.length > 0) {
        replaceArrayContents(App.QuestionsCatalog.dailyRadar, mergedRadar);
      }

      const mergedFacts = mergeList(
        snap.facts,
        overrides.customHeute.facts,
        overrides,
        getFactItemId
      );
      if (mergedFacts.length > 0) {
        replaceArrayContents(App.QuestionsCatalog.onThisDayList, mergedFacts);
        if (App.QuestionsCatalog.onThisDayByKey) {
          Object.keys(App.QuestionsCatalog.onThisDayByKey).forEach((k) => {
            delete App.QuestionsCatalog.onThisDayByKey[k];
          });
          mergedFacts.forEach((entry) => {
            if (entry.key) {
              App.QuestionsCatalog.onThisDayByKey[entry.key] = entry;
            }
          });
        }
      }
    }

    if (App.Data && Array.isArray(App.Data.DAILY_TOP3_POOL)) {
      const mergedTop3 = mergeList(
        snap.gruebel_top3,
        overrides.customHeute.gruebel_top3,
        overrides
      );
      if (mergedTop3.length > 0) {
        replaceArrayContents(App.Data.DAILY_TOP3_POOL, mergedTop3);
      }
    }

    if (App.PlayData && Array.isArray(App.PlayData.APP_CARD_PLACEHOLDERS)) {
      const mergedPlayApp = mergeList(snap.playAppCards, [], overrides);
      replaceArrayContents(App.PlayData.APP_CARD_PLACEHOLDERS, mergedPlayApp);
    }
  }

  // Immer erst den unveränderten Basis-Katalog sichern
  captureBaseSnapshot();

  // In der Haupt-App automatisch anwenden, außer eine Seite (z. B. Karten-Zentrale)
  // setzt window.IMPULS_SKIP_AUTO_OVERRIDES = true.
  if (!root.IMPULS_SKIP_AUTO_OVERRIDES) {
    applyOverridesToRuntime();
  }

  App.CatalogOverrides = {
    OVERRIDES_KEY,
    CUSTOM_PLAY_CARDS_KEY,
    PLAY_FORMAT_IDS,
    HEUTE_CATEGORY_IDS,
    getBaseSnapshot,
    loadOverrides,
    saveOverrides,
    resetOverrides,
    loadCustomPlayCards,
    saveCustomPlayCards,
    applyOverridesToRuntime,
    getFactItemId,
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
