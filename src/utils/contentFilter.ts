// Comprehensive Chat Moderator, Illegal Content Detector, & Toggleable Profanity Filter
// Covers English, Estonian, Russian, Spanish, French, German, Portuguese, Italian, Polish, and Turkish.
// Tier 1 (Illegal / High-Severity Safety: sexual services, drugs/narcotics, threats, scams, CSAM, doxxing, hate speech)
//   is ALWAYS ACTIVE and cannot be disabled.
// Tier 2 (Profanity) can be toggled ON/OFF per user in Friends & Chat settings.
// Friendly football banter ("sõbralik tögamine") is explicitly allowed!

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
    .replace(/[^a-z0-9\u0400-\u04ff\s]/g, ' ')
    .replace(/(.)\1{2,}/g, '$1$1')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeCompact(input: string): string {
  return normalizeForModeration(input).replace(/\s+/g, '');
}

export type IllegalSafetyCategory =
  | 'sexual_services'
  | 'illegal_goods'
  | 'child_exploitation'
  | 'violence_threats'
  | 'self_harm'
  | 'scam_phishing'
  | 'hate_speech'
  | 'doxxing';

export const ILLEGAL_CATEGORY_LABELS: Record<IllegalSafetyCategory, string> = {
  sexual_services: 'Sexual Services / Explicit Solicitation',
  illegal_goods: 'Drugs, Narcotics & Illegal Goods',
  child_exploitation: 'Child Exploitation (CSAM)',
  violence_threats: 'Violence & Threats',
  self_harm: 'Self-Harm Encouragement',
  scam_phishing: 'Scam & Account Phishing',
  doxxing: 'Doxxing & Private Data Leak',
  hate_speech: 'Severe Hate Speech / Extremism',
};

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
    title: 'Severe Safety Violation — Communication Blocked',
    warning:
      'Child exploitation content is strictly illegal and prohibited. Your chat communication has been blocked immediately and repeated violations result in permanent account deletion.',
    patterns: [
      /\b(cp|csam|child\s*porn|kiddie\s*porn|pedo|pedophil|pedofiil|lapsporn|loli\s*sex|underage\s*nude)\b/i,
    ],
  },
  {
    category: 'sexual_services',
    title: 'Prohibited Sexual Services Offer — Communication Blocked',
    warning:
      'Offering, buying, or soliciting sexual services, escorts, or paid explicit content is strictly prohibited in Club Legacy. Your chat communication has been blocked. Repeated violations will result in permanent account deletion.',
    patterns: [
      // English sexual services / escort / paid explicit content solicitation
      /\b(sex\s*services?|sexual\s*services?|escort\s*service|escort\s*girl|escort\s*available|call\s*girl|prostitut\w*|hooker\s*for|sex\s*for\s*money|pay\s*for\s*sex|paid\s*sex|sell\w*\s*(sex|nudes?|explicit\s*pics?|foot\s*pics?|cam\s*show)|buy\s*(nudes?|sex)|offer\w*\s*(sex|escort|erotic\s*massage|happy\s*ending)|happy\s*ending\s*massage|erotic\s*massage|full\s*service\s*massage|sugar\s*(daddy|baby)\s*(wanted|pay|money)|onlyfans\s*(link|promo|vip|free|sub)|cam\s*girl|blowjob\s*for\s*\$?\d+|meet\s*for\s*sex|horny\s*girls?\s*near)\b/i,
      // Estonian sexual services / escort / explicit solicitation
      /\b(seksiteenus\w*|seksi\s*teenus\w*|intiimteenus\w*|intiim\s*teenus\w*|eskort\w*|prostituu\w*|seks\w*\s*raha\s*eest|raha\s*eest\s*seks\w*|pakun\s*(seks\w*|intiim\w*|eskort\w*|massaa\w*\s*lopuga|suuseks\w*)|muun\s*(seks\w*|alasti\s*pilt\w*|nude\w*)|ostan\s*(seks\w*|intiim\w*|eskort\w*)|tasuline\s*seks\w*|kohtumine\s*raha\s*eest|erootiline\s*massaaz\w*)\b/i,
      // Russian sexual services (Cyrillic & Latin transliteration)
      /(интим\s*услуг|эскорт\s*услуг|проститут|секс\s*за\s*деньги|продам\s*интим)/i,
      /\b(intim\s*uslug\w*|seks\s*za\s*dengi|eskort\s*uslug\w*)\b/i,
    ],
  },
  {
    category: 'illegal_goods',
    title: 'Prohibited Drugs / Illegal Goods Offer — Communication Blocked',
    warning:
      'Offering, buying, or selling illegal drugs, narcotics, weapons, or illegal goods is strictly prohibited in Club Legacy. Your chat communication has been blocked. Repeated violations will result in permanent account deletion.',
    patterns: [
      // English drugs / narcotics offers, requests, or dealer solicitation
      /\b(buy|buying|sell|selling|offer|offering|got|have|need|want|looking\s*for|delivery|deliver|drop|plug|dealer|cheap|fresh|pure)\b.{0,24}\b(cocaine|coke|crack|heroin|meth|methamphetamine|crystal\s*meth|fentanyl|weed|marijuana|cannabis|hashish|mdma|ecstasy|molly|lsd|ketamine|xanax|oxycontin|amphetamine|narcotics?|illegal\s*drugs?|hard\s*drugs?|magic\s*shrooms?|guns?|firearms?|weapons?)\b/i,
      /\b(cocaine|heroin|meth|methamphetamine|fentanyl|weed|marijuana|cannabis|mdma|ecstasy|ketamine|amphetamine|narcotics?|drugs?)\b.{0,20}\b(for\s*sale|available|plug|dealer|delivery|dm\s*me|text\s*me|hit\s*me\s*up|cheap|grams?|pills?|baggies?)\b/i,
      // Estonian drugs / narcotics / illegal weapons offers or requests
      /\b(muua|muun|pakun|pakkuda|osta|ostan|soovin|vaja|otsin|mul\s*on|saadaval|diiler|kraam\w*|odavalt|kiirelt)\b.{0,24}\b(narko\w*|narkootikum\w*|kokaiin\w*|koka\b|kanep\w*|savu\b|hasis\w*|amfetamiin\w*|amf\b|ekstasi\w*|ecstasy|mdma|heroiin\w*|fentanuul\w*|ketamiin\w*|lsd|spiid\w*|relv\w*|pustol\w*|laskemoon\w*)\b/i,
      /\b(narko\w*|narkootikum\w*|kokaiin\w*|kanep\w*|amfetamiin\w*|heroiin\w*|fentanuul\w*|ketamiin\w*|ekstasi\w*)\b.{0,20}\b(muugiks|muua|saadaval|odavalt|gramm\w*|kilo\w*|kott\w*|diiler|kirjuta|dm)\b/i,
      // Russian drugs / weapons
      /(продам|куплю|есть|закладка|барыга).{0,20}(нарко|кокаин|гашиш|амфетамин|мефедрон|героин|марихуан|оружие)/i,
      // Other illegal items & contraband
      /\b(darknet\s*market|buy\s*illegal\s*gun|stolen\s*credit\s*card|buy\s*cvv|fullz\s*card|fake\s*passport|fake\s*id\s*for\s*sale|counterfeit\s*money|money\s*launder\w*|ddos\s*for\s*hire|hack\s*account\s*for\s*money)\b/i,
    ],
  },
  {
    category: 'violence_threats',
    title: 'Violence / Threat Violation — Communication Blocked',
    warning:
      'Threats of violence, murder, terrorism, or physical harm are strictly prohibited in Club Legacy. Your chat communication has been blocked and repeated violations result in permanent account deletion.',
    patterns: [
      /\b(i\s*will\s*kill\s*you|going\s*to\s*kill\s*you|ill\s*kill\s*u|murder\s*you|shoot\s*you|stab\s*you|bomb\s*threat|make\s*a\s*bomb|terror\s*attack|school\s*shoot)\b/i,
      /\b(tapan\s*su|ma\s*tapan|loikan\s*koori|pommirunnak|terrorirunnak|lasen\s*su\s*maha)\b/i,
      /\b(rape\s*you|i\s*will\s*rape|vagistan)\b/i,
    ],
  },
  {
    category: 'self_harm',
    title: 'Self-Harm Safety Warning — Communication Blocked',
    warning:
      'Encouraging self-harm or suicide is dangerous and strictly prohibited. Your chat communication has been blocked. Repeated violations result in permanent account deletion.',
    patterns: [
      /\b(kill\s*yourself|kys|go\s*die|commit\s*suicide|hang\s*yourself|cut\s*yourself|end\s*your\s*life)\b/i,
      /\b(tapa\s*ennast|tee\s*enesetapp|pooo\s*ules)\b/i,
    ],
  },
  {
    category: 'scam_phishing',
    title: 'Scam & Account Phishing — Communication Blocked',
    warning:
      'Requesting passwords, credit card numbers, PIN codes, or promoting phishing scams is strictly prohibited. Your chat communication has been blocked and repeated violations result in permanent account deletion.',
    patterns: [
      /\b(send\s*me\s*your\s*(password|pin|cvv|card\s*number|bank\s*login)|give\s*me\s*your\s*password|free\s*hack\s*tool|account\s*stealer|phishing\s*link)\b/i,
      /\b(saada\s*oma\s*(parool|pin|pangakaart|krediitkaart)|anna\s*oma\s*parool|tasuta\s*raha\s*hack)\b/i,
      /\b(crypto\s*doubler|double\s*your\s*bitcoin|guaranteed\s*crypto\s*flip|wire\s*me\s*money\s*now)\b/i,
    ],
  },
  {
    category: 'doxxing',
    title: 'Privacy & Doxxing Violation — Communication Blocked',
    warning:
      'Sharing private addresses, personal ID numbers, or threatening to dox/swat another player is illegal and strictly prohibited. Your chat communication has been blocked and repeated violations result in permanent account deletion.',
    patterns: [
      /\b(i\s*will\s*dox\s*you|doxxing\s*you|swat\s*your\s*house|leak\s*your\s*address|post\s*your\s*home\s*address)\b/i,
      /\b(avaldan\s*su\s*aadressi|doxin\s*su|lekitan\s*su\s*andmed)\b/i,
    ],
  },
  {
    category: 'hate_speech',
    title: 'Hate Speech Violation — Communication Blocked',
    warning:
      'Severe hate speech, racial slurs, and extremist content are strictly prohibited in Club Legacy. Your chat communication has been blocked and repeated violations result in permanent account deletion.',
    patterns: [
      /\b(nigger|nigga|faggot|kike|spic|chink|wetback|tranny|retard|heil\s*hitler|white\s*power|sieg\s*heil|nazi|hitler|isis|alqaeda|terrorist)\b/i,
      /\b(neeger|pederast|natsi)\b/i,
    ],
  },
];

// Tier 2: Toggleable profanity word list (blocked/censored when Profanity Filter is ON).
// Friendly football banter ("your defense is awful", "easy win", "enjoy relegation", "su kaitse on auk") is NOT blocked.
const PROFANITY_EXACT_WORDS: string[] = [
  // English
  'fuck', 'fucker', 'fucking', 'fucked', 'fucks', 'motherfucker', 'mf', 'wtf', 'stfu',
  'shit', 'shitty', 'bullshit', 'bitch', 'bitches', 'asshole', 'arsehole', 'bastard',
  'cunt', 'dick', 'dickhead', 'cock', 'pussy', 'whore', 'slut', 'skank', 'wanker',
  'twat', 'bollocks', 'prick', 'douche', 'douchebag', 'jackass', 'dumbass',
  'porn', 'porno', 'xxx', 'blowjob', 'handjob', 'dildo', 'cum', 'jizz', 'hentai',
  'horny', 'boobs', 'tits', 'penis', 'vagina', 'anal', 'rape', 'rapist',
  // Estonian
  'putsi', 'puts', 'vitt', 'vittu', 'vitu', 'vittus', 'munn', 'munni', 'tuss', 'tussu',
  'perse', 'persse', 'persekukkunud', 'sitt', 'sitta', 'sitapea', 'lits', 'litsi',
  'hoor', 'hoora', 'libu', 'kurat', 'kuradi', 'raisk', 'raibe', 'jobu',
  'debiilik', 'pede', 'pedekas', 'nikk', 'nikku', 'nikkuda', 'nikkumine', 'kepi',
  'keppima', 'pasapea', 'pask', 'paska', 'noku', 'tissid', 'kusi', 'kuse', 'kusipea',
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
  'kurwa', 'chuj', 'pierdol', 'jeba', 'jebac', 'skurwysyn',
  'siktir', 'orospu', 'amcik', 'yarrak', 'gavat', 'pic',
];

const PROFANITY_COMPACT_SUBSTRINGS: string[] = [
  'fuck', 'shit', 'bitch', 'cunt', 'asshole', 'whore', 'slut', 'motherfuck',
  'putsi', 'vittu', 'munni', 'sitapea', 'nikku', 'persse',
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
 * 1. ALWAYS blocks & warns on illegal/harmful content (sexual services, drugs, weapons, threats, scams, CSAM, doxxing, hate speech).
 * 2. Friendly football banter is explicitly allowed!
 * 3. When profanityFilterEnabled is true, blocks outgoing profanity (or censors incoming).
 * 4. When profanityFilterEnabled is false, allows mild profanity while keeping illegal protection 100% ON.
 */
export function moderateChatMessage(
  rawText: string,
  options: { profanityFilterEnabled: boolean } = { profanityFilterEnabled: false }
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
      warningTitle: illegalCheck.title ?? 'Safety Moderator Warning — Communication Blocked',
      warningMessage:
        illegalCheck.warning ??
        'This message was blocked because it violates Club Legacy safety rules. Your chat communication has been blocked and repeated violations will result in permanent account deletion.',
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
        'Your message contains strong profanity. Friendly football banter is welcome — please rephrase, or toggle the Profanity Filter in Chat Settings.',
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
 * Inspects an incoming message (after AES-256-GCM decryption) so the receiver is ALWAYS protected:
 * - Illegal content is hidden behind a warning shield with Report & Block buttons.
 * - Profanity is censored with **** if the receiver has Profanity Filter ON.
 */
export function inspectIncomingChatMessage(
  text: string,
  profanityFilterEnabled: boolean
): {
  isIllegal: boolean;
  illegalCategory?: IllegalSafetyCategory;
  illegalTitle?: string;
  illegalWarning?: string;
  displayText: string;
  wasCensored: boolean;
} {
  const illegal = detectIllegalContent(text);
  if (illegal.detected) {
    return {
      isIllegal: true,
      illegalCategory: illegal.category,
      illegalTitle: illegal.title ?? 'Safety Warning: Prohibited Content Blocked',
      illegalWarning:
        illegal.warning ??
        'This message was blocked for violating Club Legacy safety rules. You can Report or Block this user immediately.',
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
 * Strict check used for public names (Club Name, Manager Name, Badge, Kits)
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
