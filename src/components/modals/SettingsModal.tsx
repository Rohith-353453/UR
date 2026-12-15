import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ChevronRight,
  Download,
  Grid,
  Info,
  KeyRound,
  Lock,
  Moon,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Sun,
  Trash2,
  Unlock,
  User,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { AuthUser, VaultSettingsRecord } from '../../types/card';
import type { WallThemeMode } from '../WallCardFrame';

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
  const [confirmWipe, setConfirmWipe] = useState(false);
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
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', stiffness: 360, damping: 32 }}
        onClick={(e) => e.stopPropagation()}
        className="pb-safe flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-[#2D2D25] bg-[#12120F] shadow-[6px_6px_0px_#000] sm:rounded-3xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#22221B] px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 overflow-hidden rounded-xl border border-black bg-[#FFDD3E]">
              <img
                src="/brand-icon.png"
                alt="Your Space"
                className="h-full w-full object-cover"
              />
            </div>
            <div>
              <h2 className="text-base font-black tracking-tight text-[#FAF7EB]">
                Settings
              </h2>
              <p className="text-[11px] text-zinc-400">
                Wall appearance, widgets, vault, sync &amp; backups
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#2B2B22] bg-[#181813] text-zinc-400 hover:text-[#FFDD3E]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="thin-scrollbar flex-1 space-y-5 overflow-y-auto p-5">
          {/* 1. Theme & Wall Layout */}
          <section className="space-y-2.5">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
              Appearance &amp; Wall Layout
            </h3>
            <div className="rounded-2xl border border-[#26261E] bg-[#161612] p-4 space-y-3.5">
              {/* Theme Switcher */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onChangeWallTheme('dark')}
                  className={`flex h-11 items-center justify-center gap-2 rounded-xl border-2 text-xs font-bold transition ${
                    wallTheme === 'dark'
                      ? 'border-black bg-[#FFDD3E] text-black shadow-[2px_2px_0px_#000]'
                      : 'border-[#2B2B22] bg-[#0B0B09] text-zinc-300 hover:border-[#3D3D32]'
                  }`}
                >
                  <Moon className="h-4 w-4" />
                  Dark Corkboard
                </button>
                <button
                  type="button"
                  onClick={() => onChangeWallTheme('solar')}
                  className={`flex h-11 items-center justify-center gap-2 rounded-xl border-2 text-xs font-bold transition ${
                    wallTheme === 'solar'
                      ? 'border-black bg-[#FFDD3E] text-black shadow-[2px_2px_0px_#000]'
                      : 'border-[#2B2B22] bg-[#0B0B09] text-zinc-300 hover:border-[#3D3D32]'
                  }`}
                >
                  <Sun className="h-4 w-4" />
                  Solar Poster
                </button>
              </div>

              {/* Layout Controls */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#24241D] pt-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onTidyWall();
                      onClose();
                    }}
                    className="flex h-9 items-center gap-1.5 rounded-xl border border-[#2D2D25] bg-[#0B0B09] px-3 text-xs font-semibold text-[#FAF7EB] hover:border-[#FFDD3E] hover:text-[#FFDD3E]"
                  >
                    <Grid className="h-3.5 w-3.5 text-[#FFDD3E]" />
                    Tidy Wall
                  </button>
                  <button
                    type="button"
                    onClick={onToggleSnap}
                    className={`h-9 rounded-xl border px-3 text-xs font-semibold transition ${
                      snapToGrid
                        ? 'border-[#FFDD3E] bg-[#FFDD3E]/15 text-[#FFDD3E]'
                        : 'border-[#2D2D25] bg-[#0B0B09] text-zinc-400'
                    }`}
                  >
                    Snap {snapToGrid ? 'On' : 'Off'}
                  </button>
                </div>

                <div className="flex items-center rounded-xl border border-[#2D2D25] bg-[#0B0B09] px-1">
                  <button
                    type="button"
                    onClick={() => onZoomChange(Math.max(0.65, +(zoom - 0.1).toFixed(2)))}
                    aria-label="Zoom out"
                    className="p-2 text-zinc-400 hover:text-[#FFDD3E]"
                  >
                    <ZoomOut className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-11 text-center font-mono text-[11px] font-bold text-[#FAF7EB]">
                    {Math.round(zoom * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={() => onZoomChange(Math.min(1.25, +(zoom + 0.1).toFixed(2)))}
                    aria-label="Zoom in"
                    className="p-2 text-zinc-400 hover:text-[#FFDD3E]"
                  >
                    <ZoomIn className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* 2. Home Screen Widgets Preview & PWA Guidance */}
          <section className="space-y-2.5">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
              Home Screen Widgets &amp; App Install
            </h3>
            <div className="rounded-2xl border border-[#26261E] bg-[#161612] p-4 space-y-3">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenWidgetsPreview();
                }}
                className="flex w-full items-center justify-between rounded-xl border border-[#2D2D25] bg-[#0B0B09] px-3.5 py-3 text-left transition hover:border-[#FFDD3E]"
              >
                <div className="flex items-center gap-3">
                  <Smartphone className="h-4 w-4 text-[#FFDD3E]" />
                  <div>
                    <p className="text-xs font-bold text-[#FAF7EB]">
                      Open Home Widgets Preview
                    </p>
                    <p className="text-[11px] text-zinc-400">
                      View pinned cards formatted as Android / OriginOS widgets
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-zinc-500" />
              </button>

              {canInstallPWA ? (
                <button
                  type="button"
                  onClick={() => void onInstallPWA()}
                  className="btn-block-yellow flex h-10 w-full items-center justify-center gap-2 rounded-xl text-xs"
                >
                  <Download className="h-3.5 w-3.5" />
                  Add Your Space to Home Screen
                </button>
              ) : (
                <p className="text-[11.5px] leading-relaxed text-zinc-400">
                  {isInstalledPWA ? (
                    <span className="font-semibold text-emerald-400">
                      Installed as a standalone PWA on this device.
                    </span>
                  ) : (
                    <>
                      On iQOO / Android Chrome, tap the browser menu (⋮) →{' '}
                      <strong className="text-[#FAF7EB]">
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
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                Privacy Vault (AES-256-GCM)
              </h3>
              <span className="font-mono text-[11px] text-zinc-500">
                {encryptedCount}/{totalCards} encrypted
              </span>
            </div>
            <div className="rounded-2xl border border-[#26261E] bg-[#161612] p-4">
              {!vaultSettings.isConfigured ? (
                <form onSubmit={handleSetupVault} className="space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#FAF7EB]">
                    <KeyRound className="h-4 w-4 text-[#FFDD3E]" />
                    <span>Set a Local Encryption Passphrase</span>
                  </div>
                  <p className="text-[11.5px] text-zinc-400">
                    Protects sensitive cards before they hit IndexedDB or cloud
                    sync. Keys stay in memory only.
                  </p>
                  <input
                    type="password"
                    value={passphrase}
                    onChange={(e) => setPassphrase(e.target.value)}
                    placeholder="Create vault passphrase"
                    className="h-10 w-full rounded-xl border border-[#2D2D25] bg-[#0B0B09] px-3 text-xs text-[#FAF7EB] outline-none focus:border-[#FFDD3E]"
                  />
                  <input
                    type="password"
                    value={confirmPassphrase}
                    onChange={(e) => setConfirmPassphrase(e.target.value)}
                    placeholder="Confirm passphrase"
                    className="h-10 w-full rounded-xl border border-[#2D2D25] bg-[#0B0B09] px-3 text-xs text-[#FAF7EB] outline-none focus:border-[#FFDD3E]"
                  />
                  {errorMsg && (
                    <p className="text-xs font-semibold text-[#FF7849]">
                      {errorMsg}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={busy}
                    className="btn-block-yellow h-10 w-full rounded-xl text-xs disabled:opacity-50"
                  >
                    {busy ? 'Deriving Key...' : 'Enable Vault Protection'}
                  </button>
                </form>
              ) : !isVaultUnlocked ? (
                <form onSubmit={handleUnlock} className="space-y-2.5">
                  <p className="text-xs font-semibold text-[#FDD34D]">
                    Vault is locked. Enter passphrase to view or encrypt private
                    cards.
                  </p>
                  <input
                    type="password"
                    value={passphrase}
                    onChange={(e) => setPassphrase(e.target.value)}
                    placeholder="Enter vault passphrase"
                    className="h-10 w-full rounded-xl border border-[#2D2D25] bg-[#0B0B09] px-3 text-xs text-[#FAF7EB] outline-none focus:border-[#FFDD3E]"
                  />
                  {errorMsg && (
                    <p className="text-xs font-semibold text-[#FF7849]">
                      {errorMsg}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={busy}
                    className="btn-block-yellow flex h-10 w-full items-center justify-center gap-1.5 rounded-xl text-xs"
                  >
                    <Unlock className="h-3.5 w-3.5" />
                    {busy ? 'Unlocking...' : 'Unlock Vault'}
                  </button>
                </form>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between rounded-xl border border-[#FFDD3E]/30 bg-[#0B0B09] px-3 py-2 text-xs">
                    <span className="font-bold text-[#FFDD3E]">
                      Vault Unlocked in Memory
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onLockVault();
                        onNotify('Vault locked.', 'info');
                      }}
                      className="flex items-center gap-1 rounded-lg bg-[#FFDD3E] px-2.5 py-1 text-[11px] font-black text-black"
                    >
                      <Lock className="h-3 w-3" />
                      Lock
                    </button>
                  </div>

                  <label className="flex cursor-pointer items-center justify-between gap-2 text-xs text-zinc-300">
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
                      className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#FFDD3E]/40 bg-[#FFDD3E]/15 px-3 text-xs font-bold text-[#FFDD3E] hover:bg-[#FFDD3E]/25"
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
                      className="h-9 rounded-xl border border-[#2D2D25] bg-[#0B0B09] px-3 text-xs font-semibold text-zinc-400 hover:border-[#FF7849] hover:text-[#FF7849]"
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
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
              Account &amp; Sync
            </h3>
            <div className="rounded-2xl border border-[#26261E] bg-[#161612] p-4 space-y-3">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAccount();
                }}
                className="flex w-full items-center justify-between rounded-xl border border-[#2D2D25] bg-[#0B0B09] px-3.5 py-3 text-left transition hover:border-[#FFDD3E]"
              >
                <div className="flex items-center gap-3">
                  <User className="h-4 w-4 text-[#FFDD3E]" />
                  <div>
                    <p className="text-xs font-bold text-[#FAF7EB]">
                      {user ? user.displayName : 'Guest Mode (Local Only)'}
                    </p>
                    <p className="text-[11px] text-zinc-400">
                      {user
                        ? user.email ?? 'Manage sync & session'
                        : 'Sign in with Google or Email to sync across devices'}
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-zinc-500" />
              </button>

              {user && (
                <label className="flex cursor-pointer items-center justify-between gap-2 text-xs text-zinc-300">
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

          {/* 5. Export / Backup & Reset */}
          <section className="space-y-2.5">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
              Export &amp; Local Storage
            </h3>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void handleExport()}
                className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#2D2D25] bg-[#161612] px-4 text-xs font-bold text-[#FAF7EB] hover:border-[#FFDD3E] hover:text-[#FFDD3E]"
              >
                <Download className="h-3.5 w-3.5" />
                Export JSON Backup
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (!confirmWipe) {
                    setConfirmWipe(true);
                    window.setTimeout(() => setConfirmWipe(false), 3000);
                    return;
                  }
                  await onClearAllData();
                  setConfirmWipe(false);
                  onNotify('Local storage cleared.', 'info');
                  onClose();
                }}
                className={`flex h-10 items-center justify-center gap-1.5 rounded-xl border px-4 text-xs font-bold transition ${
                  confirmWipe
                    ? 'border-black bg-[#FF7849] text-black'
                    : 'border-[#2D2D25] bg-[#161612] text-[#FF7849] hover:border-[#FF7849]'
                }`}
              >
                {confirmWipe ? (
                  <>
                    <ShieldAlert className="h-3.5 w-3.5" />
                    Tap to Confirm
                  </>
                ) : (
                  <>
                    <Trash2 className="h-3.5 w-3.5" />
                    Clear Local Data
                  </>
                )}
              </button>
            </div>
          </section>

          {/* 6. About & Privacy Policy */}
          <section className="rounded-2xl border border-[#26261E] bg-[#161612] p-4">
            <button
              type="button"
              onClick={() => setShowPolicy((v) => !v)}
              className="flex w-full items-center justify-between text-left"
            >
              <div className="flex items-center gap-2 text-xs font-bold text-[#FAF7EB]">
                <Info className="h-4 w-4 text-[#FFDD3E]" />
                <span>About Your Space &amp; Privacy Policy</span>
              </div>
              <ChevronRight
                className={`h-4 w-4 text-zinc-500 transition-transform ${
                  showPolicy ? 'rotate-90' : ''
                }`}
              />
            </button>

            {showPolicy && (
              <div className="mt-3 space-y-2 border-t border-[#24241D] pt-3 text-[11.5px] leading-relaxed text-zinc-400">
                <p>
                  <strong className="text-[#FAF7EB]">Offline-First Truth:</strong>{' '}
                  All cards, photos, and voice memos live directly on your
                  device in IndexedDB so the app stays private and works with
                  zero signal.
                </p>
                <p>
                  <strong className="text-[#FAF7EB]">
                    Encryption in Transit &amp; at Rest:
                  </strong>{' '}
                  When you sign in to sync, traffic uses HTTPS/TLS and your data
                  is isolated in Supabase Postgres &amp; Storage via strict
                  per-user Row Level Security (RLS). Cards locked in your
                  Privacy Vault are additionally encrypted client-side with
                  AES-256-GCM before leaving your browser.
                </p>
                <p>
                  <strong className="text-[#FAF7EB]">Zero Ads or Resale:</strong>{' '}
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
