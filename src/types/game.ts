export type Position = 'GK' | 'DEF' | 'MID' | 'FWD';

export type Formation = '4-3-3' | '4-4-2' | '4-2-3-1' | '3-5-2' | '5-3-2';

export type Mentality = 'defensive' | 'balanced' | 'attacking' | 'all_out';
export type PassingStyle = 'short' | 'mixed' | 'direct';
export type PressingIntensity = 'low' | 'mid' | 'high';
export type MatchTempo = 'patient' | 'normal' | 'fast';

export type ManagerSpecialty = 'tactician' | 'youth_guru' | 'negotiator' | 'motivator';

export type CrestShape =
  | 'shield'
  | 'classic'
  | 'diamond'
  | 'rounded'
  | 'hexagon'
  | 'crest_crown'
  | 'pennant'
  | 'octagon';
export type CrestPattern =
  | 'solid'
  | 'stripes'
  | 'halves'
  | 'sash'
  | 'hoops'
  | 'quarters'
  | 'chevron';
export type CrestEmblem =
  | 'crown'
  | 'star'
  | 'ball'
  | 'eagle'
  | 'flame'
  | 'anchor'
  | 'lion'
  | 'lightning'
  | 'sword'
  | 'laurel'
  | 'goat_phoenix'
  | 'goat_dragon'
  | 'goat_obsidian_crown'
  | 'goat_titan_wing';
export type CrestFontId =
  | 'sans_bold'
  | 'condensed'
  | 'serif_royal'
  | 'mono_tech'
  | 'ultra_display'
  | 'gothic_crest'
  | 'italic_speed'
  | 'championship_script';

export interface CrestConfig {
  shape: CrestShape;
  pattern: CrestPattern;
  emblem: CrestEmblem;
  primaryColor: string;
  secondaryColor: string;
  accentColor?: string;
  monogram?: string;
  font?: CrestFontId;
}

export type KitAddonId =
  | 'kit_addon_patterns'
  | 'kit_addon_metallics'
  | 'kit_addon_finishes'
  | 'kit_addon_print';

export type KitPattern =
  | 'solid'
  | 'stripes'
  | 'hoops'
  | 'sash'
  | 'halves'
  | 'chevron'
  | 'gradient_fade'
  | 'pin_stripes'
  | 'sleeves_contrast'
  | 'diamond_mesh'
  | 'lightning'
  | 'aurora_wave'
  | 'carbon_hex'
  | 'royal_crest_weave';

export type KitCollar = 'crew' | 'v_neck' | 'polo' | 'zip_pro' | 'gold_trim_v';
export type KitSleeveTrim = 'none' | 'classic' | 'double_stripe' | 'pro_cuff';
export type KitSleeveBadge = 'none' | 'gold_star' | 'champion_shield' | 'pro_bolt';
export type KitNumberFont = 'standard' | 'condensed' | 'italic_pro' | 'block_retro';
export type KitSlot = 'home' | 'away' | 'third';

export interface KitConfig {
  pattern: KitPattern;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  shortsColor: string;
  socksColor: string;
  collar: KitCollar;
  numberColor: string;
  sleeveTrim?: KitSleeveTrim;
  sleeveBadge?: KitSleeveBadge;
  fabricSheen?: boolean;
  sponsorText?: string;
  numberFont?: KitNumberFont;
  previewNumber?: number;
}

export interface ClubKits {
  home: KitConfig;
  away: KitConfig;
  third: KitConfig;
}

export type OnlineLeagueKey =
  | 'premier_league'
  | 'la_liga'
  | 'premium_league'
  | 'serie_elite'
  | 'bundesliga_pro'
  | 'ligue_royale';

export type ScoutPassTier = 'none' | 'video' | 'pack_499' | 'pack_999' | 'pack_1499';

export interface GoatLeagueState {
  monthKey: string;
  groupNumber: number;
  pool: 'standard' | 'pro';
  userPlayed: number;
  userWins: number;
  userDraws: number;
  userLosses: number;
  userGoals: number;
  userConceded: number;
  dailyDateKey: string;
  playedOpponentIdsToday: string[];
  rewardsClaimedMonthKey?: string;
}

export type ForwardLineTactic = 'attack_only' | 'support_midfield' | 'drop_deep';
export type MidfieldLineTactic = 'push_forward' | 'stay_in_position' | 'protect_defence';
export type DefenderLineTactic = 'attacking_fullbacks' | 'support_midfield' | 'defend_deep';

export type AvatarGender = 'male' | 'female';
export type AvatarHairStyle =
  | 'short_fade'
  | 'slick_back'
  | 'curly'
  | 'buzz'
  | 'side_part'
  | 'bald'
  | 'sleek_bob'
  | 'ponytail'
  | 'long_waves'
  | 'pixie'
  | 'braided_bun'
  | 'layered';
export type AvatarFacialHair = 'none' | 'stubble' | 'beard' | 'goatee';
export type AvatarGlasses = 'none' | 'classic' | 'tactical';
export type AvatarOutfit = 'suit' | 'tracksuit' | 'polo' | 'trench';
export type AvatarExpression = 'confident' | 'focused' | 'passionate' | 'smile';
export type AvatarAccessory =
  | 'none'
  | 'whistle'
  | 'headset'
  | 'tactics_board'
  | 'stopwatch'
  | 'cap'
  | 'scarf'
  | 'coffee_mug'
  | 'trophy_pin';

export interface ManagerAvatarConfig {
  gender: AvatarGender;
  skinTone: string;
  hairStyle: AvatarHairStyle;
  hairColor: string;
  facialHair: AvatarFacialHair;
  glasses: AvatarGlasses;
  outfit: AvatarOutfit;
  outfitColor: string;
  expression: AvatarExpression;
  accessory: AvatarAccessory;
}

export interface ManagerProfile {
  id: string;
  name: string;
  nationality: string;
  avatarUrl: string;
  avatarConfig?: ManagerAvatarConfig;
  specialty: ManagerSpecialty;
  careerWins: number;
  careerDraws: number;
  careerLosses: number;
  careerGoals: number;
  careerCleanSheets: number;
  fairPlayMatches: number;
  playersTraded: number;
  playersLeveledUp: number;
  youthPromoted: number;
  friendliesPlayed: number;
  earlyRetirements?: number;
  seasonWins?: number;
  seasonGoals?: number;
  seasonCleanSheets?: number;
  seasonTransfers?: number;
  seasonLevelUps?: number;
  seasonEarlyRetirements?: number;
  createdAt: string;
}

export interface PlayerSkills {
  pace: number;
  shooting: number;
  passing: number;
  dribbling: number;
  defending: number;
  physical: number;
}

export type ClubAmbitionId =
  | 'fortress'
  | 'youth_dynasty'
  | 'iron_wall'
  | 'market_masters'
  | 'continental_glory';

export interface ActiveSponsorDeal {
  sponsorId: string;
  name: string;
  sector: string;
  durationSeasons: number;
  seasonsRemaining: number;
  payoutMode: 'per_round' | 'per_season';
  instalmentAmount: number;
  totalValue: number;
  totalEarned: number;
  signedSeason: number;
  accentColor: string;
  tierLabel?: string;
}

export interface ActiveStadiumSponsor {
  sponsorId: string;
  name: string;
  stadiumTitle: string;
  accentColor: string;
  ticketPriceBonusEur: number; // lets the club charge higher ticket prices without losing crowd
  maxTicketPriceCap: number; // raises ticket cap (e.g. €105 instead of €75)
  perHomeMatchBonus: number; // extra naming-rights matchday income
  signedSeason: number;
  goatRankAtSigning: number;
}

export interface Player {
  id: string;
  name: string;
  nationality: string;
  position: Position;
  shirtNumber?: number;
  age: number;
  rating: number;
  potential: number;
  xp: number; // 0 to 100; at 100 rating increases by 1
  stamina: number; // 0 to 100
  morale: number; // 0 to 100
  form: number; // 1.0 to 10.0
  value: number; // in EUR
  wage: number; // weekly EUR
  goals: number;
  assists: number;
  appearances: number;
  yellowCards: number;
  isWonderkid?: boolean;
  injuredMatches: number;
  sharpness?: number; // 0 to 5 match sharpness
  matchBoost?: number; // temporary OVR boost for next match from Boost Shots
  preferredFoot?: 'Right' | 'Left' | 'Both';
  skills?: PlayerSkills;
}

export interface Tactics {
  formation: Formation;
  mentality: Mentality;
  passing: PassingStyle;
  pressing: PressingIntensity;
  tempo: MatchTempo;
  forwardLine?: ForwardLineTactic;
  midfieldLine?: MidfieldLineTactic;
  defenderLine?: DefenderLineTactic;
}

export interface ClubFacilities {
  stadiumLevel: number; // 1 to 20 (Main Match Pitch & Stands)
  trainingLevel: number; // 1 to 20 (Training Center)
  academyLevel: number; // 1 to 20 (Youth Facility)
  medicalLevel: number; // 1 to 20 (Treatment Wing)
  parkingLevel?: number; // 1 to 20 (Parking Complex)
  foodCourtLevel?: number; // 1 to 20 (Food Zone)
  merchStoreLevel?: number; // 1 to 20 (Fan Club & Merch Store)
  museumLevel?: number; // 1 to 20 (Club Heritage Museum & Trophy Tours)
}

export type FacilityKey = keyof ClubFacilities;

export interface FacilityUpgradeJob {
  targetLevel: number;
  startedAt: string;
  completesAt: string;
  paidVia: 'cash' | 'video';
}

export interface Club {
  id: string;
  name: string;
  shortName: string;
  stadiumName: string;
  fanbaseName?: string;
  ambitionId?: ClubAmbitionId;
  ambitionClaimedSeason?: number;
  activeSponsor?: ActiveSponsorDeal;
  activeStadiumSponsor?: ActiveStadiumSponsor;
  crest: CrestConfig;
  kits?: ClubKits;
  budget: number;
  ticketPrice?: number; // EUR 15..75 (or up to 105 with Top-10 GOAT Stadium Sponsor)
  fanCount?: number; // Dynamic fanbase count growing with club success
  startingOvr?: number; // Baseline OVR to enforce +15 OVR max growth cap
  isHumanPeer?: boolean; // Active matched manager vs AI-filled league opponent
  peerManagerName?: string;
  fanLoyalty: number; // 0 to 100
  boardConfidence: number; // 0 to 100
  boardObjective: string;
  objectiveTargetPos: number;
  tactics: Tactics;
  squad: Player[];
  startingIds: string[]; // 11 player IDs
  benchIds: string[]; // up to 7 player IDs
  facilities: ClubFacilities;
  facilityCondition?: Partial<Record<FacilityKey, number>>; // 0..100% per individual building
  facilityUpgrades?: Partial<Record<FacilityKey, FacilityUpgradeJob>>; // active timed construction per building
  facilityVideoCredits?: Partial<Record<FacilityKey, number>>; // video credits toward Lv5+ upgrades
  isUserClub: boolean;
  teamCohesion: number; // 0 to 100
  teamReadiness?: number; // 0 to 100 matchday readiness
  // League stats for current season
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  points: number;
  recentForm: ('W' | 'D' | 'L')[];
}

export type TrainingCategory = 'attack' | 'defense' | 'possession' | 'physical' | 'tactical';
export type DrillIntensity = 'Very Easy' | 'Easy' | 'Medium' | 'Hard' | 'Very Hard' | 'Recovery';
export type TrainingFocus = 'attack' | 'defense' | 'possession' | 'physical' | 'balanced';

export interface TrainingDrill {
  id: string;
  name: string;
  category: TrainingCategory;
  intensity: DrillIntensity;
  staminaDelta: number; // negative drains stamina, positive restores stamina
  baseXp: number;
  focus: TrainingFocus;
  readinessGain: number; // contribution toward Team Readiness (0..100%)
  sharpnessGain: number; // contribution toward player sharpness (0..5)
  targetPositions: Position[];
  attributes: string[];
  diagram: 'finishing' | 'passing' | 'wings' | 'counter' | 'video' | 'header' | 'tackle' | 'press' | 'gk' | 'rondo' | 'switch' | 'sprint' | 'ladder' | 'tactical' | 'physio';
  summary: string;
}

export interface TrainingPackage {
  id: string;
  name: string;
  tagline: string;
  focusLabel: string;
  focus: TrainingFocus;
  drillIds: string[]; // exactly 6 drills
  recommendedGroup: 'attackers' | 'defenders' | 'midfielders' | 'fit_squad' | 'starting_xi';
  description: string;
}

export interface TrainingSessionSummary {
  sessionName: string;
  playersTrained: number;
  drillsRun: number;
  avgXpGain: number;
  staminaDelta: number;
  leveledUpPlayers: string[];
  readinessGain: number;
  sharpnessAvgGain: number;
  timestamp: string;
}

export interface MatchEvent {
  minute: number;
  type: 'goal' | 'yellow' | 'sub' | 'save' | 'chance' | 'kickoff' | 'halftime' | 'fulltime';
  teamId: string;
  playerName?: string;
  assistName?: string;
  text: string;
}

export interface Fixture {
  id: string;
  round: number;
  homeClubId: string;
  awayClubId: string;
  competition: 'League' | 'Champions' | 'Cup' | 'Friendly' | 'GOAT';
  played: boolean;
  homeGoals: number;
  awayGoals: number;
  events: MatchEvent[];
  scheduledDayIndex?: number; // 0-based season day (max 2 official matches/day, >=5h rest)
  scheduledKickoffMinute?: number; // 360 (06:00) .. 1410 (23:30)
  scheduledTimeLabel?: string; // e.g. "14:25"
  scheduledKickoffMs?: number; // UTC timestamp for today/upcoming kickoff
  stageLabel?: string; // e.g. "Group A · MD 2", "Quarter-Final", "Final"
  isOnlineLive?: boolean; // true for official online matches (10 min live, no fast-forward)
}

export interface SeasonStandingsRow {
  clubId: string;
  clubName: string;
  shortName: string;
  primaryColor: string;
  secondaryColor: string;
  isUserClub: boolean;
  ovr: number;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  points: number;
}

export interface SeasonArchiveRecord {
  season: number;
  monthLabel: string;
  leagueName: string;
  divisionTier: number;
  userPosition: number;
  qualifiedForChampions: boolean;
  qualifiedForCup: boolean;
  championClubName: string;
  cupWinnerName?: string;
  championsWinnerName?: string;
  standings: SeasonStandingsRow[];
}

export interface TournamentClubRef {
  id: string;
  name: string;
  shortName: string;
  primaryColor: string;
  secondaryColor: string;
  ovr: number;
  isUserClub: boolean;
  group?: 'A' | 'B';
  onlineUid?: string;
  managerName?: string;
}

export interface SeasonTournamentsState {
  season: number;
  userInChampions: boolean;
  userInCup: boolean;
  championsClubs: TournamentClubRef[];
  championsFixtures: Fixture[];
  cupClubs: TournamentClubRef[];
  cupFixtures: Fixture[];
  championsWinnerName?: string;
  cupWinnerName?: string;
}

export interface InboxAction {
  type: 'transfer_offer';
  playerId: string;
  playerName: string;
  fromClub: string;
  amount: number;
  resolved?: 'accepted' | 'rejected';
}

export interface InboxMessage {
  id: string;
  dateLabel: string;
  sender: string;
  senderRole: string;
  subject: string;
  body: string;
  read: boolean;
  category: 'board' | 'scout' | 'transfer' | 'match' | 'academy';
  action?: InboxAction;
}

export interface TransferTarget {
  id: string;
  player: Player;
  sellingClub: string;
  sellerClubId?: string;
  sellerUid?: string;
  isUserListing?: boolean;
  source?: 'generated' | 'user';
  estimatedValue?: number;
  askingPrice: number;
  isAuction: boolean;
  currentBid: number;
  highestBidder: string;
  highestBidderUid?: string;
  cycleId?: number;
  endsAtMs?: number;
  endsAtRoundTick: number; // seconds left in 4-minute auction cycle
  minIncrement: number;
  bidCount?: number;
  extensionCount?: number;
  lastBidAtMs?: number;
  userHasBid: boolean;
}

export interface AcademyProspect {
  id: string;
  name: string;
  nationality: string;
  position: Position;
  age: number; // 16+
  rating: number;
  potential: number;
  progress: number; // 0 to 100 -> ready to hire/sell at 100
  trait: string;
  preferredFoot?: 'Right' | 'Left' | 'Both';
  skills?: PlayerSkills;
  enrolledAtMs?: number;
  enrolledDateKey?: string;
  trainingDaysRequired?: number; // 10 days standard, 8 days if PRODIGY
  bonusTrainingDays?: number; // extra training days from video fast-track / admin
  isProdigy?: boolean;
  prodigyBreakthroughDay?: number; // optional scheduled breakthrough day (2..6)
  prodigyNotified?: boolean;
  sellValue?: number;
}

export interface YouthIntakeCandidate {
  id: string;
  name: string;
  nationality: string;
  position: Position;
  age: number; // 16..19
  rating: number;
  potential: number;
  trait: string;
  preferredFoot: 'Right' | 'Left' | 'Both';
  skills: PlayerSkills;
  signed?: boolean;
}

export interface DailyYouthIntakeState {
  dateKey: string; // YYYY-MM-DD
  candidates: YouthIntakeCandidate[]; // 3 distinct options each day
  signedCount: number; // 0 -> next free, 1 -> next €2.99, 2 -> next €5.99
  unlockedPaidSlots?: number; // paid slots already purchased today if pending selection
}

export type AchievementCategory =
  | 'Career'
  | 'Matchday'
  | 'Transfers'
  | 'Development'
  | 'Campus'
  | 'Social';

export interface Achievement {
  id: string;
  title: string;
  description: string;
  category: AchievementCategory;
  rarity: 'Uncommon' | 'Rare' | 'Ultra Rare';
  target: number;
  progress: number;
  unlockedAt?: string;
  secret?: boolean;
  rewardCash?: number;
  rewardBoostShots?: number;
  level?: number;
  maxLevel?: number;
  levelTargets?: number[];
  levelRewardsCash?: number[];
  levelRewardsBoosts?: number[];
  lastLeveledSeason?: number;
  seasonal?: boolean;
}

export interface FinancialEntry {
  id: string;
  round: number;
  label: string;
  amount: number; // positive = income, negative = expense
  category: 'Matchday' | 'Sponsor' | 'Wages' | 'Transfers' | 'Campus';
}

export interface TrophyRecord {
  season: number;
  competition: string;
  clubName: string;
}

export type RegionalZoneId =
  | 'eu_east'
  | 'eu_central'
  | 'eu_west'
  | 'us_east'
  | 'us_west'
  | 'asia_pacific';

export interface WeeklyRecommendation {
  id: string;
  player: Player;
  sellingClub: string;
  askingPrice: number;
  reason: string;
  priority: 'Urgent' | 'Upgrade' | 'Future Star';
  signed?: boolean;
}

export interface CareerState {
  id: string;
  season: number;
  currentRound: number; // 1 to totalRounds (22 in 12-team monthly league)
  totalRounds?: number;
  monthLabel?: string;
  divisionTier?: number;
  joinedMidSeason?: boolean;
  countryId?: string;
  countryName?: string;
  leagueName?: string;
  regionId?: RegionalZoneId;
  boostShots?: number;
  // Unified daily video cap: max 30/day, resets at local midnight (00:00)
  dailyVideosDate?: string;
  dailyVideosWatched?: number;
  lastDailyIncomeDate?: string;
  lastDailyMaintenanceDate?: string;
  videoBoostDate?: string;
  videoBoostsToday?: number;
  videoCashDate?: string;
  videoCashToday?: number;
  manager: ManagerProfile;
  userClubId: string;
  clubs: Club[];
  fixtures: Fixture[];
  inbox: InboxMessage[];
  transferMarket: TransferTarget[];
  academy: AcademyProspect[];
  dailyYouthIntake?: DailyYouthIntakeState;
  achievements: Achievement[];
  trainingDoneThisRound: boolean;
  scoutCooldown: boolean;
  financialHistory: FinancialEntry[];
  trophyCabinet: TrophyRecord[];
  lastSavedAt: string;
  lastStaminaRegenAt?: string;
  videoRecoveryDate?: string;
  videoRecoveriesToday?: number;
  videoPhysioDate?: string;
  videoPhysioToday?: number;
  videoAcademyDate?: string;
  videoAcademyToday?: number;
  videoMoraleDate?: string;
  videoMoraleToday?: number;
  videoFreeScoutDate?: string;
  videoFreeScoutToday?: number;
  doubleTrainingXpActive?: boolean;
  unlockedScoutReports?: string[];
  // LiveOps: Bi-weekly events, Bi-monthly collection packs, Weekly shortlist, Store
  claimedEventMilestones?: Record<string, string[]>;
  collectedPackCards?: Record<string, string[]>;
  collectionGrandClaimed?: Record<string, boolean>;
  weeklyShortlistWeekKey?: string;
  weeklyShortlist?: WeeklyRecommendation[];
  purchasedStoreCount?: number;
  unlockedLogoFonts?: CrestFontId[];
  unlockedKitAddons?: KitAddonId[];
  onlineLeagueKey?: OnlineLeagueKey;
  scoutPassTier?: ScoutPassTier;
  scoutPassMatchesLeft?: number;
  scoutPassSeason?: number;
  campusUpgradeDiscountPct?: number;
  unlockedRareEmblems?: CrestEmblem[];
  goatLeague?: GoatLeagueState;
  seasonHistory?: SeasonArchiveRecord[];
  tournaments?: SeasonTournamentsState;
  matchNotificationsEnabled?: boolean;
  seasonStartDateKey?: string;
  referralStats?: {
    invitedCount: number;
    friendsWith3Wins: number;
    friendsCampusBuilt: number;
    friendsElite: number;
    redeemedByCode?: string;
    claimedBonusIds: string[];
  };
}

export interface PresetClubOption {
  id: string;
  name: string;
  shortName: string;
  city: string;
  stadiumName: string;
  tierLabel: string;
  difficulty: 'Title Contender' | 'European Push' | 'Rebuild' | 'Underdog';
  boardObjective: string;
  objectiveTargetPos: number;
  budget: number;
  avgRating: number;
  crest: CrestConfig;
  description: string;
}

export type ActiveTab =
  | 'overview'
  | 'squad'
  | 'scouting'
  | 'matchday'
  | 'transfers'
  | 'training'
  | 'academy'
  | 'campus'
  | 'competitions';
