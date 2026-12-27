/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Award,
  ChevronLeft,
  ChevronRight,
  Download,
  Droplets,
  Dumbbell,
  Flame,
  Menu,
  Minus,
  Moon,
  Music,
  Plus,
  Settings,
  Shirt,
  ShoppingBag,
  Sparkles,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { MenuModal } from './components/MenuModal';
import { ProfileModal } from './components/ProfileModal';
import { ProgressModal } from './components/ProgressModal';
import { SettingsModal } from './components/SettingsModal';
import { ShopModal } from './components/ShopModal';
import { StageShowModal } from './components/StageShowModal';
import { EXERCISES, MAX_PROFILES, MUSCLE_EXERCISE_GROUPS } from './game/data';
import { IronSparkEngine } from './game/engine';
import { HUDState } from './game/types';
import { startBackgroundUpdateWatcher, UpdateCheckResult } from './game/updater';
import { GITHUB_EXE_DOWNLOAD_URL } from './game/version';

type ActiveModal = 'none' | 'shop' | 'progress' | 'show' | 'menu' | 'settings' | 'profiles';
type MuscleFilterId = (typeof MUSCLE_EXERCISE_GROUPS)[number]['id'];

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<IronSparkEngine | null>(null);
  const [hud, setHud] = useState<HUDState | null>(null);
  const [modal, setModal] = useState<ActiveModal>('none');
  const [profileModalMode, setProfileModalMode] = useState<'create' | 'list'>('list');
  const [muscleFilter, setMuscleFilter] = useState<MuscleFilterId>('all');
  const [downloadToast, setDownloadToast] = useState<string | null>(null);
  const [updateInfo, setUpdateInfo] = useState<UpdateCheckResult | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new IronSparkEngine(canvas, (nextHud) => {
      setHud(nextHud);
    });
    engineRef.current = engine;
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  // Pause workout physics gently when modal is open
  useEffect(() => {
    engineRef.current?.setPaused(modal !== 'none');
  }, [modal]);

  // Silently check GitHub for updates in the background (launch, periodic, and on window focus)
  useEffect(() => {
    return startBackgroundUpdateWatcher((res) => {
      if (res.status === 'update-available') {
        setUpdateInfo(res);
      }
    });
  }, []);

  const handleDownloadStandalone = useCallback(async () => {
    try {
      const res = await fetch('/IronSpark-Standalone.html');
      if (!res.ok) throw new Error('Standalone file not available');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'IronSpark-Standalone.html';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setDownloadToast('Saved IronSpark-Standalone.html — double-click to play offline!');
    } catch {
      setDownloadToast('Standalone file is being generated. Try again shortly.');
    }
    window.setTimeout(() => setDownloadToast(null), 4000);
  }, []);

  const currentEx = hud ? EXERCISES[hud.exercise] : EXERCISES.curls;
  const currentWeightDisplay = hud
    ? `${currentEx.weights[Math.max(0, hud.weightLevel - 1)]} ${currentEx.weightUnits}`
    : '';
  const claimableQuests = hud
    ? hud.dailyQuests.filter((q) => !q.claimed && q.progress >= q.target).length
    : 0;
  const visibleExercises =
    MUSCLE_EXERCISE_GROUPS.find((g) => g.id === muscleFilter)?.exercises ??
    MUSCLE_EXERCISE_GROUPS[0].exercises;
  const openProfiles = useCallback((mode: 'create' | 'list') => {
    setProfileModalMode(mode);
    setModal('profiles');
  }, []);

  const isStationRoom = Boolean(hud && hud.screen === 'PLAYING' && hud.viewMode === 'station');

  return (
    <div className="relative flex h-screen w-screen flex-col overflow-hidden bg-[#f4ead2] text-[#1b1f2a]">
      {/* TOP BAR (hidden inside dedicated full-screen exercise rooms!) */}
      {!isStationRoom && (
      <header className="z-20 flex h-14 shrink-0 items-center justify-between gap-4 border-b-[3px] border-[#1b1f2a] bg-[#fffdf5] px-4">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => engineRef.current?.returnToTitle()}
          className="flex items-center gap-2 whitespace-nowrap font-display text-2xl font-extrabold tracking-tight text-[#1b1f2a] shrink-0"
        >
          <Dumbbell className="h-6 w-6 text-[#f24e3e]" />
          <span>IRON SPARK</span>
        </button>

        {/* Zone 2: Live HUD Metrics (compact, unboxed tabular text) */}
        {hud && hud.screen !== 'TITLE_MENU' && (
          <div className="hidden items-center gap-5 text-sm font-bold lg:flex">
            <span className="whitespace-nowrap font-mono tabular-nums text-[#1b1f2a]/75">
              Day {hud.day}
            </span>
            <span className="whitespace-nowrap font-mono text-base font-extrabold tabular-nums text-[#0e8a7c]">
              ${hud.cash}
            </span>

            {/* Energy Bar */}
            <div className="flex items-center gap-2 whitespace-nowrap">
              <Zap className="h-4 w-4 text-[#2e86de]" />
              <div className="h-3.5 w-24 overflow-hidden rounded-full border-2 border-[#1b1f2a] bg-[#f4ead2]">
                <div
                  className="h-full transition-[width] duration-150"
                  style={{
                    width: `${Math.min(100, (hud.energy / hud.maxEnergy) * 100)}%`,
                    backgroundColor: hud.energy < 20 ? '#F24E3E' : '#2E86DE',
                  }}
                />
              </div>
              <span className="w-12 font-mono text-xs tabular-nums">
                {hud.energy}/{hud.maxEnergy}
              </span>
            </div>

            {/* Pump Meter */}
            <div className="flex items-center gap-2 whitespace-nowrap">
              <Flame className="h-4 w-4 text-[#f24e3e]" />
              <div className="h-3.5 w-20 overflow-hidden rounded-full border-2 border-[#1b1f2a] bg-[#f4ead2]">
                <div
                  className="h-full transition-[width] duration-150"
                  style={{
                    width: `${hud.pump}%`,
                    backgroundColor: hud.megaPump ? '#F7B801' : '#F24E3E',
                  }}
                />
              </div>
              <span className="font-mono text-xs tabular-nums">
                {hud.megaPump ? 'MAX!' : `${hud.pump}%`}
              </span>
            </div>

            <span className="whitespace-nowrap text-xs font-extrabold text-[#1b1f2a]/75">
              {hud.tier.name} · T{hud.tier.tier}
            </span>
          </div>
        )}

        {/* Zone 3: Primary Actions */}
        <div className="flex items-center gap-2 shrink-0">
          {hud && hud.screen !== 'TITLE_MENU' && (
            <>
              <button
                type="button"
                onClick={() => openProfiles('list')}
                className="flash-btn hidden items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#fffdf5] px-2.5 py-1.5 text-xs font-extrabold text-[#1b1f2a] xl:flex"
                title="Switch or Manage Athlete Profiles"
              >
                <span
                  className="inline-flex h-5 w-5 items-center justify-center rounded-md border border-[#1b1f2a] font-display text-xs font-black text-white"
                  style={{ backgroundColor: hud.avatarAccent }}
                >
                  {hud.profileName.slice(0, 1).toUpperCase()}
                </span>
                <span className="max-w-[84px] truncate">{hud.profileName}</span>
              </button>
              <button
                type="button"
                onClick={() => setModal('shop')}
                className="flash-btn flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#f7b801] px-3 py-1.5 text-xs font-extrabold text-[#1b1f2a]"
              >
                <ShoppingBag className="h-4 w-4" />
                Shop
              </button>
              <button
                type="button"
                onClick={() => setModal('progress')}
                className="flash-btn relative flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#fffdf5] px-3 py-1.5 text-xs font-extrabold text-[#1b1f2a]"
              >
                <Award className="h-4 w-4 text-[#e5a100]" />
                Stats
                {claimableQuests > 0 && (
                  <span className="font-mono text-[11px] font-black text-[#f24e3e]">
                    ({claimableQuests})
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setModal('show')}
                className="flash-btn flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#f24e3e] px-3 py-1.5 text-xs font-extrabold text-white"
              >
                <Trophy className="h-4 w-4" />
                Show
              </button>
            </>
          )}

          {updateInfo?.status === 'update-available' && (
            <button
              type="button"
              onClick={() => setModal('menu')}
              className="flash-btn whitespace-nowrap rounded-xl bg-[#f7b801] px-2.5 py-1.5 text-xs font-extrabold text-[#1b1f2a]"
            >
              Update v{updateInfo.latestVersion}
            </button>
          )}

          <a
            href={GITHUB_EXE_DOWNLOAD_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flash-btn hidden items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#16b5a3] px-3 py-1.5 text-xs font-extrabold text-white sm:flex"
            title="Download single-file portable Windows IronSpark.exe from GitHub Releases"
          >
            <Download className="h-4 w-4" />
            EXE
          </a>

          <button
            type="button"
            onClick={() => engineRef.current?.toggleMusic()}
            className={`flash-btn flex h-9 w-9 items-center justify-center rounded-xl ${
              hud?.musicMuted ? 'bg-[#f4ead2] text-[#1b1f2a]/45' : 'bg-[#fffdf5] text-[#0e8a7c]'
            }`}
            title={hud?.musicMuted ? 'Turn Music On (B)' : 'Turn Music Off (B)'}
            aria-label={hud?.musicMuted ? 'Enable Music' : 'Disable Music'}
          >
            <Music className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => engineRef.current?.toggleMute()}
            className="flash-btn flex h-9 w-9 items-center justify-center rounded-xl bg-[#fffdf5] text-[#1b1f2a]"
            title={hud?.muted ? 'Unmute All Audio (M)' : 'Mute All Audio (M)'}
            aria-label={hud?.muted ? 'Unmute Sound' : 'Mute Sound'}
          >
            {hud?.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => setModal('settings')}
            className="flash-btn relative flex h-9 w-9 items-center justify-center rounded-xl bg-[#fffdf5] text-[#1b1f2a]"
            title="Settings, Profiles, Updates & Credits"
            aria-label="Open Settings"
          >
            <Settings className="h-4 w-4" />
            {updateInfo?.status === 'update-available' && (
              <span
                className="absolute -top-1 -right-1 h-3 w-3 rounded-full border-2 border-[#1b1f2a] bg-[#f24e3e]"
                aria-hidden="true"
              />
            )}
          </button>

          {hud && hud.screen !== 'TITLE_MENU' && (
            <button
              type="button"
              onClick={() => setModal('menu')}
              className="flash-btn flex h-9 w-9 items-center justify-center rounded-xl bg-[#fffdf5] text-[#1b1f2a]"
              aria-label="Open Menu"
              title="Menu & Updates"
            >
              <Menu className="h-4 w-4" />
            </button>
          )}
        </div>
      </header>
      )}

      {/* MAIN CANVAS VIEWPORT */}
      <main className="relative min-h-0 flex-1 overflow-hidden">
        <canvas
          ref={canvasRef}
          className="block h-full w-full cursor-pointer touch-none"
        />

        {/* Compact Mobile Stats Strip (shown only < lg while playing in Hub) */}
        {hud && hud.screen === 'PLAYING' && !isStationRoom && (
          <div className="pointer-events-none absolute top-2 left-3 right-3 flex items-center justify-between text-xs font-extrabold lg:hidden">
            <span className="flash-panel-sm rounded-lg px-2.5 py-1 font-mono tabular-nums text-[#0e8a7c]">
              D{hud.day} · ${hud.cash}
            </span>
            <span className="flash-panel-sm rounded-lg px-2.5 py-1 font-mono tabular-nums text-[#2e86de]">
              EN {hud.energy}/{hud.maxEnergy} · PUMP {hud.megaPump ? 'MAX' : `${hud.pump}%`}
            </span>
          </div>
        )}

        {/* DEDICATED FULL-SCREEN EXERCISE ROOM FLOATING HUD */}
        {hud && isStationRoom && (
          <>
            {/* Top-left: Back to Gym + Station badge */}
            <div className="absolute top-3 left-3 z-20 flex items-center gap-2">
              <button
                type="button"
                onClick={() => engineRef.current?.exitToGym()}
                className="flash-btn flex items-center gap-1.5 rounded-xl bg-[#fffdf5]/95 px-3 py-2 text-xs font-extrabold text-[#1b1f2a]"
                title="Back to Gym Hub (Esc)"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Gym</span>
              </button>
              <div className="flash-panel-sm hidden items-center gap-2 rounded-xl bg-[#1b1f2a]/90 px-3 py-1.5 text-white sm:flex">
                <span
                  className="inline-block h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: currentEx.accentColor }}
                />
                <span className="font-display text-lg font-extrabold leading-none tracking-wide">
                  {currentEx.name.toUpperCase()}
                </span>
                <span className="font-mono text-[10px] font-bold uppercase text-white/70">
                  {currentEx.targetLabel}
                </span>
              </div>
            </div>

            {/* Top-right: Compact live Cash / Energy / Pump + Audio & Settings */}
            <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5">
              <div className="flash-panel-sm hidden items-center gap-3 rounded-xl bg-[#fffdf5]/92 px-3 py-1.5 font-mono text-xs font-extrabold tabular-nums md:flex">
                <span className="text-[#0e8a7c]">${hud.cash}</span>
                <span className={hud.energy < 20 ? 'text-[#f24e3e]' : 'text-[#2e86de]'}>
                  EN {hud.energy}/{hud.maxEnergy}
                </span>
                <span className={hud.megaPump ? 'text-[#e5a100]' : 'text-[#f24e3e]'}>
                  {hud.megaPump ? 'MAX PUMP!' : `PUMP ${hud.pump}%`}
                </span>
                {hud.combo > 1 && <span className="text-[#9333ea]">x{hud.combo}</span>}
              </div>
              <button
                type="button"
                onClick={() => engineRef.current?.toggleMute()}
                className="flash-btn flex h-9 w-9 items-center justify-center rounded-xl bg-[#fffdf5]/95 text-[#1b1f2a]"
                aria-label={hud.muted ? 'Unmute Sound' : 'Mute Sound'}
                title="Mute All Audio (M)"
              >
                {hud.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={() => setModal('settings')}
                className="flash-btn flex h-9 w-9 items-center justify-center rounded-xl bg-[#fffdf5]/95 text-[#1b1f2a]"
                aria-label="Open Settings"
                title="Settings & Updates"
              >
                <Settings className="h-4 w-4" />
              </button>
            </div>

            {/* Bottom-center: Slim floating workout strip (always 1 crisp row even on mobile!) */}
            <div className="pointer-events-none absolute inset-x-0 bottom-3 z-20 flex justify-center px-2">
              <div className="pointer-events-auto flash-panel-sm flex max-w-full flex-nowrap items-center gap-1 overflow-x-auto rounded-2xl bg-[#fffdf5]/94 px-2 py-1 sm:gap-1.5 sm:px-2.5 sm:py-1.5">
                <button
                  type="button"
                  onClick={() => engineRef.current?.cycleExercise(-1)}
                  className="flash-btn flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#f4ead2] text-[#1b1f2a] sm:h-8 sm:w-8"
                  title="Previous Exercise (Left Arrow)"
                  aria-label="Previous Exercise"
                >
                  <ChevronLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </button>
                <button
                  type="button"
                  disabled={hud.weightLevel <= 1}
                  onClick={() => engineRef.current?.adjustWeight(-1)}
                  className="flash-btn flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#f4ead2] text-[#1b1f2a] sm:h-8 sm:w-8"
                  aria-label="Decrease weight"
                >
                  <Minus className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                </button>
                <div className="min-w-[54px] shrink-0 text-center leading-tight sm:min-w-[74px]">
                  <p className="font-mono text-[11px] font-extrabold tabular-nums text-[#1b1f2a] sm:text-xs">
                    {currentWeightDisplay}
                  </p>
                  <p className="text-[9px] font-bold text-[#1b1f2a]/60">
                    Lv {hud.weightLevel}/6
                  </p>
                </div>
                <button
                  type="button"
                  disabled={hud.weightLevel >= 6}
                  onClick={() => engineRef.current?.adjustWeight(1)}
                  className="flash-btn flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#f4ead2] text-[#1b1f2a] sm:h-8 sm:w-8"
                  aria-label="Increase weight"
                >
                  <Plus className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.cycleExercise(1)}
                  className="flash-btn flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#f4ead2] text-[#1b1f2a] sm:h-8 sm:w-8"
                  title="Next Exercise (Right Arrow)"
                  aria-label="Next Exercise"
                >
                  <ChevronRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </button>

                <span className="mx-0.5 hidden h-5 w-[2px] shrink-0 bg-[#1b1f2a]/15 sm:inline-block" />

                <button
                  type="button"
                  onClick={() => engineRef.current?.toggleShirt()}
                  className={`flash-btn flex h-7 shrink-0 items-center gap-1 rounded-lg px-2 text-[11px] font-extrabold sm:h-8 sm:px-2.5 ${
                    hud.equipped.top === 'shirtless'
                      ? 'bg-[#f24e3e] text-white'
                      : 'bg-[#fde68a] text-[#1b1f2a]'
                  }`}
                  title="Shirt On / Off (T)"
                >
                  <Shirt className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">
                    {hud.equipped.top === 'shirtless' ? 'Shirt On' : 'Shirt Off'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.triggerFlex()}
                  className="flash-btn flex h-7 shrink-0 items-center gap-1 rounded-lg bg-[#f7b801] px-2 text-[11px] font-extrabold text-[#1b1f2a] sm:h-8 sm:px-2.5"
                  title="Flex (F)"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Flex</span>
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.sipWater()}
                  className={`flash-btn flex h-7 shrink-0 items-center gap-1 rounded-lg px-2 text-[11px] font-extrabold sm:h-8 sm:px-2.5 ${
                    hud.lowEnergyHint ? 'bg-[#2e86de] text-white' : 'bg-[#dbeafe] text-[#1b1f2a]'
                  }`}
                  title="Water +35 Energy (W)"
                >
                  <Droplets className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Water</span>
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.restNextDay()}
                  className="flash-btn flex h-7 shrink-0 items-center gap-1 rounded-lg bg-[#e9d5ff] px-2 text-[11px] font-extrabold text-[#1b1f2a] sm:h-8 sm:px-2.5"
                  title="Rest & Next Day (R)"
                >
                  <Moon className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Rest</span>
                </button>
              </div>
            </div>
          </>
        )}

        {/* Active Buffs Indicator */}
        {hud &&
          hud.screen === 'PLAYING' &&
          (hud.buffs.proteinTimer > 0 ||
            hud.buffs.preWorkoutTimer > 0 ||
            hud.buffs.creatineTimer > 0) && (
            <div className={`pointer-events-none absolute left-3 flex flex-col gap-1.5 ${isStationRoom ? 'top-14' : 'top-[102px] lg:top-[74px]'}`}>
              {hud.buffs.proteinTimer > 0 && (
                <div className="flash-panel-sm rounded-lg px-2.5 py-1 font-mono text-xs font-bold tabular-nums text-[#0e8a7c]">
                  Protein +30% · {Math.ceil(hud.buffs.proteinTimer)}s
                </div>
              )}
              {hud.buffs.preWorkoutTimer > 0 && (
                <div className="flash-panel-sm rounded-lg px-2.5 py-1 font-mono text-xs font-bold tabular-nums text-[#f24e3e]">
                  Pre-Workout · {Math.ceil(hud.buffs.preWorkoutTimer)}s
                </div>
              )}
              {hud.buffs.creatineTimer > 0 && (
                <div className="flash-panel-sm rounded-lg px-2.5 py-1 font-mono text-xs font-bold tabular-nums text-[#b57c00]">
                  Creatine +60% · {Math.ceil(hud.buffs.creatineTimer)}s
                </div>
              )}
            </div>
          )}

        {/* Tier-Up Celebration Banner */}
        {hud?.tierUpBanner && hud.tierUpBanner.timer > 0 && (
          <div className="pointer-events-none absolute inset-x-0 top-5 z-20 flex justify-center px-4">
            <div className="flash-panel flex items-center gap-3 rounded-2xl bg-[#f7b801] px-6 py-3">
              <Sparkles className="h-6 w-6 text-[#1b1f2a]" />
              <div className="text-center">
                <p className="font-mono text-xs font-extrabold uppercase tracking-wide text-[#1b1f2a]/75">
                  New Body Tier Unlocked
                </p>
                <p className="font-display text-3xl font-extrabold leading-none text-[#1b1f2a]">
                  Tier {hud.tierUpBanner.tier.tier}: {hud.tierUpBanner.tier.name}
                </p>
              </div>
              <Sparkles className="h-6 w-6 text-[#1b1f2a]" />
            </div>
          </div>
        )}

        {/* TITLE SCREEN OVERLAY */}
        {hud?.screen === 'TITLE_MENU' && (
          <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-between py-10 px-4">
            <div className="pointer-events-auto flex flex-col items-center text-center">
              <h1
                className="font-display text-7xl font-extrabold tracking-tight text-[#f7b801] sm:text-8xl"
                style={{
                  WebkitTextStroke: '3.5px #1B1F2A',
                  textShadow: '5px 5px 0px #1B1F2A',
                }}
              >
                IRON SPARK
              </h1>
              <p className="mt-1 rounded-xl border-2 border-[#1b1f2a] bg-[#fffdf5] px-4 py-1 text-sm font-extrabold text-[#1b1f2a] shadow-[3px_3px_0_#1b1f2a]">
                From Twiggy Rookie to Golden Titan
              </p>
            </div>

            <div className="pointer-events-auto flex max-w-2xl flex-col items-center gap-3">
              {hud.profiles.length > 0 && (
                <div className="flex max-w-full flex-wrap items-center justify-center gap-2">
                  {hud.profiles.slice(0, 4).map((p) => {
                    const isActive = p.id === hud.profileId;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => engineRef.current?.switchToProfile(p.id, true)}
                        className={`flash-btn flex items-center gap-2 rounded-xl px-3 py-1.5 text-left ${
                          isActive ? 'bg-[#fff8dc]' : 'bg-[#fffdf5]'
                        }`}
                      >
                        <span
                          className="flex h-7 w-7 items-center justify-center rounded-lg border-2 border-[#1b1f2a] font-display text-sm font-black text-white"
                          style={{ backgroundColor: p.avatarAccent }}
                        >
                          {p.name.slice(0, 1).toUpperCase()}
                        </span>
                        <span className="leading-tight">
                          <span className="block max-w-[92px] truncate text-xs font-extrabold text-[#1b1f2a]">
                            {p.name}
                          </span>
                          <span className="block font-mono text-[10px] font-bold text-[#1b1f2a]/60">
                            D{p.day} · S{p.stageIndex}/7 · ${p.cash}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                  {hud.profiles.length > 4 && (
                    <button
                      type="button"
                      onClick={() => openProfiles('list')}
                      className="flash-btn flex items-center gap-1 rounded-xl bg-[#f4ead2] px-3 py-2 text-xs font-extrabold text-[#1b1f2a]"
                    >
                      <Users className="h-3.5 w-3.5" />
                      All ({hud.profiles.length})
                    </button>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-center gap-3">
                {hud.profiles.length > 0 ? (
                  <>
                    <button
                      type="button"
                      onClick={() => engineRef.current?.continueGame()}
                      className="flash-btn rounded-2xl bg-[#f24e3e] px-8 py-3.5 font-display text-3xl font-extrabold tracking-wide text-white"
                    >
                      Continue {hud.profileName} (Day {hud.day})
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        openProfiles(hud.profiles.length < MAX_PROFILES ? 'create' : 'list')
                      }
                      className="flash-btn flex items-center gap-1.5 rounded-2xl bg-[#fffdf5] px-5 py-3.5 font-display text-2xl font-extrabold text-[#1b1f2a]"
                    >
                      <Plus className="h-5 w-5" />
                      {hud.profiles.length < MAX_PROFILES ? 'New Athlete' : 'Profiles'}
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => openProfiles('create')}
                    className="flash-btn rounded-2xl bg-[#f24e3e] px-10 py-3.5 font-display text-3xl font-extrabold tracking-wide text-white"
                  >
                    Play Game
                  </button>
                )}
              </div>
              <p className="rounded-lg border-2 border-[#1b1f2a]/70 bg-[#fffdf5]/92 px-3 py-1 text-center text-xs font-bold text-[#1b1f2a]/85">
                Space / Click to Lift · 1–9, E, C, Q, H, 0 Switch Station · F Flex · T Shirt · B Music · M Mute
              </p>
            </div>
          </div>
        )}

        {/* STAGE SHOW RESULT OVERLAY */}
        {hud?.stageShow && hud.stageShow.phase === 'RESULT' && (
          <div className="absolute inset-x-0 top-16 z-20 flex justify-center px-4">
            <div className="flash-panel flex flex-col items-center gap-2 rounded-2xl px-8 py-5 text-center">
              <span className="font-mono text-xs font-extrabold uppercase tracking-wider text-[#1b1f2a]/65">
                {hud.stageShow.name} · {hud.stageShow.rank}
              </span>
              <h2 className="font-display text-4xl font-extrabold text-[#1b1f2a]">
                {hud.stageShow.won ? 'CHAMPION VICTORY!' : 'Keep Training!'}
              </h2>
              <p className="font-mono text-lg font-bold tabular-nums text-[#0e8a7c]">
                Score: {hud.stageShow.finalScore}/40 (Needed {hud.stageShow.targetScore})
                {hud.stageShow.won ? ` · +$${hud.stageShow.prizeCash}` : ''}
              </p>
              <button
                type="button"
                onClick={() => engineRef.current?.exitStageShow()}
                className="flash-btn mt-2 rounded-xl bg-[#f7b801] px-6 py-2 font-display text-xl font-extrabold text-[#1b1f2a]"
              >
                Back to Gym
              </button>
            </div>
          </div>
        )}

        {/* Stage Show Intro / Prompt */}
        {hud?.stageShow && hud.stageShow.phase === 'POSE_CUE' && (
          <div className="pointer-events-none absolute bottom-4 inset-x-0 flex justify-center">
            <span className="flash-panel-sm rounded-xl bg-[#f7b801] px-4 py-1.5 font-display text-lg font-extrabold text-[#1b1f2a]">
              Click or Press SPACE inside the Gold Zone!
            </span>
          </div>
        )}

        {/* Download toast */}
        {downloadToast && (
          <div className="pointer-events-none absolute top-4 right-4 z-30 flash-panel-sm rounded-xl bg-[#16b5a3] px-4 py-2 text-xs font-extrabold text-white">
            {downloadToast}
          </div>
        )}
      </main>

      {/* BOTTOM WORKOUT DOCK (shown in Gym Hub; hides automatically inside full-screen station room!) */}
      {hud && hud.screen === 'PLAYING' && !isStationRoom && (
        <footer className="z-20 flex shrink-0 flex-col gap-1.5 border-t-[3px] border-[#1b1f2a] bg-[#fffdf5] px-3 py-2">
          {/* Row 1: Muscle Group Filters + Active Station Row */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
              {MUSCLE_EXERCISE_GROUPS.map((grp) => {
                const active = muscleFilter === grp.id;
                return (
                  <button
                    key={grp.id}
                    type="button"
                    onClick={() => setMuscleFilter(grp.id)}
                    className={`whitespace-nowrap rounded-lg border-2 border-[#1b1f2a] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide transition-colors ${
                      active ? 'text-white' : 'bg-[#f4ead2] text-[#1b1f2a] hover:bg-[#eaddbd]'
                    }`}
                    style={active ? { backgroundColor: grp.color } : undefined}
                  >
                    {grp.label}
                  </button>
                );
              })}
            </div>

            <div className="hidden items-center gap-1 text-[10px] font-bold text-[#1b1f2a]/60 md:flex">
              <span>{currentEx.name}</span>
              <span>·</span>
              <span>{currentEx.targetLabel}</span>
            </div>
          </div>

          {/* Row 2: Exercise Stations + Weight + Quick Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            {/* Exercise Stations */}
            <div className="comic-scroll flex max-w-full flex-1 items-center gap-1.5 overflow-x-auto pb-0.5">
              {visibleExercises.map((id) => {
                const ex = EXERCISES[id];
                const active = hud.exercise === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => engineRef.current?.selectExercise(id)}
                    className={`flash-btn flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 py-1.5 text-xs font-extrabold ${
                      active
                        ? 'bg-[#1b1f2a] text-[#fffdf5]'
                        : 'bg-[#f4ead2] text-[#1b1f2a] hover:bg-[#eaddbd]'
                    }`}
                    title={`${ex.name} (${ex.targetLabel}) — Key ${ex.keyHint}`}
                  >
                    <span
                      className="inline-block h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: ex.accentColor }}
                    />
                    <span className="hidden sm:inline font-mono text-[10px] opacity-70">
                      {ex.keyHint}
                    </span>
                    <span>{ex.shortName}</span>
                  </button>
                );
              })}
            </div>

          {/* Weight Control */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={hud.weightLevel <= 1}
              onClick={() => engineRef.current?.adjustWeight(-1)}
              className="flash-btn flex h-9 w-9 items-center justify-center rounded-lg bg-[#f4ead2] text-[#1b1f2a]"
              aria-label="Decrease weight"
            >
              <Minus className="h-4 w-4" />
            </button>
            <div className="min-w-[82px] text-center leading-tight">
              <p className="font-mono text-xs font-extrabold tabular-nums text-[#1b1f2a]">
                {currentWeightDisplay}
              </p>
              <p className="text-[10px] font-bold text-[#1b1f2a]/60">
                Lv {hud.weightLevel}/6 · {currentEx.targetLabel}
              </p>
            </div>
            <button
              type="button"
              disabled={hud.weightLevel >= 6}
              onClick={() => engineRef.current?.adjustWeight(1)}
              className="flash-btn flex h-9 w-9 items-center justify-center rounded-lg bg-[#f4ead2] text-[#1b1f2a]"
              aria-label="Increase weight"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          {/* Quick Actions */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => engineRef.current?.toggleShirt()}
              className={`flash-btn flex items-center gap-1 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-extrabold ${
                hud.equipped.top === 'shirtless'
                  ? 'bg-[#f24e3e] text-white'
                  : 'bg-[#fde68a] text-[#1b1f2a]'
              }`}
              title="Take Shirt Off / On (T)"
            >
              <Shirt className="h-4 w-4" />
              {hud.equipped.top === 'shirtless' ? 'Shirt On' : 'Shirt Off'}
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.triggerFlex()}
              className="flash-btn flex items-center gap-1 whitespace-nowrap rounded-xl bg-[#f7b801] px-3 py-2 text-xs font-extrabold text-[#1b1f2a]"
              title="Flex (F)"
            >
              <Sparkles className="h-4 w-4" />
              Flex
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.sipWater()}
              className={`flash-btn flex items-center gap-1 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-extrabold ${
                hud.lowEnergyHint ? 'bg-[#2e86de] text-white' : 'bg-[#dbeafe] text-[#1b1f2a]'
              }`}
              title="Free Water +35 Energy (W)"
            >
              <Droplets className="h-4 w-4" />
              Water
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.restNextDay()}
              className="flash-btn flex items-center gap-1 whitespace-nowrap rounded-xl bg-[#e9d5ff] px-3 py-2 text-xs font-extrabold text-[#1b1f2a]"
              title="Rest & Next Day (R)"
            >
              <Moon className="h-4 w-4" />
              Rest
            </button>
          </div>
          </div>
        </footer>
      )}

      {/* MODALS */}
      {hud && modal === 'shop' && (
        <ShopModal
          hud={hud}
          onBuyOrEquip={(id) =>
            engineRef.current?.buyOrEquipItem(id) ?? { ok: false, message: 'Game not ready.' }
          }
          onClose={() => setModal('none')}
        />
      )}
      {hud && modal === 'progress' && (
        <ProgressModal
          hud={hud}
          onClaimQuest={(id) => engineRef.current?.claimQuest(id)}
          onClose={() => setModal('none')}
        />
      )}
      {hud && modal === 'show' && (
        <StageShowModal
          hud={hud}
          onEnterShow={(id) =>
            engineRef.current?.startStageShow(id) ?? { ok: false, message: 'Game not ready.' }
          }
          onClose={() => setModal('none')}
        />
      )}
      {hud && modal === 'menu' && (
        <MenuModal
          hud={hud}
          initialUpdateState={updateInfo}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onDownloadStandalone={handleDownloadStandalone}
          onReturnTitle={() => engineRef.current?.returnToTitle()}
          onResetGame={() => engineRef.current?.resetCurrentProfile()}
          onClose={() => setModal('none')}
        />
      )}
      {hud && modal === 'settings' && (
        <SettingsModal
          hud={hud}
          initialUpdateState={updateInfo}
          onUpdateStateChange={(res) => setUpdateInfo(res)}
          onUpdateSettings={(patch) => engineRef.current?.updateSettings(patch)}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onToggleMusic={() => engineRef.current?.toggleMusic()}
          onRenameProfile={(name, accent) => engineRef.current?.renameActiveProfile(name, accent)}
          onSwitchProfile={(id) => engineRef.current?.switchToProfile(id, true)}
          onDeleteProfile={(id) => engineRef.current?.deleteProfileById(id)}
          onOpenCreateProfile={() => openProfiles('create')}
          onResetCurrentProfile={() => engineRef.current?.resetCurrentProfile()}
          onReturnTitle={() => engineRef.current?.returnToTitle()}
          onClose={() => setModal('none')}
        />
      )}
      {hud && modal === 'profiles' && (
        <ProfileModal
          profiles={hud.profiles}
          activeProfileId={hud.profileId}
          initialMode={profileModalMode}
          allowClose={true}
          onCreateProfile={(name, accent) => engineRef.current?.createAndStartProfile(name, accent)}
          onSelectProfile={(id) => engineRef.current?.switchToProfile(id, true)}
          onDeleteProfile={(id) => engineRef.current?.deleteProfileById(id)}
          onClose={() => setModal('none')}
        />
      )}
    </div>
  );
}
