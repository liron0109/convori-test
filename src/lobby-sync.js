/**
 * Lobby-Logik, Runden-Rotation und Peer-to-Peer Synchronisation (WebRTC / PeerJS)
 * mit lokalem BroadcastChannel-Fallback für sofortigen Tab-zu-Tab-Sync.
 */
(function (root) {
  'use strict';

  const App = (root.KonversationApp = root.KonversationApp || {});

  const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const PEER_PREFIX = 'impuls-lobby-v1-';
  const PROFILE_STORAGE_KEY = 'konversations_app_lobby_profile_v1';

  /**
   * Spielerfarben als ids. Die Farbwerte stehen ausschließlich in
   * css/tokens.css (--player-color-<id>); gerendert wird data-player-color.
   */
  const AVATAR_COLORS = [
    { id: 'petrol', label: 'Petrol' },
    { id: 'coral', label: 'Koralle' },
    { id: 'amber', label: 'Bernstein' },
    { id: 'indigo', label: 'Indigo' },
    { id: 'violet', label: 'Violett' },
    { id: 'emerald', label: 'Smaragd' },
    { id: 'rose', label: 'Rosé' },
    { id: 'sky', label: 'Himmelblau' },
    { id: 'teal', label: 'Türkis' },
    { id: 'lime', label: 'Limette' },
    { id: 'plum', label: 'Pflaume' },
    { id: 'slate', label: 'Schiefer' },
  ];

  const DEFAULT_AVATAR_COLOR = AVATAR_COLORS[0].id;

  /**
   * Nur zur Migration: Hex-Werte, die alte Profile/Clients als avatarColor
   * gespeichert bzw. gesendet haben (einzige Farbwerte in JS).
   */
  const LEGACY_AVATAR_COLOR_HEX = {
    '#194553': 'petrol',
    '#e05a47': 'coral',
    '#c97a2b': 'amber',
    '#4f5fd1': 'indigo',
    '#8348c7': 'violet',
    '#1f8a65': 'emerald',
  };

  /** Liefert eine gültige Farb-id (alte Hex-Werte werden abgebildet, Unbekanntes -> Standard). */
  function normalizeAvatarColorId(value, fallback) {
    const raw = typeof value === 'string' ? value.trim().toLowerCase() : '';
    if (AVATAR_COLORS.some((c) => c.id === raw)) return raw;
    if (LEGACY_AVATAR_COLOR_HEX[raw]) return LEGACY_AVATAR_COLOR_HEX[raw];
    return fallback === undefined ? DEFAULT_AVATAR_COLOR : fallback;
  }

  function generateLobbyCode() {
    let code = '';
    for (let i = 0; i < 6; i += 1) {
      const idx = Math.floor(Math.random() * CODE_ALPHABET.length);
      code += CODE_ALPHABET[idx];
    }
    return code;
  }

  function normalizeLobbyCode(raw) {
    return String(raw || '')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 6);
  }

  function formatLobbyCode(code) {
    const clean = normalizeLobbyCode(code);
    if (clean.length <= 3) return clean;
    return `${clean.slice(0, 3)}-${clean.slice(3)}`;
  }

  function generatePlayerId() {
    return `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  const SESSION_PLAYER_ID_KEY = 'konversations_app_tab_player_id_v1';

  function getTabPlayerId() {
    try {
      if (root.sessionStorage) {
        const existing = root.sessionStorage.getItem(SESSION_PLAYER_ID_KEY);
        if (existing) return existing;
        const fresh = generatePlayerId();
        root.sessionStorage.setItem(SESSION_PLAYER_ID_KEY, fresh);
        return fresh;
      }
    } catch (_err) {
      // Fallback
    }
    return generatePlayerId();
  }

  function loadPlayerProfile() {
    const tabId = getTabPlayerId();
    const fallback = {
      id: tabId,
      name: '',
      avatarColor: DEFAULT_AVATAR_COLOR,
    };
    try {
      const raw = root.localStorage && root.localStorage.getItem(PROFILE_STORAGE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return {
        id: tabId,
        name: typeof parsed.name === 'string' ? parsed.name.slice(0, 24) : '',
        avatarColor: normalizeAvatarColorId(parsed.avatarColor),
      };
    } catch (_err) {
      return fallback;
    }
  }

  function savePlayerProfile(profile) {
    try {
      if (root.localStorage) {
        const stored = { ...profile, avatarColor: normalizeAvatarColorId(profile && profile.avatarColor) };
        root.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(stored));
      }
    } catch (_err) {
      // Ignorieren
    }
  }

  function buildShareUrl(code) {
    const clean = normalizeLobbyCode(code);
    try {
      const url = new URL(root.location.href);
      url.searchParams.set('lobby', clean);
      url.hash = '';
      return url.toString();
    } catch (_err) {
      return `?lobby=${encodeURIComponent(clean)}`;
    }
  }

  function createDefaultLobbySettings(initialFormatId) {
    const allIds = App.PlayData.PLAY_FORMATS.map((f) => f.id);
    const validInitial = allIds.includes(initialFormatId)
      ? initialFormatId
      : allIds[0];
    const defaultTimer =
      App.PlayLogic && typeof App.PlayLogic.clampRoundTimerSeconds === 'function'
        ? App.PlayLogic.clampRoundTimerSeconds(
            App.PlayData.ROUND_TIMER_CONFIG
              ? App.PlayData.ROUND_TIMER_CONFIG.defaultSeconds
              : 30
          )
        : 30;
    const defaultPleaTimer =
      App.PlayLogic && typeof App.PlayLogic.clampPleaTimerSeconds === 'function'
        ? App.PlayLogic.clampPleaTimerSeconds(
            App.PlayData.OVERRATED_CONFIG &&
              App.PlayData.OVERRATED_CONFIG.pleaTimer
              ? App.PlayData.OVERRATED_CONFIG.pleaTimer.defaultSeconds
              : 20
          )
        : 20;
    const defaultTop3Variant =
      App.PlayData && App.PlayData.TOP3_CONFIG && App.PlayData.TOP3_CONFIG.defaultVariant
        ? App.PlayData.TOP3_CONFIG.defaultVariant
        : 'pool';
    const defaultAdvocatusPrep =
      App.PlayLogic && typeof App.PlayLogic.clampAdvocatusPrepSeconds === 'function'
        ? App.PlayLogic.clampAdvocatusPrepSeconds(
            App.PlayData.ADVOCATUS_CONFIG && App.PlayData.ADVOCATUS_CONFIG.prepTimer
              ? App.PlayData.ADVOCATUS_CONFIG.prepTimer.defaultSeconds
              : 20
          )
        : 20;
    const defaultAdvocatusSpeech =
      App.PlayLogic && typeof App.PlayLogic.clampAdvocatusSpeechSeconds === 'function'
        ? App.PlayLogic.clampAdvocatusSpeechSeconds(
            App.PlayData.ADVOCATUS_CONFIG && App.PlayData.ADVOCATUS_CONFIG.speechTimer
              ? App.PlayData.ADVOCATUS_CONFIG.speechTimer.defaultSeconds
              : 60
          )
        : 60;
    const defaultAdvocatusVote =
      App.PlayLogic && typeof App.PlayLogic.clampAdvocatusVoteSeconds === 'function'
        ? App.PlayLogic.clampAdvocatusVoteSeconds(
            App.PlayData.ADVOCATUS_CONFIG && App.PlayData.ADVOCATUS_CONFIG.voteTimer
              ? App.PlayData.ADVOCATUS_CONFIG.voteTimer.defaultSeconds
              : 20
          )
        : 20;
    const relaxedPreset =
      App.PlayData && typeof App.PlayData.getGamePresetById === 'function'
        ? App.PlayData.getGamePresetById('relaxed')
        : null;
    const defaultFormats =
      relaxedPreset && Array.isArray(relaxedPreset.selectedFormats)
        ? relaxedPreset.selectedFormats.filter((id) => allIds.includes(id))
        : allIds.slice();
    return {
      preset: 'relaxed', // 'quick' | 'relaxed' | 'extended' | 'custom'
      modeType: 'mixed', // 'single' | 'mixed' | 'quick'
      selectedFormats: defaultFormats.length > 0 ? defaultFormats : allIds.slice(),
      singleFormat: validInitial,
      rotationOrder: 'balanced_random', // 'sequential' | 'balanced_random'
      roundCount: relaxedPreset && relaxedPreset.roundCount ? relaxedPreset.roundCount : 7,
      subRoundsPerMode:
        relaxedPreset && relaxedPreset.subRoundsPerMode ? relaxedPreset.subRoundsPerMode : 2, // 1 | 2 | 3
      roundTimerSeconds:
        relaxedPreset && relaxedPreset.roundTimerSeconds
          ? relaxedPreset.roundTimerSeconds
          : defaultTimer,
      pleaTimerSeconds: defaultPleaTimer,
      advocatusPrepSeconds: defaultAdvocatusPrep,
      advocatusSpeechSeconds: defaultAdvocatusSpeech,
      advocatusVoteSeconds: defaultAdvocatusVote,
      top3Variant:
        relaxedPreset && relaxedPreset.top3Variant
          ? relaxedPreset.top3Variant
          : defaultTop3Variant, // 'pool' | 'freetext' | 'group_ranking'
      finaleType:
        relaxedPreset && relaxedPreset.finaleType ? relaxedPreset.finaleType : 'risk_ladder', // 'all_in' | 'risk_ladder' | 'grand_duel' | 'random' | 'none'
      vibe: 'all',
      baseMode: 'ffa', // 'ffa' | 'coop' | 'team'
      showModeIntro: false, // Einsteiger-Modus: einmalige Kurz-Erklärung vor jedem neuen FFA-Modus
      coopSettings:
        App.CoopLogic && typeof App.CoopLogic.createDefaultCoopSettings === 'function'
          ? App.CoopLogic.createDefaultCoopSettings()
          : null,
      teamSettings:
        App.TeamLogic && typeof App.TeamLogic.createDefaultTeamSettings === 'function'
          ? App.TeamLogic.createDefaultTeamSettings()
          : null,
      source: 'app',
    };
  }

  /**
   * Wendet eines der 3 Spiel-Presets ('quick' | 'relaxed' | 'extended') oder 'custom' an.
   * Der Modus-Typ (Rotation / Einzeln / Quick) wird separat gewählt und bleibt erhalten.
   */
  function applyGamePreset(currentSettings, presetId) {
    const base = { ...(currentSettings || createDefaultLobbySettings()) };
    if (presetId === 'custom') {
      return { ...base, preset: 'custom' };
    }
    const preset =
      App.PlayData && typeof App.PlayData.getGamePresetById === 'function'
        ? App.PlayData.getGamePresetById(presetId)
        : null;
    if (!preset || preset.id === 'custom') {
      return { ...base, preset: 'custom' };
    }
    const allIds = App.PlayData.PLAY_FORMATS.map((f) => f.id);
    const validFormats = Array.isArray(preset.selectedFormats)
      ? preset.selectedFormats.filter((id) => allIds.includes(id))
      : allIds.slice();
    return {
      ...base,
      preset: preset.id,
      modeType: base.modeType || preset.modeType || 'mixed',
      selectedFormats: validFormats.length > 0 ? validFormats : allIds.slice(),
      roundCount:
        typeof preset.roundCount === 'number' ? preset.roundCount : base.roundCount || 6,
      subRoundsPerMode:
        typeof preset.subRoundsPerMode === 'number'
          ? preset.subRoundsPerMode
          : base.subRoundsPerMode || 2,
      roundTimerSeconds:
        typeof preset.roundTimerSeconds === 'number'
          ? preset.roundTimerSeconds
          : base.roundTimerSeconds || 90,
      rotationOrder: preset.rotationOrder || base.rotationOrder || 'balanced_random',
      top3Variant: preset.top3Variant || base.top3Variant || 'group_ranking',
      finaleType: preset.finaleType || base.finaleType || 'none',
    };
  }

  /** Obergrenze für Phasen-Timer mit eigener Dauer (Top 3: doppelter Runden-Timer). */
  const MAX_CUSTOM_TIMER_SECONDS = 360;

  /**
   * Timer-Schnappschuss einer Runde (round.timing). Wird beim Erzeugen jeder Runde
   * aus den Lobby-Einstellungen eingefroren; alle Phasen-Timer der Runde lesen daraus.
   * Änderungen im laufenden Spiel wirken dadurch erst ab der nächsten Runde.
   * Top 3 bekommt in allen Phasen den doppelten Runden-Timer (höchstens 360 s).
   * @param {any} settings
   */
  function createRoundTiming(settings) {
    const s = settings || {};
    const PL = App.PlayLogic;
    const roundSeconds = PL.clampRoundTimerSeconds(s.roundTimerSeconds);
    return {
      roundSeconds,
      top3Seconds: Math.min(MAX_CUSTOM_TIMER_SECONDS, roundSeconds * 2),
      pleaSeconds: PL.clampPleaTimerSeconds(s.pleaTimerSeconds),
      advocatusPrepSeconds: PL.clampAdvocatusPrepSeconds(s.advocatusPrepSeconds),
      advocatusSpeechSeconds: PL.clampAdvocatusSpeechSeconds(s.advocatusSpeechSeconds),
      advocatusVoteSeconds: PL.clampAdvocatusVoteSeconds(s.advocatusVoteSeconds),
    };
  }

  /**
   * Erzeugt ein synchronisiertes Timer-Objekt auf Basis des Host-Timestamps.
   * @param {number} durationSeconds
   * @param {{ autoStart?: boolean; now?: number; customDuration?: boolean }} [options]
   */
  function createSyncTimer(durationSeconds, options) {
    const rawCustom = Number(durationSeconds);
    const duration =
      options && options.customDuration
        ? Math.max(
            1,
            Math.min(
              MAX_CUSTOM_TIMER_SECONDS,
              Number.isFinite(rawCustom) && rawCustom > 0 ? Math.round(rawCustom) : 20
            )
          )
        : App.PlayLogic && typeof App.PlayLogic.clampRoundTimerSeconds === 'function'
          ? App.PlayLogic.clampRoundTimerSeconds(durationSeconds)
          : Math.max(10, Math.min(180, Math.round(Number(durationSeconds) || 30)));
    const autoStart = Boolean(options && options.autoStart);
    const now = options && typeof options.now === 'number' ? options.now : Date.now();
    return {
      duration,
      remaining: duration,
      running: autoStart,
      startedAt: autoStart ? now : null,
      endsAt: autoStart ? now + duration * 1000 : null,
    };
  }

  /**
   * Berechnet die verbleibende Timer-Zeit in Millisekunden anhand der synchronisierten Host-Zeit.
   * @param {any} timer
   * @param {number} hostNowMs
   * @returns {number}
   */
  function computeTimerRemainingMs(timer, hostNowMs) {
    if (!timer) return 0;
    if (!timer.running) {
      return Math.max(0, Math.round((Number(timer.remaining) || 0) * 1000));
    }
    const now = typeof hostNowMs === 'number' ? hostNowMs : Date.now();
    if (typeof timer.endsAt === 'number') {
      return Math.max(0, timer.endsAt - now);
    }
    if (typeof timer.startedAt === 'number') {
      const elapsedMs = Math.max(0, now - timer.startedAt);
      return Math.max(0, Math.round((Number(timer.remaining) || 0) * 1000) - elapsedMs);
    }
    return Math.max(0, Math.round((Number(timer.remaining) || 0) * 1000));
  }

  /**
   * Berechnet die verbleibende Timer-Zeit in ganzen Sekunden (aufgerundet solange aktiv).
   * @param {any} timer
   * @param {number} hostNowMs
   * @returns {number}
   */
  function computeTimerRemainingSeconds(timer, hostNowMs) {
    const ms = computeTimerRemainingMs(timer, hostNowMs);
    if (!timer || !timer.running) {
      return Math.max(0, Math.floor(ms / 1000));
    }
    return Math.max(0, Math.ceil(ms / 1000));
  }

  /**
   * Erzeugt den Zustand einer neuen Runde (siehe createRoundStateBase) und friert
   * dabei config.timing (createRoundTiming) als round.timing ein.
   * @param {any} config
   */
  function createRoundState(config) {
    return { ...createRoundStateBase(config), timing: config.timing || null };
  }

  /**
   * Erzeugt einen generischen Runden-Zustand (Phase input/reveal, Teilnehmer-Snapshot,
   * geheime Abgaben-Zähler, synchronisierter Timer). Wiederverwendbar für alle Spielmodi.
   *
   * @param {{
   *   roundIndex: number;
   *   formatId: string;
   *   participantIds: string[];
   *   timerSeconds: number;
   *   timing?: any;
   *   now?: number;
   * }} config
   */
  function createRoundStateBase(config) {
    const formatConfig = App.PlayData.getFormatById(config.formatId);
    const mp = formatConfig && formatConfig.multiplayer ? formatConfig.multiplayer : null;
    const isInteractive = Boolean(mp && mp.interactive);
    const now = typeof config.now === 'number' ? config.now : Date.now();
    // Top 3: schon die Eingabe-Phase läuft mit dem doppelten Runden-Timer
    const useTop3Timer = Boolean(config.timing) && config.formatId === 'nischen_top_3';
    const timer = createSyncTimer(useTop3Timer ? config.timing.top3Seconds : config.timerSeconds, {
      autoStart: isInteractive,
      customDuration: useTop3Timer,
      now,
    });

    const participantIds = Array.isArray(config.participantIds)
      ? config.participantIds.slice()
      : [];

    // Just-in-time Intro-Karte vor einem zum ersten Mal gespielten Modus (Einsteiger-Schalter)
    if (config.modeIntroPhase) {
      const pausedTimer = createSyncTimer(config.timerSeconds || 90, {
        autoStart: false,
        now,
      });
      return {
        roundIndex: config.roundIndex,
        formatId: config.formatId,
        phase: 'mode_intro',
        isInteractive: true,
        votingOpen: true,
        autoSubmitDrafts: false,
        activeVoteKey: 'mode_intro',
        participantIds,
        eligibleVoterIds: participantIds.slice(),
        submittedPlayerIds: [],
        submittedCount: 0,
        earlyResolveAt: null,
        timer: pausedTimer,
        ou: null,
        grenze: null,
        top3: null,
        ad: null,
        dg: null,
        mm: null,
        ba: null,
        sr: null,
        rl: null,
        gd: null,
        allIn: null,
        reveal: null,
        resolvedAt: null,
        resolvedReason: null,
      };
    }

    // Vor-Phase für Finale 1: All-In Wette (geheimer Einsatz vor der letzten Runde, Karte bleibt verdeckt)
    if (config.allInWagerPhase) {
      const wagerSec =
        (App.PlayData &&
          App.PlayData.FINALE_CONFIG &&
          App.PlayData.FINALE_CONFIG.allIn &&
          App.PlayData.FINALE_CONFIG.allIn.wagerTimerSeconds) ||
        20;
      const wagerTimer = createSyncTimer(wagerSec, {
        autoStart: true,
        customDuration: true,
        now,
      });
      return {
        roundIndex: config.roundIndex,
        formatId: config.formatId,
        phase: 'all_in_wager',
        isInteractive: true,
        votingOpen: true,
        autoSubmitDrafts: true,
        activeVoteKey: 'all_in_wager',
        participantIds,
        eligibleVoterIds: participantIds.slice(),
        submittedPlayerIds: [],
        submittedCount: 0,
        earlyResolveAt: null,
        timer: wagerTimer,
        ou: null,
        grenze: null,
        top3: null,
        ad: null,
        dg: null,
        mm: null,
        ba: null,
        sr: null,
        rl: null,
        gd: null,
        allIn: config.allIn || { active: true },
        reveal: null,
        resolvedAt: null,
        resolvedReason: null,
      };
    }

    // Finale 2: Risiko-Leiter (3-Stufen Push-Your-Luck nach der letzten regulären Runde)
    if (config.formatId === 'finale_risk_ladder') {
      const rlCfg = config.riskLadder || {};
      const fCfg =
        (App.PlayData &&
          App.PlayData.FINALE_CONFIG &&
          App.PlayData.FINALE_CONFIG.riskLadder) || {
          stageTimerSeconds: 30,
          potSteps: [2, 4, 6],
        };
      const stageItems = Array.isArray(rlCfg.stageItems) ? rlCfg.stageItems : [];
      const firstStage = stageItems[0] || { formatId: 'entweder_oder', card: null };
      const firstScale =
        firstStage.formatId === 'grenze_ziehen' &&
        App.PlayLogic &&
        typeof App.PlayLogic.normalizeGrenzeScale === 'function'
          ? App.PlayLogic.normalizeGrenzeScale(firstStage.card)
          : null;
      const rlTimer = createSyncTimer(fCfg.stageTimerSeconds || 30, {
        autoStart: participantIds.length > 0,
        customDuration: true,
        now,
      });
      return {
        roundIndex: config.roundIndex,
        formatId: 'finale_risk_ladder',
        phase: 'rl_stage',
        isInteractive: true,
        votingOpen: true,
        autoSubmitDrafts: true,
        activeVoteKey: 'rl_stage_0',
        participantIds,
        eligibleVoterIds: participantIds.slice(),
        submittedPlayerIds: [],
        submittedCount: 0,
        earlyResolveAt: null,
        timer: rlTimer,
        ou: null,
        grenze: null,
        top3: null,
        ad: null,
        dg: null,
        mm: null,
        ba: null,
        sr: null,
        rl: {
          stageIndex: 0,
          totalStages: fCfg.totalStages || 3,
          potSteps: Array.isArray(fCfg.potSteps) ? fCfg.potSteps.slice() : [2, 4, 6],
          stageItems,
          currentFormatId: firstStage.formatId,
          currentCard: firstStage.card,
          currentScale: firstScale,
          activeClimberIds: participantIds.slice(),
          securedByPlayerId: {},
          eliminatedIds: [],
          courageBonusPlayerId: null,
          courageBonusPoints: 0,
          showdown: null,
          lastStageResult: null,
          stageHistory: [],
          stepIndex: 0,
        },
        gd: null,
        allIn: null,
        reveal: null,
        resolvedAt: null,
        resolvedReason: null,
      };
    }

    // Finale 3: Das Große Duell (50/50-Debatten-Showdown der Top 2 vor der Jury)
    if (config.formatId === 'finale_grand_duel') {
      const gdCfg = config.grandDuel || {};
      const fCfg =
        (App.PlayData &&
          App.PlayData.FINALE_CONFIG &&
          App.PlayData.FINALE_CONFIG.grandDuel) || {
          prepSeconds: 15,
        };
      const gdTimer = createSyncTimer(fCfg.prepSeconds || 15, {
        autoStart: Boolean(gdCfg.canRun),
        customDuration: true,
        now,
      });
      return {
        roundIndex: config.roundIndex,
        formatId: 'finale_grand_duel',
        phase: gdCfg.canRun ? 'gd_prep' : 'reveal',
        isInteractive: true,
        votingOpen: false,
        autoSubmitDrafts: false,
        activeVoteKey: 'gd_prep',
        participantIds,
        eligibleVoterIds: [],
        submittedPlayerIds: [],
        submittedCount: 0,
        earlyResolveAt: null,
        timer: gdTimer,
        ou: null,
        grenze: null,
        top3: null,
        ad: null,
        dg: null,
        mm: null,
        ba: null,
        sr: null,
        rl: null,
        gd: {
          canRun: Boolean(gdCfg.canRun),
          thesis: gdCfg.thesis || null,
          duellantAId: gdCfg.duellantAId || null,
          duellantBId: gdCfg.duellantBId || null,
          juryPlayerIds: Array.isArray(gdCfg.juryPlayerIds) ? gdCfg.juryPlayerIds.slice() : [],
          lotUsed: Boolean(gdCfg.lotUsed),
          lotReason: gdCfg.lotReason || null,
          tiedCandidateIds: Array.isArray(gdCfg.tiedCandidateIds)
            ? gdCfg.tiedCandidateIds.slice()
            : [],
          stepIndex: 0,
        },
        allIn: null,
        reveal: null,
        resolvedAt: null,
        resolvedReason: null,
      };
    }

    if (config.formatId === 'advocatus_diaboli') {
      const adCfg = config.advocatus || {};
      const speakerOrder =
        Array.isArray(adCfg.speakerOrder) && adCfg.speakerOrder.length > 0
          ? adCfg.speakerOrder.slice()
          : shuffleArray(participantIds);
      const prepSeconds =
        App.PlayLogic && typeof App.PlayLogic.clampAdvocatusPrepSeconds === 'function'
          ? App.PlayLogic.clampAdvocatusPrepSeconds(adCfg.prepSeconds)
          : 20;
      const speechSeconds =
        App.PlayLogic && typeof App.PlayLogic.clampAdvocatusSpeechSeconds === 'function'
          ? App.PlayLogic.clampAdvocatusSpeechSeconds(adCfg.speechSeconds)
          : 60;
      const startInPrep = prepSeconds > 0;
      const adTimer = createSyncTimer(startInPrep ? prepSeconds : speechSeconds, {
        autoStart: speakerOrder.length > 0,
        customDuration: true,
        now,
      });

      return {
        roundIndex: config.roundIndex,
        formatId: config.formatId,
        phase: startInPrep ? 'prep' : 'speech',
        isInteractive: true,
        votingOpen: false,
        autoSubmitDrafts: false,
        activeVoteKey: startInPrep ? 'ad_prep_0' : 'ad_speech_0',
        participantIds,
        eligibleVoterIds: [],
        submittedPlayerIds: [],
        submittedCount: 0,
        earlyResolveAt: null,
        timer: adTimer,
        ou: null,
        grenze: null,
        top3: null,
        ad: {
          speakerOrder,
          turnIndex: 0,
          currentSpeakerId: speakerOrder[0] || null,
          // These bleibt in der Vorbereitung geheim (nur Host + Redner), öffentlich erst ab der Rede
          currentCard: startInPrep ? null : adCfg.initialCard || config.card || null,
          completedTurns: [],
          currentTurnResult: null,
          turnTwistRevealed: false,
          stepIndex: 0,
        },
        dg: null,
        mm: null,
        ba: null,
        sr: null,
        rl: null,
        gd: null,
        allIn: config.allIn || null,
        reveal: null,
        resolvedAt: null,
        resolvedReason: null,
      };
    }

    if (config.formatId === 'doppelgaenger') {
      const dgCfg = config.doppelgaenger || {};
      const targetPlayerId = dgCfg.targetPlayerId || participantIds[0] || null;
      return {
        roundIndex: config.roundIndex,
        formatId: config.formatId,
        phase: 'input',
        isInteractive: true,
        votingOpen: true,
        autoSubmitDrafts: true,
        activeVoteKey: 'dg_input',
        participantIds,
        eligibleVoterIds: participantIds.slice(),
        submittedPlayerIds: [],
        submittedCount: 0,
        earlyResolveAt: null,
        timer,
        ou: null,
        grenze: null,
        top3: null,
        ad: null,
        dg: {
          targetPlayerId,
          options: [],
          collidingPlayerIds: [],
          stepIndex: 0,
        },
        mm: null,
        ba: null,
        sr: null,
        rl: null,
        gd: null,
        allIn: config.allIn || null,
        reveal: null,
        resolvedAt: null,
        resolvedReason: null,
      };
    }

    if (config.formatId === 'match_me') {
      const mmCfg = config.matchMe || {};
      const stageCards = Array.isArray(mmCfg.stageCards) ? mmCfg.stageCards.slice(0, 3) : [];
      const currentCard = stageCards[0] || config.card || null;
      const pointsByPlayerId = {};
      participantIds.forEach((pid) => {
        pointsByPlayerId[pid] = 0;
      });
      return {
        roundIndex: config.roundIndex,
        formatId: config.formatId,
        phase: 'mm_stage',
        isInteractive: true,
        votingOpen: true,
        autoSubmitDrafts: true,
        activeVoteKey: 'mm_stage_0',
        participantIds,
        eligibleVoterIds: participantIds.slice(),
        submittedPlayerIds: [],
        submittedCount: 0,
        earlyResolveAt: null,
        timer,
        ou: null,
        grenze: null,
        top3: null,
        ad: null,
        dg: null,
        mm: {
          stageIndex: 0,
          totalStages: 3,
          stageCards,
          currentCard,
          activePlayerIds: participantIds.slice(),
          eliminatedPlayerIds: [],
          pointsByPlayerId,
          stageHistory: [],
          currentStageResult: null,
        },
        ba: null,
        sr: null,
        rl: null,
        gd: null,
        allIn: config.allIn || null,
        reveal: null,
        resolvedAt: null,
        resolvedReason: null,
      };
    }

    if (config.formatId === 'beste_antwort') {
      return {
        roundIndex: config.roundIndex,
        formatId: config.formatId,
        phase: 'input',
        isInteractive: true,
        votingOpen: true,
        autoSubmitDrafts: true,
        activeVoteKey: 'ba_input',
        participantIds,
        eligibleVoterIds: participantIds.slice(),
        submittedPlayerIds: [],
        submittedCount: 0,
        earlyResolveAt: null,
        timer,
        ou: null,
        grenze: null,
        top3: null,
        ad: null,
        dg: null,
        mm: null,
        ba: {
          currentIndex: 0,
          totalItems: 0,
          currentItem: null,
        },
        sr: null,
        rl: null,
        gd: null,
        allIn: config.allIn || null,
        reveal: null,
        resolvedAt: null,
        resolvedReason: null,
      };
    }

    if (config.formatId === 'skalen_ranking') {
      const srLabels =
        App.PlayLogic && typeof App.PlayLogic.normalizeSkalenRankingLabels === 'function'
          ? App.PlayLogic.normalizeSkalenRankingLabels(config.card)
          : { lowLabel: 'Extrem niedrig', highLabel: 'Extrem hoch' };
      const srCfg =
        (App.PlayData && App.PlayData.SKALEN_RANKING_CONFIG) || { scaleMin: 1, scaleMax: 10 };
      return {
        roundIndex: config.roundIndex,
        formatId: config.formatId,
        phase: 'input',
        isInteractive: true,
        votingOpen: true,
        autoSubmitDrafts: true,
        activeVoteKey: 'sr_input',
        participantIds,
        eligibleVoterIds: participantIds.slice(),
        submittedPlayerIds: [],
        submittedCount: 0,
        earlyResolveAt: null,
        timer,
        ou: null,
        grenze: null,
        top3: null,
        ad: null,
        dg: null,
        mm: null,
        ba: null,
        sr: {
          scaleMin: srCfg.scaleMin || 1,
          scaleMax: srCfg.scaleMax || 10,
          lowLabel: srLabels.lowLabel,
          highLabel: srLabels.highLabel,
          cards: [],
          activeAuthorIds: [],
        },
        rl: null,
        gd: null,
        allIn: config.allIn || null,
        reveal: null,
        resolvedAt: null,
        resolvedReason: null,
      };
    }

    const supportsAutoSubmitDraft = Boolean(mp && mp.supportsAutoSubmitDraft);
    const activeVoteKey = config.formatId === 'nischen_top_3' ? 'top3_input' : 'main';

    return {
      roundIndex: config.roundIndex,
      formatId: config.formatId,
      phase: isInteractive ? 'input' : 'reveal',
      isInteractive,
      votingOpen: isInteractive,
      autoSubmitDrafts: isInteractive && supportsAutoSubmitDraft,
      activeVoteKey,
      participantIds,
      eligibleVoterIds: participantIds.slice(),
      submittedPlayerIds: [],
      submittedCount: 0,
      earlyResolveAt: null,
      timer,
      ou: null,
      grenze:
        config.formatId === 'grenze_ziehen' &&
        App.PlayLogic &&
        typeof App.PlayLogic.normalizeGrenzeScale === 'function'
          ? App.PlayLogic.normalizeGrenzeScale(config.card)
          : null,
      top3:
        config.formatId === 'nischen_top_3'
          ? {
              variant:
                config.top3Variant === 'quick_vote'
                  ? 'quick_vote'
                  : config.top3Variant === 'group_ranking'
                    ? 'group_ranking'
                    : config.top3Variant === 'freetext'
                      ? 'freetext'
                      : 'pool',
              spotlightPlayerId: null,
              spotlightEntries: null,
              pool: [],
              quickPool: [],
              groupPool: [],
              unmatchedGroups: [],
              completedTop3PlayerIds: [],
              incompleteTop3PlayerIds: [],
            }
          : null,
      ad: null,
      dg: null,
      mm: null,
      ba: null,
      sr: null,
      rl: null,
      gd: null,
      allIn: config.allIn || null,
      reveal: null,
      resolvedAt: null,
      resolvedReason: null,
    };
  }

  function isFormatAvailableForPlayerCount(formatId, playerCount) {
    if (formatId === 'skalen_ranking') {
      const maxPlayers =
        (App.PlayData &&
          App.PlayData.SKALEN_RANKING_CONFIG &&
          App.PlayData.SKALEN_RANKING_CONFIG.maxPlayers) ||
        10;
      if (typeof playerCount === 'number' && Number.isFinite(playerCount) && playerCount > maxPlayers) {
        return false;
      }
    }
    return true;
  }

  function getQuickModeFormats(options) {
    const playerCount =
      options && typeof options.playerCount === 'number' ? options.playerCount : null;
    return App.PlayData.PLAY_FORMATS.map((f) => f.id).filter(
      (id) => id !== 'advocatus_diaboli' && isFormatAvailableForPlayerCount(id, playerCount)
    );
  }

  function getActiveFormatList(settings, options) {
    const allIds = App.PlayData.PLAY_FORMATS.map((f) => f.id);
    const playerCount =
      options && typeof options.playerCount === 'number' ? options.playerCount : null;
    const excludeUnavailable = Boolean(options && options.excludeUnavailable);
    if (!settings) return [allIds[0]];
    if (settings.modeType === 'quick') {
      return getQuickModeFormats({ playerCount });
    }
    if (settings.modeType === 'single') {
      const single = allIds.includes(settings.singleFormat)
        ? settings.singleFormat
        : allIds[0];
      if (excludeUnavailable && !isFormatAvailableForPlayerCount(single, playerCount)) {
        return [];
      }
      return [single];
    }
    const valid = Array.isArray(settings.selectedFormats)
      ? settings.selectedFormats.filter(
          (id) => allIds.includes(id) && isFormatAvailableForPlayerCount(id, playerCount)
        )
      : [];
    if (valid.length > 0) return valid;
    const availableAll = allIds.filter((id) => isFormatAvailableForPlayerCount(id, playerCount));
    return availableAll.length > 0 ? availableAll : allIds.slice();
  }

  function shuffleArray(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  /**
   * Erzeugt die Runden-Reihenfolge der Spielmodi für `roundCount` Runden.
   * - 'sequential': feste Reihenfolge reihum
   * - 'balanced_random': ausgeglichen zufällig (jeder gewählte Modus kommt gleichmäßig dran,
   *   ohne doppelte Wiederholung an Blockgrenzen)
   */
  function buildFormatSequence(settings, options) {
    const formats = getActiveFormatList(settings, options);
    if (formats.length === 0) return [];
    if (settings && settings.modeType === 'quick') {
      return settings.rotationOrder === 'balanced_random'
        ? shuffleArray(formats)
        : formats.slice();
    }
    const totalRounds = Math.max(1, Math.min(20, Math.floor(Number(settings.roundCount) || 6)));

    if (formats.length === 1) {
      return Array.from({ length: totalRounds }, () => formats[0]);
    }

    if (settings.rotationOrder === 'sequential') {
      return Array.from(
        { length: totalRounds },
        (_, idx) => formats[idx % formats.length]
      );
    }

    // balanced_random: Blöcke mischen, damit alle Modi gleichmäßig drankommen
    const seq = [];
    while (seq.length < totalRounds) {
      let chunk = shuffleArray(formats);
      if (seq.length > 0 && chunk[0] === seq[seq.length - 1] && chunk.length > 1) {
        const swapIdx = 1 + Math.floor(Math.random() * (chunk.length - 1));
        const tmp = chunk[0];
        chunk[0] = chunk[swapIdx];
        chunk[swapIdx] = tmp;
      }
      for (let i = 0; i < chunk.length && seq.length < totalRounds; i += 1) {
        seq.push(chunk[i]);
      }
    }
    return seq;
  }

  const DEFAULT_SUBROUNDS_PER_MODE = 3;

  function getConfiguredSubRoundsPerMode(settings) {
    if (settings && settings.modeType === 'quick') return 1;
    const raw = Number(settings && settings.subRoundsPerMode);
    if (Number.isFinite(raw) && raw >= 1 && raw <= 3) {
      return Math.round(raw);
    }
    return DEFAULT_SUBROUNDS_PER_MODE;
  }

  /**
   * Gibt zurück, wie viele Schedule-Unterrunden ein Modus-Block erzeugt:
   * - 'nischen_top_3': bei top3Variant === 'group_ranking' (oder Quick) reguläre Unterrunden (1/2/3),
   *   sonst genau N Spotlight-Unterrunden (N = Spielerzahl).
   * - 'doppelgaenger': genau N Unterrunden (N = Spielerzahl), damit jeder 1× Fokus ist.
   * - 'advocatus_diaboli' & 'match_me': 1 Schedule-Eintrag (steuert intern N Züge bzw. bis zu 3 Stufen).
   * - Alle anderen Modi: `settings.subRoundsPerMode` (1 / 2 / 3).
   */
  function getSubRoundCountForFormat(formatId, playerCount, settings) {
    if (settings && settings.modeType === 'quick') return 1;
    const subRounds = getConfiguredSubRoundsPerMode(settings);
    const n = Math.max(1, Math.floor(Number(playerCount) || 1));
    if (formatId === 'nischen_top_3') {
      if (settings && settings.top3Variant === 'group_ranking') {
        return subRounds;
      }
      return n;
    }
    if (formatId === 'doppelgaenger') return n;
    if (formatId === 'advocatus_diaboli' || formatId === 'match_me') return 1;
    return subRounds;
  }

  /**
   * Gibt die sichtbare Anzahl kleiner Spielrunden/Züge eines Modus-Blocks zurück
   * (inkl. N Redner-Züge bei Advocatus Diaboli für Vorschau-Anzeigen).
   */
  function getDisplaySubRoundCountForFormat(formatId, playerCount, settings) {
    if (settings && settings.modeType === 'quick') return 1;
    const subRounds = getConfiguredSubRoundsPerMode(settings);
    const n = Math.max(1, Math.floor(Number(playerCount) || 1));
    if (formatId === 'nischen_top_3') {
      if (settings && settings.top3Variant === 'group_ranking') {
        return subRounds;
      }
      return n;
    }
    if (formatId === 'advocatus_diaboli' || formatId === 'doppelgaenger') {
      return n;
    }
    if (formatId === 'match_me') return 1;
    return subRounds;
  }

  /**
   * Prüft für das All-In-Finale im Mix-Modus, ob ein Modus für den allerletzten Slot geeignet ist:
   * - Overrated / Underrated wird im Mix-Modus NIE auf den letzten Slot gelegt.
   * - Beste Antwort, Nischen-Top-3 (Gruppen-Ranking) & Entweder-oder erst ab 5+ Spielern.
   */
  function isEligibleForAllInLastSlot(formatId, playerCount, settings) {
    const n = Math.max(1, Math.floor(Number(playerCount) || 1));
    const minEasy =
      (App.PlayData &&
        App.PlayData.FINALE_CONFIG &&
        App.PlayData.FINALE_CONFIG.allIn &&
        App.PlayData.FINALE_CONFIG.allIn.minPlayersForEasyLastSlot) ||
      5;
    if (formatId === 'overrated_underrated') return false;
    if (n < minEasy) {
      if (formatId === 'beste_antwort' || formatId === 'entweder_oder') {
        return false;
      }
      if (
        formatId === 'nischen_top_3' &&
        settings &&
        (settings.top3Variant === 'group_ranking' || settings.modeType === 'quick')
      ) {
        return false;
      }
    }
    return true;
  }

  /**
   * Erstellt einen vollständigen, synchronisierbaren Runden-Spielplan inkl. Karten.
   * `settings.roundCount` zählt die Modus-Blöcke; jeder Block wird in seine
   * fairen Unterrunden (`subRoundsPerMode` bzw. N bei Spotlight-Modi) expandiert.
   *
   * @param {any} settings
   * @param {any[]} customCards
   * @param {{ playerCount?: number; finaleType?: string }} [options]
   */
  function buildGameSchedule(settings, customCards, options) {
    const playerCount = Math.max(
      1,
      Math.floor(Number(options && options.playerCount) || 1)
    );
    const finaleType =
      (options && options.finaleType) || (settings && settings.finaleType) || 'none';
    const formatSeq = buildFormatSequence(settings, {
      playerCount,
      excludeUnavailable: true,
    });
    if (formatSeq.length === 0) return [];

    // Intelligente Final-Slot-Sortierung im Mix-Modus bei „All-In Wette“
    const isMixMode =
      settings && settings.modeType !== 'single' && new Set(formatSeq).size > 1;
    if (finaleType === 'all_in' && isMixMode && formatSeq.length > 1) {
      const lastIdx = formatSeq.length - 1;
      if (!isEligibleForAllInLastSlot(formatSeq[lastIdx], playerCount, settings)) {
        let pickIdx = -1;
        for (let i = lastIdx - 1; i >= 0; i -= 1) {
          if (isEligibleForAllInLastSlot(formatSeq[i], playerCount, settings)) {
            pickIdx = i;
            break;
          }
        }
        // Fallback: Zumindest Overrated/Underrated im Mix-Modus vom letzten Slot wegverschieben
        if (pickIdx === -1 && formatSeq[lastIdx] === 'overrated_underrated') {
          for (let i = lastIdx - 1; i >= 0; i -= 1) {
            if (formatSeq[i] !== 'overrated_underrated') {
              pickIdx = i;
              break;
            }
          }
        }
        if (pickIdx !== -1) {
          const moved = formatSeq.splice(pickIdx, 1)[0];
          formatSeq.push(moved);
        }
      }
    }

    const totalBlocks = formatSeq.length;
    const poolsByFormat = {};

    const isQuickMode = Boolean(settings && settings.modeType === 'quick');
    const isGroupTop3 = Boolean(settings && settings.top3Variant === 'group_ranking');
    const targetTop3Deck =
      isQuickMode || isGroupTop3 ? 'gruppen_top_3' : 'persoenlich_raten';

    function getNextCardForFormat(formatId) {
      if (!poolsByFormat[formatId] || poolsByFormat[formatId].length === 0) {
        let appPool = App.PlayData.APP_CARD_PLACEHOLDERS.filter(
          (c) => c.format === formatId
        );
        let customPool = (customCards || []).filter(
          (c) => c.format === formatId
        );

        if (formatId === 'nischen_top_3') {
          const deckAppPool = appPool.filter(
            (c) => (c.top3Deck || 'gruppen_top_3') === targetTop3Deck
          );
          if (deckAppPool.length > 0) {
            appPool = deckAppPool;
          }
          const deckCustomPool = customPool.filter(
            (c) => (c.top3Deck || 'gruppen_top_3') === targetTop3Deck
          );
          if (deckCustomPool.length > 0) {
            customPool = deckCustomPool;
          }
        }

        let combined =
          settings.source === 'custom'
            ? customPool
            : settings.source === 'mixed'
              ? appPool.concat(customPool)
              : appPool;

        if (settings.vibe && settings.vibe !== 'all') {
          const filtered = combined.filter((c) => c.vibe === settings.vibe);
          if (filtered.length > 0) {
            combined = filtered;
          }
        }
        // Fallback auf App-Vorrat, falls eigene Karten leer sind
        if (combined.length === 0) {
          combined = appPool;
        }
        poolsByFormat[formatId] = shuffleArray(combined);
      }
      return poolsByFormat[formatId].shift() || null;
    }

    const schedule = [];
    formatSeq.forEach((formatId, blockIdx) => {
      const subCount = getSubRoundCountForFormat(formatId, playerCount, settings);
      for (let subIdx = 0; subIdx < subCount; subIdx += 1) {
        schedule.push({
          roundNumber: schedule.length + 1,
          formatId,
          card: getNextCardForFormat(formatId),
          blockIndex: blockIdx,
          blockNumber: blockIdx + 1,
          totalBlocks,
          subRoundIndex: subIdx,
          subRoundNumber: subIdx + 1,
          subRoundTotal: subCount,
          isQuickMode,
          isAllInFinalRound: false,
        });
      }
    });
    if (finaleType === 'all_in' && schedule.length > 0) {
      schedule[schedule.length - 1].isAllInFinalRound = true;
    }
    return schedule;
  }

  /**
   * Zieht 3 schnelle Karten für das „Risiko-Leiter“-Finale aus den schnellen Modi
   * (Entweder-oder, Overrated/Underrated, BIDA?, Wo ziehst du die Grenze?).
   */
  function drawRiskLadderCards(settings, customCards, usedCardIdsInGame) {
    const fCfg =
      (App.PlayData &&
        App.PlayData.FINALE_CONFIG &&
        App.PlayData.FINALE_CONFIG.riskLadder) || {
        totalStages: 3,
        fastFormats: ['entweder_oder', 'overrated_underrated', 'bida', 'grenze_ziehen'],
      };
    const fastFormats = shuffleArray(
      Array.isArray(fCfg.fastFormats) && fCfg.fastFormats.length > 0
        ? fCfg.fastFormats
        : ['entweder_oder', 'overrated_underrated', 'bida', 'grenze_ziehen']
    );
    const totalStages = fCfg.totalStages || 3;
    const usedSet = new Set(Array.isArray(usedCardIdsInGame) ? usedCardIdsInGame : []);
    const source = (settings && settings.source) || 'app';
    const vibe = (settings && settings.vibe) || 'all';
    const stageItems = [];

    for (let i = 0; i < totalStages; i += 1) {
      const formatId = fastFormats[i % fastFormats.length];
      const appPool = App.PlayData.APP_CARD_PLACEHOLDERS.filter((c) => c.format === formatId);
      const customPool = (customCards || []).filter((c) => c.format === formatId);
      let pool =
        source === 'custom'
          ? customPool
          : source === 'mixed'
            ? appPool.concat(customPool)
            : appPool;
      if (pool.length === 0) pool = appPool;
      if (vibe && vibe !== 'all') {
        const vibeFiltered = pool.filter((c) => c.vibe === vibe);
        if (vibeFiltered.length > 0) pool = vibeFiltered;
      }
      const fresh = shuffleArray(pool).find((c) => c && c.id && !usedSet.has(c.id));
      const picked = fresh || shuffleArray(pool)[0] || appPool[0] || null;
      if (picked && picked.id) usedSet.add(picked.id);
      stageItems.push({ formatId, card: picked });
    }
    return stageItems;
  }

  /**
   * Zieht `count` garantiert unterschiedliche Karten (Takes) für eine „Advocatus Diaboli“-Runde,
   * sodass jeder Spieler genau 1 eigenen Take ohne Duplikate innerhalb der Runde erhält.
   *
   * @param {number} count
   * @param {any} settings
   * @param {any[]} customCards
   * @param {string[]} [usedCardIdsInGame]
   * @returns {{ cards: any[]; nextUsedCardIds: string[] }}
   */
  function drawUniqueAdvocatusCards(count, settings, customCards, usedCardIdsInGame) {
    const needed = Math.max(0, Math.floor(Number(count) || 0));
    const usedSet = new Set(Array.isArray(usedCardIdsInGame) ? usedCardIdsInGame : []);
    const pickedIdsThisRound = new Set();
    const cards = [];

    const appPool = App.PlayData.APP_CARD_PLACEHOLDERS.filter(
      (c) => c.format === 'advocatus_diaboli'
    );
    const customPool = (customCards || []).filter(
      (c) => c.format === 'advocatus_diaboli'
    );
    const source = (settings && settings.source) || 'app';
    const vibe = (settings && settings.vibe) || 'all';

    let sourcePool =
      source === 'custom'
        ? customPool
        : source === 'mixed'
          ? appPool.concat(customPool)
          : appPool;
    if (sourcePool.length === 0) {
      sourcePool = appPool;
    }

    const vibePool =
      vibe && vibe !== 'all'
        ? sourcePool.filter((c) => c.vibe === vibe)
        : sourcePool.slice();

    const allCombinedPool = appPool.concat(customPool);

    function pickFrom(pool, avoidPreviouslyUsed) {
      const candidates = shuffleArray(pool).filter((c) => {
        if (!c || !c.id || pickedIdsThisRound.has(c.id)) return false;
        if (avoidPreviouslyUsed && usedSet.has(c.id)) return false;
        return true;
      });
      for (let i = 0; i < candidates.length && cards.length < needed; i += 1) {
        const card = candidates[i];
        pickedIdsThisRound.add(card.id);
        cards.push(card);
      }
    }

    // 1. Bevorzugt ungespielte Karten aus gewählter Quelle + Stimmung
    if (vibePool.length > 0) pickFrom(vibePool, true);
    // 2. Falls erschöpft: bereits in früheren Runden genutzte Karten derselben Filterung (aber nie doppelt in dieser Runde)
    if (cards.length < needed && vibePool.length > 0) pickFrom(vibePool, false);
    // 3. Falls zu wenig Karten für diese Stimmung: restliche Karten der gewählten Quelle
    if (cards.length < needed) pickFrom(sourcePool, true);
    if (cards.length < needed) pickFrom(sourcePool, false);
    // 4. Falls gewählte Quelle (z. B. Eigene) weniger Karten als Spieler hat: Gesamt-Vorrat heranziehen
    if (cards.length < needed) pickFrom(allCombinedPool, true);
    if (cards.length < needed) pickFrom(allCombinedPool, false);

    // 5. Sicherheits-Fallback für sehr große Lobbys (> Vorratsgröße): einzigartige Platzhalter-Takes
    let fallbackNum = allCombinedPool.length + 1;
    while (cards.length < needed) {
      const fid = `play:fallback:advocatus_diaboli:${Date.now().toString(36)}_${fallbackNum}`;
      pickedIdsThisRound.add(fid);
      cards.push({
        id: fid,
        format: 'advocatus_diaboli',
        main_text: `[Platzhalter Unpopuläre These #${fallbackNum} – verteidige diese These so überzeugend wie möglich]`,
        option_a: '',
        option_b: '',
        twist: '[Platzhalter Diskussions-Twist: Welches Gegenargument wäre am schwersten zu entkräften?]',
        vibe: vibe && vibe !== 'all' ? vibe : 'locker_lustig',
        isCustom: false,
      });
      fallbackNum += 1;
    }

    const nextUsedSet = new Set(usedSet);
    cards.forEach((c) => {
      if (c && c.id) nextUsedSet.add(c.id);
    });
    // Wenn der gesamte Pool durchgespielt wurde, Spiel-Verlauf zurücksetzen (aktuelle Runde bleibt gemerkt)
    if (allCombinedPool.length > 0 && nextUsedSet.size >= allCombinedPool.length) {
      return {
        cards,
        nextUsedCardIds: cards.map((c) => c.id),
      };
    }

    return {
      cards,
      nextUsedCardIds: Array.from(nextUsedSet),
    };
  }

  /**
   * Zieht 3 Karten für einen „Match Me If You Can“-Durchlauf (je eine für Stufe 1, 2 und 3),
   * möglichst ungespielt in dieser Lobby-Runde und passend zu Quelle & Stimmungsfilter.
   *
   * @param {any} settings
   * @param {any[]} customCards
   * @param {string[]} [usedCardIdsInGame]
   * @returns {{ stageCards: any[]; nextUsedCardIds: string[] }}
   */
  function drawMatchMeRunCards(settings, customCards, usedCardIdsInGame) {
    const usedSet = new Set(Array.isArray(usedCardIdsInGame) ? usedCardIdsInGame : []);
    const pickedIdsThisRun = new Set();

    const appPool = App.PlayData.APP_CARD_PLACEHOLDERS.filter(
      (c) => c.format === 'match_me'
    );
    const customPool = (customCards || []).filter((c) => c.format === 'match_me');
    const source = (settings && settings.source) || 'app';
    const vibe = (settings && settings.vibe) || 'all';

    let sourcePool =
      source === 'custom'
        ? customPool
        : source === 'mixed'
          ? appPool.concat(customPool)
          : appPool;
    if (sourcePool.length === 0) {
      sourcePool = appPool;
    }

    const vibePool =
      vibe && vibe !== 'all'
        ? sourcePool.filter((c) => c.vibe === vibe)
        : sourcePool.slice();
    const allCombinedPool = appPool.concat(customPool);

    function pickStageCard(targetDifficulty) {
      const tiers = [
        vibePool.filter((c) => (Number(c.difficulty) || 1) === targetDifficulty),
        sourcePool.filter((c) => (Number(c.difficulty) || 1) === targetDifficulty),
        allCombinedPool.filter((c) => (Number(c.difficulty) || 1) === targetDifficulty),
        vibePool,
        sourcePool,
        allCombinedPool,
      ];

      for (let t = 0; t < tiers.length; t += 1) {
        const pool = tiers[t];
        if (!pool || pool.length === 0) continue;
        const freshUnused = shuffleArray(pool).find(
          (c) => c && c.id && !pickedIdsThisRun.has(c.id) && !usedSet.has(c.id)
        );
        if (freshUnused) {
          pickedIdsThisRun.add(freshUnused.id);
          return freshUnused;
        }
      }

      for (let t = 0; t < tiers.length; t += 1) {
        const pool = tiers[t];
        if (!pool || pool.length === 0) continue;
        const anyUnusedInRun = shuffleArray(pool).find(
          (c) => c && c.id && !pickedIdsThisRun.has(c.id)
        );
        if (anyUnusedInRun) {
          pickedIdsThisRun.add(anyUnusedInRun.id);
          return anyUnusedInRun;
        }
      }

      return allCombinedPool[0] || null;
    }

    const stageCards = [1, 2, 3].map((diff) => pickStageCard(diff));
    const nextUsedSet = new Set(usedSet);
    stageCards.forEach((c) => {
      if (c && c.id) nextUsedSet.add(c.id);
    });
    if (allCombinedPool.length > 0 && nextUsedSet.size >= allCombinedPool.length) {
      return {
        stageCards,
        nextUsedCardIds: stageCards.filter(Boolean).map((c) => c.id),
      };
    }
    return {
      stageCards,
      nextUsedCardIds: Array.from(nextUsedSet),
    };
  }

  /**
   * Merkt sich beim Verlassen eines laufenden Spiels den Punktestand des Spielers
   * (game.departedPlayers[id] = { score, name }), damit ein Rejoin mit derselben ID
   * ihn zurückbekommt. Außerhalb eines Spiels unverändert. Rein.
   * @param {any} state  Zustand ohne den Spieler
   * @param {{ id: string; name?: string; score?: number } | undefined} player
   */
  function rememberDepartedPlayer(state, player) {
    if (!state || !state.game || !player || !player.id) return state;
    if (state.status !== 'playing' && state.status !== 'finished') return state;
    const departedPlayers = {
      ...(state.game.departedPlayers || {}),
      [player.id]: { score: Number(player.score) || 0, name: player.name || '' },
    };
    return { ...state, game: { ...state.game, departedPlayers } };
  }

  /**
   * Gibt einem wieder beigetretenen Spieler seinen gemerkten Punktestand zurück
   * und entfernt den Eintrag aus game.departedPlayers. Rein.
   * @param {any} state  Zustand inkl. des (wieder) beigetretenen Spielers
   * @param {string} playerId
   */
  function restoreDepartedPlayer(state, playerId) {
    const departed = state && state.game && state.game.departedPlayers;
    const entry = departed && playerId ? departed[playerId] : null;
    if (!entry) return state;
    const rest = { ...departed };
    delete rest[playerId];
    return {
      ...state,
      players: (state.players || []).map((p) =>
        p.id === playerId ? { ...p, score: Number(entry.score) || 0 } : p
      ),
      game: { ...state.game, departedPlayers: rest },
    };
  }

  /**
   * Erzeugt eine kompakte Echtzeit-Session (Host oder Gast) über PeerJS + BroadcastChannel.
   *
   * @param {{
   *   role: 'host' | 'guest';
   *   code: string;
   *   player: { id: string; name: string; avatarColor: string };
   *   initialState?: any;
   *   onStateChange: (state: any) => void;
   *   onStatusChange: (status: { transport: string; state: string; detail?: string }) => void;
   *   onError?: (message: string) => void;
   *   transformState?: (prevState: any, nextState: any) => any; // nur Host, in updateState
   * }} options
   */
  function createLobbySession(options) {
    const role = options.role;
    const code = normalizeLobbyCode(options.code);
    const localPlayer = {
      id: options.player.id,
      name: options.player.name,
      avatarColor: normalizeAvatarColorId(options.player.avatarColor),
      isHost: role === 'host',
      joinedAt: Date.now(),
      connected: true,
      score: 0,
    };

    let destroyed = false;
    let peer = null;
    let hostConn = null; // für Gast
    const guestConns = new Map(); // playerId -> DataConnection (für Host)
    let bc = null;
    let transportMode = 'connecting'; // 'p2p' | 'local' | 'connecting' | 'error'
    let joinTimeoutId = null;
    let clockOffsetMs = 0; // Host-Zeit minus lokale Zeit (für Gäste)
    const secretSubmissionsByRound = new Map(); // Host-privat: roundIndex:voteKey -> Map<playerId, { payload, submittedAt }>
    const secretDraftsByRound = new Map(); // Host-privat (Auto-Submit bei Timeout): roundIndex:voteKey -> Map<playerId, { payload, updatedAt }>

    let lobbyState =
      role === 'host'
        ? options.initialState
        : null;

    function getHostNow() {
      return role === 'host' ? Date.now() : Date.now() + clockOffsetMs;
    }

    function notifyStatus(state, detail) {
      if (destroyed) return;
      if (typeof options.onStatusChange === 'function') {
        options.onStatusChange({
          transport: transportMode,
          state,
          detail: detail || '',
        });
      }
    }

    function notifyState(nextState) {
      if (destroyed) return;
      lobbyState = nextState;
      if (typeof options.onStateChange === 'function') {
        options.onStateChange(lobbyState);
      }
    }

    function broadcastFromHost(message) {
      if (destroyed || role !== 'host') return;
      const packet = { ...message, senderId: localPlayer.id, sentAt: Date.now() };
      guestConns.forEach((conn) => {
        try {
          if (conn && conn.open) {
            conn.send(packet);
          }
        } catch (_err) {
          // Verbindung evtl. geschlossen
        }
      });
      if (bc) {
        try {
          bc.postMessage(packet);
        } catch (_err) {
          // Ignorieren
        }
      }
    }

    function sendPrivateToPlayer(playerId, message) {
      if (destroyed || role !== 'host' || !playerId || !message) return;
      const packet = {
        ...message,
        targetPlayerId: playerId,
        senderId: localPlayer.id,
        sentAt: Date.now(),
      };
      if (playerId === localPlayer.id) {
        if (typeof options.onPrivateMessage === 'function') {
          options.onPrivateMessage(packet);
        }
        return;
      }
      const conn = guestConns.get(playerId);
      if (conn && conn.open) {
        try {
          conn.send(packet);
        } catch (_err) {}
      } else if (bc) {
        try {
          bc.postMessage(packet);
        } catch (_err) {}
      }
    }

    function sendToHost(message) {
      if (destroyed || role !== 'guest') return;
      const packet = { ...message, senderId: localPlayer.id };
      if (hostConn && hostConn.open) {
        try {
          hostConn.send(packet);
        } catch (_err) {
          // Ignorieren
        }
      }
      if (bc) {
        try {
          bc.postMessage(packet);
        } catch (_err) {
          // Ignorieren
        }
      }
    }

    function makeSubmissionBucketKey(roundIndex, voteKey) {
      return `${roundIndex}:${voteKey || 'main'}`;
    }

    function recordHostSubmission(roundIndex, playerId, payload, voteKey) {
      if (destroyed || role !== 'host' || !lobbyState) return false;
      if (lobbyState.status !== 'playing' || !lobbyState.game || !lobbyState.game.round) {
        return false;
      }
      const round = lobbyState.game.round;
      const isVotingOpen = round.phase === 'input' || Boolean(round.votingOpen);
      if (round.roundIndex !== roundIndex || !isVotingOpen) {
        return false;
      }
      const expectedKey = round.activeVoteKey || 'main';
      if (voteKey && voteKey !== expectedKey) {
        return false;
      }
      const eligibleIds = Array.isArray(round.eligibleVoterIds)
        ? round.eligibleVoterIds
        : round.participantIds;
      if (!Array.isArray(eligibleIds) || !eligibleIds.includes(playerId)) {
        return false;
      }

      const bucketKey = makeSubmissionBucketKey(roundIndex, expectedKey);
      let roundMap = secretSubmissionsByRound.get(bucketKey);
      if (!roundMap) {
        roundMap = new Map();
        secretSubmissionsByRound.set(bucketKey, roundMap);
      }
      if (roundMap.has(playerId)) {
        return false;
      }

      const validPayload =
        App.PlayLogic && typeof App.PlayLogic.validateMultiplayerSubmission === 'function'
          ? App.PlayLogic.validateMultiplayerSubmission(round.formatId, payload, {
              participantCount: round.participantIds.length,
              round,
              playerId,
            })
          : payload;

      if (!validPayload) {
        return false;
      }

      if (typeof options.validateHostSubmission === 'function') {
        const existingEntries = {};
        roundMap.forEach((entry, pid) => {
          existingEntries[pid] = entry;
        });
        const hostCheck = options.validateHostSubmission({
          round,
          playerId,
          payload: validPayload,
          voteKey: expectedKey,
          roundSubmissions: existingEntries,
        });
        if (hostCheck && hostCheck.ok === false) {
          sendPrivateToPlayer(playerId, {
            type: 'SUBMISSION_REJECTED',
            roundIndex,
            voteKey: expectedKey,
            reason: hostCheck.reason || 'rejected',
            message: hostCheck.message || 'Eingabe wurde abgelehnt.',
          });
          return false;
        }
      }

      roundMap.set(playerId, {
        payload: validPayload,
        submittedAt: Date.now(),
      });

      const submittedPlayerIds = Array.from(roundMap.keys());
      if (typeof options.onRoundSubmission === 'function') {
        options.onRoundSubmission({
          roundIndex,
          voteKey: expectedKey,
          playerId,
          submittedPlayerIds,
          submittedCount: submittedPlayerIds.length,
        });
      }
      return true;
    }

    function submitRoundInput(roundIndex, payload, voteKey) {
      if (destroyed) return false;
      if (role === 'host') {
        return recordHostSubmission(roundIndex, localPlayer.id, payload, voteKey);
      }
      sendToHost({
        type: 'SUBMIT_ROUND_INPUT',
        roundIndex,
        voteKey: voteKey || undefined,
        playerId: localPlayer.id,
        payload,
      });
      return true;
    }

    function sendRoundAction(roundIndex, action, payload) {
      if (destroyed || !action) return false;
      if (role === 'host') {
        if (typeof options.onRoundAction === 'function') {
          options.onRoundAction({
            roundIndex,
            playerId: localPlayer.id,
            action,
            payload: payload || null,
          });
        }
        return true;
      }
      sendToHost({
        type: 'ROUND_ACTION',
        roundIndex,
        playerId: localPlayer.id,
        action,
        payload: payload || null,
      });
      return true;
    }

    function recordHostDraft(roundIndex, playerId, payload, voteKey) {
      if (destroyed || role !== 'host' || !lobbyState) return false;
      if (lobbyState.status !== 'playing' || !lobbyState.game || !lobbyState.game.round) {
        return false;
      }
      const round = lobbyState.game.round;
      const isVotingOpen = round.phase === 'input' || Boolean(round.votingOpen);
      if (round.roundIndex !== roundIndex || !isVotingOpen) {
        return false;
      }
      const expectedKey = round.activeVoteKey || 'main';
      if (voteKey && voteKey !== expectedKey) {
        return false;
      }
      const eligibleIds = Array.isArray(round.eligibleVoterIds)
        ? round.eligibleVoterIds
        : round.participantIds;
      if (!Array.isArray(eligibleIds) || !eligibleIds.includes(playerId)) {
        return false;
      }
      if (!payload || typeof payload !== 'object') {
        return false;
      }

      const bucketKey = makeSubmissionBucketKey(roundIndex, expectedKey);
      const subMap = secretSubmissionsByRound.get(bucketKey);
      if (subMap && subMap.has(playerId)) {
        return false;
      }

      let draftMap = secretDraftsByRound.get(bucketKey);
      if (!draftMap) {
        draftMap = new Map();
        secretDraftsByRound.set(bucketKey, draftMap);
      }
      draftMap.set(playerId, {
        payload,
        updatedAt: Date.now(),
      });
      return true;
    }

    function syncRoundDraft(roundIndex, payload, voteKey) {
      if (destroyed) return false;
      if (role === 'host') {
        return recordHostDraft(roundIndex, localPlayer.id, payload, voteKey);
      }
      sendToHost({
        type: 'SYNC_ROUND_DRAFT',
        roundIndex,
        voteKey: voteKey || undefined,
        playerId: localPlayer.id,
        payload,
      });
      return true;
    }

    function getSecretSubmissions(roundIndex, voteKey) {
      if (role !== 'host') return {};
      const bucketKey = makeSubmissionBucketKey(roundIndex, voteKey);
      const roundMap = secretSubmissionsByRound.get(bucketKey);
      if (!roundMap) return {};
      const result = {};
      roundMap.forEach((entry, pid) => {
        result[pid] = entry;
      });
      return result;
    }

    function getSecretDrafts(roundIndex, voteKey) {
      if (role !== 'host') return {};
      const bucketKey = makeSubmissionBucketKey(roundIndex, voteKey);
      const draftMap = secretDraftsByRound.get(bucketKey);
      if (!draftMap) return {};
      const result = {};
      draftMap.forEach((entry, pid) => {
        result[pid] = entry;
      });
      return result;
    }

    /**
     * Wiederverwendbarer Auto-Submit-Merger bei Timeout:
     * Kombiniert reguläre Abgaben mit zuletzt synchronisierten Entwürfen (Drafts)
     * aller Spieler, die noch nicht explizit auf „Abgeben“ geklickt haben.
     */
    function getSecretSubmissionsWithDrafts(roundIndex, voteKey) {
      if (role !== 'host') return {};
      const submitted = getSecretSubmissions(roundIndex, voteKey);
      const drafts = getSecretDrafts(roundIndex, voteKey);
      const merged = {};
      Object.keys(submitted).forEach((pid) => {
        merged[pid] = {
          ...submitted[pid],
          autoSubmitted: false,
        };
      });
      Object.keys(drafts).forEach((pid) => {
        if (!merged[pid] && drafts[pid] && drafts[pid].payload) {
          merged[pid] = {
            payload: drafts[pid].payload,
            submittedAt: drafts[pid].updatedAt,
            autoSubmitted: true,
          };
        }
      });
      return merged;
    }

    function clearSecretSubmissions(roundIndex, voteKey) {
      if (role !== 'host') return;
      if (typeof roundIndex === 'number') {
        if (voteKey) {
          const bKey = makeSubmissionBucketKey(roundIndex, voteKey);
          secretSubmissionsByRound.delete(bKey);
          secretDraftsByRound.delete(bKey);
        } else {
          const prefix = `${roundIndex}:`;
          Array.from(secretSubmissionsByRound.keys()).forEach((k) => {
            if (String(k).startsWith(prefix)) {
              secretSubmissionsByRound.delete(k);
            }
          });
          Array.from(secretDraftsByRound.keys()).forEach((k) => {
            if (String(k).startsWith(prefix)) {
              secretDraftsByRound.delete(k);
            }
          });
        }
      } else {
        secretSubmissionsByRound.clear();
        secretDraftsByRound.clear();
      }
    }

    function hostUpsertPlayer(playerData, conn) {
      if (!lobbyState || !playerData || !playerData.id) return;
      if (conn) {
        guestConns.set(playerData.id, conn);
      }
      const existing = lobbyState.players.find((p) => p.id === playerData.id);
      let nextPlayers;
      if (existing) {
        nextPlayers = lobbyState.players.map((p) =>
          p.id === playerData.id
            ? {
                ...p,
                name: playerData.name || p.name,
                avatarColor: normalizeAvatarColorId(playerData.avatarColor, p.avatarColor),
                connected: true,
              }
            : p
        );
      } else {
        nextPlayers = lobbyState.players.concat([
          {
            id: playerData.id,
            name: String(playerData.name || 'Gast').slice(0, 24),
            avatarColor: normalizeAvatarColorId(playerData.avatarColor, AVATAR_COLORS[1].id),
            isHost: false,
            joinedAt: Date.now(),
            connected: true,
            score: 0,
          },
        ]);
      }
      // Rejoin im laufenden Spiel: gemerkten Punktestand zurückgeben
      const nextState = restoreDepartedPlayer(
        { ...lobbyState, players: nextPlayers },
        playerData.id
      );
      notifyState(nextState);
      broadcastFromHost({ type: 'STATE_SYNC', state: nextState });
    }

    function hostRemovePlayer(playerId) {
      if (!lobbyState || !playerId || playerId === localPlayer.id) return;
      guestConns.delete(playerId);
      const nextPlayers = lobbyState.players.filter((p) => p.id !== playerId);
      if (nextPlayers.length === lobbyState.players.length) return;
      const nextState = rememberDepartedPlayer(
        { ...lobbyState, players: nextPlayers },
        lobbyState.players.find((p) => p.id === playerId)
      );
      notifyState(nextState);
      broadcastFromHost({ type: 'STATE_SYNC', state: nextState });
      if (typeof options.onPlayerRemoved === 'function') {
        options.onPlayerRemoved(playerId);
      }
    }

    function handleIncomingPacket(packet, conn) {
      if (destroyed || !packet || typeof packet !== 'object') return;
      if (packet.senderId === localPlayer.id) return;

      if (role === 'host') {
        if (packet.type === 'JOIN' && packet.player) {
          hostUpsertPlayer(packet.player, conn);
        } else if (packet.type === 'LEAVE' && packet.playerId) {
          hostRemovePlayer(packet.playerId);
        } else if (packet.type === 'SUBMIT_ROUND_INPUT') {
          recordHostSubmission(
            packet.roundIndex,
            packet.playerId || packet.senderId,
            packet.payload,
            packet.voteKey
          );
        } else if (packet.type === 'SYNC_ROUND_DRAFT') {
          recordHostDraft(
            packet.roundIndex,
            packet.playerId || packet.senderId,
            packet.payload,
            packet.voteKey
          );
        } else if (packet.type === 'ROUND_ACTION') {
          if (typeof options.onRoundAction === 'function') {
            options.onRoundAction({
              roundIndex: packet.roundIndex,
              playerId: packet.playerId || packet.senderId,
              action: packet.action,
              payload: packet.payload || null,
            });
          }
        } else if (packet.type === 'REQUEST_SYNC') {
          const syncPacket = {
            type: 'STATE_SYNC',
            state: lobbyState,
            senderId: localPlayer.id,
            sentAt: Date.now(),
          };
          if (conn && conn.open) {
            try {
              conn.send(syncPacket);
            } catch (_err) {}
          } else if (bc) {
            try {
              bc.postMessage(syncPacket);
            } catch (_err) {}
          }
        }
      } else {
        // Gast
        if (packet.targetPlayerId) {
          if (packet.targetPlayerId !== localPlayer.id) return;
          if (typeof options.onPrivateMessage === 'function') {
            options.onPrivateMessage(packet);
          }
          return;
        }
        if (packet.type === 'STATE_SYNC' && packet.state) {
          if (typeof packet.sentAt === 'number' && Number.isFinite(packet.sentAt)) {
            clockOffsetMs = packet.sentAt - Date.now();
          }
          if (joinTimeoutId) {
            root.clearTimeout(joinTimeoutId);
            joinTimeoutId = null;
          }
          if (transportMode === 'connecting') {
            transportMode = hostConn && hostConn.open ? 'p2p' : 'local';
          }
          notifyStatus(
            'connected',
            transportMode === 'p2p'
              ? 'Live verbunden (P2P)'
              : 'Verbunden (lokaler Browser)'
          );
          notifyState(packet.state);
        } else if (packet.type === 'HOST_CLOSED') {
          if (typeof options.onError === 'function') {
            options.onError('Der Host hat die Lobby geschlossen.');
          }
          destroy(false);
        }
      }
    }

    /* 1) BroadcastChannel einrichten (sofortiger Sync im selben Browser / offline) */
    if (typeof root.BroadcastChannel === 'function') {
      try {
        bc = new root.BroadcastChannel(`impuls_lobby_channel_v1_${code}`);
        bc.onmessage = (event) => {
          handleIncomingPacket(event.data, null);
        };
      } catch (_err) {
        bc = null;
      }
    }

    /* 2) PeerJS (WebRTC) einrichten für geräteübergreifendes Live-Beitreten */
    function initPeerJS() {
      if (typeof root.Peer !== 'function') {
        transportMode = 'local';
        if (role === 'host') {
          notifyStatus(
            'ready',
            'Lokal aktiv (PeerJS offline – geräteübergreifend bei Internet verfügbar)'
          );
        } else {
          sendToHost({ type: 'JOIN', player: localPlayer });
          scheduleGuestTimeout();
        }
        return;
      }

      const peerId = role === 'host' ? `${PEER_PREFIX}${code}` : undefined;
      try {
        peer = peerId
          ? new root.Peer(peerId, { debug: 0 })
          : new root.Peer(undefined, { debug: 0 });
      } catch (_err) {
        transportMode = 'local';
        if (role === 'host') {
          notifyStatus('ready', 'Lokal aktiv');
        } else {
          sendToHost({ type: 'JOIN', player: localPlayer });
          scheduleGuestTimeout();
        }
        return;
      }

      if (role === 'host') {
        notifyStatus('connecting', 'Öffne Live-Lobby …');
        peer.on('open', () => {
          if (destroyed) return;
          transportMode = 'p2p';
          notifyStatus('ready', 'Live · Geräteübergreifend erreichbar');
        });

        peer.on('connection', (conn) => {
          if (destroyed) return;
          let boundPlayerId = null;
          conn.on('data', (data) => {
            if (data && data.type === 'JOIN' && data.player && data.player.id) {
              boundPlayerId = data.player.id;
            }
            handleIncomingPacket(data, conn);
          });
          conn.on('close', () => {
            if (boundPlayerId) {
              hostRemovePlayer(boundPlayerId);
            }
          });
          conn.on('error', () => {
            if (boundPlayerId) {
              hostRemovePlayer(boundPlayerId);
            }
          });
        });

        peer.on('error', (err) => {
          if (destroyed) return;
          if (err && err.type === 'unavailable-id') {
            notifyStatus('ready', 'Lokal aktiv (Code bereits im Netz belegt)');
          } else {
            transportMode = 'local';
            notifyStatus('ready', 'Lokal aktiv (Offline-Modus)');
          }
        });
      } else {
        // Gast
        notifyStatus('connecting', `Verbinde mit Lobby ${formatLobbyCode(code)} …`);
        // Sofort auch über BroadcastChannel anfragen (für lokale Tabs super schnell)
        sendToHost({ type: 'JOIN', player: localPlayer });
        scheduleGuestTimeout();

        peer.on('open', () => {
          if (destroyed) return;
          const conn = peer.connect(`${PEER_PREFIX}${code}`, {
            reliable: true,
          });
          hostConn = conn;

          conn.on('open', () => {
            if (destroyed) return;
            transportMode = 'p2p';
            conn.send({
              type: 'JOIN',
              player: localPlayer,
              senderId: localPlayer.id,
            });
          });

          conn.on('data', (data) => {
            handleIncomingPacket(data, conn);
          });

          conn.on('close', () => {
            if (destroyed) return;
            if (lobbyState) {
              notifyStatus('disconnected', 'Verbindung zum Host getrennt');
            }
          });

          conn.on('error', () => {
            if (destroyed) return;
            if (!lobbyState && typeof options.onError === 'function') {
              options.onError(
                `Lobby ${formatLobbyCode(code)} konnte nicht erreicht werden. Prüfe den Code oder ob der Host noch offen ist.`
              );
            }
          });
        });

        peer.on('error', (err) => {
          if (destroyed) return;
          if (lobbyState) return; // Schon lokal verbunden
          if (err && err.type === 'peer-unavailable') {
            if (joinTimeoutId) {
              root.clearTimeout(joinTimeoutId);
              joinTimeoutId = null;
            }
            if (typeof options.onError === 'function') {
              options.onError(
                `Keine offene Lobby mit Code ${formatLobbyCode(code)} gefunden.`
              );
            }
          }
        });
      }
    }

    function scheduleGuestTimeout() {
      if (joinTimeoutId) root.clearTimeout(joinTimeoutId);
      joinTimeoutId = root.setTimeout(() => {
        if (!destroyed && !lobbyState && typeof options.onError === 'function') {
          options.onError(
            `Zeitüberschreitung beim Verbinden mit ${formatLobbyCode(code)}. Ist die Lobby noch geöffnet?`
          );
        }
      }, 9000);
    }

    function updateState(updater) {
      if (destroyed || role !== 'host' || !lobbyState) return;
      const prevState = lobbyState;
      let nextState =
        typeof updater === 'function' ? updater(lobbyState) : updater;
      // Host-Hook (z. B. Standings): läuft nur hier, Gäste übernehmen das Ergebnis
      if (typeof options.transformState === 'function' && nextState && nextState !== prevState) {
        try {
          nextState = options.transformState(prevState, nextState);
        } catch (err) {
          console.error('[Impuls] transformState fehlgeschlagen', err);
        }
      }
      // Erst senden, dann lokal rendern: Ein Render-Fehler oder ein verschachteltes
      // updateState im Render darf die Reihenfolge bei den Gästen nicht verdrehen.
      broadcastFromHost({ type: 'STATE_SYNC', state: nextState });
      notifyState(nextState);
    }

    function destroy(notifyPeers) {
      if (destroyed) return;
      // Abmelden MUSS vor `destroyed = true` passieren – broadcastFromHost/sendToHost
      // brechen bei `destroyed` sofort ab, sonst kommen LEAVE/HOST_CLOSED nie an.
      if (notifyPeers !== false) {
        if (role === 'host') {
          broadcastFromHost({ type: 'HOST_CLOSED' });
        } else {
          sendToHost({ type: 'LEAVE', playerId: localPlayer.id });
        }
      }
      destroyed = true;
      if (joinTimeoutId) {
        root.clearTimeout(joinTimeoutId);
        joinTimeoutId = null;
      }
      guestConns.forEach((conn) => {
        try {
          conn.close();
        } catch (_err) {}
      });
      guestConns.clear();
      if (hostConn) {
        try {
          hostConn.close();
        } catch (_err) {}
        hostConn = null;
      }
      if (peer) {
        try {
          peer.destroy();
        } catch (_err) {}
        peer = null;
      }
      if (bc) {
        try {
          bc.close();
        } catch (_err) {}
        bc = null;
      }
    }

    // Host sendet initialen State über BroadcastChannel falls schon jemand lauscht
    if (role === 'host' && lobbyState) {
      notifyState(lobbyState);
    }

    initPeerJS();

    return {
      role,
      code,
      localPlayer,
      getState: () => lobbyState,
      getHostNow,
      updateState,
      submitRoundInput,
      sendRoundAction,
      syncRoundDraft,
      getSecretSubmissions,
      getSecretDrafts,
      getSecretSubmissionsWithDrafts,
      clearSecretSubmissions,
      sendPrivateToPlayer,
      destroy,
    };
  }

  App.LobbySync = {
    AVATAR_COLORS,
    DEFAULT_AVATAR_COLOR,
    normalizeAvatarColorId,
    generateLobbyCode,
    normalizeLobbyCode,
    formatLobbyCode,
    generatePlayerId,
    loadPlayerProfile,
    savePlayerProfile,
    buildShareUrl,
    createDefaultLobbySettings,
    applyGamePreset,
    createSyncTimer,
    createRoundTiming,
    computeTimerRemainingMs,
    computeTimerRemainingSeconds,
    createRoundState,
    isFormatAvailableForPlayerCount,
    getQuickModeFormats,
    getActiveFormatList,
    buildFormatSequence,
    isEligibleForAllInLastSlot,
    buildGameSchedule,
    getSubRoundCountForFormat,
    getDisplaySubRoundCountForFormat,
    drawUniqueAdvocatusCards,
    drawMatchMeRunCards,
    drawRiskLadderCards,
    rememberDepartedPlayer,
    restoreDepartedPlayer,
    createLobbySession,
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
