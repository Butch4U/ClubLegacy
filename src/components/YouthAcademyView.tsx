import React, { useMemo } from 'react';
import {
  Banknote,
  CheckCircle2,
  Clock,
  Flame,
  GraduationCap,
  PlayCircle,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import {
  AcademyProspect,
  Club,
  DailyYouthIntakeState,
  PlayerSkills,
  Position,
  YouthIntakeCandidate,
} from '../types/game';
import {
  getNextDailyIntakeSlot,
  getTraineeProgress,
  normalizeAcademyProspect,
  PRODIGY_TRAINING_DAYS,
  STANDARD_TRAINING_DAYS,
} from '../data/youthAcademyEngine';
import { formatMidnightResetCountdown } from '../data/liveOpsCatalog';
import { formatMoney } from '../data/assets';
import { SpecialPlayerTag } from './SpecialPlayerTag';

interface YouthAcademyViewProps {
  club: Club;
  academy: AcademyProspect[];
  dailyIntake: DailyYouthIntakeState;
  nowMs: number;
  videoFastTrackRemaining: number;
  onSignDailyCandidate: (candidateId: string) => void;
  onHireProspect: (prospectId: string) => void;
  onSellProspect: (prospectId: string) => void;
  onOpenFastTrackVideo: () => void;
}

const POSITION_TEXT_STYLES: Record<Position, string> = {
  GK: 'text-amber-300',
  DEF: 'text-sky-300',
  MID: 'text-emerald-300',
  FWD: 'text-[#FF6B50]',
};

const SKILL_KEYS: { key: keyof PlayerSkills; label: string }[] = [
  { key: 'pace', label: 'PAC' },
  { key: 'shooting', label: 'SHO' },
  { key: 'passing', label: 'PAS' },
  { key: 'dribbling', label: 'DRI' },
  { key: 'defending', label: 'DEF' },
  { key: 'physical', label: 'PHY' },
];

const SkillBarsGrid: React.FC<{ skills: PlayerSkills; compact?: boolean }> = ({
  skills,
  compact = false,
}) => (
  <div className={`grid grid-cols-3 ${compact ? 'gap-x-3 gap-y-1.5' : 'gap-x-3.5 gap-y-2'}`}>
    {SKILL_KEYS.map(({ key, label }) => {
      const val = skills[key];
      const barTone =
        val >= 80
          ? 'bg-emerald-400'
          : val >= 70
          ? 'bg-[#38BDF8]'
          : val >= 60
          ? 'bg-amber-400'
          : 'bg-slate-500';
      return (
        <div key={key} className="space-y-0.5">
          <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
            <span className="text-slate-400">{label}</span>
            <span className="font-bold text-slate-100">{val}</span>
          </div>
          <div className="h-1 bg-slate-800 rounded-full overflow-hidden">
            <div
              className={`h-full ${barTone} transition-transform duration-200`}
              style={{ width: `${Math.min(100, Math.max(12, val))}%` }}
            />
          </div>
        </div>
      );
    })}
  </div>
);

export const YouthAcademyView: React.FC<YouthAcademyViewProps> = ({
  club,
  academy,
  dailyIntake,
  nowMs,
  videoFastTrackRemaining,
  onSignDailyCandidate,
  onHireProspect,
  onSellProspect,
  onOpenFastTrackVideo,
}) => {
  const nextSlot = getNextDailyIntakeSlot(dailyIntake.signedCount);
  const resetCountdown = formatMidnightResetCountdown(nowMs);

  const traineeEntries = useMemo(() => {
    return academy
      .map((raw) => {
        const prospect = normalizeAcademyProspect(raw, nowMs);
        const progress = getTraineeProgress(prospect, nowMs);
        return { prospect, progress };
      })
      .sort((a, b) => {
        if (a.progress.isReady !== b.progress.isReady) {
          return a.progress.isReady ? -1 : 1;
        }
        if (a.progress.isProdigy !== b.progress.isProdigy) {
          return a.progress.isProdigy ? -1 : 1;
        }
        return b.progress.pct - a.progress.pct;
      });
  }, [academy, nowMs]);

  const readyCount = traineeEntries.filter((e) => e.progress.isReady).length;
  const prodigyCount = traineeEntries.filter((e) => e.progress.isProdigy).length;

  const renderCandidateCard = (candidate: YouthIntakeCandidate) => {
    const alreadySigned = Boolean(candidate.signed);
    const disabled = alreadySigned || nextSlot.isMaxed;

    const actionLabel = alreadySigned
      ? 'Signed into Academy'
      : nextSlot.isFree
      ? 'Sign Free (1st Today)'
      : `Sign for ${nextSlot.priceLabel}`;

    const buttonClass = alreadySigned
      ? 'border border-emerald-500/35 bg-emerald-500/10 text-emerald-300 cursor-default'
      : nextSlot.isFree
      ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold'
      : 'bg-[#0088FF] hover:bg-[#1996FF] text-white font-bold';

    return (
      <article
        key={candidate.id}
        className="rounded-xl border border-[#1B2D52] bg-[#0B1426] p-4 flex flex-col justify-between gap-4"
      >
        <div className="space-y-3">
          {/* Top identity row */}
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs font-mono">
                <span className={`font-bold ${POSITION_TEXT_STYLES[candidate.position]}`}>
                  {candidate.position}
                </span>
                <span className="text-slate-600" aria-hidden="true">
                  ·
                </span>
                <span className="text-slate-300 tabular-nums">Age {candidate.age}</span>
                <span className="text-slate-600" aria-hidden="true">
                  ·
                </span>
                <span className="text-slate-400 truncate">{candidate.nationality}</span>
              </div>
              <h3 className="text-base font-bold text-white leading-snug truncate mt-1">
                {candidate.name}
              </h3>
              <div className="text-xs text-slate-400 mt-0.5 truncate">
                {candidate.trait} · {candidate.preferredFoot} foot
              </div>
            </div>

            {/* OVR / POT readout */}
            <div className="text-right shrink-0 font-mono tabular-nums">
              <div className="text-xl font-extrabold text-white leading-none">
                {candidate.rating}
              </div>
              <div className="text-[11px] text-[#38BDF8] mt-1">POT {candidate.potential}</div>
            </div>
          </div>

          <div className="border-t border-[#1B2D52]/80 pt-3">
            <SkillBarsGrid skills={candidate.skills} />
          </div>
        </div>

        <div className="space-y-1.5 pt-1">
          <button
            type="button"
            disabled={disabled}
            onClick={() => onSignDailyCandidate(candidate.id)}
            className={`w-full min-h-[40px] px-4 py-2 rounded-lg text-xs transition-colors flex items-center justify-center gap-2 whitespace-nowrap ${buttonClass}`}
          >
            {alreadySigned ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <UserPlus className="w-4 h-4 shrink-0" />
            )}
            <span>{actionLabel}</span>
          </button>
          {!alreadySigned && !nextSlot.isFree && !nextSlot.isMaxed && (
            <div className="text-[11px] text-slate-400 text-center">
              Secure checkout via PayPal or Debit/Credit Card
            </div>
          )}
        </div>
      </article>
    );
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Page Header & Key Academy Summary */}
      <section className="rounded-xl border border-[#1B2D52] bg-[#0B1426] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <GraduationCap className="w-5 h-5 text-[#38BDF8] shrink-0" />
            <h2 className="font-display text-xl sm:text-2xl font-bold text-white leading-tight">
              Youth Academy
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-300">
            Academy Lv.{club.facilities.academyLevel} · Ages 16+ · {traineeEntries.length} in
            training · {readyCount} ready to decide
            {prodigyCount > 0 ? ` · ${prodigyCount} PRODIGY` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="text-xs font-mono text-slate-300 tabular-nums">
            <span className="text-slate-400">Daily Intake:</span>{' '}
            <span className="text-white font-bold">{dailyIntake.signedCount}/3 signed</span>
            <span className="mx-2 text-slate-600" aria-hidden="true">
              ·
            </span>
            <span className="text-slate-400">Next refresh in</span>{' '}
            <span className="text-[#38BDF8] font-bold">{resetCountdown}</span>
          </div>

          {academy.length > 0 && (
            <button
              type="button"
              disabled={videoFastTrackRemaining <= 0}
              onClick={onOpenFastTrackVideo}
              className="min-h-[40px] px-4 py-2 rounded-lg border border-[#0088FF]/50 bg-[#0088FF]/15 hover:bg-[#0088FF]/25 disabled:opacity-45 disabled:cursor-not-allowed text-xs font-semibold text-[#38BDF8] flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <PlayCircle className="w-4 h-4 shrink-0" />
              <span>
                {videoFastTrackRemaining > 0
                  ? `Fast-Track +2 Days (${videoFastTrackRemaining} left)`
                  : 'Fast-Track Used Today'}
              </span>
            </button>
          )}
        </div>
      </section>

      {/* Section 1: Daily 3 Youth Candidates */}
      <section className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-white">Today&apos;s Youth Intake (3 Options)</h3>
            <p className="text-xs text-slate-400">
              1st signing each day is free · 2nd signing is €2.99 · 3rd signing is €5.99
            </p>
          </div>
          <div className="text-xs font-mono text-slate-300 tabular-nums">
            {nextSlot.isMaxed ? (
              <span className="text-emerald-300">All 3 daily options signed</span>
            ) : nextSlot.isFree ? (
              <span className="text-emerald-300">Next signing: Free (Slot 1 of 3)</span>
            ) : (
              <span className="text-[#38BDF8]">
                Next signing: {nextSlot.priceLabel} (Slot {nextSlot.slotNumber} of 3)
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {dailyIntake.candidates.map(renderCandidateCard)}
        </div>
      </section>

      {/* Section 2: Active Academy Training Roster */}
      <section className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-white">
              Academy Training Squad ({traineeEntries.length})
            </h3>
            <p className="text-xs text-slate-400">
              Trainees graduate after {STANDARD_TRAINING_DAYS} days — or on Day{' '}
              {PRODIGY_TRAINING_DAYS} if they break through as a{' '}
              <SpecialPlayerTag label="PRODIGY" size="xs" showIcon={false} />.
            </p>
          </div>
        </div>

        {traineeEntries.length === 0 ? (
          <div className="rounded-xl border border-[#1B2D52] bg-[#0B1426] p-8 text-center space-y-2">
            <GraduationCap className="w-8 h-8 text-slate-500 mx-auto" />
            <div className="text-sm font-semibold text-white">No Youth Players in Training</div>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              Sign your free youth prospect from Today&apos;s Youth Intake above to start their
              10-day Academy development program.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {traineeEntries.map(({ prospect, progress }) => {
              const skills = prospect.skills ?? {
                pace: prospect.rating,
                shooting: prospect.rating,
                passing: prospect.rating,
                dribbling: prospect.rating,
                defending: prospect.rating,
                physical: prospect.rating,
              };

              return (
                <article
                  key={prospect.id}
                  className={`rounded-xl border p-4 space-y-4 ${
                    progress.isProdigy
                      ? 'border-[#FF2800]/45 bg-[#120D1A]'
                      : 'border-[#1B2D52] bg-[#0B1426]'
                  }`}
                >
                  {/* Header row */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`font-mono text-xs font-bold ${POSITION_TEXT_STYLES[prospect.position]}`}
                        >
                          {prospect.position}
                        </span>
                        <h4 className="text-base font-bold text-white truncate">
                          {prospect.name}
                        </h4>
                        {progress.isProdigy && <SpecialPlayerTag label="PRODIGY" size="sm" />}
                      </div>
                      <div className="text-xs text-slate-400 font-mono tabular-nums">
                        Age {prospect.age} · {prospect.nationality} ·{' '}
                        {prospect.preferredFoot ?? 'Right'} foot · {prospect.trait}
                      </div>
                    </div>

                    <div className="text-right shrink-0 font-mono tabular-nums">
                      <div className="text-lg font-extrabold text-white leading-none">
                        OVR {progress.effectiveRating}
                      </div>
                      <div
                        className={`text-[11px] mt-1 ${
                          progress.isProdigy ? 'text-[#FF6B50] font-bold' : 'text-[#38BDF8]'
                        }`}
                      >
                        POT {prospect.potential}
                      </div>
                    </div>
                  </div>

                  {/* Skills Grid */}
                  <SkillBarsGrid skills={skills} compact />

                  {/* Training Day Progress */}
                  <div className="space-y-1.5 pt-1 border-t border-white/10">
                    <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                      <span className="text-slate-300 flex items-center gap-1.5">
                        {progress.isProdigy ? (
                          <Flame className="w-3.5 h-3.5 text-[#FF2800] shrink-0" />
                        ) : (
                          <Clock className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
                        )}
                        <span>
                          Day {progress.daysTrained} / {progress.daysRequired}
                          {progress.isProdigy ? ' · Early Day 8 Graduation' : ' · Standard Training'}
                        </span>
                      </span>
                      <span
                        className={
                          progress.isReady
                            ? 'text-emerald-300 font-bold'
                            : 'text-slate-400'
                        }
                      >
                        {progress.isReady
                          ? 'Ready: Hire or Sell'
                          : `${progress.daysRemaining} ${
                              progress.daysRemaining === 1 ? 'day' : 'days'
                            } left`}
                      </span>
                    </div>

                    <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all duration-200 ${
                          progress.isReady
                            ? 'bg-emerald-400'
                            : progress.isProdigy
                            ? 'bg-[#FF2800]'
                            : 'bg-[#0088FF]'
                        }`}
                        style={{ width: `${progress.pct}%` }}
                      />
                    </div>
                  </div>

                  {/* Decision Actions: Hire or Sell */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                    <button
                      type="button"
                      disabled={!progress.isReady}
                      onClick={() => onHireProspect(prospect.id)}
                      className={`min-h-[40px] px-4 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
                        progress.isReady
                          ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                          : 'border border-slate-700/80 bg-[#081020] text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <UserCheck className="w-4 h-4 shrink-0" />
                      <span>
                        {progress.isReady
                          ? 'Hire to First Team'
                          : `Hire on Day ${progress.daysRequired}`}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={!progress.isReady}
                      onClick={() => onSellProspect(prospect.id)}
                      className={`min-h-[40px] px-4 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
                        progress.isReady
                          ? 'bg-[#0088FF] hover:bg-[#1996FF] text-white'
                          : 'border border-slate-700/80 bg-[#081020] text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <Banknote className="w-4 h-4 shrink-0" />
                      <span className="tabular-nums">
                        {progress.isReady
                          ? `Sell (${formatMoney(progress.sellValue)})`
                          : `Est. Sell ${formatMoney(progress.sellValue)}`}
                      </span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Academy Program Overview */}
      <section className="rounded-xl border border-[#1B2D52] bg-[#081020] p-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-slate-300">
        <div className="space-y-1">
          <div className="font-semibold text-white">Daily 3-Prospect Intake</div>
          <p className="text-slate-400 leading-relaxed">
            Three young players (ages 16+) arrive each day with different positions and skill
            profiles. Sign 1 free daily, a 2nd for €2.99, and a 3rd for €5.99.
          </p>
        </div>
        <div className="space-y-1">
          <div className="font-semibold text-white">10-Day Development Program</div>
          <p className="text-slate-400 leading-relaxed">
            Signed youth prospects train for 10 days to grow their rating. Once ready, hire them
            into your senior squad or sell them directly for club transfer funds.
          </p>
        </div>
        <div className="space-y-1">
          <div className="font-semibold text-white flex items-center gap-1.5">
            <SpecialPlayerTag label="PRODIGY" size="xs" />
            <span>Early Day 8 Breakthrough</span>
          </div>
          <p className="text-slate-400 leading-relaxed">
            Every now and then a signed trainee breaks through as a PRODIGY, boosting their
            potential and unlocking Hire or Sell early on Day 8.
          </p>
        </div>
      </section>
    </div>
  );
};
