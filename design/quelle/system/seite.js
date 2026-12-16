/* ==========================================================================
   IMPULS · Designsystem – die Nachschlagseite
   Zeigt Regeln, Farben, Schrift, Zeichen, Teile und Töne. Alles, was hier
   liegt, ist mit den echten Klassen und Bausteinen gebaut – nichts nachgemalt.
   ========================================================================== */
(() => {
  'use strict';
  const D = window.IMPULS_DATEN;
  const Z = window.IMPULS_ZEICHEN;
  const T = window.IMPULS_TEILE;
  const ton = window.IMPULS_TON;
  const wurzel = document.documentElement;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = T.esc;
  D.modi.forEach((m) => Object.assign(m, T.MODUS[m.id]));
  const modus = (id) => D.modi.find((m) => m.id === id);

  const FARBEN = [
    ['zinnober', 'Zinnober', 'Hausfarbe. Wichtigste Handlung, Kartenrücken.'], ['sonne', 'Sonne', 'Gefüllte Plättchen, Markierungen.'],
    ['rosa', 'Rosa', ''], ['kobalt', 'Kobalt', 'Fokus, Schreibmarke.'], ['violett', 'Violett', ''], ['gruen', 'Grün', ''],
    ['himmel', 'Himmel', ''], ['limette', 'Limette', 'Textmarker.'], ['orange', 'Orange', ''], ['petrol', 'Petrol', ''],
  ];
  const AUSGABE = [
    ['tisch-grund', 'Tisch', 'Die Fläche unter dem Papier.'], ['tisch', 'Mulde', 'Vertiefungen im Tisch: leere Plättchen, Einsätze.'],
    ['tisch-tief', 'Mulde tief', 'Bahnen, Schalterflächen.'], ['papier', 'Karton', 'Alles Helle, was auf dem Tisch liegt.'],
    ['papier-2', 'Karton 2', 'Hervorgehobene Zeile auf Karton.'], ['papier-kante', 'Kartonkante', 'Die Dicke von Karton.'],
    ['schrift', 'Schrift', ''], ['schrift-2', 'Schrift 2', 'Fließtext, Nebensachen.'], ['schrift-3', 'Schrift 3', 'Etiketten, Abgeschaltetes.'],
    ['gegen', 'Gegenfarbe', 'Dunkel bei Tag, hell bei Nacht.'], ['plus', 'Plus', 'Punktgewinn.'], ['minus', 'Minus', 'Punktverlust.'],
    ['zettel', 'Zettel', 'Papier, auf das Spieler schreiben.'], ['stift', 'Stift', 'Handschrift auf Zetteln.'],
  ];
  const SPIELER = [
    { name: 'Mara', c: 'sonne' }, { name: 'Jonas', c: 'kobalt' }, { name: 'Elif', c: 'rosa' }, { name: 'Ben', c: 'gruen' }, { name: 'Karo', c: 'violett' },
    { name: 'Tim', c: 'himmel' }, { name: 'Zoe', c: 'zinnober' }, { name: 'Lio', c: 'limette' }, { name: 'Oda', c: 'orange' }, { name: 'Pit', c: 'petrol' },
  ];
  const BEDIEN = ['krone', 'pokal', 'hoch', 'runter', 'quadrat', 'schloss', 'sonne', 'mond', 'rad', 'weiter', 'mischen', 'ton', 'stumm', 'info', 'haken', 'kreuz', 'unten', 'links', 'rechts', 'plus', 'raus', 'schachtel'];
  const TOENE = [
    ['tick', 'Tick', 'Normale Knöpfe, Reiter. Ein kleiner Holzstein aufs Brett.', 'alles Übrige'],
    ['tock', 'Tock', 'Große und wichtige Knöpfe. Sattes Einrasten mit Bauch.', '.knopf--haupt, .knopf--tinte, .knopf--gross'],
    ['stein', 'Stein', 'Antworten, Zahlen, runde Knöpfe. Ein Chip fällt auf einen Chip.', '.wahl, .zahl, .set, .knopf--rund'],
    ['karte', 'Karte', 'Karten, Nachziehstapel, Lasche. Papier streicht, Karte schnappt auf.', '.karte, .haufen, .lasche'],
    ['stapel', 'Stapel', 'Die Modus-Stapel. Dumpfer Tipp auf einen Packen Karten.', '.stapel'],
    ['schalter', 'Schalter', 'Umschalter wie Ton und Tag/Nacht. Runter und wieder hoch.', '.ausgabe, .tonknopf, [role="switch"]'],
    ['taste', 'Taste', 'Jedes getippte Code-Zeichen; steigt von Plättchen zu Plättchen.', 'Eingabe im Code-Feld'],
    ['deckel', 'Deckel', 'Die Schachtel geht auf. Pappe reibt, dann lässt der Unterdruck los.', '.deckel'],
  ];

  const code = (k) => k.split(' ').filter(Boolean).map((c) => `<code>${esc(c)}</code>`).join('');
  const probe = (name, klassen, innen, hinweis = '', extra = '') => `
    <figure class="probe ${extra}"><div class="probe__buehne">${innen}</div>
      <figcaption><b>${name}</b>${klassen ? `<div>${code(klassen)}</div>` : ''}${hinweis ? `<span>${hinweis}</span>` : ''}</figcaption></figure>`;
  const teil = (nr, id, titel, vor, innen) => `
    <section class="ds__teil" id="${id}"><p class="etikett ds__nr">${nr} · ${titel[0]}</p><h2 class="ds__titel">${titel[1]}</h2>
      <p class="ds__vor">${vor}</p>${innen}</section>`;
  // Druckfarben holen sich Grund und Schriftfarbe über data-farbe; alle anderen bekommen die Schriftfarbe genannt.
  const farbfeld = (token, name, auf, wofuer = '') =>
    `<div class="farbe" ${auf ? `style="--f:var(--${token});--auf:var(--${auf})"` : `data-farbe="${token}"`}><b>${name}</b><span>--${token} · <i data-wert="${token}" style="font-style:normal"></i></span>${wofuer ? `<small>${wofuer}</small>` : ''}</div>`;

  const eo = modus('entweder_oder');
  const dg = modus('doppelgaenger');
  const stapel = (m, zusatz = '') =>
    `<button type="button" class="stapel${zusatz === 'raus' ? ' ist-raus' : ''}" data-farbe="${m.farbe}" aria-pressed="${zusatz === 'an'}"><span class="stapel__zahl">${m.anzahl}</span>${Z[m.z]}<span class="stapel__name">${esc(m.kurz)}</span></button>`;
  const rang = (p, platz, punkte, anteil) => `
    <li class="rang__zeile${platz === 2 ? ' ist-du' : ''}" data-platz="${platz}" data-c="${p.c}" style="--p:${anteil}%;--tick:12.5%">
      <span class="rang__platz">${platz}</span><div class="rang__name">${p.name}${platz === 2 ? '<em>Du</em>' : ''}</div>
      <div class="rang__rechts"><span class="rang__punkte">${punkte}</span><span class="rang__delta">${platz === 2 ? '<span class="chip">+2</span>' : ''}</span><span class="rang__pfeil${platz === 2 ? ' hoch' : ''}">${platz === 2 ? Z.hoch : ''}</span></div>
      <div class="rang__bahn"><i class="rang__fuell"></i>${T.stein(p, '', platz === 1 ? `<b class="krone">${Z.krone}</b>` : '')}</div></li>`;

  /* ---------- Die Seite ---------- */
  $('#ds').innerHTML = `
    <div class="ds__held">
      <h1>Alles ist ein<br>Spielteil<i></i></h1>
      <p>Das Designsystem von Convori: die Regeln, die Farben, die beiden Schriften, die Zeichen, die Teile und ihre Töne. Alles auf dieser Seite ist echt – drück drauf, dreh die Karten um, schalte auf Nacht.</p>
      <nav class="ds__inhalt" aria-label="Inhalt">
        ${[['regeln', 'Regeln'], ['farben', 'Farben'], ['schrift', 'Schrift'], ['form', 'Form und Bewegung'], ['zeichen', 'Zeichen'], ['teile', 'Teile'], ['karten', 'Karten'], ['klang', 'Ton'], ['einbau', 'Einbau']]
          .map(([id, name]) => `<a class="wahl" href="#${id}">${name}</a>`).join('')}
      </nav>
    </div>

    ${teil('01', 'regeln', ['Regeln', 'Sieben Sätze, an die sich jeder Bildschirm hält'], 'Wenn ein neuer Bildschirm entsteht und etwas unklar ist, entscheidet diese Liste.', `
      <ol class="regeln">
        <li><b>Alles ist ein Spielteil.</b>Es gibt keine Panels und keine Kästen. Es gibt Karten, Spielsteine, Stanzteile aus Karton, Zettel – und einen Tisch, auf dem sie liegen.</li>
        <li><b>Jedes Teil hat eine Kante.</b>Eine harte Unterkante zeigt die Dicke, darunter ein kurzer Schatten. Mehr Tiefe gibt es nicht: keine Verläufe, kein Glas, kein Leuchten.</li>
        <li><b>Zwei Stimmen.</b>Gedrucktes gehört dem Spiel, Handgeschriebenes den Spielern. Was ein Mensch getippt hat, steht nie in der Druckschrift.</li>
        <li><b>Zehn Druckfarben.</b>Jede gehört einem Modus und kann ein Spielstein sein. Zinnober ist die Hausfarbe und markiert pro Bildschirm die eine wichtigste Handlung.</li>
        <li><b>Drücken und Ton sind die Rückmeldung.</b>Ein Teil gibt unter dem Finger nach und klingt. Es gibt keine Klick-Animation obendrauf.</li>
        <li><b>Bewegung hat Gewicht.</b>Teile landen, federn, kippen – sie blenden nicht einfach ein. Und sie bleiben leise: Schmuck-Bewegung soll man erst bemerken, wenn man hinsieht.</li>
        <li><b>Nachts wird der Raum dunkel.</b>Die Karten bleiben Karten. Die Nacht-Ausgabe färbt Tisch und Karton um, nicht die Druckfarben.</li>
      </ol>`)}

    ${teil('02', 'farben', ['Farben', 'Zehn Druckfarben, zwei Ausgaben'], 'Die Druckfarben gelten bei Tag und Nacht gleich. Ein Teil bekommt seine Farbe über <code>data-farbe="kobalt"</code> (Karten, Stapel) oder <code>data-c="kobalt"</code> (Spielsteine); die passende Schriftfarbe kommt mit. Die Kante eines farbigen Teils ist immer dieselbe Farbe, zu 36&nbsp;% mit Schwarz gemischt.', `
      <div class="ds__raster" style="--min:190px">${FARBEN.map(([t, n, w]) => farbfeld(t, n, '', w)).join('')}</div>
      <h3 class="ds__unter">Grundfarben und Edelmetalle</h3>
      <div class="ds__raster" style="--min:190px">
        ${farbfeld('tinte', 'Tinte', 'creme', 'Dunkel auf Farbe. Bei Tag auch die Schrift.')}${farbfeld('creme', 'Creme', 'tinte', 'Hell auf Farbe.')}
        ${[['gold', 'Gold'], ['silber', 'Silber'], ['bronze', 'Bronze']].map(([t, n]) => farbfeld(t, n, 'tinte')).join('')}
      </div>
      <h3 class="ds__unter">Farben der Ausgabe <span class="etikett" style="color:var(--schrift-3);margin-left:8px" id="ausgabe-name"></span></h3>
      <div class="blatt"><div class="tafel" style="--spalten:132px 150px 1fr">
        ${AUSGABE.map(([t, n, w]) => `<div class="tafel__zeile"><b>${n}</b><span style="display:flex;align-items:center;gap:9px"><i style="width:26px;height:26px;border-radius:8px;flex:none;background:var(--${t});box-shadow:inset 0 0 0 1.5px var(--linie)"></i><code>--${t}</code></span><span><i data-wert="${t}" style="font-style:normal;font-family:ui-monospace,Menlo,monospace;font-size:12px;margin-right:10px"></i>${w}</span></div>`).join('')}
      </div></div>`)}

    ${teil('03', 'schrift', ['Schrift', 'Gedrucktes und Geschriebenes'], '<b>Archivo</b> ist die Druckschrift. Sie ist variabel in Gewicht und Breite, und die Breite trägt die Bedeutung: weit für Überschriften und Zahlen, eng für Text auf Karten. <b>Shantell Sans</b> ist die Handschrift der Spieler – Namen, Antworten, Notizen.', `
      <div class="blatt"><dl style="margin:0">
        <div class="schriftprobe"><dt><b>Auftritt</b><span>900 · Breite 125 % · eng gesperrt</span></dt><dd class="sp-held">Karten auf den Tisch.</dd></div>
        <div class="schriftprobe"><dt><b>Überschrift</b><span>900 · Breite 112 %</span></dt><dd class="sp-titel">Erst mal reinschauen</dd></div>
        <div class="schriftprobe"><dt><b>Kartentext</b><span>800 · Breite 80 %</span></dt><dd class="sp-karte">Nie wieder Musik hören können</dd></div>
        <div class="schriftprobe"><dt><b>Fließtext</b><span>500 · 16 px · Schrift 2</span></dt><dd class="sp-text">Jeder tippt geheim am eigenen Handy. Aufgedeckt wird gemeinsam – und dann wird diskutiert.</dd></div>
        <div class="schriftprobe"><dt><b>Etikett</b><span><code>.etikett</code> · 800 · Breite 116 % · Versalien</span></dt><dd class="etikett">Spielen · 10 Modi · 231 Karten</dd></div>
        <div class="schriftprobe"><dt><b>Zahl</b><span>900 · Breite 108 % · Tabellenziffern</span></dt><dd class="sp-zahl">14 &nbsp;+3 &nbsp;7 zu 2</dd></div>
        <div class="schriftprobe"><dt><b>Handschrift</b><span><code>.hand</code> · Shantell Sans 600</span></dt><dd class="hand sp-hand">Ich hab mal eine Woche lang so getan, als könnte ich Schach.</dd></div>
      </dl></div>`)}

    ${teil('04', 'form', ['Form und Bewegung', 'Kante, Rundung, Gewicht'], 'Ein Teil liegt auf, wenn es eine Kante hat, und es ist gedrückt, wenn die Kante verschwindet. Vertiefungen im Tisch haben stattdessen einen Schatten oben innen. Für Bewegung gibt es genau drei Kurven.', `
      <div class="ds__raster" style="--min:330px">
        ${probe('Kante', '--kh', `<div class="kanten">
          <div class="kante kante--tief"><i></i>Mulde</div><div class="kante" style="--h:3px"><i></i>3 px · Plättchen</div>
          <div class="kante" style="--h:5px"><i></i>5 px · Knopf</div><div class="kante" style="--h:7.5px"><i></i>7,5 px · Stapel</div></div>`,
          'Schatten-Formel: harte Kante in der abgedunkelten Farbe, darunter ein weicher, nach innen gezogener Schatten.')}
        ${probe('Kurven', '--feder --weich --fall', `<div class="kurven" id="kurven">
          <div class="kurve"><span>Feder<small>ankommen, einrasten</small></span><div class="kurve__bahn" style="--k:var(--feder)"><i class="stein" data-c="zinnober"></i></div></div>
          <div class="kurve"><span>Weich<small>gleiten, drehen</small></span><div class="kurve__bahn" style="--k:var(--weich)"><i class="stein" data-c="kobalt"></i></div></div>
          <div class="kurve"><span>Fall<small>fallen, wegfliegen</small></span><div class="kurve__bahn" style="--k:var(--fall)"><i class="stein" data-c="sonne"></i></div></div>
          <button type="button" class="knopf knopf--klein" id="kurven-los">Abspielen ${Z.weiter}</button></div>`,
          'Dauern: Drücken 0,04–0,14 s · Zustandswechsel 0,3 s · Landen 0,6 s · Karte drehen 0,75 s.')}
      </div>
      <div class="blatt" style="margin-top:28px"><div class="tafel" style="--spalten:150px 1fr">
        <div class="tafel__zeile"><b>Rundungen</b><span>8 px Plättchen · 11–17 px Knöpfe · 13–20 px Flächen aus Karton · 99 px Pillen und Steine · Karten 5,2 % ihrer Breite.</span></div>
        <div class="tafel__zeile"><b>Ankommen</b><span>Ein Element mit <code>data-lande</code> landet, sobald sein Bildschirm <code>.ist-da</code> bekommt; <code>--i</code> staffelt die Reihenfolge.</span></div>
        <div class="tafel__zeile"><b>Weniger Bewegung</b><span>Bei „Bewegung reduzieren“ laufen alle Animationen sofort durch; Dauerschleifen müssen dort eigens abgeschaltet werden.</span></div>
      </div></div>`)}

    ${teil('05', 'zeichen', ['Zeichen', 'Zehn eigene Kartenfarben'], 'Pik und Herz gibt es schon – das hier sind unsere. Jeder Modus hat ein Zeichen, einfarbig, in der Schriftfarbe seines Teils. Jedes gibt es in zwei Schnitten: <b>fein</b> mit Gravur als Normalfall und <b>klein</b> als reine Silhouette für Stellen unter etwa 14&nbsp;px.', `
      <div class="zeichenwand">${D.modi.map((m) => `<div class="zeichen" data-farbe="${m.farbe}"><span class="zeichen__feld">${Z[m.z]}</span>${esc(m.kurz)}<code>Z.${m.z}</code></div>`).join('')}</div>
      <h3 class="ds__unter">Schnitt „klein“</h3>
      <div class="ds__reihe">${D.modi.map((m) => `<div class="zeichen zeichen--klein" data-farbe="${m.farbe}"><span class="zeichen__feld" style="font-size:22px">${Z[m.z]}</span></div>`).join('')}
        <span class="ds__vor" style="margin:0;font-size:13.5px">Einschalten, indem der Ort <code>.z-k</code> zeigt und <code>.z-f</code> versteckt.</span></div>
      <h3 class="ds__unter">Finales</h3>
      <div class="zeichenwand">${[['allin', 'All-In-Wette'], ['leiter', 'Risiko-Leiter'], ['duell', 'Großes Duell']].map(([z, name]) => `<div class="zeichen" data-farbe="finale"><span class="zeichen__feld">${Z[z]}</span>${name}<code>Z.${z}</code></div>`).join('')}</div>
      <div class="ds__reihe">${['allin', 'leiter', 'duell'].map((z) => `<div class="zeichen zeichen--klein" data-farbe="finale"><span class="zeichen__feld" style="font-size:22px">${Z[z]}</span></div>`).join('')}
        <span class="ds__vor" style="margin:0;font-size:13.5px">Die Finales haben keine Druckfarbe: <code>data-farbe="finale"</code> legt sie in die Gegenfarbe, <code>--akzent</code> ist Gold.</span></div>
      <h3 class="ds__unter">Bedienzeichen</h3>
      <div class="zeichenwand zeichenwand--eng">${BEDIEN.map((n) => `<div class="zeichen zeichen--bedien"><span class="zeichen__feld">${Z[n]}</span>${n}</div>`).join('')}</div>`)}

    ${teil('06', 'teile', ['Teile', 'Was auf dem Tisch liegt'], 'Jedes Teil mit seinen Klassen. Drück ruhig – Zustände und Töne sind echt. Weitere, größere Teile (Anleitung, Sitze, Auswertung) stehen in <code>teile.css</code> und sind im Mockup zu sehen.', `
      <div class="ds__raster" style="--min:300px">
        ${probe('Knopf', '.knopf .knopf--haupt .knopf--tinte .knopf--gruen', `<button type="button" class="knopf knopf--haupt">Lobby erstellen</button><button type="button" class="knopf knopf--tinte">Beitreten</button><button type="button" class="knopf">Neu mischen</button><button type="button" class="knopf knopf--gruen">Bereit</button>`,
          'Stanzteil mit Kante. Zinnober nur einmal pro Bildschirm.')}
        ${probe('Knopf-Größen und Zustände', '.knopf--gross .knopf--klein .knopf--leise .knopf--rund [disabled]', `<button type="button" class="knopf knopf--haupt knopf--gross">Los</button><button type="button" class="knopf knopf--klein">Klein</button><button type="button" class="knopf knopf--klein knopf--leise">Leise</button><button type="button" class="knopf knopf--rund" aria-label="Info">${Z.info}</button><button type="button" class="knopf" disabled>Gesperrt</button>`,
          '„Leise“ hat keine Kante: für Nebenwege wie „Zurück“.')}
        ${probe('Auswahl', '.wahl [aria-pressed]', `<div class="ds__reihe" data-gruppe><button type="button" class="wahl" aria-pressed="true">Alle</button><button type="button" class="wahl" aria-pressed="false">Locker</button><button type="button" class="wahl" aria-pressed="false">Absurd</button><button type="button" class="wahl" aria-pressed="false">Dilemma</button></div>`,
          'Filter und Segmente. Gewählt ist, was in der Gegenfarbe liegt.')}
        ${probe('Code-Feld', '.beitritt .plaettchen .ist-voll .ist-dran', `<form class="beitritt" id="beitritt" autocomplete="off"><div class="beitritt__feld">${[0, 1, 2, 3, 4, 5].map((i) => `<span class="plaettchen${i ? '' : ' ist-dran'}" style="--i:${i}"></span>`).join('')}<input type="text" maxlength="6" aria-label="Lobby-Code eingeben" spellcheck="false" autocapitalize="characters"></div><button type="submit" class="knopf knopf--tinte">Beitreten</button></form>`,
          'Tipp etwas ein. Leer lockt eine Welle, die Schreibmarke zeigt die nächste Stelle, jedes Zeichen klingt.')}
        ${probe('Code zum Vorzeigen', '.code .plaettchen', `<div class="code" aria-label="Lobby-Code K7QP3M">${[...'K7QP3M'].map((c) => `<span class="plaettchen">${c}</span>`).join('')}</div>`)}
        ${probe('Spielsteine', '.stein [data-c] --g', `${SPIELER.map((s) => T.stein(s)).join('')}<i class="stein stein--leer"><span>+</span></i>`,
          'Jeder Spieler ist ein Chip: Farbe, Initiale, eigenes Randmuster. Größe über <code>--g</code>.')}
        ${probe('Punkte und Gründe', '.chip .chip--minus .chip--gross .pille', `<span class="chip">+3</span><span class="chip chip--minus">−1</span><span class="chip chip--gross">+5</span><span class="pille pille--erkannt">Erkannt <b>+2</b></span><span class="pille pille--getaeuscht">Getäuscht <b>+1</b></span>`)}
        ${probe('Reiter', '.reiter .reiter__tab [aria-current]', `<nav class="reiter" aria-label="Beispiel"><button type="button" class="reiter__tab">Heute</button><button type="button" class="reiter__tab" aria-current="page">Spielen</button><span class="reiter__tab ist-bald">Sammlung<small>bald</small></span></nav>`,
          'Trennkarten, die oben aus der Schachtel ragen. Sitzen am oberen Rand.')}
        ${probe('Stapel', '.stapel [aria-pressed] .ist-raus', `${stapel(eo, 'an')}${stapel(modus('bida'))}${stapel(modus('skalen_ranking'), 'raus')}`,
          'Ein Modus als Packen Karten: gewählt, normal, abgewählt.')}
        ${probe('Rundenleiste', '.rundenleiste .rundenleiste__k', `<div class="rundenleiste"><div class="rundenleiste__karten">
            <span class="rundenleiste__k war" data-farbe="zinnober">${Z.eo}</span><span class="rundenleiste__k war" data-farbe="rosa">${Z.bida}</span><span class="rundenleiste__k jetzt" data-farbe="himmel">${Z.doppel}</span>
            <span class="rundenleiste__k kommt"></span><span class="rundenleiste__k kommt"></span><span class="rundenleiste__k finale">${Z.pokal}</span></div>
            <div class="rundenleiste__text"><strong>Runde 3 von 5</strong><span class="etikett">Der Doppelgänger</span></div></div>`,
          'Gespielte Modi offen, kommende verdeckt.')}
        ${probe('Punktestand', '.wertung .rang__zeile .krone', `<aside class="wertung"><div class="wertung__kopf"><h2>Punktestand</h2><span class="etikett">Runde 3</span></div>
            <ol class="rang">${rang(SPIELER[1], 1, 7, 87.5)}${rang(SPIELER[0], 2, 5, 62.5)}${rang(SPIELER[2], 3, 2, 25)}</ol></aside>`,
          'Rangliste und Zählleiste in einem. Namen in Handschrift.')}
        ${probe('Dein Zug', '.tableau [data-wahl] .zahl', `<div class="tableau" data-wahl="a"><span class="tableau__fahne etikett">Dein Zug</span><h3>Wie viele wählen auch <b>A</b>?</h3>
            <div class="zahlen" data-gruppe>${[1, 2, 3, 4, 5, 6].map((n) => `<button type="button" class="zahl" aria-pressed="${n === 4}">${n}</button>`).join('')}</div>
            <div class="tableau__los"><button type="button" class="knopf knopf--tinte">Einloggen</button><small>−1 bei Timeout</small></div></div>`,
          'Nimmt die Farbe der eigenen Wahl an.')}
        ${probe('Zettel und Stempel', '.zettel .zettel__text .stempel', `<div class="zettel" style="--dreh:-1.2deg;padding-top:54px"><span class="stempel" style="--sf:#0e8b59">ECHT</span><p class="zettel__text" style="font-size:23px">Ich hab mal eine Woche so getan, als könnte ich <mark>Schach</mark>.</p>
            <div class="zettel__fuss">${T.stein(SPIELER[1])}<span>Jonas</span><span class="chip">+2</span></div></div>`,
          'Was Spieler schreiben, steht auf Zetteln – in ihrer Schrift.')}
        ${probe('Uhr und Hinweis', '.uhr .eilt .hinweis', `<div class="probe__rahmen" style="width:150px;height:70px"><div class="uhr" style="right:auto;left:0;top:4px"><span>30</span><small>SEK</small></div><div class="uhr eilt" style="right:0;top:4px"><span>4</span><small>SEK</small></div></div>
            <button type="button" class="knopf knopf--klein" id="hinweis-los">Hinweis zeigen</button>`,
          'Die Uhr sitzt an der Kartenecke und schlägt, wenn es eilt.')}
      </div>`)}

    ${teil('07', 'karten', ['Karten', 'Zehn Farben, ein Blatt'], 'Die Karte ist das Hauptteil: Hochformat 5:7, Eckindex mit Nummer und Zeichen, Vorderseite nur Inhalt. Alle Maße hängen an der Kartenbreite – die Karte skaliert als Ganzes, von der Hand bis zur Bühne. Gebaut wird sie mit <code>IMPULS_TEILE.karte(modus, karte)</code>. Tipp eine an, um sie umzudrehen.', `
      <div class="kartenwand">${D.modi.map((m) => T.karte(m, m.karten[0], { name: 'Jonas' })).join('')}${T.verdeckt()}</div>
      <div class="ds__raster" style="--min:300px">
        ${probe('Karte mit Lasche', '.kartenplatz .lasche', `<div class="kartenplatz" style="margin-bottom:54px">${T.karte(dg, dg.karten[1] || dg.karten[0], { name: 'Mara' })}${T.lasche('Wer am überzeugendsten lügt, darf die nächste Karte aussuchen.')}</div>`,
          'Der Diskussions-Twist steckt unter der Karte und wird herausgezogen.', 'probe--lasche')}
      </div>`)}

    ${teil('08', 'klang', ['Ton', 'Acht Klänge, alle vor Ort gebaut'], 'Es gibt keine Sounddateien. Jeder Klang ist wie ein echtes Spielteil aufgebaut: ein Anschlag und ein paar feste Eigenschwingungen, die verschieden schnell ausklingen. Jeder Klick ist ein paar Prozent anders gestimmt. Welcher Klang zu einem Teil gehört, entscheidet seine Klasse; mit <code>data-ton="stein"</code> legt ein Teil ihn selbst fest.', `
      <div class="blatt"><div class="tafel" style="--spalten:150px 1.2fr 1fr">
        ${TOENE.map(([art, name, was, wo]) => `<div class="tafel__zeile"><span><button type="button" class="knopf knopf--klein" data-ton="${art}">${Z.ton} ${name}</button></span><span>${was}</span><span style="display:flex;flex-wrap:wrap;gap:5px">${wo.startsWith('.') ? code(wo.replace(/, /g, ' ')) : wo}</span></div>`).join('')}
      </div></div>`)}

    ${teil('09', 'einbau', ['Einbau', 'Drei Dateien und zwei Schriften'], 'Der Ordner <code>design/system/</code> enthält alles, was eine Seite braucht. Er wird aus <code>design/quelle/</code> gebaut – dort wird geändert, nicht im Ordner selbst.', `
      <div class="blatt"><div class="tafel" style="--spalten:150px 1fr">
        <div class="tafel__zeile"><b>impuls.css</b><span>Farben, Schriften, Tisch, alle Teile. Entspricht <code>fundament.css</code> und <code>teile.css</code>.</span></div>
        <div class="tafel__zeile"><b>impuls.js</b><span>Zeichen (<code>IMPULS_ZEICHEN</code>), Bausteine für Karten und Steine (<code>IMPULS_TEILE</code>), Papier, Ton und Klick-Rückmeldung (<code>IMPULS_TON</code>).</span></div>
        <div class="tafel__zeile"><b>schrift/</b><span>Archivo und Shantell Sans als variable Schriften.</span></div>
        <div class="tafel__zeile"><b>Ausgabe</b><span><code>data-ausgabe="tag"</code> oder <code>"nacht"</code> am <code>&lt;html&gt;</code>-Element.</span></div>
        <div class="tafel__zeile"><b>Tisch</b><span>Als erstes Element im <code>&lt;body&gt;</code> ein leeres <code>&lt;div class="tisch"&gt;</code> für den Lichtschein. Das Papier kommt von selbst.</span></div>
      </div>
<pre>&lt;html lang="de" data-ausgabe="tag"&gt;
  &lt;link rel="stylesheet" href="system/impuls.css"&gt;
  &lt;body&gt;
    &lt;div class="tisch" aria-hidden="true"&gt;&lt;/div&gt;
    &lt;button class="knopf knopf--haupt"&gt;Lobby erstellen&lt;/button&gt;
    &lt;script src="system/impuls.js"&gt;&lt;/script&gt;
  &lt;/body&gt;
&lt;/html&gt;</pre></div>`)}
  `;

  /* ---------- Leben ---------- */
  // Farbwerte aus dem laufenden CSS lesen – so stimmt die Seite immer mit dem System überein.
  const maleWerte = () => {
    const cs = getComputedStyle(wurzel);
    $$('[data-wert]').forEach((el) => { el.textContent = cs.getPropertyValue(`--${el.dataset.wert}`).trim(); });
    $('#ausgabe-name').textContent = wurzel.dataset.ausgabe === 'tag' ? 'Tag-Ausgabe' : 'Nacht-Ausgabe';
    $('#ausgabe-text').textContent = wurzel.dataset.ausgabe === 'tag' ? 'Tag' : 'Nacht';
  };

  $('#marke').innerHTML = T.markeInnen();
  $('#muenze').innerHTML = Z.sonne + Z.mond;
  $('#ton').innerHTML = Z.ton + Z.stumm;
  const maleTon = () => { $('#ton').setAttribute('aria-pressed', String(ton.an)); };
  $('#ton').addEventListener('click', () => { ton.schalte(); maleTon(); ton.spiele('schalter'); });
  maleTon();
  maleWerte();

  let hinweisT;
  document.addEventListener('click', (ev) => {
    const t = ev.target;
    if (t.closest('#ausgabe')) {
      wurzel.dataset.ausgabe = wurzel.dataset.ausgabe === 'tag' ? 'nacht' : 'tag';
      try { localStorage.setItem('impuls-mockup-ausgabe', wurzel.dataset.ausgabe); } catch (e) { /* egal */ }
      const k = $('#ausgabe'); k.classList.remove('dreht'); void k.offsetWidth; k.classList.add('dreht');
      maleWerte();
      return;
    }
    if (t.closest('#marke')) { const m = $('#marke'); m.classList.remove('puls'); void m.offsetWidth; m.classList.add('puls'); return; }
    const gruppe = t.closest('[data-gruppe]');
    const wahl = t.closest('.wahl, .zahl');
    if (gruppe && wahl) { $$('.wahl, .zahl', gruppe).forEach((b) => b.setAttribute('aria-pressed', b === wahl)); return; }
    const st = t.closest('.stapel');
    if (st && !st.classList.contains('ist-raus')) { st.setAttribute('aria-pressed', st.getAttribute('aria-pressed') !== 'true'); return; }
    const l = t.closest('.lasche');
    if (l) {
      const offen = l.getAttribute('aria-expanded') !== 'true';
      l.setAttribute('aria-expanded', offen);
      l.closest('.kartenplatz').style.marginBottom = offen ? `${l.offsetHeight - 16}px` : '54px';
      return;
    }
    const k = t.closest('.karte');
    if (k) { k.classList.toggle('ist-verdeckt'); return; }
    if (t.closest('#kurven-los')) { $('#kurven').classList.toggle('laeuft'); return; }
    if (t.closest('#hinweis-los')) {
      $$('.hinweis').forEach((h) => h.remove());
      const h = document.createElement('div');
      h.className = 'hinweis'; h.textContent = 'Ein Lobby-Code hat sechs Zeichen.'; document.body.append(h);
      clearTimeout(hinweisT); hinweisT = setTimeout(() => h.remove(), 2600);
      return;
    }
  });

  // Das Code-Feld: dieselbe kleine Logik wie in der App.
  document.addEventListener('input', (ev) => {
    const feld = ev.target.closest('.beitritt__feld input');
    if (!feld) return;
    feld.value = feld.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
    const vorher = Number(feld.dataset.laenge || 0);
    const jetzt = feld.value.length;
    if (jetzt > vorher) ton.spiele('taste', 1 + (jetzt - 1) * 0.06);
    else if (jetzt < vorher) ton.spiele('taste', 0.78);
    feld.dataset.laenge = jetzt;
    $$('.plaettchen', feld.parentNode).forEach((p, i) => {
      const c = feld.value[i] || '';
      if (p.textContent !== c) { p.textContent = c; p.classList.toggle('ist-voll', !!c); }
      p.classList.toggle('ist-dran', i === jetzt);
    });
  });
  document.addEventListener('submit', (ev) => { ev.preventDefault(); });
})();
