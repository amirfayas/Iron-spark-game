import {
  APP_VERSION,
  GITHUB_EXE_DOWNLOAD_URL,
  GITHUB_RAW_STANDALONE_URL,
  GITHUB_RAW_VERSION_URL,
  GITHUB_RELEASES_API_URL,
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
      checkedAt?: number;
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
      checkedAt?: number;
    }
  | {
      status: 'offline';
      currentVersion: string;
      message: string;
      checkedAt?: number;
    };

export function compareVersions(a: string, b: string): number {
  const pa = a.replace(/^v/i, '').split('-')[0].split('.').map((n) => parseInt(n, 10) || 0);
  const pb = b.replace(/^v/i, '').split('-')[0].split('.').map((n) => parseInt(n, 10) || 0);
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

async function getCurrentVersion(): Promise<string> {
  if (typeof window !== 'undefined' && window.ironSparkDesktop?.getInfo) {
    try {
      const info = await window.ironSparkDesktop.getInfo();
      if (info?.version && typeof info.version === 'string') {
        return info.version;
      }
    } catch {
      // Fall back to bundled APP_VERSION
    }
  }
  return APP_VERSION;
}

async function fetchWithTimeout(url: string, init: RequestInit = {}, timeoutMs = 9000): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
  }
}

async function fetchFromRawManifest(): Promise<RemoteVersionManifest | null> {
  const res = await fetchWithTimeout(`${GITHUB_RAW_VERSION_URL}?t=${Date.now()}`, {
    cache: 'no-store',
  });
  if (!res.ok) return null;
  const manifest = (await res.json()) as Partial<RemoteVersionManifest>;
  if (!manifest || typeof manifest.version !== 'string' || !manifest.version.trim()) {
    return null;
  }
  return {
    version: manifest.version.replace(/^v/i, '').trim(),
    date: manifest.date,
    notes: manifest.notes,
    exeDownloadUrl: manifest.exeDownloadUrl || manifest.downloadUrl || GITHUB_EXE_DOWNLOAD_URL,
    downloadUrl: manifest.downloadUrl || manifest.exeDownloadUrl || GITHUB_EXE_DOWNLOAD_URL,
    rawUrl: manifest.rawUrl || GITHUB_RAW_STANDALONE_URL,
  };
}

interface GitHubReleaseAsset {
  name?: string;
  browser_download_url?: string;
}

interface GitHubReleaseResponse {
  tag_name?: string;
  published_at?: string;
  body?: string;
  html_url?: string;
  assets?: GitHubReleaseAsset[];
}

async function fetchFromReleasesApi(): Promise<RemoteVersionManifest | null> {
  const res = await fetchWithTimeout(
    `${GITHUB_RELEASES_API_URL}?t=${Date.now()}`,
    {
      cache: 'no-store',
      headers: { Accept: 'application/vnd.github+json' },
    }
  );
  if (!res.ok) return null;
  const release = (await res.json()) as GitHubReleaseResponse;
  if (!release || typeof release.tag_name !== 'string' || !release.tag_name.trim()) {
    return null;
  }
  const exeAsset = release.assets?.find((a) =>
    typeof a.name === 'string' && a.name.toLowerCase().endsWith('.exe') && a.browser_download_url
  );
  const htmlAsset = release.assets?.find((a) =>
    typeof a.name === 'string' && a.name.toLowerCase().endsWith('.html') && a.browser_download_url
  );
  const exeUrl = exeAsset?.browser_download_url || GITHUB_EXE_DOWNLOAD_URL;
  return {
    version: release.tag_name.replace(/^v/i, '').trim(),
    date: release.published_at ? release.published_at.slice(0, 10) : undefined,
    notes: release.body ? release.body.split('\n').slice(0, 3).join(' ').trim() : undefined,
    exeDownloadUrl: exeUrl,
    downloadUrl: exeUrl,
    rawUrl: htmlAsset?.browser_download_url || GITHUB_RAW_STANDALONE_URL,
  };
}

export async function checkForGitHubUpdate(): Promise<UpdateCheckResult> {
  const currentVersion = await getCurrentVersion();
  const checkedAt = Date.now();
  let manifest: RemoteVersionManifest | null = null;

  try {
    manifest = await fetchFromRawManifest();
  } catch {
    manifest = null;
  }

  if (!manifest) {
    try {
      manifest = await fetchFromReleasesApi();
    } catch {
      manifest = null;
    }
  }

  if (!manifest) {
    return {
      status: 'offline',
      currentVersion,
      message: 'Could not reach GitHub. Check your internet connection and try again.',
      checkedAt,
    };
  }

  if (compareVersions(manifest.version, currentVersion) > 0) {
    const exeUrl = manifest.exeDownloadUrl || manifest.downloadUrl || GITHUB_EXE_DOWNLOAD_URL;
    return {
      status: 'update-available',
      currentVersion,
      latestVersion: manifest.version,
      date: manifest.date,
      notes: manifest.notes,
      exeDownloadUrl: exeUrl,
      downloadUrl: exeUrl,
      rawUrl: manifest.rawUrl || GITHUB_RAW_STANDALONE_URL,
      releasesPage: GITHUB_RELEASES_URL,
      checkedAt,
    };
  }

  return {
    status: 'up-to-date',
    currentVersion,
    latestVersion: manifest.version,
    checkedAt,
  };
}

export async function downloadFileFromUrl(
  rawUrl: string,
  filename = 'IronSpark-Standalone.html'
): Promise<boolean> {
  try {
    const res = await fetchWithTimeout(`${rawUrl}?t=${Date.now()}`, { cache: 'no-store' }, 25000);
    if (!res.ok) return false;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  } catch {
    return false;
  }
}

export async function triggerUpdateDownload(
  update: Extract<UpdateCheckResult, { status: 'update-available' }>
): Promise<{ ok: boolean; mode: 'restarting' | 'browser' | 'downloaded' | 'failed'; message: string }> {
  if (isRunningInDesktopExe() && window.ironSparkDesktop) {
    try {
      const res = await window.ironSparkDesktop.installExeUpdate(update.exeDownloadUrl);
      if (res.mode === 'restarting' && res.ok) {
        return {
          ok: true,
          mode: 'restarting',
          message: `Installing v${update.latestVersion}... Restarting automatically!`,
        };
      }
      if (res.mode === 'browser') {
        return {
          ok: true,
          mode: 'browser',
          message: `Opened download link for v${update.latestVersion} in your browser.`,
        };
      }
      return {
        ok: false,
        mode: 'failed',
        message: res.message || 'Auto-update failed — please download from GitHub Releases.',
      };
    } catch {
      return {
        ok: false,
        mode: 'failed',
        message: 'Could not start desktop update — use the Release link.',
      };
    }
  }

  const filename = `IronSpark-v${update.latestVersion}.html`;
  const ok = await downloadFileFromUrl(update.rawUrl, filename);
  if (ok) {
    return {
      ok: true,
      mode: 'downloaded',
      message: `Downloaded ${filename}!`,
    };
  }

  // Fallback to triggering direct download of the Windows EXE release link
  try {
    const a = document.createElement('a');
    a.href = update.exeDownloadUrl;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.download = 'IronSpark.exe';
    document.body.appendChild(a);
    a.click();
    a.remove();
    return {
      ok: true,
      mode: 'browser',
      message: `Opened Windows EXE download for v${update.latestVersion}.`,
    };
  } catch {
    return {
      ok: false,
      mode: 'failed',
      message: 'Direct download failed — open the GitHub Releases page below.',
    };
  }
}

export function startBackgroundUpdateWatcher(
  onUpdate: (result: UpdateCheckResult) => void,
  intervalMs = 10 * 60 * 1000,
  minFocusGapMs = 60 * 1000
): () => void {
  let stopped = false;
  let lastCheckAt = 0;
  let foundUpdate = false;
  let inFlight = false;

  const runCheck = async (force = false): Promise<void> => {
    if (stopped || foundUpdate || inFlight) return;
    const now = Date.now();
    if (!force && now - lastCheckAt < minFocusGapMs) return;
    inFlight = true;
    lastCheckAt = now;
    try {
      const res = await checkForGitHubUpdate();
      if (stopped) return;
      if (res.status === 'update-available') {
        foundUpdate = true;
      }
      onUpdate(res);
    } finally {
      inFlight = false;
    }
  };

  // Gentle initial check shortly after launch
  const bootTimer = window.setTimeout(() => {
    void runCheck(true);
  }, 2000);

  // Periodic background check while game stays open
  const pollTimer = window.setInterval(() => {
    void runCheck(true);
  }, intervalMs);

  // Check silently when user switches back to the game window/tab
  const handleVisibility = () => {
    if (document.visibilityState === 'visible') {
      void runCheck(false);
    }
  };
  const handleFocus = () => {
    void runCheck(false);
  };

  document.addEventListener('visibilitychange', handleVisibility);
  window.addEventListener('focus', handleFocus);

  return () => {
    stopped = true;
    window.clearTimeout(bootTimer);
    window.clearInterval(pollTimer);
    document.removeEventListener('visibilitychange', handleVisibility);
    window.removeEventListener('focus', handleFocus);
  };
}

