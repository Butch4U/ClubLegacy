import { getClubAverageRating } from '../data/clubGenerator';
import { getClubLineRatings, getOpponentTacticalDossier } from '../data/scoutAnalysis';
import { getClubReadiness } from '../data/trainingCatalog';
import { Club, Formation, Tactics } from '../types/game';

export interface TacticalSuggestion {
  tactics: Tactics;
  headline: string;
  styleTag: string;
  reasons: string[];
  opponentName: string | null;
  venueLabel: string;
}

function pickBestFormationForSquad(club: Club, preferDefensive: boolean, preferAttacking: boolean): Formation {
  const byPos = (pos: 'DEF' | 'MID' | 'FWD') =>
    club.squad
      .filter((p) => p.position === pos && p.injuredMatches === 0)
      .sort((a, b) => b.rating + b.stamina * 0.08 - (a.rating + a.stamina * 0.08));

  const defs = byPos('DEF');
  const mids = byPos('MID');
  const fwds = byPos('FWD');

  const avgTop = (list: typeof defs, count: number) => {
    if (list.length === 0) return 60;
    const slice = list.slice(0, Math.min(count, list.length));
    const missingPenalty = Math.max(0, count - slice.length) * 8;
    return slice.reduce((s, p) => s + p.rating, 0) / slice.length - missingPenalty;
  };

  const candidates: { formation: Formation; score: number }[] = [
    {
      formation: '4-3-3',
      score:
        avgTop(defs, 4) * 0.32 +
        avgTop(mids, 3) * 0.30 +
        avgTop(fwds, 3) * 0.38 +
        (preferAttacking ? 2.6 : 0),
    },
    {
      formation: '4-2-3-1',
      score:
        avgTop(defs, 4) * 0.34 +
        avgTop(mids, 5) * 0.42 +
        avgTop(fwds, 1) * 0.24 +
        (preferDefensive ? 1.8 : 1.0),
    },
    {
      formation: '4-4-2',
      score:
        avgTop(defs, 4) * 0.34 +
        avgTop(mids, 4) * 0.34 +
        avgTop(fwds, 2) * 0.32 +
        0.7,
    },
    {
      formation: '3-5-2',
      score:
        avgTop(defs, 3) * 0.26 +
        avgTop(mids, 5) * 0.44 +
        avgTop(fwds, 2) * 0.30 +
        (preferAttacking ? 1.2 : 0),
    },
    {
      formation: '5-3-2',
      score:
        avgTop(defs, 5) * 0.44 +
        avgTop(mids, 3) * 0.30 +
        avgTop(fwds, 2) * 0.26 +
        (preferDefensive ? 3.0 : -0.8),
    },
  ];

  candidates.sort((a, b) => b.score - a.score);
  return candidates[0].formation;
}

export function buildTeamSettingsSuggestion(
  userClub: Club,
  nextOpponent: Club | null,
  isHome: boolean
): TacticalSuggestion {
  const userOvr = getClubAverageRating(userClub);
  const userReadiness = getClubReadiness(userClub);
  const userLines = getClubLineRatings(userClub);
  const avgStamina = Math.round(
    userClub.startingIds
      .map((id) => userClub.squad.find((p) => p.id === id))
      .filter((p): p is NonNullable<typeof p> => Boolean(p))
      .reduce((sum, p) => sum + p.stamina, 0) / Math.max(1, userClub.startingIds.length)
  );

  const oppOvr = nextOpponent ? getClubAverageRating(nextOpponent) : userOvr;
  const ovrGap = oppOvr - userOvr; // >0 means opponent is stronger on paper
  const venueLabel = nextOpponent ? (isHome ? 'Home Match' : 'Away Match') : 'General Squad Setup';

  const reasons: string[] = [];

  // Scenario 1: Facing a stronger rival (especially away) -> Compact Counter-Attacking Blueprint
  if (nextOpponent && (ovrGap >= 2 || (!isHome && ovrGap >= 0.5))) {
    const formation = pickBestFormationForSquad(userClub, true, false);
    const pressing = avgStamina >= 70 ? 'mid' : 'low';
    const tactics: Tactics = {
      formation,
      mentality: ovrGap >= 4 ? 'defensive' : 'balanced',
      passing: 'direct',
      pressing,
      tempo: 'fast',
      forwardLine: 'support_midfield',
      midfieldLine: 'protect_defence',
      defenderLine: 'defend_deep',
    };

    reasons.push(
      `${nextOpponent.name} enters slightly higher rated (${oppOvr} vs ${userOvr} OVR). Compact defending + Direct Passing lets your attackers punish open space on transitions.`
    );
    reasons.push(
      `Formation ${formation} fits your strongest available players while keeping extra protection in front of your goalkeeper.`
    );
    reasons.push(
      avgStamina < 70
        ? `Average starter stamina is ${avgStamina}% — Low Block saves energy so your squad stays sharp in the final 25 minutes.`
        : `Midfielders set to Protect Defence + Defenders Defend Deep create a disciplined counter-attacking shell.`
    );

    return {
      tactics,
      headline: `Disciplined Counter Gameplan vs ${nextOpponent.shortName}`,
      styleTag: 'Compact Counter',
      reasons,
      opponentName: nextOpponent.name,
      venueLabel,
    };
  }

  // Scenario 2: Home advantage + equal or stronger squad + healthy stamina -> Front-Foot Home Press
  if (isHome && avgStamina >= 68 && ovrGap <= 1.5) {
    const formation = pickBestFormationForSquad(userClub, false, true);
    const oppDossier = nextOpponent ? getOpponentTacticalDossier(nextOpponent) : null;
    const useShortPass = userLines.midfield >= userLines.attack || (oppDossier?.recommendedCounterTactics.passing === 'short');

    const tactics: Tactics = {
      formation,
      mentality: 'attacking',
      passing: useShortPass ? 'short' : 'mixed',
      pressing: avgStamina >= 76 ? 'high' : 'mid',
      tempo: avgStamina >= 74 ? 'fast' : 'normal',
      forwardLine: 'attack_only',
      midfieldLine: 'push_forward',
      defenderLine: 'support_midfield',
    };

    reasons.push(
      `Playing at ${userClub.stadiumName} gives you a crowd-driven home edge — Attacking mentality turns home momentum into clear shots.`
    );
    reasons.push(
      `Squad stamina (${avgStamina}%) and readiness (${userReadiness}%) support ${tactics.pressing === 'high' ? 'High Press' : 'Mid Press'} to pin ${nextOpponent?.name ?? 'rivals'} inside their own half.`
    );
    reasons.push(
      `${formation} maximizes your top starters (ATK ${userLines.attack} · MID ${userLines.midfield} · DEF ${userLines.defense}) with fullbacks supporting midfield possession.`
    );

    return {
      tactics,
      headline: nextOpponent ? `Front-Foot Home Control vs ${nextOpponent.shortName}` : 'Front-Foot Attacking Blueprint',
      styleTag: 'Home Dominance',
      reasons,
      opponentName: nextOpponent?.name ?? null,
      venueLabel,
    };
  }

  // Scenario 3: Low stamina management or balanced away clash
  const formation = pickBestFormationForSquad(userClub, !isHome, isHome);
  const lowFitness = avgStamina < 66;
  const tactics: Tactics = {
    formation,
    mentality: lowFitness ? 'balanced' : isHome ? 'attacking' : 'balanced',
    passing: userLines.midfield >= userLines.defense + 1 ? 'short' : 'mixed',
    pressing: lowFitness ? 'low' : 'mid',
    tempo: lowFitness ? 'patient' : 'normal',
    forwardLine: 'support_midfield',
    midfieldLine: 'stay_in_position',
    defenderLine: isHome ? 'support_midfield' : 'defend_deep',
  };

  reasons.push(
    lowFitness
      ? `Starter stamina averages ${avgStamina}% — Patient tempo and Low Block conserve energy while keeping possession clean.`
      : `Balanced control in ${formation} keeps midfield structure solid ${isHome ? 'at home' : 'away from home'} without exposing counter-attacks.`
  );
  reasons.push(
    `Your strongest unit is ${
      userLines.attack >= userLines.midfield && userLines.attack >= userLines.defense
        ? `Attack (${userLines.attack})`
        : userLines.midfield >= userLines.defense
        ? `Midfield (${userLines.midfield})`
        : `Defense (${userLines.defense})`
    }, and ${formation} puts your best XI in natural roles.`
  );
  reasons.push(
    `Remember: attending kickoff live on the touchline adds +6% possession control, and scouting your opponent unlocks another matchday boost.`
  );

  return {
    tactics,
    headline: nextOpponent ? `Balanced Tactical Plan vs ${nextOpponent.shortName}` : 'Balanced Squad Setup',
    styleTag: lowFitness ? 'Energy Saver' : 'Balanced Control',
    reasons,
    opponentName: nextOpponent?.name ?? null,
    venueLabel,
  };
}
