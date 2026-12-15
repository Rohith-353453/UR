import { useCallback, useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export type LaunchAction = 'camera' | 'voice' | 'paste' | null;

export interface ShareTargetPayload {
  title?: string;
  text?: string;
  url?: string;
}

export function usePWAInstall() {
  const [installEvent, setInstallEvent] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone ===
        true
    );
  });
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [launchAction, setLaunchAction] = useState<LaunchAction>(null);
  const [sharedData, setSharedData] = useState<ShareTargetPayload | null>(null);

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as BeforeInstallPromptEvent);
    };

    const onAppInstalled = () => {
      setIsInstalled(true);
      setInstallEvent(null);
    };

    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    // Handle Android Web Share Target or PWA Shortcut query params
    const params = new URLSearchParams(window.location.search);
    const action = params.get('action');
    if (action === 'camera' || action === 'voice' || action === 'paste') {
      setLaunchAction(action);
    }

    const shareFlag = params.get('share');
    const title = params.get('title') ?? undefined;
    const text = params.get('text') ?? undefined;
    const url = params.get('url') ?? undefined;
    if (shareFlag === '1' || title || text || url) {
      setSharedData({ title, text, url });
    }

    if (action || shareFlag || title || text || url) {
      window.history.replaceState({}, '', window.location.pathname);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const promptInstall = useCallback(async (): Promise<boolean> => {
    if (!installEvent) return false;
    await installEvent.prompt();
    const choice = await installEvent.userChoice;
    if (choice.outcome === 'accepted') {
      setInstallEvent(null);
      return true;
    }
    return false;
  }, [installEvent]);

  const clearLaunchIntent = useCallback(() => {
    setLaunchAction(null);
    setSharedData(null);
  }, []);

  return {
    canPromptInstall: installEvent !== null && !isInstalled,
    isInstalled,
    isOnline,
    launchAction,
    sharedData,
    promptInstall,
    clearLaunchIntent,
  };
}
