import React, { useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Crown,
  Flame,
  Gift,
  Shield,
  Sparkles,
  Swords,
  Target,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import { formatMoney } from '../data/assets';
import {
  GOAT_DAILY_MATCH_LIMIT,
  GOAT_GROUP_SIZE,
  GOAT_TOP10_REWARDS,
  GoatDailyOpponent,
  GoatRewardTier,
  buildGoatDailyOpponents,
  buildGoatGroupLeaderboard,
  computeManagerSkillRating,
  ensureGoatLeagueState,
  getSkillBracket,
} from '../data/goatLeagueEngine';
import { createDefaultClubKits } from '../data/kitCatalog';
import { formatMidnightResetCountdown } from '../data/liveOpsCatalog';
import { OnlineDivisionEntry } from '../services/onlineLeague';
import { CareerState, Club, CrestEmblem } from '../types/game';
import { ClubCrest } from './ClubCrest';
import { HelpTip } from './HelpTip';
import { KitPreview } from './KitPreview';

interface GoatLeaguePanelProps {
  career: CareerState;
  userClub: Club;
  realOnlineEntries: OnlineDivisionEntry[];
  currentUserUid: string | null;
  nowMs: number;
  onStartGoatMatch: (opponent: GoatDailyOpponent) => void;
  onClaimGoatRewards: (rank: number, reward: GoatRewardTier, unlockTitanWing: boolean) => void;
}

const RARE_EMBLEM_LABELS: Record<string, string> = {
  goat_phoenix: 'Solar Phoenix',
  goat_dragon: 'Imperial Dragon',
  goat_obsidian_crown: 'Obsidian Crown',
  goat_titan_wing: 'Titan Wing (25+ Goals)',
};

export const GoatLeaguePanel: React.FC<GoatLeaguePanelProps> = ({
  career,
  userClub,
  realOnlineEntries,
  currentUserUid,
  nowMs,
  onStartGoatMatch,
  onClaimGoatRewards,
}) => {
  const [showAll100, setShowAll100] = useState(false);

  const goatState = useMemo(
    () => ensureGoatLeagueState(career, userClub, nowMs),
    [career, userClub, nowMs]
  );

  const leaderboard = useMemo(
    () =>
      buildGoatGroupLeaderboard({
        career,
        userClub,
        goatState,
        realOnlineEntries,
        currentUserUid,
        nowMs,
      }),
    [career, userClub, goatState, realOnlineEntries, currentUserUid, nowMs]
  );

  const dailyOpponents = useMemo(
    () =>
      buildGoatDailyOpponents({
        goatState,
        userClub,
        career,
        groupMembers: leaderboard,
      }),
    [goatState, userClub, career, leaderboard]
  );

  const userRank = Math.max(1, leaderboard.findIndex((m) => m.isUser) + 1);
  const userRow = leaderboard.find((m) => m.isUser);
  const userSkill = computeManagerSkillRating(career, userClub);
  const skillBracket = getSkillBracket(userSkill);
  const playedTodayCount = goatState.playedOpponentIdsToday.length;
  const remainingToday = Math.max(0, GOAT_DAILY_MATCH_LIMIT - playedTodayCount);
  const resetCountdown = formatMidnightResetCountdown(nowMs);

  const myPrizeTier = GOAT_TOP10_REWARDS.find((r) => r.rank === userRank) ?? null;
  const alreadyClaimedThisMonth = goatState.rewardsClaimedMonthKey === goatState.monthKey;
  const minMatchesForPayout = 6;
  const canClaimMonthlyReward =
    Boolean(myPrizeTier) &&
    goatState.userPlayed >= minMatchesForPayout &&
    !alreadyClaimedThisMonth;
  const qualifiesForTitanWing = goatState.userGoals >= 25;

  const displayedRows = showAll100 ? leaderboard : leaderboard.slice(0, 10);

  return (
    <div className="space-y-5">
      {/* Hero Banner */}
      <section className="rounded-2xl border-2 border-[#FF2800]/60 bg-gradient-to-r from-[#0E1E44] via-[#0B1428] to-[#280C15] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded bg-gradient-to-r from-[#0088FF] to-[#FF2800] text-white font-mono text-[10px] font-bold uppercase tracking-wider flex items-center gap-1">
                <Crown className="w-3 h-3" />
                MONTHLY GOAT LEAGUE · {goatState.monthKey}
              </span>
              <span className="px-2 py-0.5 rounded bg-[#0088FF]/20 border border-[#0088FF]/50 text-[#38BDF8] font-mono text-[10px] font-bold">
                Group #{goatState.groupNumber} · {GOAT_GROUP_SIZE} Teams
              </span>
              <span className="px-2 py-0.5 rounded bg-[#0B1325] border border-[#1B2D52] text-slate-200 font-mono text-[10px] font-bold">
                {skillBracket.label} Tier
              </span>
              <HelpTip
                title="Monthly GOAT League"
                text="GOAT League is the only competition where you pick and challenge a chosen opponent on demand. Play up to 10 daily opponents within ±10 OVR of your club inside your 100-team monthly group. Scoring goals climbs the standings — finishing Top 10 unlocks cash rewards, rare badges, and an elite Stadium Sponsor allowing up to €105 VIP tickets."
              />
            </div>

            <h3 className="font-display text-2xl sm:text-3xl font-bold text-white leading-tight">
              10 Daily Opponents (±10 OVR) · Challenge Any Rival On Demand
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Unlike scheduled live Local League, Champions League &amp; Cup fixtures, GOAT League lets you directly challenge up to <strong className="text-white">10 chosen opponents daily</strong> within <strong className="text-[#38BDF8]">±10 OVR</strong> of your squad. Top 10 goalscorers unlock an exclusive <strong className="text-amber-300">GOAT Stadium Sponsor</strong> in Campus &amp; Finance (higher VIP ticket pricing up to €105).
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 shrink-0 w-full lg:w-auto">
            <div className="rounded-xl border border-[#1B2D52] bg-[#060B16]/90 px-3 py-2 text-center">
              <div className="text-[10px] font-mono text-slate-400 uppercase">Your Rank</div>
              <div className="font-mono text-lg font-extrabold text-[#38BDF8] tabular-nums">
                #{userRank}
                <span className="text-xs text-slate-500">/{GOAT_GROUP_SIZE}</span>
              </div>
            </div>
            <div className="rounded-xl border border-[#FF2800]/45 bg-[#060B16]/90 px-3 py-2 text-center">
              <div className="text-[10px] font-mono text-slate-400 uppercase">GOAT Goals</div>
              <div className="font-mono text-lg font-extrabold text-[#FF5733] tabular-nums">
                {goatState.userGoals}
              </div>
            </div>
            <div className="rounded-xl border border-[#1B2D52] bg-[#060B16]/90 px-3 py-2 text-center">
              <div className="text-[10px] font-mono text-slate-400 uppercase">Today Left</div>
              <div className="font-mono text-lg font-extrabold text-white tabular-nums">
                {remainingToday}/{GOAT_DAILY_MATCH_LIMIT}
              </div>
            </div>
            <div className="rounded-xl border border-[#1B2D52] bg-[#060B16]/90 px-3 py-2 text-center">
              <div className="text-[10px] font-mono text-slate-400 uppercase">Daily Reset</div>
              <div className="font-mono text-sm font-bold text-[#38BDF8] tabular-nums mt-0.5">
                {resetCountdown}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 10 DAILY OPPONENTS SECTION */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Flame className="w-4 h-4 text-[#FF2800]" />
            <h4 className="text-sm font-bold text-white uppercase tracking-wider">
              Today&apos;s {GOAT_DAILY_MATCH_LIMIT} GOAT Opponents (±10 OVR · Pick &amp; Challenge)
            </h4>
          </div>
          <span className="text-xs font-mono text-[#38BDF8]">
            {playedTodayCount}/{GOAT_DAILY_MATCH_LIMIT} Played Today
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {dailyOpponents.map((opp) => {
            const oppKits = createDefaultClubKits(
              opp.member.primaryColor,
              opp.member.secondaryColor,
              opp.member.id
            );
            return (
              <div
                key={opp.member.id}
                className={`rounded-xl border p-3.5 flex flex-col justify-between gap-3 transition-colors ${
                  opp.playedToday
                    ? 'border-emerald-500/35 bg-[#091321]/75 opacity-80'
                    : 'border-[#1B2D52] hover:border-[#0088FF] bg-[#0D1629]'
                }`}
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-12 h-14 rounded-lg bg-[#060B16] border border-[#1B2D52] flex items-center justify-center shrink-0">
                      <KitPreview
                        kit={oppKits.home}
                        shirtNumber={String(9 + opp.slotIndex)}
                        size={42}
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#0088FF]/20 text-[#38BDF8] font-bold">
                          #{opp.slotIndex}
                        </span>
                        <span className="text-xs font-bold text-white truncate">
                          {opp.member.clubName}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 truncate mt-0.5">
                        Mgr. {opp.member.managerName}
                      </div>
                      <div className="text-[10px] font-mono text-[#FF7A63] mt-0.5">
                        {opp.tacticalStyleLabel} · {opp.member.formation}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="px-2 py-0.5 rounded bg-[#060B16] border border-[#0088FF]/45 font-mono text-xs font-extrabold text-white tabular-nums">
                      OVR {opp.member.clubOvr}
                    </div>
                    <div className="text-[10px] font-mono text-slate-400 mt-1 tabular-nums">
                      {opp.member.goalsFor}G scored
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={opp.playedToday}
                  onClick={() => onStartGoatMatch(opp)}
                  className={`w-full py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all whitespace-nowrap ${
                    opp.playedToday
                      ? 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 cursor-default'
                      : 'bg-gradient-to-r from-[#0088FF] to-[#FF2800] hover:brightness-110 text-white shadow-md'
                  }`}
                >
                  {opp.playedToday ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Completed Today</span>
                    </>
                  ) : (
                    <>
                      <Swords className="w-3.5 h-3.5" />
                      <span>Challenge Team</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* LEADERBOARD (TOP 10 BY GOALS) + MONTHLY PRIZE TABLE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Group Goals Leaderboard (7 cols) */}
        <section className="lg:col-span-7 rounded-xl border border-[#1B2D52] bg-[#0D1629] overflow-hidden">
          <div className="px-4 py-3 border-b border-[#1B2D52] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Target className="w-4 h-4 text-[#FF2800]" />
              <span className="text-xs font-bold text-white uppercase tracking-wider">
                Group #{goatState.groupNumber} Top Goals Leaderboard ({GOAT_GROUP_SIZE} Clubs)
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowAll100((v) => !v)}
              className="px-2.5 py-1 rounded-lg border border-[#1B2D52] bg-[#060B16] hover:border-[#0088FF] text-[11px] font-mono text-[#38BDF8] transition-colors"
            >
              {showAll100 ? 'Show Top 10' : `View All ${GOAT_GROUP_SIZE} Teams`}
            </button>
          </div>

          <div className="overflow-x-auto max-h-[460px] overflow-y-auto">
            <table className="w-full text-xs">
              <thead className="bg-[#060B16] text-slate-400 border-b border-[#1B2D52] sticky top-0 z-10">
                <tr>
                  <th className="py-2.5 px-3 text-left font-medium">#</th>
                  <th className="py-2.5 px-3 text-left font-medium">Club &amp; Manager</th>
                  <th className="py-2.5 px-2 text-right font-medium">OVR</th>
                  <th className="py-2.5 px-2 text-right font-medium">P</th>
                  <th className="py-2.5 px-2 text-right font-medium">W-D-L</th>
                  <th className="py-2.5 px-2 text-right font-medium">GD</th>
                  <th className="py-2.5 px-3 text-right font-bold text-[#FF5733]">GOALS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1B2D52]/70">
                {displayedRows.map((row, i) => {
                  const rank = i + 1;
                  const gd = row.goalsFor - row.goalsAgainst;
                  return (
                    <tr
                      key={row.id}
                      className={
                        row.isUser
                          ? 'bg-[#0088FF]/20'
                          : rank <= 3
                          ? 'bg-amber-500/[0.06]'
                          : rank <= 10
                          ? 'bg-[#0088FF]/[0.04]'
                          : 'hover:bg-[#12203A]/50'
                      }
                    >
                      <td className="py-2.5 px-3 font-mono font-bold tabular-nums">
                        <span
                          className={
                            rank === 1
                              ? 'text-amber-400'
                              : rank === 2
                              ? 'text-slate-200'
                              : rank === 3
                              ? 'text-orange-400'
                              : rank <= 10
                              ? 'text-[#38BDF8]'
                              : 'text-slate-500'
                          }
                        >
                          {rank}
                        </span>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-6 h-6 rounded-md border border-white/20 flex items-center justify-center font-mono text-[9px] font-extrabold text-white shrink-0"
                            style={{
                              background: `linear-gradient(135deg, ${row.primaryColor}, ${row.secondaryColor})`,
                            }}
                          >
                            {row.shortName}
                          </span>
                          <div className="min-w-0">
                            <div className={`font-bold truncate ${row.isUser ? 'text-[#38BDF8]' : 'text-white'}`}>
                              {row.clubName} {row.isUser ? '(You)' : ''}
                            </div>
                            <div className="text-[10px] font-mono text-slate-400 truncate">
                              {row.managerName} · {row.formation}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono text-slate-300 tabular-nums">
                        {row.clubOvr}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono text-slate-300 tabular-nums">
                        {row.played}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono text-slate-400 tabular-nums whitespace-nowrap">
                        {row.wins}-{row.draws}-{row.losses}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono text-slate-300 tabular-nums">
                        {gd > 0 ? `+${gd}` : gd}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-sm font-extrabold text-[#FF5733] tabular-nums">
                        {row.goalsFor}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pinned User Position if outside Top 10 */}
          {!showAll100 && userRank > 10 && userRow && (
            <div className="px-4 py-2.5 border-t-2 border-[#0088FF]/50 bg-[#0088FF]/15 flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 font-bold text-white">
                <span className="font-mono text-[#38BDF8]">#{userRank}</span>
                <span>{userRow.clubName} (You)</span>
                <span className="text-[11px] font-mono text-slate-300">
                  · {Math.max(1, (leaderboard[9]?.goalsFor ?? 0) - userRow.goalsFor + 1)} more goals to reach Top 10
                </span>
              </div>
              <span className="font-mono font-extrabold text-[#FF5733] tabular-nums">
                {userRow.goalsFor} Goals
              </span>
            </div>
          )}
        </section>

        {/* Top 10 Cash + Top 3 Boosts, Campus Discounts & Rare Emblems (5 cols) */}
        <section className="lg:col-span-5 rounded-xl border border-[#1B2D52] bg-[#0D1629] p-4 space-y-3.5">
          <div className="flex items-center justify-between gap-2 border-b border-[#1B2D52] pb-3">
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-400" />
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                Top 10 Monthly Prizes &amp; Podium Perks
              </h4>
            </div>
            <span className="text-[10px] font-mono text-[#38BDF8]">Goals Ranking</span>
          </div>

          {/* Top 3 Podium Rare Emblems Preview */}
          <div className="grid grid-cols-3 gap-2">
            {GOAT_TOP10_REWARDS.slice(0, 3).map((tier) => (
              <div
                key={tier.rank}
                className={`rounded-xl border p-2.5 text-center space-y-1.5 ${
                  tier.rank === 1
                    ? 'border-amber-400/60 bg-amber-500/10'
                    : tier.rank === 2
                    ? 'border-slate-400/50 bg-slate-500/10'
                    : 'border-orange-500/50 bg-orange-500/10'
                }`}
              >
                <div className="flex justify-center">
                  <ClubCrest
                    crest={{
                      ...userClub.crest,
                      emblem: (tier.rareEmblem ?? 'goat_phoenix') as CrestEmblem,
                      primaryColor: tier.rank === 1 ? '#F59E0B' : tier.rank === 2 ? '#0088FF' : '#FF2800',
                      secondaryColor: '#0B1120',
                      accentColor: '#FFFFFF',
                    }}
                    size={40}
                  />
                </div>
                <div className="font-mono text-[11px] font-bold text-white">#{tier.rank} Podium</div>
                <div className="font-mono text-xs font-extrabold text-[#38BDF8]">
                  {formatMoney(tier.cashReward)}
                </div>
                <div className="text-[10px] text-amber-300 font-semibold leading-tight">
                  +{tier.boostShots} Boosts · -{tier.campusUpgradeDiscountPct}% Campus
                </div>
                <div className="text-[9px] font-mono text-slate-300 truncate">
                  ★ {tier.rareEmblem ? RARE_EMBLEM_LABELS[tier.rareEmblem] : 'Rare Badge'}
                </div>
              </div>
            ))}
          </div>

          {/* Ranks #4 - #10 Cash Table */}
          <div className="rounded-lg border border-[#1B2D52] bg-[#060B16] divide-y divide-[#1B2D52]/60 text-xs">
            {GOAT_TOP10_REWARDS.slice(3).map((tier) => (
              <div
                key={tier.rank}
                className={`px-3 py-1.5 flex items-center justify-between ${
                  userRank === tier.rank ? 'bg-[#0088FF]/20 text-white font-bold' : 'text-slate-300'
                }`}
              >
                <span className="font-mono">#{tier.rank} Place</span>
                <span className="font-mono font-bold text-[#38BDF8] tabular-nums">
                  {formatMoney(tier.cashReward)}
                </span>
              </div>
            ))}
          </div>

          {/* Top 10 Stadium Sponsor + Bonus 25+ Goals Note */}
          <div className="rounded-lg border border-amber-400/40 bg-amber-500/10 px-3 py-2 flex items-center gap-2.5 text-[11px] text-amber-100">
            <Crown className="w-4 h-4 text-amber-300 shrink-0" />
            <span>
              <strong className="text-white">Top 10 Perk:</strong> Unlocks an exclusive{' '}
              <strong className="text-amber-300">GOAT Stadium Sponsor</strong> in Campus &amp; Finance (+€650K–€820K/home match &amp; ticket prices up to €105).
            </span>
          </div>

          <div className="rounded-lg border border-[#0088FF]/40 bg-[#0088FF]/10 px-3 py-2 flex items-center gap-2.5 text-[11px] text-slate-200">
            <Sparkles className="w-4 h-4 text-[#38BDF8] shrink-0" />
            <span>
              Score <strong className="text-white">25+ GOAT goals</strong> this month to also unlock the ultra-rare{' '}
              <strong className="text-[#38BDF8]">Titan Wing</strong> badge for your Club Badge Maker!
            </span>
          </div>

          {/* Claim Monthly GOAT Rewards Button */}
          <div className="space-y-2 pt-1">
            {alreadyClaimedThisMonth ? (
              <div className="w-full py-2.5 px-3 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center justify-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                <span>{goatState.monthKey} GOAT League Rewards Claimed ✓</span>
              </div>
            ) : (
              <button
                type="button"
                disabled={!canClaimMonthlyReward}
                onClick={() => {
                  if (myPrizeTier) {
                    onClaimGoatRewards(userRank, myPrizeTier, qualifiesForTitanWing);
                  }
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#0088FF] to-[#FF2800] hover:brightness-110 disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-lg transition-all"
              >
                <Gift className="w-4 h-4" />
                <span>
                  {canClaimMonthlyReward && myPrizeTier
                    ? `Claim #${userRank} GOAT Prize (${formatMoney(myPrizeTier.cashReward)})`
                    : !myPrizeTier
                    ? `Reach Top 10 by Goals to Unlock Prize (Now #${userRank})`
                    : `Play ${Math.max(0, minMatchesForPayout - goatState.userPlayed)} More GOAT Match(es) to Claim`}
                </span>
              </button>
            )}

            <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
              <span className="inline-flex items-center gap-1">
                <Users className="w-3 h-3 text-[#38BDF8]" />
                {GOAT_GROUP_SIZE} clubs / group
              </span>
              <span className="inline-flex items-center gap-1">
                <Shield className="w-3 h-3 text-[#38BDF8]" />
                ±10 OVR Fair Matchmaking
              </span>
              <span className="inline-flex items-center gap-1">
                <Award className="w-3 h-3 text-[#FF5733]" />
                <Zap className="w-3 h-3 text-amber-400" />
                New group monthly
              </span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
