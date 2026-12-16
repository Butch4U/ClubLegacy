import React, { useEffect, useState } from 'react';
import {
  Database,
  ExternalLink,
  Lock,
  ShieldCheck,
  Trash2,
  UserX,
  X,
} from 'lucide-react';
import {
  deleteCurrentUserAccountAndData,
  deleteCurrentUserDataOnly,
  SyncedUserAccount,
} from '../firebase';

interface PrivacyAccountModalProps {
  open: boolean;
  account: SyncedUserAccount | null;
  isGuestMode: boolean;
  onClose: () => void;
  onAccountDeleted: () => void;
  onDataDeleted: () => void;
}

export const PrivacyAccountModal: React.FC<PrivacyAccountModalProps> = ({
  open,
  account,
  isGuestMode,
  onClose,
  onAccountDeleted,
  onDataDeleted,
}) => {
  const [confirmDataCheck, setConfirmDataCheck] = useState(false);
  const [deletingData, setDeletingData] = useState(false);
  const [dataDeletedDone, setDataDeletedDone] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const [confirmAccountText, setConfirmAccountText] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [accountError, setAccountError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !deletingData && !deletingAccount) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, deletingData, deletingAccount, onClose]);

  if (!open) return null;

  const handleDeleteDataOnly = async () => {
    if (!confirmDataCheck || deletingData) return;
    setDeletingData(true);
    setDataError(null);
    try {
      const result = await deleteCurrentUserDataOnly(account);
      if (!result.ok) {
        setDataError(result.error);
        return;
      }
      setDataDeletedDone(true);
      setConfirmDataCheck(false);
      onDataDeleted();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to erase saved data.';
      setDataError(msg);
    } finally {
      setDeletingData(false);
    }
  };

  const canConfirmAccountDelete = confirmAccountText.trim().toUpperCase() === 'DELETE';

  const handleDeleteEntireAccount = async () => {
    if (!canConfirmAccountDelete || deletingAccount || !account) return;
    setDeletingAccount(true);
    setAccountError(null);
    try {
      const result = await deleteCurrentUserAccountAndData(account);
      if (!result.ok) {
        if (result.requiresRecentLogin) {
          setAccountError(
            'For your security, please Sign Out and Sign In again, then tap "Delete Entire Account" to complete permanent removal.'
          );
        } else {
          setAccountError(result.error);
        }
        return;
      }
      setConfirmAccountText('');
      onAccountDeleted();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to delete account right now.';
      setAccountError(msg);
    } finally {
      setDeletingAccount(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Privacy, Security & Account Data"
      onClick={(e) => {
        if (e.target === e.currentTarget && !deletingData && !deletingAccount) {
          onClose();
        }
      }}
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-2 sm:p-4 overflow-hidden"
    >
      <div className="w-full max-w-2xl h-full max-h-full sm:h-auto sm:max-h-[92%] rounded-2xl border border-[#1B2D52] bg-[#0B1426] shadow-2xl overflow-hidden flex flex-col">
        {/* Header — always pinned and visible */}
        <div className="px-4 py-2.5 sm:px-5 sm:py-3.5 border-b border-[#1B2D52] bg-[#081020] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-sm sm:text-base font-bold text-white leading-tight truncate">
                Privacy, Security &amp; Account Data
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                AES-256-GCM Encrypted Storage · Minimal Data Collection · Full User Control
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Exit Privacy & Account Data"
            className="px-3 py-1.5 rounded-lg border border-[#FF2800]/65 bg-[#FF2800]/20 hover:bg-[#FF2800]/30 text-xs font-bold text-[#FF8A75] flex items-center gap-1 shrink-0 transition-colors"
          >
            <X className="w-3.5 h-3.5 shrink-0" />
            <span>Exit</span>
          </button>
        </div>

        {/* Scrollable Body — flex-1 min-h-0 guarantees smooth vertical scrolling on mobile landscape & desktop */}
        <div className="modal-scroll-body flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-4 text-xs text-slate-300 leading-relaxed">
          {/* Security & Minimization Summary */}
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 space-y-2">
            <div className="flex items-center gap-1.5 font-semibold text-emerald-300">
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span>Minimal Data Collection &amp; Full AES-256-GCM Encryption</span>
            </div>
            <ul className="list-disc pl-4 space-y-1 text-slate-200">
              <li>
                <strong>Account Only — Zero Unnecessary Info:</strong> We only allow you to create
                and sign into your account (email, manager name, and Friend Code). We never collect
                phone numbers, home addresses, birthdates, GPS location, contacts, camera, or microphone.
              </li>
              <li>
                <strong>End-to-End &amp; Local Encryption:</strong> Your local career saves, private
                cloud vault, and direct friend chat messages are encrypted using{' '}
                <strong>AES-256-GCM</strong>.
              </li>
              <li>
                <strong>Zero Data Selling:</strong> We never sell or broker user data to third-party
                advertisers.
              </li>
            </ul>
            <div className="pt-1 flex flex-wrap gap-2">
              <a
                href={`${import.meta.env.BASE_URL}privacy-policy.html`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 font-semibold transition-colors"
              >
                <span>Open Privacy Policy</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <a
                href={`${import.meta.env.BASE_URL}Club-Legacy-Privacy-Security-Data-Policy.docx`}
                download="Club-Legacy-Privacy-Security-Data-Policy.docx"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/40 text-sky-200 font-semibold transition-colors"
              >
                <span>Download Policy (.docx)</span>
              </a>
            </div>
          </div>

          {/* BUTTON 1: DELETE MY DATA (KEEP ACCOUNT) */}
          <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3.5 space-y-2.5">
            <div className="flex items-center gap-2 font-semibold text-amber-300">
              <Database className="w-4 h-4 shrink-0" />
              <span>Option 1: Delete My Data (Keep Login Account)</span>
            </div>
            <p className="text-amber-100/90">
              Permanently erases all of your encrypted career saves on this device, friend
              connections, block list, and cloud club statistics so you can start completely fresh —
              while keeping your sign-in account active.
            </p>
            <label className="flex items-center gap-2 text-[11px] text-amber-100 cursor-pointer">
              <input
                type="checkbox"
                checked={confirmDataCheck}
                onChange={(e) => {
                  setConfirmDataCheck(e.target.checked);
                  setDataDeletedDone(false);
                }}
                className="rounded border-amber-500/60"
              />
              <span>Yes, erase all my gameplay, social, and saved data</span>
            </label>

            {dataError && (
              <div
                role="alert"
                className="p-2 rounded-lg bg-rose-500/15 border border-rose-500/40 text-rose-200 text-[11px]"
              >
                {dataError}
              </div>
            )}
            {dataDeletedDone && (
              <div className="p-2 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 text-[11px]">
                All gameplay and social data has been permanently erased. Your login account remains active.
              </div>
            )}

            <button
              type="button"
              disabled={!confirmDataCheck || deletingData}
              onClick={() => void handleDeleteDataOnly()}
              className="w-full py-2 px-3 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-bold text-xs transition-colors flex items-center justify-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{deletingData ? 'Erasing All Data...' : 'Delete My Data'}</span>
            </button>
          </div>

          {/* BUTTON 2: DELETE ENTIRE ACCOUNT (PERMANENT) */}
          {!isGuestMode && account ? (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5 space-y-2.5">
              <div className="flex items-center gap-2 font-semibold text-rose-300">
                <UserX className="w-4 h-4 shrink-0" />
                <span>Option 2: Delete Entire Account (Permanent)</span>
              </div>
              <p className="text-rose-100/90">
                Permanently deletes your login credentials ({account.email || account.displayName}),
                Friend Code, encrypted cloud saves, direct messages, and local device saves. This
                action cannot be undone.
              </p>
              <div className="space-y-1">
                <label className="block text-[11px] text-rose-200 font-medium">
                  Type <span className="font-mono font-bold text-white">DELETE</span> to confirm
                  permanent account deletion:
                </label>
                <input
                  type="text"
                  value={confirmAccountText}
                  onChange={(e) => setConfirmAccountText(e.target.value)}
                  placeholder="Type DELETE"
                  className="w-full px-3 py-1.5 rounded-lg bg-[#060B16] border border-rose-500/40 text-xs text-white font-mono focus:outline-none focus:border-rose-400"
                />
              </div>

              {accountError && (
                <div
                  role="alert"
                  className="p-2 rounded-lg bg-rose-500/20 border border-rose-500/50 text-rose-100 text-[11px]"
                >
                  {accountError}
                </div>
              )}

              <button
                type="button"
                disabled={!canConfirmAccountDelete || deletingAccount}
                onClick={() => void handleDeleteEntireAccount()}
                className="w-full py-2 px-3 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold text-xs transition-colors flex items-center justify-center gap-1.5"
              >
                <UserX className="w-3.5 h-3.5" />
                <span>
                  {deletingAccount ? 'Deleting Entire Account...' : 'Delete Entire Account'}
                </span>
              </button>
            </div>
          ) : (
            <div className="rounded-xl border border-[#1B2D52] bg-[#081020] p-3.5 text-slate-300">
              You are currently playing in <strong>Guest Mode</strong>. No personal account
              credentials exist on our servers while in Guest Mode. Use{' '}
              <strong className="text-amber-300">Delete My Data</strong> above to wipe local saves.
            </div>
          )}

          <p className="text-[11px] text-slate-400">
            Privacy or legal inquiries (GDPR / DSA / CCPA): contact{' '}
            <a
              href="mailto:devilz4thewin@gmail.com?subject=Club%20Legacy%20Privacy%20Request"
              className="text-sky-400 hover:text-sky-300 underline"
            >
              devilz4thewin@gmail.com
            </a>
            .
          </p>
        </div>

        {/* Footer — always pinned and visible */}
        <div className="px-4 py-2.5 sm:px-5 sm:py-3 border-t border-[#1B2D52] bg-[#081020] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-3 text-[11px]">
            <a
              href={`${import.meta.env.BASE_URL}privacy-policy.html`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sky-400 hover:text-sky-300 underline font-medium"
            >
              Full Privacy Policy
            </a>
            <a
              href={`${import.meta.env.BASE_URL}Club-Legacy-Privacy-Security-Data-Policy.docx`}
              download="Club-Legacy-Privacy-Security-Data-Policy.docx"
              className="text-emerald-400 hover:text-emerald-300 underline font-medium"
            >
              Download Policy (.docx)
            </a>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg border border-[#FF2800]/65 bg-[#FF2800]/20 hover:bg-[#FF2800]/30 text-xs font-bold text-[#FF8A75] flex items-center gap-1 transition-colors"
          >
            <X className="w-3.5 h-3.5 shrink-0" />
            <span>Exit</span>
          </button>
        </div>
      </div>
    </div>
  );
};
