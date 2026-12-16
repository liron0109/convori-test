/**
 * UI-Controller, Host-State-Machine, Mini-Games, Bot-Automatik und Pokertisch-Rendering
 * für den 3. Grundmodus „Team-Modus“ (eigenständiges Modul).
 */
(function (root) {
  'use strict';

  const App = (root.KonversationApp = root.KonversationApp || {});

  /* ===== Weltkarte (Equirectangular: lon -180..180 -> x 0..360, lat 90..-60 -> y 0..150) ===== */
  const GEO_VIEWBOX_W = 360;
  const GEO_VIEWBOX_H = 150;

  function geoLatLonToSvg(lat, lon) {
    const x = Math.max(0, Math.min(GEO_VIEWBOX_W, Number(lon) + 180));
    const y = Math.max(0, Math.min(GEO_VIEWBOX_H, 90 - Number(lat)));
    return { x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100 };
  }

  function geoSvgToLatLon(x, y) {
    return {
      lat: Math.max(-60, Math.min(90, 90 - Number(y))),
      lon: Math.max(-180, Math.min(180, Number(x) - 180)),
    };
  }

  function geoHaversineKm(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const toRad = (deg) => (deg * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
  }

  function formatGeoKm(km) {
    const val = Math.max(0, Math.round(Number(km) || 0));
    return `${val.toLocaleString('de-DE')} km`;
  }

  const WORLD_MAP_SVG_PATHS = `
    <rect x="0" y="0" width="360" height="150" rx="4" class="team-geo-ocean"/>
    <g class="team-geo-grid" aria-hidden="true">
      <line x1="60" y1="0" x2="60" y2="150"/><line x1="120" y1="0" x2="120" y2="150"/>
      <line x1="180" y1="0" x2="180" y2="150" class="is-prime"/>
      <line x1="240" y1="0" x2="240" y2="150"/><line x1="300" y1="0" x2="300" y2="150"/>
      <line x1="0" y1="30" x2="360" y2="30"/><line x1="0" y1="60" x2="360" y2="60"/>
      <line x1="0" y1="90" x2="360" y2="90" class="is-equator"/>
      <line x1="0" y1="120" x2="360" y2="120"/>
    </g>
    <g class="team-geo-land">
      <!-- Nord- & Mittelamerika -->
      <path d="M14,30 L17,22 L24,19 L39,20 L55,20 L74,21 L85,21 L90,28 L97,36 L101,37 L102,28 L112,28 L116,30 L127,43 L121,46 L113,45 L106,49 L104,53 L100,65 L98,62 L90,61 L83,64 L84,71 L93,69 L92,74 L101,81 L96,80 L87,74 L75,70 L70,67 L66,60 L63,58 L58,52 L56,42 L45,32 L32,30 L22,32 Z"/>
      <!-- Kuba & Karibik -->
      <path d="M95.5,68 L104.5,68.5 L105.5,70 L97,69.5 Z"/>
      <!-- Grönland -->
      <path d="M136,30 L127,22 L114,13 L135,7 L162,9 L158,20 L144,25 Z"/>
      <!-- Südamerika -->
      <path d="M102,81 L110,79 L118,80 L130,90 L145,96 L142,106 L137,113 L127,124 L115,132 L112,145 L106,136 L108,123 L110,108 L99,95 L100,89 Z"/>
      <!-- Island -->
      <path d="M156,25 L166,24 L166,26.5 L157.5,26.5 Z"/>
      <!-- Großbritannien & Irland -->
      <path d="M174.5,40 L181.5,39 L181.5,37 L178,32.5 L175,31.5 L174.5,35 L177,37 L175,38.5 Z"/>
      <path d="M170,38.5 L174,37.8 L174,34.8 L170.5,35.5 Z"/>
      <!-- Eurasien (Europa + Asien) -->
      <path d="M170.8,53 L170.8,47 L178,46.7 L175.5,41.6 L182,39 L188.5,36 L188.5,33 L190.5,32.5 L190.5,36 L194,36 L200,35 L204,30.5 L208,30 L201,29.5 L205,24.5 L198,30 L196,34 L193,34.5 L191,31 L185.5,31 L185,28 L194,22 L205,19 L213,21 L221,23 L230,22 L250,18 L285,13 L320,17 L350,21 L358,24 L350,29 L340,38 L335,30 L321,36 L315,46 L309,55 L306,53 L302,50 L302,59 L294,68 L289,78 L283,88.5 L280,83 L275,74 L270,68 L260,77 L257.5,82 L253,71 L247,65 L236,64 L228,60 L239.5,67.5 L224,77.5 L215,62 L212.5,59 L215.5,54 L207,53.5 L206.5,49.5 L215,48 L221,48.5 L218,45 L210,44 L208,49 L203,53 L200,50 L193.5,44.5 L196,49 L198,50 L196,52 L192.5,48.1 L189,45.6 L185,46.7 L183,48 L179.5,52 L174.5,54 Z"/>
      <!-- Afrika -->
      <path d="M174,54.2 L190,53 L200,58 L212.5,59 L223,78 L231,78.5 L220,94 L220,105 L213,116 L208,123 L198.4,124.4 L194,112 L192,96 L189,86 L172,85.5 L162.6,75.3 L167,63 Z"/>
      <!-- Madagaskar -->
      <path d="M229.5,102.5 L230,108 L227,115 L224,115 L224,108 Z"/>
      <!-- Japan -->
      <path d="M310,58.5 L315,56 L320.5,54.5 L321.5,49 L325,46.5 L321.5,45 L319.5,51 L316,53.5 L311,56 Z"/>
      <!-- Sri Lanka -->
      <path d="M260,81.5 L261.8,82.5 L260.8,84.2 L259.6,83.2 Z"/>
      <!-- Indonesien & Neuguinea -->
      <path d="M275.5,84.5 L285.5,95.8 L283.5,96 L275,87 Z"/>
      <path d="M286,96.5 L294.5,98.2 L294,98.8 L285.8,97.2 Z"/>
      <path d="M289,88.5 L297,83.5 L298.5,89 L296,93.5 L290.5,93 Z"/>
      <path d="M311,91.5 L321,92.5 L330,100 L327,100 L318,98 L312,93.5 Z"/>
      <!-- Australien -->
      <path d="M294,112 L302,107 L311,102 L316,105 L322.5,101 L326,109 L333.5,118 L331.2,123.9 L329.5,127.5 L320,128 L311,121.5 L302,124 L295,124 L293.5,116 Z"/>
      <!-- Neuseeland -->
      <path d="M353,124.5 L358,127.5 L355,131.5 L354,129 Z"/>
      <path d="M353.5,131 L351,135.5 L347,136.5 L350,133 Z"/>
    </g>
  `;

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

  function createTeamController(ctx) {
    const TL = () => App.TeamLogic;
    const TD = () => App.TeamData;
    const esc = ctx.escapeHtml;

    // Host-private state (nicht im öffentlichen lobbyState sichtbar)
    const hostBlPrivateByRound = {};
    const hostFkPrivateByRound = {};
    const hostCrPrivateByRound = {};

    // Lokaler Client-Zustand (pro Runde zurückgesetzt / aktualisiert)
    let localBlBriefing = null; // { roundIndex, challenge }
    let localBlSearch = '';
    let localBlBidValue = null;
    let localBlEstimationDraft = '';
    let localBlDirectTeamId = '';
    let localBlDirectBid = '';
    let localBlBuzzerPlayedKey = null;
    let localBlBriefingReqKey = null;

    let localFkFragment = null; // { roundIndex, stageIndex, fragments, puzzleMeta }
    let localFkReqKey = null;
    let localFkAnswerDraft = '';
    let localFkLogikOrder = [];
    let localFkDirectorData = null;
    let localFkDirectorReqKey = null;

    let localCrBetRank = 2;
    let localCrBetAmount = 1;
    let localCrBetLockedKey = null;
    let localCrExpandedQuizIdx = null;
    let localCrExpandedQuizRoundKey = null;
    let localCrFinaleRevealKey = null;
    let localCrFinaleRevealStep = 1;
    let localCrFinaleRevealTimers = [];
    let localCrGame = {
      key: null,
      startedAt: 0,
      submitted: false,
      blindRunning: false,
      blindStoppedMs: null,
      barPosPct: 0,
      barRafId: null,
      barStoppedPct: null,
      sortOrder: [],
      quizIndex: 0,
      quizCorrect: 0,
      quizAnswers: [],
      memRevealed: true,
      memSelected: [],
      taps: 0,
      tapFinished: false,
      geoPin: null,
      finaleTargetInput: '',
      finaleAttemptsLocal: [],
    };
    let localCrShowdownAnimatedKey = null;

    function getTeamSettings(state) {
      const defaults = TL().createDefaultTeamSettings();
      const raw = (state && state.settings && state.settings.teamSettings) || {};
      return {
        ...defaults,
        ...raw,
        bietenLiefern: { ...defaults.bietenLiefern, ...(raw.bietenLiefern || {}) },
        funkkontakt: { ...defaults.funkkontakt, ...(raw.funkkontakt || {}) },
        chipRanking: { ...defaults.chipRanking, ...(raw.chipRanking || {}) },
      };
    }

    function isTeamLobby(state) {
      return Boolean(state && state.settings && state.settings.baseMode === 'team');
    }

    function getTeams(state) {
      if (state && state.game && state.game.isTeamMode && Array.isArray(state.game.teams)) {
        return state.game.teams;
      }
      return TL().buildTeamsFromPlayers((state && state.players) || [], getTeamSettings(state));
    }

    function getPlayerTeam(state, playerId) {
      const teams = getTeams(state);
      return teams.find((t) => Array.isArray(t.playerIds) && t.playerIds.includes(playerId)) || null;
    }

    function playSoundKind(kind, pitch) {
      if (!ctx.tonIstAn()) return;
      if (root.IMPULS_TON && typeof root.IMPULS_TON.spiele === 'function') {
        try {
          root.IMPULS_TON.spiele(kind, pitch || 1);
        } catch (_err) {}
      }
    }

    function playBuzzerSound() {
      if (!ctx.tonIstAn()) return;
      const ac = ctx.getRevealAudioContext();
      if (!ac) return;
      try {
        const now = ac.currentTime;
        [145, 193].forEach((freq) => {
          const osc = ac.createOscillator();
          const gain = ac.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(freq, now);
          osc.frequency.linearRampToValueAtTime(freq * 0.86, now + 0.55);
          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(0.09, now + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.58);
          osc.connect(gain);
          gain.connect(ac.destination);
          osc.start(now);
          osc.stop(now + 0.6);
        });
      } catch (_err) {}
    }

    function playSuccessChime() {
      if (!ctx.tonIstAn()) return;
      const ac = ctx.getRevealAudioContext();
      if (!ac) return;
      try {
        const now = ac.currentTime;
        [523.25, 659.25, 783.99].forEach((freq, idx) => {
          const osc = ac.createOscillator();
          const gain = ac.createGain();
          const t0 = now + idx * 0.06;
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, t0);
          gain.gain.setValueAtTime(0.001, t0);
          gain.gain.linearRampToValueAtTime(0.065, t0 + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.36);
          osc.connect(gain);
          gain.connect(ac.destination);
          osc.start(t0);
          osc.stop(t0 + 0.38);
        });
      } catch (_err) {}
    }

    function resetAllLocalState() {
      localBlBriefing = null;
      localBlSearch = '';
      localBlBidValue = null;
      localBlEstimationDraft = '';
      localBlDirectTeamId = '';
      localBlDirectBid = '';
      localBlBuzzerPlayedKey = null;
      localBlBriefingReqKey = null;
      localFkFragment = null;
      localFkReqKey = null;
      localFkAnswerDraft = '';
      localFkLogikOrder = [];
      localFkDirectorData = null;
      localFkDirectorReqKey = null;
      localCrBetRank = 2;
      localCrBetAmount = 1;
      localCrBetLockedKey = null;
      localCrShowdownAnimatedKey = null;
      stopCrBarLoop();
      localCrGame.key = null;
    }

    function stopCrBarLoop() {
      if (localCrGame.barRafId !== null && typeof root.cancelAnimationFrame === 'function') {
        root.cancelAnimationFrame(localCrGame.barRafId);
      }
      localCrGame.barRafId = null;
    }

    /* =======================================================================
     * WAITING ROOM: TEAM BUILDER & GAME SETTINGS
     * ======================================================================= */

    function updateTeamSettings(patch) {
      if (!ctx.isHost()) return;
      const session = ctx.getSession();
      const state = ctx.getLobbyState();
      if (!session || !state) return;
      const curTs = getTeamSettings(state);
      const nextTs = {
        ...curTs,
        ...patch,
        bietenLiefern: { ...curTs.bietenLiefern, ...(patch.bietenLiefern || {}) },
        funkkontakt: { ...curTs.funkkontakt, ...(patch.funkkontakt || {}) },
        chipRanking: { ...curTs.chipRanking, ...(patch.chipRanking || {}) },
      };
      session.updateState((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          baseMode: 'team',
          teamSettings: nextTs,
        },
      }));
    }

    function renderWaitingRoomSettings(state, hostCanEdit) {
      const ts = getTeamSettings(state);
      const players = Array.isArray(state.players) ? state.players : [];
      const teams = TL().buildTeamsFromPlayers(players, ts);
      const validation = TL().validateTeamSetup(players, ts);
      const activeGame = TD().getTeamGameById(ts.selectedGame);

      const Z = root.IMPULS_ZEICHEN || {};
      const Teile = root.IMPULS_TEILE;
      const modusZeichen = (id) => {
        const mod = Teile && Teile.MODUS && Teile.MODUS[id];
        return (mod && Z[mod.z]) || '';
      };

      const gameCardsHtml = (TD().TEAM_GAMES || [])
        .map((g) => {
          const active = g.id === ts.selectedGame;
          const badgeText =
            g.id === 'chip_ranking' ? '3 Teams' : g.id === 'funkkontakt' ? '2–3 Sp.' : '2–3 Teams';
          return `
            <button
              type="button"
              class="lobby-format-tile stapel ${active ? 'is-selected' : 'ist-raus'}"
              data-mode="${esc(g.id)}"
              data-team-action="select-team-game"
              data-team-game="${esc(g.id)}"
              aria-pressed="${active ? 'true' : 'false'}"
              title="${esc(g.label)} · ${esc(g.subtitle)}"
              ${hostCanEdit ? '' : 'disabled'}
            >
              <span class="stapel__zahl" aria-hidden="true">${active ? badgeText : '–'}</span>
              ${modusZeichen(g.id)}
              <span class="stapel__name">${esc(g.shortLabel || g.label)}</span>
            </button>
          `;
        })
        .join('');

      // Team-Anzahl-Auswahl (Chip-Ranking immer 3; Bieten & Liefern 2–3; Funkkontakt 2–6)
      const teamCountOptions =
        ts.selectedGame === 'chip_ranking'
          ? [3]
          : ts.selectedGame === 'bieten_liefern'
            ? [2, 3]
            : [2, 3, 4];
      const currentTeamCount = teams.length;
      const teamCountPillsHtml = teamCountOptions
        .map((cnt) => {
          const active = currentTeamCount === cnt;
          return `
            <button
              type="button"
              class="lobby-pill-option ${active ? 'is-active' : ''}"
              data-team-action="set-team-count"
              data-team-count="${cnt}"
              aria-pressed="${active ? 'true' : 'false'}"
              ${!hostCanEdit || teamCountOptions.length === 1 ? 'disabled' : ''}
            >${cnt} Teams</button>
          `;
        })
        .join('');

      const rosterHtml = teams
        .map((team) => {
          const membersHtml = team.playerIds
            .map((pid) => {
              const p = ctx.findPlayerForDisplay(state, pid) || { id: pid, name: 'Spieler' };
              const nextTeamButtons = hostCanEdit
                ? `<div class="team-roster-move">
                    ${teams
                      .filter((other) => other.id !== team.id)
                      .map(
                        (other) =>
                          `<button type="button" class="team-move-chip" data-team-action="assign-player-team" data-player-id="${esc(pid)}" data-team-id="${esc(other.id)}" title="In ${esc(other.name)} verschieben">→ ${esc(other.badge)}</button>`
                      )
                      .join('')}
                  </div>`
                : '';
              return `
                <li class="team-roster-member" data-player-id="${esc(pid)}" data-player-color="${esc(ctx.getPlayerColorAttr(p))}">
                  ${ctx.renderPlayerAvatar(p, 'is-sm')}
                  <span class="team-roster-member__name">${esc(p.name)}${pid === ctx.getProfile().id ? ' <em>(Du)</em>' : ''}</span>
                  ${nextTeamButtons}
                </li>
              `;
            })
            .join('');
          return `
            <div class="team-roster-card" data-team-id="${esc(team.id)}" data-player-color="${esc(team.color)}">
              <header class="team-roster-card__head">
                <span class="team-badge" data-player-color="${esc(team.color)}">${esc(team.badge)}</span>
                <strong>${esc(team.name)}</strong>
                <span class="etikett">${team.playerIds.length} ${team.playerIds.length === 1 ? 'Person' : 'Personen'}</span>
              </header>
              <ul class="team-roster-card__list">
                ${membersHtml || '<li class="team-roster-empty">Noch niemand zugeteilt</li>'}
              </ul>
            </div>
          `;
        })
        .join('');

      const specificSettingsHtml = renderGameSpecificWaitingSettings(ts, teams.length, hostCanEdit);

      return `
        <section class="aufbau__block lobby-settings-card team-settings-block" aria-label="Team-Spiel wählen" data-mode="${esc(activeGame.id)}">
          <header>
            <h2 class="abschnitt-titel">Team-Spiel wählen</h2>
            <p class="lobby-card-hint">${hostCanEdit ? 'Drei eigenständige Team-Spiele – wähle eines aus.' : 'Vom Host ausgewählt (Live-Vorschau)'}</p>
          </header>
          <div class="einsatz einsatz--team lobby-format-grid" role="group" aria-label="Team-Spiel">
            ${gameCardsHtml}
          </div>
          <p class="team-lobby-active-hint">
            <strong>${esc(activeGame.label)}</strong> · ${esc(activeGame.subtitle)} — ${esc(activeGame.mechanicHint)}
          </p>
          ${specificSettingsHtml}
        </section>

        <section class="aufbau__block lobby-settings-card team-roster-block" aria-label="Team-Einteilung">
          <header class="team-roster-header">
            <div>
              <h2 class="abschnitt-titel">Teams einteilen</h2>
              <p class="lobby-card-hint">${
                ts.selectedGame === 'chip_ranking'
                  ? 'Genau 3 Teams (auch als 3 Solos/Duos).'
                  : ts.selectedGame === 'funkkontakt'
                    ? 'Maximal 3 Spieler pro Team (2er- und 3er-Teams).'
                    : '2 oder 3 Teams (auch als 1 vs. 1 möglich).'
              }</p>
            </div>
            <div class="team-roster-tools">
              <div class="lobby-pill-row">${teamCountPillsHtml}</div>
              ${
                hostCanEdit
                  ? `<button type="button" class="knopf knopf--klein knopf--leise" data-team-action="shuffle-teams">
                      ${ctx.systemZeichen('mischen')}<span>Teams mischen</span>
                    </button>`
                  : ''
              }
            </div>
          </header>
          <div class="team-roster-grid" data-team-count="${teams.length}">
            ${rosterHtml}
          </div>
          ${
            validation.message
              ? `<p class="team-validation-notice ${validation.ok ? 'is-info' : 'is-error'}" role="status">${esc(validation.message)}</p>`
              : ''
          }
        </section>
      `;
    }

    function renderGameSpecificWaitingSettings(ts, teamCount, hostCanEdit) {
      if (ts.selectedGame === 'bieten_liefern') {
        const bl = ts.bietenLiefern;
        const packsHtml = (TD().BIETEN_LIEFERN_PACKS || [])
          .map((pk) => {
            const avail = bl.locationMode === 'vor_ort' || pk.locations.includes('online');
            const active = Array.isArray(bl.enabledPacks) && bl.enabledPacks.includes(pk.id);
            return `
              <button
                type="button"
                class="lobby-pill-option ${active && avail ? 'is-active' : ''}"
                data-team-action="bl-toggle-pack"
                data-pack-id="${esc(pk.id)}"
                aria-pressed="${active && avail ? 'true' : 'false'}"
                ${!hostCanEdit || !avail ? 'disabled' : ''}
                title="${esc(pk.description)}"
              >${esc(pk.label)}${!avail ? ' (nur Vor Ort)' : ''}</button>
            `;
          })
          .join('');
        return `
          <div class="team-subsettings">
            <div class="lobby-setting-group">
              <span class="lobby-field-label">Spielort (filtert Challenges)</span>
              <div class="lobby-pill-row">
                <button type="button" class="lobby-pill-option ${bl.locationMode === 'online' ? 'is-active' : ''}" data-team-action="bl-set-location" data-location="online" ${hostCanEdit ? '' : 'disabled'}>Online</button>
                <button type="button" class="lobby-pill-option ${bl.locationMode === 'vor_ort' ? 'is-active' : ''}" data-team-action="bl-set-location" data-location="vor_ort" ${hostCanEdit ? '' : 'disabled'}>Vor Ort (inkl. physische Challenges)</button>
              </div>
            </div>
            <div class="lobby-setting-group">
              <span class="lobby-field-label">Themen-Packs</span>
              <div class="lobby-pill-row">${packsHtml}</div>
            </div>
            <div class="lobby-setting-group team-toggle-row">
              <button type="button" class="lobby-pill-option ${bl.bidderParticipates ? 'is-active' : ''}" data-team-action="bl-toggle-opt" data-opt="bidderParticipates" ${hostCanEdit ? '' : 'disabled'}>
                Bieter darf selbst mitspielen: <b>${bl.bidderParticipates ? 'AN' : 'AUS (Standard)'}</b>
              </button>
              <button type="button" class="lobby-pill-option ${bl.showCheckedToGuessersDelayed ? 'is-active' : ''}" data-team-action="bl-toggle-opt" data-opt="showCheckedToGuessersDelayed" ${hostCanEdit ? '' : 'disabled'}>
                Abgehakte Begriffe verzögert zeigen (2,5 s): <b>${bl.showCheckedToGuessersDelayed ? 'AN' : 'AUS'}</b>
              </button>
              ${
                bl.locationMode === 'vor_ort'
                  ? `<button type="button" class="lobby-pill-option ${bl.directBidEntryInVorOrt ? 'is-active' : ''}" data-team-action="bl-toggle-opt" data-opt="directBidEntryInVorOrt" ${hostCanEdit ? '' : 'disabled'}>
                      Vor Ort Endgebot direkt eintragen: <b>${bl.directBidEntryInVorOrt ? 'AN' : 'AUS'}</b>
                    </button>`
                  : ''
              }
            </div>
            <div class="lobby-setting-group">
              <span class="lobby-field-label">${teamCount === 2 ? 'Zielpunktzahl (2 Teams)' : 'Rundenanzahl vor Finale (3 Teams)'}</span>
              <div class="lobby-pill-row">
                ${
                  teamCount === 2
                    ? [6, 10, 14]
                        .map((n) => `<button type="button" class="lobby-pill-option ${bl.targetScoreTwoTeams === n ? 'is-active' : ''}" data-team-action="bl-set-length" data-val="${n}" ${hostCanEdit ? '' : 'disabled'}>${n} Punkte</button>`)
                        .join('')
                    : [6, 9, 12]
                        .map((n) => `<button type="button" class="lobby-pill-option ${bl.roundCountThreeTeams === n ? 'is-active' : ''}" data-team-action="bl-set-length" data-val="${n}" ${hostCanEdit ? '' : 'disabled'}>${n} Runden</button>`)
                        .join('')
                }
              </div>
            </div>
          </div>
        `;
      }

      if (ts.selectedGame === 'funkkontakt') {
        const fk = ts.funkkontakt;
        return `
          <div class="team-subsettings">
            <div class="lobby-setting-group">
              <span class="lobby-field-label">Ablauf</span>
              <div class="lobby-pill-row">
                <button type="button" class="lobby-pill-option ${fk.syncMode === 'simultaneous' ? 'is-active' : ''}" data-team-action="fk-set-sync" data-sync="simultaneous" ${hostCanEdit ? '' : 'disabled'}>Gleichzeitig auf Zeit (Standard)</button>
                <button type="button" class="lobby-pill-option ${fk.syncMode === 'sequential' ? 'is-active' : ''}" data-team-action="fk-set-sync" data-sync="sequential" ${hostCanEdit ? '' : 'disabled'}>Nacheinander (Bestzeit)</button>
              </div>
            </div>
            <div class="lobby-setting-group">
              <span class="lobby-field-label">Runden &amp; Bluffs</span>
              <div class="lobby-pill-row">
                ${[4, 6, 8].map((n) => `<button type="button" class="lobby-pill-option ${fk.roundCount === n ? 'is-active' : ''}" data-team-action="fk-set-rounds" data-val="${n}" ${hostCanEdit ? '' : 'disabled'}>${n} Runden</button>`).join('')}
                ${[1, 2].map((b) => `<button type="button" class="lobby-pill-option ${fk.bluffsPerTeam === b ? 'is-active' : ''}" data-team-action="fk-set-bluffs" data-val="${b}" ${hostCanEdit ? '' : 'disabled'}>${b} ${b === 1 ? 'Bluff' : 'Bluffs'}/Team</button>`).join('')}
              </div>
            </div>
            <div class="lobby-setting-group team-toggle-row">
              <button type="button" class="lobby-pill-option ${fk.splitSentenceTwoWaysIn2v2 ? 'is-active' : ''}" data-team-action="fk-toggle-2v2" ${hostCanEdit ? '' : 'disabled'}>
                Zerrissener Auftrag bei 2er-Teams 50/50 teilen: <b>${fk.splitSentenceTwoWaysIn2v2 ? 'AN' : 'AUS'}</b>
              </button>
            </div>
          </div>
        `;
      }

      // chip_ranking
      const cr = ts.chipRanking;
      return `
        <div class="team-subsettings">
          <div class="lobby-setting-group">
            <span class="lobby-field-label">Runden vor dem „Chips = Versuche“-Finale</span>
            <div class="lobby-pill-row">
              ${[4, 6, 8].map((n) => `<button type="button" class="lobby-pill-option ${cr.roundCount === n ? 'is-active' : ''}" data-team-action="cr-set-rounds" data-val="${n}" ${hostCanEdit ? '' : 'disabled'}>${n} Runden</button>`).join('')}
              <button type="button" class="lobby-pill-option ${cr.locationMode === 'online' ? 'is-active' : ''}" data-team-action="cr-set-loc" data-loc="online" ${hostCanEdit ? '' : 'disabled'}>Online</button>
              <button type="button" class="lobby-pill-option ${cr.locationMode === 'vor_ort' ? 'is-active' : ''}" data-team-action="cr-set-loc" data-loc="vor_ort" ${hostCanEdit ? '' : 'disabled'}>Vor Ort</button>
              ${
                cr.locationMode === 'vor_ort'
                  ? `<button type="button" class="lobby-pill-option ${cr.enableVorOrtZielwerfenFinale ? 'is-active' : ''}" data-team-action="cr-toggle-zielwerfen" ${hostCanEdit ? '' : 'disabled'}>Vor-Ort Zielwerfen als Finale: <b>${cr.enableVorOrtZielwerfenFinale ? 'AN' : 'AUS'}</b></button>`
                  : ''
              }
            </div>
          </div>
        </div>
      `;
    }

    function validateStart(state) {
      return TL().validateTeamSetup((state && state.players) || [], getTeamSettings(state));
    }

    /* =======================================================================
     * RIGHT SIDEBAR: TEAM RANKING
     * ======================================================================= */

    function updateTeamRankingRegion(regionEl, state) {
      if (!regionEl || !state) return;
      const teams = getTeams(state);
      const isGame = state.status === 'playing' || state.status === 'finished';
      const game = state.game;
      const ts = getTeamSettings(state);
      const isChips =
        (game && game.round && game.round.formatId === 'chip_ranking') ||
        (!game && ts.selectedGame === 'chip_ranking');

      const sorted = teams.slice().sort((a, b) => {
        const valA = isChips ? Number(a.chips) || 0 : Number(a.score) || 0;
        const valB = isChips ? Number(b.chips) || 0 : Number(b.score) || 0;
        return valB - valA || String(a.name).localeCompare(String(b.name), 'de');
      });

      const lastDeltas = (game && game.lastTeamDeltas) || {};
      let lastScore = null;
      let lastRank = 0;

      const rowsHtml = sorted
        .map((team, idx) => {
          const val = isChips ? Number(team.chips) || 0 : Number(team.score) || 0;
          const rank = lastScore !== null && val === lastScore ? lastRank : idx + 1;
          lastScore = val;
          lastRank = rank;
          const isMyTeam = Array.isArray(team.playerIds) && team.playerIds.includes(ctx.getProfile().id);
          const delta = Number(lastDeltas[team.id]) || 0;
          const memberNames = (team.playerIds || [])
            .map((pid) => {
              const p = ctx.findPlayerForDisplay(state, pid);
              return p ? p.name : 'Spieler';
            })
            .join(', ');
          const unit = isChips ? (val === 1 ? 'Chip' : 'Chips') : 'Pkt.';
          return `
            <li class="team-rank-row${isMyTeam ? ' is-my-team' : ''}" data-team-id="${esc(team.id)}" data-player-color="${esc(team.color)}" data-rank="${rank}">
              <div class="team-rank-row__top">
                <span class="team-rank-row__pos">${rank === 1 && val > 0 ? `<span class="team-rank-crown">${ctx.systemZeichen('krone')}</span>` : `${rank}.`}</span>
                <span class="team-badge is-sm" data-player-color="${esc(team.color)}">${esc(team.badge)}</span>
                <span class="team-rank-row__name">
                  <strong>${esc(team.name)}</strong>
                  ${isMyTeam ? '<em class="lobby-player-me-tag">Dein Team</em>' : ''}
                </span>
                ${
                  isGame
                    ? `<span class="team-rank-row__score">
                        <b>${val}</b> <small>${unit}</small>
                        ${delta !== 0 ? `<span class="chip${delta < 0 ? ' chip--minus' : ''}">${delta > 0 ? `+${delta}` : `−${Math.abs(delta)}`}</span>` : ''}
                      </span>`
                    : `<span class="etikett">${team.playerIds.length} Sp.</span>`
                }
              </div>
              <p class="team-rank-row__members">${esc(memberNames || '—')}</p>
            </li>
          `;
        })
        .join('');

      const signature = JSON.stringify([state.status, isGame, isChips, sorted, lastDeltas, ctx.getProfile().id, (state.players || []).map((p) => `${p.id}:${p.name}`)]);
      if (regionEl.dataset.teamRankSig === signature) return;
      regionEl.dataset.teamRankSig = signature;

      regionEl.innerHTML = `
        <section class="lobby-ranking team-ranking" aria-label="Team-Stand">
          <div class="tischrunde__kopf">
            <h2 class="lobby-ranking__title">${isGame ? (isChips ? 'Chip-Ranking' : 'Team-Ranking') : 'Teams am Tisch'}</h2>
            <span class="etikett">${teams.length} Teams</span>
          </div>
          <ol class="team-rank-list">${rowsHtml}</ol>
          ${ctx.isHost() && state.status === 'waiting' ? '<div class="lobby-ranking__extra" data-team-bot-slot></div>' : ''}
        </section>
      `;
    }

    /* =======================================================================
     * GAME START, ROUND CREATION & PROGRESSION
     * ======================================================================= */

    function startTeamGame() {
      if (!ctx.isHost()) return;
      const session = ctx.getSession();
      const state = ctx.getLobbyState();
      if (!session || !state) return;
      const ts = getTeamSettings(state);
      const check = TL().validateTeamSetup(state.players, ts);
      if (!check.ok) {
        ctx.showToast(check.message);
        return;
      }

      resetAllLocalState();
      session.clearSecretSubmissions();
      const now = Date.now();
      const teams = check.teams;
      const gameId = ts.selectedGame || 'bieten_liefern';

      let totalRounds = 9;
      if (gameId === 'bieten_liefern') {
        totalRounds = teams.length === 2 ? 99 : ts.bietenLiefern.roundCountThreeTeams || 9;
      } else if (gameId === 'funkkontakt') {
        totalRounds = ts.funkkontakt.roundCount || 6;
      } else if (gameId === 'chip_ranking') {
        totalRounds = ts.chipRanking.roundCount || 6;
      }

      const teamData = {
        gameId,
        usedChallengeIds: [],
        usedFinaleIds: [],
        usedTiebreakerIds: [],
        usedPuzzleIds: [],
        roundsPlayed: 0,
        finaleStarted: false,
        finaleRoundOffset: 0,
      };

      const { round, nextTeamData, privatePackets } = buildNextTeamRound(
        0,
        teams,
        ts,
        teamData,
        now
      );

      session.updateState((prev) => ({
        ...prev,
        status: 'playing',
        players: (prev.players || []).map((p) => ({ ...p, score: 0 })),
        game: {
          isTeamMode: true,
          teamGameId: gameId,
          teams,
          roundIndex: 0,
          totalRounds,
          totalBlocks: totalRounds,
          schedule: [{ roundNumber: 1, formatId: gameId, card: null }],
          round,
          timer: round.timer,
          teamData: nextTeamData,
          lastTeamDeltas: {},
          winnerTeamId: null,
          startedAt: now,
          standings: null,
        },
      }));

      privatePackets.forEach(({ playerId, packet }) => {
        session.sendPrivateToPlayer(playerId, packet);
      });
    }

    function buildNextTeamRound(roundIndex, teams, ts, teamData, now, extra) {
      const gameId = ts.selectedGame || 'bieten_liefern';
      const participantIds = teams.flatMap((t) => t.playerIds || []);
      const tdCopy = {
        ...teamData,
        usedChallengeIds: (teamData.usedChallengeIds || []).slice(),
        usedFinaleIds: (teamData.usedFinaleIds || []).slice(),
        usedTiebreakerIds: (teamData.usedTiebreakerIds || []).slice(),
        usedPuzzleIds: (teamData.usedPuzzleIds || []).slice(),
      };
      const privatePackets = [];

      if (gameId === 'bieten_liefern') {
        if (extra && extra.tiebreaker) {
          const tbPool = TD().BIETEN_LIEFERN_TIEBREAKERS || [];
          const fresh = tbPool.find((q) => !tdCopy.usedTiebreakerIds.includes(q.id)) || tbPool[0];
          if (fresh && !tdCopy.usedTiebreakerIds.includes(fresh.id)) tdCopy.usedTiebreakerIds.push(fresh.id);
          const timer = App.LobbySync.createSyncTimer(25, { autoStart: true, customDuration: true, now });
          const round = {
            roundIndex,
            formatId: 'bieten_liefern',
            isTeamMode: true,
            isInteractive: true,
            votingOpen: false,
            phase: 'bl_tiebreaker',
            participantIds,
            eligibleVoterIds: [],
            submittedPlayerIds: [],
            submittedCount: 0,
            timer,
            bl: {
              tiebreaker: {
                question: { id: fresh.id, prompt: fresh.prompt, unit: fresh.unit },
                mode: extra.tiebreaker.mode,
                fixedFirstTeamId: extra.tiebreaker.fixedFirstTeamId || null,
                tiedTeamIds: extra.tiebreaker.tiedTeamIds.slice(),
                guessesByTeamId: {},
                result: null,
              },
            },
            reveal: null,
          };
          hostBlPrivateByRound[roundIndex] = { tiebreakerTarget: fresh.targetValue };
          return { round, nextTeamData: tdCopy, privatePackets };
        }

        if (extra && extra.finale) {
          const cats = TD().BIETEN_LIEFERN_FINALE_CATEGORIES || [];
          const cat = shuffleCopy(cats)[0] || cats[0];
          const top2 = extra.finale.top2TeamIds;
          const refTeam = teams.find((t) => !top2.includes(t.id));
          const turnSec = (ts.bietenLiefern && ts.bietenLiefern.finaleTurnSeconds) || 9;
          const timer = App.LobbySync.createSyncTimer(turnSec, { autoStart: true, customDuration: true, now });
          const round = {
            roundIndex,
            formatId: 'bieten_liefern',
            isTeamMode: true,
            isInteractive: true,
            votingOpen: false,
            phase: 'bl_finale_pingpong',
            participantIds,
            eligibleVoterIds: [],
            submittedPlayerIds: [],
            submittedCount: 0,
            timer,
            bl: {
              isFinale: true,
              finale: {
                categoryTitle: cat.title,
                categoryPrompt: cat.prompt,
                items: cat.items,
                top2TeamIds: top2.slice(),
                refereeTeamId: refTeam ? refTeam.id : null,
                turnTeamId: top2[0],
                turnNumber: 1,
                turnSeconds: turnSec,
                leadAdvantage: Math.max(0, (teams.find((t) => t.id === top2[0])?.score || 0) - (teams.find((t) => t.id === top2[1])?.score || 0)),
                nachziehMode: false,
                nachziehRemaining: 0,
                usedItemIds: [],
                customAnswers: [],
                isPaused: false,
                pausedRemainingMs: null,
                winnerTeamId: null,
                loseReason: null,
              },
            },
            reveal: null,
          };
          return { round, nextTeamData: tdCopy, privatePackets };
        }

        const pool = TD().getBietenLiefernChallengesForSettings(ts);
        let avail = pool.filter((c) => !tdCopy.usedChallengeIds.includes(c.id));
        if (avail.length === 0) {
          tdCopy.usedChallengeIds = [];
          avail = pool;
        }
        const challenge = shuffleCopy(avail)[0] || pool[0];
        if (challenge) tdCopy.usedChallengeIds.push(challenge.id);
        hostBlPrivateByRound[roundIndex] = { challenge };

        const roles = TL().computeBietenLiefernRoundRoles(teams, roundIndex, {
          bidderParticipates: Boolean(ts.bietenLiefern && ts.bietenLiefern.bidderParticipates),
        });
        const bidding = TL().createBietenLiefernBiddingState(challenge, teams, roundIndex);
        const timer = App.LobbySync.createSyncTimer(10, { autoStart: true, customDuration: true, now });

        Object.values(roles.byTeamId).forEach((role) => {
          if (role.bidderId) {
            privatePackets.push({
              playerId: role.bidderId,
              packet: {
                type: 'TEAM_BL_BRIEFING',
                roundIndex,
                challenge,
              },
            });
          }
        });

        const round = {
          roundIndex,
          formatId: 'bieten_liefern',
          isTeamMode: true,
          isInteractive: true,
          votingOpen: false,
          phase: 'bl_bidding',
          participantIds,
          eligibleVoterIds: [],
          submittedPlayerIds: [],
          submittedCount: 0,
          timer,
          bl: {
            challengeId: challenge.id,
            challengeMeta: {
              challengeType: challenge.challengeType,
              inputMode: challenge.inputMode,
              bidUnit: challenge.bidUnit || '% Abw.',
              minBid: bidding.minBid,
              maxBid: bidding.maxBid,
              promptLength: String(challenge.prompt || '').length,
              challengeSeconds: challenge.challengeSeconds || 30,
            },
            roles,
            bidding,
            winningTeamId: null,
            targetBid: null,
            challengePrompt: null, // erst ab bl_read_buffer öffentlich!
            checklistItems: null,
            checkedItemIds: {},
            manualBonusCount: 0,
            undoHistory: [],
            isPaused: false,
            pausedRemainingMs: null,
            estimationGuess: null,
            estimationResult: null,
            postCheckConfirmedByHost: false,
            passed: false,
          },
          reveal: null,
        };
        return { round, nextTeamData: tdCopy, privatePackets };
      }

      if (gameId === 'funkkontakt') {
        if (extra && extra.finale) {
          const allPuzzles = TD().FUNKKONTAKT_PUZZLES || [];
          const types = shuffleCopy(['zerrissener_auftrag', 'matrix_bombe', 'logik_kette', 'blindes_labyrinth']).slice(0, 3);
          const stagePuzzles = types.map((tp) => {
            const cands = allPuzzles.filter((p) => p.type === tp && !tdCopy.usedPuzzleIds.includes(p.id));
            const fallback = allPuzzles.filter((p) => p.type === tp);
            return shuffleCopy(cands.length > 0 ? cands : fallback)[0];
          });
          const top2 = extra.finale.top2TeamIds;
          const fTeamStates = {};
          const fragsByTeamAndStage = {};
          top2.forEach((tid) => {
            const team = teams.find((t) => t.id === tid);
            const firstPuzzle = stagePuzzles[0];
            fTeamStates[tid] = {
              stageIndex: 0,
              errorsInStage: 0,
              lockedUntil: null,
              finishedAt: null,
              mazePos: firstPuzzle && firstPuzzle.start ? firstPuzzle.start.slice() : [0, 0],
              mazeLog: [],
            };
            fragsByTeamAndStage[tid] = stagePuzzles.map((puz, stIdx) =>
              TL().distributeFunkkontaktFragments(puz, team, roundIndex + stIdx, ts.funkkontakt)
            );
            // Send Stage 0 fragments privately
            const map0 = fragsByTeamAndStage[tid][0] || {};
            Object.keys(map0).forEach((pid) => {
              privatePackets.push({
                playerId: pid,
                packet: {
                  type: 'TEAM_FK_FRAGMENT',
                  roundIndex,
                  stageIndex: 0,
                  puzzle: sanitizePuzzleForPlayer(firstPuzzle, map0[pid]),
                  fragmentIndices: map0[pid],
                },
              });
            });
          });
          hostFkPrivateByRound[roundIndex] = { stagePuzzles, fragsByTeamAndStage };
          // Director-Daten für ausgeschiedene Teams
          const spectatorIds = teams.filter((t) => !top2.includes(t.id)).flatMap((t) => t.playerIds);
          spectatorIds.forEach((pid) => {
            privatePackets.push({
              playerId: pid,
              packet: {
                type: 'TEAM_FK_DIRECTOR',
                roundIndex,
                stagePuzzles: stagePuzzles.map((p) => ({
                  id: p.id,
                  type: p.type,
                  title: p.title,
                  prompt: p.prompt,
                  answer: p.displayAnswer || (p.solutionOrder ? p.solutionOrder.join(' → ') : 'Ziel erreichen'),
                })),
              },
            });
          });
          const leadPts = Math.max(0, (teams.find((t) => t.id === top2[0])?.score || 0) - (teams.find((t) => t.id === top2[1])?.score || 0));
          const leadSecPerPt = (ts.funkkontakt && ts.funkkontakt.finaleLeadSecondsPerPoint) || 5;
          const timer = App.LobbySync.createSyncTimer(300, { autoStart: true, customDuration: true, now });
          const round = {
            roundIndex,
            formatId: 'funkkontakt',
            isTeamMode: true,
            isInteractive: true,
            votingOpen: false,
            phase: 'fk_finale_3stage',
            participantIds,
            eligibleVoterIds: [],
            submittedPlayerIds: [],
            submittedCount: 0,
            timer,
            fk: {
              isFinale: true,
              top2TeamIds: top2.slice(),
              totalStages: 3,
              stageSummaries: stagePuzzles.map((p) => ({ type: p.type, title: p.title })),
              teamStates: fTeamStates,
              leadAdvantagePoints: leadPts,
              leadCountdownSeconds: leadPts * leadSecPerPt,
              leadCountdownEndsAt: null,
              firstFinisherTeamId: null,
              winnerTeamId: null,
            },
            reveal: null,
          };
          return { round, nextTeamData: tdCopy, privatePackets };
        }

        const allPuzzles = TD().FUNKKONTAKT_PUZZLES || [];
        let avail = allPuzzles.filter((p) => !tdCopy.usedPuzzleIds.includes(p.id));
        if (avail.length === 0) {
          tdCopy.usedPuzzleIds = [];
          avail = allPuzzles;
        }
        // Abwechslung der 4 Rätseltypen fördern
        const desiredType = ['zerrissener_auftrag', 'matrix_bombe', 'logik_kette', 'blindes_labyrinth'][roundIndex % 4];
        const byType = avail.filter((p) => p.type === desiredType);
        const puzzle = shuffleCopy(byType.length > 0 ? byType : avail)[0] || allPuzzles[0];
        if (puzzle) tdCopy.usedPuzzleIds.push(puzzle.id);

        const fragsByPlayerId = {};
        const teamStates = {};
        teams.forEach((team) => {
          const dist = TL().distributeFunkkontaktFragments(puzzle, team, roundIndex, ts.funkkontakt);
          Object.assign(fragsByPlayerId, dist);
          teamStates[team.id] = {
            errors: 0,
            lockedUntil: null,
            eliminated: false,
            solved: false,
            solvedAt: null,
            bluffed: false,
            mazePos: puzzle.type === 'blindes_labyrinth' && puzzle.start ? puzzle.start.slice() : [0, 0],
            mazeLog: [],
          };
          Object.keys(dist).forEach((pid) => {
            privatePackets.push({
              playerId: pid,
              packet: {
                type: 'TEAM_FK_FRAGMENT',
                roundIndex,
                stageIndex: 0,
                puzzle: sanitizePuzzleForPlayer(puzzle, dist[pid]),
                fragmentIndices: dist[pid],
              },
            });
          });
        });

        hostFkPrivateByRound[roundIndex] = { puzzle, fragsByPlayerId };
        const cfg = TD().FUNKKONTAKT_CONFIG || {};
        const bluffUnlockSec =
          puzzle.bluffUnlockSeconds ||
          (cfg.bluffUnlockByType && cfg.bluffUnlockByType[puzzle.type]) ||
          25;
        const isSeq = ts.funkkontakt && ts.funkkontakt.syncMode === 'sequential';
        const timer = App.LobbySync.createSyncTimer(isSeq ? 120 : 180, {
          autoStart: true,
          customDuration: true,
          now,
        });

        const round = {
          roundIndex,
          formatId: 'funkkontakt',
          isTeamMode: true,
          isInteractive: true,
          votingOpen: false,
          phase: 'fk_play',
          participantIds,
          eligibleVoterIds: [],
          submittedPlayerIds: [],
          submittedCount: 0,
          timer,
          fk: {
            isFinale: false,
            syncMode: isSeq ? 'sequential' : 'simultaneous',
            activeSeqTeamIndex: 0,
            activeSeqTeamId: isSeq && teams[0] ? teams[0].id : null,
            seqTimesByTeamId: {},
            puzzleMeta: {
              id: puzzle.id,
              type: puzzle.type,
              title: puzzle.title,
              prompt: puzzle.prompt,
              items: puzzle.type === 'logik_kette' ? puzzle.items : null,
              rows: puzzle.rows || null,
              cols: puzzle.cols || null,
            },
            teamStates,
            bluffUnlockAt: now + bluffUnlockSec * 1000,
            bluffUnlockSeconds: bluffUnlockSec,
            countdownEndsAt: null,
            countdownTriggeredByTeamId: null,
            countdownIsBluff: false,
            protectionEndsAt: null,
            solveOrderTeamIds: [],
            bluffedTeamId: null,
          },
          reveal: null,
        };
        return { round, nextTeamData: tdCopy, privatePackets };
      }

      // --- MODUS 3: CHIP-RANKING-OLYMPIADE ---
      if (extra && extra.finale) {
        const variant = TL().selectChipRankingFinaleVariant(
          teams,
          ts.chipRanking,
          tdCopy.finaleRoundOffset || 0
        );
        const fMeta = (TD().CHIP_RANKING_FINALES && TD().CHIP_RANKING_FINALES[variant]) || {};
        const attemptsAllowedByTeamId = {};
        const attemptsByTeamId = {};
        teams.forEach((t) => {
          attemptsAllowedByTeamId[t.id] = TL().getChipRankingFinaleAttempts(t.chips);
          attemptsByTeamId[t.id] = [];
        });

        let secretData = null;
        let publicQuestion = null;
        if (variant === 'geo_dart') {
          const targets = fMeta.targets || [{ name: 'Wien (Österreich)', lat: 48.2082, lon: 16.3738 }];
          const pick = shuffleCopy(targets)[0];
          const pt = geoLatLonToSvg(pick.lat, pick.lon);
          publicQuestion = {
            targetName: pick.name,
            targetLat: pick.lat,
            targetLon: pick.lon,
            targetX: pt.x,
            targetY: pt.y,
          };
        } else if (variant === 'scharfschuetzen_schaetzung') {
          const qs = fMeta.questions || [];
          const pick = shuffleCopy(qs)[0];
          publicQuestion = { prompt: pick.prompt, unit: pick.unit };
          secretData = { targetValue: pick.targetValue };
        } else if (variant === 'tresor_knacker') {
          const secretNum = 50 + Math.floor(Math.random() * 400);
          publicQuestion = { min: fMeta.min || 1, max: fMeta.max || 500 };
          secretData = { secretNumber: secretNum };
        }
        hostCrPrivateByRound[roundIndex] = { finaleVariant: variant, secretData };
        const timer = App.LobbySync.createSyncTimer(fMeta.timeoutSeconds || 45, {
          autoStart: true,
          customDuration: true,
          now,
        });
        const round = {
          roundIndex,
          formatId: 'chip_ranking',
          isTeamMode: true,
          isInteractive: true,
          votingOpen: false,
          phase: 'cr_finale',
          participantIds,
          eligibleVoterIds: [],
          submittedPlayerIds: [],
          submittedCount: 0,
          timer,
          cr: {
            isFinale: true,
            finaleVariant: variant,
            finaleLabel: fMeta.label || 'Finale',
            finaleDescription: fMeta.description || '',
            finaleMeta: publicQuestion,
            attemptsAllowedByTeamId,
            attemptsByTeamId,
            bestAttemptByTeamId: {},
            finishedTeamIds: [],
            vorOrtRanks: {},
          },
          reveal: null,
        };
        return { round, nextTeamData: tdCopy, privatePackets };
      }

      const pool = TD().CHIP_RANKING_CHALLENGES || [];
      let avail = pool.filter((c) => !tdCopy.usedChallengeIds.includes(c.id));
      if (avail.length === 0) {
        tdCopy.usedChallengeIds = [];
        avail = pool;
      }
      const challenge = shuffleCopy(avail)[0] || pool[0];
      if (challenge) tdCopy.usedChallengeIds.push(challenge.id);

      const bidderByTeamId = {};
      const bidderIds = [];
      teams.forEach((t) => {
        const pids = t.playerIds || [];
        const bid = pids.length > 0 ? pids[roundIndex % pids.length] : null;
        bidderByTeamId[t.id] = bid;
        if (bid) bidderIds.push(bid);
      });

      hostCrPrivateByRound[roundIndex] = { challenge, betsByTeamId: {}, playerResults: {} };
      const betSec = (ts.chipRanking && ts.chipRanking.betTimerSeconds) || 15;
      const timer = App.LobbySync.createSyncTimer(betSec, { autoStart: true, customDuration: true, now });

      const round = {
        roundIndex,
        formatId: 'chip_ranking',
        isTeamMode: true,
        isInteractive: true,
        votingOpen: true,
        activeVoteKey: 'cr_bet',
        phase: 'cr_betting',
        participantIds,
        eligibleVoterIds: bidderIds,
        submittedPlayerIds: [],
        submittedCount: 0,
        timer,
        cr: {
          isFinale: false,
          challenge: sanitizeCrChallengeForBet(challenge),
          bidderByTeamId,
          betSubmittedTeamIds: [],
          revealedBetsByTeamId: null,
          playerSubmittedIds: [],
          showdown: null,
          tableRevealEndsAt: null,
        },
        reveal: null,
      };
      return { round, nextTeamData: tdCopy, privatePackets };
    }

    function sanitizePuzzleForPlayer(puzzle, fragIndices) {
      if (!puzzle) return null;
      const base = {
        id: puzzle.id,
        type: puzzle.type,
        title: puzzle.title,
        prompt: puzzle.prompt,
      };
      if (puzzle.type === 'zerrissener_auftrag') {
        const frags = fragIndices.map((idx) =>
          idx === 'two_0'
            ? puzzle.twoPlayerFragments[0]
            : idx === 'two_1'
              ? puzzle.twoPlayerFragments[1]
              : puzzle.fragments[idx]
        );
        return { ...base, myFragments: frags };
      }
      if (puzzle.type === 'matrix_bombe') {
        return {
          ...base,
          grid: fragIndices.includes(0) ? puzzle.grid : null,
          startRow: fragIndices.includes(0) || fragIndices.includes(1) ? puzzle.startRow : null,
          startCol: fragIndices.includes(0) || fragIndices.includes(1) ? puzzle.startCol : null,
          moves: fragIndices.includes(1) ? puzzle.moves : null,
          twistRule: fragIndices.includes(2) ? puzzle.twistRule : null,
        };
      }
      if (puzzle.type === 'logik_kette') {
        return {
          ...base,
          items: puzzle.items,
          myClues: fragIndices.map((idx) => puzzle.fragments[idx]).filter(Boolean),
        };
      }
      if (puzzle.type === 'blindes_labyrinth') {
        return {
          ...base,
          variant: puzzle.variant,
          rows: puzzle.rows,
          cols: puzzle.cols,
          start: puzzle.start,
          goal: fragIndices.includes(0) ? puzzle.goal : null,
          walls: fragIndices.includes(0) ? puzzle.walls : null,
          hasControls: fragIndices.includes(1),
          traps: fragIndices.includes(2) ? puzzle.traps : null,
          oneWay: fragIndices.includes(2) ? puzzle.oneWay : null,
          teleporters: fragIndices.includes(2) ? puzzle.teleporters : null,
        };
      }
      return base;
    }

    function sanitizeCrChallengeForBet(ch) {
      if (!ch) return null;
      const out = {
        id: ch.id,
        gameType: ch.gameType,
        title: ch.title,
        prompt: ch.prompt,
        timeoutSeconds: ch.timeoutSeconds || 20,
      };
      if (ch.gameType === 'blind_timer') {
        out.targetMs = ch.targetMs;
        out.hideAfterMs = ch.hideAfterMs;
        out.maxMs = ch.maxMs;
      } else if (ch.gameType === 'reaktions_stopper') {
        out.speedHz = ch.speedHz;
        out.targetPct = ch.targetPct;
      } else if (ch.gameType === 'sortier_sprint') {
        out.items = shuffleCopy(ch.items);
      } else if (ch.gameType === 'blitz_quiz') {
        out.statements = (ch.statements || []).map((s) => ({ text: s.text }));
      } else if (ch.gameType === 'gedaechtnis_muster') {
        out.gridSize = ch.gridSize;
        out.showMs = ch.showMs;
        out.pattern = ch.pattern;
      } else if (ch.gameType === 'schnell_tippen') {
        out.mode = ch.mode;
        out.durationMs = ch.durationMs;
        out.targetTaps = ch.targetTaps;
      } else if (ch.gameType === 'geo_pin') {
        out.mapId = ch.mapId;
        out.targetName = ch.targetName;
      }
      return out;
    }

    function advanceTeamRound() {
      if (!ctx.isHost()) return;
      const session = ctx.getSession();
      const state = ctx.getLobbyState();
      if (!session || !state || !state.game) return;
      const game = state.game;
      const round = game.round;
      const ts = getTeamSettings(state);
      const teams = game.teams || [];
      const gameId = game.teamGameId || ts.selectedGame;
      const now = Date.now();

      if (game.winnerTeamId || (round && round.reveal && round.reveal.isMatchOver)) {
        session.updateState((prev) => ({
          ...prev,
          status: 'finished',
        }));
        return;
      }

      let nextExtra = null;
      const roundsPlayed = (game.teamData && game.teamData.roundsPlayed) || (game.roundIndex + 1);

      if (gameId === 'bieten_liefern') {
        const status = TL().checkBietenLiefernEndOrFinale(teams, ts, roundsPlayed);
        if (status.action === 'finished') {
          session.updateState((prev) => ({
            ...prev,
            status: 'finished',
            game: { ...prev.game, winnerTeamId: status.winnerTeamId },
          }));
          return;
        }
        if (status.action === 'tiebreaker') {
          nextExtra = { tiebreaker: status };
        } else if (status.action === 'finale') {
          nextExtra = { finale: { top2TeamIds: status.top2TeamIds } };
        }
      } else if (gameId === 'funkkontakt') {
        const targetRounds = (ts.funkkontakt && ts.funkkontakt.roundCount) || 6;
        if (roundsPlayed >= targetRounds && !(game.teamData && game.teamData.finaleStarted)) {
          const sorted = teams.slice().sort((a, b) => b.score - a.score);
          nextExtra = { finale: { top2TeamIds: [sorted[0].id, sorted[1].id] } };
        }
      } else if (gameId === 'chip_ranking') {
        const targetRounds = (ts.chipRanking && ts.chipRanking.roundCount) || 6;
        if (roundsPlayed >= targetRounds && !(game.teamData && game.teamData.finaleStarted)) {
          nextExtra = { finale: true };
        }
      }

      const nextIndex = game.roundIndex + 1;
      session.clearSecretSubmissions(nextIndex);
      const { round: nextRound, nextTeamData, privatePackets } = buildNextTeamRound(
        nextIndex,
        teams,
        ts,
        {
          ...(game.teamData || {}),
          finaleStarted: Boolean((game.teamData && game.teamData.finaleStarted) || (nextExtra && nextExtra.finale)),
        },
        now,
        nextExtra
      );

      session.updateState((prev) => ({
        ...prev,
        game: {
          ...prev.game,
          roundIndex: nextIndex,
          round: nextRound,
          timer: nextRound.timer,
          teamData: nextTeamData,
          lastTeamDeltas: {},
        },
      }));

      privatePackets.forEach(({ playerId, packet }) => {
        session.sendPrivateToPlayer(playerId, packet);
      });
    }

    /* =======================================================================
     * HOST EVENT & SUBMISSION HANDLERS
     * ======================================================================= */

    function handlePrivateMessage(packet) {
      if (!packet || !packet.type) return;
      if (packet.type === 'TEAM_BL_BRIEFING') {
        localBlBriefing = { roundIndex: packet.roundIndex, challenge: packet.challenge };
        ctx.requestRender();
      } else if (packet.type === 'TEAM_FK_FRAGMENT') {
        localFkFragment = {
          roundIndex: packet.roundIndex,
          stageIndex: packet.stageIndex || 0,
          puzzle: packet.puzzle,
          fragmentIndices: packet.fragmentIndices,
        };
        if (packet.puzzle && packet.puzzle.type === 'logik_kette' && Array.isArray(packet.puzzle.items)) {
          localFkLogikOrder = packet.puzzle.items.map((it) => it.id);
        }
        ctx.requestRender();
      } else if (packet.type === 'TEAM_FK_DIRECTOR') {
        localFkDirectorData = {
          roundIndex: packet.roundIndex,
          stagePuzzles: packet.stagePuzzles || [],
        };
        ctx.requestRender();
      }
    }

    function handleHostRoundAction(info) {
      if (!ctx.isHost() || !info) return;
      const session = ctx.getSession();
      const state = ctx.getLobbyState();
      if (!session || !state || state.status !== 'playing' || !state.game || !state.game.round) return;
      const round = state.game.round;
      if (round.roundIndex !== info.roundIndex) return;
      const playerTeam = getPlayerTeam(state, info.playerId);

      // --- MODE 1 ACTIONS: BIETEN & LIEFERN ---
      if (round.formatId === 'bieten_liefern' && round.bl) {
        if (info.action === 'bl_request_briefing') {
          const priv = hostBlPrivateByRound[round.roundIndex];
          const roles = round.bl.roles && round.bl.roles.byTeamId;
          const isBidder = roles && Object.values(roles).some((r) => r.bidderId === info.playerId);
          if (priv && priv.challenge && isBidder) {
            session.sendPrivateToPlayer(info.playerId, {
              type: 'TEAM_BL_BRIEFING',
              roundIndex: round.roundIndex,
              challenge: priv.challenge,
            });
          }
          return;
        }

        if (round.phase === 'bl_bidding') {
          if (info.action === 'bl_direct_bid' && info.playerId === state.hostId) {
            const p = info.payload || {};
            const targetTeamId = p.teamId;
            const amount = Math.round(Number(p.amount));
            if (targetTeamId && Number.isFinite(amount)) {
              transitionBlToReadBuffer(round, targetTeamId, amount);
            }
            return;
          }
          if (info.action === 'bl_bid' || info.action === 'bl_pass') {
            if (!playerTeam) return;
            const role = round.bl.roles && round.bl.roles.byTeamId[playerTeam.id];
            if (role && role.bidderId && role.bidderId !== info.playerId && info.playerId !== state.hostId) {
              return;
            }
            const res = TL().applyBietenLiefernBid(
              round.bl.bidding,
              playerTeam.id,
              info.action === 'bl_pass' ? 'pass' : 'bid',
              info.payload && info.payload.amount
            );
            if (!res.ok) return;
            if (res.bidding.done) {
              transitionBlToReadBuffer(
                round,
                res.bidding.highestBidderTeamId,
                res.bidding.highestBid,
                res.bidding
              );
            } else {
              const nextTimer = App.LobbySync.createSyncTimer(10, {
                autoStart: true,
                customDuration: true,
                now: Date.now(),
              });
              session.updateState((prev) => ({
                ...prev,
                game: {
                  ...prev.game,
                  timer: nextTimer,
                  round: {
                    ...prev.game.round,
                    timer: nextTimer,
                    bl: { ...prev.game.round.bl, bidding: res.bidding },
                  },
                },
              }));
            }
          }
          return;
        }

        if (round.phase === 'bl_read_buffer' && info.action === 'bl_skip_buffer') {
          transitionBlToChallenge(round);
          return;
        }

        if (round.phase === 'bl_challenge' || round.phase === 'bl_post_check') {
          const activeGuessers =
            (round.bl.roles &&
              round.bl.roles.byTeamId[round.bl.winningTeamId] &&
              round.bl.roles.byTeamId[round.bl.winningTeamId].activePlayerIds) ||
            [];
          const isGuesser = activeGuessers.includes(info.playerId);

          if (info.action === 'bl_check_item' && !isGuesser) {
            const itemId = info.payload && info.payload.itemId;
            if (!itemId) return;
            const checked = round.bl.checkedItemIds || {};
            if (checked[itemId]) return; // Kollisionsschutz: nur abhaken, nie abwählen!
            const nextChecked = { ...checked, [itemId]: Date.now() };
            const totalCount = Object.keys(nextChecked).length + (Number(round.bl.manualBonusCount) || 0);
            const nextUndo = (round.bl.undoHistory || []).concat([{ kind: 'item', itemId }]);
            if (round.phase === 'bl_challenge' && totalCount >= round.bl.targetBid) {
              commitBlRoundResult(round, true, { checkedItemIds: nextChecked, undoHistory: nextUndo });
              return;
            }
            session.updateState((prev) => ({
              ...prev,
              game: {
                ...prev.game,
                round: {
                  ...prev.game.round,
                  bl: {
                    ...prev.game.round.bl,
                    checkedItemIds: nextChecked,
                    undoHistory: nextUndo,
                  },
                },
              },
            }));
            return;
          }

          if (info.action === 'bl_uncheck_item' && !isGuesser) {
            const itemId = info.payload && info.payload.itemId;
            const nextChecked = { ...(round.bl.checkedItemIds || {}) };
            if (itemId && nextChecked[itemId]) {
              delete nextChecked[itemId];
              session.updateState((prev) => ({
                ...prev,
                game: {
                  ...prev.game,
                  round: {
                    ...prev.game.round,
                    bl: { ...prev.game.round.bl, checkedItemIds: nextChecked },
                  },
                },
              }));
            }
            return;
          }

          if (info.action === 'bl_counter_inc' && !isGuesser) {
            const nextBonus = (Number(round.bl.manualBonusCount) || 0) + 1;
            const totalCount = Object.keys(round.bl.checkedItemIds || {}).length + nextBonus;
            if (round.phase === 'bl_challenge' && totalCount >= round.bl.targetBid) {
              commitBlRoundResult(round, true, { manualBonusCount: nextBonus });
              return;
            }
            session.updateState((prev) => ({
              ...prev,
              game: {
                ...prev.game,
                round: {
                  ...prev.game.round,
                  bl: { ...prev.game.round.bl, manualBonusCount: nextBonus },
                },
              },
            }));
            return;
          }

          if (info.action === 'bl_counter_dec' && !isGuesser) {
            const nextBonus = Math.max(0, (Number(round.bl.manualBonusCount) || 0) - 1);
            session.updateState((prev) => ({
              ...prev,
              game: {
                ...prev.game,
                round: {
                  ...prev.game.round,
                  bl: { ...prev.game.round.bl, manualBonusCount: nextBonus },
                },
              },
            }));
            return;
          }

          if (info.action === 'bl_pause_toggle' && !isGuesser && round.phase === 'bl_challenge') {
            const now = Date.now();
            if (!round.bl.isPaused) {
              const remMs = App.LobbySync.computeTimerRemainingMs(round.timer, now);
              const pausedTimer = { ...round.timer, running: false, remaining: Math.ceil(remMs / 1000), endsAt: null, startedAt: null };
              session.updateState((prev) => ({
                ...prev,
                game: {
                  ...prev.game,
                  timer: pausedTimer,
                  round: {
                    ...prev.game.round,
                    timer: pausedTimer,
                    bl: { ...prev.game.round.bl, isPaused: true, pausedRemainingMs: remMs },
                  },
                },
              }));
            } else {
              const verdict = info.payload && info.payload.verdict;
              const remSec = Math.max(1, Math.ceil((round.bl.pausedRemainingMs || 5000) / 1000));
              const resumedTimer = App.LobbySync.createSyncTimer(remSec, { autoStart: true, customDuration: true, now });
              let nextBonus = Number(round.bl.manualBonusCount) || 0;
              if (verdict === 'valid_bonus') nextBonus += 1;
              const totalCount = Object.keys(round.bl.checkedItemIds || {}).length + nextBonus;
              if (totalCount >= round.bl.targetBid) {
                commitBlRoundResult(round, true, { manualBonusCount: nextBonus });
                return;
              }
              session.updateState((prev) => ({
                ...prev,
                game: {
                  ...prev.game,
                  timer: resumedTimer,
                  round: {
                    ...prev.game.round,
                    timer: resumedTimer,
                    bl: {
                      ...prev.game.round.bl,
                      isPaused: false,
                      pausedRemainingMs: null,
                      manualBonusCount: nextBonus,
                    },
                  },
                },
              }));
            }
            return;
          }

          if (info.action === 'bl_submit_estimate' && round.phase === 'bl_challenge') {
            if (!isGuesser && info.playerId !== state.hostId) return;
            const priv = hostBlPrivateByRound[round.roundIndex];
            const ch = priv && priv.challenge;
            if (!ch) return;
            const res = TL().evaluateEstimationChallenge(ch.targetValue, round.bl.targetBid, info.payload && info.payload.guess);
            if (!res.valid) return;
            commitBlRoundResult(round, res.passed, {
              estimationGuess: res.guess,
              estimationResult: res,
            });
            return;
          }

          if (info.action === 'bl_confirm_post_check' && round.phase === 'bl_post_check' && !isGuesser) {
            const totalCount = Object.keys(round.bl.checkedItemIds || {}).length + (Number(round.bl.manualBonusCount) || 0);
            commitBlRoundResult(round, totalCount >= round.bl.targetBid);
            return;
          }
        }

        if (round.phase === 'bl_tiebreaker' && info.action === 'bl_submit_tiebreaker') {
          if (!playerTeam || !round.bl.tiebreaker.tiedTeamIds.includes(playerTeam.id)) return;
          const val = Number(String((info.payload && info.payload.guess) || '').replace(',', '.'));
          if (!Number.isFinite(val)) return;
          const nextGuesses = {
            ...round.bl.tiebreaker.guessesByTeamId,
            [playerTeam.id]: { guess: val, submittedAt: Date.now() },
          };
          const allIn = round.bl.tiebreaker.tiedTeamIds.every((tid) => Boolean(nextGuesses[tid]));
          if (allIn) {
            finishBlTiebreaker(round, nextGuesses);
          } else {
            session.updateState((prev) => ({
              ...prev,
              game: {
                ...prev.game,
                round: {
                  ...prev.game.round,
                  bl: {
                    ...prev.game.round.bl,
                    tiebreaker: { ...prev.game.round.tiebreaker, guessesByTeamId: nextGuesses },
                  },
                },
              },
            }));
          }
          return;
        }

        if (round.phase === 'bl_finale_pingpong' && round.bl.finale) {
          const fin = round.bl.finale;
          const isRef =
            (fin.refereeTeamId && playerTeam && playerTeam.id === fin.refereeTeamId) ||
            (!fin.refereeTeamId && info.playerId !== state.hostId ? (!playerTeam || playerTeam.id !== fin.turnTeamId) : info.playerId === state.hostId);

          if (info.action === 'bl_finale_pause' && isRef) {
            const now = Date.now();
            if (!fin.isPaused) {
              const remMs = App.LobbySync.computeTimerRemainingMs(round.timer, now);
              const pausedTimer = { ...round.timer, running: false, remaining: Math.ceil(remMs / 1000), endsAt: null, startedAt: null };
              session.updateState((prev) => ({
                ...prev,
                game: {
                  ...prev.game,
                  timer: pausedTimer,
                  round: { ...prev.game.round, timer: pausedTimer, bl: { ...prev.game.round.bl, finale: { ...fin, isPaused: true, pausedRemainingMs: remMs } } },
                },
              }));
            } else {
              const remSec = Math.max(1, Math.ceil((fin.pausedRemainingMs || 5000) / 1000));
              const resumedTimer = App.LobbySync.createSyncTimer(remSec, { autoStart: true, customDuration: true, now });
              session.updateState((prev) => ({
                ...prev,
                game: {
                  ...prev.game,
                  timer: resumedTimer,
                  round: { ...prev.game.round, timer: resumedTimer, bl: { ...prev.game.round.bl, finale: { ...fin, isPaused: false, pausedRemainingMs: null } } },
                },
              }));
            }
            return;
          }

          if (info.action === 'bl_finale_valid' && isRef) {
            const itemId = info.payload && info.payload.itemId;
            const customLabel = info.payload && info.payload.customLabel;
            if (itemId && fin.usedItemIds.includes(itemId)) return; // bereits genannt
            const nextUsed = itemId ? fin.usedItemIds.concat([itemId]) : fin.usedItemIds;
            const nextCustom = customLabel ? fin.customAnswers.concat([customLabel]) : fin.customAnswers;
            const now = Date.now();
            const nextTimer = App.LobbySync.createSyncTimer(fin.turnSeconds || 9, { autoStart: true, customDuration: true, now });

            if (fin.nachziehMode) {
              const nextRem = fin.nachziehRemaining - 1;
              if (nextRem <= 0) {
                finishBlFinale(round, fin.top2TeamIds[1], 'nachzieh_geschafft', { usedItemIds: nextUsed, customAnswers: nextCustom });
                return;
              }
              session.updateState((prev) => ({
                ...prev,
                game: {
                  ...prev.game,
                  timer: nextTimer,
                  round: {
                    ...prev.game.round,
                    timer: nextTimer,
                    bl: {
                      ...prev.game.round.bl,
                      finale: {
                        ...fin,
                        usedItemIds: nextUsed,
                        customAnswers: nextCustom,
                        nachziehRemaining: nextRem,
                        turnNumber: fin.turnNumber + 1,
                        isPaused: false,
                      },
                    },
                  },
                },
              }));
              return;
            }

            const otherTeamId = fin.top2TeamIds[0] === fin.turnTeamId ? fin.top2TeamIds[1] : fin.top2TeamIds[0];
            session.updateState((prev) => ({
              ...prev,
              game: {
                ...prev.game,
                timer: nextTimer,
                round: {
                  ...prev.game.round,
                  timer: nextTimer,
                  bl: {
                    ...prev.game.round.bl,
                    finale: {
                      ...fin,
                      usedItemIds: nextUsed,
                      customAnswers: nextCustom,
                      turnTeamId: otherTeamId,
                      turnNumber: fin.turnNumber + 1,
                      isPaused: false,
                    },
                  },
                },
              },
            }));
            return;
          }

          if (info.action === 'bl_finale_fail' && isRef) {
            handleBlFinaleTurnFail(round, 'referee_fail');
            return;
          }
        }
        return;
      }

      // --- MODE 2 ACTIONS: FUNKKONTAKT ---
      if (round.formatId === 'funkkontakt' && round.fk) {
        if (info.action === 'fk_request_fragment') {
          const priv = hostFkPrivateByRound[round.roundIndex];
          if (!priv) return;
          if (round.fk.isFinale && playerTeam) {
            const tState = round.fk.teamStates[playerTeam.id];
            const stIdx = tState ? Math.min(2, tState.stageIndex) : 0;
            const puzzle = priv.stagePuzzles[stIdx];
            const map = priv.fragsByTeamAndStage[playerTeam.id]?.[stIdx] || {};
            if (puzzle && map[info.playerId]) {
              session.sendPrivateToPlayer(info.playerId, {
                type: 'TEAM_FK_FRAGMENT',
                roundIndex: round.roundIndex,
                stageIndex: stIdx,
                puzzle: sanitizePuzzleForPlayer(puzzle, map[info.playerId]),
                fragmentIndices: map[info.playerId],
              });
            }
          } else if (priv.puzzle && priv.fragsByPlayerId[info.playerId]) {
            session.sendPrivateToPlayer(info.playerId, {
              type: 'TEAM_FK_FRAGMENT',
              roundIndex: round.roundIndex,
              stageIndex: 0,
              puzzle: sanitizePuzzleForPlayer(priv.puzzle, priv.fragsByPlayerId[info.playerId]),
              fragmentIndices: priv.fragsByPlayerId[info.playerId],
            });
          }
          return;
        }

        if (info.action === 'fk_request_director' && round.fk.isFinale) {
          const priv = hostFkPrivateByRound[round.roundIndex];
          if (priv && priv.stagePuzzles) {
            session.sendPrivateToPlayer(info.playerId, {
              type: 'TEAM_FK_DIRECTOR',
              roundIndex: round.roundIndex,
              stagePuzzles: priv.stagePuzzles.map((p) => ({
                id: p.id,
                type: p.type,
                title: p.title,
                prompt: p.prompt,
                answer: p.displayAnswer || (p.solutionOrder ? p.solutionOrder.join(' → ') : 'Ziel erreichen'),
              })),
            });
          }
          return;
        }

        if (!playerTeam) return;
        const tid = playerTeam.id;
        const now = Date.now();

        if (round.phase === 'fk_finale_3stage') {
          const tState = round.fk.teamStates[tid];
          if (!tState || tState.finishedAt || (tState.lockedUntil && now < tState.lockedUntil)) return;
          const priv = hostFkPrivateByRound[round.roundIndex];
          const puzzle = priv && priv.stagePuzzles[tState.stageIndex];
          if (!puzzle) return;

          if (info.action === 'fk_maze_move' && puzzle.type === 'blindes_labyrinth') {
            const step = TL().stepBlindesLabyrinth(puzzle, tState.mazePos, info.payload && info.payload.dir);
            const msg = step.blocked
              ? step.reason === 'one_way_exit' || step.reason === 'one_way_entry'
                ? 'Einbahnstraße blockiert!'
                : 'Wand! Nicht passierbar.'
              : step.hitTrap
                ? 'Falle! Zurück zum Start!'
                : step.teleported
                  ? 'Teleporter aktiviert!'
                  : step.reachedGoal
                    ? 'ZIEL ERREICHT!'
                    : 'Schritt ok.';
            const nextLog = (tState.mazeLog || []).concat([msg]).slice(-4);
            if (step.reachedGoal) {
              advanceFkFinaleTeamStage(round, tid, { ...tState, mazePos: step.pos, mazeLog: nextLog });
            } else {
              session.updateState((prev) => ({
                ...prev,
                game: {
                  ...prev.game,
                  round: {
                    ...prev.game.round,
                    fk: {
                      ...prev.game.round.fk,
                      teamStates: {
                        ...prev.game.round.fk.teamStates,
                        [tid]: { ...tState, mazePos: step.pos, mazeLog: nextLog },
                      },
                    },
                  },
                },
              }));
            }
            return;
          }

          if (info.action === 'fk_submit_answer') {
            const ok = TL().verifyFunkkontaktAnswer(puzzle, info.payload);
            if (ok) {
              advanceFkFinaleTeamStage(round, tid, tState);
            } else {
              session.updateState((prev) => ({
                ...prev,
                game: {
                  ...prev.game,
                  round: {
                    ...prev.game.round,
                    fk: {
                      ...prev.game.round.fk,
                      teamStates: {
                        ...prev.game.round.fk.teamStates,
                        [tid]: {
                          ...tState,
                          errorsInStage: (tState.errorsInStage || 0) + 1,
                          lockedUntil: now + 10000,
                        },
                      },
                    },
                  },
                },
              }));
            }
          }
          return;
        }

        if (round.phase !== 'fk_play') return;
        const fk = round.fk;
        if (fk.syncMode === 'sequential' && fk.activeSeqTeamId !== tid) return;
        const tState = fk.teamStates[tid];
        if (!tState || tState.eliminated || tState.solved || tState.bluffed) return;
        if (tState.lockedUntil && now < tState.lockedUntil) return;
        const priv = hostFkPrivateByRound[round.roundIndex];
        const puzzle = priv && priv.puzzle;
        if (!puzzle) return;

        if (info.action === 'fk_trigger_bluff') {
          if (fk.syncMode === 'sequential') return;
          if (now < fk.bluffUnlockAt || fk.countdownEndsAt || fk.bluffedTeamId) return;
          const teamObj = state.game.teams.find((t) => t.id === tid);
          if (!teamObj || (teamObj.bluffsLeft || 0) <= 0) return;

          const nextTeams = state.game.teams.map((t) =>
            t.id === tid ? { ...t, bluffsLeft: Math.max(0, (t.bluffsLeft || 0) - 1) } : t
          );
          const nextStates = { ...fk.teamStates, [tid]: { ...tState, bluffed: true } };
          const countdownEndsAt = now + 30000;
          const nextTimer = App.LobbySync.createSyncTimer(30, { autoStart: true, customDuration: true, now });

          session.updateState((prev) => ({
            ...prev,
            game: {
              ...prev.game,
              teams: nextTeams,
              timer: nextTimer,
              round: {
                ...prev.game.round,
                timer: nextTimer,
                fk: {
                  ...fk,
                  teamStates: nextStates,
                  bluffedTeamId: tid,
                  countdownEndsAt,
                  countdownTriggeredByTeamId: tid,
                  countdownIsBluff: true,
                },
              },
            },
          }));
          return;
        }

        if (info.action === 'fk_maze_move' && puzzle.type === 'blindes_labyrinth') {
          const step = TL().stepBlindesLabyrinth(puzzle, tState.mazePos, info.payload && info.payload.dir);
          const msg = step.blocked
            ? step.reason === 'one_way_exit' || step.reason === 'one_way_entry'
              ? 'Einbahnstraße blockiert!'
              : 'Wand! Nicht passierbar.'
            : step.hitTrap
              ? 'Falle! Zurück zum Start!'
              : step.teleported
                ? 'Teleporter aktiviert!'
                : step.reachedGoal
                  ? 'ZIEL ERREICHT!'
                  : 'Schritt ok.';
          const nextLog = (tState.mazeLog || []).concat([msg]).slice(-4);
          if (step.reachedGoal) {
            handleFkTeamSolved(round, tid, { ...tState, mazePos: step.pos, mazeLog: nextLog });
          } else {
            session.updateState((prev) => ({
              ...prev,
              game: {
                ...prev.game,
                round: {
                  ...prev.game.round,
                  fk: {
                    ...fk,
                    teamStates: {
                      ...fk.teamStates,
                      [tid]: { ...tState, mazePos: step.pos, mazeLog: nextLog },
                    },
                  },
                },
              },
            }));
          }
          return;
        }

        if (info.action === 'fk_submit_answer') {
          const ok = TL().verifyFunkkontaktAnswer(puzzle, info.payload);
          if (ok) {
            handleFkTeamSolved(round, tid, tState);
            return;
          }
          // Stille Prüfung & Anti-Spam-Sperre (löst KEINEN Countdown für Gegner aus!)
          const nextErrors = (tState.errors || 0) + 1;
          const cfg = TD().FUNKKONTAKT_CONFIG || {};
          const elim = nextErrors >= (cfg.maxErrorsPerRound || 2);
          const nextTState = {
            ...tState,
            errors: nextErrors,
            lockedUntil: elim ? null : now + (cfg.lockoutFirstErrorSeconds || 20) * 1000,
            eliminated: elim,
          };
          const nextStates = { ...fk.teamStates, [tid]: nextTState };

          if (fk.syncMode === 'sequential' && elim) {
            advanceFkSequentialTurn(round, tid, null, nextStates);
            return;
          }

          const allDone = state.game.teams.every((t) => {
            const tsObj = nextStates[t.id];
            return !tsObj || tsObj.eliminated || tsObj.solved || tsObj.bluffed;
          });
          if (allDone) {
            commitFkRoundResult(round, { teamStates: nextStates });
            return;
          }

          let nextProtection = fk.protectionEndsAt;
          let nextTimer = round.timer;
          if (elim && !fk.countdownEndsAt && !fk.protectionEndsAt) {
            const protSec = cfg.protectionTimerAfterElimSeconds || 120;
            nextProtection = now + protSec * 1000;
            nextTimer = App.LobbySync.createSyncTimer(protSec, { autoStart: true, customDuration: true, now });
          }

          session.updateState((prev) => ({
            ...prev,
            game: {
              ...prev.game,
              timer: nextTimer,
              round: {
                ...prev.game.round,
                timer: nextTimer,
                fk: {
                  ...fk,
                  teamStates: nextStates,
                  protectionEndsAt: nextProtection,
                },
              },
            },
          }));
        }
        return;
      }

      // --- MODE 3 ACTIONS: CHIP-RANKING-OLYMPIADE ---
      if (round.formatId === 'chip_ranking' && round.cr) {
        if (round.phase === 'cr_betting' && info.action === 'cr_submit_bet' && playerTeam) {
          const bidderId = round.cr.bidderByTeamId[playerTeam.id];
          if (bidderId && bidderId !== info.playerId && info.playerId !== state.hostId) return;
          const valid = TL().validateChipRankingBet(info.payload, playerTeam.chips);
          if (!valid) return;
          const priv = hostCrPrivateByRound[round.roundIndex];
          if (!priv) return;
          priv.betsByTeamId[playerTeam.id] = valid;
          const nextBetTeams = Array.from(new Set((round.cr.betSubmittedTeamIds || []).concat([playerTeam.id])));
          const nextSubPlayers = Array.from(new Set((round.submittedPlayerIds || []).concat([info.playerId])));
          if (nextBetTeams.length >= state.game.teams.length) {
            transitionCrToTableReveal(round, nextBetTeams, nextSubPlayers);
          } else {
            session.updateState((prev) => ({
              ...prev,
              game: {
                ...prev.game,
                round: {
                  ...prev.game.round,
                  submittedPlayerIds: nextSubPlayers,
                  submittedCount: nextSubPlayers.length,
                  cr: { ...prev.game.round.cr, betSubmittedTeamIds: nextBetTeams },
                },
              },
            }));
          }
          return;
        }

        if (round.phase === 'cr_challenge' && info.action === 'cr_submit_perf') {
          const priv = hostCrPrivateByRound[round.roundIndex];
          if (!priv) return;
          const p = info.payload || {};
          if (typeof p.primaryScore !== 'number' || !Number.isFinite(p.primaryScore)) return;
          priv.playerResults[info.playerId] = {
            primaryScore: p.primaryScore,
            tiebreakerMs: typeof p.tiebreakerMs === 'number' ? p.tiebreakerMs : 999999,
            displayMetric: p.displayMetric || '',
            x: typeof p.x === 'number' ? p.x : null,
            y: typeof p.y === 'number' ? p.y : null,
            km: typeof p.km === 'number' ? p.km : null,
            stoppedPct: typeof p.stoppedPct === 'number' ? p.stoppedPct : null,
            stoppedMs: typeof p.stoppedMs === 'number' ? p.stoppedMs : null,
          };
          const nextSub = Array.from(new Set((round.cr.playerSubmittedIds || []).concat([info.playerId])));
          if (nextSub.length >= round.participantIds.length) {
            commitCrShowdown(round, nextSub);
          } else {
            session.updateState((prev) => ({
              ...prev,
              game: {
                ...prev.game,
                round: {
                  ...prev.game.round,
                  submittedPlayerIds: nextSub,
                  submittedCount: nextSub.length,
                  cr: { ...prev.game.round.cr, playerSubmittedIds: nextSub },
                },
              },
            }));
          }
          return;
        }

        if (round.phase === 'cr_finale' && info.action === 'cr_finale_attempt' && playerTeam) {
          const cr = round.cr;
          const tid = playerTeam.id;
          const allowed = (cr.attemptsAllowedByTeamId && cr.attemptsAllowedByTeamId[tid]) || 1;
          const curList = (cr.attemptsByTeamId && cr.attemptsByTeamId[tid]) || [];
          if (curList.length >= allowed) return;

          const priv = hostCrPrivateByRound[round.roundIndex];
          const attempt = evaluateLocalOrHostFinaleAttempt(cr, priv, info.payload);
          if (!attempt) return;

          const nextList = curList.concat([attempt]);
          const prevBest = cr.bestAttemptByTeamId && cr.bestAttemptByTeamId[tid];
          const isBetter =
            !prevBest ||
            attempt.primaryScore > prevBest.primaryScore ||
            (attempt.primaryScore === prevBest.primaryScore && attempt.tiebreakerMs < prevBest.tiebreakerMs);
          const nextBest = { ...(cr.bestAttemptByTeamId || {}), [tid]: isBetter ? attempt : prevBest };
          const nextFinished =
            nextList.length >= allowed || attempt.cracked
              ? Array.from(new Set((cr.finishedTeamIds || []).concat([tid])))
              : cr.finishedTeamIds || [];

          if (nextFinished.length >= state.game.teams.length) {
            commitCrFinaleReveal(round, {
              attemptsByTeamId: { ...cr.attemptsByTeamId, [tid]: nextList },
              bestAttemptByTeamId: nextBest,
              finishedTeamIds: nextFinished,
            });
          } else {
            session.updateState((prev) => ({
              ...prev,
              game: {
                ...prev.game,
                round: {
                  ...prev.game.round,
                  cr: {
                    ...prev.game.round.cr,
                    attemptsByTeamId: { ...prev.game.round.cr.attemptsByTeamId, [tid]: nextList },
                    bestAttemptByTeamId: nextBest,
                    finishedTeamIds: nextFinished,
                  },
                },
              },
            }));
          }
          return;
        }

        if (round.phase === 'cr_finale' && info.action === 'cr_finale_vor_ort_rank' && info.playerId === state.hostId) {
          const ranks = (info.payload && info.payload.ranks) || {};
          const bestAttemptByTeamId = {};
          state.game.teams.forEach((t) => {
            const r = Number(ranks[t.id]) || 3;
            bestAttemptByTeamId[t.id] = { primaryScore: 10 - r, tiebreakerMs: r * 100, displayMetric: `Platz ${r} (Vor Ort)` };
          });
          commitCrFinaleReveal(round, { bestAttemptByTeamId, finishedTeamIds: state.game.teams.map((t) => t.id) });
        }
      }
    }

    function evaluateLocalOrHostFinaleAttempt(cr, priv, rawPayload) {
      const v = cr.finaleVariant;
      if (v === 'praezisions_stopper') {
        const pct = clamp(Number(rawPayload && rawPayload.posPct) || 0, 0, 100);
        const diff = Math.abs(pct - 50);
        return {
          posPct: pct,
          primaryScore: Math.round((100 - diff) * 100) / 100,
          tiebreakerMs: Math.round(Number(rawPayload && rawPayload.ms) || 500),
          bestValueLabel: `${pct.toFixed(1)} %`,
          distanceLabel: `${diff.toFixed(1)} % Abweichung`,
          displayMetric: `${pct.toFixed(1)} % (Abw. ${diff.toFixed(1)} %)`,
        };
      }
      if (v === 'geo_dart') {
        const x = clamp(Number(rawPayload && rawPayload.x) || 180, 0, GEO_VIEWBOX_W);
        const y = clamp(Number(rawPayload && rawPayload.y) || 75, 0, GEO_VIEWBOX_H);
        const ptLatLon = geoSvgToLatLon(x, y);
        const tLat = cr.finaleMeta && typeof cr.finaleMeta.targetLat === 'number' ? cr.finaleMeta.targetLat : 48.2082;
        const tLon = cr.finaleMeta && typeof cr.finaleMeta.targetLon === 'number' ? cr.finaleMeta.targetLon : 16.3738;
        const km = geoHaversineKm(ptLatLon.lat, ptLatLon.lon, tLat, tLon);
        return {
          x: Math.round(x * 100) / 100,
          y: Math.round(y * 100) / 100,
          lat: ptLatLon.lat,
          lon: ptLatLon.lon,
          km,
          primaryScore: Math.max(0, 20000 - km),
          tiebreakerMs: Math.round(Number(rawPayload && rawPayload.ms) || 500),
          bestValueLabel: `${Math.abs(ptLatLon.lat).toFixed(1)}°${ptLatLon.lat >= 0 ? 'N' : 'S'}, ${Math.abs(ptLatLon.lon).toFixed(1)}°${ptLatLon.lon >= 0 ? 'O' : 'W'}`,
          distanceLabel: `${formatGeoKm(km)} entfernt`,
          displayMetric: formatGeoKm(km),
        };
      }
      if (v === 'scharfschuetzen_schaetzung') {
        const val = Number(String((rawPayload && rawPayload.guess) || '').replace(',', '.'));
        if (!Number.isFinite(val)) return null;
        const target = priv && priv.secretData ? priv.secretData.targetValue : 100;
        const unit = (cr.finaleMeta && cr.finaleMeta.unit) ? ` ${cr.finaleMeta.unit}` : '';
        const diff = Math.abs(val - target);
        return {
          guess: val,
          primaryScore: -diff,
          tiebreakerMs: Math.round(Number(rawPayload && rawPayload.ms) || 500),
          bestValueLabel: `${val.toLocaleString('de-DE')}${unit}`,
          distanceLabel: diff === 0 ? 'Volltreffer!' : `${diff.toLocaleString('de-DE')}${unit} entfernt`,
          displayMetric: `Schuss: ${val.toLocaleString('de-DE')}${unit}`,
        };
      }
      if (v === 'tresor_knacker') {
        const val = Math.round(Number(rawPayload && rawPayload.guess));
        if (!Number.isFinite(val)) return null;
        const secret = priv && priv.secretData ? priv.secretData.secretNumber : 250;
        const diff = Math.abs(val - secret);
        const hint = val === secret ? 'GEKNACKT!' : val < secret ? 'Höher ▲' : 'Niedriger ▼';
        return {
          guess: val,
          hint,
          cracked: val === secret,
          primaryScore: val === secret ? 100000 : -diff,
          tiebreakerMs: Math.round(Number(rawPayload && rawPayload.ms) || 500),
          bestValueLabel: `Code ${val}`,
          distanceLabel: val === secret ? 'Exakt geknackt!' : `${diff} entfernt`,
          displayMetric: `${val} → ${hint}`,
        };
      }
      return null;
    }

    /* ===== Mode 1 Host Transitions ===== */

    function transitionBlToReadBuffer(round, winningTeamId, targetBid, finalBidding) {
      const session = ctx.getSession();
      const priv = hostBlPrivateByRound[round.roundIndex];
      const ch = priv && priv.challenge;
      if (!session || !ch) return;
      const now = Date.now();
      const bufSec = TL().computeReadBufferSeconds(ch.prompt);
      const timer = App.LobbySync.createSyncTimer(bufSec, { autoStart: true, customDuration: true, now });

      session.updateState((prev) => ({
        ...prev,
        game: {
          ...prev.game,
          timer,
          round: {
            ...prev.game.round,
            phase: 'bl_read_buffer',
            timer,
            bl: {
              ...prev.game.round.bl,
              bidding: finalBidding || { ...prev.game.round.bl.bidding, done: true, highestBidderTeamId: winningTeamId, highestBid: targetBid },
              winningTeamId,
              targetBid,
              challengePrompt: ch.prompt,
              unit: ch.unit || '',
              checklistItems: ch.inputMode === 'checklist' ? ch.items || [] : null,
            },
          },
        },
      }));
    }

    function transitionBlToChallenge(round) {
      const session = ctx.getSession();
      if (!session) return;
      const sec = (round.bl && round.bl.challengeMeta && round.bl.challengeMeta.challengeSeconds) || 30;
      const timer = App.LobbySync.createSyncTimer(sec, { autoStart: true, customDuration: true, now: Date.now() });
      session.updateState((prev) => ({
        ...prev,
        game: {
          ...prev.game,
          timer,
          round: {
            ...prev.game.round,
            phase: 'bl_challenge',
            timer,
          },
        },
      }));
    }

    function commitBlRoundResult(round, passed, blPatch) {
      const session = ctx.getSession();
      const state = ctx.getLobbyState();
      if (!session || !state || !state.game) return;
      const priv = hostBlPrivateByRound[round.roundIndex];
      const ch = priv && priv.challenge;
      const teams = state.game.teams || [];
      const deltas = TL().evaluateBietenLiefernRoundScore(teams, round.bl.winningTeamId, passed);
      const nextTeams = teams.map((t) => ({ ...t, score: (Number(t.score) || 0) + (deltas[t.id] || 0) }));
      const roundsPlayed = ((state.game.teamData && state.game.teamData.roundsPlayed) || 0) + 1;
      const stoppedTimer = { ...round.timer, running: false, remaining: 0, endsAt: null, startedAt: null };
      const ts = getTeamSettings(state);
      const endCheck = TL().checkBietenLiefernEndOrFinale(nextTeams, ts, roundsPlayed);

      session.updateState((prev) => ({
        ...prev,
        game: {
          ...prev.game,
          teams: nextTeams,
          lastTeamDeltas: deltas,
          timer: stoppedTimer,
          teamData: { ...prev.game.teamData, roundsPlayed },
          round: {
            ...prev.game.round,
            phase: 'reveal',
            timer: stoppedTimer,
            bl: { ...prev.game.round.bl, ...(blPatch || {}), passed },
            reveal: {
              formatId: 'bieten_liefern',
              passed,
              winningTeamId: round.bl.winningTeamId,
              targetBid: round.bl.targetBid,
              targetValue: ch ? ch.targetValue : null,
              sourceHint: ch ? ch.sourceHint : null,
              teamDeltas: deltas,
              nextStepHint: endCheck.action,
              isMatchOver: endCheck.action === 'finished',
            },
            resolvedAt: Date.now(),
          },
        },
      }));
    }

    function finishBlTiebreaker(round, guessesByTeamId) {
      const session = ctx.getSession();
      const state = ctx.getLobbyState();
      const priv = hostBlPrivateByRound[round.roundIndex];
      if (!session || !state || !priv) return;
      const res = TL().evaluateBietenLiefernTiebreaker(
        round.bl.tiebreaker.tiedTeamIds,
        guessesByTeamId,
        priv.tiebreakerTarget
      );
      const isTwoTeam = round.bl.tiebreaker.mode === 'two_team_winner';
      const stoppedTimer = { ...round.timer, running: false, remaining: 0, endsAt: null, startedAt: null };

      session.updateState((prev) => ({
        ...prev,
        game: {
          ...prev.game,
          winnerTeamId: isTwoTeam ? res.bestTeamId : prev.game.winnerTeamId,
          timer: stoppedTimer,
          round: {
            ...prev.game.round,
            phase: 'reveal',
            timer: stoppedTimer,
            bl: {
              ...prev.game.round.bl,
              tiebreaker: { ...round.bl.tiebreaker, guessesByTeamId, result: res },
            },
            reveal: {
              formatId: 'bieten_liefern',
              isTiebreaker: true,
              tiebreakerResult: res,
              isMatchOver: isTwoTeam,
              winnerTeamId: isTwoTeam ? res.bestTeamId : null,
              eliminatedTeamId: res.eliminatedTeamId,
            },
            resolvedAt: Date.now(),
          },
        },
      }));
    }

    function handleBlFinaleTurnFail(round, reason) {
      const fin = round.bl.finale;
      if (!fin || fin.winnerTeamId) return;
      // Wenn Team 2 (Rank 2) zuerst scheitert -> Rank 1 gewinnt sofort!
      if (fin.turnTeamId === fin.top2TeamIds[1]) {
        finishBlFinale(round, fin.top2TeamIds[0], reason);
        return;
      }
      // Rank 1 ist gescheitert -> Falls Vorsprung == 0, Rank 2 gewinnt sofort; sonst Nachzieh-Regel!
      if (fin.leadAdvantage <= 0) {
        finishBlFinale(round, fin.top2TeamIds[1], 'rank1_failed_no_lead');
        return;
      }
      const session = ctx.getSession();
      const now = Date.now();
      const nextTimer = App.LobbySync.createSyncTimer(fin.turnSeconds || 9, { autoStart: true, customDuration: true, now });
      session.updateState((prev) => ({
        ...prev,
        game: {
          ...prev.game,
          timer: nextTimer,
          round: {
            ...prev.game.round,
            timer: nextTimer,
            bl: {
              ...prev.game.round.bl,
              finale: {
                ...fin,
                turnTeamId: fin.top2TeamIds[1],
                nachziehMode: true,
                nachziehRemaining: fin.leadAdvantage,
                isPaused: false,
              },
            },
          },
        },
      }));
    }

    function finishBlFinale(round, winnerTeamId, reason, patch) {
      const session = ctx.getSession();
      if (!session) return;
      const stoppedTimer = { ...round.timer, running: false, remaining: 0, endsAt: null, startedAt: null };
      session.updateState((prev) => ({
        ...prev,
        game: {
          ...prev.game,
          winnerTeamId,
          timer: stoppedTimer,
          round: {
            ...prev.game.round,
            phase: 'reveal',
            timer: stoppedTimer,
            bl: {
              ...prev.game.round.bl,
              finale: { ...round.bl.finale, ...(patch || {}), winnerTeamId, loseReason: reason },
            },
            reveal: {
              formatId: 'bieten_liefern',
              isFinale: true,
              winnerTeamId,
              loseReason: reason,
              isMatchOver: true,
            },
            resolvedAt: Date.now(),
          },
        },
      }));
    }

    /* ===== Mode 2 Host Transitions ===== */

    function handleFkTeamSolved(round, teamId, tStatePatch) {
      const session = ctx.getSession();
      const state = ctx.getLobbyState();
      if (!session || !state) return;
      const fk = round.fk;
      const now = Date.now();
      const nextStates = {
        ...fk.teamStates,
        [teamId]: { ...tStatePatch, solved: true, solvedAt: now },
      };

      if (fk.syncMode === 'sequential') {
        const elapsedMs = Math.max(100, now - (round.timer.startedAt || now));
        advanceFkSequentialTurn(round, teamId, elapsedMs, nextStates);
        return;
      }

      const nextOrder = fk.solveOrderTeamIds.includes(teamId)
        ? fk.solveOrderTeamIds
        : fk.solveOrderTeamIds.concat([teamId]);

      const allDone = state.game.teams.every((t) => {
        const tsObj = nextStates[t.id];
        return !tsObj || tsObj.eliminated || tsObj.solved || tsObj.bluffed;
      });
      if (allDone) {
        commitFkRoundResult(round, { teamStates: nextStates, solveOrderTeamIds: nextOrder });
        return;
      }

      // 1. echte Lösung triggert 30-Sek.-Countdown für alle übrigen Teams
      let nextCountdown = fk.countdownEndsAt;
      let nextTrig = fk.countdownTriggeredByTeamId;
      let nextTimer = round.timer;
      if (!nextCountdown) {
        const sec = (TD().FUNKKONTAKT_CONFIG && TD().FUNKKONTAKT_CONFIG.countdownAfterSolutionSeconds) || 30;
        nextCountdown = now + sec * 1000;
        nextTrig = teamId;
        nextTimer = App.LobbySync.createSyncTimer(sec, { autoStart: true, customDuration: true, now });
      }

      session.updateState((prev) => ({
        ...prev,
        game: {
          ...prev.game,
          timer: nextTimer,
          round: {
            ...prev.game.round,
            timer: nextTimer,
            fk: {
              ...fk,
              teamStates: nextStates,
              solveOrderTeamIds: nextOrder,
              countdownEndsAt: nextCountdown,
              countdownTriggeredByTeamId: nextTrig,
              protectionEndsAt: null,
            },
          },
        },
      }));
    }

    function advanceFkSequentialTurn(round, teamId, elapsedMs, nextStates) {
      const session = ctx.getSession();
      const state = ctx.getLobbyState();
      if (!session || !state) return;
      const fk = round.fk;
      const nextTimes = { ...(fk.seqTimesByTeamId || {}), [teamId]: elapsedMs };
      const nextIdx = (fk.activeSeqTeamIndex || 0) + 1;
      if (nextIdx >= state.game.teams.length) {
        const order = Object.keys(nextTimes)
          .filter((tid) => typeof nextTimes[tid] === 'number')
          .sort((a, b) => nextTimes[a] - nextTimes[b]);
        commitFkRoundResult(round, { teamStates: nextStates, solveOrderTeamIds: order, seqTimesByTeamId: nextTimes });
        return;
      }
      const nextTimer = App.LobbySync.createSyncTimer(120, { autoStart: true, customDuration: true, now: Date.now() });
      session.updateState((prev) => ({
        ...prev,
        game: {
          ...prev.game,
          timer: nextTimer,
          round: {
            ...prev.game.round,
            timer: nextTimer,
            fk: {
              ...fk,
              teamStates: nextStates,
              seqTimesByTeamId: nextTimes,
              activeSeqTeamIndex: nextIdx,
              activeSeqTeamId: state.game.teams[nextIdx].id,
            },
          },
        },
      }));
    }

    function commitFkRoundResult(round, fkPatch) {
      const session = ctx.getSession();
      const state = ctx.getLobbyState();
      const priv = hostFkPrivateByRound[round.roundIndex];
      if (!session || !state) return;
      const mergedFk = { ...round.fk, ...(fkPatch || {}) };
      const teams = state.game.teams || [];
      const evalRes = TL().evaluateFunkkontaktRound(teams, mergedFk);
      const nextTeams = teams.map((t) => ({ ...t, score: (Number(t.score) || 0) + (evalRes.scoreDeltas[t.id] || 0) }));
      const roundsPlayed = ((state.game.teamData && state.game.teamData.roundsPlayed) || 0) + 1;
      const stoppedTimer = { ...round.timer, running: false, remaining: 0, endsAt: null, startedAt: null };
      const puzzle = priv && priv.puzzle;

      session.updateState((prev) => ({
        ...prev,
        game: {
          ...prev.game,
          teams: nextTeams,
          lastTeamDeltas: evalRes.scoreDeltas,
          timer: stoppedTimer,
          teamData: { ...prev.game.teamData, roundsPlayed },
          round: {
            ...prev.game.round,
            phase: 'reveal',
            timer: stoppedTimer,
            fk: mergedFk,
            reveal: {
              formatId: 'funkkontakt',
              ...evalRes,
              teamDeltas: evalRes.scoreDeltas,
              solutionDisplay: puzzle ? puzzle.displayAnswer || (puzzle.solutionOrder ? puzzle.solutionOrder.join(' → ') : 'Ziel erreicht') : '',
              solutionHint: puzzle ? puzzle.hint || '' : '',
            },
            resolvedAt: Date.now(),
          },
        },
      }));
    }

    function advanceFkFinaleTeamStage(round, teamId, tStatePatch) {
      const session = ctx.getSession();
      const state = ctx.getLobbyState();
      const priv = hostFkPrivateByRound[round.roundIndex];
      if (!session || !state || !priv) return;
      const fk = round.fk;
      const now = Date.now();
      const nextStageIdx = (tStatePatch.stageIndex || 0) + 1;

      if (nextStageIdx >= 3) {
        const nextStates = { ...fk.teamStates, [teamId]: { ...tStatePatch, stageIndex: 3, finishedAt: now } };
        const rank1Id = fk.top2TeamIds[0];
        const rank2Id = fk.top2TeamIds[1];

        // Rank 1 finisht zuerst ODER Rank 1 holt innerhalb des Vorsprungs-Countdowns auf -> sofort Sieg Rank 1!
        if (teamId === rank1Id || fk.leadCountdownSeconds <= 0) {
          finishFkFinale(round, teamId, teamId === rank1Id ? 'rank1_finished' : 'rank2_finished_no_lead', nextStates);
          return;
        }
        // Rank 2 finisht zuerst, Rank 1 hat Vorsprung -> Vorsprungs-Countdown startet!
        const leadSec = fk.leadCountdownSeconds;
        const leadTimer = App.LobbySync.createSyncTimer(leadSec, { autoStart: true, customDuration: true, now });
        session.updateState((prev) => ({
          ...prev,
          game: {
            ...prev.game,
            timer: leadTimer,
            round: {
              ...prev.game.round,
              timer: leadTimer,
              fk: {
                ...fk,
                teamStates: nextStates,
                firstFinisherTeamId: teamId,
                leadCountdownEndsAt: now + leadSec * 1000,
              },
            },
          },
        }));
        return;
      }

      const nextPuzzle = priv.stagePuzzles[nextStageIdx];
      const nextStates = {
        ...fk.teamStates,
        [teamId]: {
          ...tStatePatch,
          stageIndex: nextStageIdx,
          errorsInStage: 0,
          lockedUntil: null,
          mazePos: nextPuzzle && nextPuzzle.start ? nextPuzzle.start.slice() : [0, 0],
          mazeLog: [],
        },
      };
      session.updateState((prev) => ({
        ...prev,
        game: {
          ...prev.game,
          round: {
            ...prev.game.round,
            fk: { ...fk, teamStates: nextStates },
          },
        },
      }));
      const fragMap = priv.fragsByTeamAndStage[teamId]?.[nextStageIdx] || {};
      Object.keys(fragMap).forEach((pid) => {
        session.sendPrivateToPlayer(pid, {
          type: 'TEAM_FK_FRAGMENT',
          roundIndex: round.roundIndex,
          stageIndex: nextStageIdx,
          puzzle: sanitizePuzzleForPlayer(nextPuzzle, fragMap[pid]),
          fragmentIndices: fragMap[pid],
        });
      });
    }

    function finishFkFinale(round, winnerTeamId, reason, teamStatesPatch) {
      const session = ctx.getSession();
      if (!session) return;
      const stoppedTimer = { ...round.timer, running: false, remaining: 0, endsAt: null, startedAt: null };
      session.updateState((prev) => ({
        ...prev,
        game: {
          ...prev.game,
          winnerTeamId,
          timer: stoppedTimer,
          round: {
            ...prev.game.round,
            phase: 'reveal',
            timer: stoppedTimer,
            fk: { ...round.fk, teamStates: teamStatesPatch || round.fk.teamStates, winnerTeamId },
            reveal: {
              formatId: 'funkkontakt',
              isFinale: true,
              winnerTeamId,
              reason,
              isMatchOver: true,
            },
            resolvedAt: Date.now(),
          },
        },
      }));
    }

    /* ===== Mode 3 Host Transitions ===== */

    function transitionCrToTableReveal(round, betTeamIds, subPlayerIds) {
      const session = ctx.getSession();
      const state = ctx.getLobbyState();
      const priv = hostCrPrivateByRound[round.roundIndex];
      if (!session || !state || !priv) return;

      // Fehlende Bieter bekommen Fallback-Wette
      const revealedChipsOnly = {};
      state.game.teams.forEach((t) => {
        if (!priv.betsByTeamId[t.id]) {
          priv.betsByTeamId[t.id] = {
            predictedRank: 2,
            bet: 1,
            isComebackBet: t.chips === 0,
          };
        }
        revealedChipsOnly[t.id] = {
          bet: priv.betsByTeamId[t.id].bet,
          isComebackBet: priv.betsByTeamId[t.id].isComebackBet,
        };
      });

      const now = Date.now();
      const beatSec = 3;
      const timer = App.LobbySync.createSyncTimer(beatSec, { autoStart: true, customDuration: true, now });

      session.updateState((prev) => ({
        ...prev,
        game: {
          ...prev.game,
          timer,
          round: {
            ...prev.game.round,
            phase: 'cr_table_reveal',
            votingOpen: false,
            timer,
            submittedPlayerIds: subPlayerIds || round.submittedPlayerIds,
            submittedCount: (subPlayerIds || round.submittedPlayerIds).length,
            cr: {
              ...prev.game.round.cr,
              betSubmittedTeamIds: betTeamIds || state.game.teams.map((t) => t.id),
              revealedBetsByTeamId: revealedChipsOnly,
              tableRevealEndsAt: now + 2400,
            },
          },
        },
      }));
    }

    function transitionCrToChallenge(round) {
      const session = ctx.getSession();
      const priv = hostCrPrivateByRound[round.roundIndex];
      if (!session || !priv) return;
      const sec = (priv.challenge && priv.challenge.timeoutSeconds) || 20;
      const timer = App.LobbySync.createSyncTimer(sec, { autoStart: true, customDuration: true, now: Date.now() });
      session.updateState((prev) => ({
        ...prev,
        game: {
          ...prev.game,
          timer,
          round: {
            ...prev.game.round,
            phase: 'cr_challenge',
            votingOpen: false,
            timer,
          },
        },
      }));
    }

    function buildCrRoundSolution(ch, teams, playerResults) {
      if (!ch) return null;
      const gt = ch.gameType;
      if (gt === 'blind_timer') {
        return {
          gameType: gt,
          label: `Zielzeit: ${((ch.targetMs || 10000) / 1000).toFixed(3).replace('.', ',')} s`,
          targetMs: ch.targetMs || 10000,
        };
      }
      if (gt === 'reaktions_stopper') {
        const teamStops = [];
        (teams || []).forEach((t) => {
          const vals = (t.playerIds || [])
            .map((pid) => playerResults && playerResults[pid] && playerResults[pid].stoppedPct)
            .filter((v) => typeof v === 'number');
          if (vals.length > 0) {
            const avg = vals.reduce((s, v) => s + v, 0) / vals.length;
            teamStops.push({ teamId: t.id, pct: Math.round(avg * 10) / 10 });
          }
        });
        return {
          gameType: gt,
          label: `Zielmarke: ${(ch.targetPct || 50).toFixed(1).replace('.', ',')} %`,
          targetPct: ch.targetPct || 50,
          teamStops,
        };
      }
      if (gt === 'sortier_sprint') {
        const byId = {};
        (ch.items || []).forEach((it) => { byId[it.id] = it.label; });
        const ordered = (ch.correctOrder || []).map((id) => byId[id] || id);
        return {
          gameType: gt,
          orderedLabels: ordered,
        };
      }
      if (gt === 'blitz_quiz') {
        return {
          gameType: gt,
          statements: (ch.statements || []).map((s) => ({
            text: s.text,
            answer: Boolean(s.answer),
          })),
        };
      }
      if (gt === 'gedaechtnis_muster') {
        return {
          gameType: gt,
          gridSize: ch.gridSize || 4,
          pattern: Array.isArray(ch.pattern) ? ch.pattern.slice() : [],
        };
      }
      if (gt === 'schnell_tippen') {
        return {
          gameType: gt,
          label:
            ch.mode === 'exact_taps'
              ? `Ziel: Exakt ${ch.targetTaps || 25} Taps so schnell wie möglich`
              : `Ziel: Maximale Taps in ${Math.round((ch.durationMs || 6000) / 1000)} Sekunden`,
        };
      }
      if (gt === 'geo_pin') {
        const pt = geoLatLonToSvg(ch.targetLat ?? 41.9, ch.targetLon ?? 12.5);
        const teamPins = [];
        (teams || []).forEach((t) => {
          const pins = (t.playerIds || [])
            .map((pid) => playerResults && playerResults[pid])
            .filter((r) => r && typeof r.x === 'number' && typeof r.y === 'number');
          if (pins.length > 0) {
            // Best pin of the team (lowest km)
            pins.sort((a, b) => (a.km ?? 99999) - (b.km ?? 99999));
            teamPins.push({
              teamId: t.id,
              x: pins[0].x,
              y: pins[0].y,
              km: pins[0].km,
            });
          }
        });
        return {
          gameType: gt,
          targetName: ch.targetName || 'Ziel',
          targetLat: ch.targetLat,
          targetLon: ch.targetLon,
          targetX: pt.x,
          targetY: pt.y,
          teamPins,
        };
      }
      return null;
    }

    function commitCrShowdown(round, playerSubmittedIds) {
      const session = ctx.getSession();
      const state = ctx.getLobbyState();
      const priv = hostCrPrivateByRound[round.roundIndex];
      if (!session || !state || !priv) return;

      const teams = state.game.teams || [];
      const ranking = TL().rankChipRankingTeams(teams, priv.challenge, priv.playerResults);
      const showdown = TL().evaluateChipRankingShowdown(teams, priv.betsByTeamId, ranking.rankByTeamId);
      const solution = buildCrRoundSolution(priv.challenge, teams, priv.playerResults);

      const deltas = {};
      const nextTeams = teams.map((t) => {
        const r = showdown.byTeamId[t.id];
        deltas[t.id] = r ? r.chipsDelta : 0;
        return { ...t, chips: r ? r.nextChips : t.chips, score: r ? r.nextChips : t.chips };
      });
      const roundsPlayed = ((state.game.teamData && state.game.teamData.roundsPlayed) || 0) + 1;
      const stoppedTimer = { ...round.timer, running: false, remaining: 0, endsAt: null, startedAt: null };

      session.updateState((prev) => ({
        ...prev,
        game: {
          ...prev.game,
          teams: nextTeams,
          lastTeamDeltas: deltas,
          timer: stoppedTimer,
          teamData: { ...prev.game.teamData, roundsPlayed },
          round: {
            ...prev.game.round,
            phase: 'reveal',
            timer: stoppedTimer,
            cr: {
              ...prev.game.round.cr,
              playerSubmittedIds: playerSubmittedIds || round.cr.playerSubmittedIds,
              showdown: {
                ranking: ranking.ranked,
                rankByTeamId: ranking.rankByTeamId,
                payout: showdown,
              },
            },
            reveal: {
              formatId: 'chip_ranking',
              ranking: ranking.ranked,
              payout: showdown,
              solution,
              teamDeltas: deltas,
            },
            resolvedAt: Date.now(),
          },
        },
      }));
    }

    function commitCrFinaleReveal(round, crPatch) {
      const session = ctx.getSession();
      const state = ctx.getLobbyState();
      const priv = hostCrPrivateByRound[round.roundIndex];
      if (!session || !state) return;
      const mergedCr = { ...round.cr, ...(crPatch || {}) };
      const standings = TL().evaluateChipRankingFinaleStandings(state.game.teams, mergedCr.bestAttemptByTeamId);
      const winnerTeamId = standings[0] ? standings[0].teamId : null;
      const stoppedTimer = { ...round.timer, running: false, remaining: 0, endsAt: null, startedAt: null };
      const secretAnswer =
        priv && priv.secretData
          ? priv.secretData.targetValue ?? priv.secretData.secretNumber
          : null;

      const v = mergedCr.finaleVariant;
      const meta = mergedCr.finaleMeta || {};
      let finaleSolution = {
        variant: v,
        label: mergedCr.finaleLabel || 'Finale',
        prompt: meta.prompt || '',
        targetLabel: '',
        targetValueText: '',
        targetX: typeof meta.targetX === 'number' ? meta.targetX : null,
        targetY: typeof meta.targetY === 'number' ? meta.targetY : null,
        targetName: meta.targetName || '',
      };
      if (v === 'praezisions_stopper') {
        finaleSolution.targetLabel = 'Zielmarke';
        finaleSolution.targetValueText = '50,0 %';
      } else if (v === 'geo_dart') {
        finaleSolution.targetLabel = 'Gesuchtes Ziel';
        finaleSolution.targetValueText = meta.targetName || 'Zielort';
      } else if (v === 'scharfschuetzen_schaetzung') {
        finaleSolution.targetLabel = 'Richtige Lösung';
        const unit = meta.unit ? ` ${meta.unit}` : '';
        finaleSolution.targetValueText =
          secretAnswer !== null && secretAnswer !== undefined
            ? `${Number(secretAnswer).toLocaleString('de-DE')}${unit}`
            : '—';
      } else if (v === 'tresor_knacker') {
        finaleSolution.targetLabel = 'Geheimer Tresor-Code';
        finaleSolution.targetValueText =
          secretAnswer !== null && secretAnswer !== undefined ? String(secretAnswer) : '—';
      } else if (v === 'vor_ort_zielwerfen') {
        finaleSolution.targetLabel = 'Ergebnis Vor Ort';
        finaleSolution.targetValueText = 'Vom Host eingetragen';
      }

      session.updateState((prev) => ({
        ...prev,
        game: {
          ...prev.game,
          winnerTeamId,
          timer: stoppedTimer,
          round: {
            ...prev.game.round,
            phase: 'reveal',
            timer: stoppedTimer,
            cr: mergedCr,
            reveal: {
              formatId: 'chip_ranking',
              isFinale: true,
              standings,
              winnerTeamId,
              secretAnswer,
              finaleSolution,
              isMatchOver: true,
            },
            resolvedAt: Date.now(),
          },
        },
      }));
    }

    /* ===== Timer Tick & Expiry Hooks ===== */

    function onTimerTick(game, hostNow) {
      if (!game || !game.isTeamMode || !game.round) return;
      const round = game.round;

      // Bieten & Liefern: verzögerte Anzeige für Ratende aktualisieren
      if (
        round.formatId === 'bieten_liefern' &&
        round.phase === 'bl_challenge' &&
        round.bl &&
        typeof document !== 'undefined'
      ) {
        const guesserFeed = document.querySelector('[data-bl-delayed-feed]');
        if (guesserFeed) {
          const checked = round.bl.checkedItemIds || {};
          const visible = (round.bl.checklistItems || []).filter(
            (it) => checked[it.id] && hostNow - checked[it.id] >= 2500
          );
          const text = visible.map((it) => it.text).join(' · ') || 'Noch keine freigegebenen Begriffe …';
          if (guesserFeed.textContent !== text) guesserFeed.textContent = text;
        }
      }

      // Funkkontakt: dynamischer Bluff-Button & Sperren live aktualisieren
      if (round.formatId === 'funkkontakt' && round.phase === 'fk_play' && round.fk && typeof document !== 'undefined') {
        const bluffBtn = document.querySelector('[data-fk-bluff-btn]');
        if (bluffBtn instanceof HTMLButtonElement) {
          const unlocked = hostNow >= (round.fk.bluffUnlockAt || 0);
          const rem = Math.max(0, Math.ceil(((round.fk.bluffUnlockAt || 0) - hostNow) / 1000));
          const team = getPlayerTeam(ctx.getLobbyState(), ctx.getProfile().id);
          const tState = team && round.fk.teamStates[team.id];
          const canUse = unlocked && team && (team.bluffsLeft || 0) > 0 && !round.fk.countdownEndsAt && tState && !tState.eliminated && !tState.solved && !tState.bluffed;
          bluffBtn.disabled = !canUse;
          if (!unlocked && rem > 0) {
            bluffBtn.textContent = `Bluff bereit in ${rem}s`;
          } else if (unlocked && canUse) {
            bluffBtn.textContent = `Bluff auslösen! (${team.bluffsLeft} übrig)`;
          }
        }
        const lockEl = document.querySelector('[data-fk-lock-readout]');
        if (lockEl) {
          const until = Number(lockEl.getAttribute('data-lock-until')) || 0;
          const rem = Math.max(0, Math.ceil((until - hostNow) / 1000));
          lockEl.textContent = rem > 0 ? `${rem}s` : '0s';
          if (rem === 0 && !lockEl.dataset.reloaded) {
            lockEl.dataset.reloaded = '1';
            ctx.requestRender();
          }
        }
      }

      // Chip-Ranking: blinder Timer Live-Uhr (blendet nach hideAfterMs aus!)
      if (round.formatId === 'chip_ranking' && round.phase === 'cr_challenge' && round.cr && typeof document !== 'undefined') {
        const blindClock = document.querySelector('[data-cr-blind-clock]');
        if (blindClock && localCrGame.blindRunning && !localCrGame.submitted) {
          const elapsed = performance.now() - localCrGame.startedAt;
          const hideAfter = Number(blindClock.getAttribute('data-hide-after')) || 2500;
          if (elapsed < hideAfter) {
            blindClock.textContent = `${(elapsed / 1000).toFixed(2)} s`;
            blindClock.classList.remove('is-hidden-time');
          } else {
            blindClock.textContent = '??.??? s';
            blindClock.classList.add('is-hidden-time');
          }
        }
      }
    }

    function onTimerExpired(round) {
      if (!ctx.isHost() || !round || !round.isTeamMode) return;

      if (round.formatId === 'bieten_liefern' && round.bl) {
        if (round.phase === 'bl_bidding') {
          const curTid = round.bl.bidding.currentTeamId;
          if (!curTid) return;
          const res = TL().applyBietenLiefernBid(round.bl.bidding, curTid, 'pass');
          if (res.ok && res.bidding.done) {
            transitionBlToReadBuffer(round, res.bidding.highestBidderTeamId, res.bidding.highestBid, res.bidding);
          } else if (res.ok) {
            const nextTimer = App.LobbySync.createSyncTimer(10, { autoStart: true, customDuration: true, now: Date.now() });
            ctx.getSession().updateState((prev) => ({
              ...prev,
              game: {
                ...prev.game,
                timer: nextTimer,
                round: { ...prev.game.round, timer: nextTimer, bl: { ...prev.game.round.bl, bidding: res.bidding } },
              },
            }));
          }
          return;
        }
        if (round.phase === 'bl_read_buffer') {
          transitionBlToChallenge(round);
          return;
        }
        if (round.phase === 'bl_challenge') {
          if (round.bl.challengeMeta && round.bl.challengeMeta.inputMode === 'estimation') {
            // Schätzung nicht eingeloggt -> gescheitert
            commitBlRoundResult(round, false, {
              estimationResult: { valid: false, passed: false, guess: null, maxDeviationPct: round.bl.targetBid },
            });
            return;
          }
          // Aufzählen / Zähler -> Nachbuchungs-Phase mit Buzzer!
          const stoppedTimer = { ...round.timer, running: false, remaining: 0, endsAt: null, startedAt: null };
          ctx.getSession().updateState((prev) => ({
            ...prev,
            game: {
              ...prev.game,
              timer: stoppedTimer,
              round: { ...prev.game.round, phase: 'bl_post_check', timer: stoppedTimer },
            },
          }));
          return;
        }
        if (round.phase === 'bl_tiebreaker') {
          finishBlTiebreaker(round, round.bl.tiebreaker.guessesByTeamId || {});
          return;
        }
        if (round.phase === 'bl_finale_pingpong') {
          handleBlFinaleTurnFail(round, 'timeout');
          return;
        }
      }

      if (round.formatId === 'funkkontakt' && round.fk) {
        if (round.phase === 'fk_play') {
          if (round.fk.syncMode === 'sequential') {
            advanceFkSequentialTurn(round, round.fk.activeSeqTeamId, null, round.fk.teamStates);
            return;
          }
          commitFkRoundResult(round);
          return;
        }
        if (round.phase === 'fk_finale_3stage') {
          const rank2Id = round.fk.top2TeamIds[1];
          const winnerId = round.fk.firstFinisherTeamId === rank2Id ? rank2Id : round.fk.top2TeamIds[0];
          finishFkFinale(round, winnerId, 'countdown_expired');
          return;
        }
      }

      if (round.formatId === 'chip_ranking' && round.cr) {
        if (round.phase === 'cr_betting') {
          transitionCrToTableReveal(round);
          return;
        }
        if (round.phase === 'cr_table_reveal') {
          transitionCrToChallenge(round);
          return;
        }
        if (round.phase === 'cr_challenge') {
          commitCrShowdown(round);
          return;
        }
        if (round.phase === 'cr_finale') {
          commitCrFinaleReveal(round);
        }
      }
    }

    /* =======================================================================
     * RENDERING: TEAM GAME STAGES
     * ======================================================================= */

    function renderTeamGame(state) {
      const round = state.game && state.game.round;
      if (!round) return '';
      if (round.formatId === 'bieten_liefern') return renderBietenLiefernStage(state, round);
      if (round.formatId === 'funkkontakt') return renderFunkkontaktStage(state, round);
      if (round.formatId === 'chip_ranking') return renderChipRankingStage(state, round);
      return '';
    }

    /* ---------- MODE 1 UI: BIETEN & LIEFERN ---------- */

    function renderBietenLiefernStage(state, round) {
      const bl = round.bl;
      const teams = getTeams(state);
      const meId = ctx.getProfile().id;
      const myTeam = getPlayerTeam(state, meId);
      const isHost = ctx.isHost();

      // Buzzer-Sound beim Erreichen der Nachbuchungs-Phase einmalig abspielen
      if (round.phase === 'bl_post_check') {
        const bKey = `${state.game.startedAt}:${round.roundIndex}:buzzer`;
        if (localBlBuzzerPlayedKey !== bKey) {
          localBlBuzzerPlayedKey = bKey;
          playBuzzerSound();
        }
      }

      if (round.phase === 'bl_bidding') {
        const roles = (bl.roles && bl.roles.byTeamId) || {};
        const myRole = myTeam && roles[myTeam.id];
        const iAmBidder = Boolean(myRole && myRole.bidderId === meId);
        if (iAmBidder && (!localBlBriefing || localBlBriefing.roundIndex !== round.roundIndex)) {
          const reqKey = `${round.roundIndex}:${meId}`;
          if (localBlBriefingReqKey !== reqKey && ctx.getSession()) {
            localBlBriefingReqKey = reqKey;
            ctx.getSession().sendRoundAction(round.roundIndex, 'bl_request_briefing');
          }
        }
        const bidding = bl.bidding;
        const isEst = bidding.isEstimation;
        const curTeam = teams.find((t) => t.id === bidding.currentTeamId);
        const myTurn = Boolean(myTeam && curTeam && myTeam.id === curTeam.id && (iAmBidder || isHost));

        const minAllowed = isEst
          ? 0
          : bidding.highestBid !== null
            ? Math.min(bidding.maxBid, bidding.highestBid + 1)
            : bidding.minBid;
        const maxAllowed = isEst
          ? bidding.highestBid !== null
            ? Math.max(0, bidding.highestBid - 1)
            : 50
          : bidding.maxBid;
        const defaultBid = isEst ? maxAllowed : minAllowed;
        if (localBlBidValue === null || localBlBidValue < minAllowed || localBlBidValue > maxAllowed) {
          localBlBidValue = defaultBid;
        }

        const bidderRosterHtml = teams
          .map((t) => {
            const r = roles[t.id] || {};
            const bp = r.bidderId ? ctx.findPlayerForDisplay(state, r.bidderId) : null;
            const passed = (bidding.passedTeamIds || []).includes(t.id);
            const isActiveTurn = bidding.currentTeamId === t.id;
            const isLead = bidding.highestBidderTeamId === t.id;
            return `
              <div class="team-bid-seat${isActiveTurn ? ' is-turn' : ''}${passed ? ' is-passed' : ''}${isLead ? ' is-lead' : ''}" data-player-color="${esc(t.color)}">
                <span class="team-badge is-sm" data-player-color="${esc(t.color)}">${esc(t.badge)}</span>
                <div>
                  <strong>${esc(t.name)}</strong>
                  <small>Bieter: ${esc(bp ? bp.name : '—')} · ${r.bidderPlays ? 'spielt mit' : 'setzt aus'}</small>
                </div>
                <span class="team-bid-seat__val">
                  ${passed ? 'Gepasst' : isLead ? (isEst ? `±${bidding.highestBid}%` : `${bidding.highestBid}`) : isActiveTurn ? 'Am Zug …' : 'Wartet'}
                </span>
              </div>
            `;
          })
          .join('');

        const ts = getTeamSettings(state);
        const showDirect = Boolean(isHost && ts.bietenLiefern && ts.bietenLiefern.locationMode === 'vor_ort' && ts.bietenLiefern.directBidEntryInVorOrt);

        return `
          <div class="team-stage" data-mode="bieten_liefern" data-phase="bl_bidding">
            ${ctx.renderInteractiveRoundBanner(round, { phaseLabel: `Biet-Phase · ${curTeam ? curTeam.name : ''}`, showSubmissions: false })}
            <div class="team-bid-seats">${bidderRosterHtml}</div>
            ${
              iAmBidder && localBlBriefing && localBlBriefing.challenge
                ? `
                  <article class="play-card team-card" data-mode="bieten_liefern">
                    <div class="team-card__eyebrow etikett">Geheime Challenge (nur Bieter sehen das!)</div>
                    <h3 class="team-card__title">${esc(localBlBriefing.challenge.prompt)}</h3>
                    <p class="team-card__meta">${
                      isEst
                        ? 'Reverse Bidding: Bietet von 50 % runter auf 0 % Abweichung!'
                        : `Aufzähl-Ziel: Bietet hoch (${bidding.minBid}–${bidding.maxBid} ${esc(bl.challengeMeta.bidUnit)}).`
                    }</p>
                    ${
                      myTurn
                        ? `
                          <div class="team-bid-controls">
                            <label class="team-bid-input-row">
                              <span>Dein Gebot ${isEst ? '(% Abweichung)' : `(${esc(bl.challengeMeta.bidUnit)})`}:</span>
                              <input type="number" class="team-num-input" data-bl-bid-number min="${minAllowed}" max="${maxAllowed}" value="${localBlBidValue}" />
                            </label>
                            <input type="range" class="lobby-timer-range" data-bl-bid-range min="${minAllowed}" max="${maxAllowed}" step="1" value="${localBlBidValue}" />
                            <div class="team-bid-actions">
                              <button type="button" class="knopf knopf--haupt" data-team-action="bl-submit-bid">${isEst ? `±${localBlBidValue}% bieten` : `${localBlBidValue} bieten`}</button>
                              <button type="button" class="knopf knopf--leise" data-team-action="bl-pass-bid">Passen</button>
                            </div>
                          </div>
                        `
                        : `<p class="team-wait-hint">Warte auf das Gebot von ${esc(curTeam ? curTeam.name : 'dem Gegner')} …</p>`
                    }
                  </article>
                `
                : `
                  <article class="lobby-card tableau team-wait-card">
                    <span class="tableau__fahne etikett">Geheimes Bieten</span>
                    <p class="tableau__gross">Bieter schätzen ein.</p>
                    <p>Nur die Bieter der Teams sehen die Challenge und überbieten sich gerade reihum. Mach dich bereit!</p>
                  </article>
                `
            }
            ${
              showDirect
                ? `
                  <div class="lobby-card team-direct-bid-box">
                    <span class="etikett">Vor Ort · Endgebot direkt eintragen</span>
                    <div class="team-direct-bid-row">
                      <select data-bl-direct-team>
                        ${teams.map((t) => `<option value="${esc(t.id)}" ${localBlDirectTeamId === t.id ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}
                      </select>
                      <input type="number" placeholder="Endgebot" data-bl-direct-amount value="${esc(localBlDirectBid)}" />
                      <button type="button" class="knopf knopf--klein knopf--tinte" data-team-action="bl-direct-bid">Sofort starten</button>
                    </div>
                  </div>
                `
                : ''
            }
          </div>
        `;
      }

      if (round.phase === 'bl_read_buffer') {
        const winTeam = teams.find((t) => t.id === bl.winningTeamId);
        const roles = (bl.roles && bl.roles.byTeamId && bl.roles.byTeamId[bl.winningTeamId]) || {};
        const activeNames = (roles.activePlayerIds || [])
          .map((pid) => (ctx.findPlayerForDisplay(state, pid) || { name: 'Spieler' }).name)
          .join(', ');
        return `
          <div class="team-stage" data-mode="bieten_liefern" data-phase="bl_read_buffer">
            ${ctx.renderInteractiveRoundBanner(round, { phaseLabel: 'Lese-Puffer · Gleich geht’s los!', showSubmissions: false })}
            <article class="play-card team-card" data-mode="bieten_liefern">
              <div class="team-card__eyebrow etikett">${esc(winTeam ? winTeam.name : 'Team')} spielt · Ziel: ${
                bl.challengeMeta.inputMode === 'estimation' ? `±${bl.targetBid} %` : `${bl.targetBid} ${esc(bl.challengeMeta.bidUnit)}`
              }</div>
              <h3 class="team-card__title">${esc(bl.challengePrompt || '')}</h3>
              <p class="team-card__meta">Aktive Spieler: <strong>${esc(activeNames || '—')}</strong>${roles.equalized ? ' (Bieter-Ausgleich aktiv)' : ''}</p>
              ${
                isHost
                  ? `<div class="tableau__los"><button type="button" class="knopf knopf--klein" data-team-action="bl-skip-buffer">Sofort starten</button></div>`
                  : ''
              }
            </article>
          </div>
        `;
      }

      if (round.phase === 'bl_challenge' || round.phase === 'bl_post_check') {
        const isPost = round.phase === 'bl_post_check';
        const winTeam = teams.find((t) => t.id === bl.winningTeamId);
        const activeGuessers =
          (bl.roles && bl.roles.byTeamId[bl.winningTeamId] && bl.roles.byTeamId[bl.winningTeamId].activePlayerIds) || [];
        const isGuesser = activeGuessers.includes(meId);
        const isCounter = !isGuesser;
        const checked = bl.checkedItemIds || {};
        const totalCount = Object.keys(checked).length + (Number(bl.manualBonusCount) || 0);
        const ts = getTeamSettings(state);

        // Schätzfrage
        if (bl.challengeMeta.inputMode === 'estimation') {
          return `
            <div class="team-stage" data-mode="bieten_liefern" data-phase="${round.phase}">
              ${ctx.renderInteractiveRoundBanner(round, { phaseLabel: `Schätzung · Ziel: max. ±${bl.targetBid} % Abweichung`, showSubmissions: false })}
              <article class="play-card team-card" data-mode="bieten_liefern">
                <div class="team-card__eyebrow etikett">${esc(winTeam ? winTeam.name : '')} schätzt (${esc(bl.unit || '')})</div>
                <h3 class="team-card__title">${esc(bl.challengePrompt || '')}</h3>
                ${
                  isGuesser || isHost
                    ? `
                      <div class="team-est-form">
                        <input type="text" inputmode="decimal" class="team-text-input" data-bl-est-input value="${esc(localBlEstimationDraft)}" placeholder="Eure Zahl (${esc(bl.unit || '')}) …" />
                        <button type="button" class="knopf knopf--haupt" data-team-action="bl-submit-est">Schätzung einloggen</button>
                      </div>
                    `
                    : `<p class="team-wait-hint">${esc(winTeam ? winTeam.name : 'Das Team')} berät und loggt die Schätzung ein …</p>`
                }
              </article>
            </div>
          `;
        }

        // Ratendes Team bei Aufzählen / Zähler
        if (isGuesser) {
          return `
            <div class="team-stage" data-mode="bieten_liefern" data-phase="${round.phase}">
              ${ctx.renderInteractiveRoundBanner(round, {
                phaseLabel: isPost ? 'ZEIT ABGELAUFEN – Zähler prüfen nach …' : `${winTeam ? winTeam.name : 'Ihr'} liefert!`,
                showSubmissions: false,
              })}
              <article class="play-card team-card" data-mode="bieten_liefern">
                <div class="team-card__eyebrow etikett">${isPost ? 'Buzzer! Keine neuen Antworten mehr!' : 'Nennt eure Antworten laut!'}</div>
                <h3 class="team-card__title">${esc(bl.challengePrompt || '')}</h3>
                <div class="team-progress-hero">
                  <span class="team-progress-hero__num">${totalCount} / ${bl.targetBid}</span>
                  <span class="etikett">${esc(bl.challengeMeta.bidUnit)}</span>
                </div>
                ${(() => {
                  if (!ts.bietenLiefern.showCheckedToGuessersDelayed || !bl.checklistItems) {
                    return '<p class="team-card__meta">Die Zähler haken live ab. (Die Checkliste ist für euch verborgen.)</p>';
                  }
                  const nowHost = ctx.getHostNow();
                  const visible = bl.checklistItems.filter((it) => checked[it.id] && nowHost - checked[it.id] >= 2500);
                  const txt = visible.map((it) => it.text).join(' · ') || 'Noch keine freigegebenen Begriffe …';
                  return `<div class="team-delayed-box"><span class="etikett">Bereits gezählt (2,5 s Verzögerung):</span><p data-bl-delayed-feed>${esc(txt)}</p></div>`;
                })()}
              </article>
            </div>
          `;
        }

        // Zähler / Bieter / Gegnerteams: Checkliste mit aktiver Suchleiste + Kollisionsschutz + Pause + Nachbuchung
        const filteredItems = (bl.checklistItems || []).filter((it) => TL().matchesChecklistItem(it, localBlSearch));
        const itemsHtml = filteredItems
          .map((it) => {
            const isChecked = Boolean(checked[it.id]);
            return `
              <li class="team-check-item${isChecked ? ' is-checked' : ''}">
                <button type="button" class="team-check-btn" data-team-action="bl-check-item" data-item-id="${esc(it.id)}" ${bl.isPaused ? 'disabled' : ''}>
                  <span class="team-check-box">${isChecked ? '✓' : ''}</span>
                  <span class="team-check-text">${esc(it.text)}${it.aliases && it.aliases.length ? ` <small>(${esc(it.aliases.slice(0, 2).join(', '))})</small>` : ''}</span>
                </button>
                ${
                  isChecked
                    ? `<button type="button" class="team-undo-btn" data-team-action="bl-uncheck-item" data-item-id="${esc(it.id)}" title="Rückgängig">Rückgängig</button>`
                    : ''
                }
              </li>
            `;
          })
          .join('');

        return `
          <div class="team-stage" data-mode="bieten_liefern" data-phase="${round.phase}">
            ${ctx.renderInteractiveRoundBanner(round, {
              phaseLabel: isPost
                ? 'Nachbuchungs-Phase · In der Zeit genannte Begriffe abhaken'
                : bl.isPaused
                  ? 'PAUSIERT · Antwort in Ruhe prüfen'
                  : `Zähler-Ansicht · Ziel: ${bl.targetBid}`,
              showSubmissions: false,
            })}
            <article class="lobby-card team-counter-card">
              <div class="team-counter-head">
                <div>
                  <span class="etikett">${esc(winTeam ? winTeam.name : '')} · Ziel: ${bl.targetBid} ${esc(bl.challengeMeta.bidUnit)}</span>
                  <h3>${esc(bl.challengePrompt || '')}</h3>
                </div>
                <div class="team-counter-score">
                  <strong>${totalCount} / ${bl.targetBid}</strong>
                </div>
              </div>

              ${
                bl.isPaused
                  ? `
                    <div class="team-pause-banner" role="alert">
                      <p><strong>Timer pausiert!</strong> Prüfe die strittige Antwort unten in der Suchleiste.</p>
                      <div class="team-pause-actions">
                        <button type="button" class="knopf knopf--gruen" data-team-action="bl-pause-resume" data-verdict="valid_bonus">Gültig (+1) – Weiter</button>
                        <button type="button" class="knopf knopf--tinte" data-team-action="bl-pause-resume" data-verdict="resume">Weiter ohne +1</button>
                        <button type="button" class="knopf knopf--leise" data-team-action="bl-pause-resume" data-verdict="invalid">Ungültig – Weiter</button>
                      </div>
                    </div>
                  `
                  : ''
              }

              ${
                bl.challengeMeta.inputMode === 'checklist'
                  ? `
                    <div class="team-search-bar">
                      <input type="search" class="team-search-input" data-bl-search value="${esc(localBlSearch)}" placeholder="Suchleiste aktiv (z. B. ‚Spurs‘ → Tottenham) …" aria-label="Checkliste durchsuchen" />
                      ${
                        !isPost && !bl.isPaused
                          ? `<button type="button" class="knopf knopf--klein" data-team-action="bl-pause-toggle">Pause &amp; Prüfen</button>`
                          : ''
                      }
                    </div>
                    <ul class="team-checklist">${itemsHtml || '<li class="team-roster-empty">Kein Treffer in der Liste (nutze ggf. +1 unten).</li>'}</ul>
                  `
                  : ''
              }

              <div class="team-manual-counter-row">
                <button type="button" class="knopf knopf--haupt team-plus1-btn" data-team-action="bl-counter-inc" ${bl.isPaused ? 'disabled' : ''}>+1 Zählen</button>
                <button type="button" class="knopf knopf--klein knopf--leise" data-team-action="bl-counter-dec" ${(bl.manualBonusCount || 0) <= 0 ? 'disabled' : ''}>−1 Rückgängig</button>
                ${
                  bl.challengeMeta.inputMode !== 'checklist' && !isPost && !bl.isPaused
                    ? `<button type="button" class="knopf knopf--klein" data-team-action="bl-pause-toggle">Pause</button>`
                    : ''
                }
              </div>

              ${
                isPost
                  ? `
                    <div class="team-postcheck-footer">
                      <p>Buzzer ertönt! Neue Antworten nach Ablauf zählen nicht mehr. Prüfe ggf. letzte gültige Antworten und bestätige dann:</p>
                      <button type="button" class="knopf knopf--haupt knopf--gross" data-team-action="bl-confirm-post-check">Auswerten (${totalCount} / ${bl.targetBid})</button>
                    </div>
                  `
                  : ''
              }
            </article>
          </div>
        `;
      }

      if (round.phase === 'bl_tiebreaker' && bl.tiebreaker) {
        const tb = bl.tiebreaker;
        const canAnswer = Boolean(myTeam && tb.tiedTeamIds.includes(myTeam.id) && !tb.guessesByTeamId[myTeam.id]);
        return `
          <div class="team-stage" data-mode="bieten_liefern" data-phase="bl_tiebreaker">
            ${ctx.renderInteractiveRoundBanner(round, { phaseLabel: 'Tiebreaker-Schätzfrage (schlechteste Schätzung fliegt raus)', showSubmissions: false })}
            <article class="play-card team-card" data-mode="bieten_liefern">
              <div class="team-card__eyebrow etikett">Gleichstand! Entscheidungsschätzung</div>
              <h3 class="team-card__title">${esc(tb.question.prompt)}</h3>
              ${
                canAnswer
                  ? `
                    <div class="team-est-form">
                      <input type="text" inputmode="decimal" class="team-text-input" data-bl-est-input value="${esc(localBlEstimationDraft)}" placeholder="Schätzung (${esc(tb.question.unit)}) …" />
                      <button type="button" class="knopf knopf--haupt" data-team-action="bl-submit-tiebreaker">Einloggen</button>
                    </div>
                  `
                  : `<p class="team-wait-hint">${myTeam && tb.guessesByTeamId[myTeam.id] ? 'Eure Schätzung ist eingeloggt!' : 'Betroffene Teams schätzen gerade …'}</p>`
              }
            </article>
          </div>
        `;
      }

      if (round.phase === 'bl_finale_pingpong' && bl.finale) {
        const fin = bl.finale;
        const turnTeam = teams.find((t) => t.id === fin.turnTeamId);
        const isRef =
          (fin.refereeTeamId && myTeam && myTeam.id === fin.refereeTeamId) ||
          (!fin.refereeTeamId && (isHost || !myTeam || myTeam.id !== fin.turnTeamId));
        const filtered = (fin.items || []).filter(
          (it) => !fin.usedItemIds.includes(it.id) && TL().matchesChecklistItem(it, localBlSearch)
        );
        return `
          <div class="team-stage" data-mode="bieten_liefern" data-phase="bl_finale_pingpong">
            ${ctx.renderInteractiveRoundBanner(round, {
              phaseLabel: fin.nachziehMode
                ? `NACHZIEH-REGEL! ${turnTeam ? turnTeam.name : ''} muss noch ${fin.nachziehRemaining}× liefern!`
                : `Finale Ping-Pong · Zug: ${turnTeam ? turnTeam.name : ''}`,
              showSubmissions: false,
            })}
            <article class="play-card team-card" data-mode="bieten_liefern">
              <div class="team-card__eyebrow etikett">Top-2 Finale · Alles-oder-Nichts</div>
              <h3 class="team-card__title">${esc(fin.categoryTitle)}</h3>
              <p class="team-card__meta">${esc(fin.categoryPrompt)} ${
                fin.nachziehMode
                  ? `<br><strong>Vorteil Platz 1: Noch ${fin.nachziehRemaining} gültige Antworten am Stück nötig!</strong>`
                  : fin.leadAdvantage > 0
                    ? `<br>Vorteil Platz 1: +${fin.leadAdvantage} Nachzieh-Antwort(en) falls Platz 1 zuerst patzt.`
                    : ''
              }</p>
            </article>
            ${
              isRef
                ? `
                  <article class="lobby-card team-counter-card">
                    <div class="team-search-bar">
                      <input type="search" class="team-search-input" data-bl-search value="${esc(localBlSearch)}" placeholder="Schiedsrichter-Suche (inkl. Synonyme) …" />
                      <button type="button" class="knopf knopf--klein" data-team-action="bl-finale-pause">${fin.isPaused ? 'Weiter' : 'Pause'}</button>
                    </div>
                    <ul class="team-checklist team-checklist--compact">
                      ${filtered.slice(0, 24).map((it) => `
                        <li class="team-check-item">
                          <button type="button" class="team-check-btn" data-team-action="bl-finale-valid" data-item-id="${esc(it.id)}">
                            <span class="team-check-box">✓</span>
                            <span class="team-check-text">${esc(it.text)}</span>
                          </button>
                        </li>
                      `).join('')}
                    </ul>
                    <div class="team-manual-counter-row">
                      <button type="button" class="knopf knopf--gruen" data-team-action="bl-finale-valid-custom">Sonstiger gültiger Begriff ✓</button>
                      <button type="button" class="knopf knopf--tinte" data-team-action="bl-finale-fail">Falsch / Doppelt / Zeit ✗</button>
                    </div>
                  </article>
                `
                : `<p class="team-wait-hint">Beratet euch im Team und nennt abwechselnd eine gültige Antwort! (${fin.usedItemIds.length + fin.customAnswers.length} bisher genannt)</p>`
            }
          </div>
        `;
      }

      if (round.phase === 'reveal' && round.reveal) {
        const rev = round.reveal;
        if (rev.isFinale) {
          const wTeam = teams.find((t) => t.id === rev.winnerTeamId);
          return `
            <div class="team-stage" data-mode="bieten_liefern" data-phase="reveal">
              <article class="lobby-card tableau team-reveal-hero">
                <span class="tableau__fahne etikett">Finale entschieden!</span>
                <p class="tableau__gross">${esc(wTeam ? wTeam.name : 'Team')} gewinnt!</p>
                <p>Das Alles-oder-Nichts Ping-Pong Duell ist vorbei.</p>
              </article>
              ${ctx.renderRoundFooter(state, { isLastRound: true, nextLabel: 'Zum Sieger-Podest' })}
            </div>
          `;
        }
        if (rev.isTiebreaker && rev.tiebreakerResult) {
          const rows = rev.tiebreakerResult.ranked
            .map((r, i) => {
              const t = teams.find((tm) => tm.id === r.teamId);
              return `<li><strong>${i + 1}. ${esc(t ? t.name : r.teamId)}</strong> · Tipp: ${r.guess ?? '—'} (Abw. ${Number.isFinite(r.diff) ? r.diff : '∞'})</li>`;
            })
            .join('');
          return `
            <div class="team-stage" data-mode="bieten_liefern" data-phase="reveal">
              <article class="lobby-card tableau team-reveal-hero">
                <span class="tableau__fahne etikett">Tiebreaker aufgelöst</span>
                <p class="tableau__gross">Zielwert: ${rev.tiebreakerResult.targetValue}</p>
                <ul class="team-tb-list">${rows}</ul>
              </article>
              ${ctx.renderRoundFooter(state, { isLastRound: Boolean(rev.isMatchOver), nextLabel: rev.isMatchOver ? 'Zum Endergebnis' : 'Weiter zum Finale' })}
            </div>
          `;
        }
        const winTeam = teams.find((t) => t.id === rev.winningTeamId);
        return `
          <div class="team-stage" data-mode="bieten_liefern" data-phase="reveal">
            <article class="lobby-card tableau team-reveal-hero" data-outcome="${rev.passed ? 'winner' : 'loser'}">
              <span class="tableau__fahne etikett">${rev.passed ? 'Geschafft!' : 'Gescheitert!'}</span>
              <p class="tableau__gross">${esc(winTeam ? winTeam.name : '')} ${rev.passed ? 'liefert (+2 Pkt.)' : 'verfehlt (Gegner +1 Pkt.)'}</p>
              ${
                rev.targetValue !== null && rev.targetValue !== undefined
                  ? `<p>Richtiger Wert: <strong>${rev.targetValue}</strong> · Eure Schätzung: <strong>${bl.estimationGuess ?? '—'}</strong> (${esc(rev.sourceHint || '')})</p>`
                  : `<p>Ergebnis: <strong>${Object.keys(bl.checkedItemIds || {}).length + (Number(bl.manualBonusCount) || 0)}</strong> von ${rev.targetBid} geforderten Antworten.</p>`
              }
            </article>
            ${renderTeamDeltasCard(teams, rev.teamDeltas)}
            ${ctx.renderRoundFooter(state, {
              isLastRound: Boolean(rev.isMatchOver),
              nextLabel: rev.nextStepHint === 'finale' ? 'Zum Top-2 Finale!' : rev.nextStepHint === 'tiebreaker' ? 'Zur Tiebreaker-Schätzung' : rev.isMatchOver ? 'Zum Endergebnis' : 'Nächste Runde starten',
            })}
          </div>
        `;
      }

      return '';
    }

    /* ---------- MODE 2 UI: FUNKKONTAKT ---------- */

    function renderFunkkontaktStage(state, round) {
      const fk = round.fk;
      const teams = getTeams(state);
      const meId = ctx.getProfile().id;
      const myTeam = getPlayerTeam(state, meId);
      const now = ctx.getHostNow();

      // Fragment ggf. anfordern
      if (
        (round.phase === 'fk_play' || (round.phase === 'fk_finale_3stage' && myTeam && fk.top2TeamIds.includes(myTeam.id))) &&
        myTeam
      ) {
        const myStIdx = round.phase === 'fk_finale_3stage' ? Math.min(2, fk.teamStates[myTeam.id]?.stageIndex || 0) : 0;
        if (!localFkFragment || localFkFragment.roundIndex !== round.roundIndex || localFkFragment.stageIndex !== myStIdx) {
          const rk = `${round.roundIndex}:${myStIdx}:${meId}`;
          if (localFkReqKey !== rk && ctx.getSession()) {
            localFkReqKey = rk;
            ctx.getSession().sendRoundAction(round.roundIndex, 'fk_request_fragment');
          }
        }
      }

      // Director-Daten für ausgeschiedene Teams im Finale anfordern
      if (round.phase === 'fk_finale_3stage' && (!myTeam || !fk.top2TeamIds.includes(myTeam.id))) {
        if (!localFkDirectorData || localFkDirectorData.roundIndex !== round.roundIndex) {
          const drk = `${round.roundIndex}:dir:${meId}`;
          if (localFkDirectorReqKey !== drk && ctx.getSession()) {
            localFkDirectorReqKey = drk;
            ctx.getSession().sendRoundAction(round.roundIndex, 'fk_request_director');
          }
        }
        return renderFkDirectorScreen(state, round);
      }

      if (round.phase === 'fk_play' || round.phase === 'fk_finale_3stage') {
        const isFinale = round.phase === 'fk_finale_3stage';
        const tState = myTeam ? fk.teamStates[myTeam.id] : null;
        const lockedMs = tState && tState.lockedUntil ? Math.max(0, tState.lockedUntil - now) : 0;
        const isLocked = lockedMs > 0;
        const isElim = Boolean(tState && tState.eliminated);
        const isSolved = Boolean(tState && (tState.solved || (isFinale && tState.stageIndex >= 3)));
        const isBluffed = Boolean(tState && tState.bluffed);

        const triggerTeam = fk.countdownTriggeredByTeamId ? teams.find((t) => t.id === fk.countdownTriggeredByTeamId) : null;
        const bannerLabel = fk.countdownEndsAt
          ? `${triggerTeam ? triggerTeam.name : 'Ein Team'} hat eingeloggt – noch 30 Sek.!`
          : isFinale && fk.leadCountdownEndsAt
            ? `Vorsprungs-Countdown! Platz 1 muss jetzt finishen!`
            : isFinale
              ? `Finale · 3-Stufen-Bombe (Stufe ${Math.min(3, (tState?.stageIndex || 0) + 1)}/3)`
              : fk.syncMode === 'sequential'
                ? `Nacheinander · Aktiv: ${(teams.find((t) => t.id === fk.activeSeqTeamId) || {}).name || ''}`
                : 'Halbwissen · Alle Teams gleichzeitig';

        const puz = localFkFragment && localFkFragment.puzzle;
        const isSeqWaiting = !isFinale && fk.syncMode === 'sequential' && myTeam && fk.activeSeqTeamId !== myTeam.id;

        const teamProgressPills = teams
          .filter((t) => !isFinale || fk.top2TeamIds.includes(t.id))
          .map((t) => {
            const st = fk.teamStates[t.id] || {};
            const txt = isFinale
              ? st.finishedAt
                ? 'FERTIG!'
                : `Stufe ${Math.min(3, (st.stageIndex || 0) + 1)}/3`
              : st.solved
                ? 'Eingeloggt!'
                : st.bluffed
                  ? 'Eingeloggt!'
                  : st.eliminated
                    ? 'Raus'
                    : 'Rätselt …';
            return `<span class="team-fk-status-pill" data-player-color="${esc(t.color)}"><b>${esc(t.name)}</b>: ${esc(txt)}</span>`;
          })
          .join('');

        return `
          <div class="team-stage" data-mode="funkkontakt" data-phase="${round.phase}">
            ${ctx.renderInteractiveRoundBanner(round, { phaseLabel: bannerLabel, showSubmissions: false })}
            <div class="team-fk-status-bar">${teamProgressPills}</div>
            ${
              isSeqWaiting
                ? `<article class="lobby-card tableau"><span class="tableau__fahne etikett">Warten</span><p class="tableau__gross">Anderes Team ist dran.</p><p>Euer Durchgang startet direkt danach auf Bestzeit!</p></article>`
                : !puz
                  ? `<article class="lobby-card tableau"><span class="tableau__fahne etikett">Funkverbindung</span><p>Lade dein geheimes Fragment …</p></article>`
                  : renderFkPuzzleCard(puz, tState, {
                      isLocked,
                      lockedSec: Math.ceil(lockedMs / 1000),
                      isElim,
                      isSolved,
                      isBluffed,
                      isFinale,
                      myTeam,
                      fk,
                      now,
                    })
            }
          </div>
        `;
      }

      if (round.phase === 'reveal' && round.reveal) {
        const rev = round.reveal;
        if (rev.isFinale) {
          const wTeam = teams.find((t) => t.id === rev.winnerTeamId);
          return `
            <div class="team-stage" data-mode="funkkontakt" data-phase="reveal">
              <article class="lobby-card tableau team-reveal-hero">
                <span class="tableau__fahne etikett">3-Stufen-Bombe entschärft!</span>
                <p class="tableau__gross">${esc(wTeam ? wTeam.name : '')} gewinnt!</p>
              </article>
              ${ctx.renderRoundFooter(state, { isLastRound: true, nextLabel: 'Zum Endergebnis' })}
            </div>
          `;
        }
        const bluffer = rev.blufferId ? teams.find((t) => t.id === rev.blufferId) : null;
        return `
          <div class="team-stage" data-mode="funkkontakt" data-phase="reveal">
            <article class="lobby-card tableau team-reveal-hero">
              <span class="tableau__fahne etikett">${
                rev.outcomeType === 'bluff_success'
                  ? 'Bluff erfolgreich!'
                  : rev.outcomeType === 'bluff_busted'
                    ? 'Bluff aufgeflogen!'
                    : 'Rätsel aufgelöst'
              }</span>
              <p class="tableau__gross">Lösung: ${esc(rev.solutionDisplay || '—')}</p>
              <p>${esc(rev.solutionHint || '')}${bluffer ? ` · Bluff von ${esc(bluffer.name)}.` : ''}</p>
            </article>
            ${renderTeamDeltasCard(teams, rev.teamDeltas)}
            ${ctx.renderRoundFooter(state, {
              isLastRound: false,
              nextLabel: (state.game.teamData?.roundsPlayed || 0) >= (getTeamSettings(state).funkkontakt.roundCount || 6)
                ? 'Zum Top-2 Finale!'
                : 'Nächstes Rätsel starten',
            })}
          </div>
        `;
      }

      return '';
    }

    function renderFkPuzzleCard(puz, tState, info) {
      let fragBody = '';
      if (puz.type === 'zerrissener_auftrag') {
        fragBody = `
          <div class="team-fk-fragments">
            ${(puz.myFragments || []).map((txt, i) => `<div class="team-fk-frag"><span class="etikett">Dein Fragment ${i + 1}</span><p>${esc(txt)}</p></div>`).join('')}
          </div>
        `;
      } else if (puz.type === 'matrix_bombe') {
        fragBody = `
          <div class="team-fk-fragments">
            ${
              puz.grid
                ? `<div class="team-fk-frag">
                    <span class="etikett">Dein 3×3-Feld (Start markiert)</span>
                    <div class="team-matrix-grid">
                      ${puz.grid
                        .map((row, r) =>
                          row
                            .map((cell, c) => `<span class="team-matrix-cell${r === puz.startRow && c === puz.startCol ? ' is-start' : ''}">${esc(cell)}</span>`)
                            .join('')
                        )
                        .join('')}
                    </div>
                  </div>`
                : ''
            }
            ${
              puz.moves
                ? `<div class="team-fk-frag"><span class="etikett">Deine Bewegungs-Befehle</span><p class="team-fk-moves">${puz.moves.map((m, i) => `<span>${i + 1}. ${esc(m)}</span>`).join(' → ')}</p></div>`
                : ''
            }
            ${
              puz.twistRule
                ? `<div class="team-fk-frag is-twist"><span class="etikett">Deine Twist-Sonderregel</span><p><strong>${esc(puz.twistRule)}</strong></p></div>`
                : ''
            }
          </div>
        `;
      } else if (puz.type === 'logik_kette') {
        if (localFkLogikOrder.length !== (puz.items || []).length && puz.items) {
          localFkLogikOrder = puz.items.map((it) => it.id);
        }
        const itemsById = {};
        (puz.items || []).forEach((it) => { itemsById[it.id] = it; });
        fragBody = `
          <div class="team-fk-fragments">
            ${(puz.myClues || []).map((cl) => `<div class="team-fk-frag"><span class="etikett">Deine Teil-Regel</span><p>${esc(cl)}</p></div>`).join('')}
          </div>
          <div class="team-fk-logik-sort">
            <span class="etikett">Eure Reihenfolge (1 bis 4)</span>
            <ol class="team-logik-list">
              ${localFkLogikOrder
                .map((id, idx) => {
                  const it = itemsById[id] || { id, label: id, emoji: '' };
                  return `
                    <li class="team-logik-item">
                      <span class="team-logik-pos">${idx + 1}.</span>
                      <span class="team-logik-label">${esc(it.emoji || '')} ${esc(it.label)}</span>
                      <div class="team-logik-arrows">
                        <button type="button" class="knopf knopf--klein knopf--leise" data-team-action="fk-logik-move" data-idx="${idx}" data-dir="-1" ${idx === 0 ? 'disabled' : ''}>↑</button>
                        <button type="button" class="knopf knopf--klein knopf--leise" data-team-action="fk-logik-move" data-idx="${idx}" data-dir="1" ${idx === localFkLogikOrder.length - 1 ? 'disabled' : ''}>↓</button>
                      </div>
                    </li>
                  `;
                })
                .join('')}
            </ol>
          </div>
        `;
      } else if (puz.type === 'blindes_labyrinth') {
        const rows = puz.rows || 5;
        const cols = puz.cols || 5;
        const pos = (tState && tState.mazePos) || puz.start || [0, 0];
        const seesMap = Boolean(puz.walls || puz.traps || puz.oneWay || puz.teleporters);
        let gridHtml = '';
        if (seesMap) {
          const cells = [];
          for (let r = 0; r < rows; r += 1) {
            for (let c = 0; c < cols; c += 1) {
              const isPos = pos[0] === r && pos[1] === c;
              const isGoal = puz.goal && puz.goal[0] === r && puz.goal[1] === c;
              const isWall = (puz.walls || []).some((w) => w[0] === r && w[1] === c);
              const isTrap = (puz.traps || []).some((t) => t[0] === r && t[1] === c);
              const ow = (puz.oneWay || []).find((o) => o.row === r && o.col === c);
              const tp = (puz.teleporters || []).find((t) => (t.a[0] === r && t.a[1] === c) || (t.b[0] === r && t.b[1] === c));
              const owArrow = ow ? { up: '↑', down: '↓', left: '←', right: '→' }[ow.dir] : '';
              cells.push(`<div class="team-maze-cell${isWall ? ' is-wall' : ''}${isTrap ? ' is-trap' : ''}${isGoal ? ' is-goal' : ''}${isPos ? ' is-player' : ''}">${
                isPos ? '●' : isGoal ? '★' : isWall ? '■' : isTrap ? '⚠' : tp ? '🌀' : owArrow || ''
              }</div>`);
            }
          }
          gridHtml = `
            <div class="team-maze-wrap">
              <span class="etikett">${puz.walls ? 'Navigator: Wände & Ziel' : ''}${puz.walls && (puz.traps || puz.oneWay || puz.teleporters) ? ' · ' : ''}${puz.traps || puz.oneWay || puz.teleporters ? 'Sensor: Fallen / Schleusen / Teleporter' : ''}</span>
              <div class="team-maze-grid" style="--cols:${cols}">${cells.join('')}</div>
            </div>
          `;
        }
        const dpadHtml = puz.hasControls
          ? `
            <div class="team-maze-dpad">
              <span class="etikett">Pilot: Steuerung (ohne Sicht!)</span>
              <div class="team-dpad-grid">
                <span></span><button type="button" class="knopf" data-team-action="fk-maze-move" data-dir="up" ${info.isLocked || info.isElim || info.isSolved || info.isBluffed ? 'disabled' : ''}>▲</button><span></span>
                <button type="button" class="knopf" data-team-action="fk-maze-move" data-dir="left" ${info.isLocked || info.isElim || info.isSolved || info.isBluffed ? 'disabled' : ''}>◀</button>
                <span class="team-dpad-pos">${pos[0]},${pos[1]}</span>
                <button type="button" class="knopf" data-team-action="fk-maze-move" data-dir="right" ${info.isLocked || info.isElim || info.isSolved || info.isBluffed ? 'disabled' : ''}>▶</button>
                <span></span><button type="button" class="knopf" data-team-action="fk-maze-move" data-dir="down" ${info.isLocked || info.isElim || info.isSolved || info.isBluffed ? 'disabled' : ''}>▼</button><span></span>
              </div>
              <p class="team-maze-log">${esc((tState && tState.mazeLog && tState.mazeLog[tState.mazeLog.length - 1]) || 'Bereit für Navigation …')}</p>
            </div>
          `
          : '';
        fragBody = `<div class="team-maze-layout">${gridHtml}${dpadHtml}</div>`;
      }

      const inputDisabled = info.isLocked || info.isElim || info.isSolved || info.isBluffed;
      const canSubmit = puz.type !== 'blindes_labyrinth' && !inputDisabled;
      const bluffUnlocked = info.now >= (info.fk.bluffUnlockAt || 0);
      const bluffRemSec = Math.max(0, Math.ceil(((info.fk.bluffUnlockAt || 0) - info.now) / 1000));

      return `
        <article class="play-card team-card" data-mode="funkkontakt">
          <div class="team-card__eyebrow etikett">${esc(puz.title)} · ${
            puz.type === 'zerrissener_auftrag'
              ? 'Zerrissener Auftrag'
              : puz.type === 'matrix_bombe'
                ? '3×3-Matrix'
                : puz.type === 'logik_kette'
                  ? 'Logik-Kette'
                  : 'Blindes Labyrinth'
          }</div>
          <h3 class="team-card__title">${esc(puz.prompt)}</h3>
          ${fragBody}
          ${
            info.isElim
              ? '<p class="team-alert-box is-error">2. Fehler in dieser Runde – euer Team ist für diese Runde raus.</p>'
              : info.isSolved
                ? '<p class="team-alert-box is-success">Gelöst! Warte auf den Ablauf der verbleibenden Zeit …</p>'
                : info.isBluffed
                  ? '<p class="team-alert-box is-warn">Bluff ausgelöst! Die anderen Teams haben noch 30 Sekunden. Ihr dürft nicht mehr einloggen.</p>'
                  : info.isLocked
                    ? `<p class="team-alert-box is-error">Falsch! Anti-Spam-Sperre: <strong data-fk-lock-readout data-lock-until="${tState.lockedUntil}">${info.lockedSec}s</strong></p>`
                    : ''
          }
          ${
            canSubmit
              ? `
                <div class="team-fk-submit-row">
                  ${
                    puz.type !== 'logik_kette'
                      ? `<input type="text" class="team-text-input" data-fk-answer-input value="${esc(localFkAnswerDraft)}" placeholder="Eure Lösung eingeben …" />`
                      : ''
                  }
                  <button type="button" class="knopf knopf--haupt" data-team-action="fk-submit-answer">Lösung einloggen</button>
                </div>
              `
              : ''
          }
          ${
            !info.isFinale && info.fk.syncMode !== 'sequential' && !info.fk.countdownEndsAt && !inputDisabled
              ? `
                <div class="team-fk-bluff-row">
                  <button type="button" class="knopf knopf--klein" data-team-action="fk-trigger-bluff" data-fk-bluff-btn ${
                    bluffUnlocked && info.myTeam && (info.myTeam.bluffsLeft || 0) > 0 ? '' : 'disabled'
                  }>
                    ${
                      !bluffUnlocked
                        ? `Bluff bereit in ${bluffRemSec}s`
                        : `Bluff auslösen! (${info.myTeam ? info.myTeam.bluffsLeft : 0} übrig)`
                    }
                  </button>
                </div>
              `
              : ''
          }
        </article>
      `;
    }

    function renderFkDirectorScreen(state, round) {
      const fk = round.fk;
      const teams = getTeams(state);
      const tRows = fk.top2TeamIds
        .map((tid) => {
          const t = teams.find((tm) => tm.id === tid);
          const st = fk.teamStates[tid] || {};
          return `<div class="team-director-row" data-player-color="${esc(t ? t.color : 'coral')}"><strong>${esc(t ? t.name : tid)}</strong><span>Stufe ${Math.min(3, (st.stageIndex || 0) + 1)} / 3${st.finishedAt ? ' · IM ZIEL!' : ''}</span></div>`;
        })
        .join('');
      const puzzlesHtml = (localFkDirectorData && localFkDirectorData.stagePuzzles || [])
        .map((p, idx) => `<li><strong>Stufe ${idx + 1} (${esc(p.title)}):</strong> ${esc(p.prompt)} → <em>Lösung: ${esc(p.answer)}</em></li>`)
        .join('');
      return `
        <div class="team-stage" data-mode="funkkontakt" data-phase="fk_finale_3stage">
          ${ctx.renderInteractiveRoundBanner(round, { phaseLabel: 'Regie-Screen · Finale der Top 2', showSubmissions: false })}
          <article class="lobby-card team-director-card">
            <span class="etikett">Live-Regie für ausgeschiedene Teams</span>
            <h3>Die 3-Stufen-Bombe</h3>
            <div class="team-director-teams">${tRows}</div>
            <ol class="team-director-solutions">${puzzlesHtml || '<li>Lade Lösungen …</li>'}</ol>
          </article>
        </div>
      `;
    }

    /* ---------- MODE 3 UI: CHIP-RANKING-OLYMPIADE ---------- */

    function renderChipRankingStage(state, round) {
      const cr = round.cr;
      const teams = getTeams(state);
      const meId = ctx.getProfile().id;
      const myTeam = getPlayerTeam(state, meId) || teams[0];
      const opponents = teams.filter((t) => t.id !== myTeam.id);

      if (round.phase === 'cr_finale') {
        return renderCrFinaleStage(state, round, teams, myTeam);
      }

      const pokerTableHtml = renderPokerTable(state, round, teams, myTeam, opponents);

      if (round.phase === 'cr_betting') {
        const myBidderId = cr.bidderByTeamId[myTeam.id];
        const iAmBidder = myBidderId === meId || ctx.isHost();
        const alreadyBet = (cr.betSubmittedTeamIds || []).includes(myTeam.id);
        const maxChips = Math.max(0, Number(myTeam.chips) || 0);
        const isZeroComeback = maxChips === 0;
        if (isZeroComeback) localCrBetAmount = 1;
        else localCrBetAmount = Math.max(1, Math.min(maxChips, localCrBetAmount || 1));

        return `
          <div class="team-stage" data-mode="chip_ranking" data-phase="cr_betting">
            ${ctx.renderInteractiveRoundBanner(round, { phaseLabel: 'Wett-Phase am Pokertisch', showSubmissions: true })}
            ${pokerTableHtml}
            ${
              alreadyBet
                ? `<div class="lobby-card tableau"><span class="tableau__fahne etikett">Wette platziert</span><p class="tableau__gross">Chips liegen auf dem Tisch.</p><p>Warte auf die anderen Bieter …</p></div>`
                : iAmBidder
                  ? `
                    <article class="lobby-card team-poker-bet-box">
                      <div class="team-poker-bet-row">
                        <div>
                          <span class="etikett">Getippte Platzierung (${esc(myTeam.name)})</span>
                          <div class="team-rank-pick-row">
                            ${[1, 2, 3].map((r) => `<button type="button" class="wahl${localCrBetRank === r ? ' is-active' : ''}" aria-pressed="${localCrBetRank === r}" data-team-action="cr-pick-rank" data-rank="${r}">${r}. Platz</button>`).join('')}
                          </div>
                        </div>
                        <div>
                          <span class="etikett">${isZeroComeback ? '0-Chip-Comeback-Regel' : `Chip-Einsatz (max. ${maxChips})`}</span>
                          ${
                            isZeroComeback
                              ? `<p class="team-comeback-note">Ihr habt <strong>0 Chips</strong> – setzt euren <strong>1 Comeback-Chip</strong>!</p>`
                              : `<div class="team-chip-bet-picker">
                                  <input type="range" class="lobby-timer-range" data-cr-bet-range min="1" max="${maxChips}" value="${localCrBetAmount}" />
                                  <strong class="team-chip-bet-val">${localCrBetAmount} ${localCrBetAmount === 1 ? 'Chip' : 'Chips'}</strong>
                                </div>`
                          }
                        </div>
                      </div>
                      <button type="button" class="knopf knopf--haupt" data-team-action="cr-submit-bet">Chips &amp; Karte setzen</button>
                    </article>
                  `
                  : `<p class="team-wait-hint">${esc((ctx.findPlayerForDisplay(state, myBidderId) || {}).name || 'Euer Bieter')} setzt gerade eure Chips und Platzierung …</p>`
            }
          </div>
        `;
      }

      if (round.phase === 'cr_table_reveal') {
        return `
          <div class="team-stage" data-mode="chip_ranking" data-phase="cr_table_reveal">
            ${ctx.renderInteractiveRoundBanner(round, { phaseLabel: 'Alle Einsätze liegen offen – Challenge startet gleich!', showSubmissions: false })}
            ${pokerTableHtml}
          </div>
        `;
      }

      if (round.phase === 'cr_challenge') {
        const ch = cr.challenge;
        const alreadySubmitted = (cr.playerSubmittedIds || []).includes(meId);
        return `
          <div class="team-stage" data-mode="chip_ranking" data-phase="cr_challenge">
            ${ctx.renderInteractiveRoundBanner(round, { phaseLabel: `Challenge läuft: ${ch.title}`, showSubmissions: true })}
            ${renderCrMiniGameHtml(round, ch, alreadySubmitted)}
          </div>
        `;
      }

      if (round.phase === 'reveal' && round.reveal && round.reveal.isFinale) {
        return renderCrFinaleReveal(state, round, teams);
      }

      if (round.phase === 'reveal' && round.reveal) {
        const rev = round.reveal;
        const rankRows = (rev.ranking || [])
          .map((entry) => {
            const t = teams.find((tm) => tm.id === entry.teamId);
            const pay = rev.payout && rev.payout.byTeamId && rev.payout.byTeamId[entry.teamId];
            return `
              <li class="team-showdown-row" data-player-color="${esc(t ? t.color : 'coral')}" data-outcome="${pay ? pay.outcome : ''}">
                <span class="team-showdown-rank">${entry.rank}.</span>
                <strong>${esc(t ? t.name : entry.teamId)}</strong>
                <span class="team-showdown-metric">${esc(entry.displayMetric)}</span>
                <span class="team-showdown-bet">Tipp: ${pay ? `${pay.predictedRank}.` : '—'} · Einsatz: ${pay ? (pay.isComebackBet ? 'Comeback' : pay.bet) : 0}</span>
                <span class="chip${pay && pay.chipsDelta < 0 ? ' chip--minus' : ''}">${
                  !pay ? '0' : pay.chipsDelta > 0 ? `+${pay.chipsDelta} Verdoppelt!` : pay.chipsDelta < 0 ? `−${Math.abs(pay.chipsDelta)}` : pay.isCorrect ? '0 (zurück)' : '0'
                }</span>
              </li>
            `;
          })
          .join('');

        const solutionHtml = renderCrSolutionBox(round, teams);
        const totalRounds = (getTeamSettings(state).chipRanking.roundCount) || 6;
        const isGoingFinale = (state.game.teamData?.roundsPlayed || 0) >= totalRounds;
        return `
          <div class="team-stage" data-mode="chip_ranking" data-phase="reveal">
            ${pokerTableHtml}
            ${solutionHtml}
            <article class="lobby-card team-showdown-card">
              <span class="etikett">Showdown &amp; Auszahlung</span>
              <ol class="team-showdown-list">${rankRows}</ol>
            </article>
            ${ctx.renderRoundFooter(state, {
              isLastRound: false,
              nextLabel: isGoingFinale ? 'Zum Finale („Chips = Versuche“)!' : 'Nächste Poker-Runde',
            })}
          </div>
        `;
      }

      return '';
    }

    function renderCrSolutionBox(round, teams) {
      const sol = round && round.reveal && round.reveal.solution;
      if (!sol) return '';
      const roundKey = `${round.roundIndex}:${round.cr && round.cr.challenge ? round.cr.challenge.id : ''}`;
      if (localCrExpandedQuizRoundKey !== roundKey) {
        localCrExpandedQuizRoundKey = roundKey;
        localCrExpandedQuizIdx = null;
      }

      let bodyHtml = '';
      if (sol.gameType === 'blitz_quiz' && Array.isArray(sol.statements)) {
        const pillsHtml = sol.statements
          .map((st, idx) => {
            const isOpen = localCrExpandedQuizIdx === idx;
            return `
              <button
                type="button"
                class="team-quiz-sol-pill ${st.answer ? 'is-true' : 'is-false'}${isOpen ? ' is-open' : ''}"
                data-team-action="cr-quiz-reveal-toggle"
                data-idx="${idx}"
                aria-expanded="${isOpen ? 'true' : 'false'}"
              >
                <span class="team-quiz-sol-pill__num">${idx + 1}</span>
                <span>${st.answer ? 'Richtig ✓' : 'Falsch ✗'}</span>
              </button>
            `;
          })
          .join('');
        const openStmt =
          localCrExpandedQuizIdx !== null && sol.statements[localCrExpandedQuizIdx]
            ? sol.statements[localCrExpandedQuizIdx]
            : null;
        bodyHtml = `
          <p class="team-sol-hint">Tippe auf eine Nummer, um die Aussage noch einmal nachzulesen:</p>
          <div class="team-quiz-sol-pills">${pillsHtml}</div>
          ${
            openStmt
              ? `<div class="team-quiz-sol-detail ${openStmt.answer ? 'is-true' : 'is-false'}">
                  <span class="etikett">Aussage ${localCrExpandedQuizIdx + 1} · ${openStmt.answer ? 'Richtig ✓' : 'Falsch ✗'}</span>
                  <p>${esc(openStmt.text)}</p>
                </div>`
              : ''
          }
        `;
      } else if (sol.gameType === 'sortier_sprint' && Array.isArray(sol.orderedLabels)) {
        bodyHtml = `
          <ol class="team-sort-sol-list">
            ${sol.orderedLabels.map((lbl, idx) => `<li><span class="team-sort-sol-num">${idx + 1}.</span> ${esc(lbl)}</li>`).join('')}
          </ol>
        `;
      } else if (sol.gameType === 'gedaechtnis_muster') {
        const size = sol.gridSize || 4;
        const pat = sol.pattern || [];
        const cells = [];
        for (let i = 0; i < size * size; i += 1) {
          cells.push(`<span class="team-mem-mini-cell${pat.includes(i) ? ' is-lit' : ''}"></span>`);
        }
        bodyHtml = `
          <div class="team-mem-mini-wrap">
            <div class="team-mem-mini-grid" style="--cols:${size}">${cells.join('')}</div>
            <span class="team-sol-hint">Gesuchtes Muster (${pat.length} Felder)</span>
          </div>
        `;
      } else if (sol.gameType === 'geo_pin') {
        const tx = sol.targetX ?? 180;
        const ty = sol.targetY ?? 75;
        const teamPins = Array.isArray(sol.teamPins) ? sol.teamPins : [];
        const linesSvg = teamPins
          .map((p) => {
            const t = teams.find((tm) => tm.id === p.teamId);
            return `<line x1="${p.x}" y1="${p.y}" x2="${tx}" y2="${ty}" class="team-geo-line" data-player-color="${esc(t ? t.color : 'coral')}"/>`;
          })
          .join('');
        const pinsSvg = teamPins
          .map((p) => {
            const t = teams.find((tm) => tm.id === p.teamId);
            return `<circle cx="${p.x}" cy="${p.y}" r="3.4" class="team-geo-team-pin" data-player-color="${esc(t ? t.color : 'coral')}"/>`;
          })
          .join('');
        const legendHtml = teamPins
          .map((p) => {
            const t = teams.find((tm) => tm.id === p.teamId);
            return `<span class="team-geo-legend-item" data-player-color="${esc(t ? t.color : 'coral')}"><i></i>${esc(t ? t.name : p.teamId)}${typeof p.km === 'number' ? ` (${formatGeoKm(p.km)})` : ''}</span>`;
          })
          .join('');
        bodyHtml = `
          <p class="team-sol-value">Zielort: <strong>${esc(sol.targetName)}</strong></p>
          <div class="team-geo-map-wrap is-reveal">
            <div class="team-geo-hit is-readonly">
              <svg viewBox="0 0 ${GEO_VIEWBOX_W} ${GEO_VIEWBOX_H}" class="team-geo-svg">
                ${WORLD_MAP_SVG_PATHS}
                ${linesSvg}
                ${pinsSvg}
                <circle cx="${tx}" cy="${ty}" r="5.5" class="team-geo-target-ring"/>
                <circle cx="${tx}" cy="${ty}" r="2.6" class="team-geo-target"/>
              </svg>
            </div>
          </div>
          ${legendHtml ? `<div class="team-geo-legend"><span class="team-geo-legend-item is-target"><i></i>${esc(sol.targetName)}</span>${legendHtml}</div>` : ''}
        `;
      } else if (sol.gameType === 'reaktions_stopper') {
        const tPct = sol.targetPct || 50;
        const stopsSvg = (sol.teamStops || [])
          .map((s) => {
            const t = teams.find((tm) => tm.id === s.teamId);
            return `<span class="team-stopper-sol-dot" data-player-color="${esc(t ? t.color : 'coral')}" style="left:${s.pct}%" title="${esc(t ? t.name : '')}: ${s.pct}%"></span>`;
          })
          .join('');
        bodyHtml = `
          <p class="team-sol-value"><strong>${esc(sol.label)}</strong></p>
          <div class="team-stopper-track is-mini">
            <span class="team-stopper-target" style="left:${tPct}%"></span>
            ${stopsSvg}
          </div>
        `;
      } else if (sol.label) {
        bodyHtml = `<p class="team-sol-value"><strong>${esc(sol.label)}</strong></p>`;
      }

      if (!bodyHtml) return '';
      return `
        <article class="lobby-card team-solution-card">
          <span class="etikett">Richtige Lösung</span>
          ${bodyHtml}
        </article>
      `;
    }

    function clearCrFinaleRevealTimers() {
      localCrFinaleRevealTimers.forEach((id) => root.clearTimeout(id));
      localCrFinaleRevealTimers = [];
    }

    function ensureCrFinaleRevealInit(round) {
      const key = `fin:${round.roundIndex}:${round.resolvedAt || 0}`;
      if (localCrFinaleRevealKey === key) return;
      clearCrFinaleRevealTimers();
      localCrFinaleRevealKey = key;
      localCrFinaleRevealStep = 1;
      const t1 = root.setTimeout(() => {
        if (localCrFinaleRevealKey === key && localCrFinaleRevealStep < 2) {
          localCrFinaleRevealStep = 2;
          playSoundKind('stein', 1.0);
          ctx.requestRender();
        }
      }, 1700);
      const t2 = root.setTimeout(() => {
        if (localCrFinaleRevealKey === key && localCrFinaleRevealStep < 3) {
          localCrFinaleRevealStep = 3;
          playSoundKind('krone', 1.15);
          ctx.requestRender();
        }
      }, 3600);
      localCrFinaleRevealTimers.push(t1, t2);
    }

    function renderCrFinaleReveal(state, round, teams) {
      ensureCrFinaleRevealInit(round);
      const rev = round.reveal || {};
      const fSol = rev.finaleSolution || {};
      const standings = Array.isArray(rev.standings) ? rev.standings : [];
      const step = localCrFinaleRevealStep;
      const winner = teams.find((t) => t.id === rev.winnerTeamId) || (standings[0] && teams.find((t) => t.id === standings[0].teamId));

      // Für Stufe 2 zeigen wir die Teams in neutraler Tisch-Reihenfolge, damit der Sieger noch nicht gespoilert wird!
      const neutralOrder = teams
        .map((t) => ({ team: t, entry: standings.find((s) => s.teamId === t.id) }))
        .filter((x) => x.entry);

      let geoMapHtml = '';
      if (fSol.variant === 'geo_dart' && typeof fSol.targetX === 'number' && typeof fSol.targetY === 'number') {
        const tx = fSol.targetX;
        const ty = fSol.targetY;
        const teamPins = step >= 2 ? standings.filter((s) => typeof s.x === 'number' && typeof s.y === 'number') : [];
        const linesSvg =
          step >= 3
            ? teamPins
                .map((s) => {
                  const t = teams.find((tm) => tm.id === s.teamId);
                  return `<line x1="${s.x}" y1="${s.y}" x2="${tx}" y2="${ty}" class="team-geo-line" data-player-color="${esc(t ? t.color : 'coral')}"/>`;
                })
                .join('')
            : '';
        const pinsSvg = teamPins
          .map((s) => {
            const t = teams.find((tm) => tm.id === s.teamId);
            return `<circle cx="${s.x}" cy="${s.y}" r="3.6" class="team-geo-team-pin" data-player-color="${esc(t ? t.color : 'coral')}"/>`;
          })
          .join('');
        geoMapHtml = `
          <div class="team-geo-map-wrap is-reveal">
            <div class="team-geo-hit is-readonly">
              <svg viewBox="0 0 ${GEO_VIEWBOX_W} ${GEO_VIEWBOX_H}" class="team-geo-svg">
                ${WORLD_MAP_SVG_PATHS}
                ${linesSvg}
                ${pinsSvg}
                <circle cx="${tx}" cy="${ty}" r="6" class="team-geo-target-ring"/>
                <circle cx="${tx}" cy="${ty}" r="2.8" class="team-geo-target"/>
              </svg>
            </div>
          </div>
        `;
      }

      const stage2Html =
        step >= 2
          ? `
            <div class="team-finale-reveal-block is-entering">
              <span class="etikett">Beste Versuche der Teams</span>
              <ul class="team-finale-best-list">
                ${neutralOrder
                  .map(
                    ({ team, entry }) => `
                      <li class="team-finale-best-row" data-player-color="${esc(team.color)}">
                        <span class="team-badge is-sm" data-player-color="${esc(team.color)}">${esc(team.badge)}</span>
                        <strong>${esc(team.name)}</strong>
                        <span class="team-finale-best-val">${esc(entry.bestValueLabel)}</span>
                      </li>
                    `
                  )
                  .join('')}
              </ul>
            </div>
          `
          : '';

      const stage3Html =
        step >= 3
          ? `
            <div class="team-finale-reveal-block is-entering">
              <span class="etikett">Wie nah war wer dran? · Endstand</span>
              <ol class="team-showdown-list">
                ${standings
                  .map((entry) => {
                    const t = teams.find((tm) => tm.id === entry.teamId);
                    const isWin = entry.rank === 1;
                    return `
                      <li class="team-showdown-row${isWin ? ' is-finale-winner' : ''}" data-player-color="${esc(t ? t.color : 'coral')}">
                        <span class="team-showdown-rank">${isWin ? '🏆' : `${entry.rank}.`}</span>
                        <strong>${esc(t ? t.name : entry.teamId)}</strong>
                        <span class="team-showdown-bet">Bester Versuch: ${esc(entry.bestValueLabel)}</span>
                        <span class="team-showdown-metric">${esc(entry.distanceLabel)}</span>
                      </li>
                    `;
                  })
                  .join('')}
              </ol>
              ${
                winner
                  ? `<div class="team-finale-champion" data-player-color="${esc(winner.color)}">
                      <span class="etikett">Wettbüro-Champion</span>
                      <strong>${esc(winner.name)} gewinnt das Finale!</strong>
                    </div>`
                  : ''
              }
            </div>
          `
          : '';

      return `
        <div class="team-stage" data-mode="chip_ranking" data-phase="reveal">
          <article class="lobby-card team-finale-reveal-card">
            <header class="team-finale-reveal-head">
              <span class="etikett">${esc(fSol.label || 'Finale · Auflösung')}</span>
              ${fSol.prompt ? `<p class="team-finale-reveal-prompt">${esc(fSol.prompt)}</p>` : ''}
            </header>

            <div class="team-finale-reveal-target">
              <span class="etikett">${esc(fSol.targetLabel || 'Richtige Lösung')}</span>
              <strong class="team-finale-reveal-answer">${esc(fSol.targetValueText || '—')}</strong>
            </div>

            ${geoMapHtml}
            ${stage2Html}
            ${stage3Html}

            ${
              step < 3
                ? `<div class="team-finale-reveal-controls">
                    <span class="team-sol-hint">Auflösung Schritt ${step} / 3 …</span>
                    <button type="button" class="knopf knopf--klein knopf--leise" data-team-action="cr-finale-reveal-next">${step === 1 ? 'Beste Versuche zeigen →' : 'Sieger aufdecken →'}</button>
                  </div>`
                : ''
            }
          </article>
          ${
            step >= 3
              ? ctx.renderRoundFooter(state, {
                  isLastRound: true,
                  nextLabel: 'Zum Endscreen',
                })
              : ''
          }
        </div>
      `;
    }

    function renderPokerTable(state, round, teams, myTeam, opponents) {
      const cr = round.cr;
      const isShowdown = round.phase === 'reveal' && cr.showdown;
      const showBets = round.phase === 'cr_table_reveal' || round.phase === 'cr_challenge' || isShowdown;

      const seatHtml = (team, posClass) => {
        if (!team) return '';
        const bidder = cr.bidderByTeamId && cr.bidderByTeamId[team.id] ? ctx.findPlayerForDisplay(state, cr.bidderByTeamId[team.id]) : null;
        const hasLocked = (cr.betSubmittedTeamIds || []).includes(team.id);
        const revBet = cr.revealedBetsByTeamId && cr.revealedBetsByTeamId[team.id];
        const pay = isShowdown && cr.showdown.payout && cr.showdown.payout.byTeamId[team.id];
        const cardText = isShowdown && pay ? `${pay.predictedRank}.` : '?';
        const betCount = pay ? (pay.isComebackBet ? '★1' : pay.bet) : revBet ? (revBet.isComebackBet ? '★1' : revBet.bet) : null;
        return `
          <div class="poker-seat ${posClass}${hasLocked ? ' has-bet' : ''}" data-player-color="${esc(team.color)}">
            <div class="poker-seat__head">
              <span class="team-badge is-sm" data-player-color="${esc(team.color)}">${esc(team.badge)}</span>
              <div>
                <strong>${esc(team.name)}</strong>
                <small>${bidder ? `Bieter: ${esc(bidder.name)}` : ''}</small>
              </div>
              <span class="poker-stack">${team.chips} ${team.chips === 0 ? '+ ★1' : '🪙'}</span>
            </div>
            ${
              showBets || hasLocked
                ? `<div class="poker-seat__wager">
                    <span class="poker-pos-card${isShowdown ? ' is-flipped' : ''}${pay && pay.isCorrect ? ' is-hit' : ''}">${cardText}</span>
                    ${showBets && betCount !== null ? `<span class="poker-chips-pile">${betCount} 🪙</span>` : '<span class="etikett">Gesetzt</span>'}
                  </div>`
                : ''
            }
          </div>
        `;
      };

      return `
        <div class="poker-table">
          <div class="poker-table__opponents">
            ${seatHtml(opponents[0], 'is-left')}
            ${seatHtml(opponents[1], 'is-right')}
          </div>
          <div class="poker-table__center">
            <span class="etikett">Challenge-Karte</span>
            <h3>${esc(cr.challenge ? cr.challenge.title : '')}</h3>
            <p>${esc(cr.challenge ? cr.challenge.prompt : '')}</p>
          </div>
          <div class="poker-table__me">
            ${seatHtml(myTeam, 'is-bottom')}
          </div>
        </div>
      `;
    }

    function ensureCrLocalGameInit(round, ch) {
      const key = `${round.roundIndex}:${ch.id}`;
      if (localCrGame.key === key) return;
      stopCrBarLoop();
      localCrGame = {
        key,
        startedAt: typeof performance !== 'undefined' ? performance.now() : Date.now(),
        submitted: false,
        blindRunning: ch.gameType === 'blind_timer',
        blindStoppedMs: null,
        barPosPct: 0,
        barRafId: null,
        barStoppedPct: null,
        sortOrder: ch.gameType === 'sortier_sprint' && Array.isArray(ch.items) ? ch.items.map((i) => i.id) : [],
        quizIndex: 0,
        quizCorrect: 0,
        quizAnswers: [],
        memRevealed: ch.gameType === 'gedaechtnis_muster',
        memSelected: [],
        taps: 0,
        tapFinished: false,
        geoPin: null,
        finaleTargetInput: '',
        finaleAttemptsLocal: [],
      };
      if (ch.gameType === 'gedaechtnis_muster') {
        root.setTimeout(() => {
          if (localCrGame.key === key) {
            localCrGame.memRevealed = false;
            ctx.requestRender();
          }
        }, ch.showMs || 2500);
      }
      if (ch.gameType === 'reaktions_stopper' && typeof root.requestAnimationFrame === 'function') {
        const startT = performance.now();
        const hz = ch.speedHz || 0.8;
        const step = (ts) => {
          if (localCrGame.key !== key || localCrGame.barStoppedPct !== null || localCrGame.submitted) return;
          const t = (ts - startT) / 1000;
          const pct = (Math.sin(t * Math.PI * 2 * hz) + 1) * 50;
          localCrGame.barPosPct = pct;
          const marker = typeof document !== 'undefined' && document.querySelector('[data-cr-bar-needle]');
          if (marker instanceof HTMLElement) {
            marker.style.left = `${pct.toFixed(2)}%`;
          }
          localCrGame.barRafId = root.requestAnimationFrame(step);
        };
        localCrGame.barRafId = root.requestAnimationFrame(step);
      }
    }

    function renderCrMiniGameHtml(round, ch, alreadySubmitted) {
      ensureCrLocalGameInit(round, ch);
      if (alreadySubmitted || localCrGame.submitted) {
        return `<article class="lobby-card tableau"><span class="tableau__fahne etikett">Eingeloggt</span><p class="tableau__gross">Leistung gesichert!</p><p>Warte auf alle anderen Spieler …</p></article>`;
      }

      if (ch.gameType === 'blind_timer') {
        return `
          <article class="play-card team-card team-minigame" data-mode="chip_ranking">
            <span class="etikett">${esc(ch.title)}</span>
            <h3>${esc(ch.prompt)}</h3>
            <div class="team-blind-clock" data-cr-blind-clock data-hide-after="${ch.hideAfterMs || 2500}">0.00 s</div>
            <button type="button" class="knopf knopf--haupt knopf--gross" data-team-action="cr-blind-stop">JETZT STOPPEN!</button>
          </article>
        `;
      }

      if (ch.gameType === 'reaktions_stopper') {
        const targetPct = ch.targetPct || 50;
        return `
          <article class="play-card team-card team-minigame" data-mode="chip_ranking">
            <span class="etikett">${esc(ch.title)}</span>
            <h3>${esc(ch.prompt)}</h3>
            <div class="team-stopper-track">
              <span class="team-stopper-target" style="left:${targetPct}%"></span>
              <span class="team-stopper-needle" data-cr-bar-needle style="left:${localCrGame.barPosPct.toFixed(2)}%"></span>
            </div>
            <button type="button" class="knopf knopf--haupt knopf--gross" data-team-action="cr-bar-stop">STOPPEN!</button>
          </article>
        `;
      }

      if (ch.gameType === 'sortier_sprint') {
        const byId = {};
        (ch.items || []).forEach((i) => { byId[i.id] = i; });
        return `
          <article class="play-card team-card team-minigame" data-mode="chip_ranking">
            <span class="etikett">${esc(ch.title)}</span>
            <h3>${esc(ch.prompt)}</h3>
            <ol class="team-logik-list">
              ${localCrGame.sortOrder.map((id, idx) => `
                <li class="team-logik-item">
                  <span class="team-logik-pos">${idx + 1}.</span>
                  <span class="team-logik-label">${esc((byId[id] || {}).label || id)}</span>
                  <div class="team-logik-arrows">
                    <button type="button" class="knopf knopf--klein knopf--leise" data-team-action="cr-sort-move" data-idx="${idx}" data-dir="-1" ${idx === 0 ? 'disabled' : ''}>↑</button>
                    <button type="button" class="knopf knopf--klein knopf--leise" data-team-action="cr-sort-move" data-idx="${idx}" data-dir="1" ${idx === localCrGame.sortOrder.length - 1 ? 'disabled' : ''}>↓</button>
                  </div>
                </li>
              `).join('')}
            </ol>
            <button type="button" class="knopf knopf--haupt" data-team-action="cr-sort-submit">Reihenfolge einloggen</button>
          </article>
        `;
      }

      if (ch.gameType === 'blitz_quiz') {
        const st = (ch.statements || [])[localCrGame.quizIndex];
        return `
          <article class="play-card team-card team-minigame" data-mode="chip_ranking">
            <span class="etikett">Aussage ${localCrGame.quizIndex + 1} / ${(ch.statements || []).length}</span>
            <h3>${esc(st ? st.text : '')}</h3>
            <div class="team-bid-actions">
              <button type="button" class="knopf knopf--gruen" data-team-action="cr-quiz-answer" data-val="true">Richtig ✓</button>
              <button type="button" class="knopf knopf--tinte" data-team-action="cr-quiz-answer" data-val="false">Falsch ✗</button>
            </div>
          </article>
        `;
      }

      if (ch.gameType === 'gedaechtnis_muster') {
        const size = ch.gridSize || 4;
        const cells = [];
        for (let i = 0; i < size * size; i += 1) {
          const isTarget = localCrGame.memRevealed && (ch.pattern || []).includes(i);
          const isSel = !localCrGame.memRevealed && localCrGame.memSelected.includes(i);
          cells.push(`<button type="button" class="team-mem-cell${isTarget ? ' is-lit' : ''}${isSel ? ' is-picked' : ''}" data-team-action="cr-mem-toggle" data-cell="${i}" ${localCrGame.memRevealed ? 'disabled' : ''}></button>`);
        }
        return `
          <article class="play-card team-card team-minigame" data-mode="chip_ranking">
            <span class="etikett">${localCrGame.memRevealed ? 'Einprägen …' : 'Muster jetzt nachklicken!'}</span>
            <h3>${esc(ch.prompt)}</h3>
            <div class="team-mem-grid" style="--cols:${size}">${cells.join('')}</div>
            ${!localCrGame.memRevealed ? `<button type="button" class="knopf knopf--haupt" data-team-action="cr-mem-submit">Muster bestätigen</button>` : ''}
          </article>
        `;
      }

      if (ch.gameType === 'schnell_tippen') {
        return `
          <article class="play-card team-card team-minigame" data-mode="chip_ranking">
            <span class="etikett">${esc(ch.title)}</span>
            <h3>${esc(ch.prompt)}</h3>
            <div class="team-tap-readout">${localCrGame.taps}${ch.mode === 'exact_taps' ? ` / ${ch.targetTaps}` : ''}</div>
            <button type="button" class="knopf knopf--haupt knopf--gross team-tap-pad" data-team-action="cr-tap-hit">TIPPEN!</button>
            ${ch.mode === 'max_taps' ? `<button type="button" class="knopf knopf--klein" data-team-action="cr-tap-finish">Fertig melden</button>` : ''}
          </article>
        `;
      }

      if (ch.gameType === 'geo_pin') {
        return `
          <article class="play-card team-card team-minigame" data-mode="chip_ranking">
            <span class="etikett">${esc(ch.title)}</span>
            <h3>${esc(ch.prompt)}</h3>
            <div class="team-geo-map-wrap">
              <div class="team-geo-hit" data-team-action="cr-geo-pick">
                <svg viewBox="0 0 ${GEO_VIEWBOX_W} ${GEO_VIEWBOX_H}" class="team-geo-svg">
                  ${WORLD_MAP_SVG_PATHS}
                  ${localCrGame.geoPin ? `<circle cx="${localCrGame.geoPin.x}" cy="${localCrGame.geoPin.y}" r="4.2" class="team-geo-pin"/>` : ''}
                </svg>
              </div>
            </div>
            <button type="button" class="knopf knopf--haupt" data-team-action="cr-geo-submit" ${localCrGame.geoPin ? '' : 'disabled'}>Stecknadel einloggen</button>
          </article>
        `;
      }

      return '';
    }

    function renderCrFinaleStage(state, round, teams, myTeam) {
      const cr = round.cr;
      const v = cr.finaleVariant;
      const allowed = (cr.attemptsAllowedByTeamId && cr.attemptsAllowedByTeamId[myTeam.id]) || 1;
      const myAttempts = (cr.attemptsByTeamId && cr.attemptsByTeamId[myTeam.id]) || [];
      const myBest = cr.bestAttemptByTeamId && cr.bestAttemptByTeamId[myTeam.id];
      const remAttempts = Math.max(0, allowed - myAttempts.length);
      const isDone = (cr.finishedTeamIds || []).includes(myTeam.id) || remAttempts === 0;

      // Stopper-Animation im Finale starten
      if (v === 'praezisions_stopper') {
        ensureCrLocalGameInit(round, { id: `fin_${v}`, gameType: 'reaktions_stopper', speedHz: 0.92 });
      }

      const attemptsLogHtml = myAttempts
        .map((a, idx) => `<li>Schuss ${idx + 1}: <strong>${esc(a.displayMetric)}</strong></li>`)
        .join('');

      let interactiveHtml = '';
      if (v === 'vor_ort_zielwerfen') {
        interactiveHtml = ctx.isHost()
          ? `
            <div class="team-vorort-ranks">
              <p>Trage nach dem Zielwerfen die Platzierungen ein:</p>
              ${teams.map((t, i) => `
                <label>${esc(t.name)} (${allowed} Würfe):
                  <select data-cr-vorort-rank="${esc(t.id)}">
                    <option value="1" ${i === 0 ? 'selected' : ''}>1. Platz</option>
                    <option value="2" ${i === 1 ? 'selected' : ''}>2. Platz</option>
                    <option value="3" ${i === 2 ? 'selected' : ''}>3. Platz</option>
                  </select>
                </label>
              `).join('')}
              <button type="button" class="knopf knopf--haupt" data-team-action="cr-finale-vorort-submit">Finale auswerten</button>
            </div>
          `
          : '<p>Werft abwechselnd im Raum so oft, wie ihr Chips habt! Der Host trägt den Sieger ein.</p>';
      } else if (isDone) {
        interactiveHtml = `<p class="team-alert-box is-success">Alle ${allowed} Versuche genutzt! Bester Versuch: <strong>${esc(myBest ? myBest.displayMetric : '—')}</strong></p>`;
      } else if (v === 'praezisions_stopper') {
        interactiveHtml = `
          <div class="team-stopper-track">
            <span class="team-stopper-target" style="left:50%"></span>
            <span class="team-stopper-needle" data-cr-bar-needle style="left:${localCrGame.barPosPct.toFixed(2)}%"></span>
          </div>
          <button type="button" class="knopf knopf--haupt knopf--gross" data-team-action="cr-finale-stopper-fire">Schuss abgeben (${remAttempts} übrig)</button>
        `;
      } else if (v === 'geo_dart') {
        interactiveHtml = `
          <p>Ziel: <strong>${esc(cr.finaleMeta ? cr.finaleMeta.targetName : '')}</strong> · Klicke auf die Weltkarte, um einen Dart zu werfen!</p>
          <div class="team-geo-map-wrap">
            <div class="team-geo-hit" data-team-action="cr-finale-geo-fire">
              <svg viewBox="0 0 ${GEO_VIEWBOX_W} ${GEO_VIEWBOX_H}" class="team-geo-svg">
                ${WORLD_MAP_SVG_PATHS}
                ${myAttempts.map((a) => `<circle cx="${a.x}" cy="${a.y}" r="3.6" class="team-geo-pin"/>`).join('')}
              </svg>
            </div>
          </div>
        `;
      } else {
        interactiveHtml = `
          ${cr.finaleMeta && cr.finaleMeta.prompt ? `<p class="team-card__title">${esc(cr.finaleMeta.prompt)}</p>` : ''}
          ${v === 'tresor_knacker' && cr.finaleMeta ? `<p>Tresor-Bereich: ${cr.finaleMeta.min} bis ${cr.finaleMeta.max}</p>` : ''}
          <div class="team-est-form">
            <input type="text" inputmode="decimal" class="team-text-input" data-cr-finale-input value="${esc(localCrGame.finaleTargetInput)}" placeholder="Zahl eingeben …" />
            <button type="button" class="knopf knopf--haupt" data-team-action="cr-finale-num-fire">Schuss (${remAttempts} übrig)</button>
          </div>
        `;
      }

      return `
        <div class="team-stage" data-mode="chip_ranking" data-phase="cr_finale">
          ${ctx.renderInteractiveRoundBanner(round, { phaseLabel: `${cr.finaleLabel} · Chips = Versuche`, showSubmissions: false })}
          <article class="play-card team-card" data-mode="chip_ranking">
            <div class="team-card__eyebrow etikett">${esc(myTeam.name)} · ${allowed} ${allowed === 1 ? 'Versuch' : 'Versuche'} (noch ${remAttempts})</div>
            <h3 class="team-card__title">${esc(cr.finaleLabel)}</h3>
            <p class="team-card__meta">${esc(cr.finaleDescription)}</p>
            ${interactiveHtml}
            ${attemptsLogHtml ? `<ul class="team-finale-attempts">${attemptsLogHtml}</ul>` : ''}
          </article>
        </div>
      `;
    }

    function renderTeamDeltasCard(teams, deltas) {
      if (!deltas) return '';
      const rows = teams
        .map((t) => {
          const d = Number(deltas[t.id]) || 0;
          return `
            <li class="round-summary__row" data-player-color="${esc(t.color)}" data-points-sign="${d > 0 ? 'plus' : d < 0 ? 'minus' : 'zero'}">
              <span class="round-summary__player"><span class="team-badge is-sm" data-player-color="${esc(t.color)}">${esc(t.badge)}</span><span class="round-summary__name">${esc(t.name)}</span></span>
              <strong class="round-summary__total">${d > 0 ? `+${d}` : d < 0 ? `−${Math.abs(d)}` : '0'}</strong>
            </li>
          `;
        })
        .join('');
      return `
        <section class="round-summary" aria-label="Team-Auswertung">
          <h3 class="round-summary__title etikett block-titel">Team-Punkte dieser Runde</h3>
          <ol class="round-summary__list auswertung">${rows}</ol>
        </section>
      `;
    }

    /* =======================================================================
     * ENDSCREEN
     * ======================================================================= */

    function renderTeamFinishedScreen(state) {
      const game = state.game || {};
      const teams = getTeams(state);
      const isChips = game.teamGameId === 'chip_ranking';
      const sorted = teams.slice().sort((a, b) => {
        if (game.winnerTeamId && a.id === game.winnerTeamId) return -1;
        if (game.winnerTeamId && b.id === game.winnerTeamId) return 1;
        return (isChips ? b.chips - a.chips : b.score - a.score);
      });
      const winner = sorted[0];
      const hostPlayer = (state.players || []).find((p) => p.isHost) || state.players[0];

      const rowsHtml = sorted
        .map((t, i) => {
          const members = (t.playerIds || []).map((pid) => (ctx.findPlayerForDisplay(state, pid) || {}).name || 'Spieler').join(', ');
          return `
            <li class="team-final-row" data-rank="${i + 1}" data-player-color="${esc(t.color)}">
              <span class="team-final-row__rank">${i === 0 ? ctx.systemZeichen('pokal') : `${i + 1}.`}</span>
              <span class="team-badge" data-player-color="${esc(t.color)}">${esc(t.badge)}</span>
              <div>
                <strong>${esc(t.name)}</strong>
                <small>${esc(members)}</small>
              </div>
              <strong class="team-final-row__score">${isChips ? `${t.chips} Chips` : `${t.score} Pkt.`}</strong>
            </li>
          `;
        })
        .join('');

      return `
        <div class="lobby-finished-view fin fin-ende">
          <article class="lobby-card finish-card">
            <header class="finish-card__head">
              <p class="finish-card__meta etikett"><span class="finale-siegel">${ctx.systemZeichen('pokal')}</span><span>Team-Modus · ${esc(TD().getTeamGameById(game.teamGameId).label)}</span></p>
              <h2 class="finish-card__title"><span class="finish-card__champion" data-outcome="winner"><span class="hand">${esc(winner ? winner.name : 'Sieger')}</span> gewinnt!</span></h2>
            </header>
            <ol class="team-final-list">${rowsHtml}</ol>
            <div class="finish-card__actions rundenfuss" data-role="${ctx.isHost() ? 'host' : 'guest'}">
              ${
                ctx.isHost()
                  ? `<button type="button" class="lobby-btn lobby-btn--start knopf knopf--haupt knopf--gross" data-lobby-action="start-game"><span>Nochmal spielen</span>${ctx.systemZeichen('weiter')}</button>
                     <button type="button" class="lobby-btn lobby-btn--secondary knopf knopf--gross" data-lobby-action="back-to-lobby">${ctx.systemZeichen('links')}<span>Zurück zur Lobby</span></button>`
                  : `<p class="lobby-guest-sync-hint">Warte auf ${esc(hostPlayer ? hostPlayer.name : 'den Host')} …</p>`
              }
              <button type="button" class="lobby-btn lobby-btn--ghost knopf knopf--gross" data-lobby-action="leave-lobby">${ctx.systemZeichen('raus')}<span>Verlassen</span></button>
            </div>
          </article>
        </div>
      `;
    }

    /* =======================================================================
     * DEMO-BOT AUTOMATION FOR ALL 3 TEAM GAMES
     * ======================================================================= */

    function handleDemoBotState(st, botPlayer, botSession, submittedKeys, timers, botIndex) {
      if (!st || st.status !== 'playing' || !st.game || !st.game.isTeamMode || !st.game.round) return;
      const r = st.game.round;
      const botTeam = (st.game.teams || []).find((t) => Array.isArray(t.playerIds) && t.playerIds.includes(botPlayer.id));
      if (!botTeam) return;

      // Mode 1 Bot
      if (r.formatId === 'bieten_liefern' && r.bl) {
        if (r.phase === 'bl_bidding' && r.bl.bidding.currentTeamId === botTeam.id) {
          const role = r.bl.roles && r.bl.roles.byTeamId[botTeam.id];
          if (role && role.bidderId === botPlayer.id) {
            const key = `${r.roundIndex}:bl_bid:${(r.bl.bidding.bidsHistory || []).length}`;
            if (submittedKeys.has(key)) return;
            submittedKeys.add(key);
            const tid = root.setTimeout(() => {
              const b = r.bl.bidding;
              const passChance = b.highestBid === null ? 0.1 : 0.55;
              if (Math.random() < passChance) {
                botSession.sendRoundAction(r.roundIndex, 'bl_pass');
              } else {
                const amt = b.isEstimation
                  ? Math.max(0, (b.highestBid !== null ? b.highestBid - 5 : 35))
                  : Math.min(b.maxBid, (b.highestBid !== null ? b.highestBid + 1 : b.minBid));
                botSession.sendRoundAction(r.roundIndex, 'bl_bid', { amount: amt });
              }
            }, 900 + (botIndex % 4) * 200);
            timers.push(tid);
          }
          return;
        }
        if (r.phase === 'bl_challenge' && r.bl.winningTeamId === botTeam.id && r.bl.challengeMeta.inputMode === 'estimation') {
          const active = r.bl.roles?.byTeamId[botTeam.id]?.activePlayerIds || [];
          if (active[0] === botPlayer.id) {
            const key = `${r.roundIndex}:bl_est`;
            if (submittedKeys.has(key)) return;
            submittedKeys.add(key);
            const tid = root.setTimeout(() => {
              botSession.sendRoundAction(r.roundIndex, 'bl_submit_estimate', { guess: 300 + botIndex * 40 });
            }, 1800);
            timers.push(tid);
          }
          return;
        }
        if (r.phase === 'bl_tiebreaker' && r.bl.tiebreaker.tiedTeamIds.includes(botTeam.id) && botTeam.playerIds[0] === botPlayer.id) {
          const key = `${r.roundIndex}:bl_tb`;
          if (submittedKeys.has(key)) return;
          submittedKeys.add(key);
          const tid = root.setTimeout(() => {
            botSession.sendRoundAction(r.roundIndex, 'bl_submit_tiebreaker', { guess: 1000 + botIndex * 200 });
          }, 1200);
          timers.push(tid);
        }
        return;
      }

      // Mode 2 Bot
      if (r.formatId === 'funkkontakt' && r.fk && r.phase === 'fk_play') {
        const tsObj = r.fk.teamStates[botTeam.id];
        if (!tsObj || tsObj.eliminated || tsObj.solved || tsObj.bluffed) return;
        if (r.fk.syncMode === 'sequential' && r.fk.activeSeqTeamId !== botTeam.id) return;
        if (botTeam.playerIds[0] !== botPlayer.id) return;
        const key = `${r.roundIndex}:fk_bot:${tsObj.errors}`;
        if (submittedKeys.has(key)) return;
        submittedKeys.add(key);
        const tid = root.setTimeout(() => {
          if (r.fk.puzzleMeta.type === 'blindes_labyrinth') {
            botSession.sendRoundAction(r.roundIndex, 'fk_maze_move', { dir: 'right' });
          } else {
            botSession.sendRoundAction(r.roundIndex, 'fk_submit_answer', { answer: 'bot_ratet', order: [] });
          }
        }, 3500 + (botIndex % 4) * 500);
        timers.push(tid);
        return;
      }

      // Mode 3 Bot
      if (r.formatId === 'chip_ranking' && r.cr) {
        if (r.phase === 'cr_betting' && r.cr.bidderByTeamId[botTeam.id] === botPlayer.id) {
          const key = `${r.roundIndex}:cr_bet`;
          if (submittedKeys.has(key)) return;
          submittedKeys.add(key);
          const tid = root.setTimeout(() => {
            const rank = ((botIndex + r.roundIndex) % 3) + 1;
            const bet = botTeam.chips === 0 ? 1 : Math.min(botTeam.chips, 1 + (botIndex % 3));
            botSession.sendRoundAction(r.roundIndex, 'cr_submit_bet', {
              predictedRank: rank,
              bet,
              isComebackBet: botTeam.chips === 0,
            });
          }, 900 + (botIndex % 4) * 250);
          timers.push(tid);
          return;
        }
        if (r.phase === 'cr_challenge' && !(r.cr.playerSubmittedIds || []).includes(botPlayer.id)) {
          const key = `${r.roundIndex}:cr_perf`;
          if (submittedKeys.has(key)) return;
          submittedKeys.add(key);
          const tid = root.setTimeout(() => {
            const ch = r.cr && r.cr.challenge;
            const ms = Math.round(1200 + Math.random() * 3000);
            if (ch && ch.gameType === 'geo_pin') {
              const fullCh = TD().CHIP_RANKING_CHALLENGES.find((c) => c.id === ch.id) || {};
              const tPt = geoLatLonToSvg(fullCh.targetLat ?? 41.9, fullCh.targetLon ?? 12.5);
              const bx = clamp(tPt.x + (Math.random() - 0.5) * 44, 5, GEO_VIEWBOX_W - 5);
              const by = clamp(tPt.y + (Math.random() - 0.5) * 28, 5, GEO_VIEWBOX_H - 5);
              const bLL = geoSvgToLatLon(bx, by);
              const km = geoHaversineKm(bLL.lat, bLL.lon, fullCh.targetLat ?? 41.9, fullCh.targetLon ?? 12.5);
              botSession.sendRoundAction(r.roundIndex, 'cr_submit_perf', {
                primaryScore: Math.max(0, 20000 - km),
                tiebreakerMs: ms,
                displayMetric: `${formatGeoKm(km)} entfernt`,
                x: Math.round(bx * 100) / 100,
                y: Math.round(by * 100) / 100,
                km,
              });
              return;
            }
            if (ch && ch.gameType === 'reaktions_stopper') {
              const tPct = ch.targetPct || 50;
              const stoppedPct = clamp(tPct + (Math.random() - 0.5) * 24, 0, 100);
              const diff = Math.abs(stoppedPct - tPct);
              botSession.sendRoundAction(r.roundIndex, 'cr_submit_perf', {
                primaryScore: Math.round((100 - diff) * 100) / 100,
                tiebreakerMs: ms,
                displayMetric: `${stoppedPct.toFixed(1)} % (Abw. ${diff.toFixed(1)} %)`,
                stoppedPct: Math.round(stoppedPct * 10) / 10,
              });
              return;
            }
            const primary = Math.round((65 + Math.random() * 32) * 100) / 100;
            botSession.sendRoundAction(r.roundIndex, 'cr_submit_perf', {
              primaryScore: primary,
              tiebreakerMs: ms,
            });
          }, 1600 + (botIndex % 5) * 400);
          timers.push(tid);
        }
        if (r.phase === 'cr_finale' && !(r.cr.finishedTeamIds || []).includes(botTeam.id) && botTeam.playerIds[0] === botPlayer.id) {
          const used = (r.cr.attemptsByTeamId[botTeam.id] || []).length;
          const key = `${r.roundIndex}:cr_fin:${used}`;
          if (submittedKeys.has(key)) return;
          submittedKeys.add(key);
          const tid = root.setTimeout(() => {
            const meta = r.cr.finaleMeta || {};
            const tx = typeof meta.targetX === 'number' ? meta.targetX : 196;
            const ty = typeof meta.targetY === 'number' ? meta.targetY : 42;
            botSession.sendRoundAction(r.roundIndex, 'cr_finale_attempt', {
              posPct: 40 + Math.random() * 20,
              x: clamp(tx + (Math.random() - 0.5) * 50, 5, GEO_VIEWBOX_W - 5),
              y: clamp(ty + (Math.random() - 0.5) * 30, 5, GEO_VIEWBOX_H - 5),
              guess: 200 + Math.round(Math.random() * 100),
              ms: 450 + Math.round(Math.random() * 600),
            });
          }, 900);
          timers.push(tid);
        }
      }
    }

    /* =======================================================================
     * DOM EVENT HANDLERS
     * ======================================================================= */

    function handleClick(event) {
      if (!(event.target instanceof Element)) return false;
      const target = event.target.closest('[data-team-action]');
      if (!target) return false;

      const action = target.getAttribute('data-team-action');
      const state = ctx.getLobbyState();
      const session = ctx.getSession();
      const ts = getTeamSettings(state);
      const round = state && state.game ? state.game.round : null;

      switch (action) {
        case 'select-team-game': {
          const gid = target.getAttribute('data-team-game');
          if (gid) updateTeamSettings({ selectedGame: gid });
          return true;
        }
        case 'set-team-count': {
          const cnt = Number(target.getAttribute('data-team-count'));
          if (Number.isFinite(cnt)) {
            const nextTeams = TL().buildTeamsFromPlayers((state && state.players) || [], { ...ts, teamCount: cnt });
            const nextAssignments = {};
            nextTeams.forEach((tm) => {
              tm.playerIds.forEach((pid) => {
                nextAssignments[pid] = tm.id;
              });
            });
            updateTeamSettings({ teamCount: cnt, assignments: nextAssignments });
          }
          return true;
        }
        case 'shuffle-teams': {
          const assignments = TL().shuffleTeamsAssignment((state && state.players) || [], ts);
          updateTeamSettings({ assignments });
          return true;
        }
        case 'assign-player-team': {
          const pid = target.getAttribute('data-player-id');
          const tid = target.getAttribute('data-team-id');
          if (pid && tid) {
            updateTeamSettings({ assignments: { ...(ts.assignments || {}), [pid]: tid } });
          }
          return true;
        }
        case 'bl-set-location': {
          const loc = target.getAttribute('data-location');
          if (loc === 'online' || loc === 'vor_ort') {
            updateTeamSettings({ bietenLiefern: { locationMode: loc } });
          }
          return true;
        }
        case 'bl-toggle-pack': {
          const packId = target.getAttribute('data-pack-id');
          const cur = (ts.bietenLiefern.enabledPacks || []).slice();
          const idx = cur.indexOf(packId);
          if (idx >= 0 && cur.length > 1) cur.splice(idx, 1);
          else if (idx === -1) cur.push(packId);
          updateTeamSettings({ bietenLiefern: { enabledPacks: cur } });
          return true;
        }
        case 'bl-toggle-opt': {
          const opt = target.getAttribute('data-opt');
          if (opt) updateTeamSettings({ bietenLiefern: { [opt]: !ts.bietenLiefern[opt] } });
          return true;
        }
        case 'bl-set-length': {
          const val = Number(target.getAttribute('data-val'));
          const teams = getTeams(state);
          if (teams.length === 2) updateTeamSettings({ bietenLiefern: { targetScoreTwoTeams: val } });
          else updateTeamSettings({ bietenLiefern: { roundCountThreeTeams: val } });
          return true;
        }
        case 'fk-set-sync': {
          updateTeamSettings({ funkkontakt: { syncMode: target.getAttribute('data-sync') } });
          return true;
        }
        case 'fk-set-rounds': {
          updateTeamSettings({ funkkontakt: { roundCount: Number(target.getAttribute('data-val')) } });
          return true;
        }
        case 'fk-set-bluffs': {
          updateTeamSettings({ funkkontakt: { bluffsPerTeam: Number(target.getAttribute('data-val')) } });
          return true;
        }
        case 'fk-toggle-2v2': {
          updateTeamSettings({ funkkontakt: { splitSentenceTwoWaysIn2v2: !ts.funkkontakt.splitSentenceTwoWaysIn2v2 } });
          return true;
        }
        case 'cr-set-rounds': {
          updateTeamSettings({ chipRanking: { roundCount: Number(target.getAttribute('data-val')) } });
          return true;
        }
        case 'cr-set-loc': {
          updateTeamSettings({ chipRanking: { locationMode: target.getAttribute('data-loc') } });
          return true;
        }
        case 'cr-toggle-zielwerfen': {
          updateTeamSettings({ chipRanking: { enableVorOrtZielwerfenFinale: !ts.chipRanking.enableVorOrtZielwerfenFinale } });
          return true;
        }

        // --- In-Game Mode 1 Actions ---
        case 'bl-submit-bid':
          if (session && round) session.sendRoundAction(round.roundIndex, 'bl_bid', { amount: localBlBidValue });
          return true;
        case 'bl-pass-bid':
          if (session && round) session.sendRoundAction(round.roundIndex, 'bl_pass');
          return true;
        case 'bl-direct-bid':
          if (session && round) {
            const teamSel = document.querySelector('[data-bl-direct-team]');
            const amtEl = document.querySelector('[data-bl-direct-amount]');
            session.sendRoundAction(round.roundIndex, 'bl_direct_bid', {
              teamId: teamSel ? teamSel.value : getTeams(state)[0]?.id,
              amount: amtEl ? amtEl.value : 5,
            });
          }
          return true;
        case 'bl-skip-buffer':
          if (session && round) session.sendRoundAction(round.roundIndex, 'bl_skip_buffer');
          return true;
        case 'bl-check-item':
          if (session && round) session.sendRoundAction(round.roundIndex, 'bl_check_item', { itemId: target.getAttribute('data-item-id') });
          return true;
        case 'bl-uncheck-item':
          if (session && round) session.sendRoundAction(round.roundIndex, 'bl_uncheck_item', { itemId: target.getAttribute('data-item-id') });
          return true;
        case 'bl-counter-inc':
          if (session && round) session.sendRoundAction(round.roundIndex, 'bl_counter_inc');
          return true;
        case 'bl-counter-dec':
          if (session && round) session.sendRoundAction(round.roundIndex, 'bl_counter_dec');
          return true;
        case 'bl-pause-toggle':
          if (session && round) session.sendRoundAction(round.roundIndex, 'bl_pause_toggle');
          return true;
        case 'bl-pause-resume':
          if (session && round) session.sendRoundAction(round.roundIndex, 'bl_pause_toggle', { verdict: target.getAttribute('data-verdict') });
          return true;
        case 'bl-submit-est':
          if (session && round) session.sendRoundAction(round.roundIndex, 'bl_submit_estimate', { guess: localBlEstimationDraft });
          return true;
        case 'bl-confirm-post-check':
          if (session && round) session.sendRoundAction(round.roundIndex, 'bl_confirm_post_check');
          return true;
        case 'bl-submit-tiebreaker':
          if (session && round) session.sendRoundAction(round.roundIndex, 'bl_submit_tiebreaker', { guess: localBlEstimationDraft });
          return true;
        case 'bl-finale-pause':
          if (session && round) session.sendRoundAction(round.roundIndex, 'bl_finale_pause');
          return true;
        case 'bl-finale-valid':
          if (session && round) session.sendRoundAction(round.roundIndex, 'bl_finale_valid', { itemId: target.getAttribute('data-item-id') });
          return true;
        case 'bl-finale-valid-custom':
          if (session && round) session.sendRoundAction(round.roundIndex, 'bl_finale_valid', { customLabel: localBlSearch || `Begriff #${(round.bl?.finale?.customAnswers?.length || 0) + 1}` });
          return true;
        case 'bl-finale-fail':
          if (session && round) session.sendRoundAction(round.roundIndex, 'bl_finale_fail');
          return true;

        // --- In-Game Mode 2 Actions ---
        case 'fk-logik-move': {
          const idx = Number(target.getAttribute('data-idx'));
          const dir = Number(target.getAttribute('data-dir'));
          const swapIdx = idx + dir;
          if (swapIdx >= 0 && swapIdx < localFkLogikOrder.length) {
            const copy = localFkLogikOrder.slice();
            const tmp = copy[idx];
            copy[idx] = copy[swapIdx];
            copy[swapIdx] = tmp;
            localFkLogikOrder = copy;
            ctx.requestRender();
          }
          return true;
        }
        case 'fk-maze-move':
          if (session && round) session.sendRoundAction(round.roundIndex, 'fk_maze_move', { dir: target.getAttribute('data-dir') });
          return true;
        case 'fk-submit-answer':
          if (session && round) {
            const puz = localFkFragment && localFkFragment.puzzle;
            const payload = puz && puz.type === 'logik_kette' ? { order: localFkLogikOrder } : { answer: localFkAnswerDraft };
            session.sendRoundAction(round.roundIndex, 'fk_submit_answer', payload);
            localFkAnswerDraft = '';
          }
          return true;
        case 'fk-trigger-bluff':
          if (session && round) session.sendRoundAction(round.roundIndex, 'fk_trigger_bluff');
          return true;

        // --- In-Game Mode 3 Actions ---
        case 'cr-pick-rank':
          localCrBetRank = Number(target.getAttribute('data-rank')) || 2;
          ctx.requestRender();
          return true;
        case 'cr-submit-bet':
          if (session && round) {
            playSoundKind('stein', 1.1);
            const myTeam = getPlayerTeam(state, ctx.getProfile().id);
            const isCb = Boolean(myTeam && myTeam.chips === 0);
            session.sendRoundAction(round.roundIndex, 'cr_submit_bet', {
              predictedRank: localCrBetRank,
              bet: isCb ? 1 : localCrBetAmount,
              isComebackBet: isCb,
            });
          }
          return true;
        case 'cr-blind-stop':
          if (session && round && round.cr) {
            const elapsed = performance.now() - localCrGame.startedAt;
            const targetMs = round.cr.challenge.targetMs || 10000;
            const diff = Math.abs(elapsed - targetMs);
            localCrGame.submitted = true;
            localCrGame.blindRunning = false;
            session.sendRoundAction(round.roundIndex, 'cr_submit_perf', {
              primaryScore: Math.round((100000 - diff) * 100) / 100,
              tiebreakerMs: Math.round(diff),
              displayMetric: `${(elapsed / 1000).toFixed(3)} s (Abw. ${Math.round(diff)} ms)`,
              stoppedMs: Math.round(elapsed),
            });
            ctx.requestRender();
          }
          return true;
        case 'cr-bar-stop':
          if (session && round && round.cr) {
            stopCrBarLoop();
            const pos = localCrGame.barPosPct;
            const diff = Math.abs(pos - (round.cr.challenge.targetPct || 50));
            const ms = Math.round(performance.now() - localCrGame.startedAt);
            localCrGame.submitted = true;
            session.sendRoundAction(round.roundIndex, 'cr_submit_perf', {
              primaryScore: Math.round((100 - diff) * 100) / 100,
              tiebreakerMs: ms,
              displayMetric: `${pos.toFixed(1)} % (Abw. ${diff.toFixed(1)} %)`,
              stoppedPct: Math.round(pos * 10) / 10,
            });
            ctx.requestRender();
          }
          return true;
        case 'cr-sort-move': {
          const idx = Number(target.getAttribute('data-idx'));
          const dir = Number(target.getAttribute('data-dir'));
          const sw = idx + dir;
          if (sw >= 0 && sw < localCrGame.sortOrder.length) {
            const copy = localCrGame.sortOrder.slice();
            const tmp = copy[idx];
            copy[idx] = copy[sw];
            copy[sw] = tmp;
            localCrGame.sortOrder = copy;
            ctx.requestRender();
          }
          return true;
        }
        case 'cr-sort-submit':
          if (session && round && round.cr) {
            const fullCh = TD().CHIP_RANKING_CHALLENGES.find((c) => c.id === round.cr.challenge.id) || {};
            const corr = fullCh.correctOrder || [];
            let hits = 0;
            corr.forEach((id, i) => {
              if (localCrGame.sortOrder[i] === id) hits += 1;
            });
            const ms = Math.round(performance.now() - localCrGame.startedAt);
            localCrGame.submitted = true;
            session.sendRoundAction(round.roundIndex, 'cr_submit_perf', {
              primaryScore: hits * 25,
              tiebreakerMs: ms,
              displayMetric: `${hits}/${corr.length} richtig (${(ms / 1000).toFixed(2)} s)`,
            });
            ctx.requestRender();
          }
          return true;
        case 'cr-quiz-answer':
          if (session && round && round.cr) {
            const fullCh = TD().CHIP_RANKING_CHALLENGES.find((c) => c.id === round.cr.challenge.id) || {};
            const stmts = fullCh.statements || [];
            const cur = stmts[localCrGame.quizIndex];
            const ans = target.getAttribute('data-val') === 'true';
            if (cur && cur.answer === ans) localCrGame.quizCorrect += 1;
            localCrGame.quizIndex += 1;
            if (localCrGame.quizIndex >= stmts.length) {
              const ms = Math.round(performance.now() - localCrGame.startedAt);
              localCrGame.submitted = true;
              session.sendRoundAction(round.roundIndex, 'cr_submit_perf', {
                primaryScore: localCrGame.quizCorrect * 20,
                tiebreakerMs: ms,
                displayMetric: `${localCrGame.quizCorrect}/${stmts.length} richtig (${(ms / 1000).toFixed(2)} s)`,
              });
            }
            ctx.requestRender();
          }
          return true;
        case 'cr-mem-toggle': {
          const cell = Number(target.getAttribute('data-cell'));
          const idx = localCrGame.memSelected.indexOf(cell);
          if (idx >= 0) localCrGame.memSelected.splice(idx, 1);
          else localCrGame.memSelected.push(cell);
          ctx.requestRender();
          return true;
        }
        case 'cr-mem-submit':
          if (session && round && round.cr) {
            const pat = round.cr.challenge.pattern || [];
            let score = 0;
            localCrGame.memSelected.forEach((c) => {
              score += pat.includes(c) ? 20 : -10;
            });
            const ms = Math.round(performance.now() - localCrGame.startedAt);
            localCrGame.submitted = true;
            session.sendRoundAction(round.roundIndex, 'cr_submit_perf', {
              primaryScore: score,
              tiebreakerMs: ms,
              displayMetric: `${score} Pkt. (${(ms / 1000).toFixed(2)} s)`,
            });
            ctx.requestRender();
          }
          return true;
        case 'cr-tap-hit':
          if (session && round && round.cr) {
            localCrGame.taps += 1;
            const ch = round.cr.challenge;
            if (ch.mode === 'exact_taps' && localCrGame.taps >= (ch.targetTaps || 25)) {
              const ms = Math.round(performance.now() - localCrGame.startedAt);
              localCrGame.submitted = true;
              session.sendRoundAction(round.roundIndex, 'cr_submit_perf', {
                primaryScore: 100,
                tiebreakerMs: ms,
                displayMetric: `${ch.targetTaps} Taps in ${(ms / 1000).toFixed(3)} s`,
              });
            }
            ctx.requestRender();
          }
          return true;
        case 'cr-tap-finish':
          if (session && round && round.cr) {
            const ms = Math.round(performance.now() - localCrGame.startedAt);
            localCrGame.submitted = true;
            session.sendRoundAction(round.roundIndex, 'cr_submit_perf', {
              primaryScore: localCrGame.taps,
              tiebreakerMs: ms,
              displayMetric: `${localCrGame.taps} Taps`,
            });
            ctx.requestRender();
          }
          return true;
        case 'cr-geo-pick': {
          const rect = target.getBoundingClientRect();
          const x = clamp(((event.clientX - rect.left) / Math.max(1, rect.width)) * GEO_VIEWBOX_W, 0, GEO_VIEWBOX_W);
          const y = clamp(((event.clientY - rect.top) / Math.max(1, rect.height)) * GEO_VIEWBOX_H, 0, GEO_VIEWBOX_H);
          localCrGame.geoPin = { x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100 };
          ctx.requestRender();
          return true;
        }
        case 'cr-geo-submit':
          if (session && round && round.cr && localCrGame.geoPin) {
            const fullCh = TD().CHIP_RANKING_CHALLENGES.find((c) => c.id === round.cr.challenge.id) || {};
            const pinLL = geoSvgToLatLon(localCrGame.geoPin.x, localCrGame.geoPin.y);
            const km = geoHaversineKm(pinLL.lat, pinLL.lon, fullCh.targetLat ?? 41.9, fullCh.targetLon ?? 12.5);
            const ms = Math.round(performance.now() - localCrGame.startedAt);
            localCrGame.submitted = true;
            session.sendRoundAction(round.roundIndex, 'cr_submit_perf', {
              primaryScore: Math.max(0, 20000 - km),
              tiebreakerMs: ms,
              displayMetric: `${formatGeoKm(km)} entfernt`,
              x: localCrGame.geoPin.x,
              y: localCrGame.geoPin.y,
              km,
            });
            ctx.requestRender();
          }
          return true;
        case 'cr-quiz-reveal-toggle': {
          const idx = Number(target.getAttribute('data-idx'));
          if (Number.isFinite(idx)) {
            localCrExpandedQuizIdx = localCrExpandedQuizIdx === idx ? null : idx;
            ctx.requestRender();
          }
          return true;
        }
        case 'cr-finale-reveal-next': {
          clearCrFinaleRevealTimers();
          if (localCrFinaleRevealStep < 3) {
            localCrFinaleRevealStep += 1;
            playSoundKind(localCrFinaleRevealStep === 3 ? 'krone' : 'stein', 1.1);
            ctx.requestRender();
          }
          return true;
        }

        // Finale Mode 3
        case 'cr-finale-stopper-fire':
          if (session && round) {
            playSoundKind('stein', 1.2);
            session.sendRoundAction(round.roundIndex, 'cr_finale_attempt', {
              posPct: localCrGame.barPosPct,
              ms: Math.round(performance.now() - localCrGame.startedAt),
            });
          }
          return true;
        case 'cr-finale-geo-fire':
          if (session && round) {
            const rect = target.getBoundingClientRect();
            const x = clamp(((event.clientX - rect.left) / Math.max(1, rect.width)) * GEO_VIEWBOX_W, 0, GEO_VIEWBOX_W);
            const y = clamp(((event.clientY - rect.top) / Math.max(1, rect.height)) * GEO_VIEWBOX_H, 0, GEO_VIEWBOX_H);
            playSoundKind('stein', 1.15);
            session.sendRoundAction(round.roundIndex, 'cr_finale_attempt', {
              x: Math.round(x * 100) / 100,
              y: Math.round(y * 100) / 100,
              ms: Math.round(performance.now() - localCrGame.startedAt),
            });
          }
          return true;
        case 'cr-finale-num-fire':
          if (session && round) {
            session.sendRoundAction(round.roundIndex, 'cr_finale_attempt', {
              guess: localCrGame.finaleTargetInput,
              ms: Math.round(performance.now() - localCrGame.startedAt),
            });
            localCrGame.finaleTargetInput = '';
            ctx.requestRender();
          }
          return true;
        case 'cr-finale-vorort-submit':
          if (session && round) {
            const ranks = {};
            document.querySelectorAll('[data-cr-vorort-rank]').forEach((el) => {
              if (el instanceof HTMLSelectElement) {
                ranks[el.getAttribute('data-cr-vorort-rank')] = Number(el.value);
              }
            });
            session.sendRoundAction(round.roundIndex, 'cr_finale_vor_ort_rank', { ranks });
          }
          return true;

        default:
          return false;
      }
    }

    function handleInput(event) {
      if (!(event.target instanceof Element)) return false;
      if (event.target.matches('[data-bl-bid-range]') || event.target.matches('[data-bl-bid-number]')) {
        localBlBidValue = Math.round(Number(event.target.value) || 0);
        const other = event.target.matches('[data-bl-bid-range]')
          ? document.querySelector('[data-bl-bid-number]')
          : document.querySelector('[data-bl-bid-range]');
        if (other instanceof HTMLInputElement) other.value = String(localBlBidValue);
        const btn = document.querySelector('[data-team-action="bl-submit-bid"]');
        if (btn) btn.textContent = event.target.min === '0' && event.target.max === '50' ? `±${localBlBidValue}% bieten` : `${localBlBidValue} bieten`;
        return true;
      }
      if (event.target.matches('[data-bl-search]')) {
        localBlSearch = event.target.value || '';
        ctx.requestRender();
        return true;
      }
      if (event.target.matches('[data-bl-est-input]')) {
        localBlEstimationDraft = event.target.value || '';
        return true;
      }
      if (event.target.matches('[data-fk-answer-input]')) {
        localFkAnswerDraft = event.target.value || '';
        return true;
      }
      if (event.target.matches('[data-cr-bet-range]')) {
        localCrBetAmount = Math.max(1, Math.round(Number(event.target.value) || 1));
        const lbl = document.querySelector('.team-chip-bet-val');
        if (lbl) lbl.textContent = `${localCrBetAmount} ${localCrBetAmount === 1 ? 'Chip' : 'Chips'}`;
        return true;
      }
      if (event.target.matches('[data-cr-finale-input]')) {
        localCrGame.finaleTargetInput = event.target.value || '';
        return true;
      }
      return false;
    }

    function clamp(v, min, max) {
      return Math.max(min, Math.min(max, v));
    }

    return {
      isTeamLobby,
      getTeamSettings,
      getTeams,
      validateStart,
      renderWaitingRoomSettings,
      updateTeamRankingRegion,
      startTeamGame,
      advanceTeamRound,
      renderTeamGame,
      renderTeamFinishedScreen,
      handleHostRoundAction,
      handlePrivateMessage,
      handleDemoBotState,
      onTimerTick,
      onTimerExpired,
      handleClick,
      handleInput,
      onCleanup: resetAllLocalState,
    };
  }

  function renderStartPageTeamCards(escapeHtml, activeModeId, isRulesOpen) {
    const TD = App.TeamData;
    const esc = typeof escapeHtml === 'function' ? escapeHtml : (s) => String(s || '');
    const games = (TD && TD.TEAM_GAMES) || [];
    if (!games.length) return '';
    const Z = root.IMPULS_ZEICHEN || {};
    const Teile = root.IMPULS_TEILE;
    const modusZeichen = (id) => {
      const m = Teile && Teile.MODUS && Teile.MODUS[id];
      return (m && Z[m.z]) || '';
    };
    const active = games.find((g) => g.id === activeModeId) || games[0];
    const teamMeta =
      active.id === 'chip_ranking'
        ? '3 Teams · 10 Chips'
        : active.id === 'funkkontakt'
          ? '2–3 Spieler/Team'
          : '2–3 Teams (auch 1v1)';
    const regeln =
      isRulesOpen && App.Rules
        ? App.Rules.renderRulesHtml(App.Rules.getRules(active.id), { headingLevel: 3, compact: true })
        : '';

    const stapelHtml = games
      .map(
        (g) => `
          <button
            type="button"
            class="stapel"
            data-mode="${esc(g.id)}"
            data-play-action="select-team-mode"
            data-mode-id="${esc(g.id)}"
            aria-pressed="${g.id === active.id}"
          >
            <span class="stapel__zahl">Team</span>
            ${modusZeichen(g.id)}
            <span class="stapel__name">${esc(g.shortLabel || g.label)}</span>
          </button>
        `
      )
      .join('');

    return `
      <div class="einsatz einsatz--team" role="group" aria-label="Team-Modi">${stapelHtml}</div>
      <div class="modus-kurz" data-mode="${esc(active.id)}">
        <span class="modus-kurz__farbe">${modusZeichen(active.id)}</span>
        <div>
          <h3>${esc(active.label)}</h3>
          <p>${esc(active.mechanicHint)}</p>
          <span class="modus-kurz__meta">${esc(active.subtitle)} · ${esc(teamMeta)}</span>
        </div>
        <button
          type="button"
          class="knopf knopf--rund knopf--klein"
          data-play-action="start-team-rules"
          data-mode-id="${esc(active.id)}"
          aria-expanded="${Boolean(isRulesOpen)}"
          aria-controls="start-team-regeln"
          aria-label="Regeln zu ${esc(active.label)} zeigen"
          title="Regeln"
        >${Z.info || 'i'}</button>
        <div class="modus-kurz__regeln${isRulesOpen ? ' ist-da' : ''}" id="start-team-regeln">${regeln}</div>
      </div>
    `;
  }

  App.TeamUI = {
    createTeamController,
    renderStartPageTeamCards,
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
