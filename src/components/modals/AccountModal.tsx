import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  Cloud,
  CloudOff,
  LogOut,
  Mail,
  RefreshCw,
  ShieldCheck,
  User as UserIcon,
  X,
} from 'lucide-react';
import type { AuthUser, SyncState } from '../../types/card';
import { formatRelativeTime } from '../../utils/dateUtils';

interface AccountModalProps {
  user: AuthUser | null;
  isSupabaseConfigured: boolean;
  syncState: SyncState;
  totalCards: number;
  onClose: () => void;
  onSignInWithGoogle: () => Promise<{ error?: string }>;
  onSignInWithEmail: (
    email: string,
    password: string
  ) => Promise<{ error?: string }>;
  onSignUpWithEmail: (
    email: string,
    password: string,
    fullName: string
  ) => Promise<{ error?: string; needsConfirmation?: boolean }>;
  onSignOut: () => Promise<void>;
  onSyncNow: () => Promise<void>;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

export function AccountModal({
  user,
  isSupabaseConfigured,
  syncState,
  totalCards,
  onClose,
  onSignInWithGoogle,
  onSignInWithEmail,
  onSignUpWithEmail,
  onSignOut,
  onSyncNow,
  onNotify,
}: AccountModalProps) {
  const [authTab, setAuthTab] = useState<'signin' | 'signup'>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleGoogle = async () => {
    setErrorMsg(null);
    setBusy(true);
    const res = await onSignInWithGoogle();
    if (res.error) {
      setErrorMsg(res.error);
      setBusy(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    if (!email.trim() || password.length < 6) {
      setErrorMsg('Enter a valid email and a password of at least 6 characters.');
      return;
    }

    setBusy(true);
    try {
      if (authTab === 'signin') {
        const res = await onSignInWithEmail(email, password);
        if (res.error) {
          setErrorMsg(res.error);
        } else {
          onNotify('Signed in. Syncing your wall...', 'success');
          onClose();
        }
      } else {
        const res = await onSignUpWithEmail(email, password, fullName);
        if (res.error) {
          setErrorMsg(res.error);
        } else if (res.needsConfirmation) {
          setInfoMsg(
            'Account created! Check your inbox to confirm your email address, then sign in.'
          );
        } else {
          onNotify('Account created & signed in!', 'success');
          onClose();
        }
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', stiffness: 360, damping: 32 }}
        onClick={(e) => e.stopPropagation()}
        className="pb-safe flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border border-[#2D2D25] bg-[#12120F] shadow-[6px_6px_0px_#000] sm:rounded-3xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#22221B] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 overflow-hidden rounded-lg border border-black bg-[#FFDD3E]">
              <img
                src="/brand-icon.png"
                alt="Your Space"
                className="h-full w-full object-cover"
              />
            </div>
            <h2 className="text-base font-black tracking-tight text-[#FAF7EB]">
              {user ? 'Your Account' : 'Sign In & Cloud Sync'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account modal"
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#2B2B22] bg-[#181813] text-zinc-400 hover:text-[#FFDD3E]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="thin-scrollbar flex-1 space-y-4 overflow-y-auto p-5">
          {user ? (
            <>
              {/* Profile Card */}
              <div className="flex items-center gap-3.5 rounded-2xl border border-[#2A2A22] bg-[#161612] p-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 border-black bg-[#FFDD3E] text-base font-black text-black">
                  {user.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt={user.displayName}
                      className="h-full w-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    user.displayName.slice(0, 2).toUpperCase()
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-black text-[#FAF7EB]">
                    {user.displayName}
                  </p>
                  <p className="truncate text-xs text-zinc-400">
                    {user.email ?? 'Authenticated User'}
                  </p>
                  <span className="mt-1 inline-block rounded-md bg-[#22221B] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#FDD34D]">
                    {user.provider === 'google' ? 'Google Account' : 'Email Account'}
                  </span>
                </div>
              </div>

              {/* Sync Status Card */}
              <div className="rounded-2xl border border-[#2A2A22] bg-[#161612] p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#FAF7EB]">
                    {syncState.status === 'offline' ? (
                      <CloudOff className="h-4 w-4 text-[#FF7849]" />
                    ) : (
                      <Cloud className="h-4 w-4 text-[#FFDD3E]" />
                    )}
                    <span>
                      {syncState.status === 'syncing'
                        ? 'Syncing with Supabase...'
                        : syncState.status === 'offline'
                        ? 'Offline — Saved Locally'
                        : syncState.status === 'error'
                        ? 'Sync Error'
                        : 'Cloud Sync Active'}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-zinc-400">
                    {totalCards} cards
                  </span>
                </div>

                <p className="mt-1.5 text-[11.5px] leading-relaxed text-zinc-400">
                  {syncState.lastSyncedAt
                    ? `Last synced ${formatRelativeTime(syncState.lastSyncedAt)}.`
                    : 'Local IndexedDB stays active offline; changes sync automatically when online.'}
                  {syncState.pendingCount > 0 &&
                    ` (${syncState.pendingCount} pending local changes)`}
                </p>

                {syncState.errorMessage && (
                  <p className="mt-2 rounded-lg bg-[#FF7849]/15 px-2.5 py-1.5 text-[11px] text-[#FF7849]">
                    {syncState.errorMessage}
                  </p>
                )}

                <button
                  type="button"
                  disabled={syncState.status === 'syncing'}
                  onClick={() => void onSyncNow()}
                  className="btn-block-yellow mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-xl text-xs disabled:opacity-50"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${
                      syncState.status === 'syncing' ? 'animate-spin' : ''
                    }`}
                  />
                  {syncState.status === 'syncing' ? 'Syncing...' : 'Sync Now'}
                </button>
              </div>

              <div className="flex items-center gap-2 rounded-xl bg-[#0B0B09] p-3 text-[11px] text-zinc-400 border border-[#22221B]">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#FFDD3E]" />
                <span>
                  Encrypted in transit (TLS) and protected at rest via Supabase
                  Row Level Security.
                </span>
              </div>

              <button
                type="button"
                onClick={async () => {
                  await onSignOut();
                  onNotify('Signed out. Local cards remain on this device.', 'info');
                  onClose();
                }}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#2D2D25] bg-[#161612] text-xs font-bold text-zinc-300 transition hover:border-[#FF7849] hover:text-[#FF7849]"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </>
          ) : (
            <>
              <div className="rounded-2xl border border-[#282820] bg-[#161612] p-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FFDD3E]/15 text-[#FFDD3E]">
                    <UserIcon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[#FAF7EB]">
                      Currently in Guest Mode
                    </p>
                    <p className="mt-0.5 text-[11.5px] leading-relaxed text-zinc-400">
                      Your {totalCards} card{totalCards === 1 ? '' : 's'} are
                      saved locally in IndexedDB. Sign in anytime to back up and
                      sync across devices.
                    </p>
                  </div>
                </div>
              </div>

              {!isSupabaseConfigured && (
                <div className="rounded-xl border border-[#FFDD3E]/30 bg-[#FFDD3E]/10 p-3 text-[11.5px] leading-relaxed text-[#FDD34D]">
                  <strong>Supabase Setup Needed:</strong> Add{' '}
                  <code className="rounded bg-black/50 px-1 py-0.5">
                    VITE_SUPABASE_URL
                  </code>{' '}
                  and{' '}
                  <code className="rounded bg-black/50 px-1 py-0.5">
                    VITE_SUPABASE_ANON_KEY
                  </code>{' '}
                  in <code className="rounded bg-black/50 px-1 py-0.5">.env</code>{' '}
                  to activate cloud sign-in and sync.
                </div>
              )}

              {/* Google OAuth Button */}
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleGoogle()}
                className="flex h-11 w-full items-center justify-center gap-2.5 rounded-xl border-2 border-black bg-white text-xs font-black text-black shadow-[3px_3px_0px_#000] transition hover:bg-zinc-100 active:translate-x-[1px] active:translate-y-[1px] active:shadow-none disabled:opacity-50"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
                Continue with Google
              </button>

              <div className="flex items-center gap-3 text-[10px] font-bold uppercase tracking-widest text-zinc-500">
                <span className="h-px flex-1 bg-[#26261E]" />
                <span>or email</span>
                <span className="h-px flex-1 bg-[#26261E]" />
              </div>

              {/* Email + Password Tabs */}
              <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#0B0B09] p-1 border border-[#24241D]">
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('signin');
                    setErrorMsg(null);
                  }}
                  className={`h-8 rounded-lg text-xs font-bold transition ${
                    authTab === 'signin'
                      ? 'bg-[#FFDD3E] text-black'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('signup');
                    setErrorMsg(null);
                  }}
                  className={`h-8 rounded-lg text-xs font-bold transition ${
                    authTab === 'signup'
                      ? 'bg-[#FFDD3E] text-black'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  Create Account
                </button>
              </div>

              <form onSubmit={handleEmailSubmit} className="space-y-2.5">
                {authTab === 'signup' && (
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Display name"
                    className="h-10 w-full rounded-xl border border-[#2B2B22] bg-[#0B0B09] px-3.5 text-xs text-[#FAF7EB] placeholder-zinc-500 outline-none focus:border-[#FFDD3E]"
                  />
                )}
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email address"
                  required
                  className="h-10 w-full rounded-xl border border-[#2B2B22] bg-[#0B0B09] px-3.5 text-xs text-[#FAF7EB] placeholder-zinc-500 outline-none focus:border-[#FFDD3E]"
                />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password (min 6 characters)"
                  required
                  className="h-10 w-full rounded-xl border border-[#2B2B22] bg-[#0B0B09] px-3.5 text-xs text-[#FAF7EB] placeholder-zinc-500 outline-none focus:border-[#FFDD3E]"
                />

                {errorMsg && (
                  <p className="text-xs font-semibold text-[#FF7849]">
                    {errorMsg}
                  </p>
                )}
                {infoMsg && (
                  <p className="flex items-start gap-1.5 text-xs font-semibold text-emerald-400">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{infoMsg}</span>
                  </p>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="btn-block-yellow flex h-11 w-full items-center justify-center gap-2 rounded-xl text-xs disabled:opacity-50"
                >
                  <Mail className="h-3.5 w-3.5" />
                  {busy
                    ? 'Please wait...'
                    : authTab === 'signin'
                    ? 'Sign In with Email'
                    : 'Create Account'}
                </button>
              </form>

              <button
                type="button"
                onClick={onClose}
                className="w-full py-1.5 text-center text-xs font-semibold text-zinc-400 hover:text-[#FFDD3E]"
              >
                Continue as Guest (local-only)
              </button>
            </>
          )}
        </div>
      </motion.div>
    </div>
  );
}
