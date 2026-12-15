import React, { useState } from 'react';
import { Clock, Wrench } from 'lucide-react';
import {
  FACILITY_BLUEPRINTS,
  MAX_FACILITY_LEVEL,
  formatRemainingCountdown,
  getAverageCampusCondition,
  getFacilityCondition,
  getFacilityLevel,
} from '../data/campusConfig';
import { Club, FacilityKey } from '../types/game';

export type VisualGroundZoneKey = FacilityKey;

interface ClubGroundsMapProps {
  club: Club;
  selectedZone: VisualGroundZoneKey;
  onSelectZone: (key: VisualGroundZoneKey) => void;
  attendancePct: number;
  nowMs: number;
}

const CAMPUS_MAP_SRC = '/src/assets/images/campus_caricature_map_1796847629455.jpg';

export const ClubGroundsMap: React.FC<ClubGroundsMapProps> = React.memo(({
  club,
  selectedZone,
  onSelectZone,
  attendancePct,
  nowMs,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  const avgCond = getAverageCampusCondition(club);
  const buildingsNeedingMaint = FACILITY_BLUEPRINTS.filter(
    (bp) => getFacilityCondition(club, bp.key) < 100
  );
  const activeUpgradesCount = FACILITY_BLUEPRINTS.filter((bp) =>
    Boolean(club.facilityUpgrades?.[bp.key])
  ).length;

  const handleCycleMaintenanceAlert = () => {
    if (buildingsNeedingMaint.length === 0) return;
    const curIdx = buildingsNeedingMaint.findIndex((b) => b.key === selectedZone);
    const next = buildingsNeedingMaint[(curIdx + 1) % buildingsNeedingMaint.length];
    onSelectZone(next.key);
  };

  return (
    <div className="rounded-xl border border-[#1B2D52] bg-[#0B1222] overflow-hidden shadow-xl">
      {/* Top Eleven-Inspired Campus HUD Header in Electric Blue & Ferrari Red */}
      <div className="px-4 py-2.5 border-b border-[#1B2D52] flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-[#0A152B] via-[#0E1B36] to-[#1A0D18]">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-[#0088FF]/20 border border-[#0088FF]/50 flex items-center justify-center font-display text-base font-bold text-[#38BDF8] shrink-0">
            C
          </div>
          <div className="min-w-0">
            <div className="text-[11px] font-mono text-[#38BDF8] tracking-wide">
              CLUB CAMPUS · TAP ANY BUILDING TO UPGRADE OR MAINTAIN
            </div>
            <h3 className="font-display text-xl font-bold text-white leading-none truncate">
              {club.stadiumName} Complex
            </h3>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums text-slate-300">
          {buildingsNeedingMaint.length > 0 && (
            <button
              type="button"
              onClick={handleCycleMaintenanceAlert}
              title="Jump to next building needing maintenance"
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FF2800]/20 border border-[#FF2800] text-white hover:bg-[#FF2800]/30 transition-colors shrink-0"
            >
              <Wrench className="w-3.5 h-3.5 text-[#FF5733] shrink-0" />
              <span className="text-[11px] font-sans font-semibold whitespace-nowrap">
                Maintain ({buildingsNeedingMaint.length})
              </span>
            </button>
          )}
          <span>
            Avg Condition{' '}
            <strong className={avgCond === 100 ? 'text-[#38BDF8]' : avgCond >= 75 ? 'text-amber-400' : 'text-[#FF2800]'}>
              {avgCond}%
            </strong>
          </span>
          <span>
            Fill <strong className="text-[#38BDF8]">{attendancePct}%</strong>
          </span>
          <span>
            Fans <strong className="text-white">{(club.fanCount ?? 12_500).toLocaleString()}</strong>
          </span>
          {activeUpgradesCount > 0 && (
            <span className="text-[#38BDF8]">
              {activeUpgradesCount} Building{activeUpgradesCount > 1 ? 's' : ''} Upgrading
            </span>
          )}
        </div>
      </div>

      {/* Isometric Club Campus Canvas */}
      <div className="relative w-full aspect-[16/9] min-h-[290px] bg-[#0A1628] overflow-hidden select-none">
        {!imgFailed ? (
          <img
            src={CAMPUS_MAP_SRC}
            alt={`${club.stadiumName} football campus`}
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          /* Stylized SVG fallback if image cannot load */
          <div className="w-full h-full bg-gradient-to-b from-[#0E3A68] via-[#1B5E3A] to-[#123D2B] flex items-center justify-center">
            <span className="font-display text-2xl font-bold text-white/80">
              {club.stadiumName} Campus Grounds
            </span>
          </div>
        )}

        {/* Subtle bottom & top contrast scrim so floating HUD markers pop cleanly */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#060B16]/45 via-transparent to-[#060B16]/55" />

        {/* 8 Clickable Campus Building Hotspots (including Club Museum) */}
        {FACILITY_BLUEPRINTS.map((bp) => {
          const level = getFacilityLevel(club, bp.key);
          const condition = getFacilityCondition(club, bp.key);
          const job = club.facilityUpgrades?.[bp.key];
          const remainingMs = job ? Math.max(0, Date.parse(job.completesAt) - nowMs) : 0;
          const isSelected = selectedZone === bp.key;
          const needsMaint = condition < 100;

          return (
            <button
              key={bp.key}
              type="button"
              onClick={() => onSelectZone(bp.key)}
              style={{ left: `${bp.mapX}%`, top: `${bp.mapY}%` }}
              className={`group absolute -translate-x-1/2 -translate-y-1/2 z-10 text-left transition-transform duration-150 focus:outline-none ${
                isSelected ? 'scale-105 z-20' : 'hover:scale-105'
              }`}
            >
              <div
                className={`px-1.5 sm:px-2 py-1 rounded-lg backdrop-blur-md border shadow-lg transition-colors min-w-[68px] sm:min-w-[98px] ${
                  isSelected
                    ? 'bg-[#07152E]/95 border-[#0099FF] ring-2 ring-[#0099FF]/50'
                    : needsMaint
                    ? 'bg-[#0B1120]/90 border-[#FF2800]/75 hover:border-[#0099FF]'
                    : 'bg-[#08101F]/88 border-slate-500/60 hover:border-[#0099FF]'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5 text-[8px] sm:text-[10px] font-mono leading-none">
                  <span className="text-[#38BDF8] font-bold">
                    LV.{level}/{MAX_FACILITY_LEVEL}
                  </span>
                  {job ? (
                    <span className="text-amber-300 font-semibold flex items-center gap-0.5 tabular-nums">
                      <Clock className="w-2.5 h-2.5 shrink-0" />
                      {formatRemainingCountdown(remainingMs)}
                    </span>
                  ) : (
                    <span
                      className={`font-bold tabular-nums flex items-center gap-0.5 ${
                        condition === 100
                          ? 'text-sky-300'
                          : condition >= 75
                          ? 'text-amber-300'
                          : 'text-[#FF2800]'
                      }`}
                    >
                      {needsMaint && <Wrench className="w-2.5 h-2.5 text-[#FF2800]" />}
                      {condition}%
                    </span>
                  )}
                </div>

                <div className="font-display text-[10px] sm:text-xs font-bold text-white tracking-wide leading-tight mt-0.5 whitespace-nowrap">
                  {bp.mapLabel}
                </div>

                {/* Condition bar inside marker */}
                <div className="mt-1 h-1 w-full rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      job
                        ? 'bg-[#0099FF]'
                        : condition === 100
                        ? 'bg-[#0099FF]'
                        : condition >= 75
                        ? 'bg-amber-400'
                        : 'bg-[#FF2800]'
                    }`}
                    style={{ width: `${condition}%` }}
                  />
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
});
ClubGroundsMap.displayName = 'ClubGroundsMap';
