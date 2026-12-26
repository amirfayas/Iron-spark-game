import { FormEvent, useState } from 'react';
import { Play, Plus, Trash2, Trophy, User, Users, X } from 'lucide-react';
import { MAX_PROFILES, PROFILE_ACCENTS } from '../game/data';
import { PlayerProfileMeta } from '../game/types';

interface ProfileModalProps {
  profiles: PlayerProfileMeta[];
  activeProfileId: string | null;
  initialMode?: 'create' | 'list';
  allowClose?: boolean;
  onCreateProfile: (name: string, accent: string) => void;
  onSelectProfile: (id: string) => void;
  onDeleteProfile: (id: string) => void;
  onClose: () => void;
}

export function ProfileModal({
  profiles,
  activeProfileId,
  initialMode,
  allowClose = true,
  onCreateProfile,
  onSelectProfile,
  onDeleteProfile,
  onClose,
}: ProfileModalProps) {
  const canCreateMore = profiles.length < MAX_PROFILES;
  const startMode = initialMode ?? (profiles.length === 0 ? 'create' : 'list');
  const [mode, setMode] = useState<'create' | 'list'>(
    startMode === 'create' && canCreateMore ? 'create' : profiles.length > 0 ? 'list' : 'create'
  );
  const [name, setName] = useState('');
  const [accent, setAccent] = useState(
    PROFILE_ACCENTS[profiles.length % PROFILE_ACCENTS.length].color
  );
  const [error, setError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const handleCreate = (e: FormEvent) => {
    e.preventDefault();
    const clean = name.trim().slice(0, 16);
    if (!clean) {
      setError('Please enter your athlete name.');
      return;
    }
    setError(null);
    onCreateProfile(clean, accent);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1b1f2a]/60 p-4"
      onClick={() => {
        if (allowClose) onClose();
      }}
    >
      <div
        className="flash-panel flex max-h-[90vh] w-full max-w-lg flex-col rounded-2xl p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b-2 border-[#1b1f2a]/15 pb-3">
          <div className="flex items-center gap-2.5">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#1b1f2a] text-white shadow-[2px_2px_0_#1b1f2a]"
              style={{ backgroundColor: mode === 'create' ? accent : '#16b5a3' }}
            >
              {mode === 'create' ? <User className="h-5 w-5" /> : <Users className="h-5 w-5" />}
            </div>
            <div>
              <h2 className="font-display text-3xl font-extrabold leading-none text-[#1b1f2a]">
                {mode === 'create' ? 'Create Your Athlete' : 'Athlete Profiles'}
              </h2>
              <p className="mt-0.5 text-xs font-bold text-[#1b1f2a]/60">
                {profiles.length} / {MAX_PROFILES} saved slots on this device
              </p>
            </div>
          </div>

          {allowClose && (
            <button
              type="button"
              onClick={onClose}
              className="flash-btn flex h-10 w-10 items-center justify-center rounded-xl bg-[#fffdf5] text-[#1b1f2a]"
              aria-label="Close Profiles"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {profiles.length > 0 && (
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => setMode('list')}
              className={`flash-btn flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold ${
                mode === 'list' ? 'bg-[#1b1f2a] text-[#fffdf5]' : 'bg-[#f4ead2] text-[#1b1f2a]'
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              Saved Athletes ({profiles.length})
            </button>
            <button
              type="button"
              disabled={!canCreateMore}
              onClick={() => {
                setError(null);
                setMode('create');
              }}
              className={`flash-btn flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold ${
                mode === 'create' ? 'bg-[#f7b801] text-[#1b1f2a]' : 'bg-[#f4ead2] text-[#1b1f2a]'
              }`}
            >
              <Plus className="h-3.5 w-3.5" />
              {canCreateMore ? 'New Athlete' : 'Slots Full'}
            </button>
          </div>
        )}

        {mode === 'create' ? (
          <form onSubmit={handleCreate} className="mt-4 space-y-4">
            <div className="flex flex-col items-center gap-3 rounded-xl border-2 border-[#1b1f2a]/15 bg-[#f9f3e3] p-4">
              <div
                className="flex h-16 w-16 items-center justify-center rounded-2xl border-[3px] border-[#1b1f2a] font-display text-4xl font-extrabold text-white shadow-[3px_3px_0_#1b1f2a]"
                style={{ backgroundColor: accent }}
              >
                {(name.trim()[0] || 'A').toUpperCase()}
              </div>
              <p className="text-center text-xs font-bold text-[#1b1f2a]/70">
                Every athlete keeps their own muscles, outfits, cash, trophies, and transformation album.
              </p>
            </div>

            <div>
              <label
                htmlFor="athlete-name-input"
                className="mb-1.5 block text-xs font-extrabold uppercase tracking-wide text-[#1b1f2a]"
              >
                Athlete Name (max 16 chars)
              </label>
              <input
                id="athlete-name-input"
                type="text"
                maxLength={16}
                autoFocus
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="e.g. Amir, Max, Titan..."
                className="w-full rounded-xl border-[2.5px] border-[#1b1f2a] bg-[#fffdf5] px-4 py-2.5 text-base font-extrabold text-[#1b1f2a] shadow-[2px_2px_0_#1b1f2a] outline-none placeholder:text-[#1b1f2a]/35 focus:bg-[#fff9db]"
              />
              {error && (
                <p className="mt-1.5 text-xs font-extrabold text-[#dc2626]">{error}</p>
              )}
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-extrabold uppercase tracking-wide text-[#1b1f2a]">
                Badge Color
              </span>
              <div className="grid grid-cols-6 gap-2">
                {PROFILE_ACCENTS.map((item) => {
                  const selected = accent === item.color;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setAccent(item.color)}
                      className={`flex h-10 items-center justify-center rounded-xl border-[2.5px] border-[#1b1f2a] transition-transform ${
                        selected
                          ? 'scale-105 shadow-[0_0_0_2px_#fffdf5,0_0_0_4.5px_#1b1f2a]'
                          : 'opacity-80 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: item.color }}
                      title={item.label}
                      aria-label={item.label}
                    >
                      {selected && (
                        <span className="h-2.5 w-2.5 rounded-full border border-[#1b1f2a] bg-white" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              className="flash-btn flex w-full items-center justify-center gap-2 rounded-2xl bg-[#f24e3e] px-6 py-3 font-display text-2xl font-extrabold tracking-wide text-white"
            >
              <Play className="h-5 w-5 fill-current" />
              Start Training
            </button>
          </form>
        ) : (
          <div className="comic-scroll mt-4 space-y-2.5 overflow-y-auto pr-1">
            {profiles.map((p) => {
              const isActive = p.id === activeProfileId;
              const isConfirming = confirmDeleteId === p.id;
              return (
                <div
                  key={p.id}
                  className={`flex items-center gap-3 rounded-xl border-[2.5px] border-[#1b1f2a] p-3 shadow-[2px_2px_0_#1b1f2a] ${
                    isActive ? 'bg-[#fff8dc]' : 'bg-[#f9f3e3]'
                  }`}
                >
                  <div
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-[#1b1f2a] font-display text-2xl font-extrabold text-white"
                    style={{ backgroundColor: p.avatarAccent }}
                  >
                    {p.name.slice(0, 1).toUpperCase()}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate font-display text-xl font-extrabold leading-none text-[#1b1f2a]">
                        {p.name}
                      </p>
                      {isActive && (
                        <span className="font-mono text-[10px] font-black uppercase text-[#0e8a7c]">
                          Active
                        </span>
                      )}
                    </div>
                    <p className="mt-1 font-mono text-[11px] font-bold tabular-nums text-[#1b1f2a]/70">
                      Day {p.day} · S{p.stageIndex}/7 {p.stageName} · ${p.cash}
                      {p.trophies > 0 ? ` · ` : ''}
                      {p.trophies > 0 && (
                        <span className="inline-flex items-center gap-0.5 text-[#b57c00]">
                          <Trophy className="inline h-3 w-3" />
                          {p.trophies}
                        </span>
                      )}
                    </p>
                  </div>

                  {isConfirming ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteProfile(p.id);
                          setConfirmDeleteId(null);
                        }}
                        className="flash-btn rounded-lg bg-[#dc2626] px-2.5 py-1.5 text-[11px] font-extrabold text-white"
                      >
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="flash-btn rounded-lg bg-[#fffdf5] px-2 py-1.5 text-[11px] font-extrabold text-[#1b1f2a]"
                      >
                        No
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectProfile(p.id);
                          onClose();
                        }}
                        className="flash-btn flex items-center gap-1 rounded-xl bg-[#16b5a3] px-3 py-2 text-xs font-extrabold text-white"
                      >
                        <Play className="h-3.5 w-3.5 fill-current" />
                        Play
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(p.id)}
                        className="flash-btn flex h-9 w-9 items-center justify-center rounded-xl bg-[#fee2e2] text-[#b91c1c]"
                        aria-label={`Delete ${p.name}`}
                        title={`Delete ${p.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
