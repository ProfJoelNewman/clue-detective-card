import { useCallback, useEffect, useState } from 'react';

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt(): Promise<void>;
}

// Capture beforeinstallprompt at module load time so early browser events are never missed
let deferredPromptGlobal: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();

function notifyListeners() {
  for (const fn of listeners) fn();
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPromptGlobal = e as BeforeInstallPromptEvent;
    notifyListeners();
  });

  window.addEventListener('appinstalled', () => {
    deferredPromptGlobal = null;
    notifyListeners();
  });
}

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const mediaStandalone =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(display-mode: standalone)').matches;
  const iosStandalone =
    'standalone' in window.navigator &&
    Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);
  return mediaStandalone || iosStandalone;
}

export function usePwaInstall() {
  const [canNativeInstall, setCanNativeInstall] = useState<boolean>(
    () => deferredPromptGlobal !== null,
  );
  const [isInstalled, setIsInstalled] = useState<boolean>(() => detectStandalone());

  useEffect(() => {
    const sync = () => {
      setCanNativeInstall(deferredPromptGlobal !== null);
      setIsInstalled(detectStandalone());
    };
    listeners.add(sync);

    const mql =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(display-mode: standalone)')
        : null;
    mql?.addEventListener?.('change', sync);

    return () => {
      listeners.delete(sync);
      mql?.removeEventListener?.('change', sync);
    };
  }, []);

  const promptInstall = useCallback(async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    if (!deferredPromptGlobal) return 'unavailable';
    const promptEvent = deferredPromptGlobal;
    await promptEvent.prompt();
    const choice = await promptEvent.userChoice;
    deferredPromptGlobal = null;
    notifyListeners();
    return choice.outcome;
  }, []);

  return {
    canNativeInstall,
    isInstalled,
    promptInstall,
  };
}
