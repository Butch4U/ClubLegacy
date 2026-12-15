import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  FastForward,
  Lightbulb,
  LogOut,
  Pause,
  Play,
  PlayCircle,
  ShieldCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ASSETS, FORMATION_SLOTS } from '../data/assets';
import { calculateMatchdayEconomics } from '../data/clubGenerator';
import {
  isLightColor,
  pickBestNonClashingKitSlot,
  resolveClubKits,
} from '../data/kitCatalog';
import { getResolvedLineTactics } from '../data/scoutAnalysis';
import { getClubReadiness, getSquadAverageSharpness } from '../data/trainingCatalog';
import {
  ONLINE_MATCH_TICK_MS,
  isOfficialOnlineCompetition,
} from '../data/onlineScheduleEngine';
import {
  Club,
  Fixture,
  KitSlot,
  MatchEvent,
  Mentality,
  Player,
  PressingIntensity,
  Tactics,
} from '../types/game';
import { soundEngine } from '../utils/sound';
import { ClubCrest } from './ClubCrest';
import { HelpTip } from './HelpTip';
import { KitPreview } from './KitPreview';
import { SponsorVideoModal } from './SponsorVideoModal';

export interface LiveMatchResult {
  fixtureId: string;
  isFriendly: boolean;
  goatOpponentId?: string;
  homeGoals: number;
  awayGoals: number;
  events: MatchEvent[];
  userYellowCards: number;
  userScorers: Record<string, number>;
  userAssists: Record<string, number>;
  playedMinutes: Record<string, number>;
  finalStamina: Record<string, number>;
  finalTactics: Tactics;
}

interface LiveMatchViewProps {
  fixture: Fixture;
  homeClub: Club;
  awayClub: Club;
  userClubId: string;
  managerSpecialty: string;
  leagueName?: string;
  scoutAdvantagePct?: number;
  scoutAdvantageLabel?: string;
  internalMatchMode?: 'std' | 'vip';
  goatOpponentId?: string;
  homeLeaguePos?: number;
  homeTrophiesCount?: number;
  onComplete: (result: LiveMatchResult) => void;
  onExitMatch?: () => void;
}

const MENTALITY_OPTIONS: { id: Mentality; label: string }[] = [
  { id: 'defensive', label: 'Defensive' },
  { id: 'balanced', label: 'Balanced' },
  { id: 'attacking', label: 'Attacking' },
  { id: 'all_out', label: 'All-Out' },
];

const PRESSING_OPTIONS: { id: PressingIntensity; label: string }[] = [
  { id: 'low', label: 'Low' },
  { id: 'mid', label: 'Mid' },
  { id: 'high', label: 'High' },
];

export const LiveMatchView: React.FC<LiveMatchViewProps> = ({
  fixture,
  homeClub,
  awayClub,
  userClubId,
  managerSpecialty,
  leagueName,
  scoutAdvantagePct = 0,
  scoutAdvantageLabel,
  internalMatchMode = 'vip',
  goatOpponentId,
  homeLeaguePos = 4,
  homeTrophiesCount = 0,
  onComplete,
  onExitMatch,
}) => {
  const isUserHome = homeClub.id === userClubId;
  const userClub = isUserHome ? homeClub : awayClub;
  const oppClub = isUserHome ? awayClub : homeClub;

  const homeEconomics = useMemo(
    () => calculateMatchdayEconomics(homeClub, homeLeaguePos, homeTrophiesCount),
    [homeClub, homeLeaguePos, homeTrophiesCount]
  );

  const homeKits = useMemo(() => resolveClubKits(homeClub), [homeClub]);
  const awayKits = useMemo(() => resolveClubKits(awayClub), [awayClub]);
  const [userKitSlot, setUserKitSlot] = useState<KitSlot>(() =>
    isUserHome ? 'home' : pickBestNonClashingKitSlot(awayKits, homeKits.home)
  );
  const activeHomeKitSlot: KitSlot = isUserHome
    ? userKitSlot
    : pickBestNonClashingKitSlot(homeKits, awayKits[userKitSlot]);
  const activeAwayKitSlot: KitSlot = !isUserHome
    ? userKitSlot
    : pickBestNonClashingKitSlot(awayKits, homeKits[userKitSlot]);
  const activeHomeKit = homeKits[activeHomeKitSlot];
  const activeAwayKit = awayKits[activeAwayKitSlot];

  const isLiveOnlineMatch = isOfficialOnlineCompetition(fixture.competition);
  const [minute, setMinute] = useState(0);
  const [elapsedLiveSec, setElapsedLiveSec] = useState(0);
  const [phase, setPhase] = useState<'PRE' | 'FIRST_HALF' | 'HALFTIME' | 'SECOND_HALF' | 'FULLTIME'>('PRE');
  const [paused, setPaused] = useState(false);
  const [speed, setSpeed] = useState<1 | 2 | 4>(isLiveOnlineMatch ? 1 : 2);
  const [muted, setMuted] = useState(soundEngine.muted);
  const [videoPossBoost, setVideoPossBoost] = useState(false);
  const [videoModalOpen, setVideoModalOpen] = useState(false);
  const [confirmExitOpen, setConfirmExitOpen] = useState(false);

  // Real-time 1-second display clock for 10-minute live online matches (600s regular time)
  useEffect(() => {
    if (!isLiveOnlineMatch) return;
    if (phase !== 'FIRST_HALF' && phase !== 'SECOND_HALF') return;
    const t = window.setInterval(() => {
      setElapsedLiveSec((s) => Math.min(600, s + 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [isLiveOnlineMatch, phase]);

  const formattedLiveElapsed = `${String(Math.floor(elapsedLiveSec / 60)).padStart(2, '0')}:${String(
    elapsedLiveSec % 60
  ).padStart(2, '0')}`;

  const competitionBadgeLabel =
    fixture.competition === 'Champions'
      ? `Champions League${fixture.stageLabel ? ` · ${fixture.stageLabel}` : ''}`
      : fixture.competition === 'Cup'
      ? `National Cup${fixture.stageLabel ? ` · ${fixture.stageLabel}` : ''}`
      : fixture.competition === 'GOAT'
      ? 'GOAT League (Challenge Match)'
      : fixture.competition === 'Friendly'
      ? 'Club Friendly'
      : leagueName ?? 'Local Online League';

  // Compute home stadium possession & crowd win-chance advantage (more fans = bigger home winning edge!)
  const homeCrowdWinBonusPct = homeEconomics.homeWinBonusPct;
  const homeGroundPossBonus = Math.min(
    9,
    Math.round(4 + (homeEconomics.fillPercent / 100) * 4 + Math.floor(((homeClub.facilities.stadiumLevel ?? 1) - 1) / 3))
  );
  const managerTouchlinePossBonus = 6; // Manager present live on touchline gives +6% possession
  const videoPossBonus = videoPossBoost ? 5 : 0;
  const activeScoutPct = Math.max(0, Math.min(8, scoutAdvantagePct));

  const videoPossBoostRef = useRef(videoPossBoost);
  videoPossBoostRef.current = videoPossBoost;

  const [homeGoals, setHomeGoals] = useState(0);
  const [awayGoals, setAwayGoals] = useState(0);
  const [stats, setStats] = useState({
    homePoss: isUserHome
      ? Math.min(64, 50 + Math.round((homeGroundPossBonus + managerTouchlinePossBonus) / 2))
      : Math.max(36, 50 + Math.round((homeGroundPossBonus - managerTouchlinePossBonus) / 2)),
    homeShots: 0,
    awayShots: 0,
    homeOnTarget: 0,
    awayOnTarget: 0,
    homeXg: 0,
    awayXg: 0,
  });

  const [events, setEvents] = useState<MatchEvent[]>([
    {
      minute: 0,
      type: 'kickoff',
      teamId: homeClub.id,
      text: `${homeEconomics.expectedAttendance.toLocaleString()} ${homeClub.fanbaseName ?? 'Home supporters'} (${homeEconomics.fillPercent}% full · +${homeCrowdWinBonusPct.toFixed(1)}% Home Win Boost) pack ${homeClub.stadiumName}. ${
        fixture.competition === 'Friendly'
          ? 'Risk-free Friendly test match.'
          : fixture.competition === 'GOAT'
          ? 'Monthly GOAT League 100-team group showdown — every goal counts toward the Top 10.'
          : `${leagueName ?? 'Continental Premier'} Matchday ${fixture.round}.`
      }`,
    },
  ]);

  // Live tactical state & active lineup for user club (supports up to 5 real-time subs!)
  const [liveTactics, setLiveTactics] = useState<Tactics>({ ...userClub.tactics });
  const [activeXI, setActiveXI] = useState<string[]>([...userClub.startingIds]);
  const [benchIds, setBenchIds] = useState<string[]>([...userClub.benchIds]);
  const [subsUsed, setSubsUsed] = useState(0);
  const [subOutId, setSubOutId] = useState<string | null>(null);

  // Track stamina, minutes, scorers, assists, yellow cards
  const staminaRef = useRef<Record<string, number>>({});
  const minutesRef = useRef<Record<string, number>>({});
  const scorersRef = useRef<Record<string, number>>({});
  const assistsRef = useRef<Record<string, number>>({});
  const userYellowsRef = useRef(0);

  // Initialize stamina once
  useMemo(() => {
    if (Object.keys(staminaRef.current).length === 0) {
      userClub.squad.forEach((p) => {
        staminaRef.current[p.id] = p.stamina;
        minutesRef.current[p.id] = 0;
      });
    }
  }, [userClub.squad]);

  // 2D Canvas animation refs (ball & momentum)
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ballRef = useRef({ x: 50, y: 50, targetX: 50, targetY: 50, ownerSide: 'home' as 'home' | 'away' });
  const goalFlashRef = useRef<{ team: 'home' | 'away'; until: number } | null>(null);

  const playerMap = useMemo(() => {
    const map = new Map<string, Player>();
    userClub.squad.forEach((p) => map.set(p.id, p));
    return map;
  }, [userClub.squad]);

  // Keep latest tactics/XI accessible inside interval
  const liveTacticsRef = useRef(liveTactics);
  liveTacticsRef.current = liveTactics;
  const activeXIRef = useRef(activeXI);
  activeXIRef.current = activeXI;

  const toggleMute = () => {
    soundEngine.muted = !muted;
    setMuted(!muted);
  };

  const handleKickoff = () => {
    soundEngine.playWhistle();
    setPhase('FIRST_HALF');
    setPaused(false);
    setEvents((prev) => [
      { minute: 1, type: 'kickoff', teamId: homeClub.id, text: 'Kick-off! The referee blows the whistle.' },
      ...prev,
    ]);
  };

  const handleStartSecondHalf = () => {
    soundEngine.playWhistle();
    setPhase('SECOND_HALF');
    setPaused(false);
    setEvents((prev) => [
      { minute: 46, type: 'kickoff', teamId: awayClub.id, text: 'Second half underway! 45 minutes left to decide it.' },
      ...prev,
    ]);
  };

  // Official online matches kick off automatically on schedule (players cannot choose kickoff time)
  useEffect(() => {
    if (!isLiveOnlineMatch || phase !== 'PRE') return;
    const t = window.setTimeout(() => {
      soundEngine.playWhistle();
      setPhase('FIRST_HALF');
      setPaused(false);
      setEvents((prev) =>
        prev.some((e) => e.type === 'kickoff' && e.minute === 1)
          ? prev
          : [{ minute: 1, type: 'kickoff', teamId: homeClub.id, text: 'Kick-off! The referee blows the whistle.' }, ...prev]
      );
    }, 600);
    return () => window.clearTimeout(t);
  }, [isLiveOnlineMatch, phase, homeClub.id]);

  // Official online matches automatically resume for the 2nd half after a short half-time break
  useEffect(() => {
    if (!isLiveOnlineMatch || phase !== 'HALFTIME') return;
    const t = window.setTimeout(() => {
      soundEngine.playWhistle();
      setPhase('SECOND_HALF');
      setPaused(false);
      setEvents((prev) =>
        prev.some((e) => e.type === 'kickoff' && e.minute === 46)
          ? prev
          : [{ minute: 46, type: 'kickoff', teamId: awayClub.id, text: 'Second half underway! 45 minutes left to decide it.' }, ...prev]
      );
    }, 5000);
    return () => window.clearTimeout(t);
  }, [isLiveOnlineMatch, phase, awayClub.id]);

  const handleMakeSubstitution = (inId: string) => {
    if (!subOutId || subsUsed >= 5) return;
    const outPlayer = playerMap.get(subOutId);
    const inPlayer = playerMap.get(inId);
    if (!outPlayer || !inPlayer) return;

    setActiveXI((prev) => prev.map((id) => (id === subOutId ? inId : id)));
    setBenchIds((prev) => prev.filter((id) => id !== inId));
    setSubsUsed((prev) => prev + 1);
    setSubOutId(null);
    soundEngine.playTick();

    setEvents((prev) => [
      {
        minute: Math.max(1, minute),
        type: 'sub',
        teamId: userClub.id,
        playerName: inPlayer.name,
        text: `Substitution (${userClub.shortName}): ${inPlayer.name} (${inPlayer.rating}) replaces ${outPlayer.name} (${Math.round(
          staminaRef.current[outPlayer.id] ?? outPlayer.stamina
        )}% STA).`,
      },
      ...prev,
    ]);
  };

  // Match simulation clock (Official online matches run live for 10 real minutes with NO fast-forward)
  useEffect(() => {
    if (phase !== 'FIRST_HALF' && phase !== 'SECOND_HALF') return;
    if (paused && !isLiveOnlineMatch) return;

    const tickMs = isLiveOnlineMatch
      ? ONLINE_MATCH_TICK_MS
      : speed === 4
      ? 130
      : speed === 2
      ? 260
      : 520;
    const interval = window.setInterval(() => {
      setMinute((prevMin) => {
        const nextMin = prevMin + 1;

        // Track user player minutes & stamina drain (Team Readiness reduces match fatigue)
        const userReadiness = getClubReadiness(userClub);
        const tactics = liveTacticsRef.current;
        const lines = getResolvedLineTactics(tactics);
        const lineStaminaExtra =
          (lines.defenderLine === 'attacking_fullbacks' ? 0.04 : 0) +
          (lines.forwardLine === 'drop_deep' ? 0.02 : 0);
        const pressDrain = tactics.pressing === 'high' ? 0.36 : tactics.pressing === 'mid' ? 0.25 : 0.18;
        const tempoDrain = tactics.tempo === 'fast' ? 0.10 : tactics.tempo === 'normal' ? 0.06 : 0.03;
        const motivatorFactor = managerSpecialty === 'motivator' ? 0.85 : 1.0;
        const readinessFatigueFactor = Math.max(0.84, 1 - (userReadiness - 50) * 0.003);

        activeXIRef.current.forEach((pid) => {
          minutesRef.current[pid] = (minutesRef.current[pid] ?? 0) + 1;
          const cur = staminaRef.current[pid] ?? 85;
          staminaRef.current[pid] = Math.max(
            25,
            cur - (pressDrain + tempoDrain + lineStaminaExtra) * motivatorFactor * readinessFatigueFactor
          );
        });

        // Compute dynamic attack / defense ratings (includes Sharpness 0-5, Readiness, & OSM Line Tactics)
        const userStarters = activeXIRef.current
          .map((id) => playerMap.get(id))
          .filter((p): p is Player => Boolean(p));

        const userAvgRating =
          userStarters.reduce((s, p) => {
            const sta = staminaRef.current[p.id] ?? 85;
            const fatiguePenalty = sta < 50 ? 0.86 : sta < 68 ? 0.94 : 1.0;
            const sharpnessBonus = ((p.sharpness ?? 2) - 2) * 0.65;
            const boostBonus = p.matchBoost ?? 0;
            return s + (p.rating + sharpnessBonus + boostBonus) * fatiguePenalty;
          }, 0) / Math.max(1, userStarters.length);

        const oppStarters = oppClub.startingIds
          .map((id) => oppClub.squad.find((p) => p.id === id))
          .filter((p): p is Player => Boolean(p));
        const oppAvgRating =
          oppStarters.reduce((s, p) => s + p.rating, 0) / Math.max(1, oppStarters.length);

        const mentalityAtk =
          tactics.mentality === 'all_out'
            ? 6
            : tactics.mentality === 'attacking'
            ? 3.2
            : tactics.mentality === 'balanced'
            ? 0
            : -3.2;
        const mentalityDef =
          tactics.mentality === 'defensive'
            ? 3.5
            : tactics.mentality === 'balanced'
            ? 0.5
            : tactics.mentality === 'attacking'
            ? -2.2
            : -5.2;

        // OSM Line Tactics modifiers
        const lineAtk =
          (lines.forwardLine === 'attack_only' ? 1.8 : lines.forwardLine === 'drop_deep' ? -1.4 : 0.3) +
          (lines.midfieldLine === 'push_forward' ? 1.5 : lines.midfieldLine === 'protect_defence' ? -1.2 : 0) +
          (lines.defenderLine === 'attacking_fullbacks' ? 1.4 : lines.defenderLine === 'defend_deep' ? -0.9 : 0.3);
        const lineDef =
          (lines.forwardLine === 'drop_deep' ? 1.3 : lines.forwardLine === 'attack_only' ? -0.8 : 0.3) +
          (lines.midfieldLine === 'protect_defence' ? 1.8 : lines.midfieldLine === 'push_forward' ? -1.3 : 0.2) +
          (lines.defenderLine === 'defend_deep' ? 1.9 : lines.defenderLine === 'attacking_fullbacks' ? -1.6 : 0.2);
        const linePoss =
          (lines.forwardLine === 'support_midfield' ? 2.0 : 0) +
          (lines.midfieldLine === 'stay_in_position' ? 1.5 : 0) +
          (lines.defenderLine === 'support_midfield' ? 2.0 : 0);

        const tacticianBonus = managerSpecialty === 'tactician' ? 2.2 : 0;
        const cohesionBonus = (userClub.teamCohesion - 70) * 0.08;
        // Home crowd fill directly strengthens home team's attack & defense (more fans = higher win chance)
        const crowdImpactRating = homeCrowdWinBonusPct * 0.45;
        const homeAdv = isUserHome ? 0.9 + crowdImpactRating : -(0.7 + crowdImpactRating * 0.65);
        const readinessBonus = (userReadiness - 50) * 0.07;

        // Underdog Tactical Equalizer: smart strategy + discipline lets lower-OVR clubs upset stronger rivals
        const rawOvrGap = oppAvgRating - userAvgRating; // positive when user is underdog
        const smartCounterSetup =
          (tactics.mentality === 'defensive' || tactics.mentality === 'balanced') &&
          (tactics.passing === 'direct' ||
            lines.defenderLine === 'defend_deep' ||
            lines.midfieldLine === 'protect_defence');
        const smartPressSetup =
          tactics.pressing === 'high' && userReadiness >= 62 && tactics.tempo === 'fast';
        const smartHomeAttackSetup =
          isUserHome &&
          (tactics.mentality === 'attacking' || tactics.mentality === 'all_out') &&
          (lines.midfieldLine === 'push_forward' || lines.defenderLine === 'support_midfield') &&
          userReadiness >= 60;
        const smartTacticExecutionBonus =
          (smartCounterSetup && (rawOvrGap >= 0 || !isUserHome) ? 1.5 : 0) +
          (smartPressSetup ? 1.1 : 0) +
          (smartHomeAttackSetup ? 1.2 : 0);

        const userUnderdogBoost =
          rawOvrGap >= 1.5
            ? Math.min(
                5.2,
                rawOvrGap * 0.36 +
                  (smartCounterSetup ? 2.4 : 0) +
                  (smartPressSetup ? 1.8 : 0) +
                  (userReadiness >= 65 ? 0.9 : 0)
              )
            : 0;

        const oppUnderdogBoost =
          rawOvrGap <= -2.0
            ? Math.min(3.4, Math.abs(rawOvrGap) * 0.28 + (oppClub.tactics.mentality === 'defensive' ? 1.2 : 0.6))
            : 0;

        // Possession Control Stack: Manager Present (+6%), Home Ground (+5%..7%), Video Boost (+5%), Scout Prep
        const userHomePossDelta = isUserHome ? homeGroundPossBonus : -homeGroundPossBonus;
        const activeVideoPoss = videoPossBoostRef.current ? 5 : 0;
        const scoutPossDelta = activeScoutPct * 0.9;
        const scoutTacticalDelta = activeScoutPct * 0.35;
        const internalBalance = internalMatchMode === 'std' ? 1 : 0;
        const possBias =
          50 +
          (userAvgRating - oppAvgRating) * 0.95 +
          (userReadiness - 50) * 0.1 +
          linePoss +
          managerTouchlinePossBonus +
          userHomePossDelta +
          activeVideoPoss +
          scoutPossDelta +
          internalBalance * 2.4 +
          (tactics.passing === 'short' ? 4 : tactics.passing === 'direct' ? -3 : 0) +
          (tactics.pressing === 'high' ? 3.5 : tactics.pressing === 'low' ? -3.5 : 0);

        const possControlEdge = (Math.min(76, Math.max(26, possBias)) - 50) * 0.09;

        const userAtk =
          userAvgRating +
          mentalityAtk +
          lineAtk +
          tacticianBonus +
          cohesionBonus +
          homeAdv +
          readinessBonus +
          userUnderdogBoost +
          smartTacticExecutionBonus +
          scoutTacticalDelta +
          internalBalance * 1.1 +
          possControlEdge;
        const userDef =
          userAvgRating +
          mentalityDef +
          lineDef +
          tacticianBonus +
          cohesionBonus +
          homeAdv +
          readinessBonus +
          scoutTacticalDelta +
          smartTacticExecutionBonus * 0.9 +
          internalBalance * 1.1 +
          userUnderdogBoost * 0.9;

        const oppAtk = oppAvgRating + (isUserHome ? -1 : 1.5) + oppUnderdogBoost;
        const oppDef = oppAvgRating + (isUserHome ? -1 : 1.5) + oppUnderdogBoost * 0.85;

        const userHasBall = Math.random() * 100 < Math.min(76, Math.max(26, possBias));
        const homeHasBall = isUserHome ? userHasBall : !userHasBall;

        setStats((s) => ({
          ...s,
          homePoss: Math.round(s.homePoss * 0.92 + (homeHasBall ? 100 : 0) * 0.08),
        }));

        // Update 2D ball target smoothly
        const attackSide = homeHasBall ? 'home' : 'away';
        ballRef.current.ownerSide = attackSide;
        ballRef.current.targetX = homeHasBall
          ? Math.min(93, 46 + Math.random() * 45)
          : Math.max(7, 54 - Math.random() * 45);
        ballRef.current.targetY = 14 + Math.random() * 72;

        // Chance generation roll
        const tempoBoost = tactics.tempo === 'fast' ? 0.025 : tactics.tempo === 'normal' ? 0.01 : 0;
        const eventRoll = Math.random();

        if (eventRoll < 0.145 + tempoBoost) {
          const attackingClub = homeHasBall ? homeClub : awayClub;
          const defendingClub = homeHasBall ? awayClub : homeClub;
          const atkPower = homeHasBall ? (isUserHome ? userAtk : oppAtk) : isUserHome ? oppAtk : userAtk;
          const defPower = homeHasBall ? (isUserHome ? oppDef : userDef) : isUserHome ? userDef : oppDef;

          const attackers = (attackingClub.id === userClub.id ? userStarters : oppStarters).filter(
            (p) => p.position === 'FWD' || p.position === 'MID'
          );
          const shooter =
            attackers.length > 0
              ? attackers[Math.floor(Math.random() * attackers.length)]
              : attackingClub.squad[attackingClub.squad.length - 1];
          const assisterPool = attackers.filter((p) => p.id !== shooter.id);
          const assister =
            assisterPool.length > 0 ? assisterPool[Math.floor(Math.random() * assisterPool.length)] : null;

          const shotQuality = Math.min(0.42, Math.max(0.08, 0.17 + (atkPower - defPower) * 0.014));
          const isOnTarget = Math.random() < 0.56;
          const isGoal = isOnTarget && Math.random() < shotQuality * 1.45;

          setStats((s) => ({
            ...s,
            homeShots: s.homeShots + (homeHasBall ? 1 : 0),
            awayShots: s.awayShots + (!homeHasBall ? 1 : 0),
            homeOnTarget: s.homeOnTarget + (homeHasBall && isOnTarget ? 1 : 0),
            awayOnTarget: s.awayOnTarget + (!homeHasBall && isOnTarget ? 1 : 0),
            homeXg: Number((s.homeXg + (homeHasBall ? shotQuality : 0)).toFixed(2)),
            awayXg: Number((s.awayXg + (!homeHasBall ? shotQuality : 0)).toFixed(2)),
          }));

          ballRef.current.targetX = homeHasBall ? 95 : 5;
          ballRef.current.targetY = 44 + Math.random() * 12;

          if (isGoal) {
            soundEngine.playGoal();
            goalFlashRef.current = { team: homeHasBall ? 'home' : 'away', until: performance.now() + 1800 };
            if (homeHasBall) {
              setHomeGoals((g) => g + 1);
            } else {
              setAwayGoals((g) => g + 1);
            }

            if (attackingClub.id === userClub.id) {
              scorersRef.current[shooter.id] = (scorersRef.current[shooter.id] ?? 0) + 1;
              if (assister) {
                assistsRef.current[assister.id] = (assistsRef.current[assister.id] ?? 0) + 1;
              }
            }

            setEvents((prev) => [
              {
                minute: nextMin,
                type: 'goal',
                teamId: attackingClub.id,
                playerName: shooter.name,
                assistName: assister?.name,
                text: `GOAL! ${shooter.name} finishes clinically for ${attackingClub.name}${
                  assister ? ` (assist: ${assister.name})` : ''
                }! ${
                  attackingClub.id === homeClub.id && homeClub.fanbaseName
                    ? `${homeClub.fanbaseName} erupt inside ${homeClub.stadiumName}!`
                    : ''
                }`,
              },
              ...prev,
            ]);
          } else if (isOnTarget) {
            setEvents((prev) => [
              {
                minute: nextMin,
                type: 'save',
                teamId: defendingClub.id,
                playerName: shooter.name,
                text: `Big save! ${shooter.name} (${attackingClub.shortName}) forces a diving stop from the ${defendingClub.shortName} keeper.`,
              },
              ...prev,
            ]);
          }
        } else if (eventRoll > 0.978) {
          // Occasional yellow card (higher risk on High Press)
          const cardTeam = Math.random() < (tactics.pressing === 'high' ? 0.58 : 0.44) ? userClub : oppClub;
          const pool = cardTeam.id === userClub.id ? userStarters : oppStarters;
          const offender = pool[Math.floor(Math.random() * pool.length)];
          if (cardTeam.id === userClub.id) {
            userYellowsRef.current += 1;
          }
          setEvents((prev) => [
            {
              minute: nextMin,
              type: 'yellow',
              teamId: cardTeam.id,
              playerName: offender?.name,
              text: `Yellow card shown to ${offender?.name ?? 'defender'} (${cardTeam.shortName}) for a late tactical foul.`,
            },
            ...prev,
          ]);
        }

        // Halftime & Fulltime transitions
        if (nextMin === 45 && phase === 'FIRST_HALF') {
          soundEngine.playWhistle();
          setPhase('HALFTIME');
          setEvents((prev) => [
            {
              minute: 45,
              type: 'halftime',
              teamId: homeClub.id,
              text: 'Half-time whistle! Adjust your tactics or make fresh substitutions before the second half.',
            },
            ...prev,
          ]);
        } else if (nextMin >= 90) {
          soundEngine.playWhistle();
          setPhase('FULLTIME');
          setEvents((prev) => [
            {
              minute: 90,
              type: 'fulltime',
              teamId: homeClub.id,
              text: 'Full-time! The referee brings the match to an end.',
            },
            ...prev,
          ]);
          return 90;
        }

        return nextMin;
      });
    }, tickMs);

    return () => window.clearInterval(interval);
  }, [
    phase,
    paused,
    speed,
    homeClub,
    awayClub,
    userClub,
    oppClub,
    isUserHome,
    managerSpecialty,
    activeScoutPct,
    internalMatchMode,
  ]);

  // Smooth 60fps 2D Tactical Pitch Canvas Renderer (with cached static pitch & visibility throttling)
  useEffect(() => {
    let frameId = 0;
    const homeSlots = FORMATION_SLOTS[homeClub.tactics.formation];
    const awaySlots = FORMATION_SLOTS[awayClub.tactics.formation];
    const homeTextColor = isLightColor(activeHomeKit.primaryColor) ? '#0B1117' : '#FFFFFF';
    const awayTextColor = isLightColor(activeAwayKit.primaryColor) ? '#0B1117' : '#FFFFFF';

    let cachedCtx: CanvasRenderingContext2D | null = null;
    let pitchCache: HTMLCanvasElement | null = null;
    let cachedW = 0;
    let cachedH = 0;

    const ensurePitchCache = (w: number, h: number) => {
      if (pitchCache && cachedW === w && cachedH === h) return pitchCache;
      const off = document.createElement('canvas');
      off.width = w;
      off.height = h;
      const octx = off.getContext('2d');
      if (!octx) return null;

      // Draw static pitch stripes once per dimension
      const stripes = 10;
      const stripeW = w / stripes;
      for (let i = 0; i < stripes; i++) {
        octx.fillStyle = i % 2 === 0 ? '#124D2E' : '#155835';
        octx.fillRect(stripeW * i, 0, stripeW + 1, h);
      }

      // Draw static chalk pitch lines once per dimension
      octx.strokeStyle = 'rgba(255,255,255,0.42)';
      octx.lineWidth = 1.6;
      const pad = 16;
      octx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);
      octx.beginPath();
      octx.moveTo(w / 2, pad);
      octx.lineTo(w / 2, h - pad);
      octx.stroke();
      octx.beginPath();
      octx.arc(w / 2, h / 2, h * 0.14, 0, Math.PI * 2);
      octx.stroke();
      octx.strokeRect(pad, h * 0.24, w * 0.13, h * 0.52);
      octx.strokeRect(pad, h * 0.37, w * 0.045, h * 0.26);
      octx.strokeRect(w - pad - w * 0.13, h * 0.24, w * 0.13, h * 0.52);
      octx.strokeRect(w - pad - w * 0.045, h * 0.37, w * 0.045, h * 0.26);

      pitchCache = off;
      cachedW = w;
      cachedH = h;
      return pitchCache;
    };

    const render = (now: number) => {
      if (document.hidden) {
        frameId = requestAnimationFrame(render);
        return;
      }
      const canvas = canvasRef.current;
      if (!canvas) {
        frameId = requestAnimationFrame(render);
        return;
      }
      if (!cachedCtx || cachedCtx.canvas !== canvas) {
        cachedCtx = canvas.getContext('2d');
      }
      const ctx = cachedCtx;
      if (!ctx) return;

      const w = canvas.width;
      const h = canvas.height;
      const pad = 16;

      // Smoothly interpolate ball
      const b = ballRef.current;
      b.x += (b.targetX - b.x) * 0.055;
      b.y += (b.targetY - b.y) * 0.055;

      // Blit cached pitch background in a single GPU call
      const bg = ensurePitchCache(w, h);
      if (bg) {
        ctx.drawImage(bg, 0, 0);
      }

      // Compute dynamic team shift based on ball X
      const ballNormX = (b.x - 50) / 50; // -1..1
      const ballNormY = (b.y - 50) / 50;
      const t = now * 0.0022;

      ctx.font = '600 8px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 2;

      const drawPlayerDot = (
        px: number,
        py: number,
        fill: string,
        ring: string,
        textColor: string,
        numberLabel: string
      ) => {
        ctx.beginPath();
        ctx.arc(px, py + 2, 7.5, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.fill();

        ctx.beginPath();
        ctx.arc(px, py, 7.5, 0, Math.PI * 2);
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.strokeStyle = ring;
        ctx.stroke();

        ctx.fillStyle = textColor;
        ctx.fillText(numberLabel, px, py + 0.5);
      };

      // Home team (attacks right)
      const activeHomeSlots = isUserHome ? FORMATION_SLOTS[liveTacticsRef.current.formation] : homeSlots;
      for (let idx = 0; idx < activeHomeSlots.length; idx++) {
        const slot = activeHomeSlots[idx];
        const isGk = slot.role === 'GK';
        const shiftX = isGk ? ballNormX * 3 : ballNormX * 16 + Math.sin(t + idx * 1.3) * 1.6;
        const shiftY = isGk ? ballNormY * 7 : ballNormY * 9 + Math.cos(t * 0.9 + idx) * 1.8;
        const xPct = Math.min(93, Math.max(5, slot.x + shiftX));
        const yPct = Math.min(92, Math.max(8, slot.y + shiftY));
        drawPlayerDot(
          pad + ((w - pad * 2) * xPct) / 100,
          pad + ((h - pad * 2) * yPct) / 100,
          activeHomeKit.primaryColor,
          activeHomeKit.secondaryColor,
          homeTextColor,
          String(idx + 1)
        );
      }

      // Away team (attacks left, mirrored X)
      const activeAwaySlots = !isUserHome ? FORMATION_SLOTS[liveTacticsRef.current.formation] : awaySlots;
      for (let idx = 0; idx < activeAwaySlots.length; idx++) {
        const slot = activeAwaySlots[idx];
        const isGk = slot.role === 'GK';
        const mirroredX = 100 - slot.x;
        const shiftX = isGk ? ballNormX * 3 : ballNormX * 16 + Math.cos(t + idx * 1.1) * 1.6;
        const shiftY = isGk ? ballNormY * 7 : ballNormY * 9 + Math.sin(t * 0.85 + idx) * 1.8;
        const xPct = Math.min(95, Math.max(7, mirroredX + shiftX));
        const yPct = Math.min(92, Math.max(8, 100 - slot.y + shiftY));
        drawPlayerDot(
          pad + ((w - pad * 2) * xPct) / 100,
          pad + ((h - pad * 2) * yPct) / 100,
          activeAwayKit.primaryColor,
          activeAwayKit.secondaryColor,
          awayTextColor,
          String(idx + 1)
        );
      }

      // Draw ball
      const bx = pad + ((w - pad * 2) * b.x) / 100;
      const by = pad + ((h - pad * 2) * b.y) / 100;
      ctx.beginPath();
      ctx.arc(bx, by, 4.8, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = '#0B1117';
      ctx.stroke();

      // Goal celebration flash overlay
      if (goalFlashRef.current && now < goalFlashRef.current.until) {
        ctx.fillStyle = 'rgba(16, 185, 129, 0.22)';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 42px "Outfit", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('GOAL!', w / 2, h / 2);
      }

      frameId = requestAnimationFrame(render);
    };

    frameId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(frameId);
  }, [homeClub, awayClub, isUserHome, activeHomeKit, activeAwayKit]);

  const handleFinishMatch = () => {
    onComplete({
      fixtureId: fixture.id,
      isFriendly: fixture.competition === 'Friendly',
      goatOpponentId,
      homeGoals,
      awayGoals,
      events,
      userYellowCards: userYellowsRef.current,
      userScorers: { ...scorersRef.current },
      userAssists: { ...assistsRef.current },
      playedMinutes: { ...minutesRef.current },
      finalStamina: { ...staminaRef.current },
      finalTactics: liveTactics,
    });
  };

  return (
    <div className="space-y-5">
      {/* Broadcast Scoreboard Bar */}
      <section className="rounded-xl border border-slate-800 bg-[#131B24] px-5 py-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800/80 text-[11px] font-mono">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2 py-0.5 rounded bg-[#0088FF]/20 border border-[#0088FF]/45 text-[#38BDF8] font-bold uppercase tracking-wider">
              {competitionBadgeLabel}
            </span>
            {fixture.scheduledTimeLabel && isLiveOnlineMatch && (
              <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-300">
                Kickoff: {fixture.scheduledTimeLabel}
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {isLiveOnlineMatch ? (
              <span className="px-2.5 py-0.5 rounded bg-[#FF2800]/20 border border-[#FF2800]/50 text-[#FF7A63] font-bold">
                ● LIVE
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300">
                MATCHDAY
              </span>
            )}
            {onExitMatch && (
              <button
                type="button"
                onClick={() => {
                  if (phase === 'FULLTIME') {
                    handleFinishMatch();
                  } else if (phase === 'PRE') {
                    onExitMatch();
                  } else {
                    setConfirmExitOpen(true);
                  }
                }}
                className="px-2.5 py-1 rounded-md border border-[#FF2800]/55 bg-[#FF2800]/15 hover:bg-[#FF2800]/25 text-[#FF7A63] text-[11px] font-sans font-bold flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" />
                <span>Exit Match</span>
              </button>
            )}
          </div>
        </div>
        {confirmExitOpen && onExitMatch && (
          <div className="rounded-lg border border-[#FF2800]/55 bg-[#1B0D14] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-slate-200">
              Leave live match and return to Club Hub?
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setConfirmExitOpen(false)}
                className="px-3 py-1 rounded-md border border-slate-700 text-slate-200 hover:bg-slate-800 font-semibold"
              >
                Stay in Match
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmExitOpen(false);
                  onExitMatch();
                }}
                className="px-3 py-1 rounded-md bg-[#FF2800] hover:bg-[#FF3D1A] text-white font-bold"
              >
                Confirm Exit
              </button>
            </div>
          </div>
        )}
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3 sm:gap-5 flex-wrap justify-center">
          <div className="flex items-center gap-2.5">
            <KitPreview
              kit={activeHomeKit}
              crest={homeClub.crest}
              activeSponsor={homeClub.activeSponsor}
              size={38}
              showShorts={false}
            />
            <ClubCrest crest={homeClub.crest} size={38} />
            <div className="text-right sm:text-left">
              <div className="font-display text-2xl font-bold text-white leading-none">
                {homeClub.name}
              </div>
              <div className="text-xs text-slate-400 mt-0.5">
                {homeClub.isUserClub ? 'Your Club · Home' : 'Home'} · {activeHomeKitSlot.toUpperCase()} kit
              </div>
            </div>
          </div>

          <div className="px-4 py-2 rounded-lg bg-[#0B1117] border border-slate-800 text-center min-w-[132px]">
            <div className="font-display text-4xl font-bold text-white tracking-wider leading-none tabular-nums">
              {homeGoals} - {awayGoals}
            </div>
            <div className="text-xs font-mono text-emerald-400 mt-1 tabular-nums">
              {phase === 'PRE'
                ? 'PRE-MATCH'
                : phase === 'HALFTIME'
                ? 'HALF-TIME'
                : phase === 'FULLTIME'
                ? 'FULL-TIME'
                : `${minute}' LIVE`}
            </div>
            {isLiveOnlineMatch && (
              <div className="text-[10px] font-mono text-slate-400 mt-0.5 tabular-nums">
                {formattedLiveElapsed} / 10:00
              </div>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <ClubCrest crest={awayClub.crest} size={38} />
            <KitPreview
              kit={activeAwayKit}
              crest={awayClub.crest}
              activeSponsor={awayClub.activeSponsor}
              size={38}
              showShorts={false}
            />
            <div>
              <div className="font-display text-2xl font-bold text-white leading-none">
                {awayClub.name}
              </div>
              <div className="text-xs text-slate-400 mt-0.5">
                {awayClub.isUserClub ? 'Your Club · Away' : 'Away'} · {activeAwayKitSlot.toUpperCase()} kit
              </div>
            </div>
          </div>
        </div>

        {/* Playback Controls */}
        <div className="flex items-center gap-2 shrink-0">
          {phase === 'PRE' && !isLiveOnlineMatch && (
            <button
              type="button"
              onClick={handleKickoff}
              className="px-5 py-2.5 rounded-lg bg-emerald-500 text-slate-950 font-semibold text-sm hover:bg-emerald-400 transition-colors flex items-center gap-2 whitespace-nowrap"
            >
              <Play className="w-4 h-4 fill-current" />
              Kick Off
            </button>
          )}

          {phase === 'PRE' && isLiveOnlineMatch && (
            <div className="px-3.5 py-2 rounded-lg border border-[#FF2800]/45 bg-[#FF2800]/10 text-[#FF7A63] text-xs font-mono font-bold flex items-center gap-1.5 whitespace-nowrap">
              <span className="w-2 h-2 rounded-full bg-[#FF2800] animate-pulse" />
              <span>KICKING OFF LIVE...</span>
            </div>
          )}

          {phase === 'HALFTIME' && !isLiveOnlineMatch && (
            <button
              type="button"
              onClick={handleStartSecondHalf}
              className="px-5 py-2.5 rounded-lg bg-emerald-500 text-slate-950 font-semibold text-sm hover:bg-emerald-400 transition-colors flex items-center gap-2 whitespace-nowrap"
            >
              <Play className="w-4 h-4 fill-current" />
              Start 2nd Half
            </button>
          )}

          {phase === 'HALFTIME' && isLiveOnlineMatch && (
            <div className="px-3.5 py-2 rounded-lg border border-[#0088FF]/45 bg-[#0088FF]/10 text-[#38BDF8] text-xs font-mono font-bold whitespace-nowrap">
              HALF-TIME · 2ND HALF STARTING...
            </div>
          )}

          {(phase === 'FIRST_HALF' || phase === 'SECOND_HALF') && (
            isLiveOnlineMatch ? (
              <div className="px-3 py-2 rounded-lg border border-[#FF2800]/45 bg-[#FF2800]/10 text-[#FF7A63] text-xs font-mono font-bold flex items-center gap-1.5 whitespace-nowrap">
                <span className="w-2 h-2 rounded-full bg-[#FF2800] animate-pulse" />
                <span>LIVE · {formattedLiveElapsed}/10:00</span>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setPaused((p) => !p)}
                  className="px-3.5 py-2 rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800 text-xs font-medium flex items-center gap-1.5 whitespace-nowrap"
                >
                  {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                  {paused ? 'Resume' : 'Pause'}
                </button>

                <div className="flex items-center p-1 rounded-lg bg-[#0B1117] border border-slate-800">
                  {([1, 2, 4] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSpeed(s)}
                      className={`px-2.5 py-1 text-xs font-mono rounded transition-colors ${
                        speed === s ? 'bg-emerald-500 text-slate-950 font-semibold' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {s}x
                    </button>
                  ))}
                </div>
              </>
            )
          )}

          {phase === 'FULLTIME' && (
            <button
              type="button"
              onClick={handleFinishMatch}
              className="px-5 py-2.5 rounded-lg bg-emerald-500 text-slate-950 font-semibold text-sm hover:bg-emerald-400 transition-colors flex items-center gap-2 whitespace-nowrap"
            >
              <FastForward className="w-4 h-4" />
              Finish & Claim XP
            </button>
          )}

          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? 'Unmute match audio' : 'Mute match audio'}
            className="p-2 rounded-lg border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
        </div>

        {/* Pre-Kickoff Matchday Kit Switcher (Home / Away / 3rd + Auto Clash Protection) */}
        {phase === 'PRE' && (
          <div className="pt-2.5 border-t border-slate-800/90 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-mono text-slate-400">Matchday Kit:</span>
              {(['home', 'away', 'third'] as KitSlot[]).map((slot) => {
                const userKits = isUserHome ? homeKits : awayKits;
                const kit = userKits[slot];
                const active = userKitSlot === slot;
                return (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setUserKitSlot(slot)}
                    className={`px-2.5 py-1 rounded-md border text-[11px] font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                      active
                        ? 'border-[#0088FF] bg-[#0088FF]/20 text-white'
                        : 'border-slate-700 bg-[#0B1117] text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full border border-white/40 shrink-0"
                      style={{ backgroundColor: kit.primaryColor }}
                    />
                    <span>{slot === 'home' ? 'Home' : slot === 'away' ? 'Away' : '3rd Kit'}</span>
                  </button>
                );
              })}
            </div>
            <span className="text-[11px] font-mono text-slate-400">
              Opponent auto-matched to non-clashing{' '}
              <strong className="text-slate-200">
                {(isUserHome ? activeAwayKitSlot : activeHomeKitSlot).toUpperCase()}
              </strong>{' '}
              strip
            </span>
          </div>
        )}
      </section>

      {/* Main Matchday Arena: 2D Canvas + Live Stats (8 cols) | Real-Time Dugout & Subs (4 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: 2D Pitch Canvas + Stats + Commentary */}
        <div className="xl:col-span-8 space-y-5">
          <div className="rounded-xl border border-slate-800 bg-[#131B24] p-4 space-y-4">
            <canvas
              ref={canvasRef}
              width={760}
              height={420}
              className="w-full h-auto rounded-lg border border-emerald-900/60 block"
            />

            {/* Match Telemetry Bar */}
            <div className="grid grid-cols-4 gap-3 pt-1 text-center">
              <div className="p-2.5 rounded-lg bg-[#0B1117] border border-slate-800">
                <div className="text-[11px] text-slate-400">Possession</div>
                <div className="font-mono text-sm font-semibold text-white mt-0.5 tabular-nums">
                  {stats.homePoss}% — {100 - stats.homePoss}%
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-[#0B1117] border border-slate-800">
                <div className="text-[11px] text-slate-400">Shots</div>
                <div className="font-mono text-sm font-semibold text-white mt-0.5 tabular-nums">
                  {stats.homeShots} — {stats.awayShots}
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-[#0B1117] border border-slate-800">
                <div className="text-[11px] text-slate-400">On Target</div>
                <div className="font-mono text-sm font-semibold text-white mt-0.5 tabular-nums">
                  {stats.homeOnTarget} — {stats.awayOnTarget}
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-[#0B1117] border border-slate-800">
                <div className="text-[11px] text-slate-400">Expected Goals (xG)</div>
                <div className="font-mono text-sm font-semibold text-emerald-400 mt-0.5 tabular-nums">
                  {stats.homeXg.toFixed(2)} — {stats.awayXg.toFixed(2)}
                </div>
              </div>
            </div>
          </div>

          {/* Live Commentary Feed */}
          <div className="rounded-xl border border-slate-800 bg-[#131B24] p-4 space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-400 border-b border-slate-800 pb-2.5">
              <span className="font-semibold text-slate-200">Live Match Commentary</span>
              <span>{fixture.competition}</span>
            </div>
            <div className="space-y-2 max-h-[210px] overflow-y-auto pr-1">
              {events.map((ev, idx) => (
                <div
                  key={`${ev.minute}_${idx}`}
                  className={`flex items-start gap-3 text-sm py-1.5 px-2.5 rounded-md ${
                    ev.type === 'goal'
                      ? 'bg-emerald-500/15 text-emerald-200 font-medium'
                      : ev.type === 'yellow'
                      ? 'bg-amber-500/10 text-amber-200'
                      : ev.type === 'sub'
                      ? 'bg-sky-500/10 text-sky-200'
                      : 'text-slate-300'
                  }`}
                >
                  <span className="font-mono text-xs text-slate-400 w-9 shrink-0 pt-0.5 tabular-nums">
                    {ev.minute}&apos;
                  </span>
                  <span>{ev.text}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Real-Time Dugout & Mid-Match Substitutions */}
        <aside className="xl:col-span-4 rounded-xl border border-slate-800 bg-[#131B24] p-5 space-y-5">
          <div className="border-b border-slate-800 pb-3 space-y-2">
            <div>
              <h3 className="font-display text-2xl font-bold text-white flex items-center gap-2">
                <span>Live Dugout Control</span>
                <HelpTip
                  title="Live Match Edge"
                  text="Being live on the touchline adds +6% possession control. Switch mentality, adjust pressing, or bring on fresh substitutes (up to 5) whenever your starters tire or you want to protect a lead."
                  align="right"
                />
              </h3>
              <p className="text-xs text-slate-400">
                Change mentality, pressing, or make substitutions on the fly without waiting for full-time.
              </p>
            </div>
            {(() => {
              const readiness = getClubReadiness(userClub);
              const avgSharp = getSquadAverageSharpness(userClub);
              const userOvr =
                activeXI
                  .map((id) => playerMap.get(id)?.rating ?? 70)
                  .reduce((a, b) => a + b, 0) / Math.max(1, activeXI.length);
              const oppOvr =
                oppClub.startingIds
                  .map((id) => oppClub.squad.find((p) => p.id === id)?.rating ?? 70)
                  .reduce((a, b) => a + b, 0) / Math.max(1, oppClub.startingIds.length);
              const isUnderdog = oppOvr - userOvr >= 1.5;
              const totalUserPossBonus = Math.round(
                managerTouchlinePossBonus +
                  (isUserHome ? homeGroundPossBonus : 0) +
                  videoPossBonus +
                  activeScoutPct
              );

              return (
                <div className="space-y-2.5 pt-1">
                  <div className="text-[11px] font-mono text-slate-300 tabular-nums flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <span className="text-emerald-400 font-semibold">Readiness {readiness}%</span>
                    <span className="text-slate-600">·</span>
                    <span className="text-amber-300">Sharpness {avgSharp.toFixed(1)}/5</span>
                    {isUnderdog && (
                      <>
                        <span className="text-slate-600">·</span>
                        <span className="text-sky-300 inline-flex items-center gap-1">
                          <ShieldCheck className="w-3 h-3" />
                          Underdog Counter Edge Active
                        </span>
                      </>
                    )}
                  </div>

                  {/* Live Possession Boost Stack */}
                  <div className="rounded-lg bg-[#0B1117] border border-slate-800 p-2.5 space-y-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-slate-200">Possession Boost Stack</span>
                      <span className="font-mono font-bold text-emerald-400 tabular-nums">
                        +{totalUserPossBonus}% Total
                      </span>
                    </div>
                    <div className="text-[11px] font-mono text-slate-400 space-y-1 tabular-nums">
                      <div className="flex items-center justify-between">
                        <span>Manager on Touchline</span>
                        <span className="text-emerald-400">+{managerTouchlinePossBonus}%</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>
                          {isUserHome
                            ? `Home Crowd (${homeEconomics.fillPercent}% Full)`
                            : `Away Host Crowd (${homeEconomics.fillPercent}% Full)`}
                        </span>
                        <span className={isUserHome ? 'text-emerald-400 font-semibold' : 'text-rose-400'}>
                          {isUserHome
                            ? `+${homeCrowdWinBonusPct.toFixed(1)}% Win / +${homeGroundPossBonus}% Poss`
                            : `-${homeGroundPossBonus}% Poss`}
                        </span>
                      </div>
                      {activeScoutPct > 0 && (
                        <div className="flex items-center justify-between">
                          <span>{scoutAdvantageLabel ?? 'Opponent Scout Edge'}</span>
                          <span className="text-[#38BDF8] font-semibold">
                            +{activeScoutPct.toFixed(1)}%
                          </span>
                        </div>
                      )}
                      <div className="flex items-center justify-between">
                        <span>Tactical Video Boost</span>
                        <span className={videoPossBoost ? 'text-amber-300 font-semibold' : 'text-slate-500'}>
                          {videoPossBoost ? '+5% Active' : 'Not Active'}
                        </span>
                      </div>
                    </div>

                    {/* Dynamic Live Tactical Coaching Tip */}
                    {(() => {
                      const userScore = isUserHome ? homeGoals : awayGoals;
                      const oppScore = isUserHome ? awayGoals : homeGoals;
                      const diff = userScore - oppScore;
                      let tipText =
                        'Balanced mentality controls midfield. Watch xG and adapt at half-time.';
                      if (phase === 'PRE') {
                        tipText = isUnderdog
                          ? 'Tip: Rival has higher OVR — Defensive/Balanced + Low/Mid Press unlocks your Counter-Attack Edge.'
                          : isUserHome && homeEconomics.fillPercent >= 80
                          ? `Tip: Packed ${homeEconomics.fillPercent}% home crowd boosts your win chance (+${homeCrowdWinBonusPct.toFixed(1)}%). Attacking + High Press applies strong pressure.`
                          : 'Tip: Start Balanced or Attacking to test control, then use fresh subs around 60\'.';
                      } else if (diff >= 1 && minute >= 60) {
                        tipText =
                          'Tip: Protecting a lead late — drop to Defensive + Low Press and sub in fresh defenders to lock out counters.';
                      } else if (diff < 0 && minute >= 45) {
                        tipText =
                          'Tip: Chasing the game — push to Attacking/All-Out + High Press and bring on fresh attacking subs.';
                      } else if (phase === 'HALFTIME') {
                        tipText =
                          'Half-Time Tip: Check player stamina bars below — any starter under 65% loses match rating rapidly.';
                      }
                      return (
                        <div className="rounded-md bg-[#0D1629] border border-[#1B2D52] px-2.5 py-2 text-[11px] text-slate-300 flex items-start gap-2">
                          <Lightbulb className="w-3.5 h-3.5 text-amber-300 shrink-0 mt-0.5" />
                          <span className="leading-snug">{tipText}</span>
                        </div>
                      );
                    })()}

                    {!videoPossBoost && phase !== 'FULLTIME' && (
                      <button
                        type="button"
                        onClick={() => {
                          setPaused(true);
                          setVideoModalOpen(true);
                        }}
                        className="w-full py-1.5 px-3 rounded-md bg-amber-500 text-slate-950 font-semibold text-[11px] hover:bg-amber-400 transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                      >
                        <PlayCircle className="w-3.5 h-3.5" />
                        Watch Video · +5% Possession
                      </button>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Live Mentality */}
          <div className="space-y-2">
            <div className="text-xs font-medium text-slate-300">Mentality (Live Effect)</div>
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-[#0B1117] border border-slate-800">
              {MENTALITY_OPTIONS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  disabled={phase === 'FULLTIME'}
                  onClick={() => setLiveTactics((t) => ({ ...t, mentality: m.id }))}
                  className={`py-2 text-xs font-medium rounded-md transition-colors ${
                    liveTactics.mentality === m.id
                      ? 'bg-emerald-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* Live Pressing */}
          <div className="space-y-2">
            <div className="text-xs font-medium text-slate-300">Pressing Intensity</div>
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-lg bg-[#0B1117] border border-slate-800">
              {PRESSING_OPTIONS.map((pr) => (
                <button
                  key={pr.id}
                  type="button"
                  disabled={phase === 'FULLTIME'}
                  onClick={() => setLiveTactics((t) => ({ ...t, pressing: pr.id }))}
                  className={`py-2 text-xs font-medium rounded-md transition-colors ${
                    liveTactics.pressing === pr.id
                      ? 'bg-emerald-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {pr.label}
                </button>
              ))}
            </div>
          </div>

          {/* Mid-Match Substitutions */}
          <div className="space-y-3 border-t border-slate-800 pt-4">
            <div className="flex items-center justify-between">
              <div className="text-xs font-semibold text-white flex items-center gap-1.5">
                <ArrowLeftRight className="w-3.5 h-3.5 text-emerald-400" />
                Live Substitutions
              </div>
              <span className="text-xs font-mono text-slate-400 tabular-nums">
                {subsUsed} / 5 used
              </span>
            </div>

            {subOutId ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-emerald-300">
                  <span>Select replacement for {playerMap.get(subOutId)?.name}:</span>
                  <button
                    type="button"
                    onClick={() => setSubOutId(null)}
                    className="text-slate-400 hover:text-white"
                  >
                    Cancel
                  </button>
                </div>
                <div className="space-y-1.5 max-h-[210px] overflow-y-auto">
                  {benchIds.map((bid) => {
                    const p = playerMap.get(bid);
                    if (!p) return null;
                    return (
                      <button
                        key={bid}
                        type="button"
                        onClick={() => handleMakeSubstitution(bid)}
                        className="w-full p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/40 hover:bg-emerald-500/20 flex items-center justify-between text-left transition-colors"
                      >
                        <div>
                          <div className="text-xs font-semibold text-white">
                            {p.position} · {p.name}
                          </div>
                          <div className="text-[11px] font-mono text-emerald-300 tabular-nums">
                            OVR {p.rating} · Fresh {p.stamina}% STA
                          </div>
                        </div>
                        <span className="text-xs font-semibold text-emerald-400">Sub In</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="space-y-1.5 max-h-[240px] overflow-y-auto pr-1">
                {activeXI.map((pid) => {
                  const p = playerMap.get(pid);
                  if (!p) return null;
                  const sta = Math.round(staminaRef.current[pid] ?? p.stamina);
                  return (
                    <div
                      key={pid}
                      className="flex items-center justify-between gap-2 py-1.5 px-2.5 rounded-md bg-[#0B1117] border border-slate-800/80"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="text-xs text-slate-100 font-medium truncate">
                          <span className="font-mono text-emerald-400 mr-1.5">{p.position}</span>
                          {p.name}
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                          <div className="w-20 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className={`h-full ${sta < 55 ? 'bg-rose-400' : sta < 72 ? 'bg-amber-400' : 'bg-emerald-400'}`}
                              style={{ width: `${sta}%` }}
                            />
                          </div>
                          <span className="text-[10px] font-mono text-slate-400 tabular-nums">{sta}%</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={phase === 'FULLTIME' || subsUsed >= 5 || benchIds.length === 0}
                        onClick={() => setSubOutId(pid)}
                        className="px-2.5 py-1 text-[11px] font-medium rounded border border-slate-700 text-slate-200 hover:bg-slate-800 disabled:opacity-35 transition-colors whitespace-nowrap"
                      >
                        Sub Off
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Inline 5-second Sponsor Video for +5% Match Possession Advantage */}
      <SponsorVideoModal
        open={videoModalOpen}
        config={{
          partnerLabel: 'Matchday Broadcast Partner · Tactical Advantage',
          title: 'Live Match Possession Boost (+5%)',
          headlineRunning: 'Command the Midfield.',
          headlineDone: '+5% Possession Unlocked',
          descRunning:
            'Watch this short partner spot to unlock +5% extra ball possession for the remainder of the match.',
          descDone:
            'Your touchline analysts have relayed live passing lanes — claim +5% possession now.',
          claimLabel: 'Activate +5% Possession',
          image: ASSETS.campusAerial,
        }}
        onClose={() => setVideoModalOpen(false)}
        onClaimReward={() => {
          setVideoPossBoost(true);
          setVideoModalOpen(false);
          soundEngine.playAchievement();
          setEvents((prev) => [
            {
              minute: Math.max(1, minute),
              type: 'kickoff',
              teamId: userClub.id,
              text: `Tactical Video Boost activated! ${userClub.name} gain +5% ball possession control.`,
            },
            ...prev,
          ]);
        }}
      />
    </div>
  );
};
