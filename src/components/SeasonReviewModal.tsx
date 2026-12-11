import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  CheckCircle2,
  Coins,
  ShieldCheck,
  Trophy,
  Wrench,
  X,
} from 'lucide-react';
import { formatMoney } from '../data/assets';
import { RETIRE_AGE } from '../data/campusConfig';
import { buildSeasonRecap } from '../data/liveOpsCatalog';
import { sortLeagueTable } from '../data/clubGenerator';
import { CareerState, Club } from '../types/game';

interface SeasonReviewModalProps {
  open: boolean;
  career: CareerState;
  club: Club;
  seasonFinished: boolean;
  onClose: () => void;
  onStartNextSeason: () => void;
}

export const SeasonReviewModal: React.FC<SeasonReviewModalProps> = ({
  open,
  career,
  club,
  seasonFinished,
  onClose,
  onStartNextSeason,
}) => {
  if (!open) return null;

  const sortedTable = sortLeagueTable(career.clubs);
  const rank = Math.max(1, sortedTable.findIndex((c) => c.id === club.id) + 1);
  const recap = buildSeasonRecap(career, club, rank);

  const gradeColors: Record<typeof recap.grade, string> = {
    S: 'from-[#FF2800] via-[#FF5733] to-[#0088FF] border-[#FF2800]',
    A: 'from-[#0088FF] to-[#38BDF8] border-[#0088FF]',
    B: 'from-[#0088FF] to-[#1D4ED8] border-[#0088FF]',
    C: 'from-slate-600 to-slate-700 border-slate-500',
    D: 'from-[#991B1B] to-[#FF2800] border-[#FF2800]',
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="End of Season Achievements and Failures Report"
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto"
    >
      <div className="w-full max-w-3xl max-h-[92vh] rounded-2xl border-2 border-[#0088FF]/60 bg-[#081020] shadow-2xl shadow-[#0088FF]/20 flex flex-col overflow-hidden my-auto">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#1B2D52] bg-gradient-to-r from-[#101E42] via-[#0B1325] to-[#260B15] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3.5 min-w-0">
            <div
              className={`w-14 h-14 rounded-2xl border-2 bg-gradient-to-br ${gradeColors[recap.grade]} flex flex-col items-center justify-center text-white shadow-lg shrink-0`}
            >
              <span className="text-[9px] font-mono uppercase tracking-wider opacity-90">Grade</span>
              <span className="font-display text-3xl font-extrabold leading-none">{recap.grade}</span>
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#38BDF8]">
                {seasonFinished
                  ? `${career.monthLabel ?? `Month ${career.season}`} Complete · Board Review`
                  : `${career.monthLabel ?? `Month ${career.season}`} · Live Progress Report`}
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white leading-tight truncate">
                {club.name} — Season Summary
              </h2>
              <div className="text-xs font-semibold text-[#FF7A63] mt-0.5">
                {recap.qualificationLabel}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close season review"
            className="p-2 rounded-lg border border-[#1B2D52] text-slate-300 hover:text-white hover:bg-[#1B2D52] transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="rounded-xl border border-[#1B2D52] bg-[#0D1629] p-3">
              <div className="flex items-center gap-1.5 text-[10px] font-mono text-slate-400 uppercase">
                <Trophy className="w-3.5 h-3.5 text-[#38BDF8]" />
                League Rank
              </div>
              <div className="font-mono text-xl font-bold text-white mt-1 tabular-nums">
                #{recap.rank} <span className="text-xs text-slate-400">/ {recap.totalClubs}</span>
              </div>
              <div className="text-[11px] font-mono text-[#38BDF8]">
                {club.points} pts ({club.won}W {club.drawn}D {club.lost}L)
              </div>
            </div>

            <div className="rounded-xl border border-[#1B2D52] bg-[#0D1629] p-3">
              <div className="flex items-center gap-1.5 text-[10px] font-mono text-slate-400 uppercase">
                <Award className="w-3.5 h-3.5 text-[#FF5733]" />
                Top Scorer
              </div>
              <div className="text-xs font-bold text-white mt-1.5 leading-snug">
                {recap.topScorerLabel}
              </div>
              <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                GF {club.goalsFor} · GA {club.goalsAgainst}
              </div>
            </div>

            <div className="rounded-xl border border-[#1B2D52] bg-[#0D1629] p-3">
              <div className="flex items-center gap-1.5 text-[10px] font-mono text-slate-400 uppercase">
                <Coins className="w-3.5 h-3.5 text-[#38BDF8]" />
                Net Cash Flow
              </div>
              <div
                className={`font-mono text-base font-bold mt-1.5 tabular-nums ${
                  recap.netSeasonCash >= 0 ? 'text-emerald-400' : 'text-[#FF5733]'
                }`}
              >
                {recap.netSeasonCash >= 0 ? '+' : ''}
                {formatMoney(recap.netSeasonCash)}
              </div>
              <div className="text-[11px] font-mono text-slate-400">
                Treasury {formatMoney(club.budget)}
              </div>
            </div>

            <div className="rounded-xl border border-[#1B2D52] bg-[#0D1629] p-3">
              <div className="flex items-center gap-1.5 text-[10px] font-mono text-slate-400 uppercase">
                <Wrench className="w-3.5 h-3.5 text-[#FF5733]" />
                Campus &amp; Squad
              </div>
              <div className="font-mono text-base font-bold text-white mt-1.5 tabular-nums">
                {recap.avgCampusCondition}% Cond
              </div>
              <div className="text-[11px] font-mono text-slate-400">
                {recap.retiringSoonCount} retiring at {RETIRE_AGE}
              </div>
            </div>
          </div>

          {/* Achievements vs Failures Split */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {/* Achievements */}
            <div className="rounded-xl border border-[#0088FF]/45 bg-[#0B172F] p-4 space-y-2.5">
              <div className="flex items-center gap-2 pb-2 border-b border-[#1B2D52]">
                <ShieldCheck className="w-4 h-4 text-[#38BDF8]" />
                <h3 className="text-sm font-bold text-white">Season Achievements</h3>
                <span className="ml-auto font-mono text-[11px] text-[#38BDF8]">
                  {recap.achievements.length}
                </span>
              </div>
              <ul className="space-y-2">
                {recap.achievements.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-xs text-slate-200 leading-relaxed">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Failures & Warnings */}
            <div className="rounded-xl border border-[#FF2800]/45 bg-[#1D0D17] p-4 space-y-2.5">
              <div className="flex items-center gap-2 pb-2 border-b border-[#FF2800]/25">
                <AlertTriangle className="w-4 h-4 text-[#FF5733]" />
                <h3 className="text-sm font-bold text-white">Failures &amp; Areas to Fix</h3>
                <span className="ml-auto font-mono text-[11px] text-[#FF7A63]">
                  {recap.failures.length}
                </span>
              </div>
              <ul className="space-y-2">
                {recap.failures.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-xs text-slate-200 leading-relaxed">
                    <AlertTriangle className="w-4 h-4 text-[#FF5733] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-[#1B2D52] bg-[#0B1428] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <span className="text-xs text-slate-400">
            {seasonFinished
              ? `Next month's division re-seeds strictly within ≤10 OVR spread; players aged ${RETIRE_AGE} retire cleanly.`
              : `Finish all ${career.totalRounds ?? 22} rounds of the 1-month league to unlock monthly division re-seeding.`}
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-[#1B2D52] text-xs font-semibold text-slate-300 hover:bg-[#1B2D52] transition-colors"
            >
              {seasonFinished ? 'Review Hub First' : 'Close Report'}
            </button>

            {seasonFinished && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onStartNextSeason();
                }}
                className="px-4 py-2 rounded-lg bg-gradient-to-r from-[#0088FF] to-[#FF2800] hover:brightness-110 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg transition-all"
              >
                <span>Re-Seed &amp; Start Month {career.season + 1}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
