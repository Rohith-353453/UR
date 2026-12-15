import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ChevronRight,
  Download,
  FileText,
  Grid,
  Info,
  KeyRound,
  Lock,
  Moon,
  ShieldCheck,
  Smartphone,
  Sun,
  Unlock,
  User,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { AuthUser, VaultSettingsRecord } from '../../types/card';
import type { WallThemeMode } from '../WallCardFrame';
import { GlassPillTabs } from '../common/GlassPillTabs';
import { GlassSlideToConfirm } from '../liquid-glass';

interface SettingsModalProps {
  user: AuthUser | null;
  wallTheme: WallThemeMode;
  snapToGrid: boolean;
  zoom: number;
  vaultSettings: VaultSettingsRecord;
  isVaultUnlocked: boolean;
  totalCards: number;
  encryptedCount: number;
  canInstallPWA: boolean;
  isInstalledPWA: boolean;
  onClose: () => void;
  onChangeWallTheme: (theme: WallThemeMode) => void;
  onTidyWall: () => void;
  onToggleSnap: () => void;
  onZoomChange: (zoom: number) => void;
  onOpenWidgetsPreview: () => void;
  onOpenAccount: () => void;
  onConfigureVault: (passphrase: string) => Promise<void>;
  onUnlockVault: (passphrase: string) => Promise<boolean>;
  onLockVault: () => void;
  onEncryptAll: () => Promise<number>;
  onDisableVault: () => Promise<void>;
  onToggleAutoEncrypt: (enabled: boolean) => Promise<void>;
  onToggleCloudSync: (enabled: boolean) => Promise<void>;
  onExportBackup: () => Promise<string>;
  onClearAllData: () => Promise<void>;
  onInstallPWA: () => Promise<void>;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

export function SettingsModal({
  user,
  wallTheme,
  snapToGrid,
  zoom,
  vaultSettings,
  isVaultUnlocked,
  totalCards,
  encryptedCount,
  canInstallPWA,
  isInstalledPWA,
  onClose,
  onChangeWallTheme,
  onTidyWall,
  onToggleSnap,
  onZoomChange,
  onOpenWidgetsPreview,
  onOpenAccount,
  onConfigureVault,
  onUnlockVault,
  onLockVault,
  onEncryptAll,
  onDisableVault,
  onToggleAutoEncrypt,
  onToggleCloudSync,
  onExportBackup,
  onClearAllData,
  onInstallPWA,
  onNotify,
}: SettingsModalProps) {
  const [passphrase, setPassphrase] = useState('');
  const [confirmPassphrase, setConfirmPassphrase] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showPolicy, setShowPolicy] = useState(false);

  const handleSetupVault = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (passphrase.length < 4) {
      setErrorMsg('Passphrase must be at least 4 characters.');
      return;
    }
    if (passphrase !== confirmPassphrase) {
      setErrorMsg('Passphrases do not match.');
      return;
    }
    setBusy(true);
    try {
      await onConfigureVault(passphrase);
      setPassphrase('');
      setConfirmPassphrase('');
      onNotify('Local AES-256 Vault enabled & unlocked.', 'success');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to initialize vault.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setBusy(true);
    try {
      const ok = await onUnlockVault(passphrase);
      if (!ok) {
        setErrorMsg('Incorrect passphrase.');
      } else {
        setPassphrase('');
        onNotify('Vault unlocked for this session.', 'success');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleExport = async () => {
    const json = await onExportBackup();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `yourspace-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Exported local backup JSON.', 'success');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', stiffness: 360, damping: 32 }}
        onClick={(e) => e.stopPropagation()}
        className="pb-safe flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-ui-border-strong bg-ui-card shadow-[6px_6px_0px_#000] sm:rounded-3xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-ui-border px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 overflow-hidden rounded-xl border border-black bg-[#FFDD3E]">
              <img
                src="/brand-icon.png"
                alt="Your Space"
                className="h-full w-full object-cover"
              />
            </div>
            <div>
              <h2 className="text-base font-black tracking-tight text-ui-text">
                Settings
              </h2>
              <p className="text-[11px] text-ui-muted">
                Wall appearance, widgets, vault, sync &amp; backups
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-ui-border bg-ui-inset text-ui-muted hover:text-ui-text"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="thin-scrollbar flex-1 space-y-5 overflow-y-auto p-5">
          {/* 1. Theme & Wall Layout */}
          <section className="space-y-2.5">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-ui-muted">
              Appearance &amp; Wall Layout
            </h3>
            <div className="space-y-3.5 rounded-2xl border border-ui-border bg-ui-inset p-4">
              {/* Pill-Shaped Liquid-Glass Lens Theme Switcher */}
              <GlassPillTabs
                ariaLabel="Wall theme"
                fullWidth
                value={wallTheme}
                onChange={onChangeWallTheme}
                options={[
                  {
                    value: 'dark',
                    label: 'Dark',
                    icon: <Moon className="h-3.5 w-3.5" />,
                  },
                  {
                    value: 'light',
                    label: 'White',
                    icon: <FileText className="h-3.5 w-3.5" />,
                  },
                  {
                    value: 'solar',
                    label: 'Solar',
                    icon: <Sun className="h-3.5 w-3.5" />,
                  },
                ]}
              />

              {/* Layout Controls */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ui-border pt-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onTidyWall();
                      onClose();
                    }}
                    className="flex h-9 items-center gap-1.5 rounded-full border border-ui-border-strong bg-ui-card px-4 text-xs font-semibold text-ui-text hover:border-black"
                  >
                    <Grid className="h-3.5 w-3.5 text-[#D9B418]" />
                    Tidy Wall
                  </button>
                  <button
                    type="button"
                    onClick={onToggleSnap}
                    className={`h-9 rounded-full border px-4 text-xs font-semibold transition ${
                      snapToGrid
                        ? 'border-black bg-[#FFDD3E] text-black'
                        : 'border-ui-border-strong bg-ui-card text-ui-muted'
                    }`}
                  >
                    Snap {snapToGrid ? 'On' : 'Off'}
                  </button>
                </div>

                <div className="flex items-center rounded-full border border-ui-border-strong bg-ui-card px-1.5">
                  <button
                    type="button"
                    onClick={() => onZoomChange(Math.max(0.65, +(zoom - 0.1).toFixed(2)))}
                    aria-label="Zoom out"
                    className="p-2 text-ui-muted hover:text-ui-text"
                  >
                    <ZoomOut className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-11 text-center font-mono text-[11px] font-bold text-ui-text">
                    {Math.round(zoom * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={() => onZoomChange(Math.min(1.25, +(zoom + 0.1).toFixed(2)))}
                    aria-label="Zoom in"
                    className="p-2 text-ui-muted hover:text-ui-text"
                  >
                    <ZoomIn className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* 2. Home Screen Widgets Preview & PWA Guidance */}
          <section className="space-y-2.5">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-ui-muted">
              Home Screen Widgets &amp; App Install
            </h3>
            <div className="space-y-3 rounded-2xl border border-ui-border bg-ui-inset p-4">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenWidgetsPreview();
                }}
                className="flex w-full items-center justify-between rounded-2xl border border-ui-border bg-ui-card px-4 py-3 text-left transition hover:border-ui-border-strong"
              >
                <div className="flex items-center gap-3">
                  <Smartphone className="h-4 w-4 text-[#D9B418]" />
                  <div>
                    <p className="text-xs font-bold text-ui-text">
                      Open Home Widgets Preview
                    </p>
                    <p className="text-[11px] text-ui-muted">
                      View pinned cards formatted as Android / OriginOS widgets
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-ui-subtle" />
              </button>

              {canInstallPWA ? (
                <button
                  type="button"
                  onClick={() => void onInstallPWA()}
                  className="btn-block-yellow flex h-10 w-full items-center justify-center gap-2 rounded-full text-xs"
                >
                  <Download className="h-3.5 w-3.5" />
                  Add Your Space to Home Screen
                </button>
              ) : (
                <p className="text-[11.5px] leading-relaxed text-ui-muted">
                  {isInstalledPWA ? (
                    <span className="font-semibold text-emerald-500">
                      Installed as a standalone PWA on this device.
                    </span>
                  ) : (
                    <>
                      On iQOO / Android Chrome, tap the browser menu (⋮) →{' '}
                      <strong className="text-ui-text">
                        Add to Home screen
                      </strong>{' '}
                      for full-screen launch and offline access.
                    </>
                  )}
                </p>
              )}
            </div>
          </section>

          {/* 3. Privacy Vault & Local Encryption */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-ui-muted">
                Privacy Vault (AES-256-GCM)
              </h3>
              <span className="font-mono text-[11px] text-ui-subtle">
                {encryptedCount}/{totalCards} encrypted
              </span>
            </div>
            <div className="rounded-2xl border border-ui-border bg-ui-inset p-4">
              {!vaultSettings.isConfigured ? (
                <form onSubmit={handleSetupVault} className="space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-ui-text">
                    <KeyRound className="h-4 w-4 text-[#D9B418]" />
                    <span>Set a Local Encryption Passphrase</span>
                  </div>
                  <p className="text-[11.5px] text-ui-muted">
                    Protects sensitive cards before they hit IndexedDB or cloud
                    sync. Keys stay in memory only.
                  </p>
                  <input
                    type="password"
                    value={passphrase}
                    onChange={(e) => setPassphrase(e.target.value)}
                    placeholder="Create vault passphrase"
                    className="h-10 w-full rounded-full border border-ui-border-strong bg-ui-card px-4 text-xs text-ui-text outline-none focus:border-[#FFDD3E]"
                  />
                  <input
                    type="password"
                    value={confirmPassphrase}
                    onChange={(e) => setConfirmPassphrase(e.target.value)}
                    placeholder="Confirm passphrase"
                    className="h-10 w-full rounded-full border border-ui-border-strong bg-ui-card px-4 text-xs text-ui-text outline-none focus:border-[#FFDD3E]"
                  />
                  {errorMsg && (
                    <p className="text-xs font-semibold text-[#FF7849]">
                      {errorMsg}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={busy}
                    className="btn-block-yellow h-10 w-full rounded-full text-xs disabled:opacity-50"
                  >
                    {busy ? 'Deriving Key...' : 'Enable Vault Protection'}
                  </button>
                </form>
              ) : !isVaultUnlocked ? (
                <form onSubmit={handleUnlock} className="space-y-2.5">
                  <p className="text-xs font-semibold text-amber-500">
                    Vault is locked. Enter passphrase to view or encrypt private
                    cards.
                  </p>
                  <input
                    type="password"
                    value={passphrase}
                    onChange={(e) => setPassphrase(e.target.value)}
                    placeholder="Enter vault passphrase"
                    className="h-10 w-full rounded-full border border-ui-border-strong bg-ui-card px-4 text-xs text-ui-text outline-none focus:border-[#FFDD3E]"
                  />
                  {errorMsg && (
                    <p className="text-xs font-semibold text-[#FF7849]">
                      {errorMsg}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={busy}
                    className="btn-block-yellow flex h-10 w-full items-center justify-center gap-1.5 rounded-full text-xs"
                  >
                    <Unlock className="h-3.5 w-3.5" />
                    {busy ? 'Unlocking...' : 'Unlock Vault'}
                  </button>
                </form>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between rounded-full border border-black bg-[#FFDD3E] px-4 py-2 text-xs text-black">
                    <span className="font-black">Vault Unlocked in Memory</span>
                    <button
                      type="button"
                      onClick={() => {
                        onLockVault();
                        onNotify('Vault locked.', 'info');
                      }}
                      className="flex items-center gap-1 rounded-full bg-black px-3 py-1 text-[11px] font-bold text-[#FFDD3E]"
                    >
                      <Lock className="h-3 w-3" />
                      Lock
                    </button>
                  </div>

                  <label className="flex cursor-pointer items-center justify-between gap-2 text-xs text-ui-text">
                    <span>Auto-encrypt every new card</span>
                    <input
                      type="checkbox"
                      checked={vaultSettings.autoEncryptNewCards}
                      onChange={(e) =>
                        void onToggleAutoEncrypt(e.target.checked)
                      }
                      className="h-4 w-4 accent-[#FFDD3E]"
                    />
                  </label>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        const count = await onEncryptAll();
                        onNotify(
                          `Encrypted ${count} card${count === 1 ? '' : 's'}.`,
                          'success'
                        );
                      }}
                      className="btn-block-yellow flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full px-4 text-xs"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Encrypt All Cards
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await onDisableVault();
                        onNotify('Vault disabled; cards decrypted locally.', 'info');
                      }}
                      className="h-9 rounded-full border border-ui-border-strong bg-ui-card px-4 text-xs font-semibold text-ui-muted hover:text-[#FF7849]"
                    >
                      Disable Vault
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* 4. Account Management */}
          <section className="space-y-2.5">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-ui-muted">
              Account &amp; Sync
            </h3>
            <div className="space-y-3 rounded-2xl border border-ui-border bg-ui-inset p-4">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAccount();
                }}
                className="flex w-full items-center justify-between rounded-2xl border border-ui-border bg-ui-card px-4 py-3 text-left transition hover:border-ui-border-strong"
              >
                <div className="flex items-center gap-3">
                  <User className="h-4 w-4 text-[#D9B418]" />
                  <div>
                    <p className="text-xs font-bold text-ui-text">
                      {user ? user.displayName : 'Guest Mode (Local Only)'}
                    </p>
                    <p className="text-[11px] text-ui-muted">
                      {user
                        ? user.email ?? 'Manage sync & session'
                        : 'Sign in with Google or Email to sync across devices'}
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-ui-subtle" />
              </button>

              {user && (
                <label className="flex cursor-pointer items-center justify-between gap-2 text-xs text-ui-text">
                  <span>Automatic background sync when online</span>
                  <input
                    type="checkbox"
                    checked={vaultSettings.cloudSyncEnabled}
                    onChange={(e) => void onToggleCloudSync(e.target.checked)}
                    className="h-4 w-4 accent-[#FFDD3E]"
                  />
                </label>
              )}
            </div>
          </section>

          {/* 5. Export / Backup & Liquid Slide-to-Clear Reset */}
          <section className="space-y-3">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-ui-muted">
              Export &amp; Local Storage
            </h3>
            <button
              type="button"
              onClick={() => void handleExport()}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-full border border-ui-border-strong bg-ui-inset px-4 text-xs font-bold text-ui-text hover:border-black"
            >
              <Download className="h-3.5 w-3.5" />
              Export JSON Backup
            </button>

            <GlassSlideToConfirm
              size="md"
              fillClassName="bg-[#FF7849] text-black font-bold"
              pendingLabel="Clearing"
              successLabel="Cleared"
              resetAfter={1800}
              onConfirm={async () => {
                await onClearAllData();
                onNotify('Local storage cleared.', 'info');
                onClose();
              }}
            >
              Slide to erase all local data
            </GlassSlideToConfirm>
          </section>

          {/* 6. About & Privacy Policy */}
          <section className="rounded-2xl border border-ui-border bg-ui-inset p-4">
            <button
              type="button"
              onClick={() => setShowPolicy((v) => !v)}
              className="flex w-full items-center justify-between text-left"
            >
              <div className="flex items-center gap-2 text-xs font-bold text-ui-text">
                <Info className="h-4 w-4 text-[#D9B418]" />
                <span>About Your Space &amp; Privacy Policy</span>
              </div>
              <ChevronRight
                className={`h-4 w-4 text-ui-subtle transition-transform ${
                  showPolicy ? 'rotate-90' : ''
                }`}
              />
            </button>

            {showPolicy && (
              <div className="mt-3 space-y-2 border-t border-ui-border pt-3 text-[11.5px] leading-relaxed text-ui-muted">
                <p>
                  <strong className="text-ui-text">Offline-First Truth:</strong>{' '}
                  All cards, photos, and voice memos live directly on your
                  device in IndexedDB so the app stays private and works with
                  zero signal.
                </p>
                <p>
                  <strong className="text-ui-text">
                    Encryption in Transit &amp; at Rest:
                  </strong>{' '}
                  When you sign in to sync, traffic uses HTTPS/TLS and your data
                  is isolated in Supabase Postgres &amp; Storage via strict
                  per-user Row Level Security (RLS). Cards locked in your
                  Privacy Vault are additionally encrypted client-side with
                  AES-256-GCM before leaving your browser.
                </p>
                <p>
                  <strong className="text-ui-text">Zero Ads or Resale:</strong>{' '}
                  No analytics trackers, ad SDKs, or third-party data sharing.
                </p>
              </div>
            )}
          </section>
        </div>
      </motion.div>
    </div>
  );
}
