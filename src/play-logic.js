/**
 * Reine Spiellogik für den Hauptreiter „Spielen“:
 * Filterung nach Format/Quelle/Stimmung, unauffälliges Mischen,
 * Kartenerstellung im JSON-Schema und Timer-Formatierung.
 */
(function (root) {
  'use strict';

  const App = (root.KonversationApp = root.KonversationApp || {});

  /**
   * Erstellt die Standard-Quelleneinstellung je Spielformat.
   * @returns {Record<import('./types').PlayFormatId, import('./types').PlaySourceMode>}
   */
  function createDefaultSourceByFormat() {
    const map = {};
    App.PlayData.PLAY_FORMATS.forEach((format) => {
      map[format.id] = 'app';
    });
    return map;
  }

  /**
   * Erzeugt den initialen Zustand des Reiters „Spielen“.
   * @returns {import('./types').PlayTabState}
   */
  function createInitialPlayState() {
    return {
      selectedFormat: App.PlayData.PLAY_FORMATS[0].id,
      sourceByFormat: createDefaultSourceByFormat(),
      selectedVibe: 'all',
      roundCount: 5,
      customCards: [],
    };
  }

  /**
   * Gibt die aktive Quelle für das aktuell gewählte Format zurück.
   * @param {import('./types').PlayTabState} playState
   * @returns {import('./types').PlaySourceMode}
   */
  function getActiveSource(playState) {
    return (
      (playState.sourceByFormat &&
        playState.sourceByFormat[playState.selectedFormat]) ||
      'app'
    );
  }

  /**
   * Fisher-Yates-Shuffle (erzeugt eine neue, zufällig gemischte Kopie).
   * @template T
   * @param {T[]} list
   * @returns {T[]}
   */
  function shuffleList(list) {
    const copy = list.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  /**
   * Filtert Karten nach Format, Quelle und optionalem Stimmungs-Filter.
   * Im Modus „Gemischt“ werden eigene Karten unauffällig unter den App-Vorrat gemischt.
   * Optional können bereits gespielte Karten ausgeblendet werden.
   *
   * @param {import('./types').PlayTabState} playState
   * @param {{ hidePlayedCards?: boolean; playedCardIds?: Record<string, boolean> }} [options]
   * @returns {import('./types').PlayCard[]}
   */
  function getEligibleCards(playState, options) {
    const formatId = playState.selectedFormat;
    const source = getActiveSource(playState);
    const vibe = playState.selectedVibe || 'all';

    const appPool = App.PlayData.APP_CARD_PLACEHOLDERS.filter(
      (card) => card.format === formatId
    );
    const customPool = (playState.customCards || []).filter(
      (card) => card.format === formatId
    );

    let combined = [];
    if (source === 'app') {
      combined = appPool;
    } else if (source === 'custom') {
      combined = customPool;
    } else {
      combined = appPool.concat(customPool);
    }

    if (vibe !== 'all') {
      combined = combined.filter((card) => card.vibe === vibe);
    }

    if (
      formatId === 'nischen_top_3' &&
      options &&
      options.top3Deck &&
      options.top3Deck !== 'all'
    ) {
      combined = combined.filter(
        (card) => (card.top3Deck || 'gruppen_top_3') === options.top3Deck
      );
    }

    if (
      options &&
      options.hidePlayedCards &&
      options.playedCardIds &&
      typeof options.playedCardIds === 'object'
    ) {
      combined = combined.filter((card) => !options.playedCardIds[card.id]);
    }

    return combined;
  }

  /**
   * Erzeugt einen neu gemischten Karten-Stapel für die aktuelle Filterkombination.
   * @param {import('./types').PlayTabState} playState
   * @param {{ hidePlayedCards?: boolean; playedCardIds?: Record<string, boolean> }} [options]
   * @returns {import('./types').PlayCard[]}
   */
  function buildShuffledDeck(playState, options) {
    return shuffleList(getEligibleCards(playState, options));
  }

  /**
   * Entfernt alle als gespielt markierten Karten-IDs eines bestimmten Spielformats.
   * @param {Record<string, boolean>} playedCardIds
   * @param {import('./types').PlayFormatId} formatId
   * @param {import('./types').PlayCard[]} [customCards]
   * @returns {Record<string, boolean>}
   */
  function clearPlayedCardsForFormat(playedCardIds, formatId, customCards) {
    const next = { ...(playedCardIds || {}) };
    App.PlayData.APP_CARD_PLACEHOLDERS.forEach((card) => {
      if (card.format === formatId) {
        delete next[card.id];
      }
    });
    (customCards || []).forEach((card) => {
      if (card.format === formatId) {
        delete next[card.id];
      }
    });
    return next;
  }

  /**
   * Zählt vorhandene eigene Karten für ein bestimmtes Format.
   * @param {import('./types').PlayTabState} playState
   * @param {import('./types').PlayFormatId} formatId
   * @returns {number}
   */
  function countCustomCardsForFormat(playState, formatId) {
    return (playState.customCards || []).filter((c) => c.format === formatId)
      .length;
  }

  /**
   * Erzeugt eine neue selbst erstellte Karte im sauberen JSON-Datenmodell.
   * @param {{
   *   format: import('./types').PlayFormatId;
   *   main_text?: string;
   *   option_a?: string;
   *   option_b?: string;
   *   twist?: string;
   *   vibe?: import('./types').PlayVibeId;
   * }} input
   * @returns {import('./types').PlayCard}
   */
  function createCustomCard(input) {
    const formatConfig = App.PlayData.getFormatById(input.format);
    const isDual = formatConfig.hasDualOptions;
    const timestamp = Date.now();
    const randomSuffix = Math.random().toString(36).slice(2, 7);

    const validVibe = App.PlayData.PLAY_VIBES.some((v) => v.id === input.vibe)
      ? input.vibe
      : 'locker_lustig';

    const card = {
      id: `play:custom:${formatConfig.id}:${timestamp}_${randomSuffix}`,
      format: formatConfig.id,
      main_text: isDual ? '' : String(input.main_text || '').trim(),
      option_a: isDual ? String(input.option_a || '').trim() : '',
      option_b: isDual ? String(input.option_b || '').trim() : '',
      twist: String(input.twist || '').trim(),
      vibe: validVibe,
      isCustom: true,
      createdAt: new Date(timestamp).toISOString(),
    };

    if (formatConfig.id === 'nischen_top_3') {
      const validTop3Deck =
        App.PlayData.PLAY_TOP3_DECKS &&
        App.PlayData.PLAY_TOP3_DECKS.some((d) => d.id === input.top3Deck)
          ? input.top3Deck
          : 'gruppen_top_3';
      card.top3Deck = validTop3Deck;
    } else if (formatConfig.id === 'grenze_ziehen') {
      const scale = normalizeGrenzeScale(input);
      card.unit = scale.unit;
      card.min = scale.min;
      card.max = scale.max;
      card.step = scale.step;
    } else if (formatConfig.id === 'match_me') {
      const rawDiff = Number(input.difficulty);
      card.difficulty = rawDiff === 2 || rawDiff === 3 ? rawDiff : 1;
      card.options = normalizeMatchMeOptionsPool(input.options);
    } else if (formatConfig.id === 'skalen_ranking') {
      const labels = normalizeSkalenRankingLabels(input);
      card.lowLabel = labels.lowLabel;
      card.highLabel = labels.highLabel;
    }

    return card;
  }

  /**
   * Fügt eine neue eigene Karte zum State hinzu.
   * Wechselt die Quelle für dieses Format optional von 'app' auf 'mixed',
   * damit die neue Karte direkt im Spielmodus auftauchen kann.
   *
   * @param {import('./types').PlayTabState} playState
   * @param {import('./types').PlayCard} newCard
   * @returns {import('./types').PlayTabState}
   */
  function addCustomCard(playState, newCard) {
    const currentSource =
      (playState.sourceByFormat && playState.sourceByFormat[newCard.format]) ||
      'app';

    const nextSourceByFormat = {
      ...playState.sourceByFormat,
      [newCard.format]: currentSource === 'app' ? 'mixed' : currentSource,
    };

    return {
      ...playState,
      sourceByFormat: nextSourceByFormat,
      customCards: [newCard, ...(playState.customCards || [])],
    };
  }

  /**
   * Aktualisiert das aktive Format.
   * @param {import('./types').PlayTabState} playState
   * @param {import('./types').PlayFormatId} formatId
   * @returns {import('./types').PlayTabState}
   */
  function setSelectedFormat(playState, formatId) {
    const exists = App.PlayData.PLAY_FORMATS.some((f) => f.id === formatId);
    if (!exists || playState.selectedFormat === formatId) return playState;
    return {
      ...playState,
      selectedFormat: formatId,
    };
  }

  /**
   * Aktualisiert den Quellen-Umschalter für das aktuell gewählte Format.
   * @param {import('./types').PlayTabState} playState
   * @param {import('./types').PlaySourceMode} sourceMode
   * @returns {import('./types').PlayTabState}
   */
  function setSourceForActiveFormat(playState, sourceMode) {
    if (!['app', 'custom', 'mixed'].includes(sourceMode)) return playState;
    if (getActiveSource(playState) === sourceMode) return playState;
    return {
      ...playState,
      sourceByFormat: {
        ...playState.sourceByFormat,
        [playState.selectedFormat]: sourceMode,
      },
    };
  }

  /**
   * Aktualisiert den optionalen Stimmungs-Filter.
   * @param {import('./types').PlayTabState} playState
   * @param {import('./types').PlayVibeFilter} vibeFilter
   * @returns {import('./types').PlayTabState}
   */
  function setSelectedVibe(playState, vibeFilter) {
    const valid =
      vibeFilter === 'all' ||
      App.PlayData.PLAY_VIBES.some((v) => v.id === vibeFilter);
    if (!valid || playState.selectedVibe === vibeFilter) return playState;
    return {
      ...playState,
      selectedVibe: vibeFilter,
    };
  }

  /**
   * Aktualisiert den gewählten Top-3-Spielstapel ('all' | 'gruppen_top_3' | 'persoenlich_raten').
   * @param {import('./types').PlayTabState} playState
   * @param {import('./types').PlayTop3DeckFilter} deckFilter
   * @returns {import('./types').PlayTabState}
   */
  function setSelectedTop3Deck(playState, deckFilter) {
    const valid =
      deckFilter === 'all' ||
      (App.PlayData.PLAY_TOP3_DECKS &&
        App.PlayData.PLAY_TOP3_DECKS.some((d) => d.id === deckFilter));
    if (!valid || playState.selectedTop3Deck === deckFilter) return playState;
    return {
      ...playState,
      selectedTop3Deck: deckFilter,
    };
  }

  /**
   * Aktualisiert die gewählte Rundenanzahl (1 bis 10).
   * @param {import('./types').PlayTabState} playState
   * @param {number} count
   * @returns {import('./types').PlayTabState}
   */
  function setRoundCount(playState, count) {
    const parsed = Math.floor(Number(count));
    if (!Number.isFinite(parsed) || parsed < 1 || parsed > 10) {
      return playState;
    }
    if (playState.roundCount === parsed) return playState;
    return {
      ...playState,
      roundCount: parsed,
    };
  }

  /**
   * Formatiert Sekunden als MM:SS (z. B. 60 -> "01:00").
   * @param {number} totalSeconds
   * @returns {string}
   */
  function formatCountdown(totalSeconds) {
    const safe = Math.max(0, Math.floor(totalSeconds));
    const mins = Math.floor(safe / 60);
    const secs = safe % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  /* =========================================================================
   * Generische Multiplayer-Rundenlogik & „Entweder-oder“-Auswertung
   * ========================================================================= */

  /**
   * Begrenzt den globalen Standard-Runden-Timer auf 10 bis 180 Sekunden (bis zu 3 Minuten).
   * @param {number} seconds
   * @returns {number}
   */
  function clampRoundTimerSeconds(seconds) {
    const cfg = (App.PlayData && App.PlayData.ROUND_TIMER_CONFIG) || {
      minSeconds: 10,
      maxSeconds: 180,
      defaultSeconds: 30,
    };
    const parsed = Math.round(Number(seconds));
    if (!Number.isFinite(parsed)) return cfg.defaultSeconds;
    return Math.max(cfg.minSeconds, Math.min(cfg.maxSeconds, parsed));
  }

  /**
   * Berechnet die Punktestaffelung für „Entweder-oder“ anhand der Teilnehmerzahl:
   * - 2–4 Spieler (auch 1 im Solo-Test): Nur exakter Treffer = +3 Punkte
   * - 5–49 Spieler: Exakt = +3 Punkte, Abweichung ±1 = +1 Punkt
   * - Ab 50 Spielern: Exakt = +3 Punkte, Abweichung bis ±2 % (gerundet, mind. ±1) = +1 Punkt
   *
   * @param {number} participantCount
   * @returns {import('./types').EntwederOderScoringRule}
   */
  function getEntwederOderScoringRule(participantCount) {
    const count = Math.max(1, Math.floor(Number(participantCount) || 1));

    if (count <= 4) {
      return {
        tier: 'small',
        participantCount: count,
        exactPoints: 3,
        nearPoints: 1,
        timeoutPoints: -1,
        tolerance: 0,
        tolerancePercent: 0,
        summaryLabel: '2–4 Spieler: Exakter Treffer = +3 Pkt. (kein Toleranzpunkt)',
      };
    }

    if (count <= 49) {
      return {
        tier: 'medium',
        participantCount: count,
        exactPoints: 3,
        nearPoints: 1,
        timeoutPoints: -1,
        tolerance: 1,
        tolerancePercent: 0,
        summaryLabel: '5–49 Spieler: Exakt = +3 Pkt. · Abweichung ±1 = +1 Pkt.',
      };
    }

    const tolerance = Math.max(1, Math.round(count * 0.02));
    return {
      tier: 'community',
      participantCount: count,
      exactPoints: 3,
      nearPoints: 1,
      timeoutPoints: -1,
      tolerance,
      tolerancePercent: 2,
      summaryLabel: `Ab 50 Spielern: Exakt = +3 Pkt. · Toleranz ±2 % (±${tolerance}) = +1 Pkt.`,
    };
  }

  /**
   * Validiert und normalisiert eine geheime Eingabe für „Entweder-oder“.
   * - Eine Option ('a' oder 'b') ist Pflicht (sonst ungültig -> -1 Timeout-Strafe).
   * - Die Schätzung (1..N) ist optional: fehlt sie, zählt die Option trotzdem für A/B
   *   und es gibt 0 Punkte (keinen Minuspunkt).
   *
   * @param {any} payload
   * @param {number} participantCount
   * @returns {import('./types').EntwederOderSubmission | null}
   */
  function validateEntwederOderSubmission(payload, participantCount) {
    if (!payload || typeof payload !== 'object') return null;
    const choice = payload.choice === 'a' || payload.choice === 'b' ? payload.choice : null;
    if (!choice) return null;

    if (
      payload.estimate === null ||
      payload.estimate === undefined ||
      payload.estimate === ''
    ) {
      return { choice, estimate: null };
    }

    const maxEstimate = Math.max(1, Math.floor(Number(participantCount) || 1));
    const estimate = Math.floor(Number(payload.estimate));
    if (!Number.isFinite(estimate) || estimate < 1 || estimate > maxEstimate) {
      return { choice, estimate: null };
    }
    return { choice, estimate };
  }

  /**
   * Erzeugt einen klaren Erklärungstext für die gewählte Schätzung (inkl. eigener Stimme).
   * @param {number} estimate
   * @param {number} participantCount
   * @returns {string}
   */
  function formatEntwederOderEstimateExplanation(estimate, participantCount) {
    const n = Math.max(1, Math.floor(Number(participantCount) || 1));
    const est = Math.max(1, Math.min(n, Math.floor(Number(estimate) || 1)));
    if (n === 1) {
      return 'Nur du (1 von 1)';
    }
    if (est === 1) {
      return `Nur du allein (1 von ${n})`;
    }
    if (est === n) {
      const others = n - 1;
      return others === 1
        ? `Du + die andere Person (${n} von ${n})`
        : `Du + alle ${others} anderen (${n} von ${n})`;
    }
    const others = est - 1;
    return `Du + ${others} ${others === 1 ? 'weitere Person' : 'weitere'} (${est} von ${n})`;
  }

  /**
   * Wertet eine komplette „Entweder-oder“-Runde aus:
   * - Timeout (nicht abgestimmt): -1 Punkt
   * - Auswertung der übrigen Stimmen auf Basis der tatsächlich abgegebenen Stimmen
   * - Staffelung nach Lobbygröße (2–4 / 5–49 / ab 50)
   *
   * @param {Array<{ id: string; name?: string; avatarColor?: string; score?: number }>} participants
   * @param {Record<string, any>} submissionsByPlayerId
   * @returns {import('./types').EntwederOderRevealData}
   */
  function evaluateEntwederOderRound(participants, submissionsByPlayerId) {
    const list = Array.isArray(participants) ? participants : [];
    const subMap = submissionsByPlayerId && typeof submissionsByPlayerId === 'object'
      ? submissionsByPlayerId
      : {};
    const participantCount = list.length;
    const rule = getEntwederOderScoringRule(participantCount);

    const normalizedByPlayerId = {};
    const autoSubmittedByPlayerId = {};
    const votersA = [];
    const votersB = [];
    const timedOutPlayerIds = [];

    list.forEach((player) => {
      const rawEntry = subMap[player.id];
      const rawPayload =
        rawEntry && typeof rawEntry === 'object' && 'payload' in rawEntry
          ? rawEntry.payload
          : rawEntry;
      const valid = validateEntwederOderSubmission(rawPayload, participantCount);
      if (valid) {
        normalizedByPlayerId[player.id] = valid;
        autoSubmittedByPlayerId[player.id] = Boolean(rawEntry && rawEntry.autoSubmitted);
        if (valid.choice === 'a') {
          votersA.push(player.id);
        } else {
          votersB.push(player.id);
        }
      } else {
        timedOutPlayerIds.push(player.id);
      }
    });

    const countA = votersA.length;
    const countB = votersB.length;
    const votedCount = countA + countB;
    const pctA =
      votedCount === 0
        ? 0
        : countB === 0
          ? 100
          : countA === 0
            ? 0
            : Math.round((countA / votedCount) * 100);
    const pctB = votedCount === 0 ? 0 : 100 - pctA;

    /** @type {Record<string, import('./types').EntwederOderPlayerResult>} */
    const resultsByPlayerId = {};
    /** @type {Record<string, number>} */
    const scoreDeltas = {};

    list.forEach((player) => {
      const sub = normalizedByPlayerId[player.id];
      if (!sub) {
        resultsByPlayerId[player.id] = {
          playerId: player.id,
          submitted: false,
          autoSubmitted: false,
          choice: null,
          estimate: null,
          actualCount: null,
          diff: null,
          pointsDelta: rule.timeoutPoints,
          outcome: 'timeout',
        };
        scoreDeltas[player.id] = rule.timeoutPoints;
        return;
      }

      const actualCount = sub.choice === 'a' ? countA : countB;
      const autoSubmitted = Boolean(autoSubmittedByPlayerId[player.id]);

      // Option wurde gewählt, aber keine Schätzung abgegeben -> 0 Punkte (kein Minuspunkt!)
      if (typeof sub.estimate !== 'number') {
        resultsByPlayerId[player.id] = {
          playerId: player.id,
          submitted: true,
          autoSubmitted,
          choice: sub.choice,
          estimate: null,
          actualCount,
          diff: null,
          pointsDelta: 0,
          outcome: 'no_estimate',
        };
        scoreDeltas[player.id] = 0;
        return;
      }

      const diff = Math.abs(sub.estimate - actualCount);
      let pointsDelta = 0;
      /** @type {'exact' | 'near' | 'miss'} */
      let outcome = 'miss';

      if (diff === 0) {
        pointsDelta = rule.exactPoints;
        outcome = 'exact';
      } else if (rule.tolerance > 0 && diff <= rule.tolerance) {
        pointsDelta = rule.nearPoints;
        outcome = 'near';
      }

      resultsByPlayerId[player.id] = {
        playerId: player.id,
        submitted: true,
        autoSubmitted,
        choice: sub.choice,
        estimate: sub.estimate,
        actualCount,
        diff,
        pointsDelta,
        outcome,
      };
      scoreDeltas[player.id] = pointsDelta;
    });

    return {
      formatId: 'entweder_oder',
      rule,
      participantCount,
      votedCount,
      timeoutCount: timedOutPlayerIds.length,
      counts: { a: countA, b: countB },
      percentages: { a: pctA, b: pctB },
      votersByOption: { a: votersA, b: votersB },
      timedOutPlayerIds,
      resultsByPlayerId,
      scoreDeltas,
    };
  }

  /* =========================================================================
   * „Overrated / Underrated“ – Mehrspieler-Regeln, Validatoren & Auswertung
   * ========================================================================= */

  const OVERRATED_CAMP_ORDER = ['underrated', 'properly', 'overrated'];

  /**
   * Begrenzt den Plädoyer-Timer auf 10 bis 60 Sekunden (Standard: 20 s).
   * @param {number} seconds
   * @returns {number}
   */
  function clampPleaTimerSeconds(seconds) {
    const cfg = (App.PlayData &&
      App.PlayData.OVERRATED_CONFIG &&
      App.PlayData.OVERRATED_CONFIG.pleaTimer) || {
      minSeconds: 10,
      maxSeconds: 60,
      defaultSeconds: 20,
    };
    const parsed = Math.round(Number(seconds));
    if (!Number.isFinite(parsed)) return cfg.defaultSeconds;
    return Math.max(cfg.minSeconds, Math.min(cfg.maxSeconds, parsed));
  }

  /**
   * Liefert Metadaten (Label, Kurzlabel) zu einem Overrated/Underrated-Lager.
   * @param {string} campId
   */
  function getOverratedCampMeta(campId) {
    const camps = (App.PlayData &&
      App.PlayData.OVERRATED_CONFIG &&
      App.PlayData.OVERRATED_CONFIG.camps) || [
      { id: 'underrated', label: 'Underrated', shortLabel: 'Underrated' },
      { id: 'properly', label: 'Properly Rated', shortLabel: 'Properly' },
      { id: 'overrated', label: 'Overrated', shortLabel: 'Overrated' },
    ];
    return camps.find((c) => c.id === campId) || camps[0];
  }

  function extractSubmissionPayload(rawEntry) {
    if (rawEntry && typeof rawEntry === 'object' && 'payload' in rawEntry) {
      return rawEntry.payload;
    }
    return rawEntry;
  }

  /**
   * Validiert eine geheime Hauptabstimmung (Phase 1) für Overrated / Underrated.
   * @param {any} payload
   * @returns {{ camp: 'underrated' | 'properly' | 'overrated' } | null}
   */
  function validateOverratedMainSubmission(payload) {
    if (!payload || typeof payload !== 'object') return null;
    const camp = OVERRATED_CAMP_ORDER.includes(payload.camp) ? payload.camp : null;
    if (!camp) return null;
    return { camp };
  }

  /**
   * Validiert eine interne Sprecher-Wahl-Stimme innerhalb eines Lagers.
   * @param {any} payload
   * @param {string[]} campMemberIds
   */
  function validateOverratedSpeakerSubmission(payload, campMemberIds) {
    if (!payload || typeof payload !== 'object') return null;
    const candidateId =
      typeof payload.candidateId === 'string' ? payload.candidateId : null;
    if (!candidateId || !Array.isArray(campMemberIds)) return null;
    if (!campMemberIds.includes(candidateId)) return null;
    return { candidateId };
  }

  /**
   * Validiert eine Bereit-Meldung zum Starten des Plädoyers.
   * @param {any} payload
   */
  function validateOverratedPleaReadySubmission(payload) {
    if (!payload || typeof payload !== 'object') return null;
    if (payload.ready !== true) return null;
    return { ready: true };
  }

  /**
   * Berechnet die benötigte Mehrheit (> 50 %) zum automatischen Starten eines Plädoyers.
   * @param {number} eligibleCount
   * @returns {number}
   */
  function getOverratedPleaMajorityThreshold(eligibleCount) {
    const n = Math.max(1, Math.floor(Number(eligibleCount) || 1));
    return Math.floor(n / 2) + 1;
  }

  /**
   * Validiert eine geheime Jury-Abstimmung (Ja / Nein).
   * @param {any} payload
   */
  function validateOverratedJurySubmission(payload) {
    if (!payload || typeof payload !== 'object') return null;
    const verdict =
      payload.verdict === 'yes' || payload.verdict === 'no' ? payload.verdict : null;
    if (!verdict) return null;
    return { verdict };
  }

  /**
   * Validiert eine geheime Stichwahl-Stimme (Fall C2, D oder E).
   * @param {any} payload
   * @param {{ mode: 'C2' | 'D' | 'E'; allowedCamps?: string[]; playerInitialCamp?: string | null }} ctx
   */
  function validateOverratedTiebreakSubmission(payload, ctx) {
    if (!payload || typeof payload !== 'object' || !ctx) return null;
    const camp = OVERRATED_CAMP_ORDER.includes(payload.camp) ? payload.camp : null;
    if (!camp) return null;

    if (ctx.mode === 'C2') {
      if (camp !== 'overrated' && camp !== 'underrated') return null;
      return { camp };
    }
    if (ctx.mode === 'D') {
      if (!Array.isArray(ctx.allowedCamps) || !ctx.allowedCamps.includes(camp)) {
        return null;
      }
      return { camp };
    }
    if (ctx.mode === 'E') {
      if (!ctx.playerInitialCamp || camp === ctx.playerInitialCamp) {
        return null;
      }
      return { camp };
    }
    return null;
  }

  /**
   * Berechnet Prozentwerte für die 3 Lager (Summe = 100 % bei mindestens 1 Stimme).
   * @param {{ underrated: number; properly: number; overrated: number }} counts
   */
  function computeOverratedPercentages(counts) {
    const total =
      (counts.underrated || 0) + (counts.properly || 0) + (counts.overrated || 0);
    if (total <= 0) {
      return { underrated: 0, properly: 0, overrated: 0 };
    }
    const raw = OVERRATED_CAMP_ORDER.map((id) => {
      const exact = ((counts[id] || 0) / total) * 100;
      return { id, floor: Math.floor(exact), frac: exact - Math.floor(exact) };
    });
    let remainder = 100 - raw.reduce((sum, item) => sum + item.floor, 0);
    const byFrac = raw.slice().sort((a, b) => b.frac - a.frac);
    for (let i = 0; i < remainder; i += 1) {
      byFrac[i % byFrac.length].floor += 1;
    }
    const result = { underrated: 0, properly: 0, overrated: 0 };
    raw.forEach((item) => {
      result[item.id] = item.floor;
    });
    return result;
  }

  /**
   * Analysiert Phase 1 (Geheime Hauptabstimmung) für Overrated / Underrated
   * und ordnet die Verteilung eindeutig einem der 5 Fälle (A, B, C1, C2, D, E) oder 'no_votes' zu.
   *
   * @param {Array<{ id: string; name?: string; avatarColor?: string; score?: number }>} participants
   * @param {Record<string, any>} submissionsByPlayerId
   */
  function analyzeOverratedMainVote(participants, submissionsByPlayerId) {
    const list = Array.isArray(participants) ? participants : [];
    const subMap =
      submissionsByPlayerId && typeof submissionsByPlayerId === 'object'
        ? submissionsByPlayerId
        : {};

    const camps = { underrated: [], properly: [], overrated: [] };
    const mainVotesByPlayerId = {};
    const activeVoterIds = [];
    const timedOutPlayerIds = [];

    list.forEach((player) => {
      const valid = validateOverratedMainSubmission(
        extractSubmissionPayload(subMap[player.id])
      );
      if (valid) {
        camps[valid.camp].push(player.id);
        mainVotesByPlayerId[player.id] = valid.camp;
        activeVoterIds.push(player.id);
      } else {
        timedOutPlayerIds.push(player.id);
      }
    });

    const counts = {
      underrated: camps.underrated.length,
      properly: camps.properly.length,
      overrated: camps.overrated.length,
    };
    const votedCount = activeVoterIds.length;
    const percentages = computeOverratedPercentages(counts);

    if (votedCount === 0) {
      return {
        caseType: 'no_votes',
        caseTitle: 'Keine Stimmen abgegeben',
        caseSummary: 'Niemand hat rechtzeitig abgestimmt. Alle Teilnehmer erhalten die Timeout-Strafe (−1 Pkt.).',
        participantCount: list.length,
        votedCount: 0,
        timeoutCount: timedOutPlayerIds.length,
        camps,
        counts,
        percentages,
        mainVotesByPlayerId,
        activeVoterIds,
        timedOutPlayerIds,
        majorityCamps: [],
        rebelCamps: [],
        tiedCamps: [],
        swingCamp: null,
      };
    }

    const nonEmptyCamps = OVERRATED_CAMP_ORDER.filter((id) => counts[id] > 0);
    const maxCount = Math.max(counts.underrated, counts.properly, counts.overrated);
    const topCamps = OVERRATED_CAMP_ORDER.filter((id) => counts[id] === maxCount);

    // Fall A — 100 % Einigkeit
    if (nonEmptyCamps.length === 1) {
      const soleCamp = nonEmptyCamps[0];
      return {
        caseType: 'A',
        caseTitle: 'Fall A · 100 % Einigkeit',
        caseSummary: `Alle einer Meinung! Alle aktiven Spieler wählten „${getOverratedCampMeta(soleCamp).label}“ und erhalten +1 Punkt.`,
        participantCount: list.length,
        votedCount,
        timeoutCount: timedOutPlayerIds.length,
        camps,
        counts,
        percentages,
        mainVotesByPlayerId,
        activeVoterIds,
        timedOutPlayerIds,
        majorityCamps: [soleCamp],
        rebelCamps: [],
        tiedCamps: [],
        swingCamp: null,
      };
    }

    // Fall B — Klare Mehrheit (1 größtes Lager, 1 oder 2 kleinere Rebellen-Lager)
    if (topCamps.length === 1) {
      const maj = topCamps[0];
      const rebels = nonEmptyCamps.filter((id) => id !== maj);
      return {
        caseType: 'B',
        caseTitle: 'Fall B · Klare Mehrheit',
        caseSummary: `„${getOverratedCampMeta(maj).label}“ liegt vorn (+1 Pkt.). ${
          rebels.length === 1
            ? `Das Rebellen-Lager „${getOverratedCampMeta(rebels[0]).label}“ kämpft per Plädoyer um den +2-Pkt.-Rebellenbonus.`
            : 'Beide Rebellen-Lager kämpfen nacheinander per Plädoyer um den +2-Pkt.-Rebellenbonus.'
        }`,
        participantCount: list.length,
        votedCount,
        timeoutCount: timedOutPlayerIds.length,
        camps,
        counts,
        percentages,
        mainVotesByPlayerId,
        activeVoterIds,
        timedOutPlayerIds,
        majorityCamps: [maj],
        rebelCamps: rebels,
        tiedCamps: [],
        swingCamp: null,
      };
    }

    // 2er-Gleichstand an der Spitze
    if (topCamps.length === 2) {
      const thirdCamp = OVERRATED_CAMP_ORDER.find((id) => !topCamps.includes(id));

      // Fall D — Reines 2er-Patt (3. Lager hat 0 Stimmen)
      if (counts[thirdCamp] === 0) {
        return {
          caseType: 'D',
          caseTitle: 'Fall D · Reines 2er-Patt',
          caseSummary: `Gleichstand zwischen „${getOverratedCampMeta(topCamps[0]).label}“ und „${getOverratedCampMeta(topCamps[1]).label}“! Beide Lager halten ein Plädoyer, danach folgt die geheime „Überzeug mich!“-Stichwahl (max. +1 Pkt.).`,
          participantCount: list.length,
          votedCount,
          timeoutCount: timedOutPlayerIds.length,
          camps,
          counts,
          percentages,
          mainVotesByPlayerId,
          activeVoterIds,
          timedOutPlayerIds,
          majorityCamps: [],
          rebelCamps: [],
          tiedCamps: topCamps,
          swingCamp: null,
        };
      }

      // Fall C2 — Over + Under gleichauf, Properly ist Minderheit
      if (thirdCamp === 'properly') {
        return {
          caseType: 'C2',
          caseTitle: 'Fall C2 · Gleichstand Over vs. Under',
          caseSummary: `„Underrated“ und „Overrated“ liegen gleichauf, „Properly Rated“ ist das Zünglein an der Waage! Nach beiden Plädoyers entscheiden die Properly-Spieler geheim.`,
          participantCount: list.length,
          votedCount,
          timeoutCount: timedOutPlayerIds.length,
          camps,
          counts,
          percentages,
          mainVotesByPlayerId,
          activeVoterIds,
          timedOutPlayerIds,
          majorityCamps: [],
          rebelCamps: [],
          tiedCamps: ['underrated', 'overrated'],
          swingCamp: 'properly',
        };
      }

      // Fall C1 — Extremum (Over ODER Under) + Properly gleichauf, anderes Extremum Minderheit
      return {
        caseType: 'C1',
        caseTitle: 'Fall C1 · Gemeinsame Mehrheit + Rebellen-Plädoyer',
        caseSummary: `„${getOverratedCampMeta(topCamps[0]).label}“ und „${getOverratedCampMeta(topCamps[1]).label}“ gelten gemeinsam als Mehrheit (+1 Pkt.). Das isolierte Lager „${getOverratedCampMeta(thirdCamp).label}“ hält das Rebellen-Plädoyer (+2 Pkt. bei > 50 % Ja).`,
        participantCount: list.length,
        votedCount,
        timeoutCount: timedOutPlayerIds.length,
        camps,
        counts,
        percentages,
        mainVotesByPlayerId,
        activeVoterIds,
        timedOutPlayerIds,
        majorityCamps: topCamps,
        rebelCamps: [thirdCamp],
        tiedCamps: [],
        swingCamp: null,
      };
    }

    // Fall E — 3er-Patt (alle 3 Lager gleichauf)
    return {
      caseType: 'E',
      caseTitle: 'Fall E · 3er-Patt',
      caseSummary: 'Alle drei Lager liegen gleichauf! Nach je einem Plädoyer wählt jeder Spieler geheim eines der anderen beiden Lager (max. +1 Pkt.).',
      participantCount: list.length,
      votedCount,
      timeoutCount: timedOutPlayerIds.length,
      camps,
      counts,
      percentages,
      mainVotesByPlayerId,
      activeVoterIds,
      timedOutPlayerIds,
      majorityCamps: [],
      rebelCamps: [],
      tiedCamps: OVERRATED_CAMP_ORDER.slice(),
      swingCamp: null,
    };
  }

  /**
   * Wertet die interne Sprecher-Wahl eines Lagers aus.
   * - Bei 1 Person: automatisch Sprecher (method: 'solo')
   * - Bei Gleichstand oder Timeout: zufällige Auswahl aus den Bestplatzierten bzw. dem Lager
   *
   * @param {string} campId
   * @param {string[]} campMemberIds
   * @param {Record<string, any>} submissionsByPlayerId
   * @param {() => number} [randomFn]
   */
  function resolveOverratedSpeakerVote(
    campId,
    campMemberIds,
    submissionsByPlayerId,
    randomFn
  ) {
    const members = Array.isArray(campMemberIds) ? campMemberIds.slice() : [];
    const rand = typeof randomFn === 'function' ? randomFn : Math.random;
    if (members.length <= 1) {
      return {
        campId,
        speakerId: members[0] || null,
        method: 'solo',
        voteCounts: {},
        totalVotes: 0,
      };
    }

    const subMap =
      submissionsByPlayerId && typeof submissionsByPlayerId === 'object'
        ? submissionsByPlayerId
        : {};
    const voteCounts = {};
    members.forEach((id) => {
      voteCounts[id] = 0;
    });

    let totalVotes = 0;
    members.forEach((voterId) => {
      const valid = validateOverratedSpeakerSubmission(
        extractSubmissionPayload(subMap[voterId]),
        members
      );
      if (valid) {
        voteCounts[valid.candidateId] = (voteCounts[valid.candidateId] || 0) + 1;
        totalVotes += 1;
      }
    });

    if (totalVotes === 0) {
      const pick = members[Math.floor(rand() * members.length) % members.length];
      return {
        campId,
        speakerId: pick,
        method: 'timeout_random',
        voteCounts,
        totalVotes: 0,
      };
    }

    let maxVotes = 0;
    members.forEach((id) => {
      if (voteCounts[id] > maxVotes) {
        maxVotes = voteCounts[id];
      }
    });
    const topCandidates = members.filter((id) => voteCounts[id] === maxVotes);
    if (topCandidates.length === 1) {
      return {
        campId,
        speakerId: topCandidates[0],
        method: 'vote',
        voteCounts,
        totalVotes,
      };
    }

    const pick =
      topCandidates[Math.floor(rand() * topCandidates.length) % topCandidates.length];
    return {
      campId,
      speakerId: pick,
      method: 'tie_random',
      voteCounts,
      totalVotes,
    };
  }

  /**
   * Wertet die geheime Jury-Abstimmung für ein Rebellen-Plädoyer aus.
   * Schwelle: Strikt über 50 % (> 50 %) „Ja“.
   *
   * @param {string} campId
   * @param {string} speakerId
   * @param {string[]} eligibleVoterIds
   * @param {Record<string, any>} submissionsByPlayerId
   */
  function evaluateOverratedJuryVote(
    campId,
    speakerId,
    eligibleVoterIds,
    submissionsByPlayerId
  ) {
    const voters = Array.isArray(eligibleVoterIds) ? eligibleVoterIds : [];
    const subMap =
      submissionsByPlayerId && typeof submissionsByPlayerId === 'object'
        ? submissionsByPlayerId
        : {};
    let yesCount = 0;
    let noCount = 0;

    voters.forEach((voterId) => {
      const valid = validateOverratedJurySubmission(
        extractSubmissionPayload(subMap[voterId])
      );
      if (valid) {
        if (valid.verdict === 'yes') yesCount += 1;
        else noCount += 1;
      }
    });

    const totalVotes = yesCount + noCount;
    const yesPct = totalVotes > 0 ? Math.round((yesCount / totalVotes) * 100) : 0;
    const passed = totalVotes > 0 && yesCount * 2 > totalVotes;

    return {
      campId,
      speakerId,
      yesCount,
      noCount,
      totalVotes,
      eligibleCount: voters.length,
      yesPct,
      passed,
    };
  }

  /**
   * Wertet die Stichwahl für Fall C2, Fall D oder Fall E aus.
   *
   * @param {any} analysis
   * @param {Record<string, any>} speakersByCamp
   * @param {Record<string, any>} submissionsByPlayerId
   */
  function evaluateOverratedTiebreak(analysis, speakersByCamp, submissionsByPlayerId) {
    const subMap =
      submissionsByPlayerId && typeof submissionsByPlayerId === 'object'
        ? submissionsByPlayerId
        : {};

    if (analysis.caseType === 'C2') {
      const properlyIds = analysis.camps.properly || [];
      const votesByPlayerId = {};
      let addedOver = 0;
      let addedUnder = 0;

      properlyIds.forEach((pid) => {
        const valid = validateOverratedTiebreakSubmission(
          extractSubmissionPayload(subMap[pid]),
          { mode: 'C2' }
        );
        if (valid) {
          votesByPlayerId[pid] = valid.camp;
          if (valid.camp === 'overrated') addedOver += 1;
          else addedUnder += 1;
        }
      });

      const castVotes = addedOver + addedUnder;
      const finalCounts = {
        underrated: analysis.counts.underrated + addedUnder,
        overrated: analysis.counts.overrated + addedOver,
      };

      let winnerCamp = null;
      let isStrongTie = false;
      let isAbstainTie = false;

      if (addedOver !== addedUnder) {
        winnerCamp = addedOver > addedUnder ? 'overrated' : 'underrated';
      } else if (castVotes > 0) {
        isStrongTie = true;
      } else {
        isAbstainTie = true;
      }

      return {
        mode: 'C2',
        eligibleCount: properlyIds.length,
        castVotes,
        addedCounts: { underrated: addedUnder, overrated: addedOver },
        finalCounts,
        votesByPlayerId,
        winnerCamp,
        isStrongTie,
        isAbstainTie,
      };
    }

    if (analysis.caseType === 'D') {
      const [camp0, camp1] = analysis.tiedCamps;
      const isOneVsOne =
        analysis.camps[camp0].length === 1 && analysis.camps[camp1].length === 1;
      const lockedPlayerIds = isOneVsOne
        ? []
        : [camp0, camp1]
            .map((c) => speakersByCamp && speakersByCamp[c] && speakersByCamp[c].speakerId)
            .filter(Boolean);

      const finalCampByPlayerId = {};
      const switchedPlayerIds = [];
      const finalVotersByCamp = { [camp0]: [], [camp1]: [] };

      analysis.activeVoterIds.forEach((pid) => {
        const initialCamp = analysis.mainVotesByPlayerId[pid];
        let finalCamp = initialCamp;
        if (!lockedPlayerIds.includes(pid)) {
          const valid = validateOverratedTiebreakSubmission(
            extractSubmissionPayload(subMap[pid]),
            { mode: 'D', allowedCamps: [camp0, camp1] }
          );
          if (valid) {
            finalCamp = valid.camp;
          }
        }
        finalCampByPlayerId[pid] = finalCamp;
        finalVotersByCamp[finalCamp].push(pid);
        if (finalCamp !== initialCamp) {
          switchedPlayerIds.push(pid);
        }
      });

      const finalCounts = {
        [camp0]: finalVotersByCamp[camp0].length,
        [camp1]: finalVotersByCamp[camp1].length,
      };
      const stayedTied = finalCounts[camp0] === finalCounts[camp1];
      const winnerCamp = stayedTied
        ? null
        : finalCounts[camp0] > finalCounts[camp1]
          ? camp0
          : camp1;

      return {
        mode: 'D',
        tiedCamps: [camp0, camp1],
        isOneVsOne,
        lockedPlayerIds,
        finalCampByPlayerId,
        switchedPlayerIds,
        finalVotersByCamp,
        finalCounts,
        stayedTied,
        winnerCamp,
      };
    }

    if (analysis.caseType === 'E') {
      const crossCounts = { underrated: 0, properly: 0, overrated: 0 };
      const votesByPlayerId = {};
      let totalCrossVotes = 0;

      analysis.activeVoterIds.forEach((pid) => {
        const initialCamp = analysis.mainVotesByPlayerId[pid];
        const valid = validateOverratedTiebreakSubmission(
          extractSubmissionPayload(subMap[pid]),
          { mode: 'E', playerInitialCamp: initialCamp }
        );
        if (valid) {
          votesByPlayerId[pid] = valid.camp;
          crossCounts[valid.camp] += 1;
          totalCrossVotes += 1;
        }
      });

      let winningCamps = [];
      if (totalCrossVotes > 0) {
        const maxCross = Math.max(
          crossCounts.underrated,
          crossCounts.properly,
          crossCounts.overrated
        );
        winningCamps = OVERRATED_CAMP_ORDER.filter((c) => crossCounts[c] === maxCross);
      }

      return {
        mode: 'E',
        eligibleCount: analysis.activeVoterIds.length,
        totalCrossVotes,
        crossCounts,
        votesByPlayerId,
        winningCamps,
      };
    }

    return null;
  }

  /**
   * Berechnet das finale Gesamtergebnis (Punkte-Deltas & Begründungen je Spieler)
   * für eine abgeschlossene „Overrated / Underrated“-Runde.
   *
   * @param {Array<{ id: string; name?: string; avatarColor?: string; score?: number }>} participants
   * @param {any} analysis
   * @param {Record<string, any>} speakersByCamp
   * @param {Record<string, any>} juryResultsByCamp
   * @param {any} tiebreakResult
   * @returns {import('./types').OverratedRevealData}
   */
  function finalizeOverratedRound(
    participants,
    analysis,
    speakersByCamp,
    juryResultsByCamp,
    tiebreakResult,
    options
  ) {
    const list = Array.isArray(participants) ? participants : [];
    const resultsByPlayerId = {};
    const scoreDeltas = {};
    const caseType = analysis.caseType;
    const mainOnlyMode = Boolean(options && options.mainOnlyMode);
    let finalSummary = analysis.caseSummary;

    if (mainOnlyMode) {
      finalSummary =
        caseType === 'no_votes'
          ? 'All-In Finale (Einzelmodus): Keine Stimmen abgegeben.'
          : 'All-In Finale (Einzelmodus): Es zählt ausschließlich die Hauptabstimmung ohne Rebellen-Jury!';
    } else if (caseType === 'C2' && tiebreakResult) {
      if (tiebreakResult.winnerCamp) {
        const wLabel = getOverratedCampMeta(tiebreakResult.winnerCamp).label;
        finalSummary = `„${wLabel}“ setzt sich in der Properly-Stichwahl durch! Ursprüngliche Wähler erhalten +2 Pkt., Überläufer aus Properly +1 Pkt.`;
      } else if (tiebreakResult.isStrongTie) {
        finalSummary =
          'Starkes Unentschieden! Die Properly-Spieler spalteten sich exakt 50/50 – beide Lager konnten gleich viele überzeugen → alle aktiven Spieler erhalten +1 Punkt.';
      } else {
        finalSummary =
          'Keine Stichwahl-Stimmen aus dem Properly-Lager – Patt ohne Punkte.';
      }
    } else if (caseType === 'D' && tiebreakResult) {
      if (tiebreakResult.winnerCamp) {
        const wLabel = getOverratedCampMeta(tiebreakResult.winnerCamp).label;
        finalSummary = `„${wLabel}“ kippt die „Überzeug mich!“-Stichwahl! Alle auf der neuen Gewinnerseite (inkl. Überläufer) erhalten +1 Punkt (Patt-Deckel).`;
      } else {
        finalSummary =
          'Es bleibt beim Patt! Niemand hat das Gleichgewicht gekippt → 0 Punkte für alle aktiven Spieler.';
      }
    } else if (caseType === 'E' && tiebreakResult) {
      if (tiebreakResult.winningCamps.length === 1) {
        const wLabel = getOverratedCampMeta(tiebreakResult.winningCamps[0]).label;
        finalSummary = `„${wLabel}“ sammelt die meisten Fremd-Stimmen und erhält +1 Punkt (Patt-Deckel).`;
      } else if (tiebreakResult.winningCamps.length > 1) {
        const labels = tiebreakResult.winningCamps
          .map((c) => `„${getOverratedCampMeta(c).label}“`)
          .join(' & ');
        finalSummary = `Erneuter Gleichstand an der Spitze: ${labels} erhalten je +1 Punkt (Patt-Deckel).`;
      } else {
        finalSummary = 'Keine Stichwahl-Stimmen abgegeben → 0 Punkte.';
      }
    }

    list.forEach((player) => {
      const pid = player.id;
      const initialCamp = analysis.mainVotesByPlayerId[pid] || null;

      if (!initialCamp) {
        resultsByPlayerId[pid] = {
          playerId: pid,
          submitted: false,
          initialCamp: null,
          finalCamp: null,
          pointsDelta: -1,
          outcome: 'timeout',
          reasonLabel: 'Timeout (nicht abgestimmt)',
        };
        scoreDeltas[pid] = -1;
        return;
      }

      let pointsDelta = 0;
      let outcome = 'neutral';
      let reasonLabel = '0 Punkte';
      let finalCamp = initialCamp;

      if (mainOnlyMode) {
        const winningCamps =
          analysis.majorityCamps && analysis.majorityCamps.length > 0
            ? analysis.majorityCamps
            : analysis.tiedCamps || [];
        if (winningCamps.includes(initialCamp)) {
          pointsDelta = 1;
          outcome = 'majority';
          reasonLabel = 'Hauptabstimmung gewonnen (All-In Finale)';
        } else {
          pointsDelta = 0;
          outcome = 'rebel_loss';
          reasonLabel = 'Minderheit in der Hauptabstimmung';
        }
      } else if (caseType === 'A') {
        pointsDelta = 1;
        outcome = 'unanimous';
        reasonLabel = 'Alle einer Meinung!';
      } else if (caseType === 'B' || caseType === 'C1') {
        if (analysis.majorityCamps.includes(initialCamp)) {
          pointsDelta = 1;
          outcome = caseType === 'C1' ? 'shared_majority' : 'majority';
          reasonLabel =
            caseType === 'C1' ? 'Gemeinsame Mehrheit' : 'Mehrheitslager';
        } else {
          const jury = juryResultsByCamp && juryResultsByCamp[initialCamp];
          if (jury && jury.passed) {
            pointsDelta = 2;
            outcome = 'rebel_win';
            reasonLabel = `Rebellenbonus (${jury.yesPct} % Ja)`;
          } else {
            pointsDelta = 0;
            outcome = 'rebel_loss';
            reasonLabel = jury
              ? `Plädoyer nicht überzeugt (${jury.yesPct} % Ja)`
              : 'Plädoyer nicht überzeugt';
          }
        }
      } else if (caseType === 'C2' && tiebreakResult) {
        if (tiebreakResult.winnerCamp) {
          const wCamp = tiebreakResult.winnerCamp;
          if (initialCamp === wCamp) {
            pointsDelta = 2;
            outcome = 'tiebreak_win';
            reasonLabel = 'Gewinnerseite (ursprünglich)';
          } else if (initialCamp === 'properly') {
            const switchedTo = tiebreakResult.votesByPlayerId[pid] || null;
            if (switchedTo) finalCamp = switchedTo;
            if (switchedTo === wCamp) {
              pointsDelta = 1;
              outcome = 'swing_win';
              reasonLabel = `Zu ${getOverratedCampMeta(wCamp).shortLabel} gewechselt`;
            } else {
              pointsDelta = 0;
              outcome = 'swing_loss';
              reasonLabel = switchedTo
                ? 'Auf Verliererseite gewechselt'
                : 'Nicht abgestimmt in Stichwahl';
            }
          } else {
            pointsDelta = 0;
            outcome = 'tiebreak_loss';
            reasonLabel = 'Verliererseite';
          }
        } else if (tiebreakResult.isStrongTie) {
          if (initialCamp === 'properly' && tiebreakResult.votesByPlayerId[pid]) {
            finalCamp = tiebreakResult.votesByPlayerId[pid];
          }
          pointsDelta = 1;
          outcome = 'strong_tie';
          reasonLabel = 'Starkes Unentschieden!';
        } else {
          pointsDelta = 0;
          outcome = 'patt';
          reasonLabel = 'Unentschieden (keine Stichwahl-Stimmen)';
        }
      } else if (caseType === 'D' && tiebreakResult) {
        finalCamp = tiebreakResult.finalCampByPlayerId[pid] || initialCamp;
        const switched = finalCamp !== initialCamp;
        if (tiebreakResult.winnerCamp) {
          if (finalCamp === tiebreakResult.winnerCamp) {
            pointsDelta = 1;
            outcome = switched ? 'defector_win' : 'patt_win';
            reasonLabel = switched
              ? 'Gewinnerseite (Überläufer)'
              : 'Neue Gewinnerseite';
          } else {
            pointsDelta = 0;
            outcome = 'patt_loss';
            reasonLabel = 'Verliererseite';
          }
        } else {
          pointsDelta = 0;
          outcome = 'patt';
          reasonLabel = 'Patt geblieben';
        }
      } else if (caseType === 'E' && tiebreakResult) {
        if (tiebreakResult.winningCamps.includes(initialCamp)) {
          pointsDelta = 1;
          outcome = 'three_way_win';
          reasonLabel =
            tiebreakResult.winningCamps.length > 1
              ? 'Gleichplatziertes Gewinner-Lager'
              : 'Sieger der 3er-Stichwahl';
        } else {
          pointsDelta = 0;
          outcome = 'three_way_loss';
          reasonLabel = 'Unterlegen in Stichwahl';
        }
      }

      resultsByPlayerId[pid] = {
        playerId: pid,
        submitted: true,
        initialCamp,
        finalCamp,
        pointsDelta,
        outcome,
        reasonLabel,
      };
      scoreDeltas[pid] = pointsDelta;
    });

    return {
      formatId: 'overrated_underrated',
      caseType,
      caseTitle: analysis.caseTitle,
      caseSummary: finalSummary,
      participantCount: analysis.participantCount,
      votedCount: analysis.votedCount,
      timeoutCount: analysis.timeoutCount,
      counts: analysis.counts,
      percentages: analysis.percentages,
      camps: analysis.camps,
      majorityCamps: analysis.majorityCamps,
      rebelCamps: analysis.rebelCamps,
      speakersByCamp: speakersByCamp || {},
      juryResultsByCamp: juryResultsByCamp || {},
      tiebreakResult: tiebreakResult || null,
      timedOutPlayerIds: analysis.timedOutPlayerIds,
      resultsByPlayerId,
      scoreDeltas,
    };
  }

  /* =========================================================================
   * „Nischen-Top-3“ – Mehrspieler-Regeln, faire Bag-Rotation, Pool & Wertung
   * ========================================================================= */

  function getTop3Config() {
    return (
      (App.PlayData && App.PlayData.TOP3_CONFIG) || {
        defaultVariant: 'freetext',
        poolMaxCards: 12,
        autoSubmitGraceMs: 350,
        pointsExactPos: 2,
        pointsWrongPos: 1,
        pointsMiniTask: 2,
        maxEntryLength: 80,
      }
    );
  }

  /**
   * Normalisiert eine Freitext-Antwort für Anzeige & Speicherung
   * (führende/nachfolgende sowie doppelte Leerzeichen bereinigt).
   * @param {any} raw
   * @returns {string}
   */
  function normalizeTop3Text(raw) {
    const maxLen = getTop3Config().maxEntryLength || 80;
    return String(raw || '')
      .trim()
      .replace(/\s+/g, ' ')
      .slice(0, maxLen);
  }

  /**
   * Erzeugt den Vergleichs-Schlüssel (Groß-/Kleinschreibung & überflüssige Leerzeichen ignoriert).
   * @param {any} raw
   * @returns {string}
   */
  function normalizeTop3Key(raw) {
    return normalizeTop3Text(raw).toLocaleLowerCase('de-DE');
  }

  /**
   * Prüft 3 Top-3-Eingabefelder auf Vollständigkeit und Duplikate.
   * @param {any} rawEntries
   */
  function inspectTop3Entries(rawEntries) {
    const list = Array.isArray(rawEntries) ? rawEntries : [];
    const normalized = [0, 1, 2].map((idx) => normalizeTop3Text(list[idx]));
    const keys = normalized.map((text) => text.toLocaleLowerCase('de-DE'));

    const indicesByKey = {};
    keys.forEach((key, idx) => {
      if (!key) return;
      if (!indicesByKey[key]) {
        indicesByKey[key] = [];
      }
      indicesByKey[key].push(idx);
    });

    const duplicateIndices = [];
    Object.keys(indicesByKey).forEach((key) => {
      if (indicesByKey[key].length > 1) {
        indicesByKey[key].forEach((idx) => duplicateIndices.push(idx));
      }
    });
    duplicateIndices.sort((a, b) => a - b);

    const filledCount = keys.filter(Boolean).length;
    const uniqueFilledCount = Object.keys(indicesByKey).length;
    const hasDuplicates = duplicateIndices.length > 0;
    const isComplete = filledCount === 3 && !hasDuplicates;

    return {
      normalized,
      keys,
      duplicateIndices,
      hasDuplicates,
      filledCount,
      uniqueFilledCount,
      isComplete,
    };
  }

  /**
   * Bereinigt einen Draft bei Auto-Submit (Timeout):
   * Behält die Slot-Positionen (Platz 1, 2, 3) bei, entfernt jedoch doppelte Einträge
   * (erstes Vorkommen bleibt bestehen).
   * @param {any} rawEntries
   */
  function sanitizeTop3AutoSubmitEntries(rawEntries) {
    const list = Array.isArray(rawEntries) ? rawEntries : [];
    const seen = new Set();
    const entries = [0, 1, 2].map((idx) => {
      const clean = normalizeTop3Text(list[idx]);
      if (!clean) return '';
      const key = clean.toLocaleLowerCase('de-DE');
      if (seen.has(key)) return '';
      seen.add(key);
      return clean;
    });
    const validCount = entries.filter(Boolean).length;
    return {
      entries,
      validCount,
      isComplete: validCount === 3,
    };
  }

  /**
   * Validiert eine Phase-1-Abgabe (Eigene Top 3 eingeben).
   * Bei manuellem Abgeben sind 3 gültige, unterschiedliche Einträge Pflicht.
   * Bei Auto-Submit (allowPartial) werden auch 0–2 gültige Einträge übernommen.
   * @param {any} payload
   * @param {{ allowPartial?: boolean }} [options]
   */
  function validateTop3InputSubmission(payload, options) {
    if (!payload || typeof payload !== 'object') return null;
    const allowPartial = Boolean(options && options.allowPartial);
    if (allowPartial) {
      const sanitized = sanitizeTop3AutoSubmitEntries(payload.entries);
      return {
        entries: sanitized.entries,
        validCount: sanitized.validCount,
        isComplete: sanitized.isComplete,
      };
    }
    const check = inspectTop3Entries(payload.entries);
    if (!check.isComplete) return null;
    return {
      entries: check.normalized,
      validCount: 3,
      isComplete: true,
    };
  }

  /**
   * Validiert eine Phase-2-Abgabe (Raten für Rater oder Mini-Aufgabe für Spotlight-Spieler).
   * @param {any} payload
   * @param {{
   *   round?: any;
   *   playerId?: string;
   *   allowPartial?: boolean;
   * }} [context]
   */
  function validateTop3GuessSubmission(payload, context) {
    if (!payload || typeof payload !== 'object') return null;
    const round = context && context.round;
    const playerId = context && context.playerId;
    const allowPartial = Boolean(context && context.allowPartial);
    const top3 = round && round.top3;
    if (!top3 || !top3.spotlightPlayerId) return null;

    const spotlightId = top3.spotlightPlayerId;
    const participants = Array.isArray(round.participantIds) ? round.participantIds : [];
    const otherIds = participants.filter((pid) => pid !== spotlightId);

    // Spotlight-Spieler: Mini-Aufgabe (Welcher Mitspieler schätzt mich am besten ein?)
    if (playerId === spotlightId) {
      const picked =
        typeof payload.predictedBestGuesserId === 'string'
          ? payload.predictedBestGuesserId
          : null;
      if (picked && otherIds.includes(picked)) {
        return {
          kind: 'mini_task',
          predictedBestGuesserId: picked,
        };
      }
      if (allowPartial) {
        return {
          kind: 'mini_task',
          predictedBestGuesserId: null,
        };
      }
      return null;
    }

    // Rater: 3 Tipps (Freitext oder Pool)
    const isPool = top3.variant === 'pool';
    const poolByKey = {};
    if (isPool && Array.isArray(top3.pool)) {
      top3.pool.forEach((item) => {
        if (item && item.text) {
          poolByKey[normalizeTop3Key(item.text)] = item.text;
        }
      });
    }

    if (allowPartial) {
      const sanitized = sanitizeTop3AutoSubmitEntries(payload.entries);
      const entries = sanitized.entries.map((entry) => {
        if (!entry) return '';
        if (!isPool) return entry;
        const key = normalizeTop3Key(entry);
        return poolByKey[key] || '';
      });
      return {
        kind: 'guess',
        entries,
        validCount: entries.filter(Boolean).length,
      };
    }

    const check = inspectTop3Entries(payload.entries);
    if (!check.isComplete) return null;
    if (isPool) {
      const canonical = [];
      for (let i = 0; i < 3; i += 1) {
        const key = check.keys[i];
        if (!poolByKey[key]) return null;
        canonical.push(poolByKey[key]);
      }
      return {
        kind: 'guess',
        entries: canonical,
        validCount: 3,
      };
    }

    return {
      kind: 'guess',
      entries: check.normalized,
      validCount: 3,
    };
  }

  /**
   * Validiert eine Phase-3-Abgabe (Sinngemäß-Freigabe durch den Spotlight-Spieler).
   * @param {any} payload
   * @param {{ round?: any; playerId?: string }} [context]
   */
  function validateTop3ReviewSubmission(payload, context) {
    if (!payload || typeof payload !== 'object') return null;
    const round = context && context.round;
    const playerId = context && context.playerId;
    const top3 = round && round.top3;
    if (!top3 || !top3.spotlightPlayerId) return null;
    if (playerId && playerId !== top3.spotlightPlayerId) return null;

    const allowedKeys = new Set(
      (Array.isArray(top3.unmatchedGroups) ? top3.unmatchedGroups : []).map((g) => g.key)
    );
    const rawMap =
      payload.semanticMatches && typeof payload.semanticMatches === 'object'
        ? payload.semanticMatches
        : {};
    const semanticMatches = {};
    Object.keys(rawMap).forEach((rawKey) => {
      const normKey = normalizeTop3Key(rawKey);
      const rankIdx = rawMap[rawKey];
      if (
        (rankIdx === 0 || rankIdx === 1 || rankIdx === 2) &&
        (allowedKeys.size === 0 || allowedKeys.has(normKey))
      ) {
        semanticMatches[normKey] = rankIdx;
      }
    });
    return { semanticMatches };
  }

  /**
   * Faire Bag-Rotation für den Spotlight-Spieler über mehrere Runden:
   * Niemand wird ein zweites Mal ausgewählt, bevor nicht alle anderen (spielbereiten)
   * Lobby-Mitglieder einmal dran waren.
   *
   * @param {string[]} eligibleCompleteIds - Spieler mit vollständiger Top 3 in dieser Runde
   * @param {string[]} allParticipantIds - Alle Teilnehmer dieser Runde
   * @param {string[]} usedSpotlightIds - Bereits gezogene Spotlight-IDs im aktuellen Zyklus
   * @param {string | null} [lastSpotlightId] - Letzter Spotlight-Spieler (zur Vermeidung direkter Wiederholung an Zyklusgrenzen)
   * @param {() => number} [randomFn]
   */
  function pickFairSpotlightPlayer(
    eligibleCompleteIds,
    allParticipantIds,
    usedSpotlightIds,
    lastSpotlightId,
    randomFn
  ) {
    const eligible = Array.isArray(eligibleCompleteIds) ? eligibleCompleteIds.slice() : [];
    const participants = Array.isArray(allParticipantIds) ? allParticipantIds.slice() : [];
    const used = Array.isArray(usedSpotlightIds) ? usedSpotlightIds.slice() : [];
    const rand = typeof randomFn === 'function' ? randomFn : Math.random;

    if (eligible.length === 0) {
      return {
        spotlightPlayerId: null,
        nextUsedIds: used,
        cycleReset: false,
      };
    }

    const usedSet = new Set(used);
    const freshCandidates = eligible.filter((pid) => !usedSet.has(pid));

    if (freshCandidates.length > 0) {
      const idx = Math.floor(rand() * freshCandidates.length) % freshCandidates.length;
      const picked = freshCandidates[idx];
      return {
        spotlightPlayerId: picked,
        nextUsedIds: used.concat([picked]),
        cycleReset: false,
      };
    }

    // Alle spielbereiten (vollständigen) Spieler dieser Runde waren im Zyklus schon dran
    const allParticipantsUsed = participants.every((pid) => usedSet.has(pid));
    let candidatePool = eligible.slice();
    if (
      candidatePool.length > 1 &&
      lastSpotlightId &&
      candidatePool.includes(lastSpotlightId)
    ) {
      candidatePool = candidatePool.filter((pid) => pid !== lastSpotlightId);
    }
    const idx = Math.floor(rand() * candidatePool.length) % candidatePool.length;
    const picked = candidatePool[idx];

    if (allParticipantsUsed) {
      // Neuer Fair-Bag-Zyklus startet sauber mit dem neu gezogenen Spieler
      return {
        spotlightPlayerId: picked,
        nextUsedIds: [picked],
        cycleReset: true,
      };
    }

    // Es gibt noch Lobby-Mitglieder ohne Zug (die diese Runde unvollständig waren) ->
    // used-Liste behalten, damit diese in der nächsten Runde bevorzugt werden!
    return {
      spotlightPlayerId: picked,
      nextUsedIds: used,
      cycleReset: false,
    };
  }

  /**
   * Erzeugt den gemischten Antwort-Pool für den „Pool-Modus“:
   * - Enthält garantiert alle 3 Antworten des Spotlight-Spielers
   * - Füllt mit einzigartigen Antworten der anderen Spieler auf (case-/whitespace-normalisiert dedupliziert)
   * - Begrenzt bei großen Lobbys auf max. 12 Karten (9–12 Karten) und mischt zufällig
   *
   * @param {string[]} spotlightEntries
   * @param {Record<string, { entries: string[] }>} phase1ByPlayerId
   * @param {string} spotlightPlayerId
   * @param {{ maxCards?: number; randomFn?: () => number }} [options]
   */
  function buildTop3GuessPool(
    spotlightEntries,
    phase1ByPlayerId,
    spotlightPlayerId,
    options
  ) {
    const cfg = getTop3Config();
    const maxCards = Math.max(
      3,
      Math.min(12, Math.floor((options && options.maxCards) || cfg.poolMaxCards || 12))
    );
    const rand =
      options && typeof options.randomFn === 'function' ? options.randomFn : Math.random;

    function shuffleWithRand(arr) {
      const copy = arr.slice();
      for (let i = copy.length - 1; i > 0; i -= 1) {
        const j = Math.floor(rand() * (i + 1)) % (i + 1);
        const tmp = copy[i];
        copy[i] = copy[j];
        copy[j] = tmp;
      }
      return copy;
    }

    const seenKeys = new Set();
    const spotlightTexts = [];
    (Array.isArray(spotlightEntries) ? spotlightEntries : []).forEach((raw) => {
      const clean = normalizeTop3Text(raw);
      if (!clean) return;
      const key = clean.toLocaleLowerCase('de-DE');
      if (!seenKeys.has(key)) {
        seenKeys.add(key);
        spotlightTexts.push(clean);
      }
    });

    const decoyTexts = [];
    const map =
      phase1ByPlayerId && typeof phase1ByPlayerId === 'object' ? phase1ByPlayerId : {};
    Object.keys(map).forEach((pid) => {
      if (pid === spotlightPlayerId) return;
      const rec = map[pid];
      const entries = rec && Array.isArray(rec.entries) ? rec.entries : [];
      entries.forEach((raw) => {
        const clean = normalizeTop3Text(raw);
        if (!clean) return;
        const key = clean.toLocaleLowerCase('de-DE');
        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          decoyTexts.push(clean);
        }
      });
    });

    const decoySlots = Math.max(0, maxCards - spotlightTexts.length);
    const selectedDecoys = shuffleWithRand(decoyTexts).slice(0, decoySlots);
    const combined = shuffleWithRand(spotlightTexts.concat(selectedDecoys));

    return combined.map((text, idx) => ({
      id: `pool_${idx}`,
      text,
    }));
  }

  /**
   * Sammelt alle noch nicht automatisch exakt gematchten Rater-Antworten (Freitext-Modus)
   * und bündelt gleiche Schreibweisen (case-/whitespace-normalisiert) für die Sinngemäß-Freigabe.
   *
   * @param {string[]} spotlightEntries
   * @param {Record<string, { entries: string[] }>} raterGuessesByPlayerId
   * @returns {import('./types').Top3UnmatchedGroup[]}
   */
  function collectTop3UnmatchedGroups(spotlightEntries, raterGuessesByPlayerId) {
    const spotlightKeys = new Set(
      (Array.isArray(spotlightEntries) ? spotlightEntries : [])
        .map((e) => normalizeTop3Key(e))
        .filter(Boolean)
    );
    const groupsByKey = {};
    const guessesMap =
      raterGuessesByPlayerId && typeof raterGuessesByPlayerId === 'object'
        ? raterGuessesByPlayerId
        : {};

    Object.keys(guessesMap).forEach((pid) => {
      const rec = guessesMap[pid];
      const entries = rec && Array.isArray(rec.entries) ? rec.entries : [];
      entries.forEach((raw) => {
        const clean = normalizeTop3Text(raw);
        if (!clean) return;
        const key = clean.toLocaleLowerCase('de-DE');
        if (spotlightKeys.has(key)) return;
        if (!groupsByKey[key]) {
          groupsByKey[key] = {
            key,
            displayText: clean,
            count: 0,
            spellingCounts: {},
          };
        }
        groupsByKey[key].count += 1;
        groupsByKey[key].spellingCounts[clean] =
          (groupsByKey[key].spellingCounts[clean] || 0) + 1;
      });
    });

    return Object.keys(groupsByKey)
      .map((key) => {
        const g = groupsByKey[key];
        // Häufigste Originalschreibweise als Anzeigetext wählen
        let bestText = g.displayText;
        let bestCnt = 0;
        Object.keys(g.spellingCounts).forEach((sp) => {
          if (g.spellingCounts[sp] > bestCnt) {
            bestCnt = g.spellingCounts[sp];
            bestText = sp;
          }
        });
        return {
          key: g.key,
          displayText: bestText,
          count: g.count,
        };
      })
      .sort((a, b) => {
        if (b.count !== a.count) return b.count - a.count;
        return a.displayText.localeCompare(b.displayText, 'de');
      });
  }

  /**
   * Wertet eine vollständige „Nischen-Top-3“-Runde aus:
   * - Volltreffer (richtiger Inhalt + richtige Position): +2 Pkt.
   * - Richtiger Inhalt, falsche Position: +1 Pkt.
   * - Timeout / unvollständig: keine Minuspunkte (0 Pkt. für leere Felder)
   * - Spotlight-Mini-Aufgabe: +2 Pkt., wenn getippter Spieler auf Platz 1 der Rater landet (mit > 0 Pkt., inkl. geteilter 1. Platz)
   *
   * @param {{
   *   participants: Array<{ id: string; name?: string; avatarColor?: string; score?: number }>;
   *   variant: 'freetext' | 'pool';
   *   spotlightPlayerId: string | null;
   *   phase1ByPlayerId: Record<string, { entries: string[]; isComplete: boolean; autoSubmitted: boolean }>;
   *   phase2SubmissionsByPlayerId: Record<string, any>;
   *   semanticMatches?: Record<string, number>;
   *   pool?: Array<{ id: string; text: string }>;
   * }} params
   * @returns {import('./types').Top3RevealData}
   */
  function evaluateTop3Round(params) {
    const cfg = getTop3Config();
    const participants = Array.isArray(params.participants) ? params.participants : [];
    const variant = params.variant === 'pool' ? 'pool' : 'freetext';
    const spotlightPlayerId = params.spotlightPlayerId || null;
    const phase1Map =
      params.phase1ByPlayerId && typeof params.phase1ByPlayerId === 'object'
        ? params.phase1ByPlayerId
        : {};
    const phase2Map =
      params.phase2SubmissionsByPlayerId &&
      typeof params.phase2SubmissionsByPlayerId === 'object'
        ? params.phase2SubmissionsByPlayerId
        : {};
    const semanticMatches =
      variant === 'freetext' &&
      params.semanticMatches &&
      typeof params.semanticMatches === 'object'
        ? params.semanticMatches
        : {};

    const resultsByPlayerId = {};
    const scoreDeltas = {};

    const otherSubmittedLists = participants
      .filter((p) => p.id !== spotlightPlayerId)
      .map((p) => {
        const rec = phase1Map[p.id];
        const entries = rec && Array.isArray(rec.entries) ? rec.entries.slice(0, 3) : ['', '', ''];
        const hasAny = entries.some((e) => Boolean(normalizeTop3Text(e)));
        return {
          playerId: p.id,
          entries,
          isComplete: Boolean(rec && rec.isComplete),
          autoSubmitted: Boolean(rec && rec.autoSubmitted),
          hasAny,
        };
      })
      .filter((item) => item.hasAny)
      .map(({ hasAny, ...rest }) => rest);

    const spotlightRec = spotlightPlayerId ? phase1Map[spotlightPlayerId] : null;
    const spotlightEntries =
      spotlightRec && spotlightRec.isComplete && Array.isArray(spotlightRec.entries)
        ? [
            normalizeTop3Text(spotlightRec.entries[0]),
            normalizeTop3Text(spotlightRec.entries[1]),
            normalizeTop3Text(spotlightRec.entries[2]),
          ]
        : null;

    // Sonderfall 1: Niemand hatte eine vollständige Top 3
    if (!spotlightPlayerId || !spotlightEntries) {
      participants.forEach((p) => {
        resultsByPlayerId[p.id] = {
          playerId: p.id,
          role: 'rater',
          submitted: false,
          autoSubmitted: false,
          pointsDelta: 0,
          guesses: [],
        };
        scoreDeltas[p.id] = 0;
      });
      return {
        formatId: 'nischen_top_3',
        variant,
        noValidTop3: true,
        soloFallback: false,
        spotlightPlayerId: null,
        spotlightEntries: null,
        predictedBestGuesserId: null,
        miniTaskHit: false,
        miniTaskPoints: 0,
        topRaterIds: [],
        maxRaterPoints: 0,
        semanticMatches: {},
        otherSubmittedLists,
        resultsByPlayerId,
        scoreDeltas,
      };
    }

    const raterParticipants = participants.filter((p) => p.id !== spotlightPlayerId);

    // Sonderfall 2: Solo-Lobby (nur 1 Spieler vorhanden)
    if (raterParticipants.length === 0) {
      resultsByPlayerId[spotlightPlayerId] = {
        playerId: spotlightPlayerId,
        role: 'spotlight',
        submitted: true,
        autoSubmitted: Boolean(spotlightRec && spotlightRec.autoSubmitted),
        pointsDelta: 0,
        guesses: [],
        predictedBestGuesserId: null,
        miniTaskHit: false,
      };
      scoreDeltas[spotlightPlayerId] = 0;
      return {
        formatId: 'nischen_top_3',
        variant,
        noValidTop3: false,
        soloFallback: true,
        spotlightPlayerId,
        spotlightEntries,
        predictedBestGuesserId: null,
        miniTaskHit: false,
        miniTaskPoints: 0,
        topRaterIds: [],
        maxRaterPoints: 0,
        semanticMatches: {},
        otherSubmittedLists: [],
        resultsByPlayerId,
        scoreDeltas,
      };
    }

    const spotlightKeys = spotlightEntries.map((e) => normalizeTop3Key(e));

    // Rater auswerten
    let maxRaterPoints = 0;
    const raterPointsById = {};

    raterParticipants.forEach((player) => {
      const rawEntry = phase2Map[player.id];
      const rawPayload = extractSubmissionPayload(rawEntry);
      const autoSubmitted = Boolean(rawEntry && rawEntry.autoSubmitted);

      const sanitized = sanitizeTop3AutoSubmitEntries(
        rawPayload && Array.isArray(rawPayload.entries) ? rawPayload.entries : []
      );
      const guessesEntries = sanitized.entries;

      // Erst für jeden Slot den potenziellen Treffer bestimmen
      const candidateSlots = [0, 1, 2].map((slotIndex) => {
        const text = guessesEntries[slotIndex] || '';
        if (!text) {
          return {
            slotIndex,
            guessText: '',
            matchedRankIndex: null,
            points: 0,
            matchType: 'empty',
            matchedVia: null,
          };
        }
        const key = normalizeTop3Key(text);
        const exactIdx = spotlightKeys.indexOf(key);
        if (exactIdx !== -1) {
          const isExactPos = exactIdx === slotIndex;
          return {
            slotIndex,
            guessText: text,
            matchedRankIndex: exactIdx,
            points: isExactPos ? cfg.pointsExactPos : cfg.pointsWrongPos,
            matchType: isExactPos ? 'exact_pos' : 'wrong_pos',
            matchedVia: 'auto',
          };
        }
        if (variant === 'freetext') {
          const semIdx = semanticMatches[key];
          if (semIdx === 0 || semIdx === 1 || semIdx === 2) {
            const isExactPos = semIdx === slotIndex;
            return {
              slotIndex,
              guessText: text,
              matchedRankIndex: semIdx,
              points: isExactPos ? cfg.pointsExactPos : cfg.pointsWrongPos,
              matchType: isExactPos ? 'exact_pos' : 'wrong_pos',
              matchedVia: 'semantic',
            };
          }
        }
        return {
          slotIndex,
          guessText: text,
          matchedRankIndex: null,
          points: 0,
          matchType: 'miss',
          matchedVia: null,
        };
      });

      // Doppel-Bepunktung desselben Spotlight-Platzes verhindern (falls zwei Antworten
      // sinngemäß demselben Platz zugeordnet wurden -> bessere Position gewinnt)
      const bestSlotByTarget = {};
      candidateSlots.forEach((slot) => {
        if (slot.matchedRankIndex === null) return;
        const target = slot.matchedRankIndex;
        const prev = bestSlotByTarget[target];
        if (!prev || slot.points > prev.points) {
          bestSlotByTarget[target] = slot;
        }
      });

      const finalGuesses = candidateSlots.map((slot) => {
        if (
          slot.matchedRankIndex !== null &&
          bestSlotByTarget[slot.matchedRankIndex] !== slot
        ) {
          return {
            ...slot,
            points: 0,
            matchType: 'duplicate_credit',
          };
        }
        return slot;
      });

      const totalPoints = finalGuesses.reduce((sum, s) => sum + s.points, 0);
      raterPointsById[player.id] = totalPoints;
      if (totalPoints > maxRaterPoints) {
        maxRaterPoints = totalPoints;
      }

      resultsByPlayerId[player.id] = {
        playerId: player.id,
        role: 'rater',
        submitted: Boolean(rawEntry) && sanitized.validCount > 0,
        autoSubmitted,
        pointsDelta: totalPoints,
        guesses: finalGuesses,
      };
      scoreDeltas[player.id] = totalPoints;
    });

    const topRaterIds =
      maxRaterPoints > 0
        ? raterParticipants
            .filter((p) => raterPointsById[p.id] === maxRaterPoints)
            .map((p) => p.id)
        : [];

    // Spotlight-Mini-Aufgabe auswerten
    const spotlightPhase2Entry = phase2Map[spotlightPlayerId];
    const spotlightPhase2Payload = extractSubmissionPayload(spotlightPhase2Entry);
    const rawPick =
      spotlightPhase2Payload &&
      typeof spotlightPhase2Payload.predictedBestGuesserId === 'string'
        ? spotlightPhase2Payload.predictedBestGuesserId
        : null;
    const predictedBestGuesserId =
      rawPick && raterParticipants.some((p) => p.id === rawPick) ? rawPick : null;
    const miniTaskHit = Boolean(
      maxRaterPoints > 0 &&
        predictedBestGuesserId &&
        topRaterIds.includes(predictedBestGuesserId)
    );
    const miniTaskPoints = miniTaskHit ? cfg.pointsMiniTask : 0;

    resultsByPlayerId[spotlightPlayerId] = {
      playerId: spotlightPlayerId,
      role: 'spotlight',
      submitted: Boolean(predictedBestGuesserId),
      autoSubmitted: Boolean(spotlightPhase2Entry && spotlightPhase2Entry.autoSubmitted),
      pointsDelta: miniTaskPoints,
      guesses: [],
      predictedBestGuesserId,
      miniTaskHit,
    };
    scoreDeltas[spotlightPlayerId] = miniTaskPoints;

    return {
      formatId: 'nischen_top_3',
      variant,
      noValidTop3: false,
      soloFallback: false,
      spotlightPlayerId,
      spotlightEntries,
      predictedBestGuesserId,
      miniTaskHit,
      miniTaskPoints,
      topRaterIds,
      maxRaterPoints,
      semanticMatches,
      otherSubmittedLists,
      resultsByPlayerId,
      scoreDeltas,
    };
  }

  /* =========================================================================
   * „Wo ziehst du die Grenze?“ – Skalen-Normalisierung, Validierung & Auswertung
   * ========================================================================= */

  function getGrenzeConfig() {
    return (
      (App.PlayData && App.PlayData.GRENZE_CONFIG) || {
        defaultUnit: 'Minuten',
        defaultMin: 0,
        defaultMax: 100,
        defaultStep: 1,
        unitPresets: ['Minuten', '€', 'km', 'Tage', 'Stunden', '%', 'Jahre', 'Personen'],
        firstPlacePoints: 2,
        secondPlacePoints: 1,
        distanceEpsilon: 1e-6,
        autoSubmitGraceMs: 350,
        stage2RevealDelayMs: 1100,
      }
    );
  }

  function countDecimalPlaces(num) {
    if (!Number.isFinite(num)) return 0;
    const str = String(num).toLowerCase();
    if (str.includes('e-')) {
      const parts = str.split('e-');
      const exp = parseInt(parts[1], 10);
      const fracLen = (parts[0].split('.')[1] || '').length;
      return Math.min(4, Math.max(0, exp + fracLen));
    }
    const dotIdx = str.indexOf('.');
    return dotIdx === -1 ? 0 : Math.min(4, str.length - dotIdx - 1);
  }

  function roundFloatClean(num) {
    if (!Number.isFinite(num)) return 0;
    const rounded = Math.round(num * 1e6) / 1e6;
    return Object.is(rounded, -0) ? 0 : rounded;
  }

  /**
   * Parst eine Zahl aus numerischen Eingaben (unterstützt auch deutsches Komma).
   * @param {any} raw
   * @returns {number | null}
   */
  function parseGrenzeNumberInput(raw) {
    if (raw === null || raw === undefined) return null;
    if (typeof raw === 'number') {
      return Number.isFinite(raw) ? roundFloatClean(raw) : null;
    }
    const str = String(raw).trim();
    if (!str) return null;
    const normalized = str.replace(/\s+/g, '').replace(',', '.');
    const parsed = Number(normalized);
    return Number.isFinite(parsed) ? roundFloatClean(parsed) : null;
  }

  /**
   * Normalisiert die Zahlen-Metadaten (unit, min, max, step) einer „Grenze ziehen“-Karte.
   * Verhindert ungültige Bereiche und liefert stets eine sauber darstellbare Skala.
   *
   * @param {any} cardOrScale
   * @returns {import('./types').GrenzeZiehenScale}
   */
  function normalizeGrenzeScale(cardOrScale) {
    const cfg = getGrenzeConfig();
    const src = cardOrScale && typeof cardOrScale === 'object' ? cardOrScale : {};

    const unitRaw = typeof src.unit === 'string' ? src.unit.trim().slice(0, 24) : '';
    const unit = unitRaw || cfg.defaultUnit || 'Minuten';

    const parsedMin = parseGrenzeNumberInput(src.min);
    const parsedMax = parseGrenzeNumberInput(src.max);
    const min = parsedMin !== null ? parsedMin : cfg.defaultMin;
    const max =
      parsedMax !== null && parsedMax > min
        ? parsedMax
        : roundFloatClean(min + (cfg.defaultMax > cfg.defaultMin ? cfg.defaultMax - cfg.defaultMin : 100));

    const span = max - min;
    const parsedStep = parseGrenzeNumberInput(src.step);
    let step;
    if (parsedStep !== null && parsedStep > 0 && parsedStep <= span) {
      step = parsedStep;
    } else if (span <= 2) {
      step = 0.1;
    } else if (span <= 10) {
      step = 0.5;
    } else {
      step = 1;
    }

    const decimals = Math.max(
      countDecimalPlaces(step),
      countDecimalPlaces(min),
      countDecimalPlaces(max)
    );

    return {
      unit,
      min,
      max,
      step,
      decimals: Math.min(2, decimals),
    };
  }

  /**
   * Formatiert eine Zahl für „Grenze ziehen“ im deutschen Format ohne überflüssige Nullen.
   * @param {number} value
   * @param {number} [maxDecimals]
   * @returns {string}
   */
  function formatGrenzeNumber(value, maxDecimals) {
    if (!Number.isFinite(value)) return '–';
    const dec =
      typeof maxDecimals === 'number' && maxDecimals >= 0 ? Math.min(4, maxDecimals) : 1;
    const clean = roundFloatClean(Number(value.toFixed(dec)));
    try {
      return new Intl.NumberFormat('de-DE', {
        minimumFractionDigits: 0,
        maximumFractionDigits: dec,
      }).format(clean);
    } catch (_err) {
      return String(clean).replace('.', ',');
    }
  }

  /**
   * Formatiert einen numerischen Wert zusammen mit seiner Einheit (z. B. "45 Minuten", "12,5 €").
   * @param {number} value
   * @param {import('./types').GrenzeZiehenScale | any} scaleOrCard
   * @param {{ maxDecimals?: number }} [options]
   * @returns {string}
   */
  function formatGrenzeValue(value, scaleOrCard, options) {
    const scale = normalizeGrenzeScale(scaleOrCard);
    const maxDecimals =
      options && typeof options.maxDecimals === 'number'
        ? options.maxDecimals
        : Math.max(1, scale.decimals);
    const formattedNum = formatGrenzeNumber(value, maxDecimals);
    return `${formattedNum} ${scale.unit}`;
  }

  /**
   * Berechnet die prozentuale Position (0..100) eines Wertes auf der Skala [min, max].
   * @param {number} value
   * @param {import('./types').GrenzeZiehenScale | any} scaleOrCard
   * @returns {number}
   */
  function getGrenzeScalePercent(value, scaleOrCard) {
    const scale = normalizeGrenzeScale(scaleOrCard);
    const span = scale.max - scale.min;
    if (!Number.isFinite(value) || span <= 0) return 50;
    const rawPct = ((value - scale.min) / span) * 100;
    return Math.max(0, Math.min(100, rawPct));
  }

  /**
   * Validiert eine geheime Eingabe für „Wo ziehst du die Grenze?“.
   * - Manuelles Einloggen (`allowPartial: false`): Beide Werte (`limit` & `estimate`) müssen
   *   gültige Zahlen im Bereich [min, max] sein.
   * - Auto-Submit bei Timeout (`allowPartial: true`): Bereits eingegebene Werte werden
   *   sauber auf [min, max] begrenzt übernommen; fehlende Felder bleiben `null`.
   *
   * @param {any} payload
   * @param {import('./types').GrenzeZiehenScale | any} scaleOrCard
   * @param {{ allowPartial?: boolean }} [options]
   * @returns {import('./types').GrenzeZiehenSubmission | null}
   */
  function validateGrenzeZiehenSubmission(payload, scaleOrCard, options) {
    if (!payload || typeof payload !== 'object') return null;
    const scale = normalizeGrenzeScale(scaleOrCard);
    const allowPartial = Boolean(options && options.allowPartial);

    const rawLimit = parseGrenzeNumberInput(payload.limit);
    const rawEstimate = parseGrenzeNumberInput(payload.estimate);

    if (!allowPartial) {
      if (rawLimit === null || rawEstimate === null) return null;
      if (rawLimit < scale.min || rawLimit > scale.max) return null;
      if (rawEstimate < scale.min || rawEstimate > scale.max) return null;
      return {
        limit: rawLimit,
        estimate: rawEstimate,
      };
    }

    const limit =
      rawLimit !== null
        ? roundFloatClean(Math.max(scale.min, Math.min(scale.max, rawLimit)))
        : null;
    const estimate =
      rawEstimate !== null
        ? roundFloatClean(Math.max(scale.min, Math.min(scale.max, rawEstimate)))
        : null;

    if (limit === null && estimate === null) return null;
    return { limit, estimate };
  }

  /**
   * Wertet eine vollständige „Wo ziehst du die Grenze?“-Runde aus:
   * - Gruppendurchschnitt: Arithmetisches Mittel aller gültig abgegebenen Einzelantworten (`limit`).
   * - Abstandsvergleich mit sauberer Rundungstoleranz (keine Gleitkomma-Artefakte).
   * - Punktevergabe (unabhängig von Lobbygröße):
   *   * Platz 1 (am nächsten am Durchschnitt): +2 Punkte.
   *   * Platz 2 (am zweitnächsten): immer +1 Punkt.
   * - Olympia-Gleichstandsregel:
   *   * Teilen sich >= 2 Spieler Platz 1: Alle auf Platz 1 erhalten +2 Pkt., NIEMAND erhält +1 Pkt. für Platz 2.
   *   * Ist Platz 1 eindeutig und teilen sich >= 2 Spieler Platz 2: Alle auf Platz 2 erhalten +1 Pkt.
   * - Timeout / fehlende Werte: KEINE Minuspunkte (0 Punkte); fehlende Werte fließen nicht
   *   in den Durchschnitt bzw. die Tipp-Wertung ein.
   *
   * @param {Array<{ id: string; name?: string; avatarColor?: string; score?: number }>} participants
   * @param {Record<string, any>} submissionsByPlayerId
   * @param {import('./types').GrenzeZiehenScale | any} scaleOrCard
   * @returns {import('./types').GrenzeZiehenRevealData}
   */
  function evaluateGrenzeZiehenRound(participants, submissionsByPlayerId, scaleOrCard) {
    const cfg = getGrenzeConfig();
    const eps = cfg.distanceEpsilon || 1e-6;
    const scale = normalizeGrenzeScale(scaleOrCard);
    const list = Array.isArray(participants) ? participants : [];
    const subMap =
      submissionsByPlayerId && typeof submissionsByPlayerId === 'object'
        ? submissionsByPlayerId
        : {};

    const parsedByPlayerId = {};
    const autoSubmittedByPlayerId = {};
    const validLimits = [];
    const validTipsters = [];
    const timedOutPlayerIds = [];

    list.forEach((player) => {
      const rawEntry = subMap[player.id];
      const rawPayload = extractSubmissionPayload(rawEntry);
      const autoSubmitted = Boolean(rawEntry && rawEntry.autoSubmitted);
      const valid = validateGrenzeZiehenSubmission(rawPayload, scale, {
        allowPartial: true,
      });

      if (valid) {
        parsedByPlayerId[player.id] = valid;
        autoSubmittedByPlayerId[player.id] = autoSubmitted;
        if (typeof valid.limit === 'number') {
          validLimits.push({ playerId: player.id, limit: valid.limit });
        }
        if (typeof valid.estimate === 'number') {
          validTipsters.push({ playerId: player.id, estimate: valid.estimate });
        }
      } else {
        parsedByPlayerId[player.id] = null;
        autoSubmittedByPlayerId[player.id] = false;
        timedOutPlayerIds.push(player.id);
      }
    });

    const validLimitCount = validLimits.length;
    const validEstimateCount = validTipsters.length;

    let average = null;
    let displayAverage = null;
    const displayDecimals = Math.max(1, Math.min(2, scale.decimals || 1));
    let minLimit = null;
    let maxLimit = null;
    let minExtremePlayerIds = [];
    let maxExtremePlayerIds = [];

    if (validLimitCount > 0) {
      const sum = validLimits.reduce((acc, item) => acc + item.limit, 0);
      average = sum / validLimitCount;
      displayAverage = roundFloatClean(Number(average.toFixed(displayDecimals)));

      minLimit = validLimits.reduce(
        (cur, item) => (item.limit < cur ? item.limit : cur),
        validLimits[0].limit
      );
      maxLimit = validLimits.reduce(
        (cur, item) => (item.limit > cur ? item.limit : cur),
        validLimits[0].limit
      );

      // Min-/Max-Highlight-Badges nur wenn es eine echte Spannweite gibt
      if (validLimitCount >= 2 && maxLimit - minLimit > eps) {
        minExtremePlayerIds = validLimits
          .filter((item) => Math.abs(item.limit - minLimit) <= eps)
          .map((item) => item.playerId);
        maxExtremePlayerIds = validLimits
          .filter((item) => Math.abs(item.limit - maxLimit) <= eps)
          .map((item) => item.playerId);
      }
    }

    const diffByPlayerId = {};
    const rankByPlayerId = {};
    let firstPlaceIds = [];
    let secondPlaceIds = [];
    let thirdPlaceIds = [];
    let firstPlaceTied = false;
    let secondPlaceTied = false;
    let thirdPlaceTied = false;
    let secondPlaceSkippedByOlympicRule = false;
    const minPlayersForThird =
      typeof cfg.minPlayersForThirdPlace === 'number' ? cfg.minPlayersForThirdPlace : 5;
    const thirdPlaceEligible = list.length >= minPlayersForThird;

    if (average !== null && validEstimateCount > 0) {
      const scoredTipsters = validTipsters
        .map((item) => {
          const cleanDiff = roundFloatClean(Math.abs(item.estimate - average));
          diffByPlayerId[item.playerId] = cleanDiff;
          return {
            playerId: item.playerId,
            estimate: item.estimate,
            diff: cleanDiff,
          };
        })
        .sort((a, b) => a.diff - b.diff);

      // Olympische Wettbewerbs-Ränge (1, 1, 3, ...) mit Rundungstoleranz berechnen
      let lastDiff = null;
      let lastRank = 1;
      scoredTipsters.forEach((item, idx) => {
        const isTiedWithPrev =
          lastDiff !== null && Math.abs(item.diff - lastDiff) <= eps;
        const rank = idx === 0 ? 1 : isTiedWithPrev ? lastRank : idx + 1;
        rankByPlayerId[item.playerId] = rank;
        if (!isTiedWithPrev) {
          lastDiff = item.diff;
          lastRank = rank;
        }
      });

      firstPlaceIds = scoredTipsters
        .filter((item) => rankByPlayerId[item.playerId] === 1)
        .map((item) => item.playerId);
      firstPlaceTied = firstPlaceIds.length >= 2;

      if (firstPlaceTied) {
        // Olympia-Gleichstandsregel: Geteilter 1. Platz -> kein Platz 2; ab 5 Spielern ggf. Platz 3 (wenn exakt 2 auf Platz 1)
        secondPlaceIds = [];
        secondPlaceTied = false;
        secondPlaceSkippedByOlympicRule = scoredTipsters.length > firstPlaceIds.length;
      } else {
        secondPlaceIds = scoredTipsters
          .filter((item) => rankByPlayerId[item.playerId] === 2)
          .map((item) => item.playerId);
        secondPlaceTied = secondPlaceIds.length >= 2;
      }

      if (thirdPlaceEligible) {
        thirdPlaceIds = scoredTipsters
          .filter((item) => rankByPlayerId[item.playerId] === 3)
          .map((item) => item.playerId);
        thirdPlaceTied = thirdPlaceIds.length >= 2;
      }
    }

    /** @type {Record<string, import('./types').GrenzeZiehenPlayerResult>} */
    const resultsByPlayerId = {};
    /** @type {Record<string, number>} */
    const scoreDeltas = {};

    list.forEach((player) => {
      const pid = player.id;
      const parsed = parsedByPlayerId[pid];
      const autoSubmitted = Boolean(autoSubmittedByPlayerId[pid]);

      if (!parsed) {
        resultsByPlayerId[pid] = {
          playerId: pid,
          submitted: false,
          autoSubmitted: false,
          limit: null,
          estimate: null,
          diff: null,
          rank: null,
          pointsDelta: 0, // Timeout: KEINE Minuspunkte!
          outcome: 'timeout',
          isMinExtreme: false,
          isMaxExtreme: false,
        };
        scoreDeltas[pid] = 0;
        return;
      }

      const hasLimit = typeof parsed.limit === 'number';
      const hasEstimate = typeof parsed.estimate === 'number';
      const diff =
        hasEstimate && typeof diffByPlayerId[pid] === 'number'
          ? diffByPlayerId[pid]
          : null;
      const rank =
        hasEstimate && typeof rankByPlayerId[pid] === 'number'
          ? rankByPlayerId[pid]
          : null;

      let pointsDelta = 0;
      /** @type {'first' | 'second' | 'other' | 'no_estimate' | 'timeout'} */
      let outcome = 'other';

      if (!hasEstimate || average === null) {
        outcome = 'no_estimate';
        pointsDelta = 0;
      } else if (firstPlaceIds.includes(pid)) {
        outcome = 'first';
        pointsDelta = cfg.firstPlacePoints || 3;
      } else if (secondPlaceIds.includes(pid)) {
        outcome = 'second';
        pointsDelta = cfg.secondPlacePoints || 2;
      } else if (thirdPlaceIds.includes(pid)) {
        outcome = 'third';
        pointsDelta = cfg.thirdPlacePoints || 1;
      } else {
        outcome = 'other';
        pointsDelta = 0;
      }

      resultsByPlayerId[pid] = {
        playerId: pid,
        submitted: hasLimit || hasEstimate,
        autoSubmitted,
        limit: hasLimit ? parsed.limit : null,
        estimate: hasEstimate ? parsed.estimate : null,
        diff,
        rank,
        pointsDelta,
        outcome,
        isMinExtreme: hasLimit && minExtremePlayerIds.includes(pid),
        isMaxExtreme: hasLimit && maxExtremePlayerIds.includes(pid),
      };
      scoreDeltas[pid] = pointsDelta;
    });

    return {
      formatId: 'grenze_ziehen',
      scale,
      participantCount: list.length,
      validLimitCount,
      validEstimateCount,
      timeoutCount: timedOutPlayerIds.length,
      average,
      displayAverage,
      displayDecimals,
      minLimit,
      maxLimit,
      minExtremePlayerIds,
      maxExtremePlayerIds,
      firstPlaceIds,
      secondPlaceIds,
      thirdPlaceIds,
      firstPlaceTied,
      secondPlaceTied,
      thirdPlaceTied,
      thirdPlaceEligible,
      secondPlaceSkippedByOlympicRule,
      timedOutPlayerIds,
      resultsByPlayerId,
      scoreDeltas,
    };
  }

  /* =========================================================================
   * „Advocatus Diaboli“ – Timer-Clamping, Validierung & Bewertungs-Logik
   * ========================================================================= */

  function getAdvocatusConfig() {
    return (
      (App.PlayData && App.PlayData.ADVOCATUS_CONFIG) || {
        prepTimer: { minSeconds: 0, maxSeconds: 30, defaultSeconds: 10, presets: [0, 5, 10, 15, 20, 30] },
        speechTimer: { minSeconds: 30, maxSeconds: 90, defaultSeconds: 60, presets: [30, 45, 60, 75, 90] },
        voteTimer: { minSeconds: 10, maxSeconds: 45, defaultSeconds: 20, presets: [10, 15, 20, 30, 45] },
        ratingScale: [
          { value: 0, label: 'Hat nicht gezündet', shortLabel: '0 Pkt.' },
          { value: 1, label: 'Netter Versuch', shortLabel: '1 Pkt.' },
          { value: 3, label: 'Kreativ & lustig', shortLabel: '3 Pkt.' },
          { value: 5, label: 'Comedy-Gold!', shortLabel: '5 Pkt.' },
        ],
        detectiveFirstPoints: 2,
        detectiveSecondPoints: 1,
      }
    );
  }

  /**
   * Begrenzt die Vorbereitungszeit (Prep-Timer) auf 0 bis 60 Sekunden (Standard: 20 s).
   * @param {number} seconds
   * @returns {number}
   */
  function clampAdvocatusPrepSeconds(seconds) {
    const cfg = getAdvocatusConfig().prepTimer || {
      minSeconds: 0,
      maxSeconds: 60,
      defaultSeconds: 20,
    };
    if (seconds === null || seconds === undefined || seconds === '') {
      return cfg.defaultSeconds;
    }
    const parsed = Math.round(Number(seconds));
    if (!Number.isFinite(parsed)) return cfg.defaultSeconds;
    return Math.max(cfg.minSeconds, Math.min(cfg.maxSeconds, parsed));
  }

  /**
   * Begrenzt den Advocatus-Plädoyer-Timer auf 30 bis 90 Sekunden (Standard: 60 s).
   * @param {number} seconds
   * @returns {number}
   */
  function clampAdvocatusSpeechSeconds(seconds) {
    const cfg = getAdvocatusConfig().speechTimer || {
      minSeconds: 30,
      maxSeconds: 90,
      defaultSeconds: 60,
    };
    if (seconds === null || seconds === undefined || seconds === '') {
      return cfg.defaultSeconds;
    }
    const parsed = Math.round(Number(seconds));
    if (!Number.isFinite(parsed)) return cfg.defaultSeconds;
    return Math.max(cfg.minSeconds, Math.min(cfg.maxSeconds, parsed));
  }

  /**
   * Begrenzt den Advocatus-Bewertungs-Timer auf 10 bis 45 Sekunden (Standard: 20 s).
   * @param {number} seconds
   * @returns {number}
   */
  function clampAdvocatusVoteSeconds(seconds) {
    const cfg = getAdvocatusConfig().voteTimer || {
      minSeconds: 10,
      maxSeconds: 45,
      defaultSeconds: 20,
    };
    if (seconds === null || seconds === undefined || seconds === '') {
      return cfg.defaultSeconds;
    }
    const parsed = Math.round(Number(seconds));
    if (!Number.isFinite(parsed)) return cfg.defaultSeconds;
    return Math.max(cfg.minSeconds, Math.min(cfg.maxSeconds, parsed));
  }

  function getAdvocatusRatingScale() {
    const cfg = getAdvocatusConfig();
    return Array.isArray(cfg.ratingScale) && cfg.ratingScale.length === 4
      ? cfg.ratingScale
      : [
          { value: 0, label: 'Hat nicht gezündet', shortLabel: '0 Pkt.' },
          { value: 1, label: 'Netter Versuch', shortLabel: '1 Pkt.' },
          { value: 3, label: 'Kreativ & lustig', shortLabel: '3 Pkt.' },
          { value: 5, label: 'Comedy-Gold!', shortLabel: '5 Pkt.' },
        ];
  }

  function getAdvocatusRatingMeta(value) {
    const scale = getAdvocatusRatingScale();
    const num = Number(value);
    return scale.find((item) => item.value === num) || scale[0];
  }

  /**
   * Validiert eine geheime Bewertung (0 / 1 / 3 / 5 Punkte + optionaler Wahrer-Kern-Tipp) für „Advocatus Diaboli“.
   * Der aktive Redner darf sich nicht selbst bewerten.
   * @param {any} payload
   * @param {{ round?: any; playerId?: string }} [context]
   * @returns {{ rating: number; stanceGuess: 'kernel' | 'nonsense' | null } | null}
   */
  function validateAdvocatusVoteSubmission(payload, context) {
    if (!payload || typeof payload !== 'object') return null;
    if (
      context &&
      context.round &&
      context.round.ad &&
      context.playerId &&
      context.round.ad.currentSpeakerId === context.playerId
    ) {
      return null;
    }
    const raw = payload.rating;
    if (raw === null || raw === undefined || raw === '' || typeof raw === 'boolean') {
      return null;
    }
    const rating = Number(raw);
    const allowedValues = getAdvocatusRatingScale().map((item) => item.value);
    if (!Number.isInteger(rating) || !allowedValues.includes(rating)) {
      return null;
    }
    const rawGuess = payload.stanceGuess;
    const stanceGuess =
      rawGuess === 'kernel' || rawGuess === 'nonsense' ? rawGuess : null;
    return { rating, stanceGuess };
  }

  /**
   * Kaufmännische Rundung für nicht-negative Brüche (ab .5 aufrunden, exakt wie Math.round
   * ohne Gleitkomma-Rundungsfehler).
   * @param {number} sum
   * @param {number} count
   * @returns {number}
   */
  /**
   * Redner-Aktion („Los geht’s“/„Fertig“ bei Advocatus, „Fertig“ beim OU-Plädoyer):
   * erlaubt für den aktuellen Redner und den Host (Fallback), nur in der erwarteten Phase.
   * Mit voteKey nur für genau diesen Schritt – verspätete Wiederholungen beenden
   * so nie den nächsten Redner.
   *
   * @param {any} round
   * @param {{ phase: string; speakerId?: string | null; hostId?: string | null; playerId?: string | null; voteKey?: string | null }} info
   * @returns {boolean}
   */
  function isSpeakerActionAllowed(round, info) {
    const i = info || {};
    if (!round || !i.phase || round.phase !== i.phase) return false;
    if (!i.playerId) return false;
    if (i.playerId !== i.speakerId && i.playerId !== i.hostId) return false;
    if (i.voteKey && i.voteKey !== round.activeVoteKey) return false;
    return true;
  }

  function roundAdvocatusAverage(sum, count) {
    if (!Number.isFinite(sum) || !Number.isFinite(count) || count <= 0) {
      return 0;
    }
    return Math.floor((2 * sum + count) / (2 * count));
  }

  /**
   * Formatiert den exakten Durchschnitt für die deutsche Anzeige (z. B. "2,5", "2,4", "2,33").
   * @param {number | null} average
   * @returns {string}
   */
  function formatAdvocatusAverage(average) {
    if (typeof average !== 'number' || !Number.isFinite(average)) {
      return '–';
    }
    const rounded2 = Math.round(average * 100) / 100;
    const rounded1 = Math.round(rounded2 * 10) / 10;
    if (Math.abs(rounded2 - rounded1) < 1e-9) {
      return rounded1.toFixed(1).replace('.', ',');
    }
    return rounded2.toFixed(2).replace('.', ',');
  }

  /**
   * Wertet einen einzelnen Redner-Durchgang (Phase C -> Phase D) für „Advocatus Diaboli“ aus:
   * - Timeout-Stimmen fließen nicht in den Durchschnitt ein (keine Minuspunkte).
   * - Falls niemand abstimmt, erhält der Redner 0 Punkte.
   * - Arithmetischer Durchschnitt aller abgegebenen Bewertungen, kaufmännisch gerundet (ab .5 aufrunden).
   * - Transparente Einzelübersicht aller abgegebenen Bewertungen.
   *
   * @param {{
   *   turnIndex: number;
   *   speakerId: string;
   *   card: any;
   *   eligibleVoterIds: string[];
   *   submissionsByPlayerId: Record<string, any>;
   *   resolvedReason?: string;
   *   soloFallback?: boolean;
   * }} input
   * @returns {import('./types').AdvocatusTurnResult}
   */
  function evaluateAdvocatusTurn(input) {
    const turnIndex = Math.max(0, Math.floor(Number(input && input.turnIndex) || 0));
    const speakerId = input && input.speakerId ? String(input.speakerId) : '';
    const card = (input && input.card) || null;
    const eligibleVoterIds = Array.isArray(input && input.eligibleVoterIds)
      ? input.eligibleVoterIds.filter((pid) => pid && pid !== speakerId)
      : [];
    const subMap =
      input && input.submissionsByPlayerId && typeof input.submissionsByPlayerId === 'object'
        ? input.submissionsByPlayerId
        : {};

    const speakerStance =
      input && (input.speakerStance === 'kernel' || input.speakerStance === 'nonsense')
        ? input.speakerStance
        : null;

    const votes = [];
    const ratingsByVoterId = {};
    const stanceGuessesByVoterId = {};
    const detectiveHitVoterIds = [];
    const timedOutVoterIds = [];
    let sumPoints = 0;
    let votedCount = 0;

    eligibleVoterIds.forEach((voterId) => {
      const valid = validateAdvocatusVoteSubmission(
        extractSubmissionPayload(subMap[voterId]),
        { playerId: voterId }
      );
      if (valid) {
        ratingsByVoterId[voterId] = valid.rating;
        stanceGuessesByVoterId[voterId] = valid.stanceGuess;
        const detectiveHit = Boolean(
          speakerStance && valid.stanceGuess && valid.stanceGuess === speakerStance
        );
        if (detectiveHit) {
          detectiveHitVoterIds.push(voterId);
        }
        votes.push({
          voterId,
          rating: valid.rating,
          stanceGuess: valid.stanceGuess,
          detectiveHit,
          submitted: true,
        });
        sumPoints += valid.rating;
        votedCount += 1;
      } else {
        timedOutVoterIds.push(voterId);
        votes.push({
          voterId,
          rating: null,
          stanceGuess: null,
          detectiveHit: false,
          submitted: false,
        });
      }
    });

    const average = votedCount > 0 ? sumPoints / votedCount : null;
    const pointsAwarded = votedCount > 0 ? roundAdvocatusAverage(sumPoints, votedCount) : 0;

    return {
      turnIndex,
      speakerId,
      card,
      speakerStance,
      eligibleVoterIds,
      votes,
      ratingsByVoterId,
      stanceGuessesByVoterId,
      detectiveHitVoterIds,
      timedOutVoterIds,
      votedCount,
      sumPoints,
      average,
      formattedAverage: formatAdvocatusAverage(average),
      pointsAwarded,
      soloFallback: Boolean((input && input.soloFallback) || eligibleVoterIds.length === 0),
      resolvedReason: (input && input.resolvedReason) || 'completed',
    };
  }

  /**
   * Erzeugt die Abschluss-Übersicht für eine komplette „Advocatus Diaboli“-Runde
   * (alle Takes, erspielte Plädoyer-Punkte, Wahrer-Kern-Detektiv-Bonus +2/+1 und Score-Deltas).
   *
   * @param {Array<{ id: string; name?: string; avatarColor?: string; score?: number }>} participants
   * @param {import('./types').AdvocatusTurnResult[]} completedTurns
   * @returns {import('./types').AdvocatusRevealData}
   */
  function buildAdvocatusRoundReveal(participants, completedTurns) {
    const cfg = getAdvocatusConfig();
    const detectiveFirstPts =
      typeof cfg.detectiveFirstPoints === 'number' ? cfg.detectiveFirstPoints : 2;
    const detectiveSecondPts =
      typeof cfg.detectiveSecondPoints === 'number' ? cfg.detectiveSecondPoints : 1;
    const list = Array.isArray(participants) ? participants : [];
    const turns = Array.isArray(completedTurns) ? completedTurns.slice() : [];
    const pleaScoreDeltas = {};
    const detectiveHitsByPlayerId = {};
    const detectiveBonusByPlayerId = {};
    const scoreDeltas = {};

    list.forEach((p) => {
      pleaScoreDeltas[p.id] = 0;
      detectiveHitsByPlayerId[p.id] = 0;
      detectiveBonusByPlayerId[p.id] = 0;
      scoreDeltas[p.id] = 0;
    });

    let maxPointsAwarded = 0;
    turns.forEach((t) => {
      if (!t || !t.speakerId) return;
      const pts = Math.max(0, Math.round(Number(t.pointsAwarded) || 0));
      pleaScoreDeltas[t.speakerId] = (pleaScoreDeltas[t.speakerId] || 0) + pts;
      if (pts > maxPointsAwarded) {
        maxPointsAwarded = pts;
      }
      if (Array.isArray(t.detectiveHitVoterIds)) {
        t.detectiveHitVoterIds.forEach((vid) => {
          if (vid in detectiveHitsByPlayerId) {
            detectiveHitsByPlayerId[vid] += 1;
          }
        });
      }
    });

    // Detektiv-Wertung (Olympia-Regel, mind. 1 Treffer erforderlich): Platz 1 = +2, Platz 2 = +1
    const rankedDetectives = list
      .map((p) => ({
        playerId: p.id,
        hits: detectiveHitsByPlayerId[p.id] || 0,
      }))
      .filter((entry) => entry.hits > 0)
      .sort((a, b) => b.hits - a.hits);

    let detectiveFirstIds = [];
    let detectiveSecondIds = [];
    if (rankedDetectives.length > 0) {
      const rankMap = {};
      let lastHits = null;
      let lastRank = 1;
      rankedDetectives.forEach((entry, idx) => {
        const tied = lastHits !== null && entry.hits === lastHits;
        const rank = idx === 0 ? 1 : tied ? lastRank : idx + 1;
        rankMap[entry.playerId] = rank;
        if (!tied) {
          lastHits = entry.hits;
          lastRank = rank;
        }
      });
      detectiveFirstIds = rankedDetectives
        .filter((e) => rankMap[e.playerId] === 1)
        .map((e) => e.playerId);
      if (detectiveFirstIds.length === 1) {
        detectiveSecondIds = rankedDetectives
          .filter((e) => rankMap[e.playerId] === 2)
          .map((e) => e.playerId);
      }
      detectiveFirstIds.forEach((pid) => {
        detectiveBonusByPlayerId[pid] = detectiveFirstPts;
      });
      detectiveSecondIds.forEach((pid) => {
        detectiveBonusByPlayerId[pid] = detectiveSecondPts;
      });
    }

    list.forEach((p) => {
      scoreDeltas[p.id] =
        (pleaScoreDeltas[p.id] || 0) + (detectiveBonusByPlayerId[p.id] || 0);
    });

    const topSpeakerIds =
      maxPointsAwarded > 0
        ? turns
            .filter((t) => t && t.speakerId && (Number(t.pointsAwarded) || 0) === maxPointsAwarded)
            .map((t) => t.speakerId)
        : [];

    return {
      formatId: 'advocatus_diaboli',
      participantCount: list.length,
      turns,
      topSpeakerIds,
      maxPointsAwarded,
      pleaScoreDeltas,
      detectiveHitsByPlayerId,
      detectiveBonusByPlayerId,
      detectiveFirstIds,
      detectiveSecondIds,
      scoreDeltas,
    };
  }

  /* =========================================================================
   * „Bin ich das Arschloch? (BIDA?)“ – Validierung & Punkte-Auswertung
   * ========================================================================= */

  function getBidaConfig() {
    const cfg = (App.PlayData && App.PlayData.BIDA_CONFIG) || {};
    return {
      verdicts: Array.isArray(cfg.verdicts) && cfg.verdicts.length === 2
        ? cfg.verdicts
        : [
            { id: 'bda', shortLabel: 'Verwerflich', label: 'Verwerflich' },
            { id: 'nda', shortLabel: 'Moralisch', label: 'Moralisch' },
          ],
      moralMajorityPoints:
        typeof cfg.moralMajorityPoints === 'number' ? cfg.moralMajorityPoints : 1,
      moralTiePoints:
        typeof cfg.moralTiePoints === 'number' ? cfg.moralTiePoints : 1,
      culpritSoloPoints:
        typeof cfg.culpritSoloPoints === 'number' ? cfg.culpritSoloPoints : 2,
      culpritSharedPoints:
        typeof cfg.culpritSharedPoints === 'number' ? cfg.culpritSharedPoints : 1,
      timeoutPoints:
        typeof cfg.timeoutPoints === 'number' ? cfg.timeoutPoints : -1,
      stage2RevealDelayMs:
        typeof cfg.stage2RevealDelayMs === 'number' ? cfg.stage2RevealDelayMs : 1200,
    };
  }

  /**
   * Validiert eine vollständige geheime BIDA-Abgabe:
   * - Moral-Urteil: 'bda' oder 'nda' (Pflicht)
   * - Täter-Tipp: beliebige Spieler-ID aus der Lobby (inkl. sich selbst, Pflicht)
   *
   * @param {any} payload
   * @param {{ participantIds?: string[]; round?: any }} [context]
   * @returns {import('./types').BidaSubmission | null}
   */
  function validateBidaSubmission(payload, context) {
    if (!payload || typeof payload !== 'object') return null;
    const verdict =
      payload.verdict === 'bda' || payload.verdict === 'nda'
        ? payload.verdict
        : null;
    if (!verdict) return null;

    const culpritId =
      typeof payload.culpritId === 'string' && payload.culpritId.trim()
        ? payload.culpritId.trim()
        : null;
    if (!culpritId) return null;

    const allowedIds =
      context && Array.isArray(context.participantIds)
        ? context.participantIds
        : context &&
            context.round &&
            Array.isArray(context.round.participantIds)
          ? context.round.participantIds
          : null;

    if (allowedIds && allowedIds.length > 0 && !allowedIds.includes(culpritId)) {
      return null;
    }

    return { verdict, culpritId };
  }

  /**
   * Wertet eine komplette „Bin ich das Arschloch?“-Runde aus (max. +3 Punkte):
   * - Timeout (nicht rechtzeitig vollständig abgestimmt): -1 Punkt
   * - Teil 1 (Moral-Urteil BDA vs. NDA):
   *   - Klare Mehrheit: +1 Punkt für alle Spieler in der Mehrheit
   *   - Exaktes 50/50-Patt: +1 Punkt für alle aktiven Spieler
   * - Teil 2 (Täter-Tipp):
   *   - 1 eindeutige Person allein auf Platz 1: +2 Punkte für alle, die auf sie getippt haben
   *   - Geteilter Platz 1, aber mindestens eine weitere gewählte Person hat weniger Stimmen:
   *     +1 Punkt für alle, die auf eine der erstplatzierten Personen getippt haben
   *   - Alle gewählten Personen haben exakt gleich viele Stimmen (z. B. 1-1-1-1 oder 2-2):
   *     0 Punkte für alle beim Täter-Tipp
   *
   * @param {Array<{ id: string; name?: string; avatarColor?: string; score?: number }>} participants
   * @param {Record<string, any>} submissionsByPlayerId
   * @returns {import('./types').BidaRevealData}
   */
  function evaluateBidaRound(participants, submissionsByPlayerId) {
    const cfg = getBidaConfig();
    const list = Array.isArray(participants) ? participants : [];
    const subMap =
      submissionsByPlayerId && typeof submissionsByPlayerId === 'object'
        ? submissionsByPlayerId
        : {};
    const participantIds = list.map((p) => p.id);
    const participantCount = list.length;
    const nameById = {};
    list.forEach((p) => {
      nameById[p.id] = String(p.name || '');
    });

    /** @type {Record<string, import('./types').BidaSubmission>} */
    const normalizedByPlayerId = {};
    const votersBda = [];
    const votersNda = [];
    const timedOutPlayerIds = [];
    /** @type {Record<string, string[]>} */
    const culpritVotersByTargetId = {};
    /** @type {Record<string, string>} */
    const culpritVotesByVoterId = {};

    list.forEach((player) => {
      const rawEntry = subMap[player.id];
      const rawPayload =
        rawEntry && typeof rawEntry === 'object' && 'payload' in rawEntry
          ? rawEntry.payload
          : rawEntry;
      const valid = validateBidaSubmission(rawPayload, { participantIds });
      if (!valid) {
        timedOutPlayerIds.push(player.id);
        return;
      }

      normalizedByPlayerId[player.id] = valid;
      if (valid.verdict === 'bda') {
        votersBda.push(player.id);
      } else {
        votersNda.push(player.id);
      }

      culpritVotesByVoterId[player.id] = valid.culpritId;
      if (!culpritVotersByTargetId[valid.culpritId]) {
        culpritVotersByTargetId[valid.culpritId] = [];
      }
      culpritVotersByTargetId[valid.culpritId].push(player.id);
    });

    const countBda = votersBda.length;
    const countNda = votersNda.length;
    const votedCount = countBda + countNda;

    const pctBda =
      votedCount === 0
        ? 0
        : countNda === 0
          ? 100
          : countBda === 0
            ? 0
            : Math.round((countBda / votedCount) * 100);
    const pctNda = votedCount === 0 ? 0 : 100 - pctBda;

    /** @type {'bda' | 'nda' | 'tie' | 'no_votes'} */
    let moralOutcome = 'no_votes';
    if (votedCount > 0) {
      if (countBda > countNda) {
        moralOutcome = 'bda';
      } else if (countNda > countBda) {
        moralOutcome = 'nda';
      } else {
        moralOutcome = 'tie';
      }
    }

    const pickedTargetIds = Object.keys(culpritVotersByTargetId);
    const rawTally = pickedTargetIds
      .map((targetId) => {
        const voterIds = culpritVotersByTargetId[targetId] || [];
        return {
          playerId: targetId,
          voterIds,
          count: voterIds.length,
          percentage:
            votedCount > 0 ? Math.round((voterIds.length / votedCount) * 100) : 0,
        };
      })
      .sort((a, b) => {
        if (b.count !== a.count) return b.count - a.count;
        return String(nameById[a.playerId] || '').localeCompare(
          String(nameById[b.playerId] || ''),
          'de'
        );
      });

    /** @type {'clear_winner' | 'shared_winner' | 'all_tied' | 'no_votes'} */
    let culpritOutcome = 'no_votes';
    let culpritAwardPoints = 0;
    /** @type {string[]} */
    let topCulpritIds = [];

    if (rawTally.length > 0) {
      const maxVotes = rawTally[0].count;
      const minVotes = rawTally[rawTally.length - 1].count;
      topCulpritIds = rawTally
        .filter((entry) => entry.count === maxVotes)
        .map((entry) => entry.playerId);

      if (topCulpritIds.length === 1) {
        culpritOutcome = 'clear_winner';
        culpritAwardPoints = cfg.culpritSoloPoints;
      } else if (minVotes < maxVotes) {
        culpritOutcome = 'shared_winner';
        culpritAwardPoints = cfg.culpritSharedPoints;
      } else {
        culpritOutcome = 'all_tied';
        culpritAwardPoints = 0;
      }
    }

    const topCulpritSet = new Set(topCulpritIds);
    const culpritTally = rawTally.map((entry) => ({
      ...entry,
      isTop: topCulpritSet.has(entry.playerId),
    }));

    /** @type {Record<string, import('./types').BidaPlayerResult>} */
    const resultsByPlayerId = {};
    /** @type {Record<string, number>} */
    const scoreDeltas = {};

    list.forEach((player) => {
      const sub = normalizedByPlayerId[player.id];
      if (!sub) {
        resultsByPlayerId[player.id] = {
          playerId: player.id,
          submitted: false,
          verdict: null,
          culpritId: null,
          moralPoints: 0,
          culpritPoints: 0,
          pointsDelta: cfg.timeoutPoints,
          moralHit: false,
          culpritHit: false,
          outcome: 'timeout',
        };
        scoreDeltas[player.id] = cfg.timeoutPoints;
        return;
      }

      const moralHit =
        moralOutcome === 'tie' ||
        (moralOutcome !== 'no_votes' && sub.verdict === moralOutcome);
      const moralPoints = moralHit
        ? moralOutcome === 'tie'
          ? cfg.moralTiePoints
          : cfg.moralMajorityPoints
        : 0;

      const culpritHit =
        culpritAwardPoints > 0 && topCulpritSet.has(sub.culpritId);
      const culpritPoints = culpritHit ? culpritAwardPoints : 0;

      const pointsDelta = moralPoints + culpritPoints;
      /** @type {'full' | 'culprit_only' | 'moral_only' | 'miss'} */
      let outcome = 'miss';
      if (moralHit && culpritHit) {
        outcome = 'full';
      } else if (culpritHit) {
        outcome = 'culprit_only';
      } else if (moralHit) {
        outcome = 'moral_only';
      }

      resultsByPlayerId[player.id] = {
        playerId: player.id,
        submitted: true,
        verdict: sub.verdict,
        culpritId: sub.culpritId,
        moralPoints,
        culpritPoints,
        pointsDelta,
        moralHit,
        culpritHit,
        outcome,
      };
      scoreDeltas[player.id] = pointsDelta;
    });

    return {
      formatId: 'bida',
      participantCount,
      votedCount,
      timeoutCount: timedOutPlayerIds.length,
      counts: { bda: countBda, nda: countNda },
      percentages: { bda: pctBda, nda: pctNda },
      votersByVerdict: { bda: votersBda, nda: votersNda },
      moralOutcome,
      culpritOutcome,
      culpritAwardPoints,
      topCulpritIds,
      culpritTally,
      culpritVotesByVoterId,
      timedOutPlayerIds,
      resultsByPlayerId,
      scoreDeltas,
    };
  }

  /* =========================================================================
   * Patt-Twist (Entweder-oder, BIDA): exaktes 50/50 → zweite kurze Abstimmung
   * ========================================================================= */

  /** Abstimmungsfeld, Optionen und Wählerlisten-Schlüssel der Auswertung je Modus. */
  const PATT_OPTIONS = {
    entweder_oder: { field: 'choice', keys: ['a', 'b'], votersKey: 'votersByOption' },
    bida: { field: 'verdict', keys: ['bda', 'nda'], votersKey: 'votersByVerdict' },
  };

  /**
   * Patt = exakt 50/50 der abgegebenen Stimmen bei mindestens 2 Stimmen.
   * @param {string} formatId
   * @param {any} reveal  Auswertung der 1. Abstimmung
   * @returns {boolean}
   */
  function detectPatt(formatId, reveal) {
    const opt = PATT_OPTIONS[formatId];
    if (!opt || !reveal || !reveal.counts) return false;
    const countA = Number(reveal.counts[opt.keys[0]]) || 0;
    const countB = Number(reveal.counts[opt.keys[1]]) || 0;
    return countA + countB >= 2 && countA === countB;
  }

  /**
   * Timer der Patt-Abstimmung: halber Runden-Timer (aufgerundet), mindestens 5 s.
   * @param {number} roundSeconds
   * @returns {number}
   */
  function getPattVoteSeconds(roundSeconds) {
    return Math.max(5, Math.ceil(clampRoundTimerSeconds(roundSeconds) / 2));
  }

  /**
   * Patt-Abgabe: nur die Wahl (Entweder-oder 'a' | 'b', BIDA 'bda' | 'nda').
   * @param {string} formatId
   * @param {any} payload
   * @returns {Record<string, string> | null}
   */
  function validatePattSubmission(formatId, payload) {
    const opt = PATT_OPTIONS[formatId];
    if (!opt || !payload || typeof payload !== 'object') return null;
    const value = payload[opt.field];
    return opt.keys.includes(value) ? { [opt.field]: value } : null;
  }

  /**
   * Gültige Wahl jedes Spielers aus der 1. Abstimmung (Timeouts fehlen).
   * @param {string} formatId
   * @param {any} reveal
   * @returns {Record<string, string>}
   */
  function getPattFirstVotes(formatId, reveal) {
    const opt = PATT_OPTIONS[formatId];
    const votes = {};
    const voters = opt && reveal ? reveal[opt.votersKey] : null;
    if (!voters) return votes;
    opt.keys.forEach((key) => {
      (voters[key] || []).forEach((pid) => {
        votes[pid] = key;
      });
    });
    return votes;
  }

  function computeSplitPercentages(countA, countB) {
    const total = countA + countB;
    if (total === 0) return [0, 0];
    const pctA = countB === 0 ? 100 : countA === 0 ? 0 : Math.round((countA / total) * 100);
    return [pctA, 100 - pctA];
  }

  /**
   * Wertet die Patt-Abstimmung aus und hängt sie als reveal.patt an die Auswertung
   * der 1. Abstimmung an ({ firstCounts, counts, percentages, voters, votedCount,
   * outcome: Option | 'tie' | 'no_votes', switchedPlayerIds }).
   * - Stimmberechtigt: gültige Stimme in der 1. Abstimmung (geschnitten mit
   *   options.eligibleIds = noch anwesende Stimmberechtigte).
   * - Ohne gültige Patt-Abgabe zählt die Wahl aus der 1. Abstimmung (keine Strafe).
   * - Entweder-oder: Punkte und Zählung oben bleiben aus der 1. Abstimmung (darauf
   *   bezog sich die Schätzung); die 2. entscheidet nur die angezeigte Mehrheit.
   * - BIDA: Urteil oben (counts, percentages, votersByVerdict, moralOutcome) und
   *   Urteilspunkt aus der 2. Abstimmung (Mehrheit; erneutes Patt = alle
   *   Stimmberechtigten); Täter-Tipp und Timeout-Abzug aus der 1. Abstimmung.
   * @param {string} formatId
   * @param {any} firstReveal
   * @param {Record<string, any>} pattSubmissionsByPlayerId
   * @param {{ eligibleIds?: string[] }} [options]
   */
  function evaluatePattRound(formatId, firstReveal, pattSubmissionsByPlayerId, options) {
    const opt = PATT_OPTIONS[formatId];
    if (!opt || !firstReveal) return firstReveal || null;
    const subMap =
      pattSubmissionsByPlayerId && typeof pattSubmissionsByPlayerId === 'object'
        ? pattSubmissionsByPlayerId
        : {};
    const allowed =
      options && Array.isArray(options.eligibleIds) ? new Set(options.eligibleIds) : null;
    const firstVotes = getPattFirstVotes(formatId, firstReveal);
    const [keyA, keyB] = opt.keys;
    const voters = { [keyA]: [], [keyB]: [] };
    const finalVotes = {};
    const switchedPlayerIds = [];

    // Reihenfolge der Teilnehmer wie in der 1. Auswertung
    Object.keys(firstReveal.resultsByPlayerId || {}).forEach((pid) => {
      const first = firstVotes[pid];
      if (!first || (allowed && !allowed.has(pid))) return;
      const entry = subMap[pid];
      const raw = entry && typeof entry === 'object' && 'payload' in entry ? entry.payload : entry;
      const valid = validatePattSubmission(formatId, raw);
      const vote = valid ? valid[opt.field] : first;
      finalVotes[pid] = vote;
      voters[vote].push(pid);
      if (vote !== first) switchedPlayerIds.push(pid);
    });

    const countA = voters[keyA].length;
    const countB = voters[keyB].length;
    const [pctA, pctB] = computeSplitPercentages(countA, countB);
    const firstCounts = firstReveal.counts || {};
    const patt = {
      firstCounts: {
        [keyA]: Number(firstCounts[keyA]) || 0,
        [keyB]: Number(firstCounts[keyB]) || 0,
      },
      counts: { [keyA]: countA, [keyB]: countB },
      percentages: { [keyA]: pctA, [keyB]: pctB },
      voters,
      votedCount: countA + countB,
      outcome:
        countA + countB === 0 ? 'no_votes' : countA > countB ? keyA : countB > countA ? keyB : 'tie',
      switchedPlayerIds,
    };

    if (formatId !== 'bida') {
      return { ...firstReveal, patt };
    }

    // BIDA: Urteilspunkt aus der 2. Abstimmung, Täter-Tipp aus der 1.
    const cfg = getBidaConfig();
    const resultsByPlayerId = {};
    const scoreDeltas = {};
    Object.keys(firstReveal.resultsByPlayerId || {}).forEach((pid) => {
      const res = firstReveal.resultsByPlayerId[pid];
      const vote = finalVotes[pid];
      if (!res || !vote) {
        // Timeout oder nicht mehr dabei: Ergebnis der 1. Abstimmung
        resultsByPlayerId[pid] = res;
        scoreDeltas[pid] = res ? res.pointsDelta : 0;
        return;
      }
      const moralHit = patt.outcome === 'tie' || vote === patt.outcome;
      const moralPoints = moralHit
        ? patt.outcome === 'tie'
          ? cfg.moralTiePoints
          : cfg.moralMajorityPoints
        : 0;
      const culpritHit = Boolean(res.culpritHit);
      const pointsDelta = moralPoints + (Number(res.culpritPoints) || 0);
      resultsByPlayerId[pid] = {
        ...res,
        verdict: vote,
        firstVerdict: res.verdict,
        moralPoints,
        moralHit,
        pointsDelta,
        outcome:
          moralHit && culpritHit
            ? 'full'
            : culpritHit
              ? 'culprit_only'
              : moralHit
                ? 'moral_only'
                : 'miss',
      };
      scoreDeltas[pid] = pointsDelta;
    });

    return {
      ...firstReveal,
      counts: patt.counts,
      percentages: patt.percentages,
      votersByVerdict: voters,
      moralOutcome: patt.outcome,
      resultsByPlayerId,
      scoreDeltas,
      patt,
    };
  }

  /**
   * Generischer Validator-Dispatcher für geheime Multiplayer-Abgaben.
   * @param {string} formatId
   * @param {any} payload
   * @param {{ participantCount?: number; round?: any; playerId?: string }} [context]
   * @returns {any | null}
   */
  function validateMultiplayerSubmission(formatId, payload, context) {
    const ctxRound = context && context.round;
    if (ctxRound && ctxRound.phase === 'all_in_wager') {
      return validateAllInWagerSubmission(payload, context);
    }
    if (formatId === 'finale_risk_ladder') {
      const round = context && context.round;
      const phase = round ? round.phase : 'rl_stage';
      if (phase === 'rl_stage') {
        return validateRiskLadderStageSubmission(payload, context);
      }
      if (phase === 'rl_decision') {
        return validateRiskLadderDecisionSubmission(payload);
      }
      if (phase === 'rl_showdown_jury') {
        return validateRiskLadderJurySubmission(payload, context);
      }
      return null;
    }
    if (formatId === 'finale_grand_duel') {
      const round = context && context.round;
      const phase = round ? round.phase : 'gd_jury_vote';
      if (phase === 'gd_jury_vote') {
        return validateGrandDuelJurySubmission(payload, context);
      }
      return null;
    }
    if (ctxRound && ctxRound.phase === 'patt') {
      return validatePattSubmission(formatId, payload);
    }
    if (formatId === 'entweder_oder') {
      return validateEntwederOderSubmission(
        payload,
        context && context.participantCount ? context.participantCount : 1
      );
    }
    if (formatId === 'bida') {
      return validateBidaSubmission(payload, context);
    }
    if (formatId === 'grenze_ziehen') {
      const round = context && context.round;
      const scale = (round && round.grenze) || (context && context.card) || null;
      return validateGrenzeZiehenSubmission(payload, scale, {
        allowPartial: false,
      });
    }
    if (formatId === 'overrated_underrated') {
      const round = context && context.round;
      const phase = round ? round.phase : 'input';
      const playerId = context && context.playerId;

      if (phase === 'input') {
        return validateOverratedMainSubmission(payload);
      }
      if (phase === 'speaker_vote' && round && round.ou && playerId) {
        const playerCamp = round.ou.mainVotesByPlayerId
          ? round.ou.mainVotesByPlayerId[playerId]
          : null;
        if (
          !playerCamp ||
          !Array.isArray(round.ou.speakerVoteCamps) ||
          !round.ou.speakerVoteCamps.includes(playerCamp)
        ) {
          return null;
        }
        const members =
          (round.ou.camps && round.ou.camps[playerCamp]) || [];
        return validateOverratedSpeakerSubmission(payload, members);
      }
      if (phase === 'plea_ready') {
        return validateOverratedPleaReadySubmission(payload);
      }
      if (phase === 'jury_vote') {
        return validateOverratedJurySubmission(payload);
      }
      if (phase === 'tiebreak_vote' && round && round.ou && playerId) {
        const mode = round.ou.tiebreakMode;
        const playerInitialCamp = round.ou.mainVotesByPlayerId
          ? round.ou.mainVotesByPlayerId[playerId]
          : null;
        return validateOverratedTiebreakSubmission(payload, {
          mode,
          allowedCamps: round.ou.tiedCamps || [],
          playerInitialCamp,
        });
      }
      return null;
    }
    if (formatId === 'nischen_top_3') {
      const round = context && context.round;
      const phase = round ? round.phase : 'input';
      if (phase === 'input') {
        return validateTop3InputSubmission(payload, { allowPartial: false });
      }
      if (phase === 'top3_guess') {
        return validateTop3GuessSubmission(payload, context);
      }
      if (phase === 'top3_review') {
        return validateTop3ReviewSubmission(payload, context);
      }
      if (phase === 'top3_quick_vote') {
        return validateTop3QuickVoteSubmission(payload, context);
      }
      if (phase === 'top3_group_vote') {
        return validateTop3GroupVoteSubmission(payload, context);
      }
      return null;
    }
    if (formatId === 'advocatus_diaboli') {
      const round = context && context.round;
      const phase = round ? round.phase : 'vote';
      if (phase === 'vote') {
        return validateAdvocatusVoteSubmission(payload, context);
      }
      return null;
    }
    if (formatId === 'doppelgaenger') {
      const round = context && context.round;
      const phase = round ? round.phase : 'input';
      if (phase === 'input' || phase === 'dg_repair') {
        return validateDoppelgaengerInputSubmission(payload, { allowPartial: false });
      }
      if (phase === 'dg_vote') {
        return validateDoppelgaengerVoteSubmission(payload, context);
      }
      return null;
    }
    if (formatId === 'match_me') {
      const round = context && context.round;
      const phase = round ? round.phase : 'mm_stage';
      if (phase === 'mm_stage') {
        return validateMatchMeStageSubmission(payload, context);
      }
      return null;
    }
    if (formatId === 'beste_antwort') {
      const round = context && context.round;
      const phase = round ? round.phase : 'input';
      if (phase === 'input') {
        return validateBesteAntwortInputSubmission(payload);
      }
      if (phase === 'beste_antwort_showcase') {
        return validateBesteAntwortVoteSubmission(payload, context);
      }
      return null;
    }
    if (formatId === 'skalen_ranking') {
      const round = context && context.round;
      const phase = round ? round.phase : 'input';
      if (phase === 'input') {
        return validateSkalenRankingInputSubmission(payload);
      }
      if (phase === 'skalen_sort') {
        return validateSkalenRankingSortSubmission(payload, {
          ...context,
          allowPartial: false,
        });
      }
      return null;
    }
    return payload && typeof payload === 'object' ? payload : null;
  }

  /**
   * Baut den anonymisierten Antwort-Pool für Nischen-Top-3 im Quick-Modus:
   * Sammelt alle nicht-leeren Antworten aller Spieler, fasst identische Begriffe zusammen
   * (mit `ownerIds[]`) und mischt den Pool zufällig.
   *
   * @param {Record<string, { entries?: string[] }>} phase1ByPlayerId
   */
  function buildTop3QuickVotePool(phase1ByPlayerId) {
    const mapByKey = new Map();
    const byPlayer =
      phase1ByPlayerId && typeof phase1ByPlayerId === 'object' ? phase1ByPlayerId : {};

    Object.keys(byPlayer).forEach((pid) => {
      const rec = byPlayer[pid];
      const entries = rec && Array.isArray(rec.entries) ? rec.entries : [];
      entries.forEach((raw) => {
        const clean = normalizeTop3Text(raw);
        const key = normalizeTop3Key(clean);
        if (!clean || !key) return;
        if (mapByKey.has(key)) {
          const item = mapByKey.get(key);
          if (!item.ownerIds.includes(pid)) {
            item.ownerIds.push(pid);
          }
        } else {
          mapByKey.set(key, {
            id: `qv_${mapByKey.size + 1}`,
            text: clean,
            normalized: key,
            ownerIds: [pid],
          });
        }
      });
    });

    return shuffleList(Array.from(mapByKey.values()));
  }

  /**
   * Validiert eine anonyme Best-of-3-Abstimmung im Quick-Modus von „Nischen-Top-3“.
   */
  function validateTop3QuickVoteSubmission(payload, context) {
    if (!payload || typeof payload !== 'object') return null;
    const round = context && context.round;
    const pool =
      round && round.top3 && Array.isArray(round.top3.quickPool)
        ? round.top3.quickPool
        : [];
    const validIds = new Set(pool.map((c) => c.id));
    const requiredPicks = Math.min(3, pool.length);
    const allowPartial = Boolean(context && context.allowPartial);

    const rawIds = Array.isArray(payload.selectedIds) ? payload.selectedIds : [];
    const uniqueIds = [];
    rawIds.forEach((id) => {
      const str = String(id || '').trim();
      if (str && validIds.has(str) && !uniqueIds.includes(str)) {
        uniqueIds.push(str);
      }
    });

    if (requiredPicks === 0) {
      return { selectedIds: [] };
    }
    if (!allowPartial) {
      if (uniqueIds.length !== requiredPicks) return null;
      return { selectedIds: uniqueIds };
    }
    if (uniqueIds.length === 0) return null;
    return { selectedIds: uniqueIds.slice(0, requiredPicks) };
  }

  /**
   * Wertet das anonyme Best-of-3-Voting im Quick-Modus aus:
   * - Zählt Stimmen pro Antwortkarte und summiert die erhaltenen Stimmen pro Urheber.
   * - Platz 1 (meiste Stimmen, > 0): +3 Punkte
   * - Platz 2 (zweitmeiste Stimmen, > 0): +1 Punkt
   * - Timeout (nicht abgestimmt): -1 Punkt
   */
  function evaluateTop3QuickVoteRound(
    participants,
    phase1ByPlayerId,
    fullQuickPool,
    voteSubmissionsByPlayerId
  ) {
    const list = Array.isArray(participants) ? participants : [];
    const pool = Array.isArray(fullQuickPool) ? fullQuickPool : [];
    const subMap =
      voteSubmissionsByPlayerId && typeof voteSubmissionsByPlayerId === 'object'
        ? voteSubmissionsByPlayerId
        : {};
    const cfg = (App.PlayData && App.PlayData.TOP3_CONFIG) || {};
    const firstPts = typeof cfg.quickVoteFirstPoints === 'number' ? cfg.quickVoteFirstPoints : 3;
    const secondPts = typeof cfg.quickVoteSecondPoints === 'number' ? cfg.quickVoteSecondPoints : 1;

    const votesByCardId = {};
    const votersByCardId = {};
    pool.forEach((c) => {
      votesByCardId[c.id] = 0;
      votersByCardId[c.id] = [];
    });

    const receivedVotesByPlayerId = {};
    list.forEach((p) => {
      receivedVotesByPlayerId[p.id] = 0;
    });

    const votedIds = [];
    const timedOutPlayerIds = [];
    const selectionsByPlayerId = {};
    const autoSubmittedByPlayerId = {};

    const mockRound = { top3: { quickPool: pool } };
    list.forEach((p) => {
      const rawEntry = subMap[p.id];
      const rawPayload =
        rawEntry && typeof rawEntry === 'object' && 'payload' in rawEntry
          ? rawEntry.payload
          : rawEntry;
      const autoSubmitted = Boolean(rawEntry && rawEntry.autoSubmitted);
      const valid = validateTop3QuickVoteSubmission(rawPayload, {
        round: mockRound,
        allowPartial: true,
      });
      if (valid && valid.selectedIds.length > 0) {
        votedIds.push(p.id);
        selectionsByPlayerId[p.id] = valid.selectedIds;
        autoSubmittedByPlayerId[p.id] = autoSubmitted;
        valid.selectedIds.forEach((cid) => {
          if (cid in votesByCardId) {
            votesByCardId[cid] += 1;
            votersByCardId[cid].push(p.id);
          }
        });
      } else if (pool.length > 0) {
        timedOutPlayerIds.push(p.id);
        selectionsByPlayerId[p.id] = [];
        autoSubmittedByPlayerId[p.id] = false;
      }
    });

    pool.forEach((c) => {
      const count = votesByCardId[c.id] || 0;
      if (count > 0 && Array.isArray(c.ownerIds)) {
        c.ownerIds.forEach((oid) => {
          receivedVotesByPlayerId[oid] = (receivedVotesByPlayerId[oid] || 0) + count;
        });
      }
    });

    const voteTotals = list
      .map((p) => receivedVotesByPlayerId[p.id] || 0)
      .filter((v) => v > 0);
    const uniqueDesc = Array.from(new Set(voteTotals)).sort((a, b) => b - a);
    const topVotes = uniqueDesc.length > 0 ? uniqueDesc[0] : 0;
    const secondVotes = uniqueDesc.length > 1 ? uniqueDesc[1] : 0;

    const winnerPlayerIds =
      topVotes > 0
        ? list.filter((p) => (receivedVotesByPlayerId[p.id] || 0) === topVotes).map((p) => p.id)
        : [];
    const runnerUpPlayerIds =
      secondVotes > 0
        ? list.filter((p) => (receivedVotesByPlayerId[p.id] || 0) === secondVotes).map((p) => p.id)
        : [];

    const scoreDeltas = {};
    const resultsByPlayerId = {};

    list.forEach((p) => {
      const received = receivedVotesByPlayerId[p.id] || 0;
      const isWinner = winnerPlayerIds.includes(p.id);
      const isRunnerUp = !isWinner && runnerUpPlayerIds.includes(p.id);
      const timedOut = timedOutPlayerIds.includes(p.id);

      let pointsDelta = 0;
      let outcome = 'participated';
      let reasonLabel = `${received} ${received === 1 ? 'Stimme' : 'Stimmen'} erhalten`;

      if (isWinner) {
        pointsDelta += firstPts;
        outcome = 'winner';
        reasonLabel = `Platz 1 · ${received} ${received === 1 ? 'Stimme' : 'Stimmen'} (+${firstPts} Pkt.)`;
      } else if (isRunnerUp) {
        pointsDelta += secondPts;
        outcome = 'runner_up';
        reasonLabel = `Platz 2 · ${received} ${received === 1 ? 'Stimme' : 'Stimmen'} (+${secondPts} Pkt.)`;
      }

      if (timedOut) {
        pointsDelta -= 1;
        if (outcome === 'participated') {
          outcome = 'timeout';
          reasonLabel = 'Nicht rechtzeitig abgestimmt (-1 Pkt.)';
        } else {
          reasonLabel += ' · Timeout beim Voten (-1 Pkt.)';
        }
      }

      scoreDeltas[p.id] = pointsDelta;
      resultsByPlayerId[p.id] = {
        playerId: p.id,
        receivedVotes: received,
        selectedIds: selectionsByPlayerId[p.id] || [],
        autoSubmitted: Boolean(autoSubmittedByPlayerId[p.id]),
        timedOut,
        isWinner,
        isRunnerUp,
        pointsDelta,
        outcome,
        reasonLabel,
        ownEntries:
          phase1ByPlayerId &&
          phase1ByPlayerId[p.id] &&
          Array.isArray(phase1ByPlayerId[p.id].entries)
            ? phase1ByPlayerId[p.id].entries.filter((e) => normalizeTop3Text(e).length > 0)
            : [],
      };
    });

    const rankedCards = pool
      .map((c) => ({
        id: c.id,
        text: c.text,
        ownerIds: Array.isArray(c.ownerIds) ? c.ownerIds.slice() : [],
        voteCount: votesByCardId[c.id] || 0,
        voterIds: votersByCardId[c.id] || [],
      }))
      .sort((a, b) => b.voteCount - a.voteCount || a.text.localeCompare(b.text, 'de'));

    return {
      formatId: 'nischen_top_3',
      variant: 'quick_vote',
      participantCount: list.length,
      votedCount: votedIds.length,
      timeoutCount: timedOutPlayerIds.length,
      rankedCards,
      winnerPlayerIds,
      runnerUpPlayerIds,
      topVotes,
      secondVotes,
      receivedVotesByPlayerId,
      timedOutPlayerIds,
      resultsByPlayerId,
      scoreDeltas,
    };
  }

  /* =========================================================================
   * Nischen-Top-3 — Variante „Gruppen-Ranking“ (id: 'group_ranking')
   * ========================================================================= */

  /**
   * Baut den deduplizierten, gemischten Pool aller Phase-1-Antworten für das Gruppen-Ranking.
   * Jedes Item hält `ownerIds[]`, damit Selbst-Votes gesperrt und Co-Autoren fair geteilt werden.
   * @param {Record<string, { entries?: string[] }>} phase1ByPlayerId
   */
  function buildTop3GroupRankingPool(phase1ByPlayerId) {
    const mapByKey = new Map();
    const byPlayer =
      phase1ByPlayerId && typeof phase1ByPlayerId === 'object' ? phase1ByPlayerId : {};

    Object.keys(byPlayer).forEach((pid) => {
      const rec = byPlayer[pid];
      const entries = rec && Array.isArray(rec.entries) ? rec.entries : [];
      entries.forEach((raw) => {
        const clean = normalizeTop3Text(raw);
        const key = normalizeTop3Key(clean);
        if (!clean || !key) return;
        if (mapByKey.has(key)) {
          const item = mapByKey.get(key);
          if (!item.ownerIds.includes(pid)) {
            item.ownerIds.push(pid);
          }
        } else {
          mapByKey.set(key, {
            id: `gr_${mapByKey.size + 1}`,
            text: clean,
            normalized: key,
            ownerIds: [pid],
          });
        }
      });
    });

    return shuffleList(Array.from(mapByKey.values()));
  }

  /**
   * Filtert fremde Antwortkarten für einen Spieler heraus (kein Selbst-Vote).
   * @param {Array<{ id: string; text: string; ownerIds?: string[] }>} pool
   * @param {string[] | Set<string> | null} ownItemIds
   * @param {string | null} [playerId]
   */
  function getTop3GroupForeignPool(pool, ownItemIds, playerId) {
    const list = Array.isArray(pool) ? pool : [];
    const ownSet =
      ownItemIds instanceof Set
        ? ownItemIds
        : new Set(Array.isArray(ownItemIds) ? ownItemIds : []);
    return list.filter((item) => {
      if (!item || !item.id) return false;
      if (ownSet.has(item.id)) return false;
      if (playerId && Array.isArray(item.ownerIds) && item.ownerIds.includes(playerId)) {
        return false;
      }
      return true;
    });
  }

  /**
   * Validiert eine Gruppen-Ranking-Abgabe (Platz 1 / 2 / 3 aus fremden Antworten).
   * @param {any} payload
   * @param {{ round?: any; playerId?: string; ownItemIds?: string[]; secretPool?: any[]; allowPartial?: boolean }} [context]
   */
  function validateTop3GroupVoteSubmission(payload, context) {
    if (!payload || typeof payload !== 'object') return null;
    const round = context && context.round;
    const playerId = context && context.playerId ? String(context.playerId) : null;
    const allowPartial = Boolean(context && context.allowPartial);
    const pool =
      context && Array.isArray(context.secretPool) && context.secretPool.length > 0
        ? context.secretPool
        : round && round.top3 && Array.isArray(round.top3.groupPool)
          ? round.top3.groupPool
          : [];
    const ownIds = new Set(
      context && Array.isArray(context.ownItemIds) ? context.ownItemIds : []
    );
    if (playerId && Array.isArray(pool)) {
      pool.forEach((item) => {
        if (item && Array.isArray(item.ownerIds) && item.ownerIds.includes(playerId)) {
          ownIds.add(item.id);
        }
      });
    }

    const validForeignIds = new Set(
      pool
        .filter((item) => item && item.id && !ownIds.has(item.id))
        .map((item) => item.id)
    );
    const requiredPicks = Math.min(3, validForeignIds.size);
    const rawRanked = Array.isArray(payload.rankedIds) ? payload.rankedIds : [];
    const seen = new Set();
    const normalizedSlots = [0, 1, 2].map((idx) => {
      const raw = rawRanked[idx];
      const str = typeof raw === 'string' ? raw.trim() : '';
      if (!str || !validForeignIds.has(str) || seen.has(str)) {
        return null;
      }
      seen.add(str);
      return str;
    });

    const filledCount = normalizedSlots.filter(Boolean).length;
    if (requiredPicks === 0) {
      return { rankedIds: [null, null, null] };
    }
    if (!allowPartial) {
      if (filledCount < requiredPicks) return null;
      // Sicherstellen, dass die ersten `requiredPicks` Slots ohne Lücken belegt sind
      for (let i = 0; i < requiredPicks; i += 1) {
        if (!normalizedSlots[i]) return null;
      }
      return { rankedIds: normalizedSlots };
    }
    if (filledCount === 0) return null;
    return { rankedIds: normalizedSlots };
  }

  /**
   * Wertet „Nischen-Top-3 · Gruppen-Ranking“ aus:
   * - Platz 1: +3, Platz 2: +2, Platz 3: +1 interne Bewertungspunkte an den Autor.
   * - Bei Mehrfacheinreichung derselben Antwort werden die Bewertungspunkte fair aufgeteilt.
   * - Treppchen nach Olympia-Gleichstandsregel: 🥇 +3, 🥈 +2, 🥉 +1 (Platz 3 ab 4 Spielern; Rest 0).
   */
  function evaluateTop3GroupRankingRound(params) {
    const participants = Array.isArray(params && params.participants)
      ? params.participants
      : [];
    const phase1ByPlayerId =
      params && params.phase1ByPlayerId && typeof params.phase1ByPlayerId === 'object'
        ? params.phase1ByPlayerId
        : {};
    const secretPool = Array.isArray(params && params.secretPool) ? params.secretPool : [];
    const voteSubs =
      params &&
      params.voteSubmissionsByPlayerId &&
      typeof params.voteSubmissionsByPlayerId === 'object'
        ? params.voteSubmissionsByPlayerId
        : {};

    const cfg = getTop3Config();
    const weights =
      Array.isArray(cfg.groupRankingVoteWeights) && cfg.groupRankingVoteWeights.length === 3
        ? cfg.groupRankingVoteWeights
        : [3, 2, 1];
    const podiumPts =
      Array.isArray(cfg.groupRankingPodiumPoints) && cfg.groupRankingPodiumPoints.length === 3
        ? cfg.groupRankingPodiumPoints
        : [3, 2, 1];
    const minPlayersFor3rd =
      typeof cfg.groupRankingMinPlayersForThirdPlace === 'number'
        ? cfg.groupRankingMinPlayersForThirdPlace
        : 4;
    const podiumMaxRank = participants.length >= minPlayersFor3rd ? 3 : 2;
    const EPS = 1e-6;

    const itemById = {};
    const itemStatsById = {};
    secretPool.forEach((item) => {
      if (!item || !item.id) return;
      itemById[item.id] = item;
      itemStatsById[item.id] = {
        id: item.id,
        text: item.text,
        ownerIds: Array.isArray(item.ownerIds) ? item.ownerIds.slice() : [],
        totalRatingPoints: 0,
        rank1Count: 0,
        rank2Count: 0,
        rank3Count: 0,
        votes: [],
      };
    });

    const receivedRatingByPlayerId = {};
    participants.forEach((p) => {
      receivedRatingByPlayerId[p.id] = 0;
    });

    const votedIds = [];
    const timedOutPlayerIds = [];
    const selectionsByPlayerId = {};
    const autoSubmittedByPlayerId = {};

    participants.forEach((p) => {
      const foreignCount = getTop3GroupForeignPool(secretPool, null, p.id).length;
      const rawEntry = voteSubs[p.id];
      const rawPayload =
        rawEntry && typeof rawEntry === 'object' && 'payload' in rawEntry
          ? rawEntry.payload
          : rawEntry;
      const autoSubmitted = Boolean(rawEntry && rawEntry.autoSubmitted);
      const valid = validateTop3GroupVoteSubmission(rawPayload, {
        playerId: p.id,
        secretPool,
        allowPartial: true,
      });

      const rankedIds = valid ? valid.rankedIds : [null, null, null];
      const hasAnyVote = rankedIds.some(Boolean);
      selectionsByPlayerId[p.id] = rankedIds;
      autoSubmittedByPlayerId[p.id] = autoSubmitted;

      if (hasAnyVote) {
        votedIds.push(p.id);
        rankedIds.forEach((cid, slotIdx) => {
          if (!cid || !itemStatsById[cid]) return;
          const weight = weights[slotIdx] || 0;
          if (weight <= 0) return;
          const stat = itemStatsById[cid];
          stat.totalRatingPoints += weight;
          if (slotIdx === 0) stat.rank1Count += 1;
          else if (slotIdx === 1) stat.rank2Count += 1;
          else if (slotIdx === 2) stat.rank3Count += 1;
          stat.votes.push({
            voterId: p.id,
            rank: slotIdx + 1,
            points: weight,
          });

          const owners = stat.ownerIds.length > 0 ? stat.ownerIds : [];
          if (owners.length > 0) {
            const share = weight / owners.length;
            owners.forEach((oid) => {
              if (oid in receivedRatingByPlayerId) {
                receivedRatingByPlayerId[oid] += share;
              }
            });
          }
        });
      } else if (foreignCount > 0) {
        timedOutPlayerIds.push(p.id);
      }
    });

    // Runde interne Bewertungspunkte sauber auf 2 Nachkommastellen
    Object.keys(receivedRatingByPlayerId).forEach((pid) => {
      receivedRatingByPlayerId[pid] = Math.round(receivedRatingByPlayerId[pid] * 100) / 100;
    });

    // Olympia-Gleichstandsregel nach erhaltenen Bewertungspunkten (> 0 erforderlich fürs Treppchen)
    const positivePlayers = participants
      .map((p) => ({
        playerId: p.id,
        ratingPoints: receivedRatingByPlayerId[p.id] || 0,
      }))
      .filter((entry) => entry.ratingPoints > EPS)
      .sort((a, b) => b.ratingPoints - a.ratingPoints);

    const rankByPlayerId = {};
    const podiumPointsByPlayerId = {};
    for (let i = 0; i < positivePlayers.length; i += 1) {
      let rank = i + 1;
      if (
        i > 0 &&
        Math.abs(positivePlayers[i].ratingPoints - positivePlayers[i - 1].ratingPoints) <= EPS
      ) {
        rank = rankByPlayerId[positivePlayers[i - 1].playerId];
      }
      const pid = positivePlayers[i].playerId;
      rankByPlayerId[pid] = rank;
      let pts = 0;
      if (rank === 1) pts = podiumPts[0];
      else if (rank === 2) pts = podiumPts[1];
      else if (rank === 3 && podiumMaxRank >= 3) pts = podiumPts[2];
      podiumPointsByPlayerId[pid] = pts;
    }

    const scoreDeltas = {};
    const resultsByPlayerId = {};
    const rankedPlayers = participants
      .map((p) => {
        const ratingPoints = receivedRatingByPlayerId[p.id] || 0;
        const rank = typeof rankByPlayerId[p.id] === 'number' ? rankByPlayerId[p.id] : null;
        const pointsDelta =
          typeof podiumPointsByPlayerId[p.id] === 'number' ? podiumPointsByPlayerId[p.id] : 0;
        const timedOut = timedOutPlayerIds.includes(p.id);
        const ownEntries =
          phase1ByPlayerId[p.id] && Array.isArray(phase1ByPlayerId[p.id].entries)
            ? phase1ByPlayerId[p.id].entries.filter((e) => normalizeTop3Text(e).length > 0)
            : [];
        const formattedPts = Number.isInteger(ratingPoints)
          ? String(ratingPoints)
          : ratingPoints.toFixed(2).replace(/\.?0+$/, '').replace('.', ',');
        const reasonLabel =
          rank === 1
            ? `🥇 Platz 1 · ${formattedPts} Bewertungspkt. (+${pointsDelta} Pkt.)`
            : rank === 2
              ? `🥈 Platz 2 · ${formattedPts} Bewertungspkt. (+${pointsDelta} Pkt.)`
              : rank === 3 && pointsDelta > 0
                ? `🥉 Platz 3 · ${formattedPts} Bewertungspkt. (+${pointsDelta} Pkt.)`
                : `${formattedPts} Bewertungspkt. (0 Pkt.)`;

        scoreDeltas[p.id] = pointsDelta;
        const rec = {
          playerId: p.id,
          ratingPoints,
          formattedRatingPoints: formattedPts,
          rank,
          pointsDelta,
          selectedIds: selectionsByPlayerId[p.id] || [null, null, null],
          autoSubmitted: Boolean(autoSubmittedByPlayerId[p.id]),
          timedOut,
          ownEntries,
          reasonLabel,
        };
        resultsByPlayerId[p.id] = rec;
        return rec;
      })
      .sort((a, b) => {
        if (b.ratingPoints !== a.ratingPoints) return b.ratingPoints - a.ratingPoints;
        return (a.rank || 999) - (b.rank || 999);
      });

    const rankedItems = Object.keys(itemStatsById)
      .map((id) => itemStatsById[id])
      .sort(
        (a, b) =>
          b.totalRatingPoints - a.totalRatingPoints ||
          b.rank1Count - a.rank1Count ||
          a.text.localeCompare(b.text, 'de')
      );

    return {
      formatId: 'nischen_top_3',
      variant: 'group_ranking',
      noAnswersFallback: secretPool.length === 0,
      soloFallback: participants.length < 2,
      participantCount: participants.length,
      votedCount: votedIds.length,
      timeoutCount: timedOutPlayerIds.length,
      podiumMaxRank,
      rankedItems,
      rankedPlayers,
      timedOutPlayerIds,
      resultsByPlayerId,
      scoreDeltas,
    };
  }

  /* =========================================================================
   * FINALS: (1) All-In Wette, (2) Risiko-Leiter, (3) Das Große Duell
   * ========================================================================= */

  function getFinaleConfig() {
    return (
      (App.PlayData && App.PlayData.FINALE_CONFIG) || {
        allIn: {
          wagerTimerSeconds: 20,
          comebackMaxWager: 2,
          minPlayersForEasyLastSlot: 5,
        },
        riskLadder: {
          totalStages: 3,
          stageTimerSeconds: 30,
          decisionTimerSeconds: 10,
          showdownPleaSeconds: 30,
          showdownJurySeconds: 15,
          potSteps: [2, 4, 6],
          fastFormats: ['entweder_oder', 'overrated_underrated', 'bida', 'grenze_ziehen'],
          grenzeCloseAgreementRatio: 0.15,
        },
        grandDuel: {
          prepSeconds: 15,
          pleaSeconds: 45,
          juryVoteSeconds: 20,
          winnerPoints: 4,
          tiePoints: 2,
        },
      }
    );
  }

  /**
   * Liefert die exakte Bestanden-Schwelle für das „All-In Wette“-Finale je Modus.
   * @param {string} formatId
   * @param {{ playerCount?: number; top3Variant?: string; isDgTarget?: boolean }} [context]
   */
  function getAllInThreshold(formatId, context) {
    const playerCount = Math.max(1, Math.floor(Number(context && context.playerCount) || 1));
    const top3Variant = (context && context.top3Variant) || 'pool';
    const isDgTarget = Boolean(context && context.isDgTarget);

    if (formatId === 'entweder_oder') {
      return {
        minPoints: 1,
        label: '≥ 1 Punkt',
        detail:
          playerCount >= 5
            ? 'Erziele mindestens +1 Punkt (inkl. ±1-Toleranz) in dieser Runde.'
            : 'Erziele einen Treffer (+3 Pkt.) in dieser Runde.',
      };
    }
    if (formatId === 'overrated_underrated') {
      return {
        minPoints: 1,
        label: '≥ 1 Punkt',
        detail:
          'Einzelmodus-Finale: Allein die Hauptabstimmung zählt (ohne Rebellen-Jury) – liege im Mehrheitslager (≥ 1 Pkt.).',
      };
    }
    if (formatId === 'grenze_ziehen') {
      return {
        minPoints: 1,
        label: '≥ 1 Punkt',
        detail:
          playerCount >= 5
            ? 'Lande auf dem Treppchen (Platz 1–3) bei der Schätzung des Gruppendurchschnitts (≥ 1 Pkt.).'
            : 'Lande auf Platz 1 oder 2 bei der Schätzung des Gruppendurchschnitts (≥ 1 Pkt.).',
      };
    }
    if (formatId === 'match_me') {
      return {
        minPoints: 1,
        label: '≥ 1 Punkt',
        detail: 'Sammle mindestens +1 Punkt durch Matches oder Zuschauer-Wetten.',
      };
    }
    if (formatId === 'beste_antwort') {
      return {
        minPoints: 1,
        label: '≥ 1 Punkt',
        detail: 'Schaffe es aufs Treppchen und erziele mindestens +1 Punkt.',
      };
    }
    if (formatId === 'nischen_top_3') {
      if (top3Variant === 'group_ranking' || top3Variant === 'quick_vote') {
        return {
          minPoints: 1,
          label: '≥ 1 Punkt',
          detail: 'Gruppen-Ranking: Erreiche das Treppchen und hole mindestens +1 Punkt.',
        };
      }
      return {
        minPoints: 2,
        label: '≥ 2 Punkte',
        detail: 'Spotlight-Raten: Hole mindestens +2 Punkte beim Raten oder der Mini-Aufgabe.',
      };
    }
    if (formatId === 'bida') {
      return {
        minPoints: 2,
        label: '≥ 2 Punkte',
        detail: 'Sammle mindestens +2 Punkte (Urteil & Täter-Tipp).',
      };
    }
    if (formatId === 'advocatus_diaboli') {
      return {
        minPoints: 3,
        label: '≥ 3 Punkte',
        detail: 'Erziele mindestens +3 Punkte (Plädoyer 0/1/3/5 + Detektiv-Bonus).',
      };
    }
    if (formatId === 'doppelgaenger') {
      const targetThreshold = playerCount <= 4 ? 1 : 2;
      const effectiveMin = isDgTarget ? targetThreshold : 2;
      return {
        minPoints: effectiveMin,
        targetMinPoints: targetThreshold,
        label:
          playerCount <= 4
            ? '≥ 2 Punkte (Zielperson: ≥ 1 Pkt.)'
            : '≥ 2 Punkte',
        detail:
          playerCount <= 4
            ? 'Hole mindestens +2 Punkte (für die Zielperson reicht bei 3–4 Spielern bereits ≥ 1 Punkt).'
            : 'Hole mindestens +2 Punkte durch Enttarnen oder Täuschen.',
      };
    }
    if (formatId === 'skalen_ranking') {
      return {
        minPoints: 2,
        label: '≥ 2 Punkte',
        detail: 'Sortiere stark genug für mindestens +2 Punkte (≥ 70 % richtig oder 100 %).',
      };
    }
    return {
      minPoints: 1,
      label: '≥ 1 Punkt',
      detail: 'Erziele mindestens +1 Punkt in der Finalrunde.',
    };
  }

  function getAllInMaxWager(currentScore) {
    const cfg = getFinaleConfig().allIn;
    const score = Math.floor(Number(currentScore) || 0);
    if (score > 0) return score;
    return cfg.comebackMaxWager || 2;
  }

  function validateAllInWagerSubmission(payload, context) {
    if (!payload || typeof payload !== 'object') return null;
    const raw = Number(payload.wager);
    if (!Number.isFinite(raw)) return null;
    const round = context && context.round;
    const playerId = context && context.playerId;
    let maxWager = 1000;
    if (round && round.allIn && round.allIn.maxWagerByPlayerId && playerId) {
      const m = Number(round.allIn.maxWagerByPlayerId[playerId]);
      if (Number.isFinite(m) && m >= 0) {
        maxWager = m;
      }
    }
    const clamped = Math.max(0, Math.min(maxWager, Math.round(raw)));
    return { wager: clamped };
  }

  /**
   * Wertet alle All-In-Wetten nach der regulären Finalrunde aus.
   */
  function evaluateAllInWagers(params) {
    const participants = Array.isArray(params && params.participants)
      ? params.participants
      : [];
    const formatId = (params && params.formatId) || '';
    const top3Variant = (params && params.top3Variant) || 'pool';
    const dgTargetPlayerId = (params && params.dgTargetPlayerId) || null;
    const scoresByPlayerId = (params && params.scoresByPlayerId) || {};
    const wagersByPlayerId = (params && params.wagersByPlayerId) || {};
    const roundPointsByPlayerId = (params && params.roundPointsByPlayerId) || {};

    const baseThreshold = getAllInThreshold(formatId, {
      playerCount: participants.length,
      top3Variant,
    });

    const resultsByPlayerId = {};
    const wagerDeltas = {};
    const totalDeltas = {};
    let anyWagered = false;

    participants.forEach((p) => {
      const pid = p.id;
      const preScore = Math.floor(Number(scoresByPlayerId[pid]) || 0);
      const isComeback = preScore <= 0;
      const maxWager = getAllInMaxWager(preScore);
      const rawWager = Math.floor(Number(wagersByPlayerId[pid]) || 0);
      const wager = Math.max(0, Math.min(maxWager, rawWager));
      const roundPoints = Number(roundPointsByPlayerId[pid]) || 0;
      const isDgTarget = formatId === 'doppelgaenger' && pid === dgTargetPlayerId;
      const playerThreshold = getAllInThreshold(formatId, {
        playerCount: participants.length,
        top3Variant,
        isDgTarget,
      });
      const requiredPoints = playerThreshold.minPoints;
      const passed = roundPoints >= requiredPoints;

      let wagerDelta = 0;
      let outcome = 'no_bet';
      if (wager > 0) {
        anyWagered = true;
        if (passed) {
          wagerDelta = wager;
          outcome = 'won';
        } else {
          wagerDelta = -wager;
          outcome = 'lost';
        }
      }

      wagerDeltas[pid] = wagerDelta;
      totalDeltas[pid] = roundPoints + wagerDelta;
      resultsByPlayerId[pid] = {
        playerId: pid,
        preScore,
        isComeback,
        maxWager,
        wager,
        isAllIn: wager > 0 && wager === maxWager && !isComeback,
        roundPoints,
        requiredPoints,
        passed,
        outcome,
        wagerDelta,
        totalDelta: roundPoints + wagerDelta,
      };
    });

    return {
      formatId,
      threshold: baseThreshold,
      anyWagered,
      resultsByPlayerId,
      wagerDeltas,
      totalDeltas,
    };
  }

  /* ----- Finale 2: Risiko-Leiter ----- */

  function validateRiskLadderStageSubmission(payload, context) {
    if (!payload || typeof payload !== 'object') return null;
    const round = context && context.round;
    const rl = round && round.rl;
    const stageFormatId = (rl && rl.currentFormatId) || (context && context.stageFormatId);
    if (stageFormatId === 'entweder_oder') {
      if (payload.choice !== 'a' && payload.choice !== 'b') return null;
      return { choice: payload.choice };
    }
    if (stageFormatId === 'overrated_underrated') {
      if (
        payload.camp !== 'underrated' &&
        payload.camp !== 'properly' &&
        payload.camp !== 'overrated'
      ) {
        return null;
      }
      return { camp: payload.camp };
    }
    if (stageFormatId === 'bida') {
      if (payload.verdict !== 'bda' && payload.verdict !== 'nda') return null;
      return { verdict: payload.verdict };
    }
    if (stageFormatId === 'grenze_ziehen') {
      const scale = normalizeGrenzeScale((rl && rl.currentScale) || (rl && rl.currentCard));
      const parsed = parseGrenzeNumberInput(payload.limit);
      if (parsed === null) return null;
      const clamped = Math.max(scale.min, Math.min(scale.max, parsed));
      return { limit: roundFloatClean(clamped) };
    }
    return null;
  }

  function validateRiskLadderDecisionSubmission(payload) {
    if (!payload || typeof payload !== 'object') return null;
    if (payload.decision !== 'cash_out' && payload.decision !== 'push') return null;
    return { decision: payload.decision };
  }

  function validateRiskLadderJurySubmission(payload, context) {
    if (!payload || typeof payload !== 'object') return null;
    const round = context && context.round;
    const candidates =
      (round && round.rl && round.rl.showdown && round.rl.showdown.playerIds) ||
      (context && context.showdownPlayerIds) ||
      [];
    const targetId = typeof payload.targetId === 'string' ? payload.targetId.trim() : '';
    if (!targetId || !candidates.includes(targetId)) return null;
    return { targetId };
  }

  /**
   * Wertet eine Stufe der Risiko-Leiter aus (inkl. automatischer 2er-Showdown-Erkennung bei Uneinigkeit).
   */
  function evaluateRiskLadderStage(params) {
    const stageIndex = Number(params && params.stageIndex) || 0;
    const stageFormatId = (params && params.stageFormatId) || 'entweder_oder';
    const card = (params && params.card) || null;
    const activePlayerIds = Array.isArray(params && params.activePlayerIds)
      ? params.activePlayerIds.slice()
      : [];
    const subMap =
      params && params.submissionsByPlayerId && typeof params.submissionsByPlayerId === 'object'
        ? params.submissionsByPlayerId
        : {};
    const cfg = getFinaleConfig().riskLadder;
    const potValue =
      (Array.isArray(cfg.potSteps) && cfg.potSteps[stageIndex]) || (stageIndex + 1) * 2;
    const scale =
      stageFormatId === 'grenze_ziehen' ? normalizeGrenzeScale(card) : null;

    const answersByPlayerId = {};
    const answeredIds = [];
    const timedOutIds = [];

    activePlayerIds.forEach((pid) => {
      const rawEntry = subMap[pid];
      const rawPayload =
        rawEntry && typeof rawEntry === 'object' && 'payload' in rawEntry
          ? rawEntry.payload
          : rawEntry;
      const valid = validateRiskLadderStageSubmission(rawPayload, {
        stageFormatId,
        round: { rl: { currentFormatId: stageFormatId, currentScale: scale, currentCard: card } },
      });
      if (valid) {
        answersByPlayerId[pid] = valid;
        answeredIds.push(pid);
      } else {
        answersByPlayerId[pid] = null;
        timedOutIds.push(pid);
      }
    });

    // Spezialfall: Keine Antworten -> alle raus
    if (answeredIds.length === 0) {
      return {
        stageIndex,
        stageFormatId,
        potValue,
        needsShowdown: false,
        showdownPlayerIds: [],
        answersByPlayerId,
        survivorIds: [],
        eliminatedIds: activePlayerIds.slice(),
        timedOutIds,
        summaryText: 'Niemand hat rechtzeitig geantwortet – alle scheiden aus!',
        winningLabel: null,
        averageLimit: null,
      };
    }

    // Spezialfall: genau 2 aktive Weiterzocker & beide haben geantwortet -> auf Einigkeit prüfen
    if (activePlayerIds.length === 2 && answeredIds.length === 2) {
      const [p1, p2] = answeredIds;
      const a1 = answersByPlayerId[p1];
      const a2 = answersByPlayerId[p2];
      let agreed = false;
      if (stageFormatId === 'entweder_oder') {
        agreed = a1.choice === a2.choice;
      } else if (stageFormatId === 'overrated_underrated') {
        agreed = a1.camp === a2.camp;
      } else if (stageFormatId === 'bida') {
        agreed = a1.verdict === a2.verdict;
      } else if (stageFormatId === 'grenze_ziehen' && scale) {
        const span = Math.max(1e-6, scale.max - scale.min);
        const ratio =
          typeof cfg.grenzeCloseAgreementRatio === 'number'
            ? cfg.grenzeCloseAgreementRatio
            : 0.15;
        agreed = Math.abs(a1.limit - a2.limit) <= span * ratio + 1e-6;
      }

      if (agreed) {
        return {
          stageIndex,
          stageFormatId,
          potValue,
          needsShowdown: false,
          showdownPlayerIds: [],
          answersByPlayerId,
          survivorIds: [p1, p2],
          eliminatedIds: [],
          timedOutIds,
          summaryText: `Einigkeit im 2er-Duell! Beide kommen weiter auf +${potValue} Pkt. im Pot!`,
          winningLabel: 'Einigkeit',
          averageLimit:
            stageFormatId === 'grenze_ziehen'
              ? roundFloatClean((a1.limit + a2.limit) / 2)
              : null,
        };
      }

      return {
        stageIndex,
        stageFormatId,
        potValue,
        needsShowdown: true,
        showdownPlayerIds: [p1, p2],
        answersByPlayerId,
        survivorIds: [],
        eliminatedIds: [],
        timedOutIds,
        summaryText:
          '2er-Showdown bei Uneinigkeit! Beide halten je ein 30-Sekunden-Plädoyer – danach entscheidet die Jury!',
        winningLabel: null,
        averageLimit:
          stageFormatId === 'grenze_ziehen'
            ? roundFloatClean((a1.limit + a2.limit) / 2)
            : null,
      };
    }

    // Spezialfall: nur 1 Person hat geantwortet (z. B. der andere hatte Timeout)
    if (answeredIds.length === 1) {
      return {
        stageIndex,
        stageFormatId,
        potValue,
        needsShowdown: false,
        showdownPlayerIds: [],
        answersByPlayerId,
        survivorIds: answeredIds.slice(),
        eliminatedIds: timedOutIds.slice(),
        timedOutIds,
        summaryText: `Nur 1 Spieler hat geantwortet und zieht weiter (+${potValue} Pkt. im Pot)!`,
        winningLabel: null,
        averageLimit:
          stageFormatId === 'grenze_ziehen' ? answersByPlayerId[answeredIds[0]].limit : null,
      };
    }

    // Reguläre Gruppen-Auswertung (≥ 3 Antworten)
    let survivorIds = [];
    let winningLabel = '';
    let averageLimit = null;

    if (stageFormatId === 'entweder_oder') {
      const aIds = answeredIds.filter((pid) => answersByPlayerId[pid].choice === 'a');
      const bIds = answeredIds.filter((pid) => answersByPlayerId[pid].choice === 'b');
      if (aIds.length > bIds.length) {
        survivorIds = aIds;
        winningLabel = (card && card.option_a) || 'Option A';
      } else if (bIds.length > aIds.length) {
        survivorIds = bIds;
        winningLabel = (card && card.option_b) || 'Option B';
      } else {
        survivorIds = answeredIds.slice();
        winningLabel = '50/50-Unentschieden (alle weiter)';
      }
    } else if (stageFormatId === 'overrated_underrated') {
      const buckets = { underrated: [], properly: [], overrated: [] };
      answeredIds.forEach((pid) => {
        const c = answersByPlayerId[pid].camp;
        if (buckets[c]) buckets[c].push(pid);
      });
      const maxCount = Math.max(
        buckets.underrated.length,
        buckets.properly.length,
        buckets.overrated.length
      );
      const topCamps = OVERRATED_CAMP_ORDER.filter((c) => buckets[c].length === maxCount);
      topCamps.forEach((c) => {
        survivorIds = survivorIds.concat(buckets[c]);
      });
      winningLabel = topCamps.map((c) => getOverratedCampMeta(c).label).join(' & ');
    } else if (stageFormatId === 'bida') {
      const bdaIds = answeredIds.filter((pid) => answersByPlayerId[pid].verdict === 'bda');
      const ndaIds = answeredIds.filter((pid) => answersByPlayerId[pid].verdict === 'nda');
      if (bdaIds.length > ndaIds.length) {
        survivorIds = bdaIds;
        winningLabel = 'Verwerflich';
      } else if (ndaIds.length > bdaIds.length) {
        survivorIds = ndaIds;
        winningLabel = 'Moralisch';
      } else {
        survivorIds = answeredIds.slice();
        winningLabel = '50/50-Unentschieden (alle weiter)';
      }
    } else if (stageFormatId === 'grenze_ziehen' && scale) {
      const sum = answeredIds.reduce((acc, pid) => acc + answersByPlayerId[pid].limit, 0);
      averageLimit = roundFloatClean(sum / answeredIds.length);
      const distList = answeredIds
        .map((pid) => ({
          pid,
          dist: Math.abs(answersByPlayerId[pid].limit - averageLimit),
        }))
        .sort((a, b) => a.dist - b.dist);
      const maxDist = distList[distList.length - 1].dist;
      const minDist = distList[0].dist;
      if (Math.abs(maxDist - minDist) <= 1e-6) {
        survivorIds = answeredIds.slice();
      } else {
        const keepCount = Math.max(1, Math.ceil(answeredIds.length * 0.65));
        const cutoffDist = distList[Math.min(keepCount - 1, distList.length - 1)].dist;
        survivorIds = distList
          .filter((item) => item.dist <= cutoffDist + 1e-6)
          .map((item) => item.pid);
      }
      winningLabel = `Ø ${formatGrenzeValue(averageLimit, scale)}`;
    }

    const survivorSet = new Set(survivorIds);
    const eliminatedIds = activePlayerIds.filter((pid) => !survivorSet.has(pid));
    const summaryText =
      eliminatedIds.length === 0
        ? `Alle ${survivorIds.length} Weiterzocker meistern Stufe ${stageIndex + 1} (+${potValue} Pkt. im Pot)!`
        : `${survivorIds.length} von ${activePlayerIds.length} meistern Stufe ${stageIndex + 1} (${winningLabel}) · ${eliminatedIds.length} ausgeschieden!`;

    return {
      stageIndex,
      stageFormatId,
      potValue,
      needsShowdown: false,
      showdownPlayerIds: [],
      answersByPlayerId,
      survivorIds,
      eliminatedIds,
      timedOutIds,
      summaryText,
      winningLabel,
      averageLimit,
    };
  }

  function evaluateRiskLadderShowdownJury(params) {
    const showdownPlayerIds = Array.isArray(params && params.showdownPlayerIds)
      ? params.showdownPlayerIds.slice(0, 2)
      : [];
    const juryVoterIds = Array.isArray(params && params.juryVoterIds)
      ? params.juryVoterIds.slice()
      : [];
    const subMap =
      params && params.submissionsByPlayerId && typeof params.submissionsByPlayerId === 'object'
        ? params.submissionsByPlayerId
        : {};
    const [p1, p2] = showdownPlayerIds;
    const votersByCandidate = { [p1]: [], [p2]: [] };
    const timedOutJuryIds = [];

    juryVoterIds.forEach((vid) => {
      const rawEntry = subMap[vid];
      const rawPayload =
        rawEntry && typeof rawEntry === 'object' && 'payload' in rawEntry
          ? rawEntry.payload
          : rawEntry;
      const valid = validateRiskLadderJurySubmission(rawPayload, { showdownPlayerIds });
      if (valid && valid.targetId && votersByCandidate[valid.targetId]) {
        votersByCandidate[valid.targetId].push(vid);
      } else {
        timedOutJuryIds.push(vid);
      }
    });

    const votes1 = (votersByCandidate[p1] || []).length;
    const votes2 = (votersByCandidate[p2] || []).length;
    const totalVotes = votes1 + votes2;

    if (votes1 > votes2) {
      return {
        votesByCandidate: { [p1]: votes1, [p2]: votes2 },
        votersByCandidate,
        totalVotes,
        isTie: false,
        winnerId: p1,
        survivorIds: [p1],
        eliminatedIds: [p2],
        timedOutJuryIds,
      };
    }
    if (votes2 > votes1) {
      return {
        votesByCandidate: { [p1]: votes1, [p2]: votes2 },
        votersByCandidate,
        totalVotes,
        isTie: false,
        winnerId: p2,
        survivorIds: [p2],
        eliminatedIds: [p1],
        timedOutJuryIds,
      };
    }
    return {
      votesByCandidate: { [p1]: votes1, [p2]: votes2 },
      votersByCandidate,
      totalVotes,
      isTie: true,
      winnerId: null,
      survivorIds: showdownPlayerIds.slice(),
      eliminatedIds: [],
      timedOutJuryIds,
    };
  }

  /* ----- Finale 3: Das Große Duell ----- */

  function selectGrandDuelMatchup(players, theses, randomFn) {
    const rand = typeof randomFn === 'function' ? randomFn : Math.random;
    const list = Array.isArray(players) ? players.slice() : [];
    const deck =
      Array.isArray(theses) && theses.length > 0
        ? theses
        : (App.PlayData && App.PlayData.DUELL_THESES) || [];

    const pickRandom = (arr) => {
      if (!arr.length) return null;
      return arr[Math.floor(rand() * arr.length)];
    };

    if (list.length < 2) {
      return {
        canRun: false,
        duellantAId: list[0] ? list[0].id : null,
        duellantBId: null,
        juryPlayerIds: [],
        lotUsed: false,
        lotReason: null,
        tiedCandidateIds: [],
        thesis: pickRandom(deck),
      };
    }

    const sorted = list
      .map((p) => ({
        id: p.id,
        score: Number(p.score) || 0,
      }))
      .sort((a, b) => b.score - a.score);

    const topScore = sorted[0].score;
    const topTied = sorted.filter((p) => p.score === topScore);

    let finalist1 = null;
    let finalist2 = null;
    let lotUsed = false;
    let lotReason = null;
    let tiedCandidateIds = [];

    if (topTied.length >= 2) {
      const shuffledTop = shuffleList(topTied);
      finalist1 = shuffledTop[0];
      finalist2 = shuffledTop[1];
      if (topTied.length > 2) {
        lotUsed = true;
        lotReason = `Gleichstand auf Platz 1 (${topTied.length} Spieler mit ${topScore} Pkt.) – per Los entschieden!`;
        tiedCandidateIds = topTied.map((p) => p.id);
      }
    } else {
      finalist1 = topTied[0];
      const remaining = sorted.filter((p) => p.id !== finalist1.id);
      const secondScore = remaining[0].score;
      const secondTied = remaining.filter((p) => p.score === secondScore);
      if (secondTied.length > 1) {
        const shuffledSecond = shuffleList(secondTied);
        finalist2 = shuffledSecond[0];
        lotUsed = true;
        lotReason = `Gleichstand auf Platz 2 (${secondTied.length} Spieler mit ${secondScore} Pkt.) – Losentscheid!`;
        tiedCandidateIds = secondTied.map((p) => p.id);
      } else {
        finalist2 = secondTied[0];
      }
    }

    // Seiten A (Pro) & B (Contra) zufällig zuweisen
    const flip = rand() < 0.5;
    const duellantAId = flip ? finalist1.id : finalist2.id;
    const duellantBId = flip ? finalist2.id : finalist1.id;
    const juryPlayerIds = list
      .map((p) => p.id)
      .filter((pid) => pid !== duellantAId && pid !== duellantBId);
    const thesis = pickRandom(deck);

    return {
      canRun: true,
      duellantAId,
      duellantBId,
      juryPlayerIds,
      lotUsed,
      lotReason,
      tiedCandidateIds,
      thesis,
    };
  }

  function validateGrandDuelJurySubmission(payload, context) {
    if (!payload || typeof payload !== 'object') return null;
    const round = context && context.round;
    const gd = round && round.gd;
    const duellantAId = (gd && gd.duellantAId) || (context && context.duellantAId);
    const duellantBId = (gd && gd.duellantBId) || (context && context.duellantBId);
    const winnerId = typeof payload.winnerId === 'string' ? payload.winnerId.trim() : '';
    if (!winnerId || (winnerId !== duellantAId && winnerId !== duellantBId)) {
      return null;
    }
    return { winnerId };
  }

  /**
   * Punkte im Großen Duell (rein, nur die beiden Duellanten):
   * - Sieger: winnerPoints, mindestens aber so viele, dass er danach vor dem
   *   Verlierer liegt: max(winnerPoints, Punkte Verlierer − Punkte Sieger + 1).
   * - Verlierer: 0.
   * - Kein Sieger (Jury-Patt oder keine Stimmen): beide tiePoints, die Reihenfolge bleibt.
   * @param {{ duellantAId: string, duellantBId: string, winnerId?: string|null,
   *   scoresByPlayerId?: Record<string, number> }} params  scoresByPlayerId = Stand vor dem Duell
   * @returns {Record<string, number>} Punkte je Duellant
   */
  function computeGrandDuelPoints(params) {
    const cfg = getFinaleConfig().grandDuel || {};
    const winnerPts = typeof cfg.winnerPoints === 'number' ? cfg.winnerPoints : 4;
    const tiePts = typeof cfg.tiePoints === 'number' ? cfg.tiePoints : 2;
    const ids = [params && params.duellantAId, params && params.duellantBId].filter(Boolean);
    const scores = (params && params.scoresByPlayerId) || {};
    const scoreOf = (pid) => Math.floor(Number(scores[pid]) || 0);
    const winnerId = params && params.winnerId;
    const points = {};
    if (!winnerId || !ids.includes(winnerId)) {
      ids.forEach((pid) => {
        points[pid] = tiePts;
      });
      return points;
    }
    const loserId = ids.find((pid) => pid !== winnerId) || null;
    points[winnerId] = loserId
      ? Math.max(winnerPts, scoreOf(loserId) - scoreOf(winnerId) + 1)
      : winnerPts;
    if (loserId) points[loserId] = 0;
    return points;
  }

  /**
   * Wertet „Das Große Duell“ aus (Punkte siehe computeGrandDuelPoints).
   * Die Jury bekommt keine Punkte. Verlässt ein Duellant das Spiel
   * (forfeitPlayerId), gewinnt der andere unabhängig von den Stimmen.
   * @param {{ duellantAId: string, duellantBId: string, juryPlayerIds?: string[],
   *   submissionsByPlayerId?: Record<string, any>, scoresByPlayerId?: Record<string, number>,
   *   forfeitPlayerId?: string|null }} params
   */
  function evaluateGrandDuel(params) {
    const duellantAId = params && params.duellantAId;
    const duellantBId = params && params.duellantBId;
    const juryPlayerIds = Array.isArray(params && params.juryPlayerIds)
      ? params.juryPlayerIds.slice()
      : [];
    const subMap =
      params && params.submissionsByPlayerId && typeof params.submissionsByPlayerId === 'object'
        ? params.submissionsByPlayerId
        : {};
    const forfeitPlayerId =
      params && (params.forfeitPlayerId === duellantAId || params.forfeitPlayerId === duellantBId)
        ? params.forfeitPlayerId
        : null;

    const votersA = [];
    const votersB = [];
    const timedOutJuryIds = [];
    const voteByJuryId = {};

    juryPlayerIds.forEach((vid) => {
      const rawEntry = subMap[vid];
      const rawPayload =
        rawEntry && typeof rawEntry === 'object' && 'payload' in rawEntry
          ? rawEntry.payload
          : rawEntry;
      const valid = validateGrandDuelJurySubmission(rawPayload, { duellantAId, duellantBId });
      if (valid) {
        voteByJuryId[vid] = valid.winnerId;
        if (valid.winnerId === duellantAId) votersA.push(vid);
        else if (valid.winnerId === duellantBId) votersB.push(vid);
      } else {
        voteByJuryId[vid] = null;
        timedOutJuryIds.push(vid);
      }
    });

    const votesA = votersA.length;
    const votesB = votersB.length;
    const totalVotes = votesA + votesB;
    const winnerId = forfeitPlayerId
      ? forfeitPlayerId === duellantAId
        ? duellantBId
        : duellantAId
      : votesA === votesB
        ? null
        : votesA > votesB
          ? duellantAId
          : duellantBId;
    const isTie = !winnerId;
    const duelPoints = computeGrandDuelPoints({
      duellantAId,
      duellantBId,
      winnerId,
      scoresByPlayerId: params && params.scoresByPlayerId,
    });

    const scoreDeltas = {};
    const resultsByPlayerId = {};

    [
      [duellantAId, 'duellant_a'],
      [duellantBId, 'duellant_b'],
    ].forEach(([pid, role]) => {
      if (!pid) return;
      const delta = duelPoints[pid] || 0;
      scoreDeltas[pid] = delta;
      resultsByPlayerId[pid] = {
        playerId: pid,
        role,
        pointsDelta: delta,
        outcome: isTie ? 'tie' : winnerId === pid ? 'winner' : 'runner_up',
      };
    });

    juryPlayerIds.forEach((vid) => {
      const pick = voteByJuryId[vid];
      scoreDeltas[vid] = 0;
      resultsByPlayerId[vid] = {
        playerId: vid,
        role: 'jury',
        votedForId: pick,
        pointsDelta: 0,
        outcome: pick ? 'voted' : 'timeout',
      };
    });

    return {
      formatId: 'finale_grand_duel',
      duellantAId,
      duellantBId,
      votesA,
      votesB,
      totalVotes,
      pctA: totalVotes > 0 ? Math.round((votesA / totalVotes) * 100) : 50,
      pctB: totalVotes > 0 ? Math.round((votesB / totalVotes) * 100) : 50,
      votersA,
      votersB,
      timedOutJuryIds,
      isTie,
      isForfeit: Boolean(forfeitPlayerId),
      forfeitPlayerId,
      winnerId,
      scoreDeltas,
      resultsByPlayerId,
    };
  }

  /**
   * Generischer Auswertungs-Dispatcher für Multiplayer-Spielmodi.
   * @param {string} formatId
   * @param {Array<{ id: string; name?: string; avatarColor?: string; score?: number }>} participants
   * @param {Record<string, any>} submissionsByPlayerId
   * @param {{ round?: any; card?: any }} [context]
   */
  function evaluateMultiplayerRound(formatId, participants, submissionsByPlayerId, context) {
    if (formatId === 'entweder_oder') {
      return evaluateEntwederOderRound(participants, submissionsByPlayerId);
    }
    if (formatId === 'bida') {
      return evaluateBidaRound(participants, submissionsByPlayerId);
    }
    if (formatId === 'grenze_ziehen') {
      const scale =
        (context && context.round && context.round.grenze) ||
        (context && context.card) ||
        null;
      return evaluateGrenzeZiehenRound(participants, submissionsByPlayerId, scale);
    }
    return null;
  }

  /**
   * Erzeugt eine sortierte Rangliste (mit Gleichstands-Plätzen) für das generische Scoreboard.
   * @param {Array<{ id: string; name: string; avatarColor?: string; isHost?: boolean; score?: number }>} players
   * @param {Record<string, number>} [scoreDeltas]
   */
  function buildRankedScoreboard(players, scoreDeltas) {
    const deltas = scoreDeltas && typeof scoreDeltas === 'object' ? scoreDeltas : {};
    const sorted = (Array.isArray(players) ? players : [])
      .map((player) => ({
        player,
        score: Number(player.score) || 0,
        delta: typeof deltas[player.id] === 'number' ? deltas[player.id] : null,
      }))
      .sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        const da = a.delta !== null ? a.delta : -999;
        const db = b.delta !== null ? b.delta : -999;
        if (db !== da) return db - da;
        return String(a.player.name || '').localeCompare(
          String(b.player.name || ''),
          'de'
        );
      });

    let lastScore = null;
    let lastRank = 1;
    return sorted.map((entry, idx) => {
      const rank = idx === 0 || entry.score !== lastScore ? idx + 1 : lastRank;
      lastScore = entry.score;
      lastRank = rank;
      return {
        ...entry,
        rank,
      };
    });
  }

  /**
   * Berechnet das Aufstiegstempo der Balken-Animation im Reveal in Millisekunden pro Stimme:
   * - Bis 10 Spieler: 500 ms (0,5 Sekunden) pro Stimme auf eine Option
   * - Ab 11 Spielern: stufenweise Beschleunigung je nach Lobbygröße
   *
   * @param {number} participantCount
   * @returns {number}
   */
  function getEntwederOderRevealMsPerVote(participantCount) {
    const n = Math.max(1, Math.floor(Number(participantCount) || 1));
    if (n <= 10) return 500;
    if (n <= 20) return 275;
    if (n <= 35) return 160;
    if (n <= 60) return 90;
    if (n <= 120) return 48;
    return Math.max(8, Math.round(3750 / n));
  }

  /* =========================================================================
   * „Der Doppelgänger“ – Normalisierung, Duplikat-Schutz, Pool & Auswertung
   * ========================================================================= */

  function getDoppelgaengerConfig() {
    return (
      (App.PlayData && App.PlayData.DOPPELGAENGER_CONFIG) || {
        maxEntryLength: 140,
        repairTimerSeconds: 15,
        guessRealPoints: 1,
        foolPerPlayerPoints: 2,
        targetPerRecognizerPoints: 1,
        maxRoundPoints: 6,
      }
    );
  }

  /**
   * Ersetzt den Platzhalter `[Name]` (case-insensitive) durch den Namen der Zielperson.
   * @param {string} templateText
   * @param {string} targetName
   * @returns {string}
   */
  function formatDoppelgaengerPrompt(templateText, targetName) {
    const raw = String(templateText || '');
    const name = String(targetName || '').trim() || 'Zielperson';
    return raw.replace(/\[name\]/gi, name);
  }

  /**
   * Bereinigt eine Antwort für Anzeige & Speicherung (Trim + mehrfache Leerzeichen kollabiert).
   * @param {any} raw
   * @returns {string}
   */
  function normalizeDoppelgaengerText(raw) {
    const maxLen = getDoppelgaengerConfig().maxEntryLength || 140;
    return String(raw || '')
      .trim()
      .replace(/\s+/g, ' ')
      .slice(0, maxLen);
  }

  /**
   * Normalisierter Vergleichs-Schlüssel:
   * Kleinschreibung, getrimmt, mehrfache Leerzeichen & Satzzeichen am Ende ignoriert.
   * @param {any} raw
   * @returns {string}
   */
  function normalizeDoppelgaengerKey(raw) {
    return normalizeDoppelgaengerText(raw)
      .replace(/[.,!?;:…"'`´)\]\}»«›‹„“‚‘\-–—]+$/g, '')
      .trim()
      .toLocaleLowerCase('de-DE');
  }

  /**
   * Prüft, ob eine Fälschung exakt (normalisiert) mit der echten Antwort übereinstimmt.
   * @param {any} fakeText
   * @param {any} targetTextOrKey
   * @returns {boolean}
   */
  function isDoppelgaengerTargetCollision(fakeText, targetTextOrKey) {
    const fakeKey = normalizeDoppelgaengerKey(fakeText);
    const targetKey = normalizeDoppelgaengerKey(targetTextOrKey);
    return Boolean(fakeKey && targetKey && fakeKey === targetKey);
  }

  /**
   * Validiert eine Phase-1- oder Nachbesserungs-Eingabe für „Der Doppelgänger“.
   * @param {any} payload
   * @param {{ allowPartial?: boolean }} [options]
   * @returns {{ text: string } | null}
   */
  function validateDoppelgaengerInputSubmission(payload, options) {
    if (!payload || typeof payload !== 'object') return null;
    const text = normalizeDoppelgaengerText(payload.text);
    const key = normalizeDoppelgaengerKey(text);
    if (!text || !key) return null;
    return { text };
  }

  /**
   * Baut den anonymen, zufällig gemischten Antwort-Pool für „Der Doppelgänger“:
   * - Erkennt Kollisionen mit der echten Antwort der Zielperson (`collidingPlayerIds`)
   * - Bündelt identische Fälschungen mehrerer Imitatoren sauber als eine gemeinsame Option
   * - Mischt die 1 echte Antwort + alle gebündelten Fälschungen zufällig
   *
   * @param {{
   *   targetPlayerId: string;
   *   targetText: string;
   *   fakesByPlayerId: Record<string, { text?: string; autoSubmitted?: boolean }>;
   *   randomFn?: () => number;
   * }} params
   */
  function buildDoppelgaengerVotePool(params) {
    const targetPlayerId = params && params.targetPlayerId ? String(params.targetPlayerId) : '';
    const targetText = normalizeDoppelgaengerText(params && params.targetText);
    const targetKey = normalizeDoppelgaengerKey(targetText);
    const rand =
      params && typeof params.randomFn === 'function' ? params.randomFn : Math.random;

    if (!targetPlayerId || !targetText || !targetKey) {
      return {
        noTargetAnswer: true,
        targetKey: '',
        collidingPlayerIds: [],
        publicOptions: [],
        secretOptions: [],
      };
    }

    const fakesMap =
      params && params.fakesByPlayerId && typeof params.fakesByPlayerId === 'object'
        ? params.fakesByPlayerId
        : {};

    const collidingPlayerIds = [];
    const groupedFakesByKey = {};
    const groupOrder = [];

    Object.keys(fakesMap).forEach((pid) => {
      if (!pid || pid === targetPlayerId) return;
      const rec = fakesMap[pid];
      const rawText = rec && typeof rec === 'object' ? rec.text : rec;
      const cleanText = normalizeDoppelgaengerText(rawText);
      const key = normalizeDoppelgaengerKey(cleanText);
      if (!cleanText || !key) return;

      if (key === targetKey) {
        collidingPlayerIds.push(pid);
        return;
      }

      if (!groupedFakesByKey[key]) {
        groupedFakesByKey[key] = {
          key,
          text: cleanText,
          isReal: false,
          authorIds: [pid],
        };
        groupOrder.push(key);
      } else if (!groupedFakesByKey[key].authorIds.includes(pid)) {
        groupedFakesByKey[key].authorIds.push(pid);
      }
    });

    const rawOptions = [
      {
        text: targetText,
        isReal: true,
        authorIds: [targetPlayerId],
      },
      ...groupOrder.map((k) => ({
        text: groupedFakesByKey[k].text,
        isReal: false,
        authorIds: groupedFakesByKey[k].authorIds.slice(),
      })),
    ];

    // Fisher-Yates-Shuffle mit übergebener Zufallsfunktion
    const shuffled = rawOptions.slice();
    for (let i = shuffled.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rand() * (i + 1)) % (i + 1);
      const tmp = shuffled[i];
      shuffled[i] = shuffled[j];
      shuffled[j] = tmp;
    }

    const secretOptions = shuffled.map((item, idx) => ({
      id: `opt_${idx}`,
      text: item.text,
      isReal: item.isReal,
      authorIds: item.authorIds,
    }));

    const publicOptions = secretOptions.map((opt) => ({
      id: opt.id,
      text: opt.text,
    }));

    return {
      noTargetAnswer: false,
      targetKey,
      collidingPlayerIds,
      publicOptions,
      secretOptions,
    };
  }

  /**
   * Validiert eine anonyme Stimme in Phase 2 (`dg_vote`) für „Der Doppelgänger“:
   * - Die Zielperson darf nicht abstimmen.
   * - Kein Selbst-Vote: Die eigene Fälschung darf nicht gewählt werden.
   *
   * @param {any} payload
   * @param {{ round?: any; playerId?: string; secretOptions?: any[]; ownOptionIds?: string[] }} [context]
   */
  function validateDoppelgaengerVoteSubmission(payload, context) {
    if (!payload || typeof payload !== 'object') return null;
    const round = context && context.round;
    const playerId = context && context.playerId;
    const dg = round && round.dg;
    if (!dg) return null;

    if (playerId && dg.targetPlayerId && playerId === dg.targetPlayerId) {
      return null;
    }

    const optionId = typeof payload.optionId === 'string' ? payload.optionId.trim() : '';
    if (!optionId) return null;

    const options = Array.isArray(dg.options) ? dg.options : [];
    const exists = options.some((o) => o && o.id === optionId);
    if (!exists) return null;

    if (playerId && Array.isArray(context && context.secretOptions)) {
      const secretOpt = context.secretOptions.find((o) => o && o.id === optionId);
      if (secretOpt && Array.isArray(secretOpt.authorIds) && secretOpt.authorIds.includes(playerId)) {
        return null;
      }
    }

    if (Array.isArray(context && context.ownOptionIds) && context.ownOptionIds.includes(optionId)) {
      return null;
    }

    return { optionId };
  }

  /**
   * Wertet eine komplette „Der Doppelgänger“-Runde aus:
   * - Imitatoren: +1 Pkt. für echte Antwort, +2 Pkt. pro getäuschtem Mitspieler (Deckel: max. +6 Pkt.)
   * - Zielperson: +1 Pkt. pro Mitspieler, der die echte Antwort erkennt (Deckel: max. +6 Pkt.)
   * - Timeout: Keine Minuspunkte
   *
   * @param {{
   *   participants: Array<{ id: string; name?: string; avatarColor?: string; score?: number }>;
   *   targetPlayerId: string | null;
   *   targetText: string;
   *   phase1ByPlayerId: Record<string, { text?: string; submitted?: boolean; autoSubmitted?: boolean }>;
   *   secretOptions: Array<{ id: string; text: string; isReal: boolean; authorIds: string[] }>;
   *   voteSubmissionsByPlayerId: Record<string, any>;
   *   noTargetAnswer?: boolean;
   *   noFakesFallback?: boolean;
   * }} params
   * @returns {import('./types').DoppelgaengerRevealData}
   */
  function evaluateDoppelgaengerRound(params) {
    const cfg = getDoppelgaengerConfig();
    const participants = Array.isArray(params && params.participants)
      ? params.participants
      : [];
    const targetPlayerId = (params && params.targetPlayerId) || null;
    const targetText = normalizeDoppelgaengerText(params && params.targetText);
    const phase1Map =
      params && params.phase1ByPlayerId && typeof params.phase1ByPlayerId === 'object'
        ? params.phase1ByPlayerId
        : {};
    const secretOptions = Array.isArray(params && params.secretOptions)
      ? params.secretOptions
      : [];
    const voteMap =
      params && params.voteSubmissionsByPlayerId && typeof params.voteSubmissionsByPlayerId === 'object'
        ? params.voteSubmissionsByPlayerId
        : {};

    const resultsByPlayerId = {};
    const scoreDeltas = {};
    const imitatorIds = participants
      .map((p) => p.id)
      .filter((pid) => pid && pid !== targetPlayerId);
    const soloFallback = Boolean(targetPlayerId && imitatorIds.length === 0);
    const noTargetAnswer = Boolean((params && params.noTargetAnswer) || !targetPlayerId || !targetText);
    const noFakesFallback = Boolean(
      !noTargetAnswer && !soloFallback && ((params && params.noFakesFallback) || secretOptions.length <= 1)
    );

    if (noTargetAnswer || soloFallback || noFakesFallback) {
      participants.forEach((p) => {
        const isTarget = p.id === targetPlayerId;
        const p1 = phase1Map[p.id];
        resultsByPlayerId[p.id] = {
          playerId: p.id,
          role: isTarget ? 'target' : 'imitator',
          submittedInput: Boolean(p1 && p1.text),
          autoSubmittedInput: Boolean(p1 && p1.autoSubmitted),
          submittedText: p1 && p1.text ? p1.text : '',
          votedOptionId: null,
          guessedReal: false,
          fooledCount: 0,
          recognizedCount: 0,
          rawPoints: 0,
          pointsDelta: 0,
          wasCapped: false,
        };
        scoreDeltas[p.id] = 0;
      });
      return {
        formatId: 'doppelgaenger',
        participantCount: participants.length,
        targetPlayerId,
        targetText,
        noTargetAnswer,
        noFakesFallback,
        soloFallback,
        options: secretOptions.map((opt) => ({
          id: opt.id,
          text: opt.text,
          isReal: Boolean(opt.isReal),
          authorIds: Array.isArray(opt.authorIds) ? opt.authorIds.slice() : [],
          voterIds: [],
          voteCount: 0,
          pointsPerAuthor: 0,
        })),
        realGuessCount: 0,
        votedImitatorCount: 0,
        eligibleImitatorCount: imitatorIds.length,
        resultsByPlayerId,
        scoreDeltas,
      };
    }

    const votersByOptionId = {};
    secretOptions.forEach((opt) => {
      votersByOptionId[opt.id] = [];
    });

    const votedOptionByPlayerId = {};
    let votedImitatorCount = 0;

    imitatorIds.forEach((pid) => {
      const rawEntry = voteMap[pid];
      const rawPayload = extractSubmissionPayload(rawEntry);
      const valid = validateDoppelgaengerVoteSubmission(rawPayload, {
        round: {
          dg: {
            targetPlayerId,
            options: secretOptions,
          },
        },
        playerId: pid,
        secretOptions,
      });
      if (valid && valid.optionId in votersByOptionId) {
        votedOptionByPlayerId[pid] = valid.optionId;
        votersByOptionId[valid.optionId].push(pid);
        votedImitatorCount += 1;
      } else {
        votedOptionByPlayerId[pid] = null;
      }
    });

    const realOpt = secretOptions.find((o) => o.isReal) || null;
    const realOptionId = realOpt ? realOpt.id : null;
    const realGuessCount = realOptionId ? (votersByOptionId[realOptionId] || []).length : 0;

    const fooledByAuthorId = {};
    imitatorIds.forEach((pid) => {
      fooledByAuthorId[pid] = 0;
    });

    const optionResults = secretOptions.map((opt) => {
      const voterIds = (votersByOptionId[opt.id] || []).slice();
      const voteCount = voterIds.length;
      if (!opt.isReal && voteCount > 0 && Array.isArray(opt.authorIds)) {
        opt.authorIds.forEach((aid) => {
          fooledByAuthorId[aid] = (fooledByAuthorId[aid] || 0) + voteCount;
        });
      }
      return {
        id: opt.id,
        text: opt.text,
        isReal: Boolean(opt.isReal),
        authorIds: Array.isArray(opt.authorIds) ? opt.authorIds.slice() : [],
        voterIds,
        voteCount,
        pointsPerAuthor: opt.isReal
          ? voteCount * (cfg.targetPerRecognizerPoints || 1)
          : voteCount * (cfg.foolPerPlayerPoints || 2),
      };
    });

    const maxCap = cfg.maxRoundPoints || 6;
    const guessPts = cfg.guessRealPoints || 1;
    const foolPts = cfg.foolPerPlayerPoints || 2;
    const targetPts = cfg.targetPerRecognizerPoints || 1;

    participants.forEach((p) => {
      const pid = p.id;
      const p1 = phase1Map[pid];
      const submittedText = p1 && p1.text ? p1.text : '';

      if (pid === targetPlayerId) {
        const rawPoints = realGuessCount * targetPts;
        const pointsDelta = Math.min(maxCap, rawPoints);
        resultsByPlayerId[pid] = {
          playerId: pid,
          role: 'target',
          submittedInput: Boolean(submittedText),
          autoSubmittedInput: Boolean(p1 && p1.autoSubmitted),
          submittedText,
          votedOptionId: null,
          guessedReal: false,
          fooledCount: 0,
          recognizedCount: realGuessCount,
          rawPoints,
          pointsDelta,
          wasCapped: rawPoints > maxCap,
        };
        scoreDeltas[pid] = pointsDelta;
        return;
      }

      const votedOptionId = votedOptionByPlayerId[pid] || null;
      const guessedReal = Boolean(realOptionId && votedOptionId === realOptionId);
      const fooledCount = fooledByAuthorId[pid] || 0;
      const rawPoints = (guessedReal ? guessPts : 0) + fooledCount * foolPts;
      const pointsDelta = Math.min(maxCap, rawPoints);

      resultsByPlayerId[pid] = {
        playerId: pid,
        role: 'imitator',
        submittedInput: Boolean(submittedText),
        autoSubmittedInput: Boolean(p1 && p1.autoSubmitted),
        submittedText,
        votedOptionId,
        guessedReal,
        fooledCount,
        recognizedCount: 0,
        rawPoints,
        pointsDelta,
        wasCapped: rawPoints > maxCap,
      };
      scoreDeltas[pid] = pointsDelta;
    });

    return {
      formatId: 'doppelgaenger',
      participantCount: participants.length,
      targetPlayerId,
      targetText,
      noTargetAnswer: false,
      noFakesFallback: false,
      soloFallback: false,
      options: optionResults,
      realGuessCount,
      votedImitatorCount,
      eligibleImitatorCount: imitatorIds.length,
      resultsByPlayerId,
      scoreDeltas,
    };
  }

  /* =========================================================================
   * „Match Me If You Can“ – Pool-Normalisierung, Stufen-Auswertung & Gesamt-Reveal
   * ========================================================================= */

  function getMatchMeConfig() {
    return (
      (App.PlayData && App.PlayData.MATCH_ME_CONFIG) || {
        stagePoints: [1, 2, 3],
        spectatorBetPoints: 1,
        maxRoundPoints: 6,
        searchThreshold: 12,
        difficultyLabels: {
          1: 'Stufe 1 · Leicht',
          2: 'Stufe 2 · Mittel',
          3: 'Stufe 3 · Schwer',
        },
      }
    );
  }

  function normalizeMatchMeOption(raw) {
    return String(raw || '').trim().replace(/\s+/g, ' ').slice(0, 60);
  }

  /**
   * Normalisierter Vergleichs-Schlüssel für Tippfehler-Ausgleich ohne KI:
   * Kleinschreibung, Trim, Umlaute (ä→ae, ö→oe, ü→ue), ß→ss, Satzzeichen am Rand entfernt.
   * @param {any} raw
   * @returns {string}
   */
  function normalizeMatchMeComparisonKey(raw) {
    return normalizeMatchMeOption(raw)
      .toLocaleLowerCase('de-DE')
      .replace(/ä/g, 'ae')
      .replace(/ö/g, 'oe')
      .replace(/ü/g, 'ue')
      .replace(/ß/g, 'ss')
      .replace(/^[.,!?;:…"'`´()\[\]{}»«›‹„“‚‘\-–—]+|[.,!?;:…"'`´()\[\]{}»«›‹„“‚‘\-–—]+$/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * Klassische Levenshtein-Distanz zwischen zwei normalisierten Strings.
   * @param {string} a
   * @param {string} b
   * @returns {number}
   */
  function computeMatchMeLevenshtein(a, b) {
    const s = String(a || '');
    const t = String(b || '');
    if (s === t) return 0;
    const m = s.length;
    const n = t.length;
    if (m === 0) return n;
    if (n === 0) return m;

    let prev = new Array(n + 1);
    let curr = new Array(n + 1);
    for (let j = 0; j <= n; j += 1) {
      prev[j] = j;
    }
    for (let i = 1; i <= m; i += 1) {
      curr[0] = i;
      const sc = s.charCodeAt(i - 1);
      for (let j = 1; j <= n; j += 1) {
        const cost = sc === t.charCodeAt(j - 1) ? 0 : 1;
        const del = prev[j] + 1;
        const ins = curr[j - 1] + 1;
        const sub = prev[j - 1] + cost;
        curr[j] = del < ins ? (del < sub ? del : sub) : ins < sub ? ins : sub;
      }
      const tmp = prev;
      prev = curr;
      curr = tmp;
    }
    return prev[n];
  }

  /**
   * Maximal erlaubte Levenshtein-Distanz:
   * - < 3 Zeichen: 0 (nur exakt)
   * - 3–6 Zeichen: 1 Tippfehler
   * - ab 7 Zeichen (und mind. 6 Zeichen beim Partner): bis 2 Tippfehler
   * @param {number} lenA
   * @param {number} lenB
   * @returns {number}
   */
  function getMatchMeMaxTypoDistance(lenA, lenB) {
    const minLen = Math.min(lenA, lenB);
    const maxLen = Math.max(lenA, lenB);
    if (minLen < 3) return 0;
    if (maxLen >= 7 && minLen >= 6) return 2;
    return 1;
  }

  /**
   * Löst eine freie Spielereingabe gegen die bekannten `options` der Karte auf
   * (erst exakt normalisiert, dann per Levenshtein-Distanz bei eindeutigem bestem Treffer).
   * Freie Antworten ohne Pool-Treffer bleiben als eigene Antwort erhalten.
   *
   * @param {any} rawInput
   * @param {any} rawOptions
   * @returns {{ option: string; rawText: string; key: string; matchedPool: boolean; distance: number } | null}
   */
  function resolveMatchMeInputToPool(rawInput, rawOptions) {
    const rawText = normalizeMatchMeOption(rawInput);
    const inputKey = normalizeMatchMeComparisonKey(rawText);
    if (!rawText || !inputKey) return null;

    const pool = normalizeMatchMeOptionsPool(rawOptions);
    if (pool.length === 0) {
      return {
        option: rawText,
        rawText,
        key: inputKey,
        matchedPool: false,
        distance: 0,
      };
    }

    const poolEntries = pool.map((opt) => ({
      opt,
      key: normalizeMatchMeComparisonKey(opt),
    }));

    const exact = poolEntries.find((e) => e.key === inputKey);
    if (exact) {
      return {
        option: exact.opt,
        rawText,
        key: exact.key,
        matchedPool: true,
        distance: 0,
      };
    }

    let bestDist = Infinity;
    let bestMatches = [];
    for (let i = 0; i < poolEntries.length; i += 1) {
      const entry = poolEntries[i];
      if (!entry.key) continue;
      const maxDist = getMatchMeMaxTypoDistance(inputKey.length, entry.key.length);
      if (maxDist <= 0) continue;
      if (Math.abs(inputKey.length - entry.key.length) > maxDist) continue;
      const dist = computeMatchMeLevenshtein(inputKey, entry.key);
      if (dist > 0 && dist <= maxDist) {
        if (dist < bestDist) {
          bestDist = dist;
          bestMatches = [entry];
        } else if (dist === bestDist) {
          bestMatches.push(entry);
        }
      }
    }

    // Bei kurzen Wörtern (und generell bei Mehrdeutigkeit) nur eindeutigen besten Treffer übernehmen
    if (bestMatches.length === 1) {
      const hit = bestMatches[0];
      return {
        option: hit.opt,
        rawText,
        key: hit.key,
        matchedPool: true,
        distance: bestDist,
      };
    }

    return {
      option: rawText,
      rawText,
      key: inputKey,
      matchedPool: false,
      distance: 0,
    };
  }

  function normalizeMatchMeOptionsPool(rawOptions) {
    const arr = Array.isArray(rawOptions)
      ? rawOptions
      : typeof rawOptions === 'string'
        ? rawOptions.split(/[\r\n,;]+/)
        : [];
    const seen = new Set();
    const cleaned = [];
    arr.forEach((item) => {
      const opt = normalizeMatchMeOption(item);
      if (!opt) return;
      const key = opt.toLocaleLowerCase('de-DE');
      if (!seen.has(key)) {
        seen.add(key);
        cleaned.push(opt);
      }
    });
    return cleaned;
  }

  /**
   * Validiert eine geheime Eingabe in „Match Me If You Can“:
   * - Aktive Spieler wählen genau 1 Option aus dem Pool der aktuellen Stufe
   * - Ausgeschiedene Spieler (ab Stufe 2) wetten geheim „Ja“ oder „Nein“
   *
   * @param {any} payload
   * @param {{ round?: any; playerId?: string }} [context]
   * @returns {import('./types').MatchMeSubmission | null}
   */
  function validateMatchMeStageSubmission(payload, context) {
    if (!payload || typeof payload !== 'object') return null;
    const round = context && context.round;
    const playerId = context && context.playerId;
    const mm = round && round.mm;
    if (!mm) return null;

    const activeIds = Array.isArray(mm.activePlayerIds) ? mm.activePlayerIds : [];
    const eliminatedIds = Array.isArray(mm.eliminatedPlayerIds) ? mm.eliminatedPlayerIds : [];
    const stageIdx = Number(mm.stageIndex) || 0;
    const currentCard = mm.currentCard || null;
    const pool =
      currentCard && Array.isArray(currentCard.options)
        ? normalizeMatchMeOptionsPool(currentCard.options)
        : [];

    if (playerId && activeIds.includes(playerId)) {
      const resolved = resolveMatchMeInputToPool(
        payload.option || payload.choice || payload.text,
        pool
      );
      if (!resolved) return null;
      return {
        kind: 'pick',
        option: resolved.option,
        rawText: resolved.rawText,
      };
    }

    if (playerId && eliminatedIds.includes(playerId) && stageIdx >= 1) {
      const bet = payload.bet === 'yes' || payload.bet === 'no' ? payload.bet : null;
      if (!bet) return null;
      return { kind: 'bet', bet };
    }

    return null;
  }

  /**
   * Wertet eine einzelne Stufe von „Match Me If You Can“ aus:
   * - Jeder aktive Spieler mit >= 1 Matchpartner auf derselben Option zieht weiter & erhält Stufenpunkte (+1 / +2 / +3)
   * - Allein gewählte Optionen oder Timeouts scheiden ohne Minuspunkte aus
   * - Ausgeschiedene Zuschauer (ab Stufe 2) erhalten +1 Pkt. bei korrekter „Ja“/„Nein“-Wette
   * - Abbruch-Regel: < 2 Überlebende (also 0) beendet den Durchlauf vorzeitig
   *
   * @param {{
   *   stageIndex: number;
   *   card: any;
   *   activePlayerIds: string[];
   *   eliminatedAtStartIds: string[];
   *   submissionsByPlayerId: Record<string, any>;
   *   pointsByPlayerId?: Record<string, number>;
   * }} params
   * @returns {import('./types').MatchMeStageResult}
   */
  function evaluateMatchMeStage(params) {
    const cfg = getMatchMeConfig();
    const stageIndex = Math.max(0, Math.min(2, Math.floor(Number(params && params.stageIndex) || 0)));
    const stageNumber = stageIndex + 1;
    const card = (params && params.card) || null;
    const rawDiff = card && Number(card.difficulty);
    const difficulty = rawDiff === 2 || rawDiff === 3 ? rawDiff : stageNumber;
    const stagePoints =
      Array.isArray(cfg.stagePoints) && typeof cfg.stagePoints[stageIndex] === 'number'
        ? cfg.stagePoints[stageIndex]
        : stageNumber;
    const betPoints = typeof cfg.spectatorBetPoints === 'number' ? cfg.spectatorBetPoints : 1;
    const maxCap = typeof cfg.maxRoundPoints === 'number' ? cfg.maxRoundPoints : 6;

    const activePlayerIds = Array.isArray(params && params.activePlayerIds)
      ? params.activePlayerIds.slice()
      : [];
    const eliminatedAtStartIds = Array.isArray(params && params.eliminatedAtStartIds)
      ? params.eliminatedAtStartIds.slice()
      : [];
    const subMap =
      params && params.submissionsByPlayerId && typeof params.submissionsByPlayerId === 'object'
        ? params.submissionsByPlayerId
        : {};
    const prevPoints =
      params && params.pointsByPlayerId && typeof params.pointsByPlayerId === 'object'
        ? params.pointsByPlayerId
        : {};

    const mockRound = {
      mm: {
        stageIndex,
        currentCard: card,
        activePlayerIds,
        eliminatedPlayerIds: eliminatedAtStartIds,
      },
    };

    const pool =
      card && Array.isArray(card.options)
        ? normalizeMatchMeOptionsPool(card.options)
        : [];
    const poolKeySet = new Set(pool.map((opt) => normalizeMatchMeComparisonKey(opt)));

    const picksByPlayerId = {};
    const rawPicksByPlayerId = {};
    const timedOutActiveIds = [];
    const entries = [];

    activePlayerIds.forEach((pid) => {
      const rawEntry = subMap[pid];
      const rawPayload = extractSubmissionPayload(rawEntry);
      const valid = validateMatchMeStageSubmission(rawPayload, {
        round: mockRound,
        playerId: pid,
      });
      if (valid && valid.kind === 'pick') {
        const key = normalizeMatchMeComparisonKey(valid.option);
        const rawText = normalizeMatchMeOption(valid.rawText || valid.option);
        rawPicksByPlayerId[pid] = rawText;
        entries.push({
          pid,
          option: valid.option,
          rawText,
          key,
          isPoolOption: poolKeySet.has(key),
        });
      } else {
        picksByPlayerId[pid] = null;
        rawPicksByPlayerId[pid] = null;
        timedOutActiveIds.push(pid);
      }
    });

    // Spieler-Antworten untereinander clustern (erst exakt, dann Levenshtein bei eindeutigem bestem Treffer)
    const parent = entries.map((_, idx) => idx);
    function findRoot(i) {
      let cur = i;
      while (parent[cur] !== cur) {
        parent[cur] = parent[parent[cur]];
        cur = parent[cur];
      }
      return cur;
    }
    function unionIdx(a, b) {
      const ra = findRoot(a);
      const rb = findRoot(b);
      if (ra !== rb) parent[rb] = ra;
    }

    // 1) Exakte normalisierte Keys zusammenführen
    const firstIndexByKey = {};
    entries.forEach((entry, idx) => {
      if (entry.key in firstIndexByKey) {
        unionIdx(firstIndexByKey[entry.key], idx);
      } else {
        firstIndexByKey[entry.key] = idx;
      }
    });

    // 2) Unterschiedliche Keys per Levenshtein-Distanz gegeneinander prüfen
    const uniqueKeys = Object.keys(firstIndexByKey);
    uniqueKeys.forEach((keyA) => {
      const idxA = firstIndexByKey[keyA];
      const entryA = entries[idxA];
      // Zwei unterschiedliche, bereits eindeutig auf verschiedene Pool-Optionen gemappte Antworten nicht verschmelzen
      let bestDist = Infinity;
      let bestPartnerKeys = [];
      for (let j = 0; j < uniqueKeys.length; j += 1) {
        const keyB = uniqueKeys[j];
        if (keyB === keyA) continue;
        const entryB = entries[firstIndexByKey[keyB]];
        if (entryA.isPoolOption && entryB.isPoolOption) continue;
        const maxDist = getMatchMeMaxTypoDistance(keyA.length, keyB.length);
        if (maxDist <= 0) continue;
        if (Math.abs(keyA.length - keyB.length) > maxDist) continue;
        const dist = computeMatchMeLevenshtein(keyA, keyB);
        if (dist > 0 && dist <= maxDist) {
          if (dist < bestDist) {
            bestDist = dist;
            bestPartnerKeys = [keyB];
          } else if (dist === bestDist) {
            bestPartnerKeys.push(keyB);
          }
        }
      }
      if (bestPartnerKeys.length === 1) {
        unionIdx(idxA, firstIndexByKey[bestPartnerKeys[0]]);
      }
    });

    // Gruppen bilden und sauberstes Label pro Gruppe wählen
    const groupsByRoot = {};
    const rootOrder = [];
    entries.forEach((entry, idx) => {
      const r = findRoot(idx);
      if (!groupsByRoot[r]) {
        groupsByRoot[r] = [];
        rootOrder.push(r);
      }
      groupsByRoot[r].push(entry);
    });

    const matches = [];
    const soloPicks = [];
    const survivorSet = new Set();
    const mentionedKeys = new Set();

    rootOrder.forEach((r) => {
      const group = groupsByRoot[r] || [];
      if (group.length === 0) return;

      // Bestes Label: Pool-Option bevorzugt, sonst häufigste/erste Eingabe
      const poolMember = group.find((g) => g.isPoolOption);
      let label = poolMember ? poolMember.option : group[0].option;
      if (!poolMember && group.length > 1) {
        const freq = {};
        group.forEach((g) => {
          freq[g.option] = (freq[g.option] || 0) + 1;
        });
        label = Object.keys(freq).sort((a, b) => freq[b] - freq[a])[0] || label;
      }

      const labelKey = normalizeMatchMeComparisonKey(label);
      if (labelKey) mentionedKeys.add(labelKey);
      group.forEach((g) => {
        if (g.key) mentionedKeys.add(g.key);
        picksByPlayerId[g.pid] = label;
      });

      const playerIds = group.map((g) => g.pid);
      if (playerIds.length >= 2) {
        matches.push({
          option: label,
          playerIds,
          pointsEach: stagePoints,
        });
        playerIds.forEach((pid) => survivorSet.add(pid));
      } else if (playerIds.length === 1) {
        soloPicks.push({
          option: label,
          playerId: playerIds[0],
        });
      }
    });

    const unmentionedOptions = pool.filter(
      (opt) => !mentionedKeys.has(normalizeMatchMeComparisonKey(opt))
    );

    matches.sort((a, b) => {
      if (b.playerIds.length !== a.playerIds.length) {
        return b.playerIds.length - a.playerIds.length;
      }
      return a.option.localeCompare(b.option, 'de');
    });

    const survivorIds = activePlayerIds.filter((pid) => survivorSet.has(pid));
    const newlyEliminatedIds = activePlayerIds.filter((pid) => !survivorSet.has(pid));
    const hadAnyMatch = survivorIds.length >= 2;

    const stageDeltasByPlayerId = {};
    activePlayerIds.forEach((pid) => {
      stageDeltasByPlayerId[pid] = survivorSet.has(pid) ? stagePoints : 0;
    });

    const spectatorBets = [];
    if (stageIndex >= 1) {
      eliminatedAtStartIds.forEach((pid) => {
        const rawEntry = subMap[pid];
        const rawPayload = extractSubmissionPayload(rawEntry);
        const valid = validateMatchMeStageSubmission(rawPayload, {
          round: mockRound,
          playerId: pid,
        });
        const bet = valid && valid.kind === 'bet' ? valid.bet : null;
        const hit = Boolean(
          (bet === 'yes' && hadAnyMatch) || (bet === 'no' && !hadAnyMatch)
        );
        const pts = hit ? betPoints : 0;
        stageDeltasByPlayerId[pid] = pts;
        spectatorBets.push({
          playerId: pid,
          bet,
          hit,
          pointsDelta: pts,
        });
      });
    } else {
      eliminatedAtStartIds.forEach((pid) => {
        stageDeltasByPlayerId[pid] = 0;
      });
    }

    const cumulativeByPlayerId = { ...prevPoints };
    Object.keys(stageDeltasByPlayerId).forEach((pid) => {
      const nextVal = (Number(cumulativeByPlayerId[pid]) || 0) + stageDeltasByPlayerId[pid];
      cumulativeByPlayerId[pid] = Math.min(maxCap, nextVal);
    });

    const abortedEarly = !hadAnyMatch;
    const isFinalStage = abortedEarly || stageIndex >= 2;

    return {
      stageIndex,
      stageNumber,
      difficulty,
      stagePoints,
      card,
      activePlayerIds,
      eliminatedAtStartIds,
      picksByPlayerId,
      rawPicksByPlayerId,
      timedOutActiveIds,
      matches,
      soloPicks,
      unmentionedOptions,
      survivorIds,
      newlyEliminatedIds,
      hadAnyMatch,
      spectatorBets,
      stageDeltasByPlayerId,
      cumulativeByPlayerId,
      abortedEarly,
      isFinalStage,
    };
  }

  /**
   * Baut den Gesamt-Reveal eines abgeschlossenen „Match Me If You Can“-Durchlaufs.
   * @param {{
   *   participants: Array<{ id: string; name?: string; avatarColor?: string; score?: number }>;
   *   stageHistory: import('./types').MatchMeStageResult[];
   *   pointsByPlayerId: Record<string, number>;
   *   abortedEarly: boolean;
   *   abortAfterStage: number | null;
   * }} params
   * @returns {import('./types').MatchMeRevealData}
   */
  function buildMatchMeRoundReveal(params) {
    const cfg = getMatchMeConfig();
    const maxCap = typeof cfg.maxRoundPoints === 'number' ? cfg.maxRoundPoints : 6;
    const participants = Array.isArray(params && params.participants)
      ? params.participants
      : [];
    const stages = Array.isArray(params && params.stageHistory)
      ? params.stageHistory.slice()
      : [];
    const pointsMap =
      params && params.pointsByPlayerId && typeof params.pointsByPlayerId === 'object'
        ? params.pointsByPlayerId
        : {};
    const abortedEarly = Boolean(params && params.abortedEarly);
    const abortAfterStage =
      params && typeof params.abortAfterStage === 'number' ? params.abortAfterStage : null;

    const resultsByPlayerId = {};
    const scoreDeltas = {};

    const finalStage = stages.length > 0 ? stages[stages.length - 1] : null;
    const survivorWinnerIds =
      !abortedEarly && stages.length === 3 && finalStage && Array.isArray(finalStage.survivorIds)
        ? finalStage.survivorIds.slice()
        : [];

    let maxPoints = 0;

    participants.forEach((p) => {
      const pid = p.id;
      let survivedStages = 0;
      let eliminatedInStage = null;
      let survivorPoints = 0;
      let spectatorBetPoints = 0;

      stages.forEach((st) => {
        if (!st) return;
        if (Array.isArray(st.survivorIds) && st.survivorIds.includes(pid)) {
          survivedStages += 1;
          survivorPoints += Number(st.stagePoints) || 0;
        } else if (
          Array.isArray(st.newlyEliminatedIds) &&
          st.newlyEliminatedIds.includes(pid) &&
          eliminatedInStage === null
        ) {
          eliminatedInStage = st.stageNumber;
        }
        if (Array.isArray(st.spectatorBets)) {
          const betRec = st.spectatorBets.find((b) => b.playerId === pid);
          if (betRec) {
            spectatorBetPoints += Number(betRec.pointsDelta) || 0;
          }
        }
      });

      const rawTotal =
        typeof pointsMap[pid] === 'number'
          ? pointsMap[pid]
          : survivorPoints + spectatorBetPoints;
      const pointsDelta = Math.min(maxCap, Math.max(0, rawTotal));
      if (pointsDelta > maxPoints) {
        maxPoints = pointsDelta;
      }

      resultsByPlayerId[pid] = {
        playerId: pid,
        survivedStages,
        eliminatedInStage,
        survivorPoints,
        spectatorBetPoints,
        pointsDelta,
        survivedAll: survivorWinnerIds.includes(pid),
      };
      scoreDeltas[pid] = pointsDelta;
    });

    return {
      formatId: 'match_me',
      participantCount: participants.length,
      stages,
      completedStagesCount: stages.length,
      abortedEarly,
      abortAfterStage,
      survivorWinnerIds,
      maxPoints,
      resultsByPlayerId,
      scoreDeltas,
    };
  }

  /* =========================================================================
   * „Beste Antwort“ – Normalisierung, Live-Showcase, Anti-Troll & Treppchen
   * ========================================================================= */

  function getBesteAntwortConfig() {
    return (
      (App.PlayData && App.PlayData.BESTE_ANTWORT_CONFIG) || {
        maxEntryLength: 120,
        showcaseTimerSeconds: 10,
        podiumPoints: [3, 2, 1],
        haterPenaltyPoints: -1,
        minPlayersForAntiTroll: 4,
        minForeignRatedForAntiTroll: 3,
        minPlayersForThirdPlace: 4,
      }
    );
  }

  /**
   * Bereinigt eine Freitext-Antwort für „Beste Antwort“.
   * @param {any} raw
   * @returns {string}
   */
  function normalizeBesteAntwortText(raw) {
    const maxLen = getBesteAntwortConfig().maxEntryLength || 120;
    return String(raw || '')
      .trim()
      .replace(/\s+/g, ' ')
      .slice(0, maxLen);
  }

  /**
   * Validiert eine Phase-1-Eingabe für „Beste Antwort“.
   * @param {any} payload
   * @returns {import('./types').BesteAntwortInputSubmission | null}
   */
  function validateBesteAntwortInputSubmission(payload) {
    if (!payload || typeof payload !== 'object') return null;
    const text = normalizeBesteAntwortText(payload.text);
    if (!text) return null;
    return { text };
  }

  /**
   * Validiert eine Live-Showcase-Bewertung (+1 = Gut, 0 = Mittel, -1 = Schlecht).
   * Der Autor der aktuellen Antwort darf niemals für die eigene Antwort abstimmen.
   *
   * @param {any} payload
   * @param {{ round?: any; playerId?: string; authorId?: string }} [context]
   * @returns {import('./types').BesteAntwortVoteSubmission | null}
   */
  function validateBesteAntwortVoteSubmission(payload, context) {
    if (!payload || typeof payload !== 'object') return null;
    const rating = payload.rating;
    if (
      typeof rating !== 'number' ||
      !Number.isInteger(rating) ||
      (rating !== -1 && rating !== 0 && rating !== 1)
    ) {
      return null;
    }
    const playerId = context && context.playerId;
    if (playerId && context && context.authorId && playerId === context.authorId) {
      return null;
    }
    const round = context && context.round;
    if (
      playerId &&
      round &&
      Array.isArray(round.eligibleVoterIds) &&
      !round.eligibleVoterIds.includes(playerId)
    ) {
      return null;
    }
    return { rating };
  }

  /**
   * Sammelt alle nicht-leeren Antworten aus Phase 1 und mischt sie für den anonymen Showcase.
   * Spieler ohne Abgabe werden im Showcase ausgelassen (keine Minuspunkte, dürfen normal mitbewerten).
   *
   * @param {{
   *   participants: Array<{ id: string }>;
   *   submissionsByPlayerId: Record<string, any>;
   *   randomFn?: () => number;
   * }} params
   */
  function buildBesteAntwortShowcasePool(params) {
    const participants = Array.isArray(params && params.participants)
      ? params.participants
      : [];
    const subMap =
      params && params.submissionsByPlayerId && typeof params.submissionsByPlayerId === 'object'
        ? params.submissionsByPlayerId
        : {};
    const rand =
      params && typeof params.randomFn === 'function' ? params.randomFn : Math.random;

    const phase1ByPlayerId = {};
    const rawItems = [];

    participants.forEach((p) => {
      const rawEntry = subMap[p.id];
      const rawPayload = extractSubmissionPayload(rawEntry);
      const valid = validateBesteAntwortInputSubmission(rawPayload);
      const autoSubmitted = Boolean(rawEntry && rawEntry.autoSubmitted);
      if (valid) {
        phase1ByPlayerId[p.id] = {
          text: valid.text,
          submitted: true,
          autoSubmitted,
        };
        rawItems.push({
          authorId: p.id,
          text: valid.text,
          autoSubmitted,
        });
      } else {
        phase1ByPlayerId[p.id] = {
          text: '',
          submitted: false,
          autoSubmitted: false,
        };
      }
    });

    const shuffled = rawItems.slice();
    for (let i = shuffled.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rand() * (i + 1)) % (i + 1);
      const tmp = shuffled[i];
      shuffled[i] = shuffled[j];
      shuffled[j] = tmp;
    }

    const secretItems = shuffled.map((item, idx) => ({
      id: `ba_item_${idx}`,
      text: item.text,
      authorId: item.authorId,
      autoSubmitted: item.autoSubmitted,
    }));

    const publicItems = secretItems.map((item) => ({
      id: item.id,
      text: item.text,
    }));

    return {
      phase1ByPlayerId,
      secretItems,
      publicItems,
    };
  }

  /**
   * Berechnet den Median eines Zahlen-Arrays (oder null bei leerem Array).
   * @param {number[]} values
   * @returns {number | null}
   */
  function computeNumericMedian(values) {
    const clean = (Array.isArray(values) ? values : []).filter(
      (n) => typeof n === 'number' && Number.isFinite(n)
    );
    if (clean.length === 0) return null;
    const sorted = clean.slice().sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    if (sorted.length % 2 === 1) {
      return sorted[mid];
    }
    return (sorted[mid - 1] + sorted[mid]) / 2;
  }

  /**
   * Wertet „Beste Antwort“ inkl. Standardwert 0 (Mittel), doppeltem Anti-Troll-Schutz,
   * Stimm-Annullierung und Olympia-Treppchen aus.
   *
   * @param {{
   *   participants: Array<{ id: string; name?: string; avatarColor?: string; score?: number }>;
   *   secretItems: Array<{ id: string; text: string; authorId: string; autoSubmitted?: boolean }>;
   *   ratingsByItemId: Record<string, Record<string, any>>;
   *   phase1ByPlayerId?: Record<string, { text?: string; submitted?: boolean; autoSubmitted?: boolean }>;
   * }} params
   * @returns {import('./types').BesteAntwortRevealData}
   */
  function evaluateBesteAntwortRound(params) {
    const cfg = getBesteAntwortConfig();
    const participants = Array.isArray(params && params.participants)
      ? params.participants
      : [];
    const secretItems = Array.isArray(params && params.secretItems)
      ? params.secretItems
      : [];
    const ratingsByItemId =
      params && params.ratingsByItemId && typeof params.ratingsByItemId === 'object'
        ? params.ratingsByItemId
        : {};
    const phase1Map =
      params && params.phase1ByPlayerId && typeof params.phase1ByPlayerId === 'object'
        ? params.phase1ByPlayerId
        : {};

    const participantCount = participants.length;
    const submittedAnswersCount = secretItems.length;
    const noAnswersFallback = submittedAnswersCount === 0;
    const soloFallback = !noAnswersFallback && participantCount <= 1;
    const podiumMaxRank =
      participantCount >= (cfg.minPlayersForThirdPlace || 4)
        ? 3
        : participantCount === 3
          ? 2
          : 1;

    const resultsByPlayerId = {};
    const scoreDeltas = {};

    if (noAnswersFallback || soloFallback) {
      const fallbackItems = secretItems.map((it) => ({
        id: it.id,
        text: it.text,
        authorId: it.authorId,
        autoSubmitted: Boolean(it.autoSubmitted),
        validUpCount: 0,
        validNeutralCount: 0,
        validDownCount: 0,
        validCount: 0,
        rawUpCount: 0,
        rawNeutralCount: 0,
        rawDownCount: 0,
        rawCount: 0,
        annulledDownCount: 0,
        average: null,
        rank: null,
        podiumPoints: 0,
        votes: [],
      }));
      participants.forEach((p) => {
        const p1 = phase1Map[p.id];
        const ownItem = secretItems.find((it) => it.authorId === p.id) || null;
        resultsByPlayerId[p.id] = {
          playerId: p.id,
          submittedInput: Boolean((p1 && p1.submitted) || ownItem),
          autoSubmittedInput: Boolean((p1 && p1.autoSubmitted) || (ownItem && ownItem.autoSubmitted)),
          submittedText: (p1 && p1.text) || (ownItem && ownItem.text) || '',
          givenAverage: null,
          evaluatedForeignCount: 0,
          isTroll: false,
          trollReason: null,
          haterPenalty: 0,
          rank: null,
          podiumPoints: 0,
          pointsDelta: 0,
        };
        scoreDeltas[p.id] = 0;
      });
      return {
        formatId: 'beste_antwort',
        participantCount,
        submittedAnswersCount,
        noAnswersFallback,
        soloFallback,
        antiTrollActive: false,
        medianGivenAverage: null,
        fairVoterIds: [],
        trolls: [],
        votesAnnulled: false,
        podiumMaxRank,
        rankedItems: fallbackItems,
        resultsByPlayerId,
        scoreDeltas,
      };
    }

    // 1) Roh-Bewertungen je Antwort & Bewerter sammeln (Standardwert = 0 Mittel, falls nichts gedrückt)
    const rawVoteMatrix = {};
    const autoVoteKeys = {};
    secretItems.forEach((it) => {
      rawVoteMatrix[it.id] = {};
      const itemMap =
        ratingsByItemId[it.id] && typeof ratingsByItemId[it.id] === 'object'
          ? ratingsByItemId[it.id]
          : {};
      participants.forEach((voter) => {
        if (voter.id === it.authorId) return;
        const rawEntry = itemMap[voter.id];
        const rawPayload = extractSubmissionPayload(rawEntry);
        const valid = validateBesteAntwortVoteSubmission(rawPayload, {
          playerId: voter.id,
          authorId: it.authorId,
        });
        rawVoteMatrix[it.id][voter.id] = valid ? valid.rating : 0;
        if (!valid) autoVoteKeys[`${it.id}:${voter.id}`] = true;
      });
    });

    // 2) Durchschnitt vergebener Bewertungen je Bewerter (-1.0 bis +1.0)
    const givenSumByPid = {};
    const evaluatedForeignCountByPid = {};
    const givenAverageByPid = {};
    const foreignRatingsByPid = {};

    participants.forEach((voter) => {
      const foreignItems = secretItems.filter((it) => it.authorId !== voter.id);
      const list = foreignItems.map((it) => rawVoteMatrix[it.id][voter.id]);
      foreignRatingsByPid[voter.id] = list;
      evaluatedForeignCountByPid[voter.id] = list.length;
      if (list.length > 0) {
        const sum = list.reduce((acc, val) => acc + val, 0);
        givenSumByPid[voter.id] = sum;
        givenAverageByPid[voter.id] = sum / list.length;
      } else {
        givenSumByPid[voter.id] = 0;
        givenAverageByPid[voter.id] = null;
      }
    });

    const minPlayersAnti = cfg.minPlayersForAntiTroll || 4;
    const minForeignAnti = cfg.minForeignRatedForAntiTroll || 3;
    const votersWithForeign = participants.filter(
      (p) => (evaluatedForeignCountByPid[p.id] || 0) > 0
    );
    const votersEligibleForAntiTroll = participants.filter(
      (p) => (evaluatedForeignCountByPid[p.id] || 0) >= minForeignAnti
    );
    const antiTrollActive =
      participantCount >= minPlayersAnti && votersEligibleForAntiTroll.length > 0;

    const medianGivenAverage = antiTrollActive
      ? computeNumericMedian(
          votersWithForeign.map((p) => givenAverageByPid[p.id])
        )
      : null;

    // 3) Doppelter Anti-Troll-Schutz gegen 1 ODER mehrere Trolls
    const EPS = 1e-9;
    const trollSet = new Set();
    const trollInfoByPid = {};

    if (antiTrollActive) {
      votersEligibleForAntiTroll.forEach((voter) => {
        const avg = givenAverageByPid[voter.id];
        const count = evaluatedForeignCountByPid[voter.id] || 0;
        const foreignList = foreignRatingsByPid[voter.id] || [];
        if (typeof avg !== 'number' || count < minForeignAnti) return;

        // (a) Median-Regel: eigener Schnitt strikt > 1.0 unter Median UND < 0
        const triggeredMedianRule =
          medianGivenAverage !== null &&
          medianGivenAverage - avg > 1.0 + EPS &&
          avg < -EPS;

        // (b) 100-%-Hater-Regel: jeder einzelnen fremden Antwort 👎 (-1) bei mind. 3 Antworten,
        // während mind. ein anderer Spieler im Schnitt positiv (> 0) bewertet hat
        const allThumbsDown = foreignList.length >= minForeignAnti && foreignList.every((v) => v === -1);
        const otherPositiveExists = votersWithForeign.some(
          (other) =>
            other.id !== voter.id &&
            typeof givenAverageByPid[other.id] === 'number' &&
            givenAverageByPid[other.id] > EPS
        );
        const triggeredAllHaterRule = allThumbsDown && otherPositiveExists;

        if (triggeredMedianRule || triggeredAllHaterRule) {
          trollSet.add(voter.id);
          trollInfoByPid[voter.id] = {
            playerId: voter.id,
            givenAverage: Math.round(avg * 1000) / 1000,
            evaluatedCount: count,
            triggeredMedianRule,
            triggeredAllHaterRule,
            votesAnnulled: false,
          };
        }
      });
    }

    const fairVoterIds = votersWithForeign
      .filter((p) => !trollSet.has(p.id))
      .map((p) => p.id);
    const votesAnnulled = trollSet.size > 0 && fairVoterIds.length >= 1;

    Object.keys(trollInfoByPid).forEach((tid) => {
      trollInfoByPid[tid].votesAnnulled = votesAnnulled;
    });

    // 4) Zähler & gültige Durchschnitte je Antwort berechnen
    const itemStats = secretItems.map((it) => {
      const voterMap = rawVoteMatrix[it.id] || {};
      let rawUpCount = 0;
      let rawNeutralCount = 0;
      let rawDownCount = 0;
      let validUpCount = 0;
      let validNeutralCount = 0;
      let validDownCount = 0;
      let validSum = 0;
      let validCount = 0;
      let annulledDownCount = 0;
      // Einzelstimmen für die Auflösung (wer hat was gegeben); erst nach der Runde öffentlich
      const votes = [];

      Object.keys(voterMap).forEach((voterId) => {
        const val = voterMap[voterId];
        if (val === 1) rawUpCount += 1;
        else if (val === -1) rawDownCount += 1;
        else rawNeutralCount += 1;

        const isAnnulled = votesAnnulled && trollSet.has(voterId);
        votes.push({
          voterId,
          rating: val,
          annulled: isAnnulled,
          auto: Boolean(autoVoteKeys[`${it.id}:${voterId}`]),
        });
        if (isAnnulled) {
          if (val === -1) annulledDownCount += 1;
          return;
        }
        if (val === 1) validUpCount += 1;
        else if (val === -1) validDownCount += 1;
        else validNeutralCount += 1;
        validSum += val;
        validCount += 1;
      });

      const rawCount = rawUpCount + rawNeutralCount + rawDownCount;
      const average = validCount > 0 ? validSum / validCount : null;

      return {
        id: it.id,
        text: it.text,
        authorId: it.authorId,
        autoSubmitted: Boolean(it.autoSubmitted),
        validUpCount,
        validNeutralCount,
        validDownCount,
        validCount,
        rawUpCount,
        rawNeutralCount,
        rawDownCount,
        rawCount,
        annulledDownCount,
        average: average !== null ? Math.round(average * 1e6) / 1e6 : null,
        rank: null,
        podiumPoints: 0,
        votes,
      };
    });

    // 5) Treppchen-Auswertung nach Olympia-Gleichstandsregel (1, 1, 3, ...)
    const ratable = itemStats
      .filter((it) => it.average !== null)
      .slice()
      .sort((a, b) => {
        if (Math.abs(b.average - a.average) > 1e-6) {
          return b.average - a.average;
        }
        return b.validUpCount - a.validUpCount;
      });

    const podiumTable = Array.isArray(cfg.podiumPoints) ? cfg.podiumPoints : [3, 2, 1];
    let lastAvg = null;
    let lastRank = 1;
    ratable.forEach((item, idx) => {
      const tied = lastAvg !== null && Math.abs(item.average - lastAvg) <= 1e-6;
      const rank = idx === 0 ? 1 : tied ? lastRank : idx + 1;
      if (!tied) {
        lastAvg = item.average;
        lastRank = rank;
      }
      item.rank = rank;
      if (rank >= 1 && rank <= podiumMaxRank) {
        item.podiumPoints = podiumTable[rank - 1] || 0;
      } else {
        item.podiumPoints = 0;
      }
    });

    const unrated = itemStats.filter((it) => it.average === null);
    const rankedItems = ratable.concat(unrated);

    const itemByAuthorId = {};
    rankedItems.forEach((it) => {
      itemByAuthorId[it.authorId] = it;
    });

    const haterPenaltyVal =
      typeof cfg.haterPenaltyPoints === 'number' ? cfg.haterPenaltyPoints : -1;

    participants.forEach((p) => {
      const pid = p.id;
      const p1 = phase1Map[pid];
      const ownItem = itemByAuthorId[pid] || null;
      const isTroll = trollSet.has(pid);
      const tInfo = trollInfoByPid[pid] || null;
      const haterPenalty = isTroll ? haterPenaltyVal : 0;
      const podiumPoints = ownItem ? ownItem.podiumPoints : 0;
      const pointsDelta = podiumPoints + haterPenalty;

      let trollReason = null;
      if (tInfo) {
        if (tInfo.triggeredMedianRule && tInfo.triggeredAllHaterRule) {
          trollReason = '100 % Daumen-runter & deutlich unter Gruppen-Median';
        } else if (tInfo.triggeredAllHaterRule) {
          trollReason = 'Alle fremden Antworten negativ bewertet (100-%-Hater-Regel)';
        } else if (tInfo.triggeredMedianRule) {
          trollReason = 'Bewertungsschnitt strikt > 1,0 unter dem Gruppen-Median';
        }
      }

      resultsByPlayerId[pid] = {
        playerId: pid,
        submittedInput: Boolean((p1 && p1.submitted) || ownItem),
        autoSubmittedInput: Boolean((p1 && p1.autoSubmitted) || (ownItem && ownItem.autoSubmitted)),
        submittedText: (p1 && p1.text) || (ownItem && ownItem.text) || '',
        givenAverage:
          typeof givenAverageByPid[pid] === 'number'
            ? Math.round(givenAverageByPid[pid] * 1000) / 1000
            : null,
        evaluatedForeignCount: evaluatedForeignCountByPid[pid] || 0,
        isTroll,
        trollReason,
        haterPenalty,
        rank: ownItem ? ownItem.rank : null,
        podiumPoints,
        pointsDelta,
      };
      scoreDeltas[pid] = pointsDelta;
    });

    return {
      formatId: 'beste_antwort',
      participantCount,
      submittedAnswersCount,
      noAnswersFallback: false,
      soloFallback: false,
      antiTrollActive,
      medianGivenAverage:
        medianGivenAverage !== null ? Math.round(medianGivenAverage * 1000) / 1000 : null,
      fairVoterIds,
      trolls: participants
        .map((p) => trollInfoByPid[p.id])
        .filter(Boolean),
      votesAnnulled,
      podiumMaxRank,
      rankedItems,
      resultsByPlayerId,
      scoreDeltas,
    };
  }

  /* =========================================================================
   * „Skalen-Ranking“ – 1–10 Vergabe, Sortier-Validierung & Anti-Troll-Auswertung
   * ========================================================================= */

  function getSkalenRankingConfig() {
    return (
      (App.PlayData && App.PlayData.SKALEN_RANKING_CONFIG) || {
        maxPlayers: 10,
        scaleMin: 1,
        scaleMax: 10,
        maxEntryLength: 100,
        points100Pct: 3,
        points70Pct: 2,
        points50Pct: 1,
        trollPenaltyPoints: -1,
        minPlayersForAntiTroll: 4,
        minAvgDeviationForAntiTroll: 2,
      }
    );
  }

  function normalizeSkalenRankingText(raw) {
    const maxLen = getSkalenRankingConfig().maxEntryLength || 100;
    return String(raw || '')
      .trim()
      .replace(/\s+/g, ' ')
      .slice(0, maxLen);
  }

  function normalizeSkalenRankingLabels(cardOrInput) {
    const low =
      cardOrInput && typeof cardOrInput.lowLabel === 'string' && cardOrInput.lowLabel.trim()
        ? cardOrInput.lowLabel.trim().slice(0, 60)
        : 'Extrem niedrig';
    const high =
      cardOrInput && typeof cardOrInput.highLabel === 'string' && cardOrInput.highLabel.trim()
        ? cardOrInput.highLabel.trim().slice(0, 60)
        : 'Extrem hoch';
    return { lowLabel: low, highLabel: high };
  }

  /**
   * Vergibt an jeden Teilnehmer eine eindeutige Zufallszahl aus dem vollen Bereich 1..10.
   * Ab > 10 Spielern nicht zulässig (max. 10 Spieler).
   *
   * @param {string[]} participantIds
   * @param {() => number} [randomFn]
   */
  function assignUniqueSkalenNumbers(participantIds, randomFn) {
    const cfg = getSkalenRankingConfig();
    const min = cfg.scaleMin || 1;
    const max = cfg.scaleMax || 10;
    const ids = Array.isArray(participantIds) ? participantIds.filter(Boolean) : [];
    const maxCapacity = max - min + 1;

    if (ids.length > Math.min(cfg.maxPlayers || 10, maxCapacity)) {
      return {
        ok: false,
        reason: 'max_players_exceeded',
        numberByPlayerId: {},
      };
    }

    const pool = [];
    for (let n = min; n <= max; n += 1) {
      pool.push(n);
    }

    const rand = typeof randomFn === 'function' ? randomFn : Math.random;
    for (let i = pool.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rand() * (i + 1)) % (i + 1);
      const tmp = pool[i];
      pool[i] = pool[j];
      pool[j] = tmp;
    }

    const numberByPlayerId = {};
    ids.forEach((pid, idx) => {
      numberByPlayerId[pid] = pool[idx];
    });

    return {
      ok: true,
      numberByPlayerId,
    };
  }

  /**
   * Validiert eine Phase-1-Eingabe für „Skalen-Ranking“.
   * @param {any} payload
   * @returns {import('./types').SkalenRankingInputSubmission | null}
   */
  function validateSkalenRankingInputSubmission(payload) {
    if (!payload || typeof payload !== 'object') return null;
    const text = normalizeSkalenRankingText(payload.text);
    if (!text) return null;
    return { text };
  }

  /**
   * Erzeugt den gemischten Kartenpool aller abgegebenen Antworten für Phase 2 (`skalen_sort`).
   * Spieler ohne Abgabe fallen aus der Sortierung heraus (0 Pkt., kein -1).
   *
   * @param {{
   *   participants: Array<{ id: string }>;
   *   numberByPlayerId: Record<string, number>;
   *   submissionsByPlayerId: Record<string, any>;
   *   randomFn?: () => number;
   * }} params
   */
  function buildSkalenRankingSortPool(params) {
    const participants = Array.isArray(params && params.participants)
      ? params.participants
      : [];
    const numberByPlayerId =
      params && params.numberByPlayerId && typeof params.numberByPlayerId === 'object'
        ? params.numberByPlayerId
        : {};
    const subMap =
      params && params.submissionsByPlayerId && typeof params.submissionsByPlayerId === 'object'
        ? params.submissionsByPlayerId
        : {};
    const rand =
      params && typeof params.randomFn === 'function' ? params.randomFn : Math.random;

    const phase1ByPlayerId = {};
    const rawCards = [];

    participants.forEach((p) => {
      const rawEntry = subMap[p.id];
      const rawPayload = extractSubmissionPayload(rawEntry);
      const valid = validateSkalenRankingInputSubmission(rawPayload);
      const autoSubmitted = Boolean(rawEntry && rawEntry.autoSubmitted);
      const secretNumber =
        typeof numberByPlayerId[p.id] === 'number' ? numberByPlayerId[p.id] : null;

      if (valid && secretNumber !== null) {
        phase1ByPlayerId[p.id] = {
          text: valid.text,
          submitted: true,
          autoSubmitted,
          secretNumber,
        };
        rawCards.push({
          authorId: p.id,
          text: valid.text,
          secretNumber,
          autoSubmitted,
        });
      } else {
        phase1ByPlayerId[p.id] = {
          text: '',
          submitted: false,
          autoSubmitted: false,
          secretNumber,
        };
      }
    });

    const shuffled = rawCards.slice();
    for (let i = shuffled.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rand() * (i + 1)) % (i + 1);
      const tmp = shuffled[i];
      shuffled[i] = shuffled[j];
      shuffled[j] = tmp;
    }

    const secretCards = shuffled.map((item, idx) => ({
      id: `sr_card_${idx}`,
      text: item.text,
      authorId: item.authorId,
      secretNumber: item.secretNumber,
      autoSubmitted: item.autoSubmitted,
    }));

    const publicCards = secretCards.map((item) => ({
      id: item.id,
      text: item.text,
    }));

    const activeAuthorIds = participants
      .map((p) => p.id)
      .filter((pid) => Boolean(phase1ByPlayerId[pid] && phase1ByPlayerId[pid].submitted));

    return {
      phase1ByPlayerId,
      secretCards,
      publicCards,
      activeAuthorIds,
    };
  }

  /**
   * Validiert eine Sortierung in Phase 2 (`skalen_sort`) von „Skalen-Ranking“.
   *
   * @param {any} payload
   * @param {{ round?: any; cardIds?: string[]; allowPartial?: boolean }} [context]
   * @returns {import('./types').SkalenRankingSortSubmission | null}
   */
  function validateSkalenRankingSortSubmission(payload, context) {
    if (!payload || typeof payload !== 'object') return null;
    const cardIds = Array.isArray(context && context.cardIds)
      ? context.cardIds
      : context &&
          context.round &&
          context.round.sr &&
          Array.isArray(context.round.sr.cards)
        ? context.round.sr.cards.map((c) => c.id)
        : [];
    const expectedLen = cardIds.length;
    if (expectedLen === 0) return null;

    const rawOrder = Array.isArray(payload.order) ? payload.order : null;
    if (!rawOrder || rawOrder.length !== expectedLen) return null;

    const validSet = new Set(cardIds);
    const seen = new Set();
    const normalized = [];
    let nonNullCount = 0;

    for (let i = 0; i < expectedLen; i += 1) {
      const item = rawOrder[i];
      if (item === null || item === undefined || item === '') {
        normalized.push(null);
        continue;
      }
      const idStr = String(item).trim();
      if (!validSet.has(idStr) || seen.has(idStr)) {
        return null;
      }
      seen.add(idStr);
      normalized.push(idStr);
      nonNullCount += 1;
    }

    const allowPartial = Boolean(context && context.allowPartial);
    if (!allowPartial) {
      if (nonNullCount !== expectedLen) return null;
      return { order: normalized };
    }
    if (nonNullCount === 0) return null;
    return { order: normalized };
  }

  /**
   * Prüft, ob eine Sortierung exakt 1 Tausch (Transposition von 2 Positionen) von der wahren Reihenfolge abweicht.
   * @param {Array<string | null>} order
   * @param {string[]} trueOrderIds
   * @returns {boolean}
   */
  function isSingleSkalenSwap(order, trueOrderIds) {
    if (!Array.isArray(order) || !Array.isArray(trueOrderIds)) return false;
    if (order.length !== trueOrderIds.length || order.length < 2) return false;
    const mismatchIndices = [];
    for (let i = 0; i < order.length; i += 1) {
      if (!order[i]) return false;
      if (order[i] !== trueOrderIds[i]) {
        mismatchIndices.push(i);
      }
    }
    if (mismatchIndices.length !== 2) return false;
    const [a, b] = mismatchIndices;
    return order[a] === trueOrderIds[b] && order[b] === trueOrderIds[a];
  }

  /**
   * Wertet eine „Skalen-Ranking“-Runde aus:
   * - Echte Reihenfolge aufsteigend nach geheimer Zahl (1–10)
   * - Sortier-Punkte zählen NUR auf den fremden Antworten (ohne eigenen Anker):
   *   100 % = +3 | >= 70 % (oder bei 3–4 Karten: max. 1 Tausch daneben) = +2 | >= 50 % = +1 | darunter = 0
   * - Anti-Troll-Strafe (-1 Pkt., ab 4 Spielern): Alle anderen platzieren die Antwort falsch UND
   *   durchschnittliche Positionsabweichung >= 2 Plätze -> Autor erhält -1 Pkt.
   *
   * @param {{
   *   participants: Array<{ id: string; name?: string; avatarColor?: string; score?: number }>;
   *   numberByPlayerId: Record<string, number>;
   *   phase1ByPlayerId: Record<string, any>;
   *   secretCards: Array<{ id: string; text: string; authorId: string; secretNumber: number; autoSubmitted?: boolean }>;
   *   sortSubmissionsByPlayerId: Record<string, any>;
   *   lowLabel?: string;
   *   highLabel?: string;
   * }} params
   * @returns {import('./types').SkalenRankingRevealData}
   */
  function evaluateSkalenRankingRound(params) {
    const cfg = getSkalenRankingConfig();
    const participants = Array.isArray(params && params.participants)
      ? params.participants
      : [];
    const numberByPlayerId =
      params && params.numberByPlayerId && typeof params.numberByPlayerId === 'object'
        ? params.numberByPlayerId
        : {};
    const phase1Map =
      params && params.phase1ByPlayerId && typeof params.phase1ByPlayerId === 'object'
        ? params.phase1ByPlayerId
        : {};
    const secretCards = Array.isArray(params && params.secretCards)
      ? params.secretCards
      : [];
    const sortMap =
      params && params.sortSubmissionsByPlayerId && typeof params.sortSubmissionsByPlayerId === 'object'
        ? params.sortSubmissionsByPlayerId
        : {};
    const labels = normalizeSkalenRankingLabels(params);

    const participantCount = participants.length;
    const submittedAnswersCount = secretCards.length;
    const notEnoughAnswersFallback = submittedAnswersCount < 2;

    const sortedTrueCards = secretCards
      .slice()
      .sort((a, b) => (Number(a.secretNumber) || 0) - (Number(b.secretNumber) || 0));
    const trueOrderIds = sortedTrueCards.map((c) => c.id);
    const trueIndexByCardId = {};
    const cardByAuthorId = {};
    sortedTrueCards.forEach((c, idx) => {
      trueIndexByCardId[c.id] = idx;
      cardByAuthorId[c.authorId] = c;
    });

    const resultsByPlayerId = {};
    const scoreDeltas = {};

    if (notEnoughAnswersFallback) {
      const trueOrder = sortedTrueCards.map((c, idx) => ({
        id: c.id,
        text: c.text,
        authorId: c.authorId,
        secretNumber: c.secretNumber,
        truePosition: idx,
        autoSubmitted: Boolean(c.autoSubmitted),
        isTrollPenalty: false,
        avgDeviation: null,
        wrongRatersCount: 0,
        totalRatersCount: 0,
      }));
      participants.forEach((p) => {
        const p1 = phase1Map[p.id];
        const ownCard = cardByAuthorId[p.id] || null;
        resultsByPlayerId[p.id] = {
          playerId: p.id,
          secretNumber:
            typeof numberByPlayerId[p.id] === 'number' ? numberByPlayerId[p.id] : null,
          submittedInput: Boolean((p1 && p1.submitted) || ownCard),
          autoSubmittedInput: Boolean((p1 && p1.autoSubmitted) || (ownCard && ownCard.autoSubmitted)),
          submittedText: (p1 && p1.text) || (ownCard && ownCard.text) || '',
          submittedSort: false,
          autoSubmittedSort: false,
          sortedOrder: [],
          correctForeignCount: 0,
          totalForeignCount: 0,
          accuracyPct: 0,
          usedSingleSwapRule: false,
          sortPoints: 0,
          isTrollPenalty: false,
          trollPenaltyPoints: 0,
          pointsDelta: 0,
        };
        scoreDeltas[p.id] = 0;
      });
      return {
        formatId: 'skalen_ranking',
        participantCount,
        submittedAnswersCount,
        notEnoughAnswersFallback: true,
        lowLabel: labels.lowLabel,
        highLabel: labels.highLabel,
        trueOrder,
        trollAuthorIds: [],
        resultsByPlayerId,
        scoreDeltas,
      };
    }

    const activeAuthorIds = sortedTrueCards.map((c) => c.authorId);
    const totalCards = sortedTrueCards.length;
    const totalForeignCount = totalCards - 1;
    const EPS = 1e-9;

    const sortedOrderByPid = {};
    const sortEvalByPid = {};

    activeAuthorIds.forEach((pid) => {
      const rawEntry = sortMap[pid];
      const rawPayload = extractSubmissionPayload(rawEntry);
      const valid = validateSkalenRankingSortSubmission(rawPayload, {
        cardIds: trueOrderIds,
        allowPartial: true,
      });
      const autoSubmittedSort = Boolean(rawEntry && rawEntry.autoSubmitted);
      const ownCard = cardByAuthorId[pid];
      const ownCardId = ownCard ? ownCard.id : null;

      if (!valid) {
        sortedOrderByPid[pid] = [];
        sortEvalByPid[pid] = {
          submittedSort: false,
          autoSubmittedSort: false,
          sortedOrder: [],
          correctForeignCount: 0,
          accuracyPct: 0,
          usedSingleSwapRule: false,
          sortPoints: 0,
        };
        return;
      }

      const order = valid.order;
      sortedOrderByPid[pid] = order;

      let correctForeignCount = 0;
      for (let i = 0; i < totalCards; i += 1) {
        if (order[i] && order[i] === trueOrderIds[i] && order[i] !== ownCardId) {
          correctForeignCount += 1;
        }
      }

      const ratio = totalForeignCount > 0 ? correctForeignCount / totalForeignCount : 0;
      const accuracyPct = Math.round(ratio * 1000) / 10;
      const singleSwap =
        (totalCards === 3 || totalCards === 4) && isSingleSkalenSwap(order, trueOrderIds);

      let sortPoints = 0;
      let usedSingleSwapRule = false;

      if (correctForeignCount === totalForeignCount) {
        sortPoints = cfg.points100Pct || 3;
      } else if (ratio >= 0.7 - EPS || singleSwap) {
        sortPoints = cfg.points70Pct || 2;
        usedSingleSwapRule = singleSwap && ratio < 0.7 - EPS;
      } else if (ratio >= 0.5 - EPS) {
        sortPoints = cfg.points50Pct || 1;
      }

      sortEvalByPid[pid] = {
        submittedSort: true,
        autoSubmittedSort,
        sortedOrder: order,
        correctForeignCount,
        accuracyPct,
        usedSingleSwapRule,
        sortPoints,
      };
    });

    // Anti-Troll-Strafe (-1 Punkt, ab 4 Spielern)
    const minPlayersAnti = cfg.minPlayersForAntiTroll || 4;
    const minAvgDev = cfg.minAvgDeviationForAntiTroll || 2;
    const trollAuthorSet = new Set();

    const trueOrder = sortedTrueCards.map((c, truePos) => {
      const otherActiveAuthors = activeAuthorIds.filter((aid) => aid !== c.authorId);
      const deviations = [];
      let wrongRatersCount = 0;

      otherActiveAuthors.forEach((raterId) => {
        const order = sortedOrderByPid[raterId];
        if (!Array.isArray(order) || order.length !== totalCards) return;
        const placedIdx = order.indexOf(c.id);
        if (placedIdx === -1) return;
        const dev = Math.abs(placedIdx - truePos);
        deviations.push(dev);
        if (dev > 0) {
          wrongRatersCount += 1;
        }
      });

      const totalRatersCount = deviations.length;
      const avgDeviation =
        totalRatersCount > 0
          ? Math.round((deviations.reduce((a, b) => a + b, 0) / totalRatersCount) * 100) / 100
          : null;

      const isTrollPenalty =
        participantCount >= minPlayersAnti &&
        otherActiveAuthors.length >= 2 &&
        totalRatersCount === otherActiveAuthors.length &&
        wrongRatersCount === totalRatersCount &&
        avgDeviation !== null &&
        avgDeviation >= minAvgDev - EPS;

      if (isTrollPenalty) {
        trollAuthorSet.add(c.authorId);
      }

      return {
        id: c.id,
        text: c.text,
        authorId: c.authorId,
        secretNumber: c.secretNumber,
        truePosition: truePos,
        autoSubmitted: Boolean(c.autoSubmitted),
        isTrollPenalty,
        avgDeviation,
        wrongRatersCount,
        totalRatersCount,
      };
    });

    const trollPenaltyVal =
      typeof cfg.trollPenaltyPoints === 'number' ? cfg.trollPenaltyPoints : -1;

    participants.forEach((p) => {
      const pid = p.id;
      const p1 = phase1Map[pid];
      const ownCard = cardByAuthorId[pid] || null;
      const evalRec = sortEvalByPid[pid];
      const isTrollPenalty = trollAuthorSet.has(pid);
      const trollPenaltyPoints = isTrollPenalty ? trollPenaltyVal : 0;
      const sortPoints = evalRec ? evalRec.sortPoints : 0;
      const pointsDelta = sortPoints + trollPenaltyPoints;

      resultsByPlayerId[pid] = {
        playerId: pid,
        secretNumber:
          typeof numberByPlayerId[pid] === 'number' ? numberByPlayerId[pid] : null,
        submittedInput: Boolean((p1 && p1.submitted) || ownCard),
        autoSubmittedInput: Boolean((p1 && p1.autoSubmitted) || (ownCard && ownCard.autoSubmitted)),
        submittedText: (p1 && p1.text) || (ownCard && ownCard.text) || '',
        submittedSort: Boolean(evalRec && evalRec.submittedSort),
        autoSubmittedSort: Boolean(evalRec && evalRec.autoSubmittedSort),
        sortedOrder: evalRec ? evalRec.sortedOrder : [],
        correctForeignCount: evalRec ? evalRec.correctForeignCount : 0,
        totalForeignCount: evalRec ? totalForeignCount : 0,
        accuracyPct: evalRec ? evalRec.accuracyPct : 0,
        usedSingleSwapRule: Boolean(evalRec && evalRec.usedSingleSwapRule),
        sortPoints,
        isTrollPenalty,
        trollPenaltyPoints,
        pointsDelta,
      };
      scoreDeltas[pid] = pointsDelta;
    });

    return {
      formatId: 'skalen_ranking',
      participantCount,
      submittedAnswersCount,
      notEnoughAnswersFallback: false,
      lowLabel: labels.lowLabel,
      highLabel: labels.highLabel,
      trueOrder,
      trollAuthorIds: Array.from(trollAuthorSet),
      resultsByPlayerId,
      scoreDeltas,
    };
  }

  /**
   * Rechnet gesammelte Block-Punkte aus einem Spotlight-Modus-Block
   * (Nischen-Top-3 Spotlight / Der Doppelgänger über N Unterrunden)
   * per Olympia-Regel fair in Match-Punkte um:
   * - Platz 1: +6 Punkte
   * - Platz 2: +4 Punkte
   * - Platz 3: +2 Punkte
   * - Alle übrigen Spieler (Platz 4+): +1 Punkt
   *
   * @param {Array<{ id: string }>} participants
   * @param {Record<string, number>} blockPointsByPlayerId
   */
  function computeSpotlightBlockAwards(participants, blockPointsByPlayerId) {
    const list = Array.isArray(participants) ? participants : [];
    const ptsMap =
      blockPointsByPlayerId && typeof blockPointsByPlayerId === 'object'
        ? blockPointsByPlayerId
        : {};
    const ranked = list
      .map((p) => ({
        playerId: p.id,
        blockPoints: Math.round(Number(ptsMap[p.id]) || 0),
      }))
      .sort((a, b) => b.blockPoints - a.blockPoints);

    const rankByPlayerId = {};
    let lastPts = null;
    let lastRank = 1;
    ranked.forEach((entry, idx) => {
      const tied = lastPts !== null && entry.blockPoints === lastPts;
      const rank = idx === 0 ? 1 : tied ? lastRank : idx + 1;
      rankByPlayerId[entry.playerId] = rank;
      if (!tied) {
        lastPts = entry.blockPoints;
        lastRank = rank;
      }
    });

    const matchDeltas = {};
    ranked.forEach((entry) => {
      const rank = rankByPlayerId[entry.playerId] || 4;
      if (rank === 1) matchDeltas[entry.playerId] = 6;
      else if (rank === 2) matchDeltas[entry.playerId] = 4;
      else if (rank === 3) matchDeltas[entry.playerId] = 2;
      else matchDeltas[entry.playerId] = 1;
    });

    return {
      rankByPlayerId,
      matchDeltas,
      blockPointsByPlayerId: { ...ptsMap },
    };
  }

  App.PlayLogic = {
    createDefaultSourceByFormat,
    createInitialPlayState,
    getActiveSource,
    shuffleList,
    getEligibleCards,
    buildShuffledDeck,
    clearPlayedCardsForFormat,
    countCustomCardsForFormat,
    createCustomCard,
    addCustomCard,
    setSelectedFormat,
    setSourceForActiveFormat,
    setSelectedVibe,
    setSelectedTop3Deck,
    setRoundCount,
    formatCountdown,
    clampRoundTimerSeconds,
    clampPleaTimerSeconds,
    OVERRATED_CAMP_ORDER,
    getOverratedCampMeta,
    validateOverratedMainSubmission,
    validateOverratedSpeakerSubmission,
    validateOverratedPleaReadySubmission,
    getOverratedPleaMajorityThreshold,
    validateOverratedJurySubmission,
    validateOverratedTiebreakSubmission,
    computeOverratedPercentages,
    analyzeOverratedMainVote,
    resolveOverratedSpeakerVote,
    evaluateOverratedJuryVote,
    evaluateOverratedTiebreak,
    finalizeOverratedRound,
    normalizeTop3Text,
    normalizeTop3Key,
    inspectTop3Entries,
    sanitizeTop3AutoSubmitEntries,
    validateTop3InputSubmission,
    validateTop3GuessSubmission,
    validateTop3ReviewSubmission,
    pickFairSpotlightPlayer,
    buildTop3GuessPool,
    collectTop3UnmatchedGroups,
    evaluateTop3Round,
    buildTop3QuickVotePool,
    validateTop3QuickVoteSubmission,
    evaluateTop3QuickVoteRound,
    buildTop3GroupRankingPool,
    getTop3GroupForeignPool,
    validateTop3GroupVoteSubmission,
    evaluateTop3GroupRankingRound,
    getFinaleConfig,
    getAllInThreshold,
    getAllInMaxWager,
    validateAllInWagerSubmission,
    evaluateAllInWagers,
    validateRiskLadderStageSubmission,
    validateRiskLadderDecisionSubmission,
    validateRiskLadderJurySubmission,
    evaluateRiskLadderStage,
    evaluateRiskLadderShowdownJury,
    selectGrandDuelMatchup,
    validateGrandDuelJurySubmission,
    computeGrandDuelPoints,
    evaluateGrandDuel,
    getGrenzeConfig,
    parseGrenzeNumberInput,
    normalizeGrenzeScale,
    formatGrenzeNumber,
    formatGrenzeValue,
    getGrenzeScalePercent,
    validateGrenzeZiehenSubmission,
    evaluateGrenzeZiehenRound,
    getAdvocatusConfig,
    clampAdvocatusPrepSeconds,
    clampAdvocatusSpeechSeconds,
    clampAdvocatusVoteSeconds,
    getAdvocatusRatingScale,
    getAdvocatusRatingMeta,
    validateAdvocatusVoteSubmission,
    roundAdvocatusAverage,
    formatAdvocatusAverage,
    evaluateAdvocatusTurn,
    isSpeakerActionAllowed,
    buildAdvocatusRoundReveal,
    getEntwederOderScoringRule,
    validateEntwederOderSubmission,
    formatEntwederOderEstimateExplanation,
    evaluateEntwederOderRound,
    getBidaConfig,
    validateBidaSubmission,
    evaluateBidaRound,
    detectPatt,
    getPattVoteSeconds,
    validatePattSubmission,
    getPattFirstVotes,
    evaluatePattRound,
    validateMultiplayerSubmission,
    evaluateMultiplayerRound,
    buildRankedScoreboard,
    getEntwederOderRevealMsPerVote,
    getDoppelgaengerConfig,
    formatDoppelgaengerPrompt,
    normalizeDoppelgaengerText,
    normalizeDoppelgaengerKey,
    isDoppelgaengerTargetCollision,
    validateDoppelgaengerInputSubmission,
    buildDoppelgaengerVotePool,
    validateDoppelgaengerVoteSubmission,
    evaluateDoppelgaengerRound,
    computeSpotlightBlockAwards,
    getMatchMeConfig,
    normalizeMatchMeOption,
    normalizeMatchMeComparisonKey,
    computeMatchMeLevenshtein,
    resolveMatchMeInputToPool,
    normalizeMatchMeOptionsPool,
    validateMatchMeStageSubmission,
    evaluateMatchMeStage,
    buildMatchMeRoundReveal,
    getBesteAntwortConfig,
    normalizeBesteAntwortText,
    validateBesteAntwortInputSubmission,
    validateBesteAntwortVoteSubmission,
    buildBesteAntwortShowcasePool,
    computeNumericMedian,
    evaluateBesteAntwortRound,
    getSkalenRankingConfig,
    normalizeSkalenRankingText,
    normalizeSkalenRankingLabels,
    assignUniqueSkalenNumbers,
    validateSkalenRankingInputSubmission,
    buildSkalenRankingSortPool,
    validateSkalenRankingSortSubmission,
    isSingleSkalenSwap,
    evaluateSkalenRankingRound,
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
