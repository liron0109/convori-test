/**
 * Zentrale Regelquelle für alle Spielmodi und Finales.
 *
 * EINZIGE Quelle für Regeltexte. Gespeist werden daraus:
 * - die Regelwerk-Spalte in der Lobby (links bzw. Tab „Regeln“),
 * - das Info-i auf der Spielen-Seite (Solo-Vorschau).
 *
 * Inhalte werden aus den bisherigen Texten der App übernommen (verschoben und
 * gekürzt, nicht neu erfunden). Zahlen kommen, wo möglich, aus den Configs in
 * play-data.js, damit Regeltext und Spiellogik nicht auseinanderlaufen.
 *
 * Datenform (Vertrag, siehe auch types.d.ts):
 *   getRules(ruleId, ctx) -> {
 *     id: string,              // formatId | 'finale_all_in' | 'finale_risk_ladder' | 'finale_grand_duel' | 'general'
 *     title: string,           // Anzeigename (z. B. „Entweder-oder“)
 *     summary: string,         // ein Satz, worum es geht
 *     sections: Array<{
 *       key: 'goal' | 'flow' | 'points' | 'minus' | 'special',
 *       title: string,         // „Ziel“, „Ablauf“, „Punkte“, „Minuspunkte“, „Besonderheiten“
 *       items: string[],       // kurze Stichpunkte, reiner Text (kein HTML)
 *     }>,
 *   }
 *   ctx (optional): { playerCount?: number, settings?: LobbySettings, top3Variant?: string }
 */
(function (root) {
  'use strict';

  const App = (root.KonversationApp = root.KonversationApp || {});

  const SECTION_TITLES = {
    goal: 'Ziel',
    flow: 'Ablauf',
    points: 'Punkte',
    minus: 'Minuspunkte',
    special: 'Besonderheiten',
  };

  const SECTION_ORDER = ['goal', 'flow', 'points', 'minus', 'special'];

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getPlayData() {
    return App.PlayData || {};
  }

  /**
   * Regel-Builder je Regel-Id. Jeder Builder bekommt ctx und liefert
   * { title, summary, sections: { goal: [], flow: [], points: [], minus: [], special: [] } }.
   * Leere Abschnitte werden beim Ausliefern weggelassen.
   * @type {Record<string, (ctx: any) => any>}
   */
  const BUILDERS = {};

  function formatLabel(formatId, fallback) {
    const PD = getPlayData();
    const fmt = PD.getFormatById ? PD.getFormatById(formatId) : null;
    return (fmt && fmt.id === formatId && fmt.label) || fallback || formatId;
  }

  function mechanicHint(formatId) {
    const PD = getPlayData();
    const fmt = PD.getFormatById ? PD.getFormatById(formatId) : null;
    return (fmt && fmt.id === formatId && fmt.mechanicHint) || '';
  }

  /* ===== Hilfen für Zahlen aus Configs und Einstellungen ===== */

  /** Obergrenze für die doppelten Top-3-Timer (ARCH §5). */
  const TOP3_TIMER_MAX_SECONDS = 360;

  function getPlayLogic() {
    return App.PlayLogic || {};
  }

  function toInt(value, fallback) {
    const n = Math.round(Number(value));
    return Number.isFinite(n) ? n : fallback;
  }

  /** Punkte mit Vorzeichen, z. B. „+3 Pkt.“ / „−1 Pkt.“. */
  function pts(value) {
    const n = toInt(value, 0);
    if (n > 0) return `+${n} Pkt.`;
    if (n < 0) return `−${Math.abs(n)} Pkt.`;
    return '0 Pkt.';
  }

  function settingsOf(ctx) {
    return (ctx && ctx.settings) || {};
  }

  function playerCountOf(ctx) {
    const n = toInt(ctx && ctx.playerCount, 0);
    return n > 0 ? n : null;
  }

  function roundSeconds(ctx) {
    const cfg = getPlayData().ROUND_TIMER_CONFIG || {};
    return toInt(settingsOf(ctx).roundTimerSeconds, toInt(cfg.defaultSeconds, 30));
  }

  /** Halber Runden-Timer für die Patt-Abstimmung (aufgerundet, mind. 5 s). */
  function pattSeconds(ctx) {
    const PL = getPlayLogic();
    return typeof PL.getPattVoteSeconds === 'function'
      ? PL.getPattVoteSeconds(roundSeconds(ctx))
      : Math.max(5, Math.ceil(roundSeconds(ctx) / 2));
  }

  function top3Seconds(ctx) {
    return Math.min(TOP3_TIMER_MAX_SECONDS, 2 * roundSeconds(ctx));
  }

  function pleaSeconds(ctx) {
    const cfg = (getPlayData().OVERRATED_CONFIG || {}).pleaTimer || {};
    return toInt(settingsOf(ctx).pleaTimerSeconds, toInt(cfg.defaultSeconds, 20));
  }

  function advocatusSeconds(ctx, settingKey, configKey, fallback) {
    const cfg = (getPlayData().ADVOCATUS_CONFIG || {})[configKey] || {};
    return toInt(settingsOf(ctx)[settingKey], toInt(cfg.defaultSeconds, fallback));
  }

  function top3VariantOf(ctx) {
    if (ctx && ctx.top3Variant) return ctx.top3Variant;
    const settings = settingsOf(ctx);
    if (settings.modeType === 'quick') return 'quick_vote';
    if (settings.top3Variant) return settings.top3Variant;
    return (getPlayData().TOP3_CONFIG || {}).defaultVariant || 'pool';
  }

  function eoScoringRule(count) {
    const PL = getPlayLogic();
    return typeof PL.getEntwederOderScoringRule === 'function'
      ? PL.getEntwederOderScoringRule(count)
      : null;
  }

  /** Punkte-Zeilen einer Entweder-oder-Staffel. */
  function eoTierItems(rule) {
    if (!rule) return [];
    const items = [`Exakter Treffer: ${pts(rule.exactPoints)}`];
    if (rule.tolerance > 0) {
      const range = rule.tolerancePercent
        ? `±${rule.tolerancePercent} % (±${rule.tolerance})`
        : `±${rule.tolerance}`;
      items.push(`Daneben um höchstens ${range}: ${pts(rule.nearPoints)}`);
    } else {
      items.push('Kein Toleranzpunkt – nur der exakte Treffer zählt.');
    }
    return items;
  }

  /* ===== Inhalte ===== */

  BUILDERS.general = function (ctx) {
    const PD = getPlayData();
    const earlySeconds = Math.round(toInt((PD.ROUND_TIMER_CONFIG || {}).earlyResolveMs, 2000) / 1000);
    return {
      title: 'Allgemeine Regeln',
      summary: 'Gilt für alle Modi und Finales.',
      sections: {
        goal: ['Sammle über alle Runden die meisten Punkte.'],
        flow: [
          `Jede Eingabephase läuft mit dem Runden-Timer (${roundSeconds(ctx)} s), sofern der Modus nichts anderes sagt.`,
          'Eingaben bleiben bis zur Auflösung für alle anderen verborgen.',
          `Haben alle Berechtigten eingeloggt, startet ein ${earlySeconds}-Sekunden-Countdown, danach wird sofort aufgelöst.`,
          'Läuft der Timer ab, zählt die aktuelle Auswahl automatisch (Vorauswahl bzw. Entwurf).',
          'Wer mitten in einer Runde beitritt, spielt ab der nächsten Runde mit.',
        ],
        points: [
          'Nach jeder Runde zeigt die Rundenauswertung, wer wofür wie viele Punkte bekommen hat.',
          'Das Ranking zeigt die Punkte der letzten Runde und ob sich dein Platz verbessert (↑) oder verschlechtert (↓) hat.',
        ],
        minus: ['Minuspunkte gibt es nur dort, wo der Modus sie ausdrücklich nennt (meist für fehlende Abgaben).'],
        special: [
          'Gleich viele Punkte = geteilter Platz (z. B. 1, 1, 3); innerhalb eines Platzes wird alphabetisch sortiert.',
          'Der Host kann die Timer im Regelwerk über „Einstellungen“ ändern – das gilt ab der nächsten Runde.',
          'Wer während eines Spiels die Verbindung verliert oder die Lobby verlässt und wieder beitritt, behält seinen Punktestand.',
          'Solange eine Runde läuft, ist der Reiter „Heute“ gesperrt.',
          'Modus-Typen: Gemischte Rotation, Einzelner Modus oder Quick-Modus (×9 – alle Modi außer Pflichtverteidiger). Das Preset „Schnell“ ist davon unabhängig: 5 Modi × 1 Unterrunde.',
        ],
      },
    };
  };

  BUILDERS.entweder_oder = function (ctx) {
    const count = playerCountOf(ctx);
    const rule = eoScoringRule(count || 1);
    const pointsItems = count
      ? [`Bei ${count} Spielern:`].concat(eoTierItems(rule))
      : [2, 5, 50].map((n) => {
          const tier = eoScoringRule(n);
          return tier ? tier.summaryLabel : '';
        });
    const timeoutPoints = rule ? rule.timeoutPoints : -1;
    return {
      title: formatLabel('entweder_oder', 'Volksentscheid'),
      summary: 'Wähle A oder B und schätze, wie viele aus der Lobby dieselbe Option wählen.',
      sections: {
        goal: ['Treffe die Anzahl der Spieler, die dieselbe Option wählen wie du (dich eingeschlossen).'],
        flow: [
          'Wähle Option A oder Option B.',
          `Schätze, wie viele Spieler insgesamt deine Option wählen (1 bis ${count || 'Spielerzahl'}).`,
          'Einloggen – die Auflösung zeigt die Verteilung und alle Schätzungen.',
        ],
        points: pointsItems.concat(['Option ohne Schätzung eingeloggt: 0 Pkt. (kein Minuspunkt).']),
        minus: [
          `Keine Option gewählt bis Zeitablauf: ${pts(timeoutPoints)} – eine Vorauswahl zählt automatisch.`,
        ],
        special: [
          `Patt: Steht es exakt 50/50 (mind. 2 Stimmen), wird der Diskussionstwist eingeblendet und es folgt eine zweite Abstimmung mit halbem Timer (${pattSeconds(ctx)} s).`,
          'Abstimmen darf, wer in Runde 1 abgestimmt hat; vorausgewählt ist die eigene Wahl. Ohne neue Abgabe bleibt sie bestehen (keine Strafe).',
          'Die Schätzpunkte zählen aus der ersten Abstimmung; die zweite entscheidet nur die angezeigte Mehrheit. Es gibt nur einen Patt-Durchgang.',
        ],
      },
    };
  };

  BUILDERS.bida = function (ctx) {
    const cfg = getPlayData().BIDA_CONFIG || {};
    const verdicts = Array.isArray(cfg.verdicts) ? cfg.verdicts : [];
    const guilty = (verdicts.find((v) => v.id === 'bda') || {}).label || 'Verwerflich';
    const innocent = (verdicts.find((v) => v.id === 'nda') || {}).label || 'Moralisch';
    return {
      title: formatLabel('bida', 'Moralgericht'),
      summary: 'Fälle ein Moralurteil und tippe, wer aus der Lobby genauso handeln würde.',
      sections: {
        goal: ['Liege mit deinem Urteil bei der Mehrheit und errate, auf wen sich die Lobby als „Täter“ einigt.'],
        flow: [
          `Teil 1 – Moralurteil: „${guilty}“ oder „${innocent}“.`,
          'Teil 2 – Wer aus der Lobby würde am ehesten genau so handeln? Selbstwahl ist erlaubt.',
          'Beides auswählen und einloggen.',
        ],
        points: [
          `Urteil wie die Mehrheit: ${pts(cfg.moralMajorityPoints)}`,
          `Urteil endet 50/50: ${pts(cfg.moralTiePoints)} für alle, die abgestimmt haben.`,
          `Täter-Tipp auf den eindeutigen Platz 1: ${pts(cfg.culpritSoloPoints)}`,
          `Täter-Tipp auf einen geteilten Platz 1: ${pts(cfg.culpritSharedPoints)}`,
        ],
        minus: [`Keine vollständige Abgabe bis Zeitablauf: ${pts(cfg.timeoutPoints)}`],
        special: [
          `Patt: Steht das Urteil exakt 50/50 (mind. 2 Stimmen), wird der Diskussionstwist eingeblendet und es folgt eine zweite Abstimmung mit halbem Timer (${pattSeconds(ctx)} s).`,
          'Abstimmen darf, wer in Runde 1 abgestimmt hat; vorausgewählt ist die eigene Wahl. Ohne neue Abgabe bleibt sie bestehen (keine Strafe).',
          'Der Urteilspunkt zählt aus der zweiten Abstimmung (erneutes Patt: alle Abstimmenden bekommen ihn), Täter-Tipp und Timeout-Strafe aus der ersten. Es gibt nur einen Patt-Durchgang.',
        ],
      },
    };
  };

  BUILDERS.nischen_top_3 = function (ctx) {
    const cfg = getPlayData().TOP3_CONFIG || {};
    const variant = top3VariantOf(ctx);
    const variantMeta = (cfg.variants || []).find((v) => v.id === variant);
    const weights = Array.isArray(cfg.groupRankingVoteWeights) ? cfg.groupRankingVoteWeights : [3, 2, 1];
    const podium = Array.isArray(cfg.groupRankingPodiumPoints) ? cfg.groupRankingPodiumPoints : [3, 2, 1];
    const timerItem = `Alle Top-3-Phasen (Eingabe, Raten, Abstimmen) haben den doppelten Runden-Timer: ${top3Seconds(ctx)} s.`;

    const sections = {
      goal: [],
      flow: ['Trage deine persönlichen Plätze 1, 2 und 3 zum Thema ein (3 unterschiedliche Einträge).'],
      points: [],
      minus: [],
      special: [timerItem, 'Läuft der Timer ab, zählt, was du bis dahin eingetragen bzw. gewählt hast.'],
    };

    if (variant === 'group_ranking') {
      sections.goal.push('Lande mit deinen Antworten auf dem Treppchen der Gruppe.');
      sections.flow.push(
        `Danach baut sich jeder aus den fremden Antworten seine Best-of-Top-3 (Gewichtung ${weights.join('/')}); eigene Antworten sind gesperrt.`,
        'Die Antworten mit den meisten Bewertungspunkten kommen aufs Treppchen.'
      );
      sections.points.push(
        `Platz 1: ${pts(podium[0])} · Platz 2: ${pts(podium[1])} · Platz 3: ${pts(podium[2])}`,
        `Platz 3 gibt es erst ab ${toInt(cfg.groupRankingMinPlayersForThirdPlace, 4)} Spielern. Gleichstand = geteilter Platz.`
      );
      sections.minus.push('Keine Minuspunkte.');
    } else if (variant === 'quick_vote') {
      sections.goal.push('Sammle mit deinen Antworten die meisten Stimmen.');
      sections.flow.push('Danach werden alle Antworten anonym gemischt und jeder wählt die 3 besten.');
      sections.points.push(
        `Meiste Stimmen: ${pts(cfg.quickVoteFirstPoints)}`,
        `Zweitmeiste Stimmen: ${pts(cfg.quickVoteSecondPoints)}`
      );
      sections.minus.push(`Nicht abgestimmt bis Zeitablauf: ${pts(-1)}`);
    } else {
      sections.goal.push('Errate die Top 3 der Person im Spotlight – oder sag als Spotlight-Person voraus, wer dich am besten kennt.');
      sections.flow.push(
        'Eine Person wird zufällig ins Spotlight gelost; alle anderen raten ihre Top 3.',
        `Mini-Aufgabe der Spotlight-Person: Tippe, wer beim Raten die meisten Punkte holt.`
      );
      if (variant === 'freetext') {
        sections.flow.push('Geraten wird per Freitext; die Spotlight-Person gibt sinngemäße Treffer frei.');
      } else {
        sections.flow.push('Geraten wird per Auswahl aus einem gemischten Pool der echten Gruppen-Antworten.');
      }
      sections.points.push(
        `Volltreffer (Inhalt + Platz): ${pts(cfg.pointsExactPos)}`,
        `Richtiger Inhalt, falscher Platz: ${pts(cfg.pointsWrongPos)}`,
        `Mini-Aufgabe richtig (Person liegt auf Platz 1 der Rater, mit mehr als 0 Pkt.; Gleichstand zählt): ${pts(cfg.pointsMiniTask)}`,
        'Block-Wertung am Ende des Blocks: Platz 1 = +6 · Platz 2 = +4 · Platz 3 = +2 · Rest = +1 (Olympia-Regel).'
      );
      sections.minus.push('Keine Minuspunkte, auch nicht bei Timeout.');
    }
    sections.special.push(
      `Variante: ${variantMeta ? variantMeta.label : 'Quick-Abstimmung'}${variantMeta && variantMeta.description ? ` – ${variantMeta.description}` : ''}`
    );
    if (variant !== 'group_ranking' && variant !== 'quick_vote') {
      sections.special.push('Mindestens 2 Spieler nötig.');
    }

    return {
      title: formatLabel('nischen_top_3', 'Kulturgut'),
      summary:
        variant === 'group_ranking' || variant === 'quick_vote'
          ? 'Alle nennen ihre Top 3 – danach kürt die Gruppe die besten Antworten.'
          : 'Alle nennen ihre Top 3 – danach rät die Gruppe die Liste einer ausgelosten Person.',
      sections,
    };
  };

  BUILDERS.grenze_ziehen = function () {
    const cfg = getPlayData().GRENZE_CONFIG || {};
    return {
      title: formatLabel('grenze_ziehen', 'Grenzkontrolle'),
      summary: 'Nenne deine persönliche Grenze und schätze den Durchschnitt der Gruppe.',
      sections: {
        goal: ['Schätze den Gruppendurchschnitt aller Grenzen möglichst genau.'],
        flow: [
          'Skala 1 (Kreis ●): Wo ziehst du persönlich die Grenze?',
          'Skala 2 (Raute ◆): Wo landet der Durchschnitt der Gruppe (inkl. dir)?',
          'Einloggen – die Auflösung zeigt erst alle Grenzen und den Durchschnitt, dann die Tipps.',
        ],
        points: [
          `Platz 1 (nächster Tipp am Durchschnitt): ${pts(cfg.firstPlacePoints || 3)}`,
          `Platz 2: ${pts(cfg.secondPlacePoints || 2)}`,
          `Platz 3 (ab ${cfg.minPlayersForThirdPlace || 5} Spielern): ${pts(cfg.thirdPlacePoints || 1)}`,
        ],
        minus: ['Keine Minuspunkte – bei Timeout zählen die aktuellen Reglerstellungen.'],
        special: [
          'Olympia-Regel: Teilen sich mehrere Platz 1, entfällt Platz 2; teilen sich mehrere Platz 2, entfällt Platz 3.',
          'Fehlende Werte zählen nicht für den Durchschnitt.',
        ],
      },
    };
  };

  BUILDERS.advocatus_diaboli = function (ctx) {
    const cfg = getPlayData().ADVOCATUS_CONFIG || {};
    const scale = Array.isArray(cfg.ratingScale) ? cfg.ratingScale : [];
    const prep = advocatusSeconds(ctx, 'advocatusPrepSeconds', 'prepTimer', 20);
    const speech = advocatusSeconds(ctx, 'advocatusSpeechSeconds', 'speechTimer', 60);
    const vote = advocatusSeconds(ctx, 'advocatusVoteSeconds', 'voteTimer', 20);
    return {
      title: formatLabel('advocatus_diaboli', 'Pflichtverteidiger'),
      summary: 'Verteidige eine herrlich absurde These so kreativ und lustig wie möglich.',
      sections: {
        goal: ['Überzeuge die Runde mit dem unterhaltsamsten Plädoyer.'],
        flow: [
          'Jeder ist einmal Redner und bekommt eine eigene These, die zunächst nur er sieht.',
          `Vorbereitung: ${prep} s. Wähle dabei geheim, ob die These für dich einen „Wahren Kern“ hat oder „Kompletter Quatsch“ ist.`,
          `Plädoyer: ${speech} s. Mit „Fertig“ kannst du früher beenden.`,
          `Danach bewerten alle anderen das Plädoyer geheim mit 0, 1, 3 oder 5 Punkten und tippen „Wahrer Kern“ vs. „Quatsch“ (${vote} s).`,
        ],
        points: [
          'Du bekommst den Durchschnitt der Bewertungen, kaufmännisch gerundet (ab ,5 aufgerundet).',
          scale.length
            ? `Skala: ${scale.map((s) => `${toInt(s.value, 0)} = ${s.label}`).join(' · ')}`
            : '',
          `Wahrer-Kern-Detektiv (am Block-Ende): Platz 1 bekommt ${pts(cfg.detectiveFirstPoints || 2)}, Platz 2 bekommt ${pts(cfg.detectiveSecondPoints || 1)} (mind. 1 Treffer).`,
        ],
        minus: ['Keine Minuspunkte. Wer nicht rechtzeitig bewertet, zählt nicht im Durchschnitt.'],
        special: [
          'Der Host kann Vorbereitung und Plädoyer ebenfalls beenden (falls der Redner nicht reagiert).',
          'Verlässt der Redner die Lobby während Vorbereitung oder Plädoyer, endet sein Zug ohne Bewertung (0 Punkte).',
          'Nicht Teil des Quick-Modus.',
        ],
      },
    };
  };

  BUILDERS.overrated_underrated = function (ctx) {
    const cfg = getPlayData().OVERRATED_CONFIG || {};
    const camps = (cfg.camps || []).map((c) => c.label).join(', ') || 'Underrated, Properly Rated, Overrated';
    return {
      title: formatLabel('overrated_underrated', 'Gütesiegel'),
      summary: 'Ordne einen Begriff ein: Underrated, Properly Rated oder Overrated.',
      sections: {
        goal: ['Lande im Mehrheitslager – oder überzeuge als Rebell die Jury.'],
        flow: [
          `Hauptabstimmung: Wähle dein Lager (${camps}).`,
          `Gibt es Minderheitslager, wählt jedes einen Sprecher (${toInt(cfg.speakerVoteSeconds, 10)} s; bei Gleichstand oder Timeout lost das System).`,
          `Der Sprecher hält ein Plädoyer (${pleaSeconds(ctx)} s), danach stimmt die Jury ab (${toInt(cfg.juryVoteSeconds, 15)} s) – je nach Verteilung auch eine Stichwahl.`,
          'Das Plädoyer startet, sobald die Mehrheit „Los geht’s“ drückt oder der Host startet. Mit „Fertig“ beenden Sprecher oder Host es früher.',
        ],
        points: [
          `Alle einer Meinung: ${pts(1)} für alle.`,
          `Im Mehrheitslager (auch geteilte Mehrheit): ${pts(1)}`,
          `Rebellenbonus: ${pts(2)} für das Minderheitslager, wenn strikt über 50 % der Jury „Ja“ sagen.`,
          `Gleichstand Underrated vs. Overrated: Die Properly-Rated-Spieler entscheiden. Ursprüngliche Wähler der Gewinnerseite ${pts(2)}, Wechsler dorthin ${pts(1)}; bleibt es 50/50, ${pts(1)} für alle.`,
          `Reines 2er-Patt: Nach beiden Plädoyers Stichwahl, die Gewinnerseite bekommt ${pts(1)}`,
          `3er-Patt: Jeder wählt eines der beiden anderen Lager, das Gewinnerlager bekommt ${pts(1)} (erneuter Gleichstand: alle Erstplatzierten).`,
        ],
        minus: [`Keine Stimme in der Hauptabstimmung: ${pts(-1)}`],
        special: [
          'In der 2er-Patt-Stichwahl bleiben die Sprecher auf ihrer Seite (außer bei 1 gegen 1); wer nicht abstimmt, bleibt ebenfalls.',
          'Verlässt der Sprecher das Spiel, endet sein Plädoyer sofort und es geht normal weiter.',
          'Im All-In-Finale zählt nur die Hauptabstimmung (ohne Plädoyer und Jury).',
        ],
      },
    };
  };

  BUILDERS.doppelgaenger = function () {
    const cfg = getPlayData().DOPPELGAENGER_CONFIG || {};
    return {
      title: formatLabel('doppelgaenger', 'Identitätsdiebstahl'),
      summary: 'Erkenne die echte Antwort der Zielperson zwischen lauter Fälschungen.',
      sections: {
        goal: ['Finde die echte Antwort – oder täusche die anderen mit deiner Fälschung.'],
        flow: [
          'Eine Zielperson beantwortet die Frage ehrlich, alle anderen schreiben eine glaubwürdige Fälschung.',
          `Gleicht eine Fälschung der echten Antwort, wird nachgebessert (${toInt(cfg.repairTimerSeconds, 15)} s).`,
          'Anonyme Abstimmung: Tippe auf die echte Antwort. Die Zielperson stimmt nicht ab; die eigene Fälschung ist gesperrt.',
        ],
        points: [
          `Echte Antwort erraten: ${pts(cfg.guessRealPoints)}`,
          `Pro getäuschtem Mitspieler: ${pts(cfg.foolPerPlayerPoints)}`,
          `Zielperson: ${pts(cfg.targetPerRecognizerPoints)} für jeden, der sie erkennt.`,
          `Höchstens ${pts(cfg.maxRoundPoints)} Block-Punkte pro Unterrunde.`,
          'Block-Wertung am Ende des Blocks: Platz 1 = +6 · Platz 2 = +4 · Platz 3 = +2 · Rest = +1 (Olympia-Regel).',
        ],
        minus: ['Keine Minuspunkte – bei Timeout zählt der aktuelle Entwurf.'],
        special: ['Gleiche Fälschungen werden zusammengelegt; alle Urheber bekommen die Täuschungspunkte.'],
      },
    };
  };

  BUILDERS.match_me = function () {
    const cfg = getPlayData().MATCH_ME_CONFIG || {};
    const steps = Array.isArray(cfg.stagePoints) ? cfg.stagePoints : [1, 2, 3];
    return {
      title: formatLabel('match_me', 'Ein Gedanke'),
      summary: 'Triff mit deiner Antwort mindestens eine weitere Person – drei Stufen lang.',
      sections: {
        goal: ['Überstehe alle 3 Stufen, indem du jedes Mal mit mindestens einer anderen aktiven Person dieselbe Antwort gibst.'],
        flow: [
          '3 Stufen: Leicht, Mittel, Schwer.',
          'Gib deine Antwort ein – kleine Tippfehler und Umlaute zählen trotzdem als Match.',
          'Ohne Match scheidest du aus und wettest in den folgenden Stufen als Zuschauer, ob mindestens 1 Match entsteht.',
        ],
        points: [
          `Stufe überstanden: ${steps.map((p, i) => `Stufe ${i + 1} ${pts(p)}`).join(' · ')}`,
          `Zuschauer-Wette richtig: ${pts(cfg.spectatorBetPoints)}`,
          `Höchstens ${pts(cfg.maxRoundPoints)} Block-Punkte pro Unterrunde.`,
          'Block-Wertung am Ende des Blocks: Platz 1 = +6 · Platz 2 = +4 · Platz 3 = +2 · Rest = +1 (Olympia-Regel).',
        ],
        minus: ['Keine Minuspunkte – bei Timeout zählt der aktuelle Entwurf.'],
        special: ['Bleiben nach einer Stufe weniger als 2 Spieler übrig, endet der Durchlauf; Zuschauer mit Tipp „Nein“ bekommen ihren Wettpunkt.'],
      },
    };
  };

  BUILDERS.beste_antwort = function () {
    const cfg = getPlayData().BESTE_ANTWORT_CONFIG || {};
    const podium = Array.isArray(cfg.podiumPoints) ? cfg.podiumPoints : [3, 2, 1];
    return {
      title: formatLabel('beste_antwort', 'Wortgefecht'),
      summary: 'Schreibe die schlagfertigste Antwort und bewerte die der anderen.',
      sections: {
        goal: ['Lande mit deiner Antwort auf dem Treppchen.'],
        flow: [
          'Alle schreiben eine witzige oder schlagfertige Antwort auf denselben Prompt.',
          `Live-Showcase: Jede Antwort wird anonym gezeigt und bewertet (${toInt(cfg.showcaseTimerSeconds, 10)} s je Antwort): 👍 +1 · 😐 0 (Standard) · 👎 −1.`,
          'Deine eigene Antwort kannst du nicht bewerten.',
        ],
        points: [
          `Platz 1: ${pts(podium[0])} · Platz 2: ${pts(podium[1])} · Platz 3: ${pts(podium[2])} (nach Durchschnitt der Bewertungen).`,
          `Platz 3 gibt es erst ab ${toInt(cfg.minPlayersForThirdPlace, 4)} Spielern. Gleichstand = geteilter Platz.`,
        ],
        minus: [
          `Hater-Strafe ${pts(cfg.haterPenaltyPoints)} (ab ${toInt(cfg.minPlayersForAntiTroll, 4)} Spielern): wer alle fremden Antworten negativ bewertet oder deutlich unter dem Gruppen-Median bewertet. Diese Bewertungen werden annulliert.`,
        ],
        special: ['Wer keine Antwort abgibt, wird im Showcase ausgelassen (keine Minuspunkte).'],
      },
    };
  };

  BUILDERS.skalen_ranking = function () {
    const cfg = getPlayData().SKALEN_RANKING_CONFIG || {};
    const min = toInt(cfg.scaleMin, 1);
    const max = toInt(cfg.scaleMax, 10);
    return {
      title: formatLabel('skalen_ranking', 'Eichamt'),
      summary: 'Schreibe eine Antwort passend zu deiner Zahl und sortiere danach alle Antworten.',
      sections: {
        goal: ['Sortiere die Antworten der anderen in die richtige Reihenfolge.'],
        flow: [
          `Jeder bekommt eine eigene Zahl von ${min} bis ${max} und schreibt eine passende Antwort zum Thema – ohne die Zahl zu nennen.`,
          'Danach sortiert jeder alle Antworten aufsteigend; die eigene Karte liegt als Anker fest.',
        ],
        points: [
          'Es zählen nur fremde Antworten.',
          `100 % richtig: ${pts(cfg.points100Pct)} · ab 70 %: ${pts(cfg.points70Pct)} · ab 50 %: ${pts(cfg.points50Pct)}`,
          'Bei 3–4 Spielern zählt auch höchstens 1 Tausch daneben als ab 70 %.',
        ],
        minus: [
          `Troll-Strafe ${pts(cfg.trollPenaltyPoints)} (ab ${toInt(cfg.minPlayersForAntiTroll, 4)} Spielern): Alle anderen platzieren deine Antwort falsch, im Schnitt mindestens ${toInt(cfg.minAvgDeviationForAntiTroll, 2)} Plätze daneben.`,
        ],
        special: [
          `Höchstens ${toInt(cfg.maxPlayers, 10)} Spieler.`,
          'Keine Antwort oder Timeout: 0 Pkt., kein Minuspunkt. Es braucht mindestens 2 Antworten.',
        ],
      },
    };
  };

  BUILDERS.finale_all_in = function (ctx) {
    const PD = getPlayData();
    const PL = getPlayLogic();
    const cfg = (PD.FINALE_CONFIG || {}).allIn || {};
    const formatId = ctx && ctx.allInFormatId;
    const threshold =
      formatId && typeof PL.getAllInThreshold === 'function'
        ? PL.getAllInThreshold(formatId, {
            playerCount: playerCountOf(ctx) || 1,
            top3Variant: top3VariantOf(ctx),
          })
        : null;
    return {
      title: 'Finale · All-In Wette',
      summary: 'Vor der letzten Runde setzt jeder Punkte auf den eigenen Erfolg.',
      sections: {
        goal: ['Setze klug auf deinen Erfolg in der letzten Runde.'],
        flow: [
          `Vor der letzten Runde setzt jeder einen Einsatz (${toInt(cfg.wagerTimerSeconds, 20)} s). Der Modus der Finalrunde ist schon bekannt, die Karte noch verdeckt.`,
          'Danach wird die Finalrunde ganz normal gespielt.',
          threshold
            ? `Schwelle ${threshold.label}: ${threshold.detail}`
            : 'Bestanden ist, wer in der Finalrunde die Schwelle des Modus erreicht (meist ≥ 1 Punkt).',
        ],
        points: [
          'Bestanden: normale Rundenpunkte plus Einsatz obendrauf.',
          'Einsatz höchstens so hoch wie dein Punktestand.',
          `Comeback: Mit 0 oder weniger Punkten darfst du bis zu ${toInt(cfg.comebackMaxWager, 2)} Pkt. setzen.`,
        ],
        minus: ['Nicht bestanden: der Einsatz wird abgezogen.', 'Kein Einsatz bis Zeitablauf: Einsatz 0.'],
        special: [],
      },
    };
  };

  BUILDERS.finale_risk_ladder = function () {
    const cfg = (getPlayData().FINALE_CONFIG || {}).riskLadder || {};
    const pot = Array.isArray(cfg.potSteps) ? cfg.potSteps : [2, 4, 6];
    return {
      title: 'Finale · Risiko-Leiter',
      summary: `${toInt(cfg.totalStages, 3)} Stufen Push-Your-Luck nach der letzten Runde.`,
      sections: {
        goal: ['Klettere so weit wie möglich – aber sichere rechtzeitig deinen Pot.'],
        flow: [
          `Jede Stufe ist eine schnelle Karte (${toInt(cfg.stageTimerSeconds, 30)} s). Weiter kommt, wer bei der Mehrheit liegt (bei Grenze: nah am Durchschnitt); bei 50/50 kommen alle weiter.`,
          `Nach einer geschafften Stufe entscheidet jeder (${toInt(cfg.decisionTimerSeconds, 10)} s): Punkte sichern oder weiterzocken. Timeout = Sichern.`,
          `Sind nur noch 2 Spieler dabei und uneinig, folgt ein 2er-Showdown: je ${toInt(cfg.showdownPleaSeconds, 30)} s Plädoyer, dann wählt die Jury (alle Ausgeschiedenen und Gesicherten, ${toInt(cfg.showdownJurySeconds, 15)} s), wer weiterkommt.`,
        ],
        points: [
          `Pot je Stufe: ${pot.map((p, i) => `Stufe ${i + 1} ${pts(p)}`).join(' · ')}`,
          'Gesichert = der aktuelle Pot gehört dir.',
          'Mut-Bonus: Zockt nur eine Person weiter, bekommt sie den nächsten Pot sofort.',
        ],
        minus: ['Wer in einer Stufe ausscheidet, verliert den ungesicherten Pot (0 Pkt.).'],
        special: ['Kein Patt-Twist in den Stufen.'],
      },
    };
  };

  BUILDERS.finale_grand_duel = function () {
    const cfg = (getPlayData().FINALE_CONFIG || {}).grandDuel || {};
    return {
      title: 'Finale · Das Große Duell',
      summary: 'Die Top 2 des Rankings treten in einem Debatten-Showdown gegeneinander an.',
      sections: {
        goal: ['Gewinne das Duell um Platz 1.'],
        flow: [
          'Die beiden Erstplatzierten bekommen je eine Seite einer 50/50-Streitfrage.',
          `Je ${toInt(cfg.prepSeconds, 15)} s Vorbereitung und ${toInt(cfg.pleaSeconds, 45)} s Plädoyer.`,
          `Danach stimmen alle übrigen Spieler als Jury ab (${toInt(cfg.juryVoteSeconds, 20)} s).`,
        ],
        points: [
          `Sieger: ${pts(cfg.winnerPoints)} – mindestens aber so viele, dass er danach vor dem Verlierer liegt.`,
          'Verlierer: 0 Pkt.',
          `Jury-Patt oder keine Stimmen: beide ${pts(cfg.tiePoints)} (die Reihenfolge bleibt).`,
        ],
        minus: [],
        special: [
          'Die Jury bekommt keine Punkte – es geht nur um Platz 1 und 2. Ab Platz 3 ändert sich nichts.',
          'Verlässt ein Duellant das Spiel, gewinnt der andere das Duell.',
          'Direkt danach folgt der Endscreen.',
        ],
      },
    };
  };

  /* ===== TEAM-MODUS (3. GRUNDMODUS) ===== */

  BUILDERS.bieten_liefern = function () {
    return {
      title: 'Auktionshaus',
      summary: 'Mein-Mann-kann-Prinzip im Team: Bietet reihum auf euer eigenes Team und liefert danach unter Zeitdruck.',
      sections: {
        goal: [
          'Schätzt die Stärke eures Teams richtig ein und sammelt bei 2 Teams zuerst 10 Punkte (bei 3 Teams das Top-2-Finale nach 9 Runden gewinnen).',
        ],
        flow: [
          'Pro Runde rotiert 1 Bieter pro Team – nur die Bieter sehen die geheime Challenge.',
          'Reihum bieten (10 s pro Gebot) oder passen; bei Schätzfragen wird von 50 % runter auf 0 % Abweichung geboten.',
          'Nach 5–10 s Lese-Puffer spielt das Höchstbietende Team: Gegner & Bieter haken mündliche Begriffe live über Checkliste + Suchleiste ab (inkl. Pause & Nachbuchungs-Buzzer).',
        ],
        points: [
          'Höchstbietendes Team schafft Challenge: +2 Pkt.',
          'Challenge gescheitert (alle Gegner): +1 Pkt.',
        ],
        minus: [],
        special: [
          'Bieter setzt normalerweise aus; bei ungleichen Teamgrößen (z. B. 3 vs. 2) spielt im kleineren Team der Bieter mit.',
          'Bei 3 Teams entscheidet bei Patt eine Tiebreaker-Schätzfrage. Das Top-2-Finale läuft als Alles-oder-Nichts Ping-Pong-Duell inkl. Nachzieh-Regel für den Vorsprung von Platz 1.',
        ],
      },
    };
  };

  BUILDERS.funkkontakt = function () {
    return {
      title: 'Halbwissen',
      summary: 'Asymmetrische Team-Rätsel mit 3 verteilten Fragmenten für 2–3 Personen pro Team – nur durch Reden lösbar!',
      sections: {
        goal: [
          'Löst verteilte Code-, Matrix-, Logik- und Labyrinth-Rätsel schneller als die Gegner – oder blufft sie rechtzeitig aus.',
        ],
        flow: [
          'Jedes Rätsel besteht aus 3 getrennten Fragmenten (2er-Teams rotieren 1 vs. 2 Fragmente). Alle Teams starten gleichzeitig.',
          'Echte Lösung löst einen 30-Sek.-Countdown für alle Gegner aus.',
          'Nach Ablauf der Richtzeit schaltet sich der begrenzte Bluff-Button frei und startet denselben 30-Sek.-Countdown (ohne eigene Einlog-Chance).',
        ],
        points: [
          'Allein gelöst / erfolgreicher Bluff (2 Teams): +2 Pkt.',
          'Gegner löst noch in den 30 s (Echt-Solve-Modus): +1 Pkt.',
          'Bluff in 30 s durch Gegner gekontert (Gegner): +2 Pkt.',
          '3+ Teams abgestuft: 1. Platz +3, 2. Platz +2, 3. Platz +1 Pkt.',
        ],
        minus: [
          '1. falsche Antwort: 20 s Anti-Spam-Sperre; 2. Fehler: Team für die Runde raus.',
        ],
        special: [
          'Finale der Top 2: Die „3-Stufen-Bombe“ (3 Rätsel direkt nacheinander, ohne Bluff). Vorsprung zählt als 5 s/Punkt-Countdown am Ende!',
        ],
      },
    };
  };

  BUILDERS.chip_ranking = function () {
    return {
      title: 'Wettbüro',
      summary: 'Poker meets Skill-Mini-Games für genau 3 Teams: Tippt eure Platzierung geheim mit Chips und beweist euch direkt am Tisch.',
      sections: {
        goal: [
          'Vermehrt eure 10 Start-Chips über geschickte Platzierungswetten und gewinnt das abschließende „Chips = Versuche“-Finale.',
        ],
        flow: [
          'Pro Runde rotiert 1 Bieter pro Team und setzt verdeckt seine Platzierung (1./2./3.) + Chip-Einsatz.',
          'Danach erscheinen alle Chip-Stapel samt „?“-Karten sichtbar auf dem Pokertisch, bevor alle gleichzeitig das objektive Mini-Game spielen.',
          'Beim Showdown decken sich Ranking (inkl. Millisekunden-Tiebreaker) und die „?“-Karten nacheinander auf.',
        ],
        points: [
          'Richtig getippt & bestplatziert unter allen Richtig-Tippern: Verdoppelt gesetzte Chips!',
          'Ebenfalls richtig getippt (schlechter platziert): 0 Gewinn (Einsatz bleibt sicher).',
        ],
        minus: [
          'Falsch getippt: Gesetzte Chips verloren.',
        ],
        special: [
          '0-Chip-Comeback-Regel: Mit 0 Chips erhält jedes Team jede Runde 1 Comeback-Chip.',
          'Das Finale richtet sich nach den Gesamt-Chips im Spiel (viele Chips -> Präzisions-Stopper/Geo-Dart; wenige Chips -> Scharfschütze/Tresor-Knacker) und gibt 1 Versuch je Chip!',
        ],
      },
    };
  };

  /* ===== COOP-MODUS (DUO / 2ER-TEAMS) ===== */

  BUILDERS.duo_wer_eher = function () {
    return {
      title: 'Täterprofil',
      summary: 'Alltags-Macken, Skills & Stärken im Duo: beide tippen geheim auf eine von genau 2 Personen.',
      sections: {
        goal: ['Stimmt im Duo überein, auf wen die Aussage eher zutrifft.'],
        flow: [
          'Alle Duos spielen gleichzeitig dieselbe moralfreie Frage.',
          'Es gibt nur genau 2 Optionen: Partner A oder Partner B.',
          'Bei der Auflösung stehen Partner A immer links und Partner B immer rechts – die Blöcke nehmen Farbe & Name der gewählten Person an.',
        ],
        points: ['Match im Duo: +2 Pkt.'],
        minus: [],
        special: ['Kein Punktabzug bei fehlender Abgabe – Entwürfe werden bei Zeitablauf automatisch eingeloggt.'],
      },
    };
  };

  BUILDERS.duo_partner_quiz = function () {
    return {
      title: 'Personalakte',
      summary: 'Einer gibt die echte Antwort über sich, der Partner rät gleichzeitig – beim Rollenwechsel gibt es immer eine neue Frage.',
      sections: {
        goal: ['Errate die echte Antwort deines Partners so genau wie möglich.'],
        flow: [
          'In Unterrunde 1 steht Partner A im Fokus und tippt seine echte Antwort, Partner B rät.',
          'Nach der Auflösung könnt ihr euch direkt austauschen – in Unterrunde 2 wechselt der Fokus auf Partner B mit einer brandneuen Frage.',
        ],
        points: ['Treffer im Duo: +2 Pkt.'],
        minus: [],
        special: [
          'Exakte Treffer zählen automatisch. Bei Synonymen oder Tippfehlern kann der Host mit 1 Klick „Zählt (+2)“ bestätigen oder bei Uneinigkeit die Gruppe abstimmen lassen.',
        ],
      },
    };
  };

  BUILDERS.duo_gedankenlesen = function () {
    return {
      title: 'Zufallstreffer',
      summary: '3-Stufen-Annäherung im Duo: Findet über bis zu 3 Stufen geheim denselben Begriff!',
      sections: {
        goal: ['Nennt im Duo dasselbe Wort – je früher ihr euch trefft, desto mehr Punkte gibt es.'],
        flow: [
          'Stufe 1: Beide tippen geheim eine erste Assoziation zum Startbegriff (+3 Pkt.).',
          'Bei Abweichung seht ihr eure beiden Wörter als Kontext und gebt in Stufe 2 ein neues verbindendes Wort ein (+2 Pkt.).',
          'Klappt es erst in Stufe 3, gibt es noch +1 Pkt.',
        ],
        points: [
          'Treffer in Stufe 1: +3 Pkt.',
          'Treffer in Stufe 2: +2 Pkt.',
          'Treffer in Stufe 3: +1 Pkt.',
        ],
        minus: [],
        special: [
          'Anti-Cheese-Filter: Der Startbegriff, bereits genutzte Wörter und billige Abwandlungen/Kürzungen sind gesperrt.',
        ],
      },
    };
  };

  BUILDERS.duo_arbeitsteilung = function () {
    return {
      title: 'Zuständigkeit',
      summary: 'Ein Szenario, zwei Rollen – wählt geheim eure eigene Aufgabe, ohne etwas doppelt zu belegen!',
      sections: {
        goal: ['Ergänzt euch im Duo perfekt, indem jeder eine andere der beiden Rollen übernimmt.'],
        flow: [
          'Ihr seht ein Szenario mit Rolle A und Rolle B.',
          'Beide wählen geheim, welche Rolle sie selbst übernehmen.',
          'Bei der Auflösung gibt es Punkte nur dann, wenn beide Rollen genau einmal besetzt sind.',
        ],
        points: ['Perfekte Aufteilung (A + B): +2 Pkt.'],
        minus: [],
        special: ['Der direkte Gegen-Twist zu „Täterprofil“ – hier zählt Ergänzung statt Gleichklang!'],
      },
    };
  };

  /**
   * Liefert die Regeln für eine Regel-Id.
   * Unbekannte Ids liefern einen neutralen Platzhalter (nie null), damit die
   * Oberfläche immer etwas anzeigen kann.
   */
  function getRules(ruleId, ctx) {
    const id = String(ruleId || 'general');
    const builder = BUILDERS[id];
    const raw = builder
      ? builder(ctx || {})
      : { title: formatLabel(id, id), summary: mechanicHint(id), sections: {} };
    const sections = SECTION_ORDER.map((key) => {
      const items = (raw.sections && raw.sections[key]) || [];
      return { key, title: SECTION_TITLES[key], items: items.filter(Boolean).map(String) };
    }).filter((section) => section.items.length > 0);
    return {
      id,
      title: raw.title || formatLabel(id, id),
      summary: raw.summary || mechanicHint(id),
      sections,
    };
  }

  function listRuleIds() {
    return Object.keys(BUILDERS);
  }

  /**
   * Einheitliches Markup für ein Regelblatt. Wird von der Regelwerk-Spalte,
   * dem Regeln-Tab und dem Info-i verwendet.
   * @param {ReturnType<typeof getRules>} rules
   * @param {{ headingLevel?: number, compact?: boolean }} [opts]
   */
  function renderRulesHtml(rules, opts) {
    const options = opts || {};
    const level = Math.min(6, Math.max(2, Number(options.headingLevel) || 3));
    const sub = Math.min(6, level + 1);
    // Punkte-Zeilen der Form „Wofür: +3 Pkt.“ zeigen die Zahl als Punkte-Chip vorn (wie in der Anleitung des Systems).
    const itemHtml = (section, item) => {
      const hit =
        section.key === 'points' || section.key === 'minus'
          ? /^(.+?):\s*([+−-]?\d+) Pkt\.$/.exec(item)
          : null;
      if (!hit) return `<li>${escapeHtml(item)}</li>`;
      const minus = /^[−-]/.test(hit[2]);
      return `<li class="rules-sheet__points"><span class="chip${minus ? ' chip--minus' : ''}">${escapeHtml(hit[2])}</span><span>${escapeHtml(hit[1])}</span></li>`;
    };
    // Abschnitte wie in der Anleitung des Mockups (.regel): Ablauf nummeriert, Punkte als
    // Chip-Liste, Besonderheiten im gestrichelten Kasten.
    const sectionsHtml = rules.sections
      .map((section) => {
        const isFlow = section.key === 'flow';
        const isPoints = section.key === 'points' || section.key === 'minus';
        const tag = isFlow ? 'ol' : 'ul';
        const klasse = `rules-sheet__section regel${section.key === 'special' ? ' regel--kasten' : ''}`;
        return `
          <section class="${klasse}" data-rules-section="${section.key}">
            <h${sub} class="rules-sheet__section-title etikett">${escapeHtml(section.title)}</h${sub}>
            <${tag} class="rules-sheet__list${isPoints ? ' regel__punkte' : ''}">
              ${section.items.map((item) => itemHtml(section, item)).join('')}
            </${tag}>
          </section>
        `;
      })
      .join('');
    // Kartenfarbe mit Zeichen des Modus (Designsystem: window.IMPULS_TEILE / IMPULS_ZEICHEN)
    const zeichen = root.IMPULS_ZEICHEN || {};
    const modus = (root.IMPULS_TEILE && root.IMPULS_TEILE.MODUS) || {};
    const finaleZeichen = { finale_all_in: 'allin', finale_risk_ladder: 'leiter', finale_grand_duel: 'duell' };
    const zeichenName = modus[rules.id] ? modus[rules.id].z : finaleZeichen[rules.id] || 'schachtel';
    const farbeHtml = zeichen[zeichenName]
      ? `<span class="rules-sheet__farbe" aria-hidden="true">${zeichen[zeichenName]}</span>`
      : '';
    return `
      <article class="rules-sheet${options.compact ? ' is-compact' : ''}" data-rules-id="${escapeHtml(rules.id)}" data-mode="${escapeHtml(rules.id)}">
        ${
          options.ohneKopf
            ? ''
            : `<header class="rules-sheet__head">
          ${farbeHtml}
          <h${level} class="rules-sheet__title">${escapeHtml(rules.title)}</h${level}>
          ${rules.summary ? `<p class="rules-sheet__summary">${escapeHtml(rules.summary)}</p>` : ''}
        </header>`
        }
        ${sectionsHtml}
      </article>
    `;
  }

  App.Rules = {
    SECTION_TITLES,
    SECTION_ORDER,
    getRules,
    listRuleIds,
    renderRulesHtml,
    /** Nur für Erweiterungen/Tests: interne Builder-Tabelle. */
    _builders: BUILDERS,
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
