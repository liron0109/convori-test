/**
 * Statische Konfiguration & einfache Beispiel-Inhalte
 * für den Hauptreiter „Heute“.
 */
(function (root) {
  'use strict';

  const App = (root.KonversationApp = root.KonversationApp || {});

  /** @type {import('./types').DayContextOption[]} */
  const DAY_CONTEXT_OPTIONS = [
    { id: 'unterwegs_pendeln', label: 'Unterwegs & Pendeln' },
    { id: 'uni_arbeit', label: 'Uni / Arbeit' },
    { id: 'mit_freunden', label: 'Mit Freunden verabredet' },
    { id: 'zuhause_ruhig', label: 'Zuhause / Ruhiger Tag' },
  ];

  /** @type {Array<{ id: import('./types').SocialLevelId, label: string }>} */
  const SOCIAL_LEVELS = [
    { id: 'unbekannte', label: 'Unbekannte' },
    { id: 'bekannte', label: 'Bekannte' },
    { id: 'beste_freunde', label: 'Beste Freunde' },
  ];

  const LEVEL_CONFIG = {
    maxOverLevel: 3,
    subLevelsPerOverLevel: 5,
    stepsPerSubLevel: 3,
  };

  /**
   * Genau 3 Check-in-Optionen für die Daily Challenge.
   * @type {Array<{ outcome: import('./types').ChallengeCheckInOutcome, label: string, hint: string }>}
   */
  const CHALLENGE_CHECKIN_OPTIONS = [
    {
      outcome: 'completed',
      label: 'Durchgezogen',
      hint: '+1 Level-Fortschritt',
    },
    {
      outcome: 'completed_uncomfortable',
      label: 'War kurz unangenehm, aber gemacht',
      hint: '+1 Level-Fortschritt · +1 Mut-Badge',
    },
    {
      outcome: 'no_opportunity',
      label: 'Keine Gelegenheit gehabt',
      hint: 'Neutraler Pausentag · erhält die Serie',
    },
  ];

  const STARTER_EXAMPLES = {
    unbekannte: {
      bridge: 'Beim Warten im Café oder an der Haltestelle locker einsteigen:',
      mainQuestion:
        '„War hier heute schon die ganze Zeit so viel los oder haben wir gerade einfach Pech?“',
      followUp:
        '„Bist du öfter hier in der Gegend oder heute eher zufällig unterwegs?“',
    },
    bekannte: {
      bridge: 'Statt „Wie geht’s?“ direkt an die laufende Woche anknüpfen:',
      mainQuestion:
        '„Was war diese Woche bisher das Beste, das dir passiert ist?“',
      followUp:
        '„Und gibt es etwas, worauf du dich am Wochenende schon besonders freust?“',
    },
    beste_freunde: {
      bridge: 'In einer ruhigen Minute beim Kaffee oder Spaziergang:',
      mainQuestion:
        '„Gibt es gerade etwas Kleines in deinem Alltag, das dir überraschend viel Energie gibt?“',
      followUp:
        '„Was bräuchtest du im Moment eigentlich wieder ein bisschen öfter?“',
    },
  };

  const STARTER_LEVEL_OFFSETS = {
    unbekannte: 0,
    bekannte: 7,
    beste_freunde: 13,
  };

  /**
   * Wandelt ein ISO-Datum (YYYY-MM-DD) deterministisch in einen Tagesindex um.
   * @param {string} isoDate
   * @returns {number}
   */
  function getDayIndexFromIso(isoDate) {
    if (typeof isoDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
      const [y, m, d] = isoDate.split('-').map(Number);
      const utcDays = Math.floor(Date.UTC(y, m - 1, d) / 86400000);
      return Math.abs(utcDays);
    }
    return Math.abs(Math.floor(Date.now() / 86400000));
  }

  /**
   * Generiert die 3 Gesprächseinstiege passend zum jeweiligen Kalendertag
   * (deterministische Tages-Rotation aus dem 30er-Pool je Ebene).
   * @param {string} isoDate
   * @returns {import('./types').ConversationStarterItem[]}
   */
  function createConversationStarterPlaceholders(isoDate) {
    const catalog = App.QuestionsCatalog && App.QuestionsCatalog.starters;
    const dayIndex = getDayIndexFromIso(isoDate);

    return SOCIAL_LEVELS.map((level) => {
      const pool = (catalog && catalog[level.id]) || [];
      const offset = STARTER_LEVEL_OFFSETS[level.id] || 0;
      const entry =
        pool.length > 0
          ? pool[(dayIndex + offset) % pool.length]
          : STARTER_EXAMPLES[level.id];

      return {
        id: entry.id ? `starter:${entry.id}` : `starter:${isoDate}:${level.id}`,
        socialLevel: level.id,
        socialLevelLabel: level.label,
        bridgePlaceholder: entry.bridge || '',
        mainQuestionPlaceholder: entry.mainQuestion,
        followUpQuestionPlaceholder: entry.followUp,
      };
    });
  }

  /**
   * Generiert den Datensatz für das Tages-Radar (30er-Rotation nach Datum).
   * @param {string} isoDate
   * @returns {import('./types').DailyRadarItem}
   */
  function createDailyRadarPlaceholder(isoDate) {
    const pool = (App.QuestionsCatalog && App.QuestionsCatalog.dailyRadar) || [];
    const dayIndex = getDayIndexFromIso(isoDate);
    const entry =
      pool.length > 0
        ? pool[(dayIndex + 3) % pool.length]
        : {
            title: 'Kleine Alltags-Details',
            observationFocus:
              'Achte heute auf ein sympathisches Detail bei jemandem – ein Buch, eine besondere Tasche oder gute Laune.',
            conversationHook:
              '„Mir ist gerade dein Buch aufgefallen – lohnt es sich?“',
          };

    return {
      id: `radar:${isoDate}`,
      titlePlaceholder: entry.title,
      observationFocusPlaceholder: entry.observationFocus,
      conversationHookPlaceholder: entry.conversationHook,
    };
  }

  /**
   * Generiert den Datensatz für „Heute vor … Jahren“,
   * verknüpft mit dem aktuellen Kalenderdatum (Tag und Monat) aus den
   * verifizierten Wikipedia-Jahrestagen.
   * @param {{ isoDate?: string, day: number, month: number, formattedDate: string }} dateParts
   * @returns {import('./types').OnThisDayItem}
   */
  function createOnThisDayPlaceholder(dateParts) {
    const paddedMonth = String(dateParts.month).padStart(2, '0');
    const paddedDay = String(dateParts.day).padStart(2, '0');
    const key = `${paddedMonth}-${paddedDay}`;
    const byKey =
      (App.QuestionsCatalog && App.QuestionsCatalog.onThisDayByKey) || {};
    const list =
      (App.QuestionsCatalog && App.QuestionsCatalog.onThisDayList) || [];

    let entry = byKey[key];
    if (!entry && list.length > 0) {
      const dayIndex = getDayIndexFromIso(
        dateParts.isoDate || `2026-${paddedMonth}-${paddedDay}`
      );
      entry = list[dayIndex % list.length];
    }

    if (entry) {
      return {
        id: `on-this-day:${entry.key}`,
        month: entry.month,
        day: entry.day,
        formattedDate: entry.formattedDate,
        yearPlaceholder: entry.yearTitle,
        eventPlaceholder: entry.event,
        questionPlaceholder: entry.question,
      };
    }

    return {
      id: `on-this-day:${key}`,
      month: dateParts.month,
      day: dateParts.day,
      formattedDate: dateParts.formattedDate,
      yearPlaceholder: '1992 · Erste SMS der Welt',
      eventPlaceholder:
        'Am 3. Dezember 1992 wurde die allererste SMS verschickt – sie bestand einfach aus den zwei Worten „Merry Christmas“.',
      questionPlaceholder:
        '„Wem schreibst du heute noch am liebsten ganz kurze Nachrichten zwischendurch?“',
    };
  }

  const CHALLENGE_TEMPLATES = {
    unterwegs_pendeln: {
      1: {
        title: 'Kurzer Blickkontakt & Lächeln',
        description:
          'Schenke heute unterwegs zwei Menschen, an denen du vorbeigehst, ein entspanntes Lächeln oder ein kurzes „Hallo“.',
        radarFocus:
          'Achte heute auf ein sympathisches Detail bei jemandem – ein Buch, eine besondere Tasche oder gute Laune.',
        radarHook: '„Kurzes Lächeln – schöner Start in den Tag.“',
        mindsetTip:
          'Du musst kein langes Gespräch starten – ein freundlicher Moment reicht völlig.',
      },
      2: {
        title: 'Kleines Kompliment unterwegs',
        description:
          'Mach einer Person im Café, im Laden oder an der Haltestelle ein kurzes, ehrliches Kompliment zu einem Detail, das dir auffällt.',
        radarFocus:
          'Schau beim Warten bewusst auf etwas Konkretes (Jacke, Buch, Kopfhörer, Kaffee-Bestellung).',
        radarHook:
          '„Mir ist gerade dein Buch aufgefallen – lohnt es sich?“',
        mindsetTip:
          'Die meisten Menschen freuen sich den ganzen Tag über eine unerwartete freundliche Bemerkung.',
      },
      3: {
        title: 'Kurzer Plausch beim Warten',
        description:
          'Greife beim Warten auf Bahn, Kaffee oder an der Kasse ein kleines Detail aus der Situation auf und starte ein Gespräch von zwei bis drei Sätzen.',
        radarFocus:
          'Achte auf geteilte Momente in der Schlange oder am Bahnsteig, über die man gemeinsam schmunzeln kann.',
        radarHook:
          '„War hier heute schon die ganze Zeit so viel los oder haben wir einfach Pech?“',
        mindsetTip:
          'Offenheit wirkt ansteckend – und wenn es kurz bleibt, ist das genauso gut.',
      },
    },
    uni_arbeit: {
      1: {
        title: 'Einmal bewusst nachfragen',
        description:
          'Stelle einer Kollegin oder einem Kommilitonen heute eine offene Frage jenseits von „Alles gut?“.',
        radarFocus:
          'Achte darauf, worüber jemand heute ganz beiläufig erzählt – ein Nebensatz reicht als Einstieg.',
        radarHook:
          '„Wie lief das eigentlich weiter mit dem Thema von neulich?“',
        mindsetTip:
          'Echtes Interesse macht jedes noch so kurze Gespräch spürbar angenehmer.',
      },
      2: {
        title: 'Kaffeepause gemeinsam nutzen',
        description:
          'Sprich in der Pause jemanden an, mit dem du sonst selten redest, und knüpfe an ein sichtbares Detail oder Projekt an.',
        radarFocus:
          'Bemerke heute kleine Anknüpfungspunkte am Tisch: Tasse, Laptop-Sticker, Mittagessen oder aktueller Kurs.',
        radarHook:
          '„Darf ich mich kurz dazusetzen – woran sitzt du gerade?“',
        mindsetTip:
          'Du musst nichts Besonderes erzählen – aufmerksames Zuhören trägt das Gespräch fast von selbst.',
      },
      3: {
        title: 'Einen eigenen Tipp teilen',
        description:
          'Teile heute in einer Runde eine kleine Empfehlung (Buch, Serie, Café) und frag gezielt nach den Favoriten der anderen.',
        radarFocus:
          'Achte in der Pause auf Themen, bei denen jemand kurz aufleuchtet – da steckt meist der beste Tipp.',
        radarHook:
          '„Ich suche gerade etwas Neues für den Feierabend – was feierst du im Moment?“',
        mindsetTip:
          'Wer selbst etwas Kleines teilt, lädt andere ganz automatisch ein, mitzumachen.',
      },
    },
    mit_freunden: {
      1: {
        title: 'Eine Frage tiefer gehen',
        description:
          'Hake heute bei einer Geschichte aus deiner Runde einmal bewusst mit einer neugierigen Rückfrage nach.',
        radarFocus:
          'Achte darauf, wann jemand in der Runde nur kurz etwas andeutet, obwohl eigentlich mehr dahintersteckt.',
        radarHook:
          '„Warte mal, erzähl davon kurz mehr – wie war das für dich?“',
        mindsetTip:
          'Gute Gespräche entstehen selten durch ständig neue Themen, sondern durch echtes Nachfragen.',
      },
      2: {
        title: 'Kleine Wertschätzung aussprechen',
        description:
          'Sag einer Freundin oder einem Freund heute ganz beiläufig eine konkrete Sache, die du an ihr oder ihm schätzt.',
        radarFocus:
          'Beobachte heute bewusst eine kleine Stärke oder Geste an deinen Freunden, die du sonst als selbstverständlich nimmst.',
        radarHook:
          '„Übrigens mag ich total, wie entspannt du sowas immer angehst.“',
        mindsetTip:
          'Es darf ganz schlicht klingen – gerade ehrliche kleine Sätze bleiben lange hängen.',
      },
      3: {
        title: 'Einen ehrlichen Moment teilen',
        description:
          'Erzähle heute von einer Sache, die dich gerade wirklich beschäftigt, statt sie nur kurz abzutun.',
        radarFocus:
          'Spüre kurz den richtigen ruhigen Moment im Treffen, in dem ein echtes Thema gut Platz hat.',
        radarHook:
          '„Darf ich dich mal ehrlich nach deiner Einschätzung zu etwas fragen?“',
        mindsetTip:
          'Echte Nähe entsteht dann, wenn nicht alles perfekt klingen muss.',
      },
    },
    zuhause_ruhig: {
      1: {
        title: 'Kurze Nachricht ohne Anlass',
        description:
          'Schick jemandem, an den du länger nicht gedacht hast, eine lockere Nachricht oder 20-Sekunden-Sprachnotiz.',
        radarFocus:
          'Achte heute im Alltag auf ein kleines Detail (Song, Foto, Geruch), das dich an jemanden erinnert.',
        radarHook:
          '„Musste gerade wegen eines Songs an dich denken – wie läuft deine Woche?“',
        mindsetTip:
          'Ein kurzes „Musste gerade an dich denken“ braucht keinen großen Grund.',
      },
      2: {
        title: 'Kurz anrufen statt schreiben',
        description:
          'Ruf heute eine vertraute Person einfach für fünf Minuten an, statt nur hin und her zu texten.',
        radarFocus:
          'Schau kurz in deine letzten Chats: Bei wem wäre fünf Minuten echte Stimme heute viel schöner als Text?',
        radarHook:
          '„Hast du fünf Minuten? Ich wollte kurz deine Stimme hören statt ewig zu tippen.“',
        mindsetTip:
          'Fünf Minuten echte Stimme sind oft entspannter als zwanzig kurze Nachrichten.',
      },
      3: {
        title: 'Konkretes Treffen vorschlagen',
        description:
          'Schlag jemandem heute zwei konkrete Tage für einen Kaffee oder Spaziergang nächste Woche vor.',
        radarFocus:
          'Überlege dir einen konkreten Ort oder eine kleine Idee (neuer Kaffee-Spot, Spaziergang), auf die du selbst Lust hast.',
        radarHook:
          '„Lust auf einen kurzen Kaffee nächste Woche – passt dir Dienstag oder Donnerstag besser?“',
        mindsetTip:
          'Konkrete Vorschläge machen es dem anderen leicht und führen viel öfter zu echten Treffen.',
      },
    },
  };

  /**
   * Erzeugt die strukturierte Challenge-Matrix für alle
   * Über-Level (1..3) × Unter-Stufen (1..5) × Tageskontexte (4 Optionen).
   * @returns {Record<string, import('./types').DailyChallengeItem>}
   */
  function buildDailyChallengeCatalog() {
    /** @type {Record<string, import('./types').DailyChallengeItem>} */
    const catalog = {};

    for (let overLevel = 1; overLevel <= LEVEL_CONFIG.maxOverLevel; overLevel += 1) {
      for (
        let subLevel = 1;
        subLevel <= LEVEL_CONFIG.subLevelsPerOverLevel;
        subLevel += 1
      ) {
        for (const contextOption of DAY_CONTEXT_OPTIONS) {
          const key = `${overLevel}:${subLevel}:${contextOption.id}`;
          const tpl = CHALLENGE_TEMPLATES[contextOption.id][overLevel];
          catalog[key] = {
            id: `challenge:${key}`,
            overLevel: /** @type {import('./types').OverLevelNumber} */ (overLevel),
            subLevel: /** @type {import('./types').SubLevelNumber} */ (subLevel),
            dayContext: contextOption.id,
            titlePlaceholder: tpl.title,
            descriptionPlaceholder: tpl.description,
            radarFocusPlaceholder: tpl.radarFocus,
            radarHookPlaceholder: tpl.radarHook,
            mindsetTipPlaceholder: tpl.mindsetTip,
          };
        }
      }
    }

    return catalog;
  }

  const DAILY_CHALLENGE_CATALOG = buildDailyChallengeCatalog();

  /** @type {import('./types').FocusSkillItem} */
  const DEFAULT_FOCUS_SKILL_PLACEHOLDER = {
    id: 'skill:aktives-zuhoeren:stage-1:exercise-1',
    skillNamePlaceholder: 'Aktives Zuhören',
    skillStage: 1,
    exerciseTitlePlaceholder: 'Zwei Sekunden Pause lassen',
    exerciseDescriptionPlaceholder:
      'Lass in deinem nächsten Gespräch nach einer Antwort bewusst zwei ruhige Sekunden Pause – oft ergänzt dein Gegenüber dann noch den spannendsten Gedanken.',
  };

  /**
   * Eigenständiger Grübel-Top-3-Stapel ausschließlich für den Reiter „Heute“.
   * Bewusst vollständig getrennt vom Spielen-Stapel (play-data.js),
   * sodass niemals Dopplungen zwischen täglicher Top 3 und Spielkarten entstehen.
   *
   * @type {Array<{ id: string, topic: string, hint: string }>}
   */
  const DAILY_TOP3_POOL = [
    {
      id: 'daily-top3:01',
      topic: 'Kleine Dinge, die einen schlechten Tag sofort retten',
      hint: 'Überleg dir bis heute Abend deine drei Favoriten für die Runde.',
    },
    {
      id: 'daily-top3:02',
      topic: 'Gerüche mit sofortigem Nostalgie-Faktor',
      hint: 'Was löst bei dir in einer Sekunde alte Erinnerungen aus?',
    },
    {
      id: 'daily-top3:03',
      topic: 'Unterschätzte Alltagsgegenstände, ohne die nichts läuft',
      hint: 'Dinge, die man erst vermisst, wenn sie plötzlich fehlen.',
    },
    {
      id: 'daily-top3:04',
      topic: 'Orte, an denen man überraschend gut nachdenken kann',
      hint: 'Vom Spaziergang bis zur langen Zugfahrt – was sind deine Top 3?',
    },
    {
      id: 'daily-top3:05',
      topic: 'Dinge, die sich nach Luxus anfühlen, aber fast nichts kosten',
      hint: 'Kleine Alltags-Upgrades mit großer Wirkung.',
    },
    {
      id: 'daily-top3:06',
      topic: 'Geräusche, die dich sofort entspannen',
      hint: 'Regen auf dem Fensterbrett, Kaffeemaschine oder etwas ganz Eigenes?',
    },
    {
      id: 'daily-top3:07',
      topic: 'Lebensmittel, die kalt fast besser schmecken als warm',
      hint: 'In jeder Runde ein sicherer Auslöser für hitzige Debatten.',
    },
    {
      id: 'daily-top3:08',
      topic: 'Kleine Komplimente, die man jahrelang nicht vergisst',
      hint: 'Welche Art von Lob bleibt wirklich hängen?',
    },
    {
      id: 'daily-top3:09',
      topic: 'Momente im Jahr, auf die du dich immer wieder freust',
      hint: 'Müssen keine großen Feiertage sein – oft sind es die kleinen Wechsel.',
    },
    {
      id: 'daily-top3:10',
      topic: 'Skills, die jeder Mensch eigentlich in der Schule lernen sollte',
      hint: 'Praktisch, sozial oder fürs Leben – was gehört auf dein Podest?',
    },
    {
      id: 'daily-top3:11',
      topic: 'Kleine Siege im Alltag, die viel zu wenig gefeiert werden',
      hint: 'Grüne Welle, perfekter Parkplatz oder rechtzeitig abgesagt?',
    },
    {
      id: 'daily-top3:12',
      topic: 'Dinge aus deiner Kindheit, die heute irgendwie magisch wirken',
      hint: 'Snacks, Rituale, Spiele oder einfach das Gefühl von damals.',
    },
    {
      id: 'daily-top3:13',
      topic: 'Beste Möglichkeiten, einen freien Sonntagnachmittag zu verbringen',
      hint: 'Zwischen komplettem Nichtstun und kleinem Abenteuer.',
    },
    {
      id: 'daily-top3:14',
      topic: 'Eigenschaften, die jemanden sofort sympathisch machen',
      hint: 'Woran merkst du in den ersten Minuten, dass die Chemie stimmt?',
    },
    {
      id: 'daily-top3:15',
      topic: 'Sachen, für die du ohne schlechtes Gewissen mehr Geld ausgibst',
      hint: 'Wo lohnt sich Qualität deiner Meinung nach wirklich?',
    },
    {
      id: 'daily-top3:16',
      topic: 'Filme oder Serien, die du gern noch einmal zum ersten Mal sehen würdest',
      hint: 'Einmal Gedächtnis löschen und komplett neu erleben.',
    },
    {
      id: 'daily-top3:17',
      topic: 'Beste Snacks für eine lange Autofahrt oder Zugreise',
      hint: 'Was darf auf keinem Roadtrip fehlen?',
    },
    {
      id: 'daily-top3:18',
      topic: 'Uhrzeiten oder Tagesabschnitte mit ganz eigener Stimmung',
      hint: 'Früher Morgen, goldene Stunde oder kurz nach Mitternacht?',
    },
    {
      id: 'daily-top3:19',
      topic: 'Kleine Gewohnheiten, die dein Leben spürbar besser gemacht haben',
      hint: 'Nichts Großes – eher die unscheinbaren Routinen.',
    },
    {
      id: 'daily-top3:20',
      topic: 'Situationen, in denen Zeit plötzlich doppelt so schnell vergeht',
      hint: 'Wann schaust du auf die Uhr und wunderst dich, wo die Stunden hin sind?',
    },
    {
      id: 'daily-top3:21',
      topic: 'Bücher, Podcasts oder Artikel, an die du noch oft denkst',
      hint: 'Welche Ideen haben sich bei dir langfristig festgesetzt?',
    },
    {
      id: 'daily-top3:22',
      topic: 'Dinge, die man an einem neuen Ort immer zuerst auschecken sollte',
      hint: 'Supermarkt, Bäckerei, Aussichtspunkt oder Seitenstraßen?',
    },
    {
      id: 'daily-top3:23',
      topic: 'Kleine Details in Wohnungen, die sofort Gemütlichkeit schaffen',
      hint: 'Woran merkst du, dass sich ein Raum richtig nach Zuhause anfühlt?',
    },
    {
      id: 'daily-top3:24',
      topic: 'Lieder, die sofort gute Laune machen – egal wann',
      hint: 'Deine drei absolut zuverlässigen Stimmungs-Booster.',
    },
    {
      id: 'daily-top3:25',
      topic: 'Erfindungen der letzten 20 Jahre, auf die du nicht verzichten willst',
      hint: 'Von offensichtlich bis total unscheinbar.',
    },
    {
      id: 'daily-top3:26',
      topic: 'Dinge, die im Urlaub normal sind, aber im Alltag seltsam wären',
      hint: 'Was funktioniert irgendwie nur weit weg von zuhause?',
    },
    {
      id: 'daily-top3:27',
      topic: 'Gesprächsthemen, über die du stundenlang reden könntest',
      hint: 'Wobei vergisst du komplett die Zeit?',
    },
    {
      id: 'daily-top3:28',
      topic: 'Kleine Gesten von Fremden, die den Tag heller machen',
      hint: 'Tür aufhalten, kurzes Lächeln oder ein ehrlicher Hinweis.',
    },
    {
      id: 'daily-top3:29',
      topic: 'Essen, das sofort nach Zuhause schmeckt',
      hint: 'Welche drei Gerichte sind pure Komfort-Zone für dich?',
    },
    {
      id: 'daily-top3:30',
      topic: 'Sachen, die du früher langweilig fandest und heute richtig feierst',
      hint: 'Der Moment, in dem man merkt, dass sich der Geschmack verändert hat.',
    },
  ];

  /**
   * Liefert die tägliche Grübel-Top-3 deterministisch für das jeweilige Datum.
   * @param {string} isoDate
   * @returns {import('./types').DailyTop3Item}
   */
  function createDailyTop3Item(isoDate) {
    const dayIndex = getDayIndexFromIso(isoDate);
    const entry = DAILY_TOP3_POOL[dayIndex % DAILY_TOP3_POOL.length];
    return {
      id: entry.id,
      topic: entry.topic,
      hint: entry.hint,
    };
  }

  App.Data = {
    DAY_CONTEXT_OPTIONS,
    SOCIAL_LEVELS,
    LEVEL_CONFIG,
    CHALLENGE_CHECKIN_OPTIONS,
    DAILY_CHALLENGE_CATALOG,
    DEFAULT_FOCUS_SKILL_PLACEHOLDER,
    DAILY_TOP3_POOL,
    createConversationStarterPlaceholders,
    createDailyRadarPlaceholder,
    createOnThisDayPlaceholder,
    createDailyTop3Item,
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
