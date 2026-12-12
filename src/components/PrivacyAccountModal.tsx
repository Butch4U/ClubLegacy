import React, { useState } from 'react';
import { ExternalLink, ShieldCheck, Trash2, X } from 'lucide-react';
import { deleteCurrentUserAccountAndData, SyncedUserAccount } from '../firebase';

interface PrivacyAccountModalProps {
  open: boolean;
  account: SyncedUserAccount | null;
  isGuestMode: boolean;
  onClose: () => void;
  onAccountDeleted: () => void;
  onClearLocalSaves: () => void;
}

export const PrivacyAccountModal: React.FC<PrivacyAccountModalProps> = ({
  open,
  account,
  isGuestMode,
  onClose,
  onAccountDeleted,
  onClearLocalSaves,
}) => {
  const [confirmText, setConfirmText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [clearedLocal, setClearedLocal] = useState(false);

  if (!open) return null;

  const canConfirmDelete = confirmText.trim().toUpperCase() === 'DELETE';

  const handleDeleteAccount = async () => {
    if (!account || !canConfirmDelete || busy) return;
    setBusy(true);
    setError(null);
    const result = await deleteCurrentUserAccountAndData(account);
    setBusy(false);
    if (result.ok) {
      setConfirmText('');
      onAccountDeleted();
      return;
    }
    setError(result.error);
  };

  const handleClearLocal = () => {
    onClearLocalSaves();
    setClearedLocal(true);
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacy-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-[#1B2D52] bg-[#0B1325] text-slate-100 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#1B2D52] flex items-center justify-between gap-3 bg-[#081020]">
          <div className="flex items-center gap-2.5 min-w-0">
            <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
            <div className="min-w-0">
              <h2 id="privacy-modal-title" className="text-base font-bold text-white truncate">
                Privacy &amp; Account Data
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                Club Legacy — Football Manager · Data Minimization &amp; Controls
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close privacy dialog"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#1B2D52] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 overflow-y-auto text-xs leading-relaxed">
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 space-y-2">
            <div className="font-semibold text-emerald-300">What Club Legacy Stores</div>
            <ul className="list-disc pl-4 space-y-1 text-slate-200">
              <li>
                <strong>Account Sign-In:</strong> Email address, display name, unique Friend Code,
                and language preference — stored in your private owner-only account profile.
              </li>
              <li>
                <strong>Gameplay &amp; Social:</strong> Club name, club rating, division standings,
                friend connections, and direct messages (protected by participant-only access rules).
              </li>
              <li>
                <strong>Zero Data Selling:</strong> We never sell personal data or collect GPS
                location, contacts, camera, microphone, or phone numbers.
              </li>
            </ul>
            <div className="pt-1">
              <a
                href="/privacy-policy.html"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 font-semibold transition-colors"
              >
                <span>Open Full Privacy Policy</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          {/* Local Save Management */}
          <div className="rounded-xl border border-[#1B2D52] bg-[#081020] p-3.5 space-y-2">
            <div className="font-semibold text-white">Local Device Career Saves</div>
            <p className="text-slate-300">
              Career saves and audio/language settings are stored locally in your browser storage.
              You can clear local saves from this device at any time.
            </p>
            <div className="flex items-center gap-2 pt-0.5">
              <button
                type="button"
                onClick={handleClearLocal}
                className="px-3 py-1.5 rounded-lg border border-slate-700 hover:border-amber-400/50 bg-[#101C36] hover:bg-amber-500/10 text-amber-200 font-semibold transition-colors"
              >
                Clear Local Saves on This Device
              </button>
              {clearedLocal && (
                <span className="text-[11px] text-emerald-400 font-semibold">Local saves cleared.</span>
              )}
            </div>
          </div>

          {/* Signed-in Account Deletion */}
          {!isGuestMode && account ? (
            <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 p-3.5 space-y-2.5">
              <div className="flex items-center gap-2 font-semibold text-rose-300">
                <Trash2 className="w-4 h-4 shrink-0" />
                <span>Delete Account &amp; Cloud Profile</span>
              </div>
              <p className="text-rose-100/90">
                Permanently deletes your Club Legacy account (<span className="font-mono">{account.email || account.displayName}</span>),
                your private user profile, public manager card, Friend Code, and local saves on this
                device. This action cannot be undone.
              </p>
              <div className="space-y-1.5">
                <label className="block text-[11px] text-slate-300 font-medium">
                  Type <span className="font-mono font-bold text-rose-300">DELETE</span> to confirm:
                </label>
                <input
                  type="text"
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  placeholder="DELETE"
                  autoComplete="off"
                  className="w-full px-3 py-2 rounded-lg bg-[#081020] border border-rose-500/40 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-rose-400"
                />
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-rose-400/50 bg-rose-950/60 px-3 py-2 text-[11px] text-rose-200"
                >
                  {error}
                </div>
              )}

              <button
                type="button"
                disabled={!canConfirmDelete || busy}
                onClick={() => void handleDeleteAccount()}
                className="w-full py-2 px-3 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold text-xs transition-colors flex items-center justify-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{busy ? 'Deleting Account...' : 'Permanently Delete My Account & Data'}</span>
              </button>
            </div>
          ) : (
            <div className="rounded-xl border border-[#1B2D52] bg-[#081020] p-3.5 text-slate-300">
              You are currently playing in <strong>Guest Mode</strong>. No personal account data is
              stored on our servers while in Guest Mode.
            </div>
          )}

          <p className="text-[11px] text-slate-400">
            Need help with a privacy or data deletion request? Contact our developer at{' '}
            <a
              href="mailto:devilz4thewin@gmail.com?subject=Club%20Legacy%20Privacy%20Request"
              className="text-sky-400 hover:text-sky-300 underline"
            >
              devilz4thewin@gmail.com
            </a>
            .
          </p>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-[#1B2D52] bg-[#081020] flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-3 text-[11px]">
            <a
              href="/privacy-policy.html"
              target="_blank"
              rel="noopener noreferrer"
              className="text-sky-400 hover:text-sky-300 underline font-medium"
            >
              Full Privacy Policy
            </a>
            <a
              href="/Club-Legacy-Privacy-Security-Data-Policy.docx"
              download="Club-Legacy-Privacy-Security-Data-Policy.docx"
              className="text-emerald-400 hover:text-emerald-300 underline font-medium"
            >
              Download Policy (.docx)
            </a>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg border border-[#1B2D52] text-xs font-semibold text-slate-200 hover:bg-[#101C36] transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
