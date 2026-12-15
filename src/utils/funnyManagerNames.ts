/**
 * Club Legacy — Funny Football Manager Name Generator
 * Gives new managers a memorable, lighthearted football nickname on first sign-in
 * that is visible to other players and changeable anytime in Customize Manager.
 * Every name is respectful, clean, and <= 24 characters (passes validateManagerName).
 */
export const FUNNY_MANAGER_NAMES: readonly string[] = [
  'Sir Kicks-a-Lot',
  'Coach Offside',
  'Pep Talkington',
  'Carlo Anchovy',
  'Jose Busrinho',
  'Zinedine Sideline',
  'Gaffer McGoo',
  'Baron von Bench',
  'Captain Nutmeg',
  'Tactical Potato',
  'Professor Corner',
  'Sir Slide Tackle',
  'Coach Whistle',
  'Count Counterpress',
  'Dr. Top Bins',
  'Lord Longball',
  'Duke of Dugout',
  'Gaffer Noodle',
  'Mister Penalty',
  'Coach Hairdryer',
  'Sir Bus Parker',
  'Turbo Touchline',
  'Chief Hat-Trick',
  'Maestro Sweeper',
  'King of Stoppage',
  'Winger Dinger',
  'Coach Biscuits',
  'Sir Extra Time',
  'Captain Cleats',
  'Lord Yellow Card',
  'Baron Bootlace',
  'Gaffer Goose',
  'Sir Crossbar',
  'Coach Backheel',
  'Duke of Dribble',
  'Professor Panenka',
  'Mister Rabona',
  'Coach Park-the-Bus',
  'Sir Bicycle Kick',
  'Coach Goalpost',
];

export function generateRandomFunnyManagerName(exclude?: string): string {
  const normalizedExclude = (exclude ?? '').trim().toLowerCase();
  const pool = FUNNY_MANAGER_NAMES.filter(
    (name) => name.toLowerCase() !== normalizedExclude
  );
  const list = pool.length > 0 ? pool : FUNNY_MANAGER_NAMES;
  const idx = Math.floor(Math.random() * list.length);
  return list[idx] ?? 'Sir Kicks-a-Lot';
}
