import React, { useEffect, useRef, useState } from 'react';
import { Loader2, AlertCircle } from 'lucide-react';
import {
  BillingCheckoutResult,
  capturePayPalOrder,
  createPayPalOrder,
  PlayProductSku,
} from '../services/playBilling';

interface PayPalButtonsInstance {
  render: (container: HTMLElement) => Promise<void>;
  close?: () => Promise<void> | void;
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
    createOrder: () => Promise<string>;
    onApprove: (data: { orderID?: string }) => Promise<void>;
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
    const script = document.createElement('script');
    script.id = PAYPAL_SDK_SCRIPT_ID;
    script.src = `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(
      clientId
    )}&currency=${encodeURIComponent(currency)}&intent=capture&components=buttons`;
    script.async = true;
    script.onload = () => {
      if (window.paypal) {
        resolve(window.paypal);
      } else {
        sdkLoadPromise = null;
        reject(new Error('PayPal SDK loaded without initializing Buttons.'));
      }
    };
    script.onerror = () => {
      sdkLoadPromise = null;
      reject(new Error('Unable to load the official PayPal Checkout SDK.'));
    };
    document.head.appendChild(script);
  });

  return sdkLoadPromise;
}

interface PayPalCheckoutButtonProps {
  clientId: string;
  currency: 'EUR';
  productId: PlayProductSku;
  onSuccess: (result: BillingCheckoutResult) => void;
  onCancel: () => void;
  onError: (message: string) => void;
}

export const PayPalCheckoutButton: React.FC<PayPalCheckoutButtonProps> = ({
  clientId,
  currency,
  productId,
  onSuccess,
  onCancel,
  onError,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [sdkState, setSdkState] = useState<'loading' | 'ready' | 'capturing' | 'error'>('loading');
  const [errorText, setErrorText] = useState<string>('');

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
          createOrder: async () => {
            try {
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
          onApprove: async (data) => {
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
              const result = await capturePayPalOrder(data.orderID, productId);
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
  }, [clientId, currency, productId]);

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
        <div className="flex items-start gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
          <span>{errorText}</span>
        </div>
      )}

      <div
        ref={containerRef}
        className={sdkState === 'capturing' ? 'opacity-50 pointer-events-none' : ''}
      />
    </div>
  );
};
