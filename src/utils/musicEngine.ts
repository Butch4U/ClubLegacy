// Procedural Web Audio API Football Soundtrack Engine
// 100% offline/PWA-ready, zero external asset dependency, smooth stadium ambience & 3 football themes.

export type FootballTrackId = 'stadium_anthem' | 'matchday_pulse' | 'tactical_lounge';

export interface FootballTrackMeta {
  id: FootballTrackId;
  title: string;
  subtitle: string;
  bpm: number;
}

export const FOOTBALL_TRACKS: FootballTrackMeta[] = [
  {
    id: 'stadium_anthem',
    title: 'Champions Anthem',
    subtitle: 'Heroic brass fanfare & stadium pulse',
    bpm: 118,
  },
  {
    id: 'matchday_pulse',
    title: 'Matchday Kickoff',
    subtitle: 'High-energy tunnel walk & crowd drive',
    bpm: 126,
  },
  {
    id: 'tactical_lounge',
    title: 'Tactical HQ',
    subtitle: 'Warm dugout synth groove for strategy',
    bpm: 96,
  },
];

export interface MusicPreferences {
  enabled: boolean;
  volume: number; // 0..1
  trackId: FootballTrackId;
  crowdAmbience: boolean;
  sfxEnabled: boolean;
}

const PREFS_STORAGE_KEY = 'club_legacy_audio_prefs_v1';

const DEFAULT_PREFS: MusicPreferences = {
  enabled: true,
  volume: 0.34,
  trackId: 'stadium_anthem',
  crowdAmbience: true,
  sfxEnabled: true,
};

function loadPrefs(): MusicPreferences {
  if (typeof window === 'undefined') return DEFAULT_PREFS;
  try {
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<MusicPreferences>;
    const validTrack = FOOTBALL_TRACKS.some((t) => t.id === parsed.trackId)
      ? (parsed.trackId as FootballTrackId)
      : DEFAULT_PREFS.trackId;
    return {
      enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : DEFAULT_PREFS.enabled,
      volume:
        typeof parsed.volume === 'number' && Number.isFinite(parsed.volume)
          ? Math.max(0, Math.min(1, parsed.volume))
          : DEFAULT_PREFS.volume,
      trackId: validTrack,
      crowdAmbience:
        typeof parsed.crowdAmbience === 'boolean'
          ? parsed.crowdAmbience
          : DEFAULT_PREFS.crowdAmbience,
      sfxEnabled:
        typeof parsed.sfxEnabled === 'boolean' ? parsed.sfxEnabled : DEFAULT_PREFS.sfxEnabled,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

function savePrefs(prefs: MusicPreferences) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

interface TrackPattern {
  bpm: number;
  // 4 bars * 16 sixteenth steps = 64 steps per loop
  chords: number[][]; // 4 chords (1 per bar)
  bassSteps: (number | null)[]; // 64 steps
  melodySteps: (number | null)[]; // 64 steps
  arpSteps: (number | null)[]; // 64 steps
  kickSteps: number[]; // 16-step pattern (0/1)
  clapSteps: number[]; // 16-step pattern (0/1)
  hatSteps: number[]; // 16-step pattern (0/1)
  leadType: OscillatorType;
  padCutoff: number;
}

// 1) Champions Anthem — D Major heroic stadium broadcast theme (D -> A -> Bm -> G)
const STADIUM_ANTHEM_PATTERN: TrackPattern = {
  bpm: 118,
  chords: [
    [50, 57, 62, 66], // D major
    [45, 52, 57, 61], // A major
    [47, 54, 59, 62], // B minor
    [43, 50, 55, 59], // G major
  ],
  bassSteps: [
    38, null, null, 38, null, null, 38, null, 45, null, null, 38, null, 45, null, null,
    33, null, null, 33, null, null, 33, null, 40, null, null, 33, null, 40, null, null,
    35, null, null, 35, null, null, 35, null, 42, null, null, 35, null, 42, null, null,
    31, null, null, 31, null, null, 31, null, 38, null, 43, null, 45, null, null, null,
  ],
  melodySteps: [
    74, null, null, null, 78, null, 81, null, 78, null, null, null, 74, null, null, null,
    73, null, null, null, 76, null, 81, null, 76, null, null, null, null, null, 74, null,
    71, null, null, null, 74, null, 78, null, 81, null, null, null, 78, null, 74, null,
    79, null, null, null, 78, null, 74, null, 76, null, null, null, null, null, null, null,
  ],
  arpSteps: [
    62, null, 66, null, 69, null, 66, null, 62, null, 66, null, 69, null, 74, null,
    57, null, 61, null, 64, null, 61, null, 57, null, 61, null, 64, null, 69, null,
    59, null, 62, null, 66, null, 62, null, 59, null, 62, null, 66, null, 71, null,
    55, null, 59, null, 62, null, 59, null, 55, null, 59, null, 62, null, 67, null,
  ],
  kickSteps: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0],
  clapSteps: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
  hatSteps: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0],
  leadType: 'sawtooth',
  padCutoff: 1150,
};

// 2) Matchday Kickoff — E Minor driving stadium hype (Em -> C -> G -> D)
const MATCHDAY_PULSE_PATTERN: TrackPattern = {
  bpm: 126,
  chords: [
    [52, 55, 59, 64], // Em
    [48, 52, 55, 60], // C
    [43, 47, 50, 55], // G
    [50, 54, 57, 62], // D
  ],
  bassSteps: [
    40, null, 52, null, 40, null, 52, null, 40, null, 47, null, 52, null, 47, null,
    36, null, 48, null, 36, null, 48, null, 36, null, 43, null, 48, null, 43, null,
    43, null, 55, null, 43, null, 55, null, 43, null, 50, null, 55, null, 50, null,
    38, null, 50, null, 38, null, 50, null, 38, null, 45, null, 50, null, 47, null,
  ],
  melodySteps: [
    76, null, 76, null, null, 79, null, 76, 74, null, null, null, 71, null, null, null,
    72, null, 72, null, null, 76, null, 72, 71, null, null, null, 67, null, null, null,
    79, null, 79, null, null, 83, null, 79, 78, null, null, null, 74, null, null, null,
    74, null, 76, null, 78, null, 81, null, 79, null, 78, null, 76, null, null, null,
  ],
  arpSteps: [
    64, 67, 71, 67, 64, 67, 71, 67, 64, 67, 71, 76, 71, 67, 64, 67,
    60, 64, 67, 64, 60, 64, 67, 64, 60, 64, 67, 72, 67, 64, 60, 64,
    55, 59, 62, 59, 55, 59, 62, 59, 55, 59, 62, 67, 62, 59, 55, 59,
    62, 66, 69, 66, 62, 66, 69, 66, 62, 66, 69, 74, 69, 66, 62, 66,
  ],
  kickSteps: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0],
  clapSteps: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
  hatSteps: [1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 1],
  leadType: 'sawtooth',
  padCutoff: 1450,
};

// 3) Tactical HQ — Chill C Major / A Minor football strategy groove (Am7 -> Fmaj7 -> Cmaj7 -> G6)
const TACTICAL_LOUNGE_PATTERN: TrackPattern = {
  bpm: 96,
  chords: [
    [45, 52, 55, 60], // Am7
    [41, 48, 52, 57], // Fmaj7
    [48, 52, 55, 59], // Cmaj7
    [43, 50, 55, 59], // G
  ],
  bassSteps: [
    45, null, null, null, null, null, 45, null, null, null, 48, null, null, null, null, null,
    41, null, null, null, null, null, 41, null, null, null, 45, null, null, null, null, null,
    36, null, null, null, null, null, 36, null, null, null, 43, null, null, null, null, null,
    43, null, null, null, null, null, 43, null, null, null, 47, null, 45, null, null, null,
  ],
  melodySteps: [
    72, null, null, null, 76, null, null, null, 74, null, 72, null, 69, null, null, null,
    69, null, null, null, 72, null, null, null, 76, null, null, null, 72, null, null, null,
    79, null, null, null, 76, null, null, null, 74, null, 72, null, null, null, null, null,
    74, null, null, null, 71, null, null, null, 67, null, null, null, null, null, null, null,
  ],
  arpSteps: [
    60, null, 64, null, 67, null, null, null, 64, null, 60, null, null, null, 67, null,
    57, null, 60, null, 64, null, null, null, 60, null, 57, null, null, null, 64, null,
    60, null, 64, null, 67, null, null, null, 71, null, 67, null, null, null, 64, null,
    59, null, 62, null, 67, null, null, null, 62, null, 59, null, null, null, 62, null,
  ],
  kickSteps: [1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0],
  clapSteps: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
  hatSteps: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
  leadType: 'triangle',
  padCutoff: 900,
};

const PATTERNS: Record<FootballTrackId, TrackPattern> = {
  stadium_anthem: STADIUM_ANTHEM_PATTERN,
  matchday_pulse: MATCHDAY_PULSE_PATTERN,
  tactical_lounge: TACTICAL_LOUNGE_PATTERN,
};

type Listener = (state: { prefs: MusicPreferences; isPlaying: boolean; isMatchBoost: boolean }) => void;

class FootballMusicEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private crowdGain: GainNode | null = null;
  private crowdSource: AudioBufferSourceNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private prefs: MusicPreferences = loadPrefs();
  private schedulerId: number | null = null;
  private nextStepTime = 0;
  private currentStep = 0;
  private isPlaying = false;
  private ducked = false;
  private matchBoost = false;
  private listeners = new Set<Listener>();

  public getPrefs(): MusicPreferences {
    return { ...this.prefs };
  }

  public getIsPlaying(): boolean {
    return this.isPlaying;
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener({ prefs: this.getPrefs(), isPlaying: this.isPlaying, isMatchBoost: this.matchBoost });
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit() {
    const snap = {
      prefs: this.getPrefs(),
      isPlaying: this.isPlaying,
      isMatchBoost: this.matchBoost,
    };
    this.listeners.forEach((fn) => fn(snap));
  }

  private ensureAudioGraph(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.getEffectiveMasterGain();
      this.masterGain.connect(this.ctx.destination);

      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = 0.85;
      this.musicBus.connect(this.masterGain);

      this.crowdGain = this.ctx.createGain();
      this.crowdGain.gain.value = this.getEffectiveCrowdGain();
      this.crowdGain.connect(this.masterGain);

      // Generate reusable 2-second filtered pink-ish noise buffer for claps, hi-hats & stadium crowd
      const sampleRate = this.ctx.sampleRate;
      const length = sampleRate * 2;
      const buf = this.ctx.createBuffer(1, length, sampleRate);
      const data = buf.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2 + white * 0.06) * 0.7;
      }
      this.noiseBuffer = buf;
    }

    return this.ctx;
  }

  private getEffectiveMasterGain(): number {
    if (!this.prefs.enabled) return 0;
    const base = this.prefs.volume * 0.55;
    return this.ducked ? base * 0.12 : base;
  }

  private getEffectiveCrowdGain(): number {
    if (!this.prefs.enabled || !this.prefs.crowdAmbience) return 0;
    return this.matchBoost ? 0.24 : 0.11;
  }

  private updateGains(smoothSec = 0.18) {
    if (!this.ctx || !this.masterGain || !this.crowdGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(this.getEffectiveMasterGain(), now, smoothSec);
    this.crowdGain.gain.cancelScheduledValues(now);
    this.crowdGain.gain.setTargetAtTime(this.getEffectiveCrowdGain(), now, smoothSec);
  }

  private startCrowdBed() {
    if (!this.ctx || !this.noiseBuffer || !this.crowdGain || this.crowdSource) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    // Bandpass filter creates warm distant football stadium roar
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 540;
    bp.Q.value = 0.9;

    // Gentle lowpass to remove hiss
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1150;

    src.connect(bp);
    bp.connect(lp);
    lp.connect(this.crowdGain);
    src.start();
    this.crowdSource = src;
  }

  private stopCrowdBed() {
    if (this.crowdSource) {
      try {
        this.crowdSource.stop();
        this.crowdSource.disconnect();
      } catch {
        // Already stopped
      }
      this.crowdSource = null;
    }
  }

  public startIfEnabled() {
    if (!this.prefs.enabled) return;
    this.start();
  }

  public start() {
    const ctx = this.ensureAudioGraph();
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

    if (this.isPlaying && this.schedulerId !== null) {
      this.updateGains();
      return;
    }

    this.isPlaying = true;
    this.currentStep = 0;
    this.nextStepTime = ctx.currentTime + 0.06;
    this.startCrowdBed();
    this.updateGains(0.25);

    this.schedulerId = window.setInterval(() => {
      this.scheduleAhead();
    }, 50);

    this.emit();
  }

  public stop() {
    if (this.schedulerId !== null) {
      window.clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
    this.stopCrowdBed();
    this.isPlaying = false;
    this.updateGains(0.08);
    this.emit();
  }

  public setEnabled(enabled: boolean) {
    this.prefs = { ...this.prefs, enabled };
    savePrefs(this.prefs);
    if (enabled) {
      this.start();
    } else {
      this.stop();
    }
    this.emit();
  }

  public toggleEnabled() {
    this.setEnabled(!this.prefs.enabled);
  }

  public setVolume(volume: number) {
    const clamped = Math.max(0, Math.min(1, volume));
    this.prefs = { ...this.prefs, volume: clamped };
    savePrefs(this.prefs);
    this.updateGains(0.08);
    this.emit();
  }

  public setTrack(trackId: FootballTrackId) {
    this.prefs = { ...this.prefs, trackId };
    savePrefs(this.prefs);
    this.currentStep = 0;
    if (this.prefs.enabled && !this.isPlaying) {
      this.start();
    }
    this.emit();
  }

  public setCrowdAmbience(crowdAmbience: boolean) {
    this.prefs = { ...this.prefs, crowdAmbience };
    savePrefs(this.prefs);
    this.updateGains(0.15);
    this.emit();
  }

  public setSfxEnabled(sfxEnabled: boolean) {
    this.prefs = { ...this.prefs, sfxEnabled };
    savePrefs(this.prefs);
    this.emit();
  }

  public setDucked(ducked: boolean) {
    if (this.ducked === ducked) return;
    this.ducked = ducked;
    this.updateGains(0.2);
  }

  public setMatchBoost(active: boolean) {
    if (this.matchBoost === active) return;
    this.matchBoost = active;
    this.updateGains(0.35);
    this.emit();
  }

  public handleVisibilityChange(hidden: boolean) {
    if (!this.ctx) return;
    if (hidden) {
      if (this.ctx.state === 'running') {
        void this.ctx.suspend().catch(() => {});
      }
    } else if (this.isPlaying && this.prefs.enabled && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
      this.nextStepTime = this.ctx.currentTime + 0.08;
    }
  }

  private getActivePattern(): TrackPattern {
    // During live matches, automatically use Matchday Kickoff energy if currently on Tactical HQ
    if (this.matchBoost && this.prefs.trackId === 'tactical_lounge') {
      return PATTERNS.matchday_pulse;
    }
    return PATTERNS[this.prefs.trackId] ?? STADIUM_ANTHEM_PATTERN;
  }

  private scheduleAhead() {
    if (!this.ctx || !this.musicBus || !this.isPlaying || !this.prefs.enabled) return;
    if (this.ctx.state !== 'running') return;

    const pattern = this.getActivePattern();
    const stepDur = 60 / pattern.bpm / 4; // 16th note duration in seconds

    // Prevent runaway catch-up if tab was briefly throttled
    if (this.nextStepTime < this.ctx.currentTime - 0.5) {
      this.nextStepTime = this.ctx.currentTime + 0.05;
    }

    while (this.nextStepTime < this.ctx.currentTime + 0.18) {
      this.scheduleStep(this.currentStep, this.nextStepTime, stepDur, pattern);
      this.nextStepTime += stepDur;
      this.currentStep = (this.currentStep + 1) % 64;
    }
  }

  private scheduleStep(step: number, time: number, stepDur: number, pattern: TrackPattern) {
    const barStep = step % 16;
    const barIndex = Math.floor(step / 16) % pattern.chords.length;

    // 1. Warm Brass / Stadium Pad chord on beat 1 of each bar
    if (barStep === 0) {
      const chord = pattern.chords[barIndex];
      this.playWarmChord(chord, time, stepDur * 15.2, pattern.padCutoff);
    }

    // 2. Driving Bassline
    const bassNote = pattern.bassSteps[step];
    if (bassNote !== null) {
      this.playBass(midiToFreq(bassNote), time, stepDur * 1.85);
    }

    // 3. Stadium Anthem Melody Lead
    const melodyNote = pattern.melodySteps[step];
    if (melodyNote !== null) {
      this.playLead(midiToFreq(melodyNote), time, stepDur * 2.6, pattern.leadType);
    }

    // 4. Subtle Pluck Arpeggio (adds modern football broadcast polish)
    const arpNote = pattern.arpSteps[step];
    if (arpNote !== null) {
      this.playArp(midiToFreq(arpNote), time, stepDur * 0.9);
    }

    // 5. Stadium Drums (Kick + Crowd Clap + Hi-Hat)
    if (pattern.kickSteps[barStep]) {
      this.playKick(time);
    }
    if (pattern.clapSteps[barStep]) {
      this.playClap(time);
    }
    if (pattern.hatSteps[barStep]) {
      this.playHiHat(time, barStep % 4 === 2 ? 0.045 : 0.024);
    }
  }

  private playWarmChord(midiNotes: number[], time: number, dur: number, cutoff: number) {
    if (!this.ctx || !this.musicBus) return;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff * 0.65, time);
    filter.frequency.linearRampToValueAtTime(cutoff, time + 0.35);
    filter.frequency.linearRampToValueAtTime(cutoff * 0.75, time + dur);
    filter.Q.value = 0.8;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.11, time + 0.22);
    gain.gain.setValueAtTime(0.095, time + Math.max(0.25, dur - 0.35));
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    filter.connect(gain);
    gain.connect(this.musicBus);

    midiNotes.forEach((midi, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(midiToFreq(midi), time);
      osc.detune.setValueAtTime(idx % 2 === 0 ? -5 : 5, time);
      osc.connect(filter);
      osc.start(time);
      osc.stop(time + dur + 0.03);
    });
  }

  private playBass(freq: number, time: number, dur: number) {
    if (!this.ctx || !this.musicBus) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, time);
    filter.frequency.exponentialRampToValueAtTime(160, time + dur);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.22, time + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicBus);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private playLead(freq: number, time: number, dur: number, type: OscillatorType) {
    if (!this.ctx || !this.musicBus) return;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc1.type = type;
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, time);
    osc2.frequency.setValueAtTime(freq, time);
    osc1.detune.setValueAtTime(-4, time);
    osc2.detune.setValueAtTime(4, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2100, time);
    filter.frequency.exponentialRampToValueAtTime(950, time + dur);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.095, time + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicBus);

    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + dur + 0.03);
    osc2.stop(time + dur + 0.03);
  }

  private playArp(freq: number, time: number, dur: number) {
    if (!this.ctx || !this.musicBus) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.052, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc.connect(gain);
    gain.connect(this.musicBus);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private playKick(time: number) {
    if (!this.ctx || !this.musicBus) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(132, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.11);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.32, time + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.18);

    osc.connect(gain);
    gain.connect(this.musicBus);
    osc.start(time);
    osc.stop(time + 0.2);
  }

  private playClap(time: number) {
    if (!this.ctx || !this.musicBus || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1350, time);
    filter.Q.value = 1.4;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.14, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.12);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicBus);
    src.start(time, Math.random() * 0.5, 0.14);
  }

  private playHiHat(time: number, peak: number) {
    if (!this.ctx || !this.musicBus || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(6200, time);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.045);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicBus);
    src.start(time, Math.random() * 0.8, 0.06);
  }
}

export const musicEngine = new FootballMusicEngine();
