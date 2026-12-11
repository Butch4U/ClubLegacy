import React, { useMemo } from 'react';
import { Activity, Handshake, Play, Sparkles, X } from 'lucide-react';
import { getClubAverageRating } from '../data/clubGenerator';
import { Club } from '../types/game';
import { ClubCrest } from './ClubCrest';

interface FriendlyMatchModalProps {
  open: boolean;
  userClub: Club;
  rivals: Club[];
  onClose: () => void;
  onStartFriendly: (opponentId: string) => void;
}

export const FriendlyMatchModal: React.FC<FriendlyMatchModalProps> = ({
  open,
  userClub,
  rivals,
  onClose,
  onStartFriendly,
}) => {
  const userOvr = useMemo(() => getClubAverageRating(userClub), [userClub]);
  const sortedRivals = useMemo(
    () =>
      [...rivals].sort(
        (a, b) =>
          Math.abs(getClubAverageRating(a) - userOvr) -
          Math.abs(getClubAverageRating(b) - userOvr)
      ),
    [rivals, userOvr]
  );

  if (!open) return null;

  const avgXiStamina = Math.round(
    userClub.startingIds
      .map((id) => userClub.squad.find((p) => p.id === id)?.stamina ?? 80)
      .reduce((a, b) => a + b, 0) / Math.max(1, userClub.startingIds.length)
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Schedule Friendly Match"
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto"
    >
      <div className="w-full max-w-2xl max-h-[90vh] rounded-2xl border-2 border-[#0088FF]/60 bg-[#081020] shadow-2xl flex flex-col overflow-hidden my-auto">
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#1B2D52] bg-gradient-to-r from-[#0E1C3D] via-[#0B1325] to-[#230B14] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#0088FF] to-[#FF2800] flex items-center justify-center text-white shadow-lg shrink-0">
              <Handshake className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#38BDF8]">
                Exhibition Fixture · Tactical Prep
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-white leading-tight truncate">
                Play Friendly Match
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Friendly Match picker"
            className="p-2 rounded-lg border border-[#1B2D52] text-slate-300 hover:text-white hover:bg-[#1B2D52] transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Friendly Rules Info Banner */}
        <div className="px-4 sm:px-5 py-3 bg-[#0C162B] border-b border-[#1B2D52] grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs shrink-0">
          <div className="rounded-lg border border-[#0088FF]/35 bg-[#060B16] px-3 py-2 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#38BDF8] shrink-0" />
            <div>
              <div className="font-bold text-white">~45% Squad XP</div>
              <div className="text-[10px] text-slate-400">Slower growth than League</div>
            </div>
          </div>
          <div className="rounded-lg border border-emerald-500/35 bg-[#060B16] px-3 py-2 flex items-center gap-2">
            <Activity className="w-4 h-4 text-emerald-400 shrink-0" />
            <div>
              <div className="font-bold text-white">~60% Stamina Cost</div>
              <div className="text-[10px] text-slate-400">Lighter drain · XI avg {avgXiStamina}%</div>
            </div>
          </div>
          <div className="rounded-lg border border-[#FF2800]/35 bg-[#060B16] px-3 py-2 flex items-center gap-2">
            <Handshake className="w-4 h-4 text-[#FF7A63] shrink-0" />
            <div>
              <div className="font-bold text-white">Zero Table Risk</div>
              <div className="text-[10px] text-slate-400">Builds Cohesion &amp; Sharpness</div>
            </div>
          </div>
        </div>

        {/* Rival Selector List */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-2">
          {sortedRivals.map((rival) => {
            const rivalOvr = getClubAverageRating(rival);
            const diff = rivalOvr - userOvr;
            return (
              <div
                key={rival.id}
                className="rounded-xl border border-[#1B2D52] hover:border-[#0088FF]/65 bg-[#0C1528] p-3 flex items-center justify-between gap-3 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <ClubCrest crest={rival.crest} size={38} />
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-white truncate">{rival.name}</div>
                    <div className="text-[11px] font-mono text-slate-400 flex flex-wrap items-center gap-2">
                      <span>OVR {rivalOvr}</span>
                      <span
                        className={
                          diff > 1
                            ? 'text-[#FF7A63]'
                            : diff < -1
                            ? 'text-emerald-400'
                            : 'text-[#38BDF8]'
                        }
                      >
                        ({diff > 0 ? `+${diff}` : diff} vs your {userOvr})
                      </span>
                      <span>· {rival.tactics.formation}</span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onStartFriendly(rival.id);
                  }}
                  className="px-3.5 py-2 rounded-lg bg-gradient-to-r from-[#0088FF] to-[#FF2800] hover:brightness-110 text-white text-xs font-bold flex items-center gap-1.5 shrink-0 whitespace-nowrap shadow-md"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Kick Off</span>
                </button>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-5 py-3 border-t border-[#1B2D52] bg-[#0A1326] flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              const randomRival = sortedRivals[Math.floor(Math.random() * sortedRivals.length)];
              if (randomRival) {
                onClose();
                onStartFriendly(randomRival.id);
              }
            }}
            className="px-3.5 py-2 rounded-lg border border-[#0088FF]/55 bg-[#0088FF]/15 hover:bg-[#0088FF] text-white text-xs font-bold transition-colors"
          >
            Quick Random Rival
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-[#1B2D52] text-xs font-semibold text-slate-300 hover:bg-[#1B2D52]"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};
