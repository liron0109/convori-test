/**
 * UI-Controller, Host-State-Machine, Warteraum-Teambuilder, Reveal-Views und Bot-Automatik
 * für den 2. Grundmodus „Coop-Modus (Duo / 2er-Teams)“.
 */
(function (root) {
  'use strict';

  const App = (root.KonversationApp = root.KonversationApp || {});

  function createCoopController(ctx) {
    const CL = () => App.CoopLogic;
    const CD = () => App.CoopData;
    const esc = ctx.escapeHtml;

    // Host-private Speicher (geheime Eingaben bis zur Auflösung)
    const hostPrivateByRound = {};

    // Lokaler Client-Zustand pro Runde/Stufe
    let localRoundKey = null;
    let localWerEherPick = null;
    let localArbeitRole = null;
    let localTextDraft = '';
    let localGlError = '';
    let localLockedKey = null;
    let localDraftTimer = null;

    function resetAllLocalState() {
      Object.keys(hostPrivateByRound).forEach((k) => delete hostPrivateByRound[k]);
      localRoundKey = null;
      localWerEherPick = null;
      localArbeitRole = null;
      localTextDraft = '';
      localGlError = '';
      localLockedKey = null;
      if (localDraftTimer) {
        root.clearTimeout(localDraftTimer);
        localDraftTimer = null;
      }
    }

    function syncLocalRoundContext(round) {
      if (!round) return;
      const stage = round.gl ? round.gl.stage : 0;
      const key = `${round.roundIndex}:${round.phase}:${stage}`;
      if (localRoundKey !== key) {
        localRoundKey = key;
        localWerEherPick = null;
        localArbeitRole = null;
        localTextDraft = '';
        localGlError = '';
        localLockedKey = null;
      }
    }

    function isCoopLobby(state) {
      return Boolean(state && state.settings && state.settings.baseMode === 'coop');
    }

    function getCoopSettings(state) {
      return CL().normalizeCoopSettings(state && state.settings && state.settings.coopSettings);
    }

    function getRoster(state) {
      const players = (state && state.players) || [];
      return CL().getDuoTeamRoster(players, getCoopSettings(state));
    }

    function getTeams(state) {
      if (state && state.game && state.game.isCoopMode && Array.isArray(state.game.teams)) {
        return state.game.teams;
      }
      return getRoster(state).completeTeams;
    }

    function validateStart(state) {
      const players = (state && state.players) || [];
      return CL().validateCoopStart(players, getCoopSettings(state));
    }

    function findPlayer(state, playerId) {
      if (!playerId) return null;
      if (typeof ctx.findPlayerForDisplay === 'function') {
        const found = ctx.findPlayerForDisplay(playerId);
        if (found) return found;
      }
      const list = (state && state.players) || [];
      return list.find((p) => p.id === playerId) || null;
    }

    function findTeamForPlayer(teams, playerId) {
      return (Array.isArray(teams) ? teams : []).find(
        (t) => Array.isArray(t.playerIds) && t.playerIds.includes(playerId)
      ) || null;
    }

    function getPlayerColor(player) {
      if (!player) return 'coral';
      if (typeof ctx.getPlayerColorAttr === 'function') {
        return ctx.getPlayerColorAttr(player);
      }
      return player.color || 'coral';
    }

    function updateCoopSettings(updater) {
      const session = ctx.getSession();
      if (!ctx.isHost() || !session) return;
      session.updateState((prev) => {
        if (!prev || prev.status !== 'waiting') return prev;
        const cur = CL().normalizeCoopSettings(prev.settings && prev.settings.coopSettings);
        const nextCoop = typeof updater === 'function' ? updater(cur, prev) : { ...cur, ...updater };
        return {
          ...prev,
          settings: {
            ...prev.settings,
            coopSettings: CL().normalizeCoopSettings(nextCoop),
          },
        };
      });
    }

    /* =====================================================================
     * WARTERAUM: 2er-Team-Builder & Duo-Einstellungen
     * ===================================================================== */

    function renderWaitingRoomSettings(state, hostCanEdit) {
      const cs = getCoopSettings(state);
      const roster = getRoster(state);
      const check = validateStart(state);
      const me = ctx.getProfile();
      const myId = me ? me.id : null;
      const myTeam = roster.teams.find((t) => t.playerIds.includes(myId)) || null;
      const modes = CD().COOP_MODES || [];
      const presets = CD().COOP_PRESETS || [];
      const cfg = CD().COOP_CONFIG || { minTimerSeconds: 10, maxTimerSeconds: 180 };

      const unassignedHtml =
        roster.unassignedPlayerIds.length > 0
          ? `
          <div class="coop-unassigned-tray" role="status">
            <div class="coop-unassigned-tray__head">
              <strong>Noch ohne 2er-Team (${roster.unassignedPlayerIds.length})</strong>
              <span>Jeder muss vor dem Start einem Duo beitreten.</span>
            </div>
            <div class="coop-unassigned-pills">
              ${roster.unassignedPlayerIds
                .map((pid) => {
                  const p = findPlayer(state, pid);
                  if (!p) return '';
                  const isMe = pid === myId;
                  return `
                    <span class="coop-player-chip ${isMe ? 'is-me' : ''}" data-player-color="${esc(getPlayerColor(p))}">
                      ${ctx.renderPlayerAvatar(p, 'xs')}
                      <span>${esc(p.name)}${isMe ? ' (Du)' : ''}</span>
                    </span>
                  `;
                })
                .join('')}
            </div>
          </div>
        `
          : '';

      const teamsGridHtml = roster.teams
        .map((team) => {
          const isFull = team.playerIds.length >= 2;
          const amInThisTeam = Boolean(myId && team.playerIds.includes(myId));
          const slotsHtml = [0, 1]
            .map((slotIdx) => {
              const pid = team.playerIds[slotIdx] || null;
              const p = pid ? findPlayer(state, pid) : null;
              if (p) {
                const isMe = pid === myId;
                const canRemove = isMe || hostCanEdit;
                return `
                  <div class="coop-slot is-filled" data-player-color="${esc(getPlayerColor(p))}">
                    <span class="coop-slot__side">${slotIdx === 0 ? 'Links' : 'Rechts'}</span>
                    <div class="coop-slot__player">
                      ${ctx.renderPlayerAvatar(p, 'sm')}
                      <span class="coop-slot__name">${esc(p.name)}${isMe ? ' (Du)' : ''}</span>
                    </div>
                    ${
                      canRemove
                        ? `<button type="button" class="coop-slot__remove" data-coop-action="remove-from-team" data-player-id="${esc(pid)}" title="Aus Duo entfernen" aria-label="${esc(p.name)} aus ${esc(team.name)} entfernen">×</button>`
                        : ''
                    }
                  </div>
                `;
              }
              // Freier Slot: Spieler kann selbst beitreten (oder Host kann einen unzugewiesenen Spieler reinsetzen)
              return `
                <div class="coop-slot is-empty">
                  <span class="coop-slot__side">${slotIdx === 0 ? 'Links' : 'Rechts'}</span>
                  ${
                    !amInThisTeam && !isFull && myId
                      ? `<button type="button" class="knopf knopf--klein knopf--leise" data-coop-action="join-team" data-team-id="${esc(team.id)}">Beitreten</button>`
                      : `<span class="coop-slot__placeholder">Freier Platz</span>`
                  }
                </div>
              `;
            })
            .join('');

          const hostQuickAssign =
            hostCanEdit && !isFull && roster.unassignedPlayerIds.length > 0
              ? `
              <div class="coop-team-card__assign">
                <select class="coop-assign-select" data-coop-assign-team="${esc(team.id)}" aria-label="Spieler zu ${esc(team.name)} hinzufügen">
                  <option value="">+ Spieler zuweisen …</option>
                  ${roster.unassignedPlayerIds
                    .map((pid) => {
                      const p = findPlayer(state, pid);
                      return p ? `<option value="${esc(pid)}">${esc(p.name)}</option>` : '';
                    })
                    .join('')}
                </select>
              </div>
            `
              : '';

          return `
            <article class="coop-team-card ${isFull ? 'is-complete' : team.playerIds.length === 1 ? 'is-incomplete' : ''}" data-team-color="${esc(team.color)}">
              <header class="coop-team-card__head">
                <span class="coop-team-badge" data-team-color="${esc(team.color)}">${esc(team.badge)}</span>
                ${
                  hostCanEdit
                    ? `<input type="text" class="coop-team-name-input" data-coop-team-name="${esc(team.id)}" value="${esc(team.name)}" maxlength="24" aria-label="Teamname für ${esc(team.defaultName)}" />`
                    : `<strong class="coop-team-card__title">${esc(team.name)}</strong>`
                }
                <span class="coop-team-card__status">${team.playerIds.length}/2</span>
              </header>
              <div class="coop-team-slots">
                ${slotsHtml}
              </div>
              ${hostQuickAssign}
            </article>
          `;
        })
        .join('');

      const presetsHtml = presets
        .map(
          (p) => `
          <button
            type="button"
            class="set-karte lobby-preset-card ${cs.preset === p.id ? 'is-active' : ''}"
            data-coop-action="select-preset"
            data-preset-id="${esc(p.id)}"
            aria-pressed="${cs.preset === p.id ? 'true' : 'false'}"
            ${hostCanEdit ? '' : 'disabled'}
          >
            <strong>${esc(p.label)}</strong>
            <span>${esc(p.description)}</span>
          </button>
        `
        )
        .join('');

      const isSingle = cs.modeType === 'single';
      const Z = root.IMPULS_ZEICHEN || {};
      const Teile = root.IMPULS_TEILE;
      const modusZeichen = (id) => {
        const mod = Teile && Teile.MODUS && Teile.MODUS[id];
        return (mod && Z[mod.z]) || '';
      };
      const modesHtml = modes
        .map((m) => {
          const active = isSingle ? cs.singleMode === m.id : cs.selectedModes.includes(m.id);
          return `
            <button
              type="button"
              class="lobby-format-tile stapel ${active ? 'is-selected' : 'ist-raus'}"
              data-coop-action="toggle-mode"
              data-mode-id="${esc(m.id)}"
              data-mode="${esc(m.id)}"
              aria-pressed="${active ? 'true' : 'false'}"
              title="${esc(m.label)} · ${esc(m.subtitle)}"
              ${hostCanEdit ? '' : 'disabled'}
            >
              <span class="stapel__zahl" aria-hidden="true">${active ? esc(m.pointsLabel) : '–'}</span>
              ${modusZeichen(m.id)}
              <span class="stapel__name">${esc(m.shortLabel || m.label)}</span>
            </button>
          `;
        })
        .join('');

      return `
        <section class="aufbau__block lobby-settings-card coop-teams-block" aria-label="2er-Teams bilden" data-lande style="--i:2">
          <header class="coop-teams-head">
            <div>
              <h2 class="abschnitt-titel">2er-Teams bilden</h2>
              <p class="lobby-card-hint">${
                check.ok
                  ? esc(check.message)
                  : esc(check.message)
              }</p>
            </div>
            <div class="coop-teams-actions">
              ${
                myTeam
                  ? `<button type="button" class="knopf knopf--klein knopf--leise" data-coop-action="leave-own-team">Mein Duo verlassen</button>`
                  : ''
              }
              ${
                hostCanEdit
                  ? `<button type="button" class="knopf knopf--klein" data-coop-action="shuffle-teams">Zufällig durchmischen</button>`
                  : ''
              }
            </div>
          </header>

          ${unassignedHtml}

          <div class="coop-teams-grid">
            ${teamsGridHtml}
          </div>
        </section>

        <section class="aufbau__block lobby-settings-card" aria-label="Duo-Spielset" data-lande style="--i:3">
          <header>
            <h2 class="abschnitt-titel">Spielset</h2>
            <p class="lobby-card-hint">${hostCanEdit ? 'Wie lang soll eure Duo-Runde werden?' : 'Vom Host festgelegt'}</p>
          </header>
          <div class="sets lobby-presets-grid" role="group" aria-label="Duo-Spielset">
            ${presetsHtml}
          </div>
        </section>

        <section class="aufbau__block lobby-settings-card" aria-label="Duo-Modi wählen" data-lande style="--i:4">
          <header>
            <h2 class="abschnitt-titel">4 Koop-Modi</h2>
            <p class="lobby-card-hint">${
              isSingle
                ? 'Einzelner Modus für alle Blöcke'
                : `${cs.selectedModes.length} von ${modes.length} Modi in der Rotation`
            }</p>
          </header>

          <div class="arten lobby-mode-type-switch" role="group" aria-label="Modus-Typ">
            <button type="button" class="lobby-pill-option ${!isSingle ? 'is-active' : ''}" data-coop-action="set-mode-type" data-mode-type="mixed" aria-pressed="${!isSingle ? 'true' : 'false'}" ${hostCanEdit ? '' : 'disabled'}>Gemischte Rotation</button>
            <button type="button" class="lobby-pill-option ${isSingle ? 'is-active' : ''}" data-coop-action="set-mode-type" data-mode-type="single" aria-pressed="${isSingle ? 'true' : 'false'}" ${hostCanEdit ? '' : 'disabled'}>Einzelner Modus</button>
          </div>

          <div class="einsatz einsatz--coop lobby-format-grid" role="group" aria-label="Coop-Modi wählen">
            ${modesHtml}
          </div>

          <div class="coop-tuning-grid">
            <div class="coop-tuning-row">
              <span class="coop-tuning-row__label">Modus-Blöcke</span>
              <div class="lobby-stepper">
                <button type="button" class="knopf knopf--klein knopf--leise" data-coop-action="step-blocks" data-delta="-1" ${!hostCanEdit || cs.blockCount <= 1 ? 'disabled' : ''}>−</button>
                <strong>${cs.blockCount}</strong>
                <button type="button" class="knopf knopf--klein knopf--leise" data-coop-action="step-blocks" data-delta="1" ${!hostCanEdit || cs.blockCount >= 12 ? 'disabled' : ''}>+</button>
              </div>
            </div>

            <div class="coop-tuning-row">
              <span class="coop-tuning-row__label">Unterrunden je Block</span>
              <div class="lobby-stepper">
                <button type="button" class="knopf knopf--klein knopf--leise" data-coop-action="step-subrounds" data-delta="-1" ${!hostCanEdit || cs.subRoundsPerMode <= 1 ? 'disabled' : ''}>−</button>
                <strong>${cs.subRoundsPerMode}</strong>
                <button type="button" class="knopf knopf--klein knopf--leise" data-coop-action="step-subrounds" data-delta="1" ${!hostCanEdit || cs.subRoundsPerMode >= 4 ? 'disabled' : ''}>+</button>
              </div>
            </div>

            <div class="coop-tuning-row">
              <span class="coop-tuning-row__label">Runden-Timer</span>
              <div class="lobby-stepper">
                <button type="button" class="knopf knopf--klein knopf--leise" data-coop-action="step-timer" data-delta="-5" ${!hostCanEdit || cs.roundTimerSeconds <= cfg.minTimerSeconds ? 'disabled' : ''}>−5s</button>
                <strong>${cs.roundTimerSeconds} s</strong>
                <button type="button" class="knopf knopf--klein knopf--leise" data-coop-action="step-timer" data-delta="5" ${!hostCanEdit || cs.roundTimerSeconds >= cfg.maxTimerSeconds ? 'disabled' : ''}>+5s</button>
              </div>
            </div>
          </div>
        </section>
      `;
    }

    /* =====================================================================
     * RECHTE SPALTE: DUO-SCOREBOARD & TISCH-ÜBERSICHT
     * ===================================================================== */

    function updateCoopRankingRegion(regionEl, state) {
      if (!regionEl || !state) return;
      const isPlaying = state.status === 'playing' || state.status === 'finished';
      const teams = isPlaying && state.game && state.game.teams
        ? CL().computeCoopStandings(state.game.teams)
        : getRoster(state).teams;
      const roster = !isPlaying ? getRoster(state) : null;
      const deltaMap =
        isPlaying && state.game && state.game.round && state.game.round.lastDeltaByTeamId
          ? state.game.round.lastDeltaByTeamId
          : {};

      const sig = JSON.stringify({
        status: state.status,
        teams: teams.map((t) => [t.id, t.name, t.score, t.playerIds, deltaMap[t.id] || 0]),
        unassigned: roster ? roster.unassignedPlayerIds : [],
        pCount: (state.players || []).length,
      });
      if (regionEl.dataset.coopRankSig === sig) return;
      regionEl.dataset.coopRankSig = sig;

      const isSingleDuo = isPlaying && teams.length === 1;
      const title = isPlaying
        ? isSingleDuo
          ? 'Euer Team-Score'
          : 'Duo-Ranking'
        : '2er-Teams';
      const sub = isPlaying
        ? `${teams.length} ${teams.length === 1 ? 'Duo' : 'Duos'}`
        : `${(state.players || []).length} am Tisch`;

      const rowsHtml = teams
        .filter((t) => isPlaying || t.playerIds.length > 0)
        .map((team) => {
          const names = team.playerIds
            .map((pid) => {
              const p = findPlayer(state, pid);
              return p ? p.name : '?';
            })
            .join(' & ');
          const delta = Number(deltaMap[team.id]) || 0;
          return `
            <li class="coop-rank-row" data-team-color="${esc(team.color)}">
              <span class="coop-rank-row__badge" data-team-color="${esc(team.color)}">${
                isPlaying ? (isSingleDuo ? '★' : `#${team.rank}`) : esc(team.badge)
              }</span>
              <div class="coop-rank-row__info">
                <strong>${esc(team.name)}</strong>
                <span>${esc(names || 'Noch leer')}</span>
              </div>
              <div class="coop-rank-row__score">
                ${
                  isPlaying
                    ? `<strong>${team.score}</strong>${delta > 0 ? `<span class="coop-rank-delta">+${delta}</span>` : ''}`
                    : `<span class="etikett">${team.playerIds.length}/2</span>`
                }
              </div>
            </li>
          `;
        })
        .join('');

      const emptyNote =
        !isPlaying && roster && roster.activeTeams.length === 0
          ? '<p class="coop-rank-empty">Noch keine Duos gebildet. Tretet links einem 2er-Team bei oder klickt auf „Zufällig durchmischen“.</p>'
          : '';

      regionEl.innerHTML = `
        <section class="lobby-ranking tischrunde coop-ranking-box" aria-labelledby="coop-ranking-title">
          <div class="tischrunde__kopf">
            <h2 class="lobby-ranking__title" id="coop-ranking-title">${esc(title)}</h2>
            <span class="lobby-ranking__sub etikett">${esc(sub)}</span>
          </div>
          ${emptyNote}
          <ol class="coop-rank-list">
            ${rowsHtml}
          </ol>
          <div class="lobby-ranking__extra" data-coop-bot-slot></div>
        </section>
      `;
    }

    /* =====================================================================
     * SPIELSTART & RUNDEN-INITIALISIERUNG (HOST)
     * ===================================================================== */

    function createRoundState(entry, roundIndex, totalRounds, teams, cs) {
      const now = Date.now();
      const duration = cs.roundTimerSeconds || 45;
      const timer = App.LobbySync.createTimerState(duration, true);
      const base = {
        isCoopMode: true,
        isInteractive: true,
        roundIndex,
        totalRounds,
        blockIndex: entry.blockIndex,
        blockTotal: entry.blockTotal,
        subRoundIndex: entry.subRoundIndex,
        subRoundTotal: entry.subRoundTotal,
        formatId: entry.modeId,
        card: entry.card,
        focusSlot: entry.focusSlot,
        phase: 'input', // 'input' | 'gl_stage_reveal' | 'reveal'
        timer,
        earlyResolveAt: null,
        submittedPlayerIds: [],
        lastDeltaByTeamId: {},
        results: null,
        startedAt: now,
      };

      if (entry.modeId === 'duo_partner_quiz') {
        base.pq = {
          approvedByTeamId: {},
          activeVoteTeamId: null,
          voteByPlayerId: {},
          voteEligibleIds: [],
        };
      }

      if (entry.modeId === 'duo_gedankenlesen') {
        base.gl = {
          stage: 1,
          maxStages: (CD().COOP_CONFIG && CD().COOP_CONFIG.gedankenlesenMaxStages) || 3,
          historyByTeamId: {},
          solvedByTeamId: {},
        };
      }

      hostPrivateByRound[roundIndex] = {
        submissions: {},
        drafts: {},
      };

      return base;
    }

    function startCoopGame() {
      const session = ctx.getSession();
      const state = ctx.getLobbyState();
      if (!ctx.isHost() || !session || !state) return;

      const check = validateStart(state);
      if (!check.ok) {
        ctx.showToast(check.message);
        return;
      }

      resetAllLocalState();
      const cs = getCoopSettings(state);
      const teams = check.roster.completeTeams.map((t) => ({
        ...t,
        score: 0,
      }));
      const schedule = CL().buildCoopSchedule(cs);
      if (!schedule.length) {
        ctx.showToast('Konnte keinen Spielplan erzeugen.');
        return;
      }

      const firstRound = createRoundState(schedule[0], 0, schedule.length, teams, cs);

      session.updateState((prev) => ({
        ...prev,
        status: 'playing',
        game: {
          isCoopMode: true,
          startedAt: Date.now(),
          teams,
          schedule,
          roundIndex: 0,
          totalRounds: schedule.length,
          timer: firstRound.timer,
          round: firstRound,
        },
      }));
    }

    function advanceCoopRound() {
      const session = ctx.getSession();
      const state = ctx.getLobbyState();
      if (!ctx.isHost() || !session || !state || !state.game || !state.game.isCoopMode) return;

      const game = state.game;
      const nextIdx = (game.roundIndex || 0) + 1;
      if (nextIdx >= game.schedule.length) {
        session.updateState((prev) => ({
          ...prev,
          status: 'finished',
          game: {
            ...prev.game,
            finishedAt: Date.now(),
            timer: null,
          },
        }));
        return;
      }

      const cs = getCoopSettings(state);
      const nextRound = createRoundState(
        game.schedule[nextIdx],
        nextIdx,
        game.schedule.length,
        game.teams,
        cs
      );

      session.updateState((prev) => ({
        ...prev,
        game: {
          ...prev.game,
          roundIndex: nextIdx,
          timer: nextRound.timer,
          round: nextRound,
        },
      }));
    }

    /* =====================================================================
     * AKTIVE SPIELER & AUFLÖSUNG (HOST)
     * ===================================================================== */

    function getActivePlayerIdsForRound(game, round) {
      const teams = (game && game.teams) || [];
      if (round.formatId === 'duo_gedankenlesen' && round.gl) {
        const solved = round.gl.solvedByTeamId || {};
        const ids = [];
        teams.forEach((t) => {
          if (!solved[t.id]) {
            t.playerIds.forEach((pid) => ids.push(pid));
          }
        });
        return ids;
      }
      const ids = [];
      teams.forEach((t) => {
        t.playerIds.forEach((pid) => ids.push(pid));
      });
      return ids;
    }

    function applyScoreDeltas(teams, deltaByTeamId) {
      return (Array.isArray(teams) ? teams : []).map((t) => ({
        ...t,
        score: Math.max(0, (Number(t.score) || 0) + (Number(deltaByTeamId[t.id]) || 0)),
      }));
    }

    function mergeSubmissionsWithDrafts(round) {
      const priv = hostPrivateByRound[round.roundIndex] || { submissions: {}, drafts: {} };
      const merged = { ...priv.submissions };
      Object.keys(priv.drafts || {}).forEach((pid) => {
        if (merged[pid]) return;
        const d = priv.drafts[pid];
        if (!d) return;
        // Bei Gedankenlesen nur gültige (Anti-Cheese bestandene) Drafts auto-submitten
        if (round.formatId === 'duo_gedankenlesen') {
          const state = ctx.getLobbyState();
          const teams = (state && state.game && state.game.teams) || [];
          const myTeam = findTeamForPlayer(teams, pid);
          const priorWords = getPriorWordsForTeam(round, myTeam ? myTeam.id : null);
          const check = CL().validateGedankenlesenWord(d.word, round.card && round.card.word, priorWords);
          if (check.ok) {
            merged[pid] = { word: check.display, autoSubmitted: true };
          }
        } else {
          merged[pid] = { ...d, autoSubmitted: true };
        }
      });
      return merged;
    }

    function getPriorWordsForTeam(round, teamId) {
      if (!round || !round.gl || !teamId) return [];
      const hist = (round.gl.historyByTeamId && round.gl.historyByTeamId[teamId]) || [];
      const out = [];
      hist.forEach((h) => {
        if (h.leftWord) out.push(h.leftWord);
        if (h.rightWord) out.push(h.rightWord);
      });
      return out;
    }

    function resolveCurrentCoopInput() {
      const session = ctx.getSession();
      const state = ctx.getLobbyState();
      if (!ctx.isHost() || !session || !state || !state.game || !state.game.round) return;
      const game = state.game;
      const round = game.round;
      if (round.phase !== 'input') return;

      const subs = mergeSubmissionsWithDrafts(round);
      const teams = game.teams || [];

      if (round.formatId === 'duo_wer_eher') {
        const results = CL().evaluateWerEher(teams, subs);
        const deltaMap = {};
        results.forEach((r) => {
          deltaMap[r.teamId] = r.points;
        });
        session.updateState((prev) => ({
          ...prev,
          game: {
            ...prev.game,
            teams: applyScoreDeltas(prev.game.teams, deltaMap),
            timer: null,
            round: {
              ...prev.game.round,
              phase: 'reveal',
              timer: null,
              earlyResolveAt: null,
              results,
              lastDeltaByTeamId: deltaMap,
            },
          },
        }));
        return;
      }

      if (round.formatId === 'duo_partner_quiz') {
        const results = CL().evaluatePartnerQuiz(teams, subs, round.focusSlot, {});
        const deltaMap = {};
        results.forEach((r) => {
          deltaMap[r.teamId] = r.points;
        });
        session.updateState((prev) => ({
          ...prev,
          game: {
            ...prev.game,
            teams: applyScoreDeltas(prev.game.teams, deltaMap),
            timer: null,
            round: {
              ...prev.game.round,
              phase: 'reveal',
              timer: null,
              earlyResolveAt: null,
              results,
              lastDeltaByTeamId: deltaMap,
              pq: {
                ...(prev.game.round.pq || {}),
                rawSubmissions: subs,
              },
            },
          },
        }));
        return;
      }

      if (round.formatId === 'duo_arbeitsteilung') {
        const results = CL().evaluateArbeitsteilung(teams, subs);
        const deltaMap = {};
        results.forEach((r) => {
          deltaMap[r.teamId] = r.points;
        });
        session.updateState((prev) => ({
          ...prev,
          game: {
            ...prev.game,
            teams: applyScoreDeltas(prev.game.teams, deltaMap),
            timer: null,
            round: {
              ...prev.game.round,
              phase: 'reveal',
              timer: null,
              earlyResolveAt: null,
              results,
              lastDeltaByTeamId: deltaMap,
            },
          },
        }));
        return;
      }

      if (round.formatId === 'duo_gedankenlesen' && round.gl) {
        const stage = round.gl.stage || 1;
        const maxStages = round.gl.maxStages || 3;
        const evalRes = CL().evaluateGedankenlesenStage(
          teams,
          stage,
          subs,
          round.gl.historyByTeamId,
          round.gl.solvedByTeamId
        );
        const deltaMap = {};
        evalRes.newlySolvedTeamIds.forEach((tid) => {
          deltaMap[tid] = evalRes.solvedByTeamId[tid].points;
        });
        const isFinalReveal = evalRes.allSolved || stage >= maxStages;

        session.updateState((prev) => ({
          ...prev,
          game: {
            ...prev.game,
            teams: applyScoreDeltas(prev.game.teams, deltaMap),
            timer: null,
            round: {
              ...prev.game.round,
              phase: isFinalReveal ? 'reveal' : 'gl_stage_reveal',
              timer: null,
              earlyResolveAt: null,
              lastDeltaByTeamId: deltaMap,
              gl: {
                ...prev.game.round.gl,
                historyByTeamId: evalRes.historyByTeamId,
                solvedByTeamId: evalRes.solvedByTeamId,
              },
            },
          },
        }));
      }
    }

    function startNextGedankenlesenStage() {
      const session = ctx.getSession();
      const state = ctx.getLobbyState();
      if (!ctx.isHost() || !session || !state || !state.game || !state.game.round) return;
      const round = state.game.round;
      if (round.formatId !== 'duo_gedankenlesen' || !round.gl) return;
      const nextStage = (round.gl.stage || 1) + 1;
      if (nextStage > (round.gl.maxStages || 3)) return;

      // Falls inzwischen alle per Host-Override gelöst wurden, direkt zum Reveal
      const allSolved = (state.game.teams || []).every((t) => Boolean(round.gl.solvedByTeamId[t.id]));
      if (allSolved) {
        session.updateState((prev) => ({
          ...prev,
          game: {
            ...prev.game,
            timer: null,
            round: {
              ...prev.game.round,
              phase: 'reveal',
              timer: null,
            },
          },
        }));
        return;
      }

      const cs = getCoopSettings(state);
      const timer = App.LobbySync.createTimerState(cs.roundTimerSeconds || 45, true);
      hostPrivateByRound[round.roundIndex] = { submissions: {}, drafts: {} };

      session.updateState((prev) => ({
        ...prev,
        game: {
          ...prev.game,
          timer,
          round: {
            ...prev.game.round,
            phase: 'input',
            timer,
            earlyResolveAt: null,
            submittedPlayerIds: [],
            gl: {
              ...prev.game.round.gl,
              stage: nextStage,
            },
          },
        },
      }));
    }

    /* =====================================================================
     * TIMER-TICKS & ABLAUF (HOST)
     * ===================================================================== */

    function onTimerTick(game, hostNow) {
      if (!ctx.isHost() || !game || !game.isCoopMode || !game.round) return;
      const round = game.round;
      if (round.phase === 'input' && round.earlyResolveAt && hostNow >= round.earlyResolveAt) {
        resolveCurrentCoopInput();
      }
    }

    function onTimerExpired(round) {
      if (!ctx.isHost() || !round || !round.isCoopMode) return;
      if (round.phase === 'input') {
        resolveCurrentCoopInput();
      }
    }

    /* =====================================================================
     * HOST-AKTIONEN (WARTERAUM + IM SPIEL)
     * ===================================================================== */

    function handleHostRoundAction(info) {
      if (!ctx.isHost() || !info) return;
      const session = ctx.getSession();
      const state = ctx.getLobbyState();
      if (!session || !state) return;

      // 1) Warteraum-Aktionen (roundIndex === -1): jeder Spieler darf sein 2er-Team wählen/verlassen
      if (state.status === 'waiting' && info.roundIndex === -1) {
        const pid = info.playerId;
        if (!pid) return;
        if (info.action === 'coop_join_team') {
          const teamId = info.payload && info.payload.teamId;
          if (!teamId) return;
          updateCoopSettings((cur, prevState) => {
            const roster = CL().getDuoTeamRoster(prevState.players || [], cur);
            const target = roster.teams.find((t) => t.id === teamId);
            if (!target) return cur;
            // Prüfen, ob noch Platz ist (oder Spieler schon drin ist)
            if (target.playerIds.includes(pid) || target.playerIds.length < 2) {
              return {
                ...cur,
                assignments: { ...cur.assignments, [pid]: teamId },
              };
            }
            return cur;
          });
          return;
        }
        if (info.action === 'coop_leave_team') {
          updateCoopSettings((cur) => {
            const next = { ...cur.assignments };
            delete next[pid];
            return { ...cur, assignments: next };
          });
          return;
        }
        return;
      }

      // 2) Spiel-Aktionen
      if (state.status !== 'playing' || !state.game || !state.game.isCoopMode || !state.game.round) return;
      const game = state.game;
      const round = game.round;
      if (info.roundIndex !== round.roundIndex) return;

      const priv =
        hostPrivateByRound[round.roundIndex] ||
        (hostPrivateByRound[round.roundIndex] = { submissions: {}, drafts: {} });

      if (info.action === 'coop_draft' && round.phase === 'input') {
        if (info.playerId && info.payload) {
          priv.drafts[info.playerId] = info.payload;
        }
        return;
      }

      if (info.action === 'coop_submit' && round.phase === 'input') {
        const pid = info.playerId;
        if (!pid || !info.payload) return;
        const activeIds = getActivePlayerIdsForRound(game, round);
        if (!activeIds.includes(pid)) return;

        // Bei Gedankenlesen serverseitig (Host) Anti-Cheese gegenprüfen
        if (round.formatId === 'duo_gedankenlesen') {
          const myTeam = findTeamForPlayer(game.teams, pid);
          const priorWords = getPriorWordsForTeam(round, myTeam ? myTeam.id : null);
          const check = CL().validateGedankenlesenWord(
            info.payload.word,
            round.card && round.card.word,
            priorWords
          );
          if (!check.ok) return;
          priv.submissions[pid] = { word: check.display };
        } else {
          priv.submissions[pid] = info.payload;
        }

        const already = Array.isArray(round.submittedPlayerIds) ? round.submittedPlayerIds : [];
        const nextSubmitted = already.includes(pid) ? already : [...already, pid];
        const allDone = activeIds.every((id) => nextSubmitted.includes(id));
        const holdMs = (CD().COOP_CONFIG && CD().COOP_CONFIG.earlyResolveHoldMs) || 2000;
        const nextEarlyAt = allDone && !round.earlyResolveAt ? Date.now() + holdMs : round.earlyResolveAt;

        session.updateState((prev) => ({
          ...prev,
          game: {
            ...prev.game,
            round: {
              ...prev.game.round,
              submittedPlayerIds: nextSubmitted,
              earlyResolveAt: nextEarlyAt,
            },
          },
        }));
        return;
      }

      // Partner-Quiz: Gruppen-Abstimmung (alle anderen Teams stimmen ab)
      if (info.action === 'coop_pq_vote' && round.formatId === 'duo_partner_quiz' && round.phase === 'reveal' && round.pq) {
        const pq = round.pq;
        if (!pq.activeVoteTeamId) return;
        if (!pq.voteEligibleIds.includes(info.playerId)) return;
        const choice = info.payload && info.payload.vote === 'yes' ? 'yes' : 'no';
        const nextVotes = { ...(pq.voteByPlayerId || {}), [info.playerId]: choice };
        const allVoted = pq.voteEligibleIds.every((id) => Boolean(nextVotes[id]));

        if (allVoted) {
          finalizePartnerQuizGroupVote(pq.activeVoteTeamId, nextVotes);
        } else {
          session.updateState((prev) => ({
            ...prev,
            game: {
              ...prev.game,
              round: {
                ...prev.game.round,
                pq: {
                  ...prev.game.round.pq,
                  voteByPlayerId: nextVotes,
                },
              },
            },
          }));
        }
      }
    }

    function togglePartnerQuizApproval(teamId, forceValue) {
      const session = ctx.getSession();
      const state = ctx.getLobbyState();
      if (!ctx.isHost() || !session || !state || !state.game || !state.game.round) return;
      const round = state.game.round;
      if (round.formatId !== 'duo_partner_quiz' || round.phase !== 'reveal' || !round.pq) return;

      const curApproved = { ...(round.pq.approvedByTeamId || {}) };
      const prevResults = round.results || [];
      const targetRes = prevResults.find((r) => r.teamId === teamId);
      if (!targetRes || targetRes.autoMatched) return;

      const nextVal = typeof forceValue === 'boolean' ? forceValue : !curApproved[teamId];
      const wasApproved = Boolean(curApproved[teamId]);
      if (nextVal === wasApproved) return;

      curApproved[teamId] = nextVal;
      const pts = (CD().COOP_CONFIG && CD().COOP_CONFIG.partnerQuizMatchPoints) || 2;
      const scoreDiff = nextVal ? pts : -pts;

      const nextResults = CL().evaluatePartnerQuiz(
        state.game.teams,
        round.pq.rawSubmissions || {},
        round.focusSlot,
        curApproved
      );
      const nextDelta = { ...(round.lastDeltaByTeamId || {}) };
      nextDelta[teamId] = nextVal ? pts : 0;

      session.updateState((prev) => ({
        ...prev,
        game: {
          ...prev.game,
          teams: applyScoreDeltas(prev.game.teams, { [teamId]: scoreDiff }),
          round: {
            ...prev.game.round,
            results: nextResults,
            lastDeltaByTeamId: nextDelta,
            pq: {
              ...prev.game.round.pq,
              approvedByTeamId: curApproved,
              activeVoteTeamId:
                prev.game.round.pq.activeVoteTeamId === teamId ? null : prev.game.round.pq.activeVoteTeamId,
            },
          },
        },
      }));
    }

    function startPartnerQuizGroupVote(teamId) {
      const session = ctx.getSession();
      const state = ctx.getLobbyState();
      if (!ctx.isHost() || !session || !state || !state.game || !state.game.round) return;
      const round = state.game.round;
      if (round.formatId !== 'duo_partner_quiz' || round.phase !== 'reveal') return;
      const eligible = [];
      (state.game.teams || []).forEach((t) => {
        if (t.id !== teamId) {
          t.playerIds.forEach((pid) => eligible.push(pid));
        }
      });
      if (!eligible.length) {
        ctx.showToast('Für eine Gruppen-Abstimmung braucht es mindestens 2 Duos.');
        return;
      }
      session.updateState((prev) => ({
        ...prev,
        game: {
          ...prev.game,
          round: {
            ...prev.game.round,
            pq: {
              ...prev.game.round.pq,
              activeVoteTeamId: teamId,
              voteByPlayerId: {},
              voteEligibleIds: eligible,
            },
          },
        },
      }));
    }

    function finalizePartnerQuizGroupVote(teamId, votesMap) {
      const votes = Object.values(votesMap || {});
      const yesCount = votes.filter((v) => v === 'yes').length;
      const noCount = votes.filter((v) => v === 'no').length;
      const approved = yesCount > noCount;
      const session = ctx.getSession();
      if (!session) return;
      if (approved) {
        togglePartnerQuizApproval(teamId, true);
      } else {
        session.updateState((prev) => ({
          ...prev,
          game: {
            ...prev.game,
            round: {
              ...prev.game.round,
              pq: {
                ...prev.game.round.pq,
                activeVoteTeamId: null,
                voteByPlayerId: {},
              },
            },
          },
        }));
        ctx.showToast(`Gruppen-Vote: ${yesCount} Ja / ${noCount} Nein – zählt nicht.`);
      }
    }

    function overrideGedankenlesenTeam(teamId) {
      const session = ctx.getSession();
      const state = ctx.getLobbyState();
      if (!ctx.isHost() || !session || !state || !state.game || !state.game.round) return;
      const round = state.game.round;
      if (round.formatId !== 'duo_gedankenlesen' || !round.gl) return;
      if (round.gl.solvedByTeamId && round.gl.solvedByTeamId[teamId]) return;

      const stage = round.gl.stage || 1;
      const ptsMap = (CD().COOP_CONFIG && CD().COOP_CONFIG.gedankenlesenPointsByStage) || { 1: 3, 2: 2, 3: 1 };
      const pts = ptsMap[stage] || 1;
      const hist = (round.gl.historyByTeamId && round.gl.historyByTeamId[teamId]) || [];
      const lastEntry = hist[hist.length - 1];
      const nextSolved = {
        ...(round.gl.solvedByTeamId || {}),
        [teamId]: {
          stage,
          points: pts,
          word: lastEntry ? `${lastEntry.leftWord || '?'} / ${lastEntry.rightWord || '?'}` : 'Bestätigt',
          viaOverride: true,
        },
      };
      const nextDelta = { ...(round.lastDeltaByTeamId || {}), [teamId]: pts };
      const allSolved = (state.game.teams || []).every((t) => Boolean(nextSolved[t.id]));

      session.updateState((prev) => ({
        ...prev,
        game: {
          ...prev.game,
          teams: applyScoreDeltas(prev.game.teams, { [teamId]: pts }),
          round: {
            ...prev.game.round,
            phase: allSolved ? 'reveal' : prev.game.round.phase,
            lastDeltaByTeamId: nextDelta,
            gl: {
              ...prev.game.round.gl,
              solvedByTeamId: nextSolved,
            },
          },
        },
      }));
    }

    /* =====================================================================
     * RENDERING IM SPIEL: ALLE 4 DUO-MODI + REVEALS
     * ===================================================================== */

    function renderTimerBar(round) {
      if (!round || !round.timer) return '';
      const hostNow = typeof ctx.getHostNow === 'function' ? ctx.getHostNow() : Date.now();
      const remSec = App.LobbySync.computeTimerRemainingSeconds(round.timer, hostNow);
      const duration = round.timer.duration || 45;
      const pct = Math.max(0, Math.min(100, (remSec / duration) * 100));
      return `
        <div class="lobby-timer-box coop-timer" data-lobby-timer-box data-timer-state="running">
          <div class="lobby-timer-bar"><div class="lobby-timer-fill" data-lobby-timer-fill style="width:${pct}%"></div></div>
          <span class="lobby-timer-readout" data-lobby-timer-readout>${App.PlayLogic.formatCountdown(remSec)}</span>
        </div>
      `;
    }

    function renderWaitingBadge(game, round) {
      const activeIds = getActivePlayerIdsForRound(game, round);
      const doneCount = (round.submittedPlayerIds || []).filter((id) => activeIds.includes(id)).length;
      return `
        <div class="coop-progress-pill">
          <span>${doneCount} / ${activeIds.length} eingeloggt</span>
          ${round.earlyResolveAt ? '<strong>· Auflösung startet …</strong>' : ''}
        </div>
      `;
    }

    function renderCoopGame(state) {
      const game = state && state.game;
      const round = game && game.round;
      if (!game || !round) return '';
      syncLocalRoundContext(round);

      const me = ctx.getProfile();
      const myId = me ? me.id : null;
      const myTeam = findTeamForPlayer(game.teams, myId);
      const modeMeta = CD().getCoopModeById(round.formatId);

      let stageHtml = '';
      if (round.formatId === 'duo_wer_eher') {
        stageHtml =
          round.phase === 'input'
            ? renderWerEherInput(state, game, round, myTeam, myId)
            : renderWerEherReveal(state, game, round);
      } else if (round.formatId === 'duo_partner_quiz') {
        stageHtml =
          round.phase === 'input'
            ? renderPartnerQuizInput(state, game, round, myTeam, myId)
            : renderPartnerQuizReveal(state, game, round, myTeam, myId);
      } else if (round.formatId === 'duo_gedankenlesen') {
        stageHtml =
          round.phase === 'input'
            ? renderGedankenlesenInput(state, game, round, myTeam, myId)
            : renderGedankenlesenReveal(state, game, round);
      } else if (round.formatId === 'duo_arbeitsteilung') {
        stageHtml =
          round.phase === 'input'
            ? renderArbeitsteilungInput(state, game, round, myTeam, myId)
            : renderArbeitsteilungReveal(state, game, round);
      }

      const subInfo =
        round.subRoundTotal > 1
          ? `Unterrunde ${round.subRoundIndex + 1}/${round.subRoundTotal}`
          : `Block ${round.blockIndex + 1}/${round.blockTotal}`;

      return `
        <section class="coop-stage" data-mode="${esc(round.formatId)}">
          <div class="coop-stage__head">
            <div class="coop-stage__meta">
              <span class="etikett">${esc(modeMeta.label)}</span>
              <span class="coop-stage__sub">${esc(subInfo)}</span>
            </div>
            ${round.phase === 'input' ? renderTimerBar(round) : ''}
          </div>
          ${stageHtml}
        </section>
      `;
    }

    /* --- MODUS 1: WER VON UNS BEIDEN? --- */

    function renderWerEherInput(state, game, round, myTeam, myId) {
      const card = round.card || { text: '', category: '' };
      const leftP = myTeam ? findPlayer(state, myTeam.playerIds[0]) : null;
      const rightP = myTeam ? findPlayer(state, myTeam.playerIds[1]) : null;
      const isSubmitted = Boolean(myId && (round.submittedPlayerIds || []).includes(myId));

      return `
        <div class="coop-card">
          ${card.category ? `<span class="coop-card__cat">${esc(card.category)}</span>` : ''}
          <h2 class="coop-card__prompt">${esc(card.text)}</h2>
          <p class="coop-card__hint">Nur 2 klare Optionen – tippt geheim auf dieselbe Person für <strong>+2 Team-Punkte</strong>!</p>

          ${
            leftP && rightP
              ? `
            <div class="coop-we-choices">
              <button
                type="button"
                class="coop-we-btn ${localWerEherPick === leftP.id ? 'is-selected' : ''}"
                data-player-color="${esc(getPlayerColor(leftP))}"
                data-coop-action="pick-wer-eher"
                data-pick-id="${esc(leftP.id)}"
                ${isSubmitted ? 'disabled' : ''}
              >
                <span class="coop-we-btn__side">Links</span>
                ${ctx.renderPlayerAvatar(leftP, 'md')}
                <strong>${esc(leftP.name)}</strong>
              </button>
              <button
                type="button"
                class="coop-we-btn ${localWerEherPick === rightP.id ? 'is-selected' : ''}"
                data-player-color="${esc(getPlayerColor(rightP))}"
                data-coop-action="pick-wer-eher"
                data-pick-id="${esc(rightP.id)}"
                ${isSubmitted ? 'disabled' : ''}
              >
                <span class="coop-we-btn__side">Rechts</span>
                ${ctx.renderPlayerAvatar(rightP, 'md')}
                <strong>${esc(rightP.name)}</strong>
              </button>
            </div>
            <div class="coop-submit-row">
              ${
                isSubmitted
                  ? `<span class="coop-locked-badge">Eingeloggt – warte auf die anderen …</span>`
                  : `<button type="button" class="knopf knopf--haupt" data-coop-action="submit-wer-eher" ${localWerEherPick ? '' : 'disabled'}>Auswahl einloggen</button>`
              }
            </div>
          `
              : `<p class="coop-card__hint">Du schaust dieser Runde zu.</p>`
          }
          ${renderWaitingBadge(game, round)}
        </div>
      `;
    }

    function renderWerEherReveal(state, game, round) {
      const card = round.card || { text: '' };
      const results = round.results || [];

      const rowsHtml = results
        .map((res) => {
          const team = (game.teams || []).find((t) => t.id === res.teamId);
          const leftP = findPlayer(state, res.leftPlayerId);
          const rightP = findPlayer(state, res.rightPlayerId);
          const leftPickedP = res.leftPick ? findPlayer(state, res.leftPick) : null;
          const rightPickedP = res.rightPick ? findPlayer(state, res.rightPick) : null;

          // Nutzer-Anforderung:
          // Spieler A steht IMMER links, Spieler B IMMER rechts.
          // Die Blöcke nehmen die Farbe UND den Namen der gewählten Person an!
          return `
            <article class="coop-reveal-team ${res.matched ? 'is-match' : 'is-miss'}">
              <header class="coop-reveal-team__head">
                <span class="coop-team-badge" data-team-color="${esc(team ? team.color : 'coral')}">${esc(team ? team.badge : '')}</span>
                <strong>${esc(team ? team.name : '')}</strong>
                <span class="coop-pts-pill ${res.matched ? 'is-win' : ''}">${res.matched ? 'Match! +2 Pkt' : '0 Pkt'}</span>
              </header>
              <div class="coop-we-reveal-pair">
                <div class="coop-we-reveal-side">
                  <span class="coop-we-reveal-who">${esc(leftP ? leftP.name : 'Links')} tippt:</span>
                  <div class="coop-we-color-block ${leftPickedP ? '' : 'is-empty'}" ${
                    leftPickedP ? `data-player-color="${esc(getPlayerColor(leftPickedP))}"` : ''
                  }>
                    ${leftPickedP ? ctx.renderPlayerAvatar(leftPickedP, 'sm') : ''}
                    <strong>${esc(leftPickedP ? leftPickedP.name : 'Keine Abgabe')}</strong>
                  </div>
                </div>
                <div class="coop-we-reveal-side">
                  <span class="coop-we-reveal-who">${esc(rightP ? rightP.name : 'Rechts')} tippt:</span>
                  <div class="coop-we-color-block ${rightPickedP ? '' : 'is-empty'}" ${
                    rightPickedP ? `data-player-color="${esc(getPlayerColor(rightPickedP))}"` : ''
                  }>
                    ${rightPickedP ? ctx.renderPlayerAvatar(rightPickedP, 'sm') : ''}
                    <strong>${esc(rightPickedP ? rightPickedP.name : 'Keine Abgabe')}</strong>
                  </div>
                </div>
              </div>
            </article>
          `;
        })
        .join('');

      return `
        <div class="coop-card coop-reveal-card">
          <h2 class="coop-card__prompt">${esc(card.text)}</h2>
          <div class="coop-reveal-list">${rowsHtml}</div>
          ${renderRevealFooter(game)}
        </div>
      `;
    }

    /* --- MODUS 2: WIE GUT KENNST DU DEINEN PARTNER? --- */

    function formatPartnerPrompt(card, name) {
      const tpl = (card && card.prompt) || '';
      return tpl.replace(/\{name\}/g, name || 'deinen Partner');
    }

    function renderPartnerQuizInput(state, game, round, myTeam, myId) {
      const card = round.card || { prompt: '', placeholder: 'Antwort eingeben …' };
      const slot = round.focusSlot === 1 ? 1 : 0;
      const subjectId = myTeam ? myTeam.playerIds[slot] : null;
      const subjectP = subjectId ? findPlayer(state, subjectId) : null;
      const amSubject = Boolean(myId && myId === subjectId);
      const isSubmitted = Boolean(myId && (round.submittedPlayerIds || []).includes(myId));
      const promptText = formatPartnerPrompt(card, subjectP ? subjectP.name : 'deinen Partner');

      return `
        <div class="coop-card">
          <span class="coop-card__cat">${
            amSubject
              ? 'Du bist im Fokus – gib deine echte Antwort'
              : `Im Fokus: ${esc(subjectP ? subjectP.name : 'Partner')} – rate die Antwort!`
          }</span>
          <h2 class="coop-card__prompt">${esc(promptText)}</h2>

          ${
            myTeam
              ? `
            <div class="coop-text-input-wrap">
              <input
                type="text"
                class="coop-text-input"
                data-coop-text-input
                value="${esc(localTextDraft)}"
                placeholder="${esc(card.placeholder || 'Antwort eingeben …')}"
                maxlength="80"
                ${isSubmitted ? 'disabled' : ''}
              />
              ${
                isSubmitted
                  ? `<span class="coop-locked-badge">Eingeloggt – warte auf die anderen …</span>`
                  : `<button type="button" class="knopf knopf--haupt" data-coop-action="submit-partner-quiz" ${localTextDraft.trim() ? '' : 'disabled'}>Antwort einloggen</button>`
              }
            </div>
          `
              : `<p class="coop-card__hint">Du schaust dieser Runde zu.</p>`
          }
          ${renderWaitingBadge(game, round)}
        </div>
      `;
    }

    function renderPartnerQuizReveal(state, game, round, myTeam, myId) {
      const card = round.card || { prompt: '' };
      const results = round.results || [];
      const pq = round.pq || {};
      const hostCan = ctx.isHost();
      const canGroupVote = (game.teams || []).length >= 2;

      const rowsHtml = results
        .map((res) => {
          const team = (game.teams || []).find((t) => t.id === res.teamId);
          const subP = findPlayer(state, res.subjectId);
          const guessP = findPlayer(state, res.guesserId);
          const isVotingThis = pq.activeVoteTeamId === res.teamId;
          const myEligibleToVote = isVotingThis && (pq.voteEligibleIds || []).includes(myId);
          const myVote = isVotingThis && pq.voteByPlayerId ? pq.voteByPlayerId[myId] : null;
          const votedCount = isVotingThis ? Object.keys(pq.voteByPlayerId || {}).length : 0;
          const totalVoters = isVotingThis ? (pq.voteEligibleIds || []).length : 0;

          const hostControls =
            hostCan && !res.autoMatched
              ? `
              <div class="coop-pq-controls">
                <button
                  type="button"
                  class="knopf knopf--klein ${res.manuallyApproved ? 'knopf--leise' : 'knopf--haupt'}"
                  data-coop-action="pq-toggle-approve"
                  data-team-id="${esc(res.teamId)}"
                >
                  ${res.manuallyApproved ? 'Doch 0 Pkt' : 'Zählt (+2)'}
                </button>
                ${
                  canGroupVote && !res.manuallyApproved && !isVotingThis
                    ? `<button type="button" class="knopf knopf--klein knopf--leise" data-coop-action="pq-start-vote" data-team-id="${esc(res.teamId)}">Gruppe abstimmen lassen</button>`
                    : ''
                }
              </div>
            `
              : '';

          const groupVoteBox = isVotingThis
            ? `
            <div class="coop-pq-vote-box">
              <strong>Gruppen-Abstimmung (${votedCount}/${totalVoters}): Zählt diese Antwort als Treffer?</strong>
              ${
                myEligibleToVote
                  ? myVote
                    ? `<span class="coop-locked-badge">Du hast „${myVote === 'yes' ? 'Zählt (+2)' : 'Zählt nicht'}“ gewählt.</span>`
                    : `
                    <div class="coop-pq-vote-btns">
                      <button type="button" class="knopf knopf--klein knopf--haupt" data-coop-action="pq-cast-vote" data-vote="yes">Zählt (+2)</button>
                      <button type="button" class="knopf knopf--klein knopf--leise" data-coop-action="pq-cast-vote" data-vote="no">Zählt nicht (0)</button>
                    </div>
                  `
                  : `<span class="coop-card__hint">Die anderen Duos stimmen gerade ab …</span>`
              }
              ${
                hostCan
                  ? `<button type="button" class="knopf knopf--klein knopf--leise" data-coop-action="pq-finish-vote" data-team-id="${esc(res.teamId)}">Jetzt auswerten</button>`
                  : ''
              }
            </div>
          `
            : '';

          return `
            <article class="coop-reveal-team ${res.matched ? 'is-match' : 'is-miss'}">
              <header class="coop-reveal-team__head">
                <span class="coop-team-badge" data-team-color="${esc(team ? team.color : 'indigo')}">${esc(team ? team.badge : '')}</span>
                <strong>${esc(team ? team.name : '')}</strong>
                <span class="coop-pts-pill ${res.matched ? 'is-win' : ''}">${
                  res.autoMatched
                    ? 'Exakter Treffer! +2'
                    : res.manuallyApproved
                      ? 'Bestätigt! +2'
                      : '0 Pkt'
                }</span>
              </header>
              <div class="coop-pq-pair">
                <div class="coop-pq-answer">
                  <span class="coop-we-reveal-who">${esc(subP ? subP.name : 'Fokus')} (echt):</span>
                  <strong>${esc(res.subjectText || '—')}</strong>
                </div>
                <div class="coop-pq-answer">
                  <span class="coop-we-reveal-who">${esc(guessP ? guessP.name : 'Partner')} (getippt):</span>
                  <strong>${esc(res.guesserText || '—')}</strong>
                </div>
              </div>
              ${hostControls}
              ${groupVoteBox}
            </article>
          `;
        })
        .join('');

      return `
        <div class="coop-card coop-reveal-card">
          <h2 class="coop-card__prompt">${esc(formatPartnerPrompt(card, 'eure Fokus-Person'))}</h2>
          <div class="coop-reveal-list">${rowsHtml}</div>
          ${renderRevealFooter(game)}
        </div>
      `;
    }

    /* --- MODUS 3: GEDANKENLESEN (3-STUFEN-ANNÄHERUNG) --- */

    function renderGedankenlesenInput(state, game, round, myTeam, myId) {
      const card = round.card || { word: '' };
      const gl = round.gl || { stage: 1, maxStages: 3, historyByTeamId: {}, solvedByTeamId: {} };
      const stage = gl.stage || 1;
      const ptsMap = (CD().COOP_CONFIG && CD().COOP_CONFIG.gedankenlesenPointsByStage) || { 1: 3, 2: 2, 3: 1 };
      const stagePts = ptsMap[stage] || 1;
      const mySolved = myTeam && gl.solvedByTeamId ? gl.solvedByTeamId[myTeam.id] : null;
      const myHistory = myTeam && gl.historyByTeamId ? gl.historyByTeamId[myTeam.id] || [] : [];
      const isSubmitted = Boolean(myId && (round.submittedPlayerIds || []).includes(myId));

      const historyHtml =
        myHistory.length > 0
          ? `
          <div class="coop-gl-context">
            <span class="coop-gl-context__label">Euer bisheriger Kontext (gesperrt für neue Eingaben):</span>
            <div class="coop-gl-trail">
              ${myHistory
                .map(
                  (h) => `
                <div class="coop-gl-trail-step">
                  <span class="etikett">Stufe ${h.stage}</span>
                  <strong>${esc(h.leftWord || '—')}</strong>
                  <span class="coop-gl-plus">+</span>
                  <strong>${esc(h.rightWord || '—')}</strong>
                </div>
              `
                )
                .join('')}
            </div>
          </div>
        `
          : '';

      return `
        <div class="coop-card">
          <div class="coop-gl-badges">
            <span class="coop-card__cat">Stufe ${stage} von ${gl.maxStages}</span>
            <span class="coop-pts-pill is-win">Match = +${stagePts} ${stagePts === 1 ? 'Pkt' : 'Pkt'}</span>
          </div>
          <p class="coop-card__hint">Startbegriff:</p>
          <h2 class="coop-gl-word">${esc(card.word)}</h2>

          ${historyHtml}

          ${
            mySolved
              ? `
            <div class="coop-gl-solved-banner">
              <strong>Gedanken gelesen in Stufe ${mySolved.stage}! (+${mySolved.points} Pkt)</strong>
              <span>Euer Wort: „${esc(mySolved.word)}“ – wartet kurz, bis die anderen Duos fertig sind.</span>
            </div>
          `
              : myTeam
                ? `
            <div class="coop-text-input-wrap">
              <input
                type="text"
                class="coop-text-input"
                data-coop-text-input
                value="${esc(localTextDraft)}"
                placeholder="${stage === 1 ? 'Erste Assoziation eingeben …' : 'Neues verbindendes Wort eingeben …'}"
                maxlength="40"
                ${isSubmitted ? 'disabled' : ''}
              />
              ${localGlError ? `<p class="coop-gl-error" role="alert">${esc(localGlError)}</p>` : ''}
              ${
                isSubmitted
                  ? `<span class="coop-locked-badge">Eingeloggt – warte auf die anderen …</span>`
                  : `<button type="button" class="knopf knopf--haupt" data-coop-action="submit-gedankenlesen" ${localTextDraft.trim() ? '' : 'disabled'}>Begriff einloggen</button>`
              }
            </div>
          `
                : `<p class="coop-card__hint">Du schaust dieser Runde zu.</p>`
          }
          ${renderWaitingBadge(game, round)}
        </div>
      `;
    }

    function renderGedankenlesenReveal(state, game, round) {
      const card = round.card || { word: '' };
      const gl = round.gl || { stage: 1, maxStages: 3, historyByTeamId: {}, solvedByTeamId: {} };
      const isStagePause = round.phase === 'gl_stage_reveal';
      const nextStage = (gl.stage || 1) + 1;
      const ptsMap = (CD().COOP_CONFIG && CD().COOP_CONFIG.gedankenlesenPointsByStage) || { 1: 3, 2: 2, 3: 1 };
      const hostCan = ctx.isHost();

      const rowsHtml = (game.teams || [])
        .map((team) => {
          const solved = gl.solvedByTeamId ? gl.solvedByTeamId[team.id] : null;
          const hist = (gl.historyByTeamId && gl.historyByTeamId[team.id]) || [];
          const leftP = findPlayer(state, team.playerIds[0]);
          const rightP = findPlayer(state, team.playerIds[1]);

          const stepsHtml = hist
            .map(
              (h) => `
              <div class="coop-gl-reveal-step ${h.matched ? 'is-hit' : ''}">
                <span class="etikett">Stufe ${h.stage}</span>
                <span class="coop-gl-word-pill">${esc(leftP ? leftP.name : 'A')}: <strong>${esc(h.leftWord || '—')}</strong></span>
                <span class="coop-gl-word-pill">${esc(rightP ? rightP.name : 'B')}: <strong>${esc(h.rightWord || '—')}</strong></span>
              </div>
            `
            )
            .join('');

          const overrideBtn =
            hostCan && !solved
              ? `<button type="button" class="knopf knopf--klein knopf--leise" data-coop-action="gl-override" data-team-id="${esc(team.id)}">Zählt doch (+${ptsMap[gl.stage] || 1})</button>`
              : '';

          return `
            <article class="coop-reveal-team ${solved ? 'is-match' : 'is-miss'}">
              <header class="coop-reveal-team__head">
                <span class="coop-team-badge" data-team-color="${esc(team.color)}">${esc(team.badge)}</span>
                <strong>${esc(team.name)}</strong>
                <span class="coop-pts-pill ${solved ? 'is-win' : ''}">${
                  solved ? `Stufe ${solved.stage} · +${solved.points} Pkt` : isStagePause ? 'Noch offen …' : '0 Pkt'
                }</span>
              </header>
              <div class="coop-gl-reveal-steps">${stepsHtml}</div>
              ${overrideBtn ? `<div class="coop-pq-controls">${overrideBtn}</div>` : ''}
            </article>
          `;
        })
        .join('');

      const footerHtml = isStagePause
        ? `
          <footer class="coop-reveal-footer">
            ${
              hostCan
                ? `<button type="button" class="knopf knopf--haupt" data-coop-action="gl-next-stage">Weiter zu Stufe ${nextStage} (+${ptsMap[nextStage] || 1} Pkt)</button>`
                : `<span class="coop-card__hint">Warte auf den Host für Stufe ${nextStage} …</span>`
            }
          </footer>
        `
        : renderRevealFooter(game);

      return `
        <div class="coop-card coop-reveal-card">
          <span class="coop-card__cat">Startbegriff: ${esc(card.word)}</span>
          <h2 class="coop-card__prompt">${
            isStagePause
              ? `Zwischenstand nach Stufe ${gl.stage}`
              : 'Auflösung · Zufallstreffer'
          }</h2>
          <div class="coop-reveal-list">${rowsHtml}</div>
          ${footerHtml}
        </div>
      `;
    }

    /* --- MODUS 4: BLINDE ARBEITSTEILUNG --- */

    function renderArbeitsteilungInput(state, game, round, myTeam, myId) {
      const card = round.card || { scenario: '', roleA: '', roleB: '', category: '' };
      const isSubmitted = Boolean(myId && (round.submittedPlayerIds || []).includes(myId));

      return `
        <div class="coop-card">
          ${card.category ? `<span class="coop-card__cat">${esc(card.category)}</span>` : ''}
          <h2 class="coop-card__prompt">${esc(card.scenario)}</h2>
          <p class="coop-card__hint">Welche Rolle übernimmst <strong>DU</strong>? Punkte (<strong>+2</strong>) gibt es nur, wenn ihr euch ergänzt!</p>

          ${
            myTeam
              ? `
            <div class="coop-at-choices">
              <button
                type="button"
                class="coop-at-btn ${localArbeitRole === 'A' ? 'is-selected' : ''}"
                data-coop-action="pick-arbeit-role"
                data-role="A"
                ${isSubmitted ? 'disabled' : ''}
              >
                <span class="etikett">Rolle A</span>
                <strong>${esc(card.roleA)}</strong>
              </button>
              <button
                type="button"
                class="coop-at-btn ${localArbeitRole === 'B' ? 'is-selected' : ''}"
                data-coop-action="pick-arbeit-role"
                data-role="B"
                ${isSubmitted ? 'disabled' : ''}
              >
                <span class="etikett">Rolle B</span>
                <strong>${esc(card.roleB)}</strong>
              </button>
            </div>
            <div class="coop-submit-row">
              ${
                isSubmitted
                  ? `<span class="coop-locked-badge">Eingeloggt – warte auf die anderen …</span>`
                  : `<button type="button" class="knopf knopf--haupt" data-coop-action="submit-arbeit" ${localArbeitRole ? '' : 'disabled'}>Rolle einloggen</button>`
              }
            </div>
          `
              : `<p class="coop-card__hint">Du schaust dieser Runde zu.</p>`
          }
          ${renderWaitingBadge(game, round)}
        </div>
      `;
    }

    function renderArbeitsteilungReveal(state, game, round) {
      const card = round.card || { scenario: '', roleA: '', roleB: '' };
      const results = round.results || [];
      const roleLabel = (r) => (r === 'A' ? card.roleA : r === 'B' ? card.roleB : 'Keine Abgabe');

      const rowsHtml = results
        .map((res) => {
          const team = (game.teams || []).find((t) => t.id === res.teamId);
          const leftP = findPlayer(state, res.leftPlayerId);
          const rightP = findPlayer(state, res.rightPlayerId);
          return `
            <article class="coop-reveal-team ${res.complementary ? 'is-match' : 'is-miss'}">
              <header class="coop-reveal-team__head">
                <span class="coop-team-badge" data-team-color="${esc(team ? team.color : 'emerald')}">${esc(team ? team.badge : '')}</span>
                <strong>${esc(team ? team.name : '')}</strong>
                <span class="coop-pts-pill ${res.complementary ? 'is-win' : ''}">${
                  res.complementary ? 'Perfekt aufgeteilt! +2' : 'Doppelt / offen · 0 Pkt'
                }</span>
              </header>
              <div class="coop-pq-pair">
                <div class="coop-pq-answer">
                  <span class="coop-we-reveal-who">${esc(leftP ? leftP.name : 'Links')} übernimmt:</span>
                  <strong>${esc(roleLabel(res.leftRole))}</strong>
                </div>
                <div class="coop-pq-answer">
                  <span class="coop-we-reveal-who">${esc(rightP ? rightP.name : 'Rechts')} übernimmt:</span>
                  <strong>${esc(roleLabel(res.rightRole))}</strong>
                </div>
              </div>
            </article>
          `;
        })
        .join('');

      return `
        <div class="coop-card coop-reveal-card">
          <h2 class="coop-card__prompt">${esc(card.scenario)}</h2>
          <div class="coop-reveal-list">${rowsHtml}</div>
          ${renderRevealFooter(game)}
        </div>
      `;
    }

    function renderRevealFooter(game) {
      const isLast = (game.roundIndex || 0) + 1 >= (game.totalRounds || 1);
      return `
        <footer class="coop-reveal-footer">
          ${
            ctx.isHost()
              ? `<button type="button" class="knopf knopf--haupt" data-lobby-action="next-round">${
                  isLast ? 'Zum Endergebnis' : 'Nächste Runde'
                }</button>`
              : `<span class="coop-card__hint">Tauscht euch kurz aus – der Host startet die nächste Runde.</span>`
          }
        </footer>
      `;
    }

    /* =====================================================================
     * ENDERGEBNIS-SCREEN
     * ===================================================================== */

    function renderCoopFinishedScreen(state) {
      const game = state && state.game;
      const standings = CL().computeCoopStandings((game && game.teams) || []);
      const isSingle = standings.length === 1;
      const top = standings[0];

      const listHtml = standings
        .map((team) => {
          const names = team.playerIds
            .map((pid) => {
              const p = findPlayer(state, pid);
              return p ? p.name : '?';
            })
            .join(' & ');
          return `
            <li class="coop-final-row ${team.rank === 1 ? 'is-winner' : ''}" data-team-color="${esc(team.color)}">
              <span class="coop-rank-row__badge" data-team-color="${esc(team.color)}">#${team.rank}</span>
              <div class="coop-rank-row__info">
                <strong>${esc(team.name)}</strong>
                <span>${esc(names)}</span>
              </div>
              <strong class="coop-final-score">${team.score} Pkt</strong>
            </li>
          `;
        })
        .join('');

      return `
        <section class="coop-finished">
          <header class="coop-finished__head">
            <span class="etikett">Coop-Modus beendet</span>
            <h1>${
              isSingle
                ? `${esc(top ? top.name : 'Euer Duo')}: ${top ? top.score : 0} Punkte!`
                : top
                  ? `${esc(top.name)} gewinnt!`
                  : 'Endergebnis'
            }</h1>
            <p>${game ? game.totalRounds : 0} Duo-Runden gespielt</p>
          </header>
          <ol class="coop-final-list">${listHtml}</ol>
          <div class="coop-finished__actions">
            ${
              ctx.isHost()
                ? `<button type="button" class="knopf knopf--haupt" data-lobby-action="back-to-lobby">Zurück in den Warteraum</button>`
                : `<span class="coop-card__hint">Warte auf den Host …</span>`
            }
          </div>
        </section>
      `;
    }

    /* =====================================================================
     * DEMO-BOT-AUTOMATIK FÜR ALLE 4 DUO-MODI
     * ===================================================================== */

    function handleDemoBotState(st, botPlayer, botSession, submittedKeys, timers, botIndex) {
      if (!st || !st.game || !st.game.isCoopMode || !st.game.round) return;
      const round = st.game.round;
      const teams = st.game.teams || [];
      const myTeam = findTeamForPlayer(teams, botPlayer.id);
      if (!myTeam) return;

      // Gruppen-Vote bei Partner-Quiz
      if (
        round.formatId === 'duo_partner_quiz' &&
        round.phase === 'reveal' &&
        round.pq &&
        round.pq.activeVoteTeamId &&
        (round.pq.voteEligibleIds || []).includes(botPlayer.id)
      ) {
        const vKey = `coop:${round.roundIndex}:pqvote:${round.pq.activeVoteTeamId}`;
        if (submittedKeys.has(vKey)) return;
        submittedKeys.add(vKey);
        const tid = root.setTimeout(() => {
          if (botSession) {
            botSession.sendRoundAction(round.roundIndex, 'coop_pq_vote', {
              vote: Math.random() < 0.6 ? 'yes' : 'no',
            });
          }
        }, 700 + (botIndex % 4) * 350);
        timers.push(tid);
        return;
      }

      if (round.phase !== 'input') return;
      const activeIds = getActivePlayerIdsForRound(st.game, round);
      if (!activeIds.includes(botPlayer.id)) return;

      const stage = round.gl ? round.gl.stage : 0;
      const key = `coop:${round.roundIndex}:${round.formatId}:${stage}`;
      if (submittedKeys.has(key)) return;
      submittedKeys.add(key);

      const delayMs = 900 + (botIndex % 5) * 420 + Math.floor(Math.random() * 500);
      const tid = root.setTimeout(() => {
        if (!botSession) return;
        if (round.formatId === 'duo_wer_eher') {
          const pick = myTeam.playerIds[Math.floor(Math.random() * myTeam.playerIds.length)];
          botSession.sendRoundAction(round.roundIndex, 'coop_submit', { pick });
        } else if (round.formatId === 'duo_arbeitsteilung') {
          const role = Math.random() < 0.5 ? 'A' : 'B';
          botSession.sendRoundAction(round.roundIndex, 'coop_submit', { role });
        } else if (round.formatId === 'duo_partner_quiz') {
          const samples = ['Pasta', 'Sommer', 'Cappuccino', 'Japan', 'Kino', 'Strand', 'Pizza', 'Kaffee'];
          const text = samples[(round.roundIndex + botIndex) % samples.length];
          botSession.sendRoundAction(round.roundIndex, 'coop_submit', { text });
        } else if (round.formatId === 'duo_gedankenlesen') {
          const hints =
            (round.card && Array.isArray(round.card.botHints) && round.card.botHints.length
              ? round.card.botHints
              : ['Sonne', 'Strand', 'Reise', 'Kaffee', 'Musik', 'Freunde']);
          const prior = getPriorWordsForTeam(round, myTeam.id);
          let chosen = hints[0];
          for (let i = 0; i < hints.length; i += 1) {
            const candidate = hints[(i + stage + botIndex) % hints.length];
            const check = CL().validateGedankenlesenWord(candidate, round.card && round.card.word, prior);
            if (check.ok) {
              chosen = check.display;
              break;
            }
          }
          botSession.sendRoundAction(round.roundIndex, 'coop_submit', { word: chosen });
        }
      }, delayMs);
      timers.push(tid);
    }

    /* =====================================================================
     * CLICK & INPUT HANDLER
     * ===================================================================== */

    function scheduleDraftSync(roundIndex, payload) {
      const session = ctx.getSession();
      if (!session) return;
      if (localDraftTimer) root.clearTimeout(localDraftTimer);
      localDraftTimer = root.setTimeout(() => {
        localDraftTimer = null;
        session.sendRoundAction(roundIndex, 'coop_draft', payload);
      }, 180);
    }

    function handleClick(event) {
      const btn = event.target.closest('[data-coop-action]');
      if (!btn) return false;
      const action = btn.getAttribute('data-coop-action');
      const state = ctx.getLobbyState();
      const session = ctx.getSession();
      const me = ctx.getProfile();
      if (!state || !session) return false;

      // Warteraum-Aktionen
      if (action === 'join-team') {
        const teamId = btn.getAttribute('data-team-id');
        if (teamId) {
          session.sendRoundAction(-1, 'coop_join_team', { teamId });
        }
        return true;
      }
      if (action === 'leave-own-team') {
        session.sendRoundAction(-1, 'coop_leave_team', {});
        return true;
      }
      if (action === 'remove-from-team') {
        const targetPid = btn.getAttribute('data-player-id');
        if (targetPid === (me && me.id)) {
          session.sendRoundAction(-1, 'coop_leave_team', {});
        } else if (ctx.isHost() && targetPid) {
          updateCoopSettings((cur) => {
            const next = { ...cur.assignments };
            delete next[targetPid];
            return { ...cur, assignments: next };
          });
        }
        return true;
      }
      if (action === 'shuffle-teams' && ctx.isHost()) {
        const players = state.players || [];
        const assignments = CL().shuffleDuoAssignments(players);
        updateCoopSettings((cur) => ({ ...cur, assignments }));
        if (players.length % 2 !== 0) {
          ctx.showToast('Ungerade Spielerzahl – eine Person bleibt vorerst ohne Duo.');
        }
        return true;
      }
      if (action === 'select-preset' && ctx.isHost()) {
        const presetId = btn.getAttribute('data-preset-id');
        const preset = CD().getCoopPresetById(presetId);
        if (preset && preset.id !== 'custom') {
          updateCoopSettings((cur) => ({
            ...cur,
            preset: preset.id,
            blockCount: preset.blockCount,
            subRoundsPerMode: preset.subRoundsPerMode,
            roundTimerSeconds: preset.roundTimerSeconds,
          }));
        } else {
          updateCoopSettings((cur) => ({ ...cur, preset: 'custom' }));
        }
        return true;
      }
      if (action === 'set-mode-type' && ctx.isHost()) {
        const mt = btn.getAttribute('data-mode-type');
        if (mt === 'mixed' || mt === 'single') {
          updateCoopSettings((cur) => ({ ...cur, modeType: mt, preset: 'custom' }));
        }
        return true;
      }
      if (action === 'toggle-mode' && ctx.isHost()) {
        const mid = btn.getAttribute('data-mode-id');
        updateCoopSettings((cur) => {
          if (cur.modeType === 'single') {
            return { ...cur, singleMode: mid, preset: 'custom' };
          }
          const exists = cur.selectedModes.includes(mid);
          if (exists && cur.selectedModes.length <= 1) {
            ctx.showToast('Mindestens ein Duo-Modus muss aktiv bleiben.');
            return cur;
          }
          const nextModes = exists
            ? cur.selectedModes.filter((id) => id !== mid)
            : [...cur.selectedModes, mid];
          return { ...cur, selectedModes: nextModes, preset: 'custom' };
        });
        return true;
      }
      if (action === 'step-blocks' && ctx.isHost()) {
        const delta = Number(btn.getAttribute('data-delta')) || 0;
        updateCoopSettings((cur) => ({ ...cur, blockCount: cur.blockCount + delta, preset: 'custom' }));
        return true;
      }
      if (action === 'step-subrounds' && ctx.isHost()) {
        const delta = Number(btn.getAttribute('data-delta')) || 0;
        updateCoopSettings((cur) => ({
          ...cur,
          subRoundsPerMode: cur.subRoundsPerMode + delta,
          preset: 'custom',
        }));
        return true;
      }
      if (action === 'step-timer' && ctx.isHost()) {
        const delta = Number(btn.getAttribute('data-delta')) || 0;
        updateCoopSettings((cur) => ({
          ...cur,
          roundTimerSeconds: cur.roundTimerSeconds + delta,
          preset: 'custom',
        }));
        return true;
      }

      // Spiel-Aktionen
      const round = state.game && state.game.round;
      if (!round || !round.isCoopMode) return false;

      if (action === 'pick-wer-eher') {
        localWerEherPick = btn.getAttribute('data-pick-id');
        session.sendRoundAction(round.roundIndex, 'coop_draft', { pick: localWerEherPick });
        ctx.requestRender();
        return true;
      }
      if (action === 'submit-wer-eher' && localWerEherPick) {
        session.sendRoundAction(round.roundIndex, 'coop_submit', { pick: localWerEherPick });
        return true;
      }
      if (action === 'pick-arbeit-role') {
        localArbeitRole = btn.getAttribute('data-role');
        session.sendRoundAction(round.roundIndex, 'coop_draft', { role: localArbeitRole });
        ctx.requestRender();
        return true;
      }
      if (action === 'submit-arbeit' && localArbeitRole) {
        session.sendRoundAction(round.roundIndex, 'coop_submit', { role: localArbeitRole });
        return true;
      }
      if (action === 'submit-partner-quiz') {
        const text = localTextDraft.trim();
        if (!text) return true;
        session.sendRoundAction(round.roundIndex, 'coop_submit', { text });
        return true;
      }
      if (action === 'submit-gedankenlesen') {
        const myTeam = findTeamForPlayer(state.game.teams, me && me.id);
        const priorWords = getPriorWordsForTeam(round, myTeam ? myTeam.id : null);
        const check = CL().validateGedankenlesenWord(localTextDraft, round.card && round.card.word, priorWords);
        if (!check.ok) {
          localGlError = check.reason;
          ctx.requestRender();
          return true;
        }
        localGlError = '';
        session.sendRoundAction(round.roundIndex, 'coop_submit', { word: check.display });
        return true;
      }
      if (action === 'pq-toggle-approve' && ctx.isHost()) {
        togglePartnerQuizApproval(btn.getAttribute('data-team-id'));
        return true;
      }
      if (action === 'pq-start-vote' && ctx.isHost()) {
        startPartnerQuizGroupVote(btn.getAttribute('data-team-id'));
        return true;
      }
      if (action === 'pq-cast-vote') {
        const vote = btn.getAttribute('data-vote');
        session.sendRoundAction(round.roundIndex, 'coop_pq_vote', { vote });
        return true;
      }
      if (action === 'pq-finish-vote' && ctx.isHost()) {
        const teamId = btn.getAttribute('data-team-id');
        finalizePartnerQuizGroupVote(teamId, (round.pq && round.pq.voteByPlayerId) || {});
        return true;
      }
      if (action === 'gl-override' && ctx.isHost()) {
        overrideGedankenlesenTeam(btn.getAttribute('data-team-id'));
        return true;
      }
      if (action === 'gl-next-stage' && ctx.isHost()) {
        startNextGedankenlesenStage();
        return true;
      }

      return false;
    }

    function handleInput(event) {
      const target = event.target;
      if (!target) return false;

      // Host: Spieler per Dropdown einem Duo zuweisen
      if (target.matches('[data-coop-assign-team]') && ctx.isHost()) {
        const teamId = target.getAttribute('data-coop-assign-team');
        const pid = target.value;
        if (teamId && pid) {
          updateCoopSettings((cur) => ({
            ...cur,
            assignments: { ...cur.assignments, [pid]: teamId },
          }));
        }
        return true;
      }

      // Host: Optionaler Teamname
      if (target.matches('[data-coop-team-name]') && ctx.isHost()) {
        const teamId = target.getAttribute('data-coop-team-name');
        const val = String(target.value || '').slice(0, 24);
        updateCoopSettings((cur) => ({
          ...cur,
          teamNames: { ...cur.teamNames, [teamId]: val },
        }));
        return true;
      }

      // Im Spiel: Texteingabe für Partner-Quiz / Gedankenlesen
      if (target.matches('[data-coop-text-input]')) {
        localTextDraft = target.value || '';
        localGlError = '';
        const state = ctx.getLobbyState();
        const round = state && state.game && state.game.round;
        if (round && round.isCoopMode && round.phase === 'input') {
          const btn = document.querySelector(
            '[data-coop-action="submit-partner-quiz"], [data-coop-action="submit-gedankenlesen"]'
          );
          if (btn) btn.disabled = !localTextDraft.trim();
          const payload =
            round.formatId === 'duo_gedankenlesen'
              ? { word: localTextDraft.trim() }
              : { text: localTextDraft.trim() };
          scheduleDraftSync(round.roundIndex, payload);
        }
        return true;
      }

      return false;
    }

    return {
      isCoopLobby,
      getCoopSettings,
      getTeams,
      validateStart,
      renderWaitingRoomSettings,
      updateCoopRankingRegion,
      startCoopGame,
      advanceCoopRound,
      renderCoopGame,
      renderCoopFinishedScreen,
      handleHostRoundAction,
      handleDemoBotState,
      onTimerTick,
      onTimerExpired,
      handleClick,
      handleInput,
      onCleanup: resetAllLocalState,
    };
  }

  /* ===== Startseiten-Vorschau für „Erst mal reinschauen“ ===== */

  function renderStartPageCoopCards(escapeHtml, activeModeId, isRulesOpen) {
    const CD = App.CoopData;
    const esc = typeof escapeHtml === 'function' ? escapeHtml : (s) => String(s || '');
    const modes = (CD && CD.COOP_MODES) || [];
    if (!modes.length) return '';
    const Z = root.IMPULS_ZEICHEN || {};
    const Teile = root.IMPULS_TEILE;
    const modusZeichen = (id) => {
      const m = Teile && Teile.MODUS && Teile.MODUS[id];
      return (m && Z[m.z]) || '';
    };
    const active = modes.find((m) => m.id === activeModeId) || modes[0];
    const regeln =
      isRulesOpen && App.Rules
        ? App.Rules.renderRulesHtml(App.Rules.getRules(active.id), { headingLevel: 3, compact: true })
        : '';

    const stapelHtml = modes
      .map(
        (m) => `
          <button
            type="button"
            class="stapel"
            data-mode="${esc(m.id)}"
            data-play-action="select-coop-mode"
            data-mode-id="${esc(m.id)}"
            aria-pressed="${m.id === active.id}"
          >
            <span class="stapel__zahl">Duo</span>
            ${modusZeichen(m.id)}
            <span class="stapel__name">${esc(m.shortLabel || m.label)}</span>
          </button>
        `
      )
      .join('');

    return `
      <div class="einsatz einsatz--coop" role="group" aria-label="Coop-Modi">${stapelHtml}</div>
      <div class="modus-kurz" data-mode="${esc(active.id)}">
        <span class="modus-kurz__farbe">${modusZeichen(active.id)}</span>
        <div>
          <h3>${esc(active.label)}</h3>
          <p>${esc(active.mechanicHint)}</p>
          <span class="modus-kurz__meta">2er-Teams · ${esc(active.pointsLabel)}</span>
        </div>
        <button
          type="button"
          class="knopf knopf--rund knopf--klein"
          data-play-action="start-coop-rules"
          data-mode-id="${esc(active.id)}"
          aria-expanded="${Boolean(isRulesOpen)}"
          aria-controls="start-coop-regeln"
          aria-label="Regeln zu ${esc(active.label)} zeigen"
          title="Regeln"
        >${Z.info || 'i'}</button>
        <div class="modus-kurz__regeln${isRulesOpen ? ' ist-da' : ''}" id="start-coop-regeln">${regeln}</div>
      </div>
    `;
  }

  App.CoopUI = {
    createCoopController,
    renderStartPageCoopCards,
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
