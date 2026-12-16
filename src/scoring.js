/**
 * Zentrale, reine Punkte- und Ranking-Logik (ohne DOM, ohne Farben).
 *
 * Zwei Verträge, auf die sich Oberfläche und Host-Logik verlassen:
 *
 * 1) Standings (synchronisiert, Teil von lobbyState.game):
 *    game.standings = {
 *      roundKey: string,                       // `${roundIndex}|${formatId}` der Runde, die zuletzt Punkte verändert hat
 *      roundIndex: number,
 *      formatId: string,
 *      before: { [playerId]: { score, rank } }, // Stand vor der ersten Punkteänderung dieser Runde
 *      deltas: { [playerId]: number },          // aufsummierte Änderung in dieser Runde (score jetzt − before.score)
 *      rankAfter: { [playerId]: number },       // Rang nach der letzten Änderung (eingefroren)
 *    }
 *    Wird ausschließlich vom Host über applyStandings(prev, next) gepflegt, das
 *    zentral in jedes session.updateState eingehängt ist. Dadurch zeigen alle
 *    Geräte (auch nach Reconnect) dieselben Rundenpunkte und Platzwechsel.
 *
 * 2) Rundenauswertung (synchronisiert, Teil von round.reveal):
 *    reveal.scoring = {
 *      byPlayer: { [playerId]: { total: number, items: Array<{ key, label, points, count? }> } },
 *      order: string[],                         // Anzeige-Reihenfolge (total absteigend, dann Name)
 *    }
 *    Summe der items === total === tatsächliche Punkteänderung dieser Runde
 *    (inkl. All-In-Einsatz). Gebaut mit buildRoundScoring(formatId, reveal, ctx)
 *    beim Commit der finalen Auflösung. Zeilen bekommen nur Teilnehmer der Runde,
 *    die beim Commit noch in der Lobby sind. items enthalten nur Gründe mit
 *    Punkten ≠ 0; ein Teilnehmer ohne Punkte hat items: [] („Keine Punkte“).
 *    item.key ist stabil (z. B. 'eo_exact', 'timeout', 'allin_won') und eignet
 *    sich als data-reason im Markup.
 *
 * Ränge: Wettkampf-Rangfolge mit geteilten Plätzen (1, 1, 3). Innerhalb
 * gleicher Punkte wird nach Namen sortiert.
 */
(function (root) {
  'use strict';

  const App = (root.KonversationApp = root.KonversationApp || {});

  function toScore(value) {
    const n = Number(value);
    return Number.isFinite(n) ? n : 0;
  }

  function compareNames(a, b) {
    return String(a || '').localeCompare(String(b || ''), 'de', { sensitivity: 'base' });
  }

  /**
   * Wettkampf-Rangfolge (1, 1, 3). Sortiert nach Punkten absteigend, dann Name.
   * @param {Array<{ id: string, name?: string, score?: number }>} players
   * @returns {Array<{ playerId: string, score: number, rank: number }>}
   */
  function rankPlayers(players) {
    const list = (Array.isArray(players) ? players : [])
      .filter((p) => p && p.id)
      .map((p) => ({ playerId: p.id, name: p.name || '', score: toScore(p.score) }));
    list.sort((a, b) => b.score - a.score || compareNames(a.name, b.name));
    let lastScore = null;
    let lastRank = 0;
    return list.map((entry, idx) => {
      const rank = lastScore !== null && entry.score === lastScore ? lastRank : idx + 1;
      lastScore = entry.score;
      lastRank = rank;
      return { playerId: entry.playerId, score: entry.score, rank };
    });
  }

  /* ===== Standings ===== */

  /** Schlüssel einer Runde: `${roundIndex}|${formatId}` (All-In-Wette und Runde teilen ihn). */
  function getRoundKey(game) {
    const round = game && game.round;
    if (!round) return null;
    const roundIndex = typeof round.roundIndex === 'number' ? round.roundIndex : game.roundIndex;
    return `${roundIndex}|${round.formatId}`;
  }

  function scoresById(players) {
    const map = {};
    (Array.isArray(players) ? players : []).forEach((p) => {
      if (p && p.id) map[p.id] = toScore(p.score);
    });
    return map;
  }

  function ranksById(players) {
    const map = {};
    rankPlayers(players).forEach((entry) => {
      map[entry.playerId] = entry.rank;
    });
    return map;
  }

  /** Hat sich der Punktestand eines Spielers geändert, der vorher und nachher dabei ist? */
  function hasScoreChange(prevPlayers, nextPlayers) {
    const prevScores = scoresById(prevPlayers);
    return (Array.isArray(nextPlayers) ? nextPlayers : []).some(
      (p) => p && p.id in prevScores && toScore(p.score) !== prevScores[p.id]
    );
  }

  function isSameGame(prevGame, nextGame) {
    return Boolean(prevGame && nextGame && prevGame.startedAt === nextGame.startedAt);
  }

  function withStandings(state, standings) {
    return { ...state, game: { ...state.game, standings } };
  }

  /**
   * Host-seitig: pflegt game.standings (Vertrag siehe Dateikopf). Rein; wird in
   * jedem session.updateState des Hosts angewendet und liefert nextState (ggf. ergänzt).
   * - Spielstart (vorher nicht 'playing', jetzt 'playing'): standings = null.
   * - Punkteänderung im laufenden Spiel (auch beim Übergang zu 'finished'):
   *   gleiche Runde → Änderungen werden aufsummiert (before bleibt), neue Runde →
   *   neuer Ausgangsstand (before = Stand vor dieser Änderung).
   * - Bei- oder Austritte ändern keine Punkte und lassen standings unverändert.
   */
  function applyStandings(prevState, nextState) {
    if (!nextState || !nextState.game) return nextState;
    const wasPlaying = Boolean(prevState && prevState.status === 'playing' && prevState.game);
    const sameGame = wasPlaying && isSameGame(prevState.game, nextState.game);
    if (nextState.status === 'playing' && !sameGame) {
      return nextState.game.standings === null ? nextState : withStandings(nextState, null);
    }
    if (!sameGame || (nextState.status !== 'playing' && nextState.status !== 'finished')) {
      return nextState;
    }
    if (!hasScoreChange(prevState.players, nextState.players)) return nextState;

    const game = nextState.game;
    const roundKey = getRoundKey(game);
    const prevStandings = prevState.game.standings || null;
    let before;
    if (prevStandings && prevStandings.roundKey === roundKey && prevStandings.before) {
      before = prevStandings.before;
    } else {
      const prevRanks = ranksById(prevState.players);
      before = {};
      (prevState.players || []).forEach((p) => {
        if (p && p.id) before[p.id] = { score: toScore(p.score), rank: prevRanks[p.id] };
      });
    }
    const deltas = {};
    (nextState.players || []).forEach((p) => {
      if (p && before[p.id]) deltas[p.id] = toScore(p.score) - before[p.id].score;
    });
    const round = game.round || null;
    return withStandings(nextState, {
      roundKey,
      roundIndex: round && typeof round.roundIndex === 'number' ? round.roundIndex : game.roundIndex,
      formatId: round ? round.formatId : null,
      before,
      deltas,
      rankAfter: ranksById(nextState.players),
    });
  }

  /**
   * Zeilen für das permanente Ranking (rechte Spalte).
   * @returns {Array<{ playerId, name, avatarColor, isHost, score, rank,
   *   roundPoints: number|null, rankChange: 'up'|'down'|null, rankDelta: number|null }>}
   */
  function computeRanking(state) {
    const players = (state && Array.isArray(state.players) && state.players) || [];
    const ranked = rankPlayers(players);
    const byId = {};
    players.forEach((p) => {
      byId[p.id] = p;
    });
    const standings = state && state.game && state.game.standings ? state.game.standings : null;
    return ranked.map((entry) => {
      const p = byId[entry.playerId] || {};
      const delta = standings && standings.deltas ? standings.deltas[entry.playerId] : undefined;
      const before = standings && standings.before ? standings.before[entry.playerId] : undefined;
      const after = standings && standings.rankAfter ? standings.rankAfter[entry.playerId] : undefined;
      let rankChange = null;
      let rankDelta = null;
      if (before && typeof before.rank === 'number' && typeof after === 'number' && after !== before.rank) {
        rankChange = after < before.rank ? 'up' : 'down';
        rankDelta = before.rank - after;
      }
      return {
        playerId: entry.playerId,
        name: p.name || 'Spieler',
        avatarColor: p.avatarColor || null,
        isHost: Boolean(p.isHost),
        score: entry.score,
        rank: entry.rank,
        roundPoints: typeof delta === 'number' && delta !== 0 ? delta : null,
        rankChange,
        rankDelta,
      };
    });
  }

  /* ===== Rundenauswertung: Adapter je Modus und Finale ===== */

  function item(key, label, points, count) {
    const pts = toScore(points);
    if (pts === 0) return null;
    const entry = { key, label, points: pts };
    if (typeof count === 'number' && count > 0) entry.count = count;
    return entry;
  }

  /** „2× getäuscht“ bzw. bei einem Treffer „Getäuscht“. */
  function countLabel(count, word) {
    return count > 1 ? `${count}× ${word}` : word.charAt(0).toUpperCase() + word.slice(1);
  }

  function sumBy(list, fn) {
    return list.reduce((sum, entry) => sum + toScore(fn(entry)), 0);
  }

  function resultOf(reveal, pid) {
    return (reveal.resultsByPlayerId && reveal.resultsByPlayerId[pid]) || null;
  }

  const OVERRATED_LABELS = {
    unanimous: 'Alle einig',
    majority: 'Mehrheit',
    shared_majority: 'Geteilte Mehrheit',
    rebel_win: 'Rebellen-Bonus',
    tiebreak_win: 'Stichwahl gewonnen',
    swing_win: 'Richtig gewechselt',
    strong_tie: 'Starkes Unentschieden',
    patt_win: 'Patt gewonnen',
    defector_win: 'Überläufer-Bonus',
    three_way_win: 'Stichwahl gewonnen',
  };

  function adaptTop3(pid, reveal) {
    const res = resultOf(reveal, pid);
    if (!res) return [];
    if (reveal.variant === 'group_ranking') {
      return [item('t3_podium', `Platz ${res.rank}`, res.pointsDelta)];
    }
    if (reveal.variant === 'quick_vote') {
      const penalty = res.timedOut ? -1 : 0;
      const podium = toScore(res.pointsDelta) - penalty;
      return [
        item('t3_podium', res.isWinner ? 'Platz 1' : 'Platz 2', podium),
        item('timeout', 'Timeout', penalty),
      ];
    }
    if (res.role === 'spotlight') {
      return [item('t3_minitask', 'Besten Rater getippt', res.pointsDelta)];
    }
    const guesses = Array.isArray(res.guesses) ? res.guesses : [];
    const exact = guesses.filter((g) => g && g.matchType === 'exact_pos');
    const hits = guesses.filter((g) => g && g.matchType === 'wrong_pos');
    return [
      item('t3_exact', countLabel(exact.length, 'Volltreffer'), sumBy(exact, (g) => g.points), exact.length),
      item('t3_hit', countLabel(hits.length, 'Treffer (falscher Platz)'), sumBy(hits, (g) => g.points), hits.length),
    ];
  }

  function adaptDoppelgaenger(pid, reveal) {
    const res = resultOf(reveal, pid);
    if (!res) return [];
    const raw = toScore(res.rawPoints);
    const cap = item('dg_cap', 'Punktedeckel', toScore(res.pointsDelta) - raw);
    if (res.role === 'target') {
      return [item('dg_recognized', countLabel(res.recognizedCount, 'erkannt'), raw, res.recognizedCount), cap];
    }
    const cfg = (App.PlayLogic && App.PlayLogic.getDoppelgaengerConfig && App.PlayLogic.getDoppelgaengerConfig()) || {};
    const guessPoints = res.guessedReal ? cfg.guessRealPoints || 1 : 0;
    return [
      item('dg_guess_real', 'Echt erraten', guessPoints),
      item('dg_fooled', countLabel(res.fooledCount, 'getäuscht'), raw - guessPoints, res.fooledCount),
      cap,
    ];
  }

  function adaptMatchMe(pid, reveal) {
    const res = resultOf(reveal, pid);
    if (!res) return [];
    const stages = Array.isArray(reveal.stages) ? reveal.stages : [];
    const items = [];
    let earned = 0;
    let betHits = 0;
    let betPoints = 0;
    stages.forEach((st) => {
      if (!st) return;
      if (Array.isArray(st.survivorIds) && st.survivorIds.includes(pid)) {
        earned += toScore(st.stagePoints);
        items.push(item('mm_stage', `Stufe ${st.stageNumber} gematcht`, st.stagePoints));
      }
      const bet = Array.isArray(st.spectatorBets) ? st.spectatorBets.find((b) => b.playerId === pid) : null;
      if (bet && toScore(bet.pointsDelta) !== 0) {
        betHits += 1;
        betPoints += toScore(bet.pointsDelta);
      }
    });
    items.push(item('mm_bet', countLabel(betHits, 'Wette richtig'), betPoints, betHits));
    items.push(item('mm_cap', 'Punktedeckel', toScore(res.pointsDelta) - earned - betPoints));
    return items;
  }

  function adaptRiskLadder(pid, reveal) {
    const points = toScore(reveal.securedByPlayerId && reveal.securedByPlayerId[pid]);
    if (points === 0) return [];
    if (reveal.courageBonusPlayerId === pid) return [item('rl_courage', 'Mut-Bonus', points)];
    const stage = toScore(reveal.securedAtStageByPlayerId && reveal.securedAtStageByPlayerId[pid]);
    const lastStage = toScore(reveal.totalStages) || 3;
    if (stage >= lastStage) return [item('rl_cleared', `Stufe ${stage} geschafft`, points)];
    return [item('rl_secured', stage > 0 ? `Stufe ${stage} gesichert` : 'Pot gesichert', points)];
  }

  /** Adapter: (playerId, reveal) → items. Punkte kommen immer aus den Ergebnissen der Auswertung. */
  const ADAPTERS = {
    entweder_oder(pid, reveal) {
      const res = resultOf(reveal, pid);
      if (!res) return [];
      if (res.outcome === 'exact') return [item('eo_exact', 'Exakt geschätzt', res.pointsDelta)];
      if (res.outcome === 'near') return [item('eo_near', 'Knapp daneben', res.pointsDelta)];
      if (res.outcome === 'timeout') return [item('timeout', 'Timeout', res.pointsDelta)];
      return [];
    },
    bida(pid, reveal) {
      const res = resultOf(reveal, pid);
      if (!res) return [];
      if (res.outcome === 'timeout') return [item('timeout', 'Timeout', res.pointsDelta)];
      // Nach einem Patt zählt das Urteil der 2. Abstimmung (reveal.patt)
      const moralLabel =
        reveal.moralOutcome === 'tie' ? 'Patt-Urteil' : reveal.patt ? 'Mehrheit nach Patt' : 'Mehrheitsurteil';
      return [
        item('bida_moral', moralLabel, res.moralPoints),
        item(
          'bida_culprit',
          reveal.culpritOutcome === 'shared_winner' ? 'Täter getippt (geteilt)' : 'Täter getippt',
          res.culpritPoints
        ),
      ];
    },
    grenze_ziehen(pid, reveal) {
      const res = resultOf(reveal, pid);
      if (!res) return [];
      // Label nennt, wofür es Punkte gibt: Nähe des Tipps zum Gruppendurchschnitt
      const shared = (tied) => (tied ? ' (geteilt)' : '');
      if (res.outcome === 'first') {
        return [item('gz_first', `Nächster Tipp am Ø${shared(reveal.firstPlaceTied)}`, res.pointsDelta)];
      }
      if (res.outcome === 'second') {
        return [item('gz_second', `Zweitnächster Tipp am Ø${shared(reveal.secondPlaceTied)}`, res.pointsDelta)];
      }
      if (res.outcome === 'third') {
        return [item('gz_third', `Drittnächster Tipp am Ø${shared(reveal.thirdPlaceTied)}`, res.pointsDelta)];
      }
      return [];
    },
    overrated_underrated(pid, reveal) {
      const res = resultOf(reveal, pid);
      if (!res) return [];
      if (res.outcome === 'timeout') return [item('timeout', 'Timeout', res.pointsDelta)];
      const label = OVERRATED_LABELS[res.outcome];
      return label ? [item(`ou_${res.outcome}`, label, res.pointsDelta)] : [];
    },
    nischen_top_3: adaptTop3,
    advocatus_diaboli(pid, reveal) {
      const turns = Array.isArray(reveal.turns) ? reveal.turns : [];
      const items = turns
        .filter((t) => t && t.speakerId === pid)
        .map((t) =>
          item(
            'ad_plea',
            `Plädoyer Ø ${t.formattedAverage || '–'}`,
            Math.max(0, Math.round(toScore(t.pointsAwarded)))
          )
        );
      const detBonus =
        reveal.detectiveBonusByPlayerId &&
        typeof reveal.detectiveBonusByPlayerId[pid] === 'number'
          ? reveal.detectiveBonusByPlayerId[pid]
          : 0;
      if (detBonus > 0) {
        const hits =
          (reveal.detectiveHitsByPlayerId && reveal.detectiveHitsByPlayerId[pid]) || 0;
        items.push(
          item(
            'ad_detective',
            `Wahrer-Kern-Detektiv (${hits} Treffer)`,
            detBonus
          )
        );
      }
      return items;
    },
    doppelgaenger: adaptDoppelgaenger,
    match_me: adaptMatchMe,
    beste_antwort(pid, reveal) {
      const res = resultOf(reveal, pid);
      if (!res) return [];
      return [
        item('ba_podium', `Platz ${res.rank}`, res.podiumPoints),
        item('ba_hater', 'Hater-Strafe', res.haterPenalty),
      ];
    },
    skalen_ranking(pid, reveal) {
      const res = resultOf(reveal, pid);
      if (!res) return [];
      const sortLabel = res.usedSingleSwapRule
        ? 'Fast richtig (1 Tausch)'
        : `${res.correctForeignCount}/${res.totalForeignCount} richtig`;
      return [
        item('sr_sort', sortLabel, res.sortPoints),
        item('sr_troll', 'Troll-Strafe', res.trollPenaltyPoints),
      ];
    },
    finale_risk_ladder: adaptRiskLadder,
    finale_grand_duel(pid, reveal) {
      const res = resultOf(reveal, pid);
      // Jury und Verlierer bekommen keine Punkte
      if (!res || res.role === 'jury') return [];
      if (res.outcome === 'tie') return [item('gd_tie', 'Duell-Patt', res.pointsDelta)];
      if (res.outcome !== 'winner') return [];
      return [item('gd_win', reveal.isForfeit ? 'Duell kampflos gewonnen' : 'Duell gewonnen', res.pointsDelta)];
    },
  };

  function sumItems(items) {
    return items.reduce((sum, entry) => sum + toScore(entry.points), 0);
  }

  function namesOf(ctx) {
    const names = { ...((ctx && ctx.namesById) || {}) };
    ((ctx && ctx.players) || []).forEach((p) => {
      if (p && p.id && !(p.id in names)) names[p.id] = p.name || '';
    });
    return names;
  }

  /**
   * Spieler mit Zeile: Teilnehmer der Runde, die noch in der Lobby sind (ctx.players),
   * plus anwesende Spieler mit Punkten ≠ 0. Ohne ctx: alle Schlüssel aus scoreDeltas.
   */
  function resolveScoringIds(deltas, ctx) {
    const present =
      ctx && Array.isArray(ctx.players) ? new Set(ctx.players.map((p) => p && p.id)) : null;
    const participantIds = ctx && Array.isArray(ctx.participantIds) ? ctx.participantIds : null;
    const ids = [];
    const add = (pid) => {
      if (pid && !ids.includes(pid) && (!present || present.has(pid))) ids.push(pid);
    };
    if (participantIds) participantIds.forEach(add);
    Object.keys(deltas).forEach((pid) => {
      if (!participantIds || toScore(deltas[pid]) !== 0) add(pid);
    });
    return ids;
  }

  /**
   * Baut die einheitliche Rundenauswertung aus den Reveal-Daten eines Modus.
   * @param {string} formatId  Modus bzw. 'finale_risk_ladder' / 'finale_grand_duel'
   * @param {any} reveal       Ergebnis der Auswertung; reveal.scoreDeltas = Basispunkte (ohne All-In)
   * @param {{ participantIds?: string[], players?: Array<{ id: string, name?: string }>,
   *   namesById?: Record<string, string>, allInSettlement?: any }} [ctx]
   * Weicht die Summe der Adapter-Gründe von scoreDeltas ab, ergänzt ein Eintrag
   * 'unassigned' die Differenz (checkConsistency meldet ihn) – total stimmt also immer.
   */
  function buildRoundScoring(formatId, reveal, ctx) {
    const data = reveal || {};
    const deltas = data.scoreDeltas || {};
    const adapter = ADAPTERS[formatId] || null;
    const byPlayer = {};
    resolveScoringIds(deltas, ctx).forEach((pid) => {
      const items = (adapter ? adapter(pid, data) : []).filter(Boolean);
      const total = toScore(deltas[pid]);
      const rest = total - sumItems(items);
      if (rest !== 0) items.push({ key: 'unassigned', label: 'Weitere Punkte', points: rest });
      byPlayer[pid] = { total, items };
    });
    const scoring = { byPlayer, order: sortScoringOrder(byPlayer, ctx) };
    return ctx && ctx.allInSettlement ? appendAllInItems(scoring, ctx.allInSettlement, ctx) : scoring;
  }

  /**
   * Ergänzt die All-In-Einsätze (gewonnen/verloren) als eigene Gründe. Rein.
   * @param {{ byPlayer: Record<string, { total: number, items: any[] }>, order: string[] }} scoring
   * @param {{ resultsByPlayerId?: Record<string, { wagerDelta?: number }> }} settlement
   * @param {{ players?: any[], namesById?: Record<string, string> }} [ctx] nur für die Sortierung
   */
  function appendAllInItems(scoring, settlement, ctx) {
    const results = (settlement && settlement.resultsByPlayerId) || {};
    const byPlayer = {};
    Object.keys((scoring && scoring.byPlayer) || {}).forEach((pid) => {
      const entry = scoring.byPlayer[pid];
      const wager = toScore(results[pid] && results[pid].wagerDelta);
      byPlayer[pid] =
        wager === 0
          ? entry
          : {
              total: entry.total + wager,
              items: entry.items.concat([
                item(wager > 0 ? 'allin_won' : 'allin_lost', wager > 0 ? 'Einsatz gewonnen' : 'Einsatz verloren', wager),
              ]),
            };
    });
    return { byPlayer, order: sortScoringOrder(byPlayer, ctx, scoring && scoring.order) };
  }

  /** Reihenfolge: total absteigend, dann Name (ohne Namen: bisherige Reihenfolge). */
  function sortScoringOrder(byPlayer, ctx, previousOrder) {
    const names = namesOf(ctx);
    const prevIndex = {};
    (previousOrder || []).forEach((pid, idx) => {
      prevIndex[pid] = idx;
    });
    return Object.keys(byPlayer).sort(
      (a, b) =>
        byPlayer[b].total - byPlayer[a].total ||
        compareNames(names[a], names[b]) ||
        (prevIndex[a] || 0) - (prevIndex[b] || 0)
    );
  }

  /**
   * Prüft die Rundenauswertung einer aufgelösten Runde gegen die tatsächliche
   * Punkteänderung (game.standings). Liefert eine Liste von Abweichungen
   * ({ playerId, kind, expected, actual }); leer = alles stimmig.
   * - 'missing': Auflösung ohne reveal.scoring
   * - 'items': Summe der Gründe ≠ total
   * - 'unassigned': ein Adapter hat Punkte nicht zugeordnet
   * - 'standings': total ≠ standings.deltas (gehören die standings zu einer anderen
   *   Runde, hat sich der Stand in dieser Runde nicht geändert → erwartet 0)
   */
  function checkConsistency(state) {
    const game = state && state.game;
    const round = game && game.round;
    if (!round || round.phase !== 'reveal' || !round.reveal) return [];
    const scoring = round.reveal.scoring;
    if (!scoring || !scoring.byPlayer) {
      return [{ playerId: null, kind: 'missing', expected: null, actual: null }];
    }
    const presentIds = new Set(((state && state.players) || []).map((p) => p && p.id));
    const standings = game.standings || null;
    const sameRound = Boolean(standings && standings.roundKey === getRoundKey(game));
    const mismatches = [];
    Object.keys(scoring.byPlayer).forEach((pid) => {
      if (!presentIds.has(pid)) return;
      const entry = scoring.byPlayer[pid];
      const items = Array.isArray(entry.items) ? entry.items : [];
      const itemSum = sumItems(items);
      if (itemSum !== entry.total) {
        mismatches.push({ playerId: pid, kind: 'items', expected: entry.total, actual: itemSum });
      }
      const unassigned = items.find((it) => it && it.key === 'unassigned');
      if (unassigned) {
        mismatches.push({ playerId: pid, kind: 'unassigned', expected: 0, actual: unassigned.points });
      }
      if (!sameRound) {
        if (entry.total !== 0) {
          mismatches.push({ playerId: pid, kind: 'standings', expected: entry.total, actual: 0 });
        }
      } else if (standings.deltas && typeof standings.deltas[pid] === 'number') {
        if (standings.deltas[pid] !== entry.total) {
          mismatches.push({
            playerId: pid,
            kind: 'standings',
            expected: entry.total,
            actual: standings.deltas[pid],
          });
        }
      }
    });
    return mismatches;
  }

  App.Scoring = {
    rankPlayers,
    getRoundKey,
    applyStandings,
    computeRanking,
    buildRoundScoring,
    appendAllInItems,
    sortScoringOrder,
    checkConsistency,
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
