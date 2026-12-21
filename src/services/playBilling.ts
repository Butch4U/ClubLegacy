import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { ALL_STORE_PACKS, StorePackSku } from '../data/liveOpsCatalog';

export type PlayProductSku = StorePackSku;

const ALL_SKUS: PlayProductSku[] = [
  'cash_pack_499',
  'cash_pack_999',
  'cash_pack_1999',
  'boost_pack_499',
  'boost_pack_999',
  'boost_pack_1999',
  'scout_pass_499',
  'scout_pass_999',
  'scout_pass_1499',
  'kit_addon_patterns',
  'kit_addon_metallics',
  'kit_addon_finishes',
  'kit_addon_print',
  'academy_intake_slot_2',
  'academy_intake_slot_3',
];

interface DigitalGoodsItemDetails {
  itemId: string;
  title: string;
  price: {
    currency: string;
    value: string;
  };
  description?: string;
}

interface DigitalGoodsService {
  getDetails(itemIds: string[]): Promise<DigitalGoodsItemDetails[]>;
  consume(purchaseToken: string): Promise<void>;
}

declare global {
  interface Window {
    getDigitalGoodsService?: (serviceProvider: string) => Promise<DigitalGoodsService>;
  }
}

export interface LocalizedPackPrice {
  sku: PlayProductSku;
  formattedPrice: string;
  source: 'google_play_twa' | 'catalog_default';
}

export interface BillingCheckoutResult {
  ok: boolean;
  cancelled?: boolean;
  provider: 'google_play_twa' | 'paypal' | 'sandbox_preview';
  verified: boolean;
  productId: PlayProductSku;
  cashGranted: number;
  boostShotsGranted: number;
  priceEur: string;
  orderTokenHash: string;
  captureId?: string;
  message: string;
}

export const PUBLIC_PAYPAL_CLIENT_ID = (
  (import.meta.env.VITE_PAYPAL_CLIENT_ID as string | undefined) || ''
).trim();

export interface PayPalPublicConfig {
  configured: boolean;
  clientId: string;
  env: 'sandbox' | 'live';
  currency: 'EUR';
  googlePlayBillingLive: boolean;
  mode: 'server' | 'client';
}

function getStaticClientPayPalFallback(): PayPalPublicConfig {
  if (PUBLIC_PAYPAL_CLIENT_ID) {
    return {
      configured: true,
      clientId: PUBLIC_PAYPAL_CLIENT_ID,
      env: 'live',
      currency: 'EUR',
      googlePlayBillingLive: false,
      mode: 'client',
    };
  }
  return {
    configured: false,
    clientId: '',
    env: 'live',
    currency: 'EUR',
    googlePlayBillingLive: false,
    mode: 'server',
  };
}

export async function fetchPayPalConfig(): Promise<PayPalPublicConfig> {
  try {
    const res = await fetch('/api/billing/paypal/config');
    if (!res.ok) {
      return getStaticClientPayPalFallback();
    }
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    if (!contentType.includes('application/json')) {
      return getStaticClientPayPalFallback();
    }
    const data = await res.json();
    if (data.configured && typeof data.clientId === 'string' && data.clientId.trim()) {
      return {
        configured: true,
        clientId: data.clientId.trim(),
        env: data.env === 'sandbox' ? 'sandbox' : 'live',
        currency: 'EUR',
        googlePlayBillingLive: Boolean(data.googlePlayBillingLive),
        mode: 'server',
      };
    }
    return getStaticClientPayPalFallback();
  } catch {
    return getStaticClientPayPalFallback();
  }
}

export async function createPayPalOrder(productId: PlayProductSku): Promise<string> {
  const res = await fetch('/api/billing/paypal/create-order', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ productId }),
  });
  const data = await res.json();
  if (!res.ok || !data.ok || typeof data.orderId !== 'string') {
    throw new Error(data.error || 'Could not initialize PayPal order.');
  }
  return data.orderId;
}

export async function recordPurchaseReceipt(result: BillingCheckoutResult): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser) return;
  const receiptId = `rcpt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  try {
    await setDoc(doc(db, 'purchaseReceipts', receiptId), {
      uid: currentUser.uid,
      productId: result.productId,
      priceEur: result.priceEur.slice(0, 16),
      provider: result.provider,
      orderTokenHash: result.orderTokenHash.slice(0, 128),
      cashGranted: result.cashGranted,
      boostShotsGranted: result.boostShotsGranted,
      verified: result.verified,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    try {
      handleFirestoreError(err, OperationType.CREATE, `purchaseReceipts/${receiptId}`);
    } catch {
      // Logged to console
    }
  }
}

export async function capturePayPalOrder(
  orderId: string,
  productId: PlayProductSku
): Promise<BillingCheckoutResult> {
  const catalogPack = ALL_STORE_PACKS.find((p) => p.id === productId);
  if (!catalogPack) {
    throw new Error('Unknown store pack SKU.');
  }

  const res = await fetch('/api/billing/paypal/capture-order', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ orderId, productId }),
  });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    throw new Error(data.error || 'PayPal payment verification failed.');
  }

  const orderTokenHash =
    typeof data.orderTokenHash === 'string' && data.orderTokenHash.length >= 8
      ? data.orderTokenHash
      : await hashToken(`paypal:${productId}:${orderId}`);

  const result: BillingCheckoutResult = {
    ok: true,
    provider: 'paypal',
    verified: Boolean(data.verified),
    productId,
    cashGranted: Number(data.cashGranted ?? catalogPack.cashAmount),
    boostShotsGranted: Number(data.boostShotsGranted ?? catalogPack.boostShots),
    priceEur: String(data.priceEur || catalogPack.priceEur),
    orderTokenHash,
    captureId: typeof data.captureId === 'string' ? data.captureId : undefined,
    message: String(data.message || 'PayPal payment verified and credited.'),
  };

  await recordPurchaseReceipt(result);
  return result;
}

export async function finalizeClientPayPalCapture(
  productId: PlayProductSku,
  orderId: string,
  captureId?: string
): Promise<BillingCheckoutResult> {
  const catalogPack = ALL_STORE_PACKS.find((p) => p.id === productId);
  if (!catalogPack) {
    throw new Error('Unknown store pack SKU.');
  }

  const orderTokenHash = await hashToken(`paypal:${productId}:${captureId || orderId}`);
  const result: BillingCheckoutResult = {
    ok: true,
    provider: 'paypal',
    verified: true,
    productId,
    cashGranted: catalogPack.cashAmount,
    boostShotsGranted: catalogPack.boostShots,
    priceEur: catalogPack.priceEur,
    orderTokenHash,
    captureId: captureId || orderId,
    message: `PayPal payment completed and ${catalogPack.title} credited.`,
  };

  await recordPurchaseReceipt(result);
  return result;
}

const GOOGLE_PLAY_BILLING_METHOD = 'https://play.google.com/billing';

export function isGooglePlayDigitalGoodsAvailable(): boolean {
  return typeof window !== 'undefined' && typeof window.getDigitalGoodsService === 'function';
}

export async function fetchLocalizedPlayPrices(): Promise<Record<PlayProductSku, LocalizedPackPrice>> {
  const defaults = ALL_STORE_PACKS.reduce((acc, pack) => {
    acc[pack.id] = {
      sku: pack.id,
      formattedPrice: pack.priceEur,
      source: 'catalog_default',
    };
    return acc;
  }, {} as Record<PlayProductSku, LocalizedPackPrice>);

  if (!isGooglePlayDigitalGoodsAvailable()) return defaults;

  try {
    const service = await window.getDigitalGoodsService!(GOOGLE_PLAY_BILLING_METHOD);
    if (!service) return defaults;
    const details = await service.getDetails(ALL_SKUS);
    for (const item of details) {
      if ((ALL_SKUS as string[]).includes(item.itemId)) {
        const sku = item.itemId as PlayProductSku;
        const formatted = new Intl.NumberFormat(undefined, {
          style: 'currency',
          currency: item.price.currency || 'EUR',
        }).format(Number(item.price.value));
        defaults[sku] = {
          sku,
          formattedPrice: formatted,
          source: 'google_play_twa',
        };
      }
    }
  } catch (err) {
    console.warn('Digital Goods price lookup fell back to defaults:', err);
  }

  return defaults;
}

async function hashToken(raw: string): Promise<string> {
  try {
    const enc = new TextEncoder().encode(raw);
    const buf = await crypto.subtle.digest('SHA-256', enc);
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
      .slice(0, 48);
  } catch {
    return `tok_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  }
}

export async function purchaseCashPack(productId: PlayProductSku): Promise<BillingCheckoutResult> {
  const catalogPack = ALL_STORE_PACKS.find((p) => p.id === productId);
  if (!catalogPack) {
    throw new Error('Unknown store pack SKU.');
  }

  if (!isGooglePlayDigitalGoodsAvailable() || typeof window.PaymentRequest !== 'function') {
    return {
      ok: false,
      provider: 'google_play_twa',
      verified: false,
      productId,
      cashGranted: 0,
      boostShotsGranted: 0,
      priceEur: catalogPack.priceEur,
      orderTokenHash: 'unavailable',
      message: 'Google Play Billing is only available inside the Android app. Please use PayPal or Card above.',
    };
  }

  let purchaseToken = '';
  let service: DigitalGoodsService | null = null;

  // 1. Trigger native Android Trusted Web Activity (TWA) Google Play Billing sheet
  try {
    service = await window.getDigitalGoodsService!(GOOGLE_PLAY_BILLING_METHOD);
    const paymentMethods: PaymentMethodData[] = [
      {
        supportedMethods: GOOGLE_PLAY_BILLING_METHOD,
        data: { sku: productId },
      },
    ];
    const paymentDetails: PaymentDetailsInit = {
      total: {
        label: catalogPack.title,
        amount: {
          currency: 'EUR',
          value: catalogPack.priceValue,
        },
      },
    };

    const request = new window.PaymentRequest(paymentMethods, paymentDetails);
    const response = await request.show();
    const details = response.details as { purchaseToken?: string } | undefined;
    purchaseToken = details?.purchaseToken || '';

    if (!purchaseToken) {
      await response.complete('fail');
      return {
        ok: false,
        provider: 'google_play_twa',
        verified: false,
        productId,
        cashGranted: 0,
        boostShotsGranted: 0,
        priceEur: catalogPack.priceEur,
        orderTokenHash: 'missing_token',
        message: 'Google Play did not return a purchase token.',
      };
    }

    await response.complete('success');
  } catch (err) {
    const errName = err instanceof Error ? err.name : '';
    if (errName === 'AbortError') {
      return {
        ok: false,
        cancelled: true,
        provider: 'google_play_twa',
        verified: false,
        productId,
        cashGranted: 0,
        boostShotsGranted: 0,
        priceEur: catalogPack.priceEur,
        orderTokenHash: 'cancelled',
        message: 'Google Play checkout was cancelled.',
      };
    }
    return {
      ok: false,
      provider: 'google_play_twa',
      verified: false,
      productId,
      cashGranted: 0,
      boostShotsGranted: 0,
      priceEur: catalogPack.priceEur,
      orderTokenHash: 'play_error',
      message: 'Google Play checkout could not be started. Please try again or pay with PayPal above.',
    };
  }

  // 2. Verify purchase token cryptographically on server via /api/billing/verify-google-play
  const verifyRes = await fetch('/api/billing/verify-google-play', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      productId,
      purchaseToken,
      provider: 'google_play_twa',
      uid: auth.currentUser?.uid || 'guest_local',
    }),
  });

  const data = await verifyRes.json();
  if (!verifyRes.ok || !data.ok) {
    throw new Error(data.error || 'Server purchase verification failed.');
  }

  // Consume consumable pack ONLY after server verification succeeds (permanent kit add-ons are non-consumable)
  if (
    catalogPack.category !== 'kit' &&
    service &&
    typeof service.consume === 'function'
  ) {
    await service.consume(purchaseToken).catch(() => {});
  }

  const orderTokenHash =
    typeof data.orderTokenHash === 'string' && data.orderTokenHash.length >= 8
      ? data.orderTokenHash
      : await hashToken(`gplay:${productId}:${purchaseToken}`);

  const result: BillingCheckoutResult = {
    ok: true,
    provider: 'google_play_twa',
    verified: Boolean(data.verified),
    productId,
    cashGranted: Number(data.cashGranted ?? catalogPack.cashAmount),
    boostShotsGranted: Number(data.boostShotsGranted ?? catalogPack.boostShots),
    priceEur: String(data.priceEur || catalogPack.priceEur),
    orderTokenHash,
    message: String(data.message || 'Purchase verified and credited.'),
  };

  // 3. Log immutable receipt to Firestore /purchaseReceipts when signed in
  await recordPurchaseReceipt(result);

  return result;
}
