import {
  Club,
  DefenderLineTactic,
  ForwardLineTactic,
  MidfieldLineTactic,
  Player,
  PlayerSkills,
  Tactics,
} from '../types/game';

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function seededRange(seed: number, salt: number, min: number, max: number): number {
  const n = Math.abs(Math.imul(seed ^ (salt * 2654435761), 1597334677)) % 10000;
  return min + Math.floor((n / 10000) * (max - min + 1));
}

function clampStat(val: number): number {
  return Math.min(97, Math.max(38, Math.round(val)));
}

export function getResolvedLineTactics(tactics: Tactics): {
  forwardLine: ForwardLineTactic;
  midfieldLine: MidfieldLineTactic;
  defenderLine: DefenderLineTactic;
} {
  return {
    forwardLine:
      tactics.forwardLine ??
      (tactics.mentality === 'defensive'
        ? 'drop_deep'
        : tactics.mentality === 'balanced'
        ? 'support_midfield'
        : 'attack_only'),
    midfieldLine:
      tactics.midfieldLine ??
      (tactics.mentality === 'defensive'
        ? 'protect_defence'
        : tactics.mentality === 'attacking' || tactics.mentality === 'all_out'
        ? 'push_forward'
        : 'stay_in_position'),
    defenderLine:
      tactics.defenderLine ??
      (tactics.mentality === 'all_out' || tactics.mentality === 'attacking'
        ? 'attacking_fullbacks'
        : tactics.mentality === 'balanced'
        ? 'support_midfield'
        : 'defend_deep'),
  };
}

export const LINE_TACTIC_LABELS = {
  forwardLine: {
    attack_only: 'Attack Only',
    support_midfield: 'Support Midfield',
    drop_deep: 'Drop Deep',
  },
  midfieldLine: {
    push_forward: 'Push Forward',
    stay_in_position: 'Stay in Position',
    protect_defence: 'Protect the Defence',
  },
  defenderLine: {
    attacking_fullbacks: 'Attacking Full-Backs',
    support_midfield: 'Support Midfield',
    defend_deep: 'Defend Deep',
  },
} as const;

export interface PlayerScoutProfile {
  skills: PlayerSkills;
  preferredFoot: 'Right' | 'Left' | 'Both';
  weakFootRating: number; // 1 to 5
  scoringZoneLabel: 'Inside the Box' | 'Outside the Box' | 'Aerial & Set-Pieces' | 'Balanced';
  insideBoxPct: number;
  outsideBoxPct: number;
  strengths: string[];
  weaknesses: string[];
}

export function getPlayerScoutProfile(player: Player): PlayerScoutProfile {
  const seed = hashString(`${player.id}_${player.name}`);
  const r = player.rating;

  let skills: PlayerSkills;
  if (player.skills) {
    skills = player.skills;
  } else if (player.position === 'GK') {
    skills = {
      pace: clampStat(r - 22 + seededRange(seed, 1, -6, 8)),
      shooting: clampStat(r - 28 + seededRange(seed, 2, -6, 10)),
      passing: clampStat(r - 8 + seededRange(seed, 3, -7, 9)),
      dribbling: clampStat(r - 14 + seededRange(seed, 4, -6, 7)),
      defending: clampStat(r + 3 + seededRange(seed, 5, -4, 6)),
      physical: clampStat(r - 2 + seededRange(seed, 6, -6, 8)),
    };
  } else if (player.position === 'DEF') {
    skills = {
      pace: clampStat(r - 5 + seededRange(seed, 1, -13, 10)),
      shooting: clampStat(r - 19 + seededRange(seed, 2, -8, 10)),
      passing: clampStat(r - 6 + seededRange(seed, 3, -7, 9)),
      dribbling: clampStat(r - 10 + seededRange(seed, 4, -7, 8)),
      defending: clampStat(r + 4 + seededRange(seed, 5, -4, 6)),
      physical: clampStat(r + 3 + seededRange(seed, 6, -8, 7)),
    };
  } else if (player.position === 'MID') {
    skills = {
      pace: clampStat(r - 2 + seededRange(seed, 1, -11, 10)),
      shooting: clampStat(r - 4 + seededRange(seed, 2, -9, 11)),
      passing: clampStat(r + 4 + seededRange(seed, 3, -4, 6)),
      dribbling: clampStat(r + 2 + seededRange(seed, 4, -6, 7)),
      defending: clampStat(r - 6 + seededRange(seed, 5, -10, 11)),
      physical: clampStat(r - 3 + seededRange(seed, 6, -9, 8)),
    };
  } else {
    skills = {
      pace: clampStat(r + 2 + seededRange(seed, 1, -12, 9)),
      shooting: clampStat(r + 4 + seededRange(seed, 2, -4, 6)),
      passing: clampStat(r - 6 + seededRange(seed, 3, -7, 8)),
      dribbling: clampStat(r + 2 + seededRange(seed, 4, -6, 8)),
      defending: clampStat(r - 25 + seededRange(seed, 5, -8, 8)),
      physical: clampStat(r - 2 + seededRange(seed, 6, -10, 9)),
    };
  }

  const footRoll = seededRange(seed, 11, 1, 100);
  const preferredFoot: 'Right' | 'Left' | 'Both' =
    player.preferredFoot ?? (footRoll <= 64 ? 'Right' : footRoll <= 88 ? 'Left' : 'Both');

  const weakFootRating =
    preferredFoot === 'Both' ? 5 : seededRange(seed, 12, 1, 4);

  // Scoring profile
  const zoneRoll = seededRange(seed, 13, 1, 100);
  let scoringZoneLabel: PlayerScoutProfile['scoringZoneLabel'] = 'Balanced';
  let insideBoxPct = 64;
  let outsideBoxPct = 36;

  if (player.position === 'FWD') {
    if (zoneRoll < 48) {
      scoringZoneLabel = 'Inside the Box';
      insideBoxPct = seededRange(seed, 14, 72, 86);
      outsideBoxPct = 100 - insideBoxPct;
    } else if (zoneRoll < 74) {
      scoringZoneLabel = 'Outside the Box';
      outsideBoxPct = seededRange(seed, 15, 52, 68);
      insideBoxPct = 100 - outsideBoxPct;
    } else {
      scoringZoneLabel = 'Aerial & Set-Pieces';
      insideBoxPct = seededRange(seed, 16, 78, 90);
      outsideBoxPct = 100 - insideBoxPct;
    }
  } else if (player.position === 'MID') {
    if (zoneRoll < 56) {
      scoringZoneLabel = 'Outside the Box';
      outsideBoxPct = seededRange(seed, 17, 56, 74);
      insideBoxPct = 100 - outsideBoxPct;
    } else {
      scoringZoneLabel = 'Inside the Box';
      insideBoxPct = seededRange(seed, 18, 60, 74);
      outsideBoxPct = 100 - insideBoxPct;
    }
  } else {
    scoringZoneLabel = 'Aerial & Set-Pieces';
    insideBoxPct = 82;
    outsideBoxPct = 18;
  }

  // Strengths
  const strengths: string[] = [];
  if (skills.pace >= 78) strengths.push(`Explosive pace (${skills.pace})`);
  if (skills.shooting >= 78 && player.position !== 'GK') {
    strengths.push(
      scoringZoneLabel === 'Outside the Box'
        ? `Lethal long-range shooter (${outsideBoxPct}% outside box)`
        : `Clinical inside-the-box finisher (${insideBoxPct}% inside box)`
    );
  }
  if (skills.passing >= 78) strengths.push(`Line-breaking vision (${skills.passing} PAS)`);
  if (skills.dribbling >= 78) strengths.push(`Tight-space dribbler (${skills.dribbling} DRI)`);
  if (skills.defending >= 78) strengths.push(`Composed tackler & marker (${skills.defending} DEF)`);
  if (skills.physical >= 78) strengths.push(`Dominant in physical & aerial duels (${skills.physical} PHY)`);
  if (preferredFoot === 'Both') strengths.push('Two-footed — shoots cleanly off either side');
  if (strengths.length === 0) {
    strengths.push(`Reliable squad contributor (${player.rating} OVR)`);
  }

  // Actionable Weaknesses (specific to user's brief: slow, one-footed right/left, box vs long shots, aerial, stamina)
  const weaknesses: string[] = [];
  if (player.position !== 'GK' && skills.pace <= 68) {
    weaknesses.push(
      `Slow recovery speed (${skills.pace} PAC) — exploit space in behind with fast runs`
    );
  }
  if (preferredFoot === 'Right' && weakFootRating <= 2) {
    weaknesses.push(
      `Strictly right-footed (${weakFootRating}★ weak foot) — show him onto his left side to kill shooting angles`
    );
  } else if (preferredFoot === 'Left' && weakFootRating <= 2) {
    weaknesses.push(
      `Strictly left-footed (${weakFootRating}★ weak foot) — force him wide onto his weaker right foot`
    );
  }
  if (player.position === 'FWD' || player.position === 'MID') {
    if (scoringZoneLabel === 'Inside the Box') {
      weaknesses.push(
        `Scores ${insideBoxPct}% inside the penalty box — drop deep & block cutbacks to neutralize`
      );
    } else if (scoringZoneLabel === 'Outside the Box') {
      weaknesses.push(
        `Relies on shots from outside the box (${outsideBoxPct}%) — press quickly at 25 yards`
      );
    }
  }
  if (skills.physical <= 66 && player.position !== 'GK') {
    weaknesses.push(
      `Lightweight in physical & aerial battles (${skills.physical} PHY) — target with crosses & contact`
    );
  }
  if (player.position === 'DEF' && skills.passing <= 66) {
    weaknesses.push(
      `Shaky under pressure on the ball (${skills.passing} PAS) — trigger high press when he receives`
    );
  }
  if (player.position === 'GK' && skills.physical <= 72) {
    weaknesses.push(
      `Hesitant claiming high crosses — whip corners and early balls into the 6-yard box`
    );
  }
  if (player.stamina < 76) {
    weaknesses.push(
      `Carrying fatigue (${player.stamina}% STA) — raise match tempo in the second half`
    );
  }
  if (weaknesses.length === 0) {
    weaknesses.push(
      preferredFoot === 'Right'
        ? `Favors cutting onto right foot — double-mark his inside lane`
        : `Tends to drift out of shape under sustained pressing waves`
    );
  }

  return {
    skills,
    preferredFoot,
    weakFootRating,
    scoringZoneLabel,
    insideBoxPct,
    outsideBoxPct,
    strengths: strengths.slice(0, 2),
    weaknesses: weaknesses.slice(0, 3),
  };
}

export interface ClubLineRatings {
  overall: number;
  attack: number;
  midfield: number;
  defense: number;
  goalkeeper: number;
  paceAvg: number;
  physicalAvg: number;
}

export function getClubLineRatings(club: Club): ClubLineRatings {
  const starters = club.startingIds
    .map((id) => club.squad.find((p) => p.id === id))
    .filter((p): p is Player => Boolean(p));
  const pool = starters.length > 0 ? starters : club.squad;

  const avgOf = (list: Player[], fallback: number) =>
    list.length > 0
      ? Math.round(list.reduce((s, p) => s + p.rating, 0) / list.length)
      : fallback;

  const overall = avgOf(pool, 72);
  const attack = avgOf(pool.filter((p) => p.position === 'FWD'), overall);
  const midfield = avgOf(pool.filter((p) => p.position === 'MID'), overall);
  const defense = avgOf(pool.filter((p) => p.position === 'DEF'), overall);
  const goalkeeper = avgOf(pool.filter((p) => p.position === 'GK'), overall);

  const profiles = pool.map((p) => getPlayerScoutProfile(p));
  const paceAvg = Math.round(
    profiles.reduce((s, pr) => s + pr.skills.pace, 0) / Math.max(1, profiles.length)
  );
  const physicalAvg = Math.round(
    profiles.reduce((s, pr) => s + pr.skills.physical, 0) / Math.max(1, profiles.length)
  );

  return { overall, attack, midfield, defense, goalkeeper, paceAvg, physicalAvg };
}

export interface OpponentTacticalDossier {
  clubId: string;
  dangerousSituations: { title: string; sharePct: number; detail: string; counter: string }[];
  scoringZones: { insideBoxPct: number; outsideBoxPct: number; setPiecePct: number };
  attackChannels: { leftPct: number; centerPct: number; rightPct: number };
  keyThreats: { player: Player; profile: PlayerScoutProfile }[];
  vulnerableTargets: { player: Player; profile: PlayerScoutProfile; reason: string }[];
  recommendedCounterTactics: Tactics;
  counterSummary: string[];
}

export function getOpponentTacticalDossier(club: Club): OpponentTacticalDossier {
  const seed = hashString(`${club.id}_${club.tactics.formation}`);
  const starters = club.startingIds
    .map((id) => club.squad.find((p) => p.id === id))
    .filter((p): p is Player => Boolean(p));
  const profiled = starters.map((player) => ({
    player,
    profile: getPlayerScoutProfile(player),
  }));

  const attackers = profiled.filter(
    (x) => x.player.position === 'FWD' || x.player.position === 'MID'
  );
  const defenders = profiled.filter(
    (x) => x.player.position === 'DEF' || x.player.position === 'GK'
  );

  const avgInside =
    attackers.length > 0
      ? Math.round(
          attackers.reduce((s, a) => s + a.profile.insideBoxPct, 0) / attackers.length
        )
      : 62;
  const setPiecePct = seededRange(seed, 21, 14, 24);
  const insideBoxPct = Math.min(72, Math.max(40, Math.round(avgInside * 0.8)));
  const outsideBoxPct = Math.max(12, 100 - insideBoxPct - setPiecePct);

  const rightPct = seededRange(seed, 22, 26, 44);
  const leftPct = seededRange(seed, 23, 24, 38);
  const centerPct = Math.max(18, 100 - rightPct - leftPct);

  const dominantFlank =
    rightPct >= leftPct && rightPct >= centerPct
      ? 'Right Flank'
      : leftPct >= centerPct
      ? 'Left Flank'
      : 'Central Corridor';

  const dangerousSituations: OpponentTacticalDossier['dangerousSituations'] = [];

  if (club.tactics.passing === 'direct' || club.tactics.tempo === 'fast') {
    dangerousSituations.push({
      title: `Fast Counter-Attacks (${dominantFlank})`,
      sharePct: seededRange(seed, 31, 34, 44),
      detail: `${club.name} spring forward immediately after winning possession, overloading the ${dominantFlank.toLowerCase()} before defenses reset.`,
      counter: 'Set Defenders to Defend Deep and avoid committing both full-backs simultaneously.',
    });
  } else {
    dangerousSituations.push({
      title: `Patient Build-Up & Cutbacks (${dominantFlank})`,
      sharePct: seededRange(seed, 32, 32, 42),
      detail: `They circulate cleanly through midfield (${club.tactics.formation}) before sliding low cutbacks into the penalty spot.`,
      counter: 'Use Mid Press with Midfielders set to Protect the Defence.',
    });
  }

  if (outsideBoxPct >= 28) {
    dangerousSituations.push({
      title: 'Long-Range Strikes Outside the Box',
      sharePct: outsideBoxPct,
      detail: `Their midfielders and inverted forwards regularly pull the trigger from 20–26 yards when given space at the edge of the D.`,
      counter: 'Close down shooters early with Mid/High Press and tight central midfielders.',
    });
  } else {
    dangerousSituations.push({
      title: 'Penalty-Box Poaching & Near-Post Runs',
      sharePct: insideBoxPct,
      detail: `${insideBoxPct}% of their goals come from inside the 18-yard box via first-time finishes and cutbacks.`,
      counter: 'Keep defensive shape compact and assign a holding midfielder to screen the box.',
    });
  }

  dangerousSituations.push({
    title:
      club.tactics.pressing === 'high'
        ? 'High-Press Turnovers in Your Own Third'
        : 'Aerial Set-Pieces & Second Balls',
    sharePct: club.tactics.pressing === 'high' ? 24 : setPiecePct,
    detail:
      club.tactics.pressing === 'high'
        ? `Aggressive pressing traps target slow passes out from the back, creating instant 1v1 chances.`
        : `Tall center-backs attack corners and wide free-kicks aggressively at the back post.`,
    counter:
      club.tactics.pressing === 'high'
        ? 'Switch to Direct passing and fast wide outlets to bypass their first pressing wave.'
        : 'Avoid needless fouls near the flanks and start your strongest aerial defenders.',
  });

  const keyThreats = [...attackers]
    .sort((a, b) => b.player.rating - a.player.rating)
    .slice(0, 3);

  const vulnerableTargets = [...defenders, ...attackers]
    .sort(
      (a, b) =>
        a.profile.skills.pace +
        a.player.stamina * 0.5 -
        (b.profile.skills.pace + b.player.stamina * 0.5)
    )
    .slice(0, 3)
    .map((item) => ({
      ...item,
      reason: item.profile.weaknesses[0],
    }));

  // Build smart counter-tactic recommendation
  const recommendedCounterTactics: Tactics = {
    formation:
      club.tactics.formation === '4-3-3'
        ? '4-2-3-1'
        : club.tactics.formation === '3-5-2'
        ? '4-3-3'
        : '4-3-3',
    mentality:
      club.tactics.mentality === 'attacking' || club.tactics.mentality === 'all_out'
        ? 'balanced'
        : 'attacking',
    passing: club.tactics.pressing === 'high' ? 'direct' : 'short',
    pressing: outsideBoxPct >= 28 ? 'high' : 'mid',
    tempo: club.tactics.pressing === 'high' ? 'fast' : 'normal',
    forwardLine: club.tactics.mentality === 'attacking' ? 'attack_only' : 'support_midfield',
    midfieldLine: outsideBoxPct >= 28 ? 'protect_defence' : 'push_forward',
    defenderLine:
      club.tactics.passing === 'direct' ? 'defend_deep' : 'attacking_fullbacks',
  };

  const counterSummary = [
    `Attack their slowest defender (${vulnerableTargets[0]?.player.name ?? 'back line'}) with quick vertical passes.`,
    outsideBoxPct >= 28
      ? `Close down outside the box immediately — ${outsideBoxPct}% of their threat comes from distance.`
      : `Pack the penalty box and block ${dominantFlank.toLowerCase()} cutbacks (${insideBoxPct}% inside-box goals).`,
    club.tactics.pressing === 'high'
      ? 'Play Direct & Fast to punish the space left behind their high press.'
      : `Match their ${club.tactics.formation} with ${recommendedCounterTactics.formation} and push midfield forward.`,
  ];

  return {
    clubId: club.id,
    dangerousSituations,
    scoringZones: { insideBoxPct, outsideBoxPct, setPiecePct },
    attackChannels: { leftPct, centerPct, rightPct },
    keyThreats,
    vulnerableTargets,
    recommendedCounterTactics,
    counterSummary,
  };
}
