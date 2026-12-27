import { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Code2,
  Download,
  ExternalLink,
  Home,
  Mail,
  Maximize2,
  Minimize2,
  Music,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Settings,
  Sparkles,
  Trash2,
  User,
  Users,
  Volume2,
  VolumeX,
  WifiOff,
  X,
} from 'lucide-react';
import { MAX_PROFILES, PROFILE_ACCENTS } from '../game/data';
import { DifficultyMode, GameSettings, HUDState } from '../game/types';
import {
  checkForGitHubUpdate,
  isRunningInDesktopExe,
  triggerUpdateDownload,
  UpdateCheckResult,
} from '../game/updater';
import { APP_VERSION, GITHUB_EXE_DOWNLOAD_URL, GITHUB_RELEASES_URL, GITHUB_REPO_URL } from '../game/version';

interface SettingsModalProps {
  hud: HUDState;
  initialTab?: 'controls' | 'profiles' | 'credits';
  initialUpdateState?: UpdateCheckResult | null;
  onUpdateStateChange?: (res: UpdateCheckResult) => void;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onToggleMute: () => void;
  onToggleMusic: () => void;
  onRenameProfile: (name: string, accent: string) => void;
  onSwitchProfile: (id: string) => void;
  onDeleteProfile: (id: string) => void;
  onOpenCreateProfile: () => void;
  onResetCurrentProfile: () => void;
  onReturnTitle: () => void;
  onClose: () => void;
}

const DIFFICULTY_OPTIONS: Array<{
  id: DifficultyMode;
  label: string;
  desc: string;
  color: string;
}> = [
  { id: 'easy', label: 'Easy', desc: 'Wider sweet spot · 0.9x gain', color: '#16B5A3' },
  { id: 'normal', label: 'Normal', desc: 'Balanced timing · 1.0x gain', color: '#2E86DE' },
  { id: 'hard', label: 'Hard', desc: 'Tight zone · +20% gain · +35% $', color: '#F24E3E' },
];

export function SettingsModal({
  hud,
  initialTab = 'controls',
  initialUpdateState = null,
  onUpdateStateChange,
  onUpdateSettings,
  onToggleMute,
  onToggleMusic,
  onRenameProfile,
  onSwitchProfile,
  onDeleteProfile,
  onOpenCreateProfile,
  onResetCurrentProfile,
  onReturnTitle,
  onClose,
}: SettingsModalProps) {
  const [tab, setTab] = useState<'controls' | 'profiles' | 'credits'>(initialTab);
  const [editName, setEditName] = useState(hud.profileName);
  const [editAccent, setEditAccent] = useState(hud.avatarAccent);
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(Boolean(document.fullscreenElement));
  const [updateState, setUpdateState] = useState<UpdateCheckResult | null>(initialUpdateState);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [downloadingUpdate, setDownloadingUpdate] = useState(false);
  const [updateProgress, setUpdateProgress] = useState(0);
  const [downloadNote, setDownloadNote] = useState<string | null>(null);

  useEffect(() => {
    setEditName(hud.profileName);
    setEditAccent(hud.avatarAccent);
  }, [hud.profileId, hud.profileName, hud.avatarAccent]);

  useEffect(() => {
    if (initialUpdateState) {
      setUpdateState(initialUpdateState);
    }
  }, [initialUpdateState]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    if (!window.ironSparkDesktop?.onUpdateProgress) return;
    return window.ironSparkDesktop.onUpdateProgress((pct) => {
      setUpdateProgress(Math.max(0, Math.min(100, Math.round(pct))));
    });
  }, []);

  const handleCheckForUpdates = async () => {
    setCheckingUpdate(true);
    setDownloadNote(null);
    const result = await checkForGitHubUpdate();
    setUpdateState(result);
    onUpdateStateChange?.(result);
    setCheckingUpdate(false);
  };

  const handleDownloadUpdate = async () => {
    if (!updateState || updateState.status !== 'update-available') return;
    setDownloadingUpdate(true);
    setUpdateProgress(0);
    setDownloadNote(null);
    const res = await triggerUpdateDownload(updateState);
    setDownloadNote(res.message);
    if (res.mode !== 'restarting') {
      setDownloadingUpdate(false);
    }
  };

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen denial in restricted iframes
    }
  };

  const handleSaveRename = () => {
    const clean = editName.trim().slice(0, 16);
    if (!clean) return;
    onRenameProfile(clean, editAccent);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#1b1f2a]/58 p-4"
      onClick={onClose}
    >
      <div
        className="flash-panel flex max-h-[88vh] w-full max-w-2xl flex-col rounded-2xl p-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b-2 border-[#1b1f2a]/15 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#1b1f2a] bg-[#f7b801] text-[#1b1f2a] shadow-[2px_2px_0_#1b1f2a]">
              <Settings className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-3xl font-extrabold leading-none text-[#1b1f2a]">
                Settings
              </h2>
              <p className="mt-0.5 font-mono text-[11px] font-bold text-[#1b1f2a]/60">
                IRON SPARK v{APP_VERSION} · {hud.profileName}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flash-btn flex h-10 w-10 items-center justify-center rounded-xl bg-[#fffdf5] text-[#1b1f2a]"
            aria-label="Close Settings"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="mt-3 grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => setTab('controls')}
            className={`flash-btn flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold ${
              tab === 'controls' ? 'bg-[#1b1f2a] text-[#fffdf5]' : 'bg-[#f4ead2] text-[#1b1f2a]'
            }`}
          >
            <Volume2 className="h-3.5 w-3.5" />
            Controls & Audio
          </button>
          <button
            type="button"
            onClick={() => setTab('profiles')}
            className={`flash-btn flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold ${
              tab === 'profiles' ? 'bg-[#1b1f2a] text-[#fffdf5]' : 'bg-[#f4ead2] text-[#1b1f2a]'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            Profiles ({hud.profiles.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('credits')}
            className={`flash-btn flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold ${
              tab === 'credits' ? 'bg-[#1b1f2a] text-[#fffdf5]' : 'bg-[#f4ead2] text-[#1b1f2a]'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Credits & App
          </button>
        </div>

        {/* Tab Body */}
        <div className="comic-scroll mt-4 flex-1 space-y-4 overflow-y-auto pr-1">
          {tab === 'controls' && (
            <>
              {/* Audio Panel */}
              <div className="flash-panel-sm space-y-3 rounded-xl p-4">
                <p className="font-display text-xl font-extrabold text-[#1b1f2a]">Audio Mixer</p>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={onToggleMute}
                    className={`flash-btn flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-extrabold ${
                      hud.muted ? 'bg-[#fee2e2] text-[#b91c1c]' : 'bg-[#dbeafe] text-[#1b1f2a]'
                    }`}
                  >
                    {hud.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                    {hud.muted ? 'Master Sound: Off' : 'Master Sound: On'}
                  </button>
                  <button
                    type="button"
                    onClick={onToggleMusic}
                    className={`flash-btn flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-extrabold ${
                      hud.musicMuted ? 'bg-[#f4ead2] text-[#1b1f2a]/60' : 'bg-[#ccfbf1] text-[#0f766e]'
                    }`}
                  >
                    <Music className="h-4 w-4" />
                    {hud.musicMuted ? 'Music: Off' : 'Music: On'}
                  </button>
                </div>

                <div className="space-y-2.5 pt-1">
                  <div>
                    <div className="mb-1 flex justify-between text-xs font-extrabold text-[#1b1f2a]">
                      <span>SFX & Voice Volume</span>
                      <span className="font-mono tabular-nums">
                        {Math.round(hud.settings.sfxVolume * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round(hud.settings.sfxVolume * 100)}
                      onChange={(e) =>
                        onUpdateSettings({ sfxVolume: Number(e.target.value) / 100 })
                      }
                      className="h-2.5 w-full cursor-pointer appearance-none rounded-full border-2 border-[#1b1f2a] bg-[#f4ead2] accent-[#f24e3e]"
                    />
                  </div>

                  <div>
                    <div className="mb-1 flex justify-between text-xs font-extrabold text-[#1b1f2a]">
                      <span>Background Music Volume</span>
                      <span className="font-mono tabular-nums">
                        {Math.round(hud.settings.musicVolume * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round(hud.settings.musicVolume * 100)}
                      onChange={(e) =>
                        onUpdateSettings({ musicVolume: Number(e.target.value) / 100 })
                      }
                      className="h-2.5 w-full cursor-pointer appearance-none rounded-full border-2 border-[#1b1f2a] bg-[#f4ead2] accent-[#16b5a3]"
                    />
                  </div>
                </div>
              </div>

              {/* Difficulty */}
              <div className="flash-panel-sm space-y-2.5 rounded-xl p-4">
                <p className="font-display text-xl font-extrabold text-[#1b1f2a]">
                  Workout Difficulty
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {DIFFICULTY_OPTIONS.map((opt) => {
                    const active = hud.settings.difficulty === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onUpdateSettings({ difficulty: opt.id })}
                        className={`flash-btn rounded-xl px-3 py-2.5 text-left ${
                          active ? 'text-white' : 'bg-[#f9f3e3] text-[#1b1f2a]'
                        }`}
                        style={active ? { backgroundColor: opt.color } : undefined}
                      >
                        <p className="font-display text-lg font-extrabold leading-none">
                          {opt.label}
                        </p>
                        <p
                          className={`mt-1 text-[10px] font-bold ${
                            active ? 'text-white/90' : 'text-[#1b1f2a]/65'
                          }`}
                        >
                          {opt.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Visual & Display Toggles */}
              <div className="flash-panel-sm grid grid-cols-1 gap-2 rounded-xl p-4 sm:grid-cols-3">
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ screenShake: !hud.settings.screenShake })}
                  className={`flash-btn rounded-xl px-3 py-2 text-xs font-extrabold ${
                    hud.settings.screenShake
                      ? 'bg-[#fef08a] text-[#1b1f2a]'
                      : 'bg-[#f4ead2] text-[#1b1f2a]/60'
                  }`}
                >
                  Screen Shake: {hud.settings.screenShake ? 'On' : 'Off'}
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ showPopups: !hud.settings.showPopups })}
                  className={`flash-btn rounded-xl px-3 py-2 text-xs font-extrabold ${
                    hud.settings.showPopups
                      ? 'bg-[#fef08a] text-[#1b1f2a]'
                      : 'bg-[#f4ead2] text-[#1b1f2a]/60'
                  }`}
                >
                  Hit Popups: {hud.settings.showPopups ? 'On' : 'Off'}
                </button>
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  className="flash-btn flex items-center justify-center gap-1.5 rounded-xl bg-[#fffdf5] px-3 py-2 text-xs font-extrabold text-[#1b1f2a]"
                >
                  {isFullscreen ? (
                    <Minimize2 className="h-3.5 w-3.5" />
                  ) : (
                    <Maximize2 className="h-3.5 w-3.5" />
                  )}
                  {isFullscreen ? 'Exit Full' : 'Fullscreen'}
                </button>
              </div>

              {/* Keybindings */}
              <div className="flash-panel-sm rounded-xl p-4">
                <p className="mb-2 font-display text-xl font-extrabold text-[#1b1f2a]">
                  Keyboard Controls
                </p>
                <div className="grid grid-cols-2 gap-1.5 text-xs font-semibold text-[#1b1f2a]/85 sm:grid-cols-3">
                  <span><strong>Space / Click:</strong> Lift Rep</span>
                  <span><strong>1–9, E, C, Q, H, 0:</strong> Switch Station</span>
                  <span><strong>A / D:</strong> Sprint Stride</span>
                  <span><strong>F:</strong> Flex Pose</span>
                  <span><strong>T:</strong> Shirt On / Off</span>
                  <span><strong>W:</strong> Sip Water</span>
                  <span><strong>R:</strong> Rest Next Day</span>
                  <span><strong>B:</strong> Music On / Off</span>
                  <span><strong>M:</strong> Mute All</span>
                </div>
              </div>
            </>
          )}

          {tab === 'profiles' && (
            <>
              {/* Active Athlete Editor */}
              <div className="flash-panel-sm space-y-3 rounded-xl p-4">
                <div className="flex items-center gap-2">
                  <User className="h-5 w-5 text-[#1b1f2a]" />
                  <p className="font-display text-xl font-extrabold text-[#1b1f2a]">
                    Active Athlete
                  </p>
                </div>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <input
                    type="text"
                    maxLength={16}
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="flex-1 rounded-xl border-2 border-[#1b1f2a] bg-[#fffdf5] px-3 py-2 text-sm font-extrabold text-[#1b1f2a] outline-none focus:bg-[#fff9db]"
                    placeholder="Athlete name"
                  />
                  <button
                    type="button"
                    onClick={handleSaveRename}
                    className="flash-btn flex items-center justify-center gap-1.5 rounded-xl bg-[#f7b801] px-4 py-2 text-xs font-extrabold text-[#1b1f2a]"
                  >
                    {savedNotice ? <Check className="h-4 w-4" /> : null}
                    {savedNotice ? 'Saved!' : 'Save Name'}
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-extrabold uppercase text-[#1b1f2a]/65">
                    Color:
                  </span>
                  {PROFILE_ACCENTS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setEditAccent(item.color);
                        onRenameProfile(editName.trim() || hud.profileName, item.color);
                      }}
                      className={`h-7 w-7 rounded-lg border-2 border-[#1b1f2a] ${
                        editAccent === item.color
                          ? 'scale-110 shadow-[0_0_0_2px_#fffdf5,0_0_0_3.5px_#1b1f2a]'
                          : 'opacity-80'
                      }`}
                      style={{ backgroundColor: item.color }}
                      aria-label={item.label}
                    />
                  ))}
                </div>
              </div>

              {/* Saved Profiles Switcher */}
              <div className="flash-panel-sm space-y-2.5 rounded-xl p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-display text-xl font-extrabold text-[#1b1f2a]">
                    All Athletes ({hud.profiles.length}/{MAX_PROFILES})
                  </p>
                  <button
                    type="button"
                    disabled={hud.profiles.length >= MAX_PROFILES}
                    onClick={() => {
                      onClose();
                      onOpenCreateProfile();
                    }}
                    className="flash-btn flex items-center gap-1 rounded-lg bg-[#16b5a3] px-3 py-1.5 text-xs font-extrabold text-white"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    New Athlete
                  </button>
                </div>

                {hud.profiles.length === 0 ? (
                  <p className="py-3 text-center text-xs font-bold text-[#1b1f2a]/55">
                    No saved athletes yet. Create one to start tracking progress!
                  </p>
                ) : (
                  <div className="space-y-2">
                    {hud.profiles.map((p) => {
                      const isActive = p.id === hud.profileId;
                      const confirming = confirmDeleteId === p.id;
                      return (
                        <div
                          key={p.id}
                          className={`flex items-center gap-2.5 rounded-xl border-2 border-[#1b1f2a] p-2.5 ${
                            isActive ? 'bg-[#fff8dc]' : 'bg-[#f9f3e3]'
                          }`}
                        >
                          <div
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border-2 border-[#1b1f2a] font-display text-xl font-extrabold text-white"
                            style={{ backgroundColor: p.avatarAccent }}
                          >
                            {p.name.slice(0, 1).toUpperCase()}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-extrabold text-[#1b1f2a]">
                              {p.name}{' '}
                              {isActive && (
                                <span className="font-mono text-[10px] font-black uppercase text-[#0e8a7c]">
                                  (Current)
                                </span>
                              )}
                            </p>
                            <p className="font-mono text-[11px] font-bold tabular-nums text-[#1b1f2a]/65">
                              Day {p.day} · S{p.stageIndex}/7 · ${p.cash}
                            </p>
                          </div>
                          {confirming ? (
                            <div className="flex gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteProfile(p.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="flash-btn rounded-lg bg-[#dc2626] px-2.5 py-1 text-[11px] font-extrabold text-white"
                              >
                                Delete
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="flash-btn rounded-lg bg-[#fffdf5] px-2 py-1 text-[11px] font-extrabold text-[#1b1f2a]"
                              >
                                No
                              </button>
                            </div>
                          ) : (
                            <div className="flex gap-1.5">
                              {!isActive && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    onSwitchProfile(p.id);
                                    onClose();
                                  }}
                                  className="flash-btn flex items-center gap-1 rounded-lg bg-[#16b5a3] px-2.5 py-1.5 text-[11px] font-extrabold text-white"
                                >
                                  <Play className="h-3 w-3 fill-current" />
                                  Load
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(p.id)}
                                className="flash-btn flex h-8 w-8 items-center justify-center rounded-lg bg-[#fee2e2] text-[#b91c1c]"
                                aria-label={`Delete ${p.name}`}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Reset Active Athlete */}
              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="flash-btn flex w-full items-center justify-center gap-2 rounded-xl bg-[#fee2e2] px-4 py-2.5 text-xs font-extrabold text-[#b91c1c]"
                >
                  <RotateCcw className="h-4 w-4" />
                  Reset {hud.profileName} to Day 1
                </button>
              ) : (
                <div className="flex items-center gap-2 rounded-xl border-2 border-[#b91c1c] bg-[#fee2e2] p-2.5">
                  <span className="flex-1 text-xs font-extrabold text-[#991b1b]">
                    Reset all progress for {hud.profileName}?
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onResetCurrentProfile();
                      setConfirmReset(false);
                      onClose();
                    }}
                    className="flash-btn rounded-lg bg-[#dc2626] px-3 py-1.5 text-xs font-extrabold text-white"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="flash-btn rounded-lg bg-[#fffdf5] px-3 py-1.5 text-xs font-extrabold text-[#1b1f2a]"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </>
          )}

          {tab === 'credits' && (
            <>
              {/* Creator Credits Card */}
              <div className="flash-panel-sm rounded-xl bg-[#fff8dc] p-5 text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border-[3px] border-[#1b1f2a] bg-[#f24e3e] font-display text-3xl font-extrabold text-white shadow-[3px_3px_0_#1b1f2a]">
                  AA
                </div>
                <p className="mt-3 font-mono text-[11px] font-black uppercase tracking-widest text-[#b57c00]">
                  Creator & Lead Developer
                </p>
                <h3 className="mt-0.5 font-display text-4xl font-extrabold text-[#1b1f2a]">
                  Amir Almasi
                </h3>
                <p className="mt-1 text-xs font-bold text-[#1b1f2a]/70">
                  Game Design, Multi-Station Gym Systems, Audio & Desktop Release
                </p>

                <div className="mt-4 flex flex-col gap-2 text-left sm:flex-row">
                  <a
                    href="mailto:realamiralmasi@gmail.com"
                    className="flash-btn flex flex-1 items-center gap-2 rounded-xl bg-[#fffdf5] px-3.5 py-2.5 text-xs font-extrabold text-[#1b1f2a]"
                  >
                    <Mail className="h-4 w-4 shrink-0 text-[#f24e3e]" />
                    <span className="truncate">realamiralmasi@gmail.com</span>
                  </a>
                  <a
                    href={GITHUB_REPO_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flash-btn flex flex-1 items-center gap-2 rounded-xl bg-[#1b1f2a] px-3.5 py-2.5 text-xs font-extrabold text-white"
                  >
                    <Code2 className="h-4 w-4 shrink-0 text-[#f7b801]" />
                    <span className="truncate">github.com/amirfayas/Iron-spark-game</span>
                  </a>
                </div>
              </div>

              {/* App & Updates Quick Actions */}
              <div className="flash-panel-sm space-y-2.5 rounded-xl p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-display text-xl font-extrabold text-[#1b1f2a]">
                      Iron Spark · v{APP_VERSION}
                    </p>
                    <p className="text-xs font-bold text-[#1b1f2a]/65">
                      14 targeted gym machines · 7 transformation stages · Endless synth OST
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <button
                    type="button"
                    disabled={checkingUpdate}
                    onClick={() => void handleCheckForUpdates()}
                    className="flash-btn flex items-center justify-center gap-1.5 rounded-xl bg-[#f7b801] px-3 py-2 text-xs font-extrabold text-[#1b1f2a]"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${checkingUpdate ? 'animate-spin' : ''}`} />
                    {checkingUpdate ? 'Checking...' : 'Check for Updates'}
                  </button>
                  <a
                    href={GITHUB_EXE_DOWNLOAD_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flash-btn flex items-center justify-center gap-1.5 rounded-xl bg-[#16b5a3] px-3 py-2 text-xs font-extrabold text-white"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Windows .EXE
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      onReturnTitle();
                      onClose();
                    }}
                    className="flash-btn flex items-center justify-center gap-1.5 rounded-xl bg-[#fffdf5] px-3 py-2 text-xs font-extrabold text-[#1b1f2a]"
                  >
                    <Home className="h-3.5 w-3.5" />
                    Title Screen
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Always-Visible Check for Updates Bar */}
        <div
          className={`mt-3 rounded-xl border-2 border-[#1b1f2a] px-3.5 py-2.5 shadow-[2px_2px_0_#1b1f2a] ${
            updateState?.status === 'update-available'
              ? 'bg-[#fff8dc]'
              : updateState?.status === 'up-to-date'
              ? 'bg-[#dcfce7]'
              : updateState?.status === 'offline'
              ? 'bg-[#ffedd5]'
              : 'bg-[#f4ead2]'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              {updateState?.status === 'up-to-date' && !checkingUpdate ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803d]" />
              ) : updateState?.status === 'offline' && !checkingUpdate ? (
                <WifiOff className="h-4 w-4 shrink-0 text-[#c2410c]" />
              ) : (
                <RefreshCw
                  className={`h-4 w-4 shrink-0 text-[#1b1f2a] ${checkingUpdate ? 'animate-spin' : ''}`}
                />
              )}
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-[#1b1f2a]">
                  {checkingUpdate
                    ? 'Checking GitHub for updates...'
                    : updateState?.status === 'update-available'
                    ? `Update available: v${updateState.latestVersion} (installed v${updateState.currentVersion})`
                    : updateState?.status === 'up-to-date'
                    ? `Your game is up to date! (v${updateState.currentVersion})`
                    : updateState?.status === 'offline'
                    ? updateState.message
                    : `Updates · Installed version v${APP_VERSION}`}
                </p>
                {downloadNote && (
                  <p className="text-[11px] font-bold text-[#0f766e]">{downloadNote}</p>
                )}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              {updateState?.status === 'update-available' && (
                <button
                  type="button"
                  disabled={downloadingUpdate}
                  onClick={() => void handleDownloadUpdate()}
                  className="flash-btn flex items-center gap-1.5 rounded-lg bg-[#16b5a3] px-3 py-1.5 text-xs font-extrabold text-white"
                >
                  <Download className="h-3.5 w-3.5" />
                  {downloadingUpdate
                    ? isRunningInDesktopExe()
                      ? `Updating ${updateProgress}%`
                      : 'Downloading...'
                    : isRunningInDesktopExe()
                    ? `Update v${updateState.latestVersion}`
                    : `Download v${updateState.latestVersion}`}
                </button>
              )}

              <button
                type="button"
                disabled={checkingUpdate || downloadingUpdate}
                onClick={() => void handleCheckForUpdates()}
                className="flash-btn flex items-center gap-1.5 rounded-lg bg-[#fffdf5] px-3 py-1.5 text-xs font-extrabold text-[#1b1f2a]"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${checkingUpdate ? 'animate-spin' : ''}`} />
                {checkingUpdate
                  ? 'Checking...'
                  : updateState
                  ? 'Check Again'
                  : 'Check for Updates'}
              </button>

              {(updateState?.status === 'update-available' || updateState?.status === 'offline') && (
                <a
                  href={updateState?.status === 'update-available' ? updateState.releasesPage : GITHUB_RELEASES_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flash-btn flex h-8 w-8 items-center justify-center rounded-lg bg-[#fffdf5] text-[#1b1f2a]"
                  title="Open GitHub Releases"
                  aria-label="Open GitHub Releases"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </div>

          {updateState?.status === 'update-available' && updateState.notes && (
            <p className="mt-1.5 line-clamp-2 border-t border-[#1b1f2a]/15 pt-1.5 text-[11px] font-bold text-[#1b1f2a]/75">
              {updateState.notes}
            </p>
          )}

          {downloadingUpdate && isRunningInDesktopExe() && (
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full border border-[#1b1f2a] bg-[#fffdf5]">
              <div
                className="h-full bg-[#16b5a3] transition-all duration-150"
                style={{ width: `${updateProgress}%` }}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
