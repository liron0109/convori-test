/**
 * Impuls · Prozedurale 4-Vibes-Hintergrundmusik (Web Audio API, 100 % lizenzfrei).
 *
 * Phasen-Konzept:
 *   1. 'heute'   -> Komplett still (sanfter Fade-Out, kein Start auf Heute)
 *   2. 'spielen' -> Stil: Tisch-Pad & Celesta · Melodie: Sonniger Auftakt (~92 BPM, langsamer 3,5-s-Aufbau)
 *   3. 'lobby'   -> Stil: Warme Tasten & Kalimba · Melodie: Wohlfühl-Schwung (~114 BPM + Lobby-Einstiegs-Sound)
 *   4. 'spiel'   -> Stil: Lo-Fi-Groove · Melodie: Spieleabend-Groove (~88 BPM, 1 Oktave tiefer, tiefer Fokus + Modus-Färbungen)
 *
 * Harmonisch komplett im C-Dur-Umfeld, abgestimmt auf die Reveal-SFX in src/lobby-ui.js (C5–E5–G5 / A4–C#5).
 */
(function (root) {
  'use strict';

  const App = (root.KonversationApp = root.KonversationApp || {});

  /* ===== Noten-Tabelle (Hz) ===== */
  const N = {
    C2: 65.41, D2: 73.42, E2: 82.41, F2: 87.31, G2: 98.0, A2: 110.0, B2: 123.47,
    C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, B3: 246.94,
    C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
    C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0, B5: 987.77,
    C6: 1046.5,
  };

  /* ===== Die 3 gewählten Melodien für Spielen / Lobby / Spiel ===== */
  const MELODIES = {
    // Melodie A (Spielen / Stöbern · Pad & Celesta)
    sunny: {
      chords: [
        [N.C4, N.E4, N.G4, N.D5],
        [N.B3, N.D4, N.G4, N.E5],
        [N.F3, N.C4, N.A4, N.G4],
        [N.G3, N.D4, N.B4, N.E5],
      ],
      bass: [N.C3, N.B2, N.F3, N.G3],
      lead: [
        N.E5, 0, N.G5, N.E5, 0, N.D5, N.C5, 0,
        N.D5, 0, N.G5, 0, N.E5, N.D5, N.B4, 0,
        N.C5, 0, N.A4, N.C5, 0, N.E5, N.D5, 0,
        N.D5, N.E5, N.G5, 0, N.E5, 0, N.D5, 0,
      ],
      sparkle: [
        0, 0, 0, N.C6, 0, 0, 0, N.G5,
        0, 0, N.B5, 0, 0, 0, N.G5, 0,
        0, 0, 0, N.A5, 0, 0, N.G5, 0,
        0, 0, N.B5, 0, N.C6, 0, N.G5, 0,
      ],
    },
    // Melodie D (Lobby / Vorfreude · Warme Tasten & Kalimba)
    bounce: {
      chords: [
        [N.C4, N.E4, N.G4, N.D5],
        [N.F3, N.A3, N.D4, N.C5],
        [N.E3, N.C4, N.G4, N.D5],
        [N.G3, N.B3, N.D4, N.E4],
      ],
      bass: [N.C3, N.F3, N.E3, N.G3],
      lead: [
        N.E5, 0, N.D5, N.C5, 0, N.G4, N.A4, N.C5,
        N.D5, 0, N.C5, N.A4, 0, N.C5, N.E5, 0,
        N.G5, 0, N.E5, N.D5, 0, N.C5, N.D5, N.E5,
        N.D5, 0, N.G5, 0, N.E5, 0, N.D5, 0,
      ],
      sparkle: [
        0, 0, 0, N.G5, 0, 0, 0, N.E5,
        0, 0, N.A5, 0, 0, 0, N.G5, 0,
        0, 0, N.C6, 0, 0, 0, N.G5, 0,
        0, 0, N.B5, 0, N.G5, 0, 0, 0,
      ],
    },
    // Melodie B (Im Spiel / Tiefer Fokus · Lo-Fi-Groove)
    groove: {
      chords: [
        [N.C3, N.G3, N.A3, N.E4],
        [N.G3, N.D4, N.E4, N.B3],
        [N.F3, N.C4, N.A3, N.E4],
        [N.G3, N.D4, N.B3, N.E4],
      ],
      bass: [N.C3, N.G3, N.F3, N.G3],
      lead: [
        N.G4, N.C5, 0, N.E5, 0, N.D5, N.C5, N.E5,
        0, N.G5, N.E5, 0, N.D5, 0, N.B4, 0,
        N.A4, N.C5, 0, N.E5, N.G5, 0, N.E5, 0,
        N.D5, 0, N.E5, N.G5, 0, N.A5, N.G5, 0,
      ],
      sparkle: new Array(32).fill(0),
    },
  };

  /* ===== Phasen-Konfiguration (feste Zuordnung pro App-Bereich) ===== */
  const PHASE_CONFIG = {
    heute: {
      silent: true,
      style: null,
      melody: null,
      bpm: 0,
      masterCutoff: 560,
      chordCutoff: 560,
      leadLevel: 0,
      leadOctave: 1,
      bassLevel: 0,
      subDroneLevel: 0,
      grooveLevel: 0,
      sparkleLevel: 0,
      reverbSend: 0.2,
    },
    spielen: {
      silent: false,
      style: 'pad',      // 2 · Tisch-Pad & Celesta
      melody: 'sunny',   // Melodie A · Sonniger Auftakt
      bpm: 92,
      masterCutoff: 2300,
      chordCutoff: 1550,
      leadLevel: 0.62,
      leadOctave: 1.0,
      bassLevel: 0.34,
      subDroneLevel: 0,
      grooveLevel: 0.24,
      sparkleLevel: 0.14,
      reverbSend: 0.42,
    },
    lobby: {
      silent: false,
      style: 'epiano',   // 1 · Warme Tasten & Kalimba
      melody: 'bounce',  // Melodie D · Wohlfühl-Schwung
      bpm: 114,
      masterCutoff: 4600,
      chordCutoff: 2900,
      leadLevel: 1.0,
      leadOctave: 1.0,
      bassLevel: 0.78,
      subDroneLevel: 0,
      grooveLevel: 0.9,
      sparkleLevel: 0.82,
      reverbSend: 0.28,
    },
    spiel: {
      silent: false,
      style: 'lofi',     // 3 · Lo-Fi-Groove
      melody: 'groove',  // Melodie B · Spieleabend-Groove (1 Oktave tiefer, Fokus)
      bpm: 88,
      masterCutoff: 1380,
      chordCutoff: 980,
      leadLevel: 0.5,
      leadOctave: 0.5,
      bassLevel: 0.74,
      subDroneLevel: 0.46,
      grooveLevel: 0.42,
      sparkleLevel: 0,
      reverbSend: 0.46,
    },
  };

  /* ===== Sanfte Modus-Färbungen im Spiel-Fokus ===== */
  const MODE_COLORS = {
    neutral:              { filterOffset: 0,    bpmDelta: 0,  bright: 1.0,  subDelta: 0 },
    entweder_oder:        { filterOffset: 240,  bpmDelta: 4,  bright: 1.12, subDelta: 0 },
    nischen_top_3:        { filterOffset: 100,  bpmDelta: 0,  bright: 1.04, subDelta: 0.04 },
    bida:                 { filterOffset: 180,  bpmDelta: 2,  bright: 1.08, subDelta: 0.02 },
    grenze_ziehen:        { filterOffset: -180, bpmDelta: -4, bright: 0.9,  subDelta: 0.1 },
    advocatus_diaboli:    { filterOffset: 140,  bpmDelta: 3,  bright: 1.08, subDelta: 0.08 },
    overrated_underrated: { filterOffset: 200,  bpmDelta: 3,  bright: 1.1,  subDelta: 0 },
    doppelgaenger:        { filterOffset: -200, bpmDelta: -3, bright: 0.88, subDelta: 0.12 },
    match_me:             { filterOffset: 250,  bpmDelta: 4,  bright: 1.14, subDelta: 0 },
    beste_antwort:        { filterOffset: 160,  bpmDelta: 2,  bright: 1.08, subDelta: 0.04 },
    skalen_ranking:       { filterOffset: 60,   bpmDelta: 0,  bright: 1.02, subDelta: 0.06 },
    finale:               { filterOffset: 280,  bpmDelta: 6,  bright: 1.16, subDelta: 0.22 },
  };

  function normalizeModeId(rawModeId) {
    if (!rawModeId) return 'neutral';
    const str = String(rawModeId);
    if (str.indexOf('finale') === 0) return 'finale';
    return MODE_COLORS[str] ? str : 'neutral';
  }

  /* ===== Laufzeit-Zustand ===== */
  const state = {
    phase: 'heute',
    modeId: 'neutral',
    enabled: true,
    volume: 20, // 0..100
    masterMuted: false,
    unlocked: false,
    hidden: false,
    browseRampStart: 0,
  };

  let ctx = null;
  let masterGain = null;
  let phaseFadeGain = null;
  let duckGain = null;
  let stageFilter = null;
  let reverbBus = null;
  let delayBus = null;
  let noiseBuffer = null;
  let pinkNoiseBuffer = null;
  let warmSatCurve = null;

  let schedulerId = null;
  let nextStepTime = 0;
  let currentStep = 0;
  let gestureListenersBound = false;

  const styleChannels = {
    pad: { bus: null, active: false },
    epiano: { bus: null, active: false },
    lofi: { bus: null, active: false, airNodes: null },
  };

  function isAudibleNow() {
    const cfg = PHASE_CONFIG[state.phase];
    return Boolean(
      cfg &&
      !cfg.silent &&
      state.enabled &&
      !state.masterMuted &&
      state.volume > 0 &&
      !state.hidden
    );
  }

  function getEffectiveBpm() {
    const cfg = PHASE_CONFIG[state.phase];
    if (!cfg || cfg.silent) return 0;
    const mode = state.phase === 'spiel' ? MODE_COLORS[state.modeId] || MODE_COLORS.neutral : MODE_COLORS.neutral;
    return Math.max(60, Math.round(cfg.bpm + (state.phase === 'spiel' ? mode.bpmDelta : 0)));
  }

  function createImpulseResponse(audioCtx, durationSec) {
    const length = Math.floor(audioCtx.sampleRate * durationSec);
    const buffer = audioCtx.createBuffer(2, length, audioCtx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i++) {
        const t = i / length;
        const env = Math.pow(1 - t, 2.8);
        const white = Math.random() * 2 - 1;
        lp = lp + 0.2 * (white - lp);
        data[i] = lp * env * 0.52;
      }
    }
    return buffer;
  }

  function createNoiseBuffer(audioCtx, durationSec) {
    const length = Math.floor(audioCtx.sampleRate * durationSec);
    const buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
    const d = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) d[i] = Math.random() * 2 - 1;
    return buffer;
  }

  function createPinkNoiseBuffer(audioCtx, durationSec) {
    const length = Math.floor(audioCtx.sampleRate * durationSec);
    const buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
    const d = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  function createWarmCurve() {
    const n = 512;
    const curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      curve[i] = Math.tanh(x * 1.35) / Math.tanh(1.35);
    }
    return curve;
  }

  function ensureContext() {
    const AudioCtx = root.AudioContext || root.webkitAudioContext;
    if (typeof AudioCtx !== 'function') return null;

    if (!ctx) {
      try {
        ctx = new AudioCtx({ latencyHint: 'interactive' });
      } catch (_err) {
        return null;
      }

      masterGain = ctx.createGain();
      phaseFadeGain = ctx.createGain();
      duckGain = ctx.createGain();

      stageFilter = ctx.createBiquadFilter();
      stageFilter.type = 'lowpass';
      stageFilter.frequency.value = 1800;
      stageFilter.Q.value = 0.55;

      const warmShelf = ctx.createBiquadFilter();
      warmShelf.type = 'highshelf';
      warmShelf.frequency.value = 6000;
      warmShelf.gain.value = -1.6;

      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -5;
      limiter.knee.value = 14;
      limiter.ratio.value = 4;
      limiter.attack.value = 0.006;
      limiter.release.value = 0.16;

      noiseBuffer = createNoiseBuffer(ctx, 2.5);
      pinkNoiseBuffer = createPinkNoiseBuffer(ctx, 5.0);
      warmSatCurve = createWarmCurve();

      // Kompakter Stereo-Faltungshall
      const reverbNode = ctx.createConvolver();
      reverbNode.buffer = createImpulseResponse(ctx, 2.1);
      reverbBus = ctx.createGain();
      reverbBus.gain.value = 1.0;
      const revReturn = ctx.createGain();
      revReturn.gain.value = 0.38;
      reverbBus.connect(reverbNode);
      reverbNode.connect(revReturn);
      revReturn.connect(duckGain);

      // Stereo-Delay für Kalimba & Celesta
      delayBus = ctx.createGain();
      const dL = ctx.createDelay(1.0);
      const dR = ctx.createDelay(1.0);
      dL.delayTime.value = 0.28;
      dR.delayTime.value = 0.42;
      const fbL = ctx.createGain();
      const fbR = ctx.createGain();
      fbL.gain.value = 0.22;
      fbR.gain.value = 0.22;
      const dLp = ctx.createBiquadFilter();
      dLp.type = 'lowpass';
      dLp.frequency.value = 2400;
      const panL = ctx.createStereoPanner();
      const panR = ctx.createStereoPanner();
      panL.pan.value = -0.42;
      panR.pan.value = 0.42;
      const dOut = ctx.createGain();
      dOut.gain.value = 0.28;

      delayBus.connect(dL);
      dL.connect(dLp);
      dLp.connect(fbL);
      fbL.connect(dR);
      dR.connect(fbR);
      fbR.connect(dL);

      dLp.connect(panL);
      dR.connect(panR);
      panL.connect(dOut);
      panR.connect(dOut);
      dOut.connect(duckGain);

      // Kalibrierter Ausgangspegel (angenehm warm unterhalb der Reveal-/IMPULS_TON-SFX)
      const makeupGain = ctx.createGain();
      makeupGain.gain.value = 2.6;

      duckGain.gain.value = 1.0;
      phaseFadeGain.gain.value = 0.0;

      duckGain.connect(stageFilter);
      stageFilter.connect(phaseFadeGain);
      phaseFadeGain.connect(makeupGain);
      makeupGain.connect(masterGain);
      masterGain.connect(warmShelf);
      warmShelf.connect(limiter);
      limiter.connect(ctx.destination);

      Object.keys(styleChannels).forEach((key) => {
        const g = ctx.createGain();
        g.gain.value = 0;
        g.connect(duckGain);
        styleChannels[key].bus = g;
      });

      applyMasterVolume(true);
    }

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function applyMasterVolume(immediate) {
    if (!ctx || !masterGain) return;
    const now = ctx.currentTime;
    const active = state.enabled && !state.masterMuted && !state.hidden;
    const norm = Math.max(0, Math.min(100, state.volume)) / 100;
    const target = active ? Math.pow(norm, 1.45) : 0;
    if (immediate) {
      masterGain.gain.setValueAtTime(target, now);
    } else {
      masterGain.gain.setTargetAtTime(target, now, 0.06);
    }
  }

  function ensureLofiAir(running) {
    if (!ctx) return;
    const ch = styleChannels.lofi;
    if (running && !ch.airNodes) {
      const src = ctx.createBufferSource();
      src.buffer = pinkNoiseBuffer;
      src.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 980;
      bp.Q.value = 0.7;
      const g = ctx.createGain();
      g.gain.value = 0.005;
      src.connect(bp).connect(g).connect(ch.bus);
      src.start(ctx.currentTime);
      ch.airNodes = { src, g };
    } else if (!running && ch.airNodes) {
      try {
        ch.airNodes.src.stop(ctx.currentTime + 0.25);
      } catch (_err) {}
      ch.airNodes = null;
    }
  }

  function syncActiveStyleBus() {
    if (!ctx) return;
    const now = ctx.currentTime;
    const cfg = PHASE_CONFIG[state.phase];
    const targetStyle = cfg && !cfg.silent && isAudibleNow() ? cfg.style : null;
    Object.keys(styleChannels).forEach((key) => {
      const ch = styleChannels[key];
      const on = key === targetStyle;
      ch.active = on;
      if (ch.bus) {
        ch.bus.gain.cancelScheduledValues(now);
        ch.bus.gain.setTargetAtTime(on ? 1.0 : 0.0, now, 0.28);
      }
    });
    ensureLofiAir(targetStyle === 'lofi');
  }

  function applyPhaseTransition(prevPhase, nextPhase) {
    if (!ctx || !stageFilter || !phaseFadeGain) return;
    const now = ctx.currentTime;
    const cfg = PHASE_CONFIG[nextPhase] || PHASE_CONFIG.heute;
    const mode = nextPhase === 'spiel' ? MODE_COLORS[state.modeId] || MODE_COLORS.neutral : MODE_COLORS.neutral;

    phaseFadeGain.gain.cancelScheduledValues(now);
    stageFilter.frequency.cancelScheduledValues(now);

    if (cfg.silent || !isAudibleNow()) {
      phaseFadeGain.gain.setTargetAtTime(0.0, now, 0.3);
      stageFilter.frequency.setTargetAtTime(520, now, 0.32);
      syncActiveStyleBus();
      return;
    }

    syncActiveStyleBus();

    if (nextPhase === 'spielen' && (prevPhase === 'heute' || !prevPhase)) {
      // Langsamer, entspannter Stöber-Aufbau (~3,5 s)
      state.browseRampStart = now;
      phaseFadeGain.gain.setValueAtTime(Math.max(0.001, phaseFadeGain.gain.value), now);
      phaseFadeGain.gain.linearRampToValueAtTime(1.0, now + 3.4);
      stageFilter.frequency.setValueAtTime(580, now);
      stageFilter.frequency.exponentialRampToValueAtTime(cfg.masterCutoff, now + 3.6);
      return;
    }

    phaseFadeGain.gain.setTargetAtTime(1.0, now, 0.35);
    const targetCutoff = Math.max(820, cfg.masterCutoff + (nextPhase === 'spiel' ? mode.filterOffset : 0));
    stageFilter.frequency.setTargetAtTime(targetCutoff, now, 0.38);
  }

  /* ===== Synthese-Bausteine ===== */
  function playFocusSubAnchor(t, bassFreq, bus, level, barDur) {
    if (level <= 0.05) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(bassFreq * 0.5, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.042 * level, t + 0.35);
    g.gain.setValueAtTime(0.036 * level, t + barDur * 0.72);
    g.gain.exponentialRampToValueAtTime(0.0001, t + barDur + 0.3);
    o.connect(g).connect(bus);
    o.start(t);
    o.stop(t + barDur + 0.35);
  }

  function playVibeGroove(t, stepInBar, bus, grooveLevel, style, phase) {
    if (grooveLevel <= 0.08) return;

    const isKick =
      stepInBar === 0 ||
      (phase === 'lobby' && (stepInBar === 3 || stepInBar === 4)) ||
      (phase === 'spiel' && stepInBar === 4);

    if (isKick) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      const lp = ctx.createBiquadFilter();
      o.type = 'sine';
      o.frequency.setValueAtTime(phase === 'spiel' ? 88 : 118, t);
      o.frequency.exponentialRampToValueAtTime(phase === 'spiel' ? 42 : 52, t + 0.09);
      lp.type = 'lowpass';
      lp.frequency.value = phase === 'spiel' ? 130 : 185;
      const amp = (stepInBar === 0 ? 0.07 : 0.038) * grooveLevel;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(amp, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      o.connect(lp).connect(g).connect(bus);
      o.start(t);
      o.stop(t + 0.18);
    }

    const playShaker =
      phase === 'lobby'
        ? stepInBar % 2 === 1 || stepInBar === 2 || stepInBar === 6
        : stepInBar === 2 || stepInBar === 6;

    if (playShaker) {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = phase === 'spiel' ? 1750 : style === 'lofi' ? 3200 : 4800;
      bp.Q.value = 1.4;
      const g = ctx.createGain();
      const amp = (phase === 'spiel' ? 0.005 : 0.011) * grooveLevel;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(amp, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
      src.connect(bp).connect(g).connect(bus);
      src.start(t, Math.random() * 1.0);
      src.stop(t + 0.05);
    }

    if (phase === 'lobby' && stepInBar === 4) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(760, t);
      o.frequency.exponentialRampToValueAtTime(480, t + 0.025);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.024 * grooveLevel, t + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.042);
      o.connect(g).connect(bus);
      o.start(t);
      o.stop(t + 0.05);
    }
  }

  function playBouncyBass(t, freq, bus, level, stepDur, style, phase) {
    if (level <= 0.1) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    const lp = ctx.createBiquadFilter();
    o.type = style === 'lofi' || phase === 'spiel' ? 'sine' : 'triangle';
    o.frequency.setValueAtTime(phase === 'spiel' ? freq * 0.75 : freq, t);
    lp.type = 'lowpass';
    lp.frequency.value = phase === 'spiel' ? 280 : 440;
    const dur = Math.min(phase === 'spiel' ? 0.65 : 0.42, stepDur * 1.8);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.052 * level, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(lp).connect(g).connect(bus);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  // Stil 2 (Spielen / Stöbern): Tisch-Pad & Celesta
  function playPadBar(t, chord, bus, cfg, barDur) {
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(cfg.chordCutoff * 0.78, t);
    lp.frequency.linearRampToValueAtTime(cfg.chordCutoff * 1.12, t + barDur * 0.48);
    lp.frequency.linearRampToValueAtTime(cfg.chordCutoff * 0.8, t + barDur + 0.4);
    lp.Q.value = 0.75;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(1.0, t + 0.28);
    env.gain.setValueAtTime(0.88, t + barDur * 0.82);
    env.gain.exponentialRampToValueAtTime(0.0001, t + barDur + 0.7);

    lp.connect(env).connect(bus);
    const rev = ctx.createGain();
    rev.gain.value = cfg.reverbSend * 0.72;
    env.connect(rev).connect(reverbBus);

    chord.forEach((freq, idx) => {
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      const g = ctx.createGain();
      const pan = ctx.createStereoPanner();
      o1.type = 'triangle';
      o2.type = 'sawtooth';
      o1.frequency.setValueAtTime(freq, t);
      o2.frequency.setValueAtTime(freq, t);
      o2.detune.setValueAtTime(idx % 2 === 0 ? -5 : 5, t);
      const sawG = ctx.createGain();
      sawG.gain.value = 0.2;
      g.gain.value = idx === 0 ? 0.024 : 0.015;
      pan.pan.value = -0.35 + idx * 0.23;
      o1.connect(g);
      o2.connect(sawG).connect(g);
      g.connect(pan).connect(lp);
      o1.start(t);
      o2.start(t);
      o1.stop(t + barDur + 0.75);
      o2.stop(t + barDur + 0.75);
    });
  }

  function playCelestaLead(t, freq, bus, level, isSparkle) {
    const o1 = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    const g = ctx.createGain();
    const pan = ctx.createStereoPanner();
    o1.type = 'sine';
    o2.type = 'triangle';
    o1.frequency.setValueAtTime(freq, t);
    o2.frequency.setValueAtTime(freq * 2.0, t);
    const o2G = ctx.createGain();
    o2G.gain.value = 0.14;

    const amp = (isSparkle ? 0.02 : 0.036) * level;
    const decay = isSparkle ? 0.5 : 0.72;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(amp, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);

    pan.pan.value = isSparkle ? (Math.random() - 0.5) * 0.8 : Math.sin(currentStep * 0.7) * 0.35;
    o1.connect(g);
    o2.connect(o2G).connect(g);
    g.connect(pan).connect(bus);
    const del = ctx.createGain();
    del.gain.value = 0.34;
    pan.connect(del).connect(delayBus);

    o1.start(t);
    o2.start(t);
    o1.stop(t + decay + 0.06);
    o2.stop(t + decay + 0.06);
  }

  // Stil 1 (Lobby / Vorfreude): Warme Tasten & Kalimba
  function playEpianoChord(t, chord, bus, cfg, stepDur, isAccent) {
    const dur = stepDur * (isAccent ? 3.2 : 1.5);
    chord.forEach((freq, idx) => {
      const nt = t + idx * 0.016;
      const car = ctx.createOscillator();
      const mod = ctx.createOscillator();
      const modG = ctx.createGain();
      const lp = ctx.createBiquadFilter();
      const g = ctx.createGain();
      const pan = ctx.createStereoPanner();

      car.type = 'sine';
      car.frequency.setValueAtTime(freq, nt);
      mod.type = 'sine';
      mod.frequency.setValueAtTime(freq * 2.0, nt);
      modG.gain.setValueAtTime(freq * 0.5, nt);
      modG.gain.exponentialRampToValueAtTime(freq * 0.025, nt + 0.18);

      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(cfg.chordCutoff, nt);

      const peak = (isAccent ? 0.028 : 0.018) * (idx === 0 ? 1.15 : 0.9);
      g.gain.setValueAtTime(0.0001, nt);
      g.gain.linearRampToValueAtTime(peak, nt + 0.008);
      g.gain.exponentialRampToValueAtTime(peak * 0.35, nt + dur * 0.5);
      g.gain.exponentialRampToValueAtTime(0.0001, nt + dur);

      pan.pan.value = -0.28 + idx * 0.18;
      mod.connect(modG).connect(car.frequency);
      car.connect(lp).connect(g).connect(pan).connect(bus);

      const rev = ctx.createGain();
      rev.gain.value = cfg.reverbSend * 0.52;
      pan.connect(rev).connect(reverbBus);

      car.start(nt);
      mod.start(nt);
      car.stop(nt + dur + 0.06);
      mod.stop(nt + dur + 0.06);
    });
  }

  function playKalimbaLead(t, freq, bus, level, isSparkle) {
    const body = ctx.createOscillator();
    const tine = ctx.createOscillator();
    const bodyG = ctx.createGain();
    const tineG = ctx.createGain();
    const pan = ctx.createStereoPanner();

    body.type = 'sine';
    body.frequency.setValueAtTime(freq, t);
    tine.type = 'triangle';
    tine.frequency.setValueAtTime(freq * 2.756, t);

    const amp = (isSparkle ? 0.022 : 0.042) * level;
    const decay = isSparkle ? 0.42 : 0.62;
    bodyG.gain.setValueAtTime(0.0001, t);
    bodyG.gain.linearRampToValueAtTime(amp, t + 0.004);
    bodyG.gain.exponentialRampToValueAtTime(0.0001, t + decay);

    tineG.gain.setValueAtTime(0.0001, t);
    tineG.gain.linearRampToValueAtTime(amp * 0.35, t + 0.002);
    tineG.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);

    const click = ctx.createBufferSource();
    click.buffer = noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = isSparkle ? 2100 : 1400;
    bp.Q.value = 1.6;
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(amp * 0.34, t);
    cg.gain.exponentialRampToValueAtTime(0.0001, t + 0.011);
    click.connect(bp).connect(cg).connect(pan);
    click.start(t, Math.random());
    click.stop(t + 0.02);

    pan.pan.value = isSparkle ? (Math.random() - 0.5) * 0.85 : Math.sin(currentStep * 0.8) * 0.32;
    body.connect(bodyG).connect(pan);
    tine.connect(tineG).connect(pan);
    pan.connect(bus);

    const del = ctx.createGain();
    del.gain.value = isSparkle ? 0.44 : 0.32;
    pan.connect(del).connect(delayBus);

    body.start(t);
    tine.start(t);
    body.stop(t + decay + 0.06);
    tine.stop(t + 0.07);
  }

  // Stil 3 (Im Spiel / Tiefer Fokus): Lo-Fi-Groove
  function playLofiFocusChord(t, chord, bus, cfg, mode, stepDur) {
    const dur = stepDur * 4.8;
    const shaper = ctx.createWaveShaper();
    shaper.curve = warmSatCurve;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = Math.max(650, cfg.chordCutoff * 0.92 + mode.filterOffset);
    lp.Q.value = 0.95;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(1.0, t + 0.045);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    shaper.connect(lp).connect(env).connect(bus);
    const rev = ctx.createGain();
    rev.gain.value = cfg.reverbSend * 0.45;
    env.connect(rev).connect(reverbBus);

    chord.forEach((freq, idx) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = idx === 0 ? 'triangle' : 'sine';
      o.frequency.setValueAtTime(freq, t);
      o.detune.setValueAtTime((Math.random() - 0.5) * 6, t);
      g.gain.value = idx === 0 ? 0.028 : 0.019;
      o.connect(g).connect(shaper);
      o.start(t);
      o.stop(t + dur + 0.06);
    });
  }

  function playLofiFocusPluck(t, freq, bus, level) {
    const o = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const g = ctx.createGain();
    const pan = ctx.createStereoPanner();
    o.type = 'sine';
    o.frequency.setValueAtTime(freq, t);
    o.detune.setValueAtTime((Math.random() - 0.5) * 6, t);

    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1200, t);
    lp.frequency.exponentialRampToValueAtTime(750, t + 0.4);

    const amp = 0.04 * level;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(amp, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.72);

    pan.pan.value = Math.sin(currentStep * 0.9) * 0.38;
    o.connect(lp).connect(g).connect(pan).connect(bus);
    const del = ctx.createGain();
    del.gain.value = 0.28;
    pan.connect(del).connect(delayBus);
    o.start(t);
    o.stop(t + 0.78);
  }

  /* ===== Lobby-Einstiegs-Sound ===== */
  function playLobbyEntrySound() {
    if (!state.enabled || state.masterMuted || state.hidden) return;
    const c = ensureContext();
    if (!c) return;
    duck(0.68, 0.9);
    const now = c.currentTime;
    const out = c.createGain();
    const norm = Math.max(0.25, Math.min(1, state.volume / 100));
    out.gain.value = 0.95 * norm;
    out.connect(c.destination);

    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      const t0 = now + idx * 0.065;
      const osc = c.createOscillator();
      const g = c.createGain();
      const pan = c.createStereoPanner();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t0);
      const amp = idx === 3 ? 0.07 : 0.05;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(amp, t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.55);
      pan.pan.value = -0.25 + idx * 0.17;
      osc.connect(g).connect(pan).connect(out);
      osc.start(t0);
      osc.stop(t0 + 0.6);
    });
  }

  /* ===== 8tel-Sequencer ===== */
  function scheduleStep(t, step) {
    if (!isAudibleNow()) return;
    const cfg = PHASE_CONFIG[state.phase];
    if (!cfg || cfg.silent) return;
    const mel = MELODIES[cfg.melody];
    const ch = styleChannels[cfg.style];
    if (!mel || !ch || !ch.bus) return;

    const mode = state.phase === 'spiel' ? MODE_COLORS[state.modeId] || MODE_COLORS.neutral : MODE_COLORS.neutral;
    const bpm = getEffectiveBpm();
    const eighthDur = 60 / bpm / 2;
    const barDur = eighthDur * 8;
    const barIdx = Math.floor(step / 8) % 4;
    const stepInBar = step % 8;
    const chord = mel.chords[barIdx];
    const bassNote = mel.bass[barIdx];

    // Langsamer Stöber-Aufbau auf „Spielen“
    const browseElapsed = state.phase === 'spielen' ? Math.max(0, t - state.browseRampStart) : 99;
    const browseLeadMix = state.phase === 'spielen' ? Math.min(1, Math.max(0, (browseElapsed - 1.2) / 2.2)) : 1;
    const browseGrooveMix = state.phase === 'spielen' ? Math.min(1, Math.max(0, (browseElapsed - 2.0) / 2.0)) : 1;

    // 1. Akkorde
    const playChordMain = stepInBar === 0;
    const playChordBounce = state.phase === 'lobby' && (stepInBar === 3 || stepInBar === 6);
    if (playChordMain || playChordBounce) {
      if (cfg.style === 'pad' && playChordMain) {
        playPadBar(t, chord, ch.bus, cfg, barDur);
      } else if (cfg.style === 'epiano') {
        playEpianoChord(t, chord, ch.bus, cfg, eighthDur, playChordMain);
      } else if (cfg.style === 'lofi' && playChordMain) {
        playLofiFocusChord(t, chord, ch.bus, cfg, mode, eighthDur);
      }
    }

    // 2. Tiefer Fokus-Sub-Anker im Spiel
    if (state.phase === 'spiel' && stepInBar === 0) {
      playFocusSubAnchor(t, bassNote, ch.bus, cfg.subDroneLevel + mode.subDelta, barDur);
    }

    // 3. Bass
    if (stepInBar === 0) {
      playBouncyBass(t, bassNote, ch.bus, cfg.bassLevel, eighthDur, cfg.style, state.phase);
    } else if (state.phase === 'lobby' && (stepInBar === 4 || stepInBar === 6)) {
      const mult = stepInBar === 4 ? 1.5 : 2.0;
      playBouncyBass(t, bassNote * mult, ch.bus, cfg.bassLevel * 0.65, eighthDur, cfg.style, state.phase);
    } else if (state.phase === 'spiel' && stepInBar === 4) {
      playBouncyBass(t, bassNote, ch.bus, cfg.bassLevel * 0.55, eighthDur, cfg.style, state.phase);
    }

    // 4. Melodie
    const leadNote = mel.lead[step];
    if (leadNote > 0 && browseLeadMix > 0.05) {
      const playLead =
        state.phase === 'lobby'
          ? true
          : state.phase === 'spielen'
            ? stepInBar === 0 || stepInBar === 2 || stepInBar === 4 || stepInBar === 6
            : stepInBar === 0 || stepInBar === 4;

      if (playLead) {
        const freq = leadNote * cfg.leadOctave;
        const lvl = cfg.leadLevel * browseLeadMix;
        if (cfg.style === 'pad') playCelestaLead(t, freq, ch.bus, lvl, false);
        else if (cfg.style === 'epiano') playKalimbaLead(t, freq, ch.bus, lvl, false);
        else if (cfg.style === 'lofi') playLofiFocusPluck(t, freq, ch.bus, lvl);
      }
    }

    // 5. Oberton-Sparkles (Spielen zart, Lobby voll, Spiel keine)
    const sparkleNote = mel.sparkle[step];
    if (sparkleNote > 0 && cfg.sparkleLevel > 0.08 && browseLeadMix > 0.6) {
      if (cfg.style === 'pad') playCelestaLead(t, sparkleNote, ch.bus, cfg.sparkleLevel, true);
      else if (cfg.style === 'epiano') playKalimbaLead(t, sparkleNote, ch.bus, cfg.sparkleLevel, true);
    }

    // 6. Groove
    if (browseGrooveMix > 0.05) {
      playVibeGroove(t, stepInBar, ch.bus, cfg.grooveLevel * browseGrooveMix, cfg.style, state.phase);
    }
  }

  function runSchedulerTick() {
    if (!ctx || !isAudibleNow()) return;
    const now = ctx.currentTime;
    const lookAhead = 0.16;
    if (now - nextStepTime > 0.45) {
      nextStepTime = now + 0.05;
    }
    while (nextStepTime < now + lookAhead) {
      const bpm = getEffectiveBpm();
      if (bpm <= 0) break;
      const eighthDur = 60 / bpm / 2;
      scheduleStep(nextStepTime, currentStep);
      currentStep = (currentStep + 1) % 32;
      nextStepTime += eighthDur;
    }
  }

  function ensureScheduler(running) {
    if (running && !schedulerId) {
      if (ctx) nextStepTime = ctx.currentTime + 0.06;
      schedulerId = root.setInterval(runSchedulerTick, 50);
    } else if (!running && schedulerId) {
      root.clearInterval(schedulerId);
      schedulerId = null;
    }
  }

  function handleUserGesture() {
    if (!isAudibleNow()) return;
    const c = ensureContext();
    if (!c) return;
    const wasUnlocked = state.unlocked;
    state.unlocked = true;
    if (!wasUnlocked) {
      currentStep = 0;
      applyPhaseTransition(null, state.phase);
      ensureScheduler(true);
      runSchedulerTick();
    } else if (c.state === 'suspended') {
      c.resume().catch(() => {});
    }
  }

  function bindGlobalListeners() {
    if (gestureListenersBound || typeof document === 'undefined') return;
    gestureListenersBound = true;

    ['pointerdown', 'keydown', 'click'].forEach((evName) => {
      document.addEventListener(evName, handleUserGesture, { capture: true, passive: true });
    });

    document.addEventListener('visibilitychange', () => {
      state.hidden = Boolean(document.hidden);
      applyMasterVolume(false);
      syncActiveStyleBus();
      ensureScheduler(isAudibleNow() && state.unlocked);
    });
  }

  /* ===== Öffentliche API ===== */
  function setPhase(nextPhase, options) {
    if (!PHASE_CONFIG[nextPhase]) return;
    const opts = options || {};
    const prevPhase = state.phase;
    const nextMode = opts.modeId ? normalizeModeId(opts.modeId) : state.modeId;
    const changedPhase = prevPhase !== nextPhase;
    const changedMode = state.modeId !== nextMode;

    state.phase = nextPhase;
    state.modeId = nextMode;

    bindGlobalListeners();

    if (nextPhase === 'heute') {
      if (ctx) {
        applyPhaseTransition(prevPhase, 'heute');
      }
      ensureScheduler(false);
      return;
    }

    if (!isAudibleNow()) {
      ensureScheduler(false);
      return;
    }

    if (state.unlocked) {
      ensureContext();
      if (changedPhase || changedMode) {
        if (changedPhase) currentStep = 0;
        applyPhaseTransition(prevPhase, nextPhase);
      }
      if (changedPhase && nextPhase === 'lobby' && opts.playLobbyEntry !== false) {
        playLobbyEntrySound();
      }
      ensureScheduler(true);
      runSchedulerTick();
    }
  }

  function setEnabled(enabled) {
    state.enabled = Boolean(enabled);
    if (!ctx) return;
    applyMasterVolume(false);
    syncActiveStyleBus();
    ensureScheduler(isAudibleNow() && state.unlocked);
  }

  function setVolume(pct) {
    const num = Number(pct);
    if (!Number.isFinite(num)) return;
    state.volume = Math.max(0, Math.min(100, Math.round(num)));
    applyMasterVolume(false);
    syncActiveStyleBus();
    ensureScheduler(isAudibleNow() && state.unlocked);
  }

  function setMasterMuted(muted) {
    state.masterMuted = Boolean(muted);
    if (!ctx) return;
    applyMasterVolume(false);
    syncActiveStyleBus();
    ensureScheduler(isAudibleNow() && state.unlocked);
  }

  function duck(targetGain, holdSec) {
    if (!ctx || !duckGain) return;
    const now = ctx.currentTime;
    duckGain.gain.cancelScheduledValues(now);
    duckGain.gain.setTargetAtTime(typeof targetGain === 'number' ? targetGain : 0.65, now, 0.07);
    duckGain.gain.setTargetAtTime(1.0, now + (typeof holdSec === 'number' ? holdSec : 0.8), 0.35);
  }

  function releaseDuck() {
    if (!ctx || !duckGain) return;
    const now = ctx.currentTime;
    duckGain.gain.cancelScheduledValues(now);
    duckGain.gain.setTargetAtTime(1.0, now, 0.3);
  }

  function getState() {
    return {
      phase: state.phase,
      modeId: state.modeId,
      enabled: state.enabled,
      volume: state.volume,
      masterMuted: state.masterMuted,
      unlocked: state.unlocked,
      audible: isAudibleNow(),
      bpm: getEffectiveBpm(),
    };
  }

  // Initial mit IMPULS_TON synchronisieren (falls Ton bereits aus war)
  if (root.IMPULS_TON && typeof root.IMPULS_TON.an === 'boolean') {
    state.masterMuted = !root.IMPULS_TON.an;
  }

  App.AmbientAudio = {
    PHASE_CONFIG,
    MODE_COLORS,
    setPhase,
    setEnabled,
    setVolume,
    setMasterMuted,
    duck,
    releaseDuck,
    playLobbyEntrySound,
    getState,
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
