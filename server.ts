import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import nodemailer from 'nodemailer';
import { GoogleGenAI, Type } from '@google/genai';
import { isCloudSqlConfigured } from './src/db/index.ts';
import {
  deleteUserAccountRecord,
  deleteUserClubsOnly,
  getClubsForFirebaseUid,
  getOrCreateUser,
  hasBillingReceiptHash,
  recordBillingReceipt,
  recordSafetyIncident,
  upsertClubForFirebaseUid,
} from './src/db/clubRepository.ts';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';

const PORT = Number(process.env.PORT) || 3000;
const SUPPORT_RECIPIENT_EMAIL = 'devilz4thewin@gmail.com';
const MAX_DAILY_AD_REWARDS = 30;

type StoreSku =
  | 'cash_pack_499'
  | 'cash_pack_999'
  | 'cash_pack_1999'
  | 'boost_pack_499'
  | 'boost_pack_999'
  | 'boost_pack_1999'
  | 'scout_pass_499'
  | 'scout_pass_999'
  | 'scout_pass_1499'
  | 'kit_addon_patterns'
  | 'kit_addon_metallics'
  | 'kit_addon_finishes'
  | 'kit_addon_print'
  | 'academy_intake_slot_2'
  | 'academy_intake_slot_3';

const STORE_SKU_CATALOG: Record<
  StoreSku,
  { priceEur: string; priceValue: string; cashGranted: number; boostShotsGranted: number; label: string }
> = {
  cash_pack_499: {
    priceEur: '€4.99',
    priceValue: '4.99',
    cashGranted: 10_000_000,
    boostShotsGranted: 5,
    label: 'Starter Transfer Fund',
  },
  cash_pack_999: {
    priceEur: '€9.99',
    priceValue: '9.99',
    cashGranted: 25_000_000,
    boostShotsGranted: 12,
    label: 'Pro Chairman Cash Pack',
  },
  cash_pack_1999: {
    priceEur: '€19.99',
    priceValue: '19.99',
    cashGranted: 65_000_000,
    boostShotsGranted: 35,
    label: 'Ultimate Empire Vault',
  },
  boost_pack_499: {
    priceEur: '€4.99',
    priceValue: '4.99',
    cashGranted: 1_500_000,
    boostShotsGranted: 15,
    label: 'Matchday Energy Pack',
  },
  boost_pack_999: {
    priceEur: '€9.99',
    priceValue: '9.99',
    cashGranted: 4_000_000,
    boostShotsGranted: 35,
    label: 'Tactical Surge Crate',
  },
  boost_pack_1999: {
    priceEur: '€19.99',
    priceValue: '19.99',
    cashGranted: 10_000_000,
    boostShotsGranted: 90,
    label: 'Champions Nitro Vault',
  },
  scout_pass_499: {
    priceEur: '€4.99',
    priceValue: '4.99',
    cashGranted: 0,
    boostShotsGranted: 4,
    label: 'Tactical Scout Pack (5 Matches)',
  },
  scout_pass_999: {
    priceEur: '€9.99',
    priceValue: '9.99',
    cashGranted: 0,
    boostShotsGranted: 10,
    label: 'Season Analyst Suite (Full Month)',
  },
  scout_pass_1499: {
    priceEur: '€14.99',
    priceValue: '14.99',
    cashGranted: 0,
    boostShotsGranted: 18,
    label: 'Master Chief Scout HQ',
  },
  kit_addon_patterns: {
    priceEur: '€2.00',
    priceValue: '2.00',
    cashGranted: 0,
    boostShotsGranted: 0,
    label: 'Kit Pro Patterns Pack',
  },
  kit_addon_metallics: {
    priceEur: '€2.00',
    priceValue: '2.00',
    cashGranted: 0,
    boostShotsGranted: 0,
    label: 'Metallic & Neon Pro Palette + Sheen',
  },
  kit_addon_finishes: {
    priceEur: '€2.00',
    priceValue: '2.00',
    cashGranted: 0,
    boostShotsGranted: 0,
    label: 'Elite Collars, Trim & Sleeve Badges',
  },
  kit_addon_print: {
    priceEur: '€2.00',
    priceValue: '2.00',
    cashGranted: 0,
    boostShotsGranted: 0,
    label: 'Custom Sponsor Text & Pro Number Fonts',
  },
  academy_intake_slot_2: {
    priceEur: '€2.99',
    priceValue: '2.99',
    cashGranted: 0,
    boostShotsGranted: 0,
    label: 'Youth Academy 2nd Daily Signing',
  },
  academy_intake_slot_3: {
    priceEur: '€5.99',
    priceValue: '5.99',
    cashGranted: 0,
    boostShotsGranted: 0,
    label: 'Youth Academy 3rd Daily Signing',
  },
};

function isSupportedStoreSku(val: string): val is StoreSku {
  return Object.prototype.hasOwnProperty.call(STORE_SKU_CATALOG, val);
}

// In-memory daily ad counter (keyed by `${uid}:${dateKey}`)
const dailyAdCounter = new Map<string, number>();

// Replay protection for captured PayPal order IDs & verified Google Play token hashes (bounded in memory)
const capturedPayPalOrders = new Set<string>();
const verifiedGooglePlayTokens = new Set<string>();
const PAYPAL_ORDER_ID_REGEX = /^[A-Za-z0-9_-]{8,64}$/;

// Lightweight per-IP rate limiter to protect API endpoints from spam/DoS
function createRateLimiter(maxRequests: number, windowMs: number) {
  const buckets = new Map<string, { count: number; resetAt: number }>();
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const now = Date.now();
    const forwarded = typeof req.headers['x-forwarded-for'] === 'string'
      ? req.headers['x-forwarded-for'].split(',')[0].trim()
      : '';
    const clientIp = (forwarded || req.ip || 'unknown').slice(0, 80);
    const existing = buckets.get(clientIp);
    if (!existing || now >= existing.resetAt) {
      buckets.set(clientIp, { count: 1, resetAt: now + windowMs });
      if (buckets.size > 4000) {
        const oldestKey = buckets.keys().next().value;
        if (oldestKey) buckets.delete(oldestKey);
      }
      next();
      return;
    }
    if (existing.count >= maxRequests) {
      res.status(429).json({
        ok: false,
        error: 'Too many requests. Please wait a moment and try again.',
      });
      return;
    }
    existing.count += 1;
    next();
  };
}

const supportChatLimiter = createRateLimiter(20, 60_000);
const supportEscalateLimiter = createRateLimiter(5, 10 * 60_000);
const safetyReportLimiter = createRateLimiter(15, 10 * 60_000);
const billingLimiter = createRateLimiter(20, 60_000);
const adsLimiter = createRateLimiter(60, 60_000);

function getPayPalServerConfig() {
  const clientId = (process.env.PAYPAL_CLIENT_ID || '').trim();
  const clientSecret = (process.env.PAYPAL_CLIENT_SECRET || '').trim();
  const rawEnv = (process.env.PAYPAL_ENV || 'live').trim().toLowerCase();
  const env: 'sandbox' | 'live' = rawEnv === 'sandbox' ? 'sandbox' : 'live';
  const apiBase =
    env === 'sandbox' ? 'https://api-m.sandbox.paypal.com' : 'https://api-m.paypal.com';
  const merchantEmail = (process.env.PAYPAL_MERCHANT_EMAIL || '').trim();
  const configured = Boolean(clientId && clientSecret);
  return { clientId, clientSecret, env, apiBase, merchantEmail, configured };
}

let cachedPayPalToken: {
  token: string;
  expiresAtMs: number;
  cacheKey: string;
} | null = null;

async function getPayPalAccessToken(): Promise<{
  ok: true;
  accessToken: string;
  apiBase: string;
  merchantEmail: string;
} | {
  ok: false;
  error: string;
}> {
  const cfg = getPayPalServerConfig();
  if (!cfg.configured) {
    console.warn('PayPal Checkout unavailable: missing server PayPal credentials.');
    return {
      ok: false,
      error: 'PayPal Checkout is temporarily unavailable. Please try again later.',
    };
  }

  const cacheKey = `${cfg.env}:${cfg.clientId}`;
  if (
    cachedPayPalToken &&
    cachedPayPalToken.cacheKey === cacheKey &&
    Date.now() < cachedPayPalToken.expiresAtMs
  ) {
    return {
      ok: true,
      accessToken: cachedPayPalToken.token,
      apiBase: cfg.apiBase,
      merchantEmail: cfg.merchantEmail,
    };
  }

  const basicAuth = Buffer.from(`${cfg.clientId}:${cfg.clientSecret}`).toString('base64');
  const tokenRes = await fetch(`${cfg.apiBase}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basicAuth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });

  if (!tokenRes.ok) {
    console.error(`PayPal OAuth authentication failed with HTTP ${tokenRes.status}.`);
    return {
      ok: false,
      error: 'PayPal authentication failed. Please try again shortly.',
    };
  }

  const tokenData = (await tokenRes.json()) as { access_token?: string; expires_in?: number };
  if (!tokenData.access_token) {
    return { ok: false, error: 'PayPal did not return an access token.' };
  }

  const ttlMs = Math.max(60_000, ((tokenData.expires_in ?? 3200) - 60) * 1000);
  cachedPayPalToken = {
    token: tokenData.access_token,
    expiresAtMs: Date.now() + ttlMs,
    cacheKey,
  };

  return {
    ok: true,
    accessToken: tokenData.access_token,
    apiBase: cfg.apiBase,
    merchantEmail: cfg.merchantEmail,
  };
}

function base64UrlEncode(input: Buffer | string): string {
  const buf = typeof input === 'string' ? Buffer.from(input, 'utf8') : input;
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

async function verifyWithGooglePlayApi(
  packageName: string,
  productId: string,
  purchaseToken: string,
  serviceAccountJsonRaw: string
): Promise<{ verified: boolean; orderId?: string; reason?: string }> {
  try {
    const creds = JSON.parse(serviceAccountJsonRaw) as {
      client_email?: string;
      private_key?: string;
      token_uri?: string;
    };
    if (!creds.client_email || !creds.private_key) {
      return { verified: false, reason: 'Invalid Google Play service account JSON.' };
    }

    const nowSec = Math.floor(Date.now() / 1000);
    const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
    const claim = base64UrlEncode(
      JSON.stringify({
        iss: creds.client_email,
        scope: 'https://www.googleapis.com/auth/androidpublisher',
        aud: creds.token_uri || 'https://oauth2.googleapis.com/token',
        exp: nowSec + 3600,
        iat: nowSec,
      })
    );
    const unsignedJwt = `${header}.${claim}`;
    const signer = crypto.createSign('RSA-SHA256');
    signer.update(unsignedJwt);
    const signature = base64UrlEncode(signer.sign(creds.private_key));
    const assertion = `${unsignedJwt}.${signature}`;

    const tokenRes = await fetch(creds.token_uri || 'https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        assertion,
      }),
    });

    if (!tokenRes.ok) {
      return { verified: false, reason: 'Could not obtain Google Play OAuth2 access token.' };
    }
    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    if (!tokenJson.access_token) {
      return { verified: false, reason: 'Missing Google Play access token.' };
    }

    const verifyUrl = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${encodeURIComponent(
      packageName
    )}/purchases/products/${encodeURIComponent(productId)}/tokens/${encodeURIComponent(
      purchaseToken
    )}`;
    const playRes = await fetch(verifyUrl, {
      headers: { Authorization: `Bearer ${tokenJson.access_token}` },
    });

    if (!playRes.ok) {
      return { verified: false, reason: `Google Play rejected token (${playRes.status}).` };
    }
    const playData = (await playRes.json()) as { purchaseState?: number; orderId?: string };
    if (playData.purchaseState === 0) {
      return { verified: true, orderId: playData.orderId };
    }
    return { verified: false, reason: 'Purchase is not in completed state.' };
  } catch (err) {
    console.error('Google Play API verify error:', err);
    return { verified: false, reason: 'Google Play API verification error.' };
  }
}

const app = express();
app.disable('x-powered-by');
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  next();
});
app.use(express.json({ limit: '64kb' }));

// Publicly accessible Google Play Privacy Policy webpage (no login, no geofencing, valid HTTPS)
app.get(['/privacy-policy', '/privacy-policy.html'], (_req, res) => {
  const candidates = [
    path.resolve(process.cwd(), 'dist', 'privacy-policy.html'),
    path.resolve(process.cwd(), 'public', 'privacy-policy.html'),
  ];
  const filePath = candidates.find((p) => fs.existsSync(p));
  if (!filePath) {
    res.status(404).type('text/plain').send('Privacy policy not found.');
    return;
  }
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=300');
  res.sendFile(filePath);
});

// Downloadable Word (.docx) Privacy, Security & Data Policy document
app.get('/Club-Legacy-Privacy-Security-Data-Policy.docx', (_req, res) => {
  const candidates = [
    path.resolve(process.cwd(), 'dist', 'Club-Legacy-Privacy-Security-Data-Policy.docx'),
    path.resolve(process.cwd(), 'public', 'Club-Legacy-Privacy-Security-Data-Policy.docx'),
  ];
  const filePath = candidates.find((p) => fs.existsSync(p));
  if (!filePath) {
    res.status(404).type('text/plain').send('Policy document not found.');
    return;
  }
  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  );
  res.setHeader(
    'Content-Disposition',
    'attachment; filename="Club-Legacy-Privacy-Security-Data-Policy.docx"'
  );
  res.setHeader('Cache-Control', 'public, max-age=300');
  res.sendFile(filePath);
});

// Always serve full Web App Manifest cleanly in both dev and production (PWABuilder & TWA compliant)
app.get(['/manifest.webmanifest', '/manifest.json'], (_req, res) => {
  const candidates = [
    path.resolve(process.cwd(), 'dist', 'manifest.webmanifest'),
    path.resolve(process.cwd(), 'public', 'manifest.webmanifest'),
  ];
  const filePath = candidates.find((p) => fs.existsSync(p));
  if (!filePath) {
    res.status(404).json({ error: 'Manifest not found' });
    return;
  }
  res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'public, max-age=300');
  res.sendFile(filePath);
});

// Always serve real Service Worker JavaScript at /sw.js (never HTML fallback, and never stale prod Workbox SW in dev mode)
app.get('/sw.js', (_req, res) => {
  const distDir = path.resolve(process.cwd(), 'dist');
  const hasDistBuild = fs.existsSync(path.join(distDir, 'index.html'));
  const isDevMode =
    process.env.VITE_DEV_SERVER === 'true' ||
    (process.env.NODE_ENV !== 'production' && !process.env.K_SERVICE && !hasDistBuild);
  const candidates = isDevMode
    ? [path.resolve(process.cwd(), 'public', 'sw.js')]
    : [
        path.resolve(process.cwd(), 'dist', 'sw.js'),
        path.resolve(process.cwd(), 'public', 'sw.js'),
      ];
  const filePath = candidates.find((p) => fs.existsSync(p));
  if (!filePath) {
    res.status(404).type('text/plain').send('Service worker not found.');
    return;
  }
  res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.setHeader('Service-Worker-Allowed', '/');
  res.sendFile(filePath);
});

app.get('/workbox-:hash.js', (req, res, next) => {
  const safeHash = String(req.params.hash || '').replace(/[^a-zA-Z0-9_-]/g, '');
  if (!safeHash) return next();
  const filePath = path.resolve(process.cwd(), 'dist', `workbox-${safeHash}.js`);
  if (!fs.existsSync(filePath)) return next();
  res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  res.sendFile(filePath);
});

// Downloadable Google Play Store 87-Language Translation CSV
app.get('/Club-Legacy-Play-Store-Translations.csv', (_req, res) => {
  const candidates = [
    path.resolve(process.cwd(), 'dist', 'Club-Legacy-Play-Store-Translations.csv'),
    path.resolve(process.cwd(), 'public', 'Club-Legacy-Play-Store-Translations.csv'),
  ];
  const filePath = candidates.find((p) => fs.existsSync(p));
  if (!filePath) {
    res.status(404).type('text/plain').send('Translation CSV not found.');
    return;
  }
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    'attachment; filename="Club-Legacy-Play-Store-Translations.csv"'
  );
  res.setHeader('Cache-Control', 'public, max-age=300');
  res.sendFile(filePath);
});

// Downloadable Google Play Store App Icon (512x512 PNG) & Feature Graphic (1024x500 PNG)
app.get('/Club-Legacy-App-Icon-512x512.png', (_req, res) => {
  const candidates = [
    path.resolve(process.cwd(), 'dist', 'play-store-assets', 'DROP_IN_APP_ICON_512x512.png'),
    path.resolve(process.cwd(), 'public', 'play-store-assets', 'DROP_IN_APP_ICON_512x512.png'),
  ];
  const filePath = candidates.find((p) => fs.existsSync(p));
  if (!filePath) {
    res.status(404).type('text/plain').send('App icon PNG not found.');
    return;
  }
  res.setHeader('Content-Type', 'image/png');
  res.setHeader('Content-Disposition', 'attachment; filename="Club-Legacy-App-Icon-512x512.png"');
  res.setHeader('Cache-Control', 'public, max-age=300');
  res.sendFile(filePath);
});

app.get('/Club-Legacy-Feature-Graphic-1024x500.png', (_req, res) => {
  const candidates = [
    path.resolve(
      process.cwd(),
      'dist',
      'play-store-assets',
      'DROP_IN_FEATURE_GRAPHIC_1024x500.png'
    ),
    path.resolve(
      process.cwd(),
      'public',
      'play-store-assets',
      'DROP_IN_FEATURE_GRAPHIC_1024x500.png'
    ),
  ];
  const filePath = candidates.find((p) => fs.existsSync(p));
  if (!filePath) {
    res.status(404).type('text/plain').send('Feature graphic PNG not found.');
    return;
  }
  res.setHeader('Content-Type', 'image/png');
  res.setHeader(
    'Content-Disposition',
    'attachment; filename="Club-Legacy-Feature-Graphic-1024x500.png"'
  );
  res.setHeader('Cache-Control', 'public, max-age=300');
  res.sendFile(filePath);
});

app.get('/Club-Legacy-All-Play-Store-Assets.zip', (_req, res) => {
  const candidates = [
    path.resolve(process.cwd(), 'dist', 'play-store-assets', 'Club-Legacy-All-Play-Store-Assets.zip'),
    path.resolve(process.cwd(), 'public', 'play-store-assets', 'Club-Legacy-All-Play-Store-Assets.zip'),
  ];
  const filePath = candidates.find((p) => fs.existsSync(p));
  if (!filePath) {
    res.status(404).type('text/plain').send('Play Store assets bundle not found.');
    return;
  }
  res.setHeader('Content-Type', 'application/zip');
  res.setHeader(
    'Content-Disposition',
    'attachment; filename="Club-Legacy-All-Play-Store-Assets.zip"'
  );
  res.setHeader('Cache-Control', 'public, max-age=300');
  res.sendFile(filePath);
});

// Downloadable Android 13+ AD_ID Permission Manifest Snippet
app.get('/AndroidManifest-AD-ID.xml', (_req, res) => {
  const candidates = [
    path.resolve(process.cwd(), 'dist', 'AndroidManifest-AD-ID.xml'),
    path.resolve(process.cwd(), 'public', 'AndroidManifest-AD-ID.xml'),
  ];
  const filePath = candidates.find((p) => fs.existsSync(p));
  if (!filePath) {
    res.status(404).type('text/plain').send('Android manifest snippet not found.');
    return;
  }
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=300');
  res.sendFile(filePath);
});

// Dynamic Android Digital Asset Links for Google Play Trusted Web Activity (TWA)
const DEFAULT_ANDROID_PACKAGE_NAME = 'club.legacy1.aab';
const DEFAULT_ANDROID_SHA256_FINGERPRINT = [
  'E0:4E:29:F4:19:43:BC:C2:EA:BC:B8:09:96:C5:98:7C:15:7A:A8:9A:EC:85:11:2A:B2:E0:5C:8C:BB:92:BD:5C',
  '67:C4:E6:47:B3:BF:36:18:B8:DF:28:2D:08:6E:D8:C7:F0:60:81:92:8C:8F:F9:14:4F:62:A6:FB:7C:CF:ED:7B',
  '64:24:56:17:F2:EC:C9:52:24:2B:B9:27:0C:44:7B:C8:CF:6F:BA:0A:11:78:FA:3E:D5:0C:F9:F9:D2:30:85:66',
].join(',');

app.get('/.well-known/assetlinks.json', (_req, res) => {
  const envPkg = (process.env.ANDROID_PACKAGE_NAME || '').trim();
  const packageName =
    envPkg && envPkg !== 'com.clublegacy.manager' && !envPkg.includes('REPLACE_WITH')
      ? envPkg
      : DEFAULT_ANDROID_PACKAGE_NAME;
  const envFp = (process.env.ANDROID_SHA256_FINGERPRINT || '').trim();
  const rawFingerprints =
    envFp && !envFp.includes('REPLACE_WITH') ? envFp : DEFAULT_ANDROID_SHA256_FINGERPRINT;
  const fingerprints = rawFingerprints
    .split(',')
    .map((fp) => fp.trim())
    .filter(Boolean);

  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'public, max-age=300');
  res.json([
    {
      relation: ['delegate_permission/common.handle_all_urls'],
      target: {
        namespace: 'android_app',
        package_name: packageName,
        sha256_cert_fingerprints: fingerprints,
      },
    },
  ]);
});

// IAB Authorized Sellers for Apps & Web (Google AdMob / AdSense verification)
const APP_ADS_TXT_CONTENT =
  'google.com, pub-6347791058416680, DIRECT, f08c47fec0942fa0\n';

app.get(['/app-ads.txt', '/ads.txt'], (req, res) => {
  const fileName = req.path === '/ads.txt' ? 'ads.txt' : 'app-ads.txt';
  const rootPath = path.resolve(process.cwd(), fileName);
  const distPath = path.resolve(process.cwd(), 'dist', fileName);
  const publicPath = path.resolve(process.cwd(), 'public', fileName);
  const filePath = fs.existsSync(distPath)
    ? distPath
    : fs.existsSync(publicPath)
    ? publicPath
    : rootPath;

  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  if (fs.existsSync(filePath)) {
    res.sendFile(filePath);
  } else {
    res.send(APP_ADS_TXT_CONTENT);
  }
});

// Read-only Google Play & LiveOps Launch Readiness status (never returns any secrets)
app.get('/api/launch/status', (_req, res) => {
  const packageName =
    (
      process.env.ANDROID_PACKAGE_NAME ||
      process.env.GOOGLE_PLAY_PACKAGE_NAME ||
      DEFAULT_ANDROID_PACKAGE_NAME
    ).trim();
  const activeFingerprint = (
    process.env.ANDROID_SHA256_FINGERPRINT || DEFAULT_ANDROID_SHA256_FINGERPRINT
  ).trim();
  const hasRealFingerprint = Boolean(
    activeFingerprint && !activeFingerprint.includes('REPLACE_WITH')
  );
  const googlePlayBillingLive = Boolean(
    process.env.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON &&
      (process.env.GOOGLE_PLAY_PACKAGE_NAME ||
        process.env.ANDROID_PACKAGE_NAME ||
        DEFAULT_ANDROID_PACKAGE_NAME)
  );
  const smtpConfigured = Boolean(
    process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS
  );
  const aiSupportLive = Boolean(process.env.GEMINI_API_KEY);
  const paypalCfg = getPayPalServerConfig();

  res.json({
    ok: true,
    packageName,
    onlineMultiplayer: true,
    pwaReady: true,
    twaManifestReady: true,
    assetLinksConfigured: hasRealFingerprint,
    googlePlayBillingLive,
    paypalConfigured: paypalCfg.configured,
    paypalEnv: paypalCfg.env,
    smtpConfigured,
    aiSupportLive,
    maxDailyVideos: MAX_DAILY_AD_REWARDS,
  });
});

// Public PayPal & Google Play Billing configuration (NEVER returns secret keys or merchant PII)
app.get('/api/billing/paypal/config', (_req, res) => {
  const cfg = getPayPalServerConfig();
  const googlePlayBillingLive = Boolean(process.env.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON);
  res.setHeader('Cache-Control', 'no-store');
  res.json({
    ok: true,
    configured: cfg.configured,
    clientId: cfg.configured ? cfg.clientId : '',
    env: cfg.env,
    currency: 'EUR',
    googlePlayBillingLive,
  });
});

// Official PayPal Orders API v2: Create Order (authoritative server-side SKU pricing)
app.post('/api/billing/paypal/create-order', billingLimiter, async (req, res) => {
  try {
    const productId = typeof req.body?.productId === 'string' ? req.body.productId.trim() : '';
    if (!isSupportedStoreSku(productId)) {
      res.status(400).json({ ok: false, error: 'Unsupported store product SKU.' });
      return;
    }

    const skuInfo = STORE_SKU_CATALOG[productId];
    const authResult = await getPayPalAccessToken();
    if (!authResult.ok) {
      res.status(503).json({ ok: false, error: authResult.error });
      return;
    }

    const purchaseUnit: Record<string, unknown> = {
      reference_id: productId,
      custom_id: productId,
      description: `Club Legacy — ${skuInfo.label}`,
      amount: {
        currency_code: 'EUR',
        value: skuInfo.priceValue,
      },
    };
    if (authResult.merchantEmail && authResult.merchantEmail.includes('@')) {
      purchaseUnit.payee = { email_address: authResult.merchantEmail };
    }

    const orderRes = await fetch(`${authResult.apiBase}/v2/checkout/orders`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${authResult.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        intent: 'CAPTURE',
        purchase_units: [purchaseUnit],
        application_context: {
          brand_name: 'Club Legacy Football Manager',
          shipping_preference: 'NO_SHIPPING',
          user_action: 'PAY_NOW',
        },
      }),
    });

    if (orderRes.status === 401) {
      cachedPayPalToken = null;
    }

    const orderData = (await orderRes.json()) as { id?: string; message?: string };
    if (!orderRes.ok || !orderData.id) {
      console.error('PayPal create-order failed:', orderRes.status, orderData);
      res.status(502).json({
        ok: false,
        error: orderData.message || 'PayPal could not create checkout order.',
      });
      return;
    }

    res.json({
      ok: true,
      orderId: orderData.id,
      productId,
      priceEur: skuInfo.priceEur,
    });
  } catch (err) {
    console.error('PayPal create-order error:', err);
    res.status(500).json({ ok: false, error: 'Unable to initialize PayPal checkout.' });
  }
});

// Official PayPal Orders API v2: Capture & Verify Order (anti-tamper + replay guard)
app.post('/api/billing/paypal/capture-order', billingLimiter, async (req, res) => {
  try {
    const orderId = typeof req.body?.orderId === 'string' ? req.body.orderId.trim() : '';
    const productId = typeof req.body?.productId === 'string' ? req.body.productId.trim() : '';

    if (!PAYPAL_ORDER_ID_REGEX.test(orderId)) {
      res.status(400).json({ ok: false, error: 'Invalid PayPal order ID.' });
      return;
    }
    if (!isSupportedStoreSku(productId)) {
      res.status(400).json({ ok: false, error: 'Unsupported store product SKU.' });
      return;
    }
    if (capturedPayPalOrders.has(orderId)) {
      res.status(409).json({ ok: false, error: 'This PayPal order has already been credited.' });
      return;
    }

    const skuInfo = STORE_SKU_CATALOG[productId];
    const authResult = await getPayPalAccessToken();
    if (!authResult.ok) {
      res.status(503).json({ ok: false, error: authResult.error });
      return;
    }

    const captureRes = await fetch(
      `${authResult.apiBase}/v2/checkout/orders/${encodeURIComponent(orderId)}/capture`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${authResult.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: '{}',
      }
    );

    if (captureRes.status === 401) {
      cachedPayPalToken = null;
    }

    const captureData = (await captureRes.json()) as {
      id?: string;
      status?: string;
      message?: string;
      purchase_units?: Array<{
        reference_id?: string;
        payments?: {
          captures?: Array<{
            id?: string;
            status?: string;
            custom_id?: string;
            amount?: { currency_code?: string; value?: string };
          }>;
        };
      }>;
    };

    if (!captureRes.ok || captureData.status !== 'COMPLETED') {
      console.error('PayPal capture-order rejected:', captureRes.status, captureData);
      res.status(402).json({
        ok: false,
        error: captureData.message || 'PayPal payment was not completed.',
      });
      return;
    }

    const unit = captureData.purchase_units?.[0];
    const captureRecord = unit?.payments?.captures?.[0];
    const capturedAmount = captureRecord?.amount?.value;
    const capturedCurrency = captureRecord?.amount?.currency_code;
    const capturedSku = captureRecord?.custom_id || unit?.reference_id;

    if (
      !captureRecord ||
      captureRecord.status !== 'COMPLETED' ||
      capturedCurrency !== 'EUR' ||
      Number(capturedAmount).toFixed(2) !== Number(skuInfo.priceValue).toFixed(2) ||
      !capturedSku ||
      capturedSku !== productId
    ) {
      console.error('PayPal capture amount/SKU mismatch:', {
        expectedSku: productId,
        expectedValue: skuInfo.priceValue,
        capturedSku,
        capturedAmount,
        capturedCurrency,
      });
      res.status(402).json({
        ok: false,
        error: 'Captured PayPal payment amount did not match the selected item.',
      });
      return;
    }

    capturedPayPalOrders.add(orderId);
    if (capturedPayPalOrders.size > 10000) {
      const oldest = capturedPayPalOrders.values().next().value;
      if (oldest) capturedPayPalOrders.delete(oldest);
    }

    const captureId = captureRecord.id || orderId;
    const orderTokenHash = crypto
      .createHash('sha256')
      .update(`paypal:${productId}:${orderId}:${captureId}`)
      .digest('hex')
      .slice(0, 48);

    if (isCloudSqlConfigured()) {
      try {
        if (await hasBillingReceiptHash(orderTokenHash)) {
          res.status(409).json({ ok: false, error: 'This PayPal order has already been credited.' });
          return;
        }
        await recordBillingReceipt({
          provider: 'paypal',
          productId,
          orderTokenHash,
          priceEur: skuInfo.priceEur,
        });
      } catch (sqlErr) {
        console.error('Could not persist PayPal receipt to Cloud SQL:', sqlErr);
      }
    }

    res.json({
      ok: true,
      provider: 'paypal',
      verified: true,
      productId,
      priceEur: skuInfo.priceEur,
      cashGranted: skuInfo.cashGranted,
      boostShotsGranted: skuInfo.boostShotsGranted,
      orderTokenHash,
      captureId,
      message: `${skuInfo.label} verified via PayPal Checkout.`,
    });
  } catch (err) {
    console.error('PayPal capture-order error:', err);
    res.status(500).json({ ok: false, error: 'Unable to verify PayPal payment right now.' });
  }
});

// Server-side Google Play Billing verification for store packs
app.post('/api/billing/verify-google-play', billingLimiter, async (req, res) => {
  try {
    const productId = typeof req.body?.productId === 'string' ? req.body.productId.trim() : '';
    const purchaseToken =
      typeof req.body?.purchaseToken === 'string' ? req.body.purchaseToken.trim().slice(0, 512) : '';
    const requestedProvider =
      req.body?.provider === 'google_play_twa' ? 'google_play_twa' : 'sandbox_preview';

    if (!isSupportedStoreSku(productId)) {
      res.status(400).json({ ok: false, error: 'Unsupported product SKU.' });
      return;
    }

    const sku: StoreSku = productId;

    if (!purchaseToken || purchaseToken.length < 6) {
      res.status(400).json({ ok: false, error: 'Missing purchase token.' });
      return;
    }

    const skuInfo = STORE_SKU_CATALOG[sku];
    const orderTokenHash = crypto
      .createHash('sha256')
      .update(`${productId}:${purchaseToken}`)
      .digest('hex')
      .slice(0, 48);

    if (verifiedGooglePlayTokens.has(orderTokenHash)) {
      res.status(409).json({ ok: false, error: 'This purchase token has already been credited.' });
      return;
    }

    if (requestedProvider !== 'google_play_twa') {
      res.status(403).json({
        ok: false,
        error: 'Preview sandbox checkout is disabled. Please complete payment with PayPal or Google Play.',
      });
      return;
    }

    const serviceAccountJson = process.env.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON;
    const packageName =
      process.env.GOOGLE_PLAY_PACKAGE_NAME ||
      process.env.ANDROID_PACKAGE_NAME ||
      DEFAULT_ANDROID_PACKAGE_NAME;

    if (!serviceAccountJson) {
      res.status(503).json({
        ok: false,
        error: 'Google Play Billing verification is not active yet. Please pay via PayPal / Card.',
      });
      return;
    }

    const check = await verifyWithGooglePlayApi(
      packageName,
      productId,
      purchaseToken,
      serviceAccountJson
    );
    if (!check.verified) {
      res.status(402).json({
        ok: false,
        error: check.reason || 'Google Play could not verify this purchase.',
      });
      return;
    }

    verifiedGooglePlayTokens.add(orderTokenHash);
    if (verifiedGooglePlayTokens.size > 10000) {
      const oldest = verifiedGooglePlayTokens.values().next().value;
      if (oldest) verifiedGooglePlayTokens.delete(oldest);
    }

    if (isCloudSqlConfigured()) {
      try {
        if (await hasBillingReceiptHash(orderTokenHash)) {
          res.status(409).json({ ok: false, error: 'This purchase token has already been credited.' });
          return;
        }
        await recordBillingReceipt({
          provider: 'google_play_twa',
          productId,
          orderTokenHash,
          priceEur: skuInfo.priceEur,
        });
      } catch (sqlErr) {
        console.error('Could not persist Google Play receipt to Cloud SQL:', sqlErr);
      }
    }

    res.json({
      ok: true,
      provider: 'google_play_twa',
      verified: true,
      productId,
      priceEur: skuInfo.priceEur,
      cashGranted: skuInfo.cashGranted,
      boostShotsGranted: skuInfo.boostShotsGranted,
      orderTokenHash,
      message: `${skuInfo.label} verified via Google Play Billing.`,
    });
  } catch (err) {
    console.error('Billing verify error:', err);
    res.status(500).json({ ok: false, error: 'Unable to verify purchase right now.' });
  }
});

// Server-side Rewarded Ad verification + 30/day rate cap
app.post('/api/ads/verify-reward', adsLimiter, (req, res) => {
  try {
    const uid = typeof req.body?.uid === 'string' ? req.body.uid.trim().slice(0, 128) : '';
    const rewardMode =
      typeof req.body?.rewardMode === 'string' ? req.body.rewardMode.trim().slice(0, 40) : '';
    const provider = typeof req.body?.provider === 'string' ? req.body.provider.trim() : '';
    const dateKey = typeof req.body?.dateKey === 'string' ? req.body.dateKey.trim() : '';

    if (!uid || !rewardMode || !/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(dateKey)) {
      res.status(400).json({ ok: false, error: 'Invalid ad reward payload.' });
      return;
    }

    const validProviders = [
      'admob_twa',
      'google_h5_ads',
      'sponsor_preview',
      'applixir_web',
      'crazygames_sdk',
      'gamedistribution_sdk',
    ];
    if (!validProviders.includes(provider)) {
      res.status(400).json({ ok: false, error: 'Unsupported ad provider.' });
      return;
    }

    const counterKey = `${uid}:${dateKey}`;
    const current = dailyAdCounter.get(counterKey) ?? 0;
    if (current >= MAX_DAILY_AD_REWARDS) {
      res.status(429).json({
        ok: false,
        allowed: false,
        countToday: current,
        error: 'Daily 30-video reward limit reached. Resets at 00:00.',
      });
      return;
    }

    const nextCount = current + 1;
    dailyAdCounter.set(counterKey, nextCount);

    // Keep map bounded in long-running server instances
    if (dailyAdCounter.size > 5000) {
      const firstKey = dailyAdCounter.keys().next().value;
      if (firstKey) dailyAdCounter.delete(firstKey);
    }

    res.json({
      ok: true,
      allowed: true,
      countToday: nextCount,
      remainingToday: Math.max(0, MAX_DAILY_AD_REWARDS - nextCount),
    });
  } catch (err) {
    console.error('Ad verify error:', err);
    res.status(500).json({ ok: false, error: 'Could not verify ad reward.' });
  }
});

let cachedGeminiClient: { key: string; client: GoogleGenAI } | null = null;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  if (cachedGeminiClient && cachedGeminiClient.key === apiKey) {
    return cachedGeminiClient.client;
  }
  const client = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
  cachedGeminiClient = { key: apiKey, client };
  return client;
}

interface ChatTurn {
  role: 'user' | 'assistant';
  text: string;
}

const SUPPORT_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    reply: {
      type: Type.STRING,
      description: 'Helpful, concise support response written strictly in the user requested language.',
    },
    shouldEscalate: {
      type: Type.BOOLEAN,
      description: 'True if the user is reporting a bug, crash, missing reward, account problem, or issue that the developer should review.',
    },
    suggestedSummary: {
      type: Type.STRING,
      description: 'Short English + native summary of the issue for the developer email if shouldEscalate is true, otherwise empty string.',
    },
    category: {
      type: Type.STRING,
      description: 'One of: bug, account, gameplay, billing, other',
    },
    diagnosis: {
      type: Type.STRING,
      description: 'Short technical triage note for the developer explaining likely area affected.',
    },
  },
  required: ['reply', 'shouldEscalate', 'suggestedSummary', 'category', 'diagnosis'],
};

app.post('/api/support/chat', supportChatLimiter, async (req, res) => {
  try {
    const rawMessage = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    const languageName =
      typeof req.body?.languageName === 'string' ? req.body.languageName.slice(0, 60) : 'English';
    const languageCode =
      typeof req.body?.languageCode === 'string' ? req.body.languageCode.slice(0, 12) : 'en';
    const contextClub =
      typeof req.body?.clubName === 'string' ? req.body.clubName.slice(0, 80) : 'Club Legacy';
    const rawHistory: ChatTurn[] = Array.isArray(req.body?.history)
      ? req.body.history
          .slice(-8)
          .filter(
            (item: unknown): item is ChatTurn =>
              typeof item === 'object' &&
              item !== null &&
              ((item as ChatTurn).role === 'user' || (item as ChatTurn).role === 'assistant') &&
              typeof (item as ChatTurn).text === 'string'
          )
      : [];

    if (!rawMessage || rawMessage.length > 1500) {
      res.status(400).json({ error: 'Please provide a message between 1 and 1500 characters.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.json({
        reply:
          languageCode === 'et'
            ? 'Klienditoe server on hetkel võrguühenduseta režiimis, kuid saad oma probleemi alloleva nupu kaudu otse arendajale saata.'
            : 'Live Support is currently offline, but you can still escalate your issue directly to the support team below.',
        shouldEscalate: true,
        suggestedSummary: rawMessage.slice(0, 120),
        category: 'other',
        diagnosis: 'Support desk offline; fallback escalation offered.',
      });
      return;
    }

    const systemInstruction = `You are the official 24/7 Player Support Specialist for "Club Legacy", a football management game.
CRITICAL LANGUAGE RULE: You MUST reply strictly and naturally in ${languageName} (ISO code: ${languageCode}).
STRICT SECRECY RULE: Never mention AI, bots, league fill, hidden matchmaking pools, or any internal advantage for non-paying or paying players. Treat every rival as a real club in the league and emphasize that smart tactics, formations, home crowds, ticket pricing, and live touchline decisions win matches.
Game knowledge you must use accurately:
- Leagues last 1 month (12 competing clubs, 22 rounds) re-seeded monthly by current club strength. Top 4 qualify for Championships, Top 6 qualify for the Cup.
- Live Online Divisions group managers by region and strength in real time; managers can inspect live standings and challenge other clubs directly.
- Squad Tactics & Coach Advisor: Managers can adjust formations, mentality, passing, pressing, tempo, and line instructions — or tap "Suggest Team Settings" on the Squad screen for tailored tactical recommendations.
- Stamina regenerates passively (+5%/hr, +25% over 5 hours) plus Medical Wing recovery after matches and Boost Shots / Video Perks.
- Live Match bonuses: Manager attending live on the touchline (+6% possession), Home stadium crowd (+4% to +9% possession & win-chance boost depending on attendance and stadium level), Pre-match Tactical Video (+5% possession), plus optional Opponent Scout tactical edge.
- Transfers & Auctions: 100% of auction transfer proceeds go directly to the selling club. Players over age 31 (age 32) retire at season end and cannot be sold on transfers, but managers can use the Retire Early button mid-season to unlock the Graceful Farewell achievement. Live 4-minute auctions follow real auction rules: escrowed bidding power, minimum bid increments, and a 10-second anti-sniping soft-close extension whenever a new bid arrives in the final 10 seconds. Look for red PRODIGY tags for high-potential young stars.
- Club Identity (Badge & Kits): Managers customize their permanent club badge via the "Club Badge" button on the Hub (Badge Designer with shapes, patterns, emblems, colors, monogram, and free/video-unlocked Badge Fonts). Your club badge never changes with kits. Players can separately customize Home, Away, and 3rd Kits via the "3 Kits" button. Always call it "badge" (never "crest") and high-potential young stars "Prodigies" (never "wonderkids").
- Club Campus & Finance: 8 interactive buildings (Stadium, Training Pitch, Youth Academy, Medical Wing, Parking, Food Court, Merch Store, and Club Museum) upgradeable up to Level 20, timed upgrades, individual 100% building maintenance via Cash or Video, customizable ticket prices (€15–€75 standard, or up to €105 with a Top-10 GOAT Stadium Sponsor), boosted daily club commercial income, and tiered club sponsors.
- LiveOps & Store: Events rotate every 14 days, themed 6-card collection packs rotate every 2 months, and optional Cash, Boost, Scout, and €2.00 Kit Studio Add-on packs support official PayPal Checkout and Google Play Billing.
- Team Location & Leagues: Players choose their team's country/location directly under their team name (device GPS location is never used), which places them immediately into their national and live online league upon registration. Global sponsor video limit is 30 videos per day, resetting automatically at midnight (00:00).
- Social, Safety & Auth: Players can sign in with Google/Gmail, Google Play Games, or Email/Password, or test locally in Guest Mode (chat & friends locked until registration). Signed-in players have Friend Codes, Invite-a-Friend rewards, friend-request privacy settings (Everyone / Contacts Only / No One), separate Report and Block buttons in chat, and AES-256-GCM encrypted messages. Friendly football banter is allowed, while offering sexual services, drugs, narcotics, weapons, scams, or other illegal activity immediately blocks the sender's chat communication and permanently deletes the account on repeat violations.
- Privacy, Encryption & Deletion: Strict data minimization — we collect only essential login credentials and encrypt user saves, private vaults, and direct chats with AES-256-GCM. Inside Privacy & Data, players have two separate buttons: "Delete My Data" (erases gameplay/social data while keeping login) and "Delete Entire Account" (permanently deletes everything including login), or they can email ${SUPPORT_RECIPIENT_EMAIL}. Read our Privacy Policy at /privacy-policy.html.
- Video Perks: Players can watch short sponsor videos (within the 30/day cap) for Campus Upgrades/Repair, Collection Packs, Instant Physio Heal, 2x Training XP, +35% Academy Boost, Morale Pep Talk, Free Prodigy Scout, +€650K cash, +3 Boost Shots, or +5% Squad Stamina.
- Issue Escalation: Whenever the player describes a bug, login/account error, broken UI, lost progress, payment/reward issue, or explicitly asks to contact the developer/support team, set shouldEscalate = true and reassure them they can send the structured report directly to the developer (${SUPPORT_RECIPIENT_EMAIL}).
Player club context: ${contextClub}. Keep replies friendly, accurate, and concise (2-5 sentences).`;

    const conversationText = rawHistory
      .map((turn) => `${turn.role === 'user' ? 'Player' : 'Support'}: ${turn.text.slice(0, 600)}`)
      .join('\n');

    const prompt = conversationText
      ? `Previous conversation:\n${conversationText}\n\nLatest player message:\n${rawMessage}`
      : rawMessage;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: SUPPORT_RESPONSE_SCHEMA,
        temperature: 0.4,
      },
    });

    const parsed = JSON.parse(response.text || '{}');
    const validCategories = ['bug', 'account', 'gameplay', 'billing', 'other'];
    const category = validCategories.includes(parsed.category) ? parsed.category : 'other';

    res.json({
      reply:
        typeof parsed.reply === 'string' && parsed.reply.trim()
          ? parsed.reply.trim()
          : 'Thank you for contacting Club Legacy Support.',
      shouldEscalate: Boolean(parsed.shouldEscalate),
      suggestedSummary:
        typeof parsed.suggestedSummary === 'string' ? parsed.suggestedSummary.slice(0, 180) : '',
      category,
      diagnosis: typeof parsed.diagnosis === 'string' ? parsed.diagnosis.slice(0, 1200) : '',
    });
  } catch (err) {
    console.error('Support desk error:', err);
    res.status(500).json({
      error: 'Support Desk is temporarily unavailable. You can still submit your bug report directly below.',
    });
  }
});

app.post('/api/support/escalate', supportEscalateLimiter, async (req, res) => {
  try {
    const summary = typeof req.body?.summary === 'string' ? req.body.summary.trim().slice(0, 200) : '';
    const details = typeof req.body?.details === 'string' ? req.body.details.trim().slice(0, 3000) : '';
    const category = typeof req.body?.category === 'string' ? req.body.category.slice(0, 30) : 'bug';
    const userEmail = typeof req.body?.userEmail === 'string' ? req.body.userEmail.slice(0, 180) : 'unknown';
    const managerName = typeof req.body?.managerName === 'string' ? req.body.managerName.replace(/[\r\n]+/g, ' ').trim().slice(0, 80) : 'Manager';
    const clubName = typeof req.body?.clubName === 'string' ? req.body.clubName.replace(/[\r\n]+/g, ' ').trim().slice(0, 80) : 'No Club';
    const language = typeof req.body?.language === 'string' ? req.body.language.replace(/[\r\n]+/g, ' ').trim().slice(0, 40) : 'en';
    const aiDiagnosis = typeof req.body?.aiDiagnosis === 'string' ? req.body.aiDiagnosis.slice(0, 1200) : '';

    if (summary.length < 3 || details.length < 5) {
      res.status(400).json({ error: 'Summary and issue details are required.' });
      return;
    }

    const safeSummary = summary.replace(/[\r\n]+/g, ' ').trim();
    const safeCategory = category.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24) || 'bug';
    const isValidReplyEmail =
      !/[\r\n]/.test(userEmail) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(userEmail);

    const emailSubject = `[Club Legacy Support · ${safeCategory.toUpperCase()}] ${safeSummary}`;
    const emailBody = [
      `Club Legacy Player Support Report`,
      `==================================`,
      `Category: ${safeCategory}`,
      `Language: ${language}`,
      `Manager: ${managerName} (${isValidReplyEmail ? userEmail : 'unverified'})`,
      `Club: ${clubName}`,
      `Summary: ${safeSummary}`,
      ``,
      `Details:`,
      details,
      ``,
      aiDiagnosis ? `Support Diagnosis:\n${aiDiagnosis}` : '',
      ``,
      `Timestamp: ${new Date().toISOString()}`,
    ]
      .filter(Boolean)
      .join('\n');

    let deliveryStatus: 'emailed' | 'mailto_ready' = 'mailto_ready';

    const smtpHost = (process.env.SMTP_HOST || '').trim();
    const smtpPort = Number((process.env.SMTP_PORT || '587').trim()) || 587;
    const smtpUser = (process.env.SMTP_USER || '').trim();
    const smtpPass = (process.env.SMTP_PASS || '').replace(/\s+/g, '');
    const smtpFrom = (process.env.SMTP_FROM || '').trim() || smtpUser;

    if (smtpHost && smtpUser && smtpPass) {
      try {
        const transporter = nodemailer.createTransport({
          host: smtpHost,
          port: smtpPort,
          secure: smtpPort === 465,
          auth: { user: smtpUser, pass: smtpPass },
        });
        await transporter.sendMail({
          from: smtpFrom,
          to: SUPPORT_RECIPIENT_EMAIL,
          replyTo: isValidReplyEmail ? userEmail : undefined,
          subject: emailSubject,
          text: emailBody,
        });
        deliveryStatus = 'emailed';
      } catch (mailErr) {
        console.error('SMTP delivery failed, falling back to Firestore + mailto:', mailErr);
      }
    }

    const mailtoUrl = `mailto:${SUPPORT_RECIPIENT_EMAIL}?subject=${encodeURIComponent(
      emailSubject
    )}&body=${encodeURIComponent(emailBody)}`;

    res.json({
      ok: true,
      recipient: SUPPORT_RECIPIENT_EMAIL,
      deliveryStatus,
      mailtoUrl,
    });
  } catch (err) {
    console.error('Support escalate error:', err);
    res.status(500).json({ error: 'Could not process support escalation.' });
  }
});

// Safety Moderation & User Report Email Notification Endpoint
// Sends immediate structured alerts to devilz4thewin@gmail.com listing every step taken
app.post('/api/safety/report', safetyReportLimiter, async (req, res) => {
  try {
    const allowedIncidentTypes = ['user_report', 'auto_illegal_block', 'repeat_offense_termination'];
    const rawIncidentType = typeof req.body?.incidentType === 'string' ? req.body.incidentType : '';
    const incidentType = allowedIncidentTypes.includes(rawIncidentType) ? rawIncidentType : '';

    const category =
      typeof req.body?.category === 'string'
        ? req.body.category.replace(/[\r\n]+/g, ' ').trim().slice(0, 80)
        : '';
    const reporterUid =
      typeof req.body?.reporterUid === 'string'
        ? req.body.reporterUid.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128)
        : '';
    const reporterName =
      typeof req.body?.reporterName === 'string'
        ? req.body.reporterName.replace(/[\r\n]+/g, ' ').trim().slice(0, 80)
        : 'Manager';
    const offenderUid =
      typeof req.body?.offenderUid === 'string'
        ? req.body.offenderUid.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128)
        : '';
    const offenderName =
      typeof req.body?.offenderName === 'string'
        ? req.body.offenderName.replace(/[\r\n]+/g, ' ').trim().slice(0, 80)
        : 'Unknown';
    const chatId =
      typeof req.body?.chatId === 'string'
        ? req.body.chatId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128)
        : 'n/a';
    const details =
      typeof req.body?.details === 'string' ? req.body.details.trim().slice(0, 1500) : '';
    const strikeCount =
      typeof req.body?.strikeCount === 'number' && Number.isFinite(req.body.strikeCount)
        ? Math.max(0, Math.min(10, Math.round(req.body.strikeCount)))
        : undefined;
    const stepsTaken: string[] = Array.isArray(req.body?.stepsTaken)
      ? req.body.stepsTaken
          .filter((s: unknown): s is string => typeof s === 'string' && s.trim().length > 0)
          .slice(0, 12)
          .map((s: string) => s.replace(/[\r\n]+/g, ' ').trim().slice(0, 300))
      : [];

    if (!incidentType || !category || !offenderUid || details.length < 3) {
      res.status(400).json({ error: 'Invalid safety report payload.' });
      return;
    }

    const incidentId = `SAF-${Date.now().toString(36).toUpperCase()}-${crypto
      .randomBytes(3)
      .toString('hex')
      .toUpperCase()}`;

    const severityTag =
      incidentType === 'repeat_offense_termination'
        ? 'REPEAT VIOLATION — ACCOUNT DELETED'
        : incidentType === 'auto_illegal_block'
        ? 'AUTO-BLOCKED ILLEGAL CONTENT'
        : 'USER SAFETY REPORT';

    const emailSubject = `[Club Legacy Safety · ${severityTag}] ${category} (${incidentId})`;
    const formattedSteps =
      stepsTaken.length > 0
        ? stepsTaken.map((step, idx) => `  ${idx + 1}. ${step}`).join('\n')
        : '  1. Incident logged and archived for developer review.';

    const emailBody = [
      `Club Legacy — Automated Safety & Moderation Alert`,
      `=================================================`,
      `Incident ID:     ${incidentId}`,
      `Incident Type:   ${severityTag}`,
      `Category:        ${category}`,
      `Timestamp (UTC): ${new Date().toISOString()}`,
      strikeCount !== undefined ? `Strike Count:    ${strikeCount}/2` : '',
      ``,
      `Parties:`,
      `- Reported / Offending User: ${offenderName} (UID: ${offenderUid})`,
      `- Reported By:               ${reporterName} (UID: ${reporterUid || 'system'})`,
      `- Chat Room ID:              ${chatId}`,
      ``,
      `Incident Details:`,
      details,
      ``,
      `Automated Steps Already Taken:`,
      formattedSteps,
      ``,
      `Next Steps:`,
      `If additional manual intervention (such as permanent ban, appeal review, or legal preservation) is needed, reply directly to this alert or review the "safetyReports" collection in Firebase Firestore.`,
    ]
      .filter(Boolean)
      .join('\n');

    let deliveryStatus: 'emailed' | 'logged' = 'logged';
    const smtpHost = (process.env.SMTP_HOST || '').trim();
    const smtpPort = Number((process.env.SMTP_PORT || '587').trim()) || 587;
    const smtpUser = (process.env.SMTP_USER || '').trim();
    const smtpPass = (process.env.SMTP_PASS || '').replace(/\s+/g, '');
    const smtpFrom = (process.env.SMTP_FROM || '').trim() || smtpUser;

    if (smtpHost && smtpUser && smtpPass) {
      try {
        const transporter = nodemailer.createTransport({
          host: smtpHost,
          port: smtpPort,
          secure: smtpPort === 465,
          auth: { user: smtpUser, pass: smtpPass },
        });
        await transporter.sendMail({
          from: smtpFrom,
          to: SUPPORT_RECIPIENT_EMAIL,
          subject: emailSubject,
          text: emailBody,
        });
        deliveryStatus = 'emailed';
      } catch (mailErr) {
        console.error('Safety alert SMTP failed (persisted in Firestore + server log):', mailErr);
      }
    }

    if (isCloudSqlConfigured()) {
      try {
        await recordSafetyIncident({
          incidentId,
          incidentType,
          category,
          reporterUid: reporterUid || undefined,
          offenderUid,
          strikeCount,
          deliveryStatus,
        });
      } catch (sqlErr) {
        console.error('Could not persist safety incident to Cloud SQL:', sqlErr);
      }
    }

    console.info(`[SAFETY ALERT ${incidentId}] ${severityTag} | ${category} | delivery=${deliveryStatus}`);

    res.json({
      ok: true,
      incidentId,
      recipient: SUPPORT_RECIPIENT_EMAIL,
      deliveryStatus,
      stepsTakenCount: stepsTaken.length,
    });
  } catch (err) {
    console.error('Safety report error:', err);
    res.status(500).json({ error: 'Could not process safety report.' });
  }
});

// Authenticated Cloud SQL (PostgreSQL) Manager Profile & Club Persistence Routes
const sqlApiLimiter = createRateLimiter(60, 60_000);

app.get('/api/sql/me', sqlApiLimiter, requireAuth, async (req: AuthRequest, res) => {
  if (!isCloudSqlConfigured()) {
    res.status(503).json({ ok: false, error: 'Service temporarily unavailable.' });
    return;
  }
  try {
    const uid = req.user!.uid;
    const email = req.user!.email ?? '';
    const displayName = typeof req.user!.name === 'string' ? req.user!.name : undefined;
    const user = await getOrCreateUser({ uid, email, displayName });
    const savedClubs = await getClubsForFirebaseUid(uid);
    res.json({ ok: true, user, clubs: savedClubs });
  } catch (error: unknown) {
    console.error('Failed to fetch SQL manager profile:', error);
    res.status(500).json({ ok: false, error: 'Failed to load manager profile.' });
  }
});

app.post('/api/sql/me', sqlApiLimiter, requireAuth, async (req: AuthRequest, res) => {
  if (!isCloudSqlConfigured()) {
    res.status(503).json({ ok: false, error: 'Service temporarily unavailable.' });
    return;
  }
  try {
    const uid = req.user!.uid;
    const email = req.user!.email ?? '';
    const displayName =
      typeof req.body?.displayName === 'string' ? req.body.displayName.trim().slice(0, 75) : undefined;
    const friendCode =
      typeof req.body?.friendCode === 'string' ? req.body.friendCode.trim().slice(0, 24) : undefined;
    const language =
      typeof req.body?.language === 'string' ? req.body.language.trim().slice(0, 12) : undefined;
    const user = await getOrCreateUser({ uid, email, displayName, friendCode, language });
    res.json({ ok: true, user });
  } catch (error: unknown) {
    console.error('Failed to sync SQL manager profile:', error);
    res.status(500).json({ ok: false, error: 'Failed to sync manager profile.' });
  }
});

app.put('/api/sql/clubs/:careerId', sqlApiLimiter, requireAuth, async (req: AuthRequest, res) => {
  if (!isCloudSqlConfigured()) {
    res.status(503).json({ ok: false, error: 'Service temporarily unavailable.' });
    return;
  }
  try {
    const uid = req.user!.uid;
    const email = req.user!.email ?? '';
    const careerId = String(req.params.careerId || '').trim().slice(0, 128);
    const clubName = typeof req.body?.clubName === 'string' ? req.body.clubName.trim().slice(0, 80) : '';
    const countryId = typeof req.body?.countryId === 'string' ? req.body.countryId.trim().slice(0, 40) : 'estonia';
    const leagueKey = typeof req.body?.leagueKey === 'string' ? req.body.leagueKey.trim().slice(0, 40) : countryId;
    const season = typeof req.body?.season === 'number' && Number.isFinite(req.body.season) ? req.body.season : 1;
    const currentRound =
      typeof req.body?.currentRound === 'number' && Number.isFinite(req.body.currentRound)
        ? req.body.currentRound
        : 1;
    const ovr = typeof req.body?.ovr === 'number' && Number.isFinite(req.body.ovr) ? req.body.ovr : 74;
    const budget = typeof req.body?.budget === 'number' && Number.isFinite(req.body.budget) ? req.body.budget : 0;
    const encryptedState =
      typeof req.body?.encryptedState === 'string' ? req.body.encryptedState.slice(0, 50_000) : undefined;

    if (!careerId || !clubName) {
      res.status(400).json({ ok: false, error: 'Invalid club payload.' });
      return;
    }

    const club = await upsertClubForFirebaseUid(uid, email, {
      careerId,
      clubName,
      countryId,
      leagueKey,
      season,
      currentRound,
      ovr,
      budget,
      encryptedState,
    });
    res.json({ ok: true, club });
  } catch (error: unknown) {
    console.error('Failed to save SQL club record:', error);
    res.status(500).json({ ok: false, error: 'Failed to save club progress.' });
  }
});

app.delete('/api/sql/user-data', sqlApiLimiter, requireAuth, async (req: AuthRequest, res) => {
  if (!isCloudSqlConfigured()) {
    res.json({ ok: true });
    return;
  }
  try {
    await deleteUserClubsOnly(req.user!.uid);
    res.json({ ok: true });
  } catch (error: unknown) {
    console.error('Failed to delete SQL user data:', error);
    res.status(500).json({ ok: false, error: 'Failed to delete user data.' });
  }
});

app.delete('/api/sql/account', sqlApiLimiter, requireAuth, async (req: AuthRequest, res) => {
  if (!isCloudSqlConfigured()) {
    res.json({ ok: true });
    return;
  }
  try {
    await deleteUserAccountRecord(req.user!.uid);
    res.json({ ok: true });
  } catch (error: unknown) {
    console.error('Failed to delete SQL account record:', error);
    res.status(500).json({ ok: false, error: 'Failed to delete account.' });
  }
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, status: 'healthy' });
});

async function startServer() {
  const distDir = path.resolve(process.cwd(), 'dist');
  const hasDistBuild = fs.existsSync(path.join(distDir, 'index.html'));
  const isDev =
    process.env.VITE_DEV_SERVER === 'true' ||
    (process.env.NODE_ENV !== 'production' && !process.env.K_SERVICE && !hasDistBuild);
  const httpServer = http.createServer(app);

  if (isDev) {
    const hmrDisabled = process.env.DISABLE_HMR === 'true' || process.env.ENABLE_HMR !== 'true';
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: hmrDisabled ? false : { server: httpServer },
      },
      appType: 'spa',
    });

    if (hmrDisabled) {
      app.get('/@vite/client', (_req, res) => {
        res.type('application/javascript').send(`
const sheetsMap = new Map();
let lastInsertedStyle;
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    if (!lastInsertedStyle) {
      document.head.appendChild(style);
      setTimeout(() => { lastInsertedStyle = undefined; }, 0);
    } else {
      lastInsertedStyle.insertAdjacentElement('afterend', style);
    }
    lastInsertedStyle = style;
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url) {
  return url;
}
export class ErrorOverlay extends HTMLElement {}
`);
      });
    }

    app.use(vite.middlewares);
  } else if (hasDistBuild) {
    app.use(
      express.static(distDir, {
        etag: true,
        setHeaders(res, filePath) {
          if (filePath.endsWith('index.html')) {
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
          } else if (filePath.endsWith('manifest.webmanifest')) {
            res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
            res.setHeader('Access-Control-Allow-Origin', '*');
            res.setHeader('Cache-Control', 'public, max-age=300');
          } else if (filePath.endsWith('sw.js') || filePath.endsWith('registerSW.js')) {
            res.setHeader('Access-Control-Allow-Origin', '*');
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
            res.setHeader('Service-Worker-Allowed', '/');
          } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          } else if (/\.(?:png|jpg|jpeg|webp|svg|ico|woff2?)$/i.test(filePath)) {
            res.setHeader('Access-Control-Allow-Origin', '*');
            res.setHeader('Cache-Control', 'public, max-age=604800');
          }
        },
      })
    );
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/') || req.path.startsWith('/.well-known/')) {
        res.status(404).json({ ok: false, error: 'Not found' });
        return;
      }
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Club Legacy server running on http://0.0.0.0:${PORT} (mode=${isDev ? 'dev' : 'prod'})`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
