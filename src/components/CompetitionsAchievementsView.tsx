import React, { useEffect, useMemo, useState } from 'react';
import { Award, Ban, Crown, Gift, Globe, Handshake, Lock, RefreshCw, Swords, Trophy, Users, Wifi } from 'lucide-react';
import { getClubAverageRating, sortLeagueTable } from '../data/clubGenerator';
import {
  GoatDailyOpponent,
  GoatRewardTier,
  buildFullOnlineLeagueStandings,
  computeManagerSkillRating,
  getDefaultOnlineLeagueKey,
  getOnlineLeagueDef,
  getSkillBracket,
  isStandardFairPool,
} from '../data/goatLeagueEngine';
import { getRegionalZone } from '../data/liveOpsCatalog';
import {
  OnlineDivisionEntry,
  OnlineDivisionMeta,
  OnlineMatchRecord,
} from '../services/onlineLeague';
import { AchievementCategory, CareerState, OnlineLeagueKey } from '../types/game';
import { ClubCrest } from './ClubCrest';
import { GoatLeaguePanel } from './GoatLeaguePanel';

export type CompetitionsSubTab = 'table' | 'online' | 'goat' | 'scorers' | 'achievements';

interface CompetitionsAchievementsViewProps {
  career: CareerState;
  initialSubTab?: CompetitionsSubTab;
  onlineDivisionMeta?: OnlineDivisionMeta | null;
  onlineEntries?: OnlineDivisionEntry[];
  onlineMatches?: OnlineMatchRecord[];
  onlineSyncStatus?: 'idle' | 'syncing' | 'synced' | 'guest' | 'error';
  currentUserUid?: string | null;
  blockedUids?: Set<string>;
  nowMs?: number;
  onRefreshOnlineDivision?: () => void;
  onChallengeOnlineManager?: (entry: OnlineDivisionEntry) => void;
  onBlockOnlineManager?: (uid: string, name: string) => void;
  onOpenFriendlyPicker?: () => void;
  onStartGoatMatch?: (opponent: GoatDailyOpponent) => void;
  onClaimGoatRewards?: (rank: number, reward: GoatRewardTier, unlockTitanWing: boolean) => void;
  onOpenInviteFriends?: () => void;
  invitedFriendsCount?: number;
}

export const CompetitionsAchievementsView: React.FC<CompetitionsAchievementsViewProps> = ({
  career,
  initialSubTab,
  onlineDivisionMeta,
  onlineEntries = [],
  onlineMatches = [],
  onlineSyncStatus = 'guest',
  currentUserUid = null,
  blockedUids,
  nowMs = Date.now(),
  onRefreshOnlineDivision,
  onChallengeOnlineManager,
  onBlockOnlineManager,
  onOpenFriendlyPicker,
  onStartGoatMatch,
  onClaimGoatRewards,
  onOpenInviteFriends,
  invitedFriendsCount = 0,
}) => {
  const [subTab, setSubTab] = useState<CompetitionsSubTab>(initialSubTab ?? 'table');
  const [achCategoryFilter, setAchCategoryFilter] = useState<'All' | AchievementCategory>('All');

  useEffect(() => {
    if (initialSubTab) {
      setSubTab(initialSubTab);
    }
  }, [initialSubTab]);

  const userClub = useMemo(
    () => career.clubs.find((c) => c.id === career.userClubId) ?? career.clubs[0],
    [career.clubs, career.userClubId]
  );

  const activeOnlineLeagueKey: OnlineLeagueKey = getDefaultOnlineLeagueKey(career.countryId);
  const activeOnlineLeague = getOnlineLeagueDef(activeOnlineLeagueKey);
  const isStandardPool = isStandardFairPool(career);
  const userSkillRating = useMemo(
    () => computeManagerSkillRating(career, userClub),
    [career, userClub]
  );
  const skillBracket = getSkillBracket(userSkillRating);

  const visibleRealOnlineEntries = useMemo(
    () => onlineEntries.filter((e) => !blockedUids?.has(e.uid)),
    [onlineEntries, blockedUids]
  );

  // Full 12-team active Online League standings (real managers + skill-matched generated mid-season rivals)
  const fullOnlineStandings = useMemo(
    () =>
      buildFullOnlineLeagueStandings({
        career,
        userClub,
        currentUserUid,
        realEntries: visibleRealOnlineEntries,
        onlineLeagueKey: activeOnlineLeagueKey,
        divisionId: onlineDivisionMeta?.divisionId ?? `local_${activeOnlineLeagueKey}`,
        nowMs,
      }),
    [
      career,
      userClub,
      currentUserUid,
      visibleRealOnlineEntries,
      activeOnlineLeagueKey,
      onlineDivisionMeta?.divisionId,
      nowMs,
    ]
  );

  const visibleOnlineMatches = useMemo(
    () =>
      onlineMatches.filter(
        (m) => !blockedUids?.has(m.homeUid) && !blockedUids?.has(m.awayUid)
      ),
    [onlineMatches, blockedUids]
  );
  const table = useMemo(() => sortLeagueTable(career.clubs), [career.clubs]);
  const activeZone = getRegionalZone(career.regionId);
  const divisionOvrRange = useMemo(() => {
    const ovrs = career.clubs.map((c) => getClubAverageRating(c));
    return {
      min: Math.min(...ovrs),
      max: Math.max(...ovrs),
      peers: career.clubs.filter((c) => !c.isUserClub && c.isHumanPeer).length,
      aiFill: career.clubs.filter((c) => !c.isUserClub && !c.isHumanPeer).length,
    };
  }, [career.clubs]);

  const topScorers = useMemo(() => {
    const rows: {
      playerId: string;
      name: string;
      clubName: string;
      isUser: boolean;
      goals: number;
      assists: number;
      rating: number;
    }[] = [];

    career.clubs.forEach((c) => {
      c.squad.forEach((p) => {
        if (p.goals > 0 || p.assists > 0) {
          rows.push({
            playerId: p.id,
            name: p.name,
            clubName: c.name,
            isUser: c.isUserClub,
            goals: p.goals,
            assists: p.assists,
            rating: p.rating,
          });
        }
      });
    });

    return rows.sort((a, b) => b.goals - a.goals || b.assists - a.assists).slice(0, 12);
  }, [career.clubs]);

  const unlockedCount = career.achievements.filter((a) => Boolean(a.unlockedAt)).length;
  const realManagersCount = fullOnlineStandings.filter((e) => !e.isGeneratedRival).length;

  return (
    <div className="space-y-6">
      {/* Header + Segmented View Switch */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-bold text-white">
            Competitions, Online Leagues &amp; GOAT League
          </h2>
          <p className="text-xs text-slate-400">
            {career.monthLabel ?? `Season ${career.season}`} · Round {career.currentRound}/{career.totalRounds ?? 22} ·{' '}
            {career.countryName ? `${career.countryName} · ` : ''}
            {career.leagueName ?? 'Continental Premier Division'} · OVR Band {divisionOvrRange.min}–{divisionOvrRange.max} (≤10 Gap) ·{' '}
            {activeZone.serverCode}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onOpenFriendlyPicker && (
            <button
              type="button"
              onClick={onOpenFriendlyPicker}
              className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#0088FF] to-[#FF2800] hover:brightness-110 text-white text-xs font-bold flex items-center gap-1.5 shadow-md whitespace-nowrap transition-all"
            >
              <Handshake className="w-3.5 h-3.5" />
              <span>Play Friendly</span>
            </button>
          )}
          <div className="flex items-center p-1 rounded-xl bg-[#0D1629] border border-[#1B2D52] shrink-0 overflow-x-auto">
            <button
              type="button"
              onClick={() => setSubTab('table')}
              className={`px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                subTab === 'table'
                  ? 'bg-[#0088FF] text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Season Table
            </button>
            <button
              type="button"
              onClick={() => setSubTab('online')}
              className={`px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                subTab === 'online'
                  ? 'bg-[#0088FF] text-white shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Wifi className="w-3.5 h-3.5" />
              <span>Online Leagues ({fullOnlineStandings.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setSubTab('goat')}
              className={`px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                subTab === 'goat'
                  ? 'bg-gradient-to-r from-[#0088FF] to-[#FF2800] text-white shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Crown className="w-3.5 h-3.5" />
              <span>GOAT League (100)</span>
            </button>
            <button
              type="button"
              onClick={() => setSubTab('scorers')}
              className={`px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                subTab === 'scorers'
                  ? 'bg-[#0088FF] text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Golden Boot
            </button>
            <button
              type="button"
              onClick={() => setSubTab('achievements')}
              className={`px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                subTab === 'achievements'
                  ? 'bg-[#0088FF] text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Achievements ({unlockedCount}/{career.achievements.length})
            </button>
          </div>
        </div>
      </div>

      {/* MONTHLY GOAT LEAGUE TAB (100 Teams · 6 Daily Opponents · Top 10 Goals) */}
      {subTab === 'goat' && onStartGoatMatch && onClaimGoatRewards && (
        <GoatLeaguePanel
          career={career}
          userClub={userClub}
          realOnlineEntries={visibleRealOnlineEntries}
          currentUserUid={currentUserUid}
          nowMs={nowMs}
          onStartGoatMatch={onStartGoatMatch}
          onClaimGoatRewards={onClaimGoatRewards}
        />
      )}

      {/* LIVE ONLINE MULTIPLAYER COUNTRY-ASSIGNED LEAGUE TAB */}
      {subTab === 'online' && (
        <div className="space-y-4">
          {/* Auto-Assigned Country League Banner (No Manual League Switching) */}
          <section className="rounded-xl border border-[#1B2D52] bg-[#0D1629] p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <span className="px-2.5 py-1 rounded-lg bg-[#0088FF]/20 border border-[#0088FF]/50 font-mono text-[11px] font-bold text-[#38BDF8]">
                {activeOnlineLeague.badgeCode} · {career.countryName ?? activeOnlineLeague.countryLabel}
              </span>
              <span className="text-slate-300">
                Club assigned automatically to{' '}
                <strong className="text-white">{activeOnlineLeague.name}</strong> by club country
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-slate-400">
              <span>
                Manager Nation:{' '}
                <strong className="text-white">{career.manager.nationality}</strong>
              </span>
              <span>
                Pool: <strong className="text-white">{isStandardPool ? 'Fair-Play Standard' : 'Pro'}</strong> · Skill:{' '}
                <strong className="text-[#38BDF8]">{skillBracket.label}</strong>
              </span>
            </div>
          </section>

          <section className="rounded-2xl border-2 border-[#0088FF]/55 bg-gradient-to-r from-[#0D1F44] via-[#0D1629] to-[#230B14] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-[#0088FF] text-white font-mono text-[10px] font-bold uppercase flex items-center gap-1">
                  <Globe className="w-3 h-3" />
                  {activeOnlineLeague.name} · {activeZone.serverCode}
                </span>
                <span className="px-2 py-0.5 rounded bg-[#FF2800]/20 border border-[#FF2800]/50 text-[#FF7A63] font-mono text-[10px] font-bold">
                  {onlineDivisionMeta
                    ? `OVR ${onlineDivisionMeta.ovrMin}–${onlineDivisionMeta.ovrMax} (≤10 Band)`
                    : 'Skill-Matched ≤10 OVR Band'}
                </span>
                <span className="text-[11px] font-mono text-[#38BDF8]">
                  {onlineSyncStatus === 'synced'
                    ? '● Live Synced'
                    : onlineSyncStatus === 'syncing'
                    ? 'Syncing...'
                    : onlineSyncStatus === 'guest'
                    ? 'Instant Online Rivals Ready (Sign in for live peers)'
                    : 'Online Rivals Ready'}
                </span>
              </div>
              <h3 className="font-display text-2xl font-bold text-white">
                {activeOnlineLeague.name} — {isStandardPool ? 'Fair-Play Standard Division' : 'Pro Division'}
              </h3>
              <p className="text-xs text-slate-300">
                {activeOnlineLeague.tagline}. Join anytime — even mid-season — and face a complete 12-team field matched to your manager skill within ≤10 OVR.
              </p>
            </div>

            {onRefreshOnlineDivision && currentUserUid && (
              <button
                type="button"
                onClick={onRefreshOnlineDivision}
                className="px-3.5 py-2 rounded-xl bg-[#0088FF] hover:bg-[#1A9BFF] text-white text-xs font-bold flex items-center gap-1.5 shadow-md transition-colors shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${onlineSyncStatus === 'syncing' ? 'animate-spin' : ''}`} />
                <span>Sync My Club</span>
              </button>
            )}
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Live Online Standings (Always Complete 12-Team League!) */}
            <section className="lg:col-span-2 rounded-xl border border-[#1B2D52] bg-[#0D1629] overflow-hidden">
              <div className="px-4 py-3 border-b border-[#1B2D52] flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-white uppercase tracking-wider">
                  {activeOnlineLeague.name} Standings ({fullOnlineStandings.length}/12 Active Clubs)
                </span>
                <span className="text-[11px] font-mono text-[#38BDF8]">
                  {realManagersCount} Live Peer{realManagersCount === 1 ? '' : 's'} · {12 - realManagersCount} Skill-Matched Rivals
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-[#060B16] text-xs text-slate-400 border-b border-[#1B2D52]">
                    <tr>
                      <th className="py-2.5 px-3 text-left font-medium">#</th>
                      <th className="py-2.5 px-3 text-left font-medium">Club &amp; Manager</th>
                      <th className="py-2.5 px-2.5 text-right font-medium">OVR</th>
                      <th className="py-2.5 px-2.5 text-center font-medium">Form.</th>
                      <th className="py-2.5 px-2.5 text-right font-medium">P</th>
                      <th className="py-2.5 px-2.5 text-right font-medium">GD</th>
                      <th className="py-2.5 px-3 text-right font-medium">Pts</th>
                      <th className="py-2.5 px-3 text-right font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1B2D52]/70">
                    {fullOnlineStandings.map((entry, idx) => {
                      const isMe = entry.uid === (currentUserUid || 'local_user');
                      const gd = entry.goalsFor - entry.goalsAgainst;
                      return (
                        <tr
                          key={entry.uid}
                          className={
                            isMe
                              ? 'bg-[#0088FF]/15'
                              : 'hover:bg-[#12203A]/60 transition-colors'
                          }
                        >
                          <td className="py-2.5 px-3 font-mono text-xs font-bold text-slate-300 tabular-nums">
                            {idx + 1}
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="flex items-center gap-2.5">
                              <span
                                className="w-7 h-7 rounded-lg border border-white/20 flex items-center justify-center font-mono text-[10px] font-extrabold text-white shrink-0"
                                style={{
                                  background: `linear-gradient(135deg, ${entry.primaryColor}, ${entry.secondaryColor})`,
                                }}
                              >
                                {entry.shortName}
                              </span>
                              <div className="min-w-0">
                                <div className={`text-xs font-bold truncate ${isMe ? 'text-[#38BDF8]' : 'text-white'}`}>
                                  {entry.clubName} {isMe ? '(You)' : ''}
                                </div>
                                <div className="text-[10px] font-mono text-slate-400 truncate">
                                  Mgr. {entry.managerName} · {entry.isGeneratedRival ? 'League Rival' : 'Live Manager'}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-2.5 px-2.5 text-right font-mono text-xs font-bold text-white tabular-nums">
                            {entry.clubOvr}
                          </td>
                          <td className="py-2.5 px-2.5 text-center font-mono text-[11px] text-slate-300">
                            {entry.formation}
                          </td>
                          <td className="py-2.5 px-2.5 text-right font-mono text-xs text-slate-300 tabular-nums">
                            {entry.played}
                          </td>
                          <td className="py-2.5 px-2.5 text-right font-mono text-xs text-slate-300 tabular-nums">
                            {gd > 0 ? `+${gd}` : gd}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-xs font-extrabold text-white tabular-nums">
                            {entry.points}
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            {isMe ? (
                              <span className="text-[10px] font-mono text-[#38BDF8] font-bold">
                                ONLINE
                              </span>
                            ) : (
                              <div className="inline-flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => onChallengeOnlineManager?.(entry)}
                                  className="px-2.5 py-1.5 rounded-lg bg-[#FF2800] hover:bg-[#FF3D1A] text-white text-[11px] font-bold inline-flex items-center gap-1 shadow-sm transition-colors whitespace-nowrap"
                                >
                                  <Swords className="w-3 h-3" />
                                  <span>Challenge</span>
                                </button>
                                {onBlockOnlineManager && !entry.isGeneratedRival && (
                                  <button
                                    type="button"
                                    title={`Block ${entry.managerName}`}
                                    onClick={() =>
                                      onBlockOnlineManager(entry.uid, entry.managerName)
                                    }
                                    className="p-1.5 rounded-lg border border-[#1B2D52] bg-[#060B16] text-slate-400 hover:border-[#FF2800] hover:text-[#FF5733] transition-colors"
                                  >
                                    <Ban className="w-3 h-3" />
                                  </button>
                                )}
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Recent Online Head-to-Head Match Feed */}
            <section className="rounded-xl border border-[#1B2D52] bg-[#0D1629] overflow-hidden flex flex-col">
              <div className="px-4 py-3 border-b border-[#1B2D52] flex items-center justify-between">
                <span className="text-xs font-bold text-white uppercase tracking-wider">
                  Live Match Feed
                </span>
                <span className="text-[10px] font-mono text-[#FF5733]">REAL-TIME</span>
              </div>

              <div className="p-3.5 space-y-2.5 flex-1">
                {visibleOnlineMatches.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-400">
                    No head-to-head online matches recorded in this division yet. Challenge any rival from the {activeOnlineLeague.name} table to kick off!
                  </div>
                ) : (
                  visibleOnlineMatches.map((m) => (
                    <div
                      key={m.id}
                      className="rounded-lg border border-[#1B2D52] bg-[#060B16] p-3 space-y-1"
                    >
                      <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                        <span>Round {m.round}</span>
                        <span>Online H2H</span>
                      </div>
                      <div className="flex items-center justify-between gap-2 text-xs font-bold text-white">
                        <span className="truncate">{m.homeClubName}</span>
                        <span className="px-2 py-0.5 rounded bg-[#0088FF]/20 border border-[#0088FF]/40 font-mono text-[#38BDF8] shrink-0">
                          {m.homeGoals} – {m.awayGoals}
                        </span>
                        <span className="truncate text-right">{m.awayClubName}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* Full Season League Table */}
      {subTab === 'table' && (
        <section className="rounded-xl border border-[#1B2D52] bg-[#0D1629] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#060B16] text-xs text-slate-400 border-b border-[#1B2D52]">
                <tr>
                  <th className="py-3 px-4 text-left font-medium">Pos</th>
                  <th className="py-3 px-3 text-left font-medium">Club</th>
                  <th className="py-3 px-3 text-right font-medium">OVR</th>
                  <th className="py-3 px-3 text-right font-medium">P</th>
                  <th className="py-3 px-3 text-right font-medium">W</th>
                  <th className="py-3 px-3 text-right font-medium">D</th>
                  <th className="py-3 px-3 text-right font-medium">L</th>
                  <th className="py-3 px-3 text-right font-medium">GF</th>
                  <th className="py-3 px-3 text-right font-medium">GA</th>
                  <th className="py-3 px-3 text-right font-medium">GD</th>
                  <th className="py-3 px-3 text-left font-medium">Form</th>
                  <th className="py-3 px-4 text-right font-medium">Pts</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1B2D52]/70">
                {table.map((c, idx) => {
                  const gd = c.goalsFor - c.goalsAgainst;
                  const clubOvr = getClubAverageRating(c);
                  return (
                    <tr
                      key={c.id}
                      className={
                        c.isUserClub
                          ? 'bg-[#0088FF]/15'
                          : idx < 4
                          ? 'bg-[#0088FF]/[0.04] hover:bg-slate-800/30'
                          : idx < 6
                          ? 'bg-[#FF2800]/[0.04] hover:bg-slate-800/30'
                          : 'hover:bg-slate-800/30'
                      }
                    >
                      <td className="py-3 px-4 font-mono text-xs tabular-nums">
                        <span
                          className={
                            idx === 0
                              ? 'text-amber-400 font-bold'
                              : idx < 4
                              ? 'text-[#38BDF8] font-semibold'
                              : idx < 6
                              ? 'text-[#FF5733] font-semibold'
                              : 'text-slate-400'
                          }
                        >
                          {idx + 1}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-3">
                          <ClubCrest crest={c.crest} size={26} />
                          <div>
                            <div className={c.isUserClub ? 'text-[#38BDF8] font-semibold' : 'text-slate-100'}>
                              {c.name}
                            </div>
                            <div className="text-[11px] text-slate-500 font-mono">
                              {c.isUserClub
                                ? `You · ${career.manager.name}`
                                : c.isHumanPeer
                                ? `Manager · ${c.peerManagerName ?? 'Peer'}`
                                : 'AI League Fill'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs text-slate-300 tabular-nums">
                        {clubOvr}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-slate-300 tabular-nums">{c.played}</td>
                      <td className="py-3 px-3 text-right font-mono text-slate-300 tabular-nums">{c.won}</td>
                      <td className="py-3 px-3 text-right font-mono text-slate-400 tabular-nums">{c.drawn}</td>
                      <td className="py-3 px-3 text-right font-mono text-slate-400 tabular-nums">{c.lost}</td>
                      <td className="py-3 px-3 text-right font-mono text-slate-300 tabular-nums">{c.goalsFor}</td>
                      <td className="py-3 px-3 text-right font-mono text-slate-300 tabular-nums">{c.goalsAgainst}</td>
                      <td className="py-3 px-3 text-right font-mono text-slate-200 tabular-nums">
                        {gd > 0 ? `+${gd}` : gd}
                      </td>
                      <td className="py-3 px-3 font-mono text-xs tracking-wider">
                        {c.recentForm.length === 0 ? (
                          <span className="text-slate-600">—</span>
                        ) : (
                          c.recentForm.slice(-5).map((r, i) => (
                            <span
                              key={i}
                              className={`mr-1.5 font-semibold ${
                                r === 'W' ? 'text-[#38BDF8]' : r === 'D' ? 'text-slate-400' : 'text-[#FF5733]'
                              }`}
                            >
                              {r}
                            </span>
                          ))
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-white tabular-nums">
                        {c.points}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="px-5 py-3 border-t border-[#1B2D52] text-xs text-slate-400 flex flex-wrap gap-x-4 gap-y-1">
            <span className="text-amber-400 font-medium">#1 Division Champion</span>
            <span aria-hidden="true">·</span>
            <span className="text-[#38BDF8] font-medium">#1–4 Championships Qualification</span>
            <span aria-hidden="true">·</span>
            <span className="text-[#FF5733] font-medium">#5–6 Cup Qualification</span>
            <span aria-hidden="true">·</span>
            <span>1-Month Cycle · Re-Seeded by OVR Next Month</span>
          </div>
        </section>
      )}

      {/* Golden Boot Leaders */}
      {subTab === 'scorers' && (
        <section className="rounded-xl border border-[#1B2D52] bg-[#0D1629] overflow-hidden">
          {topScorers.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-400">
              No goals have been scored in Season {career.season} yet. Play Matchday 1 to open the Golden Boot race.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#060B16] text-xs text-slate-400 border-b border-[#1B2D52]">
                  <tr>
                    <th className="py-3 px-4 text-left font-medium">#</th>
                    <th className="py-3 px-3 text-left font-medium">Player</th>
                    <th className="py-3 px-3 text-left font-medium">Club</th>
                    <th className="py-3 px-3 text-right font-medium">OVR</th>
                    <th className="py-3 px-3 text-right font-medium">Assists</th>
                    <th className="py-3 px-4 text-right font-medium">Goals</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1B2D52]/70">
                  {topScorers.map((row, idx) => (
                    <tr key={row.playerId} className={row.isUser ? 'bg-[#0088FF]/15' : 'hover:bg-slate-800/30'}>
                      <td className="py-3 px-4 font-mono text-xs text-slate-400 tabular-nums">{idx + 1}</td>
                      <td className="py-3 px-3 font-medium text-white">{row.name}</td>
                      <td className="py-3 px-3 text-xs text-slate-300">{row.clubName}</td>
                      <td className="py-3 px-3 text-right font-mono text-slate-300 tabular-nums">{row.rating}</td>
                      <td className="py-3 px-3 text-right font-mono text-slate-300 tabular-nums">{row.assists}</td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-[#FF5733] tabular-nums">
                        {row.goals}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Achievements & Trophy Cabinet */}
      {subTab === 'achievements' && (
        <div className="space-y-5">
          {/* Invite a Friend & Social Achievements Banner */}
          {onOpenInviteFriends && (
            <section className="rounded-xl border border-amber-500/40 bg-gradient-to-r from-amber-500/12 via-[#0D1629] to-emerald-500/12 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-amber-400/15 border border-amber-400/40 flex items-center justify-center shrink-0">
                  <Gift className="w-5 h-5 text-amber-300" />
                </div>
                <div>
                  <div className="text-sm font-bold text-white flex items-center gap-2">
                    <span>Invite Friends &amp; Unlock Social Achievements</span>
                    <span className="text-[11px] font-mono text-emerald-300">
                      {invitedFriendsCount} Invited
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                    Earn <strong className="text-emerald-300">+€3M &amp; +5 Boosts</strong> when a friend joins, plus milestone bonuses and Social Achievements as their club wins matches and climbs the rankings.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenInviteFriends}
                className="px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 shrink-0 transition-colors"
              >
                <Users className="w-3.5 h-3.5" />
                <span>Invite Friends</span>
              </button>
            </section>
          )}

          {career.trophyCabinet.length > 0 && (
            <section className="rounded-xl border border-amber-500/30 bg-[#0D1629] p-5 space-y-3">
              <div className="flex items-center gap-2 text-base font-semibold text-amber-400">
                <Trophy className="w-5 h-5" />
                <span>Club Trophy Cabinet</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {career.trophyCabinet.map((tr, idx) => (
                  <div key={idx} className="p-3.5 rounded-lg bg-[#060B16] border border-[#1B2D52]">
                    <div className="text-sm font-semibold text-white">{tr.competition}</div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      Season {tr.season} · {tr.clubName}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Category Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                ['All', 'Career', 'Matchday', 'Campus', 'Transfers', 'Development', 'Social'] as const
              ).map((cat) => {
                const count =
                  cat === 'All'
                    ? career.achievements.length
                    : career.achievements.filter((a) => a.category === cat).length;
                const active = achCategoryFilter === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setAchCategoryFilter(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                      active
                        ? 'border-[#0088FF] bg-[#0088FF]/20 text-white'
                        : 'border-[#1B2D52] bg-[#0D1629] text-slate-400 hover:text-white'
                    }`}
                  >
                    {cat} ({count})
                  </button>
                );
              })}
            </div>
            <div className="text-xs font-mono text-slate-400">
              Unlocked:{' '}
              <strong className="text-emerald-400">
                {career.achievements.filter((a) => Boolean(a.unlockedAt)).length} /{' '}
                {career.achievements.length}
              </strong>
            </div>
          </div>

          <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {career.achievements
              .filter((ach) => achCategoryFilter === 'All' || ach.category === achCategoryFilter)
              .map((ach) => {
                const unlocked = Boolean(ach.unlockedAt);
                const pct = Math.min(100, Math.round((ach.progress / ach.target) * 100));
                const hiddenSecret = ach.secret && !unlocked;

                return (
                  <div
                    key={ach.id}
                    className={`rounded-xl border p-4 flex items-start gap-4 ${
                      unlocked
                        ? 'border-[#0088FF]/55 bg-[#0D1629]'
                        : ach.category === 'Social'
                        ? 'border-amber-500/30 bg-[#0D1629]/70'
                        : 'border-[#1B2D52] bg-[#0D1629]/60'
                    }`}
                  >
                    <div
                      className={`w-11 h-11 rounded-lg flex items-center justify-center shrink-0 border ${
                        unlocked
                          ? 'bg-[#0088FF]/15 border-[#0088FF]/45 text-[#38BDF8]'
                          : ach.category === 'Social'
                          ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                          : 'bg-[#060B16] border-[#1B2D52] text-slate-500'
                      }`}
                    >
                      {unlocked ? (
                        <Award className="w-5 h-5" />
                      ) : ach.category === 'Social' ? (
                        <Users className="w-4 h-4" />
                      ) : (
                        <Lock className="w-4 h-4" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-sm font-semibold text-white truncate">
                          {hiddenSecret ? 'Secret Achievement' : ach.title}
                        </div>
                        <span
                          className={`text-xs font-mono shrink-0 ${
                            ach.rarity === 'Ultra Rare'
                              ? 'text-amber-400'
                              : ach.rarity === 'Rare'
                              ? 'text-[#38BDF8]'
                              : 'text-[#FF5733]'
                          }`}
                        >
                          {ach.rarity}
                        </span>
                      </div>

                      <p className="text-xs text-slate-400 leading-relaxed">
                        {hiddenSecret
                          ? 'Play more seasons and manage your club finances to reveal.'
                          : ach.description}
                      </p>

                      {(ach.rewardCash || ach.rewardBoostShots) && !hiddenSecret && (
                        <div className="text-[11px] font-mono text-emerald-400">
                          Reward:{' '}
                          {ach.rewardCash ? `+€${(ach.rewardCash / 1_000_000).toFixed(1)}M` : ''}
                          {ach.rewardCash && ach.rewardBoostShots ? ' · ' : ''}
                          {ach.rewardBoostShots ? `+${ach.rewardBoostShots} Boosts` : ''}
                        </div>
                      )}

                      <div className="flex items-center justify-between gap-3 pt-1">
                        <div className="flex-1 h-1.5 bg-[#060B16] rounded-full overflow-hidden">
                          <div
                            className={`h-full ${
                              unlocked
                                ? 'bg-gradient-to-r from-[#0088FF] to-[#FF2800]'
                                : 'bg-slate-600'
                            }`}
                            style={{ width: `${unlocked ? 100 : pct}%` }}
                          />
                        </div>
                        <span className="text-[11px] font-mono text-slate-400 tabular-nums shrink-0">
                          {unlocked
                            ? 'Earned'
                            : `${Math.min(ach.progress, ach.target)} / ${ach.target}`}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
          </section>
        </div>
      )}
    </div>
  );
};
