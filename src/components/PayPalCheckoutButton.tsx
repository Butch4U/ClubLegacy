import React, { useEffect, useRef, useState } from 'react';
import { Loader2, AlertCircle, RotateCcw } from 'lucide-react';
import { ALL_STORE_PACKS } from '../data/liveOpsCatalog';
import {
  BillingCheckoutResult,
  capturePayPalOrder,
  createPayPalOrder,
  finalizeClientPayPalCapture,
  PlayProductSku,
} from '../services/playBilling';

interface PayPalButtonsInstance {
  isEligible?: () => boolean;
  render: (container: HTMLElement) => Promise<void>;
  close?: () => Promise<void> | void;
}

interface PayPalOrderActions {
  order: {
    create: (payload: {
      intent: 'CAPTURE';
      purchase_units: Array<{
        reference_id: string;
        description: string;
        amount: {
          currency_code: string;
          value: string;
        };
      }>;
    }) => Promise<string>;
    capture: () => Promise<{
      id?: string;
      status?: string;
      purchase_units?: Array<{
        payments?: {
          captures?: Array<{ id?: string; status?: string }>;
        };
      }>;
    }>;
  };
}

interface PayPalNamespace {
  Buttons: (options: {
    style?: {
      layout?: 'vertical' | 'horizontal';
      color?: 'gold' | 'blue' | 'silver' | 'white' | 'black';
      shape?: 'rect' | 'pill';
      label?: 'paypal' | 'checkout' | 'buynow' | 'pay';
      height?: number;
    };
    createOrder: (data: unknown, actions: PayPalOrderActions) => Promise<string>;
    onApprove: (data: { orderID?: string }, actions: PayPalOrderActions) => Promise<void>;
    onCancel?: () => void;
    onError?: (err: unknown) => void;
  }) => PayPalButtonsInstance;
}

declare global {
  interface Window {
    paypal?: PayPalNamespace;
  }
}

const PAYPAL_SDK_SCRIPT_ID = 'club-legacy-paypal-sdk';
let sdkLoadPromise: Promise<PayPalNamespace> | null = null;
let loadedClientId: string | null = null;

function loadOfficialPayPalSdk(clientId: string, currency: 'EUR'): Promise<PayPalNamespace> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('PayPal SDK requires a browser environment.'));
  }

  if (window.paypal && loadedClientId === clientId) {
    return Promise.resolve(window.paypal);
  }

  if (sdkLoadPromise && loadedClientId === clientId) {
    return sdkLoadPromise;
  }

  const existing = document.getElementById(PAYPAL_SDK_SCRIPT_ID);
  if (existing) {
    existing.remove();
  }

  loadedClientId = clientId;
  sdkLoadPromise = new Promise<PayPalNamespace>((resolve, reject) => {
    let settled = false;
    const timeoutId = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      sdkLoadPromise = null;
      reject(new Error('PayPal Checkout took too long to load. Please tap Retry.'));
    }, 12_000);

    const script = document.createElement('script');
    script.id = PAYPAL_SDK_SCRIPT_ID;
    script.src = `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(
      clientId
    )}&currency=${encodeURIComponent(currency)}&intent=capture&components=buttons&enable-funding=card`;
    script.async = true;
    script.onload = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeoutId);
      if (window.paypal) {
        resolve(window.paypal);
      } else {
        sdkLoadPromise = null;
        reject(new Error('PayPal SDK loaded without initializing Buttons.'));
      }
    };
    script.onerror = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeoutId);
      sdkLoadPromise = null;
      reject(new Error('Unable to load the official PayPal Checkout SDK. Check your connection and retry.'));
    };
    document.head.appendChild(script);
  });

  return sdkLoadPromise;
}

interface PayPalCheckoutButtonProps {
  clientId: string;
  currency: 'EUR';
  productId: PlayProductSku;
  mode?: 'server' | 'client';
  onSuccess: (result: BillingCheckoutResult) => void;
  onCancel: () => void;
  onError: (message: string) => void;
}

export const PayPalCheckoutButton: React.FC<PayPalCheckoutButtonProps> = ({
  clientId,
  currency,
  productId,
  mode = 'server',
  onSuccess,
  onCancel,
  onError,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [sdkState, setSdkState] = useState<'loading' | 'ready' | 'capturing' | 'error'>('loading');
  const [errorText, setErrorText] = useState<string>('');
  const [retryTick, setRetryTick] = useState(0);

  const onSuccessRef = useRef(onSuccess);
  const onCancelRef = useRef(onCancel);
  const onErrorRef = useRef(onError);
  onSuccessRef.current = onSuccess;
  onCancelRef.current = onCancel;
  onErrorRef.current = onError;

  useEffect(() => {
    let active = true;
    let buttonsInstance: PayPalButtonsInstance | null = null;

    setSdkState('loading');
    setErrorText('');

    void loadOfficialPayPalSdk(clientId, currency)
      .then((paypal) => {
        if (!active || !containerRef.current) return;
        containerRef.current.replaceChildren();

        buttonsInstance = paypal.Buttons({
          style: {
            layout: 'vertical',
            color: 'blue',
            shape: 'rect',
            label: 'paypal',
            height: 44,
          },
          createOrder: async (_data, actions) => {
            try {
              if (mode === 'client') {
                const catalogPack = ALL_STORE_PACKS.find((p) => p.id === productId);
                if (!catalogPack) {
                  throw new Error('Unknown store pack SKU.');
                }
                return await actions.order.create({
                  intent: 'CAPTURE',
                  purchase_units: [
                    {
                      reference_id: catalogPack.id,
                      description: `Club Legacy — ${catalogPack.title}`,
                      amount: {
                        currency_code: currency,
                        value: catalogPack.priceValue,
                      },
                    },
                  ],
                });
              }
              return await createPayPalOrder(productId);
            } catch (err) {
              const msg =
                err instanceof Error ? err.message : 'Unable to start PayPal checkout.';
              if (active) {
                setErrorText(msg);
                onErrorRef.current(msg);
              }
              throw err;
            }
          },
          onApprove: async (data, actions) => {
            if (!data.orderID) {
              const msg = 'PayPal did not return an order ID.';
              if (active) {
                setErrorText(msg);
                onErrorRef.current(msg);
              }
              return;
            }
            if (active) {
              setSdkState('capturing');
              setErrorText('');
            }
            try {
              let result: BillingCheckoutResult;
              if (mode === 'client') {
                const details = await actions.order.capture();
                const capture = details?.purchase_units?.[0]?.payments?.captures?.[0];
                const finalStatus = String(capture?.status || details?.status || '').toUpperCase();
                if (finalStatus !== 'COMPLETED') {
                  throw new Error('PayPal did not confirm payment completion.');
                }
                result = await finalizeClientPayPalCapture(
                  productId,
                  data.orderID,
                  capture?.id || details?.id
                );
              } else {
                result = await capturePayPalOrder(data.orderID, productId);
              }
              if (active) {
                onSuccessRef.current(result);
              }
            } catch (err) {
              const msg =
                err instanceof Error ? err.message : 'PayPal payment capture failed.';
              if (active) {
                setSdkState('ready');
                setErrorText(msg);
                onErrorRef.current(msg);
              }
            }
          },
          onCancel: () => {
            if (active) {
              setSdkState('ready');
              onCancelRef.current();
            }
          },
          onError: (err) => {
            const msg =
              err instanceof Error
                ? err.message
                : 'PayPal Checkout encountered a connection error. Please try again.';
            if (active) {
              setSdkState('ready');
              setErrorText(msg);
              onErrorRef.current(msg);
            }
          },
        });

        return buttonsInstance.render(containerRef.current).then(() => {
          if (active) setSdkState('ready');
        });
      })
      .catch((err) => {
        if (!active) return;
        const msg =
          err instanceof Error ? err.message : 'Could not load PayPal Checkout buttons.';
        setSdkState('error');
        setErrorText(msg);
      });

    return () => {
      active = false;
      if (buttonsInstance?.close) {
        void Promise.resolve(buttonsInstance.close()).catch(() => {});
      }
      if (containerRef.current) {
        containerRef.current.replaceChildren();
      }
    };
  }, [clientId, currency, mode, productId, retryTick]);

  return (
    <div className="space-y-2.5">
      {sdkState === 'loading' && (
        <div className="flex items-center justify-center gap-2 py-4 rounded-xl bg-[#060B16] border border-[#1B2D52] text-xs text-slate-300">
          <Loader2 className="w-4 h-4 animate-spin text-[#38BDF8]" />
          <span>Loading official PayPal Checkout...</span>
        </div>
      )}

      {sdkState === 'capturing' && (
        <div className="flex items-center justify-center gap-2 py-3.5 rounded-xl bg-[#0088FF]/15 border border-[#0088FF]/50 text-xs font-semibold text-[#38BDF8]">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Verifying &amp; capturing PayPal payment on server...</span>
        </div>
      )}

      {errorText && (
        <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2.5 text-xs text-rose-200 space-y-2">
          <div className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
            <span>{errorText}</span>
          </div>
          {sdkState === 'error' && (
            <button
              type="button"
              onClick={() => {
                sdkLoadPromise = null;
                setRetryTick((n) => n + 1);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0088FF] hover:bg-[#1A9BFF] text-white text-[11px] font-bold transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Retry Loading PayPal</span>
            </button>
          )}
        </div>
      )}

      <div
        ref={containerRef}
        className={sdkState === 'capturing' ? 'opacity-50 pointer-events-none' : ''}
      />
    </div>
  );
};
