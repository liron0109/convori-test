// Baut aus design/quelle/:
//   node design/werkzeug/bauen.mjs   →   design/impuls-mockup.html, design/impuls-designsystem.html, design/system/
// Schriften, Styles, Daten und Skripte werden eingebettet; die Datei läuft per Doppelklick.
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const hier = dirname(fileURLToPath(import.meta.url));
const q = (p) => join(hier, '../quelle', p);
const lies = (p) => readFileSync(q(p), 'utf8');
const b64 = (p) => readFileSync(q(p)).toString('base64');

const schrift = `
@font-face{font-family:"Archivo";font-style:normal;font-weight:100 900;font-stretch:62% 125%;font-display:block;
  src:url(data:font/woff2;base64,${b64('schrift/archivo.woff2')}) format("woff2");}
@font-face{font-family:"Shantell Sans";font-style:normal;font-weight:300 800;font-display:block;
  src:url(data:font/woff2;base64,${b64('schrift/shantell-sans.woff2')}) format("woff2");}
`;

const css = ['fundament.css', 'teile.css', 'szenen.css'].map(lies).join('\n');
const js = ['daten.js', 'zeichen.js', 'teile.js', 'system.js', 'spiel.js'].map(lies).join('\n;\n');

const html = lies('geruest.html')
  .replace('/*__SCHRIFT__*/', () => schrift)
  .replace('/*__CSS__*/', () => css)
  .replace('/*__JS__*/', () => js.replace(/<\/script/gi, '<\\/script'));

const ziel = join(hier, '../impuls-mockup.html');
writeFileSync(ziel, html);
console.log(`gebaut: ${ziel} (${Math.round(html.length / 1024)} KB)`);

/* ---------- Das Designsystem ----------
   1. design/impuls-designsystem.html – die Nachschlagseite, eigenständig wie das Mockup.
   2. design/system/ – das, was eine Seite einbindet: impuls.css, impuls.js, schrift/. */
const systemCss = ['fundament.css', 'teile.css'].map(lies).join('\n');
const systemJs = ['zeichen.js', 'teile.js', 'system.js'].map(lies).join('\n;\n');

const seite = lies('system/seite.html')
  .replace('/*__SCHRIFT__*/', () => schrift)
  .replace('/*__CSS__*/', () => `${systemCss}\n${lies('system/seite.css')}`)
  .replace('/*__JS__*/', () => [lies('daten.js'), systemJs, lies('system/seite.js')].join('\n;\n').replace(/<\/script/gi, '<\\/script'));
const seitenZiel = join(hier, '../impuls-designsystem.html');
writeFileSync(seitenZiel, seite);
console.log(`gebaut: ${seitenZiel} (${Math.round(seite.length / 1024)} KB)`);

const ordner = join(hier, '../system');
mkdirSync(join(ordner, 'schrift'), { recursive: true });
const kopf = '/* CONVORI · Designsystem – gebaut aus design/quelle/. Nicht hier ändern, sondern dort, dann: node design/werkzeug/bauen.mjs */\n';
const schriftDatei = `
@font-face{font-family:"Archivo";font-style:normal;font-weight:100 900;font-stretch:62% 125%;font-display:swap;
  src:url(schrift/archivo.woff2) format("woff2");}
@font-face{font-family:"Shantell Sans";font-style:normal;font-weight:300 800;font-display:swap;
  src:url(schrift/shantell-sans.woff2) format("woff2");}
`;
writeFileSync(join(ordner, 'impuls.css'), `${kopf}${schriftDatei}\n${systemCss}`);
writeFileSync(join(ordner, 'impuls.js'), `${kopf}${systemJs}`);
for (const s of ['archivo.woff2', 'shantell-sans.woff2']) copyFileSync(q(`schrift/${s}`), join(ordner, 'schrift', s));
console.log(`gebaut: ${ordner}/ (impuls.css, impuls.js, schrift/)`);

