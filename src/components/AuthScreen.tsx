import React, { useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
  type User,
} from 'firebase/auth';
import { Gamepad2, Gift, Globe, Lock, LogOut, Mail, Maximize2, Minimize2, Play, ShieldCheck, UserPlus } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { ASSETS } from '../data/assets';
import {
  auth,
  authPersistenceReady,
  completePendingRedirectSignIn,
  googleProvider,
  LoginProviderTag,
} from '../firebase';
import { detectActiveWebPortal } from '../services/webGamePortals';
import { validateManagerName } from '../utils/contentFilter';
import { GameLogo } from './GameLogo';
import { MusicControlWidget } from './MusicControlWidget';
import { OfflineIndicator, PWAInstallButton } from './PWAInstallButton';

interface AuthScreenProps {
  onProviderSelected: (tag: LoginProviderTag) => void;
  onAuthSuccess?: (user: User) => void;
  onGuestMode: () => void;
  pendingReferralCode?: string | null;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  onProviderSelected,
  onAuthSuccess,
  onGuestMode,
  pendingReferralCode,
  isFullscreen = false,
  onToggleFullscreen,
}) => {
  const { langCode, setLanguage, allLanguages, t } = useLanguage();
  const [mode, setMode] = useState<'login' | 'register' | 'reset'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [managerName, setManagerName] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const showGameJoltWidget = (() => {
    if (typeof window === 'undefined') return false;
    if (detectActiveWebPortal() !== 'standalone') return false;
    try {
      const host = (window.location.hostname || '').toLowerCase();
      const ref = (document.referrer || '').toLowerCase();
      if (
        host.includes('gamejolt') ||
        host.includes('itch.zone') ||
        host.includes('itch.io') ||
        ref.includes('gamejolt') ||
        ref.includes('itch.io')
      ) {
        return false;
      }
    } catch {
      return false;
    }
    return true;
  })();

  const mapAuthError = (err: unknown): string => {
    const code = (err as { code?: string })?.code ?? '';
    if (code === 'auth/operation-not-allowed') {
      return 'Email/Password sign-in is not enabled yet in Firebase Console (Authentication → Sign-in method → Email/Password). You can sign in right now with Google / Gmail or Google Play Games!';
    }
    if (
      code === 'auth/invalid-credential' ||
      code === 'auth/wrong-password' ||
      code === 'auth/user-not-found'
    ) {
      return 'Invalid email or password. Please double-check your credentials, reset your password, or create a new account.';
    }
    if (code === 'auth/invalid-email') {
      return 'Please enter a valid email address.';
    }
    if (code === 'auth/email-already-in-use') {
      return 'This email already has an account. Switch to Email Sign In.';
    }
    if (code === 'auth/weak-password') {
      return 'Password must be at least 6 characters long.';
    }
    if (code === 'auth/popup-closed-by-user') {
      return 'Sign-in window was closed before completing. Please try again.';
    }
    if (code === 'auth/cancelled-popup-request') {
      return 'Another sign-in window was already open. Please click Sign In again.';
    }
    if (code === 'auth/popup-blocked') {
      return 'Popup was blocked by your browser. Please allow popups for this site, open the app directly in a browser tab, or use Email Sign In below.';
    }
    if (code === 'auth/unauthorized-domain') {
      const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
      return `Google Sign-In is not enabled on "${host}" yet. Use Email & Password below (works everywhere) or add "${host}" to Firebase Authentication → Authorized domains.`;
    }
    if (code === 'auth/network-request-failed') {
      return 'Network connection error while contacting authentication servers. Please check your internet connection and retry.';
    }
    if (code === 'auth/too-many-requests') {
      return 'Too many sign-in attempts. Please wait a minute and try again.';
    }
    if (code === 'auth/user-disabled') {
      return 'This account has been disabled. Contact support if you believe this is an error.';
    }
    return err instanceof Error ? err.message : 'Authentication failed. Please try again.';
  };

  // Surface any error returned from a Google redirect sign-in attempt
  useEffect(() => {
    let active = true;
    void completePendingRedirectSignIn().then(({ error: redirectErr }) => {
      if (active && redirectErr) {
        setError(mapAuthError(redirectErr));
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Safety guard: never allow a hung popup promise to leave buttons stuck on "..."
  useEffect(() => {
    if (!busy) return;
    const timeoutId = window.setTimeout(() => {
      setBusy(null);
      setError(
        'Sign-in timed out without completing. Please allow popups or try signing in with Email / Password.'
      );
    }, 30_000);
    return () => window.clearTimeout(timeoutId);
  }, [busy]);

  const handleGoogleLogin = async (tag: 'google' | 'google_play') => {
    setError(null);
    setInfoMsg(null);
    setBusy(tag);
    onProviderSelected(tag);
    try {
      // Call signInWithPopup synchronously inside the user click stack so mobile/desktop browsers preserve user gesture activation
      const cred = await signInWithPopup(auth, googleProvider);
      if (cred?.user) {
        onAuthSuccess?.(cred.user);
      }
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/popup-blocked') {
        setError(
          'Your browser blocked the Google sign-in window. Please allow popups for this site and tap Sign In again, or sign in with Email / Password below.'
        );
      } else {
        setError(mapAuthError(err));
      }
    } finally {
      setBusy(null);
    }
  };

  const handlePasswordReset = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError(null);
    setInfoMsg(null);
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Enter the email address connected to your account to receive a reset link.');
      return;
    }
    setBusy('reset');
    try {
      await sendPasswordResetEmail(auth, trimmedEmail);
      setInfoMsg(
        `Reset link sent to ${trimmedEmail}! Open the email (check Spam/Promotions if needed) and choose a new password in seconds.`
      );
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setBusy(null);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@') || password.length < 6) {
      setError('Enter a valid email and a password of at least 6 characters.');
      return;
    }

    setBusy('email');
    try {
      await authPersistenceReady;
      onProviderSelected('email');
      if (mode === 'register') {
        const cleanName = managerName.trim() || trimmedEmail.split('@')[0];
        const nameCheck = validateManagerName(cleanName);
        if (!nameCheck.ok) {
          setError(nameCheck.error ?? 'Manager name is not allowed.');
          setBusy(null);
          return;
        }
        const cred = await createUserWithEmailAndPassword(auth, trimmedEmail, password);
        await updateProfile(cred.user, { displayName: cleanName.slice(0, 28) });
        await cred.user.reload().catch(() => {});
        onAuthSuccess?.(cred.user);
      } else {
        const cred = await signInWithEmailAndPassword(auth, trimmedEmail, password);
        if (cred?.user) {
          onAuthSuccess?.(cred.user);
        }
      }
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="min-h-full w-full bg-[#060B16] text-slate-100 flex flex-col">
      {/* Top Language & Brand Strip (flex-wrap so buttons never overlap on small screens) */}
      <header className="min-h-12 px-3 sm:px-6 py-1.5 border-b border-[#1B2D52] bg-[#091224]/95 flex flex-wrap items-center justify-between gap-2 sm:gap-4 shrink-0">
        <div className="flex items-center gap-2.5 shrink-0">
          <GameLogo size={34} className="rounded-lg shadow-sm ring-1 ring-white/10 shrink-0" />
          <span className="font-display text-lg sm:text-xl font-bold tracking-wide text-white whitespace-nowrap">
            CLUB LEGACY
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2">
          <PWAInstallButton />
          <OfflineIndicator />
          <MusicControlWidget compact />
          <label className="flex items-center gap-1.5 text-xs text-slate-300 shrink-0">
            <Globe className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
            <select
              aria-label="Language"
              value={langCode}
              onChange={(e) => setLanguage(e.target.value)}
              className="bg-[#0D1629] border border-[#1B2D52] rounded-md px-2 py-1 text-xs text-slate-100 focus:outline-none focus:border-[#0088FF] max-w-[140px] sm:max-w-[200px]"
            >
              {allLanguages.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.flag} {lang.nativeName} ({lang.name})
                </option>
              ))}
            </select>
          </label>
          {onToggleFullscreen && (
            <button
              type="button"
              onClick={onToggleFullscreen}
              title={isFullscreen ? 'Exit Full Screen' : 'Enter Full Screen'}
              className="px-2 py-1.5 rounded-md border border-[#1B2D52] bg-[#0D1629] text-slate-300 hover:text-white hover:border-[#0088FF] text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
            >
              {isFullscreen ? (
                <Minimize2 className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5 shrink-0" />
              )}
              <span className="hidden md:inline">{isFullscreen ? 'Windowed' : 'Full Screen'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (mode !== 'login') {
                setMode('login');
                setError(null);
                setInfoMsg(null);
                return;
              }
              if (document.fullscreenElement && document.exitFullscreen) {
                void document.exitFullscreen().catch(() => {});
                setInfoMsg('Exited full screen mode.');
                return;
              }
              setInfoMsg('You can safely close this browser tab or app window to exit Club Legacy.');
            }}
            title="Exit"
            className="px-2.5 py-1.5 rounded-md border border-[#FF2800]/55 bg-[#FF2800]/15 hover:bg-[#FF2800]/25 text-[#FF7A63] text-[11px] font-bold flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            <span>Exit</span>
          </button>
        </div>
      </header>

      {/* Main Landscape Split Auth Canvas */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0">
        {/* Left Stadium Atmosphere Panel */}
        <div className="hidden lg:flex lg:col-span-6 relative overflow-hidden border-r border-[#1B2D52] flex-col justify-between p-8">
          <img
            src={ASSETS.stadiumHero}
            alt="Club Legacy floodlit stadium"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-45"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#060B16] via-[#060B16]/75 to-[#0088FF]/20" />

          <div className="relative z-10 flex items-center gap-2 text-xs font-mono text-[#38BDF8]">
            <ShieldCheck className="w-4 h-4 text-[#FF5733]" />
            <span>87 LANGUAGES · LIVE FRIENDS CHAT · 24/7 SUPPORT</span>
          </div>

          <div className="relative z-10 space-y-4 max-w-md">
            <div className="flex items-center gap-3.5">
              <GameLogo size={76} className="rounded-2xl shadow-lg ring-1 ring-white/15" />
              <div>
                <div className="font-display text-2xl font-bold tracking-wider text-white leading-none">
                  CLUB LEGACY
                </div>
                <div className="text-xs font-mono text-[#38BDF8] mt-1">
                  FOOTBALL MANAGER
                </div>
              </div>
            </div>
            <h1 className="font-display text-5xl font-bold text-white leading-[0.95] tracking-tight">
              BUILD YOUR CLUB LEGACY.
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">{t.appSubtitle}</p>
            <div className="grid grid-cols-3 gap-2.5 pt-2">
              <div className="rounded-lg border border-[#0088FF]/40 bg-[#091224]/90 p-2.5">
                <div className="font-display text-xl font-bold text-[#38BDF8]">1-MONTH</div>
                <div className="text-[11px] text-slate-400">Balanced Competitive Leagues</div>
              </div>
              <div className="rounded-lg border border-[#FF2800]/45 bg-[#091224]/90 p-2.5">
                <div className="font-display text-xl font-bold text-[#FF5733]">REAL-TIME</div>
                <div className="text-[11px] text-slate-400">Friend List &amp; Live Chat</div>
              </div>
              <div className="rounded-lg border border-[#0088FF]/40 bg-[#091224]/90 p-2.5">
                <div className="font-display text-xl font-bold text-white">87 LANGS</div>
                <div className="text-[11px] text-slate-400">24/7 Live Support Desk</div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Sign-In & Registration Card */}
        <div className="lg:col-span-6 min-h-0 overflow-y-auto modal-scroll-body flex flex-col p-4 sm:p-6">
          <div className="w-full max-w-md mx-auto my-auto rounded-xl border border-[#1B2D52] bg-[#0D1629] p-5 sm:p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3.5">
              <GameLogo size={56} className="rounded-xl shadow-md ring-1 ring-white/10" />
              <div className="min-w-0">
                <h2 className="font-display text-3xl font-bold text-white leading-tight">
                  {t.signInTitle}
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">{t.signInSubtitle}</p>
              </div>
            </div>

            {/* One-Tap OAuth Providers: Google/Gmail & Google Play Games */}
            <div className="space-y-2.5">
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => handleGoogleLogin('google')}
                className="w-full py-2.5 px-4 rounded-lg bg-white text-slate-900 hover:bg-slate-100 disabled:opacity-60 font-semibold text-xs sm:text-sm flex items-center justify-center gap-2.5 transition-colors"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                  <path
                    fill="#4285F4"
                    d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                </svg>
                <span>{busy === 'google' ? 'Signing in...' : t.googleGmailBtn}</span>
              </button>

              <button
                type="button"
                disabled={busy !== null}
                onClick={() => handleGoogleLogin('google_play')}
                className="w-full py-2.5 px-4 rounded-lg bg-[#0088FF] hover:bg-[#1A9BFF] text-white disabled:opacity-60 font-semibold text-xs sm:text-sm flex items-center justify-center gap-2.5 transition-colors"
              >
                <Gamepad2 className="w-4 h-4 shrink-0" />
                <span>{busy === 'google_play' ? 'Signing in...' : t.googlePlayBtn}</span>
              </button>
            </div>

            <div className="flex items-center gap-3">
              <div className="h-px flex-1 bg-slate-800" />
              <span className="text-[11px] font-mono text-slate-500 uppercase">OR</span>
              <div className="h-px flex-1 bg-slate-800" />
            </div>

            {/* Email Sign-In / Create Account Tabs */}
            <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#0B1117] border border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                  setInfoMsg(null);
                }}
                className={`py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  mode === 'login' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {t.emailTab}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError(null);
                  setInfoMsg(null);
                }}
                className={`py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  mode === 'register' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {t.registerTab}
              </button>
            </div>

            {mode === 'reset' ? (
              <form onSubmit={(e) => void handlePasswordReset(e)} className="space-y-3">
                <div className="rounded-lg border border-[#0088FF]/35 bg-[#0088FF]/10 p-3 space-y-1">
                  <div className="text-xs font-semibold text-white">Simple Password Recovery</div>
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    Enter your account email and we will send a 1-click reset link right away. If you
                    registered with Google, simply tap &ldquo;Continue with Google&rdquo; above — no
                    password needed.
                  </p>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-300 mb-1">
                    {t.emailLabel}
                  </label>
                  <div className="relative">
                    <Mail className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="manager@clublegacy.com"
                      className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#0B1117] border border-slate-700 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200 leading-relaxed"
                  >
                    {error}
                  </div>
                )}

                {infoMsg && (
                  <div
                    role="status"
                    className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200 leading-relaxed"
                  >
                    {infoMsg}
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={() => {
                      setMode('login');
                      setError(null);
                      setInfoMsg(null);
                    }}
                    className="px-3.5 py-2.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-slate-200 transition-colors"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={busy !== null}
                    className="flex-1 py-2.5 px-4 rounded-lg bg-[#0088FF] hover:bg-[#1A9BFF] text-white disabled:opacity-50 font-bold text-xs sm:text-sm transition-colors"
                  >
                    {busy === 'reset' ? 'Sending link...' : 'Send Recovery Link'}
                  </button>
                </div>
              </form>
            ) : (
            <form onSubmit={handleEmailSubmit} className="space-y-3">
              {mode === 'register' && (
                <div>
                  <label className="block text-[11px] font-medium text-slate-300 mb-1">
                    {t.managerNameLabel}
                  </label>
                  <div className="relative">
                    <UserPlus className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={managerName}
                      onChange={(e) => setManagerName(e.target.value)}
                      placeholder="Coach Alex"
                      maxLength={60}
                      className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#0B1117] border border-slate-700 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-[11px] font-medium text-slate-300 mb-1">
                  {t.emailLabel}
                </label>
                <div className="relative">
                  <Mail className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="manager@clublegacy.com"
                    className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#0B1117] border border-slate-700 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-[11px] font-medium text-slate-300">
                    {t.passwordLabel}
                  </label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      disabled={busy !== null}
                      onClick={() => {
                        setMode('reset');
                        setError(null);
                        setInfoMsg(null);
                      }}
                      className="text-[11px] text-[#38BDF8] hover:underline disabled:opacity-50"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#0B1117] border border-slate-700 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200 leading-relaxed"
                >
                  {error}
                </div>
              )}

              {infoMsg && (
                <div
                  role="status"
                  className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200 leading-relaxed"
                >
                  {infoMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={busy !== null}
                className="w-full py-2.5 px-4 rounded-lg bg-[#FF2800] hover:bg-[#FF3D1A] text-white disabled:opacity-50 font-bold text-xs sm:text-sm transition-colors"
              >
                {busy === 'email'
                  ? 'Please wait...'
                  : mode === 'register'
                  ? t.createAccountAction
                  : t.signInAction}
              </button>
            </form>
            )}

            {/* Referral Welcome Notice when arriving via Invite Link */}
            {pendingReferralCode && (
              <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200 flex items-start gap-2">
                <Gift className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                <div>
                  Friend invite code <strong className="font-mono text-white">{pendingReferralCode}</strong>{' '}
                  detected! Sign in or register to unlock your <strong>+€1.5M &amp; +3 Boosts</strong> welcome bonus.
                </div>
              </div>
            )}

            {/* Strict Data Privacy & Minimization Notice */}
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-[11px] text-emerald-100/90 flex items-start gap-2 leading-relaxed">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>
                <strong className="text-emerald-300">Privacy Guarantee:</strong> Your sign-in details are
                protected and used <strong>solely to create and secure your account</strong>. We never
                store unnecessary personal data.{' '}
                <a
                  href={`${import.meta.env.BASE_URL}privacy-policy.html`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline text-emerald-300 hover:text-white font-semibold whitespace-nowrap"
                >
                  Read Privacy Policy
                </a>
              </span>
            </div>

            {/* Guest Test Mode (No Registration Required — Chat Locked) */}
            <div className="pt-2 border-t border-[#1B2D52] space-y-1.5">
              <button
                type="button"
                onClick={onGuestMode}
                className="w-full py-2.5 px-3 rounded-lg border border-[#0088FF]/45 bg-[#0088FF]/10 hover:bg-[#0088FF]/20 text-[#38BDF8] text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <Play className="w-3.5 h-3.5 shrink-0" />
                <span>Test Game Without Registering (Guest Mode)</span>
              </button>
              <p className="text-[10px] text-slate-400 text-center leading-snug">
                Play the full football manager locally with zero sign-up. Live Chat &amp; Friend features
                are disabled in Guest Mode until you create an account.
              </p>
            </div>

            {/* Official Game Jolt Package Widget (Standalone Web Only) */}
            {showGameJoltWidget && (
              <div className="pt-2 border-t border-[#1B2D52] space-y-1.5">
                <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400 text-center">
                  Also Available on Game Jolt
                </div>
                <div className="w-full flex justify-center overflow-hidden rounded-lg border border-[#1B2D52] bg-[#0B1117]">
                  <iframe
                    title="Club Legacy on Game Jolt"
                    src="https://widgets.gamejolt.com/package/v1?key=DPLeTDky"
                    frameBorder={0}
                    loading="lazy"
                    width={500}
                    height={245}
                    className="w-full max-w-[500px] h-[245px] border-0"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
