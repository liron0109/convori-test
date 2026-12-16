/**
 * Testfragen – Runde 2 (kalibriert auf Basis der Auswertung aus Runde 1).
 *
 * Erkenntnisse aus Runde 1:
 * - Facts (10/10 Gut): Stil & Wikipedia-Dailies stehen fest (nicht erneut im Test).
 * - Beste Freunde (9/10 Gut): Ehrlich, reflektiert, warm, kreativ-tief (keine Macken-Fragen).
 * - Bekannte (5/10 Gut): Kurz, knackig, positiv, konkret, gern mit leichtem Twist / Gedankenspiel / Story.
 * - Tages-Radar (5/10 Gut): Breit alltagstauglich (nicht zu kontextabhängig), sehr konkreter Aufhänger.
 * - Unbekannte (neu): Allgemeingültige Smalltalk-Fragen als 2./3. Frage im Gespräch (nicht situativ).
 */
(function (root) {
  'use strict';

  const TEST_QUESTION_CATEGORIES = [
    {
      id: 'unbekannte',
      label: 'Unbekannte (allgemeingültiger Smalltalk)',
      shortLabel: 'Unbekannte',
      description:
        'Situationsunabhängige, kurze Smalltalk-Fragen, die man in fast jedem Gespräch als 2. oder 3. Frage einstreuen kann.',
    },
    {
      id: 'bekannte_r2',
      label: 'Bekannte · Runde 2',
      shortLabel: 'Bekannte (R2)',
      description:
        'Kürzer, konkreter und positiver formuliert – im Stil deiner Favoriten (Upgrades, Hot Takes, Vorfreude, Gedankenspiele, Stories).',
    },
    {
      id: 'tages_radar_r2',
      label: 'Tages-Radar · Runde 2',
      shortLabel: 'Tages-Radar (R2)',
      description:
        'Breit im Alltag anwendbare Beobachtungen mit sehr konkreten, natürlichen Gesprächs-Aufhängern.',
    },
    {
      id: 'beste_freunde_r2',
      label: 'Beste Freunde · Bonus',
      shortLabel: 'Beste Freunde (+5)',
      description:
        '5 weitere Fragen im Stil deiner 9/10-Favoriten (ehrlich, warm, reflektiert – ohne Macken-Fragen).',
    },
  ];

  const TEST_QUESTIONS = [
    /* =====================================================================
     * 1. UNBEKANNTE (10 allgemeingültige Smalltalk-Fragen als 2./3. Frage)
     * ===================================================================== */
    {
      id: 'r2-unbekannte-01',
      category: 'unbekannte',
      index: 1,
      style: 'Freier Tag',
      context: 'Als 2. oder 3. Frage, wenn das Gespräch locker angelaufen ist',
      mainQuestion:
        '„Wie sieht bei dir ein richtig guter freier Tag aus, wenn gar nichts ansteht?“',
      followUp: '„Kommst du dazu aktuell oft genug?“',
    },
    {
      id: 'r2-unbekannte-02',
      category: 'unbekannte',
      index: 2,
      style: 'Wochenende · Spontanität',
      context: 'Passt unter der Woche genauso gut wie am Wochenende',
      mainQuestion:
        '„Planst du deine Wochenenden gern voraus oder entscheidest du lieber spontan?“',
      followUp: '„Und steht fürs nächste Wochenende schon irgendwas an?“',
    },
    {
      id: 'r2-unbekannte-03',
      category: 'unbekannte',
      index: 3,
      style: 'Alltags-Typ',
      context: 'Leichtes Thema, das fast immer ein Schmunzeln auslöst',
      mainQuestion:
        '„Bist du eher ein Morgenmensch oder erst nach dem ersten Kaffee ansprechbar?“',
      followUp: '„Und am Wochenende – trotzdem früh wach oder ausschlafen?“',
    },
    {
      id: 'r2-unbekannte-04',
      category: 'unbekannte',
      index: 4,
      style: 'Kurztrip & Reisen',
      context: 'Konkretes, leichtes Reisethema',
      mainQuestion:
        '„Welcher Ausflug oder Urlaub hat dir in letzter Zeit richtig gut gefallen?“',
      followUp: '„War das eher zum Abschalten oder viel unterwegs sein?“',
    },
    {
      id: 'r2-unbekannte-05',
      category: 'unbekannte',
      index: 5,
      style: 'Essen & Küche',
      context: 'Universelles Thema für jedes Gespräch',
      mainQuestion:
        '„Welche Küche oder welches Gericht geht bei dir eigentlich immer?“',
      followUp: '„Kochst du das auch selbst gern oder gehst du dafür lieber essen?“',
    },
    {
      id: 'r2-unbekannte-06',
      category: 'unbekannte',
      index: 6,
      style: 'Hören & Schauen',
      context: 'Unkomplizierter Anknüpfungspunkt',
      mainQuestion:
        '„Welche Serie, welches Buch oder welchen Podcast feierst du gerade?“',
      followUp: '„Eher zum Abschalten oder richtig zum Mitdenken?“',
    },
    {
      id: 'r2-unbekannte-07',
      category: 'unbekannte',
      index: 7,
      style: 'Jahreszeit',
      context: 'Zeitlos und leicht zu beantworten',
      mainQuestion:
        '„Welche Jahreszeit magst du am liebsten – und warum genau die?“',
      followUp: '„Gibt es etwas, das du in der Zeit jedes Jahr unbedingt machst?“',
    },
    {
      id: 'r2-unbekannte-08',
      category: 'unbekannte',
      index: 8,
      style: 'Gegend & Herkunft',
      context: 'Unverfängliche Frage bei neuen Kontakten',
      mainQuestion:
        '„Wohnst du schon länger hier in der Gegend oder bist du irgendwann hergezogen?“',
      followUp: '„Was magst du hier am meisten?“',
    },
    {
      id: 'r2-unbekannte-09',
      category: 'unbekannte',
      index: 9,
      style: 'Alltag · Ohne Berufs-Floskel',
      context: 'Sympathische Alternative zu „Was machst du beruflich?“',
      mainQuestion:
        '„Womit verbringst du unter der Woche gerade die meiste Zeit – Job, Studium oder ein eigenes Projekt?“',
      followUp: '„Und was macht dir daran am meisten Spaß?“',
    },
    {
      id: 'r2-unbekannte-10',
      category: 'unbekannte',
      index: 10,
      style: 'Zeit vergessen',
      context: 'Bringt eine positive, lebendige Stimmung ins Gespräch',
      mainQuestion:
        '„Bei welchem Hobby oder welcher Sache vergisst du komplett die Zeit?“',
      followUp: '„Wie bist du ursprünglich darauf gekommen?“',
    },

    /* =====================================================================
     * 2. BEKANNTE · RUNDE 2 (10 kürzere, konkretere, positivere Fragen)
     * ===================================================================== */
    {
      id: 'r2-bekannte-01',
      category: 'bekannte_r2',
      index: 1,
      style: 'Hot Take · gekürzt',
      context: 'Überarbeitet aus Runde 1 #4 (kürzer)',
      mainQuestion:
        '„Welchen großen Hype – ob Film, Trend oder Essen – verstehst du bis heute nicht?“',
      followUp: '„Hast du das auch schon mal laut in einer Runde gesagt?“',
    },
    {
      id: 'r2-bekannte-02',
      category: 'bekannte_r2',
      index: 2,
      style: 'Wochen-Highlight · knackig',
      context: 'Überarbeitet aus Runde 1 #1 (weniger sperrig)',
      mainQuestion: '„Was war bisher das Beste an deiner Woche?“',
      followUp: '„Kam das spontan oder hast du dich schon drauf gefreut?“',
    },
    {
      id: 'r2-bekannte-03',
      category: 'bekannte_r2',
      index: 3,
      style: 'Aktuelle Obsession · kurz',
      context: 'Überarbeitet aus Runde 1 #2 (kürzer)',
      mainQuestion: '„In welches Thema oder welche Serie bist du gerade reingekippt?“',
      followUp: '„Würdest du es weiterempfehlen oder ist es eher ein Guilty Pleasure?“',
    },
    {
      id: 'r2-bekannte-04',
      category: 'bekannte_r2',
      index: 4,
      style: 'Reisen · konkreter',
      context: 'Überarbeitet aus Runde 1 #5 (konkreter)',
      mainQuestion:
        '„Welche Stadt aus einem deiner letzten Urlaube würdest du sofort für ein langes Wochenende nochmal buchen?“',
      followUp: '„Was genau hat die Stadt für dich so besonders gemacht?“',
    },
    {
      id: 'r2-bekannte-05',
      category: 'bekannte_r2',
      index: 5,
      style: 'Kleine Entdeckung',
      context: 'Positiv & alltagsnah (im Stil von Alltags-Upgrade)',
      mainQuestion:
        '„Welches Café, Restaurant oder welchen Spot hast du zuletzt entdeckt, den viel zu wenige kennen?“',
      followUp: '„Was sollte man dort unbedingt probieren?“',
    },
    {
      id: 'r2-bekannte-06',
      category: 'bekannte_r2',
      index: 6,
      style: 'Gedankenspiel · Zeit',
      context: 'Leichtes Gedankenspiel im Stil von #8',
      mainQuestion:
        '„Wenn du ab morgen jeden Tag zwei Stunden geschenkt bekämst: Wofür würdest du sie wirklich nutzen?“',
      followUp: '„Eher für was Produktives oder ganz bewusst zum Nichtstun?“',
    },
    {
      id: 'r2-bekannte-07',
      category: 'bekannte_r2',
      index: 7,
      style: 'Überraschung · Story',
      context: 'Im Stil der Alltags-Story (#9)',
      mainQuestion:
        '„Was war in letzter Zeit ein komplett ungeplanter Moment, der am Ende richtig gut wurde?“',
      followUp: '„Passiert dir sowas öfter, wenn du spontan bleibst?“',
    },
    {
      id: 'r2-bekannte-08',
      category: 'bekannte_r2',
      index: 8,
      style: 'Konkretes Ziel · Positiv',
      context: 'Vorfreude & Neugier',
      mainQuestion:
        '„Gibt es irgendwas Neues, das du dieses Jahr unbedingt noch einmal ausprobieren willst?“',
      followUp: '„Was fehlt noch, damit du es einfach machst?“',
    },
    {
      id: 'r2-bekannte-09',
      category: 'bekannte_r2',
      index: 9,
      style: 'Spielerisch · Meinung',
      context: 'Lockerer Einstieg in eine lustige Diskussion',
      mainQuestion:
        '„Welcher Film oder welches Spiel ist für dich so gut, dass du es gern nochmal zum allerersten Mal erleben würdest?“',
      followUp: '„Weißt du noch, wie du damals darauf gestoßen bist?“',
    },
    {
      id: 'r2-bekannte-10',
      category: 'bekannte_r2',
      index: 10,
      style: 'Gute-Laune-Detail',
      context: 'Positiv statt erschöpfungsfokussiert',
      mainQuestion:
        '„Welche kleine Sache im Alltag macht dich zuverlässig sofort besser gelaunt?“',
      followUp: '„Nutzt du das bewusst oder passiert es meistens nebenbei?“',
    },

    /* =====================================================================
     * 3. TAGES-RADAR · RUNDE 2 (10 breit anwendbare, konkrete Impulse)
     * ===================================================================== */
    {
      id: 'r2-radar-01',
      category: 'tages_radar_r2',
      index: 1,
      style: 'Veränderung · konkreter',
      context: 'Überarbeitet aus Runde 1 #9 (konkret oder ehrlich unbestimmt)',
      title: 'Kleine Veränderung ansprechen',
      observationFocus:
        'Achte heute bei jemandem, den du kennst, auf eine positive Veränderung – eine neue Jacke, neue Brille oder auffällig gute Laune.',
      mainQuestion:
        '„Irgendwas ist heute anders bei dir, ich kann’s nur nicht ganz festmachen – neue Brille oder einfach richtig gute Laune?“',
    },
    {
      id: 'r2-radar-02',
      category: 'tages_radar_r2',
      index: 2,
      style: 'Supermarkt · konkretes Problem',
      context: 'Überarbeitet aus Runde 1 #10 (konkreter fürs Problem)',
      title: 'Auswahl vorm Regal',
      observationFocus:
        'Wenn du heute im Supermarkt oder Laden unsicher vor zwei Sorten stehst (z. B. Kaffee, Wein, Pasta, Obst) und jemand daneben schaut, frag kurz um Rat.',
      mainQuestion:
        '„Ich steh hier gerade komplett ratlos vor den Kaffeesorten – kennst du zufällig eine davon, die wirklich gut ist?“',
    },
    {
      id: 'r2-radar-03',
      category: 'tages_radar_r2',
      index: 3,
      style: 'Geteilter Moment · Warten',
      title: 'Langes Warten teilen',
      observationFocus:
        'Wenn heute eine Bahn, ein Aufzug oder eine Schlange ungewohnt lange dauert, teil den kurzen Augenblick mit einem lockeren Spruch statt aufs Handy zu schauen.',
      mainQuestion:
        '„Meinst du, wir schaffen es heute noch rechtzeitig – oder sollen wir hier schon mal einziehen?“',
    },
    {
      id: 'r2-radar-04',
      category: 'tages_radar_r2',
      index: 4,
      style: 'Beobachtbares Detail',
      title: 'Schuhe, Jacke oder Tasche',
      observationFocus:
        'Achte heute unterwegs auf ein Kleidungsstück oder eine Tasche, die dir wirklich gefällt – und mach ein kurzes, konkretes Kompliment mit Frage.',
      mainQuestion:
        '„Entschuldige kurz – richtig starke Jacke! Darf ich fragen, woher die ist?“',
    },
    {
      id: 'r2-radar-05',
      category: 'tages_radar_r2',
      index: 5,
      style: 'Geteilter Moment · Wetter',
      title: 'Unerwarteter Wetterwechsel',
      observationFocus:
        'Wenn heute beim Reinkommen oder Unterstehen alle vom gleichen Wetter überrascht werden (Regenschauer, eisiger Wind, plötzliche Sonne), nutze den gemeinsamen Moment.',
      mainQuestion:
        '„Hat dich das Wetter gerade auch so kalt erwischt oder warst du schlauer als ich mit dem Schirm?“',
    },
    {
      id: 'r2-radar-06',
      category: 'tages_radar_r2',
      index: 6,
      style: 'Alltags-Empfehlung',
      title: 'Überraschend guter Spot',
      observationFocus:
        'Achte heute in einem Café, Imbiss oder Laden auf jemanden, der entspannt wirkt und offenbar öfter dort ist, wenn du selbst noch überlegst.',
      mainQuestion:
        '„Ich bin heute zum ersten Mal hier – gibt es irgendwas auf der Karte, das man unbedingt mal probiert haben muss?“',
    },
    {
      id: 'r2-radar-07',
      category: 'tages_radar_r2',
      index: 7,
      style: 'Musik & Atmosphäre',
      title: 'Hintergrundmusik im Laden oder Café',
      observationFocus:
        'Achte heute im Café, Laden oder Wartebereich auf die laufende Musik – wenn ein auffälliger oder richtig guter Song läuft, ist das ein super natürlicher Aufhänger.',
      mainQuestion:
        '„Die Playlist hier ist heute erstaunlich gut – weißt du zufällig, was das gerade für ein Song ist?“',
    },
    {
      id: 'r2-radar-08',
      category: 'tages_radar_r2',
      index: 8,
      style: 'Alltags-Detail · Getränke',
      title: 'Kaffee- oder Mittags-Pause',
      observationFocus:
        'Achte heute bei Kollegen oder Kommilitonen auf etwas Kleines auf dem Tisch – eine besondere Tasse, selbstgemachtes Essen oder einen Snack.',
      mainQuestion:
        '„Sieht richtig gut aus – hast du das selbst gemacht oder gibt es hier in der Nähe einen neuen Geheimtipp?“',
    },
    {
      id: 'r2-radar-09',
      category: 'tages_radar_r2',
      index: 9,
      style: 'Stadtbild & Schaufenster',
      title: 'Gemeinsamer Blick aufs Schaufenster oder Plakat',
      observationFocus:
        'Wenn du heute mit jemandem gleichzeitig vor einem Aushang, einer Speisekarte draußen oder einem besonderen Schaufenster stehen bleibst, kommentier kurz genau das Detail.',
      mainQuestion:
        '„Ich überleg auch gerade, ob das so gut ist, wie es aussieht – warst du da schon mal drin?“',
    },
    {
      id: 'r2-radar-10',
      category: 'tages_radar_r2',
      index: 10,
      style: 'Technik & Gadgets',
      title: 'Praktisches Alltags-Gadget',
      observationFocus:
        'Achte heute unterwegs oder im Büro/Hörsaal auf ein praktisches Teil, das du selbst spannend findest (z. B. Kopfhörer, E-Reader, Trinkflasche, Rucksack).',
      mainQuestion:
        '„Kurze Frage zu deinen Kopfhörern – bist du mit denen wirklich zufrieden? Ich such gerade neue.“',
    },

    /* =====================================================================
     * 4. BESTE FREUNDE · BONUS (5 weitere Fragen im 9/10-Stil)
     * ===================================================================== */
    {
      id: 'r2-bf-01',
      category: 'beste_freunde_r2',
      index: 1,
      style: 'Stille Stärke',
      context: 'Für ein warmes, ehrliches Gespräch',
      mainQuestion:
        '„Worauf aus dem letzten Jahr bist du eigentlich heimlich stolz, redest aber fast nie darüber?“',
      followUp: '„Warum fällt es uns oft so schwer, sowas einfach mal laut zu feiern?“',
    },
    {
      id: 'r2-bf-02',
      category: 'beste_freunde_r2',
      index: 2,
      style: 'Bauchgefühl & Entscheidung',
      context: 'Beim Spaziergang oder am Abend zu zweit',
      mainQuestion:
        '„Welche Entscheidung, vor der du erst richtig Respekt hattest, war rückblickend eine der besten überhaupt?“',
      followUp: '„Was würdest du jemandem raten, der gerade vor genau so einem Schritt steht?“',
    },
    {
      id: 'r2-bf-03',
      category: 'beste_freunde_r2',
      index: 3,
      style: 'Zukunftsbild',
      context: 'Entspanntes Gespräch ohne Zeitdruck',
      mainQuestion:
        '„Wie merkst du in fünf Jahren, dass du genau das richtige Leben für dich führst?“',
      followUp: '„Was davon ist heute eigentlich schon da?“',
    },
    {
      id: 'r2-bf-04',
      category: 'beste_freunde_r2',
      index: 4,
      style: 'Ehrlichkeit & Loslassen',
      context: 'Ruhiger Abend unter Freunden',
      mainQuestion:
        '„Welche Erwartung an dich selbst würdest du am liebsten einfach mal komplett über Bord werfen?“',
      followUp: '„Wie sähe dein Alltag ohne diesen Druck aus?“',
    },
    {
      id: 'r2-bf-05',
      category: 'beste_freunde_r2',
      index: 5,
      style: 'Freundschaft & Blick von außen',
      context: 'Wenn ihr euch richtig gut kennt',
      mainQuestion:
        '„Gibt es eine Seite an dir, von der du das Gefühl hast, dass sie nur deine engsten Freunde wirklich kennen?“',
      followUp: '„Wünschst du dir manchmal, dass mehr Menschen diese Seite sehen?“',
    },
  ];

  root.ImpulsTestQuestions = {
    categories: TEST_QUESTION_CATEGORIES,
    items: TEST_QUESTIONS,
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
