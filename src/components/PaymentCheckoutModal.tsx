import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Loader2,
  Lock,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import { ALL_STORE_PACKS } from '../data/liveOpsCatalog';
import {
  BillingCheckoutResult,
  fetchPayPalConfig,
  isGooglePlayDigitalGoodsAvailable,
  PayPalPublicConfig,
  PlayProductSku,
  purchaseCashPack,
} from '../services/playBilling';
import { PayPalCheckoutButton } from './PayPalCheckoutButton';
import { formatMoney } from '../data/assets';

interface PaymentCheckoutModalProps {
  packId: PlayProductSku | null;
  isAdmin?: boolean;
  onClose: () => void;
  onCompleted: (packId: PlayProductSku, result: BillingCheckoutResult) => void;
  onCancelled: (providerLabel: string) => void;
  onFailed: (message: string) => void;
}

export const PaymentCheckoutModal: React.FC<PaymentCheckoutModalProps> = ({
  packId,
  isAdmin = false,
  onClose,
  onCompleted,
  onCancelled,
  onFailed,
}) => {
  const [paypalConfig, setPaypalConfig] = useState<PayPalPublicConfig | null>(null);
  const [loadingConfig, setLoadingConfig] = useState(false);
  const [googlePlayBusy, setGooglePlayBusy] = useState(false);
  const [playBillingReady] = useState(() => isGooglePlayDigitalGoodsAvailable());
  const [inlineError, setInlineError] = useState<string>('');

  const pack = packId ? ALL_STORE_PACKS.find((p) => p.id === packId) ?? null : null;

  useEffect(() => {
    if (!packId) return;
    let active = true;
    setLoadingConfig(true);
    setInlineError('');
    void fetchPayPalConfig()
      .then((cfg) => {
        if (active) setPaypalConfig(cfg);
      })
      .finally(() => {
        if (active) setLoadingConfig(false);
      });
    return () => {
      active = false;
    };
  }, [packId]);

  useEffect(() => {
    if (!packId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !googlePlayBusy) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [packId, googlePlayBusy, onClose]);

  if (!packId || !pack) return null;

  const handleGooglePlayCheckout = async () => {
    setGooglePlayBusy(true);
    setInlineError('');
    try {
      const result = await purchaseCashPack(pack.id);
      if (result.cancelled) {
        onCancelled('Google Play');
        return;
      }
      if (!result.ok) {
        setInlineError(result.message);
        onFailed(result.message);
        return;
      }
      onCompleted(pack.id, result);
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to complete purchase.';
      setInlineError(msg);
      onFailed(msg);
    } finally {
      setGooglePlayBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="payment-checkout-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !googlePlayBusy) {
          onClose();
        }
      }}
      className="fixed inset-0 z-[70] bg-black/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-hidden"
    >
      <div className="w-full max-w-lg max-h-full rounded-2xl border border-[#0088FF]/50 bg-[#0A1224] shadow-2xl shadow-[#0088FF]/20 overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-4 sm:px-5 py-3 sm:py-4 border-b border-[#1B2D52] bg-gradient-to-r from-[#0D1A36] via-[#0F1B33] to-[#1D0F24] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#0088FF]/20 border border-[#0088FF]/40 flex items-center justify-center text-[#38BDF8] shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-mono uppercase tracking-wider text-[#38BDF8]">
                Official Secure Checkout
              </p>
              <h2
                id="payment-checkout-title"
                className="font-display text-xl font-bold text-white leading-tight truncate"
              >
                {pack.title}
              </h2>
            </div>
          </div>
          <button
            type="button"
            disabled={googlePlayBusy}
            onClick={onClose}
            aria-label="Close checkout"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-[#1B2D52] transition-colors shrink-0 disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 p-4 sm:p-5 space-y-4 overflow-y-auto modal-scroll-body">
          {/* Order Summary */}
          <div className="rounded-xl border border-[#1B2D52] bg-[#0D172B] p-4 space-y-2.5">
            <div className="flex items-baseline justify-between gap-3">
              <div>
                <div className="text-xs font-mono text-slate-400 uppercase">{pack.badge}</div>
                <div className="text-sm font-bold text-white mt-0.5">{pack.title}</div>
              </div>
              <div className="text-right">
                <div className="font-mono text-2xl font-extrabold text-[#FF5733]">
                  {pack.priceEur}
                </div>
                <div className="text-[10px] font-mono text-slate-400">One-time · EUR</div>
              </div>
            </div>

            <div className="pt-2 border-t border-[#1B2D52] grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {pack.cashAmount > 0 && (
                <div className="flex items-center gap-1.5 text-xs text-emerald-300 font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>+{formatMoney(pack.cashAmount)} Club Cash</span>
                </div>
              )}
              {pack.boostShots > 0 && (
                <div className="flex items-center gap-1.5 text-xs text-[#38BDF8] font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>+{pack.boostShots} Boost Shots</span>
                </div>
              )}
              {pack.highlights.slice(0, 2).map((item) => (
                <div key={item} className="flex items-center gap-1.5 text-[11px] text-slate-300">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>

          {inlineError && (
            <div className="rounded-xl border border-rose-500/45 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
              {inlineError}
            </div>
          )}

          {/* Option 1: Official PayPal Checkout (PayPal + Debit/Credit Card) */}
          <div className="rounded-xl border border-[#0088FF]/45 bg-[#0D1A33] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-[#38BDF8]" />
                <span className="text-sm font-bold text-white">PayPal / Debit &amp; Credit Card</span>
              </div>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-[#0088FF]/20 text-[#38BDF8]">
                {paypalConfig?.configured
                  ? paypalConfig.env === 'live'
                    ? 'LIVE'
                    : 'SANDBOX'
                  : 'READY TO ACTIVATE'}
              </span>
            </div>

            {loadingConfig ? (
              <div className="flex items-center justify-center gap-2 py-4 text-xs text-slate-300">
                <Loader2 className="w-4 h-4 animate-spin text-[#38BDF8]" />
                <span>Checking PayPal status...</span>
              </div>
            ) : paypalConfig?.configured ? (
              <div className="space-y-2">
                <p className="text-[11px] text-slate-300">
                  Pay securely via official PayPal Checkout (PayPal balance or card). Verified on
                  our server before crediting your club.
                </p>
                <PayPalCheckoutButton
                  clientId={paypalConfig.clientId}
                  currency={paypalConfig.currency}
                  productId={pack.id}
                  onSuccess={(result) => {
                    onCompleted(pack.id, result);
                    onClose();
                  }}
                  onCancel={() => onCancelled('PayPal')}
                  onError={(msg) => setInlineError(msg)}
                />
              </div>
            ) : (
              <div className="rounded-lg border border-amber-500/35 bg-amber-500/10 p-3 space-y-1 text-xs text-amber-100">
                <div className="font-semibold text-amber-200">
                  PayPal Checkout is temporarily unavailable
                </div>
                <p className="text-[11px] text-amber-100/90 leading-relaxed">
                  Please try again shortly or use Google Play Billing below.
                </p>
              </div>
            )}
          </div>

          {/* Option 2: Google Play Billing (Android App Only) */}
          <div className="rounded-xl border border-[#1B2D52] bg-[#0D1629] p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-emerald-400" />
                <span className="text-sm font-bold text-white">Google Play Billing</span>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300">
                {playBillingReady && paypalConfig?.googlePlayBillingLive
                  ? 'ANDROID LIVE'
                  : 'ANDROID APP'}
              </span>
            </div>
            {playBillingReady && paypalConfig?.googlePlayBillingLive ? (
              <>
                <p className="text-[11px] text-slate-400">
                  Complete your purchase through your Google Play account with server-side receipt verification.
                </p>
                <button
                  type="button"
                  disabled={googlePlayBusy}
                  onClick={handleGooglePlayCheckout}
                  className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#FF2800] to-[#FF5733] hover:brightness-110 disabled:opacity-60 text-white text-xs font-bold shadow-md flex items-center justify-center gap-2 transition-all"
                >
                  {googlePlayBusy ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Smartphone className="w-4 h-4" />
                  )}
                  <span>
                    {googlePlayBusy
                      ? 'Verifying Purchase...'
                      : `Pay ${pack.priceEur} with Google Play`}
                  </span>
                </button>
              </>
            ) : (
              <p className="text-[11px] text-slate-400 leading-relaxed">
                {playBillingReady
                  ? 'Google Play receipt verification is being finalized. Please use PayPal or Debit/Credit Card above.'
                  : 'Google Play Billing is available inside the installed Android Google Play app. On web, please use PayPal or Debit/Credit Card above.'}
              </p>
            )}
          </div>

          {/* Admin Free Test Checkout (Verified Admin Accounts Only) */}
          {isAdmin && (
            <div className="rounded-xl border border-amber-400/50 bg-amber-500/10 p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-amber-300" />
                  <span className="text-sm font-bold text-amber-100">Admin Test Checkout</span>
                </div>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-amber-400/20 text-amber-200">
                  €0.00 ADMIN
                </span>
              </div>
              <p className="text-[11px] text-amber-100/85">
                Instantly grant this item to test store rewards, passes, and kit add-ons without real payment.
              </p>
              <button
                type="button"
                disabled={googlePlayBusy}
                onClick={() => {
                  onCompleted(pack.id, {
                    ok: true,
                    provider: 'sandbox_preview',
                    verified: true,
                    productId: pack.id,
                    cashGranted: pack.cashAmount,
                    boostShotsGranted: pack.boostShots,
                    priceEur: pack.priceEur,
                    orderTokenHash: `admin_test_${Date.now().toString(36)}`,
                    message: `Admin test grant applied for ${pack.title}.`,
                  });
                  onClose();
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-2 transition-colors"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Grant Free for Admin Testing (€0)</span>
              </button>
            </div>
          )}

          {/* Security Footer */}
          <div className="flex items-center justify-center gap-2 text-[11px] text-slate-400 pt-1">
            <Lock className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
            <span>Prices &amp; receipts are verified server-side before rewards are credited.</span>
          </div>
        </div>
      </div>
    </div>
  );
};
