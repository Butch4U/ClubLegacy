import {
  Club,
  Player,
  TrainingCategory,
  TrainingDrill,
  TrainingPackage,
} from '../types/game';

export const DEFAULT_TEAM_READINESS = 55;

export function getClubReadiness(club: Club): number {
  if (typeof club.teamReadiness !== 'number' || Number.isNaN(club.teamReadiness)) {
    return DEFAULT_TEAM_READINESS;
  }
  return Math.min(100, Math.max(0, Math.round(club.teamReadiness)));
}

export function getSquadAverageSharpness(club: Club): number {
  const starters = club.startingIds
    .map((id) => club.squad.find((p) => p.id === id))
    .filter((p): p is Player => Boolean(p));
  const pool = starters.length > 0 ? starters : club.squad;
  if (pool.length === 0) return 2.0;
  const avg = pool.reduce((sum, p) => sum + (p.sharpness ?? 2), 0) / pool.length;
  return Number(avg.toFixed(1));
}

export const TRAINING_CATEGORIES: { id: TrainingCategory; label: string; shortLabel: string }[] = [
  { id: 'attack', label: 'Attack', shortLabel: 'Attack' },
  { id: 'defense', label: 'Defense', shortLabel: 'Defense' },
  { id: 'possession', label: 'Possession', shortLabel: 'Possession' },
  { id: 'physical', label: 'Physical & Mental', shortLabel: 'Physical' },
  { id: 'tactical', label: 'Tactical & Recovery', shortLabel: 'Tactical' },
];

export const TRAINING_DRILLS: TrainingDrill[] = [
  // ===================== ATTACK (6) =====================
  {
    id: 'one_on_one_finishing',
    name: '1-on-1 Finishing',
    category: 'attack',
    intensity: 'Easy',
    staminaDelta: -2.5,
    baseXp: 4,
    focus: 'attack',
    readinessGain: 2,
    sharpnessGain: 0.16,
    targetPositions: ['FWD', 'MID', 'GK'],
    attributes: ['Anticipation', 'Rushing Out', 'Tackling', 'Finishing', 'Dribbling'],
    diagram: 'finishing',
    summary: 'Direct striker vs goalkeeper duels sharpening composure in front of goal.',
  },
  {
    id: 'pass_go_shoot',
    name: 'Pass, Go and Shoot!',
    category: 'attack',
    intensity: 'Easy',
    staminaDelta: -2.5,
    baseXp: 4,
    focus: 'attack',
    readinessGain: 2,
    sharpnessGain: 0.16,
    targetPositions: ['FWD', 'MID'],
    attributes: ['Passing', 'Speed', 'Anticipation', 'Shooting'],
    diagram: 'passing',
    summary: 'Quick wall-pass combinations into one-touch strikes at the edge of the box.',
  },
  {
    id: 'shooting_technique',
    name: 'Shooting Technique',
    category: 'attack',
    intensity: 'Medium',
    staminaDelta: -4,
    baseXp: 6,
    focus: 'attack',
    readinessGain: 2.5,
    sharpnessGain: 0.2,
    targetPositions: ['FWD', 'MID', 'GK'],
    attributes: ['Shooting', 'Strength', 'Agility', 'Finishing', 'Reflexes'],
    diagram: 'finishing',
    summary: 'Half-volleys, curled strikes, and driven finishes from varied angles.',
  },
  {
    id: 'wing_play',
    name: 'Wing Play',
    category: 'attack',
    intensity: 'Hard',
    staminaDelta: -5.5,
    baseXp: 8,
    focus: 'attack',
    readinessGain: 3.5,
    sharpnessGain: 0.24,
    targetPositions: ['FWD', 'MID', 'DEF'],
    attributes: ['Shooting', 'Punching', 'Heading', 'Crossing', 'Finishing'],
    diagram: 'wings',
    summary: 'Overlapping wide runs, whipped crosses, and back-post aerial finishes.',
  },
  {
    id: 'fast_counter_attacks',
    name: 'Fast Counter-Attacks',
    category: 'attack',
    intensity: 'Very Hard',
    staminaDelta: -7,
    baseXp: 10,
    focus: 'attack',
    readinessGain: 4,
    sharpnessGain: 0.28,
    targetPositions: ['FWD', 'MID'],
    attributes: ['Communication', 'Passing', 'Creativity', 'Crossing', 'Finishing'],
    diagram: 'counter',
    summary: 'Explosive 4-second vertical transitions from defensive turnover to shot.',
  },
  {
    id: 'set_piece_routines',
    name: 'Set-Piece Routines',
    category: 'attack',
    intensity: 'Medium',
    staminaDelta: -3.5,
    baseXp: 5.5,
    focus: 'attack',
    readinessGain: 2.5,
    sharpnessGain: 0.18,
    targetPositions: ['FWD', 'MID', 'DEF'],
    attributes: ['Crossing', 'Heading', 'Positioning', 'Finishing'],
    diagram: 'wings',
    summary: 'Rehearsed near-post corners, free-kick deliveries, and second-ball runs.',
  },

  // ===================== DEFENSE (6) =====================
  {
    id: 'video_analysis',
    name: 'Video Analysis',
    category: 'defense',
    intensity: 'Very Easy',
    staminaDelta: -1.5,
    baseXp: 3,
    focus: 'defense',
    readinessGain: 2,
    sharpnessGain: 0.14,
    targetPositions: ['GK', 'DEF', 'MID', 'FWD'],
    attributes: ['Positioning', 'Bravery', 'Communication', 'Creativity'],
    diagram: 'video',
    summary: 'Tactical film review exposing opponent passing lanes and pressing triggers.',
  },
  {
    id: 'use_your_head',
    name: 'Use Your Head',
    category: 'defense',
    intensity: 'Easy',
    staminaDelta: -2.5,
    baseXp: 4,
    focus: 'defense',
    readinessGain: 2,
    sharpnessGain: 0.16,
    targetPositions: ['DEF', 'MID', 'FWD'],
    attributes: ['Passing', 'Positioning', 'Heading', 'Creativity'],
    diagram: 'header',
    summary: 'Aerial duels and cushioned defensive clearances under pressure.',
  },
  {
    id: 'stop_the_attacker',
    name: 'Stop the Attacker',
    category: 'defense',
    intensity: 'Medium',
    staminaDelta: -4,
    baseXp: 6,
    focus: 'defense',
    readinessGain: 3,
    sharpnessGain: 0.2,
    targetPositions: ['DEF', 'MID'],
    attributes: ['Bravery', 'Strength', 'Tackling', 'Marking', 'Dribbling'],
    diagram: 'tackle',
    summary: '1v1 defensive jockeying, body positioning, and clean recovery tackles.',
  },
  {
    id: 'press_the_play',
    name: 'Press the Play',
    category: 'defense',
    intensity: 'Hard',
    staminaDelta: -5.5,
    baseXp: 8,
    focus: 'defense',
    readinessGain: 3.5,
    sharpnessGain: 0.24,
    targetPositions: ['DEF', 'MID', 'FWD'],
    attributes: ['Bravery', 'Tackling', 'Positioning', 'Marking', 'Aggression'],
    diagram: 'press',
    summary: 'Coordinated pressing traps forcing opponents wide and winning high turnovers.',
  },
  {
    id: 'goalkeeper_training',
    name: 'Goalkeeper Training',
    category: 'defense',
    intensity: 'Hard',
    staminaDelta: -5,
    baseXp: 8.5,
    focus: 'defense',
    readinessGain: 3,
    sharpnessGain: 0.22,
    targetPositions: ['GK', 'DEF'],
    attributes: ['Kicking', 'Throwing', 'Aerial Reach', 'Agility', 'Reflexes'],
    diagram: 'gk',
    summary: 'Rapid-fire shot stopping, claiming high crosses, and fast counter distribution.',
  },
  {
    id: 'defend_crosses',
    name: 'Defend Crosses & Low Block',
    category: 'defense',
    intensity: 'Medium',
    staminaDelta: -4,
    baseXp: 6,
    focus: 'defense',
    readinessGain: 3,
    sharpnessGain: 0.2,
    targetPositions: ['GK', 'DEF', 'MID'],
    attributes: ['Marking', 'Heading', 'Positioning', 'Bravery', 'Aerial Reach'],
    diagram: 'tackle',
    summary: 'Compact penalty-box zonal marking and synchronized offside line stepping.',
  },

  // ===================== POSSESSION (6) =====================
  {
    id: 'ball_control',
    name: 'Ball Control',
    category: 'possession',
    intensity: 'Very Easy',
    staminaDelta: -1.5,
    baseXp: 3,
    focus: 'possession',
    readinessGain: 2,
    sharpnessGain: 0.14,
    targetPositions: ['MID', 'FWD', 'DEF'],
    attributes: ['Concentration', 'Dribbling', 'Heading', 'Creativity'],
    diagram: 'rondo',
    summary: 'Close first-touch drills under tight spatial constraints.',
  },
  {
    id: 'piggy_in_the_middle',
    name: 'Piggy in the Middle (Rondo)',
    category: 'possession',
    intensity: 'Easy',
    staminaDelta: -2.5,
    baseXp: 4.5,
    focus: 'possession',
    readinessGain: 2.5,
    sharpnessGain: 0.18,
    targetPositions: ['MID', 'DEF', 'FWD'],
    attributes: ['Fitness', 'Passing', 'Tackling', 'Positioning', 'Aggression'],
    diagram: 'rondo',
    summary: 'Classic 6v2 rondo building press-resistance and instant passing angles.',
  },
  {
    id: 'rapid_side_switch',
    name: 'Rapid Side Switch',
    category: 'possession',
    intensity: 'Medium',
    staminaDelta: -4,
    baseXp: 6,
    focus: 'possession',
    readinessGain: 3,
    sharpnessGain: 0.2,
    targetPositions: ['MID', 'DEF', 'FWD'],
    attributes: ['Communication', 'Positioning', 'Speed', 'Passing', 'Creativity', 'Crossing'],
    diagram: 'switch',
    summary: 'Diagonal long balls shifting play rapidly from congested flanks to open space.',
  },
  {
    id: 'contact_play',
    name: 'Contact Play',
    category: 'possession',
    intensity: 'Medium',
    staminaDelta: -4,
    baseXp: 6,
    focus: 'possession',
    readinessGain: 2.5,
    sharpnessGain: 0.2,
    targetPositions: ['MID', 'DEF', 'FWD'],
    attributes: ['Bravery', 'Strength', 'Marking', 'Aggression', 'Dribbling'],
    diagram: 'tackle',
    summary: 'Shielding possession under physical challenges in central midfield.',
  },
  {
    id: 'passes_before_shot',
    name: 'Passes Before Shot',
    category: 'possession',
    intensity: 'Hard',
    staminaDelta: -5.5,
    baseXp: 8,
    focus: 'possession',
    readinessGain: 3.5,
    sharpnessGain: 0.24,
    targetPositions: ['MID', 'FWD'],
    attributes: ['Anticipation', 'Passing', 'Creativity', 'Positioning', 'Finishing'],
    diagram: 'passing',
    summary: 'High-tempo 8-pass sequences unlocking deep blocks before a killer finish.',
  },
  {
    id: 'one_touch_tiki_taka',
    name: 'One-Touch Tiki-Taka',
    category: 'possession',
    intensity: 'Very Hard',
    staminaDelta: -6.5,
    baseXp: 9.5,
    focus: 'possession',
    readinessGain: 4,
    sharpnessGain: 0.28,
    targetPositions: ['MID', 'FWD', 'DEF'],
    attributes: ['Passing', 'Creativity', 'Concentration', 'Agility', 'Positioning'],
    diagram: 'rondo',
    summary: 'Relentless triangular one-touch circulation designed to suffocate opponents.',
  },

  // ===================== PHYSICAL & MENTAL (6) =====================
  {
    id: 'warm_up',
    name: 'Warm-Up',
    category: 'physical',
    intensity: 'Very Easy',
    staminaDelta: -1.5,
    baseXp: 3,
    focus: 'physical',
    readinessGain: 2,
    sharpnessGain: 0.14,
    targetPositions: ['GK', 'DEF', 'MID', 'FWD'],
    attributes: ['Fitness', 'Reflexes', 'Heading', 'Aggression'],
    diagram: 'ladder',
    summary: 'Dynamic mobility, light activation, and match-readiness priming.',
  },
  {
    id: 'stretch',
    name: 'Stretch & Mobility',
    category: 'physical',
    intensity: 'Easy',
    staminaDelta: -2,
    baseXp: 3.5,
    focus: 'physical',
    readinessGain: 2,
    sharpnessGain: 0.15,
    targetPositions: ['GK', 'DEF', 'MID', 'FWD'],
    attributes: ['Fitness', 'Agility', 'Strength', 'Speed'],
    diagram: 'ladder',
    summary: 'Joint range-of-motion and muscular elasticity to reduce late-game fatigue.',
  },
  {
    id: 'carioca_ladders',
    name: 'Carioca with Ladders',
    category: 'physical',
    intensity: 'Easy',
    staminaDelta: -2.5,
    baseXp: 4.5,
    focus: 'physical',
    readinessGain: 2.5,
    sharpnessGain: 0.17,
    targetPositions: ['DEF', 'MID', 'FWD'],
    attributes: ['Agility', 'Concentration', 'Speed', 'Aggression'],
    diagram: 'ladder',
    summary: 'Quick-feet agility ladders honing balance, acceleration, and lateral change of direction.',
  },
  {
    id: 'long_run',
    name: 'Long Run',
    category: 'physical',
    intensity: 'Medium',
    staminaDelta: -4,
    baseXp: 6,
    focus: 'physical',
    readinessGain: 3,
    sharpnessGain: 0.18,
    targetPositions: ['DEF', 'MID', 'FWD'],
    attributes: ['Concentration', 'Fitness', 'Speed'],
    diagram: 'sprint',
    summary: 'Aerobic base endurance building 90-minute match longevity across the squad.',
  },
  {
    id: 'shuttle_runs',
    name: 'Shuttle Runs',
    category: 'physical',
    intensity: 'Hard',
    staminaDelta: -5.5,
    baseXp: 8,
    focus: 'physical',
    readinessGain: 3.5,
    sharpnessGain: 0.22,
    targetPositions: ['DEF', 'MID', 'FWD'],
    attributes: ['Agility', 'Strength', 'Speed', 'Bravery'],
    diagram: 'sprint',
    summary: 'Repeated anaerobic bursts simulating high-intensity counter-pressing waves.',
  },
  {
    id: 'hiit_sprints',
    name: 'High-Intensity Sprints',
    category: 'physical',
    intensity: 'Very Hard',
    staminaDelta: -7,
    baseXp: 9.5,
    focus: 'physical',
    readinessGain: 4,
    sharpnessGain: 0.26,
    targetPositions: ['FWD', 'MID', 'DEF'],
    attributes: ['Speed', 'Fitness', 'Strength', 'Aggression'],
    diagram: 'sprint',
    summary: 'Max-velocity 40m intervals pushing explosive pace and recovery speed.',
  },

  // ===================== TACTICAL & RECOVERY (4) =====================
  {
    id: 'shadow_play_11v11',
    name: '11v11 Shadow Play',
    category: 'tactical',
    intensity: 'Medium',
    staminaDelta: -3.5,
    baseXp: 5.5,
    focus: 'balanced',
    readinessGain: 3.5,
    sharpnessGain: 0.26,
    targetPositions: ['GK', 'DEF', 'MID', 'FWD'],
    attributes: ['Positioning', 'Communication', 'Passing', 'Teamwork'],
    diagram: 'tactical',
    summary: 'Full-pitch tactical rehearsal synchronizing attack, midfield, and defensive lines.',
  },
  {
    id: 'tactical_walkthrough',
    name: 'Tactical Shape Walkthrough',
    category: 'tactical',
    intensity: 'Very Easy',
    staminaDelta: -1.5,
    baseXp: 3,
    focus: 'balanced',
    readinessGain: 2.5,
    sharpnessGain: 0.18,
    targetPositions: ['GK', 'DEF', 'MID', 'FWD'],
    attributes: ['Positioning', 'Communication', 'Concentration'],
    diagram: 'video',
    summary: 'Low-fatigue formation briefing tightening distances between every unit.',
  },
  {
    id: 'transition_overload',
    name: 'Transition Overload',
    category: 'tactical',
    intensity: 'Hard',
    staminaDelta: -5,
    baseXp: 7.5,
    focus: 'balanced',
    readinessGain: 4,
    sharpnessGain: 0.28,
    targetPositions: ['DEF', 'MID', 'FWD'],
    attributes: ['Anticipation', 'Speed', 'Pressing', 'Creativity'],
    diagram: 'counter',
    summary: 'Rapid attack-to-defense and defense-to-attack phase shifts under match tempo.',
  },
  {
    id: 'cryo_active_physio',
    name: 'Cryo & Active Physio',
    category: 'tactical',
    intensity: 'Recovery',
    staminaDelta: 6,
    baseXp: 1.5,
    focus: 'balanced',
    readinessGain: 1.5,
    sharpnessGain: 0.1,
    targetPositions: ['GK', 'DEF', 'MID', 'FWD'],
    attributes: ['Fitness', 'Morale', 'Recovery'],
    diagram: 'physio',
    summary: 'Ice baths, massage, and light stretching that restore +6% stamina and offset session fatigue.',
  },
];

export const DRILL_MAP: Record<string, TrainingDrill> = Object.fromEntries(
  TRAINING_DRILLS.map((d) => [d.id, d])
);

// 5 Curated Focused Training Packages
export const TRAINING_PACKAGES: TrainingPackage[] = [
  {
    id: 'blitz_attack',
    name: 'Blitz Attack',
    tagline: 'Direct Counter & Clinical Finishing',
    focusLabel: 'Attack Focus',
    focus: 'attack',
    drillIds: [
      'fast_counter_attacks',
      'wing_play',
      'shooting_technique',
      'passes_before_shot',
      'pass_go_shoot',
      'one_on_one_finishing',
    ],
    recommendedGroup: 'attackers',
    description:
      'High-impact final-third package built around fast counter-attacks, overlapping wing play, and lethal finishing.',
  },
  {
    id: 'iron_defense',
    name: 'Iron Defense',
    tagline: 'Unbreakable Block & Clean Sheets',
    focusLabel: 'Defense Focus',
    focus: 'defense',
    drillIds: [
      'press_the_play',
      'stop_the_attacker',
      'defend_crosses',
      'goalkeeper_training',
      'use_your_head',
      'video_analysis',
    ],
    recommendedGroup: 'defenders',
    description:
      'Disciplined defensive wall focusing on 1v1 tackling, aerial dominance, pressing traps, and shot-stopping.',
  },
  {
    id: 'total_possession',
    name: 'Total Possession',
    tagline: 'One-Touch Rondo & Tempo Control',
    focusLabel: 'Possession Focus',
    focus: 'possession',
    drillIds: [
      'one_touch_tiki_taka',
      'passes_before_shot',
      'rapid_side_switch',
      'contact_play',
      'piggy_in_the_middle',
      'ball_control',
    ],
    recommendedGroup: 'midfielders',
    description:
      'Press-resistant passing triangles, rapid flank switches, and calm midfield domination under pressure.',
  },
  {
    id: 'relentless_press',
    name: 'Relentless Press',
    tagline: 'Peak Conditioning & 90-Min Engine',
    focusLabel: 'Condition Focus',
    focus: 'physical',
    drillIds: [
      'hiit_sprints',
      'shuttle_runs',
      'long_run',
      'press_the_play',
      'carioca_ladders',
      'stretch',
    ],
    recommendedGroup: 'fit_squad',
    description:
      'Demanding athletic camp elevating squad speed, endurance, and high-press intensity for full 90-minute control.',
  },
  {
    id: 'matchday_prep',
    name: 'Matchday Sharpness',
    tagline: 'Low-Fatigue Tactical Polish',
    focusLabel: 'Balanced Match Prep',
    focus: 'balanced',
    drillIds: [
      'warm_up',
      'video_analysis',
      'ball_control',
      'pass_go_shoot',
      'tactical_walkthrough',
      'cryo_active_physio',
    ],
    recommendedGroup: 'starting_xi',
    description:
      'Smart pre-match tune-up raising team readiness and match sharpness with minimal stamina drain.',
  },
];

export const QUICK_TRAINING_PRESETS: Record<
  'easy' | 'medium' | 'hard',
  { label: string; subtitle: string; drillIds: string[] }
> = {
  easy: {
    label: 'Easy',
    subtitle: 'Low fatigue · Light sharpness',
    drillIds: [
      'warm_up',
      'video_analysis',
      'ball_control',
      'pass_go_shoot',
      'stretch',
      'cryo_active_physio',
    ],
  },
  medium: {
    label: 'Medium',
    subtitle: 'Balanced XP & Readiness',
    drillIds: [
      'shooting_technique',
      'stop_the_attacker',
      'rapid_side_switch',
      'long_run',
      'shadow_play_11v11',
      'piggy_in_the_middle',
    ],
  },
  hard: {
    label: 'Hard',
    subtitle: 'Maximum XP & Sharpness gain',
    drillIds: [
      'fast_counter_attacks',
      'press_the_play',
      'one_touch_tiki_taka',
      'shuttle_runs',
      'transition_overload',
      'wing_play',
    ],
  },
};

export interface SessionEstimate {
  netStaminaDelta: number;
  estimatedAvgXp: number;
  readinessGain: number;
  sharpnessGain: number;
  varietyBonus: boolean;
}

export function selectRecommendedPlayers(
  club: Club,
  group: TrainingPackage['recommendedGroup']
): string[] {
  const fit = (p: Player) => p.injuredMatches === 0 && p.stamina >= 42;
  const squad = club.squad.filter(fit);

  if (group === 'starting_xi') {
    const starters = club.startingIds.filter((id) => squad.some((p) => p.id === id));
    return starters.length >= 4 ? starters : squad.slice(0, 11).map((p) => p.id);
  }
  if (group === 'attackers') {
    const pool = squad.filter((p) => p.position === 'FWD' || p.position === 'MID');
    return pool.length >= 4 ? pool.slice(0, 10).map((p) => p.id) : squad.slice(0, 8).map((p) => p.id);
  }
  if (group === 'defenders') {
    const pool = squad.filter((p) => p.position === 'DEF' || p.position === 'GK' || p.position === 'MID');
    return pool.length >= 4 ? pool.slice(0, 10).map((p) => p.id) : squad.slice(0, 8).map((p) => p.id);
  }
  if (group === 'midfielders') {
    const pool = squad.filter((p) => p.position === 'MID' || p.position === 'FWD' || p.position === 'DEF');
    return pool.length >= 4 ? pool.slice(0, 10).map((p) => p.id) : squad.slice(0, 8).map((p) => p.id);
  }
  const wellRested = squad.filter((p) => p.stamina >= 68);
  const chosen = wellRested.length >= 8 ? wellRested : squad;
  return chosen.map((p) => p.id);
}

export function estimateSessionImpact(
  drillIds: string[],
  selectedPlayers: Player[],
  trainingLevel: number,
  useMatchdayCoach: boolean
): SessionEstimate {
  const drills = drillIds.map((id) => DRILL_MAP[id]).filter(Boolean);
  if (drills.length === 0 || selectedPlayers.length === 0) {
    return {
      netStaminaDelta: 0,
      estimatedAvgXp: 0,
      readinessGain: 0,
      sharpnessGain: 0,
      varietyBonus: false,
    };
  }

  const netStaminaDelta =
    Math.round(drills.reduce((sum, d) => sum + d.staminaDelta, 0) * 10) / 10;

  const uniqueDrills = new Set(drills.map((d) => d.id)).size;
  const varietyBonus = uniqueDrills >= 4;
  const varietyMult = varietyBonus ? 1.15 : 1.0;
  const coachMult = useMatchdayCoach ? 1.75 : 1.0;
  const facilityMult = 1 + trainingLevel * 0.1;

  // Squad participation scale: training at least 6 players yields full team readiness lift
  const squadScale = Math.min(1, Math.max(0.35, selectedPlayers.length / 8));

  const rawReadiness = drills.reduce((sum, d) => sum + d.readinessGain, 0);
  const readinessGain = Math.min(
    35,
    Math.max(1, Math.round(rawReadiness * squadScale * varietyMult * coachMult))
  );

  const rawSharpness = drills.reduce((sum, d) => sum + d.sharpnessGain, 0);
  const sharpnessGain = Number(
    Math.min(2.5, rawSharpness * varietyMult * (useMatchdayCoach ? 1.4 : 1.0)).toFixed(1)
  );

  const xpSum = selectedPlayers.reduce((sum, p) => {
    const playerXp = drills.reduce((ds, d) => {
      const posFit = d.targetPositions.includes(p.position) ? 1.15 : 0.7;
      return ds + d.baseXp * posFit;
    }, 0);
    return sum + playerXp * facilityMult;
  }, 0);

  return {
    netStaminaDelta,
    estimatedAvgXp: Math.round(xpSum / Math.max(1, selectedPlayers.length)),
    readinessGain,
    sharpnessGain,
    varietyBonus,
  };
}
