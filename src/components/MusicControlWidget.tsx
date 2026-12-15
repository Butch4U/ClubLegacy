import React, { useEffect, useRef, useState } from 'react';
import { Disc3, Music, Radio, Volume2, VolumeX, Waves, X } from 'lucide-react';
import {
  FOOTBALL_TRACKS,
  FootballTrackId,
  musicEngine,
  MusicPreferences,
} from '../utils/musicEngine';

interface MusicControlWidgetProps {
  compact?: boolean;
}

export const MusicControlWidget: React.FC<MusicControlWidgetProps> = ({ compact = false }) => {
  const [audioState, setAudioState] = useState<{
    prefs: MusicPreferences;
    isPlaying: boolean;
    isMatchBoost: boolean;
  }>(() => ({
    prefs: musicEngine.getPrefs(),
    isPlaying: musicEngine.getIsPlaying(),
    isMatchBoost: false,
  }));
  const [menuOpen, setMenuOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return musicEngine.subscribe((next) => setAudioState(next));
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  const { prefs, isPlaying, isMatchBoost } = audioState;
  const activeTrack =
    FOOTBALL_TRACKS.find((t) => t.id === prefs.trackId) ?? FOOTBALL_TRACKS[0];

  const handleTrackSelect = (trackId: FootballTrackId) => {
    musicEngine.setTrack(trackId);
    if (!prefs.enabled) {
      musicEngine.setEnabled(true);
    }
  };

  return (
    <div ref={rootRef} className="relative flex items-center gap-1 shrink-0">
      {/* Direct 1-Click Background Music Mute / Unmute Button */}
      <button
        type="button"
        onClick={() => musicEngine.toggleEnabled()}
        title={
          prefs.enabled
            ? `Mute Football Music (${activeTrack.title})`
            : 'Unmute Football Background Music'
        }
        aria-label={prefs.enabled ? 'Mute background music' : 'Unmute background music'}
        aria-pressed={!prefs.enabled}
        className={`p-1.5 rounded-md border text-[11px] font-semibold inline-flex items-center justify-center transition-colors ${
          prefs.enabled
            ? 'border-[#0088FF]/55 bg-[#0088FF]/15 text-[#38BDF8] hover:bg-[#0088FF]/25'
            : 'border-[#FF2800]/55 bg-[#FF2800]/15 text-[#FF7A63] hover:bg-[#FF2800]/25'
        }`}
      >
        {prefs.enabled ? (
          <Volume2
            className={`w-3.5 h-3.5 shrink-0 ${isPlaying ? 'animate-pulse text-[#38BDF8]' : ''}`}
          />
        ) : (
          <VolumeX className="w-3.5 h-3.5 shrink-0" />
        )}
      </button>

      {/* Soundtrack Theme & Volume Mixer Popover Button */}
      <button
        type="button"
        onClick={() => {
          if (prefs.enabled && !isPlaying) {
            musicEngine.start();
          }
          setMenuOpen((prev) => !prev);
        }}
        title={`Football Soundtrack Mixer · ${activeTrack.title} (${Math.round(prefs.volume * 100)}%)`}
        aria-label="Open football music mixer"
        aria-expanded={menuOpen}
        className={`px-2 py-1.5 rounded-md border text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap transition-colors ${
          menuOpen
            ? 'border-[#0088FF] bg-[#0088FF]/25 text-white'
            : 'border-[#1B2D52] bg-[#0D1629] text-slate-300 hover:text-white hover:border-[#0088FF]/60'
        }`}
      >
        <Music className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
        {!compact && (
          <span className="hidden xl:inline max-w-[78px] truncate">
            {prefs.enabled ? activeTrack.title.split(' ')[0] : 'Muted'}
          </span>
        )}
      </button>

      {menuOpen && (
        <div
          role="region"
          aria-label="Football Soundtrack Mixer"
          className="absolute top-full right-0 mt-2 w-[285px] max-w-[min(285px,88vw)] max-h-[250px] sm:max-h-[360px] overflow-y-auto modal-scroll-body rounded-2xl border border-[#0088FF]/55 bg-[#0A1326]/98 backdrop-blur-md shadow-2xl shadow-black/70 p-3.5 space-y-3 z-[65]"
        >
          {/* Header & Master Toggle */}
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#1B2D52]">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#0088FF] to-[#FF2800] flex items-center justify-center text-white shrink-0">
                <Music className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-white leading-tight truncate">
                  Stadium Soundtrack
                </div>
                <div className="text-[10px] font-mono text-[#38BDF8] truncate">
                  {prefs.enabled
                    ? isMatchBoost
                      ? 'LIVE MATCH ENERGY'
                      : isPlaying
                      ? 'NOW PLAYING'
                      : 'READY'
                    : 'MUSIC OFF'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => musicEngine.toggleEnabled()}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors shrink-0 ${
                  prefs.enabled
                    ? 'bg-[#FF2800] hover:bg-[#FF3D1A] text-white'
                    : 'bg-[#0088FF] hover:bg-[#1A9BFF] text-white'
                }`}
              >
                {prefs.enabled ? 'Mute' : 'Play'}
              </button>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Exit music settings"
                className="px-2 py-1 rounded-lg border border-[#FF2800]/55 bg-[#FF2800]/15 text-[#FF7A63] hover:bg-[#FF2800]/25 text-[11px] font-bold flex items-center gap-1 transition-colors shrink-0"
              >
                <X className="w-3 h-3 shrink-0" />
                <span>Exit</span>
              </button>
            </div>
          </div>

          {/* Volume Slider */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-300 font-medium">Music Volume</span>
              <span className="font-mono text-[#38BDF8] font-bold tabular-nums">
                {Math.round(prefs.volume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(prefs.volume * 100)}
              onChange={(e) => {
                const next = Number(e.target.value) / 100;
                musicEngine.setVolume(next);
                if (next > 0 && !prefs.enabled) {
                  musicEngine.setEnabled(true);
                }
              }}
              aria-label="Background music volume"
              className="w-full accent-[#0088FF] cursor-pointer h-1.5 rounded-lg bg-[#1B2D52]"
            />
          </div>

          {/* 3 Football Soundtrack Selector */}
          <div className="space-y-1.5">
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
              Select Football Theme
            </div>
            <div className="space-y-1.5">
              {FOOTBALL_TRACKS.map((track) => {
                const selected = prefs.trackId === track.id;
                return (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => handleTrackSelect(track.id)}
                    className={`w-full text-left px-2.5 py-2 rounded-xl border transition-all flex items-center justify-between gap-2 ${
                      selected
                        ? 'border-[#0088FF] bg-[#0088FF]/15 text-white'
                        : 'border-[#1B2D52] bg-[#060B16] text-slate-300 hover:border-[#0088FF]/50'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold flex items-center gap-1.5 truncate">
                        <Disc3
                          className={`w-3.5 h-3.5 shrink-0 ${
                            selected && prefs.enabled && isPlaying
                              ? 'text-[#FF5733] animate-spin'
                              : 'text-[#38BDF8]'
                          }`}
                        />
                        <span className="truncate">{track.title}</span>
                      </div>
                      <div className="text-[10px] text-slate-400 truncate mt-0.5">
                        {track.subtitle}
                      </div>
                    </div>
                    <span className="text-[10px] font-mono text-[#38BDF8] shrink-0">
                      {track.bpm} BPM
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Stadium Crowd & SFX Toggles */}
          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#1B2D52]">
            <button
              type="button"
              onClick={() => musicEngine.setCrowdAmbience(!prefs.crowdAmbience)}
              className={`px-2.5 py-2 rounded-xl border text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                prefs.crowdAmbience
                  ? 'border-[#0088FF]/50 bg-[#0088FF]/15 text-[#38BDF8]'
                  : 'border-[#1B2D52] bg-[#060B16] text-slate-400'
              }`}
            >
              <Waves className="w-3.5 h-3.5 shrink-0" />
              <span>Crowd {prefs.crowdAmbience ? 'ON' : 'OFF'}</span>
            </button>

            <button
              type="button"
              onClick={() => musicEngine.setSfxEnabled(!prefs.sfxEnabled)}
              className={`px-2.5 py-2 rounded-xl border text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                prefs.sfxEnabled
                  ? 'border-emerald-500/45 bg-emerald-500/15 text-emerald-300'
                  : 'border-[#1B2D52] bg-[#060B16] text-slate-400'
              }`}
            >
              <Radio className="w-3.5 h-3.5 shrink-0" />
              <span>SFX {prefs.sfxEnabled ? 'ON' : 'OFF'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
