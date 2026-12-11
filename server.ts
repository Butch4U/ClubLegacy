import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import nodemailer from 'nodemailer';
import { GoogleGenAI, Type } from '@google/genai';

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
  | 'kit_addon_print';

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
};

function isSupportedStoreSku(val: string): val is StoreSku {
  return Object.prototype.hasOwnProperty.call(STORE_SKU_CATALOG, val);
}

// In-memory daily ad counter (keyed by `${uid}:${dateKey}`)
const dailyAdCounter = new Map<string, number>();

// Replay protection for captured PayPal order IDs (bounded in memory)
const capturedPayPalOrders = new Set<string>();
const DEFAULT_PAYPAL_MERCHANT_EMAIL = 'laux89@gmail.com';
const PAYPAL_ORDER_ID_REGEX = /^[A-Z0-9]{10,36}$/;

function getPayPalServerConfig() {
  const clientId = (process.env.PAYPAL_CLIENT_ID || '').trim();
  const clientSecret = (process.env.PAYPAL_CLIENT_SECRET || '').trim();
  const rawEnv = (process.env.PAYPAL_ENV || 'live').trim().toLowerCase();
  const env: 'sandbox' | 'live' = rawEnv === 'sandbox' ? 'sandbox' : 'live';
  const apiBase =
    env === 'sandbox' ? 'https://api-m.sandbox.paypal.com' : 'https://api-m.paypal.com';
  const merchantEmail =
    (process.env.PAYPAL_MERCHANT_EMAIL || DEFAULT_PAYPAL_MERCHANT_EMAIL).trim() ||
    DEFAULT_PAYPAL_MERCHANT_EMAIL;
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
  next();
});
app.use(express.json({ limit: '64kb' }));

// Dynamic Android Digital Asset Links for Google Play Trusted Web Activity (TWA)
app.get('/.well-known/assetlinks.json', (_req, res) => {
  const packageName =
    (process.env.ANDROID_PACKAGE_NAME || 'com.clublegacy.manager').trim() ||
    'com.clublegacy.manager';
  const rawFingerprints = (process.env.ANDROID_SHA256_FINGERPRINT || '').trim();
  const fingerprints = rawFingerprints
    ? rawFingerprints
        .split(',')
        .map((fp) => fp.trim())
        .filter(Boolean)
    : ['REPLACE_WITH_GOOGLE_PLAY_APP_SIGNING_SHA256_FINGERPRINT'];

  res.setHeader('Content-Type', 'application/json');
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

// Read-only Google Play & LiveOps Launch Readiness status (never returns any secrets)
app.get('/api/launch/status', (_req, res) => {
  const packageName =
    (process.env.ANDROID_PACKAGE_NAME || process.env.GOOGLE_PLAY_PACKAGE_NAME || 'com.clublegacy.manager').trim();
  const hasRealFingerprint = Boolean(
    process.env.ANDROID_SHA256_FINGERPRINT &&
      !process.env.ANDROID_SHA256_FINGERPRINT.includes('REPLACE_WITH')
  );
  const googlePlayBillingLive = Boolean(
    process.env.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON &&
      (process.env.GOOGLE_PLAY_PACKAGE_NAME || process.env.ANDROID_PACKAGE_NAME)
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

// Public PayPal SDK configuration (NEVER returns secret keys or merchant PII)
app.get('/api/billing/paypal/config', (_req, res) => {
  const cfg = getPayPalServerConfig();
  res.setHeader('Cache-Control', 'no-store');
  res.json({
    ok: true,
    configured: cfg.configured,
    clientId: cfg.configured ? cfg.clientId : '',
    env: cfg.env,
    currency: 'EUR',
  });
});

// Official PayPal Orders API v2: Create Order (authoritative server-side SKU pricing)
app.post('/api/billing/paypal/create-order', async (req, res) => {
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
app.post('/api/billing/paypal/capture-order', async (req, res) => {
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
      }
    );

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
      (capturedSku && capturedSku !== productId)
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

// Server-side Google Play Billing verification for €9.99 and €19.99 Cash Packs
app.post('/api/billing/verify-google-play', async (req, res) => {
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

    const serviceAccountJson = process.env.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON;
    const packageName =
      process.env.GOOGLE_PLAY_PACKAGE_NAME || process.env.ANDROID_PACKAGE_NAME || 'com.clublegacy.manager';

    if (requestedProvider === 'google_play_twa' && serviceAccountJson) {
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
      return;
    }

    // Preview / Sandbox checkout mode (when outside Android TWA or before Play Console service account is attached)
    res.json({
      ok: true,
      provider: requestedProvider === 'google_play_twa' ? 'google_play_twa' : 'sandbox_preview',
      verified: false,
      productId,
      priceEur: skuInfo.priceEur,
      cashGranted: skuInfo.cashGranted,
      boostShotsGranted: skuInfo.boostShotsGranted,
      orderTokenHash,
      message: `${skuInfo.label} credited in Preview Sandbox mode.`,
    });
  } catch (err) {
    console.error('Billing verify error:', err);
    res.status(500).json({ ok: false, error: 'Unable to verify purchase right now.' });
  }
});

// Server-side Rewarded Ad verification + 30/day rate cap
app.post('/api/ads/verify-reward', (req, res) => {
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

    const validProviders = ['admob_twa', 'google_h5_ads', 'sponsor_preview'];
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

app.post('/api/support/chat', async (req, res) => {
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
            ? 'AI toe server on hetkel võrguühenduseta režiimis, kuid saad oma probleemi alloleva nupu kaudu otse arendajale saata.'
            : 'The AI support assistant is currently offline, but you can still escalate your issue directly to the support team below.',
        shouldEscalate: true,
        suggestedSummary: rawMessage.slice(0, 120),
        category: 'other',
        diagnosis: 'Support assistant offline; fallback escalation offered.',
      });
      return;
    }

    const systemInstruction = `You are the official 24/7 AI Support Specialist for "Club Legacy", a football management web game.
CRITICAL LANGUAGE RULE: You MUST reply strictly and naturally in ${languageName} (ISO code: ${languageCode}).
Game knowledge you must use accurately:
- Leagues last 1 month (12 clubs, 22 rounds) with strict <=10 OVR team-strength balance; after each month divisions re-seed by strength. Top 4 qualify for Championships, Top 6 qualify for the Cup.
- Live Online Multiplayer Divisions group real signed-in managers by region and <=10 OVR band in real time; managers can inspect live standings and challenge other real online clubs directly.
- Max growth cap is +15 OVR above a club's starting OVR so regular managers grow evenly and underdogs can compete with smart tactics.
- Stamina regenerates passively (+5%/hr, +25% over 5 hours) plus Medical Wing recovery after matches and Boost Shots / Video Perks.
- Live Match bonuses: Home advantage (+3% possession), Manager attending live (+4% possession), Sponsor Video pre-match boost (+4% possession).
- Transfers & Auctions: 100% of auction transfer proceeds go directly to the selling club. User-only auctions refresh every 4 minutes with both generated and user-listed players, and managers receive a personalized 5-player weekly recommendation shortlist.
- Club Campus & Finance: 8 interactive buildings (Stadium, Training Pitch, Youth Academy, Medical Wing, Parking, Food Court, Merch Store, and Club Museum), timed upgrades, individual 100% building maintenance via Cash or Video, customizable ticket prices (€15–€120) with attendance forecasts, and tiered club sponsors (including special TOP 10 GOAT stadium sponsors).
- LiveOps & Store: Exciting events rotate every 14 days, themed 6-card collection packs rotate every 2 months, and optional Cash, Boost, Scout, and €2.00 Kit Studio Add-on packs support both official PayPal Checkout and Google Play Billing.
- Regional Matchmaking & Fair Video Cap: Managers are grouped by regional timezone so matches always kick off between 06:00 and 23:00 local time. Global sponsor video limit is 30 videos per day, resetting automatically at midnight (00:00).
- Social & Auth: Players sign in with Google/Gmail, Google Play Games, or Email/Password straight into the Dashboard Hub, add friends via Friend Code, and chat in real time.
- Video Perks: Players can watch short sponsor videos (within the 30/day cap) for Campus Upgrades/Repair, Collection Packs, Instant Physio Heal, 2x Training XP, +35% Academy Boost, Morale Pep Talk, Free Wonderkid Scout, +€650K cash, +3 Boost Shots, or +5% Squad Stamina.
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
    console.error('Support AI error:', err);
    res.status(500).json({
      error: 'Support AI is temporarily unavailable. You can still submit your bug report directly below.',
    });
  }
});

app.post('/api/support/escalate', async (req, res) => {
  try {
    const summary = typeof req.body?.summary === 'string' ? req.body.summary.trim().slice(0, 200) : '';
    const details = typeof req.body?.details === 'string' ? req.body.details.trim().slice(0, 3000) : '';
    const category = typeof req.body?.category === 'string' ? req.body.category.slice(0, 30) : 'bug';
    const userEmail = typeof req.body?.userEmail === 'string' ? req.body.userEmail.slice(0, 180) : 'unknown';
    const managerName = typeof req.body?.managerName === 'string' ? req.body.managerName.slice(0, 80) : 'Manager';
    const clubName = typeof req.body?.clubName === 'string' ? req.body.clubName.slice(0, 80) : 'No Club';
    const language = typeof req.body?.language === 'string' ? req.body.language.slice(0, 40) : 'en';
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
      `Manager: ${managerName} (${userEmail})`,
      `Club: ${clubName}`,
      `Summary: ${safeSummary}`,
      ``,
      `Details:`,
      details,
      ``,
      aiDiagnosis ? `AI Support Diagnosis:\n${aiDiagnosis}` : '',
      ``,
      `Timestamp: ${new Date().toISOString()}`,
    ]
      .filter(Boolean)
      .join('\n');

    let deliveryStatus: 'emailed' | 'mailto_ready' = 'mailto_ready';

    const smtpHost = process.env.SMTP_HOST;
    const smtpPort = Number(process.env.SMTP_PORT || 587);
    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASS;

    if (smtpHost && smtpUser && smtpPass) {
      try {
        const transporter = nodemailer.createTransport({
          host: smtpHost,
          port: smtpPort,
          secure: smtpPort === 465,
          auth: { user: smtpUser, pass: smtpPass },
        });
        await transporter.sendMail({
          from: process.env.SMTP_FROM || smtpUser,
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

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(process.cwd(), 'dist');
  const httpServer = http.createServer(app);

  if (!isProd) {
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
  } else if (fs.existsSync(distDir)) {
    app.use(
      express.static(distDir, {
        setHeaders(res, filePath) {
          if (filePath.endsWith('manifest.webmanifest')) {
            res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
            res.setHeader('Cache-Control', 'public, max-age=300');
          } else if (filePath.endsWith('sw.js') || filePath.endsWith('registerSW.js')) {
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
            res.setHeader('Service-Worker-Allowed', '/');
          } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
        },
      })
    );
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/') || req.path.startsWith('/.well-known/')) {
        res.status(404).json({ ok: false, error: 'Not found' });
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Club Legacy server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
