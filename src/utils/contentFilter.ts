/**
 * Content safety filter blocking profanity, hate speech, harassment,
 * and toxic/griefer gaming expressions across English, Estonian, and common European terms.
 */

const LEET_MAP: Record<string, string> = {
  '0': 'o',
  '1': 'i',
  '3': 'e',
  '4': 'a',
  '5': 's',
  '7': 't',
  '8': 'b',
  '@': 'a',
  '$': 's',
  '!': 'i',
  '€': 'e',
  'ä': 'a',
  'ö': 'o',
  'ü': 'u',
  'õ': 'o',
  'š': 's',
  'ž': 'z',
};

// Whole-word or root-token blocked terms (profanity, slurs, harassment, griefer phrases)
const BLOCKED_WORDS: string[] = [
  // English profanity & slurs
  'fuck',
  'fuk',
  'fck',
  'fucker',
  'fucking',
  'motherfucker',
  'shit',
  'bullshit',
  'bitch',
  'btch',
  'cunt',
  'dick',
  'cock',
  'pussy',
  'asshole',
  'bastard',
  'whore',
  'slut',
  'wanker',
  'twat',
  'prick',
  'retard',
  'retarded',
  'faggot',
  'fag',
  'nigger',
  'nigga',
  'nazi',
  'hitler',
  'rape',
  'rapist',
  'pedo',
  'pedophile',
  'kys',
  'suicide',
  // Estonian profanity & insults
  'vitt',
  'vittu',
  'vitun',
  'persse',
  'perse',
  'munn',
  'munni',
  'tuss',
  'tussi',
  'lits',
  'litsi',
  'hoor',
  'hoora',
  'pask',
  'paska',
  'sitapea',
  'sitt',
  'sita',
  'raisk',
  'raibe',
  'kurat',
  'kuradi',
  'jobu',
  'pede',
  'pederast',
  'idioot',
  'debiilik',
  'lollakas',
  'vargad',
  'tapa',
  // Common Russian/European gaming slurs & profanity
  'blyat',
  'blyad',
  'suka',
  'cyka',
  'nahui',
  'nahuj',
  'pizdec',
  'pizda',
  'ebat',
  'pidor',
  'kurwa',
  'scheisse',
  'puta',
  'mierda',
  'merde',
  // Griefer / toxic gaming expressions
  'grief',
  'griefer',
  'griefing',
  'troller',
  'ddos',
  'doxx',
  'doxing',
  'swat',
  'cheater',
  'aimbot',
  'wallhack',
  'scammer',
  'noob',
  'n00b',
  'trash',
  'garbage',
  'uninstall',
  'ezclaps',
  'getrekt',
  'loser',
  'dogwater',
  'killyourself',
  'go die',
  'die irl',
];

const BLOCKED_PHRASES: string[] = [
  'kill yourself',
  'go die',
  'tapa ennast',
  'mine persse',
  'mine vittu',
  'käi persse',
  'kai persse',
  'käi vittu',
  'kai vittu',
  'ime munni',
  'get cancer',
  'hope you die',
  'u suck',
  'you suck',
  'ez noob',
  'git gud',
  'l2p noob',
  'cry more',
  'rage quit',
  'hack account',
  'steal account',
  'free gems scam',
];

function normalizeForFilter(input: string): string {
  const lowered = input.toLowerCase();
  let mapped = '';
  for (const ch of lowered) {
    mapped += LEET_MAP[ch] ?? ch;
  }
  // Collapse repeated characters (e.g., fuuuuck -> fuuck -> also checked single-collapsed)
  return mapped.replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

function collapseRepeats(word: string): string {
  return word.replace(/(.)\1{2,}/g, '$1$1');
}

function collapseAllRepeats(word: string): string {
  return word.replace(/(.)\1+/g, '$1');
}

export function containsProhibitedLanguage(input: string): boolean {
  if (!input || !input.trim()) return false;
  const normalized = normalizeForFilter(input);
  if (!normalized) return false;

  const compact = normalized.replace(/\s+/g, '');

  // 1. Check multi-word griefer/harassment phrases
  for (const phrase of BLOCKED_PHRASES) {
    const cleanPhrase = normalizeForFilter(phrase);
    if (normalized.includes(cleanPhrase) || compact.includes(cleanPhrase.replace(/\s+/g, ''))) {
      return true;
    }
  }

  // 2. Check individual tokens + collapsed variants
  const tokens = normalized.split(' ').filter(Boolean);
  for (const rawToken of tokens) {
    const t1 = rawToken;
    const t2 = collapseRepeats(rawToken);
    const t3 = collapseAllRepeats(rawToken);

    for (const blocked of BLOCKED_WORDS) {
      const bClean = blocked.replace(/\s+/g, '');
      const bSingle = collapseAllRepeats(bClean);
      if (t1 === bClean || t2 === bClean || t3 === bSingle) {
        return true;
      }
      // Catch compound profanity tokens like "fuckyou" or "shitclub" for strong terms (>=4 chars)
      if (bClean.length >= 4 && (t1.includes(bClean) || t2.includes(bClean))) {
        return true;
      }
    }
  }

  // 3. Catch spaced-out obfuscation (e.g., "f u c k", "v i t t")
  const collapsedCompact = collapseAllRepeats(compact);
  for (const blocked of BLOCKED_WORDS) {
    const bClean = blocked.replace(/\s+/g, '');
    if (bClean.length >= 4 && (compact.includes(bClean) || collapsedCompact.includes(collapseAllRepeats(bClean)))) {
      return true;
    }
  }

  return false;
}

export interface ContentValidationResult {
  ok: boolean;
  error?: string;
}

export function validateCleanText(
  text: string,
  fieldLabel = 'Text'
): ContentValidationResult {
  if (containsProhibitedLanguage(text)) {
    return {
      ok: false,
      error: `${fieldLabel} contains prohibited profanity or toxic/griefer language. Please keep Club Legacy respectful.`,
    };
  }
  return { ok: true };
}
