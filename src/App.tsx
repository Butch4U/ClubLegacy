import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, sendEmailVerification, signOut, User } from 'firebase/auth';
import { deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  ArrowLeft,
  ArrowLeftRight,
  Award,
  Bot,
  Building2,
  Dumbbell,
  Eye,
  Flame,
  Gift,
  Globe,
  GraduationCap,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Maximize2,
  MessageSquare,
  Minimize2,
  Palette,
  Play,
  RotateCw,
  Shield,
  ShoppingBag,
  Trophy,
  Users,
  X,
  Zap,
} from 'lucide-react';
import type { AdminTestAction } from './components/AdminTestModal';
import { AuthScreen } from './components/AuthScreen';
import { GameLogo } from './components/GameLogo';
import type { CompetitionsSubTab } from './components/CompetitionsAchievementsView';
import type { FriendsDrawerTab } from './components/FriendsChatDrawer';
import type { LiveMatchResult } from './components/LiveMatchView';
import type { LiveOpsTab } from './components/LiveOpsShopModal';
import { ManagerAvatar, resolveAvatarConfig } from './components/ManagerAvatar';
import { MusicControlWidget } from './components/MusicControlWidget';
import { OfflineIndicator, PWAInstallButton, PWAStatusBanner } from './components/PWAInstallButton';
import type { VideoPerkKey } from './components/VideoPerksModal';
import { useLanguage } from './contexts/LanguageContext';
import {
  clearAllClubLegacyLocalStorage,
  decryptLocalData,
  isEncryptedPayload,
} from './utils/cryptoVault';
import {
  auth,
  completePendingRedirectSignIn,
  db,
  ensureUserProfiles,
  FriendRequestPolicy,
  LoginProviderTag,
  makePairId,
  SyncedUserAccount,
  updatePublicManagerName,
} from './firebase';
import { generateRandomFunnyManagerName } from './utils/funnyManagerNames';
import {
  capturePendingReferralCode,
  clearPendingReferralCode,
  REFERRAL_WELCOME_BONUS,
  redeemReferralCode,
  ReferralRecord,
  subscribeMyReferrals,
  syncMyReferralProgress,
} from './services/referrals';
import type { OnboardingSubmission } from './data/clubGenerator';
import { OverviewHub } from './components/OverviewHub';
import { SponsorVideoConfig, SponsorVideoModal } from './components/SponsorVideoModal';
import { AdBannerSlot } from './components/AdBannerSlot';
import { useDebouncedCareerStorage } from './hooks/useDebouncedCareerStorage';
import { useRotatedTouchScrollAssist } from './hooks/useRotatedTouchScrollAssist';
import { completeFinishedFacilityUpgrades } from './state/campusActions';
import { validateManagerName } from './utils/contentFilter';
import { musicEngine } from './utils/musicEngine';

// Lazy-loaded heavy tabs & modals for faster initial PWA/TWA load
const AdminTestModal = lazy(() =>
  import('./components/AdminTestModal').then((m) => ({ default: m.AdminTestModal }))
);
const AvatarCustomizer = lazy(() =>
  import('./components/AvatarCustomizer').then((m) => ({ default: m.AvatarCustomizer }))
);
const BoostShotsModal = lazy(() =>
  import('./components/BoostShotsModal').then((m) => ({ default: m.BoostShotsModal }))
);
const CampusFinancesView = lazy(() =>
  import('./components/CampusFinancesView').then((m) => ({ default: m.CampusFinancesView }))
);
const CompetitionsAchievementsView = lazy(() =>
  import('./components/CompetitionsAchievementsView').then((m) => ({
    default: m.CompetitionsAchievementsView,
  }))
);
const FriendlyMatchModal = lazy(() =>
  import('./components/FriendlyMatchModal').then((m) => ({ default: m.FriendlyMatchModal }))
);
const FriendsChatDrawer = lazy(() =>
  import('./components/FriendsChatDrawer').then((m) => ({ default: m.FriendsChatDrawer }))
);
const KitDesignerModal = lazy(() =>
  import('./components/KitDesignerModal').then((m) => ({ default: m.KitDesignerModal }))
);
const LiveMatchView = lazy(() =>
  import('./components/LiveMatchView').then((m) => ({ default: m.LiveMatchView }))
);
const LiveOpsShopModal = lazy(() =>
  import('./components/LiveOpsShopModal').then((m) => ({ default: m.LiveOpsShopModal }))
);
const LogoMakerModal = lazy(() =>
  import('./components/LogoMakerModal').then((m) => ({ default: m.LogoMakerModal }))
);
const PrivacyAccountModal = lazy(() =>
  import('./components/PrivacyAccountModal').then((m) => ({ default: m.PrivacyAccountModal }))
);
const TutorialOverlay = lazy(() =>
  import('./components/TutorialOverlay').then((m) => ({ default: m.TutorialOverlay }))
);
const OnboardingFlow = lazy(() =>
  import('./components/OnboardingFlow').then((m) => ({ default: m.OnboardingFlow }))
);
const OpponentScoutView = lazy(() =>
  import('./components/OpponentScoutView').then((m) => ({ default: m.OpponentScoutView }))
);
const PaymentCheckoutModal = lazy(() =>
  import('./components/PaymentCheckoutModal').then((m) => ({ default: m.PaymentCheckoutModal }))
);
const SeasonReviewModal = lazy(() =>
  import('./components/SeasonReviewModal').then((m) => ({ default: m.SeasonReviewModal }))
);
const SquadTacticsView = lazy(() =>
  import('./components/SquadTacticsView').then((m) => ({ default: m.SquadTacticsView }))
);
const SupportDeskModal = lazy(() =>
  import('./components/SupportDeskModal').then((m) => ({ default: m.SupportDeskModal }))
);
const TrainingAcademyView = lazy(() =>
  import('./components/TrainingAcademyView').then((m) => ({ default: m.TrainingAcademyView }))
);
const TransfersView = lazy(() =>
  import('./components/TransfersView').then((m) => ({ default: m.TransfersView }))
);
const VideoPerksModal = lazy(() =>
  import('./components/VideoPerksModal').then((m) => ({ default: m.VideoPerksModal }))
);
const YouthAcademyView = lazy(() =>
  import('./components/YouthAcademyView').then((m) => ({ default: m.YouthAcademyView }))
);
import {
  buildGraduatedSeniorPlayer,
  enrollYouthCandidate,
  generateDailyYouthCandidates,
  getNextDailyIntakeSlot,
  getTraineeProgress,
  normalizeAcademyProspect,
  PRODIGY_TRAINING_DAYS,
  STANDARD_TRAINING_DAYS,
  syncYouthAcademyState,
} from './data/youthAcademyEngine';
import { ASSETS, formatMoney } from './data/assets';
import {
  BOOST_SHOT_PACKS,
  BoostShotType,
  EvaluatedSponsorOffer,
  GoatStadiumSponsorOffer,
  getAmbitionById,
  getStaminaDotColor,
} from './data/clubExtras';
import {
  autoPickLineup,
  calculateMatchdayEconomics,
  calculatePlayerValue,
  calculatePlayerWage,
  createInitialAchievements,
  createNewCareer,
  generatePlayer,
  generateTransferMarket,
  getClubAverageRating,
  getClubMaxAllowedOvr,
  getMonthSeasonLabel,
  reseedMonthlyDivision,
  sortLeagueTable,
  uid,
} from './data/clubGenerator';
import {
  AUCTION_CYCLE_MS,
  DAILY_INCOME_MULTIPLIER,
  FACILITY_KEYS,
  MAX_FACILITY_LEVEL,
  MAX_SELLABLE_AGE,
  RETIRE_AGE,
  TRANSFER_SELLER_SHARE,
  applyDailyBuildingMaintenanceDecay,
  calculateDailyClubIncome,
  createInitialFacilityCondition,
  formatDurationHours,
  getFacilityBlueprint,
  getFacilityCondition,
  getFacilityLevel,
  getFacilityMaintenanceCost,
  getFacilityUpgradeCost,
  getUpgradeDurationHours,
  getVideosNeededForUpgrade,
} from './data/campusConfig';
import {
  ALL_STORE_PACKS,
  MAX_VIDEOS_PER_DAY,
  formatMidnightResetCountdown,
  generateWeeklyRecommendations,
  getActiveBiMonthlyCollection,
  getCurrentIsoWeekKey,
  getDailyVideosRemaining,
  getDailyVideosUsed,
  getFixtureRegionalSchedule,
  getLocalDateKey,
  getRegionForCountry,
  getRegionalZone,
  getScoutAdvantageForMatch,
} from './data/liveOpsCatalog';
import {
  GoatDailyOpponent,
  GoatRewardTier,
  buildPlayableGoatClub,
  computeManagerSkillRating,
  ensureGoatLeagueState,
  getDefaultOnlineLeagueKey,
  getSkillBracket,
  getUserGoatRank,
  isStandardFairPool,
} from './data/goatLeagueEngine';
import { resolveClubKits } from './data/kitCatalog';
import {
  advanceTournamentsWithSeasonDay,
  applyOnlineScheduleToLeagueFixtures,
  buildSeasonArchiveRecord,
  buildSeasonTournaments,
  computeUserTournamentStats,
  formatFixtureNextTime,
  formatKickoffCountdown,
  getNextUpcomingOfficialFixtures,
  isFixtureKickoffReached,
  mergeOnlinePeersIntoTournaments,
} from './data/onlineScheduleEngine';
import {
  dispatchMatchNotification,
  getSavedMatchNotificationsEnabled,
  requestMatchNotificationPermission,
  saveMatchNotificationsEnabled,
} from './services/matchNotifications';
import {
  SharedAuctionDoc,
  closeSharedAuction,
  computeAuctionBidOutcome,
  getAuctionCycleInfo,
  placeSharedAuctionBid,
  publishUserAuctionListing,
  sharedAuctionToTarget,
  subscribeOpenTransferAuctions,
} from './services/transferAuctions';
import {
  DRILL_MAP,
  estimateSessionImpact,
  getClubReadiness,
} from './data/trainingCatalog';
import {
  ActiveTab,
  CareerState,
  Club,
  ClubAmbitionId,
  ClubKits,
  CrestConfig,
  CrestEmblem,
  CrestFontId,
  FacilityKey,
  Fixture,
  ManagerAvatarConfig,
  OnlineLeagueKey,
  Player,
  Position,
  RegionalZoneId,
  Tactics,
  TrainingSessionSummary,
} from './types/game';
import { soundEngine } from './utils/sound';
import {
  OnlineDivisionEntry,
  OnlineDivisionMeta,
  OnlineMatchRecord,
  buildPlayableOnlineClub,
  recordOnlineMatchResult,
  subscribeToOnlineDivision,
  syncClubToOnlineChampionsDivision,
  syncClubToOnlineCupDivision,
  syncClubToOnlineDivision,
} from './services/onlineLeague';
import { BillingCheckoutResult, PlayProductSku } from './services/playBilling';
import { RewardedAdProvider, verifyAndLogAdReward } from './services/rewardedAds';

const STORAGE_KEY = 'club_legacy_careers_v1';
// 20 hours = 100% stamina -> 5% per hour -> +1% every 12 minutes (720,000 ms)
const STAMINA_REGEN_TICK_MS = 12 * 60 * 1000;
const MAX_VIDEO_RECOVERIES_PER_DAY = 6;
const MAX_VIDEO_BOOSTS_PER_DAY = 4;
const MAX_VIDEO_CASH_PER_DAY = 4;
const MAX_VIDEO_PHYSIO_PER_DAY = 3;
const MAX_VIDEO_ACADEMY_PER_DAY = 2;
const MAX_VIDEO_MORALE_PER_DAY = 2;
const MAX_VIDEO_SCOUT_PER_DAY = 2;
const VIDEO_CASH_GRANT = 650_000;

function getTodayDateKey(): string {
  return getLocalDateKey();
}

function applyPassiveStaminaRegen(career: CareerState, nowMs = Date.now()): { career: CareerState; gained: number } {
  const anchorStr = career.lastStaminaRegenAt ?? career.lastSavedAt;
  const anchorMs = anchorStr ? Date.parse(anchorStr) : nowMs;
  if (Number.isNaN(anchorMs) || nowMs <= anchorMs) {
    return {
      career: career.lastStaminaRegenAt ? career : { ...career, lastStaminaRegenAt: new Date(nowMs).toISOString() },
      gained: 0,
    };
  }

  const elapsed = nowMs - anchorMs;
  const ticks = Math.floor(elapsed / STAMINA_REGEN_TICK_MS);
  if (ticks <= 0) {
    return { career, gained: 0 };
  }

  const userClub = career.clubs.find((c) => c.id === career.userClubId);
  const needsRegen = userClub ? userClub.squad.some((p) => p.stamina < 100) : false;
  const nextAnchorIso = new Date(anchorMs + ticks * STAMINA_REGEN_TICK_MS).toISOString();

  if (!needsRegen) {
    return {
      career: { ...career, lastStaminaRegenAt: new Date(nowMs).toISOString() },
      gained: 0,
    };
  }

  const updatedClubs = career.clubs.map((cl) =>
    cl.id === career.userClubId
      ? {
          ...cl,
          squad: cl.squad.map((p) => ({
            ...p,
            stamina: Math.min(100, p.stamina + ticks),
          })),
        }
      : cl
  );

  return {
    career: {
      ...career,
      clubs: updatedClubs,
      lastStaminaRegenAt: nextAnchorIso,
    },
    gained: ticks,
  };
}

const ONE_TIME_REFILL_KEY = 'club_legacy_test_refill_1';

function hydrateParsedCareers(parsed: unknown): CareerState[] {
  if (!Array.isArray(parsed)) return [];
  const nowMs = Date.now();
  const shouldRefillOnce = !window.localStorage.getItem(ONE_TIME_REFILL_KEY);
  const loaded = parsed.map((c: CareerState) => {
    if (shouldRefillOnce) {
      return {
        ...c,
        lastStaminaRegenAt: new Date(nowMs).toISOString(),
        clubs: c.clubs.map((cl) =>
          cl.id === c.userClubId
            ? {
                ...cl,
                squad: cl.squad.map((p) => ({ ...p, stamina: 100 })),
              }
            : cl
        ),
      };
    }
    return applyPassiveStaminaRegen(c, nowMs).career;
  });
  if (shouldRefillOnce) {
    try {
      window.localStorage.setItem(ONE_TIME_REFILL_KEY, 'done');
    } catch {
      // ignore
    }
  }
  return loaded;
}

function loadSavedCareersSync(): { careers: CareerState[]; needsAsyncDecrypt: boolean } {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { careers: [], needsAsyncDecrypt: false };
    if (isEncryptedPayload(raw)) {
      return { careers: [], needsAsyncDecrypt: true };
    }
    return { careers: hydrateParsedCareers(JSON.parse(raw)), needsAsyncDecrypt: false };
  } catch {
    return { careers: [], needsAsyncDecrypt: false };
  }
}

function getCampusLevelSum(club: Club | undefined): number {
  if (!club) return 0;
  return Object.values(club.facilities ?? {}).reduce((sum, lv) => sum + (Number(lv) || 0), 0);
}

function applyAchievementChecks(
  career: CareerState,
  onUnlock?: (title: string) => void
): CareerState {
  const userClub = career.clubs.find((c) => c.id === career.userClubId);
  const m = career.manager;
  const totalMatches = m.careerWins + m.careerDraws + m.careerLosses;
  const campusSum = getCampusLevelSum(userClub);
  const sponsorCount =
    (userClub?.activeSponsor ? 1 : 0) + (userClub?.activeStadiumSponsor ? 1 : 0);
  const budgetMillions = userClub ? Math.floor(Math.max(0, userClub.budget) / 1_000_000) : 0;
  const wonderkidCount = userClub
    ? userClub.squad.filter((p) => Boolean(p.isWonderkid)).length
    : 0;
  const goatMatches = career.goatLeague?.userPlayed ?? 0;
  const goatWins = career.goatLeague?.userWins ?? 0;
  const refStats = career.referralStats;

  // Backfill any newly introduced achievements onto existing saved careers
  const existingMap = new Map(career.achievements.map((a) => [a.id, a]));
  const catalog = createInitialAchievements();
  let backfilled = false;
  const mergedAchievements = catalog.map((tpl) => {
    const existing = existingMap.get(tpl.id);
    if (existing) {
      const currentLevel = existing.level ?? 0;
      const maxLevel = tpl.maxLevel ?? 1;
      const upgradedLevels = (existing.maxLevel ?? 1) < maxLevel;
      if (upgradedLevels) backfilled = true;
      const targetIdx = Math.min(currentLevel, Math.max(0, (tpl.levelTargets?.length ?? 1) - 1));
      return {
        ...tpl,
        ...existing,
        description: tpl.description,
        maxLevel: tpl.maxLevel,
        levelTargets: tpl.levelTargets,
        levelRewardsCash: tpl.levelRewardsCash,
        levelRewardsBoosts: tpl.levelRewardsBoosts,
        seasonal: tpl.seasonal,
        unlockedAt:
          maxLevel > 1 && currentLevel < maxLevel ? undefined : existing.unlockedAt,
        target: tpl.levelTargets ? tpl.levelTargets[targetIdx] : tpl.target,
        rewardCash: tpl.levelRewardsCash ? tpl.levelRewardsCash[targetIdx] : tpl.rewardCash,
        rewardBoostShots: tpl.levelRewardsBoosts
          ? tpl.levelRewardsBoosts[targetIdx]
          : tpl.rewardBoostShots,
      };
    }
    backfilled = true;
    return tpl;
  });

  const progressMap: Record<string, number> = {
    first_steps: totalMatches >= 1 ? 1 : 0,
    top_dog_1: m.careerWins,
    top_dog_2: m.careerWins,
    top_dog_3: m.careerWins,
    goal_machine_1: m.careerGoals,
    goal_machine_2: m.careerGoals,
    goal_machine_3: m.careerGoals,
    golden_glove_1: m.careerCleanSheets,
    golden_glove_2: m.careerCleanSheets,
    golden_glove_3: m.careerCleanSheets,
    gentleman: m.fairPlayMatches,
    mogul: m.playersTraded,
    level_up: m.playersLeveledUp,
    youth_pioneer: m.youthPromoted,
    tactical_lab: m.friendliesPlayed,
    league_champion: career.trophyCabinet.length,
    campus_builder_1: campusSum,
    campus_builder_2: campusSum,
    sponsor_tycoon: sponsorCount,
    wealthy_club: budgetMillions,
    wonderkid_scout: wonderkidCount,
    goat_contender: goatMatches,
    goat_champion: goatWins,
    invite_first_friend: refStats?.invitedCount ?? 0,
    invite_three_friends: refStats?.invitedCount ?? 0,
    friend_first_wins: refStats?.friendsWith3Wins ?? 0,
    friend_campus_built: refStats?.friendsCampusBuilt ?? 0,
    friend_elite_rise: refStats?.friendsElite ?? 0,
    recession: userClub && userClub.budget < 0 ? 1 : 0,
    leveled_clean_sheets: m.seasonCleanSheets ?? 0,
    leveled_season_goals: m.seasonGoals ?? 0,
    leveled_season_wins: m.seasonWins ?? 0,
    leveled_player_growth: m.seasonLevelUps ?? 0,
    leveled_transfer_master: m.seasonTransfers ?? 0,
    leveled_early_retire: m.earlyRetirements ?? 0,
    leveled_campus_empire: campusSum,
    leveled_goat_hunter: career.goatLeague?.userGoals ?? 0,
    leveled_trophy_dynasty: career.trophyCabinet.length,
    leveled_fair_play: m.fairPlayMatches,
  };

  let changed = backfilled;
  let bonusCashEarned = 0;
  let bonusBoostsEarned = 0;

  const updatedAchievements = mergedAchievements.map((ach) => {
    // Progressive 5-level achievements (strictly max 1 level gained per season / month)
    if (ach.maxLevel && ach.maxLevel > 1 && ach.levelTargets && ach.levelTargets.length > 0) {
      const currentLevel = ach.level ?? 0;
      const maxLevel = ach.maxLevel;
      const rawProgress = progressMap[ach.id] ?? ach.progress;
      const nextProgress = ach.seasonal ? rawProgress : Math.max(ach.progress, rawProgress);
      const earnedThisSeason = ach.lastLeveledSeason === career.season;
      const activeIdx = Math.min(currentLevel, ach.levelTargets.length - 1);
      const activeTarget = ach.levelTargets[activeIdx];

      if (currentLevel < maxLevel && !earnedThisSeason && nextProgress >= activeTarget) {
        const newLevel = currentLevel + 1;
        const cashReward = ach.levelRewardsCash?.[activeIdx] ?? ach.rewardCash ?? 0;
        const boostReward = ach.levelRewardsBoosts?.[activeIdx] ?? ach.rewardBoostShots ?? 0;
        const nextIdx = Math.min(newLevel, ach.levelTargets.length - 1);
        changed = true;
        bonusCashEarned += cashReward;
        bonusBoostsEarned += boostReward;
        onUnlock?.(`${ach.title} (Lv.${newLevel}/${maxLevel})`);
        soundEngine.playAchievement();
        return {
          ...ach,
          level: newLevel,
          progress: nextProgress,
          target: ach.levelTargets[nextIdx],
          rewardCash: ach.levelRewardsCash?.[nextIdx] ?? cashReward,
          rewardBoostShots: ach.levelRewardsBoosts?.[nextIdx] ?? boostReward,
          lastLeveledSeason: career.season,
          unlockedAt: newLevel >= maxLevel ? new Date().toISOString() : ach.unlockedAt,
        };
      }

      if (nextProgress !== ach.progress) {
        changed = true;
        return { ...ach, progress: nextProgress };
      }
      return ach;
    }

    const nextProgress = Math.max(ach.progress, progressMap[ach.id] ?? ach.progress);
    const newlyUnlocked = !ach.unlockedAt && nextProgress >= ach.target;
    if (newlyUnlocked) {
      changed = true;
      bonusCashEarned += ach.rewardCash ?? 0;
      bonusBoostsEarned += ach.rewardBoostShots ?? 0;
      onUnlock?.(ach.title);
      soundEngine.playAchievement();
      return {
        ...ach,
        progress: nextProgress,
        unlockedAt: new Date().toISOString(),
      };
    }
    if (nextProgress !== ach.progress) {
      changed = true;
      return { ...ach, progress: nextProgress };
    }
    return ach;
  });

  if (!changed) return career;

  const nextClubs =
    bonusCashEarned > 0
      ? career.clubs.map((cl) =>
          cl.id === career.userClubId ? { ...cl, budget: cl.budget + bonusCashEarned } : cl
        )
      : career.clubs;

  return {
    ...career,
    clubs: nextClubs,
    boostShots: (career.boostShots ?? 7) + bonusBoostsEarned,
    achievements: updatedAchievements,
  };
}

export default function App() {
  const { langCode, setLanguage, allLanguages, t } = useLanguage();
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [guestMode, setGuestMode] = useState(false);
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [loginProviderTag, setLoginProviderTag] = useState<LoginProviderTag>('google');
  const [syncedAccount, setSyncedAccount] = useState<SyncedUserAccount | null>(null);
  const [friendsOpen, setFriendsOpen] = useState(false);
  const [friendsInitialTab, setFriendsInitialTab] = useState<FriendsDrawerTab>('friends');
  const [pendingFriendCount, setPendingFriendCount] = useState(0);
  const [referrals, setReferrals] = useState<ReferralRecord[]>([]);
  const [pendingRefCode, setPendingRefCode] = useState<string | null>(() =>
    capturePendingReferralCode()
  );
  const [supportOpen, setSupportOpen] = useState(false);
  const [privacyModalOpen, setPrivacyModalOpen] = useState(false);
  const [tutorialOpen, setTutorialOpen] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('club_legacy_tutorial_done_v1') !== '1';
    } catch {
      return false;
    }
  });
  const [videoPerksOpen, setVideoPerksOpen] = useState(false);
  const [liveOpsModal, setLiveOpsModal] = useState<{ open: boolean; tab: LiveOpsTab }>({
    open: false,
    tab: 'shop',
  });
  const [seasonReviewOpen, setSeasonReviewOpen] = useState(false);
  const [logoMakerOpen, setLogoMakerOpen] = useState(false);
  const [kitDesignerOpen, setKitDesignerOpen] = useState(false);
  const [checkoutPackId, setCheckoutPackId] = useState<PlayProductSku | null>(null);
  const [pendingAcademyCandidateId, setPendingAcademyCandidateId] = useState<string | null>(null);
  const [competitionsSubTab, setCompetitionsSubTab] = useState<CompetitionsSubTab>('table');
  const [friendlyPickerOpen, setFriendlyPickerOpen] = useState(false);
  const [blockedUids, setBlockedUids] = useState<Set<string>>(() => new Set());
  const [showCreateClubScreen, setShowCreateClubScreen] = useState(false);
  const [sharedAuctions, setSharedAuctions] = useState<SharedAuctionDoc[]>([]);
  const sharedAuctionsRef = React.useRef<SharedAuctionDoc[]>([]);
  sharedAuctionsRef.current = sharedAuctions;
  const firebaseUserRef = React.useRef<User | null>(null);
  firebaseUserRef.current = firebaseUser;

  const initialLoadRef = React.useRef<{ careers: CareerState[]; needsAsyncDecrypt: boolean } | null>(
    null
  );
  if (initialLoadRef.current === null) {
    initialLoadRef.current = loadSavedCareersSync();
  }
  const [savedCareers, setSavedCareers] = useState<CareerState[]>(
    () => initialLoadRef.current?.careers ?? []
  );
  const [storageHydrated, setStorageHydrated] = useState<boolean>(
    () => !initialLoadRef.current?.needsAsyncDecrypt
  );
  const [activeCareerId, setActiveCareerId] = useState<string | null>(
    () => initialLoadRef.current?.careers[0]?.id ?? null
  );
  const [activeTab, setActiveTab] = useState<ActiveTab>(() => {
    if (typeof window === 'undefined') return 'overview';
    const viewParam = new URLSearchParams(window.location.search).get('view');
    const allowed: ActiveTab[] = [
      'overview',
      'squad',
      'scouting',
      'transfers',
      'training',
      'academy',
      'campus',
      'competitions',
    ];
    return viewParam && allowed.includes(viewParam as ActiveTab)
      ? (viewParam as ActiveTab)
      : 'overview';
  });
  const [activeMatchFixture, setActiveMatchFixture] = useState<Fixture | null>(null);
  const mainScrollRef = React.useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (mainScrollRef.current) {
      mainScrollRef.current.scrollTop = 0;
    }
  }, [activeTab]);
  const [videoModalState, setVideoModalState] = useState<
    | { mode: 'stamina' }
    | { mode: 'boost' }
    | { mode: 'cash' }
    | { mode: 'physio' }
    | { mode: 'double_xp' }
    | { mode: 'academy' }
    | { mode: 'morale' }
    | { mode: 'free_scout' }
    | { mode: 'collection_pack' }
    | { mode: 'scout'; clubId: string; clubName: string }
    | { mode: 'facility_upgrade'; facilityKey: FacilityKey; facilityName: string }
    | { mode: 'facility_speedup'; facilityKey: FacilityKey; facilityName: string }
    | { mode: 'facility_maintain'; facilityKey: FacilityKey; facilityName: string }
    | { mode: 'unlock_logo_font'; fontId: CrestFontId; fontLabel: string }
    | null
  >(null);
  const [boostModalState, setBoostModalState] = useState<{ open: boolean; playerId?: string | null }>({
    open: false,
    playerId: null,
  });
  const [draftAvatar, setDraftAvatar] = useState<ManagerAvatarConfig | null>(null);
  const [draftManagerName, setDraftManagerName] = useState('');
  const [exitDialogOpen, setExitDialogOpen] = useState(false);
  const [isBrowserFullscreen, setIsBrowserFullscreen] = useState<boolean>(() =>
    typeof document !== 'undefined' && Boolean(document.fullscreenElement)
  );
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [lastSessionSummary, setLastSessionSummary] = useState<TrainingSessionSummary | null>(null);
  const [toast, setToast] = useState<{ title: string; detail?: string } | null>(null);
  const [forceLandscape, setForceLandscape] = useState(true);
  useRotatedTouchScrollAssist(forceLandscape);
  const [onlineDivisionMeta, setOnlineDivisionMeta] = useState<OnlineDivisionMeta | null>(null);
  const [onlineEntries, setOnlineEntries] = useState<OnlineDivisionEntry[]>([]);
  const [onlineMatches, setOnlineMatches] = useState<OnlineMatchRecord[]>([]);
  const [onlineChampionsMeta, setOnlineChampionsMeta] = useState<OnlineDivisionMeta | null>(null);
  const [onlineChampionsEntries, setOnlineChampionsEntries] = useState<OnlineDivisionEntry[]>([]);
  const [onlineChampionsMatches, setOnlineChampionsMatches] = useState<OnlineMatchRecord[]>([]);
  const [onlineCupMeta, setOnlineCupMeta] = useState<OnlineDivisionMeta | null>(null);
  const [onlineCupEntries, setOnlineCupEntries] = useState<OnlineDivisionEntry[]>([]);
  const [onlineCupMatches, setOnlineCupMatches] = useState<OnlineMatchRecord[]>([]);
  const [onlineSyncStatus, setOnlineSyncStatus] = useState<
    'idle' | 'syncing' | 'synced' | 'guest' | 'error'
  >('guest');
  const [onlineChallengeTarget, setOnlineChallengeTarget] = useState<{
    entry: OnlineDivisionEntry;
    playableClub: Club;
  } | null>(null);
  const [goatMatchTarget, setGoatMatchTarget] = useState<{
    opponent: GoatDailyOpponent;
    playableClub: Club;
  } | null>(null);
  const [tournamentMatchTarget, setTournamentMatchTarget] = useState<{
    fixture: Fixture;
    playableOpponent: Club;
  } | null>(null);
  const [matchNotificationsEnabled, setMatchNotificationsEnabled] = useState<boolean>(() =>
    getSavedMatchNotificationsEnabled()
  );

  useEffect(() => {
    let resolved = false;
    void completePendingRedirectSignIn();
    const unsub = onAuthStateChanged(auth, (user) => {
      resolved = true;
      setFirebaseUser(user);
      if (user) {
        setGuestMode(false);
      } else {
        setSyncedAccount(null);
      }
      setAuthReady(true);
    });
    // Failsafe so slow/offline Firebase initialization can never freeze the app on Loading screen
    const fallbackTimer = window.setTimeout(() => {
      if (!resolved) {
        setAuthReady(true);
      }
    }, 4_000);
    return () => {
      window.clearTimeout(fallbackTimer);
      unsub();
    };
  }, []);

  useEffect(() => {
    const syncFullscreen = () => {
      setIsBrowserFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', syncFullscreen);

    // Gently enter full screen on the first user gesture when opened directly in a top-level browser tab
    let autoRequested = false;
    const handleFirstGestureFullscreen = () => {
      if (autoRequested) return;
      autoRequested = true;
      window.removeEventListener('pointerdown', handleFirstGestureFullscreen);
      try {
        const isTopWindow = window.self === window.top;
        const alreadyInstalledFullscreen =
          window.matchMedia('(display-mode: fullscreen)').matches ||
          window.matchMedia('(display-mode: standalone)').matches;
        if (
          isTopWindow &&
          !alreadyInstalledFullscreen &&
          !document.fullscreenElement &&
          document.documentElement.requestFullscreen
        ) {
          void document.documentElement
            .requestFullscreen()
            .then(() => {
              const orientation = screen.orientation as ScreenOrientation & {
                lock?: (orientation: string) => Promise<void>;
              };
              if (orientation?.lock) {
                return orientation.lock('landscape').catch(() => {});
              }
            })
            .catch(() => {});
        } else {
          const orientation = screen.orientation as ScreenOrientation & {
            lock?: (orientation: string) => Promise<void>;
          };
          if (orientation?.lock) {
            void orientation.lock('landscape').catch(() => {});
          }
        }
      } catch {
        // Ignore cross-origin iframe or browser fullscreen restrictions
      }
    };
    window.addEventListener('pointerdown', handleFirstGestureFullscreen, { passive: true });

    return () => {
      document.removeEventListener('fullscreenchange', syncFullscreen);
      window.removeEventListener('pointerdown', handleFirstGestureFullscreen);
    };
  }, []);

  const handleRequestLandscapeFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
        setIsBrowserFullscreen(false);
        return;
      }
      const docEl = document.documentElement;
      if (!document.fullscreenElement && docEl.requestFullscreen) {
        await docEl.requestFullscreen();
        setIsBrowserFullscreen(true);
      }
      const orientation = screen.orientation as ScreenOrientation & {
        lock?: (orientation: string) => Promise<void>;
      };
      if (orientation?.lock) {
        await orientation.lock('landscape');
      }
    } catch {
      // Orientation lock or fullscreen may be restricted by browser/iframe; CSS landscape stage handles rotation cleanly
      setForceLandscape(true);
    }
  }, []);

  const showToast = useCallback((title: string, detail?: string) => {
    setToast({ title, detail });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(id);
  }, [toast]);

  const career = useMemo(
    () => savedCareers.find((c) => c.id === activeCareerId) ?? null,
    [savedCareers, activeCareerId]
  );

  // Decrypt AES-256-GCM encrypted local career saves on startup before enabling persistence writes
  useEffect(() => {
    if (storageHydrated) return;
    let active = true;
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      setStorageHydrated(true);
      return;
    }
    const failsafeTimer = window.setTimeout(() => {
      if (active) setStorageHydrated(true);
    }, 3_500);
    void decryptLocalData(raw, 'career')
      .then((plaintext) => {
        if (!active) return;
        if (plaintext) {
          try {
            const hydrated = hydrateParsedCareers(JSON.parse(plaintext)).slice(0, 1);
            setSavedCareers(hydrated);
            setActiveCareerId(hydrated[0]?.id ?? null);
          } catch {
            // Corrupt save ignored cleanly
          }
        }
        window.clearTimeout(failsafeTimer);
        setStorageHydrated(true);
      })
      .catch(() => {
        window.clearTimeout(failsafeTimer);
        if (active) setStorageHydrated(true);
      });
    return () => {
      active = false;
      window.clearTimeout(failsafeTimer);
    };
  }, [storageHydrated]);

  // Debounced AES-256-GCM encrypted localStorage persistence with unload/visibility flush
  useDebouncedCareerStorage(STORAGE_KEY, savedCareers, 1200, storageHydrated);

  // Football Background Music Engine lifecycle (auto-unlock on first gesture, pause on hidden tab)
  useEffect(() => {
    const unlockAudio = () => {
      musicEngine.startIfEnabled();
    };
    const handleVisibility = () => {
      musicEngine.handleVisibilityChange(document.visibilityState === 'hidden');
    };

    window.addEventListener('pointerdown', unlockAudio, { once: true });
    window.addEventListener('keydown', unlockAudio, { once: true });
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  // Duck background soundtrack while a sponsor video modal is open
  useEffect(() => {
    musicEngine.setDucked(Boolean(videoModalState));
  }, [videoModalState]);

  // Boost stadium crowd & matchday energy during live matches
  useEffect(() => {
    musicEngine.setMatchBoost(Boolean(activeMatchFixture));
  }, [activeMatchFixture]);

  // Live Online Multiplayer Division Sync (Regional <=10 OVR Band in Firestore)
  const activeUserClubForSync = useMemo(
    () => (career ? career.clubs.find((cl) => cl.id === career.userClubId) ?? null : null),
    [career]
  );

  const syncOnlineDivisionNow = useCallback(async () => {
    if (!firebaseUser || !career || !activeUserClubForSync) {
      setOnlineSyncStatus(firebaseUser ? 'idle' : 'guest');
      return;
    }
    setOnlineSyncStatus('syncing');
    try {
      const regionId: RegionalZoneId = career.regionId ?? getRegionForCountry(career.countryId);
      const onlineLeagueKey: OnlineLeagueKey = getDefaultOnlineLeagueKey(career.countryId);
      const pool: 'standard' | 'pro' = isStandardFairPool(career) ? 'standard' : 'pro';
      const skillBracketId = getSkillBracket(
        computeManagerSkillRating(career, activeUserClubForSync)
      ).id;
      const clStats = computeUserTournamentStats(
        career.tournaments,
        activeUserClubForSync.id,
        'Champions'
      );
      const cupStats = computeUserTournamentStats(
        career.tournaments,
        activeUserClubForSync.id,
        'Cup'
      );
      const [meta, clMeta, cupMeta] = await Promise.all([
        syncClubToOnlineDivision(
          firebaseUser,
          activeUserClubForSync,
          career.manager.name,
          regionId,
          Date.now(),
          { onlineLeagueKey, pool, skillBracketId }
        ),
        career.tournaments?.userInChampions !== false
          ? syncClubToOnlineChampionsDivision(
              firebaseUser,
              activeUserClubForSync,
              career.manager.name,
              regionId,
              Date.now(),
              { onlineLeagueKey, pool, skillBracketId },
              clStats
            )
          : Promise.resolve(null),
        syncClubToOnlineCupDivision(
          firebaseUser,
          activeUserClubForSync,
          career.manager.name,
          regionId,
          Date.now(),
          { onlineLeagueKey, pool, skillBracketId },
          cupStats
        ),
      ]);
      setOnlineDivisionMeta(meta);
      setOnlineChampionsMeta(clMeta);
      setOnlineCupMeta(cupMeta);
      setOnlineSyncStatus('synced');
    } catch (err) {
      console.warn('Online division sync failed:', err);
      setOnlineSyncStatus('error');
    }
  }, [firebaseUser, career, activeUserClubForSync]);

  const clPlayedCount = (career?.tournaments?.championsFixtures ?? []).filter((f) => f.played).length;
  const cupPlayedCount = (career?.tournaments?.cupFixtures ?? []).filter((f) => f.played).length;

  const syncKey =
    firebaseUser && career && activeUserClubForSync
      ? `${firebaseUser.uid}|${career.id}|${career.manager.name}|${career.regionId ?? 'eu_east'}|${career.countryId ?? 'england'}|${career.purchasedStoreCount ?? 0}|${activeUserClubForSync.name}|${activeUserClubForSync.played}|${activeUserClubForSync.points}|${activeUserClubForSync.goalsFor}|${clPlayedCount}|${cupPlayedCount}|${getClubAverageRating(activeUserClubForSync)}`
      : null;

  useEffect(() => {
    if (!syncKey) {
      setOnlineDivisionMeta(null);
      setOnlineEntries([]);
      setOnlineMatches([]);
      setOnlineChampionsMeta(null);
      setOnlineChampionsEntries([]);
      setOnlineChampionsMatches([]);
      setOnlineCupMeta(null);
      setOnlineCupEntries([]);
      setOnlineCupMatches([]);
      setOnlineSyncStatus(firebaseUser ? 'idle' : 'guest');
      return;
    }
    void syncOnlineDivisionNow();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [syncKey]);

  // Subscribe to live Local League, Champions League & National Cup Firestore divisions
  useEffect(() => {
    if (!firebaseUser || !onlineDivisionMeta || onlineSyncStatus !== 'synced') return;
    const unsubs: Array<() => void> = [];
    unsubs.push(
      subscribeToOnlineDivision(
        onlineDivisionMeta.divisionId,
        (entries) => setOnlineEntries(entries),
        (matches) => setOnlineMatches(matches),
        () => setOnlineSyncStatus('error')
      )
    );
    if (onlineChampionsMeta) {
      unsubs.push(
        subscribeToOnlineDivision(
          onlineChampionsMeta.divisionId,
          (entries) => setOnlineChampionsEntries(entries),
          (matches) => setOnlineChampionsMatches(matches)
        )
      );
    }
    if (onlineCupMeta) {
      unsubs.push(
        subscribeToOnlineDivision(
          onlineCupMeta.divisionId,
          (entries) => setOnlineCupEntries(entries),
          (matches) => setOnlineCupMatches(matches)
        )
      );
    }
    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [firebaseUser, onlineDivisionMeta, onlineChampionsMeta, onlineCupMeta, onlineSyncStatus]);

  // Merge real online managers & live Firestore match results into Champions League & National Cup brackets
  useEffect(() => {
    if (!firebaseUser || !career?.tournaments) return;
    if (
      onlineChampionsEntries.length === 0 &&
      onlineCupEntries.length === 0 &&
      onlineChampionsMatches.length === 0 &&
      onlineCupMatches.length === 0
    ) {
      return;
    }
    const merged = mergeOnlinePeersIntoTournaments({
      tournaments: career.tournaments,
      currentUserUid: firebaseUser.uid,
      championsPeers: onlineChampionsEntries,
      cupPeers: onlineCupEntries,
      championsMatches: onlineChampionsMatches,
      cupMatches: onlineCupMatches,
    });
    if (!merged) return;
    setSavedCareers((prev) =>
      prev.map((c) => (c.id === career.id ? { ...c, tournaments: merged } : c))
    );
  }, [
    firebaseUser,
    career?.id,
    career?.tournaments,
    onlineChampionsEntries,
    onlineCupEntries,
    onlineChampionsMatches,
    onlineCupMatches,
  ]);

  // Subscribe to real-time user-only transfer auctions in Firestore
  useEffect(() => {
    if (!firebaseUser) {
      setSharedAuctions([]);
      return;
    }
    const unsub = subscribeOpenTransferAuctions((docs) => {
      setSharedAuctions(docs);
    });
    return unsub;
  }, [firebaseUser]);

  const updateCareer = useCallback(
    (updater: (prev: CareerState) => CareerState) => {
      if (!activeCareerId) return;
      setSavedCareers((prevList) =>
        prevList.map((item) => {
          if (item.id !== activeCareerId) return item;
          const next = updater(item);
          const withAch = applyAchievementChecks(next, (achTitle) =>
            showToast(`Achievement Unlocked: ${achTitle}`)
          );
          return { ...withAch, lastSavedAt: new Date().toISOString() };
        })
      );
    },
    [activeCareerId, showToast]
  );

  // Sync Youth Academy daily 3-option intake & mid-training PRODIGY breakthroughs (Day 8 early graduation)
  const youthTodayKey = getTodayDateKey();
  useEffect(() => {
    if (!career || !userClub) return;
    const sync = syncYouthAcademyState(career, userClub, Date.now());
    if (!sync.changed) return;

    updateCareer((c) => {
      const club = c.clubs.find((cl) => cl.id === c.userClubId);
      if (!club) return c;
      const latest = syncYouthAcademyState(c, club, Date.now());
      if (!latest.changed) return c;

      const prodigyMsgs = latest.newProdigies.map((pr) => ({
        id: uid('msg'),
        dateLabel: `Season ${c.season} · Round ${c.currentRound}`,
        sender: 'Head of Youth Development',
        senderRole: 'Youth Academy',
        subject: `PRODIGY Breakthrough: ${pr.name} (${pr.position})`,
        body: `${pr.name} (Age ${pr.age}, ${pr.position}) just turned into a red PRODIGY during Youth Academy training! Their potential jumped to ${pr.potential} and you can hire or sell them early on Day 8.`,
        read: false,
        category: 'academy' as const,
      }));

      if (latest.newProdigies.length > 0) {
        soundEngine.playAchievement();
        showToast(
          `PRODIGY Breakthrough: ${latest.newProdigies.map((p) => p.name).join(', ')}`,
          'Unlocked early Day 8 graduation to Hire or Sell!'
        );
      }

      return {
        ...c,
        dailyYouthIntake: latest.dailyYouthIntake,
        academy: latest.academy,
        inbox: prodigyMsgs.length > 0 ? [...prodigyMsgs, ...c.inbox] : c.inbox,
      };
    });
  }, [career?.id, career?.dailyYouthIntake?.dateKey, youthTodayKey, activeTab]);

  // Live Transfer Auction real-time countdown & background tick (zero idle re-renders or redundant saves!)
  const liveClockFastMode =
    !privacyModalOpen &&
    !supportOpen &&
    !friendsOpen &&
    (activeTab === 'transfers' ||
      activeTab === 'training' ||
      activeTab === 'campus' ||
      liveOpsModal.open);

  useEffect(() => {
    if (!activeCareerId || activeMatchFixture) return;

    let tickCounter = 0;

    const timer = window.setInterval(() => {
      if (document.visibilityState === 'hidden') return;
      tickCounter += 1;
      const tickNow = Date.now();

      // Only trigger 1-second UI clock re-renders when a live countdown is visible; otherwise tick every 10s
      if (liveClockFastMode || tickCounter % 10 === 0) {
        setNowMs(tickNow);
      }

      // Check settlements & passive regen without allocating a new array when nothing changed
      setSavedCareers((prevList) => {
        let anyCareerChanged = false;
        const nextList = prevList.map((rawCareer) => {
          if (rawCareer.id !== activeCareerId) return rawCareer;
          const regenResult = applyPassiveStaminaRegen(rawCareer, tickNow);
          const c = regenResult.career;
          const regenChanged = c !== rawCareer;
          const userClub = c.clubs.find((cl) => cl.id === c.userClubId);
          if (!userClub) {
            if (regenChanged) anyCareerChanged = true;
            return c;
          }

          let updatedClubs = c.clubs;
          let updatedManager = c.manager;
          let updatedFin = c.financialHistory;
          let updatedInbox = c.inbox;

          // 1. Auto-complete any timed Campus building upgrades whose timer has finished
          const facilityResult = completeFinishedFacilityUpgrades(updatedClubs, userClub.id, tickNow);
          const facilityChanged = facilityResult.changed;
          if (facilityChanged) {
            updatedClubs = facilityResult.clubs;
            soundEngine.playAchievement();
            showToast(
              'Campus Construction Complete',
              `${facilityResult.completedLabels.join(', ')} ready at 100%!`
            );
          }

          // 2. User-Only 4-Minute Transfer Auction Cycle & Real-Time Settlement (ZERO AI Rival Bids · 100% Seller Payout)
          const cycleInfo = getAuctionCycleInfo(tickNow);
          const currentUid = firebaseUserRef.current?.uid ?? null;
          const sharedMap = new Map(sharedAuctionsRef.current.map((d) => [d.lotId, d]));

          let marketChanged = false;
          const remainingTargets: typeof c.transferMarket = [];

          for (const rawLot of c.transferMarket) {
            // Merge live Firestore bid updates from other human managers if available
            const remote = sharedMap.get(rawLot.id);
            const lot = remote
              ? {
                  ...rawLot,
                  currentBid: Math.max(rawLot.currentBid, remote.currentBid),
                  highestBidder:
                    remote.currentBid >= rawLot.currentBid && remote.highestBidder
                      ? remote.highestBidder
                      : rawLot.highestBidder,
                  highestBidderUid:
                    remote.currentBid >= rawLot.currentBid && remote.highestBidderUid
                      ? remote.highestBidderUid
                      : rawLot.highestBidderUid,
                  endsAtMs: Math.max(rawLot.endsAtMs ?? 0, remote.endsAtMs ?? 0) || rawLot.endsAtMs,
                  bidCount: Math.max(rawLot.bidCount ?? 0, remote.bidCount ?? 0),
                  extensionCount: Math.max(rawLot.extensionCount ?? 0, remote.extensionCount ?? 0),
                  userHasBid:
                    rawLot.userHasBid ||
                    Boolean(currentUid && remote.highestBidderUid === currentUid),
                }
              : rawLot;

            const lotEndsAtMs =
              lot.endsAtMs ?? tickNow + Math.max(0, lot.endsAtRoundTick) * 1000;
            const secsLeft = Math.max(0, Math.ceil((lotEndsAtMs - tickNow) / 1000));

            if (secsLeft <= 0) {
              marketChanged = true;
              void closeSharedAuction(lot.id);

              // Seller gets 100% of the winning bid!
              const sellerPayout = Math.round(lot.currentBid * TRANSFER_SELLER_SHARE);
              const isMyListing =
                lot.isUserListing ||
                lot.sellerClubId === userClub.id ||
                Boolean(currentUid && lot.sellerUid === currentUid);

              if (isMyListing) {
                const hasHumanBuyer =
                  Boolean(lot.highestBidder) &&
                  lot.highestBidder !== 'No Bids Yet' &&
                  lot.highestBidder !== 'Open Lot' &&
                  lot.highestBidder !== userClub.name &&
                  (!currentUid || lot.highestBidderUid !== currentUid);

                if (hasHumanBuyer) {
                  updatedClubs = updatedClubs.map((cl) =>
                    cl.id === userClub.id
                      ? { ...cl, budget: cl.budget + sellerPayout }
                      : cl
                  );
                  updatedManager = {
                    ...updatedManager,
                    playersTraded: updatedManager.playersTraded + 1,
                  };
                  updatedFin = [
                    {
                      id: uid('fin'),
                      round: c.currentRound,
                      label: `Auction Sale (100%): ${lot.player.name} → ${lot.highestBidder}`,
                      amount: sellerPayout,
                      category: 'Transfers',
                    },
                    ...updatedFin,
                  ];
                  updatedInbox = [
                    {
                      id: uid('msg'),
                      dateLabel: `Season ${c.season} · Round ${c.currentRound}`,
                      sender: 'Transfer Committee',
                      senderRole: 'Auction Payout Desk',
                      subject: `Auction Sold: ${lot.player.name} (+${formatMoney(sellerPayout)})`,
                      body: `${lot.highestBidder} won your live user auction for ${lot.player.name} at ${formatMoney(
                        lot.currentBid
                      )}. 100% of the sale (${formatMoney(
                        sellerPayout
                      )}) has been credited directly to ${userClub.name}'s treasury.`,
                      read: false,
                      category: 'transfer',
                    },
                    ...updatedInbox,
                  ];
                  showToast(
                    `Auction Sold: ${lot.player.name}`,
                    `+${formatMoney(sellerPayout)} (100% payout) credited to treasury!`
                  );
                } else {
                  // No human manager bid before 00:00 -> safely return player to club squad
                  updatedClubs = updatedClubs.map((cl) =>
                    cl.id === userClub.id
                      ? {
                          ...cl,
                          squad: [...cl.squad, lot.player],
                          benchIds:
                            cl.benchIds.length < 7 ? [...cl.benchIds, lot.player.id] : cl.benchIds,
                        }
                      : cl
                  );
                  showToast(
                    `Auction Expired: ${lot.player.name}`,
                    'No user bids before 00:00 — player returned safely to your squad.'
                  );
                }
                continue;
              }

              const userWonLot =
                (Boolean(currentUid) && lot.highestBidderUid === currentUid) ||
                lot.highestBidder === userClub.name;

              if (userWonLot && userClub.budget >= lot.currentBid) {
                const signedPlayer = lot.player;
                updatedClubs = updatedClubs.map((cl) =>
                  cl.id === userClub.id
                    ? {
                        ...cl,
                        budget: cl.budget - lot.currentBid,
                        squad: [...cl.squad, signedPlayer],
                        benchIds:
                          cl.benchIds.length < 7 ? [...cl.benchIds, signedPlayer.id] : cl.benchIds,
                      }
                    : cl
                );
                updatedManager = {
                  ...updatedManager,
                  playersTraded: updatedManager.playersTraded + 1,
                  seasonTransfers: (updatedManager.seasonTransfers ?? 0) + 1,
                };
                updatedFin = [
                  {
                    id: uid('fin'),
                    round: c.currentRound,
                    label: `Auction Win: ${signedPlayer.name} (${lot.sellingClub})`,
                    amount: -lot.currentBid,
                    category: 'Transfers',
                  },
                  ...updatedFin,
                ];
                updatedInbox = [
                  {
                    id: uid('msg'),
                    dateLabel: `Season ${c.season} · Round ${c.currentRound}`,
                    sender: 'Transfer Committee',
                    senderRole: 'Auction Desk',
                    subject: `Auction Won: ${signedPlayer.name} Joins ${userClub.name}`,
                    body: `Your winning bid of ${formatMoney(
                      lot.currentBid
                    )} secured ${signedPlayer.name} (${signedPlayer.position}, OVR ${
                      signedPlayer.rating
                    }) from ${lot.sellingClub}.`,
                    read: false,
                    category: 'transfer',
                  },
                  ...updatedInbox,
                ];
                showToast(`Auction Won: ${signedPlayer.name}`, `Signed for ${formatMoney(lot.currentBid)}`);
              } else if (lot.userHasBid) {
                showToast(
                  `Auction Lost: ${lot.player.name}`,
                  `Won by ${lot.highestBidder || 'another manager'}`
                );
              }
              continue;
            }

            // Only mutate state if remote bid data changed or endsAtMs was missing (never every second!)
            if (
              lot.endsAtMs !== lotEndsAtMs ||
              lot.currentBid !== rawLot.currentBid ||
              lot.highestBidder !== rawLot.highestBidder ||
              lot.extensionCount !== rawLot.extensionCount ||
              lot.bidCount !== rawLot.bidCount ||
              lot.userHasBid !== rawLot.userHasBid
            ) {
              marketChanged = true;
            }

            remainingTargets.push({
              ...lot,
              isAuction: true,
              endsAtMs: lotEndsAtMs,
            });
          }

          // Automatically replenish fresh generated players every 4 minutes when the global cycle rolls over
          const hasCurrentCycleGenLots = remainingTargets.some(
            (t) =>
              t.source !== 'user' &&
              !t.isUserListing &&
              t.cycleId === cycleInfo.cycleId
          );

          let finalMarket = remainingTargets;
          if (!hasCurrentCycleGenLots) {
            const freshGenerated = generateTransferMarket(
              getClubAverageRating(userClub),
              c.manager.specialty === 'negotiator',
              tickNow
            );
            const activeUserLots = remainingTargets.filter((t) => t.isUserListing || t.source === 'user');
            finalMarket = [...activeUserLots, ...freshGenerated];
            marketChanged = true;
          }

          if (!facilityChanged && !marketChanged) {
            if (regenChanged) anyCareerChanged = true;
            return c;
          }

          anyCareerChanged = true;
          return applyAchievementChecks(
            {
              ...c,
              clubs: updatedClubs,
              manager: updatedManager,
              financialHistory: updatedFin,
              inbox: updatedInbox,
              transferMarket: finalMarket,
            },
            (achTitle) => showToast(`Achievement Unlocked: ${achTitle}`)
          );
        });

        // Return exact previous reference when nothing mutated -> zero React re-render & zero AES-GCM write!
        return anyCareerChanged ? nextList : prevList;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [activeCareerId, activeMatchFixture, liveClockFastMode, showToast]);

  // Handlers
  const handleCreateCareer = (submission: OnboardingSubmission) => {
    const newCareer = createNewCareer(submission);
    const club = newCareer.clubs.find((cl) => cl.id === newCareer.userClubId);
    const rivalNames = newCareer.clubs.filter((cl) => !cl.isUserClub).map((cl) => cl.name);
    const startDateKey = getLocalDateKey();
    const scheduledFixtures = applyOnlineScheduleToLeagueFixtures(
      newCareer.fixtures,
      newCareer.season,
      startDateKey
    );
    const tournaments = buildSeasonTournaments({
      season: newCareer.season,
      clubs: newCareer.clubs,
      userClubId: newCareer.userClubId,
      leagueFixtures: scheduledFixtures,
      seasonStartDateKey: startDateKey,
      qualifiedForChampions: true,
    });
    const enriched: CareerState = {
      ...newCareer,
      fixtures: scheduledFixtures,
      seasonStartDateKey: startDateKey,
      seasonHistory: [],
      tournaments,
      matchNotificationsEnabled,
      regionId: getRegionForCountry(submission.countryId),
      onlineLeagueKey: getDefaultOnlineLeagueKey(submission.countryId),
      lastDailyIncomeDate: getTodayDateKey(),
      lastDailyMaintenanceDate: getTodayDateKey(),
      weeklyShortlistWeekKey: getCurrentIsoWeekKey(),
      weeklyShortlist: club ? generateWeeklyRecommendations(club, rivalNames) : [],
    };
    // Each user has strictly 1 club — replace any previous slot and load straight into the game
    setSavedCareers([enriched]);
    setActiveCareerId(enriched.id);
    setShowCreateClubScreen(false);
    setActiveTab('overview');
    soundEngine.playAchievement();
    showToast(
      `Welcome, ${enriched.manager.name}`,
      `${enriched.leagueName}, Champions League & National Cup are live!`
    );
  };

  const handleResumeCareer = (id: string) => {
    setActiveCareerId(id);
    setShowCreateClubScreen(false);
    setActiveTab('overview');
  };

  const handleDeleteCareer = (id: string) => {
    setSavedCareers((prev) => prev.filter((c) => c.id !== id));
    if (activeCareerId === id) {
      setActiveCareerId(null);
    }
  };

  // Direct Login -> Dashboard Hub (wait for encrypted local storage hydration so existing saves are never overwritten!)
  useEffect(() => {
    if (!storageHydrated || !authReady || (!firebaseUser && !guestMode) || showCreateClubScreen) return;
    if (activeCareerId && savedCareers.some((c) => c.id === activeCareerId)) return;

    if (savedCareers.length > 0) {
      setActiveCareerId(savedCareers[0].id);
      return;
    }

    // First sign-in: assign a random funny football manager name (publicly visible & changeable anytime)
    const cleanName = generateRandomFunnyManagerName().slice(0, 24);
    const starter = createNewCareer({
      managerName: cleanName,
      managerNationality: 'Estonia',
      avatarUrl: '',
      specialty: 'tactician',
      countryId: 'estonia',
      ambitionId: 'continental_glory',
      fanbaseName: 'Electric Red Ultras',
      mode: 'takeover',
      presetClubId: 'tallinn_united',
    });
    const starterClub = starter.clubs.find((cl) => cl.id === starter.userClubId);
    const rivalNames = starter.clubs.filter((cl) => !cl.isUserClub).map((cl) => cl.name);
    const startDateKey = getLocalDateKey();
    const scheduledFixtures = applyOnlineScheduleToLeagueFixtures(
      starter.fixtures,
      starter.season,
      startDateKey
    );
    const tournaments = buildSeasonTournaments({
      season: starter.season,
      clubs: starter.clubs,
      userClubId: starter.userClubId,
      leagueFixtures: scheduledFixtures,
      seasonStartDateKey: startDateKey,
      qualifiedForChampions: true,
    });
    const enriched: CareerState = {
      ...starter,
      fixtures: scheduledFixtures,
      seasonStartDateKey: startDateKey,
      seasonHistory: [],
      tournaments,
      matchNotificationsEnabled,
      regionId: getRegionForCountry('estonia'),
      onlineLeagueKey: getDefaultOnlineLeagueKey('estonia'),
      lastDailyIncomeDate: getTodayDateKey(),
      lastDailyMaintenanceDate: getTodayDateKey(),
      weeklyShortlistWeekKey: getCurrentIsoWeekKey(),
      weeklyShortlist: starterClub ? generateWeeklyRecommendations(starterClub, rivalNames) : [],
    };
    setSavedCareers([enriched]);
    setActiveCareerId(enriched.id);
    setActiveTab('overview');
    showToast(
      `Welcome, ${cleanName}!`,
      'Your random starter manager name is live for others to see — change it anytime in Customize Manager.'
    );
  }, [storageHydrated, authReady, firebaseUser, guestMode, activeCareerId, savedCareers, showCreateClubScreen, matchNotificationsEnabled, showToast]);

  const userClub: Club | null = useMemo(
    () => (career ? career.clubs.find((c) => c.id === career.userClubId) ?? null : null),
    [career]
  );

  // Auto-ensure team-location region & weekly personalized recommendations stay fresh (zero device GPS)
  useEffect(() => {
    if (!career || !userClub) return;
    const currentWeek = getCurrentIsoWeekKey();
    const expectedRegion = getRegionForCountry(career.countryId);
    const expectedOnlineLeague = getDefaultOnlineLeagueKey(career.countryId);
    const needsRegion = !career.regionId || career.regionId !== expectedRegion;
    const needsOnlineLeague = career.onlineLeagueKey !== expectedOnlineLeague;
    const needsShortlist =
      career.weeklyShortlistWeekKey !== currentWeek || !Array.isArray(career.weeklyShortlist);
    if (!needsRegion && !needsOnlineLeague && !needsShortlist) return;

    const rivalNames = career.clubs.filter((cl) => !cl.isUserClub).map((cl) => cl.name);
    updateCareer((c) => {
      const club = c.clubs.find((cl) => cl.id === c.userClubId);
      return {
        ...c,
        regionId: getRegionForCountry(c.countryId),
        onlineLeagueKey: getDefaultOnlineLeagueKey(c.countryId),
        weeklyShortlistWeekKey: currentWeek,
        weeklyShortlist:
          c.weeklyShortlistWeekKey === currentWeek && Array.isArray(c.weeklyShortlist)
            ? c.weeklyShortlist
            : club
            ? generateWeeklyRecommendations(club, rivalNames)
            : [],
      };
    });
  }, [
    career?.id,
    career?.countryId,
    career?.regionId,
    career?.onlineLeagueKey,
    career?.weeklyShortlistWeekKey,
    userClub?.id,
    updateCareer,
  ]);

  // Backfill online randomized match times & Champions League / National Cup brackets on existing saves
  useEffect(() => {
    if (!career || !userClub) return;
    const missingSchedule = career.fixtures.some(
      (f) => f.competition === 'League' && !f.scheduledTimeLabel
    );
    const missingTournaments = !career.tournaments || career.tournaments.season !== career.season;
    const missingStartKey = !career.seasonStartDateKey;
    if (!missingSchedule && !missingTournaments && !missingStartKey) return;

    updateCareer((c) => {
      const startKey = c.seasonStartDateKey ?? getLocalDateKey();
      const nextFixtures = missingSchedule
        ? applyOnlineScheduleToLeagueFixtures(c.fixtures, c.season, startKey)
        : c.fixtures;
      const baseTournaments =
        !c.tournaments || c.tournaments.season !== c.season
          ? buildSeasonTournaments({
              season: c.season,
              clubs: c.clubs,
              userClubId: c.userClubId,
              leagueFixtures: nextFixtures,
              seasonStartDateKey: startKey,
              qualifiedForChampions: true,
            })
          : c.tournaments;
      const syncedTournaments = advanceTournamentsWithSeasonDay({
        tournaments: baseTournaments,
        currentDayIndex: Math.max(0, c.currentRound - 1),
        userClubId: c.userClubId,
        leagueFixtures: nextFixtures,
        seasonStartDateKey: startKey,
      });
      return {
        ...c,
        seasonStartDateKey: startKey,
        seasonHistory: c.seasonHistory ?? [],
        fixtures: nextFixtures,
        tournaments: syncedTournaments,
      };
    });
  }, [
    career?.id,
    career?.season,
    career?.seasonStartDateKey,
    career?.tournaments?.season,
    userClub?.id,
    updateCareer,
  ]);

  // Match kickoff notifications poller (fires 15 min before kickoff & at kickoff when enabled on Hub)
  const careerForNotifRef = React.useRef(career);
  careerForNotifRef.current = career;
  useEffect(() => {
    if (!matchNotificationsEnabled || !career?.id) return;
    const checkUpcoming = () => {
      const currentCareer = careerForNotifRef.current;
      if (!currentCareer || document.visibilityState === 'hidden') return;
      const now = Date.now();
      const upcoming = getNextUpcomingOfficialFixtures(currentCareer).slice(0, 4);
      for (const fx of upcoming) {
        if (!fx.scheduledKickoffMs) continue;
        const diffMs = fx.scheduledKickoffMs - now;
        const compLabel =
          fx.competition === 'Champions'
            ? 'Champions League'
            : fx.competition === 'Cup'
            ? 'National Cup'
            : currentCareer.leagueName ?? 'Local League';
        if (diffMs > 0 && diffMs <= 15 * 60 * 1000) {
          void dispatchMatchNotification({
            dedupeKey: `pre_${fx.id}`,
            title: `Next Match Soon · ${compLabel}`,
            body: `Kickoff at ${fx.scheduledTimeLabel ?? 'soon'}. Set your lineup & tactics!`,
            onFallbackToast: (title, detail) => showToast(title, detail),
          });
        } else if (diffMs <= 0 && diffMs >= -10 * 60 * 1000) {
          void dispatchMatchNotification({
            dedupeKey: `ko_${fx.id}`,
            title: `LIVE KICKOFF · ${compLabel}`,
            body: `Your ${fx.scheduledTimeLabel ?? ''} match is live now! Join the touchline for +6% possession.`,
            onFallbackToast: (title, detail) => showToast(title, detail),
          });
        }
      }
    };
    checkUpcoming();
    const timer = window.setInterval(checkUpcoming, 30_000);
    return () => window.clearInterval(timer);
  }, [matchNotificationsEnabled, career?.id, showToast]);

  const handleToggleMatchNotifications = async () => {
    if (matchNotificationsEnabled) {
      setMatchNotificationsEnabled(false);
      saveMatchNotificationsEnabled(false);
      updateCareer((c) => ({ ...c, matchNotificationsEnabled: false }));
      showToast('Match Notifications OFF', 'You can turn match kickoff alerts back on anytime from the Hub.');
      return;
    }

    const perm = await requestMatchNotificationPermission();
    setMatchNotificationsEnabled(true);
    saveMatchNotificationsEnabled(true);
    updateCareer((c) => ({ ...c, matchNotificationsEnabled: true }));
    if (perm.granted) {
      void dispatchMatchNotification({
        dedupeKey: `alerts_enabled_${Date.now()}`,
        title: 'Club Legacy Match Alerts Active',
        body: 'You will be notified before your scheduled Local League, Champions League & National Cup kickoffs.',
      });
      showToast('Match Notifications ON', 'You will receive alerts before every scheduled live kickoff.');
    } else {
      showToast(
        'In-App Match Alerts ON',
        'Device notifications are blocked by browser settings — in-app kickoff alerts are now active.'
      );
    }
  };

  // Daily Club Commercial Income — credited automatically once per local calendar day
  useEffect(() => {
    if (!career || !userClub) return;
    const todayKey = getTodayDateKey();
    if (career.lastDailyIncomeDate === todayKey) return;
    const dailyCash = calculateDailyClubIncome(userClub, career.trophyCabinet.length);
    updateCareer((c) => {
      if (c.lastDailyIncomeDate === todayKey) return c;
      const club = c.clubs.find((cl) => cl.id === c.userClubId);
      if (!club) return c;
      const payout = calculateDailyClubIncome(club, c.trophyCabinet.length);
      return {
        ...c,
        lastDailyIncomeDate: todayKey,
        clubs: c.clubs.map((cl) =>
          cl.id === club.id ? { ...cl, budget: cl.budget + payout } : cl
        ),
        financialHistory: [
          {
            id: uid('fin'),
            round: c.currentRound,
            label: `Daily Club Commercial Income (${todayKey})`,
            amount: payout,
            category: 'Sponsor',
          },
          ...c.financialHistory,
        ],
      };
    });
    showToast(
      `Daily Club Income Credited: +${formatMoney(dailyCash)}`,
      'Credited from your stadium, merch store, museum, and campus facilities.'
    );
  }, [career?.id, career?.lastDailyIncomeDate, userClub?.id, updateCareer, showToast]);

  // Silent daily building maintenance wear applied once per local calendar day
  useEffect(() => {
    if (!career || !userClub) return;
    const todayKey = getTodayDateKey();
    if (career.lastDailyMaintenanceDate === todayKey) return;

    const parseDateKeyUtc = (dateKey: string): number | null => {
      const parts = dateKey.split('-').map(Number);
      if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return null;
      return Date.UTC(parts[0], parts[1] - 1, parts[2]);
    };

    const calcDaysElapsed = (prevKey: string, nextKey: string): number => {
      const prevUtc = parseDateKeyUtc(prevKey);
      const nextUtc = parseDateKeyUtc(nextKey);
      if (prevUtc === null || nextUtc === null) return 1;
      return Math.max(0, Math.round((nextUtc - prevUtc) / 86_400_000));
    };

    updateCareer((c) => {
      if (c.lastDailyMaintenanceDate === todayKey) return c;
      const club = c.clubs.find((cl) => cl.id === c.userClubId);
      if (!club) return c;

      const anchorKey = c.lastDailyMaintenanceDate ?? c.lastDailyIncomeDate;
      if (!anchorKey || anchorKey === todayKey) {
        return {
          ...c,
          lastDailyMaintenanceDate: todayKey,
        };
      }

      const daysElapsed = calcDaysElapsed(anchorKey, todayKey);
      if (daysElapsed <= 0) {
        return {
          ...c,
          lastDailyMaintenanceDate: todayKey,
        };
      }

      const nextCondition = applyDailyBuildingMaintenanceDecay(club, daysElapsed);
      return {
        ...c,
        lastDailyMaintenanceDate: todayKey,
        clubs: c.clubs.map((cl) =>
          cl.id === club.id ? { ...cl, facilityCondition: nextCondition } : cl
        ),
      };
    });
  }, [
    career?.id,
    career?.lastDailyMaintenanceDate,
    career?.lastDailyIncomeDate,
    userClub?.id,
    updateCareer,
  ]);

  // Unified Sponsor Video Launcher enforcing Global Max 30 Videos / Day (Resets at Midnight 00:00)
  const openSponsorVideo = useCallback(
    (nextState: NonNullable<typeof videoModalState>) => {
      if (!career) return;
      const remaining = getDailyVideosRemaining(career, Date.now());
      if (remaining <= 0) {
        showToast(
          `Daily Video Limit Reached (${MAX_VIDEOS_PER_DAY}/${MAX_VIDEOS_PER_DAY})`,
          `Resets at midnight (00:00) · in ${formatMidnightResetCountdown(Date.now())}`
        );
        return;
      }
      setVideoModalState(nextState);
    },
    [career, showToast]
  );

  const handleCloseVideoModal = useCallback(() => {
    setVideoModalState(null);
  }, []);

  // Sync Firebase user profile & public manager name whenever auth/club/manager/language updates
  useEffect(() => {
    if (!firebaseUser) return;
    let active = true;
    const avgOvr = userClub ? getClubAverageRating(userClub) : 74;
    ensureUserProfiles(
      firebaseUser,
      loginProviderTag,
      langCode,
      userClub?.name ?? 'Free Agent',
      avgOvr,
      career?.manager?.name
    )
      .then((acc) => {
        if (active) setSyncedAccount(acc);
      })
      .catch((err) => console.error('Profile sync error:', err));
    return () => {
      active = false;
    };
  }, [firebaseUser, firebaseUser?.displayName, loginProviderTag, langCode, userClub?.name, career?.manager?.name]);

  // Auto-backfill any newly added achievements or upgraded achievement levels onto existing saved careers
  useEffect(() => {
    if (!career) return;
    const catalog = createInitialAchievements();
    const needsCountUpgrade = career.achievements.length < catalog.length;
    const needsLevelUpgrade = catalog.some((tpl) => {
      const existing = career.achievements.find((a) => a.id === tpl.id);
      return !existing || (existing.maxLevel ?? 1) < (tpl.maxLevel ?? 1);
    });
    if (!needsCountUpgrade && !needsLevelUpgrade) return;
    updateCareer((c) => applyAchievementChecks(c));
  }, [career?.id, career?.achievements.length, updateCareer]);

  // Subscribe to invited friends' milestone progress (registered accounts only)
  useEffect(() => {
    if (!syncedAccount || guestMode) {
      setReferrals([]);
      return;
    }
    return subscribeMyReferrals(syncedAccount.uid, (list) => {
      setReferrals(list);
    });
  }, [syncedAccount?.uid, guestMode]);

  // Sync invited-friend stats into career achievements so Social Achievements unlock automatically
  useEffect(() => {
    if (!career || !syncedAccount || guestMode) return;
    const invitedCount = referrals.length;
    const friendsWith3Wins = referrals.filter((r) => r.matchesWon >= 3).length;
    const friendsCampusBuilt = referrals.filter((r) => r.campusLevelSum >= 10).length;
    const friendsElite = referrals.filter((r) => r.clubOvr >= 78 || r.topFourFinished).length;
    const prev = career.referralStats;
    if (
      prev &&
      prev.invitedCount === invitedCount &&
      prev.friendsWith3Wins === friendsWith3Wins &&
      prev.friendsCampusBuilt === friendsCampusBuilt &&
      prev.friendsElite === friendsElite
    ) {
      return;
    }
    updateCareer((c) =>
      applyAchievementChecks(
        {
          ...c,
          referralStats: {
            invitedCount,
            friendsWith3Wins,
            friendsCampusBuilt,
            friendsElite,
            redeemedByCode: c.referralStats?.redeemedByCode,
            claimedBonusIds: c.referralStats?.claimedBonusIds ?? [],
          },
        },
        (title) => showToast(`Achievement Unlocked: ${title}`, 'Reward credited to your club!')
      )
    );
  }, [career?.id, syncedAccount?.uid, guestMode, referrals, updateCareer, showToast]);

  // Sync our own non-PII milestone progress to /referrals/{myUid} if we joined via a friend's invite
  useEffect(() => {
    if (!syncedAccount || !career || !userClub || guestMode) return;
    const campusSum = getCampusLevelSum(userClub);
    const clubOvr = getClubAverageRating(userClub);
    const sorted = sortLeagueTable(career.clubs);
    const pos = sorted.findIndex((cl) => cl.id === userClub.id) + 1;
    const topFourFinished =
      career.trophyCabinet.length > 0 || (career.currentRound >= 10 && pos > 0 && pos <= 4);

    void syncMyReferralProgress({
      myUid: syncedAccount.uid,
      myName: syncedAccount.displayName,
      myClub: userClub.name,
      matchesWon: career.manager.careerWins,
      campusLevelSum: campusSum,
      clubOvr,
      topFourFinished,
    });
  }, [
    syncedAccount?.uid,
    syncedAccount?.displayName,
    guestMode,
    career?.manager.careerWins,
    career?.currentRound,
    career?.trophyCabinet.length,
    userClub?.name,
    userClub?.facilities,
  ]);

  const handleRedeemReferralCode = useCallback(
    async (rawCode: string): Promise<{ ok: boolean; message: string }> => {
      if (!syncedAccount || !career || !userClub || guestMode) {
        return { ok: false, message: 'Sign in with a registered account to redeem an invite code.' };
      }
      const campusSum = getCampusLevelSum(userClub);
      const clubOvr = getClubAverageRating(userClub);
      const res = await redeemReferralCode({
        myUid: syncedAccount.uid,
        myName: syncedAccount.displayName,
        myClub: userClub.name,
        rawCode,
        matchesWon: career.manager.careerWins,
        campusLevelSum: campusSum,
        clubOvr,
        topFourFinished: career.trophyCabinet.length > 0,
      });

      if (res.ok) {
        const cleanCode = rawCode.trim().toUpperCase();
        setPendingRefCode(null);
        clearPendingReferralCode();
        updateCareer((c) => ({
          ...c,
          clubs: c.clubs.map((cl) =>
            cl.id === c.userClubId
              ? { ...cl, budget: cl.budget + REFERRAL_WELCOME_BONUS.cash }
              : cl
          ),
          boostShots: (c.boostShots ?? 7) + REFERRAL_WELCOME_BONUS.boostShots,
          referralStats: {
            invitedCount: c.referralStats?.invitedCount ?? 0,
            friendsWith3Wins: c.referralStats?.friendsWith3Wins ?? 0,
            friendsCampusBuilt: c.referralStats?.friendsCampusBuilt ?? 0,
            friendsElite: c.referralStats?.friendsElite ?? 0,
            redeemedByCode: cleanCode,
            claimedBonusIds: c.referralStats?.claimedBonusIds ?? [],
          },
        }));
        soundEngine.playAchievement();
        showToast(
          'Invite Welcome Bonus Claimed!',
          `+€1.5M Cash & +${REFERRAL_WELCOME_BONUS.boostShots} Boost Shots credited.`
        );
      } else if (res.alreadyRedeemed) {
        setPendingRefCode(null);
        clearPendingReferralCode();
      }
      return { ok: res.ok, message: res.message };
    },
    [syncedAccount, career, userClub, guestMode, updateCareer, showToast]
  );

  // Auto-redeem a ?ref=CODE invite link right after a new user signs in
  useEffect(() => {
    if (!pendingRefCode || !syncedAccount || !career || !userClub || guestMode) return;
    if (career.referralStats?.redeemedByCode) {
      setPendingRefCode(null);
      clearPendingReferralCode();
      return;
    }
    if (pendingRefCode.toUpperCase() === syncedAccount.friendCode.toUpperCase()) {
      setPendingRefCode(null);
      clearPendingReferralCode();
      return;
    }
    void handleRedeemReferralCode(pendingRefCode);
  }, [pendingRefCode, syncedAccount?.uid, career?.id, userClub?.id, guestMode, handleRedeemReferralCode]);

  const handleClaimReferralMilestone = useCallback(
    (bonusKey: string, cash: number, boostShots: number, label: string) => {
      if (!career) return;
      if (career.referralStats?.claimedBonusIds?.includes(bonusKey)) return;
      updateCareer((c) => ({
        ...c,
        clubs: c.clubs.map((cl) =>
          cl.id === c.userClubId ? { ...cl, budget: cl.budget + cash } : cl
        ),
        boostShots: (c.boostShots ?? 7) + boostShots,
        referralStats: {
          invitedCount: c.referralStats?.invitedCount ?? 0,
          friendsWith3Wins: c.referralStats?.friendsWith3Wins ?? 0,
          friendsCampusBuilt: c.referralStats?.friendsCampusBuilt ?? 0,
          friendsElite: c.referralStats?.friendsElite ?? 0,
          redeemedByCode: c.referralStats?.redeemedByCode,
          claimedBonusIds: [...(c.referralStats?.claimedBonusIds ?? []), bonusKey],
        },
      }));
      soundEngine.playAchievement();
      showToast('Friend Referral Bonus Claimed!', `${label}: +${formatMoney(cash)} & +${boostShots} Boosts`);
    },
    [career, updateCareer, showToast]
  );

  const handleSignOut = async () => {
    try {
      if (firebaseUser) {
        await signOut(auth);
      }
      setGuestMode(false);
      setSyncedAccount(null);
      setAdminModalOpen(false);
      setFriendsOpen(false);
      setSupportOpen(false);
      setPrivacyModalOpen(false);
      setVideoPerksOpen(false);
      setActiveCareerId(null);
    } catch (err) {
      console.error('Sign out error:', err);
    }
  };

  const handleDataDeleted = () => {
    clearAllClubLegacyLocalStorage();
    setSavedCareers([]);
    setActiveCareerId(null);
    setShowCreateClubScreen(true);
    showToast(
      'My Data Deleted',
      'All your encrypted club saves and gameplay data were erased. Your login account stays active.'
    );
  };

  const handleAccountDeleted = () => {
    clearAllClubLegacyLocalStorage();
    setSavedCareers([]);
    setActiveCareerId(null);
    setGuestMode(false);
    setSyncedAccount(null);
    setAdminModalOpen(false);
    setFriendsOpen(false);
    setSupportOpen(false);
    setPrivacyModalOpen(false);
    setVideoPerksOpen(false);
    showToast(
      'Entire Account Deleted',
      'Your Club Legacy account, login credentials, and all encrypted data have been permanently deleted.'
    );
  };

  const handlePromptSignInFromGuest = () => {
    setFriendsOpen(false);
    setGuestMode(false);
  };

  const effectiveSupportAccount: SyncedUserAccount | null = guestMode ? null : syncedAccount;

  const handleRunAdminAction = (action: AdminTestAction) => {
    if (!career || !userClub) return;

    if (action === 'unlock_all_premium') {
      updateCareer((c) => ({
        ...c,
        unlockedKitAddons: [
          'kit_addon_patterns',
          'kit_addon_metallics',
          'kit_addon_finishes',
          'kit_addon_print',
        ],
        unlockedLogoFonts: [
          'sans_bold',
          'condensed',
          'serif_royal',
          'mono_tech',
          'ultra_display',
          'gothic_crest',
          'italic_speed',
          'championship_script',
        ],
        unlockedRareEmblems: [
          'goat_phoenix',
          'goat_dragon',
          'goat_obsidian_crown',
          'goat_titan_wing',
        ],
        scoutPassTier: 'pack_1499',
        scoutPassMatchesLeft: 99,
        scoutPassSeason: c.season,
      }));
      soundEngine.playAchievement();
      showToast(
        'Admin: All Premium Content Unlocked',
        'All 4 Kit Add-ons, all Badge Fonts, all Rare Emblems & Season Pro Scout Pass active.'
      );
      return;
    }

    if (action === 'max_campus_all') {
      updateCareer((c) => ({
        ...c,
        clubs: c.clubs.map((cl) => {
          if (cl.id !== c.userClubId) return cl;
          return {
            ...cl,
            facilities: {
              stadiumLevel: MAX_FACILITY_LEVEL,
              trainingLevel: MAX_FACILITY_LEVEL,
              academyLevel: MAX_FACILITY_LEVEL,
              medicalLevel: MAX_FACILITY_LEVEL,
              parkingLevel: MAX_FACILITY_LEVEL,
              foodCourtLevel: MAX_FACILITY_LEVEL,
              merchStoreLevel: MAX_FACILITY_LEVEL,
              museumLevel: MAX_FACILITY_LEVEL,
            },
            facilityCondition: createInitialFacilityCondition(100),
            facilityUpgrades: {},
          };
        }),
      }));
      soundEngine.playAchievement();
      showToast(
        'Admin: All 8 Campus Buildings Maxed',
        'Every facility upgraded to Lv.10 at 100% condition.'
      );
      return;
    }

    if (action === 'test_ad_modal') {
      setAdminModalOpen(false);
      setVideoModalState({ mode: 'cash' });
      return;
    }

    if (action === 'test_auction_final_10s') {
      const nowTestMs = Date.now();
      updateCareer((c) => {
        const club = c.clubs.find((cl) => cl.id === c.userClubId);
        if (!club) return c;
        const targetIdx = c.transferMarket.findIndex(
          (lot) => !lot.isUserListing && lot.sellerClubId !== club.id
        );
        if (targetIdx < 0) return c;
        const target = c.transferMarket[targetIdx];
        const nextMarket = c.transferMarket.map((lot, idx) =>
          idx === targetIdx
            ? {
                ...lot,
                endsAtMs: nowTestMs + 9_000,
                endsAtRoundTick: 9,
                highestBidder: 'Rival FC (Test)',
                highestBidderUid: 'admin_test_rival',
                currentBid: Math.max(lot.askingPrice, lot.currentBid),
                bidCount: Math.max(1, lot.bidCount ?? 1),
              }
            : lot
        );
        showToast(
          `Auction Test Ready: ${target.player.name}`,
          'Timer set to 00:09 — place a bid now to watch the 10-second soft-close extension!'
        );
        return { ...c, transferMarket: nextMarket };
      });
      setAdminModalOpen(false);
      setActiveTab('transfers');
      return;
    }

    if (action === 'simulate_referral_progress') {
      updateCareer((c) => {
        const cur = c.referralStats ?? {
          invitedCount: 0,
          friendsWith3Wins: 0,
          friendsCampusBuilt: 0,
          friendsElite: 0,
          claimedBonusIds: [],
        };
        const nextStats = {
          ...cur,
          invitedCount: cur.invitedCount + 1,
          friendsWith3Wins: cur.friendsWith3Wins + 1,
          friendsCampusBuilt: cur.friendsCampusBuilt + 1,
          friendsElite: cur.friendsElite + 1,
        };
        const nextAchievements = c.achievements.map((ach) => {
          if (ach.id === 'ach_invite_1' || ach.id === 'ach_invite_3') {
            const p = Math.min(ach.target, nextStats.invitedCount);
            return {
              ...ach,
              progress: p,
              unlockedAt: p >= ach.target && !ach.unlockedAt ? new Date().toISOString() : ach.unlockedAt,
            };
          }
          if (ach.id === 'ach_friend_wins') {
            const p = Math.min(ach.target, nextStats.friendsWith3Wins);
            return {
              ...ach,
              progress: p,
              unlockedAt: p >= ach.target && !ach.unlockedAt ? new Date().toISOString() : ach.unlockedAt,
            };
          }
          if (ach.id === 'ach_friend_campus') {
            const p = Math.min(ach.target, nextStats.friendsCampusBuilt);
            return {
              ...ach,
              progress: p,
              unlockedAt: p >= ach.target && !ach.unlockedAt ? new Date().toISOString() : ach.unlockedAt,
            };
          }
          if (ach.id === 'ach_friend_elite') {
            const p = Math.min(ach.target, nextStats.friendsElite);
            return {
              ...ach,
              progress: p,
              unlockedAt: p >= ach.target && !ach.unlockedAt ? new Date().toISOString() : ach.unlockedAt,
            };
          }
          return ach;
        });
        return {
          ...c,
          referralStats: nextStats,
          achievements: nextAchievements,
        };
      });
      soundEngine.playAchievement();
      showToast(
        'Admin: Referral Milestone Simulated',
        'Invited friend progress (+1) applied — check Friends -> Invite & Achievements.'
      );
      return;
    }

    if (action === 'grant_collection_card') {
      updateCareer((c) => {
        const afterPull = applyCollectionPackPulls(c, 1, 0, 'Admin Test Grant');
        return {
          ...afterPull,
          clubs: afterPull.clubs.map((cl) =>
            cl.id === afterPull.userClubId
              ? {
                  ...cl,
                  fanLoyalty: Math.min(100, cl.fanLoyalty + 25),
                  fanCount: (cl.fanCount ?? 12000) + 5000,
                }
              : cl
          ),
        };
      });
      return;
    }

    if (action === 'finish_campus_builds') {
      updateCareer((c) => {
        const club = c.clubs.find((cl) => cl.id === c.userClubId);
        if (!club) return c;
        const activeJobs = club.facilityUpgrades ?? {};
        const jobKeys = Object.keys(activeJobs) as FacilityKey[];
        if (jobKeys.length === 0) {
          showToast('No Active Timers', 'Start any building upgrade on the Campus map first.');
          return c;
        }
        const nextFacilities = { ...club.facilities };
        const nextCondition = {
          ...createInitialFacilityCondition(92),
          ...(club.facilityCondition ?? {}),
        };
        for (const fKey of jobKeys) {
          const job = activeJobs[fKey];
          if (!job) continue;
          nextFacilities[fKey] = Math.min(MAX_FACILITY_LEVEL, job.targetLevel);
          nextCondition[fKey] = 100;
        }
        soundEngine.playAchievement();
        showToast('Admin: Campus Upgrades Finished', `${jobKeys.length} building timer(s) completed immediately.`);
        return {
          ...c,
          clubs: c.clubs.map((cl) =>
            cl.id === club.id
              ? {
                  ...cl,
                  facilities: nextFacilities,
                  facilityCondition: nextCondition,
                  facilityUpgrades: {},
                }
              : cl
          ),
        };
      });
      return;
    }

    if (action === 'wear_campus_test') {
      updateCareer((c) => ({
        ...c,
        clubs: c.clubs.map((cl) => {
          if (cl.id !== c.userClubId) return cl;
          const nextCond = {
            ...createInitialFacilityCondition(92),
            ...(cl.facilityCondition ?? {}),
          };
          FACILITY_KEYS.forEach((k, idx) => {
            const cur = nextCond[k] ?? 92;
            const drop = 18 + ((idx * 5) % 17);
            nextCond[k] = Math.max(30, cur - drop);
          });
          return { ...cl, facilityCondition: nextCond };
        }),
      }));
      soundEngine.playTick();
      showToast('Admin: Building Wear Applied', 'Each building now needs individual Cash or Video maintenance.');
      return;
    }

    if (action === 'refill_stamina') {
      updateCareer((c) => ({
        ...c,
        clubs: c.clubs.map((cl) =>
          cl.id === c.userClubId
            ? {
                ...cl,
                squad: cl.squad.map((p) => ({ ...p, stamina: 100, injuredMatches: 0 })),
              }
            : cl
        ),
      }));
      soundEngine.playAchievement();
      showToast('Admin: 100% Stamina & Healed', 'All players restored to full fitness.');
      return;
    }

    if (action === 'add_cash_10m' || action === 'add_cash_50m') {
      const amount = action === 'add_cash_50m' ? 50_000_000 : 10_000_000;
      updateCareer((c) => ({
        ...c,
        clubs: c.clubs.map((cl) =>
          cl.id === c.userClubId ? { ...cl, budget: cl.budget + amount } : cl
        ),
        financialHistory: [
          {
            id: uid('fin'),
            round: c.currentRound,
            label: `Admin Test Grant (+${formatMoney(amount)})`,
            amount,
            category: 'Sponsor',
          },
          ...c.financialHistory,
        ],
      }));
      soundEngine.playAchievement();
      showToast(`Admin: +${formatMoney(amount)} Added`, 'Treasury topped up for testing.');
      return;
    }

    if (action === 'add_boost_10') {
      updateCareer((c) => ({ ...c, boostShots: (c.boostShots ?? 7) + 10 }));
      soundEngine.playAchievement();
      showToast('Admin: +10 Boost Shots', 'Added directly to your dugout supply.');
      return;
    }

    if (action === 'max_morale_readiness') {
      updateCareer((c) => ({
        ...c,
        clubs: c.clubs.map((cl) =>
          cl.id === c.userClubId
            ? {
                ...cl,
                teamReadiness: 100,
                teamCohesion: 100,
                squad: cl.squad.map((p) => ({ ...p, morale: 100, sharpness: 5 })),
              }
            : cl
        ),
      }));
      soundEngine.playAchievement();
      showToast('Admin: Max Squad Readiness', '100% Morale, 5.0 Sharpness & 100% Readiness.');
      return;
    }

    if (action === 'max_academy') {
      updateCareer((c) => ({
        ...c,
        academy: c.academy.map((raw) => {
          const norm = normalizeAcademyProspect(raw);
          const req = norm.isProdigy ? PRODIGY_TRAINING_DAYS : (norm.trainingDaysRequired ?? STANDARD_TRAINING_DAYS);
          return {
            ...norm,
            bonusTrainingDays: Math.max(norm.bonusTrainingDays ?? 0, req),
            progress: 100,
          };
        }),
      }));
      soundEngine.playAchievement();
      showToast('Admin: Youth Academy Ready', 'All academy trainees are ready to Hire or Sell.');
      return;
    }

    if (action === 'reset_video_limits') {
      updateCareer((c) => ({
        ...c,
        trainingDoneThisRound: false,
        scoutCooldown: false,
        dailyVideosDate: undefined,
        dailyVideosWatched: 0,
        videoRecoveryDate: undefined,
        videoRecoveriesToday: 0,
        videoBoostDate: undefined,
        videoBoostsToday: 0,
        videoCashDate: undefined,
        videoCashToday: 0,
        videoPhysioDate: undefined,
        videoPhysioToday: 0,
        videoAcademyDate: undefined,
        videoAcademyToday: 0,
        videoMoraleDate: undefined,
        videoMoraleToday: 0,
        videoFreeScoutDate: undefined,
        videoFreeScoutToday: 0,
      }));
      soundEngine.playTick();
      showToast('Admin: Cooldowns Reset', 'All 30/day video limits, training & scout cooldowns cleared.');
      return;
    }

    if (action === 'toggle_double_xp') {
      updateCareer((c) => ({
        ...c,
        doubleTrainingXpActive: !c.doubleTrainingXpActive,
      }));
      soundEngine.playTick();
      showToast('Admin: 2x Training XP Toggled', 'Ready in Training & Youth.');
      return;
    }

    if (action === 'boost_xi_ovr') {
      updateCareer((c) => ({
        ...c,
        clubs: c.clubs.map((cl) => {
          if (cl.id !== c.userClubId) return cl;
          const maxCap = getClubMaxAllowedOvr(cl);
          const curOvr = getClubAverageRating(cl);
          const xi = new Set(cl.startingIds);
          return {
            ...cl,
            squad: cl.squad.map((p) => {
              if (!xi.has(p.id) || curOvr >= maxCap) return p;
              const nextRating = Math.min(p.potential, maxCap + 3, p.rating + 1);
              return {
                ...p,
                rating: nextRating,
                value: calculatePlayerValue(nextRating, p.age, p.potential),
                wage: calculatePlayerWage(nextRating),
              };
            }),
          };
        }),
      }));
      soundEngine.playAchievement();
      showToast('Admin: Starting XI +1 OVR', 'Applied within the +15 OVR balance cap.');
      return;
    }

    if (action === 'skip_to_finale') {
      updateCareer((c) => {
        const total = c.totalRounds ?? 22;
        const clubsMap = new Map<string, Club>(c.clubs.map((cl) => [cl.id, { ...cl }]));
        const nextFixtures = c.fixtures.map((f) => {
          if (f.played || f.round >= total || f.competition !== 'League') return f;
          const hc = clubsMap.get(f.homeClubId);
          const ac = clubsMap.get(f.awayClubId);
          if (!hc || !ac) return f;
          const hg = Math.floor(Math.random() * 3) + (hc.isUserClub ? 1 : 0);
          const ag = Math.floor(Math.random() * 2);
          hc.played += 1;
          ac.played += 1;
          hc.goalsFor += hg;
          hc.goalsAgainst += ag;
          ac.goalsFor += ag;
          ac.goalsAgainst += hg;
          if (hg > ag) {
            hc.won += 1;
            hc.points += 3;
            ac.lost += 1;
          } else if (hg < ag) {
            ac.won += 1;
            ac.points += 3;
            hc.lost += 1;
          } else {
            hc.drawn += 1;
            ac.drawn += 1;
            hc.points += 1;
            ac.points += 1;
          }
          return { ...f, played: true, homeGoals: hg, awayGoals: ag };
        });

        return {
          ...c,
          currentRound: total,
          clubs: Array.from(clubsMap.values()),
          fixtures: nextFixtures,
        };
      });
      soundEngine.playAchievement();
      showToast('Admin: Jumped to Final Round', 'Play the last round to trigger monthly division re-seeding!');
    }
  };

  const nextLeagueFixture: Fixture | null = useMemo(() => {
    if (!career) return null;
    return (
      career.fixtures.find(
        (f) =>
          !f.played &&
          f.competition === 'League' &&
          (f.homeClubId === career.userClubId || f.awayClubId === career.userClubId)
      ) ?? null
    );
  }, [career]);

  const handleUpdateTactics = (tactics: Tactics) => {
    updateCareer((c) => ({
      ...c,
      clubs: c.clubs.map((cl) => (cl.id === c.userClubId ? { ...cl, tactics } : cl)),
    }));
  };

  const handleApplyCounterTactics = (tactics: Tactics, opponentName: string) => {
    updateCareer((c) => ({
      ...c,
      clubs: c.clubs.map((cl) => {
        if (cl.id !== c.userClubId) return cl;
        const lineup = autoPickLineup(cl.squad, tactics.formation);
        return {
          ...cl,
          tactics,
          startingIds: lineup.startingIds,
          benchIds: lineup.benchIds,
        };
      }),
    }));
    soundEngine.playTick();
    showToast(
      `Counter-Tactics Applied (${tactics.formation})`,
      `Lineup and line orders tailored against ${opponentName}.`
    );
  };

  const openManagerPersonalization = () => {
    if (!career) return;
    setDraftAvatar(resolveAvatarConfig(career.manager.avatarConfig));
    setDraftManagerName(career.manager.name);
  };

  const draftManagerNameCheck = useMemo(
    () => validateManagerName(draftManagerName),
    [draftManagerName]
  );

  const handleSaveCoachAvatar = () => {
    if (!draftAvatar) return;
    const cleanName = draftManagerName.trim();
    const nameCheck = validateManagerName(cleanName);
    if (!nameCheck.ok) {
      showToast('Invalid Manager Name', nameCheck.error ?? 'Please choose a respectful manager name.');
      return;
    }
    updateCareer((c) => ({
      ...c,
      manager: {
        ...c.manager,
        name: cleanName,
        avatarConfig: draftAvatar,
      },
    }));
    if (syncedAccount && !guestMode) {
      setSyncedAccount((prev) => (prev ? { ...prev, displayName: cleanName } : prev));
      void updatePublicManagerName(
        syncedAccount,
        cleanName,
        userClub?.name ?? 'Free Agent',
        langCode
      );
    }
    setDraftAvatar(null);
    soundEngine.playTick();
    showToast(
      'Manager Profile Updated',
      `${cleanName} is now live for other players across Online Leagues, Friends, and Chat.`
    );
  };

  const handleExitLiveMatch = () => {
    setActiveMatchFixture(null);
    setGoatMatchTarget(null);
    setOnlineChallengeTarget(null);
    setTournamentMatchTarget(null);
    setActiveTab('overview');
    soundEngine.playTick();
    showToast('Returned to Club Hub', 'You exited the matchday view.');
  };

  const handleSwapPlayers = (idA: string, idB: string) => {
    updateCareer((c) => ({
      ...c,
      clubs: c.clubs.map((cl) => {
        if (cl.id !== c.userClubId) return cl;
        const startA = cl.startingIds.indexOf(idA);
        const startB = cl.startingIds.indexOf(idB);
        const benchA = cl.benchIds.indexOf(idA);
        const benchB = cl.benchIds.indexOf(idB);

        const nextStart = [...cl.startingIds];
        const nextBench = [...cl.benchIds];

        if (startA !== -1 && startB !== -1) {
          [nextStart[startA], nextStart[startB]] = [nextStart[startB], nextStart[startA]];
        } else if (startA !== -1 && benchB !== -1) {
          nextStart[startA] = idB;
          nextBench[benchB] = idA;
        } else if (benchA !== -1 && startB !== -1) {
          nextStart[startB] = idA;
          nextBench[benchA] = idB;
        } else if (startA !== -1) {
          nextStart[startA] = idB;
        } else if (startB !== -1) {
          nextStart[startB] = idA;
        } else if (benchA !== -1) {
          nextBench[benchA] = idB;
        } else if (benchB !== -1) {
          nextBench[benchB] = idA;
        }

        return { ...cl, startingIds: nextStart, benchIds: nextBench };
      }),
    }));
    soundEngine.playTick();
  };

  const handleAutoPick = () => {
    updateCareer((c) => ({
      ...c,
      clubs: c.clubs.map((cl) => {
        if (cl.id !== c.userClubId) return cl;
        const picked = autoPickLineup(cl.squad, cl.tactics.formation);
        return { ...cl, startingIds: picked.startingIds, benchIds: picked.benchIds };
      }),
    }));
    showToast('Best XI Selected', 'Lineup optimized by rating and stamina.');
  };

  const handleSellPlayer = (playerId: string) => {
    updateCareer((c) => {
      const club = c.clubs.find((cl) => cl.id === c.userClubId);
      const player = club?.squad.find((p) => p.id === playerId);
      if (!club || !player || club.squad.length <= 14) return c;
      if (player.age > MAX_SELLABLE_AGE) {
        showToast(
          `Cannot Sell ${player.name} (Age ${player.age})`,
          `Players over ${MAX_SELLABLE_AGE} retire at season end and cannot be sold. Use "Retire Early" for a farewell bonus.`
        );
        return c;
      }

      const salePrice = Math.round(player.value * TRANSFER_SELLER_SHARE);
      const nextSquad = club.squad.filter((p) => p.id !== playerId);
      const lineup = autoPickLineup(nextSquad, club.tactics.formation);

      showToast(`Sold ${player.name}`, `+${formatMoney(salePrice)} (50% transfer share) added to treasury.`);
      return {
        ...c,
        manager: {
          ...c.manager,
          playersTraded: c.manager.playersTraded + 1,
          seasonTransfers: (c.manager.seasonTransfers ?? 0) + 1,
        },
        clubs: c.clubs.map((cl) =>
          cl.id === c.userClubId
            ? {
                ...cl,
                budget: cl.budget + salePrice,
                squad: nextSquad,
                startingIds: lineup.startingIds,
                benchIds: lineup.benchIds,
              }
            : cl
        ),
        financialHistory: [
          {
            id: uid('fin'),
            round: c.currentRound,
            label: `Player Sale (50% share): ${player.name}`,
            amount: salePrice,
            category: 'Transfers',
          },
          ...c.financialHistory,
        ],
      };
    });
  };

  const handleRetirePlayerEarly = (playerId: string) => {
    updateCareer((c) => {
      const club = c.clubs.find((cl) => cl.id === c.userClubId);
      const player = club?.squad.find((p) => p.id === playerId);
      if (!club || !player) return c;
      if (player.age < RETIRE_AGE) {
        showToast(
          'Early Retirement Unavailable',
          `Only players aged ${RETIRE_AGE}+ can retire mid-season.`
        );
        return c;
      }
      if (club.squad.length <= 14) {
        showToast(
          'Minimum Squad Size Reached',
          'Keep at least 15 players in your squad before retiring a veteran mid-season.'
        );
        return c;
      }

      const farewellBonus = 350_000;
      const nextSquad = club.squad.filter((p) => p.id !== playerId);
      const lineup = autoPickLineup(nextSquad, club.tactics.formation);

      soundEngine.playAchievement();
      showToast(
        `${player.name} Retired Early`,
        `Club farewell testimonial awarded +${formatMoney(farewellBonus)} & +2 Fan Loyalty!`
      );

      const nextCareer: CareerState = {
        ...c,
        manager: {
          ...c.manager,
          earlyRetirements: (c.manager.earlyRetirements ?? 0) + 1,
          seasonEarlyRetirements: (c.manager.seasonEarlyRetirements ?? 0) + 1,
        },
        clubs: c.clubs.map((cl) =>
          cl.id === c.userClubId
            ? {
                ...cl,
                budget: cl.budget + farewellBonus,
                fanLoyalty: Math.min(100, cl.fanLoyalty + 2),
                squad: nextSquad,
                startingIds: lineup.startingIds,
                benchIds: lineup.benchIds,
              }
            : cl
        ),
        inbox: [
          {
            id: uid('msg'),
            dateLabel: `Season ${c.season} · Round ${c.currentRound}`,
            sender: 'Club Chairman',
            senderRole: 'Farewell Tribute',
            subject: `Early Retirement Ceremony: ${player.name} (Age ${player.age})`,
            body: `${player.name} (${player.position}, OVR ${player.rating}) hung up their boots mid-season to a standing ovation. Fans packed the farewell testimonial, raising ${formatMoney(
              farewellBonus
            )} and lifting fan loyalty!`,
            read: false,
            category: 'board',
          },
          ...c.inbox,
        ],
        financialHistory: [
          {
            id: uid('fin'),
            round: c.currentRound,
            label: `Farewell Testimonial: ${player.name}`,
            amount: farewellBonus,
            category: 'Matchday',
          },
          ...c.financialHistory,
        ],
      };

      return applyAchievementChecks(nextCareer, (achTitle) =>
        showToast(`Achievement Unlocked: ${achTitle}`, 'Early retirement reward credited!')
      );
    });
  };

  const handleStartFriendlyWithOpponent = (opponentId?: string) => {
    if (!career || !userClub) return;
    const rivals = career.clubs.filter((c) => !c.isUserClub);
    if (rivals.length === 0) return;
    const opponent =
      (opponentId ? rivals.find((c) => c.id === opponentId) : undefined) ??
      rivals[Math.floor(Math.random() * rivals.length)];
    setOnlineChallengeTarget(null);
    setGoatMatchTarget(null);
    setFriendlyPickerOpen(false);
    const friendly: Fixture = {
      id: uid('fr'),
      round: career.currentRound,
      homeClubId: userClub.id,
      awayClubId: opponent.id,
      competition: 'Friendly',
      played: false,
      homeGoals: 0,
      awayGoals: 0,
      events: [],
    };
    setActiveMatchFixture(friendly);
    setActiveTab('matchday');
  };

  const handleSaveClubCrest = (crest: CrestConfig) => {
    updateCareer((c) => ({
      ...c,
      clubs: c.clubs.map((cl) => (cl.id === c.userClubId ? { ...cl, crest } : cl)),
    }));
    setLogoMakerOpen(false);
    soundEngine.playAchievement();
    showToast('Club Badge Updated', 'Your custom badge is now live across the hub, kits, and league.');
  };

  const handleSaveClubKits = (kits: ClubKits) => {
    updateCareer((c) => ({
      ...c,
      clubs: c.clubs.map((cl) => (cl.id === c.userClubId ? { ...cl, kits } : cl)),
    }));
    setKitDesignerOpen(false);
    soundEngine.playAchievement();
    showToast('3 Club Kits Saved', 'Home, Away & 3rd Kit are now active with automatic matchday clash protection.');
  };

  const handleStartGoatMatch = (opponent: GoatDailyOpponent) => {
    if (!career) return;
    const userClub = career.clubs.find((c) => c.id === career.userClubId);
    if (!userClub) return;
    const playableClub = buildPlayableGoatClub(opponent.member);
    setOnlineChallengeTarget(null);
    setGoatMatchTarget({ opponent, playableClub });
    const goatFixture: Fixture = {
      id: uid('goat'),
      round: career.currentRound,
      homeClubId: userClub.id,
      awayClubId: playableClub.id,
      competition: 'GOAT',
      played: false,
      homeGoals: 0,
      awayGoals: 0,
      events: [],
    };
    setActiveMatchFixture(goatFixture);
    setActiveTab('matchday');
    showToast(
      `GOAT League Match #${opponent.slotIndex}/10`,
      `vs ${opponent.member.clubName} (OVR ${opponent.member.clubOvr}) — score big for the Top 10!`
    );
  };

  const handleClaimGoatRewards = (
    rank: number,
    reward: GoatRewardTier,
    unlockTitanWing: boolean
  ) => {
    updateCareer((c) => {
      const club = c.clubs.find((cl) => cl.id === c.userClubId);
      if (!club) return c;
      const goatState = ensureGoatLeagueState(c, club);
      if (goatState.rewardsClaimedMonthKey === goatState.monthKey) return c;

      const rareSet = new Set<CrestEmblem>(c.unlockedRareEmblems ?? []);
      if (reward.rareEmblem) rareSet.add(reward.rareEmblem);
      if (unlockTitanWing) rareSet.add('goat_titan_wing');

      const nextDiscount = Math.max(
        c.campusUpgradeDiscountPct ?? 0,
        reward.campusUpgradeDiscountPct
      );
      const parts: string[] = [`+${formatMoney(reward.cashReward)}`];
      if (reward.boostShots > 0) parts.push(`+${reward.boostShots} Boosts`);
      if (reward.campusUpgradeDiscountPct > 0) {
        parts.push(`-${reward.campusUpgradeDiscountPct}% Campus Upgrades`);
      }
      if (reward.rareEmblemName) parts.push(`Rare Emblem: ${reward.rareEmblemName}`);

      soundEngine.playAchievement();
      showToast(`GOAT League #${rank} Prize Claimed!`, parts.join(' · '));

      return {
        ...c,
        boostShots: (c.boostShots ?? 7) + reward.boostShots,
        campusUpgradeDiscountPct: nextDiscount,
        unlockedRareEmblems: Array.from(rareSet),
        goatLeague: {
          ...goatState,
          rewardsClaimedMonthKey: goatState.monthKey,
        },
        clubs: c.clubs.map((cl) =>
          cl.id === club.id ? { ...cl, budget: cl.budget + reward.cashReward } : cl
        ),
        financialHistory: [
          {
            id: uid('fin'),
            round: c.currentRound,
            label: `Monthly GOAT League #${rank} Cash Prize (${goatState.monthKey})`,
            amount: reward.cashReward,
            category: 'Sponsor',
          },
          ...c.financialHistory,
        ],
      };
    });
  };

  const handleBlockOnlineManager = async (targetUid: string, targetName: string) => {
    if (!firebaseUser || !targetUid || targetUid === firebaseUser.uid) return;
    const pairId = makePairId(firebaseUser.uid, targetUid);
    try {
      await setDoc(doc(db, 'userBlocks', pairId), {
        pairId,
        blockerUid: firebaseUser.uid,
        blockedUid: targetUid,
        blockedName: targetName.slice(0, 40),
        createdAt: serverTimestamp(),
      });
      try {
        await deleteDoc(doc(db, 'friendRequests', pairId));
      } catch {
        // No existing friend request to clean up
      }
      setBlockedUids((prev) => {
        const next = new Set(prev);
        next.add(targetUid);
        return next;
      });
      showToast(`Blocked ${targetName}`, 'All messaging, friend requests, and online interactions are disabled.');
    } catch {
      showToast('Could Not Block User', 'Please check your connection and try again.');
    }
  };

  const handleStartLeagueMatch = (fixture: Fixture) => {
    if (!isFixtureKickoffReached(fixture)) {
      showToast(
        'Match Not Live Yet',
        `Next match: ${formatFixtureNextTime(fixture)} (starts in ${formatKickoffCountdown(fixture.scheduledKickoffMs)}).`
      );
      return;
    }
    setOnlineChallengeTarget(null);
    setGoatMatchTarget(null);
    setTournamentMatchTarget(null);
    setActiveMatchFixture(fixture);
    setActiveTab('matchday');
  };

  const handleStartTournamentMatch = (fixture: Fixture) => {
    if (!career || !career.tournaments) return;
    if (!isFixtureKickoffReached(fixture)) {
      showToast(
        'Match Not Live Yet',
        `Next match: ${formatFixtureNextTime(fixture)} (starts in ${formatKickoffCountdown(fixture.scheduledKickoffMs)}).`
      );
      return;
    }
    const isHomeUser = fixture.homeClubId === career.userClubId;
    const oppId = isHomeUser ? fixture.awayClubId : fixture.homeClubId;
    const existingDomestic = career.clubs.find((cl) => cl.id === oppId);
    const pool =
      fixture.competition === 'Champions'
        ? career.tournaments.championsClubs
        : career.tournaments.cupClubs;
    const ref = pool.find((cl) => cl.id === oppId);

    const matchedOnlinePool =
      fixture.competition === 'Champions' ? onlineChampionsEntries : onlineCupEntries;
    const matchedOnlineEntry = ref?.onlineUid
      ? matchedOnlinePool.find((e) => e.uid === ref.onlineUid)
      : undefined;

    const playableOpponent: Club = matchedOnlineEntry
      ? { ...buildPlayableOnlineClub(matchedOnlineEntry), id: oppId }
      : existingDomestic
      ? existingDomestic
      : {
          ...buildPlayableGoatClub({
            id: oppId,
            clubName: ref?.name ?? 'Continental Rivals',
            shortName: ref?.shortName ?? 'RIV',
            managerName: ref?.managerName ?? 'Coach Morales',
            primaryColor: ref?.primaryColor ?? '#0088FF',
            secondaryColor: ref?.secondaryColor ?? '#FFFFFF',
            formation: '4-3-3',
            clubOvr: ref?.ovr ?? 76,
            skillRating: 1200,
            played: 0,
            wins: 0,
            draws: 0,
            losses: 0,
            goalsFor: 0,
            goalsAgainst: 0,
            isUser: false,
            isRealPeer: Boolean(ref?.onlineUid),
          }),
          id: oppId,
        };

    setOnlineChallengeTarget(null);
    setGoatMatchTarget(null);
    setTournamentMatchTarget({ fixture, playableOpponent });
    setActiveMatchFixture(fixture);
    setActiveTab('matchday');
    showToast(
      `${fixture.competition === 'Champions' ? 'Champions League' : 'National Cup'} Live`,
      `${fixture.stageLabel ?? ''} · Kickoff ${fixture.scheduledTimeLabel ?? ''}`
    );
  };

  const handleChallengeOnlineManager = (entry: OnlineDivisionEntry) => {
    if (!career) return;
    if (blockedUids.has(entry.uid)) {
      showToast('User Blocked', 'Unblock this manager in Friends & Chat before challenging.');
      return;
    }
    const userClub = career.clubs.find((c) => c.id === career.userClubId);
    if (!userClub) return;
    const playableClub = buildPlayableOnlineClub(entry);
    setGoatMatchTarget(null);
    setOnlineChallengeTarget({ entry, playableClub });
    const onlineFixture: Fixture = {
      id: uid('onl'),
      round: career.currentRound,
      homeClubId: userClub.id,
      awayClubId: playableClub.id,
      competition: 'Friendly',
      played: false,
      homeGoals: 0,
      awayGoals: 0,
      events: [],
    };
    setActiveMatchFixture(onlineFixture);
    setActiveTab('matchday');
    showToast(
      `Online Challenge: vs ${entry.clubName}`,
      `Live head-to-head against Mgr. ${entry.managerName} (OVR ${entry.clubOvr})`
    );
  };

  const handleCompleteMatch = (result: LiveMatchResult) => {
    updateCareer((c) => {
      const club = c.clubs.find((cl) => cl.id === c.userClubId)!;
      const isUserHome = activeMatchFixture?.homeClubId === club.id;
      const userGoals = isUserHome ? result.homeGoals : result.awayGoals;
      const oppGoals = isUserHome ? result.awayGoals : result.homeGoals;

      // Friendly / GOAT match handling + Scout Pass match consumption
      const clubMaxOvrCap = getClubMaxAllowedOvr(club);
      const currentClubOvr = getClubAverageRating(club);
      const nextScoutMatchesLeft =
        (c.scoutPassMatchesLeft ?? 0) > 0 ? Math.max(0, (c.scoutPassMatchesLeft ?? 0) - 1) : 0;
      const nextScoutPassTier = nextScoutMatchesLeft > 0 ? c.scoutPassTier : 'none';

      if (result.goatOpponentId) {
        const goatState = ensureGoatLeagueState(c, club);
        const wonGoat = userGoals > oppGoals;
        const drewGoat = userGoals === oppGoals;
        const nextGoatGoals = goatState.userGoals + userGoals;
        const playedIds = goatState.playedOpponentIdsToday.includes(result.goatOpponentId)
          ? goatState.playedOpponentIdsToday
          : [...goatState.playedOpponentIdsToday, result.goatOpponentId];

        const medRecovery =
          18 + club.facilities.medicalLevel * 4 + (c.manager.specialty === 'motivator' ? 6 : 0);
        const youthBonus = c.manager.specialty === 'youth_guru' ? 1.2 : 1.0;
        let goatLeveled = 0;

        const updatedSquad = club.squad.map((p) => {
          const mins = result.playedMinutes[p.id] ?? 0;
          if (mins === 0) {
            return { ...p, stamina: Math.min(100, p.stamina + 10) };
          }
          const endSta = result.finalStamina[p.id] ?? p.stamina;
          const normalDrain = Math.max(8, p.stamina - endSta);
          const goatExertion = Math.round(normalDrain * 0.65);
          const netDrain = Math.max(4, goatExertion - Math.round(medRecovery * 0.25));
          const nextStamina = Math.max(30, Math.min(100, p.stamina - netDrain));

          const g = result.userScorers[p.id] ?? 0;
          const a = result.userAssists[p.id] ?? 0;
          const ageFactor = p.age <= 21 ? 1.35 : p.age <= 25 ? 1.05 : 0.7;
          const xpGain = Math.max(
            3,
            Math.round(
              ((mins / 90) * 14 + g * 12 + a * 8 + (wonGoat ? 6 : drewGoat ? 3 : 1)) *
                ageFactor *
                (p.age <= 21 ? youthBonus : 1) *
                0.55
            )
          );
          let nextXp = p.xp + xpGain;
          let nextRating = p.rating;
          const canGrow =
            currentClubOvr < clubMaxOvrCap && nextRating < Math.min(p.potential, clubMaxOvrCap + 3);
          if (nextXp >= 100 && canGrow) {
            nextRating = Math.min(p.potential, nextRating + 1);
            nextXp -= 100;
            goatLeveled += 1;
          }
          return {
            ...p,
            xp: nextRating >= p.potential ? 100 : Math.min(99, nextXp),
            rating: nextRating,
            stamina: nextStamina,
            matchBoost: 0,
            morale: Math.min(100, Math.max(45, p.morale + (wonGoat ? 3 : drewGoat ? 1 : -1))),
            value: calculatePlayerValue(nextRating, p.age, p.potential),
            wage: calculatePlayerWage(nextRating),
          };
        });

        const goatMatchCash = Math.round(
          (wonGoat ? 180_000 : drewGoat ? 80_000 : 35_000) * DAILY_INCOME_MULTIPLIER
        );
        const goatCleanSheet = oppGoals === 0;
        const rareSet = new Set<CrestEmblem>(c.unlockedRareEmblems ?? []);
        const unlockedTitanNow = nextGoatGoals >= 25 && !rareSet.has('goat_titan_wing');
        if (nextGoatGoals >= 25) rareSet.add('goat_titan_wing');

        showToast(
          `GOAT League Full-Time: ${result.homeGoals} - ${result.awayGoals}`,
          `+${userGoals} Goals (${nextGoatGoals} total this month · ${playedIds.length}/10 today)${
            unlockedTitanNow ? ' · Rare Badge Unlocked: Titan Wing!' : ''
          }`
        );

        return {
          ...c,
          scoutPassMatchesLeft: nextScoutMatchesLeft,
          scoutPassTier: nextScoutPassTier,
          unlockedRareEmblems: Array.from(rareSet),
          goatLeague: {
            ...goatState,
            userPlayed: goatState.userPlayed + 1,
            userWins: goatState.userWins + (wonGoat ? 1 : 0),
            userDraws: goatState.userDraws + (drewGoat ? 1 : 0),
            userLosses: goatState.userLosses + (!wonGoat && !drewGoat ? 1 : 0),
            userGoals: nextGoatGoals,
            userConceded: goatState.userConceded + oppGoals,
            playedOpponentIdsToday: playedIds,
          },
          manager: {
            ...c.manager,
            careerWins: c.manager.careerWins + (wonGoat ? 1 : 0),
            careerDraws: c.manager.careerDraws + (drewGoat ? 1 : 0),
            careerLosses: c.manager.careerLosses + (!wonGoat && !drewGoat ? 1 : 0),
            careerGoals: c.manager.careerGoals + userGoals,
            careerCleanSheets: c.manager.careerCleanSheets + (goatCleanSheet ? 1 : 0),
            playersLeveledUp: c.manager.playersLeveledUp + goatLeveled,
            seasonWins: (c.manager.seasonWins ?? 0) + (wonGoat ? 1 : 0),
            seasonGoals: (c.manager.seasonGoals ?? 0) + userGoals,
            seasonCleanSheets: (c.manager.seasonCleanSheets ?? 0) + (goatCleanSheet ? 1 : 0),
            seasonLevelUps: (c.manager.seasonLevelUps ?? 0) + goatLeveled,
          },
          clubs: c.clubs.map((cl) =>
            cl.id === club.id
              ? {
                  ...cl,
                  budget: cl.budget + goatMatchCash,
                  tactics: result.finalTactics,
                  squad: updatedSquad,
                }
              : cl
          ),
          financialHistory: [
            {
              id: uid('fin'),
              round: c.currentRound,
              label: `GOAT League Match Bonus (${result.homeGoals}-${result.awayGoals})`,
              amount: goatMatchCash,
              category: 'Matchday',
            },
            ...c.financialHistory,
          ],
        };
      }

      // Champions League & National Cup official match completion
      if (
        (activeMatchFixture?.competition === 'Champions' ||
          activeMatchFixture?.competition === 'Cup') &&
        c.tournaments
      ) {
        const isCl = activeMatchFixture.competition === 'Champions';
        const isKnockout = !isCl || !activeMatchFixture.stageLabel?.startsWith('Group');
        let finalHome = result.homeGoals;
        let finalAway = result.awayGoals;
        // Real knockout cup / CL knockout rule: ties resolved on penalties (+1 decisive tiebreak goal)
        if (isKnockout && finalHome === finalAway) {
          if (isUserHome) finalHome += 1;
          else finalAway += 1;
        }
        const adjUserGoals = isUserHome ? finalHome : finalAway;
        const adjOppGoals = isUserHome ? finalAway : finalHome;
        const wonComp = adjUserGoals > adjOppGoals;
        const drewComp = adjUserGoals === adjOppGoals;
        const cleanComp = adjOppGoals === 0;
        const compBonus = Math.round(
          (isCl
            ? wonComp
              ? 650_000
              : drewComp
              ? 280_000
              : 120_000
            : wonComp
            ? 450_000
            : 100_000) * DAILY_INCOME_MULTIPLIER
        );

        const updatedClFixtures = isCl
          ? c.tournaments.championsFixtures.map((f) =>
              f.id === activeMatchFixture.id
                ? { ...f, played: true, homeGoals: finalHome, awayGoals: finalAway, events: result.events }
                : f
            )
          : c.tournaments.championsFixtures;
        const updatedCupFixtures = !isCl
          ? c.tournaments.cupFixtures.map((f) =>
              f.id === activeMatchFixture.id
                ? { ...f, played: true, homeGoals: finalHome, awayGoals: finalAway, events: result.events }
                : f
            )
          : c.tournaments.cupFixtures;

        const nextTournaments = advanceTournamentsWithSeasonDay({
          tournaments: {
            ...c.tournaments,
            championsFixtures: updatedClFixtures,
            cupFixtures: updatedCupFixtures,
          },
          currentDayIndex: Math.max(c.currentRound, (activeMatchFixture.scheduledDayIndex ?? 0) + 1),
          userClubId: c.userClubId,
          leagueFixtures: c.fixtures,
          seasonStartDateKey: c.seasonStartDateKey ?? getLocalDateKey(),
        });

        const wonFinal = activeMatchFixture.stageLabel === 'Final' && wonComp;
        const newTrophy = wonFinal
          ? [
              {
                season: c.season,
                competition: isCl ? 'Champions League Trophy' : 'National Cup Trophy',
                clubName: club.name,
              },
            ]
          : [];

        const updatedSquad = club.squad.map((p) => {
          const mins = result.playedMinutes[p.id] ?? 0;
          if (mins === 0) return { ...p, stamina: Math.min(100, p.stamina + 8) };
          const endSta = result.finalStamina[p.id] ?? p.stamina;
          return {
            ...p,
            stamina: Math.max(28, Math.min(100, Math.round(endSta))),
            matchBoost: 0,
            goals: p.goals + (result.userScorers[p.id] ?? 0),
            assists: p.assists + (result.userAssists[p.id] ?? 0),
            appearances: p.appearances + 1,
            morale: Math.min(100, Math.max(40, p.morale + (wonComp ? 4 : drewComp ? 1 : -3))),
          };
        });

        // Record official Online Champions League / Online National Cup result in Firestore
        const targetTournamentMeta = isCl ? onlineChampionsMeta : onlineCupMeta;
        if (firebaseUser && targetTournamentMeta) {
          const compPool = isCl ? c.tournaments.championsClubs : c.tournaments.cupClubs;
          const oppClubId = isUserHome ? activeMatchFixture.awayClubId : activeMatchFixture.homeClubId;
          const oppRef = compPool.find((cl) => cl.id === oppClubId);
          const oppUidSafe = (oppRef?.onlineUid || oppClubId).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64) || 'rival_club';
          const oppNameSafe = oppRef?.name ?? tournamentMatchTarget?.playableOpponent.name ?? 'Rival Club';
          if (oppUidSafe !== firebaseUser.uid) {
            void recordOnlineMatchResult({
              divisionId: targetTournamentMeta.divisionId,
              recordedByUid: firebaseUser.uid,
              homeUid: isUserHome ? firebaseUser.uid : oppUidSafe,
              homeClubName: isUserHome ? club.name : oppNameSafe,
              awayUid: isUserHome ? oppUidSafe : firebaseUser.uid,
              awayClubName: isUserHome ? oppNameSafe : club.name,
              homeGoals: finalHome,
              awayGoals: finalAway,
              round: activeMatchFixture.round || 1,
            });
          }
        }

        showToast(
          `${isCl ? 'Champions League' : 'National Cup'} FT: ${finalHome} - ${finalAway}`,
          wonFinal
            ? `CHAMPIONS! ${isCl ? 'Champions League' : 'National Cup'} Trophy added to your cabinet!`
            : `+${formatMoney(compBonus)} prize bonus · Online standings & bracket updated`
        );

        return {
          ...c,
          scoutPassMatchesLeft: nextScoutMatchesLeft,
          scoutPassTier: nextScoutPassTier,
          tournaments: nextTournaments,
          trophyCabinet: [...c.trophyCabinet, ...newTrophy],
          clubs: c.clubs.map((cl) =>
            cl.id === club.id
              ? { ...cl, budget: cl.budget + compBonus, tactics: result.finalTactics, squad: updatedSquad }
              : cl
          ),
          manager: {
            ...c.manager,
            careerWins: c.manager.careerWins + (wonComp ? 1 : 0),
            careerDraws: c.manager.careerDraws + (drewComp ? 1 : 0),
            careerLosses: c.manager.careerLosses + (!wonComp && !drewComp ? 1 : 0),
            careerGoals: c.manager.careerGoals + adjUserGoals,
            careerCleanSheets: c.manager.careerCleanSheets + (cleanComp ? 1 : 0),
            seasonWins: (c.manager.seasonWins ?? 0) + (wonComp ? 1 : 0),
            seasonGoals: (c.manager.seasonGoals ?? 0) + adjUserGoals,
            seasonCleanSheets: (c.manager.seasonCleanSheets ?? 0) + (cleanComp ? 1 : 0),
          },
          financialHistory: [
            {
              id: uid('fin'),
              round: c.currentRound,
              label: `${isCl ? 'Champions League' : 'National Cup'} (${activeMatchFixture.stageLabel ?? 'Match'})`,
              amount: compBonus,
              category: 'Matchday',
            },
            ...c.financialHistory,
          ],
        };
      }

      if (result.isFriendly) {
        const medRecovery = 18 + club.facilities.medicalLevel * 4 + (c.manager.specialty === 'motivator' ? 6 : 0);
        const youthBonus = c.manager.specialty === 'youth_guru' ? 1.2 : 1.0;
        const wonFriendly = userGoals > oppGoals;
        const drewFriendly = userGoals === oppGoals;
        let friendlyLeveled = 0;
        const friendlyLeveledNames: string[] = [];

        const updatedSquad = club.squad.map((p) => {
          const mins = result.playedMinutes[p.id] ?? 0;
          if (mins === 0) {
            return {
              ...p,
              stamina: Math.min(100, p.stamina + 12),
            };
          }

          // ~60% of normal league stamina exertion + partial medical recovery (real drain, lighter than league)
          const endSta = result.finalStamina[p.id] ?? p.stamina;
          const normalDrain = Math.max(8, p.stamina - endSta);
          const friendlyExertion = Math.round(normalDrain * 0.6);
          const partialMed = Math.round(medRecovery * 0.45);
          const minDrainForMinutes = Math.max(3, Math.round((mins / 90) * 7));
          const netDrain = Math.max(minDrainForMinutes, friendlyExertion - Math.round(partialMed * 0.5));
          const nextStamina = Math.max(30, Math.min(100, p.stamina - netDrain));

          // ~45% of league match XP growth
          const g = result.userScorers[p.id] ?? 0;
          const a = result.userAssists[p.id] ?? 0;
          const ageFactor = p.age <= 21 ? 1.35 : p.age <= 25 ? 1.05 : 0.7;
          const leagueEquiv =
            ((mins / 90) * 14 + g * 12 + a * 8 + (wonFriendly ? 6 : drewFriendly ? 3 : 1)) *
            ageFactor *
            (p.age <= 21 ? youthBonus : 1);
          const xpGain = Math.max(2, Math.round(leagueEquiv * 0.45 * (p.isWonderkid ? 1.15 : 1)));

          let nextXp = p.xp + xpGain;
          let nextRating = p.rating;
          const canGrow =
            currentClubOvr < clubMaxOvrCap && nextRating < Math.min(p.potential, clubMaxOvrCap + 3);
          if (nextXp >= 100 && canGrow) {
            nextRating = Math.min(p.potential, nextRating + 1);
            nextXp -= 100;
            friendlyLeveled += 1;
            friendlyLeveledNames.push(`${p.name} (${nextRating})`);
          }

          return {
            ...p,
            xp: nextRating >= p.potential ? 100 : Math.min(99, nextXp),
            rating: nextRating,
            stamina: nextStamina,
            sharpness: Number(Math.min(5, (p.sharpness ?? 2) + 0.3).toFixed(1)),
            morale: Math.min(100, Math.max(45, p.morale + (wonFriendly ? 2 : drewFriendly ? 1 : -1))),
            value: calculatePlayerValue(nextRating, p.age, p.potential),
            wage: calculatePlayerWage(nextRating),
          };
        });

        showToast(
          `Friendly Full-Time: ${result.homeGoals} - ${result.awayGoals}`,
          friendlyLeveledNames.length > 0
            ? `Rating Up: ${friendlyLeveledNames.join(', ')} · Light stamina used`
            : 'Light squad XP (~45% of league) & reduced stamina drain applied.'
        );
        return {
          ...c,
          scoutPassMatchesLeft: nextScoutMatchesLeft,
          scoutPassTier: nextScoutPassTier,
          manager: {
            ...c.manager,
            friendliesPlayed: c.manager.friendliesPlayed + 1,
            playersLeveledUp: c.manager.playersLeveledUp + friendlyLeveled,
          },
          clubs: c.clubs.map((cl) =>
            cl.id === club.id
              ? {
                  ...cl,
                  tactics: result.finalTactics,
                  teamCohesion: Math.min(100, cl.teamCohesion + 1),
                  squad: updatedSquad,
                }
              : cl
          ),
        };
      }

      // League Matchday Resolution
      const matchRound = activeMatchFixture?.round ?? c.currentRound;
      let leveledUpCount = 0;
      const leveledNames: string[] = [];

      const won = userGoals > oppGoals;
      const drawn = userGoals === oppGoals;
      const cleanSheet = oppGoals === 0;
      const fairPlay = result.userYellowCards === 0;

      // 1. Update User Squad Dynamic XP, Stamina, Goals, Assists
      const youthBonus = c.manager.specialty === 'youth_guru' ? 1.3 : 1.0;
      const medRecovery = 18 + club.facilities.medicalLevel * 4 + (c.manager.specialty === 'motivator' ? 6 : 0);

      const updatedUserSquad: Player[] = club.squad.map((p) => {
        const mins = result.playedMinutes[p.id] ?? 0;
        const g = result.userScorers[p.id] ?? 0;
        const a = result.userAssists[p.id] ?? 0;
        const endSta = result.finalStamina[p.id] ?? p.stamina;

        // Unused bench players recover strongly; starters recover via Medical Wing + passive 20h regen
        const recoveredSta =
          mins > 0 ? Math.min(100, Math.round(endSta + medRecovery)) : Math.min(100, p.stamina + 28);

        let nextXp = p.xp;
        let nextRating = p.rating;
        const canLevelUp =
          currentClubOvr < clubMaxOvrCap &&
          p.rating < Math.min(p.potential, clubMaxOvrCap + 3);
        if (mins > 0 && canLevelUp) {
          const ageFactor = p.age <= 21 ? 1.45 : p.age <= 25 ? 1.1 : 0.7;
          const perfBonus = g * 14 + a * 9 + (won ? 8 : drawn ? 4 : 2);
          const gain = Math.round(((mins / 90) * 14 + perfBonus) * ageFactor * (p.age <= 21 ? youthBonus : 1));
          nextXp += gain;
          if (nextXp >= 100) {
            nextRating = Math.min(p.potential, nextRating + 1);
            nextXp = nextXp - 100;
            leveledUpCount += 1;
            leveledNames.push(`${p.name} (${nextRating})`);
          }
        }

        return {
          ...p,
          rating: nextRating,
          xp: nextRating >= p.potential ? 100 : Math.min(99, nextXp),
          stamina: recoveredSta,
          matchBoost: 0,
          sharpness: Number(
            Math.max(1, Math.min(5, (p.sharpness ?? 2) + (mins > 0 ? -0.4 : -0.2))).toFixed(1)
          ),
          morale: Math.min(100, Math.max(40, p.morale + (won ? 5 : drawn ? 1 : -4))),
          goals: p.goals + g,
          assists: p.assists + a,
          appearances: p.appearances + (mins > 0 ? 1 : 0),
          value: calculatePlayerValue(nextRating, p.age, p.potential),
          wage: calculatePlayerWage(nextRating),
        };
      });

      // 2. Finances for the matchday (tickets + parking + food + merch + museum + GOAT stadium sponsor)
      const currentPos = Math.max(1, sortLeagueTable(c.clubs).findIndex((cl) => cl.id === club.id) + 1);
      const economics = calculateMatchdayEconomics(club, currentPos, c.trophyCabinet.length);
      const ticketIncome = isUserHome
        ? economics.totalHomeMatchIncome
        : Math.round(140_000 * DAILY_INCOME_MULTIPLIER);
      const winBonus = Math.round((won ? 250_000 : drawn ? 90_000 : 0) * DAILY_INCOME_MULTIPLIER);
      const sponsorRoundPayout =
        club.activeSponsor && club.activeSponsor.payoutMode === 'per_round'
          ? club.activeSponsor.instalmentAmount
          : 0;
      const weeklyWages = updatedUserSquad.reduce((sum, p) => sum + p.wage, 0);
      const netCash = ticketIncome + winBonus + sponsorRoundPayout - weeklyWages;
      const fanDelta = won
        ? economics.fanGrowthOnWin
        : drawn
        ? Math.round(economics.fanGrowthOnWin * 0.25)
        : economics.fanDeltaOnLoss;

      // 3. Simulate all other league fixtures in this round
      const clubStatsDelta: Record<
        string,
        { p: number; w: number; d: number; l: number; gf: number; ga: number; pts: number; form: 'W' | 'D' | 'L' }
      > = {};

      const recordResult = (homeId: string, awayId: string, hg: number, ag: number) => {
        clubStatsDelta[homeId] = {
          p: 1,
          w: hg > ag ? 1 : 0,
          d: hg === ag ? 1 : 0,
          l: hg < ag ? 1 : 0,
          gf: hg,
          ga: ag,
          pts: hg > ag ? 3 : hg === ag ? 1 : 0,
          form: hg > ag ? 'W' : hg === ag ? 'D' : 'L',
        };
        clubStatsDelta[awayId] = {
          p: 1,
          w: ag > hg ? 1 : 0,
          d: ag === hg ? 1 : 0,
          l: ag < hg ? 1 : 0,
          gf: ag,
          ga: hg,
          pts: ag > hg ? 3 : ag === hg ? 1 : 0,
          form: ag > hg ? 'W' : ag === hg ? 'D' : 'L',
        };
      };

      const aiGoalScorerUpdates: Record<string, Record<string, number>> = {};

      const updatedFixtures = c.fixtures.map((f) => {
        if (f.id === result.fixtureId) {
          recordResult(f.homeClubId, f.awayClubId, result.homeGoals, result.awayGoals);
          return {
            ...f,
            played: true,
            homeGoals: result.homeGoals,
            awayGoals: result.awayGoals,
            events: result.events,
          };
        }
        if (f.round === matchRound && !f.played && f.competition === 'League') {
          const hc = c.clubs.find((cl) => cl.id === f.homeClubId)!;
          const ac = c.clubs.find((cl) => cl.id === f.awayClubId)!;
          const diff = getClubAverageRating(hc) + 1.5 - getClubAverageRating(ac);
          const hg = Math.max(0, Math.round(Math.random() * 2.4 + (diff > 0 ? diff * 0.08 : 0)));
          const ag = Math.max(0, Math.round(Math.random() * 2.1 + (diff < 0 ? -diff * 0.08 : 0)));
          recordResult(f.homeClubId, f.awayClubId, hg, ag);

          // Credit goals to AI attackers for Golden Boot race
          const creditGoals = (cl: Club, count: number) => {
            if (count <= 0) return;
            const attackers = cl.squad.filter((p) => p.position === 'FWD' || p.position === 'MID');
            for (let i = 0; i < count; i++) {
              const p = attackers[Math.floor(Math.random() * attackers.length)] ?? cl.squad[0];
              if (!aiGoalScorerUpdates[cl.id]) aiGoalScorerUpdates[cl.id] = {};
              aiGoalScorerUpdates[cl.id][p.id] = (aiGoalScorerUpdates[cl.id][p.id] ?? 0) + 1;
            }
          };
          creditGoals(hc, hg);
          creditGoals(ac, ag);

          return { ...f, played: true, homeGoals: hg, awayGoals: ag };
        }
        return f;
      });

      const updatedClubs = c.clubs.map((cl) => {
        const delta = clubStatsDelta[cl.id];
        const aiGoals = aiGoalScorerUpdates[cl.id];

        if (cl.id === club.id) {
          const prevReadiness = getClubReadiness(cl);
          const decayedReadiness = Math.max(40, prevReadiness - 8);

          return {
            ...cl,
            budget: cl.budget + netCash,
            fanCount: Math.max(4_000, (cl.fanCount ?? 12_500) + fanDelta),
            activeSponsor:
              cl.activeSponsor && sponsorRoundPayout > 0
                ? {
                    ...cl.activeSponsor,
                    totalEarned: cl.activeSponsor.totalEarned + sponsorRoundPayout,
                  }
                : cl.activeSponsor,
            tactics: result.finalTactics,
            squad: updatedUserSquad,
            teamReadiness: decayedReadiness,
            boardConfidence: Math.min(100, Math.max(15, cl.boardConfidence + (won ? 4 : drawn ? 0 : -4))),
            fanLoyalty: Math.min(100, Math.max(20, cl.fanLoyalty + (won ? 3 : drawn ? 0 : -2))),
            played: cl.played + (delta?.p ?? 0),
            won: cl.won + (delta?.w ?? 0),
            drawn: cl.drawn + (delta?.d ?? 0),
            lost: cl.lost + (delta?.l ?? 0),
            goalsFor: cl.goalsFor + (delta?.gf ?? 0),
            goalsAgainst: cl.goalsAgainst + (delta?.ga ?? 0),
            points: cl.points + (delta?.pts ?? 0),
            recentForm: delta ? [...cl.recentForm, delta.form].slice(-6) : cl.recentForm,
          };
        }

        // Even progression for regular peer managers (strictly capped at +15 OVR above startingOvr)
        const rivalMaxOvr = getClubMaxAllowedOvr(cl);
        const rivalCurOvr = getClubAverageRating(cl);
        const shouldPeerGrow = cl.isHumanPeer && matchRound % 3 === 0 && rivalCurOvr < rivalMaxOvr;
        let peerGrewOne = false;

        const nextAiSquad = cl.squad.map((p) => {
          let rating = p.rating;
          if (shouldPeerGrow && !peerGrewOne && p.age <= 25 && p.rating < Math.min(p.potential, rivalMaxOvr + 2)) {
            rating = p.rating + 1;
            peerGrewOne = true;
          }
          const goalsAdded = aiGoals?.[p.id] ?? 0;
          return goalsAdded > 0 || rating !== p.rating
            ? { ...p, rating, goals: p.goals + goalsAdded }
            : p;
        });

        return {
          ...cl,
          squad: nextAiSquad,
          played: cl.played + (delta?.p ?? 0),
          won: cl.won + (delta?.w ?? 0),
          drawn: cl.drawn + (delta?.d ?? 0),
          lost: cl.lost + (delta?.l ?? 0),
          goalsFor: cl.goalsFor + (delta?.gf ?? 0),
          goalsAgainst: cl.goalsAgainst + (delta?.ga ?? 0),
          points: cl.points + (delta?.pts ?? 0),
          recentForm: delta ? [...cl.recentForm, delta.form].slice(-6) : cl.recentForm,
        };
      });

      // 4. Sync Youth Academy daily intake & 10-day / 8-day PRODIGY training state
      const academySync = syncYouthAcademyState(c, club, Date.now());
      const updatedAcademy = academySync.academy;

      // 5. Preserve live 4-minute user-only auction cycle (only seed if empty)
      const totalRounds = c.totalRounds ?? 18;
      const nextRound = Math.min(totalRounds, matchRound + 1);
      const nextTransferMarket =
        c.transferMarket.length > 0
          ? c.transferMarket
          : generateTransferMarket(
              getClubAverageRating(club),
              c.manager.specialty === 'negotiator',
              Date.now()
            );

      // 6. Build Match Report & occasional incoming transfer offer in Inbox
      const newInbox = [...c.inbox];
      if (leveledNames.length > 0) {
        newInbox.unshift({
          id: uid('msg'),
          dateLabel: `Season ${c.season} · Round ${matchRound}`,
          sender: 'Head of Performance',
          senderRole: 'Dynamic Growth Report',
          subject: `Player Breakthrough: ${leveledNames.join(', ')}`,
          body: `Strong matchday minutes and training momentum paid off! The following player(s) increased their overall rating: ${leveledNames.join(
            ', '
          )}. Their market valuation has increased accordingly.`,
          read: false,
          category: 'academy',
        });
      }

      if (matchRound % 3 === 0 && updatedUserSquad.length > 15) {
        const sellableSquad = updatedUserSquad.filter((p) => p.age <= MAX_SELLABLE_AGE);
        const targetPlayer =
          sellableSquad.find((p) => p.age <= 25 && p.rating >= 72) ?? sellableSquad[0];
        if (targetPlayer) {
        const bidder = updatedClubs.find((cl) => !cl.isUserClub) ?? updatedClubs[1];
        const bidAmount = Math.round((targetPlayer.value * 1.18) / 50_000) * 50_000;
        newInbox.unshift({
          id: uid('msg'),
          dateLabel: `Season ${c.season} · Round ${matchRound}`,
          sender: bidder.name,
          senderRole: 'Official Transfer Offer',
          subject: `Incoming Bid for ${targetPlayer.name} (${formatMoney(bidAmount)})`,
          body: `${bidder.name} have submitted a formal transfer bid of ${formatMoney(
            bidAmount
          )} for ${targetPlayer.name} (${targetPlayer.position}, OVR ${
            targetPlayer.rating
          }). Review and decide whether to cash in or reject the approach.`,
          read: false,
          category: 'transfer',
          action: {
            type: 'transfer_offer',
            playerId: targetPlayer.id,
            playerName: targetPlayer.name,
            fromClub: bidder.name,
            amount: bidAmount,
          },
        });
        }
      }

      // Check if 1-month league cycle just completed -> award Title (#1), Championships (#1-4), or Cup (#5-6)
      const allPlayed = updatedFixtures.every((f) => f.played);
      const leagueTitle = c.leagueName ?? 'Continental Premier Division';
      let nextTrophies = c.trophyCabinet;
      if (allPlayed) {
        const finalTable = sortLeagueTable(updatedClubs);
        const finalPos = finalTable.findIndex((cl) => cl.id === club.id) + 1;
        if (finalPos === 1) {
          nextTrophies = [
            ...nextTrophies,
            { season: c.season, competition: leagueTitle, clubName: club.name },
          ];
          newInbox.unshift({
            id: uid('msg'),
            dateLabel: `Season ${c.season} · Month Finale`,
            sender: 'Board of Directors',
            senderRole: 'Champions Celebration',
            subject: `Champions of the ${leagueTitle} & Qualified for Championships!`,
            body: `Unforgettable 1-month campaign, ${c.manager.name}! You lifted the ${leagueTitle} trophy with ${finalTable[0].points} points and qualified for the elite Championships. Divisions will re-seed by team strength next month.`,
            read: false,
            category: 'board',
          });
        } else if (finalPos <= 4) {
          newInbox.unshift({
            id: uid('msg'),
            dateLabel: `Season ${c.season} · Month Finale`,
            sender: 'Board of Directors',
            senderRole: 'Qualification Confirmed',
            subject: `Top 4 Secured (#${finalPos}): Qualified for Championships & Cup!`,
            body: `Finishing #${finalPos} secures ${club.name} a prestigious Top 4 Championships berth (plus Cup qualification). Next month's league will re-seed clubs by current strength for a fresh 22-round season.`,
            read: false,
            category: 'board',
          });
        } else if (finalPos <= 6) {
          newInbox.unshift({
            id: uid('msg'),
            dateLabel: `Season ${c.season} · Month Finale`,
            sender: 'Board of Directors',
            senderRole: 'Cup Qualification',
            subject: `Top 6 Secured (#${finalPos}): Qualified for the Cup!`,
            body: `Solid finish at #${finalPos}! ${club.name} have qualified for the Cup tournament. Ready to re-seed into next month's strength-balanced division.`,
            read: false,
            category: 'board',
          });
        }
        window.setTimeout(() => setSeasonReviewOpen(true), 250);
      }

      const nextFinancials = [
        ...(sponsorRoundPayout > 0 && club.activeSponsor
          ? [
              {
                id: uid('fin'),
                round: matchRound,
                label: `Sponsor Instalment (${club.activeSponsor.name})`,
                amount: sponsorRoundPayout,
                category: 'Sponsor' as const,
              },
            ]
          : []),
        {
          id: uid('fin'),
          round: matchRound,
          label: `Matchday ${matchRound} Gate & Bonus`,
          amount: ticketIncome + winBonus,
          category: 'Matchday' as const,
        },
        {
          id: uid('fin'),
          round: matchRound,
          label: `Squad Wages (Round ${matchRound})`,
          amount: -weeklyWages,
          category: 'Wages' as const,
        },
        ...c.financialHistory,
      ];

      showToast(
        `Full-Time: ${result.homeGoals} - ${result.awayGoals}`,
        leveledNames.length > 0
          ? `Rating Up: ${leveledNames.join(', ')}`
          : `${won ? '+1 Boost Shot · ' : ''}Net Cash: ${netCash >= 0 ? '+' : ''}${formatMoney(netCash)}`
      );

      return {
        ...c,
        currentRound: nextRound,
        scoutPassMatchesLeft: nextScoutMatchesLeft,
        scoutPassTier: nextScoutPassTier,
        boostShots: (c.boostShots ?? 7) + (won ? 1 : 0),
        clubs: updatedClubs,
        fixtures: updatedFixtures,
        inbox: newInbox,
        transferMarket: nextTransferMarket,
        academy: updatedAcademy,
        trainingDoneThisRound: false,
        scoutCooldown: false,
        financialHistory: nextFinancials,
        trophyCabinet: nextTrophies,
        manager: {
          ...c.manager,
          careerWins: c.manager.careerWins + (won ? 1 : 0),
          careerDraws: c.manager.careerDraws + (drawn ? 1 : 0),
          careerLosses: c.manager.careerLosses + (!won && !drawn ? 1 : 0),
          careerGoals: c.manager.careerGoals + userGoals,
          careerCleanSheets: c.manager.careerCleanSheets + (cleanSheet ? 1 : 0),
          fairPlayMatches: c.manager.fairPlayMatches + (fairPlay ? 1 : 0),
          playersLeveledUp: c.manager.playersLeveledUp + leveledUpCount,
          seasonWins: (c.manager.seasonWins ?? 0) + (won ? 1 : 0),
          seasonGoals: (c.manager.seasonGoals ?? 0) + userGoals,
          seasonCleanSheets: (c.manager.seasonCleanSheets ?? 0) + (cleanSheet ? 1 : 0),
          seasonLevelUps: (c.manager.seasonLevelUps ?? 0) + leveledUpCount,
        },
      };
    });

    // If this match was a live Online Division Head-to-Head challenge, publish the score to Firestore
    if (onlineChallengeTarget && firebaseUser && onlineDivisionMeta && career) {
      const currentClub = career.clubs.find((cl) => cl.id === career.userClubId);
      const targetEntry = onlineChallengeTarget.entry;
      if (currentClub) {
        void recordOnlineMatchResult({
          divisionId: onlineDivisionMeta.divisionId,
          recordedByUid: firebaseUser.uid,
          homeUid: firebaseUser.uid,
          homeClubName: currentClub.name,
          awayUid: targetEntry.uid,
          awayClubName: targetEntry.clubName,
          homeGoals: result.homeGoals,
          awayGoals: result.awayGoals,
          round: career.currentRound,
        })
          .then(() => {
            showToast(
              `Online H2H Published: ${result.homeGoals} - ${result.awayGoals}`,
              `Recorded live in ${onlineDivisionMeta.title}`
            );
          })
          .catch(() => {});
      }
      setOnlineChallengeTarget(null);
    }

    const wasGoatMatch = Boolean(result.goatOpponentId);
    const wasClMatch = activeMatchFixture?.competition === 'Champions';
    const wasCupMatch = activeMatchFixture?.competition === 'Cup';
    setGoatMatchTarget(null);
    setTournamentMatchTarget(null);
    setActiveMatchFixture(null);
    if (wasGoatMatch) {
      setCompetitionsSubTab('goat');
      setActiveTab('competitions');
    } else if (wasClMatch) {
      setCompetitionsSubTab('champions');
      setActiveTab('competitions');
    } else if (wasCupMatch) {
      setCompetitionsSubTab('cup');
      setActiveTab('competitions');
    } else {
      // Advance Cup & Champions League tables in lockstep with league matchdays
      updateCareer((c) => {
        if (!c.tournaments) return c;
        return {
          ...c,
          tournaments: advanceTournamentsWithSeasonDay({
            tournaments: c.tournaments,
            currentDayIndex: Math.max(0, c.currentRound - 1),
            userClubId: c.userClubId,
            leagueFixtures: c.fixtures,
            seasonStartDateKey: c.seasonStartDateKey ?? getLocalDateKey(),
          }),
        };
      });
      setActiveTab('overview');
    }
  };

  const handleStartNextSeason = () => {
    updateCareer((c) => {
      const nextSeason = c.season + 1;
      let seasonSponsorCash = 0;
      let sponsorLabel = '';

      const currentUserClub = c.clubs.find((cl) => cl.id === c.userClubId)!;
      const finalTable = sortLeagueTable(c.clubs);
      const prevPos = finalTable.findIndex((cl) => cl.id === c.userClubId) + 1;
      const qualPrize = prevPos <= 4 ? 3_200_000 : prevPos <= 6 ? 1_800_000 : 1_000_000;
      const qualLabel =
        prevPos <= 4
          ? 'Top 4 Championships Qualification Bonus'
          : prevPos <= 6
          ? 'Top 6 Cup Qualification Bonus'
          : 'Monthly Division Grant';

      let nextSponsor = currentUserClub.activeSponsor;
      if (nextSponsor) {
        const rem = nextSponsor.seasonsRemaining - 1;
        if (rem <= 0) {
          nextSponsor = undefined;
        } else {
          if (nextSponsor.payoutMode === 'per_season') {
            seasonSponsorCash = nextSponsor.instalmentAmount;
            sponsorLabel = `${nextSponsor.name} (Cycle ${nextSeason} Instalment)`;
          }
          nextSponsor = {
            ...nextSponsor,
            seasonsRemaining: rem,
            totalEarned: nextSponsor.totalEarned + seasonSponsorCash,
          };
        }
      }

      // Age players +1 and automatically retire any player reaching age 32
      const agedSquad: Player[] = currentUserClub.squad.map((p) => ({
        ...p,
        age: p.age + 1,
        stamina: 96,
        matchBoost: 0,
        goals: 0,
        assists: 0,
        appearances: 0,
        yellowCards: 0,
      }));
      const retiredPlayers = agedSquad.filter((p) => p.age >= RETIRE_AGE);
      const remainingSquad: Player[] = agedSquad.filter((p) => p.age < RETIRE_AGE);

      // Ensure club always has at least 16 players after age-32 retirements
      const baseOvr = getClubAverageRating(currentUserClub);
      const fillPositions: Position[] = ['GK', 'DEF', 'MID', 'FWD'];
      while (remainingSquad.length < 16) {
        const neededPos =
          remainingSquad.filter((p) => p.position === 'GK').length < 2
            ? 'GK'
            : fillPositions[remainingSquad.length % fillPositions.length];
        remainingSquad.push(
          generatePlayer(neededPos, Math.max(60, baseOvr - 2), { minAge: 18, maxAge: 21 })
        );
      }
      const nextLineup = autoPickLineup(remainingSquad, currentUserClub.tactics.formation);

      const resetUserClub: Club = {
        ...currentUserClub,
        activeSponsor: nextSponsor,
        budget: currentUserClub.budget + 3_500_000 + qualPrize + seasonSponsorCash,
        played: 0,
        won: 0,
        drawn: 0,
        lost: 0,
        goalsFor: 0,
        goalsAgainst: 0,
        points: 0,
        recentForm: [],
        squad: remainingSquad,
        startingIds: nextLineup.startingIds,
        benchIds: nextLineup.benchIds,
      };

      // Monthly strength-based division re-seeding (strict <= 10 OVR spread, 12 clubs = 22 rounds)
      const archivedFinishedSeason = buildSeasonArchiveRecord(c);
      const nextSeasonStartKey = getLocalDateKey();
      const reseeded = reseedMonthlyDivision(resetUserClub, c.countryId ?? 'estonia', nextSeason);
      const scheduledNextFixtures = applyOnlineScheduleToLeagueFixtures(
        reseeded.fixtures,
        nextSeason,
        nextSeasonStartKey
      );
      const nextTournaments = buildSeasonTournaments({
        season: nextSeason,
        clubs: reseeded.clubs,
        userClubId: c.userClubId,
        leagueFixtures: scheduledNextFixtures,
        seasonStartDateKey: nextSeasonStartKey,
        qualifiedForChampions: prevPos <= 4,
      });
      const nextMonthLabel = getMonthSeasonLabel(nextSeason);
      const newRivals = reseeded.clubs.filter((cl) => !cl.isUserClub);

      showToast(
        `${nextMonthLabel} Division Re-Seeded`,
        retiredPlayers.length > 0
          ? `${retiredPlayers.length} player(s) retired at age ${RETIRE_AGE} · Tier ${reseeded.divisionTier}`
          : `${formatMoney(3_500_000 + qualPrize + seasonSponsorCash)} credited · Tier ${reseeded.divisionTier}`
      );

      const retirementInbox =
        retiredPlayers.length > 0
          ? [
              {
                id: uid('msg'),
                dateLabel: `${nextMonthLabel} · Round 1`,
                sender: 'Sporting Director',
                senderRole: `Retirement Notice (Age ${RETIRE_AGE})`,
                subject: `Squad Retirements: ${retiredPlayers.map((p) => p.name).join(', ')}`,
                body: `The following player(s) reached retirement age (${RETIRE_AGE}) and hung up their boots at the end of last season: ${retiredPlayers
                  .map((p) => `${p.name} (${p.position}, OVR ${p.rating})`)
                  .join(', ')}. Youth reserves have filled any roster gaps.`,
                read: false,
                category: 'board' as const,
              },
            ]
          : [];

      const resetAchievementsForNewSeason = c.achievements.map((ach) =>
        ach.seasonal && ach.maxLevel && ach.maxLevel > 1
          ? { ...ach, progress: 0 }
          : ach
      );

      return {
        ...c,
        season: nextSeason,
        currentRound: 1,
        totalRounds: reseeded.totalRounds,
        monthLabel: nextMonthLabel,
        divisionTier: reseeded.divisionTier,
        joinedMidSeason: false,
        boostShots: (c.boostShots ?? 7) + 3,
        clubs: reseeded.clubs,
        fixtures: scheduledNextFixtures,
        seasonStartDateKey: nextSeasonStartKey,
        seasonHistory: [...(c.seasonHistory ?? []), archivedFinishedSeason],
        tournaments: nextTournaments,
        achievements: resetAchievementsForNewSeason,
        manager: {
          ...c.manager,
          seasonWins: 0,
          seasonGoals: 0,
          seasonCleanSheets: 0,
          seasonTransfers: 0,
          seasonLevelUps: 0,
          seasonEarlyRetirements: 0,
        },
        transferMarket: generateTransferMarket(
          getClubAverageRating(resetUserClub),
          c.manager.specialty === 'negotiator'
        ).map((t, idx) => {
          const seller = newRivals[idx % Math.max(1, newRivals.length)];
          return seller ? { ...t, sellingClub: seller.name, sellerClubId: seller.id } : t;
        }),
        trainingDoneThisRound: false,
        scoutCooldown: false,
        inbox: [
          ...retirementInbox,
          {
            id: uid('msg'),
            dateLabel: `${nextMonthLabel} · Round 1`,
            sender: 'League Competition Office',
            senderRole: 'Monthly Re-Seeding',
            subject: `New 1-Month Division Formed (Tier ${reseeded.divisionTier})`,
            body: `Clubs have been re-seeded by current strength into a balanced 12-team division for the new month. Finish Top 4 for Championships or Top 6 for the Cup!`,
            read: false,
            category: 'board',
          },
          ...c.inbox,
        ],
        financialHistory: [
          ...(seasonSponsorCash > 0
            ? [
                {
                  id: uid('fin'),
                  round: 1,
                  label: sponsorLabel,
                  amount: seasonSponsorCash,
                  category: 'Sponsor' as const,
                },
              ]
            : []),
          {
            id: uid('fin'),
            round: 1,
            label: `${qualLabel} (${nextMonthLabel})`,
            amount: 3_500_000 + qualPrize,
            category: 'Sponsor' as const,
          },
          ...c.financialHistory,
        ],
      };
    });
  };

  // Transfers Handlers (User-Only 4-Minute Live Auction · Real Auction Rules + 10s Soft-Close · 100% Seller Payout)
  const handlePlaceBid = (targetId: string, customAmount?: number) => {
    const nowBidMs = Date.now();
    const activeCareer = savedCareers.find((item) => item.id === activeCareerId);
    const activeUserClub = activeCareer?.clubs.find((cl) => cl.id === activeCareer.userClubId);
    const remoteMatch = sharedAuctions.find((d) => d.lotId === targetId);
    const localLot = activeCareer?.transferMarket.find((t) => t.id === targetId);
    const effectiveLot =
      localLot ??
      (remoteMatch
        ? sharedAuctionToTarget(remoteMatch, firebaseUser?.uid ?? null, nowBidMs)
        : undefined);

    if (!activeCareer || !activeUserClub || !effectiveLot) return;

    const currentUid = firebaseUser?.uid ?? null;
    const isMine =
      effectiveLot.isUserListing ||
      effectiveLot.sellerClubId === activeUserClub.id ||
      Boolean(currentUid && effectiveLot.sellerUid === currentUid);
    if (isMine) return;

    const hasBids =
      Boolean(effectiveLot.highestBidder) &&
      effectiveLot.highestBidder !== 'No Bids Yet' &&
      effectiveLot.highestBidder !== 'Open Lot';

    // Real Auction Rule: No outbidding yourself
    const alreadyLeading =
      hasBids &&
      (effectiveLot.highestBidder === activeUserClub.name ||
        Boolean(currentUid && effectiveLot.highestBidderUid === currentUid));
    if (alreadyLeading) {
      showToast('Already Leading', `You already hold the highest bid on ${effectiveLot.player.name}.`);
      return;
    }

    const cycle = getAuctionCycleInfo(nowBidMs);
    const currentEndsAtMs =
      effectiveLot.endsAtMs ??
      (effectiveLot.endsAtRoundTick > 0
        ? nowBidMs + effectiveLot.endsAtRoundTick * 1000
        : cycle.endsAtMs);

    // Real Auction Rule: Strict Closing Gavel + 10-Second Anti-Sniping Soft-Close Extension
    const bidOutcome = computeAuctionBidOutcome({
      currentEndsAtMs,
      currentBid: effectiveLot.currentBid,
      askingPrice: effectiveLot.askingPrice,
      minIncrement: effectiveLot.minIncrement,
      hasBids,
      extensionCount: effectiveLot.extensionCount ?? 0,
      requestedBid: customAmount,
      nowMs: nowBidMs,
    });

    if (!bidOutcome.allowed) {
      showToast('Auction Closed', `Bidding on ${effectiveLot.player.name} has already ended at 00:00.`);
      return;
    }

    // Real Auction Rule: Escrowed Bidding Power (funds committed to other active leading bids are reserved)
    const committedEscrow = activeCareer.transferMarket.reduce((sum, lot) => {
      if (lot.id === targetId) return sum;
      const lotIsMine =
        Boolean(lot.isUserListing) ||
        lot.sellerClubId === activeUserClub.id ||
        Boolean(currentUid && lot.sellerUid === currentUid);
      if (lotIsMine) return sum;
      const lotHasBids =
        Boolean(lot.highestBidder) &&
        lot.highestBidder !== 'No Bids Yet' &&
        lot.highestBidder !== 'Open Lot';
      const lotUserLeads =
        lotHasBids &&
        (lot.highestBidder === activeUserClub.name ||
          Boolean(currentUid && lot.highestBidderUid === currentUid));
      return lotUserLeads ? sum + lot.currentBid : sum;
    }, 0);

    const availableBudget = Math.max(0, activeUserClub.budget - committedEscrow);
    if (availableBudget < bidOutcome.finalBid) {
      showToast(
        'Insufficient Available Funds',
        `You need ${formatMoney(bidOutcome.finalBid)} available (${formatMoney(committedEscrow)} is escrowed in other active bids).`
      );
      return;
    }

    const nextBidCount = (effectiveLot.bidCount ?? (hasBids ? 1 : 0)) + 1;

    if (bidOutcome.extended) {
      soundEngine.playAchievement();
      showToast(
        `Bid Placed · +10s Soft-Close Extended!`,
        `You lead on ${effectiveLot.player.name} at ${formatMoney(bidOutcome.finalBid)} — countdown reset to 00:10 (OT ×${bidOutcome.nextExtensionCount}).`
      );
    } else {
      soundEngine.playTick();
      showToast(
        `Binding Bid Placed: ${effectiveLot.player.name}`,
        `You lead at ${formatMoney(bidOutcome.finalBid)} — funds escrowed until outbid or won.`
      );
    }

    const previousSnapshot = { ...effectiveLot };

    updateCareer((c) => {
      const existsInLocal = c.transferMarket.some((t) => t.id === targetId);
      const updatedLot = {
        ...effectiveLot,
        isAuction: true,
        currentBid: bidOutcome.finalBid,
        highestBidder: activeUserClub.name,
        highestBidderUid: currentUid ?? activeUserClub.id,
        endsAtMs: bidOutcome.nextEndsAtMs,
        endsAtRoundTick: Math.max(1, Math.ceil((bidOutcome.nextEndsAtMs - nowBidMs) / 1000)),
        bidCount: nextBidCount,
        extensionCount: bidOutcome.nextExtensionCount,
        lastBidAtMs: nowBidMs,
        userHasBid: true,
      };
      return {
        ...c,
        transferMarket: existsInLocal
          ? c.transferMarket.map((t) => (t.id === targetId ? updatedLot : t))
          : [updatedLot, ...c.transferMarket],
      };
    });

    if (firebaseUser) {
      void placeSharedAuctionBid({
        user: firebaseUser,
        club: activeUserClub,
        lot: effectiveLot,
        bidAmount: bidOutcome.finalBid,
      }).then((txRes) => {
        if (txRes.ok) {
          if (typeof txRes.endsAtMs === 'number') {
            updateCareer((c) => ({
              ...c,
              transferMarket: c.transferMarket.map((t) =>
                t.id === targetId
                  ? {
                      ...t,
                      currentBid: txRes.finalBid ?? t.currentBid,
                      endsAtMs: txRes.endsAtMs,
                      extensionCount: txRes.extensionCount ?? t.extensionCount,
                      bidCount: txRes.bidCount ?? t.bidCount,
                    }
                  : t
              ),
            }));
          }
          return;
        }
        // Reconcile atomic auction race rejections (e.g., rival bid beat us or lot closed simultaneously)
        if (txRes.reason === 'outbid' || txRes.reason === 'closed') {
          updateCareer((c) => ({
            ...c,
            transferMarket: c.transferMarket.map((t) =>
              t.id === targetId ? previousSnapshot : t
            ),
          }));
          showToast(
            txRes.reason === 'closed' ? 'Auction Just Closed' : 'Outbid Simultaneously',
            txRes.reason === 'closed'
              ? `${effectiveLot.player.name} closed right as your bid arrived.`
              : `A rival manager raised the bid first — minimum bid is now ${formatMoney(
                  txRes.finalBid ?? bidOutcome.finalBid + effectiveLot.minIncrement
                )}.`
          );
        }
      });
    }
  };

  const handleListPlayerForAuction = (playerId: string, askingPrice: number) => {
    const activeCareer = savedCareers.find((item) => item.id === activeCareerId);
    const activeUserClub = activeCareer?.clubs.find((cl) => cl.id === activeCareer.userClubId);
    const player = activeUserClub?.squad.find((p) => p.id === playerId);
    if (!activeCareer || !activeUserClub || !player || activeUserClub.squad.length <= 14) return;
    if (player.age > MAX_SELLABLE_AGE) {
      showToast(
        `Cannot Auction ${player.name} (Age ${player.age})`,
        `Players over ${MAX_SELLABLE_AGE} retire at season end and cannot be sold. Use "Retire Early" instead.`
      );
      return;
    }

    const listedNow = Date.now();
    const cycle = getAuctionCycleInfo(listedNow);
    const endsAtMs = listedNow + AUCTION_CYCLE_MS;
    const minIncrement = Math.max(50_000, Math.round((askingPrice * 0.05) / 25_000) * 25_000);
    const fallbackId = uid('uauc');

    soundEngine.playTick();
    showToast(
      `Listed on User Auction: ${player.name}`,
      `4-minute live auction started at ${formatMoney(askingPrice)} — 100% of final sale goes to your club!`
    );

    if (firebaseUser) {
      void publishUserAuctionListing({
        user: firebaseUser,
        club: activeUserClub,
        player,
        askingPrice,
        nowMs: listedNow,
      }).then((published) => {
        if (!published) return;
        updateCareer((c) => ({
          ...c,
          transferMarket: c.transferMarket.map((t) =>
            t.id === fallbackId
              ? { ...t, id: published.lotId, endsAtMs: published.endsAtMs, cycleId: published.cycleId }
              : t
          ),
        }));
      });
    }

    updateCareer((c) => {
      const club = c.clubs.find((cl) => cl.id === c.userClubId);
      const targetPlayer = club?.squad.find((p) => p.id === playerId);
      if (!club || !targetPlayer || club.squad.length <= 14) return c;

      const nextSquad = club.squad.filter((p) => p.id !== playerId);
      const lineup = autoPickLineup(nextSquad, club.tactics.formation);

      return {
        ...c,
        clubs: c.clubs.map((cl) =>
          cl.id === club.id
            ? {
                ...cl,
                squad: nextSquad,
                startingIds: lineup.startingIds,
                benchIds: lineup.benchIds,
              }
            : cl
        ),
        transferMarket: [
          {
            id: fallbackId,
            player: targetPlayer,
            sellingClub: club.name,
            sellerClubId: club.id,
            sellerUid: firebaseUser?.uid ?? club.id,
            isUserListing: true,
            source: 'user',
            estimatedValue: targetPlayer.value,
            askingPrice,
            isAuction: true,
            currentBid: askingPrice,
            highestBidder: 'No Bids Yet',
            highestBidderUid: '',
            cycleId: cycle.cycleId,
            endsAtMs,
            endsAtRoundTick: Math.ceil(AUCTION_CYCLE_MS / 1000),
            minIncrement,
            userHasBid: false,
          },
          ...c.transferMarket,
        ],
      };
    });
  };

  const handleRunScout = (position: Position) => {
    updateCareer((c) => {
      const club = c.clubs.find((cl) => cl.id === c.userClubId);
      if (!club || c.scoutCooldown || club.budget < 350_000) return c;

      const avg = getClubAverageRating(club);
      const discovered = generatePlayer(position, avg + 1, { isWonderkid: true });
      const discount = c.manager.specialty === 'negotiator' ? 0.88 : 1.0;
      const askingPrice = Math.max(500_000, Math.round((discovered.value * discount) / 50_000) * 50_000);
      const cycle = getAuctionCycleInfo(Date.now());
      const minIncrement = Math.max(50_000, Math.round((askingPrice * 0.05) / 25_000) * 25_000);

      showToast(
        `Scout Discovered: ${discovered.name}`,
        `${position} · Age ${discovered.age} · OVR ${discovered.rating} / POT ${discovered.potential} added to current 4m auction!`
      );
      return {
        ...c,
        scoutCooldown: true,
        clubs: c.clubs.map((cl) =>
          cl.id === club.id ? { ...cl, budget: cl.budget - 350_000 } : cl
        ),
        transferMarket: [
          {
            id: uid('scout_auc'),
            player: discovered,
            sellingClub: 'Scouted Talent Auction',
            source: 'generated',
            estimatedValue: discovered.value,
            askingPrice,
            isAuction: true,
            currentBid: askingPrice,
            highestBidder: 'No Bids Yet',
            highestBidderUid: '',
            cycleId: cycle.cycleId,
            endsAtMs: cycle.endsAtMs,
            endsAtRoundTick: cycle.secondsRemaining,
            minIncrement,
            userHasBid: false,
          },
          ...c.transferMarket,
        ],
        financialHistory: [
          {
            id: uid('fin'),
            round: c.currentRound,
            label: `Global Scouting Mission (${position})`,
            amount: -350_000,
            category: 'Transfers',
          },
          ...c.financialHistory,
        ],
      };
    });
  };

  // Training & Academy Handlers
  const handleRunTrainingSession = (
    selectedPlayerIds: string[],
    drillIds: string[],
    sessionName: string,
    useMatchdayCoach: boolean
  ) => {
    const validDrills = drillIds.map((id) => DRILL_MAP[id]).filter(Boolean);
    if (validDrills.length === 0 || selectedPlayerIds.length === 0) return;

    updateCareer((c) => {
      const club = c.clubs.find((cl) => cl.id === c.userClubId);
      if (!club) return c;

      const selectedSet = new Set(selectedPlayerIds);
      const selectedPlayers = club.squad.filter((p) => selectedSet.has(p.id));
      if (selectedPlayers.length === 0) return c;

      const coachApplied = useMatchdayCoach && !c.trainingDoneThisRound;
      const estimate = estimateSessionImpact(
        drillIds,
        selectedPlayers,
        club.facilities.trainingLevel,
        coachApplied
      );

      const facMult = 1 + club.facilities.trainingLevel * 0.1;
      const youthMult = c.manager.specialty === 'youth_guru' ? 1.25 : 1.0;
      const doubleXpMult = c.doubleTrainingXpActive ? 2.0 : 1.0;
      const hasPhysio = validDrills.some((d) => d.intensity === 'Recovery');

      let leveled = 0;
      const leveledNames: string[] = [];
      let totalXpApplied = 0;

      const clubMaxOvrCap = getClubMaxAllowedOvr(club);
      const currentClubOvr = getClubAverageRating(club);

      const updatedSquad = club.squad.map((p) => {
        if (!selectedSet.has(p.id)) return p;

        const rawXp = validDrills.reduce((sum, d) => {
          const posFit = d.targetPositions.includes(p.position) ? 1.15 : 0.7;
          return sum + d.baseXp * posFit;
        }, 0);

        const totalGain = Math.round(rawXp * facMult * doubleXpMult * (p.age <= 21 ? youthMult : 1));
        totalXpApplied += totalGain;

        let nextXp = p.xp + totalGain;
        let nextRating = p.rating;
        const playerGrowthCap = Math.min(p.potential, clubMaxOvrCap + 3);
        while (nextXp >= 100 && nextRating < playerGrowthCap && currentClubOvr < clubMaxOvrCap) {
          nextRating += 1;
          nextXp -= 100;
          leveled += 1;
          leveledNames.push(`${p.name} (${nextRating})`);
        }

        const nextStamina = Math.min(
          100,
          Math.max(20, Math.round(p.stamina + estimate.netStaminaDelta))
        );
        const nextSharpness = Number(
          Math.min(5, (p.sharpness ?? 2) + estimate.sharpnessGain).toFixed(1)
        );

        return {
          ...p,
          rating: nextRating,
          xp: nextRating >= p.potential ? 100 : Math.min(99, nextXp),
          stamina: nextStamina,
          sharpness: nextSharpness,
          morale: Math.min(100, p.morale + (hasPhysio ? 4 : 1)),
          value: calculatePlayerValue(nextRating, p.age, p.potential),
          wage: calculatePlayerWage(nextRating),
        };
      });

      const prevReadiness = getClubReadiness(club);
      const nextReadiness = Math.min(100, prevReadiness + estimate.readinessGain);
      const actualReadinessGain = nextReadiness - prevReadiness;
      const cohesionGain = Math.min(5, Math.max(1, Math.round(estimate.readinessGain * 0.25)));

      const summary: TrainingSessionSummary = {
        sessionName,
        playersTrained: selectedPlayers.length,
        drillsRun: validDrills.length,
        avgXpGain: Math.round(totalXpApplied / Math.max(1, selectedPlayers.length)),
        staminaDelta: estimate.netStaminaDelta,
        leveledUpPlayers: leveledNames,
        readinessGain: actualReadinessGain,
        sharpnessAvgGain: estimate.sharpnessGain,
        timestamp: new Date().toISOString(),
      };
      setLastSessionSummary(summary);

      soundEngine.playTick();
      showToast(
        `${sessionName} Complete`,
        leveledNames.length > 0
          ? `Rating Up: ${leveledNames.join(', ')}`
          : `Avg +${summary.avgXpGain} XP · Readiness +${actualReadinessGain}% · Sharpness +${estimate.sharpnessGain.toFixed(1)}`
      );

      return {
        ...c,
        trainingDoneThisRound: coachApplied ? true : c.trainingDoneThisRound,
        doubleTrainingXpActive: false,
        manager: {
          ...c.manager,
          playersLeveledUp: c.manager.playersLeveledUp + leveled,
          seasonLevelUps: (c.manager.seasonLevelUps ?? 0) + leveled,
        },
        clubs: c.clubs.map((cl) =>
          cl.id === club.id
            ? {
                ...cl,
                squad: updatedSquad,
                teamReadiness: nextReadiness,
                teamCohesion: Math.min(100, cl.teamCohesion + cohesionGain),
              }
            : cl
        ),
      };
    });
  };

  // Helper: Draw 1+ cards from the active Bi-Monthly Collection Pack
  const applyCollectionPackPulls = (
    c: CareerState,
    pullsCount: number,
    cashCost: number,
    sourceLabel: string
  ): CareerState => {
    const club = c.clubs.find((cl) => cl.id === c.userClubId);
    if (!club || club.budget < cashCost) return c;

    const { cycleKey, collection } = getActiveBiMonthlyCollection(Date.now());
    const owned = new Set(c.collectedPackCards?.[cycleKey] ?? []);
    let bonusCash = 0;
    let bonusBoosts = 0;
    let moraleBoost = 0;
    const pulledNames: string[] = [];

    for (let i = 0; i < pullsCount; i++) {
      const missing = collection.cards.filter((card) => !owned.has(card.id));
      const pool = missing.length > 0 && Math.random() < 0.85 ? missing : collection.cards;
      const drawn = pool[Math.floor(Math.random() * pool.length)];
      const isNew = !owned.has(drawn.id);
      owned.add(drawn.id);
      pulledNames.push(`${drawn.name}${isNew ? ' (NEW)' : ' (Dup +€350K)'}`);

      if (!isNew) {
        bonusCash += 350_000;
      } else if (drawn.rarity === 'Legendary') {
        bonusCash += 1_200_000;
      } else if (drawn.rarity === 'Epic') {
        bonusBoosts += 2;
      } else if (drawn.rarity === 'Rare') {
        if (drawn.perkText.includes('Boost')) bonusBoosts += 1;
        else bonusCash += 450_000;
      } else {
        if (drawn.perkText.includes('Morale')) moraleBoost += 2;
        else bonusCash += 200_000;
      }
    }

    soundEngine.playAchievement();
    showToast(
      `${collection.title}: Pulled ${pullsCount} Card${pullsCount > 1 ? 's' : ''}!`,
      pulledNames.join(' · ')
    );

    const netCashDelta = bonusCash - cashCost;
    return {
      ...c,
      boostShots: (c.boostShots ?? 7) + bonusBoosts,
      collectedPackCards: {
        ...(c.collectedPackCards ?? {}),
        [cycleKey]: Array.from(owned),
      },
      clubs: c.clubs.map((cl) =>
        cl.id === club.id
          ? {
              ...cl,
              budget: cl.budget + netCashDelta,
              squad:
                moraleBoost > 0
                  ? cl.squad.map((p) => ({ ...p, morale: Math.min(100, p.morale + moraleBoost) }))
                  : cl.squad,
            }
          : cl
      ),
      financialHistory:
        netCashDelta !== 0
          ? [
              {
                id: uid('fin'),
                round: c.currentRound,
                label: `${sourceLabel} (${collection.title})`,
                amount: netCashDelta,
                category: 'Sponsor',
              },
              ...c.financialHistory,
            ]
          : c.financialHistory,
    };
  };

  const handleChangeRegion = (regionId: RegionalZoneId) => {
    const zone = getRegionalZone(regionId);
    const nextSched = getFixtureRegionalSchedule(career?.currentRound ?? 1, regionId);
    updateCareer((c) => ({ ...c, regionId }));
    soundEngine.playTick();
    showToast(
      `Timezone Updated: ${zone.serverCode}`,
      `Next match kicks off on Day ${nextSched.dayIndex} at ${nextSched.kickoffLocal} local time.`
    );
  };

  const handleClaimEventMilestone = (
    cycleKey: string,
    milestoneId: string,
    rewardCash: number,
    rewardBoosts: number,
    label: string
  ) => {
    updateCareer((c) => {
      const existingForCycle = c.claimedEventMilestones?.[cycleKey] ?? [];
      if (existingForCycle.includes(milestoneId)) return c;
      soundEngine.playAchievement();
      showToast('Event Milestone Claimed!', `+${formatMoney(rewardCash)} · +${rewardBoosts} Boost Shots`);
      return {
        ...c,
        boostShots: (c.boostShots ?? 7) + rewardBoosts,
        claimedEventMilestones: {
          ...(c.claimedEventMilestones ?? {}),
          [cycleKey]: [...existingForCycle, milestoneId],
        },
        clubs: c.clubs.map((cl) =>
          cl.id === c.userClubId ? { ...cl, budget: cl.budget + rewardCash } : cl
        ),
        financialHistory: [
          {
            id: uid('fin'),
            round: c.currentRound,
            label: `14-Day Event Reward: ${label}`,
            amount: rewardCash,
            category: 'Sponsor',
          },
          ...c.financialHistory,
        ],
      };
    });
  };

  const handleOpenCollectionPackCash = () => {
    const { collection } = getActiveBiMonthlyCollection(Date.now());
    updateCareer((c) =>
      applyCollectionPackPulls(c, 1, collection.packCostCash, 'Bi-Monthly Collection Pack')
    );
  };

  const handleClaimCollectionGrandReward = () => {
    const { cycleKey, collection } = getActiveBiMonthlyCollection(Date.now());
    updateCareer((c) => {
      const owned = c.collectedPackCards?.[cycleKey] ?? [];
      if (owned.length < collection.cards.length || c.collectionGrandClaimed?.[cycleKey]) return c;
      soundEngine.playAchievement();
      showToast(
        `${collection.title} Completed!`,
        `+${formatMoney(collection.grandRewardCash)} & +${collection.grandRewardBoosts} Boost Shots credited!`
      );
      return {
        ...c,
        boostShots: (c.boostShots ?? 7) + collection.grandRewardBoosts,
        collectionGrandClaimed: {
          ...(c.collectionGrandClaimed ?? {}),
          [cycleKey]: true,
        },
        clubs: c.clubs.map((cl) =>
          cl.id === c.userClubId ? { ...cl, budget: cl.budget + collection.grandRewardCash } : cl
        ),
        financialHistory: [
          {
            id: uid('fin'),
            round: c.currentRound,
            label: `Grand Collection Reward (${collection.title})`,
            amount: collection.grandRewardCash,
            category: 'Sponsor',
          },
          ...c.financialHistory,
        ],
      };
    });
  };

  const applyVerifiedStorePurchase = (packId: PlayProductSku, checkout: BillingCheckoutResult) => {
    const pack = ALL_STORE_PACKS.find((p) => p.id === packId);
    if (!pack || !checkout.ok) return;

    const grantedCash = checkout.cashGranted || pack.cashAmount;
    const grantedBoosts = checkout.boostShotsGranted || pack.boostShots;

    updateCareer((c) => {
      const isScoutPack = pack.category === 'scout' && Boolean(pack.scoutTierGranted);
      const isKitAddon = pack.category === 'kit' && Boolean(pack.kitAddonId);
      const isAcademyPack = pack.category === 'academy';
      const nextKitAddons =
        isKitAddon && pack.kitAddonId
          ? Array.from(new Set([...(c.unlockedKitAddons ?? []), pack.kitAddonId]))
          : c.unlockedKitAddons;

      const providerLabel =
        checkout.provider === 'paypal'
          ? 'PayPal'
          : checkout.provider === 'google_play_twa'
          ? 'Google Play'
          : 'Sandbox';

      if (isAcademyPack) {
        const club = c.clubs.find((cl) => cl.id === c.userClubId);
        if (!club) return c;
        const sync = syncYouthAcademyState(c, club, Date.now());
        const targetCandidate =
          sync.dailyYouthIntake.candidates.find(
            (cand) => cand.id === pendingAcademyCandidateId && !cand.signed
          ) ?? sync.dailyYouthIntake.candidates.find((cand) => !cand.signed);

        setPendingAcademyCandidateId(null);

        if (!targetCandidate) {
          showToast('Youth Academy Signing Confirmed', 'All 3 daily prospects are already signed.');
          return {
            ...c,
            dailyYouthIntake: sync.dailyYouthIntake,
            academy: sync.academy,
          };
        }

        const { trainee, immediateProdigy } = enrollYouthCandidate(
          targetCandidate,
          club.facilities.academyLevel,
          Date.now()
        );

        const nextIntake = {
          ...sync.dailyYouthIntake,
          signedCount: Math.min(3, sync.dailyYouthIntake.signedCount + 1),
          candidates: sync.dailyYouthIntake.candidates.map((cand) =>
            cand.id === targetCandidate.id ? { ...cand, signed: true } : cand
          ),
        };

        const nextInbox = immediateProdigy
          ? [
              {
                id: uid('msg'),
                dateLabel: `Season ${c.season} · Round ${c.currentRound}`,
                sender: 'Head of Youth Development',
                senderRole: 'Youth Academy',
                subject: `PRODIGY Breakthrough: ${trainee.name} (${trainee.position})`,
                body: `${trainee.name} (Age ${trainee.age}, ${trainee.position}) stood out immediately as a red PRODIGY! Their potential jumped to ${trainee.potential} and you can hire or sell them early on Day 8.`,
                read: false,
                category: 'academy' as const,
              },
              ...c.inbox,
            ]
          : c.inbox;

        soundEngine.playAchievement();
        showToast(
          immediateProdigy
            ? `PRODIGY Signed (${providerLabel}): ${trainee.name}`
            : `Youth Signed (${providerLabel}): ${trainee.name}`,
          immediateProdigy
            ? `Age ${trainee.age} ${trainee.position} broke through as a PRODIGY — Hire or Sell on Day 8!`
            : `Age ${trainee.age} ${trainee.position} joined Academy training (10 days).`
        );

        return {
          ...c,
          purchasedStoreCount: (c.purchasedStoreCount ?? 0) + 1,
          dailyYouthIntake: nextIntake,
          academy: [trainee, ...sync.academy],
          inbox: nextInbox,
        };
      }

      const withCash: CareerState = {
        ...c,
        boostShots: (c.boostShots ?? 7) + grantedBoosts,
        // Purely cosmetic €2.00 kit add-ons do NOT affect gameplay or matchmaking pools
        purchasedStoreCount: isKitAddon
          ? c.purchasedStoreCount ?? 0
          : (c.purchasedStoreCount ?? 0) + 1,
        ...(nextKitAddons ? { unlockedKitAddons: nextKitAddons } : {}),
        ...(isScoutPack
          ? (() => {
              const tierRank: Record<string, number> = {
                none: 0,
                pack_499: 1,
                pack_999: 2,
                pack_1499: 3,
              };
              const sameSeasonActive =
                (!c.scoutPassSeason || c.scoutPassSeason === c.season) &&
                (c.scoutPassMatchesLeft ?? 0) > 0;
              const currentTier = sameSeasonActive ? c.scoutPassTier ?? 'none' : 'none';
              const newTier = pack.scoutTierGranted ?? 'pack_499';
              const bestTier =
                (tierRank[newTier] ?? 0) >= (tierRank[currentTier] ?? 0)
                  ? newTier
                  : currentTier;
              return {
                scoutPassTier: bestTier as 'pack_499' | 'pack_999' | 'pack_1499',
                scoutPassMatchesLeft:
                  (sameSeasonActive ? c.scoutPassMatchesLeft ?? 0 : 0) +
                  (pack.scoutMatchesGranted ?? 5),
                scoutPassSeason: c.season,
              };
            })()
          : {}),
        clubs: c.clubs.map((cl) =>
          cl.id === c.userClubId
            ? {
                ...cl,
                budget: cl.budget + grantedCash,
                facilityCondition: pack.fullMaintenancePass
                  ? createInitialFacilityCondition(100)
                  : cl.facilityCondition,
              }
            : cl
        ),
        financialHistory:
          grantedCash > 0
            ? [
                {
                  id: uid('fin'),
                  round: c.currentRound,
                  label: `Shop Pack (${providerLabel}): ${pack.title} (${checkout.priceEur})`,
                  amount: grantedCash,
                  category: 'Sponsor',
                },
                ...c.financialHistory,
              ]
            : c.financialHistory,
      };

      const afterPulls =
        pack.bonusPackOpens > 0
          ? applyCollectionPackPulls(
              withCash,
              pack.bonusPackOpens,
              0,
              `Store Bonus (${checkout.priceEur})`
            )
          : withCash;

      const parts: string[] = [];
      if (isKitAddon) {
        parts.push('Permanent Kit Studio cosmetic unlock across Home, Away & 3rd Kits');
      }
      if (isScoutPack && pack.scoutEdgePct) {
        parts.push(
          `+${pack.scoutEdgePct.toFixed(1)}% Scout Edge (${pack.scoutMatchesGranted ?? 5} matches)`
        );
      }
      if (grantedCash > 0) parts.push(`+${formatMoney(grantedCash)}`);
      if (grantedBoosts > 0) parts.push(`+${grantedBoosts} Boosts`);
      if (pack.bonusPackOpens > 0) parts.push(`${pack.bonusPackOpens}x Pack Pull`);
      if (pack.fullMaintenancePass) parts.push('All 8 Buildings 100%');

      soundEngine.playAchievement();
      showToast(
        `${pack.title} ${checkout.verified ? `Verified (${providerLabel})` : 'Unlocked'}!`,
        parts.join(' · ')
      );
      return afterPulls;
    });
  };

  const handleBuyStorePack = (packId: PlayProductSku) => {
    const pack = ALL_STORE_PACKS.find((p) => p.id === packId);
    if (!pack) return;
    if (
      pack.category === 'kit' &&
      pack.kitAddonId &&
      career?.unlockedKitAddons?.includes(pack.kitAddonId)
    ) {
      showToast('Already Unlocked', `${pack.title} is already permanently unlocked in Kit Studio.`);
      return;
    }
    setCheckoutPackId(packId);
  };

  const handleSignWeeklyRecommendation = (recId: string) => {
    updateCareer((c) => {
      const club = c.clubs.find((cl) => cl.id === c.userClubId);
      const rec = (c.weeklyShortlist ?? []).find((r) => r.id === recId);
      if (!club || !rec || club.budget < rec.askingPrice) return c;

      const sellerPayout = Math.round(rec.askingPrice * TRANSFER_SELLER_SHARE);
      soundEngine.playAchievement();
      showToast(
        `Signed Weekly Pick: ${rec.player.name}`,
        `OVR ${rec.player.rating} (${rec.player.position}) · ${formatMoney(rec.askingPrice)}`
      );

      return {
        ...c,
        manager: { ...c.manager, playersTraded: c.manager.playersTraded + 1 },
        weeklyShortlist: (c.weeklyShortlist ?? []).filter((r) => r.id !== recId),
        clubs: c.clubs.map((cl) => {
          if (cl.id === club.id) {
            return {
              ...cl,
              budget: cl.budget - rec.askingPrice,
              squad: [...cl.squad, rec.player],
              benchIds: cl.benchIds.length < 7 ? [...cl.benchIds, rec.player.id] : cl.benchIds,
            };
          }
          if (cl.name === rec.sellingClub) {
            return { ...cl, budget: cl.budget + sellerPayout };
          }
          return cl;
        }),
        financialHistory: [
          {
            id: uid('fin'),
            round: c.currentRound,
            label: `Weekly Shortlist Signing: ${rec.player.name} (${rec.sellingClub})`,
            amount: -rec.askingPrice,
            category: 'Transfers',
          },
          ...c.financialHistory,
        ],
      };
    });
  };

  const handleClaimVideoReward = (provider: RewardedAdProvider = 'sponsor_preview') => {
    if (!videoModalState) return;
    const modalSnapshot = videoModalState;
    const localDayKey = getLocalDateKey();

    void verifyAndLogAdReward(modalSnapshot.mode, provider);

    updateCareer((c) => {
      const globalUsed = getDailyVideosUsed(c);
      if (globalUsed >= MAX_VIDEOS_PER_DAY) {
        showToast(
          `Daily Video Limit Reached (${MAX_VIDEOS_PER_DAY}/${MAX_VIDEOS_PER_DAY})`,
          `Resets at midnight (00:00) · in ${formatMidnightResetCountdown()}`
        );
        return c;
      }

      const stampVideo = (next: CareerState): CareerState => ({
        ...next,
        dailyVideosDate: localDayKey,
        dailyVideosWatched: globalUsed + 1,
      });

      if (modalSnapshot.mode === 'unlock_logo_font') {
        const existing = c.unlockedLogoFonts ?? [];
        const nextUnlocked = existing.includes(modalSnapshot.fontId)
          ? existing
          : [...existing, modalSnapshot.fontId];
        soundEngine.playAchievement();
        showToast(
          `Logo Font Unlocked: ${modalSnapshot.fontLabel}`,
          'Now permanently available in your Club Logo Maker Kit!'
        );
        return stampVideo({
          ...c,
          unlockedLogoFonts: nextUnlocked,
        });
      }

      if (modalSnapshot.mode === 'collection_pack') {
        return stampVideo(
          applyCollectionPackPulls(c, 1, 0, 'Free Sponsor Video Pack')
        );
      }

      if (modalSnapshot.mode === 'facility_upgrade') {
        const { facilityKey, facilityName } = modalSnapshot;
        const club = c.clubs.find((cl) => cl.id === c.userClubId);
        if (!club) return c;
        const curLvl = getFacilityLevel(club, facilityKey);
        if (curLvl >= MAX_FACILITY_LEVEL || club.facilityUpgrades?.[facilityKey]) return c;

        const needed = getVideosNeededForUpgrade(curLvl);
        const currentCredits = (club.facilityVideoCredits?.[facilityKey] ?? 0) + 1;

        if (currentCredits >= needed) {
          const durationHours = getUpgradeDurationHours(curLvl);
          const startMs = Date.now();
          const completesAt = new Date(startMs + durationHours * 3600_000).toISOString();
          soundEngine.playAchievement();
          showToast(
            `${facilityName} Upgrade Started!`,
            `Funded via video · Level ${curLvl + 1} completes in ${formatDurationHours(durationHours)}.`
          );
          return stampVideo({
            ...c,
            clubs: c.clubs.map((cl) =>
              cl.id === club.id
                ? {
                    ...cl,
                    facilityVideoCredits: { ...(cl.facilityVideoCredits ?? {}), [facilityKey]: 0 },
                    facilityUpgrades: {
                      ...(cl.facilityUpgrades ?? {}),
                      [facilityKey]: {
                        key: facilityKey,
                        targetLevel: curLvl + 1,
                        startedAt: new Date(startMs).toISOString(),
                        completesAt,
                        durationHours,
                        fundedBy: 'video',
                      },
                    },
                  }
                : cl
            ),
          });
        }

        soundEngine.playTick();
        showToast(
          `${facilityName} Video Credit (${currentCredits}/${needed})`,
          `Watch ${needed - currentCredits} more sponsor video(s) to start free Lv.${curLvl + 1} build.`
        );
        return stampVideo({
          ...c,
          clubs: c.clubs.map((cl) =>
            cl.id === club.id
              ? {
                  ...cl,
                  facilityVideoCredits: {
                    ...(cl.facilityVideoCredits ?? {}),
                    [facilityKey]: currentCredits,
                  },
                }
              : cl
          ),
        });
      }

      if (modalSnapshot.mode === 'facility_speedup') {
        const { facilityKey, facilityName } = modalSnapshot;
        const club = c.clubs.find((cl) => cl.id === c.userClubId);
        const job = club?.facilityUpgrades?.[facilityKey];
        if (!club || !job) return c;

        const newEndMs = Date.parse(job.completesAt) - 6 * 3600_000;
        if (newEndMs <= Date.now()) {
          const nextJobs = { ...(club.facilityUpgrades ?? {}) };
          delete nextJobs[facilityKey];
          soundEngine.playAchievement();
          showToast(`${facilityName} Completed!`, `Upgraded to Level ${job.targetLevel} at 100% condition.`);
          return stampVideo({
            ...c,
            clubs: c.clubs.map((cl) =>
              cl.id === club.id
                ? {
                    ...cl,
                    facilities: {
                      ...cl.facilities,
                      [facilityKey]: Math.min(MAX_FACILITY_LEVEL, job.targetLevel),
                    },
                    facilityCondition: {
                      ...createInitialFacilityCondition(92),
                      ...(cl.facilityCondition ?? {}),
                      [facilityKey]: 100,
                    },
                    facilityUpgrades: nextJobs,
                  }
                : cl
            ),
          });
        }

        soundEngine.playTick();
        showToast(`${facilityName} Accelerated (-6h)`, 'Construction timer reduced by 6 hours.');
        return stampVideo({
          ...c,
          clubs: c.clubs.map((cl) =>
            cl.id === club.id
              ? {
                  ...cl,
                  facilityUpgrades: {
                    ...(cl.facilityUpgrades ?? {}),
                    [facilityKey]: { ...job, completesAt: new Date(newEndMs).toISOString() },
                  },
                }
              : cl
          ),
        });
      }

      if (modalSnapshot.mode === 'facility_maintain') {
        const { facilityKey, facilityName } = modalSnapshot;
        const club = c.clubs.find((cl) => cl.id === c.userClubId);
        if (!club) return c;
        soundEngine.playAchievement();
        showToast(`${facilityName} Restored to 100%`, 'Individual building maintenance completed via sponsor video.');
        return stampVideo({
          ...c,
          clubs: c.clubs.map((cl) =>
            cl.id === club.id
              ? {
                  ...cl,
                  facilityCondition: {
                    ...createInitialFacilityCondition(92),
                    ...(cl.facilityCondition ?? {}),
                    [facilityKey]: 100,
                  },
                }
              : cl
          ),
        });
      }

      if (modalSnapshot.mode === 'cash') {
        const usedToday = c.videoCashDate === localDayKey ? c.videoCashToday ?? 0 : 0;
        if (usedToday >= MAX_VIDEO_CASH_PER_DAY) return c;
        soundEngine.playAchievement();
        showToast(
          `Sponsor Cash Credited (+${formatMoney(VIDEO_CASH_GRANT)})`,
          'Added directly to your club treasury.'
        );
        return stampVideo({
          ...c,
          videoCashDate: localDayKey,
          videoCashToday: usedToday + 1,
          clubs: c.clubs.map((cl) =>
            cl.id === c.userClubId ? { ...cl, budget: cl.budget + VIDEO_CASH_GRANT } : cl
          ),
          financialHistory: [
            {
              id: uid('fin'),
              round: c.currentRound,
              label: 'Sponsor Broadcast Video Cash Grant',
              amount: VIDEO_CASH_GRANT,
              category: 'Sponsor',
            },
            ...c.financialHistory,
          ],
        });
      }

      if (modalSnapshot.mode === 'boost') {
        const usedToday = c.videoBoostDate === localDayKey ? c.videoBoostsToday ?? 0 : 0;
        if (usedToday >= MAX_VIDEO_BOOSTS_PER_DAY) return c;
        soundEngine.playAchievement();
        showToast('Boost Shot Pack Claimed (+3 Shots)', 'Ready to use in your Boost Shots Station.');
        return stampVideo({
          ...c,
          boostShots: (c.boostShots ?? 7) + 3,
          videoBoostDate: localDayKey,
          videoBoostsToday: usedToday + 1,
        });
      }

      if (modalSnapshot.mode === 'physio') {
        const usedToday = c.videoPhysioDate === localDayKey ? c.videoPhysioToday ?? 0 : 0;
        if (usedToday >= MAX_VIDEO_PHYSIO_PER_DAY) return c;
        const club = c.clubs.find((cl) => cl.id === c.userClubId);
        if (!club) return c;
        const tiredIds = new Set(
          [...club.squad]
            .sort((a, b) => a.stamina - b.stamina)
            .slice(0, 3)
            .map((p) => p.id)
        );
        soundEngine.playAchievement();
        showToast('Instant Physio Clinic Complete', 'Injuries cleared & top 3 fatigued players +18% STA.');
        return stampVideo({
          ...c,
          videoPhysioDate: localDayKey,
          videoPhysioToday: usedToday + 1,
          clubs: c.clubs.map((cl) =>
            cl.id === club.id
              ? {
                  ...cl,
                  squad: cl.squad.map((p) => ({
                    ...p,
                    injuredMatches: 0,
                    stamina: tiredIds.has(p.id) ? Math.min(100, p.stamina + 18) : p.stamina,
                  })),
                }
              : cl
          ),
        });
      }

      if (modalSnapshot.mode === 'double_xp') {
        soundEngine.playAchievement();
        showToast('2x Training XP Activated', 'Your next training session will award double player XP!');
        return stampVideo({
          ...c,
          doubleTrainingXpActive: true,
        });
      }

      if (modalSnapshot.mode === 'academy') {
        const usedToday = c.videoAcademyDate === localDayKey ? c.videoAcademyToday ?? 0 : 0;
        if (usedToday >= MAX_VIDEO_ACADEMY_PER_DAY) return c;
        const club = c.clubs.find((cl) => cl.id === c.userClubId);
        const fastTracked = c.academy.map((raw) => {
          const norm = normalizeAcademyProspect(raw);
          return {
            ...norm,
            bonusTrainingDays: (norm.bonusTrainingDays ?? 0) + 2,
          };
        });
        const synced = club
          ? syncYouthAcademyState({ ...c, academy: fastTracked }, club, Date.now())
          : null;
        soundEngine.playAchievement();
        if (synced && synced.newProdigies.length > 0) {
          showToast(
            `PRODIGY Breakthrough: ${synced.newProdigies.map((p) => p.name).join(', ')}`,
            'Fast-tracked +2 training days & unlocked Day 8 PRODIGY graduation!'
          );
        } else {
          showToast('Youth Academy Fast-Tracked (+2 Days)', 'All academy trainees advanced +2 training days!');
        }
        return stampVideo({
          ...c,
          videoAcademyDate: localDayKey,
          videoAcademyToday: usedToday + 1,
          academy: synced ? synced.academy : fastTracked,
        });
      }

      if (modalSnapshot.mode === 'morale') {
        const usedToday = c.videoMoraleDate === localDayKey ? c.videoMoraleToday ?? 0 : 0;
        if (usedToday >= MAX_VIDEO_MORALE_PER_DAY) return c;
        soundEngine.playAchievement();
        showToast('Dressing Room Fired Up!', '+15% Morale & +1.0 Match Sharpness across the squad.');
        return stampVideo({
          ...c,
          videoMoraleDate: localDayKey,
          videoMoraleToday: usedToday + 1,
          clubs: c.clubs.map((cl) =>
            cl.id === c.userClubId
              ? {
                  ...cl,
                  squad: cl.squad.map((p) => ({
                    ...p,
                    morale: Math.min(100, p.morale + 15),
                    sharpness: Number(Math.min(5, (p.sharpness ?? 2.5) + 1).toFixed(1)),
                  })),
                }
              : cl
          ),
        });
      }

      if (modalSnapshot.mode === 'free_scout') {
        const usedToday = c.videoFreeScoutDate === localDayKey ? c.videoFreeScoutToday ?? 0 : 0;
        if (usedToday >= MAX_VIDEO_SCOUT_PER_DAY) return c;
        const club = c.clubs.find((cl) => cl.id === c.userClubId);
        if (!club) return c;
        const positions: Position[] = ['FWD', 'MID', 'DEF', 'GK'];
        const pos = positions[Math.floor(Math.random() * positions.length)];
        const discovered = generatePlayer(pos, getClubAverageRating(club) + 2, { isWonderkid: true });
        const askingPrice = Math.max(450_000, Math.round((discovered.value * 0.9) / 50_000) * 50_000);
        soundEngine.playAchievement();
        showToast(
          `Free Prodigy Scouted: ${discovered.name}`,
          `${pos} · Age ${discovered.age} · OVR ${discovered.rating} / POT ${discovered.potential} added to Transfers!`
        );
        const cycle = getAuctionCycleInfo(Date.now());
        const minInc = Math.max(50_000, Math.round((askingPrice * 0.05) / 25_000) * 25_000);
        return stampVideo({
          ...c,
          scoutCooldown: false,
          videoFreeScoutDate: localDayKey,
          videoFreeScoutToday: usedToday + 1,
          transferMarket: [
            {
              id: uid('scout_vid'),
              player: discovered,
              sellingClub: 'Sponsor Global Scout Auction',
              source: 'generated',
              estimatedValue: discovered.value,
              askingPrice,
              isAuction: true,
              currentBid: askingPrice,
              highestBidder: 'No Bids Yet',
              highestBidderUid: '',
              cycleId: cycle.cycleId,
              endsAtMs: cycle.endsAtMs,
              endsAtRoundTick: cycle.secondsRemaining,
              minIncrement: minInc,
              userHasBid: false,
            },
            ...c.transferMarket,
          ],
        });
      }

      if (modalSnapshot.mode === 'scout') {
        const { clubId, clubName } = modalSnapshot;
        const key = `s${c.season}_r${c.currentRound}_${clubId}`;
        const existing = c.unlockedScoutReports ?? [];
        if (existing.includes(key)) return c;
        soundEngine.playAchievement();
        showToast(
          `Deep Analysis Unlocked: ${clubName}`,
          'Weaknesses, scoring zones, and counter-tactics are now visible.'
        );
        return stampVideo({
          ...c,
          unlockedScoutReports: [...existing, key],
        });
      }

      const usedToday = c.videoRecoveryDate === localDayKey ? c.videoRecoveriesToday ?? 0 : 0;
      if (usedToday >= MAX_VIDEO_RECOVERIES_PER_DAY) return c;

      soundEngine.playAchievement();
      showToast('Squad Refreshed (+5% Stamina)', 'Sponsor recovery applied to all players.');
      return stampVideo({
        ...c,
        videoRecoveryDate: localDayKey,
        videoRecoveriesToday: usedToday + 1,
        clubs: c.clubs.map((cl) =>
          cl.id === c.userClubId
            ? {
                ...cl,
                squad: cl.squad.map((p) => ({
                  ...p,
                  stamina: Math.min(100, p.stamina + 5),
                })),
              }
            : cl
        ),
      });
    });

    setVideoModalState(null);
  };

  const handleSignDailyYouthCandidate = (candidateId: string) => {
    if (!career || !userClub) return;
    const sync = syncYouthAcademyState(career, userClub, Date.now());
    const candidate = sync.dailyYouthIntake.candidates.find((c) => c.id === candidateId);
    if (!candidate) return;
    if (candidate.signed) {
      showToast('Already Signed', `${candidate.name} is already training in your Youth Academy.`);
      return;
    }

    const nextSlot = getNextDailyIntakeSlot(sync.dailyYouthIntake.signedCount);
    if (nextSlot.isMaxed) {
      showToast('Daily Limit Reached', 'You have already signed all 3 Youth Academy options today.');
      return;
    }

    if (!nextSlot.isFree && nextSlot.sku) {
      setPendingAcademyCandidateId(candidate.id);
      setCheckoutPackId(nextSlot.sku);
      return;
    }

    // 1st daily signing is FREE!
    updateCareer((c) => {
      const club = c.clubs.find((cl) => cl.id === c.userClubId);
      if (!club) return c;
      const latest = syncYouthAcademyState(c, club, Date.now());
      const target = latest.dailyYouthIntake.candidates.find((cand) => cand.id === candidateId);
      if (!target || target.signed || latest.dailyYouthIntake.signedCount >= 1) return c;

      const { trainee, immediateProdigy } = enrollYouthCandidate(
        target,
        club.facilities.academyLevel,
        Date.now()
      );

      const nextIntake = {
        ...latest.dailyYouthIntake,
        signedCount: latest.dailyYouthIntake.signedCount + 1,
        candidates: latest.dailyYouthIntake.candidates.map((cand) =>
          cand.id === target.id ? { ...cand, signed: true } : cand
        ),
      };

      const nextInbox = immediateProdigy
        ? [
            {
              id: uid('msg'),
              dateLabel: `Season ${c.season} · Round ${c.currentRound}`,
              sender: 'Head of Youth Development',
              senderRole: 'Youth Academy',
              subject: `PRODIGY Breakthrough: ${trainee.name} (${trainee.position})`,
              body: `${trainee.name} (Age ${trainee.age}, ${trainee.position}) broke through as a red PRODIGY upon joining! Their potential jumped to ${trainee.potential} and you can hire or sell them early on Day 8.`,
              read: false,
              category: 'academy' as const,
            },
            ...c.inbox,
          ]
        : c.inbox;

      soundEngine.playAchievement();
      showToast(
        immediateProdigy ? `PRODIGY Signed Free: ${trainee.name}` : `Youth Signed Free: ${trainee.name}`,
        immediateProdigy
          ? `Age ${trainee.age} ${trainee.position} turned PRODIGY — ready to Hire or Sell on Day 8!`
          : `Age ${trainee.age} ${trainee.position} started 10-day Youth Academy training.`
      );

      return {
        ...c,
        dailyYouthIntake: nextIntake,
        academy: [trainee, ...latest.academy],
        inbox: nextInbox,
      };
    });
  };

  const handlePromoteProspect = (prospectId: string) => {
    updateCareer((c) => {
      const club = c.clubs.find((cl) => cl.id === c.userClubId);
      const prospect = c.academy.find((a) => a.id === prospectId);
      if (!club || !prospect) return c;
      const progress = getTraineeProgress(prospect, Date.now());
      if (!progress.isReady) return c;

      const promoted = buildGraduatedSeniorPlayer(prospect, Date.now());
      soundEngine.playAchievement();
      showToast(
        `Hired to First Team: ${promoted.name}`,
        `${promoted.position} · Age ${promoted.age} · OVR ${promoted.rating} / POT ${promoted.potential}`
      );

      return {
        ...c,
        manager: { ...c.manager, youthPromoted: c.manager.youthPromoted + 1 },
        clubs: c.clubs.map((cl) =>
          cl.id === club.id
            ? {
                ...cl,
                squad: [...cl.squad, promoted],
                benchIds: cl.benchIds.length < 7 ? [...cl.benchIds, promoted.id] : cl.benchIds,
              }
            : cl
        ),
        academy: c.academy.filter((a) => a.id !== prospectId),
      };
    });
  };

  const handleSellAcademyProspect = (prospectId: string) => {
    updateCareer((c) => {
      const club = c.clubs.find((cl) => cl.id === c.userClubId);
      const prospect = c.academy.find((a) => a.id === prospectId);
      if (!club || !prospect) return c;
      const progress = getTraineeProgress(prospect, Date.now());
      if (!progress.isReady) return c;

      const saleFee = progress.sellValue;
      soundEngine.playAchievement();
      showToast(
        `Academy Graduate Sold: ${prospect.name}`,
        `+${formatMoney(saleFee)} added to club treasury${progress.isProdigy ? ' (PRODIGY bonus)' : ''}.`
      );

      return {
        ...c,
        manager: {
          ...c.manager,
          playersTraded: c.manager.playersTraded + 1,
          seasonTransfers: (c.manager.seasonTransfers ?? 0) + 1,
        },
        clubs: c.clubs.map((cl) =>
          cl.id === club.id ? { ...cl, budget: cl.budget + saleFee } : cl
        ),
        financialHistory: [
          {
            id: uid('fin'),
            round: c.currentRound,
            label: `Youth Academy Sale: ${prospect.name} (${prospect.position}, Age ${prospect.age})`,
            amount: saleFee,
            category: 'Transfers',
          },
          ...c.financialHistory,
        ],
        academy: c.academy.filter((a) => a.id !== prospectId),
      };
    });
  };

  // Campus Timed Upgrade & Individual Building Maintenance Handlers
  const handleStartFacilityUpgradeCash = (key: FacilityKey) => {
    updateCareer((c) => {
      const club = c.clubs.find((cl) => cl.id === c.userClubId);
      if (!club) return c;
      const currentLvl = getFacilityLevel(club, key);
      if (currentLvl >= MAX_FACILITY_LEVEL || club.facilityUpgrades?.[key]) return c;

      const discountPct = Math.min(50, Math.max(0, c.campusUpgradeDiscountPct ?? 0));
      const cost = Math.round(getFacilityUpgradeCost(key, currentLvl) * (1 - discountPct / 100));
      if (club.budget < cost) return c;

      const durationHours = getUpgradeDurationHours(currentLvl);
      const startMs = Date.now();
      const completesAt = new Date(startMs + durationHours * 3600_000).toISOString();
      const bp = getFacilityBlueprint(key);

      soundEngine.playAchievement();
      showToast(
        `Construction Started: ${bp.title}`,
        `Upgrading to Lv.${currentLvl + 1} · Completes in ${formatDurationHours(durationHours)}.`
      );

      return {
        ...c,
        clubs: c.clubs.map((cl) =>
          cl.id === club.id
            ? {
                ...cl,
                budget: cl.budget - cost,
                facilityVideoCredits: { ...(cl.facilityVideoCredits ?? {}), [key]: 0 },
                facilityUpgrades: {
                  ...(cl.facilityUpgrades ?? {}),
                  [key]: {
                    key,
                    targetLevel: currentLvl + 1,
                    startedAt: new Date(startMs).toISOString(),
                    completesAt,
                    durationHours,
                    fundedBy: 'cash',
                  },
                },
              }
            : cl
        ),
        financialHistory: [
          {
            id: uid('fin'),
            round: c.currentRound,
            label: `Campus Upgrade (${bp.title} → Lv.${currentLvl + 1})`,
            amount: -cost,
            category: 'Campus',
          },
          ...c.financialHistory,
        ],
      };
    });
  };

  const handleStartFacilityUpgradeVideo = (key: FacilityKey) => {
    const bp = getFacilityBlueprint(key);
    openSponsorVideo({
      mode: 'facility_upgrade',
      facilityKey: key,
      facilityName: bp.title,
    });
  };

  const handleSpeedUpFacilityVideo = (key: FacilityKey) => {
    const bp = getFacilityBlueprint(key);
    openSponsorVideo({
      mode: 'facility_speedup',
      facilityKey: key,
      facilityName: bp.title,
    });
  };

  const handleMaintainFacilityCash = (key: FacilityKey) => {
    updateCareer((c) => {
      const club = c.clubs.find((cl) => cl.id === c.userClubId);
      if (!club) return c;
      const cond = getFacilityCondition(club, key);
      if (cond >= 100) return c;
      const lvl = getFacilityLevel(club, key);
      const cost = getFacilityMaintenanceCost(key, lvl, cond);
      if (club.budget < cost) return c;

      const bp = getFacilityBlueprint(key);
      soundEngine.playTick();
      showToast(`${bp.title} Restored to 100%`, `Maintenance fee ${formatMoney(cost)} paid.`);

      return {
        ...c,
        clubs: c.clubs.map((cl) =>
          cl.id === club.id
            ? {
                ...cl,
                budget: cl.budget - cost,
                facilityCondition: {
                  ...createInitialFacilityCondition(92),
                  ...(cl.facilityCondition ?? {}),
                  [key]: 100,
                },
              }
            : cl
        ),
        financialHistory: [
          {
            id: uid('fin'),
            round: c.currentRound,
            label: `Building Maintenance (${bp.title} → 100%)`,
            amount: -cost,
            category: 'Campus',
          },
          ...c.financialHistory,
        ],
      };
    });
  };

  const handleMaintainFacilityVideo = (key: FacilityKey) => {
    const bp = getFacilityBlueprint(key);
    openSponsorVideo({
      mode: 'facility_maintain',
      facilityKey: key,
      facilityName: bp.title,
    });
  };

  // Ticket Price Update Handler (supports up to €105 when Top-10 GOAT Stadium Sponsor is active)
  const handleUpdateTicketPrice = (price: number) => {
    updateCareer((c) => {
      const club = c.clubs.find((cl) => cl.id === c.userClubId);
      const maxCap = club?.activeStadiumSponsor?.maxTicketPriceCap ?? 75;
      const clamped = Math.max(15, Math.min(maxCap, Math.round(price)));
      return {
        ...c,
        clubs: c.clubs.map((cl) =>
          cl.id === c.userClubId ? { ...cl, ticketPrice: clamped } : cl
        ),
      };
    });
  };

  // Club Identity (Stadium & Fanbase Name)
  const handleUpdateClubIdentity = (stadiumName: string, fanbaseName: string) => {
    updateCareer((c) => ({
      ...c,
      clubs: c.clubs.map((cl) =>
        cl.id === c.userClubId ? { ...cl, stadiumName, fanbaseName } : cl
      ),
    }));
    soundEngine.playTick();
    showToast('Club Identity Updated', `${stadiumName} · ${fanbaseName}`);
  };

  // Shirt & Kit Sleeve Sponsor Signing (uses team-scaled payout!)
  const handleSelectSponsor = (offer: EvaluatedSponsorOffer) => {
    updateCareer((c) => {
      const club = c.clubs.find((cl) => cl.id === c.userClubId);
      if (!club || club.activeSponsor || !offer.unlocked) return c;

      const upfrontCash = offer.payoutMode === 'per_season' ? offer.scaledInstalment : 0;
      soundEngine.playAchievement();
      showToast(
        `Sleeve Sponsor Signed: ${offer.name}`,
        `${
          upfrontCash > 0
            ? `+${formatMoney(upfrontCash)} credited now`
            : `${formatMoney(offer.scaledInstalment)}/round active`
        } · Logo added to your kit sleeve!`
      );

      return {
        ...c,
        boostShots: (c.boostShots ?? 7) + offer.bonusBoostShots,
        clubs: c.clubs.map((cl) =>
          cl.id === club.id
            ? {
                ...cl,
                budget: cl.budget + upfrontCash,
                activeSponsor: {
                  sponsorId: offer.id,
                  name: offer.name,
                  sector: offer.sector,
                  tierLabel: offer.tierLabel,
                  durationSeasons: offer.durationSeasons,
                  seasonsRemaining: offer.durationSeasons,
                  payoutMode: offer.payoutMode,
                  instalmentAmount: offer.scaledInstalment,
                  totalValue: offer.scaledTotalValue,
                  totalEarned: upfrontCash,
                  signedSeason: c.season,
                  accentColor: offer.accentColor,
                },
              }
            : cl
        ),
        financialHistory:
          upfrontCash > 0
            ? [
                {
                  id: uid('fin'),
                  round: c.currentRound,
                  label: `Shirt & Sleeve Sponsor Signed (${offer.name})`,
                  amount: upfrontCash,
                  category: 'Sponsor',
                },
                ...c.financialHistory,
              ]
            : c.financialHistory,
      };
    });
  };

  // Top-10 GOAT League Exclusive Stadium Sponsor Signing
  const handleSelectStadiumSponsor = (offer: GoatStadiumSponsorOffer) => {
    updateCareer((c) => {
      const club = c.clubs.find((cl) => cl.id === c.userClubId);
      if (!club || club.activeStadiumSponsor) return c;

      const goatRankInfo = getUserGoatRank({
        career: c,
        userClub: club,
        realOnlineEntries: onlineEntries,
        currentUserUid: firebaseUser?.uid ?? null,
        nowMs: Date.now(),
      });
      const upfrontRightsFee = offer.perHomeMatchBonus * 2;

      soundEngine.playAchievement();
      showToast(
        `GOAT Stadium Sponsor Signed: ${offer.name}`,
        `+${formatMoney(upfrontRightsFee)} naming rights bonus · Ticket ceiling raised to €${offer.maxTicketPriceCap}!`
      );

      return {
        ...c,
        clubs: c.clubs.map((cl) =>
          cl.id === club.id
            ? {
                ...cl,
                budget: cl.budget + upfrontRightsFee,
                activeStadiumSponsor: {
                  sponsorId: offer.id,
                  name: offer.name,
                  stadiumTitle: offer.stadiumTitle,
                  accentColor: offer.accentColor,
                  perHomeMatchBonus: offer.perHomeMatchBonus,
                  ticketPriceBonusEur: offer.ticketPriceBonusEur,
                  maxTicketPriceCap: offer.maxTicketPriceCap,
                  signedSeason: c.season,
                  goatRankAtSigning: goatRankInfo.rank,
                },
              }
            : cl
        ),
        financialHistory: [
          {
            id: uid('fin'),
            round: c.currentRound,
            label: `GOAT Top-10 Stadium Naming Rights (${offer.name})`,
            amount: upfrontRightsFee,
            category: 'Sponsor',
          },
          ...c.financialHistory,
        ],
      };
    });
  };

  // Club Ambitions
  const handleSelectAmbition = (ambitionId: ClubAmbitionId) => {
    updateCareer((c) => {
      const club = c.clubs.find((cl) => cl.id === c.userClubId);
      if (!club || club.ambitionClaimedSeason === c.season) return c;
      const amb = getAmbitionById(ambitionId);
      soundEngine.playTick();
      showToast(`Club Ambition Updated: ${amb.title}`, 'Track all 3 milestones in Campus & Finance.');
      return {
        ...c,
        clubs: c.clubs.map((cl) =>
          cl.id === club.id ? { ...cl, ambitionId } : cl
        ),
      };
    });
  };

  const handleClaimAmbitionReward = () => {
    updateCareer((c) => {
      const club = c.clubs.find((cl) => cl.id === c.userClubId);
      if (!club || club.ambitionClaimedSeason === c.season) return c;
      const table = sortLeagueTable(c.clubs);
      const pos = table.findIndex((cl) => cl.id === club.id) + 1;
      const amb = getAmbitionById(club.ambitionId);
      const tasks = amb.evaluate(c, club, pos);
      if (!tasks.every((t) => t.done)) return c;

      soundEngine.playAchievement();
      showToast(
        `Ambition Complete: ${amb.title}`,
        `+${formatMoney(amb.rewardCash)} · +${amb.rewardBoostShots} Boost Shots · +${amb.rewardLoyalty}% Loyalty`
      );
      return {
        ...c,
        boostShots: (c.boostShots ?? 7) + amb.rewardBoostShots,
        clubs: c.clubs.map((cl) =>
          cl.id === club.id
            ? {
                ...cl,
                budget: cl.budget + amb.rewardCash,
                fanLoyalty: Math.min(100, cl.fanLoyalty + amb.rewardLoyalty),
                ambitionClaimedSeason: c.season,
              }
            : cl
        ),
        financialHistory: [
          {
            id: uid('fin'),
            round: c.currentRound,
            label: `Club Ambition Bonus (${amb.title})`,
            amount: amb.rewardCash,
            category: 'Sponsor',
          },
          ...c.financialHistory,
        ],
      };
    });
  };

  // Boost Shots Handlers
  const handleApplyBoostShot = (playerId: string, type: BoostShotType) => {
    const cost = type === 'overdrive' ? 2 : 1;
    updateCareer((c) => {
      const currentShots = c.boostShots ?? 7;
      const club = c.clubs.find((cl) => cl.id === c.userClubId);
      const target = club?.squad.find((p) => p.id === playerId);
      if (!club || !target || currentShots < cost) return c;

      soundEngine.playTick();
      const label =
        type === 'recovery'
          ? `${target.name} +20% Stamina`
          : type === 'sharpness'
          ? `${target.name} +12% Morale & +1.0 Sharpness`
          : `${target.name} +4 OVR for Next Match`;
      showToast('Boost Shot Applied', label);

      return {
        ...c,
        boostShots: currentShots - cost,
        clubs: c.clubs.map((cl) =>
          cl.id === club.id
            ? {
                ...cl,
                squad: cl.squad.map((p) => {
                  if (p.id !== playerId) return p;
                  if (type === 'recovery') {
                    return { ...p, stamina: Math.min(100, p.stamina + 20) };
                  }
                  if (type === 'sharpness') {
                    return {
                      ...p,
                      morale: Math.min(100, p.morale + 12),
                      sharpness: Number(Math.min(5, (p.sharpness ?? 2) + 1).toFixed(1)),
                    };
                  }
                  return { ...p, matchBoost: 4 };
                }),
              }
            : cl
        ),
      };
    });
  };

  const handleBuyBoostPack = (packId: string) => {
    const pack = BOOST_SHOT_PACKS.find((p) => p.id === packId);
    if (!pack) return;
    updateCareer((c) => {
      const club = c.clubs.find((cl) => cl.id === c.userClubId);
      if (!club || club.budget < pack.costCash) return c;
      soundEngine.playAchievement();
      showToast(`Ordered ${pack.name}`, `+${pack.shots} Boost Shots added to dugout kit.`);
      return {
        ...c,
        boostShots: (c.boostShots ?? 7) + pack.shots,
        clubs: c.clubs.map((cl) =>
          cl.id === club.id ? { ...cl, budget: cl.budget - pack.costCash } : cl
        ),
        financialHistory: [
          {
            id: uid('fin'),
            round: c.currentRound,
            label: `Sports Science Supply (${pack.name})`,
            amount: -pack.costCash,
            category: 'Campus',
          },
          ...c.financialHistory,
        ],
      };
    });
  };

  // Inbox Handlers
  const handleMarkMessageRead = (msgId: string) => {
    updateCareer((c) => ({
      ...c,
      inbox: c.inbox.map((m) => (m.id === msgId ? { ...m, read: true } : m)),
    }));
  };

  const handleResolveOffer = (msgId: string, accept: boolean) => {
    updateCareer((c) => {
      const msg = c.inbox.find((m) => m.id === msgId);
      const club = c.clubs.find((cl) => cl.id === c.userClubId);
      if (!msg?.action || msg.action.resolved || !club) return c;

      const { playerId, amount, playerName, fromClub } = msg.action;
      if (!accept) {
        showToast('Transfer Bid Rejected', `${playerName} remains at ${club.name}.`);
        return {
          ...c,
          inbox: c.inbox.map((m) =>
            m.id === msgId && m.action ? { ...m, action: { ...m.action, resolved: 'rejected' } } : m
          ),
        };
      }

      if (club.squad.length <= 14) {
        showToast('Cannot Accept Sale', 'Squad size cannot drop below 14 players.');
        return c;
      }

      const sellerPayout = Math.round(amount * TRANSFER_SELLER_SHARE);
      const nextSquad = club.squad.filter((p) => p.id !== playerId);
      const lineup = autoPickLineup(nextSquad, club.tactics.formation);
      showToast(
        `Sold ${playerName} to ${fromClub}`,
        `+${formatMoney(sellerPayout)} (50% seller share) credited.`
      );

      return {
        ...c,
        manager: { ...c.manager, playersTraded: c.manager.playersTraded + 1 },
        clubs: c.clubs.map((cl) =>
          cl.id === club.id
            ? {
                ...cl,
                budget: cl.budget + sellerPayout,
                squad: nextSquad,
                startingIds: lineup.startingIds,
                benchIds: lineup.benchIds,
              }
            : cl
        ),
        inbox: c.inbox.map((m) =>
          m.id === msgId && m.action ? { ...m, action: { ...m.action, resolved: 'accepted' } } : m
        ),
        financialHistory: [
          {
            id: uid('fin'),
            round: c.currentRound,
            label: `Sold ${playerName} to ${fromClub} (50% share)`,
            amount: sellerPayout,
            category: 'Transfers',
          },
          ...c.financialHistory,
        ],
      };
    });
  };

  // Memoized expensive selectors (placed strictly above early returns)
  const auctionExpiryBucket = Math.floor(nowMs / 5000);
  const mergedTransferCareer = useMemo(() => {
    if (!career) return null;
    const currentUid = firebaseUser?.uid ?? null;
    const checkNow = auctionExpiryBucket * 5000;
    const mergedMap = new Map(career.transferMarket.map((t) => [t.id, t]));
    for (const docItem of sharedAuctions) {
      if (docItem.endsAtMs <= checkNow) continue;
      const existing = mergedMap.get(docItem.lotId);
      if (existing) {
        mergedMap.set(docItem.lotId, {
          ...existing,
          currentBid: Math.max(existing.currentBid, docItem.currentBid),
          highestBidder: docItem.highestBidder || existing.highestBidder,
          highestBidderUid: docItem.highestBidderUid || existing.highestBidderUid,
          endsAtMs: docItem.endsAtMs,
          userHasBid:
            existing.userHasBid ||
            Boolean(currentUid && docItem.highestBidderUid === currentUid),
        });
      } else if (docItem.source === 'user') {
        mergedMap.set(docItem.lotId, sharedAuctionToTarget(docItem, currentUid, checkNow));
      }
    }
    return {
      ...career,
      transferMarket: Array.from(mergedMap.values()),
    };
  }, [career, sharedAuctions, firebaseUser?.uid, auctionExpiryBucket]);

  const userGoatRank = useMemo(() => {
    if (!career || !userClub) return undefined;
    return getUserGoatRank({
      career,
      userClub,
      realOnlineEntries: onlineEntries,
      currentUserUid: firebaseUser?.uid ?? null,
      nowMs: auctionExpiryBucket * 5000,
    });
  }, [career, userClub, onlineEntries, firebaseUser?.uid, auctionExpiryBucket]);

  const sortedLeagueClubs = useMemo(
    () => (career ? sortLeagueTable(career.clubs) : []),
    [career]
  );

  // Render Login Gate until Firebase Auth is resolved and signed in
  if (!authReady) {
    return (
      <div className={`landscape-stage ${forceLandscape ? 'force-landscape' : ''} items-center justify-center`}>
        <div className="text-xs font-mono text-emerald-400 animate-pulse">Loading Club Legacy...</div>
      </div>
    );
  }

  if (!firebaseUser && !guestMode) {
    return (
      <div className={`landscape-stage ${forceLandscape ? 'force-landscape' : ''}`}>
        <div className="landscape-scroll-area flex-1 min-h-0 overflow-y-auto overflow-x-hidden">
          <AuthScreen
            onProviderSelected={setLoginProviderTag}
            onGuestMode={() => setGuestMode(true)}
            pendingReferralCode={pendingRefCode}
            isFullscreen={isBrowserFullscreen}
            onToggleFullscreen={() => void handleRequestLandscapeFullscreen()}
          />
        </div>
      </div>
    );
  }

  // Only render Club Creation / Switcher when user explicitly chooses "New Club" from inside the Hub
  if (!career || !userClub) {
    if (!showCreateClubScreen) {
      return (
        <div className={`landscape-stage ${forceLandscape ? 'force-landscape' : ''} items-center justify-center bg-[#060B16]`}>
          <div className="text-xs font-mono text-[#38BDF8] animate-pulse">Entering Club Legacy Hub...</div>
        </div>
      );
    }
    const handleExitClubStudio = () => {
      if (savedCareers.length > 0) {
        setShowCreateClubScreen(false);
        setActiveCareerId(savedCareers[0].id);
      } else {
        void handleSignOut();
      }
    };
    return (
      <div className={`landscape-stage ${forceLandscape ? 'force-landscape' : ''}`}>
        <div className="min-h-11 py-1.5 px-3 sm:px-4 border-b border-slate-800/80 bg-[#0E151D] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="text-xs font-mono text-slate-300 truncate min-w-0">
            {syncedAccount?.displayName ?? firebaseUser?.displayName ?? firebaseUser?.email ?? 'Guest Manager'}
            {syncedAccount?.friendCode ? (
              <span className="text-emerald-400 ml-2">#{syncedAccount.friendCode}</span>
            ) : guestMode ? (
              <span className="text-amber-400 ml-2">GUEST MODE · NO CHAT</span>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2">
            <MusicControlWidget compact />
            {syncedAccount?.isAdmin && (
              <button
                type="button"
                onClick={() => setAdminModalOpen(true)}
                className="px-2.5 py-1 rounded-md border border-amber-500/40 bg-amber-500/15 text-xs font-semibold text-amber-300 hover:bg-amber-500/25 flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <Shield className="w-3.5 h-3.5" />
                <span>Admin</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setFriendsInitialTab('friends');
                setFriendsOpen(true);
              }}
              className="px-2.5 py-1 rounded-md border border-slate-700 text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <MessageSquare className="w-3.5 h-3.5 text-emerald-400" />
              <span>{t.friendsBtn}</span>
            </button>
            {effectiveSupportAccount && (
              <button
                type="button"
                onClick={() => setSupportOpen(true)}
                className="px-2.5 py-1 rounded-md border border-slate-700 text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <Bot className="w-3.5 h-3.5 text-sky-400" />
                <span>{t.supportBtn}</span>
              </button>
            )}
            <select
              aria-label="Language"
              value={langCode}
              onChange={(e) => setLanguage(e.target.value)}
              className="bg-[#131B24] border border-slate-700 rounded-md px-2 py-1 text-xs text-slate-200 max-w-[140px] shrink-0"
            >
              {allLanguages.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.flag} {l.nativeName}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setPrivacyModalOpen(true)}
              className="px-2.5 py-1 rounded-md border border-slate-700 text-xs text-emerald-300 hover:bg-emerald-500/15 flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Privacy &amp; Data</span>
            </button>
            <button
              type="button"
              onClick={handleExitClubStudio}
              className="px-2.5 py-1 rounded-md border border-[#FF2800]/55 bg-[#FF2800]/15 text-xs font-bold text-[#FF7A63] hover:bg-[#FF2800]/25 flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Exit</span>
            </button>
          </div>
        </div>
        <div className="landscape-scroll-area flex-1 min-h-0 overflow-y-auto overflow-x-hidden">
          <Suspense
            fallback={
              <div className="h-full flex items-center justify-center text-xs font-mono text-[#38BDF8] animate-pulse">
                Loading Club Studio...
              </div>
            }
          >
            <OnboardingFlow
              savedCareers={savedCareers}
              onStartCareer={handleCreateCareer}
              onResumeCareer={handleResumeCareer}
              onDeleteCareer={handleDeleteCareer}
              onExit={handleExitClubStudio}
            />
          </Suspense>
        </div>
        <Suspense fallback={null}>
          {syncedAccount?.isAdmin && adminModalOpen && (
            <AdminTestModal
              open
              hasActiveCareer={false}
              onClose={() => setAdminModalOpen(false)}
              onRunAction={handleRunAdminAction}
            />
          )}
          {friendsOpen && (
            <FriendsChatDrawer
              open
              initialTab={friendsInitialTab}
              account={guestMode ? null : syncedAccount}
              isGuestMode={guestMode}
              currentClubName="Free Agent"
              referrals={referrals}
              claimedReferralBonusIds={[]}
              hasRedeemedReferral={false}
              onClose={() => setFriendsOpen(false)}
              onPromptSignIn={handlePromptSignInFromGuest}
              onUnreadCountChange={setPendingFriendCount}
              onBlockedUidsChange={setBlockedUids}
              onPolicyChanged={(policy: FriendRequestPolicy) =>
                setSyncedAccount((prev) => (prev ? { ...prev, friendRequestPolicy: policy } : prev))
              }
              onAccountTerminated={handleAccountDeleted}
            />
          )}
          {effectiveSupportAccount && supportOpen && (
            <SupportDeskModal
              open
              account={effectiveSupportAccount}
              clubName="Free Agent"
              onClose={() => setSupportOpen(false)}
            />
          )}
          {privacyModalOpen && (
            <PrivacyAccountModal
              open
              account={guestMode ? null : syncedAccount}
              isGuestMode={guestMode}
              onClose={() => setPrivacyModalOpen(false)}
              onAccountDeleted={handleAccountDeleted}
              onDataDeleted={handleDataDeleted}
            />
          )}
        </Suspense>
      </div>
    );
  }

  const navItems: {
    id: ActiveTab;
    label: string;
    shortLabel: string;
    icon: React.FC<{ className?: string }>;
  }[] = [
    { id: 'overview', label: t.navHub, shortLabel: 'Hub', icon: LayoutDashboard },
    { id: 'squad', label: t.navSquad, shortLabel: 'Squad', icon: Users },
    { id: 'scouting', label: t.navScout, shortLabel: 'Scout', icon: Eye },
    { id: 'transfers', label: t.navMarket, shortLabel: 'Market', icon: ArrowLeftRight },
    { id: 'training', label: t.navTrain, shortLabel: 'Train', icon: Dumbbell },
    { id: 'academy', label: 'Youth Academy', shortLabel: 'Academy', icon: GraduationCap },
    { id: 'campus', label: t.navClub, shortLabel: 'Club', icon: Building2 },
    { id: 'competitions', label: t.navLeague, shortLabel: 'League', icon: Trophy },
  ];

  const homeClubForMatch = activeMatchFixture
    ? tournamentMatchTarget && activeMatchFixture.homeClubId === tournamentMatchTarget.playableOpponent.id
      ? tournamentMatchTarget.playableOpponent
      : career.clubs.find((c) => c.id === activeMatchFixture.homeClubId) ?? userClub
    : null;
  const awayClubForMatch = activeMatchFixture
    ? goatMatchTarget && activeMatchFixture.awayClubId === goatMatchTarget.playableClub.id
      ? goatMatchTarget.playableClub
      : onlineChallengeTarget && activeMatchFixture.awayClubId === onlineChallengeTarget.playableClub.id
      ? onlineChallengeTarget.playableClub
      : tournamentMatchTarget && activeMatchFixture.awayClubId === tournamentMatchTarget.playableOpponent.id
      ? tournamentMatchTarget.playableOpponent
      : career.clubs.find((c) => c.id === activeMatchFixture.awayClubId) ?? career.clubs[1]
    : null;
  const activeMatchScoutEdge =
    activeMatchFixture && homeClubForMatch && awayClubForMatch
      ? getScoutAdvantageForMatch(
          career,
          homeClubForMatch.id === career.userClubId ? awayClubForMatch.id : homeClubForMatch.id
        )
      : null;

  const avgSquadStamina = Math.round(
    userClub.squad.reduce((sum, p) => sum + p.stamina, 0) / Math.max(1, userClub.squad.length)
  );
  const staminaDot = getStaminaDotColor(avgSquadStamina);

  return (
    <div className={`landscape-stage ${forceLandscape ? 'force-landscape' : ''}`}>
      <div className="landscape-shell flex-1 min-h-0 flex items-stretch overflow-hidden">
        {/* Always-Visible Landscape Navigation Rail (Electric Blue & Ferrari Red Theme) */}
        <aside className="landscape-aside w-[68px] sm:w-[76px] xl:w-[208px] border-r border-[#1B2D52] bg-[#081020] flex flex-col justify-between shrink-0 h-full overflow-y-auto">
          <div>
            {/* Club Legacy Game Logo (Top-Left Brand Corner) */}
            <button
              type="button"
              disabled={Boolean(activeMatchFixture)}
              onClick={() => setActiveTab('overview')}
              title="Club Legacy — Home Hub"
              className="w-full px-2 py-2.5 xl:px-4 xl:py-3 border-b border-[#1B2D52] flex items-center justify-center xl:justify-start gap-2.5 hover:bg-[#101C36] disabled:opacity-60 transition-colors text-left"
            >
              <GameLogo size={42} className="rounded-lg shadow-sm ring-1 ring-white/10" />
              <div className="hidden xl:block min-w-0">
                <div className="font-display text-lg font-bold tracking-wide text-white leading-tight truncate">
                  CLUB LEGACY
                </div>
                <div className="text-[11px] font-mono text-[#38BDF8] truncate">
                  {userClub.name} · S{career.season} R{career.currentRound}
                </div>
              </div>
            </button>

            {/* Navigation Items */}
            <nav className="p-1.5 xl:p-2.5 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id && !activeMatchFixture;
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={Boolean(activeMatchFixture)}
                    onClick={() => setActiveTab(item.id)}
                    title={item.label}
                    className={`w-full px-1.5 py-2 xl:px-3 xl:py-2 rounded-lg font-medium flex flex-col xl:flex-row items-center justify-center xl:justify-start gap-1 xl:gap-2.5 transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#0088FF]/20 text-white border border-[#0088FF]/60 shadow-sm shadow-[#0088FF]/20'
                        : 'text-slate-400 hover:text-white hover:bg-[#101C36] border border-transparent disabled:opacity-40'
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#38BDF8]' : ''}`} />
                    <span className="text-[10px] leading-none xl:hidden">{item.shortLabel}</span>
                    <span className="hidden xl:inline text-sm">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Manager Profile Footer */}
          <div className="p-2 xl:p-3 border-t border-[#1B2D52] space-y-2">
            <button
              type="button"
              disabled={Boolean(activeMatchFixture)}
              onClick={openManagerPersonalization}
              title="Manager Personalization (Name & Portrait)"
              className="w-full flex items-center justify-center xl:justify-start gap-2.5 p-1 rounded-lg hover:bg-[#101C36] disabled:opacity-40 transition-colors"
            >
              <ManagerAvatar
                config={career.manager.avatarConfig}
                size={36}
                rounded="lg"
                className="shrink-0 ring-1 ring-[#0088FF]/50"
              />
              <div className="hidden xl:block min-w-0 flex-1 text-left">
                <div className="text-xs font-semibold text-white truncate">{career.manager.name}</div>
                <div className="text-[11px] font-mono text-slate-400 tabular-nums">
                  {career.manager.careerWins}W · {career.manager.careerDraws}D · {career.manager.careerLosses}L
                </div>
              </div>
            </button>

            <button
              type="button"
              disabled={Boolean(activeMatchFixture)}
              onClick={openManagerPersonalization}
              title="Manager Customization (Name & Portrait)"
              className="w-full py-1.5 px-2 rounded-md border border-[#0088FF]/45 bg-[#0088FF]/10 text-[11px] font-semibold text-[#38BDF8] hover:text-white hover:border-[#0088FF] hover:bg-[#0088FF]/20 disabled:opacity-40 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <Palette className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden xl:inline">Customize Manager</span>
            </button>
            <button
              type="button"
              disabled={Boolean(activeMatchFixture)}
              onClick={() => setTutorialOpen(true)}
              title="Open Manager Tutorial"
              className="w-full py-1 px-2 rounded-md border border-[#1B2D52]/80 text-[10px] font-medium text-[#38BDF8] hover:text-white hover:border-[#0088FF]/50 hover:bg-[#0088FF]/15 disabled:opacity-40 transition-colors flex items-center justify-center gap-1 whitespace-nowrap"
            >
              <HelpCircle className="w-3 h-3" />
              <span className="hidden xl:inline">Tutorial</span>
            </button>
            <button
              type="button"
              disabled={Boolean(activeMatchFixture)}
              onClick={() => setPrivacyModalOpen(true)}
              title="Privacy Policy & Account Data"
              className="w-full py-1 px-2 rounded-md border border-[#1B2D52]/80 text-[10px] font-medium text-emerald-400/90 hover:text-emerald-300 hover:border-emerald-500/40 hover:bg-emerald-500/10 disabled:opacity-40 transition-colors flex items-center justify-center gap-1 whitespace-nowrap"
            >
              <Shield className="w-3 h-3" />
              <span className="hidden xl:inline">Privacy &amp; Data</span>
            </button>
            <button
              type="button"
              disabled={Boolean(activeMatchFixture)}
              onClick={handleSignOut}
              title={t.signOut}
              className="w-full py-1 px-2 rounded-md border border-[#1B2D52]/80 text-[10px] font-medium text-slate-500 hover:text-[#FF5733] hover:border-[#FF2800]/40 disabled:opacity-40 transition-colors flex items-center justify-center gap-1 whitespace-nowrap"
            >
              <LogOut className="w-3 h-3" />
              <span className="hidden xl:inline">{t.signOut}</span>
            </button>
          </div>
        </aside>

        {/* Main Scrollable Landscape Content Column */}
        <div className="landscape-col flex-1 min-w-0 h-full min-h-0 overflow-hidden flex flex-col bg-[#060B16]">
          {/* Non-Overlapping Responsive Top Resource Bar (flex-wrap prevents button/text collision at every width) */}
          <header className="min-h-12 py-1.5 border-b border-[#1B2D52] bg-[#081020]/95 backdrop-blur px-3 sm:px-5 flex flex-wrap items-center justify-between gap-2 shrink-0 z-30">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0">
              <span className="font-display text-base sm:text-xl font-bold tracking-wide bg-gradient-to-r from-[#38BDF8] via-white to-[#FF5733] bg-clip-text text-transparent whitespace-nowrap shrink-0">
                CLUB LEGACY
              </span>
              <button
                type="button"
                disabled={Boolean(activeMatchFixture)}
                onClick={() => setLiveOpsModal({ open: true, tab: 'shop' })}
                title="Cash & Boost Packs (€4.99 / €9.99 / €19.99), Events, Packs & Weekly Shortlist"
                className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-[#FF2800] to-[#0088FF] hover:brightness-110 disabled:opacity-40 text-white text-[11px] font-extrabold tracking-wide flex items-center gap-1 shadow-md shrink-0 whitespace-nowrap transition-all"
              >
                <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                <span>SHOP</span>
              </button>
              <button
                type="button"
                disabled={Boolean(activeMatchFixture)}
                onClick={() => setLiveOpsModal({ open: true, tab: 'events' })}
                title="14-Day Events & 2-Month Collection Packs"
                className="hidden sm:inline-flex px-2 py-1 rounded-lg border border-[#FF2800]/50 bg-[#FF2800]/15 hover:bg-[#FF2800]/25 disabled:opacity-40 text-[#FF7A63] text-[11px] font-bold items-center gap-1 shrink-0 whitespace-nowrap transition-colors"
              >
                <Flame className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden xl:inline">Events</span>
              </button>
              <PWAInstallButton />
              <OfflineIndicator />
            </div>

            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-mono text-slate-300 whitespace-nowrap">
              <button
                type="button"
                disabled={Boolean(activeMatchFixture)}
                onClick={() => setBoostModalState({ open: true, playerId: null })}
                className="px-2 py-1 rounded-md border border-[#1B2D52] bg-[#0D1629] hover:border-[#0088FF] inline-flex items-center gap-1.5 text-[#38BDF8] disabled:opacity-40 shrink-0 transition-colors"
                title="Open Boost Shots Station"
              >
                <Zap className="w-3.5 h-3.5 text-[#FF5733] shrink-0" />
                <strong className="tabular-nums text-white">{career.boostShots ?? 7}</strong>
              </button>

              <button
                type="button"
                disabled={Boolean(activeMatchFixture)}
                onClick={() => setActiveTab('training')}
                className="px-2 py-1 rounded-md border border-[#1B2D52] bg-[#0D1629] hover:border-[#0088FF] inline-flex items-center gap-1.5 shrink-0 transition-colors"
                title="Squad Average Stamina"
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: staminaDot }}
                />
                <span className="tabular-nums text-white">{avgSquadStamina}%</span>
              </button>

              <button
                type="button"
                disabled={Boolean(activeMatchFixture)}
                onClick={() => setActiveTab('campus')}
                className="px-2.5 py-1 rounded-md border border-[#0088FF]/45 bg-[#0D1629] hover:border-[#0088FF] shrink-0 transition-colors"
                title="Open Club Finances & Campus"
              >
                <strong className={userClub.budget < 0 ? 'text-[#FF5733] tabular-nums' : 'text-[#38BDF8] tabular-nums'}>
                  {formatMoney(userClub.budget)}
                </strong>
              </button>

              <span className="hidden md:inline text-slate-400 shrink-0">
                OVR <strong className="text-white tabular-nums">{getClubAverageRating(userClub)}</strong>
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2">
              {/* Guest Mode Upgrade Button */}
              {guestMode && (
                <button
                  type="button"
                  onClick={handlePromptSignInFromGuest}
                  title="Guest Mode (No Chat). Click to sign in or register and keep your club progress."
                  className="px-2.5 py-1.5 rounded-md border border-amber-500/50 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25 text-[11px] font-bold flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
                >
                  <span>Guest · Sign In</span>
                </button>
              )}

              {/* Verified Admin Controls (strictly gated to verified admin account) */}
              {syncedAccount?.isAdmin && (
                <button
                  type="button"
                  disabled={Boolean(activeMatchFixture)}
                  onClick={() => setAdminModalOpen(true)}
                  title="Admin Test Controls"
                  className="px-2 py-1.5 rounded-md border border-[#FF2800]/50 bg-[#FF2800]/15 text-[#FF7A63] hover:bg-[#FF2800]/25 disabled:opacity-40 text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
                >
                  <Shield className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden md:inline">Admin</span>
                </button>
              )}

              {!syncedAccount?.isAdmin && syncedAccount?.isPendingAdminVerification && (
                <button
                  type="button"
                  onClick={async () => {
                    if (!auth.currentUser) return;
                    try {
                      await sendEmailVerification(auth.currentUser);
                      showToast(
                        'Verification Email Sent',
                        `Check ${syncedAccount.email} and confirm your email (or sign in with Google) to activate Admin rights.`
                      );
                    } catch {
                      showToast(
                        'Admin Verification Needed',
                        'Sign in with Google for instant verified Admin access.'
                      );
                    }
                  }}
                  title="Verify your admin email or sign in with Google to activate Admin controls"
                  className="px-2 py-1.5 rounded-md border border-amber-500/50 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25 text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
                >
                  <Shield className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden md:inline">Verify Admin</span>
                </button>
              )}

              {/* Video Perks Hub Button */}
              <button
                type="button"
                disabled={Boolean(activeMatchFixture)}
                onClick={() => setVideoPerksOpen(true)}
                title={t.videoPerksTitle}
                className="px-2 py-1.5 rounded-md border border-[#0088FF]/50 bg-[#0088FF]/15 text-[#38BDF8] hover:bg-[#0088FF]/25 disabled:opacity-40 text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
              >
                <Gift className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden lg:inline">{t.videoPerksBtn}</span>
                {career.doubleTrainingXpActive && (
                  <span className="text-[9px] font-mono bg-[#FF2800] text-white px-1 rounded">2X</span>
                )}
              </button>

              {/* Friends, Invite & Moderated Chat Button (shows locked Guest view if guestMode) */}
              <button
                type="button"
                onClick={() => {
                  setFriendsInitialTab('friends');
                  setFriendsOpen(true);
                }}
                title={guestMode ? 'Chat is locked in Guest Mode — Sign in to unlock' : t.friendsTitle}
                className={`relative px-2 py-1.5 rounded-md border text-[11px] font-medium flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${
                  guestMode
                    ? 'border-amber-500/35 bg-[#0D1629] text-amber-200/80 hover:border-amber-400'
                    : 'border-[#1B2D52] bg-[#0D1629] text-slate-200 hover:border-[#0088FF]'
                }`}
              >
                <MessageSquare className={`w-3.5 h-3.5 shrink-0 ${guestMode ? 'text-amber-400' : 'text-[#38BDF8]'}`} />
                <span className="hidden lg:inline">{t.friendsBtn}</span>
                {!guestMode && pendingFriendCount > 0 && (
                  <span className="w-4 h-4 rounded-full bg-[#FF2800] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                    {pendingFriendCount}
                  </span>
                )}
              </button>

              {/* Multilingual Support Desk Button */}
              {effectiveSupportAccount && (
                <button
                  type="button"
                  onClick={() => setSupportOpen(true)}
                  title={t.supportTitle}
                  className="px-2 py-1.5 rounded-md border border-[#1B2D52] bg-[#0D1629] text-slate-200 hover:border-[#0088FF] text-[11px] font-medium flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
                >
                  <Bot className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
                  <span className="hidden lg:inline">{t.supportBtn}</span>
                </button>
              )}

              {/* Compact 87-Language Picker (always visible on every screen size) */}
              <label className="flex items-center gap-1 px-1.5 py-1 rounded-md border border-[#1B2D52] bg-[#0D1629] text-[11px] text-slate-300 shrink-0">
                <Globe className="w-3 h-3 text-[#38BDF8] shrink-0" />
                <select
                  aria-label="Language"
                  value={langCode}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="bg-transparent text-[11px] text-slate-200 focus:outline-none max-w-[64px] sm:max-w-[78px]"
                >
                  {allLanguages.map((l) => (
                    <option key={l.code} value={l.code} className="bg-[#0D1629] text-slate-100">
                      {l.flag} {l.nativeName}
                    </option>
                  ))}
                </select>
              </label>

              {/* Football Background Music Direct Mute + Theme Mixer */}
              <MusicControlWidget />

              <button
                type="button"
                onClick={() => setForceLandscape((prev) => !prev)}
                title={forceLandscape ? 'Landscape Orientation Active (Tap to Toggle)' : 'Switch to Landscape View'}
                className="sm:hidden p-1.5 rounded-md border border-[#1B2D52] text-slate-300 hover:text-white hover:bg-[#101C36] shrink-0 transition-colors"
              >
                <RotateCw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => void handleRequestLandscapeFullscreen()}
                title={isBrowserFullscreen ? 'Exit Full Screen' : 'Enter Full Screen'}
                aria-label={isBrowserFullscreen ? 'Exit full screen' : 'Enter full screen'}
                className="p-1.5 rounded-md border border-[#1B2D52] text-slate-300 hover:text-white hover:border-[#0088FF] hover:bg-[#101C36] shrink-0 transition-colors"
              >
                {isBrowserFullscreen ? (
                  <Minimize2 className="w-3.5 h-3.5" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5" />
                )}
              </button>

              {activeMatchFixture ? (
                <span className="text-xs font-mono text-[#FF5733] font-bold whitespace-nowrap shrink-0">
                  {t.liveMatch}
                </span>
              ) : nextLeagueFixture ? (
                <button
                  type="button"
                  onClick={() => handleStartLeagueMatch(nextLeagueFixture)}
                  className="px-3 sm:px-3.5 py-1.5 rounded-lg bg-[#FF2800] text-white hover:bg-[#FF3D1A] text-xs font-bold shadow-md shadow-[#FF2800]/30 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <Play className="w-3.5 h-3.5 fill-current shrink-0" />
                  <span>{t.playRound}{nextLeagueFixture.round}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleStartNextSeason}
                  className="px-3.5 py-1.5 rounded-lg bg-[#FF2800] text-white hover:bg-[#FF3D1A] text-xs font-bold shadow-md shadow-[#FF2800]/30 transition-colors whitespace-nowrap shrink-0"
                >
                  Season {career.season + 1}
                </button>
              )}
            </div>
          </header>

          {/* In-flow PWA Offline/Update Status Bar (never covers buttons or text) */}
          <PWAStatusBanner />

          {/* Active Fullscreen Scrollable Workspace */}
          <main ref={mainScrollRef} className="landscape-scroll-area flex-1 min-h-0 overflow-y-auto overflow-x-hidden">
            <div className="w-full px-3 sm:px-5 py-3.5 sm:py-4 pb-16 space-y-3">
              {/* Dedicated Non-Overlapping Page Bar with Exit Button on EVERY Page */}
              {!activeMatchFixture && (
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#1B2D52]/80">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-xs font-mono uppercase tracking-wider text-[#38BDF8] font-bold truncate">
                      {navItems.find((n) => n.id === activeTab)?.label ?? 'Club Hub'}
                    </span>
                    <span className="text-slate-600 text-xs" aria-hidden="true">·</span>
                    <span className="text-xs text-slate-400 truncate">
                      {userClub.name} · {career.manager.name}
                    </span>
                  </div>

                  {activeTab === 'overview' ? (
                    <button
                      type="button"
                      onClick={() => setExitDialogOpen(true)}
                      className="px-3 py-1.5 rounded-lg border border-[#FF2800]/55 bg-[#FF2800]/15 hover:bg-[#FF2800]/25 text-[#FF7A63] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                    >
                      <LogOut className="w-3.5 h-3.5 shrink-0" />
                      <span>Exit</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setActiveTab('overview')}
                      className="px-3 py-1.5 rounded-lg border border-[#FF2800]/55 bg-[#FF2800]/15 hover:bg-[#FF2800]/25 text-[#FF7A63] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                    >
                      <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                      <span>Exit to Hub</span>
                    </button>
                  )}
                </div>
              )}

              <Suspense
                fallback={
                  <div className="py-20 flex items-center justify-center text-xs font-mono text-[#38BDF8] animate-pulse">
                    Loading Club Legacy View...
                  </div>
                }
              >
                {activeMatchFixture && homeClubForMatch && awayClubForMatch ? (
                  <LiveMatchView
                    fixture={activeMatchFixture}
                    homeClub={homeClubForMatch}
                    awayClub={awayClubForMatch}
                    userClubId={career.userClubId}
                    managerSpecialty={career.manager.specialty}
                    leagueName={career.leagueName}
                    scoutAdvantagePct={activeMatchScoutEdge?.bonusPct ?? 0}
                    scoutAdvantageLabel={activeMatchScoutEdge?.label}
                    internalMatchMode={isStandardFairPool(career) ? 'std' : 'vip'}
                    goatOpponentId={goatMatchTarget?.opponent.member.id}
                    homeLeaguePos={Math.max(
                      1,
                      sortedLeagueClubs.findIndex((cl) => cl.id === homeClubForMatch.id) + 1
                    )}
                    homeTrophiesCount={
                      homeClubForMatch.id === career.userClubId ? career.trophyCabinet.length : 0
                    }
                    onComplete={handleCompleteMatch}
                    onExitMatch={handleExitLiveMatch}
                  />
                ) : activeTab === 'overview' ? (
                  <OverviewHub
                    career={career}
                    nextLeagueFixture={nextLeagueFixture}
                    nowMs={nowMs}
                    onStartMatch={handleStartLeagueMatch}
                    onStartFriendly={() => setFriendlyPickerOpen(true)}
                    onNavigate={setActiveTab}
                    onMarkMessageRead={handleMarkMessageRead}
                    onResolveOffer={handleResolveOffer}
                    onStartNextSeason={handleStartNextSeason}
                    onOpenBoostShots={() => setBoostModalState({ open: true, playerId: null })}
                    onOpenVideoPerks={() => setVideoPerksOpen(true)}
                    onOpenAvatarCustomizer={openManagerPersonalization}
                    onOpenLiveOps={(tab) => setLiveOpsModal({ open: true, tab })}
                    onOpenSeasonReview={() => setSeasonReviewOpen(true)}
                    onOpenLogoMaker={() => setLogoMakerOpen(true)}
                    onOpenKitDesigner={() => setKitDesignerOpen(true)}
                    onOpenGoatLeague={() => {
                      setCompetitionsSubTab('goat');
                      setActiveTab('competitions');
                    }}
                    matchNotificationsEnabled={matchNotificationsEnabled}
                    onToggleMatchNotifications={() => void handleToggleMatchNotifications()}
                    onStartTournamentMatch={handleStartTournamentMatch}
                  />
                ) : activeTab === 'squad' ? (
                  <SquadTacticsView
                    club={userClub}
                    nextOpponent={
                      nextLeagueFixture
                        ? career.clubs.find(
                            (cl) =>
                              cl.id ===
                              (nextLeagueFixture.homeClubId === userClub.id
                                ? nextLeagueFixture.awayClubId
                                : nextLeagueFixture.homeClubId)
                          ) ?? null
                        : null
                    }
                    isNextMatchHome={
                      nextLeagueFixture ? nextLeagueFixture.homeClubId === userClub.id : true
                    }
                    boostShots={career.boostShots ?? 7}
                    videoRecoveriesRemaining={Math.min(
                      getDailyVideosRemaining(career, nowMs),
                      MAX_VIDEO_RECOVERIES_PER_DAY -
                        (career.videoRecoveryDate === getTodayDateKey() ? career.videoRecoveriesToday ?? 0 : 0)
                    )}
                    onUpdateTactics={handleUpdateTactics}
                    onSwapPlayers={handleSwapPlayers}
                    onAutoPick={handleAutoPick}
                    onSellPlayer={handleSellPlayer}
                    onRetirePlayerEarly={handleRetirePlayerEarly}
                    onOpenSponsorVideo={() => openSponsorVideo({ mode: 'stamina' })}
                    onOpenBoostShots={(playerId) =>
                      setBoostModalState({ open: true, playerId: playerId ?? null })
                    }
                  />
                ) : activeTab === 'scouting' ? (
                  <OpponentScoutView
                    career={career}
                    userClub={userClub}
                    nextLeagueFixture={nextLeagueFixture}
                    onRequestDeepScoutVideo={(clubId, clubName) =>
                      openSponsorVideo({ mode: 'scout', clubId, clubName })
                    }
                    onApplyCounterTactics={handleApplyCounterTactics}
                    onBuyScoutPack={handleBuyStorePack}
                  />
                ) : activeTab === 'transfers' ? (
                  <TransfersView
                    career={mergedTransferCareer ?? career}
                    nowMs={nowMs}
                    currentUserUid={firebaseUser?.uid ?? null}
                    onPlaceBid={handlePlaceBid}
                    onRunScout={handleRunScout}
                    onListPlayerForAuction={handleListPlayerForAuction}
                    onRetirePlayerEarly={handleRetirePlayerEarly}
                  />
                ) : activeTab === 'training' ? (
                  <TrainingAcademyView
                    club={userClub}
                    academy={career.academy}
                    matchdayCoachAvailable={!career.trainingDoneThisRound}
                    lastSessionSummary={lastSessionSummary}
                    nextTickSeconds={(() => {
                      const anchorMs = Date.parse(career.lastStaminaRegenAt ?? career.lastSavedAt);
                      if (Number.isNaN(anchorMs)) return Math.floor(STAMINA_REGEN_TICK_MS / 1000);
                      const elapsed = Math.max(0, nowMs - anchorMs);
                      const remMs = STAMINA_REGEN_TICK_MS - (elapsed % STAMINA_REGEN_TICK_MS);
                      return Math.ceil(remMs / 1000);
                    })()}
                    videoRecoveriesRemaining={Math.min(
                      getDailyVideosRemaining(career, nowMs),
                      MAX_VIDEO_RECOVERIES_PER_DAY -
                        (career.videoRecoveryDate === getTodayDateKey() ? career.videoRecoveriesToday ?? 0 : 0)
                    )}
                    maxVideoRecoveries={MAX_VIDEO_RECOVERIES_PER_DAY}
                    onRunTrainingSession={handleRunTrainingSession}
                    onPromoteProspect={handlePromoteProspect}
                    onOpenYouthAcademy={() => setActiveTab('academy')}
                    onOpenSponsorVideo={() => openSponsorVideo({ mode: 'stamina' })}
                  />
                ) : activeTab === 'academy' ? (
                  <YouthAcademyView
                    club={userClub}
                    academy={career.academy}
                    dailyIntake={
                      career.dailyYouthIntake &&
                      career.dailyYouthIntake.dateKey === getTodayDateKey() &&
                      career.dailyYouthIntake.candidates.length === 3
                        ? career.dailyYouthIntake
                        : {
                            dateKey: getTodayDateKey(),
                            candidates: generateDailyYouthCandidates(
                              getTodayDateKey(),
                              userClub.facilities.academyLevel,
                              getClubAverageRating(userClub)
                            ),
                            signedCount: 0,
                          }
                    }
                    nowMs={nowMs}
                    videoFastTrackRemaining={Math.min(
                      getDailyVideosRemaining(career, nowMs),
                      MAX_VIDEO_ACADEMY_PER_DAY -
                        (career.videoAcademyDate === getTodayDateKey()
                          ? career.videoAcademyToday ?? 0
                          : 0)
                    )}
                    onSignDailyCandidate={handleSignDailyYouthCandidate}
                    onHireProspect={handlePromoteProspect}
                    onSellProspect={handleSellAcademyProspect}
                    onOpenFastTrackVideo={() => openSponsorVideo({ mode: 'academy' })}
                  />
                ) : activeTab === 'campus' ? (
                  <CampusFinancesView
                    career={career}
                    club={userClub}
                    financialHistory={career.financialHistory}
                    nowMs={nowMs}
                    userGoatRank={userGoatRank}
                    videoCashRemaining={Math.min(
                      getDailyVideosRemaining(career, nowMs),
                      MAX_VIDEO_CASH_PER_DAY -
                        (career.videoCashDate === getTodayDateKey() ? career.videoCashToday ?? 0 : 0)
                    )}
                    onOpenCashVideo={() => openSponsorVideo({ mode: 'cash' })}
                    onStartFacilityUpgradeCash={handleStartFacilityUpgradeCash}
                    onStartFacilityUpgradeVideo={handleStartFacilityUpgradeVideo}
                    onSpeedUpFacilityVideo={handleSpeedUpFacilityVideo}
                    onMaintainFacilityCash={handleMaintainFacilityCash}
                    onMaintainFacilityVideo={handleMaintainFacilityVideo}
                    onUpdateTicketPrice={handleUpdateTicketPrice}
                    onUpdateClubIdentity={handleUpdateClubIdentity}
                    onSelectSponsor={handleSelectSponsor}
                    onSelectStadiumSponsor={handleSelectStadiumSponsor}
                    onSelectAmbition={handleSelectAmbition}
                    onClaimAmbitionReward={handleClaimAmbitionReward}
                    onOpenLogoMaker={() => setLogoMakerOpen(true)}
                    onOpenKitDesigner={() => setKitDesignerOpen(true)}
                  />
                ) : (
                  <CompetitionsAchievementsView
                    career={career}
                    initialSubTab={competitionsSubTab}
                    onlineDivisionMeta={onlineDivisionMeta}
                    onlineEntries={onlineEntries}
                    onlineMatches={onlineMatches}
                    onlineChampionsMeta={onlineChampionsMeta}
                    onlineChampionsEntries={onlineChampionsEntries}
                    onlineChampionsMatches={onlineChampionsMatches}
                    onlineCupMeta={onlineCupMeta}
                    onlineCupEntries={onlineCupEntries}
                    onlineCupMatches={onlineCupMatches}
                    onlineSyncStatus={onlineSyncStatus}
                    currentUserUid={firebaseUser?.uid ?? null}
                    blockedUids={blockedUids}
                    nowMs={nowMs}
                    onRefreshOnlineDivision={() => void syncOnlineDivisionNow()}
                    onChallengeOnlineManager={handleChallengeOnlineManager}
                    onBlockOnlineManager={handleBlockOnlineManager}
                    onOpenFriendlyPicker={() => setFriendlyPickerOpen(true)}
                    onStartGoatMatch={handleStartGoatMatch}
                    onClaimGoatRewards={handleClaimGoatRewards}
                    onStartTournamentMatch={handleStartTournamentMatch}
                    invitedFriendsCount={referrals.length}
                    onOpenInviteFriends={() => {
                      setFriendsInitialTab('invite');
                      setFriendsOpen(true);
                    }}
                  />
                )}
              </Suspense>
            </div>
          </main>
        </div>

        {/* Website-only compact right-side Google AdSense rail (automatically hidden in Android / installed app) */}
        <AdBannerSlot placementId="club-legacy-web-right-rail" variant="right-rail" webOnly />
      </div>

      {/* Conditionally Mounted Lazy Modals (zero overhead when closed) */}
      <Suspense fallback={null}>
        {boostModalState.open && (
          <BoostShotsModal
            open
            club={userClub}
            boostShots={career.boostShots ?? 7}
            initialPlayerId={boostModalState.playerId}
            videoBoostsRemaining={Math.min(
              getDailyVideosRemaining(career, nowMs),
              MAX_VIDEO_BOOSTS_PER_DAY -
                (career.videoBoostDate === getTodayDateKey() ? career.videoBoostsToday ?? 0 : 0)
            )}
            onClose={() => setBoostModalState({ open: false, playerId: null })}
            onApplyBoostShot={handleApplyBoostShot}
            onBuyBoostPack={handleBuyBoostPack}
            onBuyPaidBoostPack={handleBuyStorePack}
            onWatchVideoForShots={() => {
              setBoostModalState({ open: false, playerId: null });
              openSponsorVideo({ mode: 'boost' });
            }}
          />
        )}

        {videoPerksOpen && (
          <VideoPerksModal
            open
            status={{
              physioLeft: Math.min(
                getDailyVideosRemaining(career, nowMs),
                MAX_VIDEO_PHYSIO_PER_DAY -
                  (career.videoPhysioDate === getTodayDateKey() ? career.videoPhysioToday ?? 0 : 0)
              ),
              doubleXpActive: Boolean(career.doubleTrainingXpActive),
              academyLeft: Math.min(
                getDailyVideosRemaining(career, nowMs),
                MAX_VIDEO_ACADEMY_PER_DAY -
                  (career.videoAcademyDate === getTodayDateKey() ? career.videoAcademyToday ?? 0 : 0)
              ),
              moraleLeft: Math.min(
                getDailyVideosRemaining(career, nowMs),
                MAX_VIDEO_MORALE_PER_DAY -
                  (career.videoMoraleDate === getTodayDateKey() ? career.videoMoraleToday ?? 0 : 0)
              ),
              freeScoutLeft: Math.min(
                getDailyVideosRemaining(career, nowMs),
                MAX_VIDEO_SCOUT_PER_DAY -
                  (career.videoFreeScoutDate === getTodayDateKey() ? career.videoFreeScoutToday ?? 0 : 0)
              ),
              cashLeft: Math.min(
                getDailyVideosRemaining(career, nowMs),
                MAX_VIDEO_CASH_PER_DAY -
                  (career.videoCashDate === getTodayDateKey() ? career.videoCashToday ?? 0 : 0)
              ),
              boostLeft: Math.min(
                getDailyVideosRemaining(career, nowMs),
                MAX_VIDEO_BOOSTS_PER_DAY -
                  (career.videoBoostDate === getTodayDateKey() ? career.videoBoostsToday ?? 0 : 0)
              ),
              staminaLeft: Math.min(
                getDailyVideosRemaining(career, nowMs),
                MAX_VIDEO_RECOVERIES_PER_DAY -
                  (career.videoRecoveryDate === getTodayDateKey() ? career.videoRecoveriesToday ?? 0 : 0)
              ),
            }}
            onClose={() => setVideoPerksOpen(false)}
            onSelectPerk={(perk: VideoPerkKey) => {
              setVideoPerksOpen(false);
              openSponsorVideo({ mode: perk });
            }}
          />
        )}

        {liveOpsModal.open && (
          <LiveOpsShopModal
            open
            initialTab={liveOpsModal.tab}
            career={career}
            club={userClub}
            nowMs={nowMs}
            onClose={() => setLiveOpsModal((prev) => ({ ...prev, open: false }))}
            onBuyStorePack={handleBuyStorePack}
            onClaimEventMilestone={handleClaimEventMilestone}
            onOpenCollectionPackCash={handleOpenCollectionPackCash}
            onOpenCollectionPackVideo={() => {
              setLiveOpsModal((prev) => ({ ...prev, open: false }));
              openSponsorVideo({ mode: 'collection_pack' });
            }}
            onClaimCollectionGrandReward={handleClaimCollectionGrandReward}
            onSignWeeklyRecommendation={handleSignWeeklyRecommendation}
            onChangeRegion={handleChangeRegion}
          />
        )}

        {seasonReviewOpen && (
          <SeasonReviewModal
            open
            career={career}
            club={userClub}
            seasonFinished={!nextLeagueFixture}
            onClose={() => setSeasonReviewOpen(false)}
            onStartNextSeason={handleStartNextSeason}
          />
        )}

        <FriendsChatDrawer
          open={friendsOpen}
          initialTab={friendsInitialTab}
          account={guestMode ? null : syncedAccount}
          isGuestMode={guestMode}
          currentClubName={userClub.name}
          referrals={referrals}
          claimedReferralBonusIds={career.referralStats?.claimedBonusIds ?? []}
          hasRedeemedReferral={Boolean(career.referralStats?.redeemedByCode)}
          onClose={() => setFriendsOpen(false)}
          onPromptSignIn={handlePromptSignInFromGuest}
          onUnreadCountChange={setPendingFriendCount}
          onBlockedUidsChange={setBlockedUids}
          onPolicyChanged={(policy: FriendRequestPolicy) =>
            setSyncedAccount((prev) => (prev ? { ...prev, friendRequestPolicy: policy } : prev))
          }
          onRedeemReferralCode={handleRedeemReferralCode}
          onClaimReferralMilestone={handleClaimReferralMilestone}
          onAccountTerminated={handleAccountDeleted}
        />

        {logoMakerOpen && (
          <LogoMakerModal
            open
            clubName={userClub.name}
            shortName={userClub.shortName}
            initialCrest={userClub.crest}
            unlockedFonts={career.unlockedLogoFonts ?? []}
            unlockedRareEmblems={career.unlockedRareEmblems ?? []}
            videosRemaining={getDailyVideosRemaining(career, nowMs)}
            onClose={() => setLogoMakerOpen(false)}
            onSaveCrest={handleSaveClubCrest}
            onUnlockFontWithVideo={(fontId, fontLabel) =>
              openSponsorVideo({ mode: 'unlock_logo_font', fontId, fontLabel })
            }
          />
        )}

        {kitDesignerOpen && (
          <KitDesignerModal
            open
            clubName={userClub.name}
            crest={userClub.crest}
            initialKits={resolveClubKits(userClub)}
            unlockedAddons={career.unlockedKitAddons ?? []}
            activeSponsor={userClub.activeSponsor}
            onClose={() => setKitDesignerOpen(false)}
            onSaveKits={handleSaveClubKits}
            onBuyKitAddon={handleBuyStorePack}
          />
        )}

        {friendlyPickerOpen && (
          <FriendlyMatchModal
            open
            userClub={userClub}
            rivals={career.clubs.filter((c) => !c.isUserClub)}
            onClose={() => setFriendlyPickerOpen(false)}
            onStartFriendly={(opponentId) => handleStartFriendlyWithOpponent(opponentId)}
          />
        )}

        {syncedAccount?.isAdmin && adminModalOpen && (
          <AdminTestModal
            open
            hasActiveCareer
            clubName={userClub.name}
            currentRound={career.currentRound}
            totalRounds={career.totalRounds ?? 22}
            doubleXpActive={Boolean(career.doubleTrainingXpActive)}
            onClose={() => setAdminModalOpen(false)}
            onRunAction={handleRunAdminAction}
          />
        )}

        {effectiveSupportAccount && supportOpen && (
          <SupportDeskModal
            open
            account={effectiveSupportAccount}
            clubName={userClub.name}
            onClose={() => setSupportOpen(false)}
          />
        )}
      </Suspense>

      {/* Sponsor Video Modal (All Video-Unlocked Perks + Campus Build/Maintenance + Deep Scout + Logo Fonts) */}
      <SponsorVideoModal
        open={Boolean(videoModalState)}
        rewardMode={videoModalState?.mode ?? 'stamina'}
        config={
          videoModalState?.mode === 'unlock_logo_font'
            ? ({
                partnerLabel: 'Club Brand Studio · Sponsored Spot',
                title: `Unlock Badge Font: ${videoModalState.fontLabel}`,
                headlineRunning: 'Forging Your Custom Club Identity.',
                headlineDone: `${videoModalState.fontLabel} Font Unlocked`,
                descRunning: `Watch this short sponsor video to permanently unlock the ${videoModalState.fontLabel} typography in your Club Badge Maker.`,
                descDone: `${videoModalState.fontLabel} is ready to apply to your club badge!`,
                claimLabel: `Unlock ${videoModalState.fontLabel}`,
                image: ASSETS.stadiumHero,
              } satisfies SponsorVideoConfig)
            : videoModalState?.mode === 'collection_pack'
            ? ({
                partnerLabel: 'Bi-Monthly Collection Sponsor · Sponsored Spot',
                title: 'Free Bi-Monthly Collection Card Pack',
                headlineRunning: 'Unlock Limited 2-Month Club Relics.',
                headlineDone: 'Collection Card Ready to Reveal',
                descRunning:
                  'Watch this short sponsor video to open a free Bi-Monthly Collection Pack card toward the €8M Grand Album Jackpot.',
                descDone: 'Your collection card is ready to open and add to your bi-monthly album!',
                claimLabel: 'Open Free Collection Card',
                image: ASSETS.stadiumHero,
              } satisfies SponsorVideoConfig)
            : videoModalState?.mode === 'facility_upgrade'
            ? ({
                partnerLabel: 'Stadium Infrastructure Partner · Sponsored Spot',
                title: `Free Campus Upgrade: ${videoModalState.facilityName}`,
                headlineRunning: 'Build Your Club Empire For Free.',
                headlineDone: 'Upgrade Credit Ready',
                descRunning: `Watch this short sponsor video to add a free construction video credit toward upgrading ${videoModalState.facilityName} (no cash spent).`,
                descDone: `Claim your video credit for ${videoModalState.facilityName} now!`,
                claimLabel: `Apply Video Upgrade Credit`,
                image: ASSETS.campusAerial,
              } satisfies SponsorVideoConfig)
            : videoModalState?.mode === 'facility_speedup'
            ? ({
                partnerLabel: 'Express Construction Crew · Sponsored Spot',
                title: `Speed Up ${videoModalState.facilityName} (-6 Hours)`,
                headlineRunning: 'Deploying Overtime Construction Crew.',
                headlineDone: '-6 Hour Speed-Up Ready',
                descRunning: `Watch this short clip to cut 6 hours off the active construction timer for ${videoModalState.facilityName}.`,
                descDone: `Ready to shave 6 hours off ${videoModalState.facilityName}'s build timer.`,
                claimLabel: 'Claim -6h Construction Speed-Up',
                image: ASSETS.campusAerial,
              } satisfies SponsorVideoConfig)
            : videoModalState?.mode === 'facility_maintain'
            ? ({
                partnerLabel: 'Grounds Maintenance Partner · Sponsored Spot',
                title: `Restore ${videoModalState.facilityName} to 100%`,
                headlineRunning: 'Restoring Building Condition to 100%.',
                headlineDone: '100% Maintenance Complete',
                descRunning: `Watch this short sponsor video to restore ${videoModalState.facilityName} individually to 100% condition without spending club cash.`,
                descDone: `${videoModalState.facilityName} is ready to be restored to 100% peak condition!`,
                claimLabel: `Restore ${videoModalState.facilityName} to 100%`,
                image: ASSETS.campusAerial,
              } satisfies SponsorVideoConfig)
            : videoModalState?.mode === 'scout'
            ? ({
                partnerLabel: 'Matchday Analytics Partner · Sponsored Spot',
                title: `Deep Opposition Dossier: ${videoModalState.clubName}`,
                headlineRunning: 'Decode Every Tactical Weakness.',
                headlineDone: 'Full Opposition Dossier Ready',
                descRunning: `Watch until the timer finishes to unlock weak-foot biases, inside vs. outside box shooting zones, and exploitable weaknesses for ${videoModalState.clubName}.`,
                descDone: `Full player-by-player vulnerability analysis and 1-click counter-tactics for ${videoModalState.clubName} are unlocked.`,
                claimLabel: 'Unlock Deep Scout Report',
                image: ASSETS.stadiumHero,
              } satisfies SponsorVideoConfig)
            : videoModalState?.mode === 'physio'
            ? ({
                partnerLabel: 'Sports Medicine Partner · Sponsored Spot',
                title: 'Instant Physio Clinic',
                headlineRunning: 'Rapid Pitchside Rehabilitation.',
                headlineDone: 'Physio Treatment Ready',
                descRunning:
                  'Watch this short clip to clear all active injuries and restore +18% stamina to your 3 most fatigued players.',
                descDone: 'Your medical team is ready to heal injuries and revitalize your tired starters.',
                claimLabel: 'Apply Instant Physio Heal',
                image: ASSETS.campusAerial,
              } satisfies SponsorVideoConfig)
            : videoModalState?.mode === 'double_xp'
            ? ({
                partnerLabel: 'Performance Lab Partner · Sponsored Spot',
                title: '2x Training XP Booster',
                headlineRunning: 'Accelerate Player Growth.',
                headlineDone: '2x XP Booster Ready',
                descRunning:
                  'Watch until the timer finishes to double all player XP earned during your next training session.',
                descDone: 'Double Training XP is primed for your next training session!',
                claimLabel: 'Activate 2x Training XP',
                image: ASSETS.campusAerial,
              } satisfies SponsorVideoConfig)
            : videoModalState?.mode === 'academy'
            ? ({
                partnerLabel: 'Youth Development Partner · Sponsored Spot',
                title: 'Youth Academy Fast-Track (+35%)',
                headlineRunning: 'Discover Tomorrow’s First-Team Stars.',
                headlineDone: 'Academy Boost Ready',
                descRunning:
                  'Watch this short spot to add +35% scouting and coaching progress to every youth prospect in your academy.',
                descDone: 'Every youth prospect in your academy is ready for a +35% graduation jump.',
                claimLabel: 'Claim +35% Academy Boost',
                image: ASSETS.campusAerial,
              } satisfies SponsorVideoConfig)
            : videoModalState?.mode === 'morale'
            ? ({
                partnerLabel: 'Matchday Leadership Partner · Sponsored Spot',
                title: 'Dressing Room Pep Talk',
                headlineRunning: 'Unite the Dressing Room.',
                headlineDone: 'Squad Morale Surge Ready',
                descRunning:
                  'Watch until the timer ends to boost your entire squad’s morale by +15% and match sharpness by +1.0.',
                descDone: 'Your squad is fired up and ready to claim +15% Morale & +1.0 Sharpness.',
                claimLabel: 'Deliver Pep Talk',
                image: ASSETS.stadiumHero,
              } satisfies SponsorVideoConfig)
            : videoModalState?.mode === 'free_scout'
            ? ({
                partnerLabel: 'Global Scouting Network · Sponsored Spot',
                title: 'Free Prodigy Scout Mission',
                headlineRunning: 'Scanning Global Talent Hotspots.',
                headlineDone: 'Prodigy Report Ready',
                descRunning:
                  'Watch this short spot to run a free Global Scout Mission (€350K fee waived) and uncover a high-potential red Prodigy.',
                descDone: 'Your scout has identified an elite red Prodigy ready to be added to the transfer market.',
                claimLabel: 'Reveal Free Prodigy',
                image: ASSETS.stadiumHero,
              } satisfies SponsorVideoConfig)
            : videoModalState?.mode === 'cash'
            ? ({
                partnerLabel: 'Commercial Broadcast Partner · Sponsored Spot',
                title: 'Club Treasury Cash Grant (+€650K)',
                headlineRunning: 'Invest in Your Club Grounds.',
                headlineDone: '+€650K Treasury Grant Ready',
                descRunning:
                  'Watch this short commercial spot to add €650,000 directly into your club treasury for transfers or stadium upgrades.',
                descDone: '€650,000 is ready to be credited directly to your club budget.',
                claimLabel: 'Claim +€650K Cash',
                image: ASSETS.campusAerial,
              } satisfies SponsorVideoConfig)
            : videoModalState?.mode === 'boost'
            ? ({
                partnerLabel: 'Sports Science Partner · Sponsored Spot',
                title: 'Free Boost Shot Pack (+3 Shots)',
                headlineRunning: 'Fuel Your Matchday Edge.',
                headlineDone: '3x Boost Shot Pack Ready',
                descRunning:
                  'Watch until the timer finishes to add 3 Boost Shots to your dugout kit for instant stamina recovery or +4 OVR overdrive.',
                descDone: '3 Boost Shots are ready to claim and apply to any player in your squad.',
                claimLabel: 'Claim +3 Boost Shots',
                image: ASSETS.campusAerial,
              } satisfies SponsorVideoConfig)
            : undefined
        }
        onClose={handleCloseVideoModal}
        onClaimReward={handleClaimVideoReward}
      />

      {/* In-Career Manager Personalization Modal (Name + Portrait with Profanity & Griefer Filter) */}
      {draftAvatar && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="avatar-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDraftAvatar(null);
          }}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-3 overflow-hidden"
        >
          <div className="w-full max-w-3xl max-h-full flex flex-col rounded-xl border border-[#0088FF]/50 bg-[#0D1629] overflow-hidden shadow-2xl">
            <div className="px-4 sm:px-5 py-3 border-b border-[#1B2D52] flex items-center justify-between gap-4 shrink-0">
              <div className="min-w-0">
                <p className="text-xs font-mono text-[#38BDF8]">Manager Identity Studio</p>
                <h3 id="avatar-modal-title" className="font-display text-xl sm:text-2xl font-bold text-white leading-tight truncate">
                  Manager Personalization
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDraftAvatar(null)}
                aria-label="Exit manager personalization"
                className="px-2.5 py-1.5 rounded-lg border border-[#1B2D52] text-xs font-semibold text-slate-300 hover:text-white hover:bg-[#1B2D52] flex items-center gap-1 shrink-0 transition-colors"
              >
                <X className="w-4 h-4 shrink-0" />
                <span>Exit</span>
              </button>
            </div>

            <div className="flex-1 min-h-0 p-4 overflow-y-auto modal-scroll-body">
              <Suspense
                fallback={
                  <div className="py-12 text-center text-xs font-mono text-[#38BDF8] animate-pulse">
                    Loading Manager Studio...
                  </div>
                }
              >
                <AvatarCustomizer
                  value={draftAvatar}
                  onChange={setDraftAvatar}
                  managerName={draftManagerName}
                  onManagerNameChange={setDraftManagerName}
                  managerNameError={draftManagerNameCheck.ok ? null : (draftManagerNameCheck.error ?? null)}
                  compact
                />
              </Suspense>
            </div>

            <div className="px-4 sm:px-5 py-3 border-t border-[#1B2D52] flex items-center justify-end gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setDraftAvatar(null)}
                className="px-4 py-2 text-xs font-medium rounded-lg border border-[#1B2D52] text-slate-300 hover:bg-[#1B2D52] transition-colors"
              >
                Exit
              </button>
              <button
                type="button"
                disabled={!draftManagerNameCheck.ok}
                onClick={handleSaveCoachAvatar}
                className="px-4 py-2 text-xs font-bold rounded-lg bg-[#0088FF] text-white hover:bg-[#1A9BFF] disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Hub Exit Options Dialog */}
      {exitDialogOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="hub-exit-title"
          className="fixed inset-0 z-[75] bg-black/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-hidden"
        >
          <div className="w-full max-w-sm max-h-full overflow-y-auto modal-scroll-body rounded-xl border border-[#1B2D52] bg-[#0D1629] p-4 sm:p-5 shadow-2xl space-y-3.5">
            <div className="flex items-center justify-between gap-3">
              <h3 id="hub-exit-title" className="font-display text-xl font-bold text-white">
                Exit Club Legacy
              </h3>
              <button
                type="button"
                onClick={() => setExitDialogOpen(false)}
                aria-label="Close exit menu"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#1B2D52] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Your club progress is saved automatically. Choose how you would like to exit:
            </p>
            <div className="space-y-2">
              {isBrowserFullscreen && (
                <button
                  type="button"
                  onClick={() => {
                    setExitDialogOpen(false);
                    void handleRequestLandscapeFullscreen();
                  }}
                  className="w-full py-2.5 px-3 rounded-lg border border-[#0088FF]/55 bg-[#0088FF]/15 hover:bg-[#0088FF]/25 text-[#38BDF8] text-xs font-bold flex items-center justify-center gap-2 transition-colors"
                >
                  <Minimize2 className="w-4 h-4" />
                  <span>Exit Full Screen</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setExitDialogOpen(false);
                  void handleSignOut();
                }}
                className="w-full py-2.5 px-3 rounded-lg bg-[#FF2800] hover:bg-[#FF3D1A] text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out &amp; Exit to Login</span>
              </button>
              <button
                type="button"
                onClick={() => setExitDialogOpen(false)}
                className="w-full py-2 px-3 rounded-lg border border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800 text-xs font-semibold transition-colors"
              >
                Stay in Game
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Official PayPal & Google Play Checkout Modal */}
      <Suspense fallback={null}>
        {checkoutPackId && (
          <PaymentCheckoutModal
            packId={checkoutPackId}
            isAdmin={Boolean(syncedAccount?.isAdmin)}
            onClose={() => {
              setCheckoutPackId(null);
              setPendingAcademyCandidateId(null);
            }}
            onCompleted={applyVerifiedStorePurchase}
            onCancelled={(providerLabel) => {
              setPendingAcademyCandidateId(null);
              showToast(`${providerLabel} Checkout Cancelled`, 'No payment was charged.');
            }}
            onFailed={(message) => {
              setPendingAcademyCandidateId(null);
              showToast('Purchase Verification Failed', message);
            }}
          />
        )}
        {privacyModalOpen && (
          <PrivacyAccountModal
            open
            account={guestMode ? null : syncedAccount}
            isGuestMode={guestMode}
            onClose={() => setPrivacyModalOpen(false)}
            onAccountDeleted={handleAccountDeleted}
            onDataDeleted={handleDataDeleted}
          />
        )}
        {tutorialOpen && !activeMatchFixture && (
          <TutorialOverlay
            open
            onNavigateTab={(tab) => setActiveTab(tab)}
            onClose={(markCompleted) => {
              setTutorialOpen(false);
              if (markCompleted) {
                try {
                  window.localStorage.setItem('club_legacy_tutorial_done_v1', '1');
                } catch {
                  // Ignore storage restrictions
                }
              }
            }}
          />
        )}
      </Suspense>

      {/* Non-Overlapping Bottom-Center Toast Notification (never covers top header, right AdSense rail, or page Exit buttons) */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-3 left-1/2 -translate-x-1/2 z-[60] pointer-events-none w-[min(90%,22rem)] rounded-xl border border-[#0088FF]/60 bg-[#0D1629]/95 backdrop-blur px-3.5 py-2.5 shadow-xl shadow-[#0088FF]/20 flex items-start gap-2.5"
        >
          <Award className="w-4 h-4 text-[#FF5733] shrink-0 mt-0.5" />
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold text-white leading-snug">{toast.title}</div>
            {toast.detail && <div className="text-xs text-slate-300 mt-0.5">{toast.detail}</div>}
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="pointer-events-auto p-1 rounded text-slate-400 hover:text-white hover:bg-[#1B2D52] shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
