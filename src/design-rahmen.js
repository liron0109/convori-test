/**
 * Rahmen des Designsystems im Kopf der App: Zeichen für Einstellungen und Schloss,
 * Ton-Schalter, drehende Münze beim Tag/Nacht-Wechsel, Puls der Wortmarke.
 *
 * Greift nicht in den Ablauf von app.js ein: Das Theme schaltet weiter app.js
 * (#theme-toggle), data-ausgabe leitet das Inline-Skript im <head> daraus ab.
 * Läuft nach design/system/impuls.js (IMPULS_ZEICHEN, IMPULS_TON).
 */
(function () {
  'use strict';

  const Z = window.IMPULS_ZEICHEN;
  const ton = window.IMPULS_TON;
  if (!Z) return;

  const wurzel = document.documentElement;
  const ruhig = () =>
    wurzel.getAttribute('data-animations') === 'off' ||
    Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  // Einstellungen: das Rad. Schloss für die Navigationssperre.
  const einstellungen = document.getElementById('settings-toggle');
  if (einstellungen) einstellungen.innerHTML = Z.rad;
  document.querySelectorAll('.reiter__schloss').forEach((el) => {
    el.innerHTML = `${Z.schloss}<span>Gesperrt, solange die Runde läuft</span>`;
  });

  // Ton an/aus – der Zustand wird in IMPULS_TON gemerkt (localStorage „impuls-ton“).
  const tonKnopf = document.getElementById('ton-toggle');
  if (tonKnopf && ton) {
    tonKnopf.innerHTML = Z.ton + Z.stumm;
    const maleTon = () => {
      tonKnopf.setAttribute('aria-pressed', String(ton.an));
      tonKnopf.title = ton.an ? 'Ton aus' : 'Ton an';
    };
    tonKnopf.addEventListener('click', () => {
      ton.schalte();
      maleTon();
      if (
        window.KonversationApp &&
        window.KonversationApp.AmbientAudio &&
        typeof window.KonversationApp.AmbientAudio.setMasterMuted === 'function'
      ) {
        window.KonversationApp.AmbientAudio.setMasterMuted(!ton.an);
      }
      ton.spiele('schalter');
    });
    maleTon();
  }

  // Spielkopf: „Zurück zur Lobby“ bzw. „Verlassen“ im Kopf löst die Aktion in der Lobby-Shell aus.
  const zurueck = document.getElementById('kopf-zurueck');
  if (zurueck) {
    zurueck.addEventListener('click', () => {
      const aktion = zurueck.getAttribute('data-kopf-aktion');
      const ziel =
        aktion && document.querySelector(`.lobby-game-topbar-right [data-lobby-action="${aktion}"]`);
      if (ziel) ziel.click();
    });
  }

  // Tag/Nacht: Die Münze dreht sich einmal um (das Umschalten selbst macht app.js).
  const muenze = document.getElementById('theme-toggle');
  if (muenze) {
    muenze.addEventListener('click', () => {
      if (ruhig()) return;
      muenze.classList.remove('dreht');
      void muenze.offsetWidth;
      muenze.classList.add('dreht');
      clearTimeout(muenze._dreht);
      muenze._dreht = setTimeout(() => muenze.classList.remove('dreht'), 700);
    });
  }

  // Tag/Nacht-Wechsel: Die neue Ausgabe öffnet sich als Kreis von der Münze (bzw. vom
  // gedrückten Knopf) aus – wie im Mockup. app.js ruft das in applyTheme auf; ohne
  // View Transitions oder bei „Animationen aus“ wird einfach umgeschaltet.
  window.IMPULS_WECHSLE_AUSGABE = function (umschalten, herkunft) {
    const tu = () => {
      umschalten();
      // data-ausgabe sofort nachziehen, damit der neue Zustand im Übergang schon stimmt.
      wurzel.setAttribute('data-ausgabe', wurzel.getAttribute('data-theme') === 'dark' ? 'nacht' : 'tag');
    };
    if (!document.startViewTransition || ruhig()) {
      tu();
      return;
    }
    const quelle =
      (herkunft && herkunft.isConnected && herkunft) || document.getElementById('theme-toggle');
    const r = quelle ? quelle.getBoundingClientRect() : null;
    const x = r ? r.left + r.width / 2 : innerWidth / 2;
    const y = r ? r.top + r.height / 2 : 0;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    try {
      document
        .startViewTransition(tu)
        .ready.then(() => {
          wurzel.animate(
            { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
            {
              duration: 700,
              easing: 'cubic-bezier(.3,.8,.2,1)',
              pseudoElement: '::view-transition-new(root)',
            }
          );
        })
        .catch(() => {});
    } catch (e) {
      tu();
    }
  };

  // Wortmarke: Der i-Punkt fällt, der Stoß läuft durch die Buchstaben.
  const marke = document.querySelector('.app-header .marke');
  if (marke) {
    const pulsiere = () => {
      if (ruhig()) return;
      marke.classList.remove('puls');
      void marke.offsetWidth;
      marke.classList.add('puls');
      clearTimeout(marke._puls);
      marke._puls = setTimeout(() => marke.classList.remove('puls'), 1800);
    };
    marke.addEventListener('pointerenter', () => {
      if (!marke.classList.contains('puls')) pulsiere();
    });
    marke.addEventListener('click', pulsiere);
    setTimeout(pulsiere, 500);
    setInterval(() => {
      if (!document.hidden) pulsiere();
    }, 15000);
  }
})();
