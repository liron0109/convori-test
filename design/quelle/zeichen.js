/* ==========================================================================
   IMPULS · Zeichen
   Zehn eigene Kartenfarben (Pik, Herz & Co. gibt es schon – das hier sind
   unsere) plus die wenigen Bedienzeichen. Alles einfarbig, alles SVG.
   ========================================================================== */
window.IMPULS_ZEICHEN = (() => {
  const svg = (innen, klasse = '') =>
    `<svg class="z ${klasse}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${innen}</svg>`;

  /* Die zehn Kartenfarben gibt es in zwei Schnitten, wie eine Schrift mit optischen Größen:
     „klein“ ist die reine Silhouette für Kartenecken, Leisten und Etiketten; „fein“ ist dieselbe
     Idee mit Gravur – für die Stapel, wo das Zeichen groß steht. Beide stecken im selben SVG,
     das CSS zeigt je nach Ort eines davon (.z-k / .z-f).
     Die Gravuren sind echte Löcher (fill-rule evenodd), keine Masken: so braucht kein Zeichen eine id. */
  const farbe = (klein, fein) => svg(`<g class="z-k">${klein}</g><g class="z-f">${fein}</g>`);

  const n = (v) => +v.toFixed(2);
  const RAD = Math.PI / 180;
  const kreis = (cx, cy, r) => `M${n(cx - r)} ${n(cy)}a${r} ${r} 0 1 0 ${n(2 * r)} 0a${r} ${r} 0 1 0 ${n(-2 * r)} 0z`;
  const feld = (x, y, w, h, r) =>
    `M${n(x + r)} ${n(y)}h${n(w - 2 * r)}a${r} ${r} 0 0 1 ${r} ${r}v${n(h - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${r}h${n(2 * r - w)}a${r} ${r} 0 0 1 ${-r} ${-r}v${n(2 * r - h)}a${r} ${r} 0 0 1 ${r} ${-r}z`;
  const eck = (p) => `M${p.map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}z`;
  // Ein Strich als geschlossene Kapsel – damit er als Loch taugt.
  const strich = (x1, y1, x2, y2, w) => {
    const l = Math.hypot(x2 - x1, y2 - y1);
    const r = w / 2;
    const px = (-(y2 - y1) / l) * r;
    const py = ((x2 - x1) / l) * r;
    return `M${n(x1 + px)} ${n(y1 + py)}L${n(x2 + px)} ${n(y2 + py)}A${r} ${r} 0 0 0 ${n(x2 - px)} ${n(y2 - py)}L${n(x1 - px)} ${n(y1 - py)}A${r} ${r} 0 0 0 ${n(x1 + px)} ${n(y1 + py)}z`;
  };
  // Ein Bogenstück mit runden Enden, Winkel in Grad, im Uhrzeigersinn.
  const bogen = (cx, cy, r, w, a0, a1) => {
    const p = (rad, a) => `${n(cx + rad * Math.cos(a * RAD))} ${n(cy + rad * Math.sin(a * RAD))}`;
    const ra = r + w / 2;
    const ri = r - w / 2;
    const h = w / 2;
    return `M${p(ra, a0)}A${ra} ${ra} 0 0 1 ${p(ra, a1)}A${h} ${h} 0 0 1 ${p(ri, a1)}A${ri} ${ri} 0 0 0 ${p(ri, a0)}A${h} ${h} 0 0 1 ${p(ra, a0)}z`;
  };
  const stern = (cx, cy, aussen, innen, zacken, dreh = -90) => {
    const p = [];
    for (let i = 0; i < zacken * 2; i += 1) {
      const r = i % 2 ? innen : aussen;
      const w = (dreh + (i * 180) / zacken) * RAD;
      p.push([cx + r * Math.cos(w), cy + r * Math.sin(w)]);
    }
    return eck(p);
  };
  const RAND = (w) => `stroke="currentColor" stroke-width="${w}" stroke-linejoin="round"`;
  const LINIE = (w) => `fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;

  const Z = {
    /* --- Kartenfarben (10 Free-for-all Modi) --- */
    // Volksentscheid: Stimmzettel A / B (oben angekreuzt, unten offen).
    eo: farbe(
      `<path fill-rule="evenodd" d="${feld(3.2, 2.6, 17.6, 8.4, 2.1)}${strich(6.2, 5.1, 9.6, 8.5, 1.6)}${strich(9.6, 5.1, 6.2, 8.5, 1.6)}"/>
       <path d="${feld(3.9, 13.6, 16.2, 7.2, 1.8)}" ${LINIE(2)}/>`,
      `<path fill-rule="evenodd" d="${feld(3.2, 2.6, 17.6, 8.4, 2.1)}${strich(6.2, 5.1, 9.6, 8.5, 1.45)}${strich(9.6, 5.1, 6.2, 8.5, 1.45)}${feld(12.2, 6, 6.2, 1.7, 0.85)}"/>
       <path d="${feld(3.9, 13.6, 16.2, 7.2, 1.8)}" ${LINIE(1.7)}/>
       <rect x="6.4" y="15.5" width="3.4" height="3.4" rx="0.8" ${LINIE(1.4)}/>
       <path d="${feld(12.2, 16.4, 5.8, 1.6, 0.8)}"/>`,
    ),
    // Kulturgut: Kanon-Pokal mit Lorbeer-Bögen und 3 Sternen.
    top3: farbe(
      `<path ${RAND(0.6)} d="${stern(12, 6.6, 3.2, 1.45, 5)}"/>
       <path ${RAND(0.5)} d="${stern(6.1, 10.6, 2.2, 1, 5)}"/>
       <path ${RAND(0.5)} d="${stern(17.9, 10.6, 2.2, 1, 5)}"/>
       <path d="M5 14.2C6.2 18.6 9 20.6 12 21.2C15 20.6 17.8 18.6 19 14.2" ${LINIE(2.4)}/>
       <path d="${feld(8.6, 13.2, 6.8, 4.4, 1.3)}"/>`,
      `<path ${RAND(0.6)} d="${stern(12, 6.6, 3.1, 1.4, 5)}"/>
       <path ${RAND(0.5)} d="${stern(6.2, 10.6, 2.2, 1, 5)}"/>
       <path ${RAND(0.5)} d="${stern(17.8, 10.6, 2.2, 1, 5)}"/>
       <path d="M5.4 14.2C6.4 18.4 9 20.4 12 21C15 20.4 17.6 18.4 18.6 14.2" ${LINIE(2.1)}/>
       <path d="M3.2 9.4C2.8 14.8 5.6 19 10.4 20.8M20.8 9.4C21.2 14.8 18.4 19 13.6 20.8" ${LINIE(1.7)}/>
       <path d="${feld(8.6, 13.2, 6.8, 4.4, 1.3)}"/>`,
    ),
    // Moralgericht: Richterhammer auf Schallblock mit Aufprall-Funken.
    bida: farbe(
      `<path d="${strich(11.4, 10.8, 19.6, 19, 2.9)}"/>
       <g transform="rotate(-45 9.8 9.2)">
         <path d="${feld(3.4, 3.8, 12.8, 7.6, 1.8)}"/>
       </g>
       <path d="${feld(2.6, 19.4, 11.4, 2.4, 1.1)}"/>`,
      `<path d="${strich(11.4, 10.8, 19.6, 19, 2.7)}"/>
       <g transform="rotate(-45 9.8 9.2)">
         <path fill-rule="evenodd" d="${feld(4.8, 4.2, 10, 6.8, 1.6)}${feld(7.2, 5.5, 5.2, 1.4, 0.7)}"/>
         <path d="${feld(3.1, 3.6, 2.1, 8, 1)}${feld(14.4, 3.6, 2.1, 8, 1)}"/>
       </g>
       <path d="${feld(2.6, 19.4, 11.4, 2.4, 1.1)}"/>
       <path d="${strich(17.6, 4.2, 19.2, 2.6, 1.25)}${strich(19.5, 7.6, 21.6, 7.1, 1.25)}"/>`,
    ),
    // Grenzkontrolle: Gestreifter Schlagbaum auf Pfosten.
    grenze: farbe(
      `<path d="${feld(2.6, 11.6, 4.4, 9.6, 1.2)}${feld(1.8, 19.6, 6, 2, 0.9)}"/>
       <g transform="rotate(-17 5.2 13)">
         <path d="${feld(5.4, 11.1, 17, 3.8, 1.4)}"/>
       </g>
       <path d="${feld(18, 16.4, 3.2, 4.8, 0.9)}"/>`,
      `<path fill-rule="evenodd" d="${feld(2.6, 11.6, 4.4, 9.6, 1.2)}${kreis(4.8, 13.6, 1.15)}"/>
       <path d="${feld(1.8, 19.6, 6, 2, 0.9)}"/>
       <g transform="rotate(-17 5.2 13)">
         <path fill-rule="evenodd" d="${feld(5.4, 11.1, 17, 3.8, 1.4)}${eck([[8.8, 11.1], [10.9, 11.1], [9.6, 14.9], [7.5, 14.9]])}${eck([[13.5, 11.1], [15.6, 11.1], [14.3, 14.9], [12.2, 14.9]])}${eck([[18.2, 11.1], [20.3, 11.1], [19, 14.9], [16.9, 14.9]])}"/>
       </g>
       <path d="${feld(18, 16.4, 3.2, 4.8, 0.9)}"/>`,
    ),
    // Pflichtverteidiger: Anwalts-Koffer mit Griff und Verschluss-Spange.
    advocatus: farbe(
      `<path d="M8.6 7.4V5.4A2 2 0 0 1 10.6 3.4H13.4A2 2 0 0 1 15.4 5.4V7.4" ${LINIE(2.2)}/>
       <path d="${feld(2.6, 7.2, 18.8, 13.8, 2.4)}"/>`,
      `<path d="M8.6 7.4V5.4A2 2 0 0 1 10.6 3.4H13.4A2 2 0 0 1 15.4 5.4V7.4" ${LINIE(2)}/>
       <path fill-rule="evenodd" d="${feld(2.6, 7.2, 18.8, 13.8, 2.4)}${feld(2.6, 12.2, 18.8, 1.5, 0.4)}${feld(10.2, 10.7, 3.6, 4.4, 0.9)}"/>
       <path d="${feld(11.1, 11.8, 1.8, 2.2, 0.5)}"/>`,
    ),
    // Gütesiegel: 12-zackiges Siegel mit Rauf/Runter-Pfeilen im Kern.
    overunder: farbe(
      `<path fill-rule="evenodd" ${RAND(0.9)} d="${stern(12, 12, 10.4, 8.6, 12)}${kreis(12, 12, 5.8)}"/>
       <path ${RAND(0.7)} d="${eck([[9.6, 8.6], [12, 12.5], [7.2, 12.5]])}${eck([[14.4, 15.4], [12, 11.5], [16.8, 11.5]])}"/>`,
      `<path fill-rule="evenodd" ${RAND(0.8)} d="${stern(12, 12, 10.4, 8.6, 12)}${kreis(12, 12, 6.4)}"/>
       <path ${RAND(0.7)} d="${eck([[9.5, 8.2], [12.2, 12.6], [6.8, 12.6]])}"/>
       <path ${RAND(0.7)} d="${eck([[14.5, 15.8], [11.8, 11.4], [17.2, 11.4]])}"/>`,
    ),
    // Identitätsdiebstahl: Gefälschter Ausweis mit Porträt und Kreuz-Markierung.
    doppel: farbe(
      `<path fill-rule="evenodd" d="${feld(2.2, 5.2, 19.6, 13.6, 2.4)}${kreis(7.4, 10.3, 2.15)}${feld(4.6, 13.4, 5.6, 3, 1.5)}"/>
       <path d="${strich(17, 14, 20.6, 17.6, 1.8)}${strich(20.6, 14, 17, 17.6, 1.8)}"/>`,
      `<path fill-rule="evenodd" d="${feld(2.2, 5.2, 19.6, 13.6, 2.4)}${kreis(7.4, 10.1, 2.05)}${feld(4.6, 13.1, 5.6, 3.2, 1.6)}${feld(12, 8.8, 7.2, 1.6, 0.8)}${feld(12, 11.8, 5.8, 1.6, 0.8)}${feld(12, 14.8, 4.2, 1.6, 0.8)}"/>
       <path d="${strich(17.2, 14.2, 20.6, 17.6, 1.55)}${strich(20.6, 14.2, 17.2, 17.6, 1.55)}"/>`,
    ),
    // Ein Gedanke: Zwei Köpfe, die sich oben eine gemeinsame Idee teilen.
    match: farbe(
      `<circle cx="6.2" cy="14.2" r="2.9"/>
       <path d="M2.2 21.2C2.2 18.6 3.9 17.2 6.2 17.2C8.5 17.2 10.2 18.6 10.2 21.2Z"/>
       <circle cx="17.8" cy="14.2" r="2.9"/>
       <path d="M13.8 21.2C13.8 18.6 15.5 17.2 17.8 17.2C20.1 17.2 21.8 18.6 21.8 21.2Z"/>
       <circle cx="12" cy="6.8" r="4.3"/>`,
      `<circle cx="6.2" cy="14.2" r="2.9"/>
       <path d="M2.2 21.2C2.2 18.6 3.9 17.2 6.2 17.2C8.5 17.2 10.2 18.6 10.2 21.2Z"/>
       <circle cx="17.8" cy="14.2" r="2.9"/>
       <path d="M13.8 21.2C13.8 18.6 15.5 17.2 17.8 17.2C20.1 17.2 21.8 18.6 21.8 21.2Z"/>
       <path fill-rule="evenodd" d="${kreis(12, 6.8, 4.4)}${stern(12, 6.8, 2.5, 0.85, 4)}"/>
       <circle cx="9.2" cy="11.2" r="0.9"/>
       <circle cx="14.8" cy="11.2" r="0.9"/>`,
    ),
    // Wortgefecht: Zwei kollidierende Sprechblasen (voll gegen hohl) mit Schlag-Funken.
    beste: farbe(
      `<path d="${feld(2.2, 3.6, 11.8, 8.6, 2.6)}${eck([[4.6, 11.8], [4.6, 15.2], [8.4, 11.8]])}"/>
       <path d="${feld(10.4, 10.6, 11.2, 8, 2.4)}" ${LINIE(2.1)}/>
       <path d="M18.6 18.6L19.4 21.4L15.6 18.6" ${LINIE(1.9)}/>`,
      `<path fill-rule="evenodd" d="${feld(2.2, 3.6, 11.8, 8.6, 2.6)}${eck([[4.6, 11.8], [4.6, 15.2], [8.4, 11.8]])}${feld(5, 7.1, 6.2, 1.6, 0.8)}"/>
       <path d="${feld(10.4, 10.6, 11.2, 8, 2.4)}" ${LINIE(1.9)}/>
       <path d="M18.6 18.6L19.4 21.4L15.6 18.6" ${LINIE(1.7)}/>
       <path d="${strich(15.2, 4.2, 17.6, 2.8, 1.35)}${strich(17.8, 6.9, 20.6, 6.4, 1.35)}"/>`,
    ),
    // Eichamt: Vertikale 1–10-Messsäule mit Skala und Zeiger-Dreieck.
    skala: farbe(
      `<path d="${feld(4.6, 2.6, 8.4, 18.8, 2)}"/>
       <path ${RAND(0.9)} d="${eck([[14.6, 12], [20.4, 8.4], [20.4, 15.6]])}"/>`,
      `<path fill-rule="evenodd" d="${feld(4.6, 2.6, 8.4, 18.8, 2)}${feld(8.6, 5.4, 4.4, 1.4, 0.5)}${feld(9.8, 8.5, 3.2, 1.3, 0.5)}${feld(8.6, 11.4, 4.4, 1.4, 0.5)}${feld(9.8, 14.5, 3.2, 1.3, 0.5)}${feld(8.6, 17.4, 4.4, 1.4, 0.5)}"/>
       <path ${RAND(0.9)} d="${eck([[14.6, 12], [20.4, 8.4], [20.4, 15.6]])}"/>`,
    ),

    /* --- Coop-Modi (Duo / 2er-Teams) --- */
    // Täterprofil: Lupe auf Duo.
    taeterprofil: farbe(
      `<circle cx="6.2" cy="8.2" r="2.8" opacity=".48"/>
       <path d="M2.4 17.6C2.4 14.3 4 12.2 6.2 12.2C8.4 12.2 10 14.3 10 17.6Z" opacity=".48"/>
       <circle cx="14.2" cy="10.4" r="5.6" ${LINIE(2.3)}/>
       <path d="${strich(18.2, 14.4, 21.4, 17.8, 2.6)}"/>`,
      `<circle cx="6.2" cy="8.2" r="2.8" opacity=".48"/>
       <path d="M2.4 17.6C2.4 14.3 4 12.2 6.2 12.2C8.4 12.2 10 14.3 10 17.6Z" opacity=".48"/>
       <circle cx="14.2" cy="9.8" r="2.3"/>
       <path d="M11.1 15.2C11.6 13.4 12.8 12.5 14.2 12.5C15.6 12.5 16.8 13.4 17.3 15.2"/>
       <circle cx="14.2" cy="10.4" r="5.6" ${LINIE(2.1)}/>
       <path d="${strich(18.2, 14.4, 21.4, 17.8, 2.4)}"/>`,
    ),
    // Personalakte: Karteikarten-Duo mit Porträt und Zeilen.
    personalakte: farbe(
      `<path d="M5.4 6.2V4.8A1.8 1.8 0 0 1 7.2 3H12.2L13.6 5.2H18.4A1.8 1.8 0 0 1 20.2 7V14.8" ${LINIE(2)}/>
       <path fill-rule="evenodd" d="${feld(3.2, 7.6, 15.6, 13, 2.2)}${kreis(8.2, 12.4, 2.1)}"/>`,
      `<path d="M5.4 6.2V4.8A1.8 1.8 0 0 1 7.2 3H12.2L13.6 5.2H18.4A1.8 1.8 0 0 1 20.2 7V14.8" ${LINIE(1.85)}/>
       <path fill-rule="evenodd" d="${feld(3.2, 7.6, 15.6, 13, 2.2)}${kreis(8.2, 12.2, 1.9)}${feld(5.6, 14.8, 5.2, 3, 1.5)}${feld(12, 11.4, 4.6, 1.5, 0.75)}${feld(12, 14.4, 3.6, 1.5, 0.75)}"/>`,
    ),
    // Zufallstreffer: 3-Ringe-Zielscheibe mit Pfeil im Zentrum.
    zufallstreffer: farbe(
      `<circle cx="10.8" cy="13.2" r="8" ${LINIE(2.2)}/>
       <circle cx="10.8" cy="13.2" r="3"/>
       <path d="${strich(11.4, 12.6, 20.4, 3.6, 2.2)}"/>
       <path ${RAND(0.7)} d="${eck([[16.4, 3.2], [20.8, 3.2], [20.8, 7.6], [18.4, 5.6]])}"/>`,
      `<circle cx="10.8" cy="13.2" r="8" ${LINIE(2)}/>
       <circle cx="10.8" cy="13.2" r="4.6" ${LINIE(1.9)}/>
       <circle cx="10.8" cy="13.2" r="2"/>
       <path d="${strich(11.4, 12.6, 20.4, 3.6, 2)}"/>
       <path ${RAND(0.7)} d="${eck([[16.4, 3.2], [20.8, 3.2], [20.8, 7.6], [18.4, 5.6]])}"/>`,
    ),
    // Zuständigkeit: Zwei ineinandergreifende Puzzleteile (voll gegen hohl).
    zustaendigkeit: farbe(
      `<path d="M3.2 7.2A2 2 0 0 1 5.2 5.2H11.6V9.2A2.2 2.2 0 1 1 11.6 13.6V18.8H5.2A2 2 0 0 1 3.2 16.8Z"/>
       <path d="M12.8 5.2H18.8A2 2 0 0 1 20.8 7.2V16.8A2 2 0 0 1 18.8 18.8H12.8V14.4A2.2 2.2 0 1 0 12.8 9.6Z" ${LINIE(2.2)}/>`,
      `<path d="M3.2 7.2A2 2 0 0 1 5.2 5.2H11.6V9.2A2.2 2.2 0 1 1 11.6 13.6V18.8H5.2A2 2 0 0 1 3.2 16.8Z"/>
       <path d="M12.8 5.2H18.8A2 2 0 0 1 20.8 7.2V16.8A2 2 0 0 1 18.8 18.8H12.8V14.4A2.2 2.2 0 1 0 12.8 9.6Z" ${LINIE(2)}/>`,
    ),

    /* --- Team-Modi --- */
    // Bieten & Liefern (Auktion): Auktions-Kelle mit Aufwärtspfeil, exakt zentriert.
    versteigerung: farbe(
      `<path d="${feld(10.6, 14.2, 2.8, 7.6, 1.3)}"/>
       <path fill-rule="evenodd" d="${kreis(12, 9.4, 7.2)}${eck([[12, 5.4], [15.4, 9.8], [8.6, 9.8]])}"/>`,
      `<path d="${feld(10.6, 14.2, 2.8, 7.6, 1.3)}"/>
       <path fill-rule="evenodd" d="${kreis(12, 9.4, 7.2)}${eck([[12, 5.2], [15.4, 9.6], [13.2, 9.6], [13.2, 13.2], [10.8, 13.2], [10.8, 9.6], [8.6, 9.6]])}"/>`,
    ),
    // Halbwissen: Halbvolles Buch (links beschrieben, rechts Fragezeichen).
    halbwissen: farbe(
      `<path d="M2.6 5.4A2 2 0 0 1 4.6 3.8H9.8A2.6 2.6 0 0 1 12 5.4V19.6A2.6 2.6 0 0 0 9.8 18.2H4.6A2 2 0 0 1 2.6 16.2Z"/>
       <path d="M12 5.4A2.6 2.6 0 0 1 14.2 3.8H19.4A2 2 0 0 1 21.4 5.4V16.2A2 2 0 0 1 19.4 18.2H14.2A2.6 2.6 0 0 0 12 19.6Z" ${LINIE(2.1)}/>`,
      `<path fill-rule="evenodd" d="M2.6 5.4A2 2 0 0 1 4.6 3.8H9.8A2.6 2.6 0 0 1 12 5.4V19.6A2.6 2.6 0 0 0 9.8 18.2H4.6A2 2 0 0 1 2.6 16.2Z${feld(4.8, 7.6, 4.8, 1.5, 0.75)}${feld(4.8, 10.8, 4.8, 1.5, 0.75)}${feld(4.8, 14, 3.4, 1.5, 0.75)}"/>
       <path d="M12 5.4A2.6 2.6 0 0 1 14.2 3.8H19.4A2 2 0 0 1 21.4 5.4V16.2A2 2 0 0 1 19.4 18.2H14.2A2.6 2.6 0 0 0 12 19.6Z" ${LINIE(1.9)}/>
       <circle cx="16.6" cy="14.4" r="1.1"/>
       <path d="M15.2 9.4A1.5 1.5 0 1 1 17.5 10.7C16.9 11.1 16.6 11.4 16.6 12" ${LINIE(1.6)}/>`,
    ),
    // Wettbüro: Poker-Chip-Stapel mit Randeinlagen.
    wettbuero: farbe(
      `<ellipse cx="12" cy="7.6" rx="8.2" ry="3.8"/>
       <path d="M3.8 10.6V13.4C3.8 15.5 7.5 17.2 12 17.2C16.5 17.2 20.2 15.5 20.2 13.4V10.6C20.2 12.7 16.5 14.4 12 14.4C7.5 14.4 3.8 12.7 3.8 10.6Z"/>
       <path d="M3.8 15.6V18.4C3.8 20.5 7.5 22.2 12 22.2C16.5 22.2 20.2 20.5 20.2 18.4V15.6C20.2 17.7 16.5 19.4 12 19.4C7.5 19.4 3.8 17.7 3.8 15.6Z"/>`,
      `<ellipse cx="12" cy="7.6" rx="8.2" ry="3.8"/>
       <path fill-rule="evenodd" d="M3.8 10.6V13.4C3.8 15.5 7.5 17.2 12 17.2C16.5 17.2 20.2 15.5 20.2 13.4V10.6C20.2 12.7 16.5 14.4 12 14.4C7.5 14.4 3.8 12.7 3.8 10.6Z${feld(10.5, 14.2, 3, 1.8, 0.6)}"/>
       <path fill-rule="evenodd" d="M3.8 15.6V18.4C3.8 20.5 7.5 22.2 12 22.2C16.5 22.2 20.2 20.5 20.2 18.4V15.6C20.2 17.7 16.5 19.4 12 19.4C7.5 19.4 3.8 17.7 3.8 15.6Z${feld(6.2, 18.8, 2.8, 1.7, 0.6)}${feld(15, 18.8, 2.8, 1.7, 0.6)}"/>`,
    ),

    /* --- Finales ---
       Die drei Finales haben keine Druckfarbe; sie liegen in der Gegenfarbe mit Gold als Akzent.
       Ihre Zeichen folgen denselben Regeln wie die zehn Kartenfarben: klein = Silhouette, fein = mit Gravur. */
    // All-In-Wette: ein Spielchip. Fein: mit Randeinlagen und Ring, und er wird ganz in die Mitte geschoben.
    allin: farbe(
      `<path fill-rule="evenodd" d="${kreis(12, 12, 10)}${[0, 60, 120, 180, 240, 300].map((a) => strich(12 + 6.9 * Math.cos(a * RAD), 12 + 6.9 * Math.sin(a * RAD), 12 + 8.1 * Math.cos(a * RAD), 12 + 8.1 * Math.sin(a * RAD), 2.6)).join('')}"/>`,
      `<path fill-rule="evenodd" d="${kreis(14.2, 12, 8.6)}${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => strich(14.2 + 6.4 * Math.cos(a * RAD), 12 + 6.4 * Math.sin(a * RAD), 14.2 + 7.3 * Math.cos(a * RAD), 12 + 7.3 * Math.sin(a * RAD), 1.7)).join('')}${kreis(14.2, 12, 4.7)}${kreis(14.2, 12, 3.7)}"/>
       <path d="${feld(0.9, 11.25, 3.8, 1.5, 0.75)}"/><path opacity=".6" d="${feld(1.6, 7.4, 3.1, 1.4, 0.7)}${feld(1.6, 15.2, 3.1, 1.4, 0.7)}"/>`,
    ),
    // Risiko-Leiter: eine Leiter. Fein: sie läuft nach oben zusammen, und ganz oben wartet der Stern.
    leiter: farbe(
      `<path d="${feld(4.4, 1.8, 3, 20.4, 1.5)}${feld(16.6, 1.8, 3, 20.4, 1.5)}${feld(6.6, 16.2, 10.8, 2.6, 1)}${feld(6.6, 10.7, 10.8, 2.6, 1)}${feld(6.6, 5.2, 10.8, 2.6, 1)}"/>`,
      `<path d="${strich(5.6, 22, 8.1, 6.4, 2.1)}${strich(18.4, 22, 15.9, 6.4, 2.1)}${strich(6.1, 18.6, 17.9, 18.6, 1.8)}${strich(6.9, 13.8, 17.1, 13.8, 1.8)}${strich(7.6, 9.2, 16.4, 9.2, 1.8)}"/>
       <path ${RAND(0.6)} d="${stern(12, 3.9, 3.1, 1.35, 5)}"/>`,
    ),
    // Das Große Duell: zwei gekreuzte Klingen. Fein: mit Hohlkehle, Parierstange und Knauf.
    duell: (() => {
      const klinge = (sp, hohl) => {
        const x = (v) => (sp ? 24 - v : v);
        const p = (pts) => eck(pts.map(([a, b]) => [x(a), b]));
        const k = p([[3.2, 3.2], [5.89, 4.05], [15.12, 13.28], [13.28, 15.12], [4.05, 5.89]]);
        const kehle = hohl ? strich(x(6.6), 6.6, x(12.4), 12.4, 0.75) : '';
        return `<path fill-rule="evenodd" d="${k}${kehle}"/><path d="${strich(x(12), 17.6, x(17.6), 12, 2.1)}${strich(x(15.4), 15.4, x(18.7), 18.7, 2)}${kreis(x(20), 20, hohl ? 1.75 : 2)}"/>`;
      };
      return farbe(klinge(false, false) + klinge(true, false), klinge(false, true) + klinge(true, true));
    })(),

    /* --- Bedienzeichen --- */
    krone: svg('<path d="M2.4 8l4.9 4.2L12 4.4l4.7 7.8L21.6 8l-1.8 9.8H4.2z" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/><rect x="4.2" y="19.2" width="15.6" height="2.6" rx="1.3"/>'),
    pokal: svg('<path d="M7 2.8h10v5.6a5 5 0 0 1-10 0z"/><path d="M17 4.6h3.4v1.3a3.9 3.9 0 0 1-3.9 3.9M7 4.6H3.6v1.3a3.9 3.9 0 0 0 3.9 3.9" fill="none" stroke="currentColor" stroke-width="1.9"/><rect x="10.7" y="12.6" width="2.6" height="4.6"/><rect x="7" y="16.9" width="10" height="4.1" rx="1.4"/>'),
    hoch: svg('<path d="M12 5.2l7 9.6H5z" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/>'),
    runter: svg('<path d="M12 18.8l-7-9.6h14z" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/>'),
    quadrat: svg('<rect x="5" y="5" width="14" height="14" rx="2.6"/>'),
    schloss: svg('<rect x="4.6" y="10.4" width="14.8" height="10.8" rx="2.6"/><path d="M8.2 10.6V8a3.8 3.8 0 0 1 7.6 0v2.6" fill="none" stroke="currentColor" stroke-width="2.4"/>'),
    sonne: svg('<circle cx="12" cy="12" r="4.6"/><g stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 2.2v2.2M12 19.6v2.2M2.2 12h2.2M19.6 12h2.2M5.1 5.1l1.5 1.5M17.4 17.4l1.5 1.5M5.1 18.9l1.5-1.5M17.4 6.6l1.5-1.5"/></g>', 'z-sonne'),
    mond: svg('<path d="M20.4 14.4A8.6 8.6 0 1 1 9.6 3.6a6.9 6.9 0 0 0 10.8 10.8z"/>', 'z-mond'),
    rad: svg('<circle cx="12" cy="12" r="7.6" fill="none" stroke="currentColor" stroke-width="4.2" stroke-dasharray="3.2 2.77"/><circle cx="12" cy="12" r="5.4" fill="none" stroke="currentColor" stroke-width="2.8"/>'),
    weiter: svg('<path d="M4 12h14M12.5 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>'),
    mischen: svg('<path d="M3 7h3.4c5.2 0 6 10 11.2 10H21M3 17h3.4c1.6 0 2.8-.9 3.8-2.2M21 7h-3.4c-1.5 0-2.7.8-3.7 2" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M18.4 4.2L21.2 7l-2.8 2.8M18.4 14.2l2.8 2.8-2.8 2.8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>'),
    ton: svg('<path d="M3.4 9.1h3.7l5.1-4.2v14.2l-5.1-4.2H3.4z"/><g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M15.5 9.2a4.1 4.1 0 0 1 0 5.6"/><path d="M18.2 6.6a7.8 7.8 0 0 1 0 10.8"/></g>', 'z-ton'),
    stumm: svg('<path d="M3.4 9.1h3.7l5.1-4.2v14.2l-5.1-4.2H3.4z"/><path d="M15.9 9.4l5 5.2M20.9 9.4l-5 5.2" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>', 'z-stumm'),
    info: svg('<circle cx="12" cy="6.2" r="2"/><rect x="10.2" y="10" width="3.6" height="10.6" rx="1.6"/>'),
    haken: svg('<path d="M4.4 12.8l4.9 4.9L19.6 7" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>'),
    kreuz: svg('<path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>'),
    unten: svg('<path d="M5 8.6l7 7 7-7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'),
    links: svg('<path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'),
    rechts: svg('<path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'),
    plus: svg('<path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>'),
    raus: svg('<path d="M10 4H6.4A2.4 2.4 0 0 0 4 6.4v11.2A2.4 2.4 0 0 0 6.4 20H10M15 7.5l4.5 4.5-4.5 4.5M19 12H9.5" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>'),
    schachtel: svg('<path d="M3 8.4L12 4l9 4.4v8.4L12 21l-9-4.2z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M3 8.4l9 4.2 9-4.2M12 12.6V21" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>'),
  };

  // Kartenrückseite: ein Punkt, und die Ringe, die er auslöst.
  Z.rueckseite = (() => {
    let ringe = '';
    for (let r = 9; r < 175; r += 8.5) ringe += `<circle cx="36" cy="52" r="${r}"/>`;
    return `<svg viewBox="0 0 100 140" preserveAspectRatio="none" aria-hidden="true">
      <defs><clipPath id="rk"><rect x="5.4" y="5.4" width="89.2" height="129.2" rx="6"/></clipPath></defs>
      <g clip-path="url(#rk)" fill="none" stroke="#fbf6ea" stroke-width="1.15" opacity=".62">${ringe}</g>
      <rect x="5.4" y="5.4" width="89.2" height="129.2" rx="6" fill="none" stroke="#fbf6ea" stroke-width="1.3" opacity=".8"/>
      <circle cx="36" cy="52" r="5" fill="#fbf6ea"/>
    </svg>`;
  })();

  // Ringe für den Schachteldeckel
  Z.deckelringe = (() => {
    let ringe = '';
    for (let r = 46; r < 1300; r += 46) ringe += `<circle cx="187" cy="186" r="${r}"/>`;
    return `<svg class="schachtel__ringe" viewBox="0 0 1000 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <g fill="none" stroke="#15162b" stroke-width="2.2" opacity=".17">${ringe}</g></svg>`;
  })();

  return Z;
})();
