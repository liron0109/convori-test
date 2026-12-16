/**
 * Reine Spiellogik, Zustands-Helfer, Validatoren und Auswertungen für den
 * 3. Grundmodus „Team-Modus“ (ohne DOM, komplett Node-testbar).
 */
(function (root) {
  'use strict';

  const App = (root.KonversationApp = root.KonversationApp || {});

  function getTD() {
    return App.TeamData || {};
  }

  function clamp(num, min, max) {
    return Math.max(min, Math.min(max, num));
  }

  function normalizeSearchText(raw) {
    return String(raw || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/ä/g, 'ae')
      .replace(/ö/g, 'oe')
      .replace(/ü/g, 'ue')
      .replace(/ß/g, 'ss')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  }

  function createDefaultTeamSettings() {
    return {
      selectedGame: 'bieten_liefern', // 'bieten_liefern' | 'funkkontakt' | 'chip_ranking'
      teamCount: 2,
      assignments: {}, // playerId -> teamId
      bietenLiefern: {
        locationMode: 'online', // 'online' | 'vor_ort'
        enabledPacks: ['online_quiz', 'vor_ort_party', 'fussballplatz'],
        bidderParticipates: false,
        showCheckedToGuessersDelayed: false,
        directBidEntryInVorOrt: false,
        targetScoreTwoTeams: 10,
        roundCountThreeTeams: 9,
        finaleTurnSeconds: 9,
        finaleInstantElimination: true,
      },
      funkkontakt: {
        syncMode: 'simultaneous', // 'simultaneous' | 'sequential'
        roundCount: 6,
        bluffsPerTeam: 2,
        splitSentenceTwoWaysIn2v2: false,
        finaleLeadSecondsPerPoint: 5,
      },
      chipRanking: {
        roundCount: 6,
        betTimerSeconds: 15,
        startingChips: 10,
        locationMode: 'online', // 'online' | 'vor_ort'
        enableVorOrtZielwerfenFinale: false,
      },
    };
  }

  function getTargetTeamCount(players, teamSettings) {
    const ts = teamSettings || {};
    const gameId = ts.selectedGame || 'bieten_liefern';
    const playerLen = Array.isArray(players) ? players.length : 0;
    if (gameId === 'chip_ranking') return 3;
    if (gameId === 'bieten_liefern') {
      const requested = Math.round(Number(ts.teamCount) || 2);
      if (playerLen > 0 && playerLen < 3) return 2;
      return clamp(requested, 2, 3);
    }
    // funkkontakt: 2..6 Teams, max 3 Spieler pro Team
    const minNeededForCapacity = playerLen > 0 ? Math.max(2, Math.ceil(playerLen / 3)) : 2;
    const requested = Math.round(Number(ts.teamCount) || 2);
    return clamp(Math.max(requested, minNeededForCapacity), 2, 6);
  }

  /**
   * Baut ausgeglichene Teams auf Basis vorhandener Zuweisungen (`assignments`)
   * und verteilt neu beigetretene / nicht zugewiesene Spieler automatisch fair.
   */
  function buildTeamsFromPlayers(players, teamSettings) {
    const TD = getTD();
    const defs = TD.TEAM_DEFINITIONS || [
      { id: 'team_a', name: 'Team A', shortName: 'Team A', badge: 'A', color: 'coral' },
      { id: 'team_b', name: 'Team B', shortName: 'Team B', badge: 'B', color: 'indigo' },
      { id: 'team_c', name: 'Team C', shortName: 'Team C', badge: 'C', color: 'emerald' },
    ];
    const ts = teamSettings || {};
    const gameId = ts.selectedGame || 'bieten_liefern';
    const list = Array.isArray(players) ? players.filter((p) => p && p.id) : [];
    const teamCount = getTargetTeamCount(list, ts);
    const maxPerTeam = gameId === 'funkkontakt' ? 3 : 99;
    const startingChips =
      (ts.chipRanking && Number(ts.chipRanking.startingChips)) ||
      (TD.CHIP_RANKING_CONFIG && TD.CHIP_RANKING_CONFIG.startingChips) ||
      10;
    const defaultBluffs =
      (ts.funkkontakt && Number(ts.funkkontakt.bluffsPerTeam)) ||
      (TD.FUNKKONTAKT_CONFIG && TD.FUNKKONTAKT_CONFIG.defaultBluffsPerTeam) ||
      2;

    const teams = Array.from({ length: teamCount }, (_, i) => {
      const d = defs[i % defs.length];
      return {
        id: d.id,
        name: d.name,
        shortName: d.shortName,
        badge: d.badge,
        color: d.color,
        playerIds: [],
        score: 0,
        chips: startingChips,
        bluffsLeft: defaultBluffs,
      };
    });

    const teamMap = {};
    teams.forEach((t) => {
      teamMap[t.id] = t;
    });

    const assignments = (ts.assignments && typeof ts.assignments === 'object' ? ts.assignments : {});
    const unassigned = [];

    list.forEach((p) => {
      const targetId = assignments[p.id];
      const target = targetId && teamMap[targetId];
      if (target && target.playerIds.length < maxPerTeam) {
        target.playerIds.push(p.id);
      } else {
        unassigned.push(p.id);
      }
    });

    // Zuerst sicherstellen, dass jedes Team mindestens 1 Spieler bekommt, dann kleinstes Team füllen
    unassigned.forEach((pid) => {
      let bestTeam = teams[0];
      for (let i = 1; i < teams.length; i += 1) {
        if (teams[i].playerIds.length < bestTeam.playerIds.length) {
          bestTeam = teams[i];
        }
      }
      if (bestTeam.playerIds.length < maxPerTeam) {
        bestTeam.playerIds.push(pid);
      }
    });

    return teams;
  }

  function shuffleTeamsAssignment(players, teamSettings, randomFn) {
    const rand = typeof randomFn === 'function' ? randomFn : Math.random;
    const list = (Array.isArray(players) ? players : []).filter((p) => p && p.id).slice();
    for (let i = list.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rand() * (i + 1)) % (i + 1);
      const tmp = list[i];
      list[i] = list[j];
      list[j] = tmp;
    }
    const teamCount = getTargetTeamCount(list, teamSettings);
    const TD = getTD();
    const defs = TD.TEAM_DEFINITIONS || [];
    const assignments = {};
    list.forEach((p, idx) => {
      const d = defs[idx % teamCount];
      if (d) assignments[p.id] = d.id;
    });
    return assignments;
  }

  function validateTeamSetup(players, teamSettings) {
    const ts = teamSettings || {};
    const gameId = ts.selectedGame || 'bieten_liefern';
    const list = Array.isArray(players) ? players.filter((p) => p && p.id) : [];
    const teams = buildTeamsFromPlayers(list, ts);

    if (gameId === 'chip_ranking') {
      if (list.length < 3) {
        return {
          ok: false,
          reason: 'chip_ranking_min_players',
          message: 'Wettbüro braucht mindestens 3 Spieler (je 1 pro Team).',
          teams,
        };
      }
      const emptyTeam = teams.find((t) => t.playerIds.length === 0);
      if (emptyTeam) {
        return {
          ok: false,
          reason: 'empty_team',
          message: `In ${emptyTeam.name} fehlt noch mindestens ein Spieler.`,
          teams,
        };
      }
      return { ok: true, reason: null, message: '', teams };
    }

    if (gameId === 'funkkontakt') {
      if (list.length < 2) {
        return {
          ok: false,
          reason: 'funkkontakt_min_players',
          message: 'Halbwissen braucht mindestens 2 Teams (füge Bots oder weitere Spieler hinzu).',
          teams,
        };
      }
      const emptyTeam = teams.find((t) => t.playerIds.length === 0);
      if (emptyTeam) {
        return {
          ok: false,
          reason: 'empty_team',
          message: `In ${emptyTeam.name} fehlt noch mindestens ein Spieler.`,
          teams,
        };
      }
      const oversized = teams.find((t) => t.playerIds.length > 3);
      if (oversized) {
        return {
          ok: false,
          reason: 'funkkontakt_max_per_team',
          message: `${oversized.name} hat mehr als 3 Spieler. In Halbwissen sind maximal 3 Spieler pro Team erlaubt.`,
          teams,
        };
      }
      const warning = teams.some((t) => t.playerIds.length === 1)
        ? 'Hinweis: Ideal sind 2er- und 3er-Teams; Teams mit 1 Person erhalten alle Fragmente zum Testen.'
        : '';
      return { ok: true, reason: null, message: warning, teams };
    }

    // bieten_liefern
    if (list.length < 2) {
      return {
        ok: false,
        reason: 'bl_min_players',
        message: 'Auktionshaus braucht mindestens 2 Spieler (z. B. 1 vs. 1).',
        teams,
      };
    }
    const emptyTeam = teams.find((t) => t.playerIds.length === 0);
    if (emptyTeam) {
      return {
        ok: false,
        reason: 'empty_team',
        message: `In ${emptyTeam.name} fehlt noch mindestens ein Spieler.`,
        teams,
      };
    }
    return { ok: true, reason: null, message: '', teams };
  }

  /* =========================================================================
   * MODUS 1 LOGIK: BIETEN & LIEFERN
   * ========================================================================= */

  /**
   * Berechnet pro Team den aktuellen Bieter, ob der Bieter mitspielt (Bieter-Ausgleich
   * bei ungleichen Teamgrößen sowie 1-vs-1-Sonderfall) und die aktiven Spieler-IDs.
   */
  function computeBietenLiefernRoundRoles(teams, roundIndex, options) {
    const list = Array.isArray(teams) ? teams : [];
    const bidderParticipates = Boolean(options && options.bidderParticipates);
    const sizes = list.map((t) => (Array.isArray(t.playerIds) ? t.playerIds.length : 0)).filter((n) => n > 0);
    const minSize = sizes.length > 0 ? Math.min(...sizes) : 1;
    const maxSize = sizes.length > 0 ? Math.max(...sizes) : 1;
    const rIdx = Math.max(0, Math.floor(Number(roundIndex) || 0));

    // Ziel-Aktivzahl je Team im Standardmodus (Bieter-Ausgleich):
    // Bei 1v1 -> 1; bei 2v2 -> 1; bei 3v2 -> 2; bei 3v3 -> 2; bei 4v2 -> 2.
    const targetActiveCount =
      minSize === maxSize
        ? Math.max(1, minSize === 1 ? 1 : minSize - 1)
        : Math.max(1, minSize);

    const byTeamId = {};
    list.forEach((team) => {
      const pids = Array.isArray(team.playerIds) ? team.playerIds.slice() : [];
      if (pids.length === 0) {
        byTeamId[team.id] = {
          teamId: team.id,
          bidderId: null,
          bidderPlays: false,
          activePlayerIds: [],
          sittingOutIds: [],
          equalized: false,
        };
        return;
      }
      const bidderIdx = rIdx % pids.length;
      const bidderId = pids[bidderIdx];

      if (pids.length === 1) {
        byTeamId[team.id] = {
          teamId: team.id,
          bidderId,
          bidderPlays: true,
          activePlayerIds: [bidderId],
          sittingOutIds: [],
          equalized: false,
        };
        return;
      }

      if (bidderParticipates) {
        byTeamId[team.id] = {
          teamId: team.id,
          bidderId,
          bidderPlays: true,
          activePlayerIds: pids,
          sittingOutIds: [],
          equalized: false,
        };
        return;
      }

      // Kleineres Team bei ungleicher Teamgröße: Bieter darf mitspielen
      if (minSize < maxSize && pids.length === minSize) {
        byTeamId[team.id] = {
          teamId: team.id,
          bidderId,
          bidderPlays: true,
          activePlayerIds: pids,
          sittingOutIds: [],
          equalized: true,
        };
        return;
      }

      // Größeres oder gleich großes Team: Bieter setzt aus (+ ggf. rotierend weitere bei Differenz >= 2)
      const sittingOut = new Set([bidderId]);
      let offset = 1;
      while (pids.length - sittingOut.size > targetActiveCount && offset < pids.length) {
        sittingOut.add(pids[(bidderIdx + offset) % pids.length]);
        offset += 1;
      }
      const activePlayerIds = pids.filter((id) => !sittingOut.has(id));
      byTeamId[team.id] = {
        teamId: team.id,
        bidderId,
        bidderPlays: false,
        activePlayerIds,
        sittingOutIds: Array.from(sittingOut),
        equalized: minSize < maxSize,
      };
    });

    return {
      targetActiveCount,
      byTeamId,
    };
  }

  function computeReadBufferSeconds(promptText) {
    const len = String(promptText || '').trim().length;
    return clamp(Math.round(4 + len / 22), 5, 10);
  }

  function createBietenLiefernBiddingState(challenge, teams, startTeamIndex) {
    const isEstimation = challenge && challenge.challengeType === 'estimation';
    const minBid = isEstimation ? 0 : Math.max(1, Number(challenge && challenge.minBid) || 1);
    const maxBid = isEstimation
      ? 50
      : Math.max(
          minBid + 5,
          Number(challenge && challenge.maxBid) ||
            (Array.isArray(challenge && challenge.items) && challenge.items.length > 0
              ? challenge.items.length
              : 40)
        );
    const order = (Array.isArray(teams) ? teams : []).map((t) => t.id);
    const startIdx = order.length > 0 ? Math.abs(Math.floor(Number(startTeamIndex) || 0)) % order.length : 0;
    return {
      isEstimation,
      minBid,
      maxBid,
      teamOrder: order,
      turnIndex: startIdx,
      currentTeamId: order[startIdx] || null,
      highestBid: null, // für enumeration: höchste Zahl; für estimation: niedrigste Prozentzahl
      highestBidderTeamId: null,
      passedTeamIds: [],
      bidsHistory: [],
      done: false,
    };
  }

  function getNextActiveBiddingTeamId(bidding) {
    const order = bidding.teamOrder || [];
    const passed = new Set(bidding.passedTeamIds || []);
    const n = order.length;
    if (n === 0) return null;
    for (let step = 1; step <= n; step += 1) {
      const idx = (bidding.turnIndex + step) % n;
      const tid = order[idx];
      if (!passed.has(tid)) {
        return { teamId: tid, turnIndex: idx };
      }
    }
    return null;
  }

  function applyBietenLiefernBid(bidding, teamId, action, rawAmount) {
    if (!bidding || bidding.done) return { ok: false, reason: 'bidding_closed', bidding };
    if (teamId !== bidding.currentTeamId) {
      return { ok: false, reason: 'not_your_turn', bidding };
    }

    const passed = Array.isArray(bidding.passedTeamIds) ? bidding.passedTeamIds.slice() : [];
    const history = Array.isArray(bidding.bidsHistory) ? bidding.bidsHistory.slice() : [];

    if (action === 'pass') {
      if (!passed.includes(teamId)) passed.push(teamId);
      history.push({ teamId, action: 'pass', amount: null });
      const remaining = (bidding.teamOrder || []).filter((tid) => !passed.includes(tid));

      // Alle haben gepasst, ohne dass je geboten wurde -> letzter Bieter / Startteam spielt zum Standard-Startgebot
      if (remaining.length === 0 && bidding.highestBidderTeamId === null) {
        const fallbackTeamId = bidding.teamOrder[0] || teamId;
        const fallbackBid = bidding.isEstimation ? 50 : bidding.minBid;
        return {
          ok: true,
          bidding: {
            ...bidding,
            passedTeamIds: passed,
            bidsHistory: history,
            highestBid: fallbackBid,
            highestBidderTeamId: fallbackTeamId,
            currentTeamId: null,
            done: true,
          },
        };
      }

      // Nur noch 1 Team übrig und dieses hält das Höchstgebot -> Auktion beendet!
      if (remaining.length <= 1 && bidding.highestBidderTeamId !== null) {
        return {
          ok: true,
          bidding: {
            ...bidding,
            passedTeamIds: passed,
            bidsHistory: history,
            currentTeamId: null,
            done: true,
          },
        };
      }

      // Nächster aktiver Bieter
      const next = getNextActiveBiddingTeamId({ ...bidding, passedTeamIds: passed });
      if (!next) {
        return {
          ok: true,
          bidding: {
            ...bidding,
            passedTeamIds: passed,
            bidsHistory: history,
            highestBid: bidding.highestBid !== null ? bidding.highestBid : bidding.isEstimation ? 50 : bidding.minBid,
            highestBidderTeamId: bidding.highestBidderTeamId || teamId,
            currentTeamId: null,
            done: true,
          },
        };
      }
      return {
        ok: true,
        bidding: {
          ...bidding,
          passedTeamIds: passed,
          bidsHistory: history,
          turnIndex: next.turnIndex,
          currentTeamId: next.teamId,
        },
      };
    }

    // Gebot abgeben
    const num = Math.round(Number(rawAmount));
    if (!Number.isFinite(num)) {
      return { ok: false, reason: 'invalid_amount', bidding };
    }

    if (bidding.isEstimation) {
      // Reverse Bidding: von 50% runter bis 0%
      if (num < 0 || num > 50) {
        return { ok: false, reason: 'out_of_range', bidding };
      }
      if (bidding.highestBid !== null && num >= bidding.highestBid) {
        return { ok: false, reason: 'must_bid_lower', bidding };
      }
    } else {
      // Enumeration: hochbieten
      if (num < bidding.minBid || num > bidding.maxBid) {
        return { ok: false, reason: 'out_of_range', bidding };
      }
      if (bidding.highestBid !== null && num <= bidding.highestBid) {
        return { ok: false, reason: 'must_bid_higher', bidding };
      }
    }

    history.push({ teamId, action: 'bid', amount: num });

    // Absolutes Limit erreicht (0% bei Schätzung oder maxBid bei Aufzählen)?
    const limitReached = bidding.isEstimation ? num === 0 : num >= bidding.maxBid;
    const activeOthers = (bidding.teamOrder || []).filter(
      (tid) => tid !== teamId && !passed.includes(tid)
    );
    if (limitReached || activeOthers.length === 0) {
      return {
        ok: true,
        bidding: {
          ...bidding,
          bidsHistory: history,
          highestBid: num,
          highestBidderTeamId: teamId,
          currentTeamId: null,
          done: true,
        },
      };
    }

    const next = getNextActiveBiddingTeamId(bidding);
    return {
      ok: true,
      bidding: {
        ...bidding,
        bidsHistory: history,
        highestBid: num,
        highestBidderTeamId: teamId,
        turnIndex: next ? next.turnIndex : bidding.turnIndex,
        currentTeamId: next ? next.teamId : null,
        done: !next,
      },
    };
  }

  /**
   * Suchfunktion für Checklisten mit Synonym-/Alias-Unterstützung.
   */
  function matchesChecklistItem(entry, query) {
    const q = normalizeSearchText(query);
    if (!q) return true;
    if (normalizeSearchText(entry && entry.text).includes(q)) return true;
    const aliases = Array.isArray(entry && entry.aliases) ? entry.aliases : [];
    return aliases.some((al) => normalizeSearchText(al).includes(q));
  }

  function evaluateEstimationChallenge(targetValue, maxDeviationPct, teamGuess) {
    const target = Number(targetValue);
    const pct = clamp(Number(maxDeviationPct) || 0, 0, 50);
    const guess = Number(String(teamGuess).replace(',', '.'));
    if (!Number.isFinite(target) || !Number.isFinite(guess)) {
      return {
        valid: false,
        passed: false,
        targetValue: target,
        guess: null,
        maxDeviationPct: pct,
        actualDeviationPct: null,
        minAllowed: null,
        maxAllowed: null,
      };
    }
    const margin = Math.abs(target) * (pct / 100);
    const minAllowed = target - margin;
    const maxAllowed = target + margin;
    const diff = Math.abs(guess - target);
    const actualDeviationPct =
      target === 0 ? (diff === 0 ? 0 : 100) : Math.round((diff / Math.abs(target)) * 1000) / 10;
    const passed = guess >= minAllowed - 1e-9 && guess <= maxAllowed + 1e-9;
    return {
      valid: true,
      passed,
      targetValue: target,
      guess,
      maxDeviationPct: pct,
      actualDeviationPct,
      minAllowed: Math.round(minAllowed * 100) / 100,
      maxAllowed: Math.round(maxAllowed * 100) / 100,
    };
  }

  function evaluateBietenLiefernRoundScore(teams, winningTeamId, passed) {
    const deltas = {};
    (Array.isArray(teams) ? teams : []).forEach((t) => {
      if (!t || !t.id) return;
      if (t.id === winningTeamId) {
        deltas[t.id] = passed ? 2 : 0;
      } else {
        deltas[t.id] = passed ? 0 : 1;
      }
    });
    return deltas;
  }

  function checkBietenLiefernEndOrFinale(teams, settings, roundsPlayed) {
    const list = (Array.isArray(teams) ? teams : []).slice().sort((a, b) => b.score - a.score);
    const blCfg = (settings && settings.bietenLiefern) || {};
    const targetTwo = Math.max(2, Number(blCfg.targetScoreTwoTeams) || 10);
    const roundsThree = Math.max(3, Number(blCfg.roundCountThreeTeams) || 9);

    if (list.length === 2) {
      const topScore = list[0].score;
      if (topScore >= targetTwo) {
        if (list[0].score > list[1].score) {
          return {
            action: 'finished',
            winnerTeamId: list[0].id,
            top2TeamIds: [list[0].id, list[1].id],
            tiedTeamIds: [],
          };
        }
        // Gleichstand ab Zielpunktzahl -> Tiebreaker-Schätzfrage!
        return {
          action: 'tiebreaker',
          mode: 'two_team_winner',
          tiedTeamIds: [list[0].id, list[1].id],
        };
      }
      return { action: 'continue' };
    }

    // 3 Teams: feste Rundenanzahl
    if (roundsPlayed < roundsThree) {
      return { action: 'continue' };
    }

    // Nach Rundenanzahl: Platz 3 scheidet aus; Patt prüfen
    if (list[1].score > list[2].score) {
      return {
        action: 'finale',
        top2TeamIds: [list[0].id, list[1].id],
        eliminatedTeamId: list[2].id,
      };
    }

    // Patt! Entweder alle 3 punktgleich (schlechtester fliegt raus) oder Platz 2 & 3 punktgleich
    const tiedAtTwoScore = list[1].score;
    const tiedIds = list.filter((t) => t.score === tiedAtTwoScore).map((t) => t.id);
    return {
      action: 'tiebreaker',
      mode: tiedIds.length === 3 ? 'three_way_elim' : 'second_place_elim',
      fixedFirstTeamId: tiedIds.length === 2 ? list[0].id : null,
      tiedTeamIds: tiedIds,
    };
  }

  function evaluateBietenLiefernTiebreaker(tiedTeamIds, guessesByTeamId, targetValue) {
    const target = Number(targetValue) || 0;
    const entries = (Array.isArray(tiedTeamIds) ? tiedTeamIds : []).map((tid) => {
      const rec = guessesByTeamId && guessesByTeamId[tid];
      const val = rec && rec.guess !== undefined ? Number(rec.guess) : null;
      const valid = typeof val === 'number' && Number.isFinite(val);
      const diff = valid ? Math.abs(val - target) : Number.POSITIVE_INFINITY;
      const submittedAt = rec && typeof rec.submittedAt === 'number' ? rec.submittedAt : Number.MAX_SAFE_INTEGER;
      return { teamId: tid, guess: valid ? val : null, diff, submittedAt };
    });
    // Sort: beste (kleinste diff) zuerst, schlechteste (größte diff) zuletzt
    entries.sort((a, b) => a.diff - b.diff || a.submittedAt - b.submittedAt);
    return {
      targetValue: target,
      ranked: entries,
      bestTeamId: entries[0] ? entries[0].teamId : null,
      eliminatedTeamId: entries[entries.length - 1] ? entries[entries.length - 1].teamId : null,
    };
  }

  /* =========================================================================
   * MODUS 2 LOGIK: FUNKKONTAKT
   * ========================================================================= */

  function distributeFunkkontaktFragments(puzzle, team, roundIndex, options) {
    const pids = team && Array.isArray(team.playerIds) ? team.playerIds.slice() : [];
    const frags = (puzzle && Array.isArray(puzzle.fragments) ? puzzle.fragments : []).slice(0, 3);
    const split2v2 = Boolean(options && options.splitSentenceTwoWaysIn2v2);
    const byPlayerId = {};

    if (pids.length === 0) return byPlayerId;

    if (pids.length === 1) {
      byPlayerId[pids[0]] = [0, 1, 2];
      return byPlayerId;
    }

    if (pids.length === 2) {
      if (
        puzzle &&
        puzzle.type === 'zerrissener_auftrag' &&
        split2v2 &&
        Array.isArray(puzzle.twoPlayerFragments) &&
        puzzle.twoPlayerFragments.length >= 2
      ) {
        byPlayerId[pids[0]] = ['two_0'];
        byPlayerId[pids[1]] = ['two_1'];
        return byPlayerId;
      }
      // Rotierend bekommt 1 Spieler 2 Fragmente und der andere 1 Fragment
      const doubleIdx = Math.abs(Math.floor(Number(roundIndex) || 0)) % 2;
      const singleIdx = 1 - doubleIdx;
      byPlayerId[pids[singleIdx]] = [0];
      byPlayerId[pids[doubleIdx]] = [1, 2];
      // Im Blinden Labyrinth: Pilot (1) möglichst trennen von Navigator (0) & Sensor (2)
      if (puzzle && puzzle.type === 'blindes_labyrinth') {
        byPlayerId[pids[singleIdx]] = [1]; // Pilot alleine
        byPlayerId[pids[doubleIdx]] = [0, 2]; // Navigator + Sensor
      }
      return byPlayerId;
    }

    // 3 Spieler im Team (Standard): jeder genau 1 Fragment
    pids.slice(0, 3).forEach((pid, idx) => {
      byPlayerId[pid] = [idx];
    });
    return byPlayerId;
  }

  function evaluateMatrixBombeTarget(puzzle) {
    if (!puzzle || !Array.isArray(puzzle.grid)) return '';
    let r = Number(puzzle.startRow) || 0;
    let c = Number(puzzle.startCol) || 0;
    const rawMoves = Array.isArray(puzzle.moves) ? puzzle.moves : [];
    const t = puzzle.twistTransform || 'none';
    const invertMap = { HOCH: 'RUNTER', RUNTER: 'HOCH', LINKS: 'RECHTS', RECHTS: 'LINKS' };
    const cwMap = { HOCH: 'RECHTS', RECHTS: 'RUNTER', RUNTER: 'LINKS', LINKS: 'HOCH' };

    const effectiveMoves = [];
    rawMoves.forEach((mv, idx) => {
      if (t === 'skip_even_steps' && idx % 2 === 1) return;
      if (t === 'invert_all') effectiveMoves.push(invertMap[mv] || mv);
      else if (t === 'rotate_cw') effectiveMoves.push(cwMap[mv] || mv);
      else effectiveMoves.push(mv);
    });

    effectiveMoves.forEach((mv) => {
      let dr = 0;
      let dc = 0;
      if (mv === 'HOCH') dr = -1;
      else if (mv === 'RUNTER') dr = 1;
      else if (mv === 'LINKS') dc = -1;
      else if (mv === 'RECHTS') dc = 1;
      if (t === 'wrap_around') {
        r = (r + dr + 3) % 3;
        c = (c + dc + 3) % 3;
      } else {
        r = clamp(r + dr, 0, 2);
        c = clamp(c + dc, 0, 2);
      }
    });

    return puzzle.grid[r] && puzzle.grid[r][c] !== undefined ? String(puzzle.grid[r][c]) : '';
  }

  function verifyFunkkontaktAnswer(puzzle, payload) {
    if (!puzzle) return false;
    if (puzzle.type === 'logik_kette') {
      const order = payload && Array.isArray(payload.order) ? payload.order : null;
      const target = Array.isArray(puzzle.solutionOrder) ? puzzle.solutionOrder : [];
      if (!order || order.length !== target.length) return false;
      return target.every((id, idx) => order[idx] === id);
    }
    if (puzzle.type === 'blindes_labyrinth') {
      return Boolean(payload && payload.reachedGoal === true);
    }
    const rawText = payload && typeof payload.answer === 'string' ? payload.answer : String(payload || '');
    const norm = normalizeSearchText(rawText);
    if (!norm) return false;
    const accepted = Array.isArray(puzzle.acceptedAnswers) ? puzzle.acceptedAnswers : [];
    return accepted.some((ans) => normalizeSearchText(ans) === norm);
  }

  function stepBlindesLabyrinth(puzzle, pos, dir) {
    if (!puzzle || puzzle.type !== 'blindes_labyrinth') {
      return { pos: pos || [0, 0], blocked: true, hitTrap: false, teleported: false, reachedGoal: false };
    }
    const rows = Number(puzzle.rows) || 5;
    const cols = Number(puzzle.cols) || 5;
    const cur = Array.isArray(pos) ? [Number(pos[0]) || 0, Number(pos[1]) || 0] : puzzle.start.slice();

    // Einbahnstraßen-Check am aktuellen Feld (falls das aktuelle Feld eine Einbahnstraße ist, darf man nur in dir raus oder rein)
    const oneWayList = Array.isArray(puzzle.oneWay) ? puzzle.oneWay : [];
    const currentOneWay = oneWayList.find((o) => o.row === cur[0] && o.col === cur[1]);
    if (currentOneWay && currentOneWay.dir !== dir) {
      return { pos: cur, blocked: true, reason: 'one_way_exit', hitTrap: false, teleported: false, reachedGoal: false };
    }

    let dr = 0;
    let dc = 0;
    if (dir === 'up') dr = -1;
    else if (dir === 'down') dr = 1;
    else if (dir === 'left') dc = -1;
    else if (dir === 'right') dc = 1;
    else return { pos: cur, blocked: true, reason: 'invalid_dir', hitTrap: false, teleported: false, reachedGoal: false };

    const nr = cur[0] + dr;
    const nc = cur[1] + dc;
    if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) {
      return { pos: cur, blocked: true, reason: 'border', hitTrap: false, teleported: false, reachedGoal: false };
    }

    const walls = Array.isArray(puzzle.walls) ? puzzle.walls : [];
    if (walls.some((w) => w[0] === nr && w[1] === nc)) {
      return { pos: cur, blocked: true, reason: 'wall', hitTrap: false, teleported: false, reachedGoal: false };
    }

    // Einbahnstraßen-Check beim Betreten: darf nicht entgegen der Einbahn-Richtung betreten werden
    const targetOneWay = oneWayList.find((o) => o.row === nr && o.col === nc);
    const opposite = { up: 'down', down: 'up', left: 'right', right: 'left' };
    if (targetOneWay && targetOneWay.dir === opposite[dir]) {
      return { pos: cur, blocked: true, reason: 'one_way_entry', hitTrap: false, teleported: false, reachedGoal: false };
    }

    let finalPos = [nr, nc];
    let hitTrap = false;
    let teleported = false;

    const traps = Array.isArray(puzzle.traps) ? puzzle.traps : [];
    if (traps.some((t) => t[0] === nr && t[1] === nc)) {
      hitTrap = true;
      finalPos = puzzle.start.slice();
    } else {
      const teleporters = Array.isArray(puzzle.teleporters) ? puzzle.teleporters : [];
      const tp = teleporters.find(
        (pair) => (pair.a[0] === nr && pair.a[1] === nc) || (pair.b[0] === nr && pair.b[1] === nc)
      );
      if (tp) {
        teleported = true;
        finalPos = tp.a[0] === nr && tp.a[1] === nc ? tp.b.slice() : tp.a.slice();
      }
    }

    const goal = Array.isArray(puzzle.goal) ? puzzle.goal : [0, 0];
    const reachedGoal = finalPos[0] === goal[0] && finalPos[1] === goal[1];

    return {
      pos: finalPos,
      blocked: false,
      reason: null,
      hitTrap,
      teleported,
      reachedGoal,
    };
  }

  /**
   * Wertet eine Funkkontakt-Runde aus (2 Teams sowie 3+ Teams inkl. Bluff-Mechanik!).
   *
   * @param {Array<{ id: string }>} teams
   * @param {{
   *   solveOrderTeamIds: string[]; // chronologische Liste der Teams mit ECHTER Lösung
   *   bluffedTeamId: string | null;
   * }} fkState
   */
  function evaluateFunkkontaktRound(teams, fkState) {
    const list = Array.isArray(teams) ? teams : [];
    const n = list.length;
    const realSolvers = Array.isArray(fkState && fkState.solveOrderTeamIds)
      ? fkState.solveOrderTeamIds.filter(Boolean)
      : [];
    const blufferId = (fkState && fkState.bluffedTeamId) || null;
    const scoreDeltas = {};
    list.forEach((t) => {
      scoreDeltas[t.id] = 0;
    });

    let outcomeType = 'no_solver';

    if (n === 2) {
      if (blufferId) {
        const oppSolved = realSolvers.some((tid) => tid !== blufferId);
        if (oppSolved) {
          outcomeType = 'bluff_busted';
          realSolvers.forEach((tid) => {
            if (tid !== blufferId) scoreDeltas[tid] = 2;
          });
          scoreDeltas[blufferId] = 0;
        } else {
          outcomeType = 'bluff_success';
          scoreDeltas[blufferId] = 2;
        }
      } else if (realSolvers.length === 1) {
        outcomeType = 'single_solve';
        scoreDeltas[realSolvers[0]] = 2;
      } else if (realSolvers.length >= 2) {
        outcomeType = 'both_solved';
        scoreDeltas[realSolvers[0]] = 2;
        scoreDeltas[realSolvers[1]] = 1;
      }
      return { outcomeType, scoreDeltas, realSolvers, blufferId };
    }

    // 3+ Teams: abgestufte Staffel N, N-1, ..., 1
    if (blufferId) {
      const oppSolvers = realSolvers.filter((tid) => tid !== blufferId);
      if (oppSolvers.length > 0) {
        // Bluff fliegt auf: Bluffer 0, erster echter Löser rückt auf Platz 1 (n Punkte) nach!
        outcomeType = 'bluff_busted';
        scoreDeltas[blufferId] = 0;
        oppSolvers.forEach((tid, idx) => {
          scoreDeltas[tid] = Math.max(1, n - idx);
        });
      } else {
        // Bluff klappt: Bluffer bekommt Platz 1 Punkte!
        outcomeType = 'bluff_success';
        scoreDeltas[blufferId] = n;
      }
      return { outcomeType, scoreDeltas, realSolvers, blufferId };
    }

    if (realSolvers.length > 0) {
      outcomeType = 'solved';
      realSolvers.forEach((tid, idx) => {
        scoreDeltas[tid] = Math.max(1, n - idx);
      });
    }
    return { outcomeType, scoreDeltas, realSolvers, blufferId };
  }

  /* =========================================================================
   * MODUS 3 LOGIK: CHIP-RANKING-OLYMPIADE
   * ========================================================================= */

  function validateChipRankingBet(payload, teamChips) {
    if (!payload || typeof payload !== 'object') return null;
    const rank = Math.round(Number(payload.predictedRank));
    if (rank !== 1 && rank !== 2 && rank !== 3) return null;
    const chips = Math.max(0, Math.round(Number(teamChips) || 0));
    if (chips === 0) {
      // 0-Chip-Comeback-Regel: 1 speziell markierter Comeback-Chip
      const useComeback = payload.isComebackBet !== false && Number(payload.bet) !== 0;
      return {
        predictedRank: rank,
        bet: useComeback ? 1 : 0,
        isComebackBet: useComeback,
      };
    }
    const rawBet = Math.round(Number(payload.bet));
    if (!Number.isFinite(rawBet) || rawBet < 1 || rawBet > chips) return null;
    return {
      predictedRank: rank,
      bet: rawBet,
      isComebackBet: false,
    };
  }

  /**
   * Aggregiert Spieler-Ergebnisse eines Chip-Ranking-Mini-Games pro Team und
   * berechnet eine garantierte eindeutige 1./2./3.-Rangfolge inkl. ms-Tiebreaker.
   *
   * Metrik pro Spieler-Submission:
   * - `primaryScore`: höher = besser (z. B. Genauigkeit, richtige Antworten, 100 - Distanz)
   * - `tiebreakerMs`: kleiner = besser (Reaktionszeit / Abweichung in ms / Abschlusszeit in ms)
   */
  function rankChipRankingTeams(teams, challenge, playerSubmissions) {
    const list = (Array.isArray(teams) ? teams : []).slice(0, 3);
    const subMap = playerSubmissions && typeof playerSubmissions === 'object' ? playerSubmissions : {};

    const teamPerf = list.map((team, tIdx) => {
      const pids = Array.isArray(team.playerIds) ? team.playerIds : [];
      const entries = [];
      pids.forEach((pid) => {
        const raw = subMap[pid] && (subMap[pid].payload || subMap[pid]);
        if (raw && typeof raw.primaryScore === 'number' && Number.isFinite(raw.primaryScore)) {
          entries.push({
            playerId: pid,
            primaryScore: raw.primaryScore,
            tiebreakerMs:
              typeof raw.tiebreakerMs === 'number' && Number.isFinite(raw.tiebreakerMs)
                ? Math.max(0, raw.tiebreakerMs)
                : 999999,
            displayMetric: raw.displayMetric || '',
          });
        }
      });

      if (entries.length === 0) {
        return {
          teamId: team.id,
          teamIndex: tIdx,
          submittedCount: 0,
          primaryScore: -999999,
          tiebreakerMs: 999999,
          displayMetric: 'Keine Wertung',
          playerEntries: [],
        };
      }

      const avgPrimary = entries.reduce((s, e) => s + e.primaryScore, 0) / entries.length;
      const avgMs = entries.reduce((s, e) => s + e.tiebreakerMs, 0) / entries.length;
      const roundedPrimary = Math.round(avgPrimary * 100) / 100;
      const roundedMs = Math.round(avgMs);

      return {
        teamId: team.id,
        teamIndex: tIdx,
        submittedCount: entries.length,
        primaryScore: roundedPrimary,
        tiebreakerMs: roundedMs,
        displayMetric: entries.length === 1 && entries[0].displayMetric
          ? entries[0].displayMetric
          : formatTeamPerfMetric(challenge, roundedPrimary, roundedMs),
        playerEntries: entries,
      };
    });

    // Sortierung: höherer primaryScore gewinnt; bei Gleichstand niedrigere tiebreakerMs; als allerletzte Determinismus-Brücke teamIndex
    teamPerf.sort(
      (a, b) =>
        b.primaryScore - a.primaryScore ||
        a.tiebreakerMs - b.tiebreakerMs ||
        a.teamIndex - b.teamIndex
    );

    const rankByTeamId = {};
    const ranked = teamPerf.map((entry, idx) => {
      const rank = idx + 1;
      rankByTeamId[entry.teamId] = rank;
      return { ...entry, rank };
    });

    return { ranked, rankByTeamId };
  }

  function formatTeamPerfMetric(challenge, primaryScore, ms) {
    const gt = challenge && challenge.gameType;
    if (gt === 'blind_timer') {
      return `Ø ${Math.round(Math.max(0, 100000 - primaryScore))} ms Abw.`;
    }
    if (gt === 'reaktions_stopper') {
      return `Ø ${Math.max(0, 100 - primaryScore).toFixed(1)} % Abw. · ${ms} ms`;
    }
    if (gt === 'geo_pin') {
      const dist = Math.max(0, Math.round(20000 - primaryScore));
      return `Ø ~${dist.toLocaleString('de-DE')} km · ${ms} ms`;
    }
    if (gt === 'schnell_tippen' && challenge && challenge.mode === 'max_taps') {
      return `Ø ${primaryScore.toFixed(1)} Taps · ${ms} ms`;
    }
    return `Ø ${primaryScore.toFixed(1)} Pkt. · ${ms} ms`;
  }

  /**
   * Showdown-Auszahlung (exakte Spezifikation):
   * - Falsch getippt -> gesetzte Chips verloren (Comeback-Chip = bleibt bei 0)
   * - Richtig getippt -> NUR das bestplatzierte Team unter allen richtig Tippenden
   *   verdoppelt seinen Einsatz (+bet Gewinn)! Alle anderen richtig Tippenden bekommen 0 Gewinn.
   */
  function evaluateChipRankingShowdown(teams, betsByTeamId, rankByTeamId) {
    const list = Array.isArray(teams) ? teams : [];
    const results = [];

    list.forEach((team) => {
      const betInfo = (betsByTeamId && betsByTeamId[team.id]) || {
        predictedRank: 2,
        bet: team.chips > 0 ? 1 : 1,
        isComebackBet: team.chips === 0,
      };
      const actualRank = rankByTeamId[team.id] || 3;
      const isCorrect = betInfo.predictedRank === actualRank;
      results.push({
        teamId: team.id,
        prevChips: Math.max(0, Number(team.chips) || 0),
        predictedRank: betInfo.predictedRank,
        actualRank,
        bet: Number(betInfo.bet) || 0,
        isComebackBet: Boolean(betInfo.isComebackBet),
        isCorrect,
        isWinnerDoubler: false,
        chipsDelta: 0,
        nextChips: Math.max(0, Number(team.chips) || 0),
        outcome: 'miss',
      });
    });

    const correctSorted = results
      .filter((r) => r.isCorrect)
      .sort((a, b) => a.actualRank - b.actualRank);
    const doublerId = correctSorted.length > 0 ? correctSorted[0].teamId : null;

    results.forEach((r) => {
      if (!r.isCorrect) {
        r.outcome = 'miss';
        r.chipsDelta = r.isComebackBet ? 0 : -r.bet;
        r.nextChips = Math.max(0, r.prevChips + r.chipsDelta);
      } else if (r.teamId === doublerId) {
        r.outcome = 'doubled';
        r.isWinnerDoubler = true;
        // Verdopplung: bei Comeback-Chip wird aus 0 -> +1 Chip! Sonst +bet Gewinn!
        r.chipsDelta = r.bet;
        r.nextChips = r.prevChips + r.chipsDelta;
      } else {
        r.outcome = 'returned';
        r.chipsDelta = 0;
        r.nextChips = r.prevChips;
      }
    });

    const byTeamId = {};
    results.forEach((r) => {
      byTeamId[r.teamId] = r;
    });

    return {
      doublerTeamId: doublerId,
      results,
      byTeamId,
    };
  }

  function selectChipRankingFinaleVariant(teams, chipSettings, seedOffset) {
    const TD = getTD();
    const cfg = TD.CHIP_RANKING_CONFIG || { manyChipsThreshold: 25 };
    const cs = chipSettings || {};
    if (cs.locationMode === 'vor_ort' && cs.enableVorOrtZielwerfenFinale) {
      return 'vor_ort_zielwerfen';
    }
    const totalChips = (Array.isArray(teams) ? teams : []).reduce(
      (sum, t) => sum + Math.max(0, Number(t && t.chips) || 0),
      0
    );
    const idx = Math.abs(Math.floor(Number(seedOffset) || 0)) % 2;
    if (totalChips >= (cfg.manyChipsThreshold || 25)) {
      return idx === 0 ? 'praezisions_stopper' : 'geo_dart';
    }
    return idx === 0 ? 'scharfschuetzen_schaetzung' : 'tresor_knacker';
  }

  function getChipRankingFinaleAttempts(teamChips) {
    return Math.max(1, Math.round(Number(teamChips) || 0));
  }

  function evaluateChipRankingFinaleStandings(teams, bestAttemptByTeamId) {
    const list = (Array.isArray(teams) ? teams : []).map((t, idx) => {
      const attempt = bestAttemptByTeamId && bestAttemptByTeamId[t.id];
      const primary = attempt && typeof attempt.primaryScore === 'number'
        ? attempt.primaryScore
        : -999999;
      const ms = attempt && typeof attempt.tiebreakerMs === 'number'
        ? attempt.tiebreakerMs
        : 999999;
      return {
        teamId: t.id,
        teamIndex: idx,
        chips: Math.max(0, Number(t.chips) || 0),
        attemptsAllowed: getChipRankingFinaleAttempts(t.chips),
        primaryScore: primary,
        tiebreakerMs: ms,
        displayMetric: (attempt && attempt.displayMetric) || 'Kein Treffer',
        bestValueLabel: (attempt && attempt.bestValueLabel) || (attempt && attempt.displayMetric) || '—',
        distanceLabel: (attempt && attempt.distanceLabel) || (attempt && attempt.displayMetric) || 'Kein Treffer',
        x: attempt && typeof attempt.x === 'number' ? attempt.x : null,
        y: attempt && typeof attempt.y === 'number' ? attempt.y : null,
        km: attempt && typeof attempt.km === 'number' ? attempt.km : null,
      };
    });
    list.sort(
      (a, b) =>
        b.primaryScore - a.primaryScore ||
        a.tiebreakerMs - b.tiebreakerMs ||
        b.chips - a.chips ||
        a.teamIndex - b.teamIndex
    );
    return list.map((entry, idx) => ({ ...entry, rank: idx + 1 }));
  }

  App.TeamLogic = {
    normalizeSearchText,
    createDefaultTeamSettings,
    getTargetTeamCount,
    buildTeamsFromPlayers,
    shuffleTeamsAssignment,
    validateTeamSetup,
    computeBietenLiefernRoundRoles,
    computeReadBufferSeconds,
    createBietenLiefernBiddingState,
    applyBietenLiefernBid,
    matchesChecklistItem,
    evaluateEstimationChallenge,
    evaluateBietenLiefernRoundScore,
    checkBietenLiefernEndOrFinale,
    evaluateBietenLiefernTiebreaker,
    distributeFunkkontaktFragments,
    evaluateMatrixBombeTarget,
    verifyFunkkontaktAnswer,
    stepBlindesLabyrinth,
    evaluateFunkkontaktRound,
    validateChipRankingBet,
    rankChipRankingTeams,
    evaluateChipRankingShowdown,
    selectChipRankingFinaleVariant,
    getChipRankingFinaleAttempts,
    evaluateChipRankingFinaleStandings,
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
