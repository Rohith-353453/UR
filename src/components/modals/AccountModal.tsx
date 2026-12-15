import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  ChevronRight,
  Cloud,
  CloudOff,
  FileText,
  Grid,
  LogOut,
  Mail,
  Moon,
  Pencil,
  Settings,
  ShieldCheck,
  Smartphone,
  Sun,
  User as UserIcon,
  X,
} from 'lucide-react';
import type { AuthUser, SyncState } from '../../types/card';
import { formatRelativeTime } from '../../utils/dateUtils';
import type { WallThemeMode } from '../WallCardFrame';
import { GlassPillTabs } from '../common/GlassPillTabs';
import { GlassActionButton } from '../liquid-glass';

interface AccountModalProps {
  user: AuthUser | null;
  wallTheme: WallThemeMode;
  isSupabaseConfigured: boolean;
  syncState: SyncState;
  totalCards: number;
  onClose: () => void;
  onChangeWallTheme: (theme: WallThemeMode) => void;
  onOpenSettings: () => void;
  onOpenCustomizeNav: () => void;
  onOpenWidgetsPreview: () => void;
  onTidyWall: () => void;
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
  wallTheme,
  isSupabaseConfigured,
  syncState,
  totalCards,
  onClose,
  onChangeWallTheme,
  onOpenSettings,
  onOpenCustomizeNav,
  onOpenWidgetsPreview,
  onTidyWall,
  onSignInWithGoogle,
  onSignInWithEmail,
  onSignUpWithEmail,
  onSignOut,
  onSyncNow,
  onNotify,
}: AccountModalProps) {
  const [showEmailForm, setShowEmailForm] = useState(false);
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
        className="pb-safe flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border border-ui-border-strong bg-ui-card shadow-[6px_6px_0px_#000] sm:rounded-3xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-ui-border px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 overflow-hidden rounded-lg border border-black bg-[#FFDD3E]">
              <img
                src="/brand-icon.png"
                alt="Your Space"
                className="h-full w-full object-cover"
              />
            </div>
            <div>
              <h2 className="text-base font-black tracking-tight text-ui-text">
                {user ? user.displayName : 'Your Space Menu'}
              </h2>
              <p className="text-[11px] text-ui-muted">
                {user
                  ? user.email ?? 'Signed in · Cloud sync enabled'
                  : `Guest Mode · ${totalCards} local card${totalCards === 1 ? '' : 's'}`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account hub"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-ui-border bg-ui-inset text-ui-muted hover:text-ui-text"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="thin-scrollbar flex-1 space-y-4 overflow-y-auto p-5">
          {/* 1. Profile / Auth Status Card */}
          {user ? (
            <div className="space-y-3 rounded-2xl border border-ui-border bg-ui-inset p-4">
              <div className="flex items-center gap-3.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-black bg-[#FFDD3E] text-base font-black text-black">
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
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-black text-ui-text">
                      {user.displayName}
                    </p>
                    <span className="shrink-0 rounded-full border border-ui-border-strong bg-ui-card px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-ui-text">
                      {user.provider === 'google' ? 'Google' : 'Email'}
                    </span>
                  </div>
                  <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-ui-muted">
                    {syncState.status === 'offline' ? (
                      <CloudOff className="h-3.5 w-3.5 text-[#FF7849]" />
                    ) : (
                      <Cloud className="h-3.5 w-3.5 text-[#D9B418]" />
                    )}
                    <span>
                      {syncState.status === 'syncing'
                        ? 'Syncing with Supabase...'
                        : syncState.status === 'offline'
                        ? 'Offline — saved locally'
                        : syncState.lastSyncedAt
                        ? `Synced ${formatRelativeTime(syncState.lastSyncedAt)}`
                        : 'Cloud Sync Active'}
                    </span>
                  </p>
                </div>
              </div>

              {syncState.errorMessage && (
                <p className="rounded-lg bg-[#FF7849]/15 px-2.5 py-1.5 text-[11px] text-[#FF7849]">
                  {syncState.errorMessage}
                </p>
              )}

              <GlassActionButton
                material="tinted"
                size="md"
                pendingLabel="Syncing"
                successLabel="Synced"
                resetAfter={1800}
                onAction={onSyncNow}
                className="w-full justify-center border-2 border-black bg-[#FFDD3E] font-black text-black"
              >
                Sync Now ({totalCards} cards)
              </GlassActionButton>
            </div>
          ) : (
            <div className="space-y-3 rounded-2xl border border-ui-border bg-ui-inset p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-black bg-[#FFDD3E] text-black">
                  <UserIcon className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-black text-ui-text">
                    Guest Mode · Local-First
                  </p>
                  <p className="text-[11px] leading-snug text-ui-muted">
                    Sign in to back up & sync across phone and desktop.
                  </p>
                </div>
              </div>

              {!isSupabaseConfigured && (
                <p className="rounded-xl border border-amber-500/40 bg-[#FFDD3E]/15 p-2.5 text-[11px] leading-relaxed text-ui-text">
                  <strong>Supabase Setup Needed:</strong> Add{' '}
                  <code>VITE_SUPABASE_URL</code> and{' '}
                  <code>VITE_SUPABASE_ANON_KEY</code> in <code>.env</code> for
                  cloud sync.
                </p>
              )}

              <div className="flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleGoogle()}
                  className="flex h-10 flex-1 items-center justify-center gap-2 rounded-full border-2 border-black bg-white px-4 text-xs font-black text-black shadow-[2px_2px_0px_#000] transition hover:bg-zinc-100 disabled:opacity-50"
                >
                  <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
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
                  <span>Google Sign In</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowEmailForm((v) => !v)}
                  className="flex h-10 items-center justify-center gap-1.5 rounded-full border border-ui-border-strong bg-ui-card px-4 text-xs font-bold text-ui-text transition hover:border-black"
                >
                  <Mail className="h-3.5 w-3.5 text-[#D9B418]" />
                  <span>{showEmailForm ? 'Hide Email' : 'Email'}</span>
                </button>
              </div>

              {showEmailForm && (
                <div className="space-y-3 border-t border-ui-border pt-3">
                  <GlassPillTabs
                    ariaLabel="Authentication mode"
                    fullWidth
                    size="sm"
                    value={authTab}
                    onChange={(next) => {
                      setAuthTab(next);
                      setErrorMsg(null);
                    }}
                    options={[
                      { value: 'signin', label: 'Sign In' },
                      { value: 'signup', label: 'Create Account' },
                    ]}
                  />

                  <form onSubmit={handleEmailSubmit} className="space-y-2.5">
                    {authTab === 'signup' && (
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Display name"
                        className="h-10 w-full rounded-full border border-ui-border-strong bg-ui-card px-4 text-xs text-ui-text placeholder:text-ui-subtle outline-none focus:border-[#FFDD3E]"
                      />
                    )}
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Email address"
                      required
                      className="h-10 w-full rounded-full border border-ui-border-strong bg-ui-card px-4 text-xs text-ui-text placeholder:text-ui-subtle outline-none focus:border-[#FFDD3E]"
                    />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Password (min 6 characters)"
                      required
                      className="h-10 w-full rounded-full border border-ui-border-strong bg-ui-card px-4 text-xs text-ui-text placeholder:text-ui-subtle outline-none focus:border-[#FFDD3E]"
                    />

                    {errorMsg && (
                      <p className="text-xs font-semibold text-[#FF7849]">
                        {errorMsg}
                      </p>
                    )}
                    {infoMsg && (
                      <p className="flex items-start gap-1.5 text-xs font-semibold text-emerald-500">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                        <span>{infoMsg}</span>
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={busy}
                      className="btn-block-yellow flex h-10 w-full items-center justify-center gap-2 rounded-full text-xs disabled:opacity-50"
                    >
                      <Mail className="h-3.5 w-3.5" />
                      {busy
                        ? 'Please wait...'
                        : authTab === 'signin'
                        ? 'Sign In with Email'
                        : 'Create Account'}
                    </button>
                  </form>
                </div>
              )}

              {!showEmailForm && errorMsg && (
                <p className="text-xs font-semibold text-[#FF7849]">
                  {errorMsg}
                </p>
              )}
            </div>
          )}

          {/* 2. Quick Wall Theme Switcher */}
          <section className="space-y-2">
            <p className="px-1 text-[10px] font-bold uppercase tracking-wider text-ui-muted">
              Appearance
            </p>
            <GlassPillTabs
              ariaLabel="Quick wall theme"
              fullWidth
              size="sm"
              value={wallTheme}
              onChange={onChangeWallTheme}
              options={[
                { value: 'dark', label: 'Dark', icon: <Moon className="h-3.5 w-3.5" /> },
                { value: 'light', label: 'White', icon: <FileText className="h-3.5 w-3.5" /> },
                { value: 'solar', label: 'Solar', icon: <Sun className="h-3.5 w-3.5" /> },
              ]}
            />
          </section>

          {/* 3. Professional App Menu Actions */}
          <section className="space-y-2">
            <p className="px-1 text-[10px] font-bold uppercase tracking-wider text-ui-muted">
              Workspace &amp; Tools
            </p>

            <div className="divide-y divide-ui-border overflow-hidden rounded-2xl border border-ui-border bg-ui-inset">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenSettings();
                }}
                className="flex w-full items-center justify-between px-4 py-3 text-left transition hover:bg-ui-elevated"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full border border-black bg-[#FFDD3E] text-black">
                    <Settings className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-ui-text">
                      Settings &amp; Privacy Vault
                    </p>
                    <p className="text-[11px] text-ui-muted">
                      Themes, AES-256 vault, install PWA, backup &amp; reset
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-ui-subtle" />
              </button>

              <button
                type="button"
                onClick={() => {
                  onOpenWidgetsPreview();
                  onClose();
                }}
                className="flex w-full items-center justify-between px-4 py-3 text-left transition hover:bg-ui-elevated"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full border border-ui-border-strong bg-ui-card text-[#D9B418]">
                    <Smartphone className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-ui-text">
                      Home Widgets Preview
                    </p>
                    <p className="text-[11px] text-ui-muted">
                      View pinned cards in Android widget layout
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-ui-subtle" />
              </button>

              <button
                type="button"
                onClick={() => {
                  onTidyWall();
                  onClose();
                }}
                className="flex w-full items-center justify-between px-4 py-3 text-left transition hover:bg-ui-elevated"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full border border-ui-border-strong bg-ui-card text-[#D9B418]">
                    <Grid className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-ui-text">
                      Tidy Wall for This Screen
                    </p>
                    <p className="text-[11px] text-ui-muted">
                      Auto-arrange and size cards cleanly for this viewport
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-ui-subtle" />
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenCustomizeNav();
                }}
                className="flex w-full items-center justify-between px-4 py-3 text-left transition hover:bg-ui-elevated"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full border border-ui-border-strong bg-ui-card text-[#D9B418]">
                    <Pencil className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-ui-text">
                      Customize Navbar Tabs
                    </p>
                    <p className="text-[11px] text-ui-muted">
                      Rename, reorder, or hide filter pills in top bar
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-ui-subtle" />
              </button>
            </div>
          </section>

          {user && (
            <>
              <div className="flex items-center gap-2 rounded-xl border border-ui-border bg-ui-inset p-3 text-[11px] text-ui-muted">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#D9B418]" />
                <span>
                  Encrypted in transit (TLS) and isolated per user via Supabase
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
                className="flex h-11 w-full items-center justify-center gap-2 rounded-full border border-ui-border-strong bg-ui-inset text-xs font-bold text-ui-text transition hover:border-[#FF7849] hover:text-[#FF7849]"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </>
          )}
        </div>
      </motion.div>
    </div>
  );
}
