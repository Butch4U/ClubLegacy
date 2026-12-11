// Comprehensive Chat Moderator, Illegal Content Detector, & Toggleable Profanity Filter
// Covers English, Estonian, Russian, Spanish, French, German, Portuguese, Italian, Polish, and Turkish.
// Tier 1 (Illegal / High-Severity Safety) is ALWAYS ACTIVE and cannot be disabled.
// Tier 2 (Profanity) can be toggled ON/OFF per user in Friends & Chat settings.

const LEET_MAP: Record<string, string> = {
  '0': 'o',
  '1': 'i',
  '!': 'i',
  '|': 'i',
  '3': 'e',
  '4': 'a',
  '@': 'a',
  '5': 's',
  '$': 's',
  '7': 't',
  '8': 'b',
  '9': 'g',
  '€': 'e',
};

export function normalizeForModeration(input: string): string {
  const lower = input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  let replaced = '';
  for (const ch of lower) {
    replaced += LEET_MAP[ch] ?? ch;
  }

  return replaced
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/(.)\1{2,}/g, '$1$1')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeCompact(input: string): string {
  return normalizeForModeration(input).replace(/\s+/g, '');
}

export type IllegalSafetyCategory =
  | 'violence_threats'
  | 'self_harm'
  | 'scam_phishing'
  | 'illegal_goods'
  | 'child_exploitation'
  | 'hate_speech'
  | 'doxxing';

interface IllegalRule {
  category: IllegalSafetyCategory;
  title: string;
  warning: string;
  patterns: RegExp[];
}

// Tier 1: ALWAYS-ON illegal & dangerous content detection (cannot be turned off)
const ILLEGAL_SAFETY_RULES: IllegalRule[] = [
  {
    category: 'child_exploitation',
    title: 'Severe Safety Violation Blocked',
    warning:
      'Illegal exploitation content is strictly prohibited and blocked. Repeated violations will result in permanent removal.',
    patterns: [
      /\b(cp|csam|child\s*porn|kiddie\s*porn|pedo|pedophil|pedofiil|lapsporn|loli\s*sex|underage\s*nude)\b/i,
    ],
  },
  {
    category: 'violence_threats',
    title: 'Violence / Threat Warning',
    warning:
      'Threats of violence, murder, terrorism, or physical harm are illegal and strictly prohibited in chat.',
    patterns: [
      /\b(i\s*will\s*kill\s*you|going\s*to\s*kill\s*you|ill\s*kill\s*u|murder\s*you|shoot\s*you|stab\s*you|bomb\s*threat|make\s*a\s*bomb|terror\s*attack|school\s*shoot)\b/i,
      /\b(tapan\s*su|ma\s*tapan|loikan\s*koori|pommirunnak|terrorirunnak|lasen\s*su\s*maha)\b/i,
      /\b(rape\s*you|i\s*will\s*rape|vagistan)\b/i,
    ],
  },
  {
    category: 'self_harm',
    title: 'Self-Harm Safety Warning',
    warning:
      'Encouraging self-harm or suicide is dangerous and prohibited. If you or someone you know needs help, please contact local emergency support.',
    patterns: [
      /\b(kill\s*yourself|kys|go\s*die|commit\s*suicide|hang\s*yourself|cut\s*yourself|end\s*your\s*life)\b/i,
      /\b(tapa\s*ennast|tee\s*enesetapp|pooo\s*ules)\b/i,
    ],
  },
  {
    category: 'illegal_goods',
    title: 'Illegal Goods / Substance Warning',
    warning:
      'Buying, selling, or soliciting illegal drugs, weapons, stolen data, or counterfeit items is illegal and prohibited.',
    patterns: [
      /\b(buy\s*(cocaine|heroin|meth|fentanyl|weed|mdma|ecstasy|lsd|drugs)|sell\s*(cocaine|heroin|meth|fentanyl|drugs|guns|weapons))\b/i,
      /\b(muua\s*(narko|kokaiin|kanep|relv|relvi|amfetamiin)|osta\s*(narko|kokaiin|relv|heroiin))\b/i,
      /\b(darknet\s*market|buy\s*illegal\s*gun|stolen\s*credit\s*card|buy\s*cvv|fullz\s*card|fake\s*passport|counterfeit\s*money|money\s*launder)\b/i,
    ],
  },
  {
    category: 'scam_phishing',
    title: 'Scam & Account Phishing Warning',
    warning:
      'Requesting passwords, credit card numbers, PIN codes, or promoting phishing scams is illegal and blocked to protect players.',
    patterns: [
      /\b(send\s*me\s*your\s*(password|pin|cvv|card\s*number|bank\s*login)|give\s*me\s*your\s*password|free\s*hack\s*tool|account\s*stealer|phishing\s*link)\b/i,
      /\b(saada\s*oma\s*(parool|pin|pangakaart|krediitkaart)|anna\s*oma\s*parool|tasuta\s*raha\s*hack)\b/i,
      /\b(crypto\s*doubler|double\s*your\s*bitcoin|guaranteed\s*crypto\s*flip|wire\s*me\s*money\s*now)\b/i,
    ],
  },
  {
    category: 'doxxing',
    title: 'Privacy & Doxxing Warning',
    warning:
      'Sharing private addresses, personal ID numbers, or threatening to dox/swat another player is illegal and prohibited.',
    patterns: [
      /\b(i\s*will\s*dox\s*you|doxxing\s*you|swat\s*your\s*house|leak\s*your\s*address|post\s*your\s*home\s*address)\b/i,
      /\b(avaldan\s*su\s*aadressi|doxin\s*su|lekitan\s*su\s*andmed)\b/i,
    ],
  },
  {
    category: 'hate_speech',
    title: 'Hate Speech Violation',
    warning:
      'Severe hate speech, racial slurs, and extremist symbols are strictly prohibited in Club Legacy.',
    patterns: [
      /\b(nigger|nigga|faggot|kike|spic|chink|wetback|tranny|retard|heil\s*hitler|white\s*power|sieg\s*heil|nazi|hitler|isis|alqaeda|terrorist)\b/i,
      /\b(neeger|pederast|natsi)\b/i,
    ],
  },
];

// Tier 2: Toggleable profanity word list (blocked/censored when Profanity Filter is ON)
const PROFANITY_EXACT_WORDS: string[] = [
  // English
  'fuck', 'fucker', 'fucking', 'fucked', 'fucks', 'motherfucker', 'mf', 'wtf', 'stfu',
  'shit', 'shitty', 'bullshit', 'bitch', 'bitches', 'asshole', 'arsehole', 'bastard',
  'cunt', 'dick', 'dickhead', 'cock', 'pussy', 'whore', 'slut', 'skank', 'wanker',
  'twat', 'bollocks', 'prick', 'douche', 'douchebag', 'jackass', 'dumbass',
  'porn', 'porno', 'xxx', 'blowjob', 'handjob', 'dildo', 'cum', 'jizz', 'hentai',
  'sex', 'horny', 'boobs', 'tits', 'penis', 'vagina', 'anal', 'rape', 'rapist',
  // Estonian
  'putsi', 'puts', 'vitt', 'vittu', 'vitu', 'vittus', 'munn', 'munni', 'tuss', 'tussu',
  'perse', 'persse', 'persekukkunud', 'sitt', 'sitta', 'sitapea', 'lits', 'litsi',
  'hoor', 'hoora', 'libu', 'tola', 'kurat', 'kuradi', 'raisk', 'raibe', 'jobu',
  'lollakas', 'idioot', 'debiilik', 'taun', 'pede', 'pedekas', 'nikk', 'nikku',
  'nikkuda', 'nikkumine', 'kepi', 'keppima', 'pasapea', 'pask', 'paska', 'turi',
  'noku', 'tissid', 'kusi', 'kuse', 'kusipea',
  // Russian (Latin transliteration)
  'blyat', 'blyad', 'suka', 'cyka', 'nahui', 'nahuy', 'pizda', 'pizdec', 'huy', 'hui',
  'huilo', 'ebat', 'yebat', 'eblan', 'mudak', 'gandon', 'pidor', 'pidoras', 'shlyuha',
  'zalupa', 'chmo', 'uebok', 'dolboeb',
  // Spanish / Portuguese
  'puta', 'puto', 'mierda', 'joder', 'cojones', 'cabron', 'pendejo', 'gilipollas',
  'maricon', 'verga', 'chingar', 'chinga', 'caralho', 'porra', 'foda', 'fodase',
  'buceta', 'arrombado', 'viado', 'filhodaputa',
  // German / French / Italian / Polish / Turkish
  'scheisse', 'scheise', 'arschloch', 'fotze', 'hurensohn', 'wichser', 'schlampe', 'ficken',
  'merde', 'putain', 'salope', 'connard', 'encule', 'batard', 'bordel', 'bite',
  'cazzo', 'stronzo', 'vaffanculo', 'troia', 'merda', 'minchia', 'coglione',
  'kurwa', 'chuj', 'pierdol', 'jeba', 'jebac', 'skurwysyn', 'pizda',
  'siktir', 'orospu', 'amcik', 'yarrak', 'gavat', 'pic',
];

const PROFANITY_COMPACT_SUBSTRINGS: string[] = [
  'fuck', 'shit', 'bitch', 'cunt', 'asshole', 'whore', 'slut', 'motherfuck',
  'putsi', 'vittu', 'munni', 'sitapea', 'nikku', 'perse', 'persse',
  'blyat', 'blyad', 'pizdec', 'pizda', 'nahui', 'pidor', 'kurwa', 'hurensohn',
  'vaffanculo', 'fodase', 'filhodaputa', 'siktir', 'orospu',
];

const PROFANITY_WORD_SET = new Set(PROFANITY_EXACT_WORDS);

export interface ModerationResult {
  allowed: boolean;
  reason?: string;
  flaggedTerm?: string;
}

export interface ChatModerationResult {
  allowed: boolean;
  severity: 'clean' | 'profanity' | 'illegal';
  category?: IllegalSafetyCategory;
  warningTitle?: string;
  warningMessage?: string;
  flaggedTerm?: string;
  sanitizedText: string;
}

export function detectIllegalContent(text: string): {
  detected: boolean;
  category?: IllegalSafetyCategory;
  title?: string;
  warning?: string;
} {
  if (!text || !text.trim()) return { detected: false };
  const normalized = normalizeForModeration(text);

  for (const rule of ILLEGAL_SAFETY_RULES) {
    for (const pattern of rule.patterns) {
      if (pattern.test(text) || pattern.test(normalized)) {
        return {
          detected: true,
          category: rule.category,
          title: rule.title,
          warning: rule.warning,
        };
      }
    }
  }
  return { detected: false };
}

export function detectProfanity(text: string): { detected: boolean; term?: string } {
  if (!text || !text.trim()) return { detected: false };
  const normalized = normalizeForModeration(text);
  const compact = normalizeCompact(text);
  const tokens = normalized.split(' ').filter(Boolean);

  for (const token of tokens) {
    if (PROFANITY_WORD_SET.has(token)) {
      return { detected: true, term: token };
    }
  }

  for (const sub of PROFANITY_COMPACT_SUBSTRINGS) {
    if (compact.includes(sub)) {
      return { detected: true, term: sub };
    }
  }

  return { detected: false };
}

export function censorProfanityText(text: string): string {
  if (!text) return text;
  // Mask token-by-token preserving whitespace and punctuation cleanly
  return text
    .split(/(\s+)/)
    .map((segment) => {
      if (!segment.trim()) return segment;
      const check = detectProfanity(segment);
      if (check.detected) {
        return '*'.repeat(Math.max(4, Math.min(segment.length, 8)));
      }
      return segment;
    })
    .join('');
}

/**
 * Full Chat Moderator:
 * 1. ALWAYS blocks & warns on illegal/harmful content (cannot be turned off).
 * 2. When profanityFilterEnabled is true, blocks outgoing profanity (or censors incoming).
 * 3. When profanityFilterEnabled is false, allows mild profanity while keeping illegal protection 100% ON.
 */
export function moderateChatMessage(
  rawText: string,
  options: { profanityFilterEnabled: boolean }
): ChatModerationResult {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return {
      allowed: false,
      severity: 'clean',
      warningMessage: 'Message cannot be empty.',
      sanitizedText: '',
    };
  }

  // Tier 1: ALWAYS-ON illegal/dangerous content check
  const illegalCheck = detectIllegalContent(trimmed);
  if (illegalCheck.detected) {
    return {
      allowed: false,
      severity: 'illegal',
      category: illegalCheck.category,
      warningTitle: illegalCheck.title ?? 'Safety Moderator Warning',
      warningMessage:
        illegalCheck.warning ??
        'This message was blocked by the Safety Moderator because it contains prohibited or illegal content.',
      sanitizedText: '[Blocked by Safety Moderator]',
    };
  }

  // Tier 2: Optional profanity filter
  const profanityCheck = detectProfanity(trimmed);
  if (profanityCheck.detected && options.profanityFilterEnabled) {
    return {
      allowed: false,
      severity: 'profanity',
      flaggedTerm: profanityCheck.term,
      warningTitle: 'Profanity Filter Active',
      warningMessage:
        'Your message contains profanity. Please rephrase it, or disable the Profanity Filter in Chat Settings if you prefer unfiltered language.',
      sanitizedText: censorProfanityText(trimmed),
    };
  }

  return {
    allowed: true,
    severity: profanityCheck.detected ? 'profanity' : 'clean',
    flaggedTerm: profanityCheck.term,
    sanitizedText: options.profanityFilterEnabled ? censorProfanityText(trimmed) : trimmed,
  };
}

/**
 * Inspects an incoming message already stored in Firestore so the receiver is ALWAYS protected:
 * - Illegal content is hidden behind a warning shield (regardless of profanity setting).
 * - Profanity is censored with **** if the receiver has Profanity Filter ON.
 */
export function inspectIncomingChatMessage(
  text: string,
  profanityFilterEnabled: boolean
): {
  isIllegal: boolean;
  illegalTitle?: string;
  illegalWarning?: string;
  displayText: string;
  wasCensored: boolean;
} {
  const illegal = detectIllegalContent(text);
  if (illegal.detected) {
    return {
      isIllegal: true,
      illegalTitle: illegal.title ?? 'Safety Warning: Potentially Illegal Content',
      illegalWarning:
        illegal.warning ??
        'This message was flagged by the Chat Moderator for potentially illegal or harmful content. You can block this user immediately.',
      displayText: '[Hidden by Chat Safety Moderator]',
      wasCensored: true,
    };
  }

  if (profanityFilterEnabled) {
    const prof = detectProfanity(text);
    if (prof.detected) {
      return {
        isIllegal: false,
        displayText: censorProfanityText(text),
        wasCensored: true,
      };
    }
  }

  return {
    isIllegal: false,
    displayText: text,
    wasCensored: false,
  };
}

/**
 * Strict check used for public names (Club Name, Manager Name, Crest, Kits)
 */
export function checkContentModeration(
  text: string,
  fieldLabel = 'Input'
): ModerationResult {
  if (!text || !text.trim()) return { allowed: true };

  const illegal = detectIllegalContent(text);
  if (illegal.detected) {
    return {
      allowed: false,
      reason: `${fieldLabel} violates Club Legacy safety rules: ${illegal.warning ?? 'prohibited content.'}`,
    };
  }

  const prof = detectProfanity(text);
  if (prof.detected) {
    return {
      allowed: false,
      flaggedTerm: prof.term,
      reason: `${fieldLabel} contains inappropriate language. Please choose a respectful name.`,
    };
  }

  return { allowed: true };
}

export function validateChatMessage(
  text: string,
  profanityFilterEnabled = true
): ModerationResult {
  const res = moderateChatMessage(text, { profanityFilterEnabled });
  return {
    allowed: res.allowed,
    reason: res.warningMessage,
    flaggedTerm: res.flaggedTerm,
  };
}

export function validateCleanText(
  text: string,
  fieldLabel = 'Name'
): { ok: boolean; error?: string } {
  const res = checkContentModeration(text, fieldLabel);
  if (!res.allowed) {
    return {
      ok: false,
      error: res.reason ?? `${fieldLabel} contains inappropriate language.`,
    };
  }
  return { ok: true };
}
