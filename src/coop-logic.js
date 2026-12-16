/**
 * Reine Spiellogik, Validatoren, Anti-Cheese-Filter und Auswertungen für den
 * 2. Grundmodus „Coop-Modus (Duo / 2er-Teams)“ (ohne DOM).
 */
(function (root) {
  'use strict';

  const App = (root.KonversationApp = root.KonversationApp || {});

  function getCD() {
    return App.CoopData || {};
  }

  function clamp(num, min, max) {
    return Math.max(min, Math.min(max, num));
  }

  function shuffleCopy(arr) {
    const out = (Array.isArray(arr) ? arr : []).slice();
    for (let i = out.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  function normalizeText(raw) {
    const trimmed = String(raw || '').trim();
    const ascii = trimmed
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/ä/g, 'ae')
      .replace(/ö/g, 'oe')
      .replace(/ü/g, 'ue')
      .replace(/ß/g, 'ss')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
    if (ascii) return ascii;
    // Emojis (z. B. 😂, ❤️) als gültige Antwort erhalten
    return trimmed.replace(/[\uFE0E\uFE0F\s]+/g, '');
  }

  function normalizeWordCompact(raw) {
    return normalizeText(raw).replace(/\s+/g, '');
  }

  /**
   * Standard-Levenshtein-Distanz für den Anti-Cheese-Filter bei Gedankenlesen.
   */
  function levenshteinDistance(a, b) {
    const s = String(a || '');
    const t = String(b || '');
    if (s === t) return 0;
    if (!s.length) return t.length;
    if (!t.length) return s.length;
    const prev = new Array(t.length + 1);
    const curr = new Array(t.length + 1);
    for (let j = 0; j <= t.length; j += 1) prev[j] = j;
    for (let i = 1; i <= s.length; i += 1) {
      curr[0] = i;
      for (let j = 1; j <= t.length; j += 1) {
        const cost = s[i - 1] === t[j - 1] ? 0 : 1;
        curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      }
      for (let j = 0; j <= t.length; j += 1) prev[j] = curr[j];
    }
    return prev[t.length];
  }

  /**
   * Prüft ein Wort bei „Gedankenlesen“ gegen den Startbegriff und bereits genutzte Wörter.
   * Blockt:
   * - Leere / zu kurze Wörter (< 2 Zeichen)
   * - Exakte Übereinstimmung mit Startbegriff oder Vorstufen-Wörtern
   * - Billige Abwandlungen / Kürzungen (Levenshtein <= 2 oder >= 75 % Präfix-/Substring-Überlappung)
   * Erlaubt:
   * - Echte eigenständige Assoziationen wie „Kind“ (4) bei „Kindheit“ (8) → 50 % < 75 % und Distanz 4 > 2.
   */
  function validateGedankenlesenWord(rawInput, promptWord, priorWords) {
    const display = String(rawInput || '').trim().replace(/\s+/g, ' ');
    const compact = normalizeWordCompact(display);
    if (!compact || compact.length < 2) {
      return { ok: false, reason: 'Bitte gib ein echtes Wort mit mindestens 2 Buchstaben ein.' };
    }

    const checks = [];
    if (promptWord) {
      checks.push({ label: 'Startbegriff', raw: promptWord, compact: normalizeWordCompact(promptWord) });
    }
    (Array.isArray(priorWords) ? priorWords : []).forEach((w) => {
      const c = normalizeWordCompact(w);
      if (c) checks.push({ label: 'Vorheriges Wort', raw: w, compact: c });
    });

    for (let i = 0; i < checks.length; i += 1) {
      const ref = checks[i];
      if (!ref.compact) continue;
      if (compact === ref.compact) {
        return {
          ok: false,
          reason:
            ref.label === 'Startbegriff'
              ? `Der Startbegriff „${ref.raw}“ darf nicht selbst eingegeben werden.`
              : `„${ref.raw}“ wurde in einer vorherigen Stufe schon verwendet.`,
        };
      }

      const maxLen = Math.max(compact.length, ref.compact.length);
      const minLen = Math.min(compact.length, ref.compact.length);
      const dist = levenshteinDistance(compact, ref.compact);

      // Levenshtein <= 2 (bei kurzen Wörtern <= 1, damit z. B. „Eis“ vs „See“ erlaubt bleibt)
      const distLimit = maxLen <= 4 ? 1 : 2;
      if (dist <= distLimit) {
        return {
          ok: false,
          reason:
            ref.label === 'Startbegriff'
              ? `Zu nah am Startbegriff „${ref.raw}“ – such eine echte Assoziation!`
              : `Zu nah am bisherigen Wort „${ref.raw}“ – denk eine Stufe weiter!`,
        };
      }

      // Billige Kürzung / Verlängerung (z. B. „Urlau“ / „Urlaube“ / „Kindhei“) >= 75 % Überlappung
      const isContained = compact.includes(ref.compact) || ref.compact.includes(compact);
      if (isContained && minLen / maxLen >= 0.75) {
        return {
          ok: false,
          reason:
            ref.label === 'Startbegriff'
              ? `Keine bloße Abwandlung von „${ref.raw}“ – such ein eigenes Wort!`
              : `Keine bloße Abwandlung von „${ref.raw}“ – such einen neuen Begriff!`,
        };
      }
    }

    return { ok: true, display, normalized: compact };
  }

  /* ===== Default-Settings & 2er-Team-Verwaltung ===== */

  function createDefaultCoopSettings() {
    const CD = getCD();
    const allModeIds = Array.isArray(CD.COOP_MODES)
      ? CD.COOP_MODES.map((m) => m.id)
      : ['duo_wer_eher', 'duo_partner_quiz', 'duo_gedankenlesen', 'duo_arbeitsteilung'];
    return {
      preset: 'relaxed',
      modeType: 'mixed', // 'mixed' | 'single'
      selectedModes: allModeIds.slice(),
      singleMode: allModeIds[0],
      blockCount: 6,
      subRoundsPerMode: 2,
      roundTimerSeconds: 45,
      assignments: {}, // playerId -> duoTeamId
      teamNames: {}, // duoTeamId -> optional custom name
    };
  }

  function normalizeCoopSettings(raw) {
    const defaults = createDefaultCoopSettings();
    const s = raw && typeof raw === 'object' ? raw : {};
    const CD = getCD();
    const allModeIds = Array.isArray(CD.COOP_MODES)
      ? CD.COOP_MODES.map((m) => m.id)
      : defaults.selectedModes;
    const validSelected = Array.isArray(s.selectedModes)
      ? s.selectedModes.filter((id) => allModeIds.includes(id))
      : defaults.selectedModes;
    return {
      ...defaults,
      ...s,
      modeType: s.modeType === 'single' ? 'single' : 'mixed',
      selectedModes: validSelected.length > 0 ? validSelected : allModeIds.slice(),
      singleMode: allModeIds.includes(s.singleMode) ? s.singleMode : allModeIds[0],
      blockCount: clamp(Math.round(Number(s.blockCount) || defaults.blockCount), 1, 12),
      subRoundsPerMode: clamp(Math.round(Number(s.subRoundsPerMode) || defaults.subRoundsPerMode), 1, 4),
      roundTimerSeconds: clamp(
        Math.round(Number(s.roundTimerSeconds) || defaults.roundTimerSeconds),
        10,
        180
      ),
      assignments: s.assignments && typeof s.assignments === 'object' ? { ...s.assignments } : {},
      teamNames: s.teamNames && typeof s.teamNames === 'object' ? { ...s.teamNames } : {},
    };
  }

  /**
   * Baut alle sichtbaren 2er-Team-Slots und listet nicht zugewiesene Spieler auf.
   * Wichtig: Spieler werden NICHT stillschweigend auto-zugewiesen, damit die Start-Sperre
   * („erst starten, wenn alle in einem 2er-Team sind“) sauber greift.
   */
  function getDuoTeamRoster(players, coopSettings) {
    const CD = getCD();
    const defs = CD.DUO_TEAM_DEFINITIONS || [
      { id: 'duo_1', name: 'Duo 1', shortName: 'Duo 1', badge: '1', color: 'coral' },
      { id: 'duo_2', name: 'Duo 2', shortName: 'Duo 2', badge: '2', color: 'indigo' },
    ];
    const cs = normalizeCoopSettings(coopSettings);
    const list = Array.isArray(players) ? players.filter((p) => p && p.id) : [];
    const playerIdsSet = new Set(list.map((p) => p.id));

    // Anzahl sichtbarer Team-Slots: mindestens 1 (bei 2 Spielern) bzw. ceil(N/2), mind. 2 bei >= 3 Spielern, max 6
    const assignedSlotIndices = [];
    Object.keys(cs.assignments).forEach((pid) => {
      if (!playerIdsSet.has(pid)) return;
      const idx = defs.findIndex((d) => d.id === cs.assignments[pid]);
      if (idx >= 0) assignedSlotIndices.push(idx);
    });
    const maxAssignedIdx = assignedSlotIndices.length ? Math.max(...assignedSlotIndices) + 1 : 0;
    const minSlots = list.length <= 2 ? 1 : Math.ceil(list.length / 2);
    const slotCount = clamp(Math.max(minSlots, maxAssignedIdx, list.length >= 3 ? 2 : 1), 1, defs.length);

    const teams = Array.from({ length: slotCount }, (_, i) => {
      const def = defs[i];
      const customName = cs.teamNames[def.id] ? String(cs.teamNames[def.id]).trim() : '';
      return {
        id: def.id,
        defaultName: def.name,
        name: customName || def.name,
        shortName: customName || def.shortName,
        badge: def.badge,
        color: def.color,
        playerIds: [],
        score: 0,
      };
    });

    const teamMap = {};
    teams.forEach((t) => {
      teamMap[t.id] = t;
    });

    const unassignedPlayerIds = [];
    list.forEach((p) => {
      const tid = cs.assignments[p.id];
      const target = tid && teamMap[tid];
      if (target && target.playerIds.length < 2) {
        target.playerIds.push(p.id);
      } else {
        unassignedPlayerIds.push(p.id);
      }
    });

    return {
      teams,
      activeTeams: teams.filter((t) => t.playerIds.length > 0),
      completeTeams: teams.filter((t) => t.playerIds.length === 2),
      incompleteTeams: teams.filter((t) => t.playerIds.length === 1),
      unassignedPlayerIds,
    };
  }

  /**
   * Strenge Start-Validierung laut Nutzer-Anforderung:
   * - Mindestens 2 Spieler
   * - Gerade Spieleranzahl
   * - ALLE Spieler in der Lobby müssen in einem vollständigen 2er-Team sein
   */
  function validateCoopStart(players, coopSettings) {
    const list = Array.isArray(players) ? players.filter((p) => p && p.id) : [];
    const cs = normalizeCoopSettings(coopSettings);
    const roster = getDuoTeamRoster(list, cs);

    if (list.length < 2) {
      return {
        ok: false,
        message: 'Mindestens 2 Spieler (1 Duo) benötigt.',
        roster,
      };
    }
    if (list.length % 2 !== 0) {
      return {
        ok: false,
        message: `Nur mit gerader Spielerzahl spielbar (aktuell ${list.length}).`,
        roster,
      };
    }
    if (roster.unassignedPlayerIds.length > 0) {
      const n = roster.unassignedPlayerIds.length;
      return {
        ok: false,
        message:
          n === 1
            ? '1 Spieler ist noch keinem 2er-Team zugeteilt.'
            : `${n} Spieler sind noch keinem 2er-Team zugeteilt.`,
        roster,
      };
    }
    if (roster.incompleteTeams.length > 0) {
      return {
        ok: false,
        message: 'Alle aktiven Teams müssen genau 2 Spieler haben.',
        roster,
      };
    }
    if (roster.completeTeams.length < 1) {
      return {
        ok: false,
        message: 'Mindestens ein vollständiges 2er-Team nötig.',
        roster,
      };
    }
    const activeModes = cs.modeType === 'single' ? [cs.singleMode] : cs.selectedModes;
    if (!activeModes || activeModes.length === 0) {
      return {
        ok: false,
        message: 'Bitte mindestens einen Duo-Modus auswählen.',
        roster,
      };
    }
    return {
      ok: true,
      message:
        roster.completeTeams.length === 1
          ? '1 Duo startklar (Highscore-Modus)'
          : `${roster.completeTeams.length} Duos startklar`,
      roster,
    };
  }

  /**
   * Mischt alle Spieler zufällig in 2er-Teams.
   * Bei ungerader Zahl bleibt die letzte Person ohne Team (Start-Sperre greift).
   */
  function shuffleDuoAssignments(players) {
    const CD = getCD();
    const defs = CD.DUO_TEAM_DEFINITIONS || [];
    const shuffled = shuffleCopy((Array.isArray(players) ? players : []).filter((p) => p && p.id));
    const assignments = {};
    const pairCount = Math.min(defs.length, Math.floor(shuffled.length / 2));
    for (let i = 0; i < pairCount; i += 1) {
      const teamId = defs[i].id;
      assignments[shuffled[i * 2].id] = teamId;
      assignments[shuffled[i * 2 + 1].id] = teamId;
    }
    return assignments;
  }

  /* ===== Spielplan / Rotation ===== */

  function buildCoopSchedule(coopSettings) {
    const CD = getCD();
    const cs = normalizeCoopSettings(coopSettings);
    const activeModes = cs.modeType === 'single' ? [cs.singleMode] : cs.selectedModes.slice();
    const blockTotal = cs.blockCount;

    // Balancierte zufällige Reihenfolge der Blöcke
    const blocks = [];
    while (blocks.length < blockTotal) {
      const batch = shuffleCopy(activeModes);
      // Verhindere doppelten Modus direkt hintereinander an Blockgrenzen
      if (blocks.length > 0 && batch.length > 1 && batch[0] === blocks[blocks.length - 1]) {
        const swap = batch[0];
        batch[0] = batch[1];
        batch[1] = swap;
      }
      for (let i = 0; i < batch.length && blocks.length < blockTotal; i += 1) {
        blocks.push(batch[i]);
      }
    }

    // Karten-Stapel je Modus vorbereiten (ohne Wiederholung bis Deck leer)
    const deckPools = {};
    activeModes.forEach((modeId) => {
      const baseDeck = CD.getDeckForCoopMode ? CD.getDeckForCoopMode(modeId) : [];
      deckPools[modeId] = shuffleCopy(baseDeck);
    });

    function drawCard(modeId) {
      if (!deckPools[modeId] || deckPools[modeId].length === 0) {
        const baseDeck = CD.getDeckForCoopMode ? CD.getDeckForCoopMode(modeId) : [];
        deckPools[modeId] = shuffleCopy(baseDeck);
      }
      return deckPools[modeId].shift() || null;
    }

    const schedule = [];
    blocks.forEach((modeId, blockIndex) => {
      // Unterrunden-Anzahl je Modus:
      // - duo_partner_quiz: immer gerade (mind. 2), damit Partner A & B gleich oft im Fokus sind, und immer frische Frage!
      // - duo_gedankenlesen: 1 Karte pro Block (hat intern 3 Annäherungs-Stufen!)
      // - duo_wer_eher & duo_arbeitsteilung: cs.subRoundsPerMode
      let subTotal = cs.subRoundsPerMode;
      if (modeId === 'duo_partner_quiz') {
        subTotal = Math.max(2, subTotal % 2 === 0 ? subTotal : subTotal + 1);
      } else if (modeId === 'duo_gedankenlesen') {
        subTotal = Math.max(1, Math.min(2, subTotal >= 3 ? 2 : 1));
      }

      for (let subIndex = 0; subIndex < subTotal; subIndex += 1) {
        const card = drawCard(modeId);
        schedule.push({
          blockIndex,
          blockTotal,
          subRoundIndex: subIndex,
          subRoundTotal: subTotal,
          modeId,
          card,
          // Bei Partner-Quiz wechselt Fokus: 0 = Partner A (links), 1 = Partner B (rechts)
          focusSlot: modeId === 'duo_partner_quiz' ? subIndex % 2 : null,
        });
      }
    });

    return schedule;
  }

  /* ===== Auswertungs-Funktionen für die 4 Duo-Modi ===== */

  /**
   * Modus 1: Wer von uns beiden?
   * - Spieler A steht immer links (index 0), Spieler B immer rechts (index 1).
   * - Beide können nur `pA.id` oder `pB.id` wählen.
   * - Match = +2 Team-Punkte, Mismatch/Timeout = 0 (kein -1).
   */
  function evaluateWerEher(teams, submissionsByPlayerId) {
    const subs = submissionsByPlayerId || {};
    const ptsMatch = (getCD().COOP_CONFIG && getCD().COOP_CONFIG.werEherMatchPoints) || 2;
    const results = (Array.isArray(teams) ? teams : []).map((team) => {
      const leftId = team.playerIds[0] || null;
      const rightId = team.playerIds[1] || null;
      const leftPick = leftId && subs[leftId] && subs[leftId].pick ? subs[leftId].pick : null;
      const rightPick = rightId && subs[rightId] && subs[rightId].pick ? subs[rightId].pick : null;
      const validLeft = leftPick === leftId || leftPick === rightId ? leftPick : null;
      const validRight = rightPick === leftId || rightPick === rightId ? rightPick : null;
      const matched = Boolean(validLeft && validRight && validLeft === validRight);
      const points = matched ? ptsMatch : 0;
      return {
        teamId: team.id,
        leftPlayerId: leftId,
        rightPlayerId: rightId,
        leftPick: validLeft,
        rightPick: validRight,
        matched,
        points,
      };
    });
    return results;
  }

  /**
   * Modus 2: Wie gut kennst du deinen Partner?
   * - focusSlot: 0 (Partner A antwortet über sich, B rät) oder 1 (Partner B antwortet, A rät).
   * - Exakter normalisierter Match = automatisch +2.
   * - Host-Override oder Gruppen-Vote (`approvedByTeamId[teamId] === true`) = +2.
   */
  function evaluatePartnerQuiz(teams, submissionsByPlayerId, focusSlot, approvedByTeamId) {
    const subs = submissionsByPlayerId || {};
    const approvedMap = approvedByTeamId || {};
    const ptsMatch = (getCD().COOP_CONFIG && getCD().COOP_CONFIG.partnerQuizMatchPoints) || 2;
    const slot = focusSlot === 1 ? 1 : 0;

    return (Array.isArray(teams) ? teams : []).map((team) => {
      const subjectId = team.playerIds[slot] || team.playerIds[0] || null;
      const guesserId = team.playerIds[slot === 0 ? 1 : 0] || null;
      const subjectText =
        subjectId && subs[subjectId] && typeof subs[subjectId].text === 'string'
          ? subs[subjectId].text.trim()
          : '';
      const guesserText =
        guesserId && subs[guesserId] && typeof subs[guesserId].text === 'string'
          ? subs[guesserId].text.trim()
          : '';
      const normSub = normalizeText(subjectText);
      const normGuess = normalizeText(guesserText);
      const autoMatched = Boolean(normSub && normGuess && normSub === normGuess);
      const manuallyApproved = Boolean(approvedMap[team.id]);
      const matched = autoMatched || manuallyApproved;
      return {
        teamId: team.id,
        subjectId,
        guesserId,
        subjectText,
        guesserText,
        autoMatched,
        manuallyApproved,
        matched,
        points: matched ? ptsMatch : 0,
      };
    });
  }

  /**
   * Modus 3: Gedankenlesen (3-Stufen-Annäherung)
   * - Stufe 1: +3, Stufe 2: +2, Stufe 3: +1, sonst 0.
   * - Bereits gelöste Duos behalten ihre Stufe & Punkte.
   */
  function evaluateGedankenlesenStage(teams, stageNumber, stageSubsByPlayerId, prevHistoryByTeamId, solvedByTeamId) {
    const subs = stageSubsByPlayerId || {};
    const cfgPoints = (getCD().COOP_CONFIG && getCD().COOP_CONFIG.gedankenlesenPointsByStage) || {
      1: 3,
      2: 2,
      3: 1,
    };
    const stagePts = cfgPoints[stageNumber] || 1;
    const nextHistory = {};
    const nextSolved = { ...(solvedByTeamId || {}) };
    const newlySolvedTeamIds = [];

    (Array.isArray(teams) ? teams : []).forEach((team) => {
      const prevHist = Array.isArray(prevHistoryByTeamId && prevHistoryByTeamId[team.id])
        ? prevHistoryByTeamId[team.id].slice()
        : [];
      if (nextSolved[team.id]) {
        nextHistory[team.id] = prevHist;
        return;
      }
      const pA = team.playerIds[0] || null;
      const pB = team.playerIds[1] || null;
      const wordA = pA && subs[pA] && typeof subs[pA].word === 'string' ? subs[pA].word.trim() : '';
      const wordB = pB && subs[pB] && typeof subs[pB].word === 'string' ? subs[pB].word.trim() : '';
      const normA = normalizeWordCompact(wordA);
      const normB = normalizeWordCompact(wordB);
      const matched = Boolean(normA && normB && normA === normB);

      prevHist.push({
        stage: stageNumber,
        leftPlayerId: pA,
        rightPlayerId: pB,
        leftWord: wordA,
        rightWord: wordB,
        matched,
      });
      nextHistory[team.id] = prevHist;

      if (matched) {
        nextSolved[team.id] = {
          stage: stageNumber,
          points: stagePts,
          word: wordA,
          viaOverride: false,
        };
        newlySolvedTeamIds.push(team.id);
      }
    });

    const allSolved = (Array.isArray(teams) ? teams : []).every((t) => Boolean(nextSolved[t.id]));
    return {
      historyByTeamId: nextHistory,
      solvedByTeamId: nextSolved,
      newlySolvedTeamIds,
      allSolved,
    };
  }

  /**
   * Modus 4: Blinde Arbeitsteilung
   * - +2 Team-Punkte NUR wenn sich beide ergänzen (einer wählt A, der andere B).
   * - Doppelwahl oder fehlende Abgabe = 0.
   */
  function evaluateArbeitsteilung(teams, submissionsByPlayerId) {
    const subs = submissionsByPlayerId || {};
    const ptsMatch = (getCD().COOP_CONFIG && getCD().COOP_CONFIG.arbeitsteilungMatchPoints) || 2;

    return (Array.isArray(teams) ? teams : []).map((team) => {
      const leftId = team.playerIds[0] || null;
      const rightId = team.playerIds[1] || null;
      const leftRole =
        leftId && subs[leftId] && (subs[leftId].role === 'A' || subs[leftId].role === 'B')
          ? subs[leftId].role
          : null;
      const rightRole =
        rightId && subs[rightId] && (subs[rightId].role === 'A' || subs[rightId].role === 'B')
          ? subs[rightId].role
          : null;
      const complementary = Boolean(leftRole && rightRole && leftRole !== rightRole);
      return {
        teamId: team.id,
        leftPlayerId: leftId,
        rightPlayerId: rightId,
        leftRole,
        rightRole,
        complementary,
        points: complementary ? ptsMatch : 0,
      };
    });
  }

  /* ===== Ranking ===== */

  function computeCoopStandings(teams) {
    const sorted = (Array.isArray(teams) ? teams : []).slice().sort((a, b) => {
      const diff = (Number(b.score) || 0) - (Number(a.score) || 0);
      if (diff !== 0) return diff;
      return String(a.id || '').localeCompare(String(b.id || ''));
    });
    let lastScore = null;
    let lastRank = 1;
    return sorted.map((team, idx) => {
      const sc = Number(team.score) || 0;
      const rank = idx === 0 ? 1 : sc === lastScore ? lastRank : idx + 1;
      lastScore = sc;
      lastRank = rank;
      return { ...team, score: sc, rank };
    });
  }

  App.CoopLogic = {
    normalizeText,
    normalizeWordCompact,
    levenshteinDistance,
    validateGedankenlesenWord,
    createDefaultCoopSettings,
    normalizeCoopSettings,
    getDuoTeamRoster,
    validateCoopStart,
    shuffleDuoAssignments,
    buildCoopSchedule,
    evaluateWerEher,
    evaluatePartnerQuiz,
    evaluateGedankenlesenStage,
    evaluateArbeitsteilung,
    computeCoopStandings,
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
