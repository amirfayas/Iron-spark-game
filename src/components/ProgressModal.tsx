import { Award, CheckCircle2, Flame, Trophy, X } from 'lucide-react';
import { HUDState } from '../game/types';

interface ProgressModalProps {
  hud: HUDState;
  onClaimQuest: (questId: string) => void;
  onClose: () => void;
}

export function ProgressModal({ hud, onClaimQuest, onClose }: ProgressModalProps) {
  const stats = [
    { label: 'Arms', value: hud.muscles.arms, color: '#F24E3E' },
    { label: 'Chest', value: hud.muscles.chest, color: '#2E86DE' },
    { label: 'Core', value: hud.muscles.core, color: '#F26419' },
    { label: 'Legs', value: hud.muscles.legs, color: '#16B5A3' },
  ];

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#1b1f2a]/55 p-4"
      onClick={onClose}
    >
      <div
        className="flash-panel flex max-h-[88vh] w-full max-w-4xl flex-col rounded-2xl p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b-2 border-[#1b1f2a]/15 pb-3">
          <div className="flex items-center gap-3">
            <Award className="h-6 w-6 text-[#e5a100]" />
            <h2 className="font-display text-3xl font-extrabold tracking-tight text-[#1b1f2a]">
              {hud.profileName}&apos;s Transformation & Quests
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flash-btn flex h-10 w-10 items-center justify-center rounded-xl bg-[#fffdf5] text-[#1b1f2a]"
            aria-label="Close Progress"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="comic-scroll mt-4 grid grid-cols-1 gap-5 overflow-y-auto pr-1 lg:grid-cols-2">
          {/* Muscle Stats & Summary */}
          <section className="space-y-4">
            <div className="flash-panel-sm rounded-xl p-4">
              <div className="flex items-baseline justify-between">
                <h3 className="font-display text-2xl font-extrabold text-[#1b1f2a]">
                  {hud.tier.name}
                </h3>
                <span className="font-mono text-sm font-bold tabular-nums text-[#1b1f2a]/65">
                  Tier {hud.tier.tier} · {Math.round(hud.overall)}%
                </span>
              </div>
              {hud.nextTier && (
                <p className="mt-1 text-xs font-semibold text-[#1b1f2a]/65">
                  Next: {hud.nextTier.name} at {hud.nextTier.minOverall}% overall
                </p>
              )}

              <div className="mt-4 space-y-3">
                {stats.map((s) => (
                  <div key={s.label}>
                    <div className="mb-1 flex justify-between text-xs font-bold text-[#1b1f2a]">
                      <span>{s.label}</span>
                      <span className="font-mono tabular-nums">{Math.min(100, Math.round(s.value))}%</span>
                    </div>
                    <div className="h-3.5 w-full overflow-hidden rounded-full border-2 border-[#1b1f2a] bg-[#f4ead2]">
                      <div
                        className="h-full transition-[width] duration-300"
                        style={{
                          width: `${Math.min(100, s.value)}%`,
                          backgroundColor: s.color,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex flex-wrap gap-4 border-t-2 border-[#1b1f2a]/10 pt-3 text-xs font-bold text-[#1b1f2a]/75">
                <span>Reps: <strong className="font-mono tabular-nums text-[#1b1f2a]">{hud.totalReps}</strong></span>
                <span>Perfect: <strong className="font-mono tabular-nums text-[#1b1f2a]">{hud.perfectReps}</strong></span>
                <span>Best Streak: <strong className="font-mono tabular-nums text-[#1b1f2a]">{hud.bestCombo}</strong></span>
              </div>
            </div>

            {/* Daily Quests */}
            <div className="flash-panel-sm rounded-xl p-4">
              <div className="mb-3 flex items-center gap-2">
                <Flame className="h-5 w-5 text-[#f24e3e]" />
                <h3 className="font-display text-2xl font-extrabold text-[#1b1f2a]">
                  Day {hud.day} Quests
                </h3>
              </div>

              <div className="space-y-2.5">
                {hud.dailyQuests.map((q) => {
                  const done = q.progress >= q.target;
                  return (
                    <div
                      key={q.id}
                      className="flex items-center justify-between gap-3 rounded-lg border-2 border-[#1b1f2a]/15 bg-[#f9f3e3] px-3 py-2.5"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-[#1b1f2a]">{q.label}</p>
                        <p className="font-mono text-xs tabular-nums text-[#1b1f2a]/65">
                          {Math.min(q.target, q.progress)} / {q.target} · Reward ${q.rewardCash}
                        </p>
                      </div>

                      {q.claimed ? (
                        <span className="flex items-center gap-1 text-xs font-bold text-[#0e8a7c]">
                          <CheckCircle2 className="h-4 w-4" /> Claimed
                        </span>
                      ) : done ? (
                        <button
                          type="button"
                          onClick={() => onClaimQuest(q.id)}
                          className="flash-btn whitespace-nowrap rounded-lg bg-[#f7b801] px-3 py-1.5 text-xs font-extrabold text-[#1b1f2a]"
                        >
                          Claim ${q.rewardCash}
                        </button>
                      ) : (
                        <span className="font-mono text-xs font-bold text-[#1b1f2a]/45">Active</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Before & After Album + Trophies */}
          <section className="space-y-4">
            <div className="flash-panel-sm rounded-xl p-4">
              <h3 className="font-display text-2xl font-extrabold text-[#1b1f2a]">
                Before & After Album
              </h3>
              <p className="mt-0.5 text-xs font-semibold text-[#1b1f2a]/65">
                Snapshots are saved automatically at each body detail stage (7 total).
              </p>

              <div className="mt-3 grid grid-cols-3 gap-2.5">
                {hud.snapshots.length === 0 ? (
                  <p className="col-span-3 py-6 text-center text-sm font-semibold text-[#1b1f2a]/50">
                    Start training to capture your transformation!
                  </p>
                ) : (
                  hud.snapshots.map((snap) => (
                    <div
                      key={snap.tier}
                      className="overflow-hidden rounded-xl border-2 border-[#1b1f2a] bg-[#f4ead2]"
                    >
                      <img
                        src={snap.dataUrl}
                        alt={`${snap.tierName} snapshot`}
                        className="h-28 w-full object-contain bg-[#f4ead2]"
                      />
                      <div className="border-t-2 border-[#1b1f2a] bg-[#fffdf5] px-2 py-1 text-center">
                        <p className="truncate text-[11px] font-extrabold text-[#1b1f2a]">
                          {snap.tierName}
                        </p>
                        <p className="font-mono text-[10px] tabular-nums text-[#1b1f2a]/60">
                          Stage {snap.tier} · {Math.round(snap.overall)}%
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Trophies */}
            <div className="flash-panel-sm rounded-xl p-4">
              <div className="mb-2 flex items-center gap-2">
                <Trophy className="h-5 w-5 text-[#e5a100]" />
                <h3 className="font-display text-2xl font-extrabold text-[#1b1f2a]">
                  Trophies Won ({hud.trophies.length})
                </h3>
              </div>
              {hud.trophies.length === 0 ? (
                <p className="py-3 text-sm font-semibold text-[#1b1f2a]/55">
                  No trophies yet. Enter the Stage Show when ready!
                </p>
              ) : (
                <div className="space-y-2">
                  {hud.trophies.slice(-5).reverse().map((t, i) => (
                    <div
                      key={`${t.id}_${i}`}
                      className="flex items-center justify-between rounded-lg border-2 border-[#1b1f2a]/15 bg-[#fff8dc] px-3 py-2 text-sm font-bold"
                    >
                      <span>{t.name} ({t.rank})</span>
                      <span className="font-mono tabular-nums text-[#b57c00]">
                        {t.score}/40 · Day {t.day}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
