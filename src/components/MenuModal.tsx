import { useState } from 'react';
import { Download, Home, RotateCcw, Volume2, VolumeX, X } from 'lucide-react';
import { HUDState } from '../game/types';

interface MenuModalProps {
  hud: HUDState;
  onToggleMute: () => void;
  onDownloadStandalone: () => void;
  onReturnTitle: () => void;
  onResetGame: () => void;
  onClose: () => void;
}

export function MenuModal({
  hud,
  onToggleMute,
  onDownloadStandalone,
  onReturnTitle,
  onResetGame,
  onClose,
}: MenuModalProps) {
  const [confirmReset, setConfirmReset] = useState(false);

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
          <h2 className="font-display text-3xl font-extrabold text-[#1b1f2a]">Menu</h2>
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
            <span><strong>1–5:</strong> Switch Station</span>
            <span><strong>F:</strong> Flex Pose</span>
            <span><strong>W:</strong> Sip Water</span>
            <span><strong>R:</strong> Rest Next Day</span>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onToggleMute}
            className="flash-btn flex items-center justify-center gap-2 rounded-xl bg-[#f4ead2] px-4 py-2.5 text-sm font-bold text-[#1b1f2a]"
          >
            {hud.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            {hud.muted ? 'Sound: Off' : 'Sound: On'}
          </button>

          <button
            type="button"
            onClick={onDownloadStandalone}
            className="flash-btn flex items-center justify-center gap-2 rounded-xl bg-[#16b5a3] px-4 py-2.5 text-sm font-bold text-white"
          >
            <Download className="h-4 w-4" />
            Download PC Standalone (.html)
          </button>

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
