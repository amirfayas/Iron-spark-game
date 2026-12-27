import { useState } from 'react';
import {
  Download,
  ExternalLink,
  Home,
  RefreshCw,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { HUDState } from '../game/types';
import { checkForGitHubUpdate, triggerUpdateDownload, UpdateCheckResult } from '../game/updater';
import { APP_VERSION, GITHUB_EXE_DOWNLOAD_URL, GITHUB_RELEASES_URL } from '../game/version';

interface MenuModalProps {
  hud: HUDState;
  initialUpdateState?: UpdateCheckResult | null;
  onToggleMute: () => void;
  onDownloadStandalone: () => void;
  onReturnTitle: () => void;
  onResetGame: () => void;
  onClose: () => void;
}

export function MenuModal({
  hud,
  initialUpdateState = null,
  onToggleMute,
  onDownloadStandalone,
  onReturnTitle,
  onResetGame,
  onClose,
}: MenuModalProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [checking, setChecking] = useState(false);
  const [updateState, setUpdateState] = useState<UpdateCheckResult | null>(initialUpdateState);
  const [downloadingUpdate, setDownloadingUpdate] = useState(false);

  const handleCheckUpdates = async () => {
    setChecking(true);
    const result = await checkForGitHubUpdate();
    setUpdateState(result);
    setChecking(false);
  };

  const handleDownloadUpdate = async () => {
    if (!updateState || updateState.status !== 'update-available') return;
    setDownloadingUpdate(true);
    const res = await triggerUpdateDownload(updateState);
    if (res.mode !== 'restarting') {
      setDownloadingUpdate(false);
    }
    if (!res.ok) {
      setUpdateState({
        ...updateState,
        notes: res.message,
      });
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#1b1f2a]/55 p-4"
      onClick={onClose}
    >
      <div
        className="flash-panel w-full max-w-md rounded-2xl p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b-2 border-[#1b1f2a]/15 pb-3">
          <div className="flex items-baseline gap-2.5">
            <h2 className="font-display text-3xl font-extrabold text-[#1b1f2a]">Menu</h2>
            <span className="font-mono text-xs font-bold text-[#1b1f2a]/55">v{APP_VERSION}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flash-btn flex h-10 w-10 items-center justify-center rounded-xl bg-[#fffdf5] text-[#1b1f2a]"
            aria-label="Close Menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-2.5 text-sm font-semibold text-[#1b1f2a]/80">
          <p className="font-display text-lg font-extrabold text-[#1b1f2a]">Controls</p>
          <div className="grid grid-cols-2 gap-1.5 rounded-xl border-2 border-[#1b1f2a]/12 bg-[#f9f3e3] p-3 text-xs">
            <span><strong>Space / Click:</strong> Lift Rep</span>
            <span><strong>A / D:</strong> Sprint Stride</span>
            <span><strong>1–9, E, C, Q, H, 0:</strong> Switch Station</span>
            <span><strong>F:</strong> Flex Pose</span>
            <span><strong>T:</strong> Shirt Off / On</span>
            <span><strong>W:</strong> Sip Water</span>
            <span><strong>R:</strong> Rest Next Day</span>
            <span><strong>B:</strong> Music On / Off</span>
            <span><strong>M:</strong> Mute All</span>
          </div>
        </div>

        {/* GitHub Update Section */}
        <div className="mt-4 rounded-xl border-2 border-[#1b1f2a]/15 bg-[#f9f3e3] p-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="font-display text-lg font-extrabold leading-tight text-[#1b1f2a]">
                GitHub Updates
              </p>
              <p className="text-xs font-semibold text-[#1b1f2a]/65">
                {updateState?.status === 'update-available'
                  ? `New version v${updateState.latestVersion} is ready!`
                  : updateState?.status === 'up-to-date'
                  ? `Up to date (v${updateState.latestVersion}).`
                  : updateState?.status === 'offline'
                  ? updateState.message
                  : `Installed version: v${APP_VERSION}`}
              </p>
            </div>
            <button
              type="button"
              disabled={checking}
              onClick={handleCheckUpdates}
              className="flash-btn flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#fffdf5] px-3 py-1.5 text-xs font-extrabold text-[#1b1f2a]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${checking ? 'animate-spin' : ''}`} />
              {checking ? 'Checking...' : 'Check'}
            </button>
          </div>

          {updateState?.status === 'update-available' && (
            <div className="mt-2.5 space-y-2 border-t-2 border-[#1b1f2a]/10 pt-2.5">
              {updateState.notes && (
                <p className="text-xs font-semibold text-[#1b1f2a]/80">{updateState.notes}</p>
              )}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={downloadingUpdate}
                  onClick={handleDownloadUpdate}
                  className="flash-btn flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#16b5a3] px-3 py-1.5 text-xs font-extrabold text-white"
                >
                  <Download className="h-3.5 w-3.5" />
                  {downloadingUpdate ? 'Downloading...' : `Download v${updateState.latestVersion}`}
                </button>
                <a
                  href={updateState.releasesPage}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flash-btn flex items-center justify-center gap-1 rounded-lg bg-[#fffdf5] px-3 py-1.5 text-xs font-extrabold text-[#1b1f2a]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Release
                </a>
              </div>
            </div>
          )}
        </div>

        <div className="mt-4 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onToggleMute}
            className="flash-btn flex items-center justify-center gap-2 rounded-xl bg-[#f4ead2] px-4 py-2.5 text-sm font-bold text-[#1b1f2a]"
          >
            {hud.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            {hud.muted ? 'Sound: Off' : 'Sound: On'}
          </button>

          <a
            href={GITHUB_EXE_DOWNLOAD_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flash-btn flex items-center justify-center gap-2 rounded-xl bg-[#f24e3e] px-4 py-2.5 text-sm font-bold text-white"
          >
            <Download className="h-4 w-4" />
            Download Windows (.exe)
          </a>

          <button
            type="button"
            onClick={onDownloadStandalone}
            className="flash-btn flex items-center justify-center gap-2 rounded-xl bg-[#16b5a3] px-4 py-2 text-xs font-bold text-white"
          >
            <Download className="h-3.5 w-3.5" />
            Download Offline HTML File
          </button>

          <a
            href={GITHUB_RELEASES_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flash-btn flex items-center justify-center gap-2 rounded-xl bg-[#fffdf5] px-4 py-2 text-xs font-extrabold text-[#1b1f2a]"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Open GitHub Releases Page
          </a>

          <button
            type="button"
            onClick={() => {
              onReturnTitle();
              onClose();
            }}
            className="flash-btn flex items-center justify-center gap-2 rounded-xl bg-[#fffdf5] px-4 py-2.5 text-sm font-bold text-[#1b1f2a]"
          >
            <Home className="h-4 w-4" />
            Title Screen
          </button>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="flash-btn flex items-center justify-center gap-2 rounded-xl bg-[#fee2e2] px-4 py-2.5 text-sm font-bold text-[#b91c1c]"
            >
              <RotateCcw className="h-4 w-4" />
              Reset Progress
            </button>
          ) : (
            <div className="flex items-center gap-2 rounded-xl border-2 border-[#b91c1c] bg-[#fee2e2] p-2">
              <span className="flex-1 text-xs font-bold text-[#991b1b]">Start over from Day 1?</span>
              <button
                type="button"
                onClick={() => {
                  onResetGame();
                  setConfirmReset(false);
                  onClose();
                }}
                className="flash-btn rounded-lg bg-[#dc2626] px-3 py-1.5 text-xs font-bold text-white"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="flash-btn rounded-lg bg-[#fffdf5] px-3 py-1.5 text-xs font-bold text-[#1b1f2a]"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
