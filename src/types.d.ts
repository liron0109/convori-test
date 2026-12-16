/**
 * Datenmodell & Schema-Definitionen für den Hauptreiter „Heute“
 * (Funktionales Gerüst ohne echte inhaltliche Texte).
 */

export type DayContextId =
  | 'unterwegs_pendeln'
  | 'uni_arbeit'
  | 'mit_freunden'
  | 'zuhause_ruhig';

export interface DayContextOption {
  id: DayContextId;
  label: string;
}

export type SocialLevelId = 'unbekannte' | 'bekannte' | 'beste_freunde';

export interface ConversationStarterItem {
  id: string;
  socialLevel: SocialLevelId;
  socialLevelLabel: string;
  /** Platzhalter für eine kurze Einstiegsbrücke */
  bridgePlaceholder: string;
  /** Platzhalter für die offene Hauptfrage */
  mainQuestionPlaceholder: string;
  /** Platzhalter für eine optionale Anschlussfrage (aufklappbar) */
  followUpQuestionPlaceholder: string;
}

export interface DailyRadarItem {
  id: string;
  /** Platzhalter für einen Titel */
  titlePlaceholder: string;
  /** Platzhalter für einen alltäglichen Beobachtungsfokus */
  observationFocusPlaceholder: string;
  /** Platzhalter für einen passenden Gesprächs-Aufhänger */
  conversationHookPlaceholder: string;
}

export interface OnThisDayItem {
  id: string;
  /** Kalendermonat (1-12) */
  month: number;
  /** Kalendertag (1-31) */
  day: number;
  /** Formatiertes Datum (z. B. "03.12.") */
  formattedDate: string;
  /** Platzhalter für die Jahreszahl */
  yearPlaceholder: string;
  /** Platzhalter für das historische/popkulturelle Ereignis */
  eventPlaceholder: string;
  /** Platzhalter für eine daran anknüpfende Gesprächsfrage */
  questionPlaceholder: string;
}

export type OverLevelNumber = 1 | 2 | 3;
export type SubLevelNumber = 1 | 2 | 3 | 4 | 5;

export interface LevelProgressState {
  /** 1..3 */
  overLevel: OverLevelNumber;
  /** 1..5 */
  subLevel: SubLevelNumber;
  /** Fortschritt innerhalb der aktuellen Unter-Stufe */
  progressInSubLevel: number;
  /** Benötigte Schritte pro Unter-Stufe */
  stepsPerSubLevel: number;
  /** Kumulierter Gesamt-Fortschritt (+1 pro abgeschlossenem Check-in) */
  totalProgress: number;
  /** Zähler für Mut-Badges */
  courageBadges: number;
  /** Aktuelle Serie in Tagen (bleibt bei "Keine Gelegenheit gehabt" erhalten) */
  streak: number;
}

export type ChallengeCheckInOutcome =
  | 'completed'
  | 'completed_uncomfortable'
  | 'no_opportunity';

export interface DailyChallengeItem {
  id: string;
  overLevel: OverLevelNumber;
  subLevel: SubLevelNumber;
  dayContext: DayContextId;
  /** Platzhalter für den Titel der Challenge */
  titlePlaceholder: string;
  /** Platzhalter für die konkrete Aufgabenbeschreibung */
  descriptionPlaceholder: string;
  /** Platzhalter für einen kurzen Mindset-Tipp */
  mindsetTipPlaceholder: string;
}

export interface FocusSkillItem {
  id: string;
  /** Platzhalter für den Namen des gewählten Kommunikations-Skills */
  skillNamePlaceholder: string;
  /** Aktuelle Skill-Stufe (z. B. 1, 2, 3 ...) */
  skillStage: number;
  /** Platzhalter für den Titel der aktuell gewählten Übung */
  exerciseTitlePlaceholder: string;
  /** Platzhalter für die Beschreibung der Übung */
  exerciseDescriptionPlaceholder: string;
}

export interface DailyTop3Item {
  id: string;
  /** Kurzes, nachdenkenswertes Nischenthema für den Tag */
  topic: string;
  /** Dezenter Vorbereitungs-Impuls */
  hint: string;
}

export interface FavoriteRecord {
  id: string;
  sourceType:
    | 'conversation_starter'
    | 'on_this_day'
    | 'daily_top3'
    | 'play_top3';
  savedAtIsoDate: string;
  /** Optionaler Titel/Prompt (z. B. für gespeicherte Top-3-Karten) */
  title?: string;
  /** Optionale persönliche Top 3 (Platz 1–3) */
  top3Answers?: [string, string, string];
  /** Optionaler offener Kommentar (z. B. lustige Antworten aus der Runde) */
  comment?: string;
}

export interface TodayTabState {
  /** Aktives Referenzdatum (ISO YYYY-MM-DD) für die Tagesansicht */
  activeDateIso: string;
  /** Ausgewählter Tageskontext (steuert die Daily Challenge) */
  selectedDayContext: DayContextId;
  /** Aufklappzustand der Anschlussfragen je Gesprächseinstieg-ID */
  expandedFollowUps: Record<string, boolean>;
  /** Gespeicherte Favoriten (keyed by item id) */
  favorites: Record<string, FavoriteRecord>;
  /** Vorbereitungs-Notizen (Platz 1–3) für die tägliche Top 3 (keyed by item id) */
  dailyTop3NotesById: Record<string, [string, string, string]>;
  /** Optional abgehaktes Tages-Radar nach Datum (kein Streak-Zwang) */
  completedRadarByDate: Record<string, boolean>;
  /** Level-, Fortschritts-, Mut-Badge- und Serien-Status */
  levelState: LevelProgressState;
  /** Check-in-Ergebnis des jeweiligen Tages (verhindert Mehrfachzählung am selben Tag) */
  checkInByDate: Record<string, ChallengeCheckInOutcome>;
  /** Aktives Skill-Training (optional, ohne Zeitdruck oder Rückschritt) */
  focusSkill: {
    activeSkill: FocusSkillItem;
    completedExerciseIds: Record<string, boolean>;
  };
}

/* =========================================================================
 * Datenmodell & Schema-Definitionen für den Hauptreiter „Spielen“
 * (Interaktiver Runden-Modus – ausschließlich Gerüst & Platzhalter-Felder)
 * ========================================================================= */

export type MainTabId = 'heute' | 'spielen' | 'sammlung';

export type PlayFormatId =
  | 'entweder_oder'
  | 'nischen_top_3'
  | 'bida'
  | 'grenze_ziehen'
  | 'advocatus_diaboli'
  | 'overrated_underrated'
  | 'doppelgaenger'
  | 'match_me'
  | 'beste_antwort'
  | 'skalen_ranking';

export type PlaySourceMode = 'app' | 'custom' | 'mixed';

export type PlayVibeId =
  | 'locker_lustig'
  | 'alltags_dilemmata'
  | 'absurd_kreativ';

export type PlayVibeFilter = 'all' | PlayVibeId;

export type PlayTop3DeckId = 'gruppen_top_3' | 'persoenlich_raten';

export type PlayTop3DeckFilter = 'all' | PlayTop3DeckId;

export interface PlayCard {
  id: string;
  format: PlayFormatId;
  /** Haupttext für alle Formate außer `entweder_oder` (dort leerer String) */
  main_text: string;
  /** Option A (nur für `entweder_oder`, sonst leerer String) */
  option_a: string;
  /** Option B (nur für `entweder_oder`, sonst leerer String) */
  option_b: string;
  /** Provokante Zusatzfrage für die Rückseite / den Diskussions-Twist */
  twist: string;
  /** Stimmungs-Tag für den optionalen Filter */
  vibe: PlayVibeId;
  /** Top-3-Spielstapel (nur für `nischen_top_3`: Gruppen-Top-3 vs. Persönliche Rate-Top-3) */
  top3Deck?: PlayTop3DeckId;
  /** Feste Skalen-Einheit (für `grenze_ziehen`, z. B. "Minuten", "€", "km", "Tage", "Stunden", "%") */
  unit?: string;
  /** Untere Skalen-Grenze (für `grenze_ziehen`) */
  min?: number;
  /** Obere Skalen-Grenze (für `grenze_ziehen`) */
  max?: number;
  /** Optionale Schrittweite für Slider & Eingabe (für `grenze_ziehen`) */
  step?: number;
  /** Schwierigkeitsstufe (1–3, für `match_me`) */
  difficulty?: 1 | 2 | 3;
  /** Fester Auswahl-Pool (für `match_me`) */
  options?: string[];
  /** Pol 1-Beschriftung (für `skalen_ranking`) */
  lowLabel?: string;
  /** Pol 10-Beschriftung (für `skalen_ranking`) */
  highLabel?: string;
  /** Markiert selbst erstellte Karten (auch für den Reiter „Sammlung“) */
  isCustom: boolean;
  /** Optionaler Erstellungszeitstempel (ISO) für eigene Karten */
  createdAt?: string;
}

export interface PlayFormatMultiplayerConfig {
  interactive: boolean;
  usesRoundTimer: boolean;
  hasSecretInput: boolean;
  hasScoring: boolean;
  supportsEarlyResolve: boolean;
  supportsAutoSubmitDraft?: boolean;
}

export interface PlayFormatConfig {
  id: PlayFormatId;
  label: string;
  shortLabel: string;
  mechanicHint: string;
  accentKey: string;
  hasDualOptions: boolean;
  hasTimer: boolean;
  timerSeconds: number;
  hasGuessVariantHint: boolean;
  voteCueLabel?: string;
  multiplayer?: PlayFormatMultiplayerConfig;
}

export type LobbyRoundPhase =
  | 'input'
  | 'speaker_vote'
  | 'plea_ready'
  | 'plea'
  | 'jury_vote'
  | 'tiebreak_vote'
  | 'top3_guess'
  | 'top3_review'
  | 'top3_quick_vote'
  | 'top3_group_vote'
  | 'dg_repair'
  | 'dg_vote'
  | 'mm_stage'
  | 'mm_stage_reveal'
  | 'beste_antwort_showcase'
  | 'skalen_sort'
  | 'all_in_wager'
  | 'rl_stage'
  | 'rl_showdown_plea'
  | 'rl_showdown_jury'
  | 'rl_decision'
  | 'gd_prep'
  | 'gd_plea_1'
  | 'gd_plea_2'
  | 'gd_jury_vote'
  | 'prep'
  | 'speech'
  | 'vote'
  | 'turn_reveal'
  | 'reveal';

export type Top3VariantId = 'freetext' | 'pool' | 'group_ranking';

export type GamePresetId = 'quick' | 'relaxed' | 'extended' | 'custom';

export type FinaleTypeId = 'all_in' | 'risk_ladder' | 'grand_duel' | 'random' | 'none';

export interface GamePresetConfig {
  id: GamePresetId;
  icon: string;
  label: string;
  shortLabel: string;
  /** Nur bei „Benutzerdefiniert“; die übrigen Presets werden über getGamePresetFacts beschrieben. */
  description?: string;
  modeType: 'single' | 'mixed' | 'quick';
  roundCount: number | null;
  subRoundsPerMode: 1 | 2 | 3 | null;
  roundTimerSeconds: number | null;
  rotationOrder: 'sequential' | 'balanced_random' | null;
  top3Variant: Top3VariantId | null;
  finaleType: FinaleTypeId | null;
  selectedFormats: PlayFormatId[] | null;
}

export interface FinaleOptionConfig {
  id: FinaleTypeId;
  icon: string;
  label: string;
  shortLabel: string;
  description: string;
}

export interface DuellThesis {
  id: string;
  question: string;
  proLabel: string;
  contraLabel: string;
  twist?: string;
}

export interface Top3GroupVoteSubmission {
  rankedIds: Array<string | null>;
}

export interface Top3GroupRankingItemResult {
  id: string;
  text: string;
  ownerIds: string[];
  totalRatingPoints: number;
  rank1Count: number;
  rank2Count: number;
  rank3Count: number;
  votes: Array<{ voterId: string; rank: number; points: number }>;
}

export interface Top3GroupRankingPlayerResult {
  playerId: string;
  ratingPoints: number;
  formattedRatingPoints: string;
  rank: number | null;
  pointsDelta: number;
  selectedIds: Array<string | null>;
  autoSubmitted: boolean;
  timedOut: boolean;
  ownEntries: string[];
  reasonLabel: string;
}

export interface Top3GroupRankingRevealData {
  formatId: 'nischen_top_3';
  variant: 'group_ranking';
  noAnswersFallback: boolean;
  soloFallback: boolean;
  participantCount: number;
  votedCount: number;
  timeoutCount: number;
  podiumMaxRank: number;
  rankedItems: Top3GroupRankingItemResult[];
  rankedPlayers: Top3GroupRankingPlayerResult[];
  timedOutPlayerIds: string[];
  resultsByPlayerId: Record<string, Top3GroupRankingPlayerResult>;
  scoreDeltas: Record<string, number>;
}

export interface AllInThresholdInfo {
  minPoints: number;
  targetMinPoints?: number;
  label: string;
  detail: string;
}

export interface AllInPlayerResult {
  playerId: string;
  preScore: number;
  isComeback: boolean;
  maxWager: number;
  wager: number;
  isAllIn: boolean;
  roundPoints: number;
  requiredPoints: number;
  passed: boolean;
  outcome: 'won' | 'lost' | 'no_bet';
  wagerDelta: number;
  totalDelta: number;
}

export interface AllInSettlementData {
  formatId: PlayFormatId;
  threshold: AllInThresholdInfo;
  anyWagered: boolean;
  resultsByPlayerId: Record<string, AllInPlayerResult>;
  wagerDeltas: Record<string, number>;
  totalDeltas: Record<string, number>;
}

export interface RiskLadderShowdownJuryResult {
  votesByCandidate: Record<string, number>;
  votersByCandidate: Record<string, string[]>;
  totalVotes: number;
  isTie: boolean;
  winnerId: string | null;
  survivorIds: string[];
  eliminatedIds: string[];
  timedOutJuryIds: string[];
}

export interface RiskLadderRevealData {
  formatId: 'finale_risk_ladder';
  securedByPlayerId: Record<string, number>;
  eliminatedIds: string[];
  courageBonusPlayerId: string | null;
  courageBonusPoints: number;
  stageHistory: Array<{
    stageIndex: number;
    stageNumber: number;
    formatId: PlayFormatId;
    card: PlayCard | null;
    potValue: number;
    survivorIds: string[];
    eliminatedIds: string[];
    summaryText: string;
    winningLabel: string | null;
    showdownResult: RiskLadderShowdownJuryResult | null;
  }>;
  scoreDeltas: Record<string, number>;
}

export interface GrandDuelRevealData {
  formatId: 'finale_grand_duel';
  duellantAId: string | null;
  duellantBId: string | null;
  votesA: number;
  votesB: number;
  totalVotes: number;
  pctA: number;
  pctB: number;
  votersA: string[];
  votersB: string[];
  timedOutJuryIds: string[];
  isTie: boolean;
  winnerId: string | null;
  scoreDeltas: Record<string, number>;
  resultsByPlayerId: Record<string, any>;
}

export interface Top3PoolCard {
  id: string;
  text: string;
}

export interface Top3UnmatchedGroup {
  key: string;
  displayText: string;
  count: number;
}

export interface Top3GuessSlotResult {
  slotIndex: number;
  guessText: string;
  matchedRankIndex: number | null;
  points: number;
  matchType: 'exact_pos' | 'wrong_pos' | 'miss' | 'empty' | 'duplicate_credit';
  matchedVia: 'auto' | 'semantic' | null;
}

export interface Top3PlayerResult {
  playerId: string;
  role: 'spotlight' | 'rater';
  submitted: boolean;
  autoSubmitted: boolean;
  pointsDelta: number;
  guesses: Top3GuessSlotResult[];
  predictedBestGuesserId?: string | null;
  miniTaskHit?: boolean;
}

export interface Top3RevealData {
  formatId: 'nischen_top_3';
  variant: Top3VariantId;
  noValidTop3: boolean;
  soloFallback: boolean;
  spotlightPlayerId: string | null;
  spotlightEntries: [string, string, string] | null;
  predictedBestGuesserId: string | null;
  miniTaskHit: boolean;
  miniTaskPoints: number;
  topRaterIds: string[];
  maxRaterPoints: number;
  semanticMatches: Record<string, number>;
  otherSubmittedLists: Array<{
    playerId: string;
    entries: string[];
    isComplete: boolean;
    autoSubmitted: boolean;
  }>;
  resultsByPlayerId: Record<string, Top3PlayerResult>;
  scoreDeltas: Record<string, number>;
}

export type OverratedCampId = 'underrated' | 'properly' | 'overrated';

export type OverratedCaseType =
  | 'no_votes'
  | 'A'
  | 'B'
  | 'C1'
  | 'C2'
  | 'D'
  | 'E';

export interface OverratedMainSubmission {
  camp: OverratedCampId;
}

export interface OverratedSpeakerInfo {
  campId: OverratedCampId;
  speakerId: string;
  method: 'solo' | 'vote' | 'tie_random' | 'timeout_random';
  voteCounts?: Record<string, number>;
  totalVotes?: number;
}

export interface OverratedJuryResult {
  campId: OverratedCampId;
  speakerId: string;
  yesCount: number;
  noCount: number;
  totalVotes: number;
  eligibleCount: number;
  yesPct: number;
  passed: boolean;
}

export interface OverratedPlayerResult {
  playerId: string;
  submitted: boolean;
  initialCamp: OverratedCampId | null;
  finalCamp: OverratedCampId | null;
  pointsDelta: number;
  outcome: string;
  reasonLabel: string;
}

export interface OverratedRevealData {
  formatId: 'overrated_underrated';
  caseType: OverratedCaseType;
  caseTitle: string;
  caseSummary: string;
  participantCount: number;
  votedCount: number;
  timeoutCount: number;
  counts: Record<OverratedCampId, number>;
  percentages: Record<OverratedCampId, number>;
  camps: Record<OverratedCampId, string[]>;
  majorityCamps: OverratedCampId[];
  rebelCamps: OverratedCampId[];
  speakersByCamp: Partial<Record<OverratedCampId, OverratedSpeakerInfo>>;
  juryResultsByCamp: Partial<Record<OverratedCampId, OverratedJuryResult>>;
  tiebreakResult: any | null;
  timedOutPlayerIds: string[];
  resultsByPlayerId: Record<string, OverratedPlayerResult>;
  scoreDeltas: Record<string, number>;
}

export interface EntwederOderSubmission {
  choice: 'a' | 'b';
  estimate: number | null;
}

export interface EntwederOderScoringRule {
  tier: 'small' | 'medium' | 'community';
  participantCount: number;
  exactPoints: number;
  nearPoints: number;
  timeoutPoints: number;
  tolerance: number;
  tolerancePercent: number;
  summaryLabel: string;
}

export interface EntwederOderPlayerResult {
  playerId: string;
  submitted: boolean;
  autoSubmitted?: boolean;
  choice: 'a' | 'b' | null;
  estimate: number | null;
  actualCount: number | null;
  diff: number | null;
  pointsDelta: number;
  outcome: 'exact' | 'near' | 'miss' | 'no_estimate' | 'timeout';
}

export interface EntwederOderRevealData {
  formatId: 'entweder_oder';
  rule: EntwederOderScoringRule;
  participantCount: number;
  votedCount: number;
  timeoutCount: number;
  counts: { a: number; b: number };
  percentages: { a: number; b: number };
  votersByOption: { a: string[]; b: string[] };
  timedOutPlayerIds: string[];
  resultsByPlayerId: Record<string, EntwederOderPlayerResult>;
  scoreDeltas: Record<string, number>;
}

export interface GrenzeZiehenScale {
  unit: string;
  min: number;
  max: number;
  step: number;
  decimals: number;
}

export interface GrenzeZiehenSubmission {
  limit: number | null;
  estimate: number | null;
}

export interface GrenzeZiehenPlayerResult {
  playerId: string;
  submitted: boolean;
  autoSubmitted: boolean;
  limit: number | null;
  estimate: number | null;
  diff: number | null;
  rank: number | null;
  pointsDelta: number;
  outcome: 'first' | 'second' | 'other' | 'no_estimate' | 'timeout';
  isMinExtreme: boolean;
  isMaxExtreme: boolean;
}

export interface GrenzeZiehenRevealData {
  formatId: 'grenze_ziehen';
  scale: GrenzeZiehenScale;
  participantCount: number;
  validLimitCount: number;
  validEstimateCount: number;
  timeoutCount: number;
  average: number | null;
  displayAverage: number | null;
  displayDecimals: number;
  minLimit: number | null;
  maxLimit: number | null;
  minExtremePlayerIds: string[];
  maxExtremePlayerIds: string[];
  firstPlaceIds: string[];
  secondPlaceIds: string[];
  firstPlaceTied: boolean;
  secondPlaceTied: boolean;
  secondPlaceSkippedByOlympicRule: boolean;
  timedOutPlayerIds: string[];
  resultsByPlayerId: Record<string, GrenzeZiehenPlayerResult>;
  scoreDeltas: Record<string, number>;
}

export type AdvocatusRatingValue = 0 | 1 | 2 | 3;

export interface AdvocatusVoteSubmission {
  rating: AdvocatusRatingValue;
}

export interface AdvocatusVoteEntry {
  voterId: string;
  rating: AdvocatusRatingValue | null;
  submitted: boolean;
}

export interface AdvocatusTurnResult {
  turnIndex: number;
  speakerId: string;
  card: PlayCard | null;
  eligibleVoterIds: string[];
  votes: AdvocatusVoteEntry[];
  ratingsByVoterId: Record<string, AdvocatusRatingValue>;
  timedOutVoterIds: string[];
  votedCount: number;
  sumPoints: number;
  average: number | null;
  formattedAverage: string;
  pointsAwarded: number;
  soloFallback: boolean;
  resolvedReason?: string;
}

export interface AdvocatusRevealData {
  formatId: 'advocatus_diaboli';
  participantCount: number;
  turns: AdvocatusTurnResult[];
  topSpeakerIds: string[];
  maxPointsAwarded: number;
  scoreDeltas: Record<string, number>;
}

export type BidaVerdictId = 'bda' | 'nda';

export interface BidaSubmission {
  verdict: BidaVerdictId;
  culpritId: string;
}

export interface BidaCulpritTallyEntry {
  playerId: string;
  voterIds: string[];
  count: number;
  percentage: number;
  isTop: boolean;
}

export interface BidaPlayerResult {
  playerId: string;
  submitted: boolean;
  verdict: BidaVerdictId | null;
  culpritId: string | null;
  moralPoints: number;
  culpritPoints: number;
  pointsDelta: number;
  moralHit: boolean;
  culpritHit: boolean;
  outcome: 'full' | 'culprit_only' | 'moral_only' | 'miss' | 'timeout';
}

export interface BidaRevealData {
  formatId: 'bida';
  participantCount: number;
  votedCount: number;
  timeoutCount: number;
  counts: { bda: number; nda: number };
  percentages: { bda: number; nda: number };
  votersByVerdict: { bda: string[]; nda: string[] };
  moralOutcome: 'bda' | 'nda' | 'tie' | 'no_votes';
  culpritOutcome: 'clear_winner' | 'shared_winner' | 'all_tied' | 'no_votes';
  culpritAwardPoints: number;
  topCulpritIds: string[];
  culpritTally: BidaCulpritTallyEntry[];
  culpritVotesByVoterId: Record<string, string>;
  timedOutPlayerIds: string[];
  resultsByPlayerId: Record<string, BidaPlayerResult>;
  scoreDeltas: Record<string, number>;
}

export interface DoppelgaengerInputSubmission {
  text: string;
}

export interface DoppelgaengerVoteSubmission {
  optionId: string;
}

export interface DoppelgaengerOptionResult {
  id: string;
  text: string;
  isReal: boolean;
  authorIds: string[];
  voterIds: string[];
  voteCount: number;
  pointsPerAuthor: number;
}

export interface DoppelgaengerPlayerResult {
  playerId: string;
  role: 'target' | 'imitator';
  submittedInput: boolean;
  autoSubmittedInput: boolean;
  submittedText: string;
  votedOptionId: string | null;
  guessedReal: boolean;
  fooledCount: number;
  recognizedCount: number;
  rawPoints: number;
  pointsDelta: number;
  wasCapped: boolean;
}

export interface DoppelgaengerRevealData {
  formatId: 'doppelgaenger';
  participantCount: number;
  targetPlayerId: string | null;
  targetText: string;
  noTargetAnswer: boolean;
  noFakesFallback: boolean;
  soloFallback: boolean;
  options: DoppelgaengerOptionResult[];
  realGuessCount: number;
  votedImitatorCount: number;
  eligibleImitatorCount: number;
  resultsByPlayerId: Record<string, DoppelgaengerPlayerResult>;
  scoreDeltas: Record<string, number>;
}

export type MatchMeSubmission =
  | { kind: 'pick'; option: string }
  | { kind: 'bet'; bet: 'yes' | 'no' };

export interface MatchMeMatchGroup {
  option: string;
  playerIds: string[];
  pointsEach: number;
}

export interface MatchMeSpectatorBetResult {
  playerId: string;
  bet: 'yes' | 'no' | null;
  hit: boolean;
  pointsDelta: number;
}

export interface MatchMeStageResult {
  stageIndex: number;
  stageNumber: number;
  difficulty: 1 | 2 | 3;
  stagePoints: number;
  card: PlayCard | null;
  activePlayerIds: string[];
  eliminatedAtStartIds: string[];
  picksByPlayerId: Record<string, string | null>;
  timedOutActiveIds: string[];
  matches: MatchMeMatchGroup[];
  soloPicks: Array<{ option: string; playerId: string }>;
  survivorIds: string[];
  newlyEliminatedIds: string[];
  hadAnyMatch: boolean;
  spectatorBets: MatchMeSpectatorBetResult[];
  stageDeltasByPlayerId: Record<string, number>;
  cumulativeByPlayerId: Record<string, number>;
  abortedEarly: boolean;
  isFinalStage: boolean;
}

export interface MatchMePlayerResult {
  playerId: string;
  survivedStages: number;
  eliminatedInStage: number | null;
  survivorPoints: number;
  spectatorBetPoints: number;
  pointsDelta: number;
  survivedAll: boolean;
}

export interface MatchMeRevealData {
  formatId: 'match_me';
  participantCount: number;
  stages: MatchMeStageResult[];
  completedStagesCount: number;
  abortedEarly: boolean;
  abortAfterStage: number | null;
  survivorWinnerIds: string[];
  maxPoints: number;
  resultsByPlayerId: Record<string, MatchMePlayerResult>;
  scoreDeltas: Record<string, number>;
}

export type BesteAntwortRatingValue = -1 | 0 | 1;

export interface BesteAntwortInputSubmission {
  text: string;
}

export interface BesteAntwortVoteSubmission {
  rating: BesteAntwortRatingValue;
}

export interface BesteAntwortItemResult {
  id: string;
  text: string;
  authorId: string;
  autoSubmitted: boolean;
  validUpCount: number;
  validNeutralCount: number;
  validDownCount: number;
  validCount: number;
  rawUpCount: number;
  rawNeutralCount: number;
  rawDownCount: number;
  rawCount: number;
  annulledDownCount: number;
  average: number | null;
  rank: number | null;
  podiumPoints: number;
}

export interface BesteAntwortTrollInfo {
  playerId: string;
  givenAverage: number;
  evaluatedCount: number;
  triggeredMedianRule: boolean;
  triggeredAllHaterRule: boolean;
  votesAnnulled: boolean;
}

export interface BesteAntwortPlayerResult {
  playerId: string;
  submittedInput: boolean;
  autoSubmittedInput: boolean;
  submittedText: string;
  givenAverage: number | null;
  evaluatedForeignCount: number;
  isTroll: boolean;
  trollReason: string | null;
  haterPenalty: number;
  rank: number | null;
  podiumPoints: number;
  pointsDelta: number;
}

export interface BesteAntwortRevealData {
  formatId: 'beste_antwort';
  participantCount: number;
  submittedAnswersCount: number;
  noAnswersFallback: boolean;
  soloFallback: boolean;
  antiTrollActive: boolean;
  medianGivenAverage: number | null;
  fairVoterIds: string[];
  trolls: BesteAntwortTrollInfo[];
  votesAnnulled: boolean;
  podiumMaxRank: number;
  rankedItems: BesteAntwortItemResult[];
  resultsByPlayerId: Record<string, BesteAntwortPlayerResult>;
  scoreDeltas: Record<string, number>;
}

export interface SkalenRankingInputSubmission {
  text: string;
}

export interface SkalenRankingSortSubmission {
  order: Array<string | null>;
}

export interface SkalenRankingCardResult {
  id: string;
  text: string;
  authorId: string;
  secretNumber: number;
  truePosition: number;
  autoSubmitted: boolean;
  isTrollPenalty: boolean;
  avgDeviation: number | null;
  wrongRatersCount: number;
  totalRatersCount: number;
}

export interface SkalenRankingPlayerResult {
  playerId: string;
  secretNumber: number | null;
  submittedInput: boolean;
  autoSubmittedInput: boolean;
  submittedText: string;
  submittedSort: boolean;
  autoSubmittedSort: boolean;
  sortedOrder: Array<string | null>;
  correctForeignCount: number;
  totalForeignCount: number;
  accuracyPct: number;
  usedSingleSwapRule: boolean;
  sortPoints: number;
  isTrollPenalty: boolean;
  trollPenaltyPoints: number;
  pointsDelta: number;
}

export interface SkalenRankingRevealData {
  formatId: 'skalen_ranking';
  participantCount: number;
  submittedAnswersCount: number;
  notEnoughAnswersFallback: boolean;
  lowLabel: string;
  highLabel: string;
  trueOrder: SkalenRankingCardResult[];
  trollAuthorIds: string[];
  resultsByPlayerId: Record<string, SkalenRankingPlayerResult>;
  scoreDeltas: Record<string, number>;
}

export interface PlayTabState {
  /** Aktuell gewähltes Spielformat */
  selectedFormat: PlayFormatId;
  /** Quellen-Umschalter je Format ('app' | 'custom' | 'mixed') */
  sourceByFormat: Record<PlayFormatId, PlaySourceMode>;
  /** Optionaler Stimmungs-Filter ('all' oder konkrete Stimmung) */
  selectedVibe: PlayVibeFilter;
  /** Gewählte Rundenanzahl pro Durchgang (1 bis 10) */
  roundCount: number;
  /** Alle selbst erstellten Karten (gemeinsame Basis für „Spielen“ & „Sammlung“) */
  customCards: PlayCard[];
}

export type StartTabPreference = 'last' | 'heute' | 'spielen';

export type AdvocatusTimerDuration = 30 | 60 | 90;

export interface AppSettings {
  /** Wenn true, werden bereits gespielte Karten im Reiter „Spielen“ ausgeblendet */
  hidePlayedCards: boolean;
  /** Countdown-Dauer in Sekunden für „Advocatus Diaboli“ */
  advocatusTimerSeconds: AdvocatusTimerDuration;
  /** Bevorzugter Start-Reiter beim Öffnen der Anwendung */
  startTab: StartTabPreference;
  /** Aktiviert oder deaktiviert UI-Animationen (Abhaken, Modus- & Kartenwechsel) */
  animationsEnabled: boolean;
}

export type BaseModeId = 'ffa' | 'coop' | 'team';

export type TeamGameId = 'bieten_liefern' | 'funkkontakt' | 'chip_ranking';

export interface TeamDefinition {
  id: string;
  name: string;
  badge: string;
  color: string;
  playerIds: string[];
  score: number;
  chips: number;
  bluffsLeft: number;
}

export interface TeamSettings {
  selectedGame: TeamGameId;
  teamCount: number;
  assignments: Record<string, string>;
  bietenLiefern: {
    locationMode: 'online' | 'vor_ort';
    enabledPacks: string[];
    bidderParticipates: boolean;
    showCheckedToGuessersDelayed: boolean;
    directBidEntryInVorOrt: boolean;
    targetScoreTwoTeams: number;
    roundCountThreeTeams: number;
  };
  funkkontakt: {
    syncMode: 'simultaneous' | 'sequential';
    roundCount: number;
    bluffsPerTeam: number;
    splitSentenceTwoWaysIn2v2: boolean;
  };
  chipRanking: {
    roundCount: number;
    locationMode: 'online' | 'vor_ort';
    enableVorOrtZielwerfenFinale: boolean;
  };
}
