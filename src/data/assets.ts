import { Formation, ManagerSpecialty } from '../types/game';

export const ASSETS = {
  stadiumHero: '/src/assets/images/stadium_hero_night_1796541960691.jpg',
  campusAerial: '/src/assets/images/campus_training_aerial_1796541962407.jpg',
  avatars: [
    {
      id: 'avatar_1',
      label: 'Modern Tactician',
      url: '/src/assets/images/manager_avatar_1_1796541962430.jpg',
    },
    {
      id: 'avatar_2',
      label: 'Touchline Strategist',
      url: '/src/assets/images/manager_avatar_2_1796541963250.jpg',
    },
    {
      id: 'avatar_3',
      label: 'Veteran Gaffer',
      url: '/src/assets/images/manager_avatar_3_1796541963651.jpg',
    },
  ],
};

export const NATIONALITIES = [
  'Estonia',
  'England',
  'Spain',
  'Germany',
  'France',
  'Italy',
  'Netherlands',
  'Portugal',
  'Sweden',
  'Finland',
  'Norway',
  'Brazil',
  'Argentina',
  'Croatia',
  'Belgium',
  'Japan',
  'United States',
];

export const SPECIALTIES: {
  id: ManagerSpecialty;
  title: string;
  perk: string;
  detail: string;
}[] = [
  {
    id: 'tactician',
    title: 'Tactical Architect',
    perk: '+6% Match Cohesion',
    detail: 'Sharper mid-match tactical adjustments and faster formation mastery.',
  },
  {
    id: 'youth_guru',
    title: 'Youth Developer',
    perk: '+30% Wonderkid XP',
    detail: 'Accelerates academy progression and U21 dynamic player growth.',
  },
  {
    id: 'negotiator',
    title: 'Transfer Negotiator',
    perk: '-12% Transfer Fees',
    detail: 'Lower asking prices on the transfer market and stronger auction edge.',
  },
  {
    id: 'motivator',
    title: 'Squad Motivator',
    perk: '+10% Stamina Recovery',
    detail: 'Higher squad morale and stronger second-half comeback resilience.',
  },
];

export const CLUB_COLORS = [
  { name: 'Pitch Emerald', hex: '#10B981' },
  { name: 'Royal Blue', hex: '#2563EB' },
  { name: 'Crimson Red', hex: '#DC2626' },
  { name: 'Trophy Gold', hex: '#D97706' },
  { name: 'Obsidian Navy', hex: '#1E3A5F' },
  { name: 'Nordic Sky', hex: '#0284C7' },
  { name: 'Claret', hex: '#881337' },
  { name: 'Slate Silver', hex: '#CBD5E1' },
  { name: 'Pure White', hex: '#F8FAFC' },
  { name: 'Carbon Black', hex: '#0F172A' },
];

export function formatMoney(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (abs >= 1_000_000) {
    return `${sign}€${(abs / 1_000_000).toFixed(2)}M`;
  }
  if (abs >= 1_000) {
    return `${sign}€${Math.round(abs / 1_000)}K`;
  }
  return `${sign}€${Math.round(abs)}`;
}

// Formation coordinates normalized [0..100] where x=0 is left (own goal) and x=100 is right (opponent goal)
// Used both for the Tactical Board (vertical) and 2D Live Match Canvas (horizontal)
export interface PitchSlot {
  role: 'GK' | 'DEF' | 'MID' | 'FWD';
  label: string;
  // Horizontal pitch: x (attacking right 0..100), y (top to bottom 0..100)
  x: number;
  y: number;
}

export const FORMATION_SLOTS: Record<Formation, PitchSlot[]> = {
  '4-3-3': [
    { role: 'GK', label: 'GK', x: 7, y: 50 },
    { role: 'DEF', label: 'LB', x: 24, y: 15 },
    { role: 'DEF', label: 'LCB', x: 21, y: 38 },
    { role: 'DEF', label: 'RCB', x: 21, y: 62 },
    { role: 'DEF', label: 'RB', x: 24, y: 85 },
    { role: 'MID', label: 'LCM', x: 46, y: 26 },
    { role: 'MID', label: 'CDM', x: 41, y: 50 },
    { role: 'MID', label: 'RCM', x: 46, y: 74 },
    { role: 'FWD', label: 'LW', x: 74, y: 18 },
    { role: 'FWD', label: 'ST', x: 80, y: 50 },
    { role: 'FWD', label: 'RW', x: 74, y: 82 },
  ],
  '4-4-2': [
    { role: 'GK', label: 'GK', x: 7, y: 50 },
    { role: 'DEF', label: 'LB', x: 23, y: 14 },
    { role: 'DEF', label: 'LCB', x: 20, y: 38 },
    { role: 'DEF', label: 'RCB', x: 20, y: 62 },
    { role: 'DEF', label: 'RB', x: 23, y: 86 },
    { role: 'MID', label: 'LM', x: 50, y: 15 },
    { role: 'MID', label: 'LCM', x: 46, y: 39 },
    { role: 'MID', label: 'RCM', x: 46, y: 61 },
    { role: 'MID', label: 'RM', x: 50, y: 85 },
    { role: 'FWD', label: 'LST', x: 77, y: 36 },
    { role: 'FWD', label: 'RST', x: 77, y: 64 },
  ],
  '4-2-3-1': [
    { role: 'GK', label: 'GK', x: 7, y: 50 },
    { role: 'DEF', label: 'LB', x: 23, y: 14 },
    { role: 'DEF', label: 'LCB', x: 20, y: 38 },
    { role: 'DEF', label: 'RCB', x: 20, y: 62 },
    { role: 'DEF', label: 'RB', x: 23, y: 86 },
    { role: 'MID', label: 'LDM', x: 39, y: 37 },
    { role: 'MID', label: 'RDM', x: 39, y: 63 },
    { role: 'MID', label: 'LAM', x: 61, y: 19 },
    { role: 'MID', label: 'CAM', x: 62, y: 50 },
    { role: 'MID', label: 'RAM', x: 61, y: 81 },
    { role: 'FWD', label: 'ST', x: 81, y: 50 },
  ],
  '3-5-2': [
    { role: 'GK', label: 'GK', x: 7, y: 50 },
    { role: 'DEF', label: 'LCB', x: 22, y: 24 },
    { role: 'DEF', label: 'CB', x: 19, y: 50 },
    { role: 'DEF', label: 'RCB', x: 22, y: 76 },
    { role: 'MID', label: 'LWB', x: 47, y: 12 },
    { role: 'MID', label: 'LCM', x: 45, y: 34 },
    { role: 'MID', label: 'CDM', x: 39, y: 50 },
    { role: 'MID', label: 'RCM', x: 45, y: 66 },
    { role: 'MID', label: 'RWB', x: 47, y: 88 },
    { role: 'FWD', label: 'LST', x: 78, y: 36 },
    { role: 'FWD', label: 'RST', x: 78, y: 64 },
  ],
  '5-3-2': [
    { role: 'GK', label: 'GK', x: 7, y: 50 },
    { role: 'DEF', label: 'LWB', x: 28, y: 12 },
    { role: 'DEF', label: 'LCB', x: 20, y: 31 },
    { role: 'DEF', label: 'CB', x: 18, y: 50 },
    { role: 'DEF', label: 'RCB', x: 20, y: 69 },
    { role: 'DEF', label: 'RWB', x: 28, y: 88 },
    { role: 'MID', label: 'LCM', x: 47, y: 28 },
    { role: 'MID', label: 'CM', x: 44, y: 50 },
    { role: 'MID', label: 'RCM', x: 47, y: 72 },
    { role: 'FWD', label: 'LST', x: 77, y: 37 },
    { role: 'FWD', label: 'RST', x: 77, y: 63 },
  ],
};
