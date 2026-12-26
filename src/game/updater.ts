import {
  APP_VERSION,
  GITHUB_EXE_DOWNLOAD_URL,
  GITHUB_RAW_STANDALONE_URL,
  GITHUB_RAW_VERSION_URL,
  GITHUB_RELEASES_URL,
} from './version';

export interface DesktopBridge {
  isDesktopExe: boolean;
  getInfo: () => Promise<{
    isDesktopExe: boolean;
    isPortable: boolean;
    platform: string;
    version: string;
  }>;
  openExternal: (url: string) => Promise<boolean>;
  installExeUpdate: (
    downloadUrl: string
  ) => Promise<{ ok: boolean; mode: string; message?: string }>;
  onUpdateProgress: (cb: (percent: number) => void) => () => void;
}

declare global {
  interface Window {
    ironSparkDesktop?: DesktopBridge;
  }
}

export interface RemoteVersionManifest {
  version: string;
  date?: string;
  notes?: string;
  exeDownloadUrl?: string;
  downloadUrl?: string;
  rawUrl?: string;
}

export type UpdateCheckResult =
  | {
      status: 'up-to-date';
      currentVersion: string;
      latestVersion: string;
    }
  | {
      status: 'update-available';
      currentVersion: string;
      latestVersion: string;
      date?: string;
      notes?: string;
      exeDownloadUrl: string;
      downloadUrl: string;
      rawUrl: string;
      releasesPage: string;
    }
  | {
      status: 'offline';
      currentVersion: string;
      message: string;
    };

export function compareVersions(a: string, b: string): number {
  const pa = a.replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = b.replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const va = pa[i] ?? 0;
    const vb = pb[i] ?? 0;
    if (va !== vb) return va > vb ? 1 : -1;
  }
  return 0;
}

export function isRunningInDesktopExe(): boolean {
  return Boolean(typeof window !== 'undefined' && window.ironSparkDesktop?.isDesktopExe);
}

export async function checkForGitHubUpdate(): Promise<UpdateCheckResult> {
  try {
    const res = await fetch(`${GITHUB_RAW_VERSION_URL}?t=${Date.now()}`, {
      cache: 'no-store',
    });
    if (!res.ok) {
      return {
        status: 'offline',
        currentVersion: APP_VERSION,
        message: 'Could not reach GitHub right now.',
      };
    }
    const manifest = (await res.json()) as Partial<RemoteVersionManifest>;
    if (!manifest || typeof manifest.version !== 'string') {
      return {
        status: 'offline',
        currentVersion: APP_VERSION,
        message: 'Invalid version manifest on GitHub.',
      };
    }

    if (compareVersions(manifest.version, APP_VERSION) > 0) {
      const exeUrl = manifest.exeDownloadUrl || manifest.downloadUrl || GITHUB_EXE_DOWNLOAD_URL;
      return {
        status: 'update-available',
        currentVersion: APP_VERSION,
        latestVersion: manifest.version,
        date: manifest.date,
        notes: manifest.notes,
        exeDownloadUrl: exeUrl,
        downloadUrl: exeUrl,
        rawUrl: manifest.rawUrl || GITHUB_RAW_STANDALONE_URL,
        releasesPage: GITHUB_RELEASES_URL,
      };
    }

    return {
      status: 'up-to-date',
      currentVersion: APP_VERSION,
      latestVersion: manifest.version,
    };
  } catch {
    return {
      status: 'offline',
      currentVersion: APP_VERSION,
      message: 'Offline or GitHub unavailable.',
    };
  }
}

export async function downloadFileFromUrl(
  rawUrl: string,
  filename = 'IronSpark-Standalone.html'
): Promise<boolean> {
  try {
    const res = await fetch(`${rawUrl}?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return false;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    return true;
  } catch {
    return false;
  }
}
