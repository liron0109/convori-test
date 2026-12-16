// Zieht echte Inhalte aus der App (nur lesend) und legt einen Schnappschuss
// für das Mockup ab. Danach ist das Mockup von src/ unabhängig.
//   node design/werkzeug/daten-ziehen.mjs
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const hier = dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
require(join(hier, '../../src/play-data.js'));
require(join(hier, '../../src/qr-code.js'));

const App = globalThis.KonversationApp;
const P = App.PlayData;

// Welche Karten pro Modus gezeigt werden (Position im App-Vorrat, 0-basiert).
const AUSWAHL = {
  entweder_oder: [0, 2, 1, 5, 12, 11, 13, 8],
  nischen_top_3: [1, 4, 2, 3, 5, 13],
  bida: [6, 0, 7, 4, 12],
  grenze_ziehen: [3, 0, 5, 2, 1],
  advocatus_diaboli: [2, 0, 6, 9, 10, 13],
  overrated_underrated: [4, 1, 0, 11, 6, 9],
  doppelgaenger: [0, 1, 10, 5, 11],
  match_me: [1, 0, 4, 8],
  beste_antwort: [2, 4, 5, 3, 11, 13],
  skalen_ranking: [2, 6, 11, 0, 5],
};

const proModus = {};
for (const k of P.APP_CARD_PLACEHOLDERS) (proModus[k.format] ||= []).push(k);

const stimmung = Object.fromEntries(P.PLAY_VIBES.map((v) => [v.id, v.label]));

const modi = P.PLAY_FORMATS.map((f) => {
  const alle = proModus[f.id] || [];
  const karten = (AUSWAHL[f.id] || [0, 1, 2]).filter((i) => alle[i]).map((i) => {
    const k = alle[i];
    const o = { nr: i + 1, text: k.main_text || '', twist: k.twist || '', stimmung: stimmung[k.vibe] || '' };
    if (k.option_a) o.a = k.option_a;
    if (k.option_b) o.b = k.option_b;
    for (const feld of ['unit', 'min', 'max', 'step', 'lowLabel', 'highLabel', 'difficulty', 'options']) {
      if (k[feld] !== undefined && k[feld] !== '') o[feld] = k[feld];
    }
    return o;
  });
  return { id: f.id, label: f.label, kurz: f.shortLabel, hinweis: f.mechanicHint, anzahl: alle.length, karten };
});

const presets = P.GAME_PRESETS.map((p) => ({
  id: p.id, label: p.label, modi: p.roundCount, unterrunden: p.subRoundsPerMode,
  timer: p.roundTimerSeconds, finale: p.finaleType, auswahl: p.selectedFormats, text: p.description,
}));
const finale = Object.fromEntries(P.FINALE_OPTIONS.map((f) => [f.id, f.label]));

const qr = App.QRCode.buildMatrix('https://example.org/impuls/?lobby=K7QP3M');
const daten = {
  gesamt: P.APP_CARD_PLACEHOLDERS.length,
  modi,
  stimmungen: P.PLAY_VIBES.map((v) => v.label),
  quellen: P.PLAY_SOURCES.map((s) => s.label),
  presets,
  finale,
  timer: P.ROUND_TIMER_CONFIG.presets,
  qr: { n: qr.size, zeilen: qr.modules.map((z) => z.map((m) => (m ? 1 : 0)).join('')) },
};

writeFileSync(
  join(hier, '../quelle/daten.js'),
  '/* Schnappschuss echter App-Inhalte – erzeugt von werkzeug/daten-ziehen.mjs */\nwindow.IMPULS_DATEN = ' +
    JSON.stringify(daten) + ';\n'
);
console.log(`ok: ${daten.gesamt} Karten gesamt, ${modi.map((m) => m.anzahl).join('+')}, QR ${qr.size}×${qr.size}`);
