import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  FolderOpen,
  Globe2,
  Plus,
  Shield,
  Target,
  Trash2,
  Trophy,
  User,
} from 'lucide-react';
import {
  ASSETS,
  CLUB_COLORS,
  NATIONALITIES,
  SPECIALTIES,
  formatMoney,
} from '../data/assets';
import {
  CLUB_AMBITIONS,
  PLAYABLE_COUNTRIES,
  getAmbitionById,
  getCountryById,
} from '../data/clubExtras';
import {
  OnboardingSubmission,
  generateSquad,
} from '../data/clubGenerator';
import {
  CareerState,
  ClubAmbitionId,
  CrestConfig,
  CrestEmblem,
  CrestPattern,
  CrestShape,
  ManagerAvatarConfig,
  ManagerSpecialty,
} from '../types/game';
import {
  MANAGER_NAME_MAX_LENGTH,
  validateCleanText,
  validateManagerName,
} from '../utils/contentFilter';
import { AvatarCustomizer } from './AvatarCustomizer';
import { ClubCrest } from './ClubCrest';
import { HelpTip } from './HelpTip';
import { DEFAULT_MALE_AVATAR, ManagerAvatar } from './ManagerAvatar';
import { SpecialPlayerTag } from './SpecialPlayerTag';

interface OnboardingFlowProps {
  savedCareers: CareerState[];
  onStartCareer: (submission: OnboardingSubmission) => void;
  onResumeCareer: (careerId: string) => void;
  onDeleteCareer: (careerId: string) => void;
  onExit?: () => void;
}

const CREST_SHAPES: { id: CrestShape; label: string }[] = [
  { id: 'shield', label: 'Shield' },
  { id: 'classic', label: 'Classic' },
  { id: 'crest_crown', label: 'Royal Top' },
  { id: 'hexagon', label: 'Hexagon' },
  { id: 'diamond', label: 'Diamond' },
  { id: 'rounded', label: 'Circle' },
  { id: 'pennant', label: 'Pennant' },
  { id: 'octagon', label: 'Octagon' },
];

const CREST_PATTERNS: { id: CrestPattern; label: string }[] = [
  { id: 'stripes', label: 'Stripes' },
  { id: 'halves', label: 'Halves' },
  { id: 'sash', label: 'Sash' },
  { id: 'hoops', label: 'Hoops' },
  { id: 'quarters', label: 'Quarters' },
  { id: 'chevron', label: 'Chevron' },
  { id: 'solid', label: 'Solid' },
];

const CREST_EMBLEMS: { id: CrestEmblem; label: string }[] = [
  { id: 'crown', label: 'Crown' },
  { id: 'star', label: 'Star' },
  { id: 'eagle', label: 'Eagle' },
  { id: 'flame', label: 'Flame' },
  { id: 'anchor', label: 'Anchor' },
  { id: 'ball', label: 'Classic Ball' },
  { id: 'lion', label: 'Lion' },
  { id: 'lightning', label: 'Bolt' },
  { id: 'sword', label: 'Sword' },
  { id: 'laurel', label: 'Laurel' },
];

const CHALLENGES: {
  id: 'Title Contender' | 'European Push' | 'Underdog';
  budget: string;
  avg: string;
  objective: string;
}[] = [
  {
    id: 'Title Contender',
    budget: '€10.0M',
    avg: '76 OVR',
    objective: 'Finish Top 4 (Championships Qualification)',
  },
  {
    id: 'European Push',
    budget: '€10.0M',
    avg: '74 OVR',
    objective: 'Finish Top 6 (Cup Qualification) & Expand Grounds',
  },
  {
    id: 'Underdog',
    budget: '€10.0M',
    avg: '71 OVR',
    objective: 'Challenge Top 6 with Smart Tactics & Youth',
  },
];

export const OnboardingFlow: React.FC<OnboardingFlowProps> = ({
  savedCareers,
  onStartCareer,
  onResumeCareer,
  onDeleteCareer,
  onExit,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Step 1: Manager Identity
  const [managerName, setManagerName] = useState('');
  const [nationality, setNationality] = useState('Estonia');
  const [avatarConfig, setAvatarConfig] = useState<ManagerAvatarConfig>(DEFAULT_MALE_AVATAR);
  const [specialty, setSpecialty] = useState<ManagerSpecialty>('tactician');

  // Step 2: Country, Club Path, Fanbase, Stadium, Ambition
  const [countryId, setCountryId] = useState<string>(PLAYABLE_COUNTRIES[0].id);
  const [mode, setMode] = useState<'create' | 'takeover'>('create');
  const [selectedPresetId, setSelectedPresetId] = useState<string>(PLAYABLE_COUNTRIES[0].clubs[0].id);

  // Custom club & shared club identity config
  const [clubName, setClubName] = useState('Nordic Crown FC');
  const [shortName, setShortName] = useState('NCF');
  const [stadiumName, setStadiumName] = useState('Crown Arena');
  const [fanbaseName, setFanbaseName] = useState('The Northbank Ultras');
  const [ambitionId, setAmbitionId] = useState<ClubAmbitionId>('fortress');
  const [joinMidSeason, setJoinMidSeason] = useState(false);
  const [challenge, setChallenge] = useState<'Title Contender' | 'European Push' | 'Underdog'>('European Push');
  const [crest, setCrest] = useState<CrestConfig>({
    shape: 'shield',
    pattern: 'sash',
    emblem: 'crown',
    primaryColor: '#10B981',
    secondaryColor: '#0F172A',
  });

  const selectedCountry = useMemo(() => getCountryById(countryId), [countryId]);
  const countryPresets = useMemo(() => selectedCountry.clubs.slice(0, 6), [selectedCountry]);
  const selectedPreset = useMemo(
    () => countryPresets.find((c) => c.id === selectedPresetId) ?? countryPresets[0],
    [countryPresets, selectedPresetId]
  );
  const selectedAmbition = useMemo(() => getAmbitionById(ambitionId), [ambitionId]);

  const handleSelectCountry = (nextCountryId: string) => {
    const nextCountry = getCountryById(nextCountryId);
    setCountryId(nextCountry.id);
    const firstClub = nextCountry.clubs[0];
    setSelectedPresetId(firstClub.id);
    setFanbaseName(
      mode === 'takeover' ? firstClub.fanbaseName : nextCountry.defaultFanbaseSuggestions[0]
    );
    if (mode === 'takeover') {
      setStadiumName(firstClub.stadiumName);
    }
  };

  const handleSelectPresetClub = (clubId: string) => {
    setSelectedPresetId(clubId);
    const preset = countryPresets.find((c) => c.id === clubId);
    if (preset) {
      setStadiumName(preset.stadiumName);
      setFanbaseName(preset.fanbaseName);
    }
  };

  const handleSwitchMode = (nextMode: 'create' | 'takeover') => {
    setMode(nextMode);
    if (nextMode === 'takeover') {
      setStadiumName(selectedPreset.stadiumName);
      setFanbaseName(selectedPreset.fanbaseName);
    } else {
      setStadiumName('Crown Arena');
      setFanbaseName(selectedCountry.defaultFanbaseSuggestions[0]);
    }
  };

  // Sample preview squad for Step 3
  const previewSquad = useMemo(() => {
    const rating =
      mode === 'takeover'
        ? selectedPreset.avgRating
        : challenge === 'Title Contender'
        ? 77
        : challenge === 'European Push'
        ? 74
        : 70;
    return generateSquad(rating).slice(0, 6);
  }, [mode, selectedPreset.avgRating, challenge]);

  const managerNameCheck = useMemo(
    () => validateManagerName(managerName),
    [managerName]
  );
  const clubFieldsError = useMemo(() => {
    const checks = [
      mode === 'create' ? validateCleanText(clubName, 'Club name') : { ok: true },
      mode === 'create' ? validateCleanText(shortName, 'Club code') : { ok: true },
      validateCleanText(stadiumName, 'Stadium name'),
      validateCleanText(fanbaseName, 'Fanbase name'),
    ];
    return checks.find((c) => !c.ok)?.error ?? null;
  }, [mode, clubName, shortName, stadiumName, fanbaseName]);

  const canProceedStep1 = managerName.trim().length >= 2 && managerNameCheck.ok;
  const canProceedStep2 =
    !clubFieldsError &&
    (mode === 'takeover' || (clubName.trim().length >= 2 && shortName.trim().length >= 2));

  const handleSubmit = () => {
    if (!canProceedStep1 || !canProceedStep2) return;
    onStartCareer({
      managerName: managerName.trim() || 'Alex Mercer',
      managerNationality: nationality,
      avatarUrl: ASSETS.avatars[0].url,
      avatarConfig,
      specialty,
      countryId: selectedCountry.id,
      ambitionId,
      fanbaseName: fanbaseName.trim() || selectedCountry.defaultFanbaseSuggestions[0],
      stadiumNameOverride: mode === 'takeover' ? stadiumName.trim() || selectedPreset.stadiumName : undefined,
      joinMidSeason,
      mode,
      presetClubId: mode === 'takeover' ? selectedPreset.id : undefined,
      customClub:
        mode === 'create'
          ? {
              name: clubName.trim() || 'Nordic Crown FC',
              shortName: shortName.trim().toUpperCase().slice(0, 3) || 'NCF',
              stadiumName: stadiumName.trim() || 'Crown Arena',
              crest,
              challenge,
            }
          : undefined,
    });
  };

  return (
    <div className="min-h-full bg-[#0B1117] text-slate-100 flex flex-col">
      {/* Top Bar Contract: 3 zones */}
      <header className="min-h-14 py-2 border-b border-slate-800/80 px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="font-display text-2xl font-bold tracking-wide text-slate-50 whitespace-nowrap shrink-0">
          CLUB LEGACY
        </div>

        <nav className="hidden md:flex items-center gap-6 text-sm text-slate-400">
          <button
            type="button"
            onClick={() => setStep(1)}
            className={`whitespace-nowrap shrink-0 transition-colors ${
              step === 1 ? 'text-emerald-400 font-semibold' : 'hover:text-slate-200'
            }`}
          >
            01. Manager Profile
          </button>
          <button
            type="button"
            onClick={() => canProceedStep1 && setStep(2)}
            disabled={!canProceedStep1}
            className={`whitespace-nowrap shrink-0 transition-colors ${
              step === 2
                ? 'text-emerald-400 font-semibold'
                : canProceedStep1
                ? 'hover:text-slate-200'
                : 'opacity-40 cursor-not-allowed'
            }`}
          >
            02. League &amp; Club
          </button>
          <button
            type="button"
            onClick={() => canProceedStep1 && canProceedStep2 && setStep(3)}
            disabled={!canProceedStep1 || !canProceedStep2}
            className={`whitespace-nowrap shrink-0 transition-colors ${
              step === 3
                ? 'text-emerald-400 font-semibold'
                : canProceedStep1 && canProceedStep2
                ? 'hover:text-slate-200'
                : 'opacity-40 cursor-not-allowed'
            }`}
          >
            03. Contract Briefing
          </button>
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          {savedCareers.length > 0 ? (
            <button
              type="button"
              onClick={() => onResumeCareer(savedCareers[0].id)}
              className="px-3.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              Resume Career
            </button>
          ) : (
            <span className="text-xs font-mono text-slate-400 whitespace-nowrap shrink-0">
              Season 2026/27
            </span>
          )}
          {onExit && (
            <button
              type="button"
              onClick={onExit}
              className="px-3 py-1.5 text-xs font-bold rounded-lg border border-[#FF2800]/55 bg-[#FF2800]/15 text-[#FF7A63] hover:bg-[#FF2800]/25 transition-colors whitespace-nowrap shrink-0"
            >
              Exit
            </button>
          )}
        </div>
      </header>

      {/* Main Split Content (full-width fullscreen canvas) */}
      <main className="flex-1 w-full px-4 sm:px-6 lg:px-8 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Atmospheric Column (4 cols on desktop) */}
        <aside className="lg:col-span-4 flex flex-col gap-6">
          <div className="relative rounded-xl overflow-hidden border border-slate-800 bg-[#131B24] min-h-[280px] lg:min-h-[340px] flex flex-col justify-end">
            <img
              src={ASSETS.stadiumHero}
              alt="Floodlit European football stadium pitch at dusk"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B1117] via-[#0B1117]/65 to-transparent" />
            <div className="relative p-6 space-y-3">
              <p className="text-xs font-mono text-emerald-400">
                {selectedCountry.name} · {selectedCountry.leagueName}
              </p>
              <h1 className="font-display text-4xl font-bold tracking-tight text-white leading-[1.05]">
                Step Into the Technical Area
              </h1>
              <p className="text-sm text-slate-300 leading-relaxed">
                Choose your nation, craft your fictional club legacy, customize your supporters and stadium, and command every live matchday.
              </p>
            </div>
          </div>

          {/* Live Manager Card Preview */}
          <div className="rounded-xl border border-slate-800 bg-[#131B24] p-5 space-y-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Live Profile Preview</span>
              <span className="font-mono text-slate-300">Step {step} of 3</span>
            </div>

            <div className="flex items-center gap-4">
              <ManagerAvatar config={avatarConfig} size={64} rounded="lg" className="shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="text-base font-semibold text-white truncate">
                  {managerName.trim() || 'Your Manager Name'}
                </div>
                <div className="text-xs text-slate-400 mt-0.5">
                  {nationality} · {SPECIALTIES.find((s) => s.id === specialty)?.title}
                </div>
                <div className="text-xs text-emerald-400 font-medium mt-1">
                  {SPECIALTIES.find((s) => s.id === specialty)?.perk}
                </div>
              </div>
            </div>

            <div className="border-t border-slate-800 pt-4 space-y-3">
              <div className="flex items-center gap-4">
                <ClubCrest
                  crest={mode === 'create' ? crest : selectedPreset.crest}
                  size={48}
                />
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-100 truncate">
                    {mode === 'create' ? clubName || 'Custom Club' : selectedPreset.name}
                  </div>
                  <div className="text-xs text-slate-400 truncate">
                    {stadiumName || selectedPreset.stadiumName} · {selectedCountry.name}
                  </div>
                </div>
              </div>
              <div className="text-xs text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-1">
                <span>Fans: <strong className="text-slate-200">{fanbaseName || 'Club Faithful'}</strong></span>
                <span aria-hidden="true">·</span>
                <span>Ambition: <strong className="text-emerald-400">{selectedAmbition.title}</strong></span>
              </div>
            </div>
          </div>

          {/* Saved Careers List (if any exist) */}
          {savedCareers.length > 0 && (
            <div className="rounded-xl border border-slate-800 bg-[#131B24] p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-200">
                <FolderOpen className="w-4 h-4 text-emerald-400" />
                <span>Saved Careers ({savedCareers.length})</span>
              </div>
              <div className="divide-y divide-slate-800/80">
                {savedCareers.map((career) => {
                  const club = career.clubs.find((c) => c.id === career.userClubId);
                  return (
                    <div key={career.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {club && <ClubCrest crest={club.crest} size={32} />}
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-white truncate">
                            {club?.name ?? 'Club'}
                          </div>
                          <div className="text-xs text-slate-400 truncate">
                            {career.manager.name} · S{career.season} R{career.currentRound}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onResumeCareer(career.id)}
                          className="px-3 py-1.5 text-xs font-medium rounded-md bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25 transition-colors whitespace-nowrap"
                        >
                          Load
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteCareer(career.id)}
                          aria-label={`Delete ${club?.name ?? 'career'} save`}
                          className="p-1.5 rounded-md text-slate-500 hover:text-rose-400 hover:bg-slate-800 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </aside>

        {/* Right Interactive Setup Workspace (8 cols on desktop) */}
        <section className="lg:col-span-8 rounded-xl border border-slate-800 bg-[#131B24] p-6 lg:p-8 flex flex-col justify-between">
          <div>
            {/* Step 1: Manager Identity */}
            {step === 1 && (
              <div className="space-y-8">
                <div className="border-b border-slate-800 pb-5">
                  <p className="text-xs font-mono text-emerald-400">Step 01 of 03</p>
                  <h2 className="font-display text-3xl font-bold text-white mt-1">
                    Create Your Manager Profile
                  </h2>
                  <p className="text-sm text-slate-400 mt-1">
                    Define your touchline persona and tactical specialty before negotiating with the board.
                  </p>
                </div>

                {/* Name & Nationality */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="space-y-2">
                    <label htmlFor="manager-name" className="block text-sm font-medium text-slate-200">
                      Manager Full Name
                    </label>
                    <input
                      id="manager-name"
                      type="text"
                      value={managerName}
                      onChange={(e) => setManagerName(e.target.value)}
                      placeholder="e.g. Laura Kask or Julian Vance"
                      maxLength={MANAGER_NAME_MAX_LENGTH}
                      className="w-full h-11 px-4 rounded-lg bg-[#0B1117] border border-slate-700 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
                    />
                    {!managerNameCheck.ok ? (
                      <p className="text-xs text-[#FF7A63]">{managerNameCheck.error}</p>
                    ) : !canProceedStep1 ? (
                      <p className="text-xs text-slate-500">Enter at least 2 characters to continue.</p>
                    ) : null}
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="manager-nation" className="block text-sm font-medium text-slate-200">
                      Manager Country / Nationality
                    </label>
                    <select
                      id="manager-nation"
                      value={nationality}
                      onChange={(e) => setNationality(e.target.value)}
                      className="w-full h-11 px-4 rounded-lg bg-[#0B1117] border border-slate-700 text-slate-100 focus:outline-none focus:border-emerald-500 transition-colors"
                    >
                      {NATIONALITIES.map((nation) => (
                        <option key={nation} value={nation}>
                          {nation}
                        </option>
                      ))}
                    </select>
                    <p className="text-[11px] text-slate-400">
                      Can differ from your club&apos;s country chosen in Step 2.
                    </p>
                  </div>
                </div>

                {/* Customizable Coach Avatar */}
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-sm font-medium text-slate-200">
                      Coach Portrait
                    </div>
                    <span className="text-xs text-slate-400">
                      Male &amp; Female · Customizable anytime in-career
                    </span>
                  </div>
                  <AvatarCustomizer value={avatarConfig} onChange={setAvatarConfig} />
                </div>

                {/* Coaching Specialty */}
                <div className="space-y-3">
                  <div className="text-sm font-medium text-slate-200">Coaching Philosophy & Perk</div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {SPECIALTIES.map((sp) => {
                      const active = specialty === sp.id;
                      return (
                        <button
                          key={sp.id}
                          type="button"
                          onClick={() => setSpecialty(sp.id)}
                          className={`text-left p-4 rounded-lg border transition-colors ${
                            active
                              ? 'border-emerald-500 bg-emerald-500/10'
                              : 'border-slate-800 bg-[#0B1117] hover:border-slate-700'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-white">{sp.title}</span>
                            <span className="text-xs font-mono text-emerald-400 whitespace-nowrap">
                              {sp.perk}
                            </span>
                          </div>
                          <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">{sp.detail}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Step 2: Country, Club Path, Fanbase, Stadium & Club Ambition */}
            {step === 2 && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-800 pb-5">
                  <div>
                    <p className="text-xs font-mono text-emerald-400">Step 02 of 03</p>
                    <h2 className="font-display text-3xl font-bold text-white mt-1">
                      League, Club &amp; Ambition
                    </h2>
                    <p className="text-sm text-slate-400 mt-1">
                      Choose your club&apos;s country — your club is automatically assigned to that nation&apos;s league (your manager nationality can be different).
                    </p>
                  </div>

                  {/* Interactive Segmented Control */}
                  <div className="flex items-center p-1 rounded-lg bg-[#0B1117] border border-slate-800 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleSwitchMode('create')}
                      className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                        mode === 'create'
                          ? 'bg-emerald-500 text-slate-950'
                          : 'text-slate-400 hover:text-slate-100'
                      }`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Create Club
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSwitchMode('takeover')}
                      className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                        mode === 'takeover'
                          ? 'bg-emerald-500 text-slate-950'
                          : 'text-slate-400 hover:text-slate-100'
                      }`}
                    >
                      <Shield className="w-3.5 h-3.5" />
                      Take Over Club
                    </button>
                  </div>
                </div>

                {mode === 'create' ? (
                  <div className="space-y-5">
                    {/* Club Details: Name, Code, Stadium */}
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                      <div className="sm:col-span-5 space-y-1.5">
                        <label htmlFor="club-name" className="text-xs font-medium text-slate-300">
                          Club Name
                        </label>
                        <input
                          id="club-name"
                          type="text"
                          value={clubName}
                          onChange={(e) => setClubName(e.target.value)}
                          maxLength={28}
                          className="w-full h-10 px-3.5 rounded-lg bg-[#0B1117] border border-slate-700 text-sm text-white focus:outline-none focus:border-emerald-500"
                        />
                      </div>
                      <div className="sm:col-span-2 space-y-1.5">
                        <label htmlFor="club-abbr" className="text-xs font-medium text-slate-300">
                          Code (3)
                        </label>
                        <input
                          id="club-abbr"
                          type="text"
                          value={shortName}
                          onChange={(e) => setShortName(e.target.value.toUpperCase().slice(0, 3))}
                          maxLength={3}
                          className="w-full h-10 px-3.5 rounded-lg bg-[#0B1117] border border-slate-700 text-sm font-mono uppercase text-white focus:outline-none focus:border-emerald-500"
                        />
                      </div>
                      <div className="sm:col-span-5 space-y-1.5">
                        <label htmlFor="stadium-name" className="text-xs font-medium text-slate-300">
                          Home Stadium Name
                        </label>
                        <input
                          id="stadium-name"
                          type="text"
                          value={stadiumName}
                          onChange={(e) => setStadiumName(e.target.value)}
                          maxLength={30}
                          className="w-full h-10 px-3.5 rounded-lg bg-[#0B1117] border border-slate-700 text-sm text-white focus:outline-none focus:border-emerald-500"
                        />
                      </div>
                    </div>

                    {/* Team Location directly under Club Name — Determines League (No Device GPS) */}
                    <div className="rounded-lg border border-emerald-500/30 bg-[#0B1117] p-3.5 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label
                          htmlFor="team-location-select"
                          className="text-xs font-semibold text-white flex items-center gap-1.5"
                        >
                          <Globe2 className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Team Location (Determines Your League)</span>
                        </label>
                        <span className="text-[11px] font-mono text-emerald-400">
                          ONLINE READY · {selectedCountry.leagueName}
                        </span>
                      </div>
                      <select
                        id="team-location-select"
                        value={selectedCountry.id}
                        onChange={(e) => handleSelectCountry(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg bg-[#111923] border border-slate-700 text-sm text-white focus:outline-none focus:border-emerald-500"
                      >
                        {PLAYABLE_COUNTRIES.map((nation) => (
                          <option key={nation.id} value={nation.id}>
                            {nation.name} ({nation.code}) — {nation.leagueName} [Online Active]
                          </option>
                        ))}
                      </select>
                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                        {PLAYABLE_COUNTRIES.map((nation) => {
                          const active = nation.id === selectedCountry.id;
                          return (
                            <button
                              key={nation.id}
                              type="button"
                              onClick={() => handleSelectCountry(nation.id)}
                              className={`p-2 rounded-lg border text-left transition-colors ${
                                active
                                  ? 'border-emerald-500 bg-emerald-500/15'
                                  : 'border-slate-800 bg-[#111923] hover:border-slate-700'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-xs font-semibold text-white truncate">
                                  {nation.name}
                                </span>
                                <span className="text-[10px] font-mono text-emerald-400 shrink-0">
                                  {nation.code}
                                </span>
                              </div>
                              <div className="text-[10px] text-slate-400 truncate mt-0.5">
                                {nation.leagueName}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                      <p className="text-[11px] text-slate-400">
                        Your club&apos;s chosen location places you directly into the live{' '}
                        <strong className="text-slate-200">{selectedCountry.leagueName}</strong> &amp; online
                        division upon registration. Device location is never used.
                      </p>
                    </div>

                    {/* Fanbase Name + Country Suggestions */}
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label htmlFor="fanbase-name" className="text-xs font-medium text-slate-300">
                          Supporters / Fanbase Name
                        </label>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {selectedCountry.defaultFanbaseSuggestions.map((sug) => (
                            <button
                              key={sug}
                              type="button"
                              onClick={() => setFanbaseName(sug)}
                              className={`px-2 py-0.5 text-[11px] rounded border transition-colors ${
                                fanbaseName === sug
                                  ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                                  : 'border-slate-800 bg-[#0B1117] text-slate-400 hover:text-slate-200'
                              }`}
                            >
                              {sug}
                            </button>
                          ))}
                        </div>
                      </div>
                      <input
                        id="fanbase-name"
                        type="text"
                        value={fanbaseName}
                        onChange={(e) => setFanbaseName(e.target.value)}
                        placeholder="e.g. The Northern Ultras, Emerald Army"
                        maxLength={32}
                        className="w-full h-10 px-3.5 rounded-lg bg-[#0B1117] border border-slate-700 text-sm text-white focus:outline-none focus:border-emerald-500"
                      />
                      {clubFieldsError && (
                        <p className="text-xs text-[#FF7A63] font-medium">{clubFieldsError}</p>
                      )}
                    </div>

                    {/* Crest Studio */}
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-5 pt-2 border-t border-slate-800/80">
                      <div className="md:col-span-4 flex flex-col items-center justify-center rounded-lg bg-[#0B1117] border border-slate-800 p-5 gap-3">
                        <ClubCrest crest={crest} size={104} />
                        <div className="text-center">
                          <div className="font-display text-2xl font-bold text-white">
                            {clubName || 'Your Club'}
                          </div>
                          <div className="text-xs font-mono text-slate-400">
                            {shortName || 'CLB'} · {selectedCountry.code}
                          </div>
                        </div>
                      </div>

                      <div className="md:col-span-8 space-y-3.5">
                        <div className="space-y-1.5">
                          <div className="text-xs font-medium text-slate-300">Badge Shape</div>
                          <div className="flex flex-wrap gap-2">
                            {CREST_SHAPES.map((s) => (
                              <button
                                key={s.id}
                                type="button"
                                onClick={() => setCrest((prev) => ({ ...prev, shape: s.id }))}
                                className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                                  crest.shape === s.id
                                    ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                                    : 'border-slate-800 bg-[#0B1117] text-slate-300 hover:border-slate-700'
                                }`}
                              >
                                {s.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <div className="text-xs font-medium text-slate-300">Pattern</div>
                          <div className="flex flex-wrap gap-2">
                            {CREST_PATTERNS.map((p) => (
                              <button
                                key={p.id}
                                type="button"
                                onClick={() => setCrest((prev) => ({ ...prev, pattern: p.id }))}
                                className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                                  crest.pattern === p.id
                                    ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                                    : 'border-slate-800 bg-[#0B1117] text-slate-300 hover:border-slate-700'
                                }`}
                              >
                                {p.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <div className="text-xs font-medium text-slate-300">Center Emblem</div>
                          <div className="flex flex-wrap gap-2">
                            {CREST_EMBLEMS.map((e) => (
                              <button
                                key={e.id}
                                type="button"
                                onClick={() => setCrest((prev) => ({ ...prev, emblem: e.id }))}
                                className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                                  crest.emblem === e.id
                                    ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                                    : 'border-slate-800 bg-[#0B1117] text-slate-300 hover:border-slate-700'
                                }`}
                              >
                                {e.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="space-y-1.5">
                            <div className="text-xs font-medium text-slate-300">Primary Color</div>
                            <div className="flex flex-wrap gap-2">
                              {CLUB_COLORS.map((c) => (
                                <button
                                  key={`p_${c.hex}`}
                                  type="button"
                                  title={c.name}
                                  aria-label={`Primary color ${c.name}`}
                                  onClick={() => setCrest((prev) => ({ ...prev, primaryColor: c.hex }))}
                                  className={`w-6 h-6 rounded-md border-2 transition-transform ${
                                    crest.primaryColor === c.hex
                                      ? 'border-white scale-110'
                                      : 'border-slate-700 hover:scale-105'
                                  }`}
                                  style={{ backgroundColor: c.hex }}
                                />
                              ))}
                            </div>
                          </div>

                          <div className="space-y-1.5">
                            <div className="text-xs font-medium text-slate-300">Secondary Color</div>
                            <div className="flex flex-wrap gap-2">
                              {CLUB_COLORS.map((c) => (
                                <button
                                  key={`s_${c.hex}`}
                                  type="button"
                                  title={c.name}
                                  aria-label={`Secondary color ${c.name}`}
                                  onClick={() => setCrest((prev) => ({ ...prev, secondaryColor: c.hex }))}
                                  className={`w-6 h-6 rounded-md border-2 transition-transform ${
                                    crest.secondaryColor === c.hex
                                      ? 'border-white scale-110'
                                      : 'border-slate-700 hover:scale-105'
                                  }`}
                                  style={{ backgroundColor: c.hex }}
                                />
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Board Challenge */}
                    <div className="space-y-2.5 pt-2 border-t border-slate-800/80">
                      <div className="text-xs font-medium text-slate-300">Starting Backing &amp; Board Expectation</div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {CHALLENGES.map((ch) => {
                          const active = challenge === ch.id;
                          return (
                            <button
                              key={ch.id}
                              type="button"
                              onClick={() => setChallenge(ch.id)}
                              className={`text-left p-3.5 rounded-lg border transition-colors ${
                                active
                                  ? 'border-emerald-500 bg-emerald-500/10'
                                  : 'border-slate-800 bg-[#0B1117] hover:border-slate-700'
                              }`}
                            >
                              <div className="text-sm font-semibold text-white">{ch.id}</div>
                              <div className="text-xs font-mono text-emerald-400 mt-1 tabular-nums">
                                {ch.budget} · {ch.avg}
                              </div>
                              <div className="text-xs text-slate-400 mt-1">{ch.objective}</div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                ) : (
                  /* Take Over Existing Fictional Club Grid + Custom Stadium/Fanbase Overrides */
                  <div className="space-y-5">
                    <div className="rounded-lg border border-emerald-500/30 bg-[#0B1117] p-3.5 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label
                          htmlFor="takeover-location-select"
                          className="text-xs font-semibold text-white flex items-center gap-1.5"
                        >
                          <Globe2 className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Team Location (Determines Your League)</span>
                        </label>
                        <span className="text-[11px] font-mono text-emerald-400">
                          ONLINE READY · {selectedCountry.leagueName}
                        </span>
                      </div>
                      <select
                        id="takeover-location-select"
                        value={selectedCountry.id}
                        onChange={(e) => handleSelectCountry(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg bg-[#111923] border border-slate-700 text-sm text-white focus:outline-none focus:border-emerald-500"
                      >
                        {PLAYABLE_COUNTRIES.map((nation) => (
                          <option key={nation.id} value={nation.id}>
                            {nation.name} ({nation.code}) — {nation.leagueName} [Online Active]
                          </option>
                        ))}
                      </select>
                      <p className="text-[11px] text-slate-400">
                        Choose your club&apos;s nation to join its live national &amp; online league immediately. Device location is never used.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      {countryPresets.map((club) => {
                        const active = selectedPreset.id === club.id;
                        return (
                          <button
                            key={club.id}
                            type="button"
                            onClick={() => handleSelectPresetClub(club.id)}
                            className={`text-left p-4 rounded-lg border transition-colors flex flex-col justify-between gap-2.5 ${
                              active
                                ? 'border-emerald-500 bg-emerald-500/10'
                                : 'border-slate-800 bg-[#0B1117] hover:border-slate-700'
                            }`}
                          >
                            <div className="flex items-start gap-3">
                              <ClubCrest crest={club.crest} size={46} />
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-sm font-semibold text-white truncate">
                                    {club.name}
                                  </span>
                                  <span className="text-xs font-mono text-emerald-400 shrink-0 tabular-nums">
                                    {club.avgRating} OVR
                                  </span>
                                </div>
                                <div className="text-xs text-slate-400 mt-0.5">
                                  {club.city} · {club.difficulty} · €10.0M Starter Treasury
                                </div>
                              </div>
                            </div>
                            <p className="text-xs text-slate-300 leading-relaxed">{club.description}</p>
                            <div className="text-xs text-slate-400 border-t border-slate-800/80 pt-2">
                              Target: <span className="text-slate-100 font-medium">{club.boardObjective}</span>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Editable Stadium Name & Fanbase Name even in Takeover mode */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-800/80">
                      <div className="space-y-1.5">
                        <label htmlFor="takeover-stadium" className="text-xs font-medium text-slate-300">
                          Customize Stadium Name
                        </label>
                        <input
                          id="takeover-stadium"
                          type="text"
                          value={stadiumName}
                          onChange={(e) => setStadiumName(e.target.value)}
                          maxLength={30}
                          className="w-full h-10 px-3.5 rounded-lg bg-[#0B1117] border border-slate-700 text-sm text-white focus:outline-none focus:border-emerald-500"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label htmlFor="takeover-fans" className="text-xs font-medium text-slate-300">
                          Customize Fanbase Name
                        </label>
                        <input
                          id="takeover-fans"
                          type="text"
                          value={fanbaseName}
                          onChange={(e) => setFanbaseName(e.target.value)}
                          maxLength={32}
                          className="w-full h-10 px-3.5 rounded-lg bg-[#0B1117] border border-slate-700 text-sm text-white focus:outline-none focus:border-emerald-500"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Club Ambition Selector (Shared across Create & Takeover) */}
                <div className="space-y-2.5 pt-3 border-t border-slate-800/80">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                      <Target className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Choose Your Season 1 Club Ambition</span>
                    </div>
                    <span className="text-xs text-slate-400">
                      Complete milestones for Cash &amp; Boost Shots
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                    {CLUB_AMBITIONS.map((amb) => {
                      const active = amb.id === ambitionId;
                      return (
                        <button
                          key={amb.id}
                          type="button"
                          onClick={() => setAmbitionId(amb.id)}
                          className={`p-3 rounded-lg border text-left transition-colors flex flex-col justify-between gap-2 ${
                            active
                              ? 'border-emerald-500 bg-emerald-500/12'
                              : 'border-slate-800 bg-[#0B1117] hover:border-slate-700'
                          }`}
                        >
                          <div>
                            <div className="text-xs font-semibold text-white">{amb.title}</div>
                            <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                              {amb.subtitle}
                            </p>
                          </div>
                          <div className="text-[11px] font-mono text-emerald-400 pt-1.5 border-t border-slate-800/80 tabular-nums">
                            +{formatMoney(amb.rewardCash)} · +{amb.rewardBoostShots} Shots
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Season Entry Timing: Start Day 1 vs Mid-Season Top-6 Push */}
                <div className="space-y-2 pt-3 border-t border-slate-800/80">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-200">
                      1-Month League Entry Timing
                    </span>
                    <span className="text-xs font-mono text-slate-400">
                      Top 4 → Championships · Top 6 → Cup
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setJoinMidSeason(false)}
                      className={`p-3 rounded-lg border text-left transition-colors ${
                        !joinMidSeason
                          ? 'border-emerald-500 bg-emerald-500/12'
                          : 'border-slate-800 bg-[#0B1117] hover:border-slate-700'
                      }`}
                    >
                      <div className="text-xs font-semibold text-white">Start Month Day 1 (Round 1 / 22)</div>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Begin a fresh 1-month 12-club division competing against rival managers from Round 1.
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setJoinMidSeason(true)}
                      className={`p-3 rounded-lg border text-left transition-colors ${
                        joinMidSeason
                          ? 'border-emerald-500 bg-emerald-500/12'
                          : 'border-slate-800 bg-[#0B1117] hover:border-slate-700'
                      }`}
                    >
                      <div className="text-xs font-semibold text-white">Join Mid-Season (Round 10 · Top 6 Push)</div>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Step into a competitive club in striking distance of Top 6 Cup &amp; Top 4 Championships spots.
                      </p>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Step 3: Contract Signing & Squad Preview */}
            {step === 3 && (
              <div className="space-y-6">
                <div className="border-b border-slate-800 pb-5">
                  <p className="text-xs font-mono text-emerald-400">Step 03 of 03</p>
                  <h2 className="font-display text-3xl font-bold text-white mt-1">
                    Contract Briefing &amp; Initial Squad
                  </h2>
                  <p className="text-sm text-slate-400 mt-1">
                    Review your league, club identity, and squad core before signing on the dotted line.
                  </p>
                </div>

                {/* Key Contract Terms */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="p-4 rounded-lg bg-[#0B1117] border border-slate-800">
                    <div className="text-xs text-slate-400">Club Country &amp; Assigned League</div>
                    <div className="text-base font-semibold text-white mt-1 truncate">
                      {mode === 'create' ? clubName : selectedPreset.name}
                    </div>
                    <div className="text-xs text-slate-400 truncate mt-0.5">
                      {selectedCountry.name} → {selectedCountry.leagueName} · Mgr: {nationality}
                    </div>
                  </div>
                  <div className="p-4 rounded-lg bg-[#0B1117] border border-slate-800">
                    <div className="text-xs text-slate-400">Starter Treasury</div>
                    <div className="text-base font-mono font-semibold text-emerald-400 mt-1 tabular-nums">
                      €10.00M
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      Fair Starter Wallet · {joinMidSeason ? 'Round 10 Entry' : 'Round 1 Start'}
                    </div>
                  </div>
                  <div className="p-4 rounded-lg bg-[#0B1117] border border-slate-800">
                    <div className="text-xs text-slate-400">Stadium &amp; Supporters</div>
                    <div className="text-base font-semibold text-white mt-1 truncate">
                      {stadiumName || selectedPreset.stadiumName}
                    </div>
                    <div className="text-xs text-slate-400 truncate mt-0.5">
                      {fanbaseName || 'Club Faithful'}
                    </div>
                  </div>
                  <div className="p-4 rounded-lg bg-[#0B1117] border border-slate-800">
                    <div className="text-xs text-slate-400">Club Ambition</div>
                    <div className="text-base font-semibold text-amber-400 mt-1 truncate">
                      {selectedAmbition.title}
                    </div>
                    <div className="text-xs font-mono text-emerald-400 mt-0.5 tabular-nums">
                      +{formatMoney(selectedAmbition.rewardCash)} · +{selectedAmbition.rewardBoostShots} Shots
                    </div>
                  </div>
                </div>

                {/* Sample Core Players Preview */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-200 flex items-center gap-1.5">
                      <span>Sample Squad Core (18 Players Generated on Signing)</span>
                      <HelpTip
                        title="Starting Squad & Red Prodigies"
                        text="Every new club starts with 18 balanced players including 2 young U20 Prodigies tagged in red. Prodigies gain XP faster and grow toward elite potential ratings."
                      />
                    </h3>
                    <span className="text-xs text-slate-400 inline-flex items-center gap-1.5">
                      <span>Includes 2 U20</span>
                      <SpecialPlayerTag label="PRODIGIES" />
                    </span>
                  </div>

                  <div className="overflow-x-auto rounded-lg border border-slate-800">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-[#0B1117] text-xs text-slate-400 border-b border-slate-800">
                        <tr>
                          <th className="py-2.5 px-4 font-medium"># / Pos</th>
                          <th className="py-2.5 px-4 font-medium">Player</th>
                          <th className="py-2.5 px-4 font-medium text-right">Age</th>
                          <th className="py-2.5 px-4 font-medium text-right">OVR</th>
                          <th className="py-2.5 px-4 font-medium text-right">POT</th>
                          <th className="py-2.5 px-4 font-medium text-right">Value</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70">
                        {previewSquad.map((p) => (
                          <tr key={p.id} className="hover:bg-slate-800/30">
                            <td className="py-2.5 px-4 font-mono text-xs whitespace-nowrap">
                              <span className="text-slate-300 mr-1.5">#{p.shirtNumber ?? 1}</span>
                              <span className="text-emerald-400">{p.position}</span>
                            </td>
                            <td className="py-2.5 px-4 text-slate-100 font-medium">
                              <span className="inline-flex items-center gap-2">
                                <span>{p.name}</span>
                                {p.isWonderkid && <SpecialPlayerTag label="PRODIGY" />}
                              </span>
                            </td>
                            <td className="py-2.5 px-4 text-right font-mono text-slate-300 tabular-nums">{p.age}</td>
                            <td className="py-2.5 px-4 text-right font-mono font-semibold text-white tabular-nums">{p.rating}</td>
                            <td className="py-2.5 px-4 text-right font-mono text-emerald-400 tabular-nums">{p.potential}</td>
                            <td className="py-2.5 px-4 text-right font-mono text-slate-300 tabular-nums">{formatMoney(p.value)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* First-Season Checklist */}
                <div className="rounded-lg bg-[#0B1117] border border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <Trophy className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="text-sm font-semibold text-white">
                        Board Objective: {mode === 'create' ? CHALLENGES.find((c) => c.id === challenge)?.objective : selectedPreset.boardObjective}
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Sign your main Shirt Sponsor inside Campus &amp; Finance right after entering the club.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-400 shrink-0">
                    <User className="w-4 h-4 text-emerald-400" />
                    <span>Signed by {managerName.trim() || 'Manager'}</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Footer Navigation Controls */}
          <div className="mt-8 pt-5 border-t border-slate-800 flex items-center justify-between gap-4">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
                className="px-4 py-2.5 text-sm font-medium rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800 transition-colors flex items-center gap-2 whitespace-nowrap"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>
            ) : (
              <div className="text-xs text-slate-500">
                100% fictional leagues · Full tactical control
              </div>
            )}

            {step === 1 && (
              <button
                type="button"
                disabled={!canProceedStep1}
                onClick={() => setStep(2)}
                className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-emerald-500 text-slate-950 hover:bg-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center gap-2 whitespace-nowrap"
              >
                Continue to League &amp; Club
                <ArrowRight className="w-4 h-4" />
              </button>
            )}

            {step === 2 && (
              <button
                type="button"
                disabled={!canProceedStep2}
                onClick={() => setStep(3)}
                className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-emerald-500 text-slate-950 hover:bg-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center gap-2 whitespace-nowrap"
              >
                Review Contract
                <ArrowRight className="w-4 h-4" />
              </button>
            )}

            {step === 3 && (
              <button
                type="button"
                onClick={handleSubmit}
                className="px-6 py-2.5 text-sm font-semibold rounded-lg bg-emerald-500 text-slate-950 hover:bg-emerald-400 transition-colors flex items-center gap-2 whitespace-nowrap"
              >
                Sign Contract &amp; Enter Dugout
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </section>
      </main>
    </div>
  );
};
