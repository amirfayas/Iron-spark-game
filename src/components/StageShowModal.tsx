import { Trophy, X } from 'lucide-react';
import { STAGE_SHOWS } from '../game/data';
import { HUDState } from '../game/types';

interface StageShowModalProps {
  hud: HUDState;
  onEnterShow: (showId: string) => { ok: boolean; message: string };
  onClose: () => void;
}

export function StageShowModal({ hud, onEnterShow, onClose }: StageShowModalProps) {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#1b1f2a]/55 p-4"
      onClick={onClose}
    >
      <div
        className="flash-panel flex w-full max-w-2xl flex-col rounded-2xl p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b-2 border-[#1b1f2a]/15 pb-3">
          <div className="flex items-center gap-3">
            <Trophy className="h-6 w-6 text-[#e5a100]" />
            <h2 className="font-display text-3xl font-extrabold tracking-tight text-[#1b1f2a]">
              Pose-Off Championships
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flash-btn flex h-10 w-10 items-center justify-center rounded-xl bg-[#fffdf5] text-[#1b1f2a]"
            aria-label="Close Championships"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-3 text-sm font-semibold text-[#1b1f2a]/72">
          Hit 3 timed poses on stage! Judges score your muscles, timing, and gym lighting.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {STAGE_SHOWS.map((show) => {
            const tierOk = hud.tier.tier >= show.requiredTier;
            const cashOk = hud.cash >= show.entryFee;
            const wonBefore = hud.trophies.some((t) => t.id === show.id);

            return (
              <div
                key={show.id}
                className="flash-panel-sm flex flex-col justify-between gap-3 rounded-xl p-4"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span
                      className="text-xs font-extrabold uppercase tracking-wide"
                      style={{ color: show.accent }}
                    >
                      {show.rank} Division
                    </span>
                    {wonBefore && (
                      <span className="text-xs font-extrabold text-[#0e8a7c]">Won</span>
                    )}
                  </div>
                  <h3 className="mt-0.5 font-display text-2xl font-extrabold text-[#1b1f2a]">
                    {show.name}
                  </h3>
                  <p className="mt-1 font-mono text-xs font-semibold tabular-nums text-[#1b1f2a]/65">
                    Target {show.targetScore}/40 · Tier {show.requiredTier}+ · Prize ${show.prizeCash}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="font-mono text-xs font-bold tabular-nums text-[#1b1f2a]/65">
                    {show.entryFee === 0 ? 'Free Entry' : `Entry $${show.entryFee}`}
                  </span>
                  <button
                    type="button"
                    disabled={!tierOk || !cashOk}
                    onClick={() => {
                      const res = onEnterShow(show.id);
                      if (res.ok) onClose();
                    }}
                    className="flash-btn whitespace-nowrap rounded-lg bg-[#f24e3e] px-4 py-1.5 text-sm font-bold text-white"
                  >
                    {!tierOk ? `Need Tier ${show.requiredTier}` : !cashOk ? 'Low Cash' : 'Enter Show'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
