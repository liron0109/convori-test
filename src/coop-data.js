/**
 * Daten, Konfigurationen, Presets und kuratierte Karten-Decks für den
 * 2. Grundmodus „Coop-Modus (Duo / 2er-Teams)“.
 *
 * Enthält die 4 abgestimmten Duo-Spiele:
 * 1. Täterprofil (duo_wer_eher – strikt moralfrei, 2 Optionen, Farbblöcke)
 * 2. Personalakte (duo_partner_quiz – Rollenwechsel mit neuer Frage, Host/Gruppen-Check)
 * 3. Zufallstreffer (duo_gedankenlesen – 3-Stufen-Annäherung +3/+2/+1, Anti-Cheese-Filter)
 * 4. Zuständigkeit (duo_arbeitsteilung – komplementäre Rollenwahl)
 */
(function (root) {
  'use strict';

  const App = (root.KonversationApp = root.KonversationApp || {});

  /* ===== 2er-Team-Definitionen (Tokens in css/tokens.css) ===== */

  const DUO_TEAM_DEFINITIONS = [
    { id: 'duo_1', name: 'Duo Koralle', shortName: 'Duo 1', badge: '1', color: 'coral' },
    { id: 'duo_2', name: 'Duo Kobalt', shortName: 'Duo 2', badge: '2', color: 'indigo' },
    { id: 'duo_3', name: 'Duo Smaragd', shortName: 'Duo 3', badge: '3', color: 'emerald' },
    { id: 'duo_4', name: 'Duo Bernstein', shortName: 'Duo 4', badge: '4', color: 'amber' },
    { id: 'duo_5', name: 'Duo Violett', shortName: 'Duo 5', badge: '5', color: 'violet' },
    { id: 'duo_6', name: 'Duo Petrol', shortName: 'Duo 6', badge: '6', color: 'petrol' },
  ];

  /* ===== Die 4 Duo-Modi ===== */

  const COOP_MODES = [
    {
      id: 'duo_wer_eher',
      label: 'Täterprofil',
      shortLabel: 'Täterprofil',
      subtitle: 'Alltags-Macken & Stärken · +2 bei Match',
      mechanicHint:
        'Beide tippen geheim auf eine Person aus eurem Duo – nur 2 klare Optionen, keine Grauzonen. Stimmt ihr überein, gibt es +2 Team-Punkte.',
      accentKey: 'coral',
      pointsLabel: '+2 bei Match',
    },
    {
      id: 'duo_partner_quiz',
      label: 'Personalakte',
      shortLabel: 'Personalakte',
      subtitle: 'Antworten & Erraten · +2 bei Treffer',
      mechanicHint:
        'Einer gibt die echte Antwort, der Partner rät gleichzeitig. Beim Rollenwechsel kommt immer eine neue Frage – bei knappen Antworten zählt Host-Klick oder Gruppen-Vote.',
      accentKey: 'indigo',
      pointsLabel: '+2 bei Treffer',
    },
    {
      id: 'duo_gedankenlesen',
      label: 'Zufallstreffer',
      shortLabel: 'Zufallstreffer',
      subtitle: '3-Stufen-Annäherung · +3 / +2 / +1',
      mechanicHint:
        'Ein Startbegriff, bis zu 3 Stufen: Trefft geheim denselben Begriff (+3). Bei Abweichung liefern eure bisherigen Wörter den Kontext für Stufe 2 (+2) und Stufe 3 (+1).',
      accentKey: 'violet',
      pointsLabel: '+3 / +2 / +1',
    },
    {
      id: 'duo_arbeitsteilung',
      label: 'Zuständigkeit',
      shortLabel: 'Zuständigkeit',
      subtitle: 'Komplementäre Rollen · +2 bei Ergänzung',
      mechanicHint:
        'Ein Szenario, zwei Rollen – beide wählen geheim ihren eigenen Job. Punkte (+2) gibt es nur, wenn ihr euch ergänzt und nichts doppelt belegt!',
      accentKey: 'emerald',
      pointsLabel: '+2 bei Ergänzung',
    },
  ];

  const COOP_PRESETS = [
    {
      id: 'quick',
      label: 'Schnell',
      description: 'Alle 4 Modi · kompakt für zwischendurch',
      blockCount: 4,
      subRoundsPerMode: 2,
      roundTimerSeconds: 35,
    },
    {
      id: 'relaxed',
      label: 'Entspannt',
      description: '6 Blöcke · genug Zeit zum Austauschen',
      blockCount: 6,
      subRoundsPerMode: 2,
      roundTimerSeconds: 45,
    },
    {
      id: 'extended',
      label: 'Langer Abend',
      description: '8 Blöcke · voller Duo-Abend',
      blockCount: 8,
      subRoundsPerMode: 2,
      roundTimerSeconds: 60,
    },
    {
      id: 'custom',
      label: 'Benutzerdefiniert',
      description: 'Modi, Blöcke & Timer frei wählen',
    },
  ];

  const COOP_CONFIG = {
    minTimerSeconds: 10,
    maxTimerSeconds: 180,
    defaultTimerSeconds: 45,
    earlyResolveHoldMs: 2000,
    gedankenlesenMaxStages: 3,
    gedankenlesenPointsByStage: { 1: 3, 2: 2, 3: 1 },
    werEherMatchPoints: 2,
    partnerQuizMatchPoints: 2,
    arbeitsteilungMatchPoints: 2,
    groupVoteSeconds: 20,
  };

  /* =========================================================================
   * DECK 1: WER VON UNS BEIDEN? (strikt moralfrei – kein Overlap mit BIDA!)
   * Kategorien: Alltags-Macken · Skills & Survival · Absurde Situationen · Stärken & Dynamik
   * ========================================================================= */

  const WER_EHER_CARDS = [
    {
      id: 'dwe_01',
      category: 'Absurde Situationen',
      text: 'Wer von uns beiden würde eher im Restaurant nichts sagen, wenn das falsche Gericht gebracht wird, und es einfach trotzdem essen?',
    },
    {
      id: 'dwe_02',
      category: 'Skills & Survival',
      text: 'Wer von uns beiden würde eher eine Woche komplett ohne Handy aushalten?',
    },
    {
      id: 'dwe_03',
      category: 'Alltags-Macken',
      text: 'Wer von uns beiden braucht länger, um sich im Restaurant für ein Gericht zu entscheiden?',
    },
    {
      id: 'dwe_04',
      category: 'Alltags-Macken',
      text: 'Wer von uns beiden verliert oder verlegt öfter Schlüssel, Handy oder Portemonnaie?',
    },
    {
      id: 'dwe_05',
      category: 'Alltags-Macken',
      text: 'Wer von uns beiden stellt morgens mehr Wecker, bevor wirklich aufgestanden wird?',
    },
    {
      id: 'dwe_06',
      category: 'Alltags-Macken',
      text: 'Wer von uns beiden googelt schneller irgendwelche Symptome, wenn mal etwas zwickt?',
    },
    {
      id: 'dwe_07',
      category: 'Alltags-Macken',
      text: 'Wer von uns beiden hat gerade mehr offene Browser-Tabs auf?',
    },
    {
      id: 'dwe_08',
      category: 'Alltags-Macken',
      text: 'Wer von uns beiden schläft bei einem Filmabend eher ein?',
    },
    {
      id: 'dwe_09',
      category: 'Alltags-Macken',
      text: 'Wer von uns beiden weicht am ehesten vom Einkaufszettel ab?',
    },
    {
      id: 'dwe_10',
      category: 'Skills & Survival',
      text: 'Wer von uns beiden findet sich ohne Handy schneller in einer fremden Stadt zurecht?',
    },
    {
      id: 'dwe_11',
      category: 'Skills & Survival',
      text: 'Wer von uns beiden kocht aus einem fast leeren Kühlschrank das bessere Essen?',
    },
    {
      id: 'dwe_12',
      category: 'Skills & Survival',
      text: 'Wer von uns beiden baut ein kompliziertes Möbelstück schneller zusammen?',
    },
    {
      id: 'dwe_13',
      category: 'Absurde Situationen',
      text: 'Wer von uns beiden steigt eher aus Versehen in den falschen Zug?',
    },
    {
      id: 'dwe_14',
      category: 'Absurde Situationen',
      text: 'Wer von uns beiden winkt eher begeistert einer fremden Person zurück, die eigentlich jemand ganz anderen gemeint hat?',
    },
    {
      id: 'dwe_15',
      category: 'Stärken & Dynamik',
      text: 'Wer von uns beiden behält in einer chaotischen Situation länger die Ruhe?',
    },
    {
      id: 'dwe_16',
      category: 'Stärken & Dynamik',
      text: 'Wer von uns beiden lässt sich leichter zu einer spontanen Schnapsidee überreden?',
    },
    {
      id: 'dwe_17',
      category: 'Alltags-Macken',
      text: 'Wer von uns beiden vergisst eher, auf eine Nachricht zu antworten?',
    },
    {
      id: 'dwe_18',
      category: 'Skills & Survival',
      text: 'Wer von uns beiden packt einen Koffer effizienter?',
    },
    {
      id: 'dwe_19',
      category: 'Skills & Survival',
      text: 'Wer von uns beiden kriegt beim Packen mehr Gepäck in einen zu kleinen Kofferraum?',
    },
    {
      id: 'dwe_20',
      category: 'Skills & Survival',
      text: 'Wer von uns beiden handelt auf einem Flohmarkt den besseren Preis raus?',
    },
    {
      id: 'dwe_21',
      category: 'Skills & Survival',
      text: 'Wer von uns beiden erkennt einen Song schneller?',
    },
    {
      id: 'dwe_22',
      category: 'Absurde Situationen',
      text: 'Wer von uns beiden drückt eher eine Tür auf, auf der groß „Ziehen“ steht?',
    },
    {
      id: 'dwe_23',
      category: 'Absurde Situationen',
      text: 'Wer von uns beiden sagt im Restaurant eher „Danke, gleichfalls!“, wenn „Guten Appetit“ gewünscht wird?',
    },
    {
      id: 'dwe_24',
      category: 'Absurde Situationen',
      text: 'Wer von uns beiden würde bei einer Quizshow eher an der ersten leichten Frage scheitern?',
    },
    {
      id: 'dwe_25',
      category: 'Absurde Situationen',
      text: 'Wer von uns beiden läuft bei einer Führung eher aus Versehen der falschen Reisegruppe hinterher?',
    },
    {
      id: 'dwe_26',
      category: 'Stärken & Dynamik',
      text: 'Wer von uns beiden merkt sich Namen und Gesichter besser?',
    },
    {
      id: 'dwe_27',
      category: 'Stärken & Dynamik',
      text: 'Wer von uns beiden plant einen gemeinsamen Urlaub gründlicher durch?',
    },
    {
      id: 'dwe_28',
      category: 'Stärken & Dynamik',
      text: 'Wer von uns beiden kommt mit fremden Menschen auf einer Party schneller ins Gespräch?',
    },
    {
      id: 'dwe_29',
      category: 'Stärken & Dynamik',
      text: 'Wer von uns beiden bleibt bei einem Spieleabend länger locker, wenn es nicht läuft?',
    },
    {
      id: 'dwe_30',
      category: 'Stärken & Dynamik',
      text: 'Wer von uns beiden kann besser eine Überraschung für sich behalten?',
    },
  ];

  /* =========================================================================
   * DECK 2: WIE GUT KENNST DU DEINEN PARTNER? ({name} = Fokus-Person)
   * ========================================================================= */

  const PARTNER_QUIZ_CARDS = [
    {
      id: 'dpq_01',
      category: 'Alltag & Gewohnheiten',
      prompt: 'Wie trinkt {name} Kaffee oder Tee am liebsten?',
      placeholder: 'z. B. schwarz, Hafermilch, gar nicht …',
    },
    {
      id: 'dpq_02',
      category: 'Vorlieben & Geschmack',
      prompt: 'Welcher Musik-Künstler oder welche Band lief bei {name} im letzten Jahr am meisten?',
      placeholder: 'Name eingeben …',
    },
    {
      id: 'dpq_03',
      category: 'Alltag & Gewohnheiten',
      prompt: 'Wie spät geht {name} an einem normalen Wochenende ungefähr schlafen?',
      placeholder: 'z. B. 0 Uhr, 1:30 Uhr …',
    },
    {
      id: 'dpq_04',
      category: 'Vergangenheit & Stories',
      prompt: 'Was war der beste Urlaub, den {name} bisher gemacht hat?',
      placeholder: 'Ort oder Land eingeben …',
    },
    {
      id: 'dpq_05',
      category: 'Charakter & Reaktionen',
      prompt: 'Was macht {name} als Erstes, um nach einem stressigen Tag runterzukommen?',
      placeholder: 'z. B. Musik, Sport, Zocken …',
    },
    {
      id: 'dpq_06',
      category: 'Vorlieben & Geschmack',
      prompt: 'Welchen Snack darf man bei {name} niemals offen liegen lassen?',
      placeholder: 'z. B. Chips, Gummibärchen …',
    },
    {
      id: 'dpq_07',
      category: 'Vergangenheit & Stories',
      prompt: 'Was war das erste Konzert, Festival oder große Live-Event, auf dem {name} je war?',
      placeholder: 'Event oder Artist eingeben …',
    },
    {
      id: 'dpq_08',
      category: 'Lustig & Persönlich',
      prompt: 'Welchen Spitznamen hatte {name} als Kind (oder hat ihn heute noch)?',
      placeholder: 'Spitzname eingeben …',
    },
    {
      id: 'dpq_09',
      category: 'Vorlieben & Geschmack',
      prompt: 'Welches Fast-Food geht bei {name} wirklich immer?',
      placeholder: 'z. B. Döner, Pizza, Burger …',
    },
    {
      id: 'dpq_10',
      category: 'Lustig & Persönlich',
      prompt: 'Bei welchem Film muss {name} heimlich fast weinen?',
      placeholder: 'Filmtitel eingeben …',
    },
    {
      id: 'dpq_11',
      category: 'Lustig & Persönlich',
      prompt: 'Wovor hat {name} ein bisschen Angst, obwohl es eigentlich harmlos ist?',
      placeholder: 'z. B. Spinnen, Höhe, Tauben …',
    },
    {
      id: 'dpq_12',
      category: 'Lustig & Persönlich',
      prompt: 'Wovor hat {name} sofort Ekel, obwohl es eigentlich harmlos ist?',
      placeholder: 'Kurz eingeben …',
    },
    {
      id: 'dpq_13',
      category: 'Vergangenheit & Stories',
      prompt: 'Was war das allererste eigene Handy von {name}?',
      placeholder: 'z. B. Nokia, iPhone 5 …',
    },
    {
      id: 'dpq_14',
      category: 'Vergangenheit & Stories',
      prompt: 'Was war die allererste eigene Spielkonsole von {name}?',
      placeholder: 'z. B. Game Boy, Nintendo DS, PS2 …',
    },
    {
      id: 'dpq_15',
      category: 'Lustig & Persönlich',
      prompt: 'Welchen eigentlich unnötigen Gegenstand hebt {name} schon seit Jahren auf?',
      placeholder: 'Gegenstand eingeben …',
    },
    {
      id: 'dpq_16',
      category: 'Vorlieben & Geschmack',
      prompt: 'Was ist das Lieblingsfrühstück von {name} an einem freien Wochenende?',
      placeholder: 'z. B. Pancakes, Rührei, Brötchen …',
    },
    {
      id: 'dpq_17',
      category: 'Lustig & Persönlich',
      prompt: 'Welche berühmte Person war der erste heimliche Promi-Crush von {name}?',
      placeholder: 'Name eingeben …',
    },
    {
      id: 'dpq_18',
      category: 'Lustig & Persönlich',
      prompt: 'Welches Wort oder welchen Ausdruck benutzt {name} im Alltag auffällig oft?',
      placeholder: 'Wort oder Ausdruck eingeben …',
    },
    {
      id: 'dpq_19',
      category: 'Vorlieben & Geschmack',
      prompt: 'Welches Lied kann {name} von Anfang bis Ende komplett auswendig mitsingen?',
      placeholder: 'Songtitel eingeben …',
    },
    {
      id: 'dpq_20',
      category: 'Vergangenheit & Stories',
      prompt: 'Welches Buch oder welcher Comic hat {name} früher am meisten begeistert?',
      placeholder: 'Titel eingeben …',
    },
    {
      id: 'dpq_21',
      category: 'Vergangenheit & Stories',
      prompt: 'Wofür hat {name} als Kind sein ganzes Taschengeld ausgegeben?',
      placeholder: 'z. B. Pokémon-Karten, Süßigkeiten …',
    },
    {
      id: 'dpq_22',
      category: 'Vergangenheit & Stories',
      prompt: 'Welches Geschenk, das {name} jemals bekommen hat, war das bisher beste?',
      placeholder: 'Geschenk eingeben …',
    },
    {
      id: 'dpq_23',
      category: 'Vorlieben & Geschmack',
      prompt: 'Welcher Geruch macht {name} sofort gute Laune?',
      placeholder: 'z. B. Kaffee, Regen, frisch gemähtes Gras …',
    },
    {
      id: 'dpq_24',
      category: 'Lustig & Persönlich',
      prompt: 'Welche Figur aus einem Film oder einer Serie war als Kind das große Vorbild von {name}?',
      placeholder: 'Figur eingeben …',
    },
    {
      id: 'dpq_25',
      category: 'Vergangenheit & Stories',
      prompt: 'Welchen Sport oder welches Hobby hat {name} früher mal ausprobiert und schnell wieder aufgegeben?',
      placeholder: 'z. B. Klavier, Judo, Tennis …',
    },
    {
      id: 'dpq_26',
      category: 'Vorlieben & Geschmack',
      prompt: 'Was ist der Lieblings-Feiertag von {name}?',
      placeholder: 'z. B. Weihnachten, Silvester, Ostern …',
    },
    {
      id: 'dpq_27',
      category: 'Vorlieben & Geschmack',
      prompt: 'Welches Brett- oder Kartenspiel spielt {name} am liebsten?',
      placeholder: 'Spiel eingeben …',
    },
    {
      id: 'dpq_28',
      category: 'Vergangenheit & Stories',
      prompt: 'Was war der allererste Nebenjob oder Ferienjob von {name}?',
      placeholder: 'z. B. Zeitung austragen, Kellnern …',
    },
    {
      id: 'dpq_29',
      category: 'Alltag & Gewohnheiten',
      prompt: 'Welches Emoji benutzt {name} in Chats mit Abstand am häufigsten?',
      placeholder: 'Emoji eingeben (z. B. 😂, ❤️, 💀) …',
    },
    {
      id: 'dpq_30',
      category: 'Vorlieben & Geschmack',
      prompt: 'Welches Dessert bestellt {name} im Restaurant, selbst wenn man eigentlich schon satt ist?',
      placeholder: 'z. B. Tiramisu, Schokokuchen, Eis …',
    },
  ];

  /* =========================================================================
   * DECK 3: GEDANKENLESEN (3-Stufen-Annäherung / Mind Meld)
   * ========================================================================= */

  const GEDANKENLESEN_CARDS = [
    { id: 'dgl_01', word: 'Urlaub', category: 'Reisen', botHints: ['Strand', 'Meer', 'Sonne', 'Flugzeug', 'Koffer', 'Palme', 'Hotel', 'Sommer'] },
    { id: 'dgl_02', word: 'Kindheit', category: 'Erinnerung', botHints: ['Spielplatz', 'Schule', 'Fahrrad', 'Eis', 'Sommer', 'Schaukel', 'Freunde', 'Oma'] },
    { id: 'dgl_03', word: 'Montag', category: 'Alltag', botHints: ['Kaffee', 'Wecker', 'Arbeit', 'Müde', 'Büro', 'Woche', 'Stress', 'Start'] },
    { id: 'dgl_04', word: 'Italien', category: 'Orte', botHints: ['Pizza', 'Pasta', 'Rom', 'Wein', 'Gelato', 'Vespa', 'Meer', 'Espresso'] },
    { id: 'dgl_05', word: 'Kino', category: 'Freizeit', botHints: ['Popcorn', 'Film', 'Leinwand', 'Sessel', 'Trailer', 'Nachos', 'Dunkel', 'Ticket'] },
    { id: 'dgl_06', word: 'Weihnachten', category: 'Feste', botHints: ['Baum', 'Geschenke', 'Schnee', 'Glühwein', 'Familie', 'Plätzchen', 'Kerzen', 'Winter'] },
    { id: 'dgl_07', word: 'Küche', category: 'Zuhause', botHints: ['Kochen', 'Herd', 'Kaffee', 'Messer', 'Pfanne', 'Tisch', 'Essen', 'Kühlschrank'] },
    { id: 'dgl_08', word: 'Sommer', category: 'Natur', botHints: ['Sonne', 'Eis', 'See', 'Hitze', 'Baden', 'Grillen', 'Strand', 'Ferien'] },
    { id: 'dgl_09', word: 'Musik', category: 'Kultur', botHints: ['Konzert', 'Gitarre', 'Kopfhörer', 'Tanzen', 'Radio', 'Festival', 'Singen', 'Beat'] },
    { id: 'dgl_10', word: 'Wald', category: 'Natur', botHints: ['Bäume', 'Wandern', 'Pilze', 'Moos', 'Tiere', 'Ruhe', 'Grün', 'Reh'] },
    { id: 'dgl_11', word: 'Party', category: 'Feste', botHints: ['Tanzen', 'Musik', 'Drinks', 'Freunde', 'Nacht', 'Konfetti', 'Bass', 'Geburtstag'] },
    { id: 'dgl_12', word: 'Schule', category: 'Erinnerung', botHints: ['Tafel', 'Pause', 'Lehrer', 'Klassenfahrt', 'Mathe', 'Heft', 'Ferien', 'Kreide'] },
    { id: 'dgl_13', word: 'Kaffee', category: 'Alltag', botHints: ['Morgen', 'Tasse', 'Espresso', 'Wach', 'Milch', 'Bohne', 'Café', 'Schaum'] },
    { id: 'dgl_14', word: 'Nacht', category: 'Stimmung', botHints: ['Sterne', 'Mond', 'Schlaf', 'Traum', 'Dunkel', 'Stille', 'Bett', 'Lagerfeuer'] },
    { id: 'dgl_15', word: 'Abenteuer', category: 'Reisen', botHints: ['Berg', 'Zelt', 'Reise', 'Mut', 'Kompass', 'Dschungel', 'Schatz', 'Rucksack'] },
    { id: 'dgl_16', word: 'Sonntag', category: 'Alltag', botHints: ['Brunch', 'Sofa', 'Ausschlafen', 'Brötchen', 'Spaziergang', 'Ruhe', 'Kuchen', 'Tatort'] },
    { id: 'dgl_17', word: 'Meer', category: 'Natur', botHints: ['Wellen', 'Salz', 'Strand', 'Sand', 'Schiff', 'Möwe', 'Horizont', 'Blau'] },
    { id: 'dgl_18', word: 'Zukunft', category: 'Gedanken', botHints: ['Roboter', 'Reise', 'Traum', 'Technik', 'Zeit', 'Weltall', 'Plan', 'Hoffnung'] },
  ];

  /* =========================================================================
   * DECK 4: BLINDE ARBEITSTEILUNG (Komplementäre Rollenwahl)
   * ========================================================================= */

  const ARBEITSTEILUNG_CARDS = [
    {
      id: 'dat_01',
      category: 'Survival',
      scenario: 'Ihr strandet auf einer einsamen Insel.',
      roleA: 'Feuer machen & Lager bauen',
      roleB: 'Essen jagen & Wasser suchen',
    },
    {
      id: 'dat_02',
      category: 'Heist',
      scenario: 'Filmreifer Bankraub – wer macht was?',
      roleA: 'Fluchtwagen fahren',
      roleB: 'Tresor knacken',
    },
    {
      id: 'dat_03',
      category: 'Alltag',
      scenario: 'Großer WG-Putztag steht an.',
      roleA: 'Bad blitzblank putzen',
      roleB: 'Küche komplett aufräumen',
    },
    {
      id: 'dat_04',
      category: 'Roadtrip',
      scenario: '6 Stunden Autofahrt in den Urlaub.',
      roleA: 'Am Steuer sitzen',
      roleB: 'Navigation, Snacks & Playlist',
    },
    {
      id: 'dat_05',
      category: 'Party',
      scenario: 'Ihr schmeißt eine Überraschungsparty für 30 Leute.',
      roleA: 'Einkauf, Deko & Logistik',
      roleB: 'Gäste ablenken & Stimmung machen',
    },
    {
      id: 'dat_06',
      category: 'Küche',
      scenario: 'Drei-Gänge-Dinner für wichtige Gäste.',
      roleA: 'Kochen am Herd',
      roleB: 'Tisch decken, Drinks & Abwasch',
    },
    {
      id: 'dat_07',
      category: 'Umzug',
      scenario: 'Umzug in den 4. Stock ohne Aufzug.',
      roleA: 'Schwere Kisten schleppen',
      roleB: 'Transporter perfekt beladen & organisieren',
    },
    {
      id: 'dat_08',
      category: 'Startup',
      scenario: 'Ihr gründet zusammen ein Unternehmen.',
      roleA: 'Produkt bauen & Tüfteln',
      roleB: 'Pitchen, Verkaufen & Marketing',
    },
    {
      id: 'dat_09',
      category: 'Camping',
      scenario: 'Es zieht ein Gewitter auf dem Campingplatz auf.',
      roleA: 'Zelt sturmsicher aufbauen',
      roleB: 'Gaskocher anwerfen & Essen retten',
    },
    {
      id: 'dat_10',
      category: 'Krimi',
      scenario: 'Ihr seid ein Ermittler-Duo im Verhörraum.',
      roleA: 'Good Cop (empathisch & charmant)',
      roleB: 'Bad Cop (direkt & knallhart)',
    },
    {
      id: 'dat_11',
      category: 'Festival',
      scenario: 'Wochenende auf einem riesigen Musikfestival.',
      roleA: 'Erste Reihe vor der Bühne sichern',
      roleB: 'Getränke holen & Treffpunkt merken',
    },
    {
      id: 'dat_12',
      category: 'Spieleabend',
      scenario: 'Ein nagelneues, komplexes Brettspiel liegt auf dem Tisch.',
      roleA: 'Regelheft lesen & erklären',
      roleB: 'Spielbrett aufbauen & Material sortieren',
    },
    {
      id: 'dat_13',
      category: 'Weltall',
      scenario: 'Mission zum Mars in einer Zweier-Kapsel.',
      roleA: 'Raumschiff steuern & landen',
      roleB: 'Forschung & Funkkontakt zur Erde',
    },
    {
      id: 'dat_14',
      category: 'Restaurant',
      scenario: 'Ihr eröffnet für einen Tag ein Pop-up-Café.',
      roleA: 'Hinter der Bar (Kaffee & Kuchen)',
      roleB: 'Service am Tisch & Kasse',
    },
    {
      id: 'dat_15',
      category: 'Escape Room',
      scenario: 'Nur noch 10 Minuten im Escape Room.',
      roleA: 'Raum absuchen & Hinweise finden',
      roleB: 'Codes kombinieren & Schlösser knacken',
    },
    {
      id: 'dat_16',
      category: 'Urlaub',
      scenario: 'Städtetrip nach Tokio – die Planung läuft.',
      roleA: 'Flüge, Hotel & Route buchen',
      roleB: 'Restaurants & Geheimtipps vor Ort finden',
    },
  ];

  function getCoopModeById(id) {
    return COOP_MODES.find((m) => m.id === id) || COOP_MODES[0];
  }

  function getCoopPresetById(id) {
    return COOP_PRESETS.find((p) => p.id === id) || COOP_PRESETS[0];
  }

  function getDeckForCoopMode(modeId) {
    switch (modeId) {
      case 'duo_wer_eher':
        return WER_EHER_CARDS;
      case 'duo_partner_quiz':
        return PARTNER_QUIZ_CARDS;
      case 'duo_gedankenlesen':
        return GEDANKENLESEN_CARDS;
      case 'duo_arbeitsteilung':
        return ARBEITSTEILUNG_CARDS;
      default:
        return WER_EHER_CARDS;
    }
  }

  App.CoopData = {
    DUO_TEAM_DEFINITIONS,
    COOP_MODES,
    COOP_PRESETS,
    COOP_CONFIG,
    WER_EHER_CARDS,
    PARTNER_QUIZ_CARDS,
    GEDANKENLESEN_CARDS,
    ARBEITSTEILUNG_CARDS,
    getCoopModeById,
    getCoopPresetById,
    getDeckForCoopMode,
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
